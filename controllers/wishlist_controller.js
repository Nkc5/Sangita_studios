const prisma = require("../datastore/db");
const crypto = require("crypto");

const getWishlist = async (req, res) => {
  try {
    const user_id = req.user.user_id;

    const list = await prisma.wishList.findFirst({
      where: { user_id: user_id },
      include: { wishlistProducts: true },
    });

    if (!list) {
      throw new Error("Wishlist not found.");
    }

    const productIds = list.wishlistProducts.map((item) => item.product_id);

    const products = await Promise.all(
      productIds.map(async (product_id) => {
        const product = await prisma.products.findUnique({
          where: { product_id },
          include: {
            variants: {
              include: {
                productImages: true, // Include the productImages relation
              },
            },
          },
        });

        if (product) {
          const review = await prisma.review.findFirst({
            where: { product_id },
            include: { reviewDetails: true },
          });

          return {
            ...product,
            Review: {
              average_rating: review?.average_rating || 0,
              reviewCount: review?.reviewDetails?.length || 0, // Count reviewDetails
            },
          };
        }
        return null;
      })
    );

    const wishlistProductsWithDetails = list.wishlistProducts.map((item) => {
      const product = products.find(
        (product) => product && product.product_id === item.product_id
      );

      return {
        ...item,
        Product: product || null,
      };
    });

    wishlistProductsWithDetails.sort(
      (a, b) => new Date(b.added_At) - new Date(a.added_At)
    );

    return res.status(200).json({
      status: "success",
      list: { ...list, wishlistProducts: wishlistProductsWithDetails },
    });
  } catch (error) {
    console.log(error);
    return res.status(400).send({ status: "error", message: error.message });
  }
};

const addToWishlist = async (req, res) => {
  const { variant_id, product_id } = req.body;
  const user_id = req.user.user_id;

  try {
    const productDetails = await prisma.productVariant.findFirst({
      where: { variant_id: variant_id },
    });

    console.log("productDetails", productDetails);

    if (!productDetails) {
      return res.send({
        status: "error",
        message: "Product not found",
      });
    }

    let wishlist = await prisma.wishList.findUnique({
      where: {
        user_id: user_id,
      },
      include: { wishlistProducts: true },
    });

    if (!wishlist) {
      console.log("camed here");
      wishlist = await prisma.wishList.create({
        data: {
          user_id: user_id,
          wishlistProducts: {
            create: [{
               product_id: product_id,
               productId: productDetails.id,
               image: req.body.image || null,
              }],
          },
        },
        include: { wishlistProducts: true },
      });
      console.log("Wishlist created and product added for user", wishlist);
      return res
        .status(201)
        .send({
          status: "success",
          message: "Product added to new wishlist",
          wishlist,
        });
    }

    const productExists = wishlist.wishlistProducts.some(
      (item) => item.product_id === product_id
    );

    if (productExists) {
      return res.status(400).send({
        status: "error",
        message: "Product already exists in the wishlist.",
      });
    }

    const wishListproduct = await prisma.wishlistproduct.create({
      data: {
        wishlist_id: wishlist.wishlist_id,
        product_id: product_id,
        productId: productDetails.id,
        image: req.body.image || null,
      },
    });

    res.send({
      message: "Product added to wishlist successfully",
      data: wishListproduct,
    });
  } catch (e) {
    console.error("Error adding product to wishlist:", e.message);
    res.status(500).send({
      status: "error",
      message: e.message,
    });
  }
};

const removeFromWishlist = async (req, res) => {
  try {
    const { product_id } = req.body;
    const user_id = req.user.user_id;

    const list = await prisma.wishList.findFirst({
      where: { user_id: user_id },
      include: { wishlistProducts: true },
    });

    if (!list) {
      throw new Error("Wishlist not found");
    }

    const productExists = list.wishlistProducts.some((item) => {
      console.log(item);
      console.log(item.product_id), console.log(product_id);
      return item.product_id == product_id;
    });

    if (!productExists) {
      return res.status(404).send({
        status: "error",
        message: "Product not found in the wishlist",
      });
    }

    await prisma.wishlistproduct.deleteMany({
      where: {
        product_id: product_id,
        wishlist_id: list.wishlist_id,
      },
    });

    return res
      .status(200)
      .send({ status: "success", message: "successfully removed" });
  } catch (error) {
    console.log(error);
    return res.status(400).send({ status: "error", message: error.message });
  }
};

module.exports = {
  getWishlist,
  addToWishlist,
  removeFromWishlist,
};
