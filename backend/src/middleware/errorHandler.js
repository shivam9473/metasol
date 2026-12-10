const { logEvent } = require('../utils/logger');

function errorHandler(err, req, res, next) {
  const statusCode = err.statusCode || 500;
  const message = err.message || 'Internal Server Error';
  const requestId = req.id || 'N/A';

  logEvent({
    level: statusCode >= 500 ? 'ERROR' : 'WARNING',
    traceId: requestId,
    step: 'error_handler',
    meta: {
      status: statusCode,
      code: err.code || 'SERVER_ERROR',
      path: req.originalUrl,
    },
    message,
  });

  if (err.stack && process.env.NODE_ENV !== 'production') {
    console.error(err.stack);
  }

  res.status(statusCode).json({
    success: false,
    error: message,
    code: err.code || 'SERVER_ERROR',
    requestId,
    ...(process.env.NODE_ENV !== 'production' && { stack: err.stack }),
  });
}

function notFoundHandler(req, res, next) {
  res.status(404).json({
    success: false,
    error: `Endpoint not found: ${req.method} ${req.originalUrl}`,
    code: 'ROUTE_NOT_FOUND',
  });
}

module.exports = {
  errorHandler,
  notFoundHandler,
};
