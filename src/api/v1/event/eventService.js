const Event = require("./eventModel");

const Counter = require("./eventCounter");

const Collection = require("../eventCollection/eventCollectionService");

const createEvent = async (eventData, userId) => {
  try {
    const id = await Counter.getNextSequence();

    const eventId = `F_EID_${id}`;

    const event = new Event({
      ...eventData,
      userId,
      eventId,
    });
    const collection = {
      eventId,
      eventName: eventData.event_name,
    };

    if (eventData.eventCollectionId) {
      await Collection.addEventsToCollection(
        eventData.eventCollectionId,
        collection
      );
    }
    return await event.save();
  } catch (error) {
    throw new Error("Error creating Event: " + error.message);
  }
};

const getEvents = async (query, sortBy, sortDirection, pageNum, limitNum) => {
  // Ensure pagination parameters are numbers and defaults are set
  const skip = (pageNum - 1) * limitNum;

  // Find events with pagination and sorting
  const events = await Event.find(query)
    .sort({ updatedAt: -1, [sortBy]: sortDirection })
    .skip(skip)
    .limit(limitNum);

  // Count total documents matching the query
  const total = await Event.countDocuments(query);

  return { events, total };
};

const getEventById = async (eventId) => {
  return Event.findOne({ eventId });
};

const updateEvent = async (eventId, updateData) => {
  try {
    if (!eventId) throw new Error("Event ID is required");

    const event = await getEventById(eventId);

    if (!event) throw new Error("Event not found");

    if (event.eventCollectionId && updateData.event_name) {
      await Collection.updateEventInCollection(
        event.eventCollectionId,
        eventId,
        updateData.event_name
      );
    }

    // Update the event in the database
    const updatedEvent = await Event.findOneAndUpdate(
      { eventId },
      { $set: updateData },
      { new: true, runValidators: true }
    );

    return updatedEvent;
  } catch (error) {
    console.error("Error updating event:", error.message);
    throw error; // Re-throw the original error
  }
};

const updateEventVideos = async (eventId, videoUrls) => {
  const event = await getEventById(eventId);
  if (!event) {
    throw new Error("Event not found");
  }

  // Update the video field of the event
  event.video = videoUrls; // or use push to add without replacing existing
  await event.save();

  return event;
};

const deleteEvent = async (eventId) => {
  try {
    // Ensure that `eventId` is properly formatted as a string or ObjectId
    if (!eventId) throw new Error("Event ID is required");

    const event = await getEventById(eventId);

    if (!event) throw new Error("Event not found");

    if (event.eventCollectionId) {
      await Collection.removeEventFromCollection(
        event.eventCollectionId,
        eventId
      );
    }

    // Find and delete the event by its ID
    const deletedEvent = await Event.findOneAndDelete({
      eventId: eventId,
    });

    if (!deletedEvent) {
      throw new Error("Event not found");
    }

    return deletedEvent;
  } catch (error) {
    throw new Error(error.message);
  }
};

module.exports = {
  createEvent,
  getEvents,
  getEventById,
  updateEvent,
  deleteEvent,
  updateEventVideos,
};
