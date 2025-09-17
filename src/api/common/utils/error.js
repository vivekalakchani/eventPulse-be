const {
  InvalidTokenError,
  UnauthorizedError,
  InsufficientScopeError,
} = require("express-oauth2-jwt-bearer");

const errorHandler = (error, request, response, next) => {
  const status = 500;
  const message = "Internal Server Error";

  response.status(status).json({ message });

  if (error instanceof InsufficientScopeError) {
    const message = "Permission denied";

    response.status(error.status).json({ message });

    return;
  }

  if (error instanceof InvalidTokenError) {
    const message = "Bad credentials";

    response.status(error.status).json({ message });

    return;
  }

  if (error instanceof UnauthorizedError) {
    const message = "Requires authentication";

    response.status(error.status).json({ message });

    return;
  }
};

module.exports = {
  errorHandler,
};
