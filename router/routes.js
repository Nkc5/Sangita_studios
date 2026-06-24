const express = require("express");
const multer = require("multer");
const prisma = require("../datastore/db");
const Products = require('../controllers/product_contoller');
const userAuthController = require("../controllers/user-auth");
const userController = require("../controllers/user")
const addressController = require("../controllers/address_controller");
const wishListController = require("../controllers/wishlist_controller");
const ordersController = require("../controllers/order_controller")
const collectionController = require("../controllers/collection_controller");
const paymentController = require("../controllers/payment-gatway");
const adminController = require("../controllers/admin-user_controllers");
const adminRoleController = require("../controllers/admin-role_controller");
const vendorController = require("../controllers/vendor-role_controller")
const rewardController = require("../controllers/rewards_controller");
const contactController = require("../controllers/contact-us_controller");
const featureController = require("../controllers/feature_and_shipping_controller");
const typeController = require("../controllers/type_controller");
const youtubeLinks = require('../controllers/youtube_controller');
const FAQController = require("../controllers/FAQ_controller");
const Category = require('../controllers/category_controller');
const twilio_controller = require('../controllers/twilio');
const galleryImages = require('../controllers/gallery_controller');
const PopularTags = require('../controllers/popularTags_controller');
const Rating = require('../controllers/rating_controller');
const Cart = require('../controllers/cart_controller');
const newsletter = require('../controllers/newsletter_controller');
const authUser = require('../middleware/authMiddleware');
const { uploadImage } = require("../utils/utils");
const customRole = require("../middleware/RBAC_Middleware");
const {convertCurrency, getCountryCode, convertRates, currencyConvert} = require('../controllers/currencyConverter_controller');

const multipleProductsUpload = require('../controllers/multiple_products_uploads.js');
const { createHero, getHero, createMarqueue, getMarqueue,deleteBanner,deleteHero, createBanner, getBanner, deleteHeaderMarque, createHeaderMarque, getHeaderMarque, deleteMarque, updateMarque, editHeaderMarque} = require('../controllers/hero_controller');
const { createCoupon, validateCoupon, getAllCoupons, getCouponById, updateCoupon, deleteCoupon, checkUser} = require('../controllers/coupon_controller');




const router = express.Router();

const upload = multer({ storage: multer.memoryStorage() });


router.get('/', (req, res) => {
    return res.send("hello from server");
})





// coupon code
router.post('/coupon', createCoupon);
router.get('/coupons', getAllCoupons);
router.get('/coupon/:coupon_id', getCouponById);
router.put('/coupon/:coupon_id', updateCoupon);
router.delete('/coupon/:coupon_id', deleteCoupon);
router.post('/validate/coupon', validateCoupon);
router.post('/check/user',authUser, checkUser);




// hero, banner and marqueue
router.post('/hero', upload.array('files'), createHero);
router.get('/hero', getHero);
router.post('/marqueue',authUser, customRole("superior","admin"), createMarqueue);
router.get('/marqueue', getMarqueue);
router.patch('/marqueue/:marqueue_id',authUser, customRole("superior","admin"), updateMarque);
router.delete('/marqueue/:marqueue_id',authUser, customRole("superior","admin"), deleteMarque);
router.post('/banner', upload.single('file'), createBanner);
router.get('/banner', getBanner);
router.delete('/banner/:banner_id', deleteBanner);
router.delete('/hero/:hero_id', deleteHero);
router.delete('/header-marqueue/:marqueue_id',authUser,customRole("superior","admin"), deleteHeaderMarque);
router.post('/header-marqueue',authUser,customRole("superior","admin"), createHeaderMarque);
router.get('/header-marqueue', getHeaderMarque);
router.patch('/header-marqueue/:marqueue_id', authUser, customRole("superior","admin"), editHeaderMarque);

//feature and shipping apis

router.post('/feature',authUser,customRole("superior","admin"), featureController.createFeatureInfo);
router.get('/feature', featureController.getFeatureInfo);
router.delete('/feature/:feature_id',authUser,customRole("superior","admin"), featureController.deleteFeatureInfo);
router.patch('/feature/:feature_id',authUser,customRole("superior","admin"), featureController.editFeatureInfo);

router.post('/shipping',authUser,customRole("superior","admin"), featureController.createShippingInfo);
router.get('/shipping', featureController.getShippingInfo);
router.delete('/shipping/:shipping_id',authUser,customRole("superior","admin"), featureController.deleteShippingInfo);
router.patch('/shipping/:shipping_id',authUser,customRole("superior","admin"), featureController.editShippingInfo);

// FAQ routes

router.post('/faq',authUser,customRole("superior","admin"), FAQController.createAfaq);
router.get('/faq', FAQController.getAllFaqs);
router.delete('/faq/:faq_id',authUser,customRole("superior","admin"), FAQController.deleteFaqs);
router.patch('/faq/:faq_id',authUser,customRole("superior","admin"), FAQController.updateFaqs)


// currency converter
router.post('/cc', currencyConvert)
router.get('/cc', getCountryCode)

// multiple products upload
router.post('/multiple/products', upload.single('file'), multipleProductsUpload);


// User Auth Module
router.post("/users/register",userAuthController.registerUser)
router.post("/users/login",userAuthController.userLogin)
router.post("/users/change-password", authUser,userAuthController.changePassword)
router.post("/users/logout", userAuthController.logout)

//OTP-Login Module

router.post("/send-otp", twilio_controller.sendOtp)
router.post("/verify-otp", twilio_controller.verifyOtp)

// User Module
router.get("/users",authUser,customRole("admin"), userController.getAllUsers);
router.get("/users/profile",authUser, userController.getUserByToken)
router.get("/users/:user_id", userController.getUserById);
router.patch("/users",authUser, userController.updateUserById);
router.patch("/users/multiple-users", userController.updateMultipleUsers); 
router.delete("/users/:user_id", userController.deleteUserById);
router.delete("/users", userController.deleteMultipleUsers);
router.get("/users/search",userController.searchUsers)


//rewards module
router.post("/rewards", authUser, rewardController.submitMembershipForm)
router.get("/memberships/check-in", authUser,rewardController.checkMembership)


//address module
router.post("/address",authUser, addressController.createAddress);
router.get("/address",authUser, addressController.getAllAddresses);
router.get("/address/:address_id", addressController.getAddressById);
router.patch("/address/:address_id",authUser, addressController.updateAddressById);
router.patch("/address/multiple-address", addressController.updateMultipleAddresses); 
router.delete("/address/:address_id",authUser, addressController.deleteAddressById);
router.delete("/address/multiple-address", addressController.deleteMultipleAddresses);
router.get("/address/search",addressController.searchAddresses)


// products
const products = new Products();
router.post('/products',upload.any(),authUser,customRole("superior","admin","vendor"), products.createProducts)
// router.get('/products', products.getAllProducts);
router.get('/products', products.getAllProductsWithSearchSortandFilter);
router.get('/products/:product_id', products.getProductByID);
router.put('/products', upload.any(),authUser,customRole("superior","admin"), products.updateProduct);
router.delete('/products/:product_code',authUser,customRole("superior","admin"), products.deleteProduct);
router.delete('/products',authUser,customRole("superior","admin"), products.deleteProducts);
router.get('/products/filter', products.filterWithPrice);
router.get('/products/sort', products.sortWithPrice);

router.get('/new-arrival', products.newArraivalProducts)
router.get('/luxury-products', products.getLuxuryProducts)
router.post('/duplicate/:product_id', products.duplicateProduct)
router.delete('/image/:product_code', products.deleteImages)
router.get('/products-admin', products.getAllProductsForAdmin)



// category
const category = new Category();

router.post('/category',upload.single('file'), category.createCategory);
router.post('/subcategory',upload.array('files'), category.creatSubCategories);
router.get('/subcategory', category.getSubcategory);
router.get('/subcategory/:subcategory_id', category.getSubcategoryById);
router.get('/header-category', category.getCategoriesforWebsiteHeader)
router.get('/categories', category.getCategories);
router.get('/category/:category_id', category.getCategoryByID);
router.put('/category/:category_id',upload.single('file'), category.updateCategory);
router.put('/subcategory/:subcategory_id', category.updateSubCategory);
router.delete('/category/:category_id', category.deleteCategory);
router.delete('/subcategory/:subcategory_id', category.deleteSubCategory);


router.get('/dress/category', category.dressProducts)




//newsletter routes

router.post("/newsletter", newsletter.createSubscription);
router.delete('/newsletter',newsletter.deleteSubscription);
router.get('/newsletter/:newsletter_id', newsletter.getSubscriptionById);
router.get('/newsletter', newsletter.getAllSubscriptions);
router.patch('/newsletter/:newsletter_id', newsletter.updateSubscription);

// popular tags

const popularTags = new PopularTags();
router.post('/search-keyword', popularTags.trackSearch);
router.get('/get-popularTags', popularTags.getPopularTags);
router.put('/update-popularTags/:tag_id', popularTags.updateTag);
router.delete('/delete-popularTags/:tag_id', popularTags.deleteTags);
router.get('/get-products-byTag', popularTags.getProductsByTags);
router.put('/update-viewCount/:subcategory_id', popularTags.updateViewCount);

// wishlist module
router.get('/wishlist',authUser, wishListController.getWishlist)
router.post('/wishlist',authUser, wishListController.addToWishlist);
router.delete('/wishlist',authUser, wishListController.removeFromWishlist);


// customer rating
const rating = new Rating();

router.post('/reviews',authUser, rating.createReview);
router.get('/reviews/:product_id',authUser, rating.getAllReviews);
router.put('/reviews',authUser, rating.updateReview);
router.delete('/reviews',authUser, rating.deleteReview);

// collection 
router.get('/collections', collectionController.getAllCollections); 
router.post ('/upload-image',upload.single('file'), uploadImage)
router.post('/collections',upload.single("file"), collectionController.createCollection);
router.get('/collections/:collection_id', collectionController.getCollectionById);
router.patch('/collections/:collection_id',upload.single('file'),collectionController.updateCollection);
router.delete('/collections/:collection_id', collectionController.deleteCollection);
router.delete('/collections/multiple-collections', collectionController.deleteMultipleCollections)
router.get('/collections/search', collectionController.searchCollection)

// collection 
router.get('/get-types', typeController.getAllTypes); 
router.post('/create-type', upload.single('file'), typeController.createType);
router.get('/get-type/:type_id', typeController.getTypeById);
router.patch('/update-type/:type_id',upload.single("file"), typeController.updateType);
router.delete('/delete-type/:type_id', typeController.deleteType);
router.delete('/delete-types', typeController.deleteMultipleTypes)
router.get("/search-type",typeController.searchType)


// cart module
const cart = new Cart();
router.post('/cart',authUser, cart.addToCart)
router.get('/cart',authUser, cart.getCartProducts);
router.delete('/cart',authUser, cart.removeFromCart);
router.delete('/cart/remove-all-itemms',authUser, cart.removeAllItemsFromCart);
router.put('/cart',authUser, cart.updateCart);


//payment module

router.post('/order',authUser, paymentController.createOrder);
router.get('/orders',authUser,customRole("superior","admin"), ordersController.getAllOrders);
router.get('/user-orders',authUser,ordersController.getOrdersByUser)
router.get('/order/:order_id',authUser, ordersController.getOrdersByOrderId)
router.post('/payment/verify',authUser, paymentController.verifyPayment);
router.patch('/order/:order_id',authUser,customRole("superior","admin"), ordersController.updateOrderStatus)
router.post('/payment/fail',authUser, paymentController.handleFailedPayment)

// contact-us module

router.post('/contact-us', contactController.submitContactUsDetails);
router.get('/contact-us/:contact_us_id', contactController.getContactDetailsById);
router.get('/contact-us', contactController.getAllContacts);
router.patch('/contact-us/:contact_us_id', contactController.updateContactDetails);
router.delete('/contact-us/:contact_us_id', contactController.deleteContactDetails);

// youtube-video-links

router.post('/youtube-links',authUser,customRole("superior","admin"), youtubeLinks.createMultipleVedioLinks)
router.post('/youtube-main-link',authUser,customRole("superior","admin"), youtubeLinks.createMainVedioLink)
router.get('/youtube-links', youtubeLinks.getAllVedioLinks)
router.delete('/youtube-links/:video_id',authUser,customRole("superior","admin"), youtubeLinks.deleteVideoLink)
router.patch('/youtube-links/:video_id',authUser,customRole("superior","admin"), youtubeLinks.updateVideoLink)


//gallery-images

router.post('/gallery-images',upload.array('file'),authUser,customRole("superior","admin"), galleryImages.createMultipleImageLinks)
router.get('/gallery-images', galleryImages.getAllImageLinks)
router.delete('/gallery-images',authUser, customRole("superior","admin"), galleryImages.deleteImageLink)


// adimin-user login module
router.post('/admin/user/register', adminController.addUser);
router.post('/admin/user/login', adminController.loginAdminUser);
router.get('/admin/user', authUser,customRole("superior","admin"),adminController.viewAllAdminandVendors)
router.get("/admin/:admin_user_id",authUser,customRole("superior","admin"),adminController.viewAdmin)

router.get('/admin-products',authUser,customRole("superior","admin"),adminController.getPendingProducts);
router.get('/vendor-products',authUser,customRole("superior","admin","vendor"),adminController.vendorProducts)

//vendor routes

router.post('/vendor/user',authUser, customRole("superior","admin"), vendorController.addAdminOrVendor);
router.patch('/vendor/user/:admin_user_id',authUser, customRole("superior"), vendorController.updateVendorOrAdmin);
router.delete('/vendor/user/:admin_user_id', authUser, customRole("superior","admin"), vendorController.deleteVendor)
router.get("/vendor/profile",authUser,vendorController.getUserByToken)



module.exports = router
