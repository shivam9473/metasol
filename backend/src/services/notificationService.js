const config = require('../config');

async function notifyNewInquiry(inquiry, leadAnalysis) {
  const payload = {
    event: 'inquiry.created',
    timestamp: new Date().toISOString(),
    inquiry: {
      id: inquiry.id,
      name: inquiry.name,
      email: inquiry.email,
      company: inquiry.company || 'N/A',
      stage: inquiry.stage,
      problem: inquiry.problem,
      details: inquiry.details || '',
      leadScore: leadAnalysis.score,
      priority: leadAnalysis.priority,
    },
  };

  console.log(`[Notification] Inbound Inquiry from "${inquiry.name}" (${inquiry.email}) | Priority: ${leadAnalysis.priority} (Score: ${leadAnalysis.score}/100)`);

  // Webhook dispatch if configured
  if (config.notificationWebhookUrl) {
    try {
      const response = await fetch(config.notificationWebhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      console.log(`[Notification] Webhook dispatched to ${config.notificationWebhookUrl} - Status: ${response.status}`);
    } catch (err) {
      console.error(`[Notification] Failed to dispatch webhook: ${err.message}`);
    }
  }
}

async function notifyNewConsultation(scopeResult) {
  console.log(`[Notification] AI Project Scope created for "${scopeResult.clientName}" (${scopeResult.email}) - Est: ${scopeResult.estimatedWeeks} weeks`);
}

module.exports = {
  notifyNewInquiry,
  notifyNewConsultation,
};
