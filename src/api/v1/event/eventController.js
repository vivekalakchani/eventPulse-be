const EventService = require("./eventService");
const { validationResult } = require("express-validator");
const { InsufficientScopeError } = require("express-oauth2-jwt-bearer");
const {
  buildQueryFilter,
  validateAndParseParams,
} = require("../../common/utils/filter");
const authMiddleware = require("../../common/auth/authMiddleware");
const { deleteVideosFromS3 } = require("../../common/utils/s3/fileDelete");
const eventMiddleware = require("./eventMiddleware");
const fileMiddleware = require("../../common/utils/s3/fileMiddleware");
const RegisterEventService = require("../registerEvent/registerEventService");

// Create an event
const createEvent = async (req, res) => {
  try {
    const files = req.files || []; // Ensure files is an array

    if (!Array.isArray(files) || files.length === 0) {
      return res.status(400).json({ error: "No files uploaded" });
    }

    const { coverImages } = fileMiddleware.processFiles(files);
    req.body.coverImage = coverImages;

    const token = authMiddleware.extractToken(req);
    if (!token) {
      return res.status(401).json({ error: "No token provided" });
    }

    const userId = await authMiddleware.getUserIdFromToken(token);

    if (userId) {
      const event = await EventService.createEvent(req.body, userId);
      res.status(201).json({ success: true, event });
    } else {
      throw new Error("Cannot find user");
    }
  } catch (error) {
    if (error instanceof InsufficientScopeError) {
      return res.status(403).json({ error: error.message });
    }
    res.status(400).json({ error: error.message });
  }
};

// Get events
const getEvents = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({ errors: errors.array() });
    }

    const {
      page = "1",
      limit = "10",
      search,
      userId,
      status,
      medium,
      event_status,
      sortBy = "updatedAt",
      sortOrder = "desc",
    } = req.query;

    const { pageNum, limitNum, sortDirection } = validateAndParseParams(
      page,
      limit,
      sortOrder
    );
    const query = buildQueryFilter(
      search,
      userId,
      status,
      medium,
      event_status
    );

    const { events, total } = await EventService.getEvents(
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

// Get an event by ID
const getEventById = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({ errors: errors.array() });
    }

    const { eventId } = req.params;
    const event = await EventService.getEventById(eventId);
    if (!event) {
      return res.status(404).json({ error: "Event not found" });
    }

    res.status(200).json({ success: true, event });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

// Update event

const updateEvent = async (req, res) => {
  try {
    const { eventId } = req.params;
    const files = req.files || [];
    let youtubeLinks = req.body.youtubeLinks;

    const token = authMiddleware.extractToken(req);
    if (!token) {
      return res.status(401).json({ error: "No token provided" });
    }

    const userId = await authMiddleware.getUserIdFromToken(token);
    if (!userId) {
      return res.status(403).json({ error: "Unauthorized access" });
    }

    const existingEvent = await EventService.getEventById(eventId);
    if (!existingEvent) {
      return res.status(404).json({ error: "Event not found" });
    }

    // Check if the user has permission to update the event
    if (existingEvent.userId === userId || req.user.role === "admin") {
      const { coverImages, videoUrls } = fileMiddleware.processFiles(files);

      let newCoverImage;
      if (coverImages.length > 0) {
        newCoverImage = coverImages[0];
        await deleteVideosFromS3(
          existingEvent.coverImage.map((image) => image.url)
        );
      }

      const combinedVideoUrls = [];

      if (videoUrls.length > 0) {
        const existingEventvideoUrls = existingEvent.video
          .map((video) => video.url)
          .filter((url) => !eventMiddleware.isValidYouTubeUrl(url));

        await deleteVideosFromS3(existingEventvideoUrls);
      } else {
        combinedVideoUrls.push(...existingEvent.video);
      }

      // Process YouTube links
      if (typeof youtubeLinks === "string" && youtubeLinks.trim() !== "") {
        youtubeLinks = [youtubeLinks];
      } else if (!Array.isArray(youtubeLinks)) {
        youtubeLinks = [];
      }

      // Validate and add each YouTube link to the new video URLs
      youtubeLinks.forEach((link) => {
        if (eventMiddleware.isValidYouTubeUrl(link)) {
          combinedVideoUrls.push({
            videoName: "YouTube",
            url: link,
          });
        }
      });

      combinedVideoUrls.push(...videoUrls);

      const updatedEvent = await EventService.updateEvent(eventId, {
        ...req.body,
        coverImage: newCoverImage ? [newCoverImage] : existingEvent.coverImage, // Keep existing if no new cover image
        video: combinedVideoUrls,
      });
      const eventData = {
        eventId: updatedEvent.eventId,
        event_name: updatedEvent.event_name,
        description: updatedEvent.description,
        presenter: updatedEvent.presenter,
        medium: updatedEvent.medium,
        date: updatedEvent.date,
        startTime: updatedEvent.startTime,
        zoomLink: updatedEvent.zoomLink,
      };

      const userIds = await RegisterEventService.getRegisteredUserId(eventId);

      res.status(200).json({ success: true, event: updatedEvent });
    } else {
      return res.status(403).json({
        error: "You do not have permission to update this event.",
      });
    }
  } catch (error) {
    console.error("Error in updateEvent:", error);
    res.status(400).json({ error: error.message });
  }
};

// Delete event
const deleteEvent = async (req, res) => {
  try {
    const { eventId } = req.params;

    const token = authMiddleware.extractToken(req);
    if (!token) {
      return res.status(401).json({ error: "No token provided" });
    }

    const userId = await authMiddleware.getUserIdFromToken(token);
    if (!userId) {
      return res.status(403).json({ error: "Unauthorized access" });
    }

    const event = await EventService.getEventById(eventId);
    if (!event) {
      return res.status(404).json({ error: "Event not found" });
    }
    if (event.userId === userId || req.user.role === "admin") {
      // Gather video URLs for deletion, filtering out YouTube links
      const videoUrls = event.video
        .map((video) => video.url)
        .filter((url) => !eventMiddleware.isValidYouTubeUrl(url)); // Only keep S3 links

      const coverImageUrls = Array.isArray(event.coverImage)
        ? event.coverImage.map((image) => image.url)
        : [];
      // Combine both arrays, filtering out YouTube links from videos
      const allUrlsToDelete = [...videoUrls, ...coverImageUrls];
      console.log(allUrlsToDelete);

      // Only delete if there are URLs to delete
      if (allUrlsToDelete.length > 0) {
        await deleteVideosFromS3(allUrlsToDelete);
      }

      // Delete the event
      await EventService.deleteEvent(eventId);

      res
        .status(200)
        .json({ success: true, message: "Event deleted successfully" });
    } else {
      return res.status(403).json({
        error: "You do not have permission to delete this event.",
      });
    }
  } catch (error) {
    console.error("Error deleting event:", error); // Log for debugging
    res.status(400).json({ error: error.message });
  }
};

module.exports = {
  createEvent,
  getEvents,
  getEventById,
  updateEvent,
  deleteEvent,
};
