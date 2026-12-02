import type {
  EmployeeRecord,
  PersonalisedRecommendation,
  ProjectConfiguration,
  ServiceLine,
  SkillDomain,
  SkillKey,
} from '../types/hub';
import type { RequirementAnalysisResult } from './analyserEngine';

export const SKILL_KEY_META: Array<{
  key: SkillKey;
  domainId: string;
  label: string;
  shortLabel: string;
  courseName: string;
  defaultHours: number;
  targetRole: string;
}> = [
  {
    key: 'genai',
    domainId: 'sk-genai',
    label: 'Applied GenAI & Agentic Systems',
    shortLabel: 'GenAI & RAG',
    courseName: 'Applied LLM Architecture, RAG & Guardrails Lab',
    defaultHours: 56,
    targetRole: 'AI-Enabled Full-Stack Engineer',
  },
  {
    key: 'cloudAIOps',
    domainId: 'sk-cloud-sre',
    label: 'Cloud-Native DevOps & AIOps',
    shortLabel: 'Cloud & AIOps',
    courseName: 'Kubernetes GPU Ops, Terraform & AIOps Runbooks',
    defaultHours: 40,
    targetRole: 'AIOps Platform Architect',
  },
  {
    key: 'dataLineage',
    domainId: 'sk-data',
    label: 'AI-Ready Data Engineering & Lineage',
    shortLabel: 'Data & Lineage',
    courseName: 'Vector Indexing, Unstructured ETL & Privacy Masking',
    defaultHours: 48,
    targetRole: 'AI Data Platform Engineer',
  },
  {
    key: 'qaValidation',
    domainId: 'sk-qa',
    label: 'AI-Assisted QA & Output Validation',
    shortLabel: 'QA & Eval',
    courseName: 'LLM Eval Harnesses, Red-Teaming & Regression Gates',
    defaultHours: 44,
    targetRole: 'AI Quality & Assurance Specialist',
  },
  {
    key: 'outcomeDelivery',
    domainId: 'sk-delivery',
    label: 'AI Effort Estimation & Outcome Commercials',
    shortLabel: 'AI Estimation',
    courseName: 'Outcome-Based AI Scoping & Human-Gate Governance',
    defaultHours: 32,
    targetRole: 'AI Transformation Delivery Lead',
  },
];

export function computeRequiredSkillTargets(
  project: ProjectConfiguration
): Record<SkillKey, number> {
  const aiBoost =
    project.aiRequirementLevel === 'Autonomous AI Platform'
      ? 0.8
      : project.aiRequirementLevel === 'RAG & Enterprise Agents'
        ? 0.4
        : 0.0;

  const techText = `${project.briefText} ${project.requiredTechnicalSkills.join(' ')}`.toLowerCase();

  const targets: Record<SkillKey, number> = {
    genai: Math.min(5, Number((3.6 + aiBoost + (/rag|llm|agent|genai/.test(techText) ? 0.5 : 0)).toFixed(1))),
    cloudAIOps: Math.min(5, Number((3.7 + (/aws|azure|gcp|kubernetes|devops|terraform|sre/.test(techText) ? 0.6 : 0.2)).toFixed(1))),
    dataLineage: Math.min(5, Number((3.5 + (/data|lakehouse|databricks|snowflake|privacy|gdpr|hipaa/.test(techText) ? 0.7 : 0.2)).toFixed(1))),
    qaValidation: Math.min(5, Number((3.5 + (/qa|test|regression|compliance|eval/.test(techText) ? 0.6 : 0.2)).toFixed(1))),
    outcomeDelivery: Math.min(
      5,
      Number((3.8 + (project.pricingExpectation === 'Fixed Outcome' ? 0.7 : 0.3)).toFixed(1))
    ),
  };

  return targets;
}

export interface ComputedWorkforceReadiness {
  updatedDomains: SkillDomain[];
  overallReadinessScorePct: number;
  targetReadinessScorePct: number;
  readinessGapPp: number;
  averageAvailabilityPct: number;
  availableFteEquivalent: number;
  criticalGapDomains: number;
}

export function computeDomainReadinessFromEmployees(
  employees: EmployeeRecord[],
  baseDomains: SkillDomain[],
  project: ProjectConfiguration
): ComputedWorkforceReadiness {
  const targets = computeRequiredSkillTargets(project);

  if (employees.length === 0) {
    return {
      updatedDomains: baseDomains,
      overallReadinessScorePct: 0,
      targetReadinessScorePct: 80,
      readinessGapPp: 80,
      averageAvailabilityPct: 0,
      availableFteEquivalent: 0,
      criticalGapDomains: baseDomains.length,
    };
  }

  const avgAvailability =
    employees.reduce((sum, e) => sum + e.availabilityPct, 0) / employees.length;
  const availableFteEquivalent = Number(
    employees.reduce((sum, e) => sum + e.availabilityPct / 100, 0).toFixed(1)
  );

  const updatedDomains: SkillDomain[] = baseDomains.map((dom) => {
    const meta = SKILL_KEY_META.find((m) => m.domainId === dom.id);
    if (!meta) return dom;

    const avgSkill =
      employees.reduce((sum, emp) => sum + (emp.skills[meta.key] ?? 3), 0) / employees.length;
    const currentReadinessPct = Math.round((avgSkill / 5) * 100);
    const targetReadinessPct = Math.round((targets[meta.key] / 5) * 100);
    const gap = targetReadinessPct - currentReadinessPct;

    const priority: SkillDomain['priority'] =
      gap >= 24 ? 'Critical' : gap >= 12 ? 'High' : 'Moderate';

    return {
      ...dom,
      skillKey: meta.key,
      currentReadinessPct,
      targetReadinessPct,
      priority,
      claimTag: employees.some((e) => e.origin === 'Uploaded CSV/Excel') ? 'ASSUMED' : 'SYNTHETIC',
    };
  });

  let shareSum = 0;
  let curWeighted = 0;
  let tgtWeighted = 0;
  let criticalGapDomains = 0;

  for (const d of updatedDomains) {
    shareSum += d.headcountSharePct;
    curWeighted += d.currentReadinessPct * d.headcountSharePct;
    tgtWeighted += d.targetReadinessPct * d.headcountSharePct;
    if (d.priority === 'Critical') criticalGapDomains += 1;
  }

  const overallReadinessScorePct = shareSum > 0 ? Math.round(curWeighted / shareSum) : 0;
  const targetReadinessScorePct = shareSum > 0 ? Math.round(tgtWeighted / shareSum) : 0;
  const readinessGapPp = Math.max(0, targetReadinessScorePct - overallReadinessScorePct);

  return {
    updatedDomains,
    overallReadinessScorePct,
    targetReadinessScorePct,
    readinessGapPp,
    averageAvailabilityPct: Math.round(avgAvailability),
    availableFteEquivalent,
    criticalGapDomains,
  };
}

export interface HeatmapRow {
  employeeId: string;
  anonymisedId: string;
  role: string;
  practice: string;
  availabilityPct: number;
  readinessPct: number;
  cells: Array<{
    skillKey: SkillKey;
    label: string;
    current: number;
    target: number;
    gap: number;
    severity: 'nominal' | 'moderate' | 'critical';
  }>;
}

export function buildSkillGapHeatmap(
  employees: EmployeeRecord[],
  project: ProjectConfiguration
): HeatmapRow[] {
  const targets = computeRequiredSkillTargets(project);

  return employees.map((emp) => {
    let totalRatio = 0;
    const cells = SKILL_KEY_META.map((meta) => {
      const current = emp.skills[meta.key];
      const target = targets[meta.key];
      const gap = Number(Math.max(0, target - current).toFixed(1));
      totalRatio += Math.min(1, current / Math.max(1, target));
      const severity: 'nominal' | 'moderate' | 'critical' =
        gap >= 1.5 ? 'critical' : gap >= 0.6 ? 'moderate' : 'nominal';

      return {
        skillKey: meta.key,
        label: meta.shortLabel,
        current,
        target,
        gap,
        severity,
      };
    });

    const readinessPct = Math.round((totalRatio / SKILL_KEY_META.length) * 100);

    return {
      employeeId: emp.id,
      anonymisedId: emp.anonymisedId,
      role: emp.role,
      practice: emp.practice,
      availabilityPct: emp.availabilityPct,
      readinessPct,
      cells,
    };
  });
}

export function generatePersonalisedRecommendations(
  employees: EmployeeRecord[],
  project: ProjectConfiguration
): PersonalisedRecommendation[] {
  const targets = computeRequiredSkillTargets(project);
  const recs: PersonalisedRecommendation[] = [];

  for (const emp of employees) {
    // Pick the two largest skill gaps for each employee
    const gaps = SKILL_KEY_META.map((meta) => {
      const current = emp.skills[meta.key];
      const required = targets[meta.key];
      const gap = Number(Math.max(0, required - current).toFixed(1));
      return { meta, current, required, gap };
    })
      .filter((g) => g.gap >= 0.5)
      .sort((a, b) => b.gap - a.gap);

    if (gaps.length === 0) continue;

    const top = gaps[0];
    const priority: PersonalisedRecommendation['priority'] =
      top.gap >= 1.5 && emp.availabilityPct >= 40
        ? 'Critical'
        : top.gap >= 1.0
          ? 'High'
          : 'Moderate';

    const estimatedHours = Math.round(top.meta.defaultHours * Math.min(1.4, Math.max(0.5, top.gap / 1.5)));

    recs.push({
      id: `rec-${emp.id}-${top.meta.key}`,
      anonymisedId: emp.anonymisedId,
      role: emp.role,
      practice: emp.practice,
      availabilityPct: emp.availabilityPct,
      skillKey: top.meta.key,
      targetSkillDomain: top.meta.label,
      currentScore: top.current,
      requiredScore: top.required,
      gapScore: top.gap,
      recommendedCourse: top.meta.courseName,
      estimatedHours,
      priority,
      rationale: `${emp.anonymisedId} has ${emp.availabilityPct}% availability and a -${top.gap} pt gap vs. "${project.name}" (${project.aiRequirementLevel}) target.`,
    });
  }

  return recs.sort((a, b) => {
    const rank = { Critical: 3, High: 2, Moderate: 1 };
    if (rank[b.priority] !== rank[a.priority]) return rank[b.priority] - rank[a.priority];
    return b.gapScore - a.gapScore;
  });
}

export function derivePortfolioAllocation(
  serviceLines: ServiceLine[],
  project: ProjectConfiguration,
  analyserResult: RequirementAnalysisResult
): Array<
  ServiceLine & {
    projectRecommendedSharePct: number;
    allocatedBudgetM: number;
  }
> {
  return serviceLines.map((line) => {
    let projectRecommendedSharePct = line.targetSharePct;
    if (line.category === 'AI-Native & GenAI') {
      projectRecommendedSharePct = analyserResult.recommendedServiceMix.aiNativePct;
    } else if (line.category === 'Cloud & Platform') {
      projectRecommendedSharePct = analyserResult.recommendedServiceMix.cloudDevOpsPct;
    } else if (line.category === 'Data & Advisory') {
      projectRecommendedSharePct = analyserResult.recommendedServiceMix.dataEngineeringPct;
    } else if (line.id === 'sl-traditional') {
      projectRecommendedSharePct = Math.max(
        5,
        Math.round(analyserResult.recommendedServiceMix.coreEngineeringPct * 0.75)
      );
    } else if (line.id === 'sl-qa-testing') {
      projectRecommendedSharePct = Math.max(
        4,
        analyserResult.recommendedServiceMix.coreEngineeringPct -
          Math.round(analyserResult.recommendedServiceMix.coreEngineeringPct * 0.75)
      );
    }

    const allocatedBudgetM = Number(
      ((project.budgetM * projectRecommendedSharePct) / 100).toFixed(2)
    );

    return {
      ...line,
      projectRecommendedSharePct,
      allocatedBudgetM,
    };
  });
}
