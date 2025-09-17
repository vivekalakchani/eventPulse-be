const EventCollectionService = require("./eventCollectionService");

const { validationResult } = require("express-validator");

const { InsufficientScopeError } = require("express-oauth2-jwt-bearer");

const EventService = require("../event/eventService");
const {
  buildQueryFilter,
  validateAndParseParams,
} = require("../../common/utils/filter");

const createCollection = async (req, res) => {
  try {
    const { eventCollectionName } = req.body;
    console.log(req.body);
    const collection =
      await EventCollectionService.createCollection(eventCollectionName);

    return res.status(200).json({ message: collection });
  } catch (error) {
    if (error instanceof InsufficientScopeError) {
      return res.status(403).json({ error: error.message });
    }
    res.status(400).json({ error: error.message });
  }
};

const addEventsToCollection = async (req, res) => {
  const eventCollectionId = req.params.eventCollectionId;
  const events = req.body.events;
  try {
    const updatedCollection =
      await EventCollectionService.addEventsToCollection(
        eventCollectionId,
        events
      );
    res.status(200).json(updatedCollection);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const getCollection = async (req, res) => {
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

    const { events, total } = await EventCollectionService.getCollection(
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

const getCollectionById = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({ errors: errors.array() });
    }

    const { eventCollectionId } = req.params;
    const event =
      await EventCollectionService.getCollectionById(eventCollectionId);
    if (!event) {
      return res.status(404).json({ error: "Event not found" });
    }

    res.status(200).json({ success: true, event });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

const updateEventInCollection = async (req, res) => {
  const { eventCollectionId, eventId } = req.params;
  const { newEventName } = req.body;

  try {
    if (!newEventName) {
      return res.status(400).json({ error: "New event name is required." });
    }

    const updatedCollection =
      await EventCollectionService.updateEventInCollection(
        eventCollectionId,
        eventId,
        newEventName
      );

    res.status(200).json(updatedCollection);
  } catch (error) {
    console.error("Error in event controller:", error);
    res.status(500).json({ error: error.message });
  }
};

const deleteCollection = async (req, res) => {
  try {
    const { eventCollectionId } = req.params;

    const eventIds =
      await EventCollectionService.getEventIdsByEventCollectionId(
        eventCollectionId
      );

    for (const eventId of eventIds) {
      try {
        await EventService.deleteEvent(eventId);
      } catch (error) {
        console.error(`Failed to delete event ${eventId}:`, error.message);
      }
    }

    await EventCollectionService.deleteCollection(eventCollectionId);

    res.status(200).json({
      success: true,
      message: "Event collection deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting event collection:", error); // Log for debugging
    res.status(400).json({ error: error.message });
  }
};

module.exports = {
  createCollection,
  getCollection,
  getCollectionById,
  deleteCollection,
  updateEventInCollection,
  addEventsToCollection,
};
