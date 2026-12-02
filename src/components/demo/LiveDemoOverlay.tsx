import React from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Play,
  Sparkles,
  X,
} from 'lucide-react';
import { useAdvisor } from '../../context/AdvisorContext';
import { useProjectHub } from '../../context/ProjectHubContext';
import type { PageId } from '../../types/hub';
import {
  computeApprovalGateSummary,
  computeEvaluationSummary,
  computeRiskMatrixSummary,
} from '../../utils/governanceAndReportModel';
import { downloadProjectCsvReport, downloadProjectPdfReport } from '../../utils/reportExporter';

export interface DemoStage {
  index: number;
  title: string;
  pageId: PageId;
  secondaryPageId?: PageId;
  secondaryLabel?: string;
  objective: string;
  talkingPoint: string;
}

export const DEMO_STAGES: DemoStage[] = [
  {
    index: 0,
    title: '01. Client Requirements',
    pageId: 'client-requirement-analyser',
    objective: 'Structure evolving AI-era client briefs before commercial commitment.',
    talkingPoint:
      'Demonstrate live parsing of sector, budget, AI complexity, technical skills, and automatic ambiguity/risk flag detection synced across the entire hub.',
  },
  {
    index: 1,
    title: '02. Workforce Analysis',
    pageId: 'workforce-skill-gap-analysis',
    objective: 'Diagnose AI, cloud, data & QA skill gaps without exposing PII.',
    talkingPoint:
      'Highlight CSV/Excel anonymised upload, the 5-domain skill-gap heatmap, and live readiness gap vs. EPAM’s ~62,850 global workforce baseline (E04).',
  },
  {
    index: 2,
    title: '03. Reskilling',
    pageId: 'reskilling-planner',
    objective: 'Convert skill deficits into actionable cohorts and personalised courses.',
    talkingPoint:
      'Showcase macro reskilling cohort sizing alongside EMP-level personalised course recommendations matched to the active project’s technical gaps.',
  },
  {
    index: 3,
    title: '04. Delivery Optimisation',
    pageId: 'ai-delivery-optimisation',
    secondaryPageId: 'business-process-analysis',
    secondaryLabel: 'View AS-IS vs TO-BE Flow',
    objective: 'Accelerate SDLC cycles while enforcing mandatory human verification gates.',
    talkingPoint:
      'Adjust AI adoption intensity across the 5 SDLC stages, then inspect the interactive AS-IS vs. TO-BE workflow and simulated exception gates.',
  },
  {
    index: 4,
    title: '05. Financial Analysis',
    pageId: 'financial-profitability-simulator',
    objective: 'Stress-test margin recovery, ROI, payback, and break-even thresholds.',
    talkingPoint:
      'Walk through the verified CFO synthetic benchmark ($80k revenue -> $60k traditional vs. $55k AI cost, +6.25 pp margin lift, 71.43% ROI) vs. EPAM FY2025 9.5% margin (E03).',
  },
  {
    index: 5,
    title: '06. Risk Evaluation',
    pageId: 'risk-governance-centre',
    secondaryPageId: 'evidence-centre',
    secondaryLabel: 'Inspect Evidence E01–E04',
    objective: 'Govern AI adoption with a 5×5 risk heatmap, human approvals & claim tags.',
    talkingPoint:
      'Click risks on the 5×5 heatmap, sign off a Human Approval Gate, and verify strict epistemic tagging (VERIFIED, ASSUMED, PROPOSED, PENDING) anchored in E01–E04.',
  },
  {
    index: 6,
    title: '07. Final Recommendations',
    pageId: 'ai-strategic-advisor',
    secondaryPageId: 'performance-evaluation',
    secondaryLabel: 'View E02 Evaluation',
    objective: 'Synthesize executive recommendations, evaluation scores & downloadable reports.',
    talkingPoint:
      'Generate a 7-part structured executive summary in the AI Strategic Advisor, review Mentor E02 scores (Accuracy, Time, Relevance, Ease of Use), and export PDF/CSV reports.',
  },
];

interface LiveDemoOverlayProps {
  isOpen: boolean;
  currentStepIndex: number;
  onSelectStep: (index: number) => void;
  onNavigate: (page: PageId) => void;
  onClose: () => void;
}

export const LiveDemoOverlay: React.FC<LiveDemoOverlayProps> = ({
  isOpen,
  currentStepIndex,
  onSelectStep,
  onNavigate,
  onClose,
}) => {
  const {
    activeProject,
    analysisResult,
    computedReadiness,
    reskillingSummary,
    cfoMetrics,
    riskItems,
    approvalGates,
    evaluationMetrics,
    buildReportPayload,
  } = useProjectHub();
  const { generateProjectSummary, setMode } = useAdvisor();

  if (!isOpen) return null;

  const stage = DEMO_STAGES[currentStepIndex] ?? DEMO_STAGES[0];
  const riskSum = computeRiskMatrixSummary(riskItems, analysisResult.ambiguityAndRiskFlags);
  const gateSum = computeApprovalGateSummary(approvalGates);
  const evalSum = computeEvaluationSummary(evaluationMetrics);

  const goToStep = (idx: number) => {
    const clamped = Math.max(0, Math.min(DEMO_STAGES.length - 1, idx));
    onSelectStep(clamped);
    onNavigate(DEMO_STAGES[clamped].pageId);
  };

  const getLiveStageTelemetry = (): string => {
    switch (stage.index) {
      case 0:
        return `${activeProject.name} · $${activeProject.budgetM.toFixed(1)}M · ${analysisResult.ambiguityAndRiskFlags.length} scope flags`;
      case 1:
        return `Pool Readiness ${computedReadiness.overallReadinessScorePct}% (Target ${computedReadiness.targetReadinessScorePct}%) · ${computedReadiness.availableFteEquivalent} available FTE`;
      case 2:
        return `${reskillingSummary.totalEngineersTargeted.toLocaleString('en-US')} engineers · ${reskillingSummary.totalTrainingHours.toLocaleString('en-US')} training hrs`;
      case 3:
        return `5 mandatory SDLC human gates · Interactive AS-IS vs. TO-BE workflow active`;
      case 4:
        return `Savings ${cfoMetrics.potentialSavings !== null ? `$${cfoMetrics.potentialSavings.toLocaleString('en-US')}` : 'N/A'} · Margin Lift ${cfoMetrics.marginImprovementPp !== null ? `+${cfoMetrics.marginImprovementPp.toFixed(2)} pp` : 'N/A'} · ROI ${cfoMetrics.roiPct !== null ? `${cfoMetrics.roiPct.toFixed(2)}%` : 'N/A'}`;
      case 5:
        return `${riskSum.criticalCount} Critical / ${riskSum.highCount} High risks · ${gateSum.approvedCount}/${gateSum.totalGates} Human Gates Approved`;
      case 6:
        return `Mentor E02 Avg ${evalSum.mentorFourPillarAvg}/5.0 · Ready for Executive PDF & CSV Export`;
      default:
        return '';
    }
  };

  return (
    <section
      aria-label="Live Demo Presenter Guide"
      className="border-b border-[#00A8E8]/40 bg-[#0B192C] px-4 py-3 text-white lg:px-6"
    >
      <div className="mx-auto max-w-7xl space-y-2.5">
        {/* Top Presenter Header Row */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded bg-[#00A8E8] px-2 py-0.5 text-[11px] font-bold text-[#09111E] whitespace-nowrap">
              <Play className="h-3 w-3" aria-hidden="true" />
              <span>LIVE DEMO MODE</span>
            </span>
            <h2 className="text-xs sm:text-sm font-bold text-white">
              Stage {stage.index + 1} of {DEMO_STAGES.length}: {stage.title.replace(/^\d+\.\s*/, '')}
            </h2>
            <span className="hidden md:inline text-xs text-[#38BDF8] font-mono tabular-nums">
              {getLiveStageTelemetry()}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              disabled={stage.index === 0}
              onClick={() => goToStep(stage.index - 1)}
              className="inline-flex h-7 items-center gap-1 rounded border border-slate-700 bg-slate-800 px-2.5 text-xs font-medium text-white hover:bg-slate-700 disabled:opacity-40 whitespace-nowrap"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Previous</span>
            </button>
            <button
              type="button"
              disabled={stage.index === DEMO_STAGES.length - 1}
              onClick={() => goToStep(stage.index + 1)}
              className="inline-flex h-7 items-center gap-1 rounded bg-[#00A8E8] px-2.5 text-xs font-semibold text-[#09111E] hover:bg-[#38BDF8] disabled:opacity-40 whitespace-nowrap"
            >
              <span>Next Stage</span>
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Exit Live Demo Mode"
              className="inline-flex h-7 items-center gap-1 rounded border border-slate-700 px-2 text-xs text-slate-300 hover:bg-white/10 hover:text-white whitespace-nowrap"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Exit Demo</span>
            </button>
          </div>
        </div>

        {/* Stepper Pills */}
        <div className="flex flex-wrap gap-1.5">
          {DEMO_STAGES.map((s) => {
            const active = s.index === stage.index;
            return (
              <button
                key={s.title}
                type="button"
                onClick={() => goToStep(s.index)}
                className={`rounded px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-white text-[#0B192C] font-semibold'
                    : 'bg-white/10 text-slate-300 hover:bg-white/20 hover:text-white'
                }`}
              >
                {s.title}
              </button>
            );
          })}
        </div>

        {/* Talking Point + Quick Presenter Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-slate-700/80 bg-slate-900/60 px-3 py-2 text-xs">
          <div className="min-w-0 flex-1">
            <span className="font-semibold text-[#38BDF8]">Presenter Cue: </span>
            <span className="text-slate-200">{stage.talkingPoint}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {stage.secondaryPageId && stage.secondaryLabel && (
              <button
                type="button"
                onClick={() => onNavigate(stage.secondaryPageId!)}
                className="rounded border border-[#38BDF8]/50 px-2.5 py-1 text-[11px] font-medium text-[#38BDF8] hover:bg-[#38BDF8]/10 whitespace-nowrap"
              >
                {stage.secondaryLabel}
              </button>
            )}

            {stage.index === 6 && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onNavigate('ai-strategic-advisor');
                    setMode('rules');
                    void generateProjectSummary('rules');
                  }}
                  className="inline-flex items-center gap-1 rounded bg-emerald-500 px-2.5 py-1 text-[11px] font-semibold text-slate-950 hover:bg-emerald-400 whitespace-nowrap"
                >
                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                  <span>Generate Demo Summary</span>
                </button>
                <button
                  type="button"
                  onClick={() => downloadProjectPdfReport(buildReportPayload())}
                  className="inline-flex items-center gap-1 rounded border border-slate-600 bg-slate-800 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-slate-700 whitespace-nowrap"
                >
                  <FileText className="h-3 w-3 text-[#38BDF8]" aria-hidden="true" />
                  <span>Download PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => downloadProjectCsvReport(buildReportPayload())}
                  className="inline-flex items-center gap-1 rounded border border-slate-600 bg-slate-800 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-slate-700 whitespace-nowrap"
                >
                  <Download className="h-3 w-3 text-[#38BDF8]" aria-hidden="true" />
                  <span>Download CSV</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
