const express = require("express");
const router = express.Router();
const RegisterEventController = require("./registerEventController");
const authMiddleware = require("../../common/auth/authMiddleware");

router.post(
  "/:eventId",
  authMiddleware.checkCookieExpiration,
  authMiddleware.isVerifyUser,
  authMiddleware.authenticateAndAuthorizeMultipleRoles(["user", "admin"]),
  RegisterEventController.registerForEvent
);

router.get(
  "/",
  authMiddleware.checkCookieExpiration,
  authMiddleware.isVerifyUser,
  authMiddleware.authenticateAndAuthorizeMultipleRoles(["user", "admin"]),
  RegisterEventController.getRegisterEvents
);

router.get(
  "/:eventId",
  authMiddleware.checkCookieExpiration,
  authMiddleware.isVerifyUser,
  authMiddleware.authenticateAndAuthorizeMultipleRoles(["user", "admin"]),
  RegisterEventController.getRegisteredUserEmailsController
);

router.get(
  "/:eventId/userIds",
  authMiddleware.checkCookieExpiration,
  authMiddleware.isVerifyUser,
  authMiddleware.authenticateAndAuthorizeMultipleRoles(["user", "admin"]),
  RegisterEventController.getRegisteredUserId
);

router.delete(
  "/:eventId",
  authMiddleware.checkCookieExpiration,
  authMiddleware.isVerifyUser,
  authMiddleware.authenticateAndAuthorizeMultipleRoles(["user", "admin"]),
  RegisterEventController.deleteRegistration
);

module.exports = router;
