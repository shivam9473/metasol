const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../db/database');
const { inquiryLimiter } = require('../middleware/rateLimiter');
const { requireAdminAuth } = require('../middleware/auth');
const { calculateLeadScore } = require('../services/leadScoringService');
const { notifyNewInquiry } = require('../services/notificationService');

const router = express.Router();

// POST /api/v1/inquiries (Public landing page contact form)
router.post('/', inquiryLimiter, async (req, res, next) => {
  try {
    const { name, email, company, stage, problem, details } = req.body;

    // Validation
    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      return res.status(400).json({ success: false, error: 'Full name is required.' });
    }
    if (!email || typeof email !== 'string' || !email.includes('@')) {
      return res.status(400).json({ success: false, error: 'A valid email address is required.' });
    }

    const inquiryId = uuidv4();
    const now = new Date().toISOString();
    const cleanInquiry = {
      id: inquiryId,
      name: name.trim(),
      email: email.trim().toLowerCase(),
      company: (company || '').trim(),
      stage: (stage || 'Exploring an idea').trim(),
      problem: (problem || 'General Consultation').trim(),
      details: (details || '').trim(),
    };

    // Calculate lead score & factor breakdown
    const leadAnalysis = calculateLeadScore(cleanInquiry);

    // Get client IP
    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1';

    await db.run(`
      INSERT INTO inquiries (
        id, name, email, company, stage, problem, details,
        status, lead_score, notes, ip_address, created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
    `, [
      cleanInquiry.id,
      cleanInquiry.name,
      cleanInquiry.email,
      cleanInquiry.company,
      cleanInquiry.stage,
      cleanInquiry.problem,
      cleanInquiry.details,
      'NEW',
      leadAnalysis.score,
      `Priority: ${leadAnalysis.priority}. Factors: ${leadAnalysis.factors.join(', ')}`,
      ip.toString(),
      now,
      now
    ]);

    // Asynchronously dispatch notification
    notifyNewInquiry(cleanInquiry, leadAnalysis).catch(err => {
      console.error('[Inquiry Route] Notification error:', err.message);
    });

    return res.status(201).json({
      success: true,
      message: 'Thank you. Your message has been received and our engineering team will follow up within 24 hours.',
      inquiryId: cleanInquiry.id,
      priority: leadAnalysis.priority,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/inquiries (Admin listing with filters & pagination)
router.get('/', requireAdminAuth, async (req, res, next) => {
  try {
    const { status, problem, stage, search, limit = 50, offset = 0 } = req.query;

    let query = 'SELECT * FROM inquiries WHERE 1=1';
    const params = [];
    let pIdx = 1;

    if (status) {
      query += ` AND status = $${pIdx++}`;
      params.push(status);
    }
    if (problem) {
      query += ` AND problem = $${pIdx++}`;
      params.push(problem);
    }
    if (stage) {
      query += ` AND stage = $${pIdx++}`;
      params.push(stage);
    }
    if (search) {
      query += ` AND (name LIKE $${pIdx} OR email LIKE $${pIdx} OR company LIKE $${pIdx})`;
      params.push(`%${search}%`);
      pIdx++;
    }

    query += ` ORDER BY created_at DESC LIMIT $${pIdx++} OFFSET $${pIdx++}`;
    params.push(parseInt(limit, 10), parseInt(offset, 10));

    const rows = await db.all(query, params);
    const countRow = await db.get('SELECT COUNT(*) as count FROM inquiries');
    const totalCount = parseInt(countRow?.count || '0', 10);

    return res.json({
      success: true,
      data: rows,
      meta: {
        total: totalCount,
        limit: parseInt(limit, 10),
        offset: parseInt(offset, 10),
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/inquiries/:id (Admin get single inquiry)
router.get('/:id', requireAdminAuth, async (req, res, next) => {
  try {
    const inquiry = await db.get('SELECT * FROM inquiries WHERE id = $1', [req.params.id]);
    if (!inquiry) {
      return res.status(404).json({ success: false, error: 'Inquiry not found.' });
    }
    return res.json({ success: true, data: inquiry });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/inquiries/:id (Admin update status or notes)
router.patch('/:id', requireAdminAuth, async (req, res, next) => {
  try {
    const { status, notes } = req.body;
    const existing = await db.get('SELECT id FROM inquiries WHERE id = $1', [req.params.id]);
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Inquiry not found.' });
    }

    const updates = [];
    const params = [];
    let pIdx = 1;

    if (status) {
      updates.push(`status = $${pIdx++}`);
      params.push(status);
    }
    if (notes !== undefined) {
      updates.push(`notes = $${pIdx++}`);
      params.push(notes);
    }

    if (updates.length === 0) {
      return res.status(400).json({ success: false, error: 'No fields provided to update.' });
    }

    updates.push(`updated_at = $${pIdx++}`);
    params.push(new Date().toISOString());
    params.push(req.params.id);

    await db.run(`UPDATE inquiries SET ${updates.join(', ')} WHERE id = $${pIdx}`, params);

    const updated = await db.get('SELECT * FROM inquiries WHERE id = $1', [req.params.id]);
    return res.json({ success: true, message: 'Inquiry updated successfully', data: updated });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/v1/inquiries/:id (Admin delete inquiry)
router.delete('/:id', requireAdminAuth, async (req, res, next) => {
  try {
    const existing = await db.get('SELECT id FROM inquiries WHERE id = $1', [req.params.id]);
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Inquiry not found.' });
    }

    await db.run('DELETE FROM inquiries WHERE id = $1', [req.params.id]);
    return res.json({ success: true, message: 'Inquiry deleted successfully' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
