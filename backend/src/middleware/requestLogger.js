const { v4: uuidv4 } = require('uuid');
const { logEvent } = require('../utils/logger');

function requestLogger(req, res, next) {
  const requestId = req.headers['x-request-id'] || uuidv4();
  req.id = requestId;
  res.setHeader('X-Request-Id', requestId);

  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    const level = res.statusCode >= 500 ? 'ERROR' : res.statusCode >= 400 ? 'WARNING' : 'INFO';
    logEvent({
      level,
      traceId: requestId,
      step: 'http_request',
      latencyMs: duration,
      meta: {
        method: req.method,
        path: req.originalUrl,
        status: res.statusCode,
      },
      message: `[${req.method}] ${req.originalUrl} -> ${res.statusCode}`,
    });
  });

  next();
}

module.exports = requestLogger;
