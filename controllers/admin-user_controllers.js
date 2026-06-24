const prisma = require("../datastore/db");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { encrypt, decrypt } = require("../utils/cryptoUtil");

const addUser = async (req, res) => {
  const { username,contact_name, mobile_number, address, email, password ,role} = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: "Email and Password fields are required" });
  }

  try {
    let encryptMobile;

    const encryptEmail = await encrypt(email);

    if(mobile_number) {
      encryptMobile = await encrypt(mobile_number);
    }else{
      encryptMobile = mobile_number;
    }

    const existingUser = await prisma.adminUser.findFirst({
      where: {
        email: encryptEmail,
      },
    });

    if (existingUser) {
      return res.status(400).json({ message: "User already exists" });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await prisma.adminUser.create({
      data: {
        username,
        contact_name,
        email:encryptEmail,
        passwordHash: passwordHash,
        role,
        mobile_number:encryptMobile,
        address,
      },
    });
    res.send({
        status: "success",
        message: "User created successfully",
        user,
    });
  } catch (error) {
    res.send({
      status: "error",
      message: error.message,
    });
  }
};

const loginAdminUser = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: "All fields are required" });
  }

  try {

    const encryptedEmail = await encrypt(email);

    const user = await prisma.adminUser.findFirst({
      where: {
        email: encryptedEmail,
      },
    });

    if (!user) {
      return res.status(400).json({ message: "User not found" });
    }

    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);

    if (!isPasswordValid) {
      return res.status(400).json({ message: "Invalid password" });
    }
    
    const decryptEmail = await decrypt(user.email)

    const token = jwt.sign(
      { 
        admin_user_id: user.admin_user_id, 
        email: decryptEmail,
        role: user.role
      },
      process.env.JWT_SECRET
    );

    res.json({
      message: "Login successful",
      token: token
    });
  } catch (e) {
    res.status(500).json({ message: "Server error" });
  }
};

const viewAllAdminandVendors = async(req, res) => {
  try {
    const adminUsers = await prisma.adminUser.findMany({
      where: {
        role: "admin",
      },
      select: {
        admin_user_id: true,
        contact_name:true,
        username: true,
        email: true,
        mobile_number: true,
        address: true,
        role: true,
        isActive: true
      }
    });
    const vendors = await prisma.adminUser.findMany({
      where: {
        role: "vendor",
      },
      select: {
        admin_user_id: true,
        username: true,
        contact_name:true,
        email: true,
        mobile_number: true,
        address: true,
        role: true,
        isActive: true
      }
    });

    const decryptedAdminUsers = adminUsers.map((admin) => ({
      ...admin,
      email: decrypt(admin.email),
      mobile_number: decrypt(admin.mobile_number),
    }));

   
    const decryptedVendors = vendors.map((vendor) => ({
      ...vendor,
      email: decrypt(vendor.email),
      mobile_number: decrypt(vendor.mobile_number),
    }));

    const adminsAndVendors = [...decryptedAdminUsers, ...decryptedVendors];


    res.json({
      message: "All admins and vendors retrieved successfully",
      data:adminsAndVendors,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Server error" });
  }
}

const viewAdmin = async (req, res) => {
  const { admin_user_id } = req.params;
  if(!admin_user_id){
    return res.status(400).json({ message: "User id is required" });
  }

  try{
  const adminUsers = await prisma.adminUser.findFirst({
    where: {
      admin_user_id: admin_user_id
    },
    select: {
      admin_user_id: true,
      contact_name:true,
      username: true,
      email: true,
      mobile_number: true,
      address: true,
      role: true,
      isActive: true
    }
  })
  if(!adminUsers){
    return res.status(404).json({ message: "Admin user not found" });
  }

  const decryptedAdminUsers = {
   ...adminUsers,
    email: decrypt(adminUsers.email),
    mobile_number: decrypt(adminUsers.mobile_number),
  };

  res.json({
    message: "Admin user retrieved successfully",
    data: decryptedAdminUsers,
  });
  }catch(e){
    res.status(500).json({ message: "Server error" });
  }

}

const getPendingProducts = async (req, res) => {
  try {
    const products = await prisma.products.findMany({
      where: {
        status: "pending",
      },
      select: {
        name: true,
        product_id:true,
        product_code: true,
        status: true,
        vendor: { 
          select: {
            username: true,
            contact_name: true,
          },
        },
      },
    });

    return res.status(200).json({
      message: "Pending products fetched successfully",
      data: products,
    });
  } catch (error) {
    console.error("Error fetching pending products:", error.message);
    return res.status(500).json({
      message: "Error fetching pending products",
      error: error.message,
    });
  }
};

const vendorProducts = async (req,res) => {
  const admin_user_id = req.user.admin_user_id;
    if(!admin_user_id) {
    return res.status(400).json({ message: "Vendor id is required" });
  }


  try{
    const products = await prisma.products.findMany({
      where: {
        vendor: { admin_user_id: admin_user_id }
      },
      select: {
        product_id: true,
        name: true,
        product_code: true,
        status: true,
        created_at:true,
        updated_at:true,
        vendor: { 
          select: {
            username: true,
            contact_name: true,
          },
        },
      },
    });
    return res.status(200).json({
      message: "Vendor products fetched successfully",
      data: products,
    });
    
  }catch(e){
    console.error("Error fetching vendor products:", error.message);
    return res.status(500).json({
      message: "Error fetching vendor products",
      error: error.message,
    });
  }
}
  
module.exports = {
  addUser,
  loginAdminUser,
  viewAllAdminandVendors,
  viewAdmin,
  getPendingProducts,
  vendorProducts
};
