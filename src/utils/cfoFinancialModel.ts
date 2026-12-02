export interface CfoProjectInputs {
  projectRevenue: number | null;
  developmentHours: number | null;
  hourlyLabourCost: number | null;
  aiLicensingCost: number | null;
  trainingCost: number | null;
  implementationCost: number | null;
  otherOperatingCosts: number | null;
  hoursReductionPct: number | null;
  engagementMonths: number | null;
}

export interface CfoProjectMetrics {
  traditionalLabourCost: number | null;
  traditionalCost: number | null;
  aiAssistedHours: number | null;
  hoursSaved: number | null;
  aiAssistedLabourCost: number | null;
  totalAiInvestment: number | null;
  aiAssistedCost: number | null;
  grossLabourSavings: number | null;
  potentialSavings: number | null;
  traditionalProfit: number | null;
  aiAssistedProfit: number | null;
  traditionalMarginPct: number | null;
  aiAssistedMarginPct: number | null;
  marginImprovementPp: number | null;
  roiPct: number | null;
  paybackMonths: number | null;
  breakEvenHoursReductionPct: number | null;
  breakEvenRevenue: number | null;
  maxViableAiBudget: number | null;
  validationWarnings: string[];
}

export interface CfoScenarioComparison {
  id: 'conservative' | 'moderate' | 'optimistic';
  label: string;
  assumptionsSummary: string;
  hoursReductionPct: number | null;
  totalAiInvestment: number | null;
  metrics: CfoProjectMetrics;
}

export interface BreakEvenCurvePoint {
  reductionPct: number;
  label: string;
  traditionalCost: number;
  aiAssistedCost: number;
  netSavings: number;
  traditionalMarginPct: number | null;
  aiAssistedMarginPct: number | null;
}

export interface SensitivityCell {
  hourlyRate: number;
  reductionPct: number;
  netSavings: number | null;
  aiAssistedMarginPct: number | null;
}

export interface SensitivityMatrix {
  rateFactors: Array<{ label: string; rate: number }>;
  reductionPoints: number[];
  rows: Array<{
    reductionPct: number;
    label: string;
    cells: SensitivityCell[];
  }>;
}

export const SYNTHETIC_CFO_TEST_CASE: CfoProjectInputs = {
  projectRevenue: 80000,
  developmentHours: 1000,
  hourlyLabourCost: 60,
  aiLicensingCost: 3000,
  trainingCost: 2500,
  implementationCost: 1500,
  otherOperatingCosts: 0,
  hoursReductionPct: 20,
  engagementMonths: 6,
};

function isValidNonNegative(value: number | null | undefined): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

function roundTo(value: number, decimals = 2): number {
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

export function calculateCfoProjectEconomics(inputs: CfoProjectInputs): CfoProjectMetrics {
  const validationWarnings: string[] = [];

  if (inputs.projectRevenue !== null && (!Number.isFinite(inputs.projectRevenue) || inputs.projectRevenue < 0)) {
    validationWarnings.push('Project revenue cannot be negative.');
  } else if (inputs.projectRevenue === null || inputs.projectRevenue === 0) {
    validationWarnings.push('Project revenue must be greater than $0 to compute profit margins.');
  }

  if (inputs.developmentHours !== null && (!Number.isFinite(inputs.developmentHours) || inputs.developmentHours < 0)) {
    validationWarnings.push('Development hours cannot be negative.');
  }
  if (inputs.hourlyLabourCost !== null && (!Number.isFinite(inputs.hourlyLabourCost) || inputs.hourlyLabourCost < 0)) {
    validationWarnings.push('Hourly labour cost cannot be negative.');
  }
  if (
    inputs.hoursReductionPct !== null &&
    (!Number.isFinite(inputs.hoursReductionPct) || inputs.hoursReductionPct < 0 || inputs.hoursReductionPct > 100)
  ) {
    validationWarnings.push('Estimated hour reduction must be between 0% and 100%.');
  }
  if (
    (inputs.aiLicensingCost !== null && inputs.aiLicensingCost < 0) ||
    (inputs.trainingCost !== null && inputs.trainingCost < 0) ||
    (inputs.implementationCost !== null && inputs.implementationCost < 0) ||
    (inputs.otherOperatingCosts !== null && inputs.otherOperatingCosts < 0)
  ) {
    validationWarnings.push('Cost inputs cannot be negative.');
  }

  const validRevenue = isValidNonNegative(inputs.projectRevenue) && inputs.projectRevenue > 0
    ? inputs.projectRevenue
    : null;
  const validHours = isValidNonNegative(inputs.developmentHours) ? inputs.developmentHours : null;
  const validRate = isValidNonNegative(inputs.hourlyLabourCost) ? inputs.hourlyLabourCost : null;
  const validOther = isValidNonNegative(inputs.otherOperatingCosts) ? inputs.otherOperatingCosts : null;
  const validReduction =
    typeof inputs.hoursReductionPct === 'number' &&
    Number.isFinite(inputs.hoursReductionPct) &&
    inputs.hoursReductionPct >= 0 &&
    inputs.hoursReductionPct <= 100
      ? inputs.hoursReductionPct
      : null;

  const validLicensing = isValidNonNegative(inputs.aiLicensingCost) ? inputs.aiLicensingCost : null;
  const validTraining = isValidNonNegative(inputs.trainingCost) ? inputs.trainingCost : null;
  const validImpl = isValidNonNegative(inputs.implementationCost) ? inputs.implementationCost : null;
  const validMonths =
    isValidNonNegative(inputs.engagementMonths) && inputs.engagementMonths > 0
      ? inputs.engagementMonths
      : null;

  const traditionalLabourCost =
    validHours !== null && validRate !== null ? roundTo(validHours * validRate, 2) : null;

  const traditionalCost =
    traditionalLabourCost !== null && validOther !== null
      ? roundTo(traditionalLabourCost + validOther, 2)
      : null;

  const totalAiInvestment =
    validLicensing !== null && validTraining !== null && validImpl !== null
      ? roundTo(validLicensing + validTraining + validImpl, 2)
      : null;

  const aiAssistedHours =
    validHours !== null && validReduction !== null
      ? roundTo(validHours * (1 - validReduction / 100), 2)
      : null;

  const hoursSaved =
    validHours !== null && aiAssistedHours !== null ? roundTo(validHours - aiAssistedHours, 2) : null;

  const aiAssistedLabourCost =
    aiAssistedHours !== null && validRate !== null ? roundTo(aiAssistedHours * validRate, 2) : null;

  const aiAssistedCost =
    aiAssistedLabourCost !== null && totalAiInvestment !== null && validOther !== null
      ? roundTo(aiAssistedLabourCost + totalAiInvestment + validOther, 2)
      : null;

  const grossLabourSavings =
    traditionalLabourCost !== null && aiAssistedLabourCost !== null
      ? roundTo(traditionalLabourCost - aiAssistedLabourCost, 2)
      : null;

  const potentialSavings =
    traditionalCost !== null && aiAssistedCost !== null
      ? roundTo(traditionalCost - aiAssistedCost, 2)
      : null;

  const traditionalProfit =
    validRevenue !== null && traditionalCost !== null ? roundTo(validRevenue - traditionalCost, 2) : null;

  const aiAssistedProfit =
    validRevenue !== null && aiAssistedCost !== null ? roundTo(validRevenue - aiAssistedCost, 2) : null;

  const traditionalMarginPct =
    validRevenue !== null && traditionalProfit !== null
      ? roundTo((traditionalProfit / validRevenue) * 100, 2)
      : null;

  const aiAssistedMarginPct =
    validRevenue !== null && aiAssistedProfit !== null
      ? roundTo((aiAssistedProfit / validRevenue) * 100, 2)
      : null;

  const marginImprovementPp =
    aiAssistedMarginPct !== null && traditionalMarginPct !== null
      ? roundTo(aiAssistedMarginPct - traditionalMarginPct, 2)
      : null;

  const roiPct =
    potentialSavings !== null && totalAiInvestment !== null && totalAiInvestment > 0
      ? roundTo((potentialSavings / totalAiInvestment) * 100, 2)
      : null;

  const paybackMonths =
    grossLabourSavings !== null &&
    grossLabourSavings > 0 &&
    totalAiInvestment !== null &&
    totalAiInvestment > 0 &&
    validMonths !== null
      ? roundTo(validMonths * (totalAiInvestment / grossLabourSavings), 2)
      : null;

  const breakEvenHoursReductionPct =
    traditionalLabourCost !== null && traditionalLabourCost > 0 && totalAiInvestment !== null
      ? roundTo((totalAiInvestment / traditionalLabourCost) * 100, 2)
      : null;

  const breakEvenRevenue = aiAssistedCost;
  const maxViableAiBudget = grossLabourSavings;

  return {
    traditionalLabourCost,
    traditionalCost,
    aiAssistedHours,
    hoursSaved,
    aiAssistedLabourCost,
    totalAiInvestment,
    aiAssistedCost,
    grossLabourSavings,
    potentialSavings,
    traditionalProfit,
    aiAssistedProfit,
    traditionalMarginPct,
    aiAssistedMarginPct,
    marginImprovementPp,
    roiPct,
    paybackMonths,
    breakEvenHoursReductionPct,
    breakEvenRevenue,
    maxViableAiBudget,
    validationWarnings,
  };
}

export function buildCfoScenarioComparisons(inputs: CfoProjectInputs): CfoScenarioComparison[] {
  const baseReduction = isValidNonNegative(inputs.hoursReductionPct)
    ? Math.min(100, inputs.hoursReductionPct)
    : 0;

  const conservativeReduction = roundTo(Math.max(0, baseReduction * 0.5), 1);
  const optimisticReduction = roundTo(Math.min(75, Math.max(baseReduction, baseReduction * 1.5)), 1);

  const scaleCost = (v: number | null, factor: number): number | null =>
    isValidNonNegative(v) ? roundTo(v * factor, 2) : null;

  const conservativeInputs: CfoProjectInputs = {
    ...inputs,
    hoursReductionPct: conservativeReduction,
    aiLicensingCost: scaleCost(inputs.aiLicensingCost, 1.15),
    trainingCost: scaleCost(inputs.trainingCost, 1.15),
    implementationCost: scaleCost(inputs.implementationCost, 1.15),
  };

  const optimisticInputs: CfoProjectInputs = {
    ...inputs,
    hoursReductionPct: optimisticReduction,
    aiLicensingCost: scaleCost(inputs.aiLicensingCost, 0.9),
    trainingCost: scaleCost(inputs.trainingCost, 0.9),
    implementationCost: scaleCost(inputs.implementationCost, 0.9),
  };

  const conservativeMetrics = calculateCfoProjectEconomics(conservativeInputs);
  const moderateMetrics = calculateCfoProjectEconomics(inputs);
  const optimisticMetrics = calculateCfoProjectEconomics(optimisticInputs);

  return [
    {
      id: 'conservative',
      label: 'Conservative',
      assumptionsSummary: `${conservativeReduction}% hr reduction · +15% AI/training contingency`,
      hoursReductionPct: conservativeReduction,
      totalAiInvestment: conservativeMetrics.totalAiInvestment,
      metrics: conservativeMetrics,
    },
    {
      id: 'moderate',
      label: 'Moderate (Base)',
      assumptionsSummary: `${baseReduction}% hr reduction · Active CFO inputs`,
      hoursReductionPct: baseReduction,
      totalAiInvestment: moderateMetrics.totalAiInvestment,
      metrics: moderateMetrics,
    },
    {
      id: 'optimistic',
      label: 'Optimistic',
      assumptionsSummary: `${optimisticReduction}% hr reduction · -10% AI platform reuse`,
      hoursReductionPct: optimisticReduction,
      totalAiInvestment: optimisticMetrics.totalAiInvestment,
      metrics: optimisticMetrics,
    },
  ];
}

export function buildBreakEvenCurve(inputs: CfoProjectInputs): BreakEvenCurvePoint[] {
  const reductionSteps = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45];
  const baseMetrics = calculateCfoProjectEconomics(inputs);
  if (baseMetrics.traditionalCost === null) {
    return [];
  }

  return reductionSteps.map((pct) => {
    const pointMetrics = calculateCfoProjectEconomics({
      ...inputs,
      hoursReductionPct: pct,
    });
    return {
      reductionPct: pct,
      label: `${pct}%`,
      traditionalCost: baseMetrics.traditionalCost ?? 0,
      aiAssistedCost: pointMetrics.aiAssistedCost ?? 0,
      netSavings: pointMetrics.potentialSavings ?? 0,
      traditionalMarginPct: pointMetrics.traditionalMarginPct,
      aiAssistedMarginPct: pointMetrics.aiAssistedMarginPct,
    };
  });
}

export function buildSensitivityMatrix(inputs: CfoProjectInputs): SensitivityMatrix | null {
  if (!isValidNonNegative(inputs.hourlyLabourCost) || !isValidNonNegative(inputs.hoursReductionPct)) {
    return null;
  }

  const baseRate = inputs.hourlyLabourCost;
  const baseReduction = Math.min(100, inputs.hoursReductionPct);

  const rateFactors = [
    { label: '-20% Rate', rate: roundTo(baseRate * 0.8, 2) },
    { label: '-10% Rate', rate: roundTo(baseRate * 0.9, 2) },
    { label: 'Base Rate', rate: roundTo(baseRate, 2) },
    { label: '+10% Rate', rate: roundTo(baseRate * 1.1, 2) },
    { label: '+20% Rate', rate: roundTo(baseRate * 1.2, 2) },
  ];

  const offsets = [-10, -5, 0, 5, 10];
  const reductionPoints = Array.from(
    new Set(offsets.map((delta) => roundTo(Math.min(80, Math.max(0, baseReduction + delta)), 1)))
  );

  const rows = reductionPoints.map((redPct) => ({
    reductionPct: redPct,
    label: `${redPct}%`,
    cells: rateFactors.map((rf) => {
      const m = calculateCfoProjectEconomics({
        ...inputs,
        hourlyLabourCost: rf.rate,
        hoursReductionPct: redPct,
      });
      return {
        hourlyRate: rf.rate,
        reductionPct: redPct,
        netSavings: m.potentialSavings,
        aiAssistedMarginPct: m.aiAssistedMarginPct,
      };
    }),
  }));

  return {
    rateFactors,
    reductionPoints,
    rows,
  };
}
