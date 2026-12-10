/**
 * Interactive Workflow Automation Engine for TechKilla Demos and Processing
 */

function simulateDocumentTriage(text) {
  const normalized = (text || '').toLowerCase();
  
  // Categorize intent
  let category = 'General Inquiry';
  let priority = 'Normal';
  
  if (normalized.includes('urgent') || normalized.includes('down') || normalized.includes('crash') || normalized.includes('broken')) {
    priority = 'Urgent';
    category = 'System Incident';
  } else if (normalized.includes('pricing') || normalized.includes('budget') || normalized.includes('cost') || normalized.includes('quote')) {
    category = 'Commercial / Proposal Request';
    priority = 'High';
  } else if (normalized.includes('integrate') || normalized.includes('api') || normalized.includes('database') || normalized.includes('automate')) {
    category = 'Technical Architecture';
    priority = 'High';
  }

  // Extract key terms
  const words = normalized.replace(/[^a-zA-Z0-9\s]/g, '').split(/\s+/).filter(w => w.length > 4);
  const keywords = Array.from(new Set(words)).slice(0, 6);

  return {
    category,
    priority,
    sentiment: priority === 'Urgent' ? 'Negative / Distressed' : 'Neutral / Inquisitive',
    detectedKeywords: keywords,
    recommendedNextStep: priority === 'Urgent' ? 'Immediate On-call Routing' : 'Schedule Discovery Consultation Call',
    confidenceScore: 0.94,
  };
}

function generateSmartAutoReply(inquiry) {
  const name = inquiry.name || 'there';
  const problem = inquiry.problem || 'your operational challenges';
  const stage = inquiry.stage || 'your current stage';

  return {
    subject: `TechKilla Architecture Assessment - Follow-up for ${inquiry.company || name}`,
    draftBody: `Hi ${name},\n\nThank you for reaching out to TechKilla. We've reviewed your inquiry regarding "${problem}" (${stage}).\n\nOur team specializes in removing operational friction through custom AI agents, automated workflows, and robust software systems.\n\nWe have prepared an initial scoping framework for your review. Would you be open to a 20-minute architecture discovery call this week?\n\nBest regards,\nTechKilla Solutions Engineering\nhttps://techkilla.com`,
    estimatedHumanReviewTimeSeconds: 15,
  };
}

module.exports = {
  simulateDocumentTriage,
  generateSmartAutoReply,
};
