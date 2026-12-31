import { logger } from '../config/logger.js';
import { env } from '../config/env.js';

export function notFoundHandler(req, res) {
  res.status(404).json({
    error: `Route not found: ${req.method} ${req.originalUrl}`
  });
}

export function errorHandler(err, req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let details = err.details;

  // Mongoose duplicate key error
  if (err.code === 11000) {
    statusCode = 409;
    const fields = Object.keys(err.keyPattern || {});
    message = fields.length
      ? `A record with that ${fields.join(', ')} already exists.`
      : 'Duplicate resource conflict.';
  }

  // Mongoose invalid ObjectId
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid identifier for ${err.path || 'resource'}.`;
  }

  // Multer file size limit
  if (err.code === 'LIMIT_FILE_SIZE') {
    statusCode = 413;
    message = `Uploaded file exceeds the ${env.maxUploadSizeMb} MB limit.`;
  }

  if (statusCode >= 500) {
    logger.error('Unhandled request error', {
      method: req.method,
      path: req.originalUrl,
      error: err.message,
      stack: err.stack
    });
    if (env.isProduction) {
      message = 'Internal server error';
      details = undefined;
    }
  } else {
    logger.warn('Operational error', {
      method: req.method,
      path: req.originalUrl,
      statusCode,
      message
    });
  }

  res.status(statusCode).json({
    error: message,
    ...(details ? { details } : {})
  });
}
