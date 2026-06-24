const jwt = require("jsonwebtoken");
require("dotenv").config();
const prisma = require("../datastore/db");

const authUser = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];

    console.log("token", token);

    if (!token) {
      return res
        .status(401)
        .send({ status: "error", message: "unauthenticated" });
    }

    const blacklisted = await prisma.blacklistedToken.findUnique({
      where: { token }
    });
  
    if (blacklisted) {
      return res.status(401).json({ message: "Token is invalid" });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    console.log("decoded", decoded);
    req.user = decoded;
    next();

  } catch (error) {
    console.log(error);
    return res.status(400).send({status:"error", message:error.message});
  }
};


module.exports =authUser;
