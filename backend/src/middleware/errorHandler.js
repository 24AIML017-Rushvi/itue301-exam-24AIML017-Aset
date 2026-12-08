import AppError from '../utils/AppError.js';

/**
 * Handles requests to undefined API routes with a 404 JSON response.
 */
export function notFoundHandler(req, _res, next) {
  next(new AppError(`Route ${req.method} ${req.originalUrl} not found.`, 404));
}

/**
 * Centralized Express error-handling middleware returning consistent JSON errors.
 */
export function errorHandler(err, _req, res, _next) {
  // Handle malformed JSON request bodies
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      error: 'Bad Request',
      message: 'Malformed JSON payload.',
    });
  }

  // Handle Mongoose validation errors
  if (err.name === 'ValidationError') {
    const details = Object.values(err.errors || {}).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    return res.status(400).json({
      error: 'ValidationError',
      message: details[0]?.message || 'Validation failed.',
      details,
    });
  }

  // Handle invalid Mongoose ObjectId cast errors
  if (err.name === 'CastError') {
    return res.status(400).json({
      error: 'Bad Request',
      message: `Invalid identifier format for '${err.path}'.`,
    });
  }

  // Handle MongoDB duplicate key errors
  if (err.code === 11000) {
    const duplicateField = Object.keys(err.keyPattern || err.keyValue || {})[0] || 'field';
    return res.status(409).json({
      error: 'Conflict',
      message: `A record with this ${duplicateField} already exists.`,
    });
  }

  const statusCode = err.statusCode || err.status || 500;
  const isServerError = statusCode >= 500;

  if (isServerError) {
    console.error('[Unhandled Error]', err);
  }

  const payload = {
    error: isServerError ? 'Internal Server Error' : err.name || 'Error',
    message: isServerError
      ? err.message || 'An unexpected server error occurred.'
      : err.message,
  };

  if (err.details) {
    payload.details = err.details;
  }

  return res.status(statusCode).json(payload);
}
