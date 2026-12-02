import type {
  EvaluationMetric,
  EvidenceRecord,
  HumanApprovalGate,
  PersonalisedRecommendation,
  ProjectConfiguration,
  RiskItem,
  ServiceLine,
  TeamTaskItem,
} from '../types/hub';
import type { RequirementAnalysisResult } from './analyserEngine';
import type { CfoProjectInputs, CfoProjectMetrics } from './cfoFinancialModel';
import type { ComputedWorkforceReadiness } from './projectHubModel';
import type { ReskillingSummary } from './reskillingModel';

export type RiskSeverityBand = 'Low' | 'Medium' | 'High' | 'Critical';

export function classifyRiskScore(likelihood: number, impact: number): {
  score: number;
  band: RiskSeverityBand;
} {
  const score = likelihood * impact;
  if (score >= 15) return { score, band: 'Critical' };
  if (score >= 10) return { score, band: 'High' };
  if (score >= 5) return { score, band: 'Medium' };
  return { score, band: 'Low' };
}

export function computeRiskMatrixSummary(
  risks: RiskItem[],
  activeFlags: string[] = []
): {
  totalRisks: number;
  criticalCount: number;
  highCount: number;
  openCount: number;
  mitigatedCount: number;
  averageRiskScore: number;
  activeProjectFlagCount: number;
} {
  let criticalCount = 0;
  let highCount = 0;
  let openCount = 0;
  let mitigatedCount = 0;
  let totalScore = 0;

  for (const r of risks) {
    const { score, band } = classifyRiskScore(r.likelihood, r.impact);
    totalScore += score;
    if (band === 'Critical') criticalCount += 1;
    if (band === 'High') highCount += 1;
    if (r.mitigationStatus === 'Mitigated') {
      mitigatedCount += 1;
    } else {
      openCount += 1;
    }
  }

  return {
    totalRisks: risks.length,
    criticalCount,
    highCount,
    openCount,
    mitigatedCount,
    averageRiskScore: risks.length > 0 ? Number((totalScore / risks.length).toFixed(1)) : 0,
    activeProjectFlagCount: activeFlags.length,
  };
}

export function computeApprovalGateSummary(gates: HumanApprovalGate[]): {
  totalGates: number;
  approvedCount: number;
  revisionCount: number;
  pendingCount: number;
  readyForCommitment: boolean;
} {
  const approvedCount = gates.filter((g) => g.status === 'Approved').length;
  const revisionCount = gates.filter((g) => g.status === 'Revision Requested').length;
  const pendingCount = gates.filter((g) => g.status === 'Pending Review').length;

  return {
    totalGates: gates.length,
    approvedCount,
    revisionCount,
    pendingCount,
    readyForCommitment: gates.length > 0 && approvedCount === gates.length,
  };
}

export interface MentorEvaluationSummary {
  compositeScore: number;
  accuracyScore: number;
  timeEfficiencyScore: number;
  relevanceScore: number;
  easeOfUseScore: number;
  mentorFourPillarAvg: number;
}

export function computeEvaluationSummary(metrics: EvaluationMetric[]): MentorEvaluationSummary {
  const findRating = (id: string, fallback: number) =>
    metrics.find((m) => m.id === id)?.currentRating ?? fallback;

  const accuracyScore = findRating('ev-1', 4.4);
  const timeEfficiencyScore = findRating('ev-2', 4.2);
  const relevanceScore = findRating('ev-3', 4.5);
  const easeOfUseScore = findRating('ev-4', 4.6);

  const compositeScore =
    metrics.length > 0
      ? Number(
          (metrics.reduce((acc, m) => acc + m.currentRating, 0) / metrics.length).toFixed(2)
        )
      : 0;

  const mentorFourPillarAvg = Number(
    ((accuracyScore + timeEfficiencyScore + relevanceScore + easeOfUseScore) / 4).toFixed(2)
  );

  return {
    compositeScore,
    accuracyScore,
    timeEfficiencyScore,
    relevanceScore,
    easeOfUseScore,
    mentorFourPillarAvg,
  };
}

export function computeTaskTrackerSummary(tasks: TeamTaskItem[]): {
  total: number;
  complete: number;
  inProgress: number;
  blocked: number;
  completionPct: number;
} {
  const complete = tasks.filter((t) => t.status === 'Complete').length;
  const inProgress = tasks.filter((t) => t.status === 'In progress').length;
  const blocked = tasks.filter((t) => t.status === 'Blocked').length;
  const total = tasks.length;
  return {
    total,
    complete,
    inProgress,
    blocked,
    completionPct: total > 0 ? Math.round((complete / total) * 100) : 0,
  };
}

export interface FullHubReportPayload {
  generatedAtIso: string;
  activeProject: ProjectConfiguration;
  analysisResult: RequirementAnalysisResult;
  portfolioAllocation: Array<
    ServiceLine & { projectRecommendedSharePct: number; allocatedBudgetM: number }
  >;
  computedReadiness: ComputedWorkforceReadiness;
  personalisedRecommendations: PersonalisedRecommendation[];
  reskillingSummary: ReskillingSummary;
  cfoInputs: CfoProjectInputs;
  cfoMetrics: CfoProjectMetrics;
  riskItems: RiskItem[];
  approvalGates: HumanApprovalGate[];
  evaluationMetrics: EvaluationMetric[];
  teamTasks: TeamTaskItem[];
  evidenceRecords: EvidenceRecord[];
}

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = value === null || value === undefined ? 'N/A' : String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildProjectCsvReport(payload: FullHubReportPayload): string {
  const rows: Array<Array<string | number | null>> = [];
  const pushRow = (...cells: Array<string | number | null>) => rows.push(cells);

  pushRow('Section', 'Item / Metric', 'Value', 'Category / Epistemic Tag', 'Reference / Notes');
  pushRow(
    'Academic Disclosure',
    'Application Identity',
    'EPAM AI Transformation & Decision Intelligence Hub — Independent FIIB PGDM-FM Prototype (Not an official EPAM application)',
    'VERIFIED',
    'WIP 1 & WIP 2'
  );
  pushRow('Report Metadata', 'Generated Timestamp', payload.generatedAtIso, 'SYSTEM', 'Client Export');

  // Verified EPAM Historical Baseline
  pushRow('Verified EPAM Financials', 'FY2023 Revenue ($M) / Op. Income ($M) / Margin', '$4,690.5M / $501.2M / 10.7%', 'VERIFIED', 'E03 Form 10-K');
  pushRow('Verified EPAM Financials', 'FY2024 Revenue ($M) / Op. Income ($M) / Margin', '$4,727.9M / $544.6M / 11.5%', 'VERIFIED', 'E03 Form 10-K');
  pushRow('Verified EPAM Financials', 'FY2025 Revenue ($M) / Op. Income ($M) / Margin', '$5,457.1M / $520.0M / 9.5%', 'VERIFIED', 'E03 Form 10-K');
  pushRow('Verified EPAM Workforce', 'FY2025 Global Headcount', '~62,850', 'VERIFIED', 'E04 FY2025 Financial Results');

  // Active Project & Requirement Analysis
  pushRow('Active Project', 'Project Name', payload.activeProject.name, 'SYNTHETIC', payload.activeProject.clientSector);
  pushRow('Active Project', 'Budget ($M) / Horizon (Months)', `$${payload.activeProject.budgetM.toFixed(1)}M / ${payload.activeProject.targetTimelineMonths} mo`, 'SYNTHETIC', payload.activeProject.pricingExpectation);
  pushRow('Active Project', 'AI Complexity Level', payload.activeProject.aiRequirementLevel, 'SYNTHETIC', payload.activeProject.requiredTechnicalSkills.join('; '));
  pushRow('Requirement Analysis', 'Recommended Delivery Model', payload.analysisResult.recommendedDeliveryModel, 'PROPOSED', 'Rules Analyser');
  pushRow('Requirement Analysis', 'Ambiguity & Risk Flags', payload.analysisResult.ambiguityAndRiskFlags.join(' | ') || 'None flagged', 'PROPOSED', 'Checklist');

  // Service Portfolio Allocation
  for (const line of payload.portfolioAllocation) {
    pushRow(
      'Service Portfolio',
      line.name,
      `Baseline ${line.currentSharePct}% -> Target ${line.targetSharePct}% | Project Mix ${line.projectRecommendedSharePct}% ($${line.allocatedBudgetM.toFixed(2)}M)`,
      line.claimTag,
      `${line.demandTrend} / ${line.marginProfile} margin`
    );
  }

  // Workforce & Reskilling
  pushRow('Workforce Readiness', 'Pool Readiness vs Target', `${payload.computedReadiness.overallReadinessScorePct}% vs ${payload.computedReadiness.targetReadinessScorePct}% (Gap -${payload.computedReadiness.readinessGapPp} pp)`, 'SYNTHETIC', `${payload.computedReadiness.availableFteEquivalent} FTE available`);
  pushRow('Reskilling Plan', 'Targeted Macro Seats / Training Hours', `${payload.reskillingSummary.totalEngineersTargeted} seats / ${payload.reskillingSummary.totalTrainingHours} hrs`, 'PROPOSED', `Weighted Lift +${payload.reskillingSummary.weightedReadinessLiftPp} pp`);
  for (const rec of payload.personalisedRecommendations.slice(0, 5)) {
    pushRow(
      'Personalised Training',
      `${rec.anonymisedId} (${rec.role})`,
      `${rec.targetSkillDomain} (Gap -${rec.gapScore.toFixed(1)}) -> ${rec.recommendedCourse}`,
      'SYNTHETIC',
      `${rec.priority} · ${rec.estimatedHours} hrs`
    );
  }

  // CFO Financials
  const f = payload.cfoMetrics;
  pushRow('CFO Simulator (Synthetic)', 'Project Revenue', payload.cfoInputs.projectRevenue, 'SYNTHETIC', 'Input');
  pushRow('CFO Simulator (Synthetic)', 'Traditional Project Cost', f.traditionalCost, 'SYNTHETIC', 'Simulated');
  pushRow('CFO Simulator (Synthetic)', 'AI-Assisted Project Cost', f.aiAssistedCost, 'SYNTHETIC', 'Simulated');
  pushRow('CFO Simulator (Synthetic)', 'Potential Cost Savings', f.potentialSavings, 'SYNTHETIC', 'Simulated (Not EPAM actual)');
  pushRow('CFO Simulator (Synthetic)', 'Traditional Margin (%)', f.traditionalMarginPct, 'SYNTHETIC', 'Simulated');
  pushRow('CFO Simulator (Synthetic)', 'AI-Assisted Margin (%)', f.aiAssistedMarginPct, 'SYNTHETIC', 'Simulated');
  pushRow('CFO Simulator (Synthetic)', 'Margin Improvement (pp)', f.marginImprovementPp, 'SYNTHETIC', 'Simulated');
  pushRow('CFO Simulator (Synthetic)', 'ROI (%) / Payback (Months)', `${f.roiPct ?? 'N/A'}% / ${f.paybackMonths ?? 'N/A'} mo`, 'SYNTHETIC', 'Simulated');
  pushRow('CFO Simulator (Synthetic)', 'Break-Even Hours Reduction (%)', f.breakEvenHoursReductionPct, 'SYNTHETIC', 'Minimum AI reduction to recover AI + training spend');

  // Risk & Human Approval Gates
  for (const r of payload.riskItems) {
    const { score, band } = classifyRiskScore(r.likelihood, r.impact);
    pushRow('Risk Heatmap', `${r.ref}: ${r.title}`, `L${r.likelihood} x I${r.impact} = ${score} (${band}) · Status: ${r.mitigationStatus}`, r.claimTag, r.evidenceRef);
  }
  for (const g of payload.approvalGates) {
    pushRow('Human Approval Gate', g.roleTitle, `${g.status} (${g.reviewerName})`, 'PROPOSED', `${g.stageRef} · ${g.decisionNotes}`);
  }

  // Performance Evaluation & Tasks
  const evalSummary = computeEvaluationSummary(payload.evaluationMetrics);
  pushRow('Performance Evaluation', 'Mentor E02 Four Pillars (Avg)', `${evalSummary.mentorFourPillarAvg} / 5.0`, 'VERIFIED', `Accuracy ${evalSummary.accuracyScore}, Time ${evalSummary.timeEfficiencyScore}, Relevance ${evalSummary.relevanceScore}, Ease ${evalSummary.easeOfUseScore}`);
  const taskSummary = computeTaskTrackerSummary(payload.teamTasks);
  pushRow('Project Task Tracker', 'WIP 2 Task Completion', `${taskSummary.complete}/${taskSummary.total} Complete (${taskSummary.completionPct}%)`, 'VERIFIED', `${taskSummary.inProgress} In progress, ${taskSummary.blocked} Blocked`);

  // Evidence Sources E01-E04
  for (const e of payload.evidenceRecords) {
    pushRow('Evidence Source', `${e.ref}: ${e.title}`, e.summary, e.status, `${e.sourceType} (${e.date})`);
  }

  return rows.map((row) => row.map(escapeCsvCell).join(',')).join('\n');
}
