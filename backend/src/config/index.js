const path = require('node:path');
require('dotenv').config({ path: path.resolve(__dirname, '../../../.env') });

const nodeEnv = (process.env.NODE_ENV || 'development').toLowerCase();
const isProd = nodeEnv === 'production';
const isTest = nodeEnv === 'test';

const config = {
  // Server
  port: parseInt(process.env.PORT || '5000', 10),
  nodeEnv,
  isProd,
  isTest,
  appName: process.env.APP_NAME || 'Metasol AI Automation Engine',
  appVersion: process.env.APP_VERSION || '1.0.0',

  // Security & Authentication (Configurable via ENV)
  adminApiKey: process.env.ADMIN_API_KEY || (isProd ? '' : 'metasol-dev-admin-key'),
  adminEmail: (process.env.ADMIN_EMAIL || 'admin@mettasolenergy.com').toLowerCase(),
  adminInitialPassword: process.env.ADMIN_INITIAL_PASSWORD || (isProd ? '' : 'admin123'),
  jwtSecret: process.env.JWT_SECRET || (isProd ? '' : 'metasol-dev-jwt-secret-do-not-use-in-production-min32chars'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '24h',

  // Database (Dual Support: PostgreSQL or Native SQLite)
  databaseUrl: process.env.DATABASE_URL || '',
  dbPath: process.env.DB_PATH || path.resolve(__dirname, '../../data/metasol.db'),

  // Redis & Caching
  redisUrl: process.env.REDIS_URL || '',

  // CORS (Domain allowlist support)
  corsOrigin: process.env.CORS_ORIGIN || (isProd ? 'https://mettasolenergy.com' : '*'),

  // Rate Limiting
  rateLimitWindowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000', 10), // 15 mins
  rateLimitMax: parseInt(process.env.RATE_LIMIT_MAX || '100', 10),
  inquiryRateLimitMax: parseInt(process.env.INQUIRY_RATE_LIMIT_MAX || '10', 10),

  // External AI Providers (Optional - Dynamic Heuristic engine always active)
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  geminiModel: process.env.GEMINI_MODEL || 'gemini-1.5-flash',
  openaiApiKey: process.env.OPENAI_API_KEY || '',
  openaiModel: process.env.OPENAI_MODEL || 'gpt-4o-mini',

  // Alerts & Notifications
  notificationEmail: process.env.NOTIFICATION_EMAIL || 'contact@mettasolenergy.com',
  notificationWebhookUrl: process.env.NOTIFICATION_WEBHOOK_URL || '',
  resendApiKey: process.env.RESEND_API_KEY || '',
};

/**
 * Validates critical production invariants at startup.
 * Throws fatal error preventing startup with insecure defaults.
 */
function validateProductionConfig() {
  if (!isProd) return;

  const errors = [];

  if (!config.jwtSecret || config.jwtSecret.length < 32 || config.jwtSecret.includes('metasol-dev')) {
    errors.push('FATAL: JWT_SECRET must be set to a secure, random string (min 32 characters) in production.');
  }

  if (!config.adminApiKey || config.adminApiKey.includes('metasol-dev')) {
    errors.push('FATAL: ADMIN_API_KEY must be explicitly set and cannot use development defaults in production.');
  }

  if (errors.length > 0) {
    console.error('\n================ PRODUCTION CONFIGURATION ERROR ================');
    errors.forEach(err => console.error(err));
    console.error('================================================================\n');
    throw new Error('Production environment validation failed.');
  }
}

module.exports = {
  ...config,
  validateProductionConfig,
};
