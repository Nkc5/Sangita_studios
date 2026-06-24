const prisma = require("../datastore/db");
const { encrypt,decrypt } = require("../utils/cryptoUtil");

const submitContactUsDetails = async (req, res) => {
  const { email, phone_number, message } = req.body;
  if (!email || !phone_number ) {
    return res.status(400).json({ message: "All fields are required" });
  }

  try {

    const encryptedEmail = await encrypt(email);

    const existingContact = await prisma.contactUs.findFirst({
      where: { email: encryptedEmail },
    });

    if (existingContact) {
      return res.status(400).json({ message: "Contact us details already exists for this email" });
    }

    const encryptedPhoneNumber = await encrypt(phone_number);

    const existingPhoneNumber = await prisma.contactUs.findFirst({
      where: { phone_number: encryptedPhoneNumber },
    });

    if (existingPhoneNumber) {
      return res.status(400).json({ message: "Contact us details already exists for this phone number" });
    }

  
    const newContactUs = await prisma.contactUs.create({
      data: {
        email:encryptedEmail,
        phone_number:encryptedPhoneNumber,
        message: message? message : "",
      },
    });
    res.send({
      message: "Contact us details submitted successfully",
    });
  } catch (error) {
    res.send({
      message: "Error submitting contact us details",
      error: error.message,
    });
  }
};

const getAllContacts = async(req, res) => {
    try {
      const contacts = await prisma.contactUs.findMany();

      const decryptAllContacts = contacts.map(contact =>{
        return {
          email: decrypt(contact.email),
          phone_number: decrypt(contact.phone_number),
          message: contact.message,
        }
      })
      res.send({
        message: "All contact us details retrieved successfully",
        data: decryptAllContacts,
      });
    } catch (error) {
      res.send({
        message: "Error retrieving contact us details",
        error: error.message,
      });
    }
  };

  const getContactDetailsById = async (req, res) => {
    const { contact_us_id } = req.params;
    try {
      const contact = await prisma.contactUs.findUnique({
        where: { contact_us_id: contact_us_id},
      });
      if (!contact) {
        return res.status(404).json({ message: "Contact not found" });
      }

      const decryptedContact = {
        email: decrypt(contact.email),
        phone_number: decrypt(contact.phone_number),
        message: contact.message,
      };

      res.send({
        message: "Contact details retrieved successfully",
        data: decryptedContact,
      });
    } catch (error) {
      res.send({
        message: "Error retrieving contact details",
        error: error.message,
      });
    }
  };

  const updateContactDetails = async (req, res) => {
    const { contact_us_id } = req.params;
    const { email, phone, message } = req.body;
    try {
      const updatedContact = await prisma.contactUs.update({
        where: { contact_us_id: contact_us_id },
        data: { email, phone, message },
      });
      if (!updatedContact) {
        return res.status(404).json({ message: "Contact not found" });
      }
      res.send({
        message: "Contact details updated successfully",
        data: updatedContact,
      });
    } catch (error) {
      res.send({
        message: "Error updating contact details",
        error: error.message,
      });
    }
  };

  const deleteContactDetails = async (req, res) => {
    const { contact_us_id } = req.params;
    try {
      const deletedContact = await prisma.contactUs.delete({
        where: { contact_us_id: contact_us_id },
      });
      if (!deletedContact) {
        return res.status(404).json({ message: "Contact not found" });
      }
      res.send({
        message: "Contact details deleted successfully",
        data: deletedContact,
      });
    } catch (error) {
      res.send({
        message: "Error deleting contact details",
        error: error.message,
      });
    }
  };


module.exports = {
  submitContactUsDetails,
  getAllContacts,
  getContactDetailsById,
  updateContactDetails,
  deleteContactDetails,
};
