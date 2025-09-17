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

const topicSchema = new mongoose.Schema(
  {
    topicId: {
      type: String,
      required: true,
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

    status: {
      type: Boolean,
      default: false,
    },

    approvalStatus: {
      type: String,
      enum: ["pending", "approved"],
      default: "pending",
    },
  },
  { timestamps: true }
);

topicSchema.index({ description: "text" });

const Topic = mongoose.model("Topic", topicSchema);

module.exports = Topic;
