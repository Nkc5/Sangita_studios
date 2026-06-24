const prisma = require("../datastore/db");
const fs = require("fs");
const XLSX = require("xlsx");
const CustomError = require("../utils/customError.js");
const ExcelJS = require("exceljs");
const uploadImage = require("../utils/utils.js");
const aws = require("aws-sdk");
aws.config.update({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: process.env.AWS_REGION,
  AWS_SDK_LOAD_CONFIG: 1,
});

const s3 = new aws.S3();

const multipleProductsUpload = async (req, res) => {
  if (!req.file) {
    return res.status(400).send("No file uploaded");
  }

  try {
    // Step 1: Parse the Excel file
    const workbook = XLSX.read(req.file.buffer, { type: "buffer" });
    const worksheet = workbook.Sheets[workbook.SheetNames[0]];
    const products = XLSX.utils.sheet_to_json(worksheet);

    const productData = products.map((row) => {
      const modifiedRow = {};
      Object.keys(row).forEach((key) => {
        const newKey = key.replace(/\s+/g, "_"); // Replace spaces with underscores
        modifiedRow[newKey] = row[key];
      });

      console.log("modifiedRow", modifiedRow);

      return {
        product_code: modifiedRow.Product_Code,
        name: modifiedRow.Product_Name,
        description: modifiedRow.Product_Description,
        discounted_percentage: parseFloat(modifiedRow["Discount_Percentage"]),
        manufacturer: modifiedRow.Manufacturer,
        fabric: modifiedRow["Fabric/Material"],
        return_policy: modifiedRow["Return_Policy"],
        new_arrival: modifiedRow["New_Arrival_Product:_(Yes/No)"].toLowerCase(),
        color: modifiedRow.Colour,
        size: modifiedRow.Size || "free",
        price: parseFloat(modifiedRow.Price),
        quantity: parseInt(modifiedRow.Quantity, 10),
        category: modifiedRow.Product_Category,
        sub_category: modifiedRow.Product_Subcategory,
        inclusions:
          modifiedRow["Product_Inclusions_(Blouse_piece,_Dupatta_etc)"],
        luxury_product: modifiedRow["Luxury_Product:_(Yes/No)"].toLowerCase(),
      };
    });

    // Step 2: Extract embedded images using ExcelJS
    const workbookExcelJS = new ExcelJS.Workbook();
    await workbookExcelJS.xlsx.load(req.file.buffer);

    const images = workbookExcelJS.media;
    console.log("images", images);

    const uploadedImages = [];
    if (images.length > 0) {
      for (const [index, image] of images.entries()) {
        const { buffer, name, extension } = image;

        const product = productData[index]; // Select product by loop index

        console.log("Number of products parsed:", productData.length);
        console.log("Number of images extracted:", images.length);

        if (!product) {
          console.warn(`No matching product found for image at index ${index}`);
          continue;
        }

        // Handle if product is undefined (in case of a mismatch in counts)
        const colorPart = product?.color
          ? product.color.replace(/\s+/g, "-").toLowerCase()
          : "unknown-color";

        const fileName = `${name}-${colorPart}-${Date.now()}.${
          extension || "jpg"
        }`;

        const imageUrl = await uploadToS3(buffer, fileName, extension);
        uploadedImages.push({ name, color: colorPart, imageUrl });
      }
    }

    // Step 3: Save data to the database

    for (let index = 0; index < productData.length; index++) {
      const product = productData[index];
      const {
        color,
        size,
        price,
        quantity,
        discounted_percentage,
        product_code,
        category,
        sub_category,
        ...rest
      } = product;
      const discountedPrice = price - (price * discounted_percentage) / 100;

      const uploadedImage = uploadedImages[index];


      // if (index >= uploadedImages.length) {
      //   console.error(`No image uploaded for product at index ${index}`);
      //   continue; // Skip this product if no image exists
      // }

      if (!uploadedImage || !uploadedImage.imageUrl) {
        console.error(`No image found for product at index ${index}`);
        continue; // Skip if no image is available
      }


      const categories = await prisma.category.findFirst({
        where: {
          name: {
            contains: productData[index].category.trim(),
            mode: "insensitive",
          },
        },
      });

      const subCategories = await prisma.subCategory.findFirst({
        where: {
          name: {
            contains: productData[index].sub_category.trim(),
            mode: "insensitive",
          },
        },
      });

      if (!categories) {
        throw new CustomError(
          `Category '${productData[index].category}' not found.`,
          404
        );
      }
      if (!subCategories) {
        throw new CustomError(
          `SubCategory '${productData[index].sub_category}' not found.`,
          404
        );
      }

     
      const existingProduct = await prisma.products.findUnique({
        where: { product_code: product_code },
      });

      if (existingProduct) {
        console.log(
          `Product with code ${product_code} already exists, skipping...`
        );
        continue; // Skip the creation of this product
      }


     

    

      const productImage = await prisma.product_images.create({
        data: {
          product_code: product.product_code,
          image_urls: { primary_image: uploadedImage.imageUrl },
        },
      });

      
      await prisma.products.create({
        data: {
          product_code: product_code.toString(),
          ...rest,
          discounted_percentage: discounted_percentage.toString(),
          image_id: productImage.image_id,
          category_id: categories.category_id,
          subcategory_id: subCategories.subcategory_id,

          variants: {
            create: {
              product_code: product_code.toString(),
              color,
              size,
              price,
              sku: quantity,
              discounted_price: discountedPrice,
              image_id: productImage.image_id,
            },
          },
        },
      });
    }





    const codes = productData.map((p) => p.product_code);

    const response = await prisma.products.findMany({
      where: { product_code: { in: codes } },
      include: {
        variants: {
          include: {
            productImages: true,
          },
        },
      },
    });

    res.status(200).json({
      message: "Products uploaded successfully.",
      data: response,
    });
  } catch (error) {
    console.error("Error uploading products:", error);
    res.status(error.status || 400).send({
      error: true,
      message: error.message || "An error occurred while uploading products.",
      data: [],
    });
  }
};

// Mock `uploadToS3` function
const uploadToS3 = async (buffer, fileName, extension) => {
  const params = {
    Bucket: process.env.S3_BUCKET_NAME,
    Key: `${fileName}`,
    Body: buffer,
    ContentType: extension,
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

module.exports = multipleProductsUpload;
