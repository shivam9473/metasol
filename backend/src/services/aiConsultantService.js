const config = require('../config');

/**
 * AI Consultant Service implementing TechKilla's S-K-I-L-A Methodology
 * (Scope -> Knit -> Implement -> Launch -> Accelerate)
 */

async function generateProjectScope({
  clientName = 'Client',
  email = '',
  companyName = 'Business',
  domain = 'Technology',
  problem = 'Too much manual work',
  stage = 'Ready to build',
  details = '',
  budget = 'flexible',
}) {
  // If OpenAI API Key is provided, we can optionally use LLM
  if (config.openaiApiKey) {
    try {
      return await generateViaOpenAI({ clientName, email, companyName, domain, problem, stage, details, budget });
    } catch (err) {
      console.warn(`[AI Consultant] OpenAI call failed, falling back to rule-based engine: ${err.message}`);
    }
  }

  // Built-in intelligent deterministic analysis engine (Production-grade fallback)
  return generateDeterministicScope({ clientName, email, companyName, domain, problem, stage, details, budget });
}

function generateDeterministicScope({ clientName, email, companyName, domain, problem, stage, details, budget }) {
  let architecture = 'Autonomous AI Agent System with Event-Driven Workflows';
  let stack = ['Node.js / Express', 'FastAPI', 'PostgreSQL', 'Redis Queue', 'Docker', 'OpenAI/Gemini API'];
  let estimatedWeeks = 6;
  let savingsHours = 120;
  let roi = '350% within 6 months';

  if (problem === 'Systems don\'t communicate') {
    architecture = 'Unified Data Integration Mesh & Real-time Webhook Pipeline';
    stack = ['Node.js ETL Engine', 'Redis Pub/Sub', 'PostgreSQL', 'Custom API Gateway', 'n8n/Temporal Workflows'];
    estimatedWeeks = 5;
    savingsHours = 160;
  } else if (problem === 'Need to build a product') {
    architecture = 'Modern Cloud-Native Full-Stack Architecture with Embedded AI Engine';
    stack = ['React / Next.js', 'Node.js Core API', 'TailwindCSS', 'PostgreSQL', 'LangGraph Agents', 'AWS / DigitalOcean'];
    estimatedWeeks = 8;
    savingsHours = 200;
  } else if (problem === 'Product needs more engagement') {
    architecture = 'Gamification Engine & Interactive Real-Time Experience Layer';
    stack = ['React / WebGL Canvas', 'WebSockets', 'Redis Leaderboard', 'Node.js Microservices', 'TailwindCSS'];
    estimatedWeeks = 6;
    savingsHours = 80;
  } else if (problem === 'Data Analytics, Snowflake & Excel BI') {
    architecture = 'Snowflake Cloud Warehouse, SQL Modeling & Automated Excel / BI Pipeline';
    stack = ['Snowflake', 'dbt / SQL', 'Excel Power Query & VBA', 'Python ETL', 'Power BI / Looker', 'Airflow / n8n'];
    estimatedWeeks = 5;
    savingsHours = 140;
    roi = '400% reporting speed gain';
  } else if (problem === 'IT Support & 24/7 Call Operations') {
    architecture = 'Omnichannel Call Support Desk, L1–L3 IT Helpdesk & Automated SLA Routing';
    stack = ['Cloud PBX / VoIP', 'ITSM Ticketing & SLA Engine', 'CRM Sync API', 'Monitoring Alerts', 'Runbook Automation'];
    estimatedWeeks = 3;
    savingsHours = 180;
    roi = '65% faster first-response SLA';
  }

  const skilaRoadmap = [
    {
      step: 'S',
      title: 'Scope',
      duration: 'Week 1',
      description: `Deep-dive analysis of ${companyName}'s current operational bottlenecks in ${domain}. Detailed systems mapping, security compliance audit, and target state specification.`,
      deliverables: ['System Architecture Diagram', 'Data Schema Specification', 'Risk & Feasibility Assessment'],
    },
    {
      step: 'K',
      title: 'Knit',
      duration: 'Weeks 2-3',
      description: 'Connect disparate data silos and third-party tools into a cohesive event-driven communication layer with guaranteed delivery.',
      deliverables: ['Secure API Connectors', 'Webhook Ingestion Pipelines', 'Unified Staging Environment'],
    },
    {
      step: 'I',
      title: 'Implement',
      duration: `Weeks 4-${estimatedWeeks - 2}`,
      description: 'Build modular, testable AI agents and software components directly tailored to solve the specified friction.',
      deliverables: ['Custom AI Agents / Core Logic', 'Interactive Dashboards', 'End-to-End Automated Test Suite'],
    },
    {
      step: 'L',
      title: 'Launch',
      duration: `Week ${estimatedWeeks - 1}`,
      description: 'Production rollout with zero-downtime deployment, automated error tracking, telemetry, and team onboarding.',
      deliverables: ['Production Release', 'Operator Runbook', 'Telemetry & Health Dashboard'],
    },
    {
      step: 'A',
      title: 'Accelerate',
      duration: `Week ${estimatedWeeks}+`,
      description: 'Continuous performance telemetry, feedback loops, model prompt tuning, and scalable infrastructure expansion.',
      deliverables: ['Monthly Performance Reports', 'Automated Agent Fine-tuning', 'Continuous Optimization'],
    },
  ];

  return {
    clientName,
    email,
    companyName,
    domain,
    problem,
    stage,
    summary: `Tailored automated strategy for ${companyName} to eliminate "${problem}" in ${domain} operations.`,
    recommendedArchitecture: architecture,
    recommendedTechStack: stack,
    skilaRoadmap,
    estimatedWeeks,
    projectedHourSavingsPerMonth: savingsHours,
    projectedRoi: roi,
    generatedAt: new Date().toISOString(),
  };
}

async function generateViaOpenAI(params) {
  const prompt = `
You are the Chief AI Solutions Architect at TechKilla (an AI automation agency).
Create a professional project scoping roadmap using the TechKilla SKILA methodology (Scope, Knit, Implement, Launch, Accelerate).
Client: ${params.clientName} from ${params.companyName} (${params.domain})
Problem: ${params.problem}
Stage: ${params.stage}
Details: ${params.details}
Return pure JSON with keys: summary, recommendedArchitecture, recommendedTechStack (array), skilaRoadmap (array of {step, title, duration, description, deliverables}), estimatedWeeks, projectedHourSavingsPerMonth.
`;

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.openaiApiKey}`,
    },
    body: JSON.stringify({
      model: config.openaiModel,
      messages: [{ role: 'user', content: prompt }],
      response_format: { type: 'json_object' },
    }),
  });

  if (!response.ok) {
    throw new Error(`OpenAI HTTP Error: ${response.status}`);
  }

  const data = await response.json();
  const parsed = JSON.parse(data.choices[0].message.content);
  return {
    ...params,
    ...parsed,
    generatedAt: new Date().toISOString(),
  };
}

module.exports = {
  generateProjectScope,
};
