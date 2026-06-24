const prisma = require("../datastore/db");
const bcrypt = require("bcrypt");

const addAdminUser = async (req, res) => {
    const { username,mobile_number,address, email, password, role } = req.body;
  
    if (!email || !password ) {
      return res.status(400).json({ message: "Email and password are required" });
    }
  
    try {
      const existingUser = await prisma.adminUser.findUnique({
        where: { email },
      });
  
      if (existingUser) {
        return res.status(400).json({ message: "User already exists" });
      }
  
      const passwordHash = await bcrypt.hash(password, 10);
  
      const newUser = await prisma.adminUser.create({
        data: {
          username,
          email,
          passwordHash,
          role:role || "admin",
          mobile_number,
          address,
        },
      });
  
      res.status(201).json({
        message: "Admin user created successfully",
      });
    } catch (error) {
      res.status(500).json({
        message: "Error creating admin user",
        error: error.message,
      });
    }
  };


  const deleteAdminUser = async (req, res) => {
    const { admin_user_id } = req.params;
  
    try {
      const admin = await prisma.adminUser.findUnique({
        where: { admin_user_id },
      });
  
      if (!admin || admin.role !== "admin") {
        return res.status(404).json({ message: "admin not found" });
      }

      const deletedUser = await prisma.adminUser.delete({
        where: { admin_user_id },
      });
  
      res.status(200).json({
        message: "Admin user deleted successfully",
        data: deletedUser,
      });
    } catch (error) {
      res.status(500).json({
        message: "Error deleting admin user",
        error: error.message,
      });
    }
  };

  
  module.exports = {
    addAdminUser,
    deleteAdminUser,
  };
  