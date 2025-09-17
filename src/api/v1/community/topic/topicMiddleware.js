const { body } = require("express-validator");

const validateTopic = [
  body("description")
    .notEmpty()
    .isString()
    .withMessage("Description must be a string.")
    .trim(),

  body("image").optional().isString().withMessage("Image must be a string."),

  body("likes").optional().isNumeric().withMessage("Likes must be a number."),

  body("dislikes")
    .optional()
    .isNumeric()
    .withMessage("Dislikes must be a number."),
];

module.exports = {
  validateTopic,
};
