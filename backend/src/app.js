const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const fs = require('node:fs');
const path = require('node:path');
const config = require('./config');
const requestLogger = require('./middleware/requestLogger');
const { apiLimiter } = require('./middleware/rateLimiter');
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler');

// Route imports
const healthRoutes = require('./routes/health.routes');
const inquiryRoutes = require('./routes/inquiry.routes');
const consultationRoutes = require('./routes/consultation.routes');
const automationRoutes = require('./routes/automation.routes');
const newsletterRoutes = require('./routes/newsletter.routes');
const adminRoutes = require('./routes/admin.routes');

const app = express();

// Security Headers
app.use(
  helmet({
    contentSecurityPolicy: false, // Allows flexible static asset loading for landing page
    crossOriginEmbedderPolicy: false,
  })
);

// CORS
app.use(
  cors({
    origin: config.corsOrigin === '*' ? true : config.corsOrigin.split(','),
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Api-Key', 'X-Request-Id'],
  })
);

// Request parsing
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));

// Request Tracing & Structured Logging
app.use(requestLogger);

// Global Rate Limiting for API routes
app.use('/api', apiLimiter);

// API Documentation / Info index
app.get('/api', (req, res) => {
  res.json({
    name: 'TechKilla AI Automation Agency Backend API',
    version: '1.0.0',
    documentation: '/api/v1/health',
    endpoints: {
      health: 'GET /api/v1/health',
      inquiries: 'POST /api/v1/inquiries',
      aiConsultantScope: 'POST /api/v1/consultation/scope',
      automationSimulate: 'POST /api/v1/automation/simulate',
      newsletter: 'POST /api/v1/newsletter/subscribe',
      adminLogin: 'POST /api/v1/admin/login',
      adminStats: 'GET /api/v1/admin/stats',
    },
  });
});

// Mount Routes
app.use('/api/v1/health', healthRoutes);
app.use('/api/v1/inquiries', inquiryRoutes);
app.use('/api/v1/consultation', consultationRoutes);
app.use('/api/v1/automation', automationRoutes);
app.use('/api/v1/newsletter', newsletterRoutes);
app.use('/api/v1/admin', adminRoutes);

// Serve Landing Page, Service Pages & Assets safely (works locally and inside Docker)
const indexCandidates = [
  path.resolve(__dirname, '../public/index.html'),
  path.resolve(__dirname, '../../index.html'),
];
const landingPagePath = indexCandidates.find((p) => fs.existsSync(p)) || indexCandidates[1];

const servicePageCandidates = [
  path.resolve(__dirname, '../public/service.html'),
  path.resolve(__dirname, '../../service.html'),
];
const servicePagePath = servicePageCandidates.find((p) => fs.existsSync(p)) || servicePageCandidates[1];

const assetsCandidates = [
  path.resolve(__dirname, '../public/assets'),
  path.resolve(__dirname, '../../assets'),
];
const assetsPath = assetsCandidates.find((p) => fs.existsSync(p)) || assetsCandidates[1];

app.use('/assets', express.static(assetsPath, { maxAge: '7d' }));

app.get(['/', '/index.html'], (req, res) => {
  res.sendFile(landingPagePath);
});

app.get(['/service', '/service.html'], (req, res) => {
  res.sendFile(servicePagePath);
});

const VALID_SERVICE_SLUGS = new Set([
  'ai-automation',
  'gaming-interactive',
  'data-analytics',
  'it-call-support',
]);

app.get('/services/:slug', (req, res, next) => {
  if (!VALID_SERVICE_SLUGS.has(req.params.slug)) {
    return next();
  }
  return res.sendFile(servicePagePath);
});

// Explicitly protect backend files, sensitive configs, and data directories
app.use(['/backend', '/data', '/tests', '/node_modules', '/package.json', '/package-lock.json'], (req, res) => {
  res.status(403).json({
    success: false,
    error: 'Access forbidden.',
    code: 'FORBIDDEN',
  });
});

// 404 & Error Handling
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
