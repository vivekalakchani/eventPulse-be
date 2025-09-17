const Counter = require("./registerEventCounter");

const EventService = require("../event/eventService");

const RegisteredEventUser = require("./registerEventModel");

const CollectionService = require("../eventCollection/eventCollectionService");

const registerUserForEvent = async (eventId, userDetails) => {
  const event = await EventService.getEventById(eventId);

  if (!event) {
    throw new Error("Event not found");
  }

  // Check if the user is the creator of the event
  if (event.userId === userDetails.preferred_username) {
    throw new Error("Event creator cannot register for their own event");
  }

  const existingRegistration = await getRegisteredUsers(
    eventId,
    userDetails.preferred_username
  );

  if (existingRegistration) {
    throw new Error("User has already registered for this event");
  }

  // Only decrement seats if the event is limited
  if (event.isLimited && event.numOfSeats <= 0) {
    throw new Error("No seats available");
  }

  const id = await Counter.getNextSequence();
  const registerId = `F_REID_${id}`;

  const registration = new RegisteredEventUser({
    registerId,
    eventId,
    userId: userDetails.preferred_username,
    name: userDetails.name,
    email: userDetails.email,
    phoneNumber: userDetails.phone_number,
  });

  await registration.save();

  if (event.isLimited) {
    event.numOfSeats -= 1; // Decrement available seats
    await event.save(); // Save changes to the event
  }
  if (event.eventCollectionId) {
    await registerUserForCollectionEvents(eventId, userDetails);
  }

  return event;
};

const registerUserForCollectionEvents = async (eventId, userDetails) => {
  const event = await EventService.getEventById(eventId);

  if (!event) {
    throw new Error("Event not found");
  }

  if (event.eventCollectionId) {
    const collection = await CollectionService.getCollectionById(
      event.eventCollectionId
    );
    if (collection) {
      const eventsInCollection = collection.events;

      for (const collectionEvent of eventsInCollection) {
        const collectionEventId = collectionEvent.eventId;

        // Skip if the user is already registered for this collection event
        const existingCollectionRegistration = await getRegisteredUsers(
          collectionEventId,
          userDetails.preferred_username
        );

        if (!existingCollectionRegistration) {
          const eventInCollection =
            await EventService.getEventById(collectionEventId);

          if (
            eventInCollection.isLimited &&
            eventInCollection.numOfSeats <= 0
          ) {
            throw new Error(
              `No seats available for event: ${eventInCollection.event_name}`
            );
          }
          const id = await Counter.getNextSequence();
          const collectionRegisterId = `F_REID_${id}`;

          const collectionRegistration = new RegisteredEventUser({
            registerId: collectionRegisterId,
            eventId: collectionEventId,
            userId: userDetails.preferred_username,
            name: userDetails.name,
            email: userDetails.email,
            phoneNumber: userDetails.phone_number,
          });

          await collectionRegistration.save();

          if (eventInCollection.isLimited) {
            eventInCollection.numOfSeats -= 1; // Decrement available seats
            await eventInCollection.save(); // Save changes to the event
          }
        }
      }
    }
  }
};

const getRegisterEvents = async (
  query,
  sortBy,
  sortDirection,
  pageNum,
  limitNum
) => {
  // Ensure pagination parameters are numbers and defaults are set
  const skip = (pageNum - 1) * limitNum;

  // Find events with pagination and sorting
  const events = await RegisteredEventUser.find(query)
    .sort({ updatedAt: -1, [sortBy]: sortDirection })
    .skip(skip)
    .limit(limitNum);

  // Count total documents matching the query
  const total = await RegisteredEventUser.countDocuments(query);

  return { events, total };
};

const getRegisteredUsers = async (eventId, userId) => {
  return RegisteredEventUser.findOne({ eventId, userId });
};

const getRegisteredUserEmails = async (eventId) => {
  try {
    // Use find to get all registered users for the eventId
    const registeredUsers = await RegisteredEventUser.find({ eventId });

    // Check if any users are found and map their emails
    if (!registeredUsers || registeredUsers.length === 0) {
      return []; // Return an empty array if no users are found
    }

    const emails = registeredUsers.map((user) => user.email);

    return emails;
  } catch (error) {
    console.error("Error fetching registered user emails:", error.message);
    throw error; // Rethrow the error for further handling
  }
};

const getRegisteredUserId = async (eventId) => {
  try {
    // Use find to get all registered users for the eventId
    const registeredUsers = await RegisteredEventUser.find({ eventId });

    // Check if any users are found and map their emails
    if (!registeredUsers || registeredUsers.length === 0) {
      return []; // Return an empty array if no users are found
    }

    const userIds = registeredUsers.map((user) => user.userId);

    return userIds;
  } catch (error) {
    console.error("Error fetching registered user emails:", error.message);
    throw error; // Rethrow the error for further handling
  }
};
const deleteRegistration = async (eventId, userId) => {
  // Find the registration record
  const registration = await RegisteredEventUser.findOne({ eventId, userId });

  if (!registration) {
    throw new Error("Registration not found for this event and user.");
  }

  const registerId = registration.registerId;

  const email = registration.email;

  await RegisteredEventUser.deleteOne({ registerId });

  const event = await EventService.getEventById(eventId);

  if (event && event.eventCollectionId) {
    await unregisterUserFromCollectionEvents(event.eventCollectionId, userId);
  }

  if (event && event.isLimited) {
    event.numOfSeats += 1;
    await event.save();
  }

  return registerId;
};

const unregisterUserFromCollectionEvents = async (collectionId, userId) => {
  const collection = await CollectionService.getCollectionById(collectionId);

  if (!collection) {
    throw new Error("Collection not found.");
  }

  const eventsInCollection = collection.events;

  for (const collectionEvent of eventsInCollection) {
    const collectionEventId = collectionEvent.eventId;

    const existingRegistration = await RegisteredEventUser.findOne({
      eventId: collectionEventId,
      userId,
    });

    if (existingRegistration) {
      const collectionRegisterId = existingRegistration.registerId;

      await RegisteredEventUser.deleteOne({ registerId: collectionRegisterId });

      const eventInCollection =
        await EventService.getEventById(collectionEventId);
      if (eventInCollection && eventInCollection.isLimited) {
        eventInCollection.numOfSeats += 1;
        await eventInCollection.save();
      }
    }
  }
};

module.exports = {
  registerUserForEvent,
  getRegisteredUsers,
  getRegisterEvents,
  deleteRegistration,
  getRegisteredUserId,
  getRegisteredUserEmails,
};
