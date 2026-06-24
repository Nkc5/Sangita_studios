const prisma = require("../datastore/db");
const bcrypt = require("bcrypt");
const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const { encrypt, decrypt } = require("../utils/cryptoUtil");
require('dotenv').config();

const registerUser = async (req, res) => {
  const { first_name, last_name, email, mobile_number, password,isLoggedIn } = req.body;
  const hashedPassword = await bcrypt.hash(password, 10);

  const isExistingUser = await prisma.user.findFirst({
    where: {
      email: email,
    },
  });
  if (isExistingUser) {
    return res.send({
      message: "User Already Exists",
    });
  }
  try {
    const encryptMobileNumber = await encrypt(mobile_number)
    const encryptEmail = await encrypt(email)

    const registerUser = await prisma.user.create({
      data: {
        user_id: crypto.randomUUID(),
        first_name: first_name,
        last_name: last_name,
        mobile_number: encryptMobileNumber,
        password: hashedPassword,
        email: encryptEmail,
        isLoggedIn:isLoggedIn
      },
    });

    res.send({
      message: "User Registered Successfully",
      data: registerUser,
    });
  } catch (e) {
    res.send({
      message: "Error while Registering user",
      error: e.message,
    });
  }
};

const userLogin = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({
      message: "Email or password is missing",
    });
  }

  try {
    // Encrypt the input email to match with the database
    const encryptedEmail = encrypt(email);

    // Search for the user with the encrypted email
    const searchUser = await prisma.user.findFirst({
      where: {
        email: encryptedEmail,
      },
    });

    if (!searchUser) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    // Compare the stored hashed password with the input password
    const storedHashedPassword = searchUser.password;
    const isPasswordMatched = await bcrypt.compare(password, storedHashedPassword);

    if (!isPasswordMatched) {
      return res.status(401).json({
        message: "Password is incorrect",
      });
    }

    // Decrypt the email and mobile number for use in the response
    const decryptedEmail = decrypt(searchUser.email);
    const decryptedMobileNumber = decrypt(searchUser.mobile_number);

    // Generate a JWT token
    const payload = {
      email: decryptedEmail,
      user_id: searchUser.user_id,
    };
    const jwtToken = jwt.sign(payload, process.env.JWT_SECRET);

    const { password: _password, ...userDetailsWithoutPassword } = searchUser;

    res.status(200).json({
      message: "User logged in successfully",
      token: jwtToken,
      user_details: {
        ...userDetailsWithoutPassword,
        email: decryptedEmail,
        mobile_number: decryptedMobileNumber,
      },
    });
  } catch (e) {
    console.error("Login error:", e.message);
    res.status(500).json({
      message: "An error occurred during login",
      error: e.message,
    });
  }
};

const logout = async (req, res) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) {
      return res.status(400).json({ message: "Token is required for logout" });
    }

    await prisma.blacklistedToken.create({
      data: {
        token
      }
    });

    res.status(200).json({ message: "Logout successful" });
  } catch (error) {
    console.error("Logout error:", error);
    res.status(500).json({ message: "Server error" });
  }
};


const changePassword = async (req, res) => {
  const { password, new_password, re_enter_new_password } = req.body;
  const email = req.user.email

  console.log("Change Password email",email,req.user)


  if (!password) {
    return res.send({
      message: "Current Password is Missing",
    });
  }

  try {
    const encryptEmail = await encrypt(email)
    const userDetails = await prisma.user.findFirst({
      where: {
        email: encryptEmail,
      },
    });

    const hashedPassword = userDetails.password;
    const comparepassword = await bcrypt.compare(password, hashedPassword);

    if (comparepassword) {

      if (!new_password ||!re_enter_new_password) {
        return res.send({
          message: "New Password or Re-enter New Password is Missing",
        });
      }

      if (new_password!== re_enter_new_password) {
        return res.send({
          message: "Passwords do not match",
        });
      }

      const hashNewPassword = await bcrypt.hash(new_password, 10);
      const updatePassword = await prisma.user.update({
        where: {
          email: encryptEmail,
        },
        data: {
          password: hashNewPassword,
        },
      });

      res.send({
        message:"Password Changed Successfully"
      })
    }else{
      res.send({
        error:"Password is Incorrect",
        message:"Please Enter Correct Password"
      })
    }
  } catch (e) {
    res.send({
      error:"error from server",
      message:e.message
    })
  }
};

module.exports = {
  registerUser,
  userLogin,
  changePassword,
  logout
};
