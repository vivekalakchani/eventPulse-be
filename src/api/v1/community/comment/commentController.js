const CommentService = require("./commentService");

const { validationResult } = require("express-validator");

const { InsufficientScopeError } = require("express-oauth2-jwt-bearer");

const {
  buildQueryFilter,
  validateAndParseParams,
} = require("../../../common/utils/filter");

const fileMiddleware = require("../../../common/utils/s3/fileMiddleware");

const { deleteVideosFromS3 } = require("../../../common/utils/s3/fileDelete");

const authMiddleware = require("../../../common/auth/authMiddleware");

const createComment = async (req, res) => {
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
    console.log(req.body);

    if (userId) {
      const comment = await CommentService.createComment(
        req.body,
        userId,
        name
      );
      res.status(201).json({ success: true, comment });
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

const likeComment = async (req, res) => {
  try {
    const { commentId, status } = req.params;

    const token = authMiddleware.extractToken(req);

    if (!token) {
      return res.status(401).json({ error: "No token provided" });
    }

    const userId = await authMiddleware.getUserIdFromToken(token);

    const statusValue = status === "true" ? "like" : "dislike";
    if (userId) {
      const comment = await CommentService.addReactionToComment(
        commentId,
        userId,
        statusValue
      );
      res.status(201).json({ success: true, comment });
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

const getComment = async (req, res) => {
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
    } = req.query;

    const { pageNum, limitNum, sortDirection } = validateAndParseParams(
      page,
      limit,
      sortOrder
    );
    const query = buildQueryFilter(search);

    const { comments, total } = await CommentService.getComment(
      query,
      sortBy,
      sortDirection,
      pageNum,
      limitNum
    );
    const totalPages = limitNum > 0 ? Math.ceil(total / limitNum) : 0;

    res.status(200).json({
      success: true,
      comments,
      total,
      page: pageNum,
      pages: totalPages,
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

const getCommentById = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({ errors: errors.array() });
    }

    const { commentId } = req.params;
    const comment = await CommentService.getCommentById(commentId);
    if (!comment) {
      return res.status(404).json({ error: "comment not found" });
    }

    res.status(200).json({ success: true, comment });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

const updateComment = async (req, res) => {
  try {
    const { commentId } = req.params;
    const files = req.files || [];

    const token = authMiddleware.extractToken(req);
    if (!token) {
      return res.status(401).json({ error: "No token provided" });
    }

    const userId = await authMiddleware.getUserIdFromToken(token);

    if (!userId) {
      return res.status(403).json({ error: "Unauthorized access" });
    }

    const existingComment = await CommentService.getCommentById(commentId);
    if (!existingComment) {
      return res.status(404).json({ error: "Comment not found" });
    }
    if (existingComment.userId === userId || req.user.role === "admin") {
      const { coverImages } = fileMiddleware.processFiles(files);

      let newImage;
      if (coverImages.length > 0) {
        newImage = coverImages[0];
        await deleteVideosFromS3(
          existingComment.image.map((image) => image.url)
        );
      }

      const updatedComment = await CommentService.updateComment(commentId, {
        ...req.body,
        image: newImage ? [newImage] : existingComment.image,
      });

      res.status(200).json({ success: true, comment: updatedComment });
    } else {
      return res.status(403).json({
        error: "You do not have permission to update this Comment.",
      });
    }
  } catch (error) {
    console.error("Error in updateComment:", error);
    res.status(400).json({ error: error.message });
  }
};

const deleteComment = async (req, res) => {
  try {
    const { commentId } = req.params;

    const token = authMiddleware.extractToken(req);
    if (!token) {
      return res.status(401).json({ error: "No token provided" });
    }

    const userId = await authMiddleware.getUserIdFromToken(token);

    if (!userId) {
      return res.status(403).json({ error: "Unauthorized access" });
    }

    const comment = await CommentService.getCommentById(commentId);
    if (!comment) {
      return res.status(404).json({ error: "Comment not found" });
    }
    if (comment.userId === userId || req.user.role === "admin") {
      const allUrlsToDelete = Array.isArray(comment.image)
        ? comment.image.map((image) => image.url)
        : [];

      if (allUrlsToDelete.length > 0) {
        await deleteVideosFromS3(allUrlsToDelete);
      }

      await CommentService.deleteComment(commentId);

      res
        .status(200)
        .json({ success: true, message: "Comment deleted successfully" });
    } else {
      return res.status(403).json({
        error: "You do not have permission to update this Comment.",
      });
    }
  } catch (error) {
    console.error("Error deleting Comment:", error);
    res.status(400).json({ error: error.message });
  }
};

module.exports = {
  createComment,
  likeComment,
  getComment,
  getCommentById,
  updateComment,
  deleteComment,
};
