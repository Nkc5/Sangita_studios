const prisma = require("../datastore/db");
const CustomError = require("../utils/customError");
const AWS = require("aws-sdk");

AWS.config.update({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: process.env.AWS_REGION,
});

const s3 = new AWS.S3();

const createHero = async (req, res) => {
  const files = req.files;

  try {
    if (!files || files.length === 0) {
      throw new CustomError("Images not found", 404);
    }

    const uploadedImages = [];

    for (let file of files) {
      const fileName = `hero/${Date.now()}-${file.originalname}`;

      const uploadParams = {
        Bucket: process.env.S3_BUCKET_NAME,
        Key: fileName,
        Body: file.buffer,
        ContentType: file.mimetype,
      };

      // Upload the file to S3
      const uploadResult = await s3.upload(uploadParams).promise();

      uploadedImages.push(uploadResult.Location);
    }

    
    for (let key of uploadedImages) {
      await prisma.hero.createMany({
        data: {
          image: key,
        },
      });
    }

    return res.status(200).json({
      error: false,
      message: "Images uploaded successfully",
      data: uploadedImages,
    });
  } catch (error) {
    console.log(error);
    return res.status(error.status || 400).json({
      error: true,
      message: error.message || "something went wrong",
      data: [],
    });
  }
};

const getHero = async (req, res) => {
  try {
    const images = await prisma.hero.findMany({});

    return res.status(200).json({
      error: false,
      message: "success",
      data: images,
    });
  } catch (error) {
    console.log(error);
    return res.status(error.status || 400).json({
      error: true,
      message: error.message || "something went wrong",
      data: [],
    });
  }
};



const deleteHero = async (req, res) => {
  try {

    const {hero_id} = req.params;

    const response = await prisma.hero.delete({
      where: {hero_id:hero_id}
    });

    return res.status(200).json({
      error: false,
      message: "hero section deleted successfully",
    });
  } catch (error) {
    console.log(error);
    return res.status(error.status || 400).json({
      error: true,
      message: error.message || "something went wrong",
      data: [],
    });
  }
};




const createMarqueue = async (req, res) => {
  const { arr } = req.body;

  try {
    if (!arr || arr.length === 0 || !Array.isArray(arr)) {
      throw new CustomError("arr must be an array", 400);
    }

    const data = arr.map((text) => ({ text }));

    // await prisma.marqueue.deleteMany({});

    const response = await prisma.marqueue.createMany({
      data: data,
    });

    return res.status(200).json({
      error: false,
      message: "success",
      data: response,
    });
  } catch (error) {
    console.log(error);
    return res.status(error.status || 400).json({
      error: true,
      message: error.message || "something went wrong",
      data: [],
    });
  }
};

const getMarqueue = async (req, res) => {
  try {
    const response = await prisma.marqueue.findMany({
      select: {
        marqueue_id: true,
        text: true,
      },
    });

    return res.status(200).json({
      error: false,
      message: "success",
      data: response,
    });
  } catch (error) {
    console.log(error);
    return res.status(error.status || 400).json({
      error: true,
      message: error.message || "something went wrong",
      data: [],
    });
  }
};

const updateMarque = async (req, res) => {
  const { marqueue_id } = req.params;
  const { text } = req.body;

  if (!marqueue_id || !text) {
    return res.json({
      error: true,
      message: "Missing marqueue_id or text",
    });
  }

  try {

    const marqueue = await prisma.marqueue.findUnique({
      where: {
        marqueue_id: marqueue_id,
      },
    })
    if (!marqueue) {
      return res.status(404).json({
        error: true,
        message: "Marque not found",
      });
    }
    await prisma.marqueue.update({
      where: {
        marqueue_id: marqueue_id,
      },
      data: {
        text: text,
      },
    });

    return res.status(200).json({
      error: false,
      message: "Marque updated successfully",
    });
  } catch (error) {
    console.log(error);
    return res.status(error.status || 400).json({
      error: true,
      message: "Error while updating marque",
    });
  }
};

const deleteMarque = async (req, res) => {
  const { marqueue_id } = req.params;

  if (!marqueue_id) {
    return res.json({
      error: true,
      message: "Missing marqueue_id",
    });
  }

  try {
    const marqueue = await prisma.marqueue.findUnique({
      where: {
        marqueue_id: marqueue_id,
      },
    })

    if (!marqueue) {
      return res.status(404).json({
        error: true,
        message: "Marque not found",
      });
    }

    await prisma.marqueue.delete({
      where: {
        marqueue_id: marqueue_id,
      },
    });
    return res.status(200).json({
      error: false,
      message: "Marque deleted successfully",
    });
  } catch (error) {
    console.log(error);
    return res.status(error.status || 400).json({
      error: true,
      message: "Error while deleting marque",
    });
  }
};

const createHeaderMarque = async (req, res) => {
  const { texts } = req.body;

  if (!texts || texts.length === 0 || !Array.isArray(texts)) {
    throw new CustomError("Text must be provided", 400);
  }

  try {
    const data = texts.map((text) => ({ text }));

    const response = await prisma.header_marqueue.createMany({
      data,
    });

    return res.status(200).json({
      error: false,
      message: "success",
      data: response,
    });
  } catch (e) {
    console.log(e);
    return res.status(e.status || 400).json({
      error: true,
      message: "error while creating header marque",
      data: [],
    });
  }
};

const getHeaderMarque = async (req, res) => {
  try {
    const response = await prisma.header_marqueue.findMany({
      select: {
        marqueue_id: true,
        text: true,
      },
    });
    return res.status(200).json({
      error: false,
      message: "success",
      data: response,
    });
  } catch (error) {
    console.log(error);
    return res.status(error.status || 400).json({
      error: true,
      message: "Error while fetching header marque",
      data: [],
    });
  }
};

const deleteHeaderMarque = async (req, res) => {
  const { marqueue_id } = req.params;

  if (!marqueue_id) {
   return res.json({
     error: true,
     message: "Please provide marqueue_id",
   })
  }

  try {
    const marque = await prisma.header_marqueue.findUnique({
      where: {
        marqueue_id: marqueue_id,
      },
    });
    if (!marque) {
      return res.status(404).json({
        error: true,
        message: "Header marque not found",
      });
    }
    await prisma.header_marqueue.delete({
      where: {
        marqueue_id: marqueue_id,
      },
    });
    return res.status(200).json({
      error: false,
      message: "Header marque deleted successfully",
    });
  } catch (error) {
    console.log(error);
    return res.status(error.status || 400).json({
      error: true,
      message: "Error while deleting header marque",
    });
  }
};

const editHeaderMarque = async (req, res) => {
  const { marqueue_id } = req.params;
  const { text } = req.body;

  if (!marqueue_id || !text) {
   return res.json({
     error: true,
     message: "Please provide marqueue_id and text",
   })
  }

  try {
    const marque = await prisma.header_marqueue.findUnique({
      where: {
        marqueue_id: marqueue_id,
      },
    });
    if (!marque) {
      return res.status(404).json({
        error: true,
        message: "Header marque not found",
      });
    }
    await prisma.header_marqueue.update({
      where: {
        marqueue_id: marqueue_id,
      },
      data: {
        text: text,
      },
    });

    return res.status(200).json({
      error: false,
      message: "Header marque updated successfully",
    });
  } catch (error) {
    console.log(error);
    return res.status(error.status || 400).json({
      error: true,
      message: "Error while updating header marque",
    });
  }
};


const createBanner = async (req, res) => {

    const {url} = req.body;
    const file = req.file

        console.log("url", req.body);

    try {
        
        let uploadResult;

        if(file){
          
            const fileName = `banner/${Date.now()}-${file.originalname}`;

            const uploadParams = {
                Bucket: process.env.S3_BUCKET_NAME,
                Key: fileName,
                Body: file.buffer,
                ContentType: file.mimetype,
              };
        
              // Upload the file to S3
             uploadResult = await s3.upload(uploadParams).promise();

        }

        console.log("uploadResult", uploadResult);

          await prisma.banner.deleteMany({});
    
          const response = await prisma.banner.create({
            data : {
                image : uploadResult?.Location,
                url : url
            }
          })

          return res.status(200).json({
            error: false,
            message: "banner upload successfully",
            data: response,
          });


    } catch (error) {
        console.log(error);
        return res.status(error.status || 400).json({
          error: true,
          message: error.message || "something went wrong",
          data: [],
        });
    }

};




const getBanner = async (req, res) => {
    try {
      const response = await prisma.banner.findFirst({});
  
      return res.status(200).json({
        error: false,
        message: "success",
        data: response,
      });
    } catch (error) {
      console.log(error);
      return res.status(error.status || 400).json({
        error: true,
        message: error.message || "something went wrong",
        data: [],
      });
    }
  };


  const deleteBanner = async (req, res) => {
    try {

      const {banner_id} = req.params;

      const response = await prisma.banner.delete({
        where: {banner_id:banner_id}
      });
  
      return res.status(200).json({
        error: false,
        message: "banner deleted successfully",
      });
    } catch (error) {
      console.log(error);
      return res.status(error.status || 400).json({
        error: true,
        message: error.message || "something went wrong",
        data: [],
      });
    }
  };






module.exports = {
  createHero,
  getHero,
  createMarqueue,
  getMarqueue,
  updateMarque,
  deleteMarque,
  createBanner,
  getBanner,
  deleteBanner,
  deleteHero,
  createHeaderMarque,
  getHeaderMarque,
  deleteHeaderMarque,
  editHeaderMarque,
};
