const prisma = require("../datastore/db.js");
const CustomError = require("../utils/customError.js");

class Cart {
  async addToCart(req, res) {
    let { product_id, quantity, color, size = null } = req.body;

    try {
      quantity = parseInt(quantity);
      product_id = String(product_id).trim();
      const user_id = req.user.user_id;

      console.log("user_id", user_id);
      const product = await prisma.products.findFirst({
        where: {
          product_id: product_id,
        },
      });

      if (!product) {
        throw new CustomError(
          `product with prodcut_id: ${product_id} not found`,
          404
        );
      }

      const variant = await prisma.productVariant.findFirst({
        where: {
          product_id: product_id,
          color: color,
          size: size,
        },
      });

      console.log("variant", variant);
      if (!variant) {
        throw new CustomError(
          `product with prodcut_id: ${product_id} not found`,
          404
        );
      }

      if (variant.sku < quantity) {
        throw new CustomError(
          `Requested quantity is not available. Available quantity: ${product.quantity}`,
          400
        );
      }

      let cart = await prisma.cart.findFirst({
        where: {
          user_id,
        },
      });

      if (!cart) {
        cart = await prisma.cart.create({
          data: {
            user_id: user_id,
          },
        });
      }

      console.log("inside", cart);

      const existingUserCart = await prisma.cartProducts.findFirst({
        where: {
          cart_id: cart.cart_id,
          product_id: product_id,
          variant_id: variant.variant_id,
        },
      });

      if (existingUserCart) {
        const updatedCartProduct = await prisma.cartProducts.update({
          where: {
            id: existingUserCart.id,
          },
          data: {
            quantity: existingUserCart.quantity + quantity,
          },
        });

        return res.status(200).send({
          error: false,
          message: "Product quantity updated in cart successfully",
          data: updatedCartProduct,
        });
      }

      const response = await prisma.cartProducts.create({
        data: {
          product_id: product_id,
          quantity: quantity,
          variant_id: variant.variant_id,
          cart: {
            connect: {
              cart_id: cart.cart_id,
            },
          },
          variant: {
            connect: {
              id: variant.id,
            },
          },
        },
      });

      return res.status(200).send({
        error: false,
        message: "product added to cart successfully",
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
  }

  async getCartProducts(req, res) {
    try {
      const user_id = req.user.user_id;

      const response = await prisma.cart.findFirst({
        where: {
          user_id,
        },
        include: {
          cartproducts: {
            include: {
              variant: {
                include: {
                  product: {
                    select: {
                      id: true,
                      name: true,
                    },
                  },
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

      if (!response) {
        throw new CustomError("Cart not found for the user", 404);
      }

      response.cartproducts.sort(
        (a, b) => new Date(b.updated_at) - new Date(a.updated_at)
      );

      const modifiedResponse = {
        ...response,
        cartProducts: response.cartproducts,
      };

      delete modifiedResponse.cartproducts;

      return res.status(200).send({
        error: true,
        message: "success",
        data: modifiedResponse,
      });
    } catch (error) {
      console.log(error);
      return res.status(error.status || 400).json({
        error: true,
        message: error.message || "something went wrong",
        data: [],
      });
    }
  }

  async updateCart(req, res) {
    let { product_id, quantity, variant_id } = req.body;

    try {
      const user_id = req.user.user_id;
      product_id = String(product_id).trim();
      quantity = parseInt(quantity);

      console.log("body", req.body);

      const cart = await prisma.cart.findUnique({
        where: { user_id },
      });

      console.log("cart", cart);


      if (!cart) {
        throw new CustomError(
          "Cart not found for the user, please add to the cart",
          404
        );
      }

      const product = await prisma.cartProducts.findFirst({
        where: {
          variant_id: variant_id,
        },
        include: { variant: true },
      });

      console.log("product", product);

      if (!product) {
        throw new CustomError(
          `product with prodcut_id: ${product_id} not found`,
          404
        );
      }

      if (quantity === 0) {
        await prisma.cartProducts.delete({
          where: {
            id: product.id,
            product_id: product_id,
          },
        });
      } else {
        const update = await prisma.cartProducts.update({
          where: {
            id: product.id,
          },
          data: {
            quantity: quantity,
          },
        });
        console.log("update", update);
      }

      const updatedCart = await prisma.cart.findFirst({
        where: {
          cart_id: cart.cart_id,
        },
        include: { cartproducts: true },
      });

      const modifiedResponse = {
        ...updatedCart,
        cartProducts: updatedCart.cartproducts,
      };

      delete modifiedResponse.cartproducts;

      return res.status(200).send({
        error: false,
        message: "product updated to cart successfully",
        data: modifiedResponse,
      });
    } catch (error) {
      console.log(error);
      return res.status(error.status || 400).json({
        error: true,
        message: error.message || "something went wrong",
        data: [],
      });
    }
  }

  async removeFromCart(req, res) {
    let { variant_id } = req.body;

    try {
      const user_id = req.user.user_id;
      variant_id = String(variant_id).trim();

      const response = await prisma.cart.findFirst({
        where: {
          user_id,
        },
        include: { cartproducts: true },
      });

      if (!response) {
        throw new CustomError("Cart not found for the user", 404);
      }

      const productExists = response.cartproducts.find(
        (p) => p.variant_id === variant_id
      );

      if (!productExists) {
        throw new CustomError("Product not found in the cart", 404);
      }

      await prisma.cartProducts.delete({
        where: {
          id: productExists.id,
        },
      });

      return res.status(200).send({
        error: false,
        message: "product deleted from cart successfully",
        data: [],
      });
    } catch (error) {
      console.log(error);
      return res.status(error.status || 400).json({
        error: true,
        message: error.message || "something went wrong",
        data: [],
      });
    }
  }

  async removeAllItemsFromCart(req, res) {
    try {
      const user_id = req.user.user_id;

      const cart = await prisma.cart.findFirst({
        where: {
          user_id,
        },
      });

      if (!cart) {
        throw new CustomError("no cart found to delete", 404);
      }

      await prisma.cartProducts.deleteMany({
        where: {
          cart_id: cart.cart_id,
        },
      });

      return res.status(200).send({
        error: false,
        message: "products deleted from cart successfully",
        data: [],
      });
    } catch (error) {
      console.log(error);
      return res.status(error.status || 400).json({
        error: true,
        message: error.message || "something went wrong",
        data: [],
      });
    }
  }
}

module.exports = Cart;
