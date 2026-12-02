import type { ReskillingCohort, SkillDomain } from '../types/hub';

export interface ReskillingSummary {
  totalEngineersTargeted: number;
  totalTrainingHours: number;
  averageDurationWeeks: number;
  weightedReadinessLiftPp: number;
  activeCohortsCount: number;
  completedCohortsCount: number;
  projectedCoverageOfHeadcountPct: number;
}

const EPAM_FY2025_HEADCOUNT = 62850; // Verified E04

export function calculateReskillingPlan(cohorts: ReskillingCohort[]): ReskillingSummary {
  if (cohorts.length === 0) {
    return {
      totalEngineersTargeted: 0,
      totalTrainingHours: 0,
      averageDurationWeeks: 0,
      weightedReadinessLiftPp: 0,
      activeCohortsCount: 0,
      completedCohortsCount: 0,
      projectedCoverageOfHeadcountPct: 0,
    };
  }

  let totalEngineersTargeted = 0;
  let totalTrainingHours = 0;
  let weightedLiftNumerator = 0;
  let totalWeeks = 0;
  let activeCohortsCount = 0;
  let completedCohortsCount = 0;

  for (const cohort of cohorts) {
    totalEngineersTargeted += cohort.headcount;
    totalTrainingHours += cohort.headcount * cohort.hoursPerEngineer;
    weightedLiftNumerator += cohort.headcount * cohort.readinessLiftPct;
    totalWeeks += cohort.durationWeeks;
    if (cohort.status === 'Active') activeCohortsCount += 1;
    if (cohort.status === 'Completed') completedCohortsCount += 1;
  }

  const weightedReadinessLiftPp =
    totalEngineersTargeted > 0
      ? Number((weightedLiftNumerator / totalEngineersTargeted).toFixed(1))
      : 0;
  const averageDurationWeeks = Number((totalWeeks / cohorts.length).toFixed(1));
  const projectedCoverageOfHeadcountPct = Number(
    ((totalEngineersTargeted / EPAM_FY2025_HEADCOUNT) * 100).toFixed(1)
  );

  return {
    totalEngineersTargeted,
    totalTrainingHours,
    averageDurationWeeks,
    weightedReadinessLiftPp,
    activeCohortsCount,
    completedCohortsCount,
    projectedCoverageOfHeadcountPct,
  };
}

export function calculatePortfolioSkillGap(domains: SkillDomain[]): {
  weightedCurrentPct: number;
  weightedTargetPct: number;
  weightedGapPp: number;
  criticalCount: number;
} {
  if (domains.length === 0) {
    return { weightedCurrentPct: 0, weightedTargetPct: 0, weightedGapPp: 0, criticalCount: 0 };
  }

  let shareSum = 0;
  let curSum = 0;
  let tgtSum = 0;
  let criticalCount = 0;

  for (const d of domains) {
    shareSum += d.headcountSharePct;
    curSum += d.currentReadinessPct * d.headcountSharePct;
    tgtSum += d.targetReadinessPct * d.headcountSharePct;
    if (d.priority === 'Critical') criticalCount += 1;
  }

  const weightedCurrentPct = shareSum > 0 ? Number((curSum / shareSum).toFixed(1)) : 0;
  const weightedTargetPct = shareSum > 0 ? Number((tgtSum / shareSum).toFixed(1)) : 0;
  const weightedGapPp = Number((weightedTargetPct - weightedCurrentPct).toFixed(1));

  return {
    weightedCurrentPct,
    weightedTargetPct,
    weightedGapPp,
    criticalCount,
  };
}
