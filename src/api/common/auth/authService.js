const AWS = require("aws-sdk");
const jwt = require("jsonwebtoken");
const dotenv = require("dotenv");
const userCounter = require("./authCounter/userCounter");
const adminCounter = require("./authCounter/adminCounter");
dotenv.config();

const REGION = process.env.REGION;
const CLIENT_ID = process.env.CLIENT_ID;
const USERPOOL_ID = process.env.USERPOOL_ID;
const ACCESSKEY_ID = process.env.ACCESSKEY_ID;
const SECRET_ACCESS_KEY = process.env.SECRETACCESSKEY;

AWS.config.update({
  region: REGION,
  credentials: new AWS.Credentials({
    accessKeyId: ACCESSKEY_ID,
    secretAccessKey: SECRET_ACCESS_KEY,
  }),
});

const cognito = new AWS.CognitoIdentityServiceProvider();

const signUp = async (email, password, username, mobile, groupRole) => {
  const finalGroupRole = groupRole && groupRole.trim() ? groupRole : "user";
  const verificationStatus = "verified";
  const params = {
    ClientId: CLIENT_ID,
    Password: password,
    Username: email,
    UserAttributes: [
      { Name: "email", Value: email },
      { Name: "name", Value: username },
      { Name: "given_name", Value: finalGroupRole },
      { Name: "custom:Verify", Value: verificationStatus },
      { Name: "phone_number", Value: mobile },
    ],
  };

  try {
    const data = await cognito.signUp(params).promise();
    await new Promise((resolve) => setTimeout(resolve, 5000));
    await assignUserToGroup(email, finalGroupRole);
    await handleUser(email);
    return data;
  } catch (error) {
    throw new Error(error.message);
  }
};

const confirmUser = async (username, confirmationCode) => {
  const params = {
    ClientId: CLIENT_ID,
    ConfirmationCode: confirmationCode,
    Username: username,
  };

  try {
    await cognito.confirmSignUp(params).promise();
  } catch (error) {
    throw new Error(error.message);
  }
};

const checkUserGroup = async (username) => {
  const params = {
    UserPoolId: USERPOOL_ID,
    Username: username,
  };

  try {
    const data = await cognito.adminListGroupsForUser(params).promise();
    return data.Groups.map((group) => group.GroupName);
  } catch (error) {
    throw new Error(error.message);
  }
};

const updateUserAttributes = async (username, id) => {
  try {
    const userGroups = await checkUserGroup(username);

    let params;
    if (userGroups.includes("admin")) {
      // If the user is an admin, set the additional attribute
      params = {
        UserPoolId: USERPOOL_ID,
        Username: username,
        UserAttributes: [
          { Name: "preferred_username", Value: id },
          { Name: "custom:Verify", Value: "verified" },
        ],
      };
    } else {
      // If not an admin, only update the preferred_username
      params = {
        UserPoolId: USERPOOL_ID,
        Username: username,
        UserAttributes: [{ Name: "preferred_username", Value: id }],
      };
    }

    await cognito.adminUpdateUserAttributes(params).promise();
  } catch (error) {
    throw new Error(error.message);
  }
};

const handleUserConfirmation = async (username, confirmationCode) => {
  try {
    // Step 1: Confirm the user
    await confirmUser(username, confirmationCode);
    console.log(`User ${username} confirmed successfully.`);

    // Step 2: Check user groups
    const groups = await checkUserGroup(username);
    let id;

    // Step 3: Generate the ID based on user group
    if (groups.includes("admin")) {
      const key = await adminCounter.getNextSequence(); // Ensure this returns a promise and use await
      id = `F_AID_${key}`;
    } else {
      const key = await userCounter.getNextSequence(); // Ensure this returns a promise and use await
      id = `F_UID_${key}`;
    }

    // Step 4: Update user attributes
    await updateUserAttributes(username, id);
    console.log(`User attributes updated for ${username} with ID: ${id}`);
  } catch (error) {
    // Handle errors gracefully
    console.error(
      `Error handling confirmation for user ${username}:`,
      error.message || error
    );
  }
};

const handleUser = async (username) => {
  try {
    // Step 2: Check user groups
    const groups = await checkUserGroup(username);
    let id;

    // Step 3: Generate the ID based on user group
    if (groups.includes("admin")) {
      const key = await adminCounter.getNextSequence(); // Ensure this returns a promise and use await
      id = `F_AID_${key}`;
    } else {
      const key = await userCounter.getNextSequence(); // Ensure this returns a promise and use await
      id = `F_UID_${key}`;
    }

    // Step 4: Update user attributes
    await updateUserAttributes(username, id);
    console.log(`User attributes updated for ${username} with ID: ${id}`);
  } catch (error) {
    // Handle errors gracefully
    console.error(
      `Error handling confirmation for user ${username}:`,
      error.message || error
    );
  }
};

const verifyUserKYC = async (
  email,
  verificationStatus,
  fullName,
  phoneNumber
) => {
  const params = {
    UserPoolId: USERPOOL_ID,
    Username: email,
    UserAttributes: [
      { Name: "custom:Verify", Value: verificationStatus },
      { Name: "name", Value: fullName },
      { Name: "phone_number", Value: phoneNumber },
    ],
  };

  try {
    // Update user attributes
    await cognito.adminUpdateUserAttributes(params).promise();
    if (verificationStatus === "verified") {
    }
  } catch (error) {
    throw new Error(error.message);
  }
};

const getNotVerifiedUsers = async () => {
  const verificationStatus = "not_verify";
  const params = {
    UserPoolId: USERPOOL_ID,
    Limit: 50,
  };

  let allUsers = [];
  let paginationToken = null;

  do {
    try {
      if (paginationToken) {
        params.PaginationToken = paginationToken;
      }

      const response = await cognito.listUsers(params).promise();

      if (!response.Users || response.Users.length === 0) {
        console.log("No users found.");
        break;
      }

      allUsers.push(...response.Users);
      paginationToken = response.PaginationToken;
    } catch (error) {
      console.error("Error fetching users:", error);
      return [];
    }
  } while (paginationToken);

  const notVerifiedEmails = allUsers
    .flatMap((user) => {
      const verifyAttr = user.Attributes.find(
        (attr) =>
          attr.Name === "custom:Verify" && attr.Value === verificationStatus
      );

      // If custom:Verify is found, return the user's email
      if (verifyAttr) {
        const emailAttr = user.Attributes.find((attr) => attr.Name === "email");
        return emailAttr ? emailAttr.Value : null; // Return email or null if not found
      }
      return [];
    })
    .filter((email) => email);

  // Display the not verified emails
  console.log("Not verified emails:", notVerifiedEmails);

  return notVerifiedEmails;
};

const resendConfirmationCode = async (username) => {
  const params = {
    ClientId: CLIENT_ID,
    Username: username,
  };

  try {
    await cognito.resendConfirmationCode(params).promise();

    return { message: "A new confirmation code has been sent." };
  } catch (error) {
    throw new Error("Failed to resend confirmation code.");
  }
};

const signIn = async (email, password) => {
  const params = {
    AuthFlow: "USER_PASSWORD_AUTH",
    ClientId: CLIENT_ID,
    AuthParameters: {
      USERNAME: email,
      PASSWORD: password,
    },
  };

  try {
    const data = await cognito.initiateAuth(params).promise();

    return {
      accessToken: data.AuthenticationResult.AccessToken,
      refreshToken: data.AuthenticationResult.RefreshToken,
      token: data.AuthenticationResult.IdToken,
    };
  } catch (error) {
    console.error("Sign-in error:", error);
    throw new Error(
      error.message ||
        "Sign-in failed. Please check your credentials and try again."
    );
  }
};

const globalSignOut = async (email) => {
  const params = {
    UserPoolId: USERPOOL_ID,
    Username: email,
  };

  try {
    await cognito.adminUserGlobalSignOut(params).promise();
  } catch (error) {
    throw new Error(error.message);
  }
};

const forgotPassword = async (email) => {
  const params = {
    ClientId: CLIENT_ID,
    Username: email,
  };

  try {
    await cognito.forgotPassword(params).promise();
  } catch (error) {
    throw new Error(error.message);
  }
};

const resetPassword = async (email, verificationCode, newPassword) => {
  const params = {
    ClientId: CLIENT_ID,
    Username: email,
    ConfirmationCode: verificationCode,
    Password: newPassword,
  };

  try {
    await cognito.confirmForgotPassword(params).promise();
  } catch (error) {
    throw new Error(error.message);
  }
};

const assignUserToGroup = async (email, groupRole) => {
  if (typeof email !== "string" || typeof groupRole !== "string") {
    throw new Error("Email and GroupRole must be strings");
  }

  const params = {
    UserPoolId: USERPOOL_ID,
    Username: email,
    GroupName: groupRole,
  };

  try {
    await cognito.adminAddUserToGroup(params).promise();
  } catch (error) {
    throw new Error(error.message);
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
  getNotVerifiedUsers,
  handleUser,
};
