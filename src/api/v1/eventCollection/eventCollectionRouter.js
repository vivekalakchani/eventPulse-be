const express = require("express");

const router = express.Router();

const EventCollectionController = require("./eventCollectionController");

const { createCollectionValidation } = require("./eventCollectionMiddleware");

const authMiddleware = require("../../common/auth/authMiddleware");

router.post(
  "/",
  authMiddleware.checkCookieExpiration,
  authMiddleware.isVerifyUser,
  authMiddleware.authenticateAndAuthorizeMultipleRoles(["user", "admin"]),
  createCollectionValidation,
  EventCollectionController.createCollection
);

router.post(
  "/:eventCollectionId",
  authMiddleware.checkCookieExpiration,
  authMiddleware.isVerifyUser,
  authMiddleware.authenticateAndAuthorizeMultipleRoles(["user", "admin"]),
  EventCollectionController.addEventsToCollection
);

router.get("/", EventCollectionController.getCollection);

router.get("/:eventCollectionId", EventCollectionController.getCollectionById);

router.put(
  "/:eventCollectionId/:eventId",
  authMiddleware.checkCookieExpiration,
  authMiddleware.isVerifyUser,
  authMiddleware.authenticateAndAuthorizeMultipleRoles(["user", "admin"]),
  EventCollectionController.updateEventInCollection
);

router.delete(
  "/:eventCollectionId",
  authMiddleware.checkCookieExpiration,
  authMiddleware.isVerifyUser,
  authMiddleware.authenticateAndAuthorizeMultipleRoles(["user", "admin"]),
  EventCollectionController.deleteCollection
);

module.exports = router;
