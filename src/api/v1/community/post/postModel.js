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

const postSchema = new mongoose.Schema(
  {
    postId: {
      type: String,
      required: true,
    },

    topicId: {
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

    title: {
      type: String,
      trim: true,
    },

    description: {
      type: String,
      trim: true,
    },

    image: [imageSchema],

    likes: { type: Number, default: 0 },

    dislikes: { type: Number, default: 0 },

    reactions: [reactionSchema],
  },
  { timestamps: true }
);

postSchema.index({ description: "text" });

const Post = mongoose.model("Post", postSchema);

module.exports = Post;
