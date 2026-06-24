const prisma = require("../datastore/db");
const { decrypt, encrypt } = require("../utils/cryptoUtil");
const { getPaginatedResults, searchRecords } = require("../utils/utils");

const createUser = async (req, res) => {
  try {
    const saveUser = await prisma.user.create({
      data: {
        email: "nagasaichalla307@gmail.com",
      },
    });
    console.log("User created: ", saveUser);
    res.send({
      message: "user has been created",
      data: saveUser,
    });
  } catch (e) {
    console.error("Error creating user: ", e.message);
    res.status(500).send({
      error: e.message,
    });
  }
};

const getAllUsers = async (req, res) => {
  try {
    const includeJson = {}
    await getPaginatedResults(prisma.user,includeJson, req, res);
  } catch (e) {
    res.send({
      message: "Error Retrieving Users",
      error: e.message,
    });
  }
};

const searchUsers = async (req, res) => {
  try {
    const { search } = req.query;

    const users = await searchRecords(prisma.user, search, [
      "first_name",
      "last_name",
      "email",
    ]);

    res.send({
      message: "success",
      results: users,
    });
  } catch (err) {
    console.error("Error while searching users:", err);
    res.status(500).send({
      status: "error",
      message: err.message,
    });
  }
};

const getUserByToken = async (req, res) => {
  const user_id = req.user.user_id;
  if (!user_id) {
    return res.send({
      message: "Token does not exist",
    });
  }

  try {
    const user = await prisma.user.findUnique({
      where: {
        user_id: user_id,
      },
      select:{
        user_id:true,
        first_name: true,
        last_name: true,
        email: true,
        mobile_number: true,
        reward_points:true
      }
    });
    if (!user) {
      return res.send({
        message: "User Not Found",
      });
    }

    let decryptedEmail 

    if(user.email === null) {
      decryptedEmail = user.email;
    } else {
     decryptedEmail = decrypt(user.email);
    }

    const decryptedMobileNumber = decrypt(user.mobile_number);

    const decryptedUser = {
      ...user,
      email: decryptedEmail,
      mobile_number: decryptedMobileNumber,
    };

    res.send({
      message: "User Retrieved Successfully",
      data: decryptedUser,
    });
  } catch (err) {
     res.send({
      message: "Error Retrieving User",
      error: err.message,
     })
  }
}

const getUserById = async (req, res) => {
  const { user_id } = req.params;
  try {
    const user = await prisma.user.findUnique({
      where: { user_id: user_id },
    });

    if (!user) {
      return res.send({
        message: "User Not Found",
      });
    }

    res.send({
      message: "User Retrieved Successfully",
      data: user,
    });
  } catch (e) {
    res.send({
      message: "Error Retrieving User",
      error: e.message,
    });
  }
};

const updateUserById = async (req, res) => {
  const { first_name, last_name, email } = req.body;
  const user_id = req.user.user_id;

  if (!email &&!first_name &&!last_name) {
    return res.status(400).json({
      message: "At least one field should be provided to update",
    });
  }

  try {
    let encryptEmail;

    if(email){
     encryptEmail = await encrypt(email)
    }else{
      encryptEmail = null;
    }
    
    const updatedUser = await prisma.user.update({
      where: { user_id: user_id },
      data: {
        first_name: first_name,
        last_name: last_name,
        email: encryptEmail ,
      },
    });

    res.send({
      message: "User Updated Successfully"
    });
  } catch (e) {
    res.send({
      message: "Error Updating User",
      error: e.message,
    });
  }
};

const updateMultipleUsers = async (req, res) => {
  const { user_ids, first_name, last_name, email, mobile_number } = req.body;

  try {
    const updatedUsers = await prisma.user.updateMany({
      where: { user_id: { in: user_ids } },
      data: {
        first_name: first_name,
        last_name: last_name,
        email: email,
        mobile_number: mobile_number,
      },
    });

    res.send({
      message: "Users Updated Successfully",
      updatedCount: updatedUsers.count,
    });
  } catch (e) {
    res.send({
      message: "Error Updating Users",
      error: e.message,
    });
  }
};

const deleteUserById = async (req, res) => {
  const { user_id } = req.params;

  try {
    await prisma.user.delete({
      where: { user_id: user_id },
    });

    res.send({
      message: "User Deleted Successfully",
    });
  } catch (e) {
    res.send({
      message: "Error Deleting User",
      error: e.message,
    });
  }
};

const deleteMultipleUsers = async (req, res) => {
  const { user_ids } = req.body; 

  try {
    await prisma.user.deleteMany({
      where: {
        user_id: {
          in: user_ids,
        },
      },
    });

    res.send({
      message: "Users Deleted Successfully",
    });
  } catch (e) {
    res.send({
      message: "Error Deleting Users",
      error: e.message,
    });
  }
};

module.exports = {
  searchUsers,
  createUser,
  getAllUsers,
  getUserById,
  updateUserById,
  updateMultipleUsers,
  deleteUserById,
  deleteMultipleUsers,
  getUserByToken
};
