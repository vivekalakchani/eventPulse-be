const mongoose = require("mongoose");
const dotenv = require("dotenv");
dotenv.config();

const mongoURI = process.env.MONGODB_URL;

const connectToDatabase = async () => {
  try {
    await mongoose.connect(mongoURI, {});
    console.log("MongoDB connected");
  } catch (err) {
    console.error("MongoDB connection error:", err);
  }
};

module.exports = {
  connectToDatabase,
  mongoose,
};
