const prisma = require("../datastore/db");
const CustomError = require("../utils/customError");

const createAfaq = async (req, res) => {
  let { question, answer } = req.body;

  if (!question && !answer) {
    return res.json({ message: "Please enter a question and answer." });
  }

  try {
    const faq = await prisma.fAQ.create({
      data: {
        question,
        answer,
      },
    });

    res.json({ message: "FAQ created successfully" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error creating FAQ" });
  }
};

const getAllFaqs = async (req, res) => {
  try {
    const faqs = await prisma.fAQ.findMany({
      select: {
        faq_id: true,
        question: true,
        answer: true,
      },
    });
    res.json({ message: "All FAQs", data: faqs });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error fetching all FAQs" });
  }
};

const updateFaqs = async (req, res) => {
    const { faq_id } = req.params;
    let { question, answer } = req.body;

    if (!faq_id) {
      return res.json({ message: "Please provide faq_id" });
    }
    
    if (!question &&!answer) {
      return res.json({ message: "Please enter a question and answer." });
    }

    try {
      const faq = await prisma.fAQ.update({
        where: { faq_id },
        data: {
          question,
          answer,
        },
      });
      res.json({ message: "FAQ updated successfully"});
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Error updating FAQ" });
    }
}

const deleteFaqs = async (req, res) => {
    const { faq_id } = req.params;
    if (!faq_id) {
      return res.json({ message: "Please provide faq_id" });
    }
    try {
      const faq = await prisma.fAQ.delete({
        where: { faq_id },
      });
      res.json({ message: "FAQ deleted successfully"});
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Error deleting FAQ" });
    }
}

module.exports = {
    createAfaq,
    getAllFaqs,
    updateFaqs,
    deleteFaqs,
 };
