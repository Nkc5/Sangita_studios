const prisma = require("../datastore/db");
const CustomError = require("../utils/customError");

const createCoupon = async (req, res) => {
  const { coupon_code, amount, eligibilityAmount, from, to } = req.body;

  try {
    if (!coupon_code || !amount || !eligibilityAmount || !from || !to) {
      return res
        .status(400)
        .json({ error: true, message: "All fields are required" });
    }

    const newCoupon = await prisma.coupon.create({
      data: {
        coupon_code,
        amount,
        eligibilityAmount,
        from: new Date(from),
        to: new Date(to),
      },
    });

    return res.status(201).json({
      error: false,
      message: "Coupon created successfully",
      data: newCoupon,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: true, message: error.message });
  }
};

const validateCoupon = async (req, res) => {
  const { coupon_code, user_id, totalAmount } = req.body;

  try {
    const coupon = await prisma.coupon.findUnique({ where: { coupon_code } });

    if (!coupon) {
      throw new CustomError("Invalid coupon code", 400);
    }

    if (!coupon.isActive) {
      throw new CustomError("Coupon is inactive", 400);
    }

    if (new Date() > coupon.to) {
      await prisma.coupon.update({
        where: { coupon_code },
        data: { isActive: false }, // Automatically deactivate expired coupon
      });
      throw new CustomError("Coupon has expired", 400);
    }

    if (totalAmount < coupon.eligibilityAmount) {
      throw new CustomError(
        `The cart amount must be greater than or equal to ${coupon.eligibilityAmount} to use this coupon.`,
        400
      );
    }

    // Check if user already used the coupon
    const userCoupon = await prisma.userCoupon.findUnique({
      where: {
        user_id_coupon_code: {
          user_id: user_id,
          coupon_code: coupon_code,
      },
      },
    });

    if (userCoupon) {
      throw new CustomError("You have already used this coupon.", 400);
    }


    return res.status(200).json({
      error: false,
      message: "Coupon applied successfully!",
      data: [],
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: true, message: error.message });
  }
};

const getAllCoupons = async (req, res) => {
  try {
    const coupons = await prisma.coupon.findMany();

    return res.status(200).json({
      error: false,
      data: coupons,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: true, message: error.message });
  }
};

const getCouponById = async (req, res) => {
  const { coupon_id } = req.params;

  try {
    const coupon = await prisma.coupon.findFirst({ where: { coupon_id } });

    if (!coupon) {
      return res.status(404).json({ error: true, message: "Coupon not found" });
    }

    return res.status(200).json({
      error: false,
      data: coupon,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: true, message: error.message });
  }
};

const updateCoupon = async (req, res) => {
  const { coupon_id } = req.params;
  const { coupon_code, amount, eligibilityAmount, from, to } = req.body;

  try {
    const updatedCoupon = await prisma.coupon.update({
      where: { coupon_id, coupon_code },
      data: req.body,
    });

    return res.status(200).json({
      error: false,
      message: "Coupon updated successfully",
      data: updatedCoupon,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: true, message: error.message });
  }
};

const deleteCoupon = async (req, res) => {
  const { coupon_id } = req.params;

  try {

     // Check if the coupon exists
     const coupon = await prisma.coupon.findUnique({
      where: { coupon_id },
    });

    if (!coupon) {
      return res.status(404).json({
        error: true,
        message: "Coupon not found. Unable to delete.",
      });
    }

    
    await prisma.coupon.delete({
      where: { coupon_id },
    });

    return res.status(200).json({
      error: false,
      message: "Coupon deleted successfully.",
    });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ error: true, message: "Failed to delete coupon." });
  }
};



const checkUser = async (req, res) => {

  const { coupon_code } = req.body;

  const user_id = req.user.user_id;

  console.log("user_id", user_id);
  console.log("coupon_code", coupon_code);
  
  try {
    await prisma.userCoupon.create({
      data: {
        user_id: user_id,
        coupon_code: coupon_code,
      },
    });

    return res.status(200).json({
      error: false,
      message: "coupon used successfully",
    });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ error: true, message: error.message});
  }
};




module.exports = {
  createCoupon,
  validateCoupon,
  getAllCoupons,
  getCouponById,
  updateCoupon,
  deleteCoupon,
  checkUser
};
