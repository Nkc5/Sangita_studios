const prisma = require("../datastore/db.js");
const { getPaginatedResults, searchRecords, uploadImage } = require("../utils/utils.js");

const createCollection = async (req, res) => {
  const { name, description } = req.body;
  const file = req.file;

  console.log("name: " + name + " description: " + description, file)

  let url;

  if (file) {
    url = await uploadImage(file,"collection",name);
    console.log("function url: " + url)
  }

  if (!name || !description) {
    throw new Error("name and description are required");
  }

  try {
    const existingCollection = await prisma.collection.findFirst({
      where: {
        name,
      },
    });

    if (existingCollection) {
      return res.status(400).json({
        error: true,
        message: "Collection already exists",
      });
    }

    const collection = await prisma.collection.create({
      data: {
        name,
        description,
        image_url: url,
      },
    });

    res.status(201).json({
      message: "Collection created successfully",
      data: collection,
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({
      error: true,
      message: "Internal Server Error",
    });
  }
};

const getAllCollections = async (req, res) => {
  try {
    const getCollections = await prisma.collection.findMany({})

    res.send({
     error: false,
     message: "Collections retrieved successfully",
     data: getCollections,
    })
  } catch (err) {
    console.error(err);
    res.status(500).json({
      error: true,
      message: "Internal Server Error",
    });
  }
};

const getCollectionById = async (req, res) => {
  const { collection_id } = req.params;

  if (!collection_id) {
    return res.status(400).json({
      error: true,
      message: "Missing collection_id",
    });
  }

  try {
    const includeJson = {
      Products: true,
    };
    const collection = await prisma.collection.findUnique({
      where: {
        collection_id,
      },
      include: includeJson,
    });

    if (!collection) {
      return res.status(404).json({
        error: true,
        message: "Collection not found",
      });
    }

    res.status(200).json({
      message: "Collection retrieved successfully",
      data: collection,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({
      error: true,
      message: "Internal Server Error",
    });
  }
};

const searchCollection = async (req, res) => {
  const { search } = req.query;

  if (!search) {
    throw new Error("Search query is required");
  }

  try {
    const searchResult = await searchRecords(prisma.collection, search, [
      "name",
      "description",
    ]);
    res.status(200).json({
      message: "Collections found successfully",
      data: searchResult,
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({
      error: true,
      message: "Internal Server Error",
    });
  }
};

const updateCollection = async (req, res) => {
  const { collection_id } = req.params;
  const { name, description } = req.body;
  const file = req.file;

  if (!collection_id) {
    return res.status(400).json({
      error: true,
      message: "Missing collection_id",
    });
  }

  if (!name) {
    return res.status(400).json({
      error: true,
      message: "name is required",
    });
  }
  try {
    const existingCollection = await prisma.collection.findUnique({
      where: {
        collection_id,
      },
    });

    if (!existingCollection) {
      return res.status(404).json({
        error: true,
        message: "Collection not found",
      });
    }

    let url;

    if(file){
      url = await uploadImage(file,"collection",name);
    }

    const updatedCollection = await prisma.collection.update({
      where: {
        collection_id,
      },
      data: {
        name: name,
        description: description,
        image_url: url,
      },
    });

    res.status(200).json({
      message: "Collection updated successfully",
      data: updatedCollection,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({
      error: true,
      message: "Internal Server Error",
    });
  }
};

const deleteCollection = async (req, res) => {
  const { collection_id } = req.params;
  if (!collection_id) {
    return res.status(400).json({
      error: true,
      message: "Missing collection_id",
    });
  }

  try {
    const existingCollection = await prisma.collection.findUnique({
      where: {
        collection_id,
      },
    });
    if (!existingCollection) {
      return res.status(404).json({
        error: true,
        message: "Collection not found",
      });
    }
    await prisma.collection.delete({
      where: {
        collection_id,
      },
    });
    res.status(200).json({
      message: "Collection deleted successfully",
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({
      error: true,
      message: "Internal Server Error",
    });
  }
};

const deleteMultipleCollections = async (req, res) => {
  const { collection_ids } = req.body;

  if (!collection_ids || !Array.isArray(collection_ids)) {
    return res.status(400).json({
      error: true,
      message: "Missing or invalid collection_ids",
    });
  }

  try {
    const deletedCollections = await prisma.collection.deleteMany({
      where: {
        collection_id: { in: collection_ids },
      },
    });
    res.status(200).json({
      message: `${deletedCollections.count} collections deleted successfully`,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({
      error: true,
      message: "Internal Server Error",
    });
  }
};

module.exports = {
  createCollection,
  getAllCollections,
  getCollectionById,
  updateCollection,
  deleteCollection,
  deleteMultipleCollections,
  searchCollection,
};
