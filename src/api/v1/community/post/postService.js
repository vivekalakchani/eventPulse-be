const Post = require("./postModel");

const topicService = require("../topic/topicService");

const Counter = require("./postCounter");

const createPost = async (postData, userId, name) => {
  try {
    const id = await Counter.getNextSequence();

    const postId = `F_PID_${id}`;

    if (postData.topicId) {
      const title = await topicService.getTopicById(postData.topicId);
      if (!title) {
        throw new Error("Invalid titleId: Topic not found");
      }
    }
    const post = new Post({
      ...postData,
      userId,
      postId,
      userName: name,
    });

    return await post.save();
  } catch (error) {
    throw new Error("Error creating post: " + error.message);
  }
};

const addReactionToPost = async (postId, userId, reactionType) => {
  const post = await getPostById(postId);

  const existingReaction = post.reactions.find(
    (reaction) => reaction.userId.toString() === userId.toString()
  );

  const adjustReactionCounts = (reactionType, action) => {
    if (reactionType === "like") {
      post.likes += action;
    } else if (reactionType === "dislike") {
      post.dislikes += action;
    }
  };

  if (existingReaction) {
    if (existingReaction.reactionType === reactionType) {
      post.reactions = post.reactions.filter(
        (reaction) => reaction.userId.toString() !== userId.toString()
      );

      adjustReactionCounts(reactionType, -1);
    } else {
      existingReaction.reactionType = reactionType;

      adjustReactionCounts("like", reactionType === "like" ? 1 : -1);
      adjustReactionCounts("dislike", reactionType === "dislike" ? 1 : -1);
    }
  } else {
    post.reactions.push({ userId, reactionType });

    adjustReactionCounts(reactionType, 1);
  }

  await post.save();
  return post;
};

const getPost = async (query, sortBy, sortDirection, pageNum, limitNum) => {
  const skip = (pageNum - 1) * limitNum;

  const posts = await Post.find(query)
    .sort({ updatedAt: -1, [sortBy]: sortDirection })
    .skip(skip)
    .limit(limitNum);

  const total = await Post.countDocuments(query);

  return { posts, total };
};

const getPostById = async (postId) => {
  return Post.findOne({ postId });
};

const getTrendingPosts = async () => {
  try {
    const trendingPosts = await Post.aggregate([
      {
        $lookup: {
          from: "comments",
          localField: "postId",
          foreignField: "postId",
          as: "comments",
        },
      },
      {
        $project: {
          postId: 1,
          title: 1,
          description: 1,
          image: 1,
          likes: 1,
          dislikes: 1,
          reactions: 1,
          commentCount: { $size: "$comments" },
          totalInteractions: { $add: ["$likes", { $size: "$comments" }] },
        },
      },
      {
        $match: {
          totalInteractions: { $gt: 0 },
        },
      },
      {
        $sort: { totalInteractions: -1 },
      },
      {
        $limit: 10,
      },
    ]);

    return trendingPosts;
  } catch (error) {
    console.error("Error fetching trending posts:", error);
    throw error;
  }
};

const updatePost = async (postId, updateData) => {
  try {
    if (!postId) throw new Error("Post ID is required");

    const post = await getPostById(postId);

    if (!post) throw new Error("post not found");

    const updatedPost = await Post.findOneAndUpdate(
      { postId },
      { $set: updateData },
      { new: true, runValidators: true }
    );

    return updatedPost;
  } catch (error) {
    console.error("Error updating Post:", error.message);
    throw error;
  }
};

const deletePost = async (postId) => {
  try {
    if (!postId) throw new Error("Post ID is required");

    const post = await getPostById(postId);

    if (!post) throw new Error("Post not found");

    const deletedPost = await Post.findOneAndDelete({
      postId: postId,
    });

    if (!deletedPost) {
      throw new Error("course not found");
    }

    return deletedPost;
  } catch (error) {
    throw new Error(error.message);
  }
};

module.exports = {
  createPost,
  addReactionToPost,
  getPost,
  getPostById,
  updatePost,
  deletePost,
  getTrendingPosts,
};
