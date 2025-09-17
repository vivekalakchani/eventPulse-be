const express = require("express");

const router = express.Router();

const Controller = require("./authController");

const middleware = require("./authMiddleware");

router.post("/signUp", Controller.signUp);

router.post("/confirmSignUp", Controller.handleUserConfirmation);

router.post("/resendCode", Controller.resendConfirmationCode);

router.post("/verifyUserKyc", Controller.verifyUserKYC);

router.post("/signIn", Controller.signIn);

router.post("/signOut", Controller.globalSignOut);

router.post("/forgotPassword", Controller.forgotPassword);

router.post("/resetPassword", Controller.resetPassword);

router.get("/notVerifiedUsers", Controller.notVerifiedUsers);

router.get("/check-verified", middleware.isVerifyUser, (req, res) => {
  res.status(200).json({ message: "User is verified", user: req.user });
});

module.exports = router;
