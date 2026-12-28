import { STATUS_CODES } from 'node:http';
import { HttpError } from '../utils/HttpError.js';

// PostgreSQL error codes that are caused by the data the client sent
const DATABASE_ERRORS = {
  23505: { status: 409, message: 'A song with this title and artist already exists' },
  23503: { status: 400, message: 'The selected genre does not exist' },
};

// Centralized error handler. Express calls it when next(error) is called
// or when a route handler throws. It has 4 parameters, so Express knows it
// handles errors.
export function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  let status;
  let message;

  if (err instanceof HttpError) {
    // Errors we created on purpose (400, 404, 405, 502)
    status = err.status;
    message = err.message;
  } else if (DATABASE_ERRORS[err.code]) {
    // UNIQUE or FOREIGN KEY constraint: details only go to the terminal
    console.error(`[${req.id}] Database error ${err.code}:`, err.message, err.detail);
    ({ status, message } = DATABASE_ERRORS[err.code]);
  } else if (err.type === 'entity.parse.failed') {
    // Thrown by express.json() when the body is not valid JSON
    status = 400;
    message = 'Request body is not valid JSON';
  } else if (err.expose && err.status >= 400 && err.status < 500) {
    // Other client errors from Express, for example a body that is too large
    status = err.status;
    message = err.message;
  } else {
    // Unexpected error (a bug, the database is stopped, ...):
    // details only go to the terminal, never to the client
    console.error(`[${req.id}] Unexpected error:`, err);
    status = 500;
    message = 'Something went wrong on the server';
  }

  const body = {
    error: err.details ? 'Validation failed' : STATUS_CODES[status],
    message,
    requestId: req.id,
  };
  if (err.details) {
    body.details = err.details;
  }

  res.status(status).json(body);
}
