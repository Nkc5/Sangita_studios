const prisma = require("../datastore/db");
const CustomError = require('../utils/customError');
const { getPaginatedResults } = require("../utils/utils");
require('dotenv').config();
const AWS = require('aws-sdk');

AWS.config.update({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: process.env.AWS_REGION
});

const s3 = new AWS.S3();



class Category {
  createCategory = async (req, res) => {
    let { name } = req.body;

    try {
      if (!name) {
        throw new CustomError("must provide name", 404);
      }

      name = name.toLowerCase().trim();

      const isExist = await prisma.category.findFirst({
        where : {
          name
        }
      });

      if(isExist){
        throw new CustomError("category already exist", 400);
      }

      const response = await prisma.category.create({
        data: {
          name: name,
        },
      });

      return res.status(200).send({
        error: false,
        message: "Category created successfully",
        data: [response],
      });
    } catch (error) {
      console.log(error);
      return res.status(error.status || 400).send({
        error: true,
        message: error.message,
        data: [],
      });
    }
  };




  creatSubCategories = async (req, res) => {
    let { category_id, subCategories } = req.body;

    console.log("body", req.body);

    subCategories = JSON.parse(subCategories);


    try {



      category_id = String(category_id).trim();

      if (!Array.isArray(subCategories)) {
        throw new CustomError("subCategories should be an array.", 400);
      }

      const category = await prisma.category.findUnique({
        where: {
          category_id,
        },
      });

      if (!category) {
        throw new CustomError("Category not found", 404);
      }

      const existingSubCategories = await prisma.subCategory.findMany({
        where: {
          name: {
            in: subCategories.map(name => name),
          },
        },
      });

      if (existingSubCategories.length > 0) {
        throw new CustomError('One or more subcategories already exist.', 400);
      }


      const uploadPromises = req.files.map((file, i) => {
        const params = {
          Bucket: process.env.S3_BUCKET_NAME,
          Key: `category/${category.name}/${subCategories[i]}`,
          Body: file.buffer,
          ContentType: file.mimetype,
        };

        return s3.upload(params).promise();
      });
      const results = await Promise.all(uploadPromises);

      console.log("results", results);

      const subCategoryData = subCategories.map((name, i) => ({
        name,
        image : results[i].Location,
        category_id: category_id,
      }));

      const createdSubCategories = await prisma.subCategory.createMany({
        data: subCategoryData,
      });

      return res.status(200).send({
        error: false,
        message: "SubCategories created successfully",
        data: createdSubCategories,

      });

    } catch (error) {
      console.log(error);
      return res.status(error.status || 400).send({
        error: true,
        message: error.message,
        data: [],
      });
    }
  };


  getSubcategory = async(req, res) => {  
    try {
      const subcategories = await prisma.subCategory.findMany({});
      res.send({
        message: "Subcategories retrieved successfully",
        data: subcategories,
      });
      } catch (error) {
        res.status(400).json({
          message: "Error retrieving subcategories",
          error: error.message,
        });
      }    
  }  


 
   getSubcategoryById = async (req, res) => {
    const { subcategory_id } = req.params;
  
    if (!subcategory_id) {
      return res.status(400).json({
        message: "Subcategory ID is required",
      });
    }

   
    try {
      console.log("Subcategory ID received:", subcategory_id);

      const currentDate = new Date();
  
      const subcategory = await prisma.subCategory.findFirst({
        where: {
          subcategory_id,
        },
        select: {
          subcategory_id: true,
          name: true,
          Products: {
            where: {
              status: "approved",
              AND: [
                {
                  OR: [
                    {
                      startDate: { equals: null },
                      endDate: { equals: null },
                    },
                    {
                      AND: [
                        { startDate: { lte: currentDate } },
                        { endDate: { gte: currentDate } },
                      ],
                    },
                  ],
                },
              ],
            
            },
            orderBy: {
              created_at: "desc",
            },
            select: {
              product_id: true,
              name: true,
              discounted_percentage:true,
              variants: {
                take: 1,
                select: {
                  price: true,
                  discounted_price: true,
                  productImages: {
                    select: {
                      image_urls: true,
                    },
                  },
                },
              },
            },
          },
        },
      });
  
      if (!subcategory) {
        console.log("Subcategory not found");
        return res.status(404).json({
          message: "Subcategory not found",
        });
      }
  
      const processedProducts = await Promise.all(
        subcategory.Products.map(async (product) => {
          const review = await prisma.review.findFirst({
            where: {
              product_id: product.product_id,
            },
            include: {
              reviewDetails: true,
            },
          });
  
          const average_rating = review?.average_rating || 0;
          const reviewDetailsCount = review?.reviewDetails?.length || 0;
  
          return {
            ...product,
            Review: {
              average_rating,
              reviewDetailsCount,
            },
          };
        })
      );
  
      const processedSubcategory = {
        ...subcategory,
        Products: processedProducts,
      };
  
      console.log("Subcategory found:", processedSubcategory);
  
      return res.status(200).json({
        message: "Subcategory fetched successfully",
        data: processedSubcategory,
      });
    } catch (e) {
      console.error("Error fetching subcategory:", e);
      return res.status(500).json({
        error: true,
        message: e.message || "An error occurred",
      });
    }
  };  

  getCategoriesforWebsiteHeader = async(req,res) => {
    try {
      const categories = await prisma.category.findMany({
        select: {
          category_id: true,
          name: true,
          subCategory: {
            select: {
              subcategory_id: true,
              name: true,
            }
          }
        },
      });
      res.status(200).json({
        error: false,
        message: "Categories retrieved successfully",
        data: categories,
      })
    } catch (e){
      console.error(e);
      res.status(500).json({
        error: true,
        message: e.message || "An error occurred while fetching categories",
      });
    }
  }


  getCategories = async (req, res) => {
    try {
      const getCategories = await prisma.category.findMany({})
       res.send({
        error: false,
        message: "Categories retrieved successfully",
        data: getCategories,
       })
    } catch (error) {
      console.log(error);
      return res.status(400).send({
        error: true,
        message: error.message,
        data: [],
      });
    }
  };

  getCategoryByID = async (req, res) => {
    let { category_id } = req.params;

    try {

      category_id = String(category_id).trim();

      const response = await prisma.category.findUnique({
        where: {
          category_id,
        },
        include: {
          subCategory: true,
        },
      });

      if (!response) {
        throw new CustomError("Category not found", 404);
      }

      return res.status(200).send({
        error: false,
        message: "Category retrieved successfully",
        data: response,
      });
    } catch (error) {
      console.log(error);
      return res.status(error.status || 400).send({
        error: true,
        message: error.message,
        data: [],
      });
    }
  };

  updateCategory = async (req, res) => {
    let { category_id } = req.params;
    let { name } = req.body;

    try {
      if (!name) {
        throw new Error("must provide name!");
      }

      name = name.toLowerCase().trim();
      category_id = String(category_id).trim();

      const existingCategory = await prisma.category.findUnique({
        where: { category_id },
      });

      if (!existingCategory) {
        throw new CustomError("Category not found", 404);
      }

      const updatedCategory = await prisma.category.update({
        where: { category_id },
        data: { name },
      });

      return res.status(200).send({
        error: false,
        message: "Category updated successfully",
        data: updatedCategory,
      });
    } catch (error) {
      console.log(error);
      return res.status(error.status || 400).send({
        error: true,
        message: error.message,
        data: [],
      });
    }
  };

  updateSubCategory = async (req, res) => {
    let { subcategory_id } = req.params;
    let { name } = req.body;

    try {
      if (!name) {
        throw new CustomError("must provide name!", 404);
      }

      name = name.toLowerCase().trim();
      subcategory_id = String(subcategory_id).trim();

      const existingSubCategory = await prisma.subCategory.findUnique({
        where: { subcategory_id },
      });

      if (!existingSubCategory) {
        throw new CustomError("Subcategory not found", 404);
      }

      const updatedSubCategory = await prisma.subCategory.update({
        where: { subcategory_id },
        data: { name },
      });

      return res.status(200).send({
        error: false,
        message: "Subcategory updated successfully",
        data: updatedSubCategory,
      });
    } catch (error) {
      console.log(error);
      return res.status(error.status || 400).send({
        error: true,
        message: error.message,
        data: [],
      });
    }
  };

  deleteCategory = async (req, res) => {
    let { category_id } = req.params;

    try {

      category_id = String(category_id).trim();

      const existingCategory = await prisma.category.findUnique({
        where: { category_id },
      });

      if (!existingCategory) {
        throw new CustomError("Category not found", 404);
      }

      await prisma.category.delete({
        where: { category_id },
      });

      return res.status(200).send({
        error: false,
        message: "Category deleted successfully",
        data: [],
      });
    } catch (error) {
      console.log(error);
      return res.status(error.status || 400).send({
        error: true,
        message: error.message,
        data: [],
      });
    }
  };

  deleteSubCategory = async (req, res) => {
    let { subcategory_id } = req.params;

    try {

      subcategory_id = String(subcategory_id).trim();

      const existingSubCategory = await prisma.subCategory.findUnique({
        where: { subcategory_id },
      });

      if (!existingSubCategory) {
        throw new CustomError("Subcategory not found", 404);
      }

      await prisma.subCategory.delete({
        where: { subcategory_id },
      });

      return res.status(200).send({
        error: false,
        message: "Subcategory deleted successfully",
        data: [],
      });
    } catch (error) {
      console.log(error);
      return res.status(error.status || 400).send({
        error: true,
        message: error.message,
        data: [],
      });
    }
  };





  
 dressProducts = async (req, res) => {


  try {
  
    const products = await prisma.category.findMany({
      where: {
        name: { contains: "dress", mode: "insensitive" },
      },
      orderBy: {
        created_at: "desc", // latest
      },
      include: {
        Products: {
          include: {
            variants: {
              include: {
                productImages: true, // Include related product images
              },
            },
          },
        },
      },
    });


    return res.status(200).json({
      error: false,
      message: "success",
      data:products
    })

    
  } catch (error) {
    console.log(error);
    return res.status(error.status || 400).send({
      error: true,
      message: error.message,
      data: [],
    });
  }






}





}

module.exports = Category;
