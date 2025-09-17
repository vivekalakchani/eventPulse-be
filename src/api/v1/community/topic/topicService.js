const Topic = require("./topicModel");

const Counter = require("./topicCounter");

const userService = require("../../../common/user/userService");

const createTopic = async (topicData, userId, name) => {
  try {
    const id = await Counter.getNextSequence();
    const topicId = `F_TID_${id}`;

    const topic = new Topic({
      ...topicData,
      userId,
      topicId,
      userName: name,
    });

    const adminUsernames = await userService.getAllAdminIds();

    const messageData = {
      userId: adminUsernames.adminUsernames,
      message: `The topic ${topicData.title} has been created. Please view and approve it by visiting the topic page.`,
      type: "announcement",
    };

    return await topic.save();
  } catch (error) {
    throw new Error("Error creating topic: " + error.message);
  }
};

const addReactionToTopic = async (topicId, userId, reactionType) => {
  const topic = await getTopicById(topicId);

  const existingReaction = topic.reactions.find(
    (reaction) => reaction.userId.toString() === userId.toString()
  );

  const adjustReactionCounts = (reactionType, action) => {
    if (reactionType === "like") {
      topic.likes += action;
    } else if (reactionType === "dislike") {
      topic.dislikes += action;
    }
  };

  if (existingReaction) {
    if (existingReaction.reactionType === reactionType) {
      topic.reactions = topic.reactions.filter(
        (reaction) => reaction.userId.toString() !== userId.toString()
      );

      adjustReactionCounts(reactionType, -1);
    } else {
      existingReaction.reactionType = reactionType;

      adjustReactionCounts("like", reactionType === "like" ? 1 : -1);
      adjustReactionCounts("dislike", reactionType === "dislike" ? 1 : -1);
    }
  } else {
    topic.reactions.push({ userId, reactionType });

    adjustReactionCounts(reactionType, 1);
  }

  await topic.save();
  return topic;
};

const getTopic = async (query, sortBy, sortDirection, pageNum, limitNum) => {
  const skip = (pageNum - 1) * limitNum;

  const topics = await Topic.find(query)
    .sort({ updatedAt: -1, [sortBy]: sortDirection })
    .skip(skip)
    .limit(limitNum);

  const total = await Topic.countDocuments(query);

  return { topics, total };
};

const getTopicById = async (topicId) => {
  return Topic.findOne({ topicId });
};

const getTrendingTopics = async () => {
  try {
    const trendingTopics = await Topic.aggregate([
      {
        $lookup: {
          from: "comments",
          localField: "topicId",
          foreignField: "topicId",
          as: "comments",
        },
      },
      {
        $lookup: {
          from: "posts",
          localField: "topicId",
          foreignField: "topicId",
          as: "posts",
        },
      },
      {
        $project: {
          topicId: 1,
          title: 1,
          description: 1,
          image: 1,
          likes: 1,
          dislikes: 1,
          reactions: 1,
          commentCount: { $size: "$comments" },
          postCount: { $size: "$posts" }, // Counting posts as well
          totalInteractions: {
            $add: [
              "$likes",
              { $size: "$comments" },
              { $size: "$posts" }, // Adding post interactions to total interactions
            ],
          },
        },
      },
      {
        $match: {
          totalInteractions: { $gt: 0 },
        },
      },
      {
        $sort: { totalInteractions: -1 },
      },
      {
        $limit: 10,
      },
    ]);

    return trendingTopics;
  } catch (error) {
    console.error("Error fetching trending topics:", error);
    throw error;
  }
};

const updateApprovalStatus = async (topicId, approvalStatus) => {
  try {
    const updatedTopic = await Topic.findOneAndUpdate(
      { topicId },
      { approvalStatus },
      { new: true }
    );

    if (!updatedTopic) {
      throw new Error("Topic not found.");
    }

    return updatedTopic;
  } catch (error) {
    throw new Error(error.message);
  }
};

const updateTopic = async (topicId, updateData) => {
  try {
    if (!topicId) throw new Error("Topic ID is required");

    const topic = await getTopicById(topicId);

    if (!topic) throw new Error("Topic not found");

    const updatedTopic = await Topic.findOneAndUpdate(
      { topicId },
      { $set: updateData },
      { new: true, runValidators: true }
    );

    return updatedTopic;
  } catch (error) {
    console.error("Error updating Topic:", error.message);
    throw error;
  }
};

const deleteTopic = async (topicId) => {
  try {
    if (!topicId) throw new Error("Topic ID is required");

    const topic = await getTopicById(topicId);

    if (!topic) throw new Error("Topic not found");

    const deletedTopic = await Topic.findOneAndDelete({
      topicId: topicId,
    });

    if (!deletedTopic) {
      throw new Error("course not found");
    }

    return deletedTopic;
  } catch (error) {
    throw new Error(error.message);
  }
};

module.exports = {
  createTopic,
  addReactionToTopic,
  getTopic,
  getTopicById,
  updateTopic,
  deleteTopic,
  getTrendingTopics,
  updateApprovalStatus,
};
