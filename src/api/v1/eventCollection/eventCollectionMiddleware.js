const { body } = require("express-validator");

// Validation rules for Event
exports.createCollectionValidation = [
  body("eventCollectionName")
    .isString()
    .withMessage("Event collection name must be a string")
    .notEmpty()
    .withMessage("Event collection name is required"),
];
