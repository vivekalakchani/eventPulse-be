const mongoose = require("mongoose");

// Sub-schemas
const imageSchema = new mongoose.Schema({
  imageName: { type: String, required: true },
  url: { type: String, required: true },
});

const videoSchema = new mongoose.Schema({
  videoName: { type: String, required: true },
  url: { type: String, required: true },
});

const locationSchema = new mongoose.Schema({
  venueName: { type: String, required: true },
  address: { type: String, required: true },
  city: { type: String },
  country: { type: String },
  mapLink: { type: String },
});

// Main Event schema
const eventSchema = new mongoose.Schema(
  {
    eventId: {
      type: String,
      required: true,
      unique: true,
    },

    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    organizerId: {
      type: String,
      required: true,
    },

    eventName: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
    },

    category: {
      type: String,
      enum: ["music", "theatre", "conference", "comedy", "other"],
      default: "other",
    },

    date: {
      type: Date,
      required: true,
    },

    startTime: {
      type: String,
      required: true,
    },

    endTime: {
      type: String,
      required: true,
    },

    location: {
      type: locationSchema,
      required: true,
    },

    coverImages: [imageSchema],
    videos: [videoSchema],

    totalSeats: {
      type: Number,
      required: true,
    },

    bookedSeats: {
      type: Number,
      default: 0,
    },

    isPublic: {
      type: Boolean,
      default: true,
    },

    isPartOfCollection: {
      type: Boolean,
      default: false,
    },

    eventCollectionId: {
            type: String,
      default: null,
    },

    eventStatus: {
      type: String,
      enum: ["upcoming", "ongoing", "complete"],
      default: "upcoming",
    },

    status: {
      type: String,
      enum: ["active", "inactive"],
      default: "active",
    },
  },
  { timestamps: true }
);

// Slug generation
eventSchema.pre("save", function (next) {
  if (!this.slug && this.eventName) {
    this.slug = this.eventName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)+/g, "");
  }
  next();
});

// Full-text search index
eventSchema.index({ eventName: "text", description: "text" });

const Event = mongoose.model("Event", eventSchema);
module.exports = Event;
