const EventCollection = require("./eventCollectionModel");

const Counter = require("./eventCollectionCounter");

const createCollection = async (eventCollectionName) => {
  try {
    const id = await Counter.getNextSequence();
    const eventCollectionId = `F_CID_${id}`;

    const collection = new EventCollection({
      eventCollectionName,
      eventCollectionId,
      events: [],
    });

    return await collection.save();
  } catch (error) {
    throw new Error("Error creating Event Collection: " + error.message);
  }
};

const addEventsToCollection = async (eventCollectionId, event) => {
  try {
    const collection = await getCollectionById(eventCollectionId);

    if (!collection) {
      throw new Error("Collection not found");
    }
    const eventId = event.eventId;
    const eventName = event.eventName;

    collection.events.push({ eventId, eventName });

    return await collection.save();
  } catch (error) {
    throw new Error("Error adding events to collection: " + error.message);
  }
};

const getCollection = async (
  query,
  sortBy,
  sortDirection,
  pageNum,
  limitNum
) => {
  const skip = (pageNum - 1) * limitNum;

  const events = await EventCollection.find(query)
    .sort({ updatedAt: -1, [sortBy]: sortDirection })
    .skip(skip)
    .limit(limitNum);

  const total = await EventCollection.countDocuments(query);

  return { events, total };
};

const getCollectionById = async (eventCollectionId) => {
  return EventCollection.findOne({ eventCollectionId });
};

const updateEventInCollection = async (
  eventCollectionId,
  eventId,
  newEventName
) => {
  try {
    if (!eventCollectionId) throw new Error("Event Collection ID is required");
    if (!eventId) throw new Error("Event ID is required");

    const updatedCollection = await EventCollection.findOneAndUpdate(
      {
        eventCollectionId: eventCollectionId,
        "events.eventId": eventId,
      },
      {
        $set: {
          "events.$.eventName": newEventName,
        },
      },
      { new: true, runValidators: true }
    );

    if (!updatedCollection)
      throw new Error("Event not found in the collection");

    return updatedCollection;
  } catch (error) {
    console.error("Error updating event in collection:", error.message);
    throw new Error(error.message);
  }
};

const removeEventFromCollection = async (eventCollectionId, eventId) => {
  try {
    const collection = await getCollectionById(eventCollectionId);

    if (!collection) {
      throw new Error("Collection not found");
    }

    const eventExists = collection.events.some(
      (event) => event.eventId === eventId
    );

    if (!eventExists) {
      throw new Error("Event not found in collection");
    }

    collection.events = collection.events.filter(
      (event) => event.eventId !== eventId
    );

    return await collection.save();
  } catch (error) {
    console.error("Error removing event from collection:", error);
    throw new Error("Error removing event from collection: " + error.message);
  }
};

const deleteCollection = async (eventCollectionId) => {
  try {
    if (!eventCollectionId) throw new Error("Event ID is required");

    const deletedEvent = await EventCollection.findOneAndDelete({
      eventCollectionId: eventCollectionId,
    });

    if (!deletedEvent) {
      throw new Error("Event not found");
    }

    return deletedEvent;
  } catch (error) {
    throw new Error(error.message);
  }
};

const getEventIdsByEventCollectionId = async (eventCollectionId) => {
  const data = await getCollectionById(eventCollectionId);

  if (!data || !data.events || !Array.isArray(data.events)) {
    console.error("Invalid data structure:", data);
    return [];
  }

  return data.events.map((event) => event.eventId);
};

module.exports = {
  createCollection,
  addEventsToCollection,
  getCollection,
  getCollectionById,
  updateEventInCollection,
  removeEventFromCollection,
  deleteCollection,
  getEventIdsByEventCollectionId,
};
