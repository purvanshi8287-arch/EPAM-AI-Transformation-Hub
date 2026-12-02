import React, { useState } from 'react';
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight } from 'lucide-react';
import { ClaimTagBadge, KpiCard, PageHeader, SectionCard } from '../components/ui/HubPrimitives';
import { useProjectHub } from '../context/ProjectHubContext';
import type { PageId } from '../types/hub';
import { HISTORICAL_FINANCIALS, calculateYoYGrowthPct } from '../utils/financialModel';

interface ExecutiveDashboardProps {
  onNavigate: (page: PageId) => void;
  darkMode: boolean;
}

export const ExecutiveDashboard: React.FC<ExecutiveDashboardProps> = ({
  onNavigate,
  darkMode,
}) => {
  const { activeProject, serviceLines, computedReadiness, reskillingSummary } = useProjectHub();
  const [chartFocus, setChartFocus] = useState<'financials' | 'margin'>('financials');

  const fy24To25RevGrowth = calculateYoYGrowthPct(
    HISTORICAL_FINANCIALS[1].revenueM,
    HISTORICAL_FINANCIALS[2].revenueM
  );
  const fy24To25OpIncChange = calculateYoYGrowthPct(
    HISTORICAL_FINANCIALS[1].operatingIncomeM,
    HISTORICAL_FINANCIALS[2].operatingIncomeM
  );

  const gridStroke = darkMode ? '#1E293B' : '#E2E8F0';
  const axisTick = darkMode ? '#94A3B8' : '#475569';
  const tooltipBg = darkMode ? '#0F1B2D' : '#FFFFFF';
  const tooltipBorder = darkMode ? '#334155' : '#CBD5E1';
  const revenueBarColor = darkMode ? '#3B82F6' : '#0B192C';
  const legendColor = darkMode ? '#E2E8F0' : '#334155';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Executive Dashboard"
        description="Consolidated FY2023–FY2025 EPAM financial baseline and strategic decision overview for adapting service mix, workforce reskilling, and AI-assisted delivery."
        claimTag="VERIFIED"
        evidenceRef="E03 & E04"
        actions={
          <button
            type="button"
            onClick={() => onNavigate('client-requirement-analyser')}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-[#0B192C] transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700 whitespace-nowrap"
          >
            <span>Open Requirement Analyser</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        }
      />

      {/* Executive KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="FY2025 Consolidated Revenue"
          value="$5,457.1M"
          delta={`+${fy24To25RevGrowth}% YoY`}
          deltaTone="positive"
          footnote="Up from $4,727.9M in FY2024 and $4,690.5M in FY2023."
          claimTag="VERIFIED"
          evidenceRef="E03"
        />
        <KpiCard
          label="FY2025 Operating Income"
          value="$520.0M"
          delta={`${fy24To25OpIncChange}% YoY`}
          deltaTone="negative"
          footnote="Compared to $544.6M in FY2024 and $501.2M in FY2023."
          claimTag="VERIFIED"
          evidenceRef="E03"
        />
        <KpiCard
          label="FY2025 Operating Margin"
          value="9.5%"
          delta="-2.0 pp vs FY24"
          deltaTone="negative"
          footnote="Compressed from 11.5% in FY2024 (10.7% in FY2023). Context only; no causal AI link assumed."
          claimTag="VERIFIED"
          evidenceRef="E03"
        />
        <KpiCard
          label="Year-End Global Workforce"
          value="~62,850"
          delta="FY2025"
          deltaTone="neutral"
          footnote="Management highlights active investment in AI capability and continuous talent upskilling."
          claimTag="VERIFIED"
          evidenceRef="E04"
        />
      </div>

      {/* Primary Interactive Chart + Strategic Context Split */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <SectionCard
          title="EPAM Historical Revenue & Profitability (FY2023–FY2025)"
          subtitle="Source: EPAM FY2025 Form 10-K, Items 7–8 (E03). Toggle metric lens below."
          className="lg:col-span-2"
          headerRight={
            <div className="inline-flex rounded-md border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setChartFocus('financials')}
                className={`rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  chartFocus === 'financials'
                    ? 'bg-white text-[#0B192C] shadow-xs dark:bg-[#0B192C] dark:text-white'
                    : 'text-slate-600 hover:text-[#0B192C] dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                Revenue & Operating Income
              </button>
              <button
                type="button"
                onClick={() => setChartFocus('margin')}
                className={`rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  chartFocus === 'margin'
                    ? 'bg-white text-[#0B192C] shadow-xs dark:bg-[#0B192C] dark:text-white'
                    : 'text-slate-600 hover:text-[#0B192C] dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                Margin Trajectory (%)
              </button>
            </div>
          }
        >
          <div className="h-72 w-full" data-testid="executive-financial-chart">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={HISTORICAL_FINANCIALS} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis
                  dataKey="fiscalYear"
                  tick={{ fill: axisTick, fontSize: 12 }}
                  axisLine={{ stroke: gridStroke }}
                  tickLine={false}
                />
                <YAxis
                  yAxisId="left"
                  tick={{ fill: axisTick, fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => (chartFocus === 'margin' ? `${v}%` : `$${v}`)}
                  domain={chartFocus === 'margin' ? [0, 14] : [0, 6200]}
                />
                {chartFocus === 'financials' && (
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    tick={{ fill: axisTick, fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `${v}%`}
                    domain={[0, 14]}
                  />
                )}
                <Tooltip
                  contentStyle={{
                    backgroundColor: tooltipBg,
                    borderColor: tooltipBorder,
                    borderRadius: '6px',
                    fontSize: '12px',
                    color: legendColor,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px', color: legendColor }} />
                {chartFocus === 'financials' ? (
                  <>
                    <Bar
                      yAxisId="left"
                      dataKey="revenueM"
                      name="Revenue ($M)"
                      fill={revenueBarColor}
                      radius={[4, 4, 0, 0]}
                      barSize={44}
                    />
                    <Bar
                      yAxisId="left"
                      dataKey="operatingIncomeM"
                      name="Operating Income ($M)"
                      fill="#00A8E8"
                      radius={[4, 4, 0, 0]}
                      barSize={44}
                    />
                    <Line
                      yAxisId="right"
                      type="monotone"
                      dataKey="operatingMarginPct"
                      name="Operating Margin (%)"
                      stroke="#F59E0B"
                      strokeWidth={2.5}
                      dot={{ r: 4, fill: '#F59E0B' }}
                    />
                  </>
                ) : (
                  <Line
                    yAxisId="left"
                    type="monotone"
                    dataKey="operatingMarginPct"
                    name="Operating Margin (%)"
                    stroke="#00A8E8"
                    strokeWidth={3}
                    dot={{ r: 5, fill: '#00A8E8' }}
                  />
                )}
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>

        {/* Transformation Mandate & Quick Launch */}
        <SectionCard
          title="Decision Intelligence Modules"
          subtitle="Core pillars addressing the approved WIP 1–2 problem statement."
        >
          <div className="space-y-3">
            {[
              {
                title: '01. Service Mix Adaptation',
                desc: 'Shift portfolio from routine custom coding toward AI-native, cloud, and data platforms.',
                page: 'service-portfolio-intelligence' as PageId,
                cta: 'Explore Portfolio',
              },
              {
                title: '02. Workforce Reskilling',
                desc: 'Bridge AI engineering, AIOps, and QA automation gaps across ~62,850 staff.',
                page: 'reskilling-planner' as PageId,
                cta: 'Plan Cohorts',
              },
              {
                title: '03. AI-Assisted SDLC',
                desc: 'Accelerate delivery speed while enforcing human review and security gates.',
                page: 'ai-delivery-optimisation' as PageId,
                cta: 'Inspect Delivery',
              },
              {
                title: '04. Margin Protection',
                desc: 'Simulate how productivity gains offset pricing pressure and reskilling spend.',
                page: 'financial-profitability-simulator' as PageId,
                cta: 'Run Simulator',
              },
            ].map((item) => (
              <div
                key={item.title}
                className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3 last:border-b-0 last:pb-0 dark:border-slate-800"
              >
                <div>
                  <h3 className="text-sm font-semibold text-[#0B192C] dark:text-white">{item.title}</h3>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {item.desc}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate(item.page)}
                  className="mt-0.5 shrink-0 text-xs font-semibold text-[#0077B6] hover:underline dark:text-[#38BDF8] whitespace-nowrap"
                >
                  {item.cta}
                </button>
              </div>
            ))}
          </div>
        </SectionCard>
      </div>

      {/* Historical Financial Ledger + Service Mix Snapshot */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <SectionCard
          title="Verified Financial Ledger (FY2023–FY2025)"
          subtitle="Operating margin = operating income / revenue x 100. No internal project baseline assumed."
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="py-2 pr-3 font-semibold">Fiscal Year</th>
                  <th className="py-2 px-3 text-right font-semibold">Revenue ($M)</th>
                  <th className="py-2 px-3 text-right font-semibold">Op. Income ($M)</th>
                  <th className="py-2 px-3 text-right font-semibold">Op. Margin</th>
                  <th className="py-2 pl-3 font-semibold">Verification</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {HISTORICAL_FINANCIALS.map((row) => (
                  <tr key={row.fiscalYear} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-2.5 pr-3 font-semibold text-[#0B192C] dark:text-white">
                      {row.fiscalYear}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      ${row.revenueM.toLocaleString('en-US', { minimumFractionDigits: 1 })}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      ${row.operatingIncomeM.toLocaleString('en-US', { minimumFractionDigits: 1 })}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono font-semibold tabular-nums">
                      {row.operatingMarginPct.toFixed(1)}%
                    </td>
                    <td className="py-2.5 pl-3">
                      <ClaimTagBadge tag={row.claimTag} evidenceRef="E03" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
            Note (Doc 01): Revenue grew +$729.2M from FY2024 to FY2025 while operating income declined -$24.6M. Public disclosures establish corporate context, not causal proof of specific AI delivery bottlenecks.
          </p>
        </SectionCard>

        <SectionCard
          title="Live Service Mix Shift Overview (Connected to Portfolio)"
          subtitle={`Synced with Service Portfolio & "${activeProject.name}" ($${activeProject.budgetM.toFixed(1)}M · Pool Readiness ${computedReadiness.overallReadinessScorePct}% · ${reskillingSummary.totalEngineersTargeted.toLocaleString('en-US')} reskilling seats).`}
          headerRight={<ClaimTagBadge tag="SYNTHETIC" evidenceRef="Shared Model" />}
        >
          <div className="space-y-3">
            {serviceLines.map((line) => (
              <div key={line.id} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#0B192C] dark:text-slate-200">{line.name}</span>
                  <span className="font-mono tabular-nums text-slate-600 dark:text-slate-400">
                    {line.currentSharePct}% → {line.targetSharePct}%
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-full bg-[#00A8E8] transition-all duration-300"
                    style={{ width: `${Math.min(100, line.targetSharePct * 2)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </SectionCard>
      </div>
    </div>
  );
};
