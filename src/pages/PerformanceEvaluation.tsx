import React, { useMemo, useState } from 'react';
import { Download, FileText, RotateCcw } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ClaimTagBadge, KpiCard, PageHeader, SectionCard } from '../components/ui/HubPrimitives';
import { useProjectHub } from '../context/ProjectHubContext';
import { computeEvaluationSummary } from '../utils/governanceAndReportModel';
import { downloadProjectCsvReport, downloadProjectPdfReport } from '../utils/reportExporter';

interface PerformanceEvaluationProps {
  darkMode: boolean;
}

export const PerformanceEvaluation: React.FC<PerformanceEvaluationProps> = ({ darkMode }) => {
  const {
    evaluationMetrics,
    evaluationLogs,
    updateEvaluationRating,
    addEvaluationLog,
    resetEvaluations,
    buildReportPayload,
  } = useProjectHub();

  const [reviewerNote, setReviewerNote] = useState('');
  const [manualScopingMinutes, setManualScopingMinutes] = useState(180);
  const [prototypeScopingMinutes, setPrototypeScopingMinutes] = useState(65);

  const summary = useMemo(() => computeEvaluationSummary(evaluationMetrics), [evaluationMetrics]);

  const timeReductionPct =
    manualScopingMinutes > 0
      ? Math.round(((manualScopingMinutes - prototypeScopingMinutes) / manualScopingMinutes) * 100)
      : 0;

  const radarData = useMemo(
    () =>
      evaluationMetrics.map((m) => ({
        subject:
          m.criterion === 'Response Accuracy'
            ? 'Accuracy'
            : m.criterion === 'Time Efficiency'
              ? 'Time Efficiency'
              : m.criterion === 'Strategic Relevance'
                ? 'Relevance'
                : m.criterion === 'Ease of Use & Clarity'
                  ? 'Ease of Use'
                  : m.criterion === 'Skill-Match Coverage Rate'
                    ? 'Skill Match'
                    : 'Gate Compliance',
        prototype: m.currentRating,
        target: 4.5,
      })),
    [evaluationMetrics]
  );

  const handleLogReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewerNote.trim()) return;
    addEvaluationLog({
      id: `rev-${Date.now()}`,
      reviewer: 'Faculty / Executive Evaluator',
      avgScore: summary.compositeScore,
      note: reviewerNote.trim(),
      date: new Date().toLocaleDateString(),
    });
    setReviewerNote('');
  };

  const gridStroke = darkMode ? '#1E293B' : '#E2E8F0';
  const axisTick = darkMode ? '#94A3B8' : '#475569';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Performance Evaluation Dashboard"
        description="Measures Mentor E02 evaluation criteria (Response Accuracy, Time Efficiency, Strategic Relevance, Ease of Use) alongside Doc 01 skill coverage and gate compliance."
        claimTag="VERIFIED"
        evidenceRef="E02 Criteria"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => downloadProjectPdfReport(buildReportPayload())}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#0B192C] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#13294B] dark:bg-[#00A8E8] dark:text-[#09111E] whitespace-nowrap"
            >
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Export PDF</span>
            </button>
            <button
              type="button"
              onClick={() => downloadProjectCsvReport(buildReportPayload())}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-[#0B192C] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5 text-[#00A8E8]" aria-hidden="true" />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              onClick={resetEvaluations}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset Scores</span>
            </button>
          </div>
        }
      />

      {/* Explicit 4 Mentor E02 Pillar KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Response Accuracy (E02)"
          value={`${summary.accuracyScore.toFixed(1)} / 5.0`}
          delta={summary.accuracyScore >= 4.5 ? 'Target Met' : 'Target >= 4.5'}
          deltaTone={summary.accuracyScore >= 4.5 ? 'positive' : 'neutral'}
          footnote="Separates verified 10-K facts from assumed/proposed synthetic models."
          claimTag="VERIFIED"
          evidenceRef="E02"
        />
        <KpiCard
          label="Time Efficiency (E02)"
          value={`${summary.timeEfficiencyScore.toFixed(1)} / 5.0`}
          delta={`-${timeReductionPct}% scoping prep`}
          deltaTone="positive"
          footnote="Reduces manual brief-to-scoping preparation time across test briefs."
          claimTag="VERIFIED"
          evidenceRef="E02"
        />
        <KpiCard
          label="Strategic Relevance (E02)"
          value={`${summary.relevanceScore.toFixed(1)} / 5.0`}
          delta="E01–E04 Grounded"
          footnote="Actionability of service mix, reskilling & margin recommendations."
          claimTag="VERIFIED"
          evidenceRef="E02"
        />
        <KpiCard
          label="Ease of Use & Clarity (E02)"
          value={`${summary.easeOfUseScore.toFixed(1)} / 5.0`}
          delta={`Avg ${summary.mentorFourPillarAvg}/5.0`}
          deltaTone="positive"
          footnote="Executive navigability, claim transparency & human approval workflow."
          claimTag="VERIFIED"
          evidenceRef="E02"
        />
      </div>

      {/* Charts Row: Horizontal Benchmark + 6-Axis Radar */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <SectionCard
          title="Evaluation Criteria Benchmark (Scale 1.0–5.0)"
          subtitle={`Composite Score: ${summary.compositeScore}/5.0 across all 6 rubric dimensions.`}
          className="lg:col-span-7"
        >
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={evaluationMetrics}
                layout="vertical"
                margin={{ top: 4, right: 20, left: 24, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} horizontal={false} />
                <XAxis type="number" domain={[0, 5]} tick={{ fill: axisTick, fontSize: 12 }} />
                <YAxis
                  type="category"
                  dataKey="criterion"
                  width={165}
                  tick={{ fill: axisTick, fontSize: 11 }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: darkMode ? '#0F1B2D' : '#FFFFFF',
                    borderColor: darkMode ? '#334155' : '#CBD5E1',
                    borderRadius: '6px',
                    fontSize: '12px',
                    color: darkMode ? '#E2E8F0' : '#334155',
                  }}
                />
                <Bar
                  dataKey="currentRating"
                  name="Prototype Score (/5)"
                  fill="#00A8E8"
                  radius={[0, 4, 4, 0]}
                  barSize={20}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>

        <SectionCard
          title="Prototype vs. Target Benchmark Profile"
          subtitle="Visual balance across E02 mentor measures and Doc 01 governance controls."
          className="lg:col-span-5"
        >
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="62%" data={radarData}>
                <PolarGrid stroke={gridStroke} />
                <PolarAngleAxis dataKey="subject" tick={{ fill: axisTick, fontSize: 10 }} />
                <PolarRadiusAxis domain={[0, 5]} tick={{ fill: axisTick, fontSize: 9 }} />
                <Radar
                  name="Prototype Score"
                  dataKey="prototype"
                  stroke="#00A8E8"
                  fill="#00A8E8"
                  fillOpacity={0.35}
                />
                <Radar
                  name="Target (4.5)"
                  dataKey="target"
                  stroke="#10B981"
                  fill="#10B981"
                  fillOpacity={0.1}
                />
                <Legend wrapperStyle={{ fontSize: '11px', color: axisTick }} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>
      </div>

      {/* Interactive Sliders + Scoping Efficiency Benchmark + Evaluator Log */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <SectionCard
          title="Interactive Criterion Scoring & Time-Efficiency Benchmark"
          subtitle="Adjust scores during faculty or executive walkthroughs; changes persist and export to reports."
          className="lg:col-span-7"
        >
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {evaluationMetrics.map((metric) => (
              <div
                key={metric.id}
                className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="max-w-md">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-[#0B192C] dark:text-white">
                      {metric.criterion}
                    </span>
                    <ClaimTagBadge tag={metric.claimTag} />
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    {metric.baselineNote}
                  </p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <input
                    aria-label={`Score for ${metric.criterion}`}
                    type="range"
                    min={1}
                    max={5}
                    step={0.1}
                    value={metric.currentRating}
                    onChange={(e) => updateEvaluationRating(metric.id, Number(e.target.value))}
                    className="w-28 accent-[#00A8E8]"
                  />
                  <span className="w-12 text-right font-mono text-xs font-semibold tabular-nums">
                    {metric.currentRating.toFixed(1)}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs dark:border-slate-800 dark:bg-slate-900/60">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-[#0B192C] dark:text-white">
                Brief-to-Scoping Prep Time Simulator (Illustrative Test Case)
              </span>
              <ClaimTagBadge tag="PROPOSED" evidenceRef="Doc 01 Timing" />
            </div>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="manual-scoping-mins"
                  className="block text-[11px] text-slate-600 dark:text-slate-300"
                >
                  Manual AS-IS Scoping (mins)
                </label>
                <input
                  id="manual-scoping-mins"
                  type="number"
                  min={15}
                  max={1000}
                  value={manualScopingMinutes}
                  onChange={(e) =>
                    setManualScopingMinutes(Math.max(15, Number(e.target.value) || 15))
                  }
                  className="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label
                  htmlFor="proto-scoping-mins"
                  className="block text-[11px] text-slate-600 dark:text-slate-300"
                >
                  Prototype TO-BE Prep (mins)
                </label>
                <input
                  id="proto-scoping-mins"
                  type="number"
                  min={5}
                  max={500}
                  value={prototypeScopingMinutes}
                  onChange={(e) =>
                    setPrototypeScopingMinutes(Math.max(5, Number(e.target.value) || 5))
                  }
                  className="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <div className="flex flex-col justify-center rounded border border-slate-200 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900">
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Prep Time Reduction
                </span>
                <span className="font-mono text-sm font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                  {manualScopingMinutes - prototypeScopingMinutes} mins ({timeReductionPct}%)
                </span>
              </div>
            </div>
          </div>
        </SectionCard>

        <SectionCard
          title="Record Prototype Test Observation"
          subtitle="Log faculty, mentor, or executive presentation walkthrough feedback."
          className="lg:col-span-5"
        >
          <form onSubmit={handleLogReview} className="space-y-3">
            <div>
              <label
                htmlFor="review-note"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Reviewer Observation
              </label>
              <textarea
                id="review-note"
                rows={3}
                value={reviewerNote}
                onChange={(e) => setReviewerNote(e.target.value)}
                placeholder="Record accuracy, scoping efficiency, relevance, or usability observations..."
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-[#0B192C] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
            <button
              type="submit"
              disabled={!reviewerNote.trim()}
              className="w-full rounded-md bg-[#0B192C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#13294B] disabled:opacity-50 dark:bg-[#00A8E8] dark:text-[#09111E]"
            >
              Log Evaluation Entry (Avg {summary.compositeScore}/5.0)
            </button>
          </form>

          <div className="mt-5 space-y-2.5 border-t border-slate-200 pt-4 dark:border-slate-800">
            <div className="text-xs font-semibold text-[#0B192C] dark:text-white">
              Evaluation Audit Log ({evaluationLogs.length})
            </div>
            <div className="max-h-72 space-y-2.5 overflow-y-auto pr-1">
              {evaluationLogs.map((log) => (
                <div
                  key={log.id}
                  className="rounded-md border border-slate-200 p-3 text-xs dark:border-slate-800"
                >
                  <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="font-semibold text-[#0B192C] dark:text-slate-200">
                      {log.reviewer}
                    </span>
                    <span className="font-mono tabular-nums">
                      {log.avgScore}/5.0 · {log.date}
                    </span>
                  </div>
                  <p className="mt-1 text-slate-600 dark:text-slate-300">{log.note}</p>
                </div>
              ))}
            </div>
          </div>
        </SectionCard>
      </div>
    </div>
  );
};
