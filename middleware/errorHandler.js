import { ApiError } from '../utils/apiResponse.js';

export function notFound(req, res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  let statusCode = error.statusCode || 500;
  let message = error.message || 'Internal server error';
  let details = error.details || [];

  if (error.name === 'ValidationError') {
    statusCode = 400;
    message = 'Validation failed';
    details = Object.values(error.errors).map(({ path, message: errorMessage }) => ({
      field: path,
      message: errorMessage
    }));
  } else if (error.name === 'CastError') {
    statusCode = 400;
    message = 'Invalid resource identifier';
  } else if (error.code === 11000) {
    statusCode = 409;
    message = 'A record with this value already exists';
    details = Object.keys(error.keyPattern || {}).map((field) => ({ field }));
  } else if (error.code === 'LIMIT_FILE_SIZE') {
    statusCode = 413;
    message = 'Image must be 5 MB or smaller';
  }

  if (statusCode >= 500) console.error(error);
  res.status(statusCode).json({ success: false, message, errors: details });
}
