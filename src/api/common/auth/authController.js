const authService = require("./authService");

const signUp = async (req, res) => {
  const { email, password, username, mobile, groupRole } = req.body;
  try {
    const data = await authService.signUp(
      email,
      password,
      username,
      mobile,
      groupRole
    );
    res
      .status(201)
      .json({ message: "User signed up and assigned to group", data });
  } catch (error) {
    console.error("Error signing up", error);
    res.status(400).json({ error: error.message });
  }
};

const handleUserConfirmation = async (req, res) => {
  const { username, confirmationCode } = req.body;
  try {
    await authService.handleUserConfirmation(username, confirmationCode);
    res
      .status(200)
      .json({ message: "User confirmed and attributes updated successfully." });
  } catch (error) {
    console.error("Error handling user confirmation:", error);
    res.status(400).json({ error: error.message });
  }
};

const resendConfirmationCode = async (req, res) => {
  const { username } = req.body;
  try {
    await authService.resendConfirmationCode(username);
    res
      .status(200)
      .json({ message: "User Confirmation Code updated successfully." });
  } catch (error) {
    console.error("Error handling user confirmation:", error);
    res.status(400).json({ error: error.message });
  }
};

const verifyUserKYC = async (req, res) => {
  const users = req.body;

  //Check if users is an array
  if (!Array.isArray(users)) {
    return res.status(400).json({ error: "Request body must be an array." });
  }

  try {
    for (const user of users) {
      if (
        !user.email ||
        !user.verificationStatus ||
        !user.fullName ||
        !user.phoneNumber
      ) {
        return res.status(400).json({
          error: "Each user object must have email and verificationStatus.",
        });
      }
    }

    await Promise.all(
      users.map((user) =>
        authService.verifyUserKYC(
          user.email,
          user.verificationStatus,
          user.fullName,
          user.phoneNumber
        )
      )
    );

    res.status(200).json({
      message:
        "User KYC confirmed and attributes updated successfully for all users.",
    });
  } catch (error) {
    console.error("Error handling user confirmation:", error);
    res.status(400).json({ error: error.message });
  }
};

const notVerifiedUsers = async (req, res) => {
  try {
    const emails = await authService.getNotVerifiedUsers();
    // res.status(200).json({ emails });
    return emails;
  } catch (err) {
    console.error("Error:", err);
    res.status(500).json({ error: "Failed to fetch not verified users." });
  }
};

const signIn = async (req, res) => {
  const { email, password } = req.body;
  try {
    const { token, refreshToken } = await authService.signIn(email, password);

    res.cookie("token", token, {
      maxAge: 24 * 60 * 60 * 1000,
      httpOnly: true,
      sameSite: "strict",
      secure: process.env.NODE_ENV === "production",
    });

    res.cookie("refreshToken", refreshToken, {
      maxAge: 30 * 24 * 60 * 60 * 1000,
      httpOnly: true,
      sameSite: "strict",
      secure: process.env.NODE_ENV === "production",
    });

    return res.json({ token, refreshToken });
  } catch (error) {
    console.error("Error signing in", error.message || error);
    return res.status(400).json({ error: error.message || "Error signing in" });
  }
};

const globalSignOut = async (req, res) => {
  const { email } = req.body;
  try {
    await authService.globalSignOut(email);
    res
      .clearCookie("token")
      .clearCookie("refreshToken")
      .status(200)
      .json({ success: true, message: "User has been globally signed out" });
  } catch (error) {
    console.error("Error signing out user:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

const forgotPassword = async (req, res) => {
  const { email } = req.body;
  try {
    await authService.forgotPassword(email);
    res
      .status(200)
      .json({ success: true, message: "Password reset code sent to email" });
  } catch (error) {
    console.error("Error initiating password reset:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

const resetPassword = async (req, res) => {
  const { email, verificationCode, newPassword } = req.body;
  try {
    await authService.resetPassword(email, verificationCode, newPassword);
    res
      .status(200)
      .json({ success: true, message: "Password has been reset successfully" });
  } catch (error) {
    console.error("Error resetting password:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  signUp,
  handleUserConfirmation,
  signIn,
  globalSignOut,
  forgotPassword,
  resetPassword,
  resendConfirmationCode,
  verifyUserKYC,
  notVerifiedUsers,
};
