const express = require("express");
const router = express.Router();

const { signup } = require("../controllers/signupController");
const { signin } = require("../controllers/signinController");
const { forgotPassword} = require("../controllers/forgotPasswordController");
const { verifyOTP } = require("../controllers/otpController");
const {  resetPassword} = require("../controllers/resetPasswordController");
const { logout } = require("../controllers/userController");
const { googleAuth } = require("../controllers/googleAuthController");

const userController = require("../controllers/userController");



router.post("/signup", signup);
router.post("/signin", signin);
router.post("/google", googleAuth);
router.post("/forgot-password", forgotPassword);
router.post("/verify-otp", verifyOTP);
router.post("/reset-password", resetPassword);
router.post("/logout", logout);

// User list
router.get("/users", userController.getAllUsers);

// Signed-in user's profile
router.get("/user", userController.getUser);
router.put("/user", userController.updateUser);
router.delete("/user", userController.deleteUser);

// Subscription and Download routes
router.post("/fcm-token", userController.saveFcmToken);
router.get("/subscription", userController.getSubscriptionStatus);
router.post("/subscription/upgrade", userController.upgradeSubscription);
router.post("/subscription/create-order", userController.createRazorpayOrder);
router.post("/subscription/check-order-status", userController.checkOrderStatus);
router.post("/subscription/verify-payment", userController.verifyRazorpayPayment);
router.post("/subscription/webhook", userController.handleRazorpayWebhook);
router.post("/subscription/reset", userController.resetSubscription);
router.post("/downloads/record", userController.recordDownload);

module.exports = router;

