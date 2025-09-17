const PostService = require("./postService");

const { validationResult } = require("express-validator");

const { InsufficientScopeError } = require("express-oauth2-jwt-bearer");

const {
  buildQueryFilter,
  validateAndParseParams,
} = require("../../../common/utils/filter");

const fileMiddleware = require("../../../common/utils/s3/fileMiddleware");

const { deleteVideosFromS3 } = require("../../../common/utils/s3/fileDelete");

const authMiddleware = require("../../../common/auth/authMiddleware");

const createPost = async (req, res) => {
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
      const post = await PostService.createPost(req.body, userId, name);
      res.status(201).json({ success: true, post });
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

const likePost = async (req, res) => {
  try {
    const { postId, status } = req.params;

    const token = authMiddleware.extractToken(req);

    if (!token) {
      return res.status(401).json({ error: "No token provided" });
    }

    const userId = await authMiddleware.getUserIdFromToken(token);

    const statusValue = status === "true" ? "like" : "dislike";

    if (userId) {
      const post = await PostService.addReactionToPost(
        postId,
        userId,
        statusValue
      );
      res.status(201).json({ success: true, post });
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

const getPost = async (req, res) => {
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
    let query = buildQueryFilter(search);

    if (!search) {
      query = { ...query, topicId: { $exists: false } };
    }
    const { posts, total } = await PostService.getPost(
      query,
      sortBy,
      sortDirection,
      pageNum,
      limitNum
    );
    const totalPages = limitNum > 0 ? Math.ceil(total / limitNum) : 0;

    res.status(200).json({
      success: true,
      posts,
      total,
      page: pageNum,
      pages: totalPages,
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

const getPostById = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({ errors: errors.array() });
    }

    const { postId } = req.params;
    const post = await PostService.getPostById(postId);
    if (!post) {
      return res.status(404).json({ error: "post not found" });
    }

    res.status(200).json({ success: true, post });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

const getTrendingPosts = async (req, res) => {
  try {
    const post = await PostService.getTrendingPosts();

    res.status(200).json({ success: true, post });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

const updatePost = async (req, res) => {
  try {
    const { postId } = req.params;
    const files = req.files || [];

    const token = authMiddleware.extractToken(req);
    if (!token) {
      return res.status(401).json({ error: "No token provided" });
    }

    const userId = await authMiddleware.getUserIdFromToken(token);

    if (!userId) {
      return res.status(403).json({ error: "Unauthorized access" });
    }

    const existingPost = await PostService.getPostById(postId);
    if (!existingPost) {
      return res.status(404).json({ error: "post not found" });
    }
    if (existingPost.userId === userId || req.user.role === "admin") {
      const { coverImages } = fileMiddleware.processFiles(files);

      let newImage;
      if (coverImages.length > 0) {
        newImage = coverImages[0];
        await deleteVideosFromS3(existingPost.image.map((image) => image.url));
      }

      const updatedPost = await PostService.updatePost(postId, {
        ...req.body,
        image: newImage ? [newImage] : existingPost.image,
      });

      res.status(200).json({ success: true, post: updatedPost });
    } else {
      return res.status(403).json({
        error: "You do not have permission to update this post.",
      });
    }
  } catch (error) {
    console.error("Error in updatePost:", error);
    res.status(400).json({ error: error.message });
  }
};

const deletePost = async (req, res) => {
  try {
    const { postId } = req.params;

    const token = authMiddleware.extractToken(req);
    if (!token) {
      return res.status(401).json({ error: "No token provided" });
    }

    const userId = await authMiddleware.getUserIdFromToken(token);

    if (!userId) {
      return res.status(403).json({ error: "Unauthorized access" });
    }

    const post = await PostService.getPostById(postId);
    if (!post) {
      return res.status(404).json({ error: "post not found" });
    }
    if (post.userId === userId || req.user.role === "admin") {
      const allUrlsToDelete = Array.isArray(post.image)
        ? post.image.map((image) => image.url)
        : [];

      if (allUrlsToDelete.length > 0) {
        await deleteVideosFromS3(allUrlsToDelete);
      }

      await PostService.deletePost(postId);

      res
        .status(200)
        .json({ success: true, message: "post deleted successfully" });
    } else {
      return res.status(403).json({
        error: "You do not have permission to update this post.",
      });
    }
  } catch (error) {
    console.error("Error deleting post:", error);
    res.status(400).json({ error: error.message });
  }
};

module.exports = {
  createPost,
  likePost,
  getPost,
  getPostById,
  updatePost,
  deletePost,
  getTrendingPosts,
};
