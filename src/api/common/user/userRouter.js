const express = require("express");

const router = express.Router();

const Controller = require("./userController");

const authMiddleware = require("../auth/authMiddleware");

router.get(
  "/getUsers",
  authMiddleware.checkCookieExpiration,
  authMiddleware.isVerifyUser,
  authMiddleware.authenticateAndAuthorizeMultipleRoles(["admin"]),
  Controller.getAllUsers
);

router.get(
  "/getAdmins",
  authMiddleware.checkCookieExpiration,
  authMiddleware.isVerifyUser,
  authMiddleware.authenticateAndAuthorizeMultipleRoles(["admin"]),
  Controller.getAdminUserIds
);

router.get(
  "/getEmails",
  authMiddleware.checkCookieExpiration,
  authMiddleware.isVerifyUser,
  authMiddleware.authenticateAndAuthorizeMultipleRoles(["admin"]),
  Controller.getAllUserEmailsNotAdmin
);

router.put(
  "/updateUser",
  authMiddleware.checkCookieExpiration,
  authMiddleware.isVerifyUser,
  authMiddleware.authenticateAndAuthorizeMultipleRoles(["user", "admin"]),
  Controller.updateUser
);

router.delete(
  "/deleteUser",
  authMiddleware.checkCookieExpiration,
  authMiddleware.isVerifyUser,
  authMiddleware.authenticateAndAuthorizeMultipleRoles(["admin"]),
  Controller.deleteUser
);

module.exports = router;
