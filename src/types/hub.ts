export type PageId =
  | 'executive-dashboard'
  | 'client-requirement-analyser'
  | 'service-portfolio-intelligence'
  | 'workforce-skill-gap-analysis'
  | 'reskilling-planner'
  | 'ai-delivery-optimisation'
  | 'financial-profitability-simulator'
  | 'risk-governance-centre'
  | 'ai-strategic-advisor'
  | 'business-process-analysis'
  | 'performance-evaluation'
  | 'evidence-centre'
  | 'project-information';

export type ClaimTag = 'VERIFIED' | 'ASSUMED' | 'PROPOSED' | 'PENDING' | 'SYNTHETIC';

export type AiRequirementLevel =
  | 'Standard Copilot'
  | 'RAG & Enterprise Agents'
  | 'Autonomous AI Platform';

export type SkillKey =
  | 'genai'
  | 'cloudAIOps'
  | 'dataLineage'
  | 'qaValidation'
  | 'outcomeDelivery';

export interface NavItem {
  id: PageId;
  label: string;
  shortLabel: string;
  section: 'Executive & Strategy' | 'Workforce & Delivery' | 'Governance & Prototype';
  description: string;
}

export interface AnnualFinancialRecord {
  fiscalYear: 'FY2023' | 'FY2024' | 'FY2025';
  revenueM: number;
  operatingIncomeM: number;
  operatingMarginPct: number;
  headcount?: number;
  evidenceRef: string;
  claimTag: ClaimTag;
  note: string;
}

export interface ProjectConfiguration {
  id: string;
  name: string;
  clientSector:
    | 'Financial Services'
    | 'Healthcare & Life Sciences'
    | 'Retail & Consumer'
    | 'Enterprise SaaS & Tech';
  briefText: string;
  budgetM: number;
  targetTimelineMonths: number;
  pricingExpectation: 'Fixed Outcome' | 'AI-Accelerated T&M' | 'Managed Platform';
  aiRequirementLevel: AiRequirementLevel;
  requiredTechnicalSkills: string[];
  savedAt: string;
}

export interface EmployeeRecord {
  id: string;
  anonymisedId: string;
  role: string;
  practice:
    | 'Engineering'
    | 'DevOps / SRE'
    | 'Data & Analytics'
    | 'Quality Assurance'
    | 'Delivery Leadership';
  availabilityPct: number;
  skills: Record<SkillKey, number>;
  primaryTech: string[];
  origin: 'Synthetic Sample' | 'Uploaded CSV/Excel';
}

export interface PersonalisedRecommendation {
  id: string;
  anonymisedId: string;
  role: string;
  practice: string;
  availabilityPct: number;
  skillKey: SkillKey;
  targetSkillDomain: string;
  currentScore: number;
  requiredScore: number;
  gapScore: number;
  recommendedCourse: string;
  estimatedHours: number;
  priority: 'Critical' | 'High' | 'Moderate';
  rationale: string;
}

export interface ServiceLine {
  id: string;
  name: string;
  category:
    | 'Traditional Engineering'
    | 'AI-Native & GenAI'
    | 'Cloud & Platform'
    | 'Data & Advisory';
  currentSharePct: number;
  targetSharePct: number;
  demandTrend: 'Rising' | 'Accelerating' | 'Transitioning' | 'Maturing';
  marginProfile: 'High' | 'Medium-High' | 'Compressed';
  aiDisruptionExposure: 'High' | 'Medium' | 'Low';
  strategicAction: string;
  claimTag: ClaimTag;
}

export interface SkillDomain {
  id: string;
  skillKey?: SkillKey;
  domain: string;
  roleGroup: string;
  currentReadinessPct: number;
  targetReadinessPct: number;
  headcountSharePct: number;
  priority: 'Critical' | 'High' | 'Moderate';
  emergingCapabilities: string[];
  bottleneckNote: string;
  claimTag: ClaimTag;
}

export interface ReskillingCohort {
  id: string;
  trackName: string;
  sourceRole: string;
  targetRole: string;
  headcount: number;
  hoursPerEngineer: number;
  durationWeeks: number;
  readinessLiftPct: number;
  status: 'Active' | 'Planned' | 'Completed';
}

export interface DeliveryStage {
  id: string;
  stage: string;
  traditionalEffortHours: number;
  aiAssistedHours: number;
  humanGate: string;
  qualityRisk: string;
  recommendedTools: string;
}

export interface GovernanceItem {
  id: string;
  ref: string;
  category: 'Data Boundary' | 'Operational Risk' | 'Commercial Pricing' | 'Epistemic Rigor';
  title: string;
  description: string;
  controlMeasure: string;
  owner: string;
  status: 'Active Control' | 'Pending Mentor Input' | 'Prototype Scope';
  claimTag: ClaimTag;
}

export interface ProcessStep {
  id: string;
  stepNumber: number;
  owner: string;
  asIsActivity: string;
  bottleneck: string;
  toBeActivity: string;
  humanControl: string;
  evidenceRef: string;
  claimTag: ClaimTag;
}

export interface EvaluationMetric {
  id: string;
  criterion: string;
  source: 'Mentor E02' | 'Team Measurement Plan (Doc 01)';
  baselineNote: string;
  prototypeTarget: string;
  currentRating: number;
  maxScale: number;
  unit: string;
  claimTag: ClaimTag;
}

export interface EvidenceRecord {
  ref: string;
  title: string;
  sourceType: 'Primary Mentor Email' | 'SEC Form 10-K' | 'Investor Release' | 'WIP Working Record';
  date: string;
  summary: string;
  boundaryNote: string;
  status: 'VERIFIED' | 'PARTIAL / PENDING';
}

export interface MentorRequestItem {
  ref: string;
  gapArea: string;
  whyItMatters: string;
  questionAsked: string;
  mentorResponse: string;
  whatChanged: string;
  evidenceRef: string;
  status: 'PARTIAL / PENDING' | 'LOGGED';
}

export interface TeamTaskItem {
  sno: number;
  documentGroup:
    | 'Document 01 · Business Diagnosis'
    | 'Document 02 · Solution & Method'
    | 'Document 03 · Mentor Consultation';
  task: string;
  owner: string;
  status: 'Complete' | 'In progress' | 'Blocked';
  notes: string;
}

export interface RiskItem {
  id: string;
  ref: string;
  title: string;
  category: 'Data Boundary' | 'Operational Risk' | 'Commercial Pricing' | 'Epistemic Rigor' | 'Workforce';
  likelihood: 1 | 2 | 3 | 4 | 5;
  impact: 1 | 2 | 3 | 4 | 5;
  owner: string;
  mitigationPlan: string;
  mitigationStatus: 'Open' | 'Mitigated' | 'Escalated';
  claimTag: ClaimTag;
  evidenceRef: string;
}

export interface HumanApprovalGate {
  id: string;
  roleTitle: string;
  stageRef: string;
  checklistSummary: string;
  reviewerName: string;
  decisionNotes: string;
  status: 'Pending Review' | 'Approved' | 'Revision Requested';
  updatedAt: string;
}

export interface ExtendedEvidenceEntry {
  id: string;
  ref: string;
  title: string;
  category: 'VERIFIED' | 'ASSUMED' | 'PROPOSED' | 'PENDING';
  sourceOrigin: string;
  summary: string;
  appliesToModule: string;
  boundaryNote: string;
}
