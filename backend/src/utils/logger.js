const config = require('../config');

function isJsonLoggingEnabled() {
  return (process.env.LOG_FORMAT || '').toLowerCase() === 'json';
}

function logEvent({ level = 'INFO', message, traceId = '', step = '', latencyMs = 0, meta = {} }) {
  const normalizedLevel = String(level).toUpperCase();
  const timestamp = new Date().toISOString();

  if (isJsonLoggingEnabled()) {
    const payload = {
      timestamp,
      service: process.env.SERVICE_NAME || 'techkilla-api',
      level: normalizedLevel,
      trace_id: traceId,
      step,
      latency_ms: latencyMs,
      env: config.nodeEnv,
      ...meta,
      message,
    };
    const line = JSON.stringify(payload);
    if (normalizedLevel === 'ERROR' || normalizedLevel === 'CRITICAL') {
      console.error(line);
    } else if (normalizedLevel === 'WARNING') {
      console.warn(line);
    } else {
      console.log(line);
    }
    return;
  }

  const reqTag = traceId ? ` [ReqID: ${traceId}]` : '';
  const latencyTag = latencyMs ? ` (${latencyMs}ms)` : '';
  const textLine = `[${timestamp}] [${normalizedLevel}] ${message}${latencyTag}${reqTag}`;
  if (normalizedLevel === 'ERROR' || normalizedLevel === 'CRITICAL') {
    console.error(textLine);
  } else if (normalizedLevel === 'WARNING') {
    console.warn(textLine);
  } else {
    console.log(textLine);
  }
}

module.exports = {
  isJsonLoggingEnabled,
  logEvent,
};
