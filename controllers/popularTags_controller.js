const prisma = require("../datastore/db");
const CustomError = require('../utils/customError');

class PopularTags {
  trackSearch = async (req, res) => {
    let { keyword } = req.query;

    try {
      keyword = keyword.toLowerCase().trim();

      const response = await prisma.popularTags.upsert({
        where: { keyword },
        update: { searchCount: { increment: 1 } },
        create: { keyword },
      });

      return res.status(200).send({
        error: false,
        message: "Search tracked successfully",
        data: response,
      });
    } catch (error) {
      console.log(error);
      return res.status(400).send({
        error: true,
        message: error.message,
        data: [],
      });
    }
  };

  getPopularTags = async (req, res) => {
    try {
      const response = await prisma.popularTags.findMany({
        orderBy: {
          searchCount: "desc",
        },
        take: 15,
      });

      return res.status(200).send({
        error: false,
        message: "Popular tags fetched successfully",
        data: response,
      });
    } catch (error) {
      console.log(error);

      return res.status(400).send({
        error: true,
        message: error.message,
        data: [],
      });
    }
  };

  updateTag = async (req, res) => {
    let { tag_id } = req.params;
    let { keyword, description } = req.body;

    try {


      tag_id = String(tag_id).trim();
      keyword = String(keyword).trim();
      description = String(description).trim();

      const isExist = await prisma.popularTags.findUnique({
        where: {
          tag_id,
        },
      });

      if (!isExist) {
        throw new CustomError("no tag found", 404);
      }

      const response = await prisma.popularTags.update({
        where: { tag_id },
        data: req.body,
      });

      return res.status(200).send({
        error: false,
        message: "Tag updated successfully",
        data: response,
      });
    } catch (error) {
      console.log(error);

      return res.status(error.status || 400).send({
        error: true,
        message: error.message || "Failed to update tag",
        data: [],
      });
    }
  };

  deleteTags = async (req, res) => {
    let { tag_id } = req.params;

    try {

      tag_id = String(tag_id).trim();

      await prisma.popularTags.delete({
        where: {
          tag_id,
        },
      });

      return res.status(200).send({
        error: false,
        message: "Tag deleted successfully",
        data: [],
      });
    } catch (error) {
      console.log(error);

      return res.status(400).send({
        error: true,
        message: error.message,
        data: [],
      });
    }
  };

  getProductsByTags = async (req, res) => {
    let { keyword } = req.query;

    try {

      keyword = String(keyword).trim();

      const tag = await prisma.popularTags.findUnique({
        where: {
          keyword,
        },
      });

      if (!tag) {
        throw new CustomError("no tag found!", 404);
      }

      const products = await prisma.products.findMany({
        where: { tag_id: tag.tag_id },
      });

      return res.status(200).send({
        error: false,
        message: "successfully fetched products",
        data: products,
      });
    } catch (error) {
      console.log(error);

      return res.status(error.status || 400).send({
        error: true,
        message: error.message || "An error occurred while fetching products",
        data: [],
      });
    }
  };

  updateViewCount = async (req, res) => {
    let { subcategory_id } = req.params;

    try {

      subcategory_id = String(subcategory_id).trim();
      
      const subcategory = await prisma.subCategory.findUnique({
        where: { subcategory_id },
        include: {
          category: {
            select: {
              category_id: true,
            },
          },
        },
      });


      if (!subcategory || !subcategory.category) {
        throw new CustomError("Subcategory or category not found!", 404);
      }

      const categoryId = subcategory.category.category_id;

     const updatedCategory = await prisma.category.update({
        where: { category_id: categoryId },
        data: {
          view_count: {
            increment: 1,
          },
        },
      });

      return res.status(200).send({
        error: false,
        message: "View count incremented successfully",
        data: updatedCategory,
      });
    } catch (error) {
      console.log(error);

      return res.status(error.status || 400).send({
        error: true,
        message: error.message || "An error occurred",
        data: [],
      });
    }
  };
}

module.exports = PopularTags;
