const { CognitoJwtVerifier } = require("aws-jwt-verify");
const dotenv = require("dotenv");
dotenv.config();

const USERPOOL_ID = process.env.USERPOOL_ID; // Your Cognito User Pool ID
const CLIENT_ID = process.env.CLIENT_ID; // Your Cognito App Client ID

const verifier = CognitoJwtVerifier.create({
  userPoolId: USERPOOL_ID,
  tokenUse: "id",
  clientId: CLIENT_ID,
});

const verifyToken = async (token) => {
  try {
    const payload = await verifier.verify(token);
    return payload;
  } catch (error) {
    console.error("Token verification error:", error.message);
    throw new Error("Invalid token");
  }
};

const authenticateAndAuthorizeMultipleRoles =
  (roles) => async (req, res, next) => {
    try {
      const token = await extractToken(req);

      if (!token) {
        console.log("No token provided");
        return res.sendStatus(401);
      }

      const payload = await verifyToken(token);
      const userRole = getUserRole(payload);

      if (roles.includes(userRole)) {
        req.user = { ...payload, role: userRole };
        next();
      } else {
        return res.sendStatus(403);
      }
    } catch (error) {
      console.error("Token verification error:", error.message);
      return res.sendStatus(403);
    }
  };

const getUserRole = (payload) => {
  return payload["cognito:groups"]
    ? payload["cognito:groups"][0]
    : payload.given_name;
};

const getUserIdFromToken = async (token) => {
  try {
    const decoded = await verifyToken(token);
    return decoded.preferred_username;
  } catch (error) {
    console.error("Error decoding token", error.message || error);
    throw new Error("Invalid token");
  }
};

const getUserDetailsFromToken = async (token) => {
  if (typeof token !== "string") {
    throw new Error("Token must be a string");
  }

  try {
    const decoded = await verifyToken(token);
    const { preferred_username, name, email, phone_number } = decoded;
    return { preferred_username, name, email, phone_number };
  } catch (error) {
    console.error("Error decoding token:", error.message || error);
    throw new Error("Invalid token or token has expired");
  }
};

const extractToken = (req) => {
  let token = extractTokenFromHeader(req);

  if (!token) {
    token = extractTokenFromCookie(req);
  }

  return token;
};

const extractTokenFromHeader = (req) => {
  const authHeader = req.headers["authorization"];
  return authHeader && authHeader.split(" ")[1];
};

const extractTokenFromCookie = (req) => {
  return req.cookies.token;
};

const checkCookieExpiration = async (req, res, next) => {
  const token = extractTokenFromHeader(req) || extractTokenFromCookie(req);

  if (!token) {
    return res.status(401).json({ error: "No token provided" });
  }

  try {
    const payload = await verifyToken(token);
    req.user = payload;
    return next();
  } catch (err) {
    if (err.name === "TokenExpiredError") {
      return handleTokenExpiration(req, res, next);
    }

    console.error("Token verification error:", err);
    return res
      .status(403)
      .json({ error: "Token is invalid or has been tampered with" });
  }
};

const handleTokenExpiration = async (req, res, next) => {
  const refreshToken = req.cookies.refreshToken;

  if (!refreshToken) {
    return res
      .status(401)
      .json({ error: "Refresh token is required to renew the session" });
  }

  try {
    const cognito = new CognitoIdentityServiceProvider();
    const params = {
      AuthFlow: "REFRESH_TOKEN_AUTH",
      ClientId: CLIENT_ID,
      AuthParameters: {
        REFRESH_TOKEN: refreshToken,
      },
    };

    const data = await cognito.initiateAuth(params);
    const newIdToken = data.AuthenticationResult.IdToken;

    res.cookie("token", newIdToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: 24 * 60 * 60 * 1000,
    });

    req.user = await verifier.verify(newIdToken);
    return next();
  } catch (refreshError) {
    console.error("Error refreshing token:", refreshError);
    return res.status(403).json({ error: "Unable to refresh token" });
  }
};

const isVerifyUser = async (req, res, next) => {
  try {
    const token = await extractToken(req);
    const isVerified = await verifyToken(token);

    if (
      isVerified["custom:Verify"] === "verified" ||
      isVerified["custom:Verify"] === "not_verify"
    ) {
      req.user = isVerified;
      return next();
    } else {
      console.error("User verification status is not 'verified'");
      return res.json({ error: "User is not verified" });
    }
  } catch (error) {
    console.error("Error verifying user:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

const getUserIdAndNameFromToken = async (token) => {
  try {
    const decoded = await verifyToken(token);

    const userId = decoded.preferred_username;

    const name = decoded.name;

    return { userId, name };
  } catch (error) {
    console.error("Error decoding token:", error.message || error);
    throw new Error("Invalid token or token has expired");
  }
};

module.exports = {
  authenticateAndAuthorizeMultipleRoles,
  getUserIdFromToken,
  extractToken,
  checkCookieExpiration,
  isVerifyUser,
  getUserDetailsFromToken,
  getUserIdAndNameFromToken,
};
