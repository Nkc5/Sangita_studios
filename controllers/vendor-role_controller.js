const prisma = require("../datastore/db");
const bcrypt = require("bcrypt");
const { encrypt,decrypt } = require("../utils/cryptoUtil");

const addAdminOrVendor = async (req, res) => {
  const { username,contact_name, mobile_number, address,role, email, password } = req.body;

  if (!email || !password || !role || !mobile_number || !address || !contact_name ) {
    return res.status(400).json({ message: "Email and password are required" });
  }

  try {

    const encryptedEmail = await encrypt(email)
    
    const existingVendor = await prisma.adminUser.findUnique({
      where: { email:encryptedEmail },
    });
    
    let encryptedMobileNumber 

    if(mobile_number){
    encryptedMobileNumber = await encrypt(mobile_number)
    }else{
      encryptedMobileNumber = null;
    }

    if (existingVendor) {
      return res.status(400).json({ message: "User already exists" });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const newVendor = await prisma.adminUser.create({
      data: {
        username,
        contact_name,
        email:encryptedEmail,
        passwordHash,
        role,
        mobile_number:encryptedMobileNumber,
        address,
      },
    });

    res.status(201).json({
      message: "User added successfully",
    });
  } catch (error) {
    res.status(500).json({
      message: "Error adding vendor",
      error: error.message,
    });
  }
};

const deleteVendor = async (req, res) => {
  const { admin_user_id } = req.params;

  try {
    const vendor = await prisma.adminUser.findUnique({
      where: { admin_user_id },
    });

    if (!vendor ) {
      return res.status(404).json({ message: "User not found" });
    }

    await prisma.adminUser.delete({
      where: { admin_user_id },
    });

    res.status(200).json({ message: "User deleted successfully" });
  } catch (error) {
    res.status(500).json({
      message: "Error deleting vendor",
      error: error.message,
    });
  }
};

const updateVendorOrAdmin = async (req, res) => {
  const { admin_user_id } = req.params;
  const { username, contact_name, email, mobile_number, address, isActive } = req.body;

  if (!email && !username && !mobile_number && !address && isActive === undefined) {
    return res
      .status(400)
      .json({ message: "At least one field needs to be updated" });
  }

  try {
    // Fetch the user by ID
    const user = await prisma.adminUser.findUnique({
      where: { admin_user_id },
    });

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    let encryptedEmail;

    if (email) {
      // Encrypt the provided email
      encryptedEmail = await encrypt(email);

      if (encryptedEmail !== user.email) {
        // Check if the encrypted email already exists in the database
        const existingUser = await prisma.adminUser.findUnique({
          where: { email: encryptedEmail },
        });

        // If another user with the same email exists, throw an error
        if (existingUser) {
          return res.status(400).json({ message: "Email already exists" });
        }
      }
    } else {
      // If no email is provided, retain the existing email
      encryptedEmail = user.email;
    }

    let encryptedMobileNumber;

    if (mobile_number) {
      encryptedMobileNumber = await encrypt(mobile_number);
    } else {
      encryptedMobileNumber = user.mobile_number;
    }

    // Update the user's details
    await prisma.adminUser.update({
      where: { admin_user_id },
      data: {
        username: username || user.username,
        email: encryptedEmail,
        mobile_number: encryptedMobileNumber,
        address: address || user.address,
        isActive: isActive !== undefined ? isActive : user.isActive,
        contact_name: contact_name || user.contact_name,
      },
    });

    res.status(200).json({
      message: "Updated successfully",
    });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: "Server Error" });
  }
};


const getUserByToken = async (req, res) => {
  const admin_user_id = req.user.admin_user_id;
  if (!admin_user_id) {
    return res.send({
      message: "Token does not exist",
    });
  }

  try {
    const user = await prisma.adminUser.findUnique({
      where: {
        admin_user_id: admin_user_id,
      },
      select:{
        username: true,
        contact_name: true,
        email: true,
        mobile_number: true,
        address: true,
        isActive: true,
        role: true,
      }
    });
    if (!user) {
      return res.send({
        message: "User Not Found",
      });
    }

    const decryptEmail = await decrypt(user.email)
    const decryptedMobileNumber = await decrypt(user.mobile_number)

    const userWithDecryptedData = {
      username: user.username,
      contact_name: user.contact_name,
      email: decryptEmail,
      mobile_number: decryptedMobileNumber,
      address: user.address,
      isActive: user.isActive,
      role: user.role,
    };
      
    res.send({
      message: "User Retrieved Successfully",
      data: userWithDecryptedData,
    });
  } catch (err) {
     res.send({
      message: "Error Retrieving User",
      error: err.message,
     })
  }
}

module.exports = {
  addAdminOrVendor,
  deleteVendor,
  updateVendorOrAdmin,
  getUserByToken
};
