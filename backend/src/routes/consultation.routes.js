const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../db/database');
const { generateProjectScope } = require('../services/aiConsultantService');
const { notifyNewConsultation } = require('../services/notificationService');

const router = express.Router();

// POST /api/v1/consultation/scope (AI Project Scoper & Estimator)
router.post('/scope', async (req, res, next) => {
  try {
    const { clientName, email, companyName, domain, problem, stage, details, budget } = req.body;

    if (!clientName || !email) {
      return res.status(400).json({ success: false, error: 'clientName and email are required.' });
    }

    const scopeResult = await generateProjectScope({
      clientName: clientName.trim(),
      email: email.trim().toLowerCase(),
      companyName: (companyName || 'Your Business').trim(),
      domain: (domain || 'General').trim(),
      problem: (problem || 'Too much manual work').trim(),
      stage: (stage || 'Ready to build').trim(),
      details: (details || '').trim(),
      budget: (budget || 'flexible').trim(),
    });

    const consultationId = uuidv4();
    const now = new Date().toISOString();

    await db.run(`
      INSERT INTO consultation_requests (
        id, client_name, email, company_name, domain, pain_points, budget, plan_json, created_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
    `, [
      consultationId,
      scopeResult.clientName || '',
      scopeResult.email || '',
      scopeResult.companyName || '',
      scopeResult.domain || '',
      scopeResult.problem || '',
      budget || 'flexible',
      JSON.stringify(scopeResult),
      now
    ]);

    notifyNewConsultation(scopeResult).catch(err => {
      console.error('[Consultation] Notification error:', err.message);
    });

    return res.status(201).json({
      success: true,
      consultationId,
      scope: scopeResult,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/consultation/:id
router.get('/:id', async (req, res, next) => {
  try {
    const record = await db.get('SELECT * FROM consultation_requests WHERE id = $1', [req.params.id]);
    if (!record) {
      return res.status(404).json({ success: false, error: 'Consultation request not found.' });
    }

    return res.json({
      success: true,
      data: {
        id: record.id,
        clientName: record.client_name,
        email: record.email,
        companyName: record.company_name,
        domain: record.domain,
        problem: record.pain_points,
        plan: JSON.parse(record.plan_json),
        createdAt: record.created_at,
      },
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
