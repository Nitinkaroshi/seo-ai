'use strict';

const logger = require('../utils/logger');

function notFound(req, res, _next) {
  res.status(404).json({ error: 'Not Found', path: req.path });
}

function errorHandler(err, req, res, _next) {
  const status = err.status || err.statusCode || 500;
  const payload = {
    error: err.code || err.name || 'Error',
    message: err.message || 'Unexpected error',
  };
  if (err.details) payload.details = err.details;

  if (status >= 500) {
    logger.error({ err: err.message, stack: err.stack, path: req.path }, 'request failed');
  } else {
    logger.warn({ err: err.message, path: req.path, status }, 'request rejected');
  }
  res.status(status).json(payload);
}

module.exports = { notFound, errorHandler };
