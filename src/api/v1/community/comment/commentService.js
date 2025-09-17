const Comment = require("./commentModel");

const Counter = require("./commentCounter");

const topicService = require("../topic/topicService");

const postService = require("../post/postService");

// const createComment = async (commentData, userId, postId, name) => {
//   try {
//     const id = await Counter.getNextSequence();

//     const commentId = `F_CMID_${id}`;

//     const comment = new Comment({
//       ...commentData,
//       userId,
//       commentId,
//       postId,
//       userName: name,
//     });

//     return await comment.save();
//   } catch (error) {
//     throw new Error("Error creating comment : " + error.message);
//   }
// };

const createComment = async (commentData, userId, name) => {
  try {
    const id = await Counter.getNextSequence();

    const commentId = `F_CMID_${id}`;

    const { postId, topicId, parentId } = commentData;

    if (topicId) {
      const title = await topicService.getTopicById(topicId);
      if (!title) {
        throw new Error("Invalid titleId: Topic not found");
      }
    }

    if (postId) {
      const title = await postService.getPostById(postId);
      if (!title) {
        throw new Error("Invalid PostId: Post not found");
      }
    }

    const commentPayload = {
      ...commentData,
      userId,
      commentId,
      userName: name,
    };

    if (parentId) {
      const reply = new Comment(commentPayload);
      const savedReply = await reply.save();

      const parentComment = await Comment.findOne({ commentId: parentId });

      if (!parentComment) {
        throw new Error("Parent comment not found.");
      }

      parentComment.replies.push(savedReply.commentId);
      await parentComment.save();

      return savedReply;
    }

    const newComment = new Comment(commentPayload);
    return await newComment.save();
  } catch (error) {
    throw new Error("Error creating comment: " + error.message);
  }
};

const addReactionToComment = async (commentId, userId, reactionType) => {
  const comment = await getCommentById(commentId);

  const existingReaction = comment.reactions.find(
    (reaction) => reaction.userId.toString() === userId.toString()
  );

  const adjustReactionCounts = (reactionType, action) => {
    if (reactionType === "like") {
      comment.likes += action;
    } else if (reactionType === "dislike") {
      comment.dislikes += action;
    }
  };

  if (existingReaction) {
    if (existingReaction.reactionType === reactionType) {
      comment.reactions = comment.reactions.filter(
        (reaction) => reaction.userId.toString() !== userId.toString()
      );

      adjustReactionCounts(reactionType, -1);
    } else {
      existingReaction.reactionType = reactionType;

      adjustReactionCounts("like", reactionType === "like" ? 1 : -1);
      adjustReactionCounts("dislike", reactionType === "dislike" ? 1 : -1);
    }
  } else {
    comment.reactions.push({ userId, reactionType });

    adjustReactionCounts(reactionType, 1);
  }

  await comment.save();
  return comment;
};

const getComment = async (query, sortBy, sortDirection, pageNum, limitNum) => {
  const skip = (pageNum - 1) * limitNum;

  const comments = await Comment.find(query)
    .sort({ updatedAt: -1, [sortBy]: sortDirection })
    .skip(skip)
    .limit(limitNum);

  const total = await Comment.countDocuments(query);

  return { comments, total };
};

const getCommentById = async (commentId) => {
  return Comment.findOne({ commentId });
};

const updateComment = async (commentId, updateData) => {
  try {
    if (!commentId) throw new Error("Comment ID is required");

    const comment = await getCommentById(commentId);

    if (!comment) throw new Error("Comment not found");

    const updatedComment = await Comment.findOneAndUpdate(
      { commentId },
      { $set: updateData },
      { new: true, runValidators: true }
    );

    return updatedComment;
  } catch (error) {
    console.error("Error updating Comment:", error.message);
    throw error;
  }
};

const deleteComment = async (commentId) => {
  try {
    if (!commentId) throw new Error("Comment ID is required");

    const comment = await getCommentById(commentId);

    if (!comment) throw new Error("Comment not found");

    const deletedComment = await Comment.findOneAndDelete({
      commentId: commentId,
    });

    if (!deletedComment) {
      throw new Error("Comment not found");
    }

    return deletedComment;
  } catch (error) {
    throw new Error(error.message);
  }
};

module.exports = {
  createComment,
  addReactionToComment,
  getComment,
  getCommentById,
  updateComment,
  deleteComment,
};
