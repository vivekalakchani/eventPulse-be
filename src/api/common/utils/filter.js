const buildQueryFilter = (search, userId, status, medium, course_status) => {
  const query = {};

  // Add search filter using $regex
  if (search) {
    query.$or = [
      { course_name: { $regex: search, $options: "i" } },
      { description: { $regex: search, $options: "i" } },
      { category: { $regex: search, $options: "i" } },
      { courseId: { $regex: search, $options: "i" } },
      { userId: { $regex: search, $options: "i" } },
      { courseCollectionName: { $regex: search, $options: "i" } },
      { articleName: { $regex: search, $options: "i" } },
      { title: { $regex: search, $options: "i" } },
      { postId: { $regex: search, $options: "i" } },
      { status: { $regex: search, $options: "i" } },
      { topicId: { $regex: search, $options: "i" } },
    ];
  }

  // Add user ID filter if provided
  if (userId) {
    query.userId = userId;
  }

  if (userId) {
    query.userIds = { $in: [userId] }; // This will match documents where userId is in the userIds array
  }

  // Add status filter if provided
  if (status) {
    query.status = status;
  }

  // Add course_status filter if provided
  if (course_status) {
    query.course_status = course_status;
  }

  // Add medium filter if provided
  if (medium) {
    query.medium = medium;
  }

  return query;
};

/**
 * Parses and validates pagination and sorting parameters.
 * @param {string} page - The page number from the request.
 * @param {string} limit - The number of items per page from the request.
 * @param {string} sortOrder - The sort order ('asc' or 'desc').
 * @returns {Object} An object containing validated and parsed values.
 * @throws {Error} If any of the parameters are invalid.
 */
const validateAndParseParams = (page, limit, sortOrder) => {
  // Parse page and limit
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);

  // Validate pagination parameters
  if (isNaN(pageNum) || pageNum < 1) {
    throw new Error("Invalid page number");
  }

  if (isNaN(limitNum) || limitNum < 1) {
    throw new Error("Invalid limit number");
  }

  // Determine sorting direction
  const sortDirection = sortOrder === "desc" ? -1 : 1;

  // Return validated and parsed values
  return {
    pageNum,
    limitNum,
    sortDirection,
  };
};

module.exports = {
  buildQueryFilter,
  validateAndParseParams,
};
