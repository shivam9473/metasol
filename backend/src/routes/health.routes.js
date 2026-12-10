const express = require('express');
const { healthCheck } = require('../db/database');
const config = require('../config');

const router = express.Router();

let requestCount = 0;
router.use((req, res, next) => {
  requestCount++;
  next();
});

// Comprehensive Health status
router.get('/', async (req, res) => {
  const dbHealth = await healthCheck();
  const memory = process.memoryUsage();
  const isHealthy = dbHealth.status === 'healthy';

  res.status(isHealthy ? 200 : 503).json({
    success: isHealthy,
    status: isHealthy ? 'UP' : 'DOWN',
    service: config.appName,
    version: config.appVersion,
    environment: config.nodeEnv,
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
    database: dbHealth,
    system: {
      nodeVersion: process.version,
      platform: process.platform,
      memoryUsageMb: {
        rss: Math.round(memory.rss / 1024 / 1024),
        heapUsed: Math.round(memory.heapUsed / 1024 / 1024),
        heapTotal: Math.round(memory.heapTotal / 1024 / 1024),
      },
    },
  });
});

// Kubernetes / Docker Liveness Probe
router.get('/liveness', (req, res) => {
  res.status(200).json({ status: 'alive' });
});

// Kubernetes / Docker Readiness Probe
router.get('/readiness', async (req, res) => {
  const dbHealth = await healthCheck();
  if (dbHealth.status === 'healthy') {
    return res.status(200).json({ status: 'ready', database: 'connected' });
  }
  return res.status(503).json({ status: 'not_ready', database: 'disconnected' });
});

module.exports = router;
