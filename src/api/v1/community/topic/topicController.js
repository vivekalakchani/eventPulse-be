const TopicService = require("./topicService");

const { validationResult } = require("express-validator");

const { InsufficientScopeError } = require("express-oauth2-jwt-bearer");

const {
  buildQueryFilter,
  validateAndParseParams,
} = require("../../../common/utils/filter");

const fileMiddleware = require("../../../common/utils/s3/fileMiddleware");

const { deleteVideosFromS3 } = require("../../../common/utils/s3/fileDelete");

const authMiddleware = require("../../../common/auth/authMiddleware");

const createTopic = async (req, res) => {
  try {
    const files = req.files || [];

    const { coverImages } = fileMiddleware.processFiles(files);
    req.body.image = coverImages;

    const token = authMiddleware.extractToken(req);
    if (!token) {
      return res.status(401).json({ error: "No token provided" });
    }

    const { userId, name } =
      await authMiddleware.getUserIdAndNameFromToken(token);
    if (userId) {
      const topic = await TopicService.createTopic(req.body, userId, name);
      res.status(201).json({ success: true, topic });
    } else {
      throw new Error("Cannot find user");
    }
  } catch (error) {
    if (error instanceof InsufficientScopeError) {
      return res.status(403).json({ error: error.message });
    }
    res.status(400).json({ error: error.message });
  }
};

const likeTopic = async (req, res) => {
  try {
    const { topicId, status } = req.params;

    const token = authMiddleware.extractToken(req);

    if (!token) {
      return res.status(401).json({ error: "No token provided" });
    }

    const userId = await authMiddleware.getUserIdFromToken(token);

    const statusValue = status === "true" ? "like" : "dislike";

    if (userId) {
      const topic = await TopicService.addReactionToTopic(
        topicId,
        userId,
        statusValue
      );
      res.status(201).json({ success: true, topic });
    } else {
      throw new Error("Cannot find user");
    }
  } catch (error) {
    if (error instanceof InsufficientScopeError) {
      return res.status(403).json({ error: error.message });
    }
    res.status(400).json({ error: error.message });
  }
};

const getTopic = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({ errors: errors.array() });
    }

    const {
      page = "1",
      limit = "10",
      search,
      sortBy = "updatedAt",
      sortOrder = "desc",
      approvalStatus,
      status,
    } = req.query;

    const { pageNum, limitNum, sortDirection } = validateAndParseParams(
      page,
      limit,
      sortOrder
    );
    let query = buildQueryFilter(search);

    if (approvalStatus) {
      query = {
        ...query,
        approvalStatus: approvalStatus,
      };
    }

    if (status !== undefined) {
      if (status === "true") {
        query.status = true;
      } else if (status === "false") {
        query.status = false;
      }
    }

    const { topics, total } = await TopicService.getTopic(
      query,
      sortBy,
      sortDirection,
      pageNum,
      limitNum
    );
    const totalPages = limitNum > 0 ? Math.ceil(total / limitNum) : 0;

    res.status(200).json({
      success: true,
      topics,
      total,
      page: pageNum,
      pages: totalPages,
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

const getTopicById = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({ errors: errors.array() });
    }

    const { topicId } = req.params;
    const topic = await TopicService.getTopicById(topicId);
    if (!topic) {
      return res.status(404).json({ error: "topic not found" });
    }

    res.status(200).json({ success: true, topic });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

const getTrendingTopics = async (req, res) => {
  try {
    const topic = await TopicService.getTrendingTopics();

    res.status(200).json({ success: true, topic });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

const updateApprovalStatus = async (req, res) => {
  const { topicId, approvalStatus } = req.params;

  try {
    if (!approvalStatus || !["pending", "approved"].includes(approvalStatus)) {
      return res.status(400).json({
        message:
          "Invalid approval status. Valid values are 'pending' or 'approved'.",
      });
    }

    const updatedTopic = await TopicService.updateApprovalStatus(
      topicId,
      approvalStatus
    );

    return res.status(200).json({
      message: "Topic approval status updated successfully.",
      topic: updatedTopic,
    });
  } catch (error) {
    return res.status(500).json({
      message: error.message,
    });
  }
};

const updateTopic = async (req, res) => {
  try {
    const { topicId } = req.params;
    const files = req.files || [];

    const token = authMiddleware.extractToken(req);
    if (!token) {
      return res.status(401).json({ error: "No token provided" });
    }

    const userId = await authMiddleware.getUserIdFromToken(token);

    if (!userId) {
      return res.status(403).json({ error: "Unauthorized access" });
    }

    const existingTopic = await TopicService.getTopicById(topicId);
    if (!existingTopic) {
      return res.status(404).json({ error: "topic not found" });
    }
    if (existingTopic.userId === userId || req.user.role === "admin") {
      const { coverImages } = fileMiddleware.processFiles(files);

      let newImage;
      if (coverImages.length > 0) {
        newImage = coverImages[0];
        await deleteVideosFromS3(existingTopic.image.map((image) => image.url));
      }

      const updatedTopic = await TopicService.updateTopic(topicId, {
        ...req.body,
        image: newImage ? [newImage] : existingTopic.image,
      });

      res.status(200).json({ success: true, topic: updatedTopic });
    } else {
      return res.status(403).json({
        error: "You do not have permission to update this Topic.",
      });
    }
  } catch (error) {
    console.error("Error in updateTopic:", error);
    res.status(400).json({ error: error.message });
  }
};

const deleteTopic = async (req, res) => {
  try {
    const { topicId } = req.params;

    const token = authMiddleware.extractToken(req);
    if (!token) {
      return res.status(401).json({ error: "No token provided" });
    }

    const userId = await authMiddleware.getUserIdFromToken(token);

    if (!userId) {
      return res.status(403).json({ error: "Unauthorized access" });
    }

    const topic = await TopicService.getTopicById(topicId);
    if (!topic) {
      return res.status(404).json({ error: "topic not found" });
    }
    if (topic.userId === userId || req.user.role === "admin") {
      const allUrlsToDelete = Array.isArray(topic.image)
        ? topic.image.map((image) => image.url)
        : [];

      if (allUrlsToDelete.length > 0) {
        await deleteVideosFromS3(allUrlsToDelete);
      }

      await TopicService.deleteTopic(topicId);

      res
        .status(200)
        .json({ success: true, message: "topic deleted successfully" });
    } else {
      return res.status(403).json({
        error: "You do not have permission to update this topic.",
      });
    }
  } catch (error) {
    console.error("Error deleting topic:", error);
    res.status(400).json({ error: error.message });
  }
};

module.exports = {
  createTopic,
  likeTopic,
  getTopic,
  getTopicById,
  updateTopic,
  deleteTopic,
  getTrendingTopics,
  updateApprovalStatus,
};
