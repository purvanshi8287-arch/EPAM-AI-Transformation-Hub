import type { CfoProjectInputs, CfoProjectMetrics } from './cfoFinancialModel';
import type { ComputedWorkforceReadiness } from './projectHubModel';
import type {
  PersonalisedRecommendation,
  ProjectConfiguration,
  ServiceLine,
} from '../types/hub';
import type { RequirementAnalysisResult } from './analyserEngine';
import type { ReskillingSummary } from './reskillingModel';

export interface StructuredRecommendation {
  headline: string;
  topic: string;
  businessIssue: string;
  analysis: string;
  proposedAction: string;
  financialImplications: string;
  assumptions: string;
  risks: string;
  humanApprovalRequirements: string;
  evidenceCitations: string[];
}

export interface AdvisorMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  structured?: StructuredRecommendation;
  mode: 'gemini' | 'rules';
  timestamp: string;
  isSummary?: boolean;
}

export interface AdvisorContextSnapshot {
  epamVerifiedBaseline: {
    fy2023: string;
    fy2024: string;
    fy2025: string;
    headcount: string;
    evidenceNote: string;
  };
  project: {
    name: string;
    clientSector: string;
    budgetM: number;
    targetTimelineMonths: number;
    pricingExpectation: string;
    aiRequirementLevel: string;
    requiredTechnicalSkills: string[];
    recommendedDeliveryModel: string;
    ambiguityAndRiskFlags: string[];
  };
  portfolio: Array<{
    name: string;
    currentSharePct: number;
    targetSharePct: number;
    allocatedBudgetM: number;
    marginProfile: string;
  }>;
  workforce: {
    samplePoolCount: number;
    overallReadinessScorePct: number;
    targetReadinessScorePct: number;
    readinessGapPp: number;
    averageAvailabilityPct: number;
    availableFteEquivalent: number;
    criticalGapDomains: number;
    topTrainingRecommendations: Array<{
      anonymisedId: string;
      role: string;
      targetSkillDomain: string;
      gapScore: number;
      priority: string;
      recommendedCourse: string;
    }>;
    reskillingEngineersTargeted: number;
    reskillingTrainingHours: number;
  };
  financials: {
    projectRevenue: number | null;
    traditionalCost: number | null;
    aiAssistedCost: number | null;
    potentialSavings: number | null;
    traditionalMarginPct: number | null;
    aiAssistedMarginPct: number | null;
    marginImprovementPp: number | null;
    roiPct: number | null;
    paybackMonths: number | null;
    breakEvenHoursReductionPct: number | null;
  };
  governanceControls: string[];
}

export const SUGGESTED_ADVISOR_QUESTIONS: Array<{ topic: string; prompt: string }> = [
  {
    topic: 'AI Adoption & Service Transformation',
    prompt:
      'How should we sequence AI adoption and shift service mix for this project without disrupting core delivery stability?',
  },
  {
    topic: 'Reskilling & Workforce Readiness',
    prompt:
      'Which reskilling actions should we prioritize given our current workforce readiness score and critical skill gaps?',
  },
  {
    topic: 'Delivery Efficiency & Governance',
    prompt:
      'Where can AI improve delivery efficiency in our SDLC while enforcing human-in-the-loop QA and security gates?',
  },
  {
    topic: 'Pricing, Cost Reduction & Profitability',
    prompt:
      'How do our simulated cost savings, break-even hour reduction, and pricing model protect profitability against margin pressure?',
  },
];

function stripEmails(text: string): string {
  return text.replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[REDACTED-ID]');
}

export function buildAdvisorContextSnapshot(params: {
  activeProject: ProjectConfiguration;
  analysisResult: RequirementAnalysisResult;
  portfolioAllocation: Array<
    ServiceLine & { projectRecommendedSharePct: number; allocatedBudgetM: number }
  >;
  employeeCount: number;
  computedReadiness: ComputedWorkforceReadiness;
  personalisedRecommendations: PersonalisedRecommendation[];
  reskillingSummary: ReskillingSummary;
  cfoInputs: CfoProjectInputs;
  cfoMetrics: CfoProjectMetrics;
}): AdvisorContextSnapshot {
  const {
    activeProject,
    analysisResult,
    portfolioAllocation,
    employeeCount,
    computedReadiness,
    personalisedRecommendations,
    reskillingSummary,
    cfoInputs,
    cfoMetrics,
  } = params;

  return {
    epamVerifiedBaseline: {
      fy2023: 'Revenue $4,690.5M, Operating Income $501.2M (10.7% margin)',
      fy2024: 'Revenue $4,727.9M, Operating Income $544.6M (11.5% margin)',
      fy2025: 'Revenue $5,457.1M, Operating Income $520.0M (9.5% margin)',
      headcount: '~62,850 global employees at FY2025 year-end (E04)',
      evidenceNote:
        'Public SEC Form 10-K (E03) and E04 establish corporate context only; no causal AI bottleneck link or internal EPAM client data is assumed.',
    },
    project: {
      name: stripEmails(activeProject.name),
      clientSector: activeProject.clientSector,
      budgetM: activeProject.budgetM,
      targetTimelineMonths: activeProject.targetTimelineMonths,
      pricingExpectation: activeProject.pricingExpectation,
      aiRequirementLevel: activeProject.aiRequirementLevel,
      requiredTechnicalSkills: activeProject.requiredTechnicalSkills.slice(0, 12),
      recommendedDeliveryModel: analysisResult.recommendedDeliveryModel,
      ambiguityAndRiskFlags: analysisResult.ambiguityAndRiskFlags,
    },
    portfolio: portfolioAllocation.map((p) => ({
      name: p.name,
      currentSharePct: p.currentSharePct,
      targetSharePct: p.targetSharePct,
      allocatedBudgetM: p.allocatedBudgetM,
      marginProfile: p.marginProfile,
    })),
    workforce: {
      samplePoolCount: employeeCount,
      overallReadinessScorePct: computedReadiness.overallReadinessScorePct,
      targetReadinessScorePct: computedReadiness.targetReadinessScorePct,
      readinessGapPp: computedReadiness.readinessGapPp,
      averageAvailabilityPct: computedReadiness.averageAvailabilityPct,
      availableFteEquivalent: computedReadiness.availableFteEquivalent,
      criticalGapDomains: computedReadiness.criticalGapDomains,
      topTrainingRecommendations: personalisedRecommendations.slice(0, 4).map((r) => ({
        anonymisedId: stripEmails(r.anonymisedId),
        role: r.role,
        targetSkillDomain: r.targetSkillDomain,
        gapScore: r.gapScore,
        priority: r.priority,
        recommendedCourse: r.recommendedCourse,
      })),
      reskillingEngineersTargeted: reskillingSummary.totalEngineersTargeted,
      reskillingTrainingHours: reskillingSummary.totalTrainingHours,
    },
    financials: {
      projectRevenue: cfoInputs.projectRevenue,
      traditionalCost: cfoMetrics.traditionalCost,
      aiAssistedCost: cfoMetrics.aiAssistedCost,
      potentialSavings: cfoMetrics.potentialSavings,
      traditionalMarginPct: cfoMetrics.traditionalMarginPct,
      aiAssistedMarginPct: cfoMetrics.aiAssistedMarginPct,
      marginImprovementPp: cfoMetrics.marginImprovementPp,
      roiPct: cfoMetrics.roiPct,
      paybackMonths: cfoMetrics.paybackMonths,
      breakEvenHoursReductionPct: cfoMetrics.breakEvenHoursReductionPct,
    },
    governanceControls: [
      'G01/E02: Strictly non-confidential data only; zero PII or proprietary EPAM records.',
      'G02/Doc 01: No causal attribution on FY2025 9.5% margin compression.',
      'G03/Doc 02: Mandatory human sign-off (Account, Architect, Resource, Commercial Leads).',
    ],
  };
}

function fmtUsd(v: number | null): string {
  if (v === null || !Number.isFinite(v)) return 'N/A';
  return `$${v.toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
}

function fmtPct(v: number | null): string {
  if (v === null || !Number.isFinite(v)) return 'N/A';
  return `${v.toFixed(2)}%`;
}

export function buildRulesBasedStructuredAdvice(
  prompt: string,
  focusArea: string,
  ctx: AdvisorContextSnapshot,
  isSummary = false
): StructuredRecommendation {
  const lower = prompt.toLowerCase();
  const fin = ctx.financials;
  const wf = ctx.workforce;
  const proj = ctx.project;

  const savingsStr = fmtUsd(fin.potentialSavings);
  const tradMarginStr = fmtPct(fin.traditionalMarginPct);
  const aiMarginStr = fmtPct(fin.aiAssistedMarginPct);
  const marginLiftStr =
    fin.marginImprovementPp !== null ? `+${fin.marginImprovementPp.toFixed(2)} pp` : 'N/A';
  const roiStr = fmtPct(fin.roiPct);
  const breakEvenStr = fmtPct(fin.breakEvenHoursReductionPct);

  if (isSummary || lower.includes('summary')) {
    return {
      headline: `[Rules-Based Demo] Executive Project Summary: ${proj.name}`,
      topic: 'Project Summary',
      businessIssue: `Delivering "${proj.name}" (${proj.clientSector}, $${proj.budgetM.toFixed(1)}M, ${proj.targetTimelineMonths} mo) at "${proj.aiRequirementLevel}" complexity while protecting profitability against EPAM's verified FY2025 9.5% margin context (E03).`,
      analysis: `Active pool readiness stands at ${wf.overallReadinessScorePct}% vs. ${wf.targetReadinessScorePct}% target (-${wf.readinessGapPp} pp gap across ${wf.samplePoolCount} anonymised records; ${wf.criticalGapDomains} critical domains). Simulated CFO model shows traditional cost ${fmtUsd(fin.traditionalCost)} vs. AI-assisted cost ${fmtUsd(fin.aiAssistedCost)} (${savingsStr} savings; ${breakEvenStr} break-even cut).`,
      proposedAction: `Adopt "${proj.recommendedDeliveryModel}" using ${proj.pricingExpectation} pricing, enroll critical gap profiles (${wf.topTrainingRecommendations.slice(0, 2).map((t) => t.anonymisedId).join(', ') || 'bench cohort'}) into targeted reskilling, and enforce milestone human gates.`,
      financialImplications: `Synthetic model projects margin moving from ${tradMarginStr} to ${aiMarginStr} (${marginLiftStr}), ROI of ${roiStr}, and payback of ${fin.paybackMonths !== null ? `${fin.paybackMonths.toFixed(2)} months` : 'N/A'}. These are illustrative simulations, not actual EPAM corporate results.`,
      assumptions: `Assumes target hour reduction is achieved without quality rework, AI/training investment remains within ${fmtUsd(fin.aiAssistedCost)} cost envelope, and ${wf.averageAvailabilityPct}% pool availability holds.`,
      risks: proj.ambiguityAndRiskFlags[0] ?? 'Unverified AI velocity gains could erode margins if fixed-price commitments precede readiness verification.',
      humanApprovalRequirements:
        'Requires joint sign-off from Delivery Lead (scope boundaries), Lead Architect (data privacy/RAG guardrails), Resource Manager (reskilling seats), and Commercial Lead (rate card approval).',
      evidenceCitations: ['E03 (10-K)', 'E04 (Headcount)', 'G01–G03', 'Synthetic Project & CFO Model'],
    };
  }

  if (
    lower.includes('reskill') ||
    lower.includes('skill') ||
    lower.includes('workforce') ||
    lower.includes('training')
  ) {
    const topRec = wf.topTrainingRecommendations[0];
    return {
      headline: `[Rules-Based Demo] Workforce Reskilling & Readiness Plan`,
      topic: 'Reskilling',
      businessIssue: `Sample workforce readiness (${wf.overallReadinessScorePct}%) trails "${proj.name}" project target (${wf.targetReadinessScorePct}%) by ${wf.readinessGapPp} pp, with ${wf.criticalGapDomains} critical capability bottlenecks.`,
      analysis: `EPAM's verified FY2025 workforce (~62,850, E04) requires continuous upskilling per mentor guidance (E02). In the current pool (${wf.availableFteEquivalent} available FTE), ${topRec ? `${topRec.anonymisedId} (${topRec.role}) shows a -${topRec.gapScore.toFixed(1)} pt gap in ${topRec.targetSkillDomain}` : 'applied GenAI & QA validation show the steepest deficits'}.`,
      proposedAction: `Prioritize cohort enrollment in "${topRec?.recommendedCourse ?? 'Applied LLM Architecture, RAG & Guardrails Lab'}" alongside the ${wf.reskillingEngineersTargeted.toLocaleString('en-US')}-seat macro reskilling plan (${(wf.reskillingTrainingHours / 1000).toFixed(1)}k modeled hours).`,
      financialImplications: `Upfront training and AI enablement spend reduces near-term margin unless offset by delivery productivity; current CFO model assumes ${savingsStr} net project savings and ${roiStr} ROI once trained staff deploy.`,
      assumptions: `Assumes ${wf.averageAvailabilityPct}% available capacity can complete training prior to peak sprint execution without degrading billable utilization.`,
      risks: 'Delaying training risks senior engineer bottlenecks, AI output rework, and missed SLA milestones within the ' + proj.targetTimelineMonths + '-month window.',
      humanApprovalRequirements:
        'Resource Manager must confirm bench/project release windows; Practice Lead approves technical assessment pass criteria.',
      evidenceCitations: ['E04 (62,850 Headcount)', 'E02 (Mentor)', 'Synthetic Skill Pool'],
    };
  }

  if (
    lower.includes('pric') ||
    lower.includes('margin') ||
    lower.includes('profit') ||
    lower.includes('cost') ||
    lower.includes('roi') ||
    lower.includes('saving')
  ) {
    return {
      headline: `[Rules-Based Demo] Pricing, Cost Reduction & Margin Protection`,
      topic: 'Pricing & Profitability',
      businessIssue: `Client expectations for AI-accelerated pricing threaten legacy T&M realization while EPAM's verified FY2025 operating margin sits at 9.5% vs. 11.5% in FY2024 (E03).`,
      analysis: `In the active CFO simulation (revenue ${fmtUsd(fin.projectRevenue)}), traditional cost is ${fmtUsd(fin.traditionalCost)} (${tradMarginStr} margin) vs. AI-assisted cost ${fmtUsd(fin.aiAssistedCost)} (${aiMarginStr} margin). Break-even requires at least ${breakEvenStr} hour reduction to cover AI licensing and training.`,
      proposedAction: `Structure "${proj.name}" under "${proj.pricingExpectation}" with milestone-gated outcome tiers and shift service mix toward higher-margin AI-Native & Cloud Modernization lines.`,
      financialImplications: `Simulated net savings of ${savingsStr} lift project margin by ${marginLiftStr} (ROI ${roiStr}). Note: simulated project figures are illustrative models, never actual EPAM financial guidance.`,
      assumptions: 'Assumes AI efficiency gains materialize as net billable capacity or lower delivery hours without unpriced scope expansion.',
      risks: 'Commitments to aggressive client discounts before validating actual AI hour reduction below the ' + breakEvenStr + ' break-even threshold will compress margins.',
      humanApprovalRequirements:
        'Commercial Lead and Finance Controller must approve pricing structure, discount floors, and change-request triggers.',
      evidenceCitations: ['E03 (FY23–FY25 10-K)', 'Synthetic CFO Model', 'G02'],
    };
  }

  if (lower.includes('delivery') || lower.includes('sdlc') || lower.includes('efficiency') || lower.includes('qa')) {
    return {
      headline: `[Rules-Based Demo] AI-Assisted Delivery Efficiency & SDLC Gates`,
      topic: 'Delivery Efficiency',
      businessIssue: `Accelerating "${proj.name}" across a ${proj.targetTimelineMonths}-month timeline risks downstream QA rework if AI-generated code or scoping artefacts bypass structured review.`,
      analysis: `Client Requirement Analyser recommends "${proj.recommendedDeliveryModel}" while flagging ${proj.ambiguityAndRiskFlags.length} delivery/scope risks (${proj.ambiguityAndRiskFlags[0] ?? 'standard verification required'}).`,
      proposedAction: `Embed AI assistance in requirement structuring, boilerplate refactoring, and automated regression generation while mandating deterministic CI gates and human peer review before merge.`,
      financialImplications: `Maintaining disciplined QA gates preserves the modeled ${savingsStr} cost reduction and prevents rework erosion that would push AI-assisted cost back above ${fmtUsd(fin.traditionalCost)}.`,
      assumptions: 'Assumes non-confidential sandbox data boundaries (G01) and verified test harnesses are established in Sprint 0.',
      risks: 'Over-reliance on unreviewed AI tests can mask edge-case defects and introduce security/compliance vulnerabilities.',
      humanApprovalRequirements:
        'Lead Architect and QA Lead sign off on security threat models, sandbox rules, and release readiness criteria.',
      evidenceCitations: ['E01/E02 (Mentor)', 'G01 & G03', 'Doc 02 Delivery Flow'],
    };
  }

  return {
    headline: `[Rules-Based Demo] AI Transformation & Service Mix Advisory (${focusArea})`,
    topic: focusArea,
    businessIssue: `Adapting "${proj.name}" ($${proj.budgetM.toFixed(1)}M, ${proj.aiRequirementLevel}) to AI-driven client expectations while protecting competitiveness and margin resilience.`,
    analysis: `Verified EPAM context shows FY2025 revenue expansion to $5,457.1M (+15.4% YoY) alongside 9.5% operating margin (E03). Current portfolio & workforce diagnostics show ${wf.overallReadinessScorePct}% pool readiness and ${savingsStr} modeled CFO project savings (${marginLiftStr} margin delta).`,
    proposedAction: `Align Service Portfolio weights with "${proj.recommendedDeliveryModel}", close the ${wf.readinessGapPp} pp workforce skill gap via targeted reskilling cohorts, and monitor break-even hours reduction (${breakEvenStr}).`,
    financialImplications: `Illustrative CFO model indicates ${aiMarginStr} AI-assisted margin vs. ${tradMarginStr} traditional margin with ${roiStr} ROI (synthetic academic estimate only).`,
    assumptions: 'Assumes clean non-PII data inputs (E02), stable hourly labour cost baselines, and milestone-gated client sign-off.',
    risks: proj.ambiguityAndRiskFlags.join(' ') || 'Scope ambiguity or unverified internal effort estimates could reduce realized savings.',
    humanApprovalRequirements:
      'Mandatory human-in-the-loop sign-off across Account/Delivery Lead, Lead Architect, Resource Manager, and Commercial Lead.',
    evidenceCitations: ['E01–E04', 'G01–G04', 'Connected Hub Model'],
  };
}
