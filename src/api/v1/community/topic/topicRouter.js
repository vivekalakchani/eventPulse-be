const express = require("express");

const router = express.Router();

const TopicController = require("./topicController");

const { validateTopic } = require("./topicMiddleware");

const authMiddleware = require("../../../common/auth/authMiddleware");

const uploadMiddleWare = require("../../../common/utils/s3/fileUpload");

router.post(
  "/",
  authMiddleware.checkCookieExpiration,
  authMiddleware.isVerifyUser,
  authMiddleware.authenticateAndAuthorizeMultipleRoles(["user", "admin"]),
  uploadMiddleWare.array("files", 5),
  validateTopic,
  TopicController.createTopic
);

router.post(
  "/:topicId/:status",
  authMiddleware.checkCookieExpiration,
  authMiddleware.isVerifyUser,
  authMiddleware.authenticateAndAuthorizeMultipleRoles(["user", "admin"]),
  TopicController.likeTopic
);

router.get("/", TopicController.getTopic);

router.get("/getTrendingTopics", TopicController.getTrendingTopics);

router.get("/:topicId", TopicController.getTopicById);

router.put(
  "/:topicId/:approvalStatus",
  authMiddleware.checkCookieExpiration,
  authMiddleware.isVerifyUser,
  authMiddleware.authenticateAndAuthorizeMultipleRoles(["admin"]),
  uploadMiddleWare.array("files", 5),
  validateTopic,
  TopicController.updateApprovalStatus
);

router.put(
  "/:topicId",
  authMiddleware.checkCookieExpiration,
  authMiddleware.isVerifyUser,
  authMiddleware.authenticateAndAuthorizeMultipleRoles(["user", "admin"]),
  uploadMiddleWare.array("files", 5),
  validateTopic,
  TopicController.updateTopic
);

router.delete(
  "/:topicId",
  authMiddleware.checkCookieExpiration,
  authMiddleware.isVerifyUser,
  authMiddleware.authenticateAndAuthorizeMultipleRoles(["user", "admin"]),
  TopicController.deleteTopic
);

module.exports = router;
