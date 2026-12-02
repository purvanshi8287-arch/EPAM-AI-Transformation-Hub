import React, { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ClaimTagBadge, SectionCard } from '../ui/HubPrimitives';
import type {
  BreakEvenCurvePoint,
  CfoProjectMetrics,
  CfoScenarioComparison,
  SensitivityMatrix,
} from '../../utils/cfoFinancialModel';

interface CfoAnalyticsSectionProps {
  darkMode: boolean;
  metrics: CfoProjectMetrics;
  scenarios: CfoScenarioComparison[];
  breakEvenCurve: BreakEvenCurvePoint[];
  sensitivityMatrix: SensitivityMatrix | null;
  currentReductionPct: number | null;
  currentHourlyRate: number | null;
  onApplyScenario: (scenarioId: CfoScenarioComparison['id']) => void;
}

export function formatCurrencyOrNA(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return 'N/A';
  const sign = value < 0 ? '-' : '';
  return `${sign}$${Math.abs(value).toLocaleString('en-US', {
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatPercentOrNA(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return 'N/A';
  return `${value.toFixed(2)}%`;
}

export const CfoAnalyticsSection: React.FC<CfoAnalyticsSectionProps> = ({
  darkMode,
  metrics,
  scenarios,
  breakEvenCurve,
  sensitivityMatrix,
  currentReductionPct,
  currentHourlyRate,
  onApplyScenario,
}) => {
  const [sensitivityView, setSensitivityView] = useState<'savings' | 'margin'>('savings');

  const gridStroke = darkMode ? '#1E293B' : '#E2E8F0';
  const axisTick = darkMode ? '#94A3B8' : '#475569';
  const tooltipBg = darkMode ? '#0F1B2D' : '#FFFFFF';
  const tooltipBorder = darkMode ? '#334155' : '#CBD5E1';
  const legendColor = darkMode ? '#E2E8F0' : '#334155';
  const traditionalColor = darkMode ? '#64748B' : '#0B192C';

  const scenarioChartData = scenarios.map((sc) => ({
    name: sc.label,
    aiAssistedCost: sc.metrics.aiAssistedCost ?? 0,
    netSavings: sc.metrics.potentialSavings ?? 0,
    marginPct: sc.metrics.aiAssistedMarginPct ?? 0,
  }));

  return (
    <div className="space-y-6">
      {/* Conservative / Moderate / Optimistic Scenarios */}
      <SectionCard
        title="Scenario Comparison: Conservative, Moderate & Optimistic"
        subtitle="Dynamically modeled from your current revenue, hours, labour rate, and AI expenses."
        headerRight={<ClaimTagBadge tag="ASSUMED" evidenceRef="Sensitivity Model" />}
      >
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5 h-64 w-full" data-testid="cfo-scenario-chart">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={scenarioChartData} margin={{ top: 10, right: 16, left: 4, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis dataKey="name" tick={{ fill: axisTick, fontSize: 11 }} />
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
                <Legend wrapperStyle={{ fontSize: '11px', color: legendColor }} />
                <Bar
                  dataKey="aiAssistedCost"
                  name="AI-Assisted Cost ($)"
                  fill={traditionalColor}
                  radius={[4, 4, 0, 0]}
                  barSize={26}
                />
                <Bar
                  dataKey="netSavings"
                  name="Net Savings ($)"
                  fill="#00A8E8"
                  radius={[4, 4, 0, 0]}
                  barSize={26}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="lg:col-span-7 overflow-x-auto">
            <table className="w-full text-left text-xs" data-testid="cfo-scenario-table">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="py-2 pr-2 font-semibold">Scenario</th>
                  <th className="py-2 px-2 text-right font-semibold">Hr Cut</th>
                  <th className="py-2 px-2 text-right font-semibold">AI Cost</th>
                  <th className="py-2 px-2 text-right font-semibold">Savings</th>
                  <th className="py-2 px-2 text-right font-semibold">AI Margin</th>
                  <th className="py-2 px-2 text-right font-semibold">ROI</th>
                  <th className="py-2 pl-2 text-right font-semibold">Apply</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {scenarios.map((sc) => {
                  const savings = sc.metrics.potentialSavings;
                  return (
                    <tr key={sc.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-2.5 pr-2">
                        <div className="font-semibold text-[#0B192C] dark:text-white">{sc.label}</div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {sc.assumptionsSummary}
                        </div>
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                        {sc.hoursReductionPct !== null ? `${sc.hoursReductionPct}%` : 'N/A'}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                        {formatCurrencyOrNA(sc.metrics.aiAssistedCost)}
                      </td>
                      <td
                        className={`py-2.5 px-2 text-right font-mono font-semibold tabular-nums ${
                          savings !== null && savings > 0
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : savings !== null && savings < 0
                              ? 'text-rose-700 dark:text-rose-400'
                              : ''
                        }`}
                      >
                        {formatCurrencyOrNA(savings)}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                        {formatPercentOrNA(sc.metrics.aiAssistedMarginPct)}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                        {formatPercentOrNA(sc.metrics.roiPct)}
                      </td>
                      <td className="py-2.5 pl-2 text-right">
                        <button
                          type="button"
                          onClick={() => onApplyScenario(sc.id)}
                          className="rounded border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-[#0B192C] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap"
                        >
                          Load
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </SectionCard>

      {/* Break-Even + Sensitivity Analysis */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <SectionCard
          title="Break-Even Analysis (Cost Crossover)"
          subtitle="Minimum hour reduction required for gross labour savings to cover total AI & training investment."
          headerRight={<ClaimTagBadge tag="SYNTHETIC" />}
          className="lg:col-span-6"
        >
          <div className="mb-4 grid grid-cols-3 gap-3 border-b border-slate-200 pb-3 text-xs dark:border-slate-800">
            <div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Break-Even Hr Cut</div>
              <div className="mt-0.5 font-mono text-base font-bold tabular-nums text-[#0077B6] dark:text-[#38BDF8]">
                {formatPercentOrNA(metrics.breakEvenHoursReductionPct)}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Break-Even Revenue</div>
              <div className="mt-0.5 font-mono text-base font-bold tabular-nums text-[#0B192C] dark:text-white">
                {formatCurrencyOrNA(metrics.breakEvenRevenue)}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Max Viable AI Spend</div>
              <div className="mt-0.5 font-mono text-base font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                {formatCurrencyOrNA(metrics.maxViableAiBudget)}
              </div>
            </div>
          </div>

          {breakEvenCurve.length === 0 ? (
            <div className="flex h-60 items-center justify-center text-xs text-slate-500 dark:text-slate-400">
              Enter valid non-negative hours and hourly rate to plot break-even crossover.
            </div>
          ) : (
            <div className="h-64 w-full" data-testid="cfo-breakeven-chart">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={breakEvenCurve} margin={{ top: 10, right: 16, left: 6, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: axisTick, fontSize: 11 }} />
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
                  <Legend wrapperStyle={{ fontSize: '11px', color: legendColor }} />
                  <Line
                    type="monotone"
                    dataKey="traditionalCost"
                    name="Traditional Cost ($)"
                    stroke={darkMode ? '#94A3B8' : '#0B192C'}
                    strokeWidth={2}
                    strokeDasharray="5 4"
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="aiAssistedCost"
                    name="AI-Assisted Cost ($)"
                    stroke="#00A8E8"
                    strokeWidth={2.5}
                    dot={{ r: 3 }}
                  />
                  {currentReductionPct !== null && (
                    <ReferenceLine
                      x={`${Math.round(currentReductionPct / 5) * 5}%`}
                      stroke="#F59E0B"
                      strokeDasharray="3 3"
                    />
                  )}
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </SectionCard>

        <SectionCard
          title="2D Sensitivity Analysis (Hour Reduction vs. Hourly Rate)"
          subtitle="Stress-tests savings and profitability across ±10 pp AI efficiency and ±20% labour rate shifts."
          className="lg:col-span-6"
          headerRight={
            <div className="inline-flex rounded-md border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setSensitivityView('savings')}
                className={`rounded px-2 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  sensitivityView === 'savings'
                    ? 'bg-white text-[#0B192C] shadow-xs dark:bg-[#0B192C] dark:text-white'
                    : 'text-slate-600 hover:text-[#0B192C] dark:text-slate-300'
                }`}
              >
                Net Savings ($)
              </button>
              <button
                type="button"
                onClick={() => setSensitivityView('margin')}
                className={`rounded px-2 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  sensitivityView === 'margin'
                    ? 'bg-white text-[#0B192C] shadow-xs dark:bg-[#0B192C] dark:text-white'
                    : 'text-slate-600 hover:text-[#0B192C] dark:text-slate-300'
                }`}
              >
                AI Margin (%)
              </button>
            </div>
          }
        >
          {!sensitivityMatrix ? (
            <div className="flex h-64 items-center justify-center text-xs text-slate-500 dark:text-slate-400">
              Enter valid hourly labour cost and hour reduction percentage to inspect sensitivity matrix.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-center text-xs" data-testid="cfo-sensitivity-matrix">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    <th className="py-2 pr-2 text-left font-semibold">Hr Cut \ Rate</th>
                    {sensitivityMatrix.rateFactors.map((rf) => (
                      <th key={rf.label} className="py-2 px-1.5 font-semibold">
                        <div>{rf.label}</div>
                        <div className="font-mono text-[10px] font-normal">${rf.rate}/hr</div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {sensitivityMatrix.rows.map((row) => (
                    <tr key={row.reductionPct}>
                      <td className="py-2 pr-2 text-left font-mono font-semibold text-[#0B192C] dark:text-white">
                        {row.label}
                      </td>
                      {row.cells.map((cell) => {
                        const isBase =
                          currentReductionPct !== null &&
                          currentHourlyRate !== null &&
                          Math.abs(cell.reductionPct - currentReductionPct) < 0.05 &&
                          Math.abs(cell.hourlyRate - currentHourlyRate) < 0.05;

                        const metricValue =
                          sensitivityView === 'savings' ? cell.netSavings : cell.aiAssistedMarginPct;

                        const toneClass =
                          metricValue === null
                            ? 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                            : metricValue > 0
                              ? 'bg-emerald-50 text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200'
                              : metricValue < 0
                                ? 'bg-rose-50 text-rose-900 dark:bg-rose-950/50 dark:text-rose-200'
                                : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200';

                        return (
                          <td key={`${row.reductionPct}-${cell.hourlyRate}`} className="p-1">
                            <div
                              className={`rounded px-1.5 py-1.5 font-mono text-[11px] font-medium tabular-nums ${toneClass} ${
                                isBase ? 'ring-2 ring-[#00A8E8]' : ''
                              }`}
                            >
                              {sensitivityView === 'savings'
                                ? formatCurrencyOrNA(cell.netSavings)
                                : formatPercentOrNA(cell.aiAssistedMarginPct)}
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="mt-2.5 text-[11px] text-slate-500 dark:text-slate-400">
                Highlighted cell marks active inputs ({currentReductionPct ?? 'N/A'}% reduction @ $
                {currentHourlyRate ?? 'N/A'}/hr). Positive values indicate profitable AI economics.
              </p>
            </div>
          )}
        </SectionCard>
      </div>
    </div>
  );
};
