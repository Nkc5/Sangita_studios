const prisma = require("../datastore/db");
const aws = require("aws-sdk");


aws.config.update({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: process.env.AWS_REGION,
  AWS_SDK_LOAD_CONFIG: 1,
});

const s3 = new aws.S3();
const createMultipleImageLinks = async (req, res) => {
  
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: "files array is required" });
    }
  
    try {
      const uploadPromises = req.files.map((file) => {
        const params = {
          Bucket: process.env.S3_BUCKET_NAME,
          Key: `gallery/${Date.now()}-${file.originalname}`,
          Body: Buffer.from(file.buffer, "base64"), 
          ContentType: file.mimetype,
        };
  
        return new Promise((resolve, reject) => {
          s3.upload(params, (err, data) => {
            if (err) {
              console.error("Upload error:", err);
              return reject(new Error("Upload error"));
            }
            resolve(data.Location); 
          });
        });
      });
  
      const uploadedLinks = await Promise.all(uploadPromises);
  
      const galleryData = uploadedLinks.map((link) => ({ image_url: link }));
  
      const newGalleryLinks = await prisma.gallery.createMany({
        data: galleryData,
      });
  
      res.json({
        message: "Gallery image links created successfully",
        data: newGalleryLinks,
      });
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Error creating gallery image links" });
    }
  };
  

const getAllImageLinks = async (req, res) => {
    try{
    const links = await prisma.gallery.findMany({
        select: {
            image_id:true,
            image_url: true,
        }
    });
    res.json({
        status: "success",
        data: links
    });
    }catch(error){
        console.error(error);
        res.status(500).json({ error: "Error fetching Image links" });
    }
}

const deleteImageLink = async (req, res) => {
  try {

    const imageRecords = await prisma.gallery.findMany();

    if (imageRecords.length === 0) {
      return res.status(404).json({ error: "No gallery images found" });
    }

    const bucketName = process.env.S3_BUCKET_NAME;


    for (const imageRecord of imageRecords) {
      const imageUrl = imageRecord.image_url;
      const key = imageUrl.replace(`https://${bucketName}.s3.${process.env.AWS_REGION}.amazonaws.com/`, "");

      if (!key) {
        console.error(`Could not extract S3 key from image URL: ${imageUrl}`);
        continue; 
      }

      const params = {
        Bucket: bucketName,
        Key: key,
      };

      try {
        await new Promise((resolve, reject) => {
          s3.deleteObject(params, (err, data) => {
            if (err) {
              console.error(`Error deleting file from S3 for key: ${key}`, err);
              return reject(new Error("Failed to delete file from S3"));
            }
            resolve(data);
          });
        });

        await prisma.gallery.delete({
          where: {
            image_id: imageRecord.image_id,
          },
        });
      } catch (err) {
        console.error(`Error processing image with ID: ${imageRecord.image_id}`, err);
      }
    }

    res.json({
      status: "success",
      message: "All gallery images deleted successfully",
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({
      error: true,
      message: "Error deleting all gallery images",
    });
  }
};
  
module.exports = {
    createMultipleImageLinks,
    getAllImageLinks,
    deleteImageLink
}