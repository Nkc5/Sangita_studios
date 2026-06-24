const prisma = require("../datastore/db");
const {
  getPaginatedResults,
  searchRecords,
  uploadImage,
} = require("../utils/utils");

const createType = async (req, res) => {
  const { name, description } = req.body;
  const file = req.file;

  console.log("name: " + name + " description: " + description, file);

  if (!name || !description) {
    throw new Error("name and description are required");
  }

  try {
    const existingType = await prisma.type.findFirst({
      where: { name },
    });

    if (existingType) {
      return res.status(400).json({
        error: true,
        message: "Type already exists",
      });
    }

    let url;

    if (file) {
      url = await uploadImage(file, "type", name);
    }

    const type = await prisma.type.create({
      data: {
        name,
        description,
        image_url: url,
      },
    });

    res.status(201).json({
      message: "Type created successfully",
      data: type,
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({
      error: true,
      message: "Internal Server Error",
    });
  }
};

const getAllTypes = async (req, res) => {
  try {
    const includeJson = {
      Products: true,
    };
    await getPaginatedResults(prisma.type, includeJson, req, res);
  } catch (err) {
    console.error(err);
    res.status(500).json({
      error: true,
      message: "Internal Server Error",
    });
  }
};

const getTypeById = async (req, res) => {
  const { type_id } = req.params;

  if (!type_id) {
    return res.status(400).json({
      error: true,
      message: "Missing type_id",
    });
  }

  try {
    const includeJson = {
      Products: true,
    };
    const type = await prisma.type.findUnique({
      where: { type_id },
      include: includeJson,
    });

    if (!type) {
      return res.status(404).json({
        error: true,
        message: "Type not found",
      });
    }

    res.status(200).json({
      message: "Type retrieved successfully",
      data: type,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({
      error: true,
      message: "Internal Server Error",
    });
  }
};

const searchType = async (req, res) => {
  const { search } = req.query;

  if (!search) {
    throw new Error("Search query is required");
  }

  try {
    const searchResult = await searchRecords(prisma.type, search, [
      "name",
      "description",
    ]);
    res.status(200).json({
      message: "type found successfully",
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

const updateType = async (req, res) => {
  const { type_id } = req.params;
  const { name, description } = req.body;
  const file = req.file;

  if (!type_id) {
    return res.status(400).json({
      error: true,
      message: "Missing type_id",
    });
  }

  if (!name) {
    return res.status(400).json({
      error: true,
      message: "name is required",
    });
  }

  try {
    const existingType = await prisma.type.findUnique({
      where: { type_id },
    });

    if (!existingType) {
      return res.status(404).json({
        error: true,
        message: "Type not found",
      });
    }

    let url;

    if (file) {
      url = await uploadImage(file, "type", name);
    }

    const updatedType = await prisma.type.update({
      where: { type_id },
      data: { name, description, image_url: url },
    });

    res.status(200).json({
      message: "Type updated successfully",
      data: updatedType,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({
      error: true,
      message: "Internal Server Error",
    });
  }
};

const deleteType = async (req, res) => {
  const { type_id } = req.params;

  if (!type_id) {
    return res.status(400).json({
      error: true,
      message: "Missing type_id",
    });
  }

  try {
    const existingType = await prisma.type.findUnique({
      where: { type_id },
    });

    if (!existingType) {
      return res.status(404).json({
        error: true,
        message: "Type not found",
      });
    }

    await prisma.type.delete({
      where: { type_id },
    });

    res.status(200).json({
      message: "Type deleted successfully",
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({
      error: true,
      message: "Internal Server Error",
    });
  }
};

const deleteMultipleTypes = async (req, res) => {
  const { type_ids } = req.body;

  if (!type_ids || !Array.isArray(type_ids)) {
    return res.status(400).json({
      error: true,
      message: "Missing or invalid type_ids",
    });
  }

  try {
    const deletedTypes = await prisma.type.deleteMany({
      where: {
        type_id: { in: type_ids },
      },
    });

    res.status(200).json({
      message: `${deletedTypes.count} types deleted successfully`,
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
  createType,
  getAllTypes,
  getTypeById,
  updateType,
  deleteType,
  deleteMultipleTypes,
  searchType,
};
