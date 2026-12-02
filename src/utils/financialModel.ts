import type { AnnualFinancialRecord } from '../types/hub';

export const HISTORICAL_FINANCIALS: AnnualFinancialRecord[] = [
  {
    fiscalYear: 'FY2023',
    revenueM: 4690.5,
    operatingIncomeM: 501.2,
    operatingMarginPct: 10.7,
    evidenceRef: 'E03 (FY2025 Form 10-K, Items 7–8)',
    claimTag: 'VERIFIED',
    note: 'Baseline pre-GenAI inflection revenue and operating margin.',
  },
  {
    fiscalYear: 'FY2024',
    revenueM: 4727.9,
    operatingIncomeM: 544.6,
    operatingMarginPct: 11.5,
    evidenceRef: 'E03 (FY2025 Form 10-K, Items 7–8)',
    claimTag: 'VERIFIED',
    note: 'Peak 3-year operating margin (+0.8 pp YoY) despite modest 0.8% top-line growth.',
  },
  {
    fiscalYear: 'FY2025',
    revenueM: 5457.1,
    operatingIncomeM: 520.0,
    operatingMarginPct: 9.5,
    headcount: 62850,
    evidenceRef: 'E03 & E04 (FY2025 Form 10-K & 19 Feb 2026 Results)',
    claimTag: 'VERIFIED',
    note: 'Revenue grew +15.4% YoY while operating margin compressed -2.0 pp to 9.5%. No causal link to AI bottlenecks is assumed.',
  },
];

export interface SimulationInputs {
  aiServiceMixPct: number; // % of revenue from AI-enabled & cloud modernization services (15 - 65)
  deliveryProductivityLiftPct: number; // % engineering velocity / effort efficiency gain (0 - 35)
  reskillingInvestmentM: number; // Annual reskilling & enablement investment in $M (10 - 150)
  pricingPressurePct: number; // Competitive rate compression on traditional T&M services (0 - 12)
  annualRevenueGrowthPct: number; // Baseline annual revenue growth rate % (2 - 20)
}

export interface ProjectedYear {
  year: string;
  revenueM: number;
  operatingIncomeM: number;
  operatingMarginPct: number;
  aiRevenueM: number;
  traditionalRevenueM: number;
  productivitySavingsM: number;
  reskillingCostM: number;
}

export interface SimulationSummary {
  projections: ProjectedYear[];
  fy2028RevenueM: number;
  fy2028OperatingIncomeM: number;
  fy2028MarginPct: number;
  marginDeltaVsFy2025Pp: number;
  netDeliveryEfficiencyIndex: number;
}

export function calculateOperatingMargin(revenueM: number, operatingIncomeM: number): number {
  if (revenueM <= 0) return 0;
  return Number(((operatingIncomeM / revenueM) * 100).toFixed(1));
}

export function calculateYoYGrowthPct(previous: number, current: number): number {
  if (previous <= 0) return 0;
  return Number((((current - previous) / previous) * 100).toFixed(1));
}

export function simulateFinancialScenario(inputs: SimulationInputs): SimulationSummary {
  const baseRevenue = 5457.1; // FY2025 verified
  const baseMarginFraction = 0.0953; // 520.0 / 5457.1

  const clamp = (val: number, min: number, max: number) => Math.min(max, Math.max(min, val));
  const aiMix = clamp(inputs.aiServiceMixPct, 10, 75) / 100;
  const prodLift = clamp(inputs.deliveryProductivityLiftPct, 0, 40) / 100;
  const reskillInvest = clamp(inputs.reskillingInvestmentM, 0, 200);
  const priceCompression = clamp(inputs.pricingPressurePct, 0, 15) / 100;
  const revGrowth = clamp(inputs.annualRevenueGrowthPct, 0, 25) / 100;

  const years = ['FY2026E', 'FY2027E', 'FY2028E'];
  const projections: ProjectedYear[] = [];

  let prevRev = baseRevenue;

  years.forEach((year, idx) => {
    const stepFactor = (idx + 1) / 3;
    // AI mix ramps gradually toward target over 3 years
    const effectiveAiMix = 0.22 + (aiMix - 0.22) * stepFactor;
    const effectiveRevenue = Number((prevRev * (1 + revGrowth)).toFixed(1));
    const aiRevenueM = Number((effectiveRevenue * effectiveAiMix).toFixed(1));
    const traditionalRevenueM = Number((effectiveRevenue - aiRevenueM).toFixed(1));

    // Productivity gain yields margin protection, partially offset by pricing compression on traditional services and reskilling OpEx
    const baseOperatingIncome = effectiveRevenue * baseMarginFraction;
    const productivitySavingsM = Number(
      (effectiveRevenue * 0.62 * prodLift * 0.14 * stepFactor).toFixed(1)
    );
    const aiMixMarginPremiumM = Number((aiRevenueM * 0.032 * stepFactor).toFixed(1));
    const priceErosionM = Number((traditionalRevenueM * priceCompression * 0.28 * stepFactor).toFixed(1));
    const annualReskillingDragM = Number((reskillInvest * (1 - 0.15 * idx)).toFixed(1));

    const operatingIncomeM = Number(
      Math.max(
        0,
        baseOperatingIncome + productivitySavingsM + aiMixMarginPremiumM - priceErosionM - annualReskillingDragM * 0.35
      ).toFixed(1)
    );

    const operatingMarginPct = calculateOperatingMargin(effectiveRevenue, operatingIncomeM);

    projections.push({
      year,
      revenueM: effectiveRevenue,
      operatingIncomeM,
      operatingMarginPct,
      aiRevenueM,
      traditionalRevenueM,
      productivitySavingsM,
      reskillingCostM: annualReskillingDragM,
    });

    prevRev = effectiveRevenue;
  });

  const last = projections[projections.length - 1];
  const marginDeltaVsFy2025Pp = Number((last.operatingMarginPct - 9.5).toFixed(1));
  const netDeliveryEfficiencyIndex = Number(
    (100 + inputs.deliveryProductivityLiftPct * 0.85 - inputs.pricingPressurePct * 1.1).toFixed(1)
  );

  return {
    projections,
    fy2028RevenueM: last.revenueM,
    fy2028OperatingIncomeM: last.operatingIncomeM,
    fy2028MarginPct: last.operatingMarginPct,
    marginDeltaVsFy2025Pp,
    netDeliveryEfficiencyIndex,
  };
}
