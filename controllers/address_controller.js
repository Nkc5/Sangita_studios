const { all } = require("axios");
const prisma = require("../datastore/db");
const { getPaginatedResults, searchRecords } = require("../utils/utils");
const { encrypt,decrypt } = require("../utils/cryptoUtil");

const createAddress = async (req, res) => {
  const {
    address_title,
    mobile_number,
    city,
    country,
    state,
    zip_code,
    address,
  } = req.body;

  const user_id = req.user.user_id;
  try {

    let encryptMobileNumber

    if(mobile_number){ 
    encryptMobileNumber = await encrypt(mobile_number);
    }else{
      encryptMobileNumber = mobile_number;
    }

    const saveAddress = await prisma.address.create({
      data: {
        address_title,
        mobile_number:encryptMobileNumber,
        city,
        country,
        state,
        zip_code,
        address,
        user_id,
      },
    });
    console.log("Address created: ", saveAddress);
    res.send({
      message: "Address has been created"
    });
  } catch (e) {
    console.error("Error creating address: ", e.message);
    res.status(500).send({
      error: e.message,
    });
  }
};

const getAllAddresses = async (req, res) => {
  const user_id = req.user.user_id;
  try {
    const allAddresses = await prisma.address.findMany({
      where: { user_id },
    });

    const decryptedAddresses = await allAddresses.map(address =>{
      return {
        address_id: address.address_id,
        address_title: address.address_title,
        mobile_number: decrypt(address.mobile_number),
        city: address.city,
        country: address.country,
        state: address.state,
        zip_code: address.zip_code,
        address: address.address,
        user_id: address.user_id,
      }
    })
    res.send({
      message: "Addresses retrieved successfully",
      data: decryptedAddresses,
    });

  } catch (e) {
    res.send({
      message: "Error Retrieving Addresses",
      error: e.message,
    });
  }
};

const searchAddresses = async (req, res) => {
  try {
    const { search } = req.query;

    const addresses = await searchRecords(prisma.address, search, [
      "first_name",
      "last_name",
      "email",
      "city",
      "state",
      "country",
      "address",
      "location_mark",
    ]);

    res.send({
      status: "success",
      results: addresses,
    });
  } catch (err) {
    console.error("Error while searching addresses:", err);
    res.status(500).send({
      status: "error",
      message: err.message,
    });
  }
};

const getAddressById = async (req, res) => {
  const { address_id } = req.params;
  try {
    const address = await prisma.address.findUnique({
      where: { address_id: address_id },
    });

    const decrypedAddress = {
      address_id: address.address_id,
      address_title: address.address_title,
      mobile_number: decrypt(address.mobile_number),
      city: address.city,
      country: address.country,
      state: address.state,
      zip_code: address.zip_code,
      address: address.address,
      user_id: address.user_id,
    }

    if (!address) {
      return res.send({
        message: "Address Not Found",
      });
    }

    res.send({
      message: "Address Retrieved Successfully",
      data: decrypedAddress,
    });
  } catch (e) {
    res.send({
      message: "Error Retrieving Address",
      error: e.message,
    });
  }
};

const updateAddressById = async (req, res) => {
  const { address_id } = req.params;
  const {
    mobile_number,
    city,
    country,
    state,
    zip_code,
    address,
    address_title,
  } = req.body;

  if (!mobile_number &&!city &&!country &&!state &&!zip_code &&!address &&!address_title) {
    return res
     .status(400)
     .json({ message: "At least one field needs to be updated" });
  }

  try {

    const address = await prisma.address.findUnique({
      where: { address_id: address_id },
    });

    if (!address) {
      return res.status(404).json({ message: "Address not found" });
    }

    let encryptMobileNumber

    if(mobile_number){ 
    encryptMobileNumber = await encrypt(mobile_number);
    }else{
      encryptMobileNumber = mobile_number;
    }

    const updatedAddress = await prisma.address.update({
      where: { address_id: address_id },
      data: {
        mobile_number:encryptMobileNumber || address.mobile_number,
        city,
        country,
        state,
        zip_code,
        address,
        address_title,
      },
    });

    res.send({
      message: "Address Updated Successfully",
      data: updatedAddress,
    });
  } catch (e) {
    res.send({
      message: "Error Updating Address",
      error: e.message,
    });
  }
};

const updateMultipleAddresses = async (req, res) => {
  const {
    address_ids,
    address_title,
    mobile_number,
    city,
    country,
    state,
    zip_code,
    address,
  } = req.body;

  try {
    const updatedAddresses = await prisma.address.updateMany({
      where: { address_id: { in: address_ids } },
      data: {
        mobile_number,
        address_title,
        city,
        country,
        state,
        zip_code,
        address,
      },
    });

    res.send({
      message: "Addresses Updated Successfully",
      updatedCount: updatedAddresses.count,
    });
  } catch (e) {
    res.send({
      message: "Error Updating Addresses",
      error: e.message,
    });
  }
};

const deleteAddressById = async (req, res) => {
  const { address_id } = req.params;

  try {
    await prisma.address.delete({
      where: { address_id: address_id },
    });

    res.send({
      message: "Address Deleted Successfully",
    });
  } catch (e) {
    res.send({
      message: "Error Deleting Address",
      error: e.message,
    });
  }
};

const deleteMultipleAddresses = async (req, res) => {
  const { address_ids } = req.body;

  try {
    await prisma.address.deleteMany({
      where: {
        address_id: {
          in: address_ids,
        },
      },
    });

    res.send({
      message: "Addresses Deleted Successfully",
    });
  } catch (e) {
    res.send({
      message: "Error Deleting Addresses",
      error: e.message,
    });
  }
};

module.exports = {
  searchAddresses,
  createAddress,
  getAllAddresses,
  getAddressById,
  updateAddressById,
  updateMultipleAddresses,
  deleteAddressById,
  deleteMultipleAddresses,
};
