const jwt = require('jsonwebtoken');
const config = require('../config');
const { db } = require('../db/database');

function requireAdminAuth(req, res, next) {
  // 1. Check API Key header
  const apiKey = req.headers['x-api-key'];
  if (apiKey && apiKey === config.adminApiKey) {
    req.adminUser = { id: 'api-key-admin', role: 'admin', authType: 'api-key' };
    return next();
  }

  // 2. Check Bearer Token
  const authHeader = req.headers['authorization'];
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split(' ')[1];
    try {
      const decoded = jwt.verify(token, config.jwtSecret);
      req.adminUser = decoded;
      return next();
    } catch (err) {
      return res.status(401).json({
        success: false,
        error: 'Invalid or expired token.',
        code: 'TOKEN_INVALID',
      });
    }
  }

  return res.status(401).json({
    success: false,
    error: 'Access denied. Valid x-api-key or Bearer token required.',
    code: 'UNAUTHORIZED',
  });
}

module.exports = {
  requireAdminAuth,
};
