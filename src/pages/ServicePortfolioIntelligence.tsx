import React, { useState } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { RefreshCw, RotateCcw } from 'lucide-react';
import { ClaimTagBadge, KpiCard, PageHeader, SectionCard } from '../components/ui/HubPrimitives';
import { useProjectHub } from '../context/ProjectHubContext';
import { SERVICE_LINES } from '../data/epamBaselineData';
import type { ServiceLine } from '../types/hub';

interface ServicePortfolioIntelligenceProps {
  darkMode: boolean;
}

const CATEGORIES: Array<'All' | ServiceLine['category']> = [
  'All',
  'Traditional Engineering',
  'AI-Native & GenAI',
  'Cloud & Platform',
  'Data & Advisory',
];

export const ServicePortfolioIntelligence: React.FC<ServicePortfolioIntelligenceProps> = ({
  darkMode,
}) => {
  const {
    activeProject,
    portfolioAllocation,
    serviceLines,
    updateServiceLine,
    applyAnalyserMixToPortfolio,
  } = useProjectHub();

  const [selectedCategory, setSelectedCategory] = useState<'All' | ServiceLine['category']>('All');

  const filteredLines =
    selectedCategory === 'All'
      ? portfolioAllocation
      : portfolioAllocation.filter((item) => item.category === selectedCategory);

  const totalCurrentPct = serviceLines.reduce((sum, l) => sum + l.currentSharePct, 0);
  const totalTargetPct = serviceLines.reduce((sum, l) => sum + l.targetSharePct, 0);
  const aiAndCloudTargetPct = serviceLines
    .filter((l) => l.category === 'AI-Native & GenAI' || l.category === 'Cloud & Platform')
    .reduce((sum, l) => sum + l.targetSharePct, 0);

  const handleResetPortfolio = () => {
    SERVICE_LINES.forEach((base) => {
      updateServiceLine(base.id, {
        currentSharePct: base.currentSharePct,
        targetSharePct: base.targetSharePct,
        demandTrend: base.demandTrend,
        marginProfile: base.marginProfile,
      });
    });
  };

  const gridStroke = darkMode ? '#1E293B' : '#E2E8F0';
  const axisTick = darkMode ? '#94A3B8' : '#475569';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Service Portfolio Intelligence"
        description="Interactive portfolio planner linked to the Client Requirement Analyser: edit service mix weights, evaluate AI disruption exposure, and track project budget allocation."
        claimTag="ASSUMED"
        evidenceRef="E01 & Shared Model"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => applyAnalyserMixToPortfolio()}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#0B192C] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#13294B] dark:bg-[#00A8E8] dark:text-[#09111E] whitespace-nowrap"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sync from Active Project</span>
            </button>
            <button
              type="button"
              onClick={handleResetPortfolio}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset Mix</span>
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Active Project Budget"
          value={`$${activeProject.budgetM.toFixed(1)}M`}
          delta={activeProject.aiRequirementLevel}
          footnote={`Allocated across service lines for "${activeProject.name}".`}
          claimTag="SYNTHETIC"
        />
        <KpiCard
          label="AI + Cloud Target Mix"
          value={`${aiAndCloudTargetPct}%`}
          footnote="Combined target portfolio weight for AI-Native & Cloud Modernization."
          claimTag="PROPOSED"
        />
        <KpiCard
          label="Editable Target Mix Sum"
          value={`${totalTargetPct}%`}
          delta={totalTargetPct === 100 ? 'Balanced' : `${totalTargetPct - 100 > 0 ? '+' : ''}${totalTargetPct - 100}% variance`}
          deltaTone={totalTargetPct === 100 ? 'positive' : 'negative'}
          footnote="Target portfolio shares should sum to 100%."
          claimTag="ASSUMED"
        />
        <KpiCard
          label="FY2025 Verified Revenue"
          value="$5,457.1M"
          delta="9.5% Op. Margin"
          footnote="Official EPAM consolidated corporate context (non-segmental)."
          claimTag="VERIFIED"
          evidenceRef="E03"
        />
      </div>

      <div className="flex flex-wrap gap-1 rounded-md border border-slate-200 bg-slate-100 p-0.5 w-fit dark:border-slate-700 dark:bg-slate-800">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
              selectedCategory === cat
                ? 'bg-white text-[#0B192C] shadow-xs dark:bg-[#0B192C] dark:text-white'
                : 'text-slate-600 hover:text-[#0B192C] dark:text-slate-300 dark:hover:text-white'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <SectionCard
        title="Current vs. Target Portfolio vs. Active Project Mix (%)"
        subtitle="Compares baseline mix, editable target portfolio mix, and Analyser-recommended mix for the active project."
      >
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={filteredLines} margin={{ top: 10, right: 20, left: 0, bottom: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
              <XAxis
                dataKey="category"
                tick={{ fill: axisTick, fontSize: 11 }}
                axisLine={{ stroke: gridStroke }}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: axisTick, fontSize: 12 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => `${v}%`}
              />
              <Tooltip
                formatter={(value) => `${value}%`}
                contentStyle={{
                  backgroundColor: darkMode ? '#0F1B2D' : '#FFFFFF',
                  borderColor: darkMode ? '#334155' : '#CBD5E1',
                  borderRadius: '6px',
                  fontSize: '12px',
                  color: darkMode ? '#E2E8F0' : '#334155',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '12px', color: darkMode ? '#E2E8F0' : '#334155' }} />
              <Bar dataKey="currentSharePct" name="Current Baseline (%)" fill="#64748B" radius={[4, 4, 0, 0]} />
              <Bar dataKey="targetSharePct" name="Target Portfolio (%)" fill="#00A8E8" radius={[4, 4, 0, 0]} />
              <Bar dataKey="projectRecommendedSharePct" name="Active Project Mix (%)" fill="#F59E0B" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </SectionCard>

      <SectionCard
        title="Editable Service Line Portfolio Matrix"
        subtitle={`Edit Current % or Target % inline (Current sum: ${totalCurrentPct}%, Target sum: ${totalTargetPct}%). Updates reflect on the Executive Dashboard.`}
      >
        {totalTargetPct !== 100 && (
          <div
            role="alert"
            className="mb-3 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
          >
            Portfolio Validation: Target mix shares currently sum to {totalTargetPct}%. Adjust values to equal 100% or click "Sync from Active Project".
          </div>
        )}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="py-2.5 pr-3 font-semibold">Service Line</th>
                <th className="py-2.5 px-2 text-right font-semibold">Current %</th>
                <th className="py-2.5 px-2 text-right font-semibold">Target %</th>
                <th className="py-2.5 px-2 text-right font-semibold">Project Mix</th>
                <th className="py-2.5 px-2 text-right font-semibold">Est. Budget</th>
                <th className="py-2.5 px-2 font-semibold">Demand</th>
                <th className="py-2.5 px-2 font-semibold">Margin</th>
                <th className="py-2.5 pl-2 font-semibold">Origin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredLines.map((line) => (
                <tr key={line.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="py-2.5 pr-3">
                    <div className="font-semibold text-[#0B192C] dark:text-white">{line.name}</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">{line.strategicAction}</div>
                  </td>
                  <td className="py-2.5 px-2 text-right">
                    <input
                      aria-label={`Current share percentage for ${line.name}`}
                      type="number"
                      min={0}
                      max={100}
                      value={line.currentSharePct}
                      onChange={(e) =>
                        updateServiceLine(line.id, {
                          currentSharePct: Math.min(100, Math.max(0, Number(e.target.value) || 0)),
                        })
                      }
                      className="w-16 rounded border border-slate-300 bg-white px-2 py-1 text-right font-mono tabular-nums dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                  </td>
                  <td className="py-2.5 px-2 text-right">
                    <input
                      aria-label={`Target share percentage for ${line.name}`}
                      type="number"
                      min={0}
                      max={100}
                      value={line.targetSharePct}
                      onChange={(e) =>
                        updateServiceLine(line.id, {
                          targetSharePct: Math.min(100, Math.max(0, Number(e.target.value) || 0)),
                        })
                      }
                      className="w-16 rounded border border-slate-300 bg-white px-2 py-1 text-right font-mono tabular-nums dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums text-[#0077B6] dark:text-[#38BDF8]">
                    {line.projectRecommendedSharePct}%
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums font-semibold">
                    ${line.allocatedBudgetM.toFixed(2)}M
                  </td>
                  <td className="py-2.5 px-2">
                    <select
                      aria-label={`Demand trend for ${line.name}`}
                      value={line.demandTrend}
                      onChange={(e) =>
                        updateServiceLine(line.id, {
                          demandTrend: e.target.value as ServiceLine['demandTrend'],
                        })
                      }
                      className="rounded border border-slate-300 bg-white px-1.5 py-1 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    >
                      <option value="Accelerating">Accelerating</option>
                      <option value="Rising">Rising</option>
                      <option value="Transitioning">Transitioning</option>
                      <option value="Maturing">Maturing</option>
                    </select>
                  </td>
                  <td className="py-2.5 px-2">
                    <select
                      aria-label={`Margin profile for ${line.name}`}
                      value={line.marginProfile}
                      onChange={(e) =>
                        updateServiceLine(line.id, {
                          marginProfile: e.target.value as ServiceLine['marginProfile'],
                        })
                      }
                      className="rounded border border-slate-300 bg-white px-1.5 py-1 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    >
                      <option value="High">High</option>
                      <option value="Medium-High">Medium-High</option>
                      <option value="Compressed">Compressed</option>
                    </select>
                  </td>
                  <td className="py-2.5 pl-2">
                    <ClaimTagBadge tag={line.claimTag} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </div>
  );
};
