import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  ShieldAlert,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ClaimTagBadge, KpiCard, PageHeader, SectionCard } from '../components/ui/HubPrimitives';
import { useProjectHub } from '../context/ProjectHubContext';
import { PROCESS_STEPS } from '../data/epamBaselineData';
import type { PageId } from '../types/hub';

interface BusinessProcessAnalysisProps {
  darkMode: boolean;
  onNavigate?: (page: PageId) => void;
}

const STEP_METRICS: Record<
  string,
  {
    asIsDays: number;
    toBeDays: number;
    asIsReworkPct: number;
    toBeReworkPct: number;
    targetPage: PageId;
    targetLabel: string;
    exceptionScenario: string;
    asIsFailureMode: string;
    toBeGateMitigation: string;
  }
> = {
  'ps-1': {
    asIsDays: 6.5,
    toBeDays: 2.0,
    asIsReworkPct: 42,
    toBeReworkPct: 12,
    targetPage: 'client-requirement-analyser',
    targetLabel: 'Open Requirement Analyser',
    exceptionScenario: 'Client requests "Agentic GenAI" without data compliance boundaries or acceptance KPIs.',
    asIsFailureMode: 'Ambiguity passes silently into architecture, causing 2+ weeks of downstream sprint rework.',
    toBeGateMitigation: 'Client Requirement Analyser flags missing GDPR/acceptance criteria immediately; Delivery Lead confirms scope before Step 02.',
  },
  'ps-2': {
    asIsDays: 5.0,
    toBeDays: 2.5,
    asIsReworkPct: 34,
    toBeReworkPct: 10,
    targetPage: 'ai-delivery-optimisation',
    targetLabel: 'Open AI Delivery Optimisation',
    exceptionScenario: 'Delivery team proposes sending proprietary banking payloads to an unvetted external LLM.',
    asIsFailureMode: 'Ad-hoc spreadsheet review misses PII boundary violation until late security audit.',
    toBeGateMitigation: 'Architecture blueprint + G01 non-PII sandbox rule triggers Architect Gate block until synthetic/sanitized isolation is approved.',
  },
  'ps-3': {
    asIsDays: 8.0,
    toBeDays: 3.0,
    asIsReworkPct: 38,
    toBeReworkPct: 14,
    targetPage: 'workforce-skill-gap-analysis',
    targetLabel: 'Open Skill Gap & Reskilling',
    exceptionScenario: 'Project needs RAG + AI-QA skills where sample pool readiness sits below 65%.',
    asIsFailureMode: 'Static skills matrix masks GenAI capability gap, stalling POD mobilization mid-sprint.',
    toBeGateMitigation: 'Live Heatmap identifies EMP-level deficits instantly; Resource Manager schedules targeted reskilling cohorts.',
  },
  'ps-4': {
    asIsDays: 6.0,
    toBeDays: 2.5,
    asIsReworkPct: 35,
    toBeReworkPct: 11,
    targetPage: 'risk-governance-centre',
    targetLabel: 'Open Risk & Human Approval',
    exceptionScenario: 'AI coding copilot generates unit tests that pass superficial mocks while missing edge cases.',
    asIsFailureMode: 'Manual QA sampling fails to catch brittle generated assertions prior to release.',
    toBeGateMitigation: 'Deterministic CI suite + mandatory peer review & QA Lead gate catches regression gap prior to pricing/release sign-off.',
  },
  'ps-5': {
    asIsDays: 4.5,
    toBeDays: 1.5,
    asIsReworkPct: 28,
    toBeReworkPct: 8,
    targetPage: 'financial-profitability-simulator',
    targetLabel: 'Open CFO Simulator',
    exceptionScenario: 'Client demands a 25% fixed-price discount expecting instant AI productivity savings.',
    asIsFailureMode: 'Commercial team prices unverified AI speedups, eroding operating margin below corporate baseline.',
    toBeGateMitigation: 'CFO Simulator calculates exact break-even hours reduction & ROI; Commercial Lead enforces milestone-gated margin floor.',
  },
};

export const BusinessProcessAnalysis: React.FC<BusinessProcessAnalysisProps> = ({
  darkMode,
  onNavigate,
}) => {
  const { activeProject, analysisResult, computedReadiness, approvalGates } = useProjectHub();
  const [selectedStepId, setSelectedStepId] = useState<string>(PROCESS_STEPS[0].id);
  const [viewMode, setViewMode] = useState<'comparison' | 'as-is' | 'to-be'>('comparison');
  const [simulateException, setSimulateException] = useState(false);

  const activeIdx = Math.max(
    0,
    PROCESS_STEPS.findIndex((s) => s.id === selectedStepId)
  );
  const activeStep = PROCESS_STEPS[activeIdx] ?? PROCESS_STEPS[0];
  const stepMeta = STEP_METRICS[activeStep.id];

  const chartData = useMemo(
    () =>
      PROCESS_STEPS.map((s) => {
        const meta = STEP_METRICS[s.id];
        return {
          step: `Step 0${s.stepNumber}`,
          owner: s.owner,
          asIsDays: meta.asIsDays,
          toBeDays: meta.toBeDays,
          asIsReworkPct: meta.asIsReworkPct,
          toBeReworkPct: meta.toBeReworkPct,
        };
      }),
    []
  );

  const totalAsIsDays = chartData.reduce((sum, r) => sum + r.asIsDays, 0);
  const totalToBeDays = chartData.reduce((sum, r) => sum + r.toBeDays, 0);
  const cycleReductionPct = Math.round(((totalAsIsDays - totalToBeDays) / totalAsIsDays) * 100);
  const approvedGates = approvalGates.filter((g) => g.status === 'Approved').length;

  const gridStroke = darkMode ? '#1E293B' : '#E2E8F0';
  const axisTick = darkMode ? '#94A3B8' : '#475569';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Business Process Analysis (AS-IS vs. TO-BE)"
        description="Interactive comparison of the illustrative As-Is scoping & delivery workflow (Doc 01) versus the Proposed To-Be AI-assisted flow with mandatory human gates (Doc 02)."
        claimTag="ASSUMED"
        evidenceRef="Doc 01 & Doc 02"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSimulateException((v) => !v)}
              className={`rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                simulateException
                  ? 'border-amber-500 bg-amber-500 text-slate-950'
                  : 'border-slate-200 bg-white text-[#0B192C] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700'
              }`}
            >
              {simulateException ? 'Exception Simulation: ON' : 'Simulate Risk / Exception'}
            </button>

            <div className="inline-flex rounded-md border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-slate-800">
              {([
                ['comparison', 'Side-by-Side'],
                ['as-is', 'As-Is Diagnosis'],
                ['to-be', 'To-Be Workflow'],
              ] as const).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setViewMode(key)}
                  className={`rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                    viewMode === key
                      ? 'bg-white text-[#0B192C] shadow-xs dark:bg-[#0B192C] dark:text-white'
                      : 'text-slate-600 hover:text-[#0B192C] dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="AS-IS Planning Lead Time"
          value={`${totalAsIsDays.toFixed(1)} days`}
          footnote="Illustrative 5-step manual handoff duration across disconnected trackers (Doc 01)."
          claimTag="ASSUMED"
          evidenceRef="Doc 01 §B"
        />
        <KpiCard
          label="TO-BE Decision Cycle"
          value={`${totalToBeDays.toFixed(1)} days`}
          delta={`-${cycleReductionPct}% cycle time`}
          deltaTone="positive"
          footnote="Proposed structured scoping + live skill & CFO checks before sign-off."
          claimTag="PROPOSED"
          evidenceRef="Doc 02 §C"
        />
        <KpiCard
          label="Active Project Scope Flags"
          value={`${analysisResult.ambiguityAndRiskFlags.length} ${
            analysisResult.ambiguityAndRiskFlags.length === 1 ? 'flag' : 'flags'
          }`}
          delta={`${computedReadiness.overallReadinessScorePct}% pool ready`}
          footnote={`Live telemetry from "${activeProject.name}".`}
          claimTag="SYNTHETIC"
        />
        <KpiCard
          label="Human Approval Gates"
          value={`${approvedGates} / ${approvalGates.length}`}
          delta={approvedGates === approvalGates.length ? 'Fully Signed Off' : 'Pending Sign-Off'}
          deltaTone={approvedGates === approvalGates.length ? 'positive' : 'neutral'}
          footnote="Mandatory human checkpoints enforced in the TO-BE flow."
          claimTag="PROPOSED"
          evidenceRef="G03"
        />
      </div>

      {/* Interactive 5-Step Process Chain */}
      <SectionCard
        title="Interactive 5-Stage Scoping & Delivery Workflow"
        subtitle="Walk through Steps 01–05 to compare As-Is handoffs against To-Be automation and human verification gates. Illustrative team model, not an official EPAM internal record."
        headerRight={
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={activeIdx === 0}
              onClick={() => setSelectedStepId(PROCESS_STEPS[activeIdx - 1].id)}
              aria-label="Previous workflow step"
              className="inline-flex h-8 items-center gap-1 rounded border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 whitespace-nowrap"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Prev</span>
            </button>
            <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400 px-1">
              0{activeIdx + 1}/0{PROCESS_STEPS.length}
            </span>
            <button
              type="button"
              disabled={activeIdx === PROCESS_STEPS.length - 1}
              onClick={() => setSelectedStepId(PROCESS_STEPS[activeIdx + 1].id)}
              aria-label="Next workflow step"
              className="inline-flex h-8 items-center gap-1 rounded border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 whitespace-nowrap"
            >
              <span>Next</span>
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        }
      >
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-5">
          {PROCESS_STEPS.map((step) => {
            const isSelected = step.id === activeStep.id;
            const m = STEP_METRICS[step.id];
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => setSelectedStepId(step.id)}
                className={`flex flex-col justify-between rounded-md border p-3 text-left transition-colors ${
                  isSelected
                    ? 'border-[#00A8E8] bg-[#00A8E8]/10 text-[#0B192C] dark:text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-mono text-[11px] font-semibold text-[#0077B6] dark:text-[#38BDF8]">
                    Step 0{step.stepNumber}
                  </span>
                  <ArrowRight className="h-3 w-3 opacity-50" aria-hidden="true" />
                </div>
                <div className="mt-1.5 text-xs font-semibold leading-snug">{step.owner}</div>
                <div className="mt-2 font-mono text-[10px] tabular-nums text-slate-500 dark:text-slate-400">
                  {m.asIsDays}d → {m.toBeDays}d
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Step Detail */}
        <div className="mt-5 grid grid-cols-1 gap-4 border-t border-slate-200 pt-5 dark:border-slate-800 md:grid-cols-2">
          {(viewMode === 'comparison' || viewMode === 'as-is') && (
            <div className="rounded-md border border-slate-200 p-4 dark:border-slate-800">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[#0B192C] dark:text-white">
                  As-Is Step 0{activeStep.stepNumber}: {activeStep.owner}
                </h3>
                <ClaimTagBadge tag="ASSUMED" evidenceRef={activeStep.evidenceRef} />
              </div>
              <div className="mt-2 flex flex-wrap gap-3 font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                <span>Cycle: {stepMeta.asIsDays} days</span>
                <span>·</span>
                <span>Rework Risk: {stepMeta.asIsReworkPct}%</span>
              </div>
              <p className="mt-2.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                <strong className="text-[#0B192C] dark:text-white">Current Activity: </strong>
                {activeStep.asIsActivity}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-amber-800 dark:text-amber-300">
                <strong>Suspected Bottleneck / Risk: </strong>
                {activeStep.bottleneck}
              </p>
              {simulateException && (
                <div className="mt-3 rounded border border-rose-300 bg-rose-50 p-2.5 text-xs text-rose-900 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
                  <div className="flex items-center gap-1.5 font-semibold">
                    <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Simulated Exception Impact (AS-IS):</span>
                  </div>
                  <p className="mt-1">{stepMeta.asIsFailureMode}</p>
                </div>
              )}
            </div>
          )}

          {(viewMode === 'comparison' || viewMode === 'to-be') && (
            <div className="rounded-md border border-slate-200 p-4 dark:border-slate-800">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[#0B192C] dark:text-white">
                  To-Be Proposal 0{activeStep.stepNumber}: {activeStep.owner}
                </h3>
                <ClaimTagBadge tag="PROPOSED" evidenceRef="Doc 02 §C" />
              </div>
              <div className="mt-2 flex flex-wrap gap-3 font-mono text-[11px] tabular-nums text-[#0077B6] dark:text-[#38BDF8]">
                <span>Target Cycle: {stepMeta.toBeDays} days</span>
                <span>·</span>
                <span>Residual Rework: {stepMeta.toBeReworkPct}%</span>
              </div>
              <p className="mt-2.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                <strong className="text-[#0B192C] dark:text-white">Proposed Improvement: </strong>
                {activeStep.toBeActivity}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-emerald-800 dark:text-emerald-300">
                <strong>Mandatory Human Control: </strong>
                {activeStep.humanControl}
              </p>
              {simulateException && (
                <div className="mt-3 rounded border border-emerald-300 bg-emerald-50 p-2.5 text-xs text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
                  <div className="flex items-center gap-1.5 font-semibold">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>TO-BE Gate Catch & Mitigation:</span>
                  </div>
                  <p className="mt-1">
                    <strong>Trigger:</strong> {stepMeta.exceptionScenario} → {stepMeta.toBeGateMitigation}
                  </p>
                </div>
              )}

              {onNavigate && (
                <div className="mt-3 border-t border-slate-100 pt-3 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => onNavigate(stepMeta.targetPage)}
                    className="inline-flex items-center gap-1.5 rounded bg-[#0B192C] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#13294B] dark:bg-[#00A8E8] dark:text-[#09111E] dark:hover:bg-[#38BDF8] whitespace-nowrap"
                  >
                    <span>{stepMeta.targetLabel}</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </SectionCard>

      {/* Visual Cycle-Time Comparison + Live Project Workflow Trace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <SectionCard
          title="AS-IS vs. TO-BE Stage Lead Time (Modeled Days)"
          subtitle="Illustrative handoff reduction across the 5 scoping and delivery stages."
          headerRight={<ClaimTagBadge tag="PROPOSED" evidenceRef="Doc 01 vs 02" />}
          className="lg:col-span-7"
        >
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis dataKey="step" tick={{ fill: axisTick, fontSize: 12 }} />
                <YAxis tick={{ fill: axisTick, fontSize: 12 }} unit="d" />
                <Tooltip
                  formatter={(v) => `${v} days`}
                  contentStyle={{
                    backgroundColor: darkMode ? '#0F1B2D' : '#FFFFFF',
                    borderColor: darkMode ? '#334155' : '#CBD5E1',
                    borderRadius: '6px',
                    fontSize: '12px',
                    color: darkMode ? '#E2E8F0' : '#334155',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px', color: axisTick }} />
                <Bar dataKey="asIsDays" name="AS-IS Manual Days" fill="#64748B" radius={[4, 4, 0, 0]} />
                <Bar dataKey="toBeDays" name="TO-BE AI-Augmented Days" fill="#00A8E8" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>

        <SectionCard
          title="Root-Cause Hypotheses & Live Project Trace"
          subtitle="From Doc 01 §E synced with active project telemetry."
          headerRight={<ClaimTagBadge tag="ASSUMED" evidenceRef="Doc 01 §E" />}
          className="lg:col-span-5"
        >
          <div className="space-y-3 text-xs">
            <div className="rounded-md border border-slate-200 p-3 dark:border-slate-800">
              <div className="font-semibold text-[#0B192C] dark:text-white">01. Scope Rework Chain</div>
              <p className="mt-1 text-slate-600 dark:text-slate-300">
                Evolving AI requirements → Scope uncertainty → Effort rework. Live flags:{' '}
                <strong className="font-mono text-[#0077B6] dark:text-[#38BDF8]">
                  {analysisResult.ambiguityAndRiskFlags.length}
                </strong>
              </p>
            </div>
            <div className="rounded-md border border-slate-200 p-3 dark:border-slate-800">
              <div className="font-semibold text-[#0B192C] dark:text-white">02. Staffing Delay Chain</div>
              <p className="mt-1 text-slate-600 dark:text-slate-300">
                GenAI & AIOps demand → Static skills matrix lag. Active pool readiness:{' '}
                <strong className="font-mono text-[#0077B6] dark:text-[#38BDF8]">
                  {computedReadiness.overallReadinessScorePct}%
                </strong>
              </p>
            </div>
            <div className="rounded-md border border-slate-200 p-3 dark:border-slate-800">
              <div className="font-semibold text-[#0B192C] dark:text-white">03. Commercial Estimation Chain</div>
              <p className="mt-1 text-slate-600 dark:text-slate-300">
                Uncertain AI productivity → Margin pricing exposure. Active model:{' '}
                <strong className="text-[#0B192C] dark:text-white">{activeProject.pricingExpectation}</strong>
              </p>
            </div>
            {analysisResult.ambiguityAndRiskFlags.length > 0 && (
              <div className="flex items-start gap-2 rounded-md border border-amber-300 bg-amber-50 p-2.5 text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Active Brief Flag: {analysisResult.ambiguityAndRiskFlags[0]}</span>
              </div>
            )}
          </div>
        </SectionCard>
      </div>
    </div>
  );
};
