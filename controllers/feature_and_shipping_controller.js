const prisma = require("../datastore/db");
const CustomError = require("../utils/customError");

const getFeatureInfo = async (req, res) => {
    try {
      const response = await prisma.feature_info.findMany({
        select: {
          feature_id: true,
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
          message: "Error while fetching feature info",
          data: [],
        });
      }
  }
  
  const deleteFeatureInfo = async (req, res) => {
    const { feature_id } = req.params;
    
      if (!feature_id) {
        throw new CustomError("feature_id must be provided", 400);
      }
  
      try {

       const response = await prisma.feature_info.findUnique({
          where: {
            feature_id: feature_id,
          },
        });

        if(!response) {
           return res.status(400).json({
              error: true,
              message: "Feature info not found",
           })
        }

        await prisma.feature_info.delete({
          where: {
            feature_id: feature_id,
          },
        });

        return res.status(200).json({
          error: false,
          message: "Feature info deleted successfully",
        });
      } catch (error) {
        console.log(error);
        return res.status(error.status || 400).json({
          error: true,
          message: "Error while deleting feature info",
        });
      }
  }
  
  const createFeatureInfo = async (req, res) => {
    const { texts } = req.body;
    
      if (!texts || texts.length === 0 || !Array.isArray(texts))  {
        throw new CustomError("Text must be provided", 400);
      }
      try {
        const data = texts.map((text) => ({ text }))
        
        const response = await prisma.feature_info.createMany({
          data
        });
        
        return res.status(200).json({
          error: false,
          message: "success",
          data: response,
        })
        
      } catch(e){
        console.log(e);
        return res.status(e.status || 400).json({
          error: true,
          message: "Error while creating shipping info",
          data: [],
        });
      }
  }

  
  const getShippingInfo = async (req, res) => {
    try {
      const response = await prisma.shipping_info.findMany({
        select: {
          shipping_id: true,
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
          message: "Error while fetching shipping info",
          data: [],
        });
      }
  }
  
  const deleteShippingInfo = async (req, res) => {
    const { shipping_id } = req.params;
    
      if (!shipping_id) {
        throw new CustomError("shipping_id must be provided", 400);
      }
  
      try {
         const response = await prisma.shipping_info.findUnique({
          where: {
            shipping_id: shipping_id,
          },
        });

        if(!response) {
           return res.status(400).json({
              error: true,
              message: "Shipping info not found",
           })
        }

        await prisma.shipping_info.delete({
          where: {
            shipping_id: shipping_id,
          },
        });
        return res.status(200).json({
          error: false,
          message: "Shipping info deleted successfully",
        });
      } catch (error) {
        console.log(error);
        return res.status(error.status || 400).json({
          error: true,
          message: "Error while deleting Shipping info",
        });
      }
  }
  
  const createShippingInfo = async (req, res) => {
    const { texts } = req.body;
    
      if (!texts || texts.length === 0 || !Array.isArray(texts))  {
        throw new CustomError("Text must be provided", 400);
      }
      try {
        const data = texts.map((text) => ({ text }))
        
        const response = await prisma.shipping_info.createMany({
          data
        });
        
        return res.status(200).json({
          error: false,
          message: "success",
          data: response,
        })
        
      } catch(e){
        console.log(e);
        return res.status(e.status || 400).json({
          error: true,
          message: "Error while creating feature info",
          data: [],
        });
      }
  }

  const editShippingInfo = async (req, res) => {
    const { shipping_id } = req.params;
    const { text } = req.body;
  
    if (!shipping_id || !text) {
      return res.json({
        error: true,
        message: "Please provide shipping_id and text",
      });
    }
  
    try {
      const shipping = await prisma.shipping_info.findUnique({
        where: {
          shipping_id: shipping_id,
        },
      });
      if (!shipping) {
        return res.status(404).json({
          error: true,
          message: "Shipping info not found",
        });
      }

        await prisma.shipping_info.update({
          where: {
            shipping_id: shipping_id,
          },
          data: {
            text: text,
          },
        });
  
        return res.status(200).json({
          error: false,
          message: "Shipping info updated successfully",
        });
      } catch (error) {
        console.log(error);
        return res.status(error.status || 400).json({
          error: true,
          message: "Error while updating shipping info",
        });
      }
  }

  const editFeatureInfo = async (req, res) => {
    const { feature_id } = req.params;
    const { text } = req.body;
  
    if (!feature_id || !text) {
      return res.json({
        error: true,
        message: "Please provide feature_id and text",
      });
    }
  
    try {
      const feature = await prisma.feature_info.findUnique({
        where: {
          feature_id: feature_id,
        },
      });
      if (!feature) {
        return res.status(404).json({
          error: true,
          message: "Feature info not found",
        }); 
      }
      
        await prisma.feature_info.update({
          where: {
            feature_id: feature_id,
            },
          data: {
            text: text,
          },
        });
  
        return res.status(200).json({
          error: false,
          message: "Feature info updated successfully",
        });
      } catch (error) {
        console.log(error);
        return res.status(error.status || 400).json({
          error: true,
          message: "Error while updating feature info",
        });
      }
  }

  module.exports = {
    getFeatureInfo,
    deleteFeatureInfo,
    createFeatureInfo,
    getShippingInfo,
    deleteShippingInfo,
    createShippingInfo,
    editFeatureInfo,
    editShippingInfo, 
  };
