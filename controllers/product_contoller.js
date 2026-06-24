const prisma = require("../datastore/db.js");
const CustomError = require("../utils/customError.js");
const { uploadImage, getPaginatedResults } = require("../utils/utils.js");

class Products {
  async createProducts(req, res) {
    let {
      product_code,
      name,
      discounted_percentage,
      new_arrival,
      fabric,
      border,
      pattern,
      inclusions,
      variants,
      manufacturer,
      description,
      category_id,
      subcategory_id,
      collection_id,
      tag_id,
      status = "pending",
      ...rest
    } = req.body;

    console.log("body", req.body);

    const files = req.files || [];
    console.log("files", req.files);

    try {
      if (rest.startDate === "null" || rest.startDate === null) {
        delete rest.startDate;
      }

      if (rest.endDate === "null" || rest.endDate === null) {
        delete rest.endDate;
      }

      if (!product_code || !name) {
        throw new CustomError("product_code, name, all parameters mandatory!");
      }

      const isExist = await prisma.products.findFirst({
        where: { product_code },
      });

      if (isExist) {
        throw new CustomError("Product already exists! Please update.");
      }

      if (typeof variants === "string") {
        variants = JSON.parse(variants);
      }

      if (!Array.isArray(variants) || variants.length === 0) {
        return res
          .status(400)
          .json({ error: "Variants must be a non-empty array." });
      }

      // Check if any variant color already exists for the same product_code
      for (const variant of variants) {
        const { color } = variant;

        let existingVariant;
        if (color) {
          existingVariant = await prisma.$queryRaw`
                                  SELECT * 
                                FROM "ProductVariant" 
                                WHERE "product_code" = ${product_code} 
                                AND LOWER("color") = ${color.toLowerCase()}
                                 LIMIT 1;
                                `;
        }

        console.log("Existing Variant:", existingVariant);

        if (existingVariant && existingVariant.length > 0) {
          throw new CustomError(
            `Product with color '${color}' already exists for product_code '${product_code}'.`
          );
        }
      }

      let colorImages = {};

      // Group files based on color and image type (primary, additional1, additional2, etc.)
      if (files.length > 0) {
        files.forEach((file) => {
          console.log("fileldname", file.fieldname);
          const [color, imageType] = file.fieldname.split("-");

          // Normalize the color string to handle case and spaces
          const normalizedColor = color.trim().toLowerCase() || file.fieldname;

          if (!colorImages[normalizedColor]) {
            colorImages[normalizedColor] = {
              primary_image: null,
              additional_images: [],
            };
          }

          if (imageType === "primary") {
            colorImages[normalizedColor].primary_image = file;
          } else if (imageType.startsWith("additional")) {
            colorImages[normalizedColor].additional_images.push(file);
          }
        });
      }

      variants.forEach((variant) => {
        const { color } = variant;
        const normalizedColor = color?.trim().toLowerCase();

        if (!colorImages[normalizedColor]) {
          throw new CustomError(
            `Please uploade images for variant color '${color}'.`
          );
        }

        const { primary_image, additional_images } =
          colorImages[normalizedColor];

        if (!primary_image && additional_images.length === 0) {
          throw new CustomError(
            `Variant color '${color}' must have at least one image.`
          );
        }
      });

      let imageRecords = [];

      for (const color in colorImages) {
        const { primary_image, additional_images } = colorImages[color];

        let primaryImageUrl = null;
        let additionalImageUrls = [];

        if (primary_image) {
          primaryImageUrl = await uploadImage(
            primary_image,
            "products",
            `${product_code}+${name}`
          );
        }

        if (additional_images.length > 0) {
          additionalImageUrls = await Promise.all(
            additional_images.map(async (file) => {
              const url = await uploadImage(
                file,
                "products",
                `${product_code}+${name}`
              );
              return url;
            })
          );
        }

        // Add image record to the list
        imageRecords.push({
          product_code: product_code,
          image_urls: {
            primary_image: primaryImageUrl || null,
            additional_images: additionalImageUrls,
          },
        });
      }

      console.log("Image Records:", imageRecords); // Debugging image records

      // Use createMany to insert multiple image records at once
      const imageRecordsResponse = await prisma.product_images.createMany({
        data: imageRecords,
      });

      console.log("imageRecordsResponse:", imageRecordsResponse); // Debugging image records

      const product = await prisma.products.create({
        data: {
          product_code,
          name,
          description,
          category_id,
          subcategory_id,
          tag_id,
          border,
          fabric,
          pattern,
          new_arrival,
          discounted_percentage,
          collection_id,
          inclusions,
          manufacturer,
          status,
          admin_user_id: req.user.admin_user_id,
          ...rest,
        },
      });

      const getImageRecords = await prisma.product_images.findMany({
        where: {
          product_code: product_code, // Or use the correct field to find the image
        },
      });

      console.log("getImageRecords", getImageRecords);

      const productVariants = variants.map((variant, i) => {
        let { color, size, price, quantity } = variant;

        const discountedVariantPrice =
          price - (price * discounted_percentage) / 100;

        // Ensure the color is normalized (e.g., lowercase and trimmed)
        const normalizedColor =
          color?.trim().toLowerCase() || files[i]?.fieldname;

        const imageRecord = getImageRecords.find((record) => {
          if (record.color) {
            return (
              record.product_code === product_code &&
              record.color.toLowerCase() === normalizedColor
            );
          }

          return (
            record.product_code === product_code &&
            record.image_urls.primary_image
              .toLowerCase()
              .includes(color?.toLowerCase())
          );
        });

        if (!imageRecord) {
          console.log("No image found for color:", color);
        }

        console.log("imageRecord", imageRecord); // Debugging the found image record

        return {
          product_id: product.product_id,
          product_code,
          color: normalizedColor || null,
          size,
          price: parseFloat(price),
          discounted_price: parseFloat(discountedVariantPrice.toFixed(2)),
          sku: parseInt(quantity),
          image_id: getImageRecords[i]
            ? getImageRecords[i].image_id
            : getImageRecords[0].image_id,
        };
      });

      const variantResponse = await prisma.productVariant.createMany({
        data: productVariants,
      });

      const productWithDetails = await prisma.productVariant.findMany({
        where: { product_id: product.product_id },
        include: {
          productImages: true, // Include images associated with the product
        },
      });

      return res.status(200).send({
        error: false,
        message: "Product successfully created",
        product: product,
        variant: productWithDetails,
      });
    } catch (error) {
      console.log(error);
      return res.status(error.status || 400).send({
        error: true,
        message: error.message,
        data: [],
      });
    }
  }

  getLuxuryProducts = async (req, res) => {
    const currentDate = new Date();

    try {
      const products = await prisma.products.findMany({
        where: {
          luxury_product: "yes",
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
                    { startDate: { equals: null } },
                    {
                      OR: [
                        { endDate: { gte: currentDate } },
                        { endDate: { equals: null } },
                      ],
                    },
                  ],
                },
                {
                  AND: [
                    { startDate: { lte: currentDate } },
                    { endDate: { equals: null } },
                  ],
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
          created_at: "desc", // Latest first
        },
        select: {
          product_id: true,
          product_code: true,
          name: true,
          luxury_product: true,
          discounted_percentage:true,
          new_arrival: true,
          variants: {
            take: 1,
            select: {
              variant_id: true,
              size: true,
              color: true,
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
      });

      // Map through the products and fetch reviews dynamically
      const processedProducts = await Promise.all(
        products.map(async (product) => {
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

      return res.status(200).send({
        error: false,
        message: "Luxury Products fetched successfully",
        data: processedProducts,
      });
    } catch (e) {
      console.error(e);
      return res.status(400).send({
        error: true,
        message: e.message,
        data: [],
      });
    }
  };

  async getAllProducts(req, res) {
    try {
      const includeJson = {
        category: true,
        tag: true,
        image: true,
        subcategory: true,
        Collection: true,
        // variants:true
      };
      await getPaginatedResults(prisma.products, includeJson, req, res);
    } catch (error) {
      console.log(error);
      return res
        .status(400)
        .send({ error: true, message: error.message, data: [] });
    }
  }

  newArraivalProducts = async (req, res) => {
    const currentDate = new Date();

    try {
      const products = await prisma.products.findMany({
        where: {
          new_arrival: "yes",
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
                    { startDate: { equals: null } },
                    {
                      OR: [
                        { endDate: { gte: currentDate } },
                        { endDate: { equals: null } },
                      ],
                    },
                  ],
                },
                {
                  AND: [
                    { startDate: { lte: currentDate } },
                    { endDate: { equals: null } },
                  ],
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
          created_at: "desc", // Latest first
        },
        select: {
          product_id: true,
          product_code: true,
          discounted_percentage:true,
          name: true,
          new_arrival: true,
          variants: {
            take: 1,
            select: {
              variant_id: true,
              size: true,
              color: true,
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
      });

      // Map through the products and fetch reviews dynamically
      const processedProducts = await Promise.all(
        products.map(async (product) => {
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

      return res.status(200).send({
        error: false,
        message: "New Arrival Products fetched successfully",
        data: processedProducts,
      });
    } catch (e) {
      console.error(e);
      return res.status(400).send({
        error: true,
        message: e.message,
        data: [],
      });
    }
  };

  async getAllProductsWithSearchSortandFilter(req, res) {
    let {
      searchTerm,
      sort,
      filter,
      page = 1,
      limit = 10,
      category_id,
      subCategory_id,
    } = req.query;

    try {
      const processedSort = sort
        ? sort.trim().toLowerCase().replace(/-/g, " ")
        : null;
      const processedFilter = filter
        ? filter.trim().toLowerCase().replace(/-/g, " ")
        : null;

      const skip = (page - 1) * limit;
      const take = parseInt(limit);

      const currentDate = new Date();

      let productWhere = {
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
                  { startDate: { equals: null } },
                  {
                    OR: [
                      { endDate: { gte: currentDate } },
                      { endDate: { equals: null } },
                    ],
                  },
                ],
              },
              {
                AND: [
                  { startDate: { lte: currentDate } },
                  { endDate: { equals: null } },
                ],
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
      };

      // Search term logic for products
      if (searchTerm) {
        productWhere.OR = [
          { name: { contains: searchTerm?.trim(), mode: "insensitive" } },
          { description: { contains: searchTerm.trim(), mode: "insensitive" } },
        ];
      }

      // Query for product filtering
      const products = await prisma.products.findMany({
        where: productWhere,
        include: {
          variants: {
            include: {
              productImages: true, // Correctly includes the productImages relation
            },
          },
        },
        // skip,
        // take,
      });

      const productCodes = products.map((product) => product.product_code);

      let variantWhere = {};

      // Filter logic for variants
      if (processedFilter) {
        if (processedFilter === "under 2000") {
          variantWhere.discounted_price = { lte: 2000 };
        } else if (processedFilter === "2000 to 2500") {
          variantWhere.discounted_price = { gte: 2000, lte: 2500 };
        } else if (processedFilter === "2500 to 3000") {
          variantWhere.discounted_price = { gte: 2500, lte: 3000 };
        } else if (processedFilter === "3000 to 3500") {
          variantWhere.discounted_price = { gte: 3000, lte: 3500 };
        } else if (processedFilter === "3500 to 5000") {
          variantWhere.discounted_price = { gte: 3500, lte: 5000 };
        } else if (processedFilter === "5000 to 10000") {
          variantWhere.discounted_price = { gte: 5000, lte: 10000 };
        } else if (processedFilter === "10000 to 14500") {
          variantWhere.discounted_price = { gte: 10000, lte: 14500 };
        } else if (processedFilter === "all price") {
          variantWhere = { product_code: { in: productCodes } }; // No additional filters
        } else {
          const [min, max] = processedFilter.split("to").map(Number);
          variantWhere.discounted_price = { gte: min, lte: max };
        }
      }

      // Sorting logic for variants
      const orderBy = processedSort
        ? processedSort.trim().toLowerCase() === "low to high"
          ? { discounted_price: "asc" }
          : { discounted_price: "desc" }
        : undefined;

      const variants = await prisma.productVariant.findMany({
        where: {
          product_code: { in: productCodes },
          ...variantWhere,
          product: {
            name: {
              contains: searchTerm?.trim(),
              mode: "insensitive",
            },
          },
        },
        include: {
          product: true, // Ensure the product relationship is included
          productImages: true,
        },
        orderBy,
      });

      const totalDocuments = await prisma.products.count({
        where: {
          ...productWhere,
          variants: {
            some: { ...variantWhere },
          },
        },
      });

      // Initialize the response structure
      let productsMap = new Map();

      // Process each variant and group by product_code
      variants.forEach((variant) => {
        const product = variant.product;

        // Skip if the product does not exist for this variant
        if (!product) {
          console.warn(
            `Variant with ID ${variant.id} does not have an associated product.`
          );
          return;
        }

        // Check if the product already exists in the map
        if (!productsMap.has(product.product_code)) {
          productsMap.set(product.product_code, {
            product: {
              id: product.id,
              product_id: product.product_id,
              product_code: product.product_code,
              name: product.name,
              border: product.border,
              pattern: product.pattern,
              inclusions: product.inclusions,
              description: product.description,
              fabric: product.fabric,
              discounted_percentage: product.discounted_percentage,
              category_id: product.category_id,
              subcategory_id: product.subcategory_id,
              collection_id: product.collection_id,
              type_id: product.type_id,
              new_arrival: product.new_arrival,
              status: product.status,
              manufacturer: product.manufacturer || null,
              return_policy: product.return_policy || null,
              reason_for_rejection: product.reason_for_rejection || null,
              admin_user_id: product.admin_user_id || null,
              tag_id: product.tag_id,
              buy_count: product.buy_count,
              created_at: product.created_at,
              updated_at: product.updated_at,
              startDate: product.startDate, // Include startDate
              endDate: product.endDate,
            },
            variations: [],
          });
        }

        const productEntry = productsMap.get(product.product_code);

        // Process product images and variants
        const images = {
          primary_image:
            variant.productImages?.image_urls?.primary_image || null,
          additional_images:
            variant.productImages?.image_urls?.additional_images || [],
        };

        // Add unique color variations to prevent duplicates
        const existingColor = productEntry.variations.find(
          (variation) => variation.color === variant.color
        );

        if (existingColor) {
          // Update existing color's variant if needed
          existingColor.variants.push({
            size: variant.size,
            quantity: variant.sku,
            price: variant.price,
            discountedPrice: variant.discounted_price,
          });
        } else {
          // Add new color variation
          productEntry.variations.push({
            color: variant.color,
            productImages: images,
            variants: [
              {
                size: variant.size,
                quantity: variant.sku,
                price: variant.price,
                discountedPrice: variant.discounted_price,
              },
            ],
          });
        }
      });

      // Prepare the response in the desired format
      const product = Array.from(productsMap.values());

      const productWithRatings = await Promise.all(
        product.map(async (p) => {
          const review = await prisma.review.findFirst({
            where: {
              product_id: p.product.product_id,
            },
            include: { reviewDetails: true },
          });

          const avg_rating = review?.average_rating || 0;
          const number_of_reviews = review?.reviewDetails?.length || 0;

          return {
            ...p,
            product: {
              ...p.product,
              average_rating: avg_rating,
              number_of_reviews: number_of_reviews,
            },
          };
        })
      );

      let sortedProducts = productWithRatings;

      if (!processedSort || processedSort === "all price") {
        sortedProducts = productWithRatings.sort((a, b) => {
          const dateA = new Date(a.product.created_at);
          const dateB = new Date(b.product.created_at);
          return dateB - dateA; // Descending order
        });
      }

      if (
        (category_id &&
          subCategory_id &&
          category_id !== '""' &&
          subCategory_id !== '""') ||
        (category_id && category_id !== '""')
      ) {
        // Convert and trim inputs
        category_id = category_id?.trim() || "";
        subCategory_id = subCategory_id?.trim() || "";

        // Filter products
        const filteredProducts = sortedProducts.filter((u) => {
          // Check if subCategory_id is provided
          if (subCategory_id) {
            // Match both category_id and subCategory_id
            return (
              String(u.product.category_id).trim() === category_id &&
              String(u.product.subcategory_id).trim() === subCategory_id
            );
          } else {
            // Match only category_id
            return String(u.product.category_id).trim() === category_id;
          }
        });

        // Pagination logic
        const startIndex = (parseInt(page) - 1) * limit;
        const paginatedProducts = filteredProducts.slice(
          startIndex,
          startIndex + parseInt(limit)
        );

        return res.status(200).json({
          error: false,
          message: "Products fetched successfully",
          totalDocuments: filteredProducts.length,
          currentPage: parseInt(page),
          totalPages: Math.ceil(filteredProducts.length / limit),
          products: paginatedProducts,
        });
      }

      const startIndex = (parseInt(page, 10) - 1) * limit;
      const endIndex = startIndex + parseInt(limit);

      const paginatedProducts = sortedProducts.slice(startIndex, endIndex);

      return res.status(200).json({
        error: false,
        message: "Products fetched successfully",
        totalDocuments,
        currentPage: parseInt(page),
        totalPages: Math.ceil(totalDocuments / limit),
        products: paginatedProducts,
      });
    } catch (error) {
      console.error(error);
      res.status(500).json({
        error: true,
        message: "An error occurred while fetching products.",
      });
    }
  }

  getProductByID = async (req, res) => {
    const { product_id } = req.params;

    try {
      const productData = await prisma.products.findFirst({
        where: {
          product_id,
        },
        include: {
          variants: {
            include: {
              productImages: true,
            },
          },
        },
      });

      console.log("productData", productData);

      if (!productData) {
        return res.status(404).send({
          error: true,
          message: "Product not found",
          data: null,
        });
      }

      const transformedResponse = {
        product: {
          id: productData.id, // Access the product's id directly
          product_id: productData.product_id,
          product_code: productData.product_code,
          name: productData.name,
          border: productData.border,
          pattern: productData.pattern,
          inclusions: productData.inclusions,
          description: productData.description,
          fabric: productData.fabric,
          discounted_percentage: productData.discounted_percentage,
          category_id: productData.category_id,
          subcategory_id: productData.subcategory_id,
          collection_id: productData.collection_id,
          type_id: productData.type_id,
          new_arrival: productData.new_arrival,
          tag_id: productData.tag_id,
          buy_count: productData.buy_count,
          created_at: productData.created_at,
          updated_at: productData.updated_at,
          manufacturer: productData.manufacturer,
          return_policy: productData.return_policy,
          luxury_product: productData.luxury_product,
          startDate: productData.startDate,
          endDate: productData.endDate,
        },
        variations: Object.values(
          productData.variants.reduce((acc, variant) => {
            // Check if the color already exists in the accumulator
            if (!acc[variant.color]) {
              acc[variant.color] = {
                color: variant.color,
                productImages: variant.productImages,
                variants: [],
              };
            }
            acc[variant.color].variants.push({
              id: variant.id,
              variant_id: variant.variant_id,
              size: variant.size,
              price: variant.price,
              discounted_price: variant.discounted_price,
              sku: variant.sku,
            });
            return acc;
          }, {})
        ),
      };

      console.log("transformedResponse", transformedResponse);

      return res.status(200).send({
        error: false,
        message: "success",
        data: transformedResponse,
      });
    } catch (error) {
      console.log(error);
      return res
        .status(400)
        .send({ error: true, message: error.message, data: [] });
    }
  };

  updateProduct = async (req, res) => {
    let {
      // product_code,
      discounted_percentage,
      variants,
      product_id,
      image_to_remove,
      ...rest
    } = req.body;
    const files = req.files || [];

    console.log("Request body:", req.body);

    try {
      if (rest.product_code) {
        const isExist = await prisma.products.findFirst({
          where: { product_code: rest.product_code },
        });

        if (isExist) {
          throw new Error("product code already exist");
        }

        const variant = await prisma.productVariant.updateMany({
          where: { product_id },
          data: { product_code: rest.product_code },
        });

        await prisma.product_images.updateMany({
          where: { image_id: variant.image_id },
          data: { product_code: rest.product_code },
        });
      }

      if (rest.startDate === "null" || rest.startDate === null) {
        // delete rest.startDate;
        rest.startDate = null;
      }

      if (rest.endDate === "null" || rest.endDate === null) {
        // delete rest.endDate;
        rest.endDate = null;
      }

      console.log("rest", rest);

      // Parse variants if it's a string
      if (variants && typeof variants === "string") {
        variants = JSON.parse(variants);

        if (!Array.isArray(variants) || variants.length === 0) {
          throw new Error("Variants must be a non-empty array.");
        }
      }

      // Check if the product exists
      const existingProduct = await prisma.products.findUnique({
        where: { product_id },
      });

      if (!existingProduct) {
        return res.status(404).send({
          error: true,
          message: "Product not found",
        });
      }

      // Update product details

      let updatedProduct;

      if (Object.keys(rest).length > 0) {
        updatedProduct = await prisma.products.update({
          where: { product_id },
          data: { ...rest },
        });
      }

      if (discounted_percentage) {
        // Update the product's discounted percentage
        await prisma.products.update({
          where: { product_id },
          data: { discounted_percentage: String(discounted_percentage) },
        });

        // Use Promise.all to update each variant
        await Promise.all(
          variants.map(async (variantGroup) => {
            const { color, variants: variantList } = variantGroup;

            // Update each variant in the variantList
            await Promise.all(
              variantList.map(async (variant) => {
                const { id, price, ...rest } = variant;
                const discounted_price = parseFloat(
                  (price - (price * discounted_percentage) / 100).toFixed(2)
                );

                await prisma.productVariant.update({
                  where: { id },
                  data: { price, discounted_price, ...rest },
                });
              })
            );
          })
        );
      }

      if (variants) {
        // Use Promise.all to update each variant
        await Promise.all(
          variants.map(async (variantGroup) => {
            const { color, variants: variantList } = variantGroup;

            // Update each variant in the variantList
            await Promise.all(
              variantList.map(async (variant) => {
                const { id, ...rest } = variant;
                await prisma.productVariant.update({
                  where: { id },
                  data: { ...rest, color },
                });
              })
            );
          })
        );
      }

      // Handle file uploads and update Product_images

      console.log("files", req.files);
      let additionalImages = {};
      let primaryImages = {};

      let colors = [];
      await Promise.all(
        files.map(async (file) => {
          const [color, type] = file.fieldname.split("-");
          colors.push(color);
          const url = await uploadImage(file, "products", `${product_id}`);

          if (type === "primary") {
            // Handle primary image
            primaryImages[color] = url;
          } else {
            // Handle additional images
            if (!additionalImages[color]) {
              additionalImages[color] = [];
            }
            additionalImages[color].push(url);
          }

          return url;
        })
      );

      console.log("primaryImages", primaryImages);
      console.log("additionalImages", additionalImages);
      console.log("colors", colors);

      await Promise.all(
        Object.entries(primaryImages).map(async ([color, url]) => {
          console.log("url", url);

          const existingVariant = await prisma.productVariant.findFirst({
            where: {
              product_id,
              color,
            },
            include: {
              productImages: true,
            },
          });

          console.log("existingVariant", existingVariant);

          if (existingVariant) {
            let productImages = existingVariant.productImages;

            if (!productImages) {
              productImages = await prisma.product_images.create({
                data: {
                  product_code: existingVariant.product_code,
                  image_urls: {},
                },
              });
            }

            console.log("Updating productImages record:", productImages);
            await prisma.product_images.update({
              where: {
                id: productImages.id,
              },
              data: {
                image_urls: {
                  ...productImages.image_urls,
                  primary_image: url,
                },
              },
            });
          }
        })
      );

      await Promise.all(
        colors.map(async (color) => {
          const urls = additionalImages[color];

          if (urls && urls.length > 0) {
            const existingVariant = await prisma.productVariant.findFirst({
              where: {
                product_id,
                color,
              },
              include: {
                productImages: true,
              },
            });

            console.log("existingVariant", existingVariant);

            if (existingVariant && existingVariant.productImages) {
              // Merge existing additional_images with the new URLs
              const currentAdditionalImages =
                existingVariant.productImages.image_urls.additional_images ||
                [];
              const mergedAdditionalImages = [
                ...new Set([...currentAdditionalImages, ...urls]),
              ]; // Avoid duplicates

              // Update the productImages in the database
              await prisma.product_images.update({
                where: {
                  id: existingVariant.productImages.id,
                },
                data: {
                  image_urls: {
                    ...existingVariant.productImages.image_urls,
                    additional_images: mergedAdditionalImages,
                  },
                },
              });
            }
          }
        })
      );

      // Fetch updated product with variants and productImages
      const productWithImages = await prisma.products.findUnique({
        where: { product_id },
        include: {
          variants: {
            include: {
              productImages: true, // Include associated images
            },
          },
        },
      });

      return res.status(200).send({
        error: false,
        message: "Product updated successfully",
        data: productWithImages,
      });
    } catch (error) {
      console.error("Error:", error.message);
      return res.status(400).send({
        error: true,
        message: error.message,
        data: [],
      });
    }
  };

  deleteProduct = async (req, res) => {
    const { product_code } = req.params;

    try {
      const variant = await prisma.productVariant.deleteMany({
        where: { product_code },
      });

      const images = await prisma.product_images.deleteMany({
        where: { product_code },
      });

      const product = await prisma.products.delete({
        where: {
          product_code,
        },
      });

      return res.status(200).send({
        error: false,
        message: "successfully deleted product",
        data: [],
      });
    } catch (error) {
      console.log(error);
      return res
        .status(400)
        .send({ error: true, message: error.message, data: [] });
    }
  };

  deleteProducts = async (req, res) => {
    const { product_codes } = req.body; // Expect an array of product_code values

    if (!Array.isArray(product_codes) || product_codes.length === 0) {
      return res.status(400).send({
        error: true,
        message: "Please provide an array of product codes to delete.",
        data: [],
      });
    }

    try {
      const variantsDeleted = await prisma.productVariant.deleteMany({
        where: {
          product_code: { in: product_codes },
        },
      });

      const imagesDeleted = await prisma.product_images.deleteMany({
        where: {
          product_code: { in: product_codes },
        },
      });

      const productsDeleted = await prisma.products.deleteMany({
        where: {
          product_code: { in: product_codes },
        },
      });

      return res.status(200).send({
        error: false,
        message: "Successfully deleted products.",
        data: {
          variantsDeleted: variantsDeleted.count,
          imagesDeleted: imagesDeleted.count,
          productsDeleted: productsDeleted.count,
        },
      });
    } catch (error) {
      console.error(error);
      return res
        .status(400)
        .send({ error: true, message: error.message, data: [] });
    }
  };

  filterWithPrice = async (req, res) => {
    const { filterPrice } = req.body;

    try {
      if (!filter) {
        throw new CustomError("filter is mandatory!", 404);
      }

      let products;

      if (filter === "Under 2000") {
        products = await prisma.products.findMany({
          where: {
            mrp: {
              lt: 2000,
            },
          },
        });
      } else if (filter === "2000 to 2500") {
        products = await prisma.products.findMany({
          where: {
            mrp: {
              gte: 2000,
              lte: 2500,
            },
          },
        });
      } else if (filter === "2500 to 3000") {
        products = await prisma.products.findMany({
          where: {
            mrp: {
              gte: 2500,
              lte: 3000,
            },
          },
        });
      } else if (filter === "3000 to 3500") {
        products = await prisma.products.findMany({
          where: {
            mrp: {
              gte: 3000,
              lte: 3500,
            },
          },
        });
      } else if (filter === "3500 to 5000") {
        products = await prisma.products.findMany({
          where: {
            mrp: {
              gte: 3500,
              lte: 5000,
            },
          },
        });
      } else if (filter === "5000 to 10000") {
        products = await prisma.products.findMany({
          mrp: {
            price: {
              gte: 5000,
              lte: 10000,
            },
          },
        });
      } else if (filter === "10000 to 14500") {
        products = await prisma.products.findMany({
          where: {
            mrp: {
              gte: 10000,
              lte: 14500,
            },
          },
        });
      } else {
        const [a, b] = filter.split("to");
        products = await prisma.products.findMany({
          where: {
            mrp: {
              gte: a,
              lte: b,
            },
          },
        });
      }

      return res.status(200).send({
        error: false,
        message: "Products fetched successfully",
        data: products,
      });
    } catch (error) {
      console.log(error);
      return res
        .status(error.status || 400)
        .send({ error: true, message: error.message, data: [] });
    }
  };

  sortWithPrice = async (req, res) => {
    const { sort } = req.body;

    try {
      let products;

      if (sort === "Low To High") {
        products = await prisma.products.findMany({
          orderBy: {
            mrp: "asc",
          },
        });
      } else if (sort === "High To Low") {
        products = await prisma.products.findMany({
          orderBy: {
            mrp: "desc",
          },
        });
      } else if (sort === "Most Popular") {
        products = await prisma.products.findMany({
          orderBy: {
            buy_count: "desc",
          },
        });
      } else {
        throw new CustomError("sort value is invalid!");
      }

      return res.status(200).send({
        error: false,
        message: "Products fetched successfully",
        data: products,
      });
    } catch (error) {
      console.log(error);
      return res
        .status(error.status || 400)
        .send({ error: true, message: error.message, data: [] });
    }
  };

  async duplicateProduct(req, res) {
    const { product_id } = req.params;

    try {
      const originalProduct = await prisma.products.findFirst({
        where: { product_id: product_id },
        include: {
          variants: {
            include: {
              productImages: true,
            },
          },
        },
      });

      if (!originalProduct) {
        return res
          .status(404)
          .json({ error: true, message: "Product not found" });
      }

      // Generate a new product_code for the duplicated product
      const newProductCode = `${originalProduct.product_code}-Copy`;

      const isExist = await prisma.products.findFirst({
        where: {
          product_code: newProductCode,
        },
      });

      if (isExist) {
        return res
          .status(400)
          .json({ error: true, message: "Product duplicate already exist" });
      }

      // Create the new product
      const newProduct = await prisma.products.create({
        data: {
          product_code: newProductCode,
          name: `${originalProduct.name}-Copy`,
          buy_count: 0, // Reset buy count
          border: originalProduct.border,
          pattern: originalProduct.pattern,
          inclusions: originalProduct.inclusions,
          description: originalProduct.description,
          status: originalProduct.status,
          fabric: originalProduct.fabric,
          discounted_percentage: originalProduct.discounted_percentage,
          manufacturer: originalProduct.manufacturer,
          image_id: originalProduct.image_id,
          new_arrival: originalProduct.new_arrival,
          return_policy: originalProduct.return_policy,
          reason_for_rejection: originalProduct.reason_for_rejection,
          luxury_product: originalProduct.luxury_product,
          admin_user_id: originalProduct.admin_user_id,
          category_id: originalProduct.category_id,
          subcategory_id: originalProduct.subcategory_id,
          collection_id: originalProduct.collection_id,
          type_id: originalProduct.type_id,
          tag_id: originalProduct.tag_id,
          startDate: originalProduct.startDate,
          endDate: originalProduct.endDate,
          created_at: new Date(),
          updated_at: new Date(),
        },
      });

      // Create the new variants for the duplicated product
      const newVariants = await Promise.all(
        originalProduct.variants.map(async (variant) => {
          // Create the new variant
          const newVariant = await prisma.productVariant.create({
            data: {
              product_id: newProduct.product_id, // Link to the new product
              product_code: newProductCode, // Use the new product's product_code
              price: variant.price,
              color: variant.color,
              size: variant.size,
              discounted_price: variant.discounted_price,
              sku: variant.sku,
              startDate: variant.startDate,
              endDate: variant.endDate,
              createdAt: new Date(), // Reset createdAt
              updatedAt: new Date(), // Reset updatedAt
            },
          });

          // Create the new product images for the variant
          if (variant.productImages) {
            const newImage = await prisma.product_images.create({
              data: {
                product_code: newProductCode, // Link to the new product
                image_urls: variant.productImages.image_urls, // Copy image URLs
                created_at: new Date(), // Reset created_at
                updated_at: new Date(), // Reset updated_at
              },
            });

            // Update the variant with the new image_id
            await prisma.productVariant.update({
              where: { variant_id: newVariant.variant_id },
              data: { image_id: newImage.image_id },
            });
          }

          return newVariant;
        })
      );

      const duplicateProduct = await prisma.products.findFirst({
        where: { product_id: newProduct.product_id },
        include: {
          variants: {
            include: {
              productImages: true,
            },
          },
        },
      });

      // Return the duplicated product and its variants
      res.status(201).json({
        error: false,
        message: "Product duplicated successfully",
        product: duplicateProduct,
      });
    } catch (error) {
      console.error("Error duplicating product:", error);
      res.status(500).json({
        error: true,
        message: error.message,
      });
    }
  }

  async deleteImages(req, res) {
    const { product_code } = req.params;
    const { imageType, imageUrl } = req.body;

    try {
      // Step 1: Fetch all product images for the given product_code
      const productImages = await prisma.product_images.findMany({
        where: {
          product_code: product_code,
        },
      });

      if (!productImages || productImages.length === 0) {
        return res.status(404).json({ error: "No product images found" });
      }

      console.log("Product images:", productImages);

      // Step 2: Find the specific image record that contains the imageUrl
      const imageRecord = productImages.find((image) => {
        const imageUrls = image.image_urls;
        return imageType === "primary"
          ? imageUrls.primary_image === imageUrl
          : imageUrls.additional_images.includes(imageUrl);
      });

      if (!imageRecord) {
        return res.status(404).json({ error: "Image not found in any record" });
      }

      // Step 3: Update the image URLs in the specific image record
      const updatedImageUrls = { ...imageRecord.image_urls };

      if (imageType === "primary") {
        updatedImageUrls.primary_image = null; // Remove the primary image
      } else {
        updatedImageUrls.additional_images =
          updatedImageUrls.additional_images.filter((url) => url !== imageUrl); // Remove the specific additional image
      }

      // Step 4: Update the image record in the database
      await prisma.product_images.update({
        where: {
          image_id: imageRecord.image_id,
        },
        data: {
          image_urls: updatedImageUrls,
        },
      });

      res
        .status(200)
        .json({ message: "Image deleted successfully from the database" });
    } catch (error) {
      console.error("Error deleting image:", error);
      res
        .status(500)
        .json({ error: "Failed to delete image from the database" });
    }
  }

  async getAllProductsForAdmin(req, res) {
    let {
      searchTerm,
      sort,
      filter,
      page = 1,
      limit = 10,
      category_id,
      subCategory_id,
    } = req.query;

    try {
      const processedSort = sort
        ? sort.trim().toLowerCase().replace(/-/g, " ")
        : null;
      const processedFilter = filter
        ? filter.trim().toLowerCase().replace(/-/g, " ")
        : null;

      const skip = (page - 1) * limit;
      const take = parseInt(limit);

      const currentDate = new Date();

      let productWhere = {
        status: "approved",
      };

      // Search term logic for products
      if (searchTerm) {
        productWhere.OR = [
          { name: { contains: searchTerm?.trim(), mode: "insensitive" } },
          { description: { contains: searchTerm.trim(), mode: "insensitive" } },
        ];
      }

      // Query for product filtering
      const products = await prisma.products.findMany({
        where: productWhere,
        include: {
          variants: {
            include: {
              productImages: true, // Correctly includes the productImages relation
            },
          },
        },
        // skip,
        // take,
      });

      const productCodes = products.map((product) => product.product_code);

      let variantWhere = {};

      // Filter logic for variants
      if (processedFilter) {
        if (processedFilter === "under 2000") {
          variantWhere.discounted_price = { lte: 2000 };
        } else if (processedFilter === "2000 to 2500") {
          variantWhere.discounted_price = { gte: 2000, lte: 2500 };
        } else if (processedFilter === "2500 to 3000") {
          variantWhere.discounted_price = { gte: 2500, lte: 3000 };
        } else if (processedFilter === "3000 to 3500") {
          variantWhere.discounted_price = { gte: 3000, lte: 3500 };
        } else if (processedFilter === "3500 to 5000") {
          variantWhere.discounted_price = { gte: 3500, lte: 5000 };
        } else if (processedFilter === "5000 to 10000") {
          variantWhere.discounted_price = { gte: 5000, lte: 10000 };
        } else if (processedFilter === "10000 to 14500") {
          variantWhere.discounted_price = { gte: 10000, lte: 14500 };
        } else if (processedFilter === "all price") {
          variantWhere = { product_code: { in: productCodes } }; // No additional filters
        } else {
          const [min, max] = processedFilter.split("to").map(Number);
          variantWhere.discounted_price = { gte: min, lte: max };
        }
      }

      // Sorting logic for variants
      const orderBy = processedSort
        ? processedSort.trim().toLowerCase() === "low to high"
          ? { discounted_price: "asc" }
          : { discounted_price: "desc" }
        : undefined;

      const variants = await prisma.productVariant.findMany({
        where: {
          product_code: { in: productCodes },
          ...variantWhere,
          product: {
            name: {
              contains: searchTerm?.trim(),
              mode: "insensitive",
            },
          },
        },
        include: {
          product: true, // Ensure the product relationship is included
          productImages: true,
        },
        orderBy,
      });

      const totalDocuments = await prisma.products.count({
        where: {
          ...productWhere,
          variants: {
            some: { ...variantWhere },
          },
        },
      });

      // Initialize the response structure
      let productsMap = new Map();

      // Process each variant and group by product_code
      variants.forEach((variant) => {
        const product = variant.product;

        // Skip if the product does not exist for this variant
        if (!product) {
          console.warn(
            `Variant with ID ${variant.id} does not have an associated product.`
          );
          return;
        }

        // Check if the product already exists in the map
        if (!productsMap.has(product.product_code)) {
          productsMap.set(product.product_code, {
            product: {
              id: product.id,
              product_id: product.product_id,
              product_code: product.product_code,
              name: product.name,
              border: product.border,
              pattern: product.pattern,
              inclusions: product.inclusions,
              description: product.description,
              fabric: product.fabric,
              discounted_percentage: product.discounted_percentage,
              category_id: product.category_id,
              subcategory_id: product.subcategory_id,
              collection_id: product.collection_id,
              type_id: product.type_id,
              new_arrival: product.new_arrival,
              status: product.status,
              manufacturer: product.manufacturer || null,
              return_policy: product.return_policy || null,
              reason_for_rejection: product.reason_for_rejection || null,
              admin_user_id: product.admin_user_id || null,
              tag_id: product.tag_id,
              buy_count: product.buy_count,
              created_at: product.created_at,
              updated_at: product.updated_at,
              startDate: product.startDate, // Include startDate
              endDate: product.endDate,
            },
            variations: [],
          });
        }

        const productEntry = productsMap.get(product.product_code);

        // Process product images and variants
        const images = {
          primary_image:
            variant.productImages?.image_urls?.primary_image || null,
          additional_images:
            variant.productImages?.image_urls?.additional_images || [],
        };

        // Add unique color variations to prevent duplicates
        const existingColor = productEntry.variations.find(
          (variation) => variation.color === variant.color
        );

        if (existingColor) {
          // Update existing color's variant if needed
          existingColor.variants.push({
            size: variant.size,
            quantity: variant.sku,
            price: variant.price,
            discountedPrice: variant.discounted_price,
          });
        } else {
          // Add new color variation
          productEntry.variations.push({
            color: variant.color,
            productImages: images,
            variants: [
              {
                size: variant.size,
                quantity: variant.sku,
                price: variant.price,
                discountedPrice: variant.discounted_price,
              },
            ],
          });
        }
      });

      // Prepare the response in the desired format
      const product = Array.from(productsMap.values());

      const productWithRatings = await Promise.all(
        product.map(async (p) => {
          const review = await prisma.review.findFirst({
            where: {
              product_id: p.product.product_id,
            },
            include: { reviewDetails: true },
          });

          const avg_rating = review?.average_rating || 0;
          const number_of_reviews = review?.reviewDetails?.length || 0;

          return {
            ...p,
            product: {
              ...p.product,
              average_rating: avg_rating,
              number_of_reviews: number_of_reviews,
            },
          };
        })
      );

      let sortedProducts = productWithRatings;

      if (!processedSort || processedSort === "all price") {
        sortedProducts = productWithRatings.sort((a, b) => {
          const dateA = new Date(a.product.updated_at);
          const dateB = new Date(b.product.updated_at);
          return dateB - dateA; // Descending order
        });
      }

      if (
        (category_id &&
          subCategory_id &&
          category_id !== '""' &&
          subCategory_id !== '""') ||
        (category_id && category_id !== '""')
      ) {
        // Convert and trim inputs
        category_id = category_id?.trim() || "";
        subCategory_id = subCategory_id?.trim() || "";

        // Filter products
        const filteredProducts = sortedProducts.filter((u) => {
          // Check if subCategory_id is provided
          if (subCategory_id) {
            // Match both category_id and subCategory_id
            return (
              String(u.product.category_id).trim() === category_id &&
              String(u.product.subcategory_id).trim() === subCategory_id
            );
          } else {
            // Match only category_id
            return String(u.product.category_id).trim() === category_id;
          }
        });

        // Pagination logic
        const startIndex = (parseInt(page) - 1) * limit;
        const paginatedProducts = filteredProducts.slice(
          startIndex,
          startIndex + parseInt(limit)
        );

        return res.status(200).json({
          error: false,
          message: "Products fetched successfully",
          totalDocuments: filteredProducts.length,
          currentPage: parseInt(page),
          totalPages: Math.ceil(filteredProducts.length / limit),
          products: paginatedProducts,
        });
      }

      const startIndex = (parseInt(page, 10) - 1) * limit;
      const endIndex = startIndex + parseInt(limit);

      const paginatedProducts = sortedProducts.slice(startIndex, endIndex);

      return res.status(200).json({
        error: false,
        message: "Products fetched successfully",
        totalDocuments,
        currentPage: parseInt(page),
        totalPages: Math.ceil(totalDocuments / limit),
        products: paginatedProducts,
      });
    } catch (error) {
      console.error(error);
      res.status(500).json({
        error: true,
        message: "An error occurred while fetching products.",
      });
    }
  }
}

module.exports = Products;
