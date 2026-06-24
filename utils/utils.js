const multer = require("multer");
const aws = require("aws-sdk");
const fs = require("fs");
require("dotenv").config({ path: "../.env" });
const prisma = require("../datastore/db.js");


aws.config.update({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: process.env.AWS_REGION,
  AWS_SDK_LOAD_CONFIG: 1,
});


const s3 = new aws.S3();


const getPaginatedResults = async (model, includeJson, req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const results = await model.findMany({
      where: {},
      orderBy: [],
      skip: skip,
      take: limit,
      include: {
        variants: {
          include: {
            productImages: true,
          },
        },
      },
    });

    const totalDocuments = await model.count();

    console.log('Raw results from database:', results);

    // Process the results to match the desired response format
    const formattedResults = results.map(product => {
      const productName = product.name; // Assuming 'name' is the product name
      const {variants,...rest} = product
      
      // Group variants by color
      const groupedVariants = {};

      // Loop through the variants and group by color
      product.variants.forEach(variant => {
        const color = variant.color;
        
        // Ensure productImages is an object (not an array) and contains image URLs
        const productImages = variant.productImages && variant.productImages.image_urls ? {
          primary_image: variant.productImages.image_urls.primary_image || 'No primary image', // Fallback if no primary image
          additional_images: variant.productImages.image_urls.additional_images.length > 0
            ? variant.productImages.image_urls.additional_images
            : 'No additional images available', // Fallback if no additional images
        } : { 
          primary_image: 'No primary image', 
          additional_images: 'No additional images available'
        };

        // If the color doesn't exist in the groupedVariants object, add it
        if (!groupedVariants[color]) {
          groupedVariants[color] = {
            color,
            productImages,
            variants: [],
          };
        }

        // Add the current variant's details to the corresponding color group
        groupedVariants[color].variants.push({
          size: variant.size,
          quantity: variant.sku, // Assuming `sku` is the quantity
          price: variant.price,
          discountedPrice: variant.discounted_price,
        });
      });

      // Convert groupedVariants object to an array
      const variations = Object.values(groupedVariants);

      return {
        product: rest,
        variations,
      };
    });

    console.log(JSON.stringify(formattedResults, null, 2));

    res.json({
      totalDocuments,
      currentPage: page,
      totalPages: Math.ceil(totalDocuments / limit),
      results: formattedResults,
    });
  } catch (error) {
    throw new Error(error.message);
    // console.log(error),
    //   res.status(500).send({
    //     error: "Server Error",
    //     data: error.message,
    //   });
  }
};








const searchRecords = async (model, searchTerm, fields) => {
  try {
    if (!searchTerm) {
      throw new Error("Search term is required");
    }

    const searchConditions = fields.map((field) => ({
      [field]: { contains: searchTerm, mode: "insensitive" },
    }));

    const records = await model.findMany({
      where: {
        OR: searchConditions,
      },
    });

    return records;
  } catch (err) {
    throw new Error(err.message);
  }
};


const uploadImage = async (file,model,name) => {
  if (!file) {
    throw new Error("No file uploaded");
  }

  const params = {
    Bucket: process.env.S3_BUCKET_NAME,
    Key: `${model}/${name}-${file.fieldname}-${file.originalname}`,
    Body: file.buffer,
    ContentType: file.mimetype,
  };

  return new Promise((resolve, reject) => {
    s3.upload(params, (err, data) => {
      if (err) {
        console.error("Upload error:", err);
        return reject(new Error("Upload error"));
      }

      console.log("File uploaded successfully:", data.Location);
      resolve(data.Location); 
    });
  });
};

const cleanBlacklistedTokens = async () => {
  try {
    const result = await prisma.blacklistedToken.deleteMany({
      where: {
        blacklistedAt: {
          lt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) 
        }
      }
    });
    console.log(`Cleaned ${result.count} expired blacklisted tokens.`);
  } catch (error) {
    console.error("Error cleaning blacklisted tokens:", error);
  }
};

module.exports = {
  getPaginatedResults,
  searchRecords,
  uploadImage,
  cleanBlacklistedTokens 
};
