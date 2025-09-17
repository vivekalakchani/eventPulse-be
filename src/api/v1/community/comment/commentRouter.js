const express = require("express");

const router = express.Router();

const CommentController = require("./commentController");

const { validateComment } = require("./commentMiddleware");

const authMiddleware = require("../../../common/auth/authMiddleware");

const uploadMiddleWare = require("../../../common/utils/s3/fileUpload");

router.post(
  "/",
  authMiddleware.checkCookieExpiration,
  authMiddleware.isVerifyUser,
  authMiddleware.authenticateAndAuthorizeMultipleRoles(["user", "admin"]),
  uploadMiddleWare.array("files", 5),
  validateComment,
  CommentController.createComment
);

router.post(
  "/:commentId/:status",
  authMiddleware.checkCookieExpiration,
  authMiddleware.isVerifyUser,
  authMiddleware.authenticateAndAuthorizeMultipleRoles(["user", "admin"]),
  CommentController.likeComment
);

router.get("/", CommentController.getComment);

router.get("/:commentId", CommentController.getCommentById);

router.put(
  "/:commentId",
  authMiddleware.checkCookieExpiration,
  authMiddleware.isVerifyUser,
  authMiddleware.authenticateAndAuthorizeMultipleRoles(["user", "admin"]),
  uploadMiddleWare.array("files", 5),
  validateComment,
  CommentController.updateComment
);

router.delete(
  "/:commentId",
  authMiddleware.checkCookieExpiration,
  authMiddleware.isVerifyUser,
  authMiddleware.authenticateAndAuthorizeMultipleRoles(["user", "admin"]),
  CommentController.deleteComment
);

module.exports = router;
