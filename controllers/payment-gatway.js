const prisma = require("../datastore/db");
const Razorpay = require("razorpay");
const crypto = require("crypto");
require("dotenv").config();

var instance = new Razorpay({
  key_id: process.env.RAZOR_PAY_KEY_ID,
  key_secret: process.env.RAZOR_SECRET_KEY,
});

const createOrder = async (req, res) => {
  const user_id = req.user.user_id;
  const {
    total_amount,
    payable_amount,
    recipient,
    address_id,
    products,
    delivery_charges,
    pointsToRedeem,
  } = req.body;

  console.log("body", req.body);

  const options = {
    amount: payable_amount * 100,
    currency: "INR",
    receipt: recipient,
  };

  try {
    if (!Array.isArray(products) || products.length === 0) {
      return res.status(400).json({ message: "No products provided" });
    }

    const productIds = products.map((product) => product.product_id);

    console.log("productIds", productIds);

    const matchingProducts = await prisma.productVariant.findMany({
      where: { product_id: { in: productIds } },
      select: { product_id: true }, // Fetch only productId for comparison
    });

    const matchedIds = matchingProducts.map((p) => p.product_id);
    const missingProducts = productIds.filter((id) => !matchedIds.includes(id));

    if (missingProducts.length > 0) {
      return res.status(400).json({
        message: "Some products are not found",
        missingProducts,
      });
    }

    const productVariants = await prisma.productVariant.findMany({
      where: {
        OR: products.map((p) => ({
          product_id: p.product_id,
          // color: p.color,
          // size: p.size,
          variant_id: p.variant_id,
        })),
      },
    });

    if (productVariants.length === 0) {
      return res.status(404).json({ message: "No product variants found" });
    }

    console.log("product", productVariants);

    const outOfStockVariants = [];

    products.forEach((p) => {
      const matchingVariant = productVariants.find((v) => {
        return (
          v.product_id === p.product_id &&
          v.color === p.color &&
          v.size === p.size
        );
      });

      if (matchingVariant && matchingVariant.sku < p.quantity) {
        outOfStockVariants.push({
          product_id: p.product_id,
          color: p.color,
          size: p.size,
        });
      }
    });

    if (outOfStockVariants.length > 0) {
      return res.status(400).json({
        message: "Some product variants are out of stock",
        outOfStock: outOfStockVariants,
      });
    }

    const user = await prisma.user.findUnique({ where: { user_id: user_id } });

    if (pointsToRedeem > user.reward_points) {
      return res
        .status(400)
        .json({ message: "Not enough reward points to redeem" });
    }

    if (pointsToRedeem > total_amount) {
      return res
        .status(400)
        .json({ message: "Redeemed points cannot exceed total amount" });
    }

    const razorpayOrder = await instance.orders.create(options);

    const orderData = await prisma.order.create({
      data: {
        user_id,
        address_id,
        order_date: new Date(),
        delivery_charges,
        total_amount,
        payable_amount,
        order_id: razorpayOrder.id,
        pointsRedeemed: pointsToRedeem,
        OrderProduct: {
          create: products.map((product, i) => {
            console.log("Variant Data for Product:", productVariants[i]);
            return {
              product_id: product.product_id,
              quantity: product.quantity,
              variant_id: product.variant_id,
            };
          }),
        },
      },
      include: {
        OrderProduct: {
          include: { variant: true },
        },
      },
    });

    const orderstatus = await prisma.trackOrder.create({
      data: {
        order_id: orderData.order_id,
        order_status: "Pending",
        reason_for_cancellation: null,
      },
    });

    res.status(200).send({
      status: "success",
      razorpayOrder: razorpayOrder,
      orderData: orderData,
      orderStatus: orderstatus,
    });
  } catch (error) {
    console.log("Error:", error);
    res.status(500).send({
      status: "error",
      message: error.message,
    });
  }
};

const verifyPayment = async (req, res) => {
  const user_id = req.user.user_id;
  const { order_id, razorpay_payment_id, razorpay_signature, amount } =
    req.body;

  if (!order_id || !razorpay_payment_id || !razorpay_signature) {
    return res.status(400).send({
      status: "failure",
      message: "Invalid request, missing parameters",
    });
  }

  try {
    const secret = process.env.RAZOR_SECRET_KEY;
    const generatedSignature = await generateHMACSHA256Signature(
      order_id + "|" + razorpay_payment_id,
      secret
    );

    if (generatedSignature === razorpay_signature) {
      const captureResponse = await instance.payments.capture(
        razorpay_payment_id,
        amount * 100
      );

      const paymentDetails = await prisma.payment.create({
        data: {
          order_id: order_id,
          razorpay_payment_id: razorpay_payment_id,
          amount: amount,
          status: captureResponse.status,
          method: captureResponse.method,
          currency: captureResponse.currency,
          captured_at: new Date(),
        },
      });

      if (captureResponse.status === "captured") {
        const order = await prisma.order.findUnique({
          where: { order_id },
          include: {
            OrderProduct: {
              include: {
                variant: true,
              },
            },
          },
        });

        if (!order) {
          return res.status(404).send({
            status: "failure",
            message: "Order not found",
          });
        }

        const updates = order.OrderProduct.map(async (orderProduct) => {
          const variant = orderProduct.variant;

          if (variant) {
            await prisma.productVariant.update({
              where: { variant_id: variant.variant_id },
              data: {
                sku: {
                  decrement: orderProduct.quantity,
                },
              },
            });
          }
        });

        await Promise.all(updates);
      }

      const cart = await prisma.cart.findFirst({
        where: {
          user_id,
        },
      });

      if (cart) {
        await prisma.cartProduct.deleteMany({
          where: {
            cart_id: cart.cart_id,
          },
        });
      }

      const isMemberforRewards = await prisma.membership.findFirst({
        where: { user_id },
      });

      if (isMemberforRewards) {
        const getOrder = await prisma.order.findFirst({
          where: { order_id },
        });

        const user = await prisma.user.findUnique({
          where: { user_id: user_id },
        });

        const rewardPointsEarned = Math.floor(getOrder.total_amount * 0.08);
        const updatedPoints =
          user.reward_points - getOrder.pointsRedeemed + rewardPointsEarned;

        await prisma.user.update({
          where: { user_id: user_id },
          data: { reward_points: updatedPoints },
        });

        await prisma.reward.createMany({
          data: [
            {
              user_id: user_id,
              points: rewardPointsEarned,
              type: "PURCHASE",
              description: `Earned ${rewardPointsEarned} points for purchase`,
            },
            {
              user_id: user_id,
              points: -getOrder.pointsRedeemed,
              type: "REDEMPTION",
              description: `Redeemed ${getOrder.pointsRedeemed} points for purchase`,
            },
          ],
        });
      }

      const updateOrder = await prisma.order.update({
        where: { order_id },
        data: {
          payment_initiated: "yes",
        },
      });

      const getOrderDetails = await prisma.trackOrder.findFirst({
        where: { order_id },
      });

      if (!getOrderDetails) {
        return res.status(404).json({ message: "Order not found" });
      }

      const orderstatus = await prisma.trackOrder.update({
        where: { track_order_id: getOrderDetails.track_order_id },
        data: {
          order_status: "Order_Placed",
        },
      });

      res.send({
        status: "success",
        message: "Payment verified, captured, and stock updated successfully",
        data: {
          captureResponse: captureResponse,
          paymentDetails: paymentDetails,
          orderStatus: orderstatus,
          orderDetails: updateOrder,
        },
      });
    } else {
      res.status(400).send({
        status: "failure",
        message: "Payment verification failed",
      });
    }
  } catch (e) {
    console.error("Verification error:", e);
    res.status(400).send({
      status: "failure",
      message: "Payment verification failed",
      error: e.message,
    });
  }
};

const handleFailedPayment = async (req, res) => {
  const {
    order_id,
    amount,
    razorpay_payment_id,
    error_code,
    error_description,
    error_source,
    error_reason,
    error_step,
  } = req.body;

  if (!order_id || !razorpay_payment_id || !error_code || !error_description) {
    return res.status(400).json({
      status: "failure",
      message: "Invalid request, missing parameters",
    });
  }

  try {
    const failedPayment = await prisma.payment.create({
      data: {
        order_id,
        razorpay_payment_id,
        status: "failed",
        amount: amount || null,
        error_reason: error_reason || "Unknown",
        error_code,
        error_description,
        error_source,
        error_step,
        captured_at: new Date(),
      },
    });

    const orderDetails = await prisma.trackOrder.findFirst({
      where: { order_id },
    });

    if (!orderDetails) {
      return res.status(404).json({ message: "Order not found" });
    }

    const orderStatus = await prisma.trackOrder.update({
      where: { track_order_id: orderDetails.track_order_id },
      data: {
        order_status: "Failed",
        reason_for_cancellation: error_description,
      },
    });

    const updateOrder = await prisma.order.update({
      where: { order_id },
      data: {
        payment_initiated: "yes",
      },
    });

    return res.status(200).json({
      status: "success",
      message: "Payment failure recorded successfully",
      data: {
        failedPayment,
        orderStatus,
        updateOrder,
      },
    });
  } catch (error) {
    console.error("Error handling failed payment:", error);
    return res.status(500).json({
      status: "error",
      message: error.message,
    });
  }
};

function generateHMACSHA256Signature(data, secret) {
  return crypto.createHmac("sha256", secret).update(data).digest("hex");
}

module.exports = {
  createOrder,
  verifyPayment,
  handleFailedPayment,
};
