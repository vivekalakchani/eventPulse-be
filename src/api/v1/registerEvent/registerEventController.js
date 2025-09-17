const RegisterEventService = require("./registerEventService");
const authMiddleware = require("../../common/auth/authMiddleware");
const { validationResult } = require("express-validator");
const {
  buildQueryFilter,
  validateAndParseParams,
} = require("../../common/utils/filter");

const registerForEvent = async (req, res) => {
  const { eventId } = req.params;

  try {
    const token = authMiddleware.extractToken(req);
    if (!token) {
      return res.status(401).json({ error: "No token provided" });
    }

    const userDetails = await authMiddleware.getUserDetailsFromToken(token);

    if (!userDetails) {
      return res.status(403).json({ error: "Unauthorized access" });
    }

    await RegisterEventService.registerUserForEvent(eventId, userDetails);

    return res
      .status(200)
      .json({ message: "Successfully registered for the event." });
  } catch (error) {
    console.error("Error registering for event:", error);

    if (error.message === "Event not found") {
      return res.status(404).json({ error: error.message });
    } else if (error.message === "No seats available") {
      return res.status(400).json({ message: error.message });
    } else if (error.message === "User has already registered for this event") {
      return res.status(400).json({ message: error.message });
    } else if (
      error.message === "Event creator cannot register for their own event"
    ) {
      return res.status(400).json({ message: error.message });
    } else {
      return res.status(500).json({ message: "Internal server error." });
    }
  }
};

const getRegisterEvents = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({ errors: errors.array() });
    }

    const {
      page = "1",
      limit = "10",
      search,
      sortBy = "updatedAt",
      sortOrder = "desc",
    } = req.query;

    const { pageNum, limitNum, sortDirection } = validateAndParseParams(
      page,
      limit,
      sortOrder
    );
    const query = buildQueryFilter(search);

    const { events, total } = await RegisterEventService.getRegisterEvents(
      query,
      sortBy,
      sortDirection,
      pageNum,
      limitNum
    );
    const totalPages = limitNum > 0 ? Math.ceil(total / limitNum) : 0;

    res
      .status(200)
      .json({ success: true, events, total, page: pageNum, pages: totalPages });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

const getRegisteredUserEmailsController = async (req, res) => {
  const { eventId } = req.params; // Extract eventId from the request parameters

  if (!eventId) {
    return res.status(400).json({ message: "Event ID is required." });
  }

  try {
    // Call the service to get registered user emails
    const emails = await RegisterEventService.getRegisteredUserEmails(eventId);

    // Check if any emails were found
    if (emails.length === 0) {
      return res
        .status(404)
        .json({ message: "No registered users found for this event." });
    }

    // Respond with the list of emails
    return res.status(200).json({ emails });
  } catch (error) {
    console.error("Error in getRegisteredUserEmailsController:", error.message);
    return res.status(500).json({ message: "Internal server error." });
  }
};

const getRegisteredUserId = async (req, res) => {
  const { eventId } = req.params; // Extract eventId from the request parameters

  if (!eventId) {
    return res.status(400).json({ message: "Event ID is required." });
  }

  try {
    // Call the service to get registered user emails
    const userIds = await RegisterEventService.getRegisteredUserId(eventId);

    // Check if any userIds were found
    if (userIds.length === 0) {
      return res
        .status(404)
        .json({ message: "No registered users found for this event." });
    }

    // Respond with the list of userIds
    return res.status(200).json({ userIds });
  } catch (error) {
    console.error("Error in getRegisteredUserId:", error.message);
    return res.status(500).json({ message: "Internal server error." });
  }
};

const deleteRegistration = async (req, res) => {
  const { eventId } = req.params;
  try {
    let userId;

    const token = authMiddleware.extractToken(req);
    if (!token) {
      return res.status(401).json({ error: "No token provided" });
    }

    if (req.user.role === "admin") {
      userId = req.body.userId;
    } else {
      userId = await authMiddleware.getUserIdFromToken(token);
    }

    if (!userId) {
      return res.status(403).json({ error: "Unauthorized access" });
    }

    const event = await RegisterEventService.getRegisteredUsers(
      eventId,
      userId
    );
    if (!event) {
      return res.status(404).json({ error: "Event not found" });
    }

    if (event.userId === userId || req.user.role === "admin") {
      // Call the service to delete the registration
      const registerId = await RegisterEventService.deleteRegistration(
        eventId,
        userId
      );

      return res
        .status(200)
        .json({ message: "Successfully deleted registration.", registerId });
    }
  } catch (error) {
    console.error("Error deleting registration:", error);
    if (error.message === "Registration not found for this event and user.") {
      return res.status(404).json({ error: error.message });
    }
    return res.status(500).json({ message: "Internal server error." });
  }
};

module.exports = {
  registerForEvent,
  getRegisterEvents,
  deleteRegistration,
  getRegisteredUserEmailsController,
  getRegisteredUserId,
};
