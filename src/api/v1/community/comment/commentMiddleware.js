const { body } = require("express-validator");

const validateComment = [
  body("description")
    .notEmpty()
    .isString()
    .withMessage("Description must be a string.")
    .trim(),

  body("image").optional().isString().withMessage("Image must be a string."),
];

module.exports = {
  validateComment,
};
