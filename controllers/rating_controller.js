const prisma = require("../datastore/db");
const CustomError = require("../utils/customError");

class Rating {


  createReview = async (req, res) => {
    let { product_id, rating, comment } = req.body;

    try {
      product_id = String(product_id).trim();
      rating = parseInt(rating);
      comment = String(comment).trim();

      const user_id = req.user.user_id;

      console.log("user_id", user_id);

      const purchase = await prisma.order.findFirst({
        where: {
          user_id, // Matches the user ID
          OrderProduct: {
            some: {
              product_id, // Checks if at least one OrderProduct matches the product_id
            },
          },
        },
      });
      

      console.log("purchase", purchase);

      if (!purchase) {
        throw new CustomError(
          "Only customers who purchased the product can leave a review.",
          404
        );
      }

      const existingProductReview = await prisma.review.findFirst({
        where: { product_id },
      });

      let id, response;
      if (!existingProductReview) {
         response = await prisma.review.create({
          data: {
            product_id,
          },
        });
        id = response.id;
      } else {
        id = existingProductReview.id;
      }

      const existingReview = await prisma.review.findFirst({
        where: {
          product_id,
          reviewDetails: {
            some: { user_id },
          },
        },
      });

      if (existingReview) {
        throw new CustomError("You have already reviewed this product, please update", 400);
      }

      const review = await prisma.review_details.create({
        data: { user_id, rating, comment, reviewId: id },
       
      });

      const allRatings = await prisma.review_details.findMany({
        where: { reviewId: id },
        select: { rating: true },
      });

      const totalRatings = allRatings.length;
      const sumOfRatings = allRatings.reduce(
        (sum, detail) => sum + detail.rating,
        0
      );
      const averageRating = parseFloat(
        (sumOfRatings / totalRatings).toFixed(2)
      );

      
      await prisma.review.update({
        where: { id },
        data: { average_rating: averageRating },
      });

      console.log(response);

      return res.status(201).send({
        error: false,
        message: "Review created successfully.",
        data: [{...response,...review}],
      });
    } catch (error) {
      console.log(error);
      return res.status(error.status || 400).send({
        error: true,
        message: error.message || "something went wrong",
        data: [],
      });
    }
  };

  getAllReviews = async (req, res) => {
    let { product_id } = req.params;

    try {
      product_id = String(product_id).trim();

      console.log("product_id", product_id)

      const reviews = await prisma.review.findMany({
        where: { product_id:product_id },
        include: { reviewDetails: true },
      });

      console.log("reviews", reviews)

      if (!reviews || reviews.length === 0) {
        throw new CustomError("No reviews for this product", 404);
      }

      return res.status(200).send({
        error: false,
        message: "success",
        data: reviews,
      });
    } catch (error) {
      console.log(error);
      return res.status(error.status || 400).send({
        error: true,
        message: error.message || "something went wrong",
        data: [],
      });
    }
  };







  updateReview = async (req, res) => {
    let { review_id, comment, rating } = req.body;

    try {
      const user_id = req.user.user_id;
      review_id = String(review_id).trim();
     if(rating) rating = parseInt(rating);
     if(comment) comment = String(comment).trim();


      const existingReview = await prisma.review.findFirst({
        where: {
          review_id,
          reviewDetails: {
            some: { user_id },
          },
        },
        include: {
          reviewDetails: true,
        },
      });

      console.log("existingReview", existingReview);

      if (!existingReview) {
        throw new CustomError("no review found!", 404);
      }

      const updateData = {};
      if (comment) updateData.comment = comment;
      if (rating) updateData.rating = rating;

      if (Object.keys(updateData).length === 0) {
        throw new CustomError("No fields provided to update.", 400);
      }

      const updatedReview = await prisma.review_details.update({
        where: {
          id: existingReview.reviewDetails[0].id,
        },
        data: updateData,
      });

      if (rating) {
        const allRatings = await prisma.review_details.findMany({
          where: { reviewId: existingReview.id },
          select: { rating: true },
        });

        const totalRatings = allRatings.length;
        const sumOfRatings = allRatings.reduce(
          (sum, detail) => sum + detail.rating,
          0
        );
        const averageRating = parseFloat(
          (sumOfRatings / totalRatings).toFixed(2)
        );

        await prisma.review.update({
          where: { id: existingReview.id },
          data: { average_rating: averageRating },
        });
      }

      return res.status(200).send({
        error: false,
        message: "Review updated successfully.",
        data: [updatedReview],
      });
    } catch (error) {
      console.log(error);
      return res.status(error.status || 400).send({
        error: true,
        message: error.message || "something went wrong",
        data: [],
      });
    }
  };

  deleteReview = async (req, res) => {
    let { product_id } = req.body;

    try {
      const user_id = req.user.user_id;
      product_id = String(product_id).trim();

      const existingReview = await prisma.review.findFirst({
        where: {
          product_id,
          reviewDetails: {
            some: {
              user_id,
            },
          },
        },
        include: { reviewDetails: true },
      });

      console.log(existingReview);

      if (!existingReview) {
        throw new CustomError("No review found!", 404);
      }

      const deletedReview = await prisma.review_details.delete({
        where: { id: existingReview.reviewDetails[0].id },
      });

      return res.status(200).json({
        error: false,
        message: "successfully deleted",
        data: [{ deletedReviewId: deletedReview.id }],
      });
    } catch (error) {
      console.log(error);
      return res.status(error.status || 400).send({
        error: true,
        message: error.message || "something went wrong",
        data: [],
      });
    }
  };
}

module.exports = Rating;
