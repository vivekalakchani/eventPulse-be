/**
 * @module router
 * @description Main API routes for the application.
 * Groups routes for authentication, courses, and registration.
 */

const express = require("express");
const authRoutes = require("./common/auth/authRouter");
const userRoutes = require("./common/user/userRouter");
const postRouter = require("./v1/community/post/postRouter");
const commentRouter = require("./v1/community/comment/commentRouter");
const topicRouter = require("./v1/community/topic/topicRouter");
const eventRouter = require("./v1/event/eventRouter");
const eventCollectionRouter = require("./v1/eventCollection/eventCollectionRouter");
const registerEventRouter = require("./v1/registerEvent/registerEventRouter");

const router = express.Router();

router.use("/auth", authRoutes);
router.use("/user", userRoutes);
router.use("/v1/posts", postRouter);
router.use("/v1/comments", commentRouter);
router.use("/v1/topics", topicRouter);
router.use("/v1/event", eventRouter);
router.use("/v1/eventCollection", eventCollectionRouter);
router.use("/v1/registerEvent", registerEventRouter);

module.exports = router;
