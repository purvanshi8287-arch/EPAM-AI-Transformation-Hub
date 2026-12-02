import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { RefreshCw, RotateCcw } from 'lucide-react';
import {
  CfoAnalyticsSection,
  formatCurrencyOrNA,
  formatPercentOrNA,
} from '../components/simulator/CfoAnalyticsSection';
import { ClaimTagBadge, KpiCard, PageHeader, SectionCard } from '../components/ui/HubPrimitives';
import { useProjectHub } from '../context/ProjectHubContext';
import {
  SYNTHETIC_CFO_TEST_CASE,
  buildBreakEvenCurve,
  buildCfoScenarioComparisons,
  buildSensitivityMatrix,
  type CfoProjectInputs,
  type CfoScenarioComparison,
} from '../utils/cfoFinancialModel';
import {
  HISTORICAL_FINANCIALS,
  simulateFinancialScenario,
  type SimulationInputs,
} from '../utils/financialModel';

interface FinancialProfitabilitySimulatorProps {
  darkMode: boolean;
}

const MACRO_PRESETS: Record<string, { label: string; inputs: SimulationInputs }> = {
  conservative: {
    label: 'Conservative',
    inputs: {
      aiServiceMixPct: 28,
      deliveryProductivityLiftPct: 8,
      reskillingInvestmentM: 35,
      pricingPressurePct: 6,
      annualRevenueGrowthPct: 7,
    },
  },
  balanced: {
    label: 'Moderate',
    inputs: {
      aiServiceMixPct: 44,
      deliveryProductivityLiftPct: 18,
      reskillingInvestmentM: 55,
      pricingPressurePct: 4,
      annualRevenueGrowthPct: 11,
    },
  },
  accelerated: {
    label: 'Optimistic',
    inputs: {
      aiServiceMixPct: 58,
      deliveryProductivityLiftPct: 28,
      reskillingInvestmentM: 75,
      pricingPressurePct: 3,
      annualRevenueGrowthPct: 14,
    },
  },
};

interface SliderInputSpec {
  id: string;
  key: keyof CfoProjectInputs;
  label: string;
  min: number;
  max: number;
  step: number;
  prefix?: string;
  suffix?: string;
}

const CFO_INPUT_CONTROLS: SliderInputSpec[] = [
  {
    id: 'cfo-revenue',
    key: 'projectRevenue',
    label: 'Project Revenue ($)',
    min: 0,
    max: 500000,
    step: 1000,
    prefix: '$',
  },
  {
    id: 'cfo-hours',
    key: 'developmentHours',
    label: 'Traditional Working Hours',
    min: 0,
    max: 10000,
    step: 50,
    suffix: ' hrs',
  },
  {
    id: 'cfo-rate',
    key: 'hourlyLabourCost',
    label: 'Hourly Labour Cost ($/hr)',
    min: 0,
    max: 250,
    step: 5,
    prefix: '$',
    suffix: '/hr',
  },
  {
    id: 'cfo-reduction',
    key: 'hoursReductionPct',
    label: 'Estimated Reduction in Working Hours (%)',
    min: 0,
    max: 75,
    step: 1,
    suffix: '%',
  },
  {
    id: 'cfo-licensing',
    key: 'aiLicensingCost',
    label: 'AI Licensing Expenses ($)',
    min: 0,
    max: 50000,
    step: 250,
    prefix: '$',
  },
  {
    id: 'cfo-training',
    key: 'trainingCost',
    label: 'Workforce Training Cost ($)',
    min: 0,
    max: 50000,
    step: 250,
    prefix: '$',
  },
  {
    id: 'cfo-impl',
    key: 'implementationCost',
    label: 'Implementation Expenses ($)',
    min: 0,
    max: 50000,
    step: 250,
    prefix: '$',
  },
  {
    id: 'cfo-other',
    key: 'otherOperatingCosts',
    label: 'Other Operating Costs ($)',
    min: 0,
    max: 50000,
    step: 250,
    prefix: '$',
  },
  {
    id: 'cfo-months',
    key: 'engagementMonths',
    label: 'Delivery Horizon (Months for Payback)',
    min: 0,
    max: 36,
    step: 1,
    suffix: ' mo',
  },
];

export const FinancialProfitabilitySimulator: React.FC<FinancialProfitabilitySimulatorProps> = ({
  darkMode,
}) => {
  const {
    activeProject,
    serviceLines,
    reskillingSummary,
    cfoInputs,
    setCfoInputs,
    cfoMetrics,
  } = useProjectHub();

  const [viewMode, setViewMode] = useState<'project' | 'macro'>('project');
  const [comparisonLens, setComparisonLens] = useState<'cost' | 'margin'>('cost');
  const [macroInputs, setMacroInputs] = useState<SimulationInputs>(MACRO_PRESETS.balanced.inputs);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const scenarios = useMemo(() => buildCfoScenarioComparisons(cfoInputs), [cfoInputs]);
  const breakEvenCurve = useMemo(() => buildBreakEvenCurve(cfoInputs), [cfoInputs]);
  const sensitivityMatrix = useMemo(() => buildSensitivityMatrix(cfoInputs), [cfoInputs]);
  const macroSummary = useMemo(() => simulateFinancialScenario(macroInputs), [macroInputs]);

  const updateCfoField = (key: keyof CfoProjectInputs, rawValue: string) => {
    if (rawValue.trim() === '') {
      setCfoInputs((prev) => ({ ...prev, [key]: null }));
      return;
    }
    const parsed = Number(rawValue);
    setCfoInputs((prev) => ({
      ...prev,
      [key]: Number.isFinite(parsed) ? parsed : null,
    }));
  };

  const handleLoadTestCase = () => {
    setCfoInputs(SYNTHETIC_CFO_TEST_CASE);
    setStatusNotice(
      'Loaded verified synthetic test case ($80,000 revenue, 1,000 hrs, $60/hr, 20% cut, $7,000 AI/training).'
    );
  };

  const handleApplyScenarioPreset = (scenarioId: CfoScenarioComparison['id']) => {
    const baseReduction = Math.max(0, cfoInputs.hoursReductionPct ?? 20);
    if (scenarioId === 'conservative') {
      setCfoInputs((prev) => ({
        ...prev,
        hoursReductionPct: Number((baseReduction * 0.5).toFixed(1)),
        aiLicensingCost: prev.aiLicensingCost !== null ? Math.round(prev.aiLicensingCost * 1.15) : 0,
        trainingCost: prev.trainingCost !== null ? Math.round(prev.trainingCost * 1.15) : 0,
        implementationCost:
          prev.implementationCost !== null ? Math.round(prev.implementationCost * 1.15) : 0,
      }));
      setStatusNotice('Applied Conservative scenario assumptions to live inputs.');
    } else if (scenarioId === 'moderate') {
      setCfoInputs((prev) => ({
        ...prev,
        hoursReductionPct: 20,
        aiLicensingCost: 3000,
        trainingCost: 2500,
        implementationCost: 1500,
      }));
      setStatusNotice('Applied Moderate baseline AI efficiency & cost assumptions.');
    } else {
      setCfoInputs((prev) => ({
        ...prev,
        hoursReductionPct: Number(Math.min(75, Math.max(baseReduction, baseReduction * 1.5)).toFixed(1)),
        aiLicensingCost: prev.aiLicensingCost !== null ? Math.round(prev.aiLicensingCost * 0.9) : 0,
        trainingCost: prev.trainingCost !== null ? Math.round(prev.trainingCost * 0.9) : 0,
        implementationCost:
          prev.implementationCost !== null ? Math.round(prev.implementationCost * 0.9) : 0,
      }));
      setStatusNotice('Applied Optimistic scenario assumptions to live inputs.');
    }
  };

  const handleSyncActiveProject = () => {
    const aiCloudMix = serviceLines
      .filter((l) => l.category === 'AI-Native & GenAI' || l.category === 'Cloud & Platform')
      .reduce((sum, l) => sum + l.targetSharePct, 0);
    const estReskillSpendM = Math.min(
      150,
      Math.max(15, Math.round((reskillingSummary.totalTrainingHours * 65) / 1_000_000))
    );
    const aiLift =
      activeProject.aiRequirementLevel === 'Autonomous AI Platform'
        ? 25
        : activeProject.aiRequirementLevel === 'RAG & Enterprise Agents'
          ? 20
          : 12;

    setMacroInputs((prev) => ({
      ...prev,
      aiServiceMixPct: Math.min(65, Math.max(15, aiCloudMix)),
      deliveryProductivityLiftPct: aiLift,
      reskillingInvestmentM: estReskillSpendM,
    }));

    // Scale active project budget ($M) cleanly into project-level CFO inputs
    const scaledRevenue = Math.round(activeProject.budgetM * 10_000);
    const estHours = Math.max(400, Math.round((scaledRevenue * 0.72) / 65));
    setCfoInputs({
      projectRevenue: scaledRevenue,
      developmentHours: estHours,
      hourlyLabourCost: 65,
      aiLicensingCost: Math.round(scaledRevenue * 0.035),
      trainingCost: Math.round(scaledRevenue * 0.028),
      implementationCost: Math.round(scaledRevenue * 0.022),
      otherOperatingCosts: 0,
      hoursReductionPct: aiLift,
      engagementMonths: activeProject.targetTimelineMonths,
    });
    setStatusNotice(
      `Synchronized with "${activeProject.name}" (${activeProject.aiRequirementLevel}, ${activeProject.targetTimelineMonths} mo horizon).`
    );
  };

  const combinedMacroSeries = useMemo(() => {
    const hist = HISTORICAL_FINANCIALS.map((h) => ({
      period: h.fiscalYear,
      revenueM: h.revenueM,
      operatingIncomeM: h.operatingIncomeM,
      operatingMarginPct: h.operatingMarginPct,
    }));
    const proj = macroSummary.projections.map((p) => ({
      period: p.year,
      revenueM: p.revenueM,
      operatingIncomeM: p.operatingIncomeM,
      operatingMarginPct: p.operatingMarginPct,
    }));
    return [...hist, ...proj];
  }, [macroSummary]);

  const costComparisonData = [
    {
      model: 'Traditional Delivery',
      labourCost: cfoMetrics.traditionalLabourCost ?? 0,
      aiInvestment: 0,
      otherCosts: cfoInputs.otherOperatingCosts ?? 0,
      netProfit: Math.max(0, cfoMetrics.traditionalProfit ?? 0),
    },
    {
      model: 'AI-Assisted Delivery',
      labourCost: cfoMetrics.aiAssistedLabourCost ?? 0,
      aiInvestment: cfoMetrics.totalAiInvestment ?? 0,
      otherCosts: cfoInputs.otherOperatingCosts ?? 0,
      netProfit: Math.max(0, cfoMetrics.aiAssistedProfit ?? 0),
    },
  ];

  const marginComparisonData = [
    {
      metric: 'Traditional Margin',
      pct: cfoMetrics.traditionalMarginPct ?? 0,
    },
    {
      metric: 'AI-Assisted Margin',
      pct: cfoMetrics.aiAssistedMarginPct ?? 0,
    },
    {
      metric: 'Margin Lift (pp)',
      pct: cfoMetrics.marginImprovementPp ?? 0,
    },
    {
      metric: 'Break-Even Hr Cut',
      pct: cfoMetrics.breakEvenHoursReductionPct ?? 0,
    },
  ];

  const gridStroke = darkMode ? '#1E293B' : '#E2E8F0';
  const axisTick = darkMode ? '#94A3B8' : '#475569';
  const tooltipBg = darkMode ? '#0F1B2D' : '#FFFFFF';
  const tooltipBorder = darkMode ? '#334155' : '#CBD5E1';
  const revenueBarColor = darkMode ? '#3B82F6' : '#0B192C';
  const legendColor = darkMode ? '#E2E8F0' : '#334155';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Financial and Profitability Simulator"
        description="CFO decision-support model comparing traditional vs. AI-assisted project economics, ROI, payback, break-even thresholds, and 3-year EPAM margin sensitivity."
        claimTag="SYNTHETIC"
        evidenceRef="E03 Baseline + CFO Model"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-md border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setViewMode('project')}
                className={`rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  viewMode === 'project'
                    ? 'bg-white text-[#0B192C] shadow-xs dark:bg-[#0B192C] dark:text-white'
                    : 'text-slate-600 hover:text-[#0B192C] dark:text-slate-300'
                }`}
              >
                Project CFO Economics
              </button>
              <button
                type="button"
                onClick={() => setViewMode('macro')}
                className={`rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  viewMode === 'macro'
                    ? 'bg-white text-[#0B192C] shadow-xs dark:bg-[#0B192C] dark:text-white'
                    : 'text-slate-600 hover:text-[#0B192C] dark:text-slate-300'
                }`}
              >
                EPAM FY23–FY28E Model
              </button>
            </div>

            <button
              type="button"
              onClick={handleSyncActiveProject}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#0B192C] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#13294B] dark:bg-[#00A8E8] dark:text-[#09111E] whitespace-nowrap"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sync Active Project</span>
            </button>

            <button
              type="button"
              onClick={handleLoadTestCase}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-[#0B192C] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset Test Case ($80K)</span>
            </button>
          </div>
        }
      />

      {/* Strict Separation Disclosure */}
      <div className="rounded-md border border-slate-200 bg-white px-4 py-2.5 text-xs text-slate-700 dark:border-slate-800 dark:bg-[#0F1B2D] dark:text-slate-300">
        <strong className="font-semibold text-[#0B192C] dark:text-white">
          Simulation Boundary Disclosure:
        </strong>{' '}
        All project savings, margins, ROI, and payback figures below are synthetic sensitivity
        simulations for academic evaluation — never actual or forecasted EPAM corporate results.
        EPAM&apos;s verified Form 10-K (E03) FY2025 operating margin is{' '}
        <span className="font-mono font-semibold tabular-nums">9.5%</span> on{' '}
        <span className="font-mono font-semibold tabular-nums">$5,457.1M</span> revenue.
      </div>

      {statusNotice && (
        <div
          role="status"
          className="rounded-md border border-cyan-200 bg-cyan-50/80 px-4 py-2 text-xs text-cyan-900 dark:border-cyan-800/70 dark:bg-cyan-950/40 dark:text-cyan-200"
        >
          {statusNotice}
        </div>
      )}

      {viewMode === 'project' ? (
        <>
          {/* Validation Alert if invalid/zero inputs */}
          {cfoMetrics.validationWarnings.length > 0 && (
            <div
              role="alert"
              className="rounded-md border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
            >
              <span className="font-semibold">Input Validation:</span>{' '}
              {cfoMetrics.validationWarnings.join(' ')} Unavailable metrics render as N/A.
            </div>
          )}

          {/* Row 1: Primary CFO KPI Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              label="Traditional Project Cost"
              value={formatCurrencyOrNA(cfoMetrics.traditionalCost)}
              delta={
                cfoInputs.developmentHours !== null && cfoInputs.hourlyLabourCost !== null
                  ? `${cfoInputs.developmentHours.toLocaleString('en-US')} hrs @ $${cfoInputs.hourlyLabourCost}/hr`
                  : 'Incomplete inputs'
              }
              footnote="Traditional labour cost plus other operating expenses."
              claimTag="SYNTHETIC"
            />
            <KpiCard
              label="AI-Assisted Project Cost"
              value={formatCurrencyOrNA(cfoMetrics.aiAssistedCost)}
              delta={
                cfoMetrics.aiAssistedHours !== null && cfoMetrics.totalAiInvestment !== null
                  ? `${cfoMetrics.aiAssistedHours.toLocaleString('en-US')} hrs + ${formatCurrencyOrNA(cfoMetrics.totalAiInvestment)} AI`
                  : 'Incomplete inputs'
              }
              footnote="Reduced AI-assisted labour plus licensing, training, implementation & other costs."
              claimTag="SYNTHETIC"
            />
            <KpiCard
              label="Potential Net Savings"
              value={formatCurrencyOrNA(cfoMetrics.potentialSavings)}
              delta={
                cfoMetrics.grossLabourSavings !== null
                  ? `Gross labour saved: ${formatCurrencyOrNA(cfoMetrics.grossLabourSavings)}`
                  : undefined
              }
              deltaTone={
                cfoMetrics.potentialSavings === null
                  ? 'neutral'
                  : cfoMetrics.potentialSavings > 0
                    ? 'positive'
                    : cfoMetrics.potentialSavings < 0
                      ? 'negative'
                      : 'neutral'
              }
              footnote="Traditional project cost minus AI-assisted project cost."
              claimTag="ASSUMED"
            />
            <KpiCard
              label="Margin Improvement"
              value={
                cfoMetrics.marginImprovementPp !== null
                  ? `${cfoMetrics.marginImprovementPp >= 0 ? '+' : ''}${cfoMetrics.marginImprovementPp.toFixed(2)} pp`
                  : 'N/A'
              }
              delta={
                cfoMetrics.traditionalMarginPct !== null && cfoMetrics.aiAssistedMarginPct !== null
                  ? `${cfoMetrics.traditionalMarginPct.toFixed(2)}% → ${cfoMetrics.aiAssistedMarginPct.toFixed(2)}%`
                  : 'Revenue required'
              }
              deltaTone={
                cfoMetrics.marginImprovementPp === null
                  ? 'neutral'
                  : cfoMetrics.marginImprovementPp > 0
                    ? 'positive'
                    : cfoMetrics.marginImprovementPp < 0
                      ? 'negative'
                      : 'neutral'
              }
              footnote="Percentage-point profitability lift from AI delivery efficiency."
              claimTag="ASSUMED"
            />
          </div>

          {/* Row 2: Secondary CFO Profitability & Return Ledger */}
          <SectionCard
            title="CFO Return & Profitability Indicators"
            subtitle="Automatically updates on every input change; unavailable ratios safely display N/A."
            headerRight={
              <div className="flex flex-wrap gap-1.5">
                {(['conservative', 'moderate', 'optimistic'] as const).map((id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleApplyScenarioPreset(id)}
                    className="rounded border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium capitalize text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    {id} Preset
                  </button>
                ))}
              </div>
            }
          >
            <div
              className="grid grid-cols-2 gap-4 divide-y divide-slate-100 sm:divide-y-0 sm:divide-x dark:divide-slate-800 lg:grid-cols-4"
              data-testid="cfo-ledger-strip"
            >
              <div className="pt-2 sm:pt-0 sm:pr-4">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Traditional Profit Margin
                </div>
                <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#0B192C] dark:text-white">
                  {formatPercentOrNA(cfoMetrics.traditionalMarginPct)}
                </div>
                <div className="mt-0.5 font-mono text-xs text-slate-500 dark:text-slate-400">
                  Profit: {formatCurrencyOrNA(cfoMetrics.traditionalProfit)}
                </div>
              </div>

              <div className="pt-2 sm:pt-0 sm:px-4">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  AI-Assisted Profit Margin
                </div>
                <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#0077B6] dark:text-[#38BDF8]">
                  {formatPercentOrNA(cfoMetrics.aiAssistedMarginPct)}
                </div>
                <div className="mt-0.5 font-mono text-xs text-slate-500 dark:text-slate-400">
                  Profit: {formatCurrencyOrNA(cfoMetrics.aiAssistedProfit)}
                </div>
              </div>

              <div className="pt-2 sm:pt-0 sm:px-4">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  AI Investment ROI
                </div>
                <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                  {formatPercentOrNA(cfoMetrics.roiPct)}
                </div>
                <div className="mt-0.5 font-mono text-xs text-slate-500 dark:text-slate-400">
                  AI Spend: {formatCurrencyOrNA(cfoMetrics.totalAiInvestment)}
                </div>
              </div>

              <div className="pt-2 sm:pt-0 sm:pl-4">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Payback Period
                </div>
                <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#0B192C] dark:text-white">
                  {cfoMetrics.paybackMonths !== null ? `${cfoMetrics.paybackMonths.toFixed(2)} mo` : 'N/A'}
                </div>
                <div className="mt-0.5 font-mono text-xs text-slate-500 dark:text-slate-400">
                  Break-even cut: {formatPercentOrNA(cfoMetrics.breakEvenHoursReductionPct)}
                </div>
              </div>
            </div>
          </SectionCard>

          {/* Main 12-Col Split: Editable Inputs + Sliders | Comparison Charts & Statement */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <SectionCard
              title="Project Financial & Efficiency Inputs"
              subtitle="Use numeric fields or sliders; changes recalculate every KPI and chart instantly."
              headerRight={<ClaimTagBadge tag="SYNTHETIC" />}
              className="lg:col-span-5"
            >
              <div className="space-y-3.5 text-xs">
                {CFO_INPUT_CONTROLS.map((ctrl) => {
                  const val = cfoInputs[ctrl.key];
                  const sliderVal =
                    val !== null && Number.isFinite(val)
                      ? Math.min(ctrl.max, Math.max(ctrl.min, val))
                      : ctrl.min;

                  return (
                    <div key={ctrl.id} className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <label
                          htmlFor={ctrl.id}
                          className="font-medium text-slate-700 dark:text-slate-300"
                        >
                          {ctrl.label}
                        </label>
                        <div className="flex items-center gap-1 shrink-0">
                          {ctrl.prefix && (
                            <span className="text-[11px] text-slate-400">{ctrl.prefix}</span>
                          )}
                          <input
                            id={ctrl.id}
                            type="number"
                            min={0}
                            step={ctrl.step}
                            value={val === null ? '' : val}
                            onChange={(e) => updateCfoField(ctrl.key, e.target.value)}
                            className="w-24 rounded border border-slate-300 bg-white px-2 py-1 text-right font-mono text-xs tabular-nums text-[#0B192C] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                          />
                          {ctrl.suffix && (
                            <span className="text-[11px] text-slate-400">{ctrl.suffix}</span>
                          )}
                        </div>
                      </div>
                      <input
                        aria-label={`${ctrl.label} slider`}
                        type="range"
                        min={ctrl.min}
                        max={ctrl.max}
                        step={ctrl.step}
                        value={sliderVal}
                        onChange={(e) => updateCfoField(ctrl.key, e.target.value)}
                        className="w-full accent-[#00A8E8]"
                      />
                    </div>
                  );
                })}
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3 text-xs dark:border-slate-800">
                <span className="text-slate-600 dark:text-slate-300">
                  Total AI &amp; Training Expenses:{' '}
                  <strong className="font-mono tabular-nums text-[#0B192C] dark:text-white">
                    {formatCurrencyOrNA(cfoMetrics.totalAiInvestment)}
                  </strong>
                </span>
                <span className="text-slate-600 dark:text-slate-300">
                  Hours Saved:{' '}
                  <strong className="font-mono tabular-nums text-[#0077B6] dark:text-[#38BDF8]">
                    {cfoMetrics.hoursSaved !== null ? `${cfoMetrics.hoursSaved.toLocaleString('en-US')} hrs` : 'N/A'}
                  </strong>
                </span>
              </div>
            </SectionCard>

            <div className="space-y-6 lg:col-span-7">
              <SectionCard
                title="Traditional vs. AI-Assisted Financial Comparison"
                subtitle="Switch between stacked Cost & Profit ($) and Margin & Break-Even (%) views."
                headerRight={
                  <div className="inline-flex rounded-md border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-slate-800">
                    <button
                      type="button"
                      onClick={() => setComparisonLens('cost')}
                      className={`rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                        comparisonLens === 'cost'
                          ? 'bg-white text-[#0B192C] shadow-xs dark:bg-[#0B192C] dark:text-white'
                          : 'text-slate-600 hover:text-[#0B192C] dark:text-slate-300'
                      }`}
                    >
                      Cost &amp; Profit ($)
                    </button>
                    <button
                      type="button"
                      onClick={() => setComparisonLens('margin')}
                      className={`rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                        comparisonLens === 'margin'
                          ? 'bg-white text-[#0B192C] shadow-xs dark:bg-[#0B192C] dark:text-white'
                          : 'text-slate-600 hover:text-[#0B192C] dark:text-slate-300'
                      }`}
                    >
                      Margins &amp; Lift (%)
                    </button>
                  </div>
                }
              >
                <div className="h-64 w-full" data-testid="cfo-comparison-chart">
                  <ResponsiveContainer width="100%" height="100%">
                    {comparisonLens === 'cost' ? (
                      <BarChart
                        data={costComparisonData}
                        margin={{ top: 10, right: 16, left: 6, bottom: 0 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                        <XAxis dataKey="model" tick={{ fill: axisTick, fontSize: 12 }} />
                        <YAxis
                          tick={{ fill: axisTick, fontSize: 11 }}
                          tickFormatter={(v) => `$${Math.round(v / 1000)}k`}
                        />
                        <Tooltip
                          formatter={(value: unknown) =>
                            typeof value === 'number' ? formatCurrencyOrNA(value) : String(value)
                          }
                          contentStyle={{
                            backgroundColor: tooltipBg,
                            borderColor: tooltipBorder,
                            borderRadius: '6px',
                            fontSize: '12px',
                            color: legendColor,
                          }}
                        />
                        <Legend wrapperStyle={{ fontSize: '12px', color: legendColor }} />
                        <Bar
                          dataKey="labourCost"
                          stackId="a"
                          name="Labour Cost ($)"
                          fill={revenueBarColor}
                          barSize={54}
                        />
                        <Bar
                          dataKey="aiInvestment"
                          stackId="a"
                          name="AI & Training ($)"
                          fill="#F59E0B"
                          barSize={54}
                        />
                        <Bar
                          dataKey="otherCosts"
                          stackId="a"
                          name="Other Costs ($)"
                          fill="#64748B"
                          barSize={54}
                        />
                        <Bar
                          dataKey="netProfit"
                          stackId="a"
                          name="Operating Profit ($)"
                          fill="#00A8E8"
                          radius={[4, 4, 0, 0]}
                          barSize={54}
                        />
                      </BarChart>
                    ) : (
                      <BarChart
                        data={marginComparisonData}
                        margin={{ top: 10, right: 16, left: 6, bottom: 0 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                        <XAxis dataKey="metric" tick={{ fill: axisTick, fontSize: 11 }} />
                        <YAxis tick={{ fill: axisTick, fontSize: 11 }} tickFormatter={(v) => `${v}%`} />
                        <Tooltip
                          formatter={(value: unknown) =>
                            typeof value === 'number' ? `${value.toFixed(2)}%` : String(value)
                          }
                          contentStyle={{
                            backgroundColor: tooltipBg,
                            borderColor: tooltipBorder,
                            borderRadius: '6px',
                            fontSize: '12px',
                            color: legendColor,
                          }}
                        />
                        <Bar
                          dataKey="pct"
                          name="Percentage / pp"
                          fill="#00A8E8"
                          radius={[4, 4, 0, 0]}
                          barSize={44}
                        />
                      </BarChart>
                    )}
                  </ResponsiveContainer>
                </div>
              </SectionCard>

              {/* CFO P&L Comparison Ledger */}
              <SectionCard
                title="Project P&L Comparison Ledger"
                subtitle="Line-by-line reconciliation of Traditional vs. AI-Assisted project economics."
              >
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs" data-testid="cfo-pnl-table">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                        <th className="py-2 pr-3 font-semibold">Line Item</th>
                        <th className="py-2 px-2 text-right font-semibold">Traditional</th>
                        <th className="py-2 px-2 text-right font-semibold">AI-Assisted</th>
                        <th className="py-2 pl-2 text-right font-semibold">Delta / Impact</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      <tr>
                        <td className="py-2 pr-3 font-medium">Project Revenue</td>
                        <td className="py-2 px-2 text-right font-mono tabular-nums">
                          {formatCurrencyOrNA(cfoInputs.projectRevenue)}
                        </td>
                        <td className="py-2 px-2 text-right font-mono tabular-nums">
                          {formatCurrencyOrNA(cfoInputs.projectRevenue)}
                        </td>
                        <td className="py-2 pl-2 text-right font-mono tabular-nums text-slate-500">$0</td>
                      </tr>
                      <tr>
                        <td className="py-2 pr-3 font-medium">Delivery Working Hours</td>
                        <td className="py-2 px-2 text-right font-mono tabular-nums">
                          {cfoInputs.developmentHours !== null
                            ? `${cfoInputs.developmentHours.toLocaleString('en-US')} hrs`
                            : 'N/A'}
                        </td>
                        <td className="py-2 px-2 text-right font-mono tabular-nums">
                          {cfoMetrics.aiAssistedHours !== null
                            ? `${cfoMetrics.aiAssistedHours.toLocaleString('en-US')} hrs`
                            : 'N/A'}
                        </td>
                        <td className="py-2 pl-2 text-right font-mono tabular-nums text-[#0077B6] dark:text-[#38BDF8]">
                          {cfoMetrics.hoursSaved !== null
                            ? `-${cfoMetrics.hoursSaved.toLocaleString('en-US')} hrs`
                            : 'N/A'}
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2 pr-3 font-medium">Labour Cost</td>
                        <td className="py-2 px-2 text-right font-mono tabular-nums">
                          {formatCurrencyOrNA(cfoMetrics.traditionalLabourCost)}
                        </td>
                        <td className="py-2 px-2 text-right font-mono tabular-nums">
                          {formatCurrencyOrNA(cfoMetrics.aiAssistedLabourCost)}
                        </td>
                        <td className="py-2 pl-2 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                          {cfoMetrics.grossLabourSavings !== null
                            ? `-${formatCurrencyOrNA(cfoMetrics.grossLabourSavings)}`
                            : 'N/A'}
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2 pr-3 font-medium">
                          AI Licensing + Training + Implementation
                        </td>
                        <td className="py-2 px-2 text-right font-mono tabular-nums">$0</td>
                        <td className="py-2 px-2 text-right font-mono tabular-nums">
                          {formatCurrencyOrNA(cfoMetrics.totalAiInvestment)}
                        </td>
                        <td className="py-2 pl-2 text-right font-mono tabular-nums text-amber-700 dark:text-amber-400">
                          {cfoMetrics.totalAiInvestment !== null
                            ? `+${formatCurrencyOrNA(cfoMetrics.totalAiInvestment)}`
                            : 'N/A'}
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2 pr-3 font-medium">Other Operating Costs</td>
                        <td className="py-2 px-2 text-right font-mono tabular-nums">
                          {formatCurrencyOrNA(cfoInputs.otherOperatingCosts)}
                        </td>
                        <td className="py-2 px-2 text-right font-mono tabular-nums">
                          {formatCurrencyOrNA(cfoInputs.otherOperatingCosts)}
                        </td>
                        <td className="py-2 pl-2 text-right font-mono tabular-nums text-slate-500">$0</td>
                      </tr>
                      <tr className="bg-slate-50/70 font-semibold dark:bg-slate-800/30">
                        <td className="py-2 pr-3 text-[#0B192C] dark:text-white">Total Project Cost</td>
                        <td className="py-2 px-2 text-right font-mono tabular-nums">
                          {formatCurrencyOrNA(cfoMetrics.traditionalCost)}
                        </td>
                        <td className="py-2 px-2 text-right font-mono tabular-nums">
                          {formatCurrencyOrNA(cfoMetrics.aiAssistedCost)}
                        </td>
                        <td className="py-2 pl-2 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                          {cfoMetrics.potentialSavings !== null
                            ? `Save ${formatCurrencyOrNA(cfoMetrics.potentialSavings)}`
                            : 'N/A'}
                        </td>
                      </tr>
                      <tr className="font-semibold">
                        <td className="py-2 pr-3 text-[#0B192C] dark:text-white">Profit Margin (%)</td>
                        <td className="py-2 px-2 text-right font-mono tabular-nums">
                          {formatPercentOrNA(cfoMetrics.traditionalMarginPct)}
                        </td>
                        <td className="py-2 px-2 text-right font-mono tabular-nums text-[#0077B6] dark:text-[#38BDF8]">
                          {formatPercentOrNA(cfoMetrics.aiAssistedMarginPct)}
                        </td>
                        <td className="py-2 pl-2 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                          {cfoMetrics.marginImprovementPp !== null
                            ? `${cfoMetrics.marginImprovementPp >= 0 ? '+' : ''}${cfoMetrics.marginImprovementPp.toFixed(2)} pp`
                            : 'N/A'}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </SectionCard>
            </div>
          </div>

          <CfoAnalyticsSection
            darkMode={darkMode}
            metrics={cfoMetrics}
            scenarios={scenarios}
            breakEvenCurve={breakEvenCurve}
            sensitivityMatrix={sensitivityMatrix}
            currentReductionPct={cfoInputs.hoursReductionPct}
            currentHourlyRate={cfoInputs.hourlyLabourCost}
            onApplyScenario={handleApplyScenarioPreset}
          />
        </>
      ) : (
        /* Preserved EPAM 3-Year Corporate Trajectory View */
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              label="Verified FY2025 Margin"
              value="9.5%"
              delta="$520.0M Op. Inc."
              footnote="Official FY2025 baseline on $5,457.1M consolidated revenue."
              claimTag="VERIFIED"
              evidenceRef="E03"
            />
            <KpiCard
              label="Simulated FY2028E Revenue"
              value={`$${macroSummary.fy2028RevenueM.toLocaleString('en-US')}M`}
              delta={`${macroInputs.annualRevenueGrowthPct}% CAGR`}
              deltaTone="positive"
              footnote="Illustrative 3-year top-line projection under current assumptions."
              claimTag="ASSUMED"
            />
            <KpiCard
              label="Simulated FY2028E Op. Margin"
              value={`${macroSummary.fy2028MarginPct.toFixed(1)}%`}
              delta={`${macroSummary.marginDeltaVsFy2025Pp >= 0 ? '+' : ''}${macroSummary.marginDeltaVsFy2025Pp} pp vs FY25`}
              deltaTone={macroSummary.marginDeltaVsFy2025Pp >= 0 ? 'positive' : 'negative'}
              footnote={`Projected FY2028E Operating Income: $${macroSummary.fy2028OperatingIncomeM.toLocaleString('en-US')}M.`}
              claimTag="ASSUMED"
            />
            <KpiCard
              label="Delivery Efficiency Index"
              value={`${macroSummary.netDeliveryEfficiencyIndex}`}
              footnote="Baseline = 100. Reflects productivity lift net of traditional pricing erosion."
              claimTag="PROPOSED"
            />
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <SectionCard
              title="Corporate Margin Levers"
              subtitle="Adjust EPAM-scale portfolio mix and reskilling assumptions."
              headerRight={
                <div className="flex gap-1">
                  {Object.entries(MACRO_PRESETS).map(([key, preset]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setMacroInputs(preset.inputs)}
                      className="rounded border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              }
              className="lg:col-span-4"
            >
              <div className="space-y-4 text-xs">
                {[
                  {
                    id: 'sim-ai-mix',
                    label: 'Target AI & Cloud Service Mix (%)',
                    value: macroInputs.aiServiceMixPct,
                    min: 15,
                    max: 65,
                    step: 1,
                    unit: '%',
                    key: 'aiServiceMixPct' as const,
                  },
                  {
                    id: 'sim-prod',
                    label: 'AI Delivery Productivity Lift (%)',
                    value: macroInputs.deliveryProductivityLiftPct,
                    min: 0,
                    max: 35,
                    step: 1,
                    unit: '%',
                    key: 'deliveryProductivityLiftPct' as const,
                  },
                  {
                    id: 'sim-reskill',
                    label: 'Annual Reskilling Investment ($M)',
                    value: macroInputs.reskillingInvestmentM,
                    min: 10,
                    max: 150,
                    step: 5,
                    unit: 'M',
                    key: 'reskillingInvestmentM' as const,
                  },
                  {
                    id: 'sim-price',
                    label: 'Legacy T&M Pricing Pressure (%)',
                    value: macroInputs.pricingPressurePct,
                    min: 0,
                    max: 12,
                    step: 1,
                    unit: '%',
                    key: 'pricingPressurePct' as const,
                  },
                  {
                    id: 'sim-growth',
                    label: 'Annual Revenue Growth Rate (%)',
                    value: macroInputs.annualRevenueGrowthPct,
                    min: 2,
                    max: 20,
                    step: 1,
                    unit: '%',
                    key: 'annualRevenueGrowthPct' as const,
                  },
                ].map((slider) => (
                  <div key={slider.id}>
                    <div className="mb-1 flex items-center justify-between">
                      <label htmlFor={slider.id} className="font-medium text-slate-700 dark:text-slate-300">
                        {slider.label}
                      </label>
                      <span className="font-mono font-semibold tabular-nums text-[#0077B6] dark:text-[#38BDF8]">
                        {slider.key === 'reskillingInvestmentM' ? `$${slider.value}M` : `${slider.value}${slider.unit}`}
                      </span>
                    </div>
                    <input
                      id={slider.id}
                      type="range"
                      min={slider.min}
                      max={slider.max}
                      step={slider.step}
                      value={slider.value}
                      onChange={(e) =>
                        setMacroInputs((prev) => ({
                          ...prev,
                          [slider.key]: Number(e.target.value),
                        }))
                      }
                      className="w-full accent-[#00A8E8]"
                    />
                  </div>
                ))}
              </div>
            </SectionCard>

            <SectionCard
              title="FY2023–FY2025 Verified Actuals vs. FY2026E–FY2028E Simulation"
              subtitle="Tracks consolidated revenue ($M), operating income ($M), and operating margin (%)."
              className="lg:col-span-8"
            >
              <div className="h-80 w-full" data-testid="simulator-chart">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={combinedMacroSeries} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                    <XAxis dataKey="period" tick={{ fill: axisTick, fontSize: 12 }} />
                    <YAxis yAxisId="left" tick={{ fill: axisTick, fontSize: 12 }} tickFormatter={(v) => `$${v}`} />
                    <YAxis
                      yAxisId="right"
                      orientation="right"
                      domain={[0, 16]}
                      tick={{ fill: axisTick, fontSize: 12 }}
                      tickFormatter={(v) => `${v}%`}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: tooltipBg,
                        borderColor: tooltipBorder,
                        borderRadius: '6px',
                        fontSize: '12px',
                        color: legendColor,
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px', color: legendColor }} />
                    <Bar yAxisId="left" dataKey="revenueM" name="Revenue ($M)" fill={revenueBarColor} radius={[4, 4, 0, 0]} barSize={30} />
                    <Bar yAxisId="left" dataKey="operatingIncomeM" name="Operating Income ($M)" fill="#00A8E8" radius={[4, 4, 0, 0]} barSize={30} />
                    <Line
                      yAxisId="right"
                      type="monotone"
                      dataKey="operatingMarginPct"
                      name="Operating Margin (%)"
                      stroke="#F59E0B"
                      strokeWidth={2.5}
                      dot={{ r: 4 }}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </SectionCard>
          </div>
        </div>
      )}
    </div>
  );
};
