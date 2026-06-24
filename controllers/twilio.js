const twilio = require("twilio");
const prisma = require("../datastore/db");
const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const { encrypt, decrypt } = require("../utils/cryptoUtil");

const accountSid = process.env.TWILIO_ACCOUNT_SID;

const authToken = process.env.TWILIO_AUTH_TOKEN;

const verifyServiceSid = process.env.TWILIO_VERIFY_SERVICE_SID;

const client = new twilio(accountSid, authToken);

const sendOtp = async (req, res) => {
  const { mobile_number } = req.body;
  if (!mobile_number) {
    return res.status(400).json({ message: "Mobile number is required" });
  }

  try {
    const verification = await client.verify.v2
      .services(verifyServiceSid)
      .verifications.create({
        to: mobile_number,
        channel: "sms",
      });

    console.log(`OTP sent to ${mobile_number}`);
    res.status(200).json({
      message: "OTP sent successfully. Verify to complete registration.",
      status: verification.status,
    });
  } catch (e) {
    console.error(e);
    res
      .status(500)
      .json({ message: "Failed to send OTP. Please try again later." });
  }
};

const verifyOtp = async (req, res) => {
  const { verification_code, mobile_number } = req.body;

  if (!verification_code || !mobile_number) {
    return res.status(400).json({
      message: "Missing verification_code or mobile_number",
    });
  }

  try {
    const verificationCheck = await client.verify.v2
      .services(verifyServiceSid)
      .verificationChecks.create({
        to: mobile_number,
        code: verification_code,
      });

    if (verificationCheck.status !== "approved") {
      console.error(`Failed to verify OTP for ${mobile_number}`);
      return res.status(400).json({ message: "Invalid OTP" });
    }

    console.log(`OTP verified for ${mobile_number}`);
    
    const encryptedMobileNumber = await encrypt(mobile_number)
    console.log(`encrypted mobile number: ${encryptedMobileNumber}`);

    let user = await prisma.user.findFirst({
      where: { mobile_number:encryptedMobileNumber },
    });
    console.log(`user: ${user}`);

    let decryptedMobileNumber 

    if (!user) {
      user = await prisma.user.create({
        data: {
          user_id: crypto.randomUUID(),
          mobile_number:encryptedMobileNumber,
          isLoggedIn:true,
        },
      });
      decryptedMobileNumber = await decrypt(user.mobile_number)
    }else{
      user = await prisma.user.update({
        where: { user_id: user.user_id },
        data: { isLoggedIn: true },
      });
      decryptedMobileNumber = await decrypt(user.mobile_number)
    }

    const payload = {
      mobile_number: decryptedMobileNumber,
      user_id: user.user_id,
    };
    const token = jwt.sign(payload, process.env.JWT_SECRET);

    return res.status(200).json({
      message: "OTP verified successfully",
      token
    });
  } catch (error) {
    console.error("Error during OTP verification:", error);
    return res.status(500).json({
      message:
        "An error occurred while verifying the OTP. Please try again later.",
      error: error.message,
    });
  }
};

module.exports = {
  sendOtp,
  verifyOtp,
};
