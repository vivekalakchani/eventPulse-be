const AWS = require("aws-sdk");

const dotenv = require("dotenv");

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

const getAllUsers = async (query, sortBy, sortDirection, pageNum, limitNum) => {
  let allUsers = [];
  let paginationToken = null;
  let total = 0;

  const { email, preferred_username, customVerify, createdAt } = query;

  try {
    sortBy = sortBy || "createdAt";
    sortDirection = sortDirection || -1;

    do {
      const params = {
        UserPoolId: USERPOOL_ID,
        PaginationToken: paginationToken,
        Limit: limitNum,
      };

      const response = await cognito.listUsers(params).promise();
      total += response.Users.length;

      // Map users to include their attributes
      const usersWithAttributes = await Promise.all(
        response.Users.map(async (user) => {
          const attributes = {};

          user.Attributes.forEach((attr) => {
            if (
              attr.Name === "preferred_username" ||
              attr.Name === "name" ||
              attr.Name === "email" ||
              attr.Name === "phone_number" ||
              attr.Name === "custom:Verify"
            ) {
              attributes[attr.Name] = attr.Value;
            }
          });

          // Check user groups
          const userGroups = await cognito
            .adminListGroupsForUser({
              Username: user.Username,
              UserPoolId: USERPOOL_ID,
            })
            .promise();

          const isAdmin = userGroups.Groups.some(
            (group) => group.GroupName !== "admin"
          );

          const userCreatedAt = user.UserCreateDate
            ? user.UserCreateDate.toISOString().split("T")[0]
            : null;

          return isAdmin ? { ...attributes, createdAt: userCreatedAt } : null;
        })
      );

      const filteredUsers = usersWithAttributes.filter((user) => {
        if (!user) return false;

        const matchesEmail = email ? user.email === email : true;
        const matchesUsername = preferred_username
          ? user.preferred_username === preferred_username
          : true;
        const matchesCustomVerify = customVerify
          ? user["custom:Verify"] === customVerify
          : true;

        const matchesCreatedAt = createdAt
          ? new Date(user.createdAt).setHours(0, 0, 0, 0) ===
            new Date(createdAt).setHours(0, 0, 0, 0)
          : true;

        return (
          matchesEmail &&
          matchesUsername &&
          matchesCustomVerify &&
          matchesCreatedAt
        );
      });

      allUsers = allUsers.concat(filteredUsers);
      paginationToken = response.PaginationToken;
    } while (paginationToken);

    allUsers.sort((a, b) => {
      const aValue = a[sortBy] || "";
      const bValue = b[sortBy] || "";

      if (sortBy === "createdAt") {
        return sortDirection === 1
          ? new Date(aValue) - new Date(bValue)
          : new Date(bValue) - new Date(aValue);
      }

      return sortDirection === 1
        ? aValue.localeCompare(bValue)
        : bValue.localeCompare(aValue);
    });

    const startIndex = (pageNum - 1) * limitNum;
    const paginatedUsers = allUsers.slice(startIndex, startIndex + limitNum);

    return {
      users: paginatedUsers,
      total,
    };
  } catch (error) {
    console.error("Error retrieving users:", error);
    throw error;
  }
};

const getAllAdminIds = async (query) => {
  let adminUsernames = [];
  let paginationToken = null;

  try {
    do {
      const params = {
        UserPoolId: USERPOOL_ID,
        PaginationToken: paginationToken,
        Limit: 60, // Adjust the limit if necessary
      };

      // Fetch users from Cognito
      const response = await cognito.listUsers(params).promise();

      // Map through each user to check if they are an admin
      const adminUsernamesBatch = await Promise.all(
        response.Users.map(async (user) => {
          // Retrieve user groups
          const userGroups = await cognito
            .adminListGroupsForUser({
              Username: user.Username,
              UserPoolId: USERPOOL_ID,
            })
            .promise();

          // Check if the user belongs to the "admin" group
          const isAdmin = userGroups.Groups.some(
            (group) => group.GroupName === "admin"
          );

          if (isAdmin) {
            // Find the preferred_username in the user's attributes
            const preferredUsername = user.Attributes.find(
              (attr) => attr.Name === "preferred_username"
            )?.Value;

            return preferredUsername; // Return the preferred username for admin users
          }

          return null; // If not an admin, return null
        })
      );

      // Filter out null values and add the valid admin usernames
      adminUsernames = adminUsernames.concat(
        adminUsernamesBatch.filter((username) => username !== null)
      );

      // Continue to the next page if there is a pagination token
      paginationToken = response.PaginationToken;
    } while (paginationToken); // Continue until no more pages are available

    return { adminUsernames }; // Return the list of admin usernames
  } catch (error) {
    console.error("Error retrieving admin user IDs:", error);
    throw error;
  }
};

async function deleteUser(userName) {
  const params = {
    UserPoolId: USERPOOL_ID,
    Username: userName,
  };

  try {
    await cognito.adminDeleteUser(params).promise();
    console.log("User deleted successfully.");
  } catch (error) {
    console.error("Error deleting user:", error);
    throw error;
  }
}

const getNotVerifyUsers = async (query = {}) => {
  let allUsers = [];
  let paginationToken = null;

  try {
    do {
      const params = {
        UserPoolId: USERPOOL_ID,
        PaginationToken: paginationToken,
        Limit: 60,
      };

      const response = await cognito.listUsers(params).promise();

      const usersWithAttributes = await Promise.all(
        response.Users.map(async (user) => {
          const attributes = {};

          user.Attributes.forEach((attr) => {
            if (attr.Name === "email" || attr.Name === "custom:Verify") {
              attributes[attr.Name] = attr.Value;
            }
          });

          const userGroups = await cognito
            .adminListGroupsForUser({
              Username: user.Username,
              UserPoolId: USERPOOL_ID,
            })
            .promise();

          const isAdmin = userGroups.Groups.some(
            (group) => group.GroupName === "admin"
          );

          // Only return users who are not verified and not admins
          if (!isAdmin && attributes["custom:Verify"] !== "verified") {
            return {
              email: attributes.email,
              createdAt: user.UserCreateDate
                ? user.UserCreateDate.toISOString().split("T")[0]
                : null,
            };
          }

          return null;
        })
      );

      allUsers = allUsers.concat(usersWithAttributes.filter(Boolean));

      paginationToken = response.PaginationToken;
    } while (paginationToken);

    return allUsers;
  } catch (error) {
    console.error("Error retrieving users:", error);
    throw error;
  }
};

const getAllUserEmailsNotAdmin = async (query = {}) => {
  let allUserEmails = [];
  let paginationToken = null;

  try {
    do {
      const params = {
        UserPoolId: USERPOOL_ID,
        PaginationToken: paginationToken,
        Limit: 60, // Limit for each API call
      };

      const response = await cognito.listUsers(params).promise();

      const emailPromises = response.Users.map(async (user) => {
        const emailAttribute = user.Attributes.find(
          (attr) => attr.Name === "email"
        );

        if (emailAttribute) {
          const userGroups = await cognito
            .adminListGroupsForUser({
              Username: user.Username,
              UserPoolId: USERPOOL_ID,
            })
            .promise();

          const isAdmin = userGroups.Groups.some(
            (group) => group.GroupName === "admin"
          );

          if (!isAdmin) {
            return emailAttribute.Value;
          }
        }
        return null;
      });

      const emails = await Promise.all(emailPromises);
      allUserEmails = allUserEmails.concat(emails.filter(Boolean)); // Filter out null values

      paginationToken = response.PaginationToken;
    } while (paginationToken);

    return allUserEmails;
  } catch (error) {
    console.error("Error retrieving user emails:", error);
    throw error;
  }
};

module.exports = {
  getAllUsers,
  getNotVerifyUsers,
  getAllUserEmailsNotAdmin,
  getAllAdminIds,
  deleteUser,
};
