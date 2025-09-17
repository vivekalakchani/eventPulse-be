const { validateAndParseParams } = require("../utils/filter");

const userService = require("./userService");

const authService = require("../auth/authService");

const getAllUsers = async (req, res) => {
  try {
    const {
      page = "1",
      limit = "20",
      sortBy = "CreatedAt",
      sortOrder = "asc",
      email,
      userId,
      customVerify,
      createdAt,
    } = req.query;
    const query = {
      createdAt,
      email,
      preferred_username: userId,
      customVerify,
    };

    const { pageNum, limitNum, sortDirection } = validateAndParseParams(
      page,
      limit,
      sortOrder
    );

    const { users, total } = await userService.getAllUsers(
      query,
      sortBy,
      sortDirection,
      pageNum,
      limitNum
    );
    const totalPages = limitNum > 0 ? Math.ceil(total / limitNum) : 0;
    res.json({
      users,
      total,
      totalPages,
      currentPage: pageNum,
    });
  } catch (error) {
    console.error("Error get all users:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

const getAllUserEmailsNotAdmin = async (req, res) => {
  try {
    const emails = await userService.getAllUserEmailsNotAdmin();
    res.status(200).json({
      success: true,
      data: emails,
    });
  } catch (error) {
    console.error("Error retrieving emails:", error);
    res.status(500).json({
      success: false,
      message: "Failed to retrieve emails",
      error: error.message,
    });
  }
};

const getAdminUserIds = async (req, res) => {
  try {
    const { adminUsernames } = await userService.getAllAdminIds(req.query);

    res.status(200).json({
      message: "Admin user IDs fetched successfully",
      adminUsernames,
    });
  } catch (error) {
    console.error("Error fetching admin user IDs:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

const updateUser = async (req, res) => {
  try {
    const {
      email,
      verificationStatus = "verified",
      fullName,
      phoneNumber,
    } = req.body;

    if (!email) {
      return res
        .status(400)
        .json({ success: false, message: "Missing required fields : email" });
    }

    await authService.verifyUserKYC(
      email,
      verificationStatus,
      fullName,
      phoneNumber
    );

    res.status(200).json({ success: true, message: "update successfully" });
  } catch (error) {
    console.error("Error updating user:", error);

    res.status(500).json({
      success: false,
      message: error.message || "Internal Server Error",
    });
  }
};

const deleteUser = async (req, res) => {
  try {
    const { userName } = req.body;
    await userService.deleteUser(userName);
    res.status(200).json({ success: true, message: "delete user" });
  } catch (error) {
    console.error("Error delete user:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getAllUsers,
  getAllUserEmailsNotAdmin,
  getAdminUserIds,
  deleteUser,
  updateUser,
};
