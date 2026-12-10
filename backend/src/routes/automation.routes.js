const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../db/database');
const { simulateDocumentTriage, generateSmartAutoReply } = require('../services/workflowAutomationService');

const router = express.Router();

// GET /api/v1/automation/templates
router.get('/templates', (req, res) => {
  res.json({
    success: true,
    templates: [
      {
        id: 'agent-triage',
        name: 'Autonomous Document & Ticket Triage',
        category: 'AI & Automation',
        description: 'Analyzes incoming tickets, contracts, and messages; identifies urgency, sentiment, key entities, and routes accordingly.',
        typicalRoi: '70% reduction in first-response latency',
      },
      {
        id: 'smart-responder',
        name: 'Contextual AI Draft Responder',
        category: 'AI Assistants',
        description: 'Synthesizes enterprise-contextual replies ready for human-in-the-loop approval.',
        typicalRoi: 'Saves 3 hours per customer support rep daily',
      },
      {
        id: 'webhook-pipeline',
        name: 'Unified Data Sync & Event Mesh',
        category: 'Workflow Automation',
        description: 'Bidirectional sync across CRM, ERP, and databases with automated conflict resolution.',
        typicalRoi: 'Eliminates 100% of copy-paste manual data entry errors',
      },
      {
        id: 'gamification-engine',
        name: 'Engagement & Retention Mechanics',
        category: 'Gaming & Interactive',
        description: 'Dynamic leaderboards, interactive streaks, and reward feedback loops for user engagement.',
        typicalRoi: '40% increase in daily active user retention',
      },
    ],
  });
});

// POST /api/v1/automation/simulate
router.post('/simulate', async (req, res, next) => {
  const start = Date.now();
  try {
    const { workflowType = 'document_triage', payload = {} } = req.body;
    let result = null;

    if (workflowType === 'document_triage') {
      result = simulateDocumentTriage(payload.text || 'Need help with urgent database migration sync error.');
    } else if (workflowType === 'inquiry_auto_responder') {
      result = generateSmartAutoReply(payload);
    } else {
      return res.status(400).json({
        success: false,
        error: `Unknown workflowType: "${workflowType}". Allowed: "document_triage", "inquiry_auto_responder"`,
      });
    }

    const duration = Date.now() - start;

    await db.run(`
      INSERT INTO workflow_audits (
        id, workflow_name, status, input_data, output_data, execution_time_ms, created_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7)
    `, [
      uuidv4(),
      workflowType,
      'SUCCESS',
      JSON.stringify(payload),
      JSON.stringify(result),
      duration,
      new Date().toISOString()
    ]);

    return res.json({
      success: true,
      workflowType,
      executionTimeMs: duration,
      result,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
