const express = require("express");
const router = express.Router();
const EventController = require("./eventController"); // Ensure the correct path
const {
  validateCreateEvent,
  validateUpdateEvent,
} = require("./eventMiddleware");
const authMiddleware = require("../../common/auth/authMiddleware");
const uploadMiddleWare = require("../../common/utils/s3/fileUpload");

router.post(
  "/",
  authMiddleware.checkCookieExpiration,
  authMiddleware.isVerifyUser,
  authMiddleware.authenticateAndAuthorizeMultipleRoles(["user", "admin"]),
  uploadMiddleWare.array("files", 5),
  validateCreateEvent,
  EventController.createEvent
);

router.get("/", EventController.getEvents);

// // Get a single Event by ID - accessible by the Event's company or superadmins
router.get(
  "/:eventId",
  authMiddleware.checkCookieExpiration,
  authMiddleware.isVerifyUser,
  authMiddleware.authenticateAndAuthorizeMultipleRoles(["user", "admin"]),
  EventController.getEventById
);

// Update Event - only accessible by the Event's company or superadmins
router.put(
  "/:eventId",
  authMiddleware.checkCookieExpiration,
  authMiddleware.isVerifyUser,
  authMiddleware.authenticateAndAuthorizeMultipleRoles(["user", "admin"]),
  uploadMiddleWare.array("files", 20000),
  validateUpdateEvent,
  EventController.updateEvent
);

// Delete Event - only accessible by the Event's company or superadmins
router.delete(
  "/:eventId",
  authMiddleware.checkCookieExpiration,
  authMiddleware.isVerifyUser,
  authMiddleware.authenticateAndAuthorizeMultipleRoles(["user", "admin"]),
  EventController.deleteEvent
);

module.exports = router;
