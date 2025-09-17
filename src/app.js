const express = require("express");

const bodyParser = require("body-parser");

const cors = require("cors");

const dotenv = require("dotenv");

const cookieParser = require("cookie-parser");

const routes = require("./api/router");

const { connectToDatabase } = require("./api/common/config/db");

const { errorHandler } = require("./api/common/utils/error");

const serverless = require("serverless-http");

dotenv.config();

connectToDatabase();

const app = express();

app.use(bodyParser.json());

app.use(cookieParser());

const corsOptions = {
  origin: process.env.FRONTEND_DOMAIN,
  methods: "GET,POST,PUT,DELETE,OPTIONS",
  allowedHeaders: "Content-Type, Authorization, X-user-type",
  credentials: true,
};

app.use(cors(corsOptions));

app.options("*", cors(corsOptions));

app.use(errorHandler);

app.use("/api", routes);

app.get("/test", function (req, res) {
  res.send("Hello World!");
});

app.use((req, res, next) => {
  console.log("Request received:", req.method, req.ip);
  next();
});

module.exports = app;
