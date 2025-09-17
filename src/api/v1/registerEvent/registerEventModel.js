const mongoose = require("mongoose");

const ticketRegistrationSchema = new mongoose.Schema(
  {
    registrationId: {
      type: String,
      required: true,
      unique: true,
    },

    eventId: {
      type: String,
      required: true,
    },

    userId: {
      type: String,
      default: null,
    },

    name: {
      type: String,
      required: true,
    },

    email: {
      type: String,
      required: true,
    },

    phoneNumber: {
      type: String,
      required: true,
    },

    numberOfTickets: {
      type: Number,
      required: true,
      min: 1,
    },

    status: {
      type: String,
      enum: ["reserved", "cancelled"],
      default: "reserved",
    },

    registeredAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

const TicketRegistration = mongoose.model(
  "TicketRegistration",
  ticketRegistrationSchema
);

module.exports = TicketRegistration;
