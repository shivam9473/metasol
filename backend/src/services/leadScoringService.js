/**
 * Lead scoring engine for inbound agency inquiries.
 * Scores leads from 0 to 100 to help the sales/engineering team prioritize high-impact clients.
 */

function calculateLeadScore(inquiry) {
  let score = 0;
  const factors = [];

  // 1. Stage weight (max 35)
  if (inquiry.stage === 'Ready to build') {
    score += 35;
    factors.push('Ready to build (+35)');
  } else if (inquiry.stage === 'Improving an existing system') {
    score += 25;
    factors.push('System upgrade (+25)');
  } else if (inquiry.stage === 'Exploring an idea') {
    score += 15;
    factors.push('Exploratory (+15)');
  }

  // 2. Problem complexity & agency fit (max 25)
  const problemScores = {
    'Too much manual work': 25,
    'Systems don\'t communicate': 25,
    'Need to build a product': 25,
    'Product needs more engagement': 20,
    'Data Analytics, Snowflake & Excel BI': 25,
    'IT Support & 24/7 Call Operations': 25,
  };
  const pScore = problemScores[inquiry.problem] || 15;
  score += pScore;
  factors.push(`Problem fit (${inquiry.problem || 'General'}) (+${pScore})`);

  // 3. Company signal (max 15)
  if (inquiry.company && inquiry.company.trim().length > 1) {
    score += 15;
    factors.push('Company provided (+15)');
  }

  // 4. Business email domain check (max 10)
  const email = (inquiry.email || '').toLowerCase();
  const freeEmailDomains = ['gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 'icloud.com'];
  const domain = email.split('@')[1];
  if (domain && !freeEmailDomains.includes(domain)) {
    score += 10;
    factors.push('Corporate business email domain (+10)');
  }

  // 5. Details depth (max 15)
  const detailsLength = (inquiry.details || '').trim().length;
  if (detailsLength > 120) {
    score += 15;
    factors.push('Detailed project specification (+15)');
  } else if (detailsLength > 40) {
    score += 10;
    factors.push('Clear problem description (+10)');
  } else if (detailsLength > 0) {
    score += 5;
    factors.push('Brief description (+5)');
  }

  // Categorize Priority
  let priority = 'LOW';
  if (score >= 70) priority = 'HIGH';
  else if (score >= 45) priority = 'MEDIUM';

  return {
    score: Math.min(100, score),
    priority,
    factors,
  };
}

module.exports = {
  calculateLeadScore,
};
