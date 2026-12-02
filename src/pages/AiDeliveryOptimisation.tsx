import React, { useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { KpiCard, PageHeader, SectionCard } from '../components/ui/HubPrimitives';
import { DELIVERY_STAGES } from '../data/epamBaselineData';

interface AiDeliveryOptimisationProps {
  darkMode: boolean;
}

export const AiDeliveryOptimisation: React.FC<AiDeliveryOptimisationProps> = ({ darkMode }) => {
  const [adoptionIntensityPct, setAdoptionIntensityPct] = useState(75);

  const stageSimulation = useMemo(() => {
    const intensity = adoptionIntensityPct / 100;
    return DELIVERY_STAGES.map((stage) => {
      const potentialSavings = stage.traditionalEffortHours - stage.aiAssistedHours;
      const modeledHours = Math.round(stage.traditionalEffortHours - potentialSavings * intensity);
      const reductionPct = Math.round(
        ((stage.traditionalEffortHours - modeledHours) / stage.traditionalEffortHours) * 100
      );
      return {
        ...stage,
        modeledHours,
        reductionPct,
      };
    });
  }, [adoptionIntensityPct]);

  const totalTraditional = stageSimulation.reduce((acc, s) => acc + s.traditionalEffortHours, 0);
  const totalModeled = stageSimulation.reduce((acc, s) => acc + s.modeledHours, 0);
  const hoursSaved = totalTraditional - totalModeled;
  const totalReductionPct = Math.round((hoursSaved / totalTraditional) * 100);

  const gridStroke = darkMode ? '#1E293B' : '#E2E8F0';
  const axisTick = darkMode ? '#94A3B8' : '#475569';

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Delivery Optimisation"
        description="Illustrative SDLC workflow model evaluating AI acceleration across requirements, architecture, coding, QA, and SRE handoffs with mandatory human review gates."
        claimTag="ASSUMED"
        evidenceRef="Doc 01 & Doc 02"
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Sample Project Baseline"
          value={`${totalTraditional} hrs`}
          footnote="Illustrative 5-stage engineering sprint benchmark (not internal EPAM data)."
          claimTag="ASSUMED"
          evidenceRef="Team Model"
        />
        <KpiCard
          label="AI-Augmented Effort"
          value={`${totalModeled} hrs`}
          delta={`-${totalReductionPct}%`}
          deltaTone="positive"
          footnote={`At ${adoptionIntensityPct}% workflow AI integration intensity.`}
          claimTag="PROPOSED"
        />
        <KpiCard
          label="Reallocated Engineer Hours"
          value={`${hoursSaved} hrs`}
          footnote="Capacity freed for architecture review, security hardening, and client value."
          claimTag="PROPOSED"
        />
        <KpiCard
          label="Mandatory Human Gates"
          value="5 / 5 Stages"
          footnote="Every AI-assisted output requires explicit engineer or lead verification."
          claimTag="VERIFIED"
          evidenceRef="E02 Guidance"
        />
      </div>

      <SectionCard
        title="SDLC Effort Comparison (Traditional vs. AI-Augmented)"
        subtitle="Adjust AI workflow integration intensity to test delivery speed versus human review effort."
        headerRight={
          <div className="flex items-center gap-3">
            <label htmlFor="adoption-slider" className="text-xs font-medium text-slate-600 dark:text-slate-300 whitespace-nowrap">
              AI Workflow Integration: <strong className="font-mono text-[#0077B6] dark:text-[#38BDF8]">{adoptionIntensityPct}%</strong>
            </label>
            <input
              id="adoption-slider"
              type="range"
              min={10}
              max={100}
              step={5}
              value={adoptionIntensityPct}
              onChange={(e) => setAdoptionIntensityPct(Number(e.target.value))}
              className="w-36 accent-[#00A8E8]"
            />
          </div>
        }
      >
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={stageSimulation} margin={{ top: 10, right: 20, left: 0, bottom: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
              <XAxis dataKey="stage" tick={{ fill: axisTick, fontSize: 10 }} />
              <YAxis tick={{ fill: axisTick, fontSize: 12 }} unit="h" />
              <Tooltip
                contentStyle={{
                  backgroundColor: darkMode ? '#0F1B2D' : '#FFFFFF',
                  borderColor: darkMode ? '#334155' : '#CBD5E1',
                  borderRadius: '6px',
                  fontSize: '12px',
                  color: darkMode ? '#E2E8F0' : '#334155',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '12px', color: darkMode ? '#E2E8F0' : '#334155' }} />
              <Bar dataKey="traditionalEffortHours" name="Traditional Hours" fill="#64748B" radius={[4, 4, 0, 0]} />
              <Bar dataKey="modeledHours" name="AI-Assisted Hours" fill="#00A8E8" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </SectionCard>

      <SectionCard
        title="Stage-by-Stage Human Verification Gates & Quality Controls"
        subtitle="Preserving engineering quality while accelerating delivery cycles."
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="py-2.5 pr-3 font-semibold">SDLC Stage</th>
                <th className="py-2.5 px-3 text-right font-semibold">Baseline</th>
                <th className="py-2.5 px-3 text-right font-semibold">AI-Assisted</th>
                <th className="py-2.5 px-3 font-semibold">Mandatory Human Gate</th>
                <th className="py-2.5 pl-3 font-semibold">Quality Risk Mitigated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {stageSimulation.map((stage) => (
                <tr key={stage.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="py-3 pr-3 font-semibold text-[#0B192C] dark:text-white">{stage.stage}</td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums">{stage.traditionalEffortHours}h</td>
                  <td className="py-3 px-3 text-right font-mono font-semibold tabular-nums text-[#0077B6] dark:text-[#38BDF8]">
                    {stage.modeledHours}h (-{stage.reductionPct}%)
                  </td>
                  <td className="py-3 px-3 max-w-xs text-slate-700 dark:text-slate-200">{stage.humanGate}</td>
                  <td className="py-3 pl-3 max-w-xs text-slate-500 dark:text-slate-400">{stage.qualityRisk}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </div>
  );
};
