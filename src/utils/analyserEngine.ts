import type { AiRequirementLevel } from '../types/hub';

export interface RequirementAnalysisInput {
  clientSector: 'Financial Services' | 'Healthcare & Life Sciences' | 'Retail & Consumer' | 'Enterprise SaaS & Tech';
  briefText: string;
  budgetM?: number;
  targetTimelineMonths: number;
  pricingExpectation: 'Fixed Outcome' | 'AI-Accelerated T&M' | 'Managed Platform';
  aiRequirementLevel?: AiRequirementLevel;
  requiredTechnicalSkills?: string[];
}

export interface RequirementAnalysisResult {
  recommendedServiceMix: {
    aiNativePct: number;
    cloudDevOpsPct: number;
    dataEngineeringPct: number;
    coreEngineeringPct: number;
  };
  detectedCapabilities: string[];
  requiredSkillTracks: string[];
  ambiguityAndRiskFlags: string[];
  humanReviewChecklist: string[];
  recommendedDeliveryModel: string;
  estimatedVelocityGainLabel: string;
}

const CAPABILITY_RULES: Array<{
  keywords: string[];
  capability: string;
  skillTrack: string;
  bucket: 'ai' | 'cloud' | 'data' | 'core';
}> = [
  {
    keywords: ['genai', 'llm', 'rag', 'agent', 'copilot', 'ai ', 'artificial intelligence', 'chatbot', 'automation'],
    capability: 'AI-Native Engineering & LLM Workflow Integration',
    skillTrack: 'Applied GenAI & Prompt/RAG Evaluation Engineering',
    bucket: 'ai',
  },
  {
    keywords: ['cloud', 'aws', 'azure', 'gcp', 'kubernetes', 'devops', 'sre', 'ci/cd', 'terraform', 'platform'],
    capability: 'Cloud Modernization & Automated DevOps/SRE',
    skillTrack: 'Cloud-Native Platform & AIOps Engineering',
    bucket: 'cloud',
  },
  {
    keywords: ['data', 'pipeline', 'lakehouse', 'analytics', 'snowflake', 'databricks', 'governance', 'etl'],
    capability: 'Enterprise Data Foundation & Governance',
    skillTrack: 'Modern Data Mesh & AI Data Readiness',
    bucket: 'data',
  },
  {
    keywords: ['legacy', 'moderniz', 'refactor', 'api', 'microservices', 'java', '.net', 'react', 'portal', 'app'],
    capability: 'Core Application Modernization & API Engineering',
    skillTrack: 'AI-Assisted Software Architecture & Refactoring',
    bucket: 'core',
  },
  {
    keywords: ['security', 'compliance', 'gdpr', 'hipaa', 'pci', 'privacy', 'audit', 'governance'],
    capability: 'Security-by-Design & AI Risk Controls',
    skillTrack: 'AI Governance, SecOps & Privacy Engineering',
    bucket: 'cloud',
  },
  {
    keywords: ['qa', 'test', 'quality', 'regression', 'latency', 'sla'],
    capability: 'Automated Quality Engineering & AI Output Validation',
    skillTrack: 'AI Test Automation & Human-in-the-Loop QA',
    bucket: 'core',
  },
];

export function analyzeClientBrief(input: RequirementAnalysisInput): RequirementAnalysisResult {
  const combinedText = `${input.briefText} ${(input.requiredTechnicalSkills ?? []).join(' ')}`.toLowerCase();
  const detectedCapabilities: string[] = [];
  const skillSet = new Set<string>();
  const scores = { ai: 15, cloud: 15, data: 15, core: 20 };

  if (input.aiRequirementLevel === 'Autonomous AI Platform') {
    scores.ai += 24;
    scores.data += 10;
  } else if (input.aiRequirementLevel === 'RAG & Enterprise Agents') {
    scores.ai += 14;
  }

  for (const rule of CAPABILITY_RULES) {
    if (rule.keywords.some((kw) => combinedText.includes(kw))) {
      detectedCapabilities.push(rule.capability);
      skillSet.add(rule.skillTrack);
      scores[rule.bucket] += 22;
    }
  }

  if (detectedCapabilities.length === 0) {
    detectedCapabilities.push('Core Software Engineering & Requirement Discovery');
    skillSet.add('AI-Assisted Software Architecture & Refactoring');
    scores.core += 30;
  }

  const total = scores.ai + scores.cloud + scores.data + scores.core;
  const aiNativePct = Math.round((scores.ai / total) * 100);
  const cloudDevOpsPct = Math.round((scores.cloud / total) * 100);
  const dataEngineeringPct = Math.round((scores.data / total) * 100);
  const coreEngineeringPct = Math.max(0, 100 - aiNativePct - cloudDevOpsPct - dataEngineeringPct);

  const ambiguityAndRiskFlags: string[] = [];
  if (input.briefText.trim().length < 80) {
    ambiguityAndRiskFlags.push(
      'Short brief length: acceptance criteria and integration boundaries require clarification before committing effort.'
    );
  }
  if (!/security|compliance|privacy|pii|gdpr|hipaa|soc2/i.test(combinedText)) {
    ambiguityAndRiskFlags.push(
      'Missing explicit data privacy / regulatory boundary requirements — escalate to Architecture & Security review.'
    );
  }
  if (input.targetTimelineMonths <= 4) {
    ambiguityAndRiskFlags.push(
      'Compressed delivery timeline (<= 4 months): high rework risk if skill availability is not pre-verified.'
    );
  }
  if (input.budgetM !== undefined && input.budgetM < 2 && input.aiRequirementLevel === 'Autonomous AI Platform') {
    ambiguityAndRiskFlags.push(
      'Budget-to-scope mismatch: Autonomous AI Platform delivery under $2.0M requires phased MVP scoping.'
    );
  }
  if (input.pricingExpectation === 'Fixed Outcome') {
    ambiguityAndRiskFlags.push(
      'Fixed-outcome commercial structure: uncertain AI model evaluation effort could erode delivery margin without phased milestones.'
    );
  }
  if (ambiguityAndRiskFlags.length === 0) {
    ambiguityAndRiskFlags.push(
      'Scope clarity is moderate; confirm client-side data access permissions and non-production test dataset readiness.'
    );
  }

  const humanReviewChecklist: string[] = [
    'Account & Delivery Lead: Validate measurable business outcome criteria with client sponsor.',
    'Lead Architect: Confirm non-confidential sandbox data access and AI security guardrails.',
    'Resource Manager: Match required AI/Cloud skill tracks against live bench & reskilling readiness.',
    'Commercial Lead: Stress-test margin buffer for QA, human-in-the-loop verification, and rework.',
  ];

  const recommendedDeliveryModel =
    input.pricingExpectation === 'Fixed Outcome'
      ? 'Phased Outcome Hybrid (Discovery Sprint + Milestone-Gated AI Delivery)'
      : input.pricingExpectation === 'Managed Platform'
        ? 'POD-Based Managed Engineering with Continuous AIOps SLA'
        : 'AI-Augmented Agile PODs with Transparent Velocity Benchmarking';

  const estimatedVelocityGainLabel =
    aiNativePct >= 30
      ? 'Target 18%–25% cycle-time reduction (ASSUMED team model; subject to project baseline)'
      : 'Target 10%–15% cycle-time reduction (ASSUMED team model; subject to project baseline)';

  return {
    recommendedServiceMix: {
      aiNativePct,
      cloudDevOpsPct,
      dataEngineeringPct,
      coreEngineeringPct,
    },
    detectedCapabilities,
    requiredSkillTracks: Array.from(skillSet),
    ambiguityAndRiskFlags,
    humanReviewChecklist,
    recommendedDeliveryModel,
    estimatedVelocityGainLabel,
  };
}
