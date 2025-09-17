const app = require("./app");

const path = require("path");

const YAML = require("yamljs");

const swaggerUi = require("swagger-ui-express");

const port = process.env.PORT || 3000;

// Load and parse the OpenAPI YAML file
const swaggerDocument = YAML.load(path.join(__dirname, "OpenAPI.yaml"));

// Serve Swagger UI
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerDocument));

// Start the server
app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});
