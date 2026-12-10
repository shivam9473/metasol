const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db/database');
const { requireAdminAuth } = require('../middleware/auth');
const config = require('../config');

const router = express.Router();

function parseLimit(raw, fallback = 50) {
  const n = parseInt(raw, 10);
  if (Number.isNaN(n) || n < 1) return fallback;
  return Math.min(n, 200);
}

// POST /api/v1/admin/login
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, error: 'Email and password required.' });
    }

    const user = await db.get('SELECT * FROM admin_users WHERE email = $1', [email.trim().toLowerCase()]);
    if (!user) {
      return res.status(401).json({ success: false, error: 'Invalid credentials.' });
    }

    const isValid = bcrypt.compareSync(password, user.password_hash);
    if (!isValid) {
      return res.status(401).json({ success: false, error: 'Invalid credentials.' });
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      config.jwtSecret,
      { expiresIn: config.jwtExpiresIn }
    );

    return res.json({
      success: true,
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/admin/stats
router.get('/stats', requireAdminAuth, async (req, res, next) => {
  try {
    const totalRow = await db.get('SELECT COUNT(*) as count FROM inquiries');
    const newRow = await db.get("SELECT COUNT(*) as count FROM inquiries WHERE status = 'NEW'");
    const avgRow = await db.get('SELECT AVG(lead_score) as avg FROM inquiries');

    const totalInquiries = parseInt(totalRow?.count || '0', 10);
    const newInquiries = parseInt(newRow?.count || '0', 10);
    const avgScore = Math.round(parseFloat(avgRow?.avg || '0'));

    const problemBreakdown = await db.all(`
      SELECT problem, COUNT(*) as count FROM inquiries GROUP BY problem
    `);

    const stageBreakdown = await db.all(`
      SELECT stage, COUNT(*) as count FROM inquiries GROUP BY stage
    `);

    const statusBreakdown = await db.all(`
      SELECT status, COUNT(*) as count FROM inquiries GROUP BY status
    `);

    const consultRow = await db.get('SELECT COUNT(*) as count FROM consultation_requests');
    const subRow = await db.get('SELECT COUNT(*) as count FROM newsletter_subscribers WHERE is_active = 1');
    const workflowRow = await db.get('SELECT COUNT(*) as count FROM workflow_audits');

    return res.json({
      success: true,
      data: {
        totalInquiries,
        newInquiries,
        avgLeadScore: avgScore,
        totalConsultations: parseInt(consultRow?.count || '0', 10),
        totalSubscribers: parseInt(subRow?.count || '0', 10),
        totalWorkflowsRun: parseInt(workflowRow?.count || '0', 10),
        breakdown: {
          byProblem: problemBreakdown,
          byStage: stageBreakdown,
          byStatus: statusBreakdown,
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/admin/users (Admin list without exposing password hashes)
router.get('/users', requireAdminAuth, async (req, res, next) => {
  try {
    const users = await db.all(
      'SELECT id, email, role, created_at FROM admin_users ORDER BY created_at DESC'
    );
    return res.json({ success: true, data: users });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/admin/consultations
router.get('/consultations', requireAdminAuth, async (req, res, next) => {
  try {
    const limit = parseLimit(req.query.limit, 50);
    const offset = Math.max(0, parseInt(req.query.offset || '0', 10) || 0);
    const rows = await db.all(
      'SELECT id, client_name, email, company_name, domain, pain_points, budget, created_at FROM consultation_requests ORDER BY created_at DESC LIMIT $1 OFFSET $2',
      [limit, offset]
    );
    return res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/admin/subscribers
router.get('/subscribers', requireAdminAuth, async (req, res, next) => {
  try {
    const limit = parseLimit(req.query.limit, 50);
    const offset = Math.max(0, parseInt(req.query.offset || '0', 10) || 0);
    const rows = await db.all(
      'SELECT id, email, is_active, created_at FROM newsletter_subscribers ORDER BY created_at DESC LIMIT $1 OFFSET $2',
      [limit, offset]
    );
    return res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/admin/workflows
router.get('/workflows', requireAdminAuth, async (req, res, next) => {
  try {
    const limit = parseLimit(req.query.limit, 50);
    const offset = Math.max(0, parseInt(req.query.offset || '0', 10) || 0);
    const rows = await db.all(
      'SELECT id, workflow_name, status, execution_time_ms, created_at FROM workflow_audits ORDER BY created_at DESC LIMIT $1 OFFSET $2',
      [limit, offset]
    );
    return res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/admin/overview (Aggregated SuperAdmin snapshot)
router.get('/overview', requireAdminAuth, async (req, res, next) => {
  try {
    const [
      inquiries,
      consultations,
      subscribers,
      workflows,
      adminUsers,
      totalInq,
      newInq,
      consultCount,
      subCount,
      workflowCount,
    ] = await Promise.all([
      db.all('SELECT * FROM inquiries ORDER BY created_at DESC LIMIT 50'),
      db.all('SELECT id, client_name, email, company_name, domain, pain_points, budget, created_at FROM consultation_requests ORDER BY created_at DESC LIMIT 25'),
      db.all('SELECT id, email, is_active, created_at FROM newsletter_subscribers ORDER BY created_at DESC LIMIT 25'),
      db.all('SELECT id, workflow_name, status, execution_time_ms, created_at FROM workflow_audits ORDER BY created_at DESC LIMIT 25'),
      db.all('SELECT id, email, role, created_at FROM admin_users ORDER BY created_at DESC'),
      db.get('SELECT COUNT(*) as count FROM inquiries'),
      db.get("SELECT COUNT(*) as count FROM inquiries WHERE status = 'NEW'"),
      db.get('SELECT COUNT(*) as count FROM consultation_requests'),
      db.get('SELECT COUNT(*) as count FROM newsletter_subscribers WHERE is_active = 1'),
      db.get('SELECT COUNT(*) as count FROM workflow_audits'),
    ]);

    return res.json({
      success: true,
      data: {
        counts: {
          inquiries: parseInt(totalInq?.count || '0', 10),
          newInquiries: parseInt(newInq?.count || '0', 10),
          consultations: parseInt(consultCount?.count || '0', 10),
          subscribers: parseInt(subCount?.count || '0', 10),
          workflows: parseInt(workflowCount?.count || '0', 10),
          adminUsers: adminUsers.length,
        },
        inquiries,
        consultations,
        subscribers,
        workflows,
        adminUsers,
      },
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
