const mongoose = require("mongoose");

const imageSchema = new mongoose.Schema({
  imageName: { type: String },
  url: { type: String },
});

const reactionSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: true,
    },
    reactionType: { type: String, enum: ["like", "dislike"], required: true },
  },
  { timestamps: true }
);

const commentSchema = new mongoose.Schema(
  {
    commentId: {
      type: String,
      required: true,
    },

    topicId: {
      type: String,
    },

    postId: {
      type: String,
    },

    userId: {
      type: String,
      required: true,
    },

    userName: {
      type: String,
      required: true,
    },

    description: {
      type: String,
      trim: true,
    },

    image: [imageSchema],

    parentId: { type: String, default: null },

    likes: { type: Number, default: 0 },

    dislikes: { type: Number, default: 0 },

    reactions: [reactionSchema],

    replies: [{ type: String }],

    status: {
      type: String,
      enum: ["active", "rejected", "pending"],
      default: "pending",
    },
  },
  { timestamps: true }
);

commentSchema.index({ description: "text" });

const Comment = mongoose.model("Comment", commentSchema);

module.exports = Comment;
