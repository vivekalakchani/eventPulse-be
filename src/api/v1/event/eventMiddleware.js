const { body } = require("express-validator");

const timeFormat = /^(?:[01]\d|2[0-3]):[0-5]\d(:[0-5]\d(?:\.\d{1,3})?)?(Z)?$/; // HH:mm:ss or HH:mm:ssZ

// Validation rules for Event
exports.validateCreateEvent = [
  body("event_name")
    .isString()
    .withMessage("Event name must be a string.")
    .notEmpty()
    .withMessage("Event name is required.")
    .trim(),

  body("description")
    .notEmpty()
    .isString()
    .withMessage("Description must be a string.")
    .trim(),

  body("presenter")
    .notEmpty()
    .isString()
    .withMessage("Presenter must be a string.")
    .trim(),

  body("medium")
    .notEmpty()
    .isString()
    .withMessage("Status must be a string.")
    .withMessage("Status must be one of 'english', 'sinhala'."),

  body("category")
    .notEmpty()
    .isString()
    .withMessage("Category must be a string.")
    .trim(),

  body("date")
    .notEmpty()
    .isISO8601()
    .withMessage("Date must be a valid ISO 8601 date string."),

  body("startTime")
    .notEmpty()
    .matches(timeFormat)
    .withMessage(
      "Start time must be a valid ISO 8601 time string (HH:mm:ss or HH:mm:ssZ)."
    ),

  body("endTime")
    .notEmpty()
    .matches(timeFormat)
    .withMessage(
      "End time must be a valid ISO 8601 time string (HH:mm:ss or HH:mm:ssZ)."
    ),

  body("coverImage")
    .notEmpty()
    .isArray()
    .withMessage("Video must be an array of video objects.")
    .custom((value) => {
      return value.every((item) => {
        return (
          typeof item === "object" &&
          item !== null &&
          typeof item.url === "string"
        );
      });
    })
    .withMessage(
      "Each video must be an object with a 'url' property as a string."
    ),

  body("zoomLink")
    .optional()
    .isString()
    .withMessage("zoomLink must be a string.")
    .trim(),

  body("event_status")
    .optional()
    .isString()
    .withMessage("Status must be a string.")
    .isIn(["upcoming", "ongoing", "complete"])
    .withMessage("Status must be one of 'upcoming''ongoing', 'complete'."),

  body("status")
    .optional()
    .isString()
    .withMessage("Status must be a string.")
    .isIn(["active", "inactive"])
    .withMessage("Status must be one of 'active''inactive'."),
];

exports.validateUpdateEvent = [
  body("event_name")
    .optional()
    .isString()
    .withMessage("Event name must be a string.")
    .withMessage("Event name is required.")
    .trim(),

  body("description")
    .optional()
    .isString()
    .withMessage("Description must be a string.")
    .trim(),

  body("presenter")
    .optional()
    .isString()
    .withMessage("Presenter must be a string.")
    .trim(),

  body("medium")
    .optional()
    .isString()
    .withMessage("Status must be a string.")
    .withMessage("Status must be one of 'english', 'sinhala'."),

  body("category")
    .optional()
    .isString()
    .withMessage("Category must be a string.")
    .trim(),

  body("date")
    .optional()
    .isISO8601()
    .withMessage("Date must be a valid ISO 8601 date string."),

  body("startTime")
    .optional()
    .matches(timeFormat)
    .withMessage(
      "Start time must be a valid ISO 8601 time string (HH:mm:ss or HH:mm:ssZ)."
    ),

  body("endTime")
    .optional()
    .matches(timeFormat)
    .withMessage(
      "End time must be a valid ISO 8601 time string (HH:mm:ss or HH:mm:ssZ)."
    ),

  body("zoomLink")
    .optional()
    .isString()
    .withMessage("zoomLink must be a string.")
    .trim(),

  body("video")
    .optional()
    .isArray()
    .withMessage("Video must be an array of video objects.")
    .custom((value) => {
      return value.every((item) => {
        return (
          typeof item === "object" &&
          item !== null &&
          typeof item.url === "string"
        );
      });
    })
    .withMessage(
      "Each video must be an object with a 'url' property as a string."
    ),

  body("event_status")
    .optional()
    .isString()
    .withMessage("Status must be a string.")
    .isIn(["upcoming", "ongoing", "complete"])
    .withMessage("Status must be one of 'upcoming' 'ongoing', 'complete'."),

  body("status")
    .optional()
    .isString()
    .withMessage("Status must be a string.")
    .isIn(["active", "inactive"])
    .withMessage("Status must be one of 'active''inactive'."),
];

exports.isValidYouTubeUrl = (url) => {
  const regex = /^(https?:\/\/)?(www\.)?(youtube\.com|youtu\.?be)\/.+$/;
  return regex.test(url);
};
