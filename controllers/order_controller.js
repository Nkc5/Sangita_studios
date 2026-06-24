const { OrderStatus } = require("@prisma/client");
const prisma = require("../datastore/db");
const { decrypt } = require("../utils/cryptoUtil");

const placeOrder = async (req, res) => {
  const { product_id, address_id, user_id, quantity, delivery_charges } =
    req.body;

  try {
    const product = await prisma.products.findUnique({
      where: { product_id: product_id },
    });
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    const total_amount = product.mrp * quantity + delivery_charges;

    const newOrder = await prisma.order.create({
      data: {
        product_id,
        address_id,
        user_id,
        order_date: new Date(),
        quantity,
        delivery_charges,
        total_amount,
        created_by: user_id.toString(),
      },
    });

    res.status(201).json({
      message: "Order placed successfully",
      order: newOrder,
    });
  } catch (error) {
    console.error("Error placing order:", error.message);
    res
      .status(500)
      .json({ message: "Error placing order", error: error.message });
  }
};

const getAllOrders = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      total_amount,
      city,
      order_date,
      sort = "desc",
    } = req.query;

    const filters = {};
    if (total_amount) {
      filters.total_amount = parseFloat(total_amount);
    }
    if (city) {
      filters.address = {
        city: {
          contains: city,
          mode: "insensitive",
        },
      };
    }
    if (order_date) {
      const startOfDay = new Date(order_date);
      startOfDay.setUTCHours(0, 0, 0, 0);

      const endOfDay = new Date(order_date);
      endOfDay.setUTCHours(23, 59, 59, 999);

      filters.order_date = {
        gte: startOfDay,
        lte: endOfDay,
      };
    }

    const skip = (page - 1) * limit;

    const totalRecords = await prisma.order.count({
      where: filters,
    });

    const orders = await prisma.order.findMany({
      where: filters,
      orderBy: {
        order_date: sort,
      },
      skip: parseInt(skip),
      take: parseInt(limit),
      select: {
        order_id: true,
        order_date: true,
        total_amount: true,
        payable_amount: true,
        pointsRedeemed: true,
        delivery_charges: true,
        TrackOrder: {
          select: {
            order_status: true,
            updated_at: true,
          },
        },
        user: {
          select: {
            first_name: true,
            last_name: true,
            email: true,
            mobile_number: true,
          },
        },
        address: {
          select: {
            city: true,
            state: true,
            country: true,
            zip_code: true,
            address: true,
            address_title: true,
            mobile_number: true,
          },
        },
        OrderProduct: {
          select: {
            quantity: true,
            product_id: true,
            variant: {
              select: {
                size: true,
                color: true,
              },
            },
          },
        },
      },
    });

    const productIds = [
      ...new Set(
        orders.flatMap((order) => order.OrderProduct.map((op) => op.product_id))
      ),
    ];

    const productDetails = await prisma.products.findMany({
      where: { product_id: { in: productIds } },
      select: { product_id: true, name: true },
    });

    const productMap = Object.fromEntries(
      productDetails.map((product) => [product.product_id, product.name])
    );

    const OrdersData = await Promise.all(
      orders.map(async (order) => {
        const decryptedUserEmail = order.user?.email
          ? await decrypt(order.user.email)
          : null;
        const decryptedUserMobile = order.user?.mobile_number
          ? await decrypt(order.user.mobile_number)
          : null;

        const decryptedAddressMobile = order.address?.mobile_number
          ? await decrypt(order.address.mobile_number)
          : null;

        const orderWithDecryptedData = {
          ...order,
          user: {
            ...order.user,
            email: decryptedUserEmail,
            mobile_number: decryptedUserMobile,
          },
          address: {
            ...order.address,
            mobile_number: decryptedAddressMobile,
          },
          OrderProduct: order.OrderProduct.map((op) => ({
            ...op,
            product_name: productMap[op.product_id] || null,
          })),
        };

        return orderWithDecryptedData;
      })
    );

    res.status(200).json({
      totalRecords,
      totalPages: Math.ceil(totalRecords / limit),
      page: parseInt(page),
      limit: parseInt(limit),
      orders: OrdersData,
    });
  } catch (error) {
    console.error("Error retrieving orders:", error);
    res
      .status(500)
      .json({ message: "Error retrieving orders", error: error.message });
  }
};

const getOrdersByUser = async (req, res) => {
  try {
    const user_id = req.user.user_id;
    const orders = await prisma.order.findMany({
      where: {
        user_id: user_id,
        payment_initiated: "yes",
      },
      orderBy: {
        order_date: "desc",
      },
      select: {
        order_id: true,
        order_date: true,
        total_amount: true,
        delivery_charges: true,
        TrackOrder: {
          select: {
            order_status: true,
            updated_at: true,
          },
        },
      },
    });
    res.status(200).json({
      message: "Orders retrieved successfully",
      data: orders,
    });
  } catch (e) {
    console.error("Error retrieving orders by user:", e.message);
    res
      .status(500)
      .json({ message: "Error retrieving orders by user", error: e.message });
  }
};

const updateOrderStatus = async (req, res) => {
  const { order_id } = req.params;
  const { order_status } = req.body;

  if (!Object.values(OrderStatus).includes(order_status)) {
    return res.status(400).json({ message: "Invalid order status" });
  }

  try {
    const getOrderDetails = await prisma.trackOrder.findFirst({
      where: { order_id },
    });

    if (!getOrderDetails) {
      return res.status(404).json({ message: "Order not found" });
    }

    await prisma.trackOrder.update({
      where: { track_order_id: getOrderDetails.track_order_id },
      data: {
        order_status: order_status,
      },
    });

    res.status(200).json({ message: "Order status updated successfully" });
  } catch (error) {
    console.error("Error updating order status:", error.message);
    res
      .status(500)
      .json({ message: "Error updating order status", error: error.message });
  }
};

const getOrdersByOrderId = async (req, res) => {
  const { order_id } = req.params;
  const user_id = req.user.user_id;
  try {
    const orders = await prisma.order.findMany({
      where: {
        user_id: user_id,
        order_id: order_id,
        payment_initiated: "yes",
      },
      select: {
        order_id: true,
        order_date: true,
        total_amount: true,
        payable_amount: true,
        TrackOrder: {
          select: {
            order_status: true,
            updated_at: true,
          },
        },
        OrderProduct: {
          select: {
            quantity: true,
            variant: {
              select: {
                variant_id: true,
                product_id: true,
                discounted_price: true,
                size: true,
                product: {
                  select: {
                    name: true,
                  },
                },
                productImages: {
                  select: {
                    image_urls: true,
                  },
                },
              },
            },
          },
        },
        _count: {
          select: {
            OrderProduct: true,
          },
        },
      },
    });

    const formattedOrders = orders.map((order) => {
      const { _count, OrderProduct, ...rest } = order;

      const formattedProducts = OrderProduct.map((product) => ({
        ...product,
        variant: {
          ...product.variant,
          price: product.variant.discounted_price,
        },
      }));

      return {
        ...rest,
        products_count: _count.OrderProduct,
        OrderProduct: formattedProducts,
      };
    });

    res.status(200).json({ formattedOrders });
  } catch (e) {
    console.error("Error retrieving orders by user:", e.message);
    res
      .status(500)
      .json({ message: "Error retrieving orders by user", error: e.message });
  }
};

module.exports = {
  placeOrder,
  getAllOrders,
  getOrdersByUser,
  getOrdersByOrderId,
  updateOrderStatus,
};
