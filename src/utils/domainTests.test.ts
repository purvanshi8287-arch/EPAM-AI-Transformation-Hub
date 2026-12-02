import test from 'node:test';
import assert from 'node:assert/strict';
import {
  HISTORICAL_FINANCIALS,
  calculateOperatingMargin,
  calculateYoYGrowthPct,
  simulateFinancialScenario,
} from './financialModel';
import {
  SYNTHETIC_CFO_TEST_CASE,
  buildBreakEvenCurve,
  buildCfoScenarioComparisons,
  buildSensitivityMatrix,
  calculateCfoProjectEconomics,
} from './cfoFinancialModel';
import { analyzeClientBrief } from './analyserEngine';
import {
  buildAdvisorContextSnapshot,
  buildRulesBasedStructuredAdvice,
} from './advisorEngine';
import { calculateReskillingPlan, calculatePortfolioSkillGap } from './reskillingModel';
import {
  exportWorkforceTemplateBuffer,
  parseWorkforceSpreadsheet,
} from './datasetParser';
import {
  buildSkillGapHeatmap,
  computeDomainReadinessFromEmployees,
  derivePortfolioAllocation,
  generatePersonalisedRecommendations,
} from './projectHubModel';
import {
  DEFAULT_PROJECT_CONFIG,
  EVIDENCE_RECORDS,
  INITIAL_APPROVAL_GATES,
  INITIAL_EVALUATION_METRICS,
  INITIAL_RISKS,
  SERVICE_LINES,
  SKILL_DOMAINS,
  SYNTHETIC_EMPLOYEES,
  TEAM_TASKS,
} from '../data/epamBaselineData';
import {
  buildProjectCsvReport,
  classifyRiskScore,
  computeApprovalGateSummary,
  computeEvaluationSummary,
  computeRiskMatrixSummary,
  computeTaskTrackerSummary,
} from './governanceAndReportModel';
import type { ReskillingCohort, SkillDomain } from '../types/hub';

test('verified EPAM FY2023-FY2025 operating margins match Form 10-K figures', () => {
  assert.equal(calculateOperatingMargin(4690.5, 501.2), 10.7);
  assert.equal(calculateOperatingMargin(4727.9, 544.6), 11.5);
  assert.equal(calculateOperatingMargin(5457.1, 520.0), 9.5);
  assert.equal(HISTORICAL_FINANCIALS[2].revenueM, 5457.1);
});

test('YoY revenue growth calculation matches FY2024->FY2025 expansion', () => {
  assert.equal(calculateYoYGrowthPct(4727.9, 5457.1), 15.4);
  assert.equal(calculateYoYGrowthPct(0, 100), 0);
});

test('financial simulator increases FY2028 margin when AI mix and productivity rise with low pricing erosion', () => {
  const baseline = simulateFinancialScenario({
    aiServiceMixPct: 22,
    deliveryProductivityLiftPct: 5,
    reskillingInvestmentM: 40,
    pricingPressurePct: 6,
    annualRevenueGrowthPct: 8,
  });

  const transformed = simulateFinancialScenario({
    aiServiceMixPct: 50,
    deliveryProductivityLiftPct: 25,
    reskillingInvestmentM: 45,
    pricingPressurePct: 2,
    annualRevenueGrowthPct: 12,
  });

  assert.equal(transformed.projections.length, 3);
  assert.ok(transformed.fy2028RevenueM > baseline.fy2028RevenueM);
  assert.ok(transformed.fy2028MarginPct > baseline.fy2028MarginPct);
});

test('client requirement analyser detects AI/Cloud/Security briefs and budget mismatch', () => {
  const result = analyzeClientBrief({
    clientSector: 'Financial Services',
    briefText:
      'Modernize legacy Java core banking APIs onto AWS Kubernetes with an LLM RAG agent for compliance review and automated QA regression testing.',
    budgetM: 1.5,
    targetTimelineMonths: 3,
    pricingExpectation: 'Fixed Outcome',
    aiRequirementLevel: 'Autonomous AI Platform',
    requiredTechnicalSkills: ['Python', 'Kubernetes'],
  });

  const sum =
    result.recommendedServiceMix.aiNativePct +
    result.recommendedServiceMix.cloudDevOpsPct +
    result.recommendedServiceMix.dataEngineeringPct +
    result.recommendedServiceMix.coreEngineeringPct;

  assert.equal(sum, 100);
  assert.ok(result.detectedCapabilities.some((c) => c.includes('AI-Native')));
  assert.ok(result.ambiguityAndRiskFlags.some((f) => f.includes('Fixed-outcome')));
  assert.ok(result.ambiguityAndRiskFlags.some((f) => f.includes('Budget-to-scope mismatch')));
});

test('reskilling planner and skill gap calculations compute weighted totals accurately', () => {
  const cohorts: ReskillingCohort[] = [
    {
      id: 'c1',
      trackName: 'GenAI Engineering',
      sourceRole: 'Java Engineer',
      targetRole: 'AI Platform Engineer',
      headcount: 1200,
      hoursPerEngineer: 60,
      durationWeeks: 8,
      readinessLiftPct: 24,
      status: 'Active',
    },
    {
      id: 'c2',
      trackName: 'AIOps & SRE',
      sourceRole: 'DevOps Engineer',
      targetRole: 'AIOps Lead',
      headcount: 800,
      hoursPerEngineer: 40,
      durationWeeks: 6,
      readinessLiftPct: 16,
      status: 'Completed',
    },
  ];

  const plan = calculateReskillingPlan(cohorts);
  assert.equal(plan.totalEngineersTargeted, 2000);
  assert.equal(plan.totalTrainingHours, 1200 * 60 + 800 * 40);
  assert.equal(plan.weightedReadinessLiftPp, 20.8);

  const domains: SkillDomain[] = [
    {
      id: 'd1',
      domain: 'AI Engineering',
      roleGroup: 'Software Engineers',
      currentReadinessPct: 45,
      targetReadinessPct: 80,
      headcountSharePct: 50,
      priority: 'Critical',
      emergingCapabilities: ['RAG'],
      bottleneckNote: 'Gap',
      claimTag: 'ASSUMED',
    },
    {
      id: 'd2',
      domain: 'Cloud',
      roleGroup: 'DevOps',
      currentReadinessPct: 75,
      targetReadinessPct: 90,
      headcountSharePct: 50,
      priority: 'High',
      emergingCapabilities: ['K8s'],
      bottleneckNote: 'Moderate',
      claimTag: 'ASSUMED',
    },
  ];

  const gap = calculatePortfolioSkillGap(domains);
  assert.equal(gap.weightedCurrentPct, 60);
  assert.equal(gap.weightedGapPp, 25);
});

test('CSV & XLSX parser strips PII columns and anonymises email IDs cleanly', () => {
  const sampleCsv = [
    'Anonymised_ID,Email,Role,Practice,Availability_Pct,GenAI,Cloud_AIOps,Data_Lineage,QA_Validation,Outcome_Delivery,Primary_Tech',
    'user@example.com,secret@epam.com,Cloud Engineer,DevOps / SRE,80,2,4,3,3,4,"AWS, Terraform"',
    'EMP-202,,QA Specialist,Quality Assurance,65,1.5,2.5,2.0,4.5,3.0,"Playwright"',
  ].join('\n');

  const csvBuf = new TextEncoder().encode(sampleCsv).buffer;
  const parsedCsv = parseWorkforceSpreadsheet(csvBuf, 'team_upload.csv');
  assert.equal(parsedCsv.errors.length, 0);
  assert.equal(parsedCsv.employees.length, 2);
  assert.equal(parsedCsv.employees[0].anonymisedId, 'ANON-101');
  assert.equal(parsedCsv.employees[0].availabilityPct, 80);
  assert.ok(parsedCsv.warnings.some((w) => w.includes('Ignored restricted PII-style column')));

  const xlsxBytes = exportWorkforceTemplateBuffer(SYNTHETIC_EMPLOYEES, 'xlsx');
  const parsedXlsx = parseWorkforceSpreadsheet(xlsxBytes.buffer as ArrayBuffer, 'workforce.xlsx');
  assert.equal(parsedXlsx.errors.length, 0);
  assert.equal(parsedXlsx.employees.length, SYNTHETIC_EMPLOYEES.length);
});

test('shared project model updates heatmap, readiness, personalised training, and portfolio budget reactively', () => {
  const readiness = computeDomainReadinessFromEmployees(
    SYNTHETIC_EMPLOYEES,
    SKILL_DOMAINS,
    DEFAULT_PROJECT_CONFIG
  );
  assert.ok(readiness.overallReadinessScorePct > 0 && readiness.overallReadinessScorePct <= 100);
  assert.ok(readiness.availableFteEquivalent > 0);

  const heatmap = buildSkillGapHeatmap(SYNTHETIC_EMPLOYEES, DEFAULT_PROJECT_CONFIG);
  assert.equal(heatmap.length, SYNTHETIC_EMPLOYEES.length);
  assert.equal(heatmap[0].cells.length, 5);

  const recs = generatePersonalisedRecommendations(SYNTHETIC_EMPLOYEES, DEFAULT_PROJECT_CONFIG);
  assert.ok(recs.length > 0);
  assert.ok(recs[0].estimatedHours > 0);

  const analyserOut = analyzeClientBrief({
    clientSector: DEFAULT_PROJECT_CONFIG.clientSector,
    briefText: DEFAULT_PROJECT_CONFIG.briefText,
    budgetM: DEFAULT_PROJECT_CONFIG.budgetM,
    targetTimelineMonths: DEFAULT_PROJECT_CONFIG.targetTimelineMonths,
    pricingExpectation: DEFAULT_PROJECT_CONFIG.pricingExpectation,
    aiRequirementLevel: DEFAULT_PROJECT_CONFIG.aiRequirementLevel,
    requiredTechnicalSkills: DEFAULT_PROJECT_CONFIG.requiredTechnicalSkills,
  });
  const alloc = derivePortfolioAllocation(SERVICE_LINES, DEFAULT_PROJECT_CONFIG, analyserOut);
  const totalBudget = alloc.reduce((s, a) => s + a.allocatedBudgetM, 0);
  assert.ok(Math.abs(totalBudget - DEFAULT_PROJECT_CONFIG.budgetM) < 0.5);
});

test('CFO simulator matches exact synthetic test case outputs ($80k revenue, 1000h, $60/h, 20%, $7k AI)', () => {
  const result = calculateCfoProjectEconomics(SYNTHETIC_CFO_TEST_CASE);

  assert.equal(result.traditionalCost, 60000);
  assert.equal(result.aiAssistedCost, 55000);
  assert.equal(result.potentialSavings, 5000);
  assert.equal(result.traditionalMarginPct, 25);
  assert.equal(result.aiAssistedMarginPct, 31.25);
  assert.equal(result.marginImprovementPp, 6.25);
  assert.equal(result.totalAiInvestment, 7000);
  assert.equal(result.roiPct, 71.43);
  assert.equal(result.paybackMonths, 3.5);
  assert.equal(result.breakEvenHoursReductionPct, 11.67);
  assert.equal(result.validationWarnings.length, 0);
});

test('CFO simulator returns null (N/A) for unavailable metrics and handles zero or invalid inputs cleanly', () => {
  const zeroRevenue = calculateCfoProjectEconomics({
    ...SYNTHETIC_CFO_TEST_CASE,
    projectRevenue: 0,
  });
  assert.equal(zeroRevenue.traditionalCost, 60000);
  assert.equal(zeroRevenue.aiAssistedCost, 55000);
  assert.equal(zeroRevenue.traditionalMarginPct, null);
  assert.equal(zeroRevenue.aiAssistedMarginPct, null);
  assert.equal(zeroRevenue.marginImprovementPp, null);
  assert.ok(zeroRevenue.validationWarnings.length > 0);

  const zeroAiSpend = calculateCfoProjectEconomics({
    ...SYNTHETIC_CFO_TEST_CASE,
    aiLicensingCost: 0,
    trainingCost: 0,
    implementationCost: 0,
  });
  assert.equal(zeroAiSpend.roiPct, null);
  assert.equal(zeroAiSpend.paybackMonths, null);

  const negativeHours = calculateCfoProjectEconomics({
    ...SYNTHETIC_CFO_TEST_CASE,
    developmentHours: -100,
  });
  assert.equal(negativeHours.traditionalCost, null);
  assert.equal(negativeHours.aiAssistedCost, null);
  assert.equal(negativeHours.potentialSavings, null);
  assert.ok(negativeHours.validationWarnings.length > 0);
});

test('CFO scenarios, break-even curve, and sensitivity matrix reflect input changes accurately', () => {
  const scenarios = buildCfoScenarioComparisons(SYNTHETIC_CFO_TEST_CASE);
  assert.equal(scenarios.length, 3);
  assert.ok((scenarios[0].metrics.potentialSavings ?? 0) < (scenarios[1].metrics.potentialSavings ?? 0));
  assert.ok((scenarios[1].metrics.potentialSavings ?? 0) < (scenarios[2].metrics.potentialSavings ?? 0));

  const curve = buildBreakEvenCurve(SYNTHETIC_CFO_TEST_CASE);
  assert.ok(curve.length >= 8);
  const at10 = curve.find((p) => p.reductionPct === 10);
  const at15 = curve.find((p) => p.reductionPct === 15);
  assert.ok(at10 && at10.netSavings < 0);
  assert.ok(at15 && at15.netSavings > 0);

  const matrix = buildSensitivityMatrix(SYNTHETIC_CFO_TEST_CASE);
  assert.ok(matrix !== null);
  assert.equal(matrix?.rateFactors.length, 5);
  assert.equal(matrix?.rows.length, 5);
});

test('advisor engine grounds context without PII and returns all 7 required structured sections', () => {
  const analyserOut = analyzeClientBrief({
    clientSector: DEFAULT_PROJECT_CONFIG.clientSector,
    briefText: DEFAULT_PROJECT_CONFIG.briefText,
    budgetM: DEFAULT_PROJECT_CONFIG.budgetM,
    targetTimelineMonths: DEFAULT_PROJECT_CONFIG.targetTimelineMonths,
    pricingExpectation: DEFAULT_PROJECT_CONFIG.pricingExpectation,
    aiRequirementLevel: DEFAULT_PROJECT_CONFIG.aiRequirementLevel,
    requiredTechnicalSkills: DEFAULT_PROJECT_CONFIG.requiredTechnicalSkills,
  });

  const alloc = derivePortfolioAllocation(SERVICE_LINES, DEFAULT_PROJECT_CONFIG, analyserOut);
  const readiness = computeDomainReadinessFromEmployees(
    SYNTHETIC_EMPLOYEES,
    SKILL_DOMAINS,
    DEFAULT_PROJECT_CONFIG
  );
  const recs = generatePersonalisedRecommendations(SYNTHETIC_EMPLOYEES, DEFAULT_PROJECT_CONFIG);
  const reskillingSummary = calculateReskillingPlan([
    {
      id: 'c1',
      trackName: 'GenAI',
      sourceRole: 'Dev',
      targetRole: 'AI Dev',
      headcount: 500,
      hoursPerEngineer: 40,
      durationWeeks: 6,
      readinessLiftPct: 20,
      status: 'Active',
    },
  ]);
  const cfoMetrics = calculateCfoProjectEconomics(SYNTHETIC_CFO_TEST_CASE);

  const snapshot = buildAdvisorContextSnapshot({
    activeProject: {
      ...DEFAULT_PROJECT_CONFIG,
      name: 'Client Briefing john.doe@client.com Transformation',
    },
    analysisResult: analyserOut,
    portfolioAllocation: alloc,
    employeeCount: SYNTHETIC_EMPLOYEES.length,
    computedReadiness: readiness,
    personalisedRecommendations: recs,
    reskillingSummary,
    cfoInputs: SYNTHETIC_CFO_TEST_CASE,
    cfoMetrics,
  });

  assert.ok(!snapshot.project.name.includes('john.doe@client.com'));
  assert.ok(snapshot.project.name.includes('[REDACTED-ID]'));
  assert.equal(snapshot.financials.potentialSavings, 5000);
  assert.equal(snapshot.financials.aiAssistedMarginPct, 31.25);

  const prompts = [
    { q: 'Generate project summary', summary: true },
    { q: 'Which reskilling cohorts should we prioritize?', summary: false },
    { q: 'How do pricing and cost reduction protect margin and ROI?', summary: false },
    { q: 'Where can we speed up SDLC delivery and QA efficiency?', summary: false },
  ];

  for (const item of prompts) {
    const out = buildRulesBasedStructuredAdvice(
      item.q,
      'AI Adoption & Service Transformation',
      snapshot,
      item.summary
    );
    assert.ok(out.headline.length > 5);
    assert.ok(out.businessIssue.length > 10);
    assert.ok(out.analysis.length > 10);
    assert.ok(out.proposedAction.length > 10);
    assert.ok(out.financialImplications.length > 10);
    assert.ok(out.assumptions.length > 10);
    assert.ok(out.risks.length > 10);
    assert.ok(out.humanApprovalRequirements.length > 10);
    assert.ok(out.evidenceCitations.length > 0);
  }
});

test('risk matrix classification, approval gates, evaluation summary, and task tracker metrics compute accurately', () => {
  assert.deepEqual(classifyRiskScore(1, 3), { score: 3, band: 'Low' });
  assert.deepEqual(classifyRiskScore(2, 4), { score: 8, band: 'Medium' });
  assert.deepEqual(classifyRiskScore(3, 4), { score: 12, band: 'High' });
  assert.deepEqual(classifyRiskScore(4, 5), { score: 20, band: 'Critical' });

  const riskSummary = computeRiskMatrixSummary(INITIAL_RISKS, ['Flag A', 'Flag B']);
  assert.equal(riskSummary.totalRisks, 7);
  assert.equal(riskSummary.criticalCount, 3);
  assert.equal(riskSummary.highCount, 2);
  assert.equal(riskSummary.activeProjectFlagCount, 2);
  assert.equal(riskSummary.mitigatedCount, 2);
  assert.equal(riskSummary.openCount, 5);

  const initialGates = computeApprovalGateSummary(INITIAL_APPROVAL_GATES);
  assert.equal(initialGates.totalGates, 4);
  assert.equal(initialGates.approvedCount, 1);
  assert.equal(initialGates.pendingCount, 3);
  assert.equal(initialGates.readyForCommitment, false);

  const allApproved = computeApprovalGateSummary(
    INITIAL_APPROVAL_GATES.map((g) => ({ ...g, status: 'Approved' }))
  );
  assert.equal(allApproved.readyForCommitment, true);

  const evalSummary = computeEvaluationSummary(INITIAL_EVALUATION_METRICS);
  assert.equal(evalSummary.accuracyScore, 4.4);
  assert.equal(evalSummary.timeEfficiencyScore, 4.2);
  assert.equal(evalSummary.relevanceScore, 4.5);
  assert.equal(evalSummary.easeOfUseScore, 4.6);
  assert.equal(evalSummary.mentorFourPillarAvg, 4.43);

  const taskSummary = computeTaskTrackerSummary(TEAM_TASKS);
  assert.equal(taskSummary.total, 12);
  assert.equal(taskSummary.complete, 9);
  assert.equal(taskSummary.inProgress, 2);
  assert.equal(taskSummary.blocked, 1);
  assert.equal(taskSummary.completionPct, 75);
});

test('CSV report builder includes verified E01-E04 references, CFO synthetic numbers, and proper CSV escaping', () => {
  const analyserOut = analyzeClientBrief({
    clientSector: DEFAULT_PROJECT_CONFIG.clientSector,
    briefText: DEFAULT_PROJECT_CONFIG.briefText,
    budgetM: DEFAULT_PROJECT_CONFIG.budgetM,
    targetTimelineMonths: DEFAULT_PROJECT_CONFIG.targetTimelineMonths,
    pricingExpectation: DEFAULT_PROJECT_CONFIG.pricingExpectation,
    aiRequirementLevel: DEFAULT_PROJECT_CONFIG.aiRequirementLevel,
    requiredTechnicalSkills: DEFAULT_PROJECT_CONFIG.requiredTechnicalSkills,
  });

  const csv = buildProjectCsvReport({
    generatedAtIso: '2026-12-01T12:00:00.000Z',
    activeProject: DEFAULT_PROJECT_CONFIG,
    analysisResult: analyserOut,
    portfolioAllocation: derivePortfolioAllocation(SERVICE_LINES, DEFAULT_PROJECT_CONFIG, analyserOut),
    computedReadiness: computeDomainReadinessFromEmployees(
      SYNTHETIC_EMPLOYEES,
      SKILL_DOMAINS,
      DEFAULT_PROJECT_CONFIG
    ),
    personalisedRecommendations: generatePersonalisedRecommendations(
      SYNTHETIC_EMPLOYEES,
      DEFAULT_PROJECT_CONFIG
    ),
    reskillingSummary: calculateReskillingPlan([]),
    cfoInputs: SYNTHETIC_CFO_TEST_CASE,
    cfoMetrics: calculateCfoProjectEconomics(SYNTHETIC_CFO_TEST_CASE),
    riskItems: INITIAL_RISKS,
    approvalGates: INITIAL_APPROVAL_GATES,
    evaluationMetrics: INITIAL_EVALUATION_METRICS,
    teamTasks: TEAM_TASKS,
    evidenceRecords: EVIDENCE_RECORDS,
  });

  assert.ok(csv.includes('Independent FIIB PGDM-FM Prototype'));
  assert.ok(csv.includes('E01: WIP 1 mentor communication'));
  assert.ok(csv.includes('E02: WIP 2 mentor follow-up'));
  assert.ok(csv.includes('E03: EPAM FY2025 Form 10-K'));
  assert.ok(csv.includes('E04: EPAM FY2025 financial results'));
  assert.ok(csv.includes('$4,690.5M / $501.2M / 10.7%'));
  assert.ok(csv.includes('5000'));
  assert.ok(csv.includes('31.25'));
});
