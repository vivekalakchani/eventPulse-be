const mongoose = require("mongoose");

const eventCollectionSchema = new mongoose.Schema(
  {
    eventCollectionId: {
      type: String,
      required: true,
      unique: true,
    },

    eventCollectionName: {
      type: String,
      required: true,
    },

    description: {
      type: String,
    },

    events: [{ type: String }],
  },
  { timestamps: true }
);

const EventCollection = mongoose.model(
  "EventCollection",
  eventCollectionSchema
);
module.exports = EventCollection;
