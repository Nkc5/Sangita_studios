const prisma = require("../datastore/db");
const { encrypt,decrypt } = require("../utils/cryptoUtil");
const { getPaginatedResults } = require("../utils/utils");

const createSubscription = async (req, res) => {
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({ status: "error", message: "email is missing" });
  }

  try {
    const encryptEmail = await encrypt(email)

    const subscription = await prisma.newsletter.findFirst({
      where:{
        email:encryptEmail
      }
    })

    if (subscription) {
      return res
       .status(400)
       .json({ status: "error", message: "Already subscribed with these email" });
    }

    const newSubscription = await prisma.newsletter.create({
      data: {
        email:encryptEmail,
      },
    });
    res.status(201).json({ status: "success", data: newSubscription });
  } catch (error) {
    res.status(400).json({ status: "error", message: error.message });
  }
};

const getAllSubscriptions = async (req, res) => {
  try {
    const includeJson = {};
    await getPaginatedResults(prisma.newsletter, includeJson, req, res);
  } catch (error) {
    res.status(400).json({ status: "error", message: error.message });
  }
};

const getSubscriptionById = async (req, res) => {
  const { email } = req.params;

  if (!email) {
    return res.status(400).json({ status: "error", message: "Missing email" });
  }

  const encryptEmail = await encrypt(email)

  try {
    const subscription = await prisma.newsletter.findFirst({
      where: { email: encryptEmail },
    });

    if (!subscription) {
      return res
        .status(404)
        .json({ status: "error", message: "Subscription not found" });
    }

    res.status(200).json({ status: "success", data: subscription });
  } catch (error) {
    res.status(400).json({ status: "error", message: error.message });
  }
};

const updateSubscription = async (req, res) => {
  const { newsletter_id } = req.params;
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({ status: "error", message: "Missing email" });
  }

  if(!newsletter_id){
    return res.status(400).json({ status: "error", message: "Missing newsletter_id" }); 
  }

  try {

    const encryptEmail = await encrypt(email)

    const subscription = await prisma.newsletter.findFirst({
      where: { email:encryptEmail },
    });

    if (subscription) {
      return res
       .status(404)
       .json({ status: "error", message: "Already subscribed with these email" });
    }

    const updatedSubscription = await prisma.newsletter.update({
      where: { newsletter_id: newsletter_id },
      data: { encryptEmail },
    });
    res.status(200).json({ status: "success", data: updatedSubscription });
  } catch (error) {
    res.status(400).json({ status: "error", message: error.message });
  }
};

const deleteSubscription = async (req, res) => {
    const { email } = req.params;
  
    try {
      const getSubscriptionById = await prisma.newsletter.findFirst({
        where: { email: email },
      });
  
      if (!getSubscriptionById) {
        return res.status(404).json({ status: "error", message: "Subscription not found" });
      }
  
      await prisma.newsletter.delete({
        where: { newsletter_id: getSubscriptionById.newsletter_id },
      });
  
      return res
        .status(200)
        .json({ status: "success", message: "Subscription deleted" });
    } catch (error) {
      console.error("Error deleting subscription:", error.message);
      return res.status(400).json({ status: "error", message: error.message });
    }
  };
  

module.exports = {
  createSubscription,
  getAllSubscriptions,
  getSubscriptionById,
  updateSubscription,
  deleteSubscription,
};
