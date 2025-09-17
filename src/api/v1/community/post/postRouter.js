const express = require("express");

const router = express.Router();

const PostController = require("./postController");

const { validatePost } = require("./postMiddleware");

const authMiddleware = require("../../../common/auth/authMiddleware");

const uploadMiddleWare = require("../../../common/utils/s3/fileUpload");

router.post(
  "/",
  authMiddleware.checkCookieExpiration,
  authMiddleware.isVerifyUser,
  authMiddleware.authenticateAndAuthorizeMultipleRoles(["user", "admin"]),
  uploadMiddleWare.array("files", 5),
  validatePost,
  PostController.createPost
);

router.post(
  "/:postId/:status",
  authMiddleware.checkCookieExpiration,
  authMiddleware.isVerifyUser,
  authMiddleware.authenticateAndAuthorizeMultipleRoles(["user", "admin"]),
  PostController.likePost
);

router.get("/", PostController.getPost);

router.get("/getTrendingPosts", PostController.getTrendingPosts);

router.get("/:postId", PostController.getPostById);

router.put(
  "/:postId",
  authMiddleware.checkCookieExpiration,
  authMiddleware.isVerifyUser,
  authMiddleware.authenticateAndAuthorizeMultipleRoles(["user", "admin"]),
  uploadMiddleWare.array("files", 5),
  validatePost,
  PostController.updatePost
);

router.delete(
  "/:postId",
  authMiddleware.checkCookieExpiration,
  authMiddleware.isVerifyUser,
  authMiddleware.authenticateAndAuthorizeMultipleRoles(["user", "admin"]),
  PostController.deletePost
);

module.exports = router;
