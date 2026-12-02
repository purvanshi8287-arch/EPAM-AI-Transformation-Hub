import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { ClaimTagBadge, KpiCard, PageHeader, SectionCard } from '../components/ui/HubPrimitives';
import { useProjectHub } from '../context/ProjectHubContext';
import { GOVERNANCE_ITEMS } from '../data/epamBaselineData';
import type { GovernanceItem, HumanApprovalGate, RiskItem } from '../types/hub';
import {
  classifyRiskScore,
  computeApprovalGateSummary,
  computeRiskMatrixSummary,
} from '../utils/governanceAndReportModel';

const CATEGORIES: Array<'All' | GovernanceItem['category']> = [
  'All',
  'Data Boundary',
  'Epistemic Rigor',
  'Operational Risk',
  'Commercial Pricing',
];

const MATRIX_LEVELS: Array<1 | 2 | 3 | 4 | 5> = [1, 2, 3, 4, 5];

function getHeatmapCellStyle(likelihood: number, impact: number, isSelectedCell: boolean): string {
  const score = likelihood * impact;
  const ring = isSelectedCell ? 'ring-2 ring-[#00A8E8] ring-offset-1 dark:ring-offset-[#0F1B2D]' : '';
  if (score >= 15) {
    return `bg-rose-100/90 border-rose-300 text-rose-950 dark:bg-rose-950/60 dark:border-rose-800 dark:text-rose-100 ${ring}`;
  }
  if (score >= 10) {
    return `bg-orange-100/90 border-orange-300 text-orange-950 dark:bg-orange-950/50 dark:border-orange-800 dark:text-orange-100 ${ring}`;
  }
  if (score >= 5) {
    return `bg-amber-50 border-amber-300 text-amber-950 dark:bg-amber-950/40 dark:border-amber-800 dark:text-amber-100 ${ring}`;
  }
  return `bg-emerald-50 border-emerald-200 text-emerald-950 dark:bg-emerald-950/35 dark:border-emerald-800 dark:text-emerald-100 ${ring}`;
}

export const RiskGovernanceCentre: React.FC = () => {
  const {
    activeProject,
    analysisResult,
    riskItems,
    updateRiskItem,
    resetRisks,
    approvalGates,
    updateApprovalGate,
    resetApprovalGates,
  } = useProjectHub();

  const [selectedCategory, setSelectedCategory] = useState<'All' | GovernanceItem['category']>('All');
  const [selectedRiskId, setSelectedRiskId] = useState<string>(riskItems[0]?.id ?? 'rk-1');

  const selectedRisk = riskItems.find((r) => r.id === selectedRiskId) ?? riskItems[0];
  const riskSummary = useMemo(
    () => computeRiskMatrixSummary(riskItems, analysisResult.ambiguityAndRiskFlags),
    [riskItems, analysisResult.ambiguityAndRiskFlags]
  );
  const gateSummary = useMemo(() => computeApprovalGateSummary(approvalGates), [approvalGates]);

  const items =
    selectedCategory === 'All'
      ? GOVERNANCE_ITEMS
      : GOVERNANCE_ITEMS.filter((g) => g.category === selectedCategory);

  const handleGateAction = (
    gate: HumanApprovalGate,
    nextStatus: HumanApprovalGate['status']
  ) => {
    const timestamp =
      nextStatus === 'Pending Review'
        ? 'Awaiting Sign-Off'
        : new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    updateApprovalGate(gate.id, { status: nextStatus, updatedAt: timestamp });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Risk Assessment Heatmap & Human Approval Centre"
        description="Interactive 5x5 risk assessment matrix, mandatory human-in-the-loop approval gates, data privacy boundaries, and epistemic tagging across the hub."
        claimTag="VERIFIED"
        evidenceRef="E02, G01–G04 & Doc 02"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                resetRisks();
                resetApprovalGates();
              }}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset Risk & Gates</span>
            </button>
          </div>
        }
      />

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Critical / High Risks"
          value={`${riskSummary.criticalCount} Critical · ${riskSummary.highCount} High`}
          delta={`Avg score ${riskSummary.averageRiskScore}/25`}
          deltaTone={riskSummary.criticalCount > 0 ? 'negative' : 'neutral'}
          footnote={`${riskSummary.mitigatedCount} of ${riskSummary.totalRisks} registered risks currently mitigated.`}
          claimTag="ASSUMED"
        />
        <KpiCard
          label="Active Project Scope Flags"
          value={`${riskSummary.activeProjectFlagCount} active`}
          footnote={`Live ambiguity flags parsed for "${activeProject.name}".`}
          claimTag="SYNTHETIC"
        />
        <KpiCard
          label="Human Approval Readiness"
          value={`${gateSummary.approvedCount} / ${gateSummary.totalGates}`}
          delta={gateSummary.readyForCommitment ? 'All Gates Approved' : `${gateSummary.pendingCount} Pending`}
          deltaTone={gateSummary.readyForCommitment ? 'positive' : 'neutral'}
          footnote={`${gateSummary.revisionCount} gate(s) flagged for revision.`}
          claimTag="PROPOSED"
          evidenceRef="Doc 02 §C"
        />
        <KpiCard
          label="Data Privacy Boundary"
          value="Strict Non-PII"
          footnote="Zero internal EPAM client records or confidential financials admitted."
          claimTag="VERIFIED"
          evidenceRef="E02 / G01"
        />
      </div>

      {/* Interactive 5x5 Risk Assessment Heatmap + Selected Risk Inspector */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <SectionCard
          title="5×5 Risk Assessment Heatmap (Likelihood × Impact)"
          subtitle="Click any risk badge inside the matrix to inspect or update its score and mitigation status."
          headerRight={<ClaimTagBadge tag="PROPOSED" evidenceRef="Governance Matrix" />}
          className="lg:col-span-7"
        >
          <div className="overflow-x-auto">
            <div className="min-w-[520px]">
              <div className="grid grid-cols-[88px_repeat(5,minmax(0,1fr))] gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                <div className="text-right pr-2">L \ Impact</div>
                {MATRIX_LEVELS.map((imp) => (
                  <div key={imp} className="text-center font-mono">
                    {imp} · {imp === 1 ? 'Low' : imp === 3 ? 'Mod' : imp === 5 ? 'Sev' : imp === 2 ? 'Min' : 'Maj'}
                  </div>
                ))}
              </div>

              <div className="space-y-1.5">
                {[...MATRIX_LEVELS].reverse().map((lik) => (
                  <div
                    key={lik}
                    className="grid grid-cols-[88px_repeat(5,minmax(0,1fr))] gap-1.5 items-stretch"
                  >
                    <div className="flex items-center justify-end pr-2 font-mono text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                      L{lik} {lik === 5 ? '(V.High)' : lik === 1 ? '(Rare)' : ''}
                    </div>
                    {MATRIX_LEVELS.map((imp) => {
                      const cellRisks = riskItems.filter(
                        (r) => r.likelihood === lik && r.impact === imp
                      );
                      const isCellActive =
                        selectedRisk && selectedRisk.likelihood === lik && selectedRisk.impact === imp;
                      return (
                        <div
                          key={`${lik}-${imp}`}
                          className={`min-h-[58px] rounded border p-1.5 flex flex-col justify-between transition-shadow ${getHeatmapCellStyle(
                            lik,
                            imp,
                            Boolean(isCellActive)
                          )}`}
                        >
                          <div className="flex items-center justify-between text-[10px] font-mono opacity-75">
                            <span>{lik * imp}</span>
                            {cellRisks.length > 0 && <span>({cellRisks.length})</span>}
                          </div>
                          <div className="flex flex-wrap gap-1 mt-1">
                            {cellRisks.map((r) => (
                              <button
                                key={r.id}
                                type="button"
                                onClick={() => setSelectedRiskId(r.id)}
                                title={r.title}
                                className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold transition-colors ${
                                  selectedRisk?.id === r.id
                                    ? 'bg-[#0B192C] text-white dark:bg-white dark:text-[#0B192C]'
                                    : 'bg-white/80 text-[#0B192C] hover:bg-white dark:bg-slate-900/80 dark:text-white'
                                }`}
                              >
                                {r.ref}
                              </button>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-4 text-[11px] text-slate-600 dark:text-slate-300">
                <span className="font-semibold">Severity Score Legend (L × I):</span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded bg-emerald-200 border border-emerald-400" />
                  1–4 Low
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded bg-amber-200 border border-amber-400" />
                  5–9 Medium
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded bg-orange-200 border border-orange-400" />
                  10–14 High
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded bg-rose-200 border border-rose-400" />
                  15–25 Critical
                </span>
              </div>
            </div>
          </div>
        </SectionCard>

        {/* Selected Risk Inspector + Live Project Scope Risks */}
        <SectionCard
          title="Risk Inspector & Mitigation Control"
          subtitle="Adjust likelihood, impact, or status to update the heatmap."
          headerRight={selectedRisk && <ClaimTagBadge tag={selectedRisk.claimTag} evidenceRef={selectedRisk.evidenceRef} />}
          className="lg:col-span-5"
        >
          {selectedRisk && (
            <div className="space-y-4 text-xs">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-bold text-[#0077B6] dark:text-[#38BDF8]">
                    {selectedRisk.ref} · {selectedRisk.category}
                  </span>
                  <span className="font-mono font-semibold text-[#0B192C] dark:text-white">
                    Score: {classifyRiskScore(selectedRisk.likelihood, selectedRisk.impact).score} (
                    {classifyRiskScore(selectedRisk.likelihood, selectedRisk.impact).band})
                  </span>
                </div>
                <h3 className="mt-1 text-sm font-semibold text-[#0B192C] dark:text-white">
                  {selectedRisk.title}
                </h3>
                <p className="mt-1.5 leading-relaxed text-slate-600 dark:text-slate-300">
                  <strong className="text-[#0B192C] dark:text-white">Mitigation: </strong>
                  {selectedRisk.mitigationPlan}
                </p>
                <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  Risk Owner: {selectedRisk.owner}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 border-t border-slate-200 pt-3 dark:border-slate-800">
                <div>
                  <label htmlFor="risk-likelihood" className="block text-[11px] font-medium text-slate-600 dark:text-slate-300">
                    Likelihood (1–5)
                  </label>
                  <select
                    id="risk-likelihood"
                    value={selectedRisk.likelihood}
                    onChange={(e) =>
                      updateRiskItem(selectedRisk.id, {
                        likelihood: Number(e.target.value) as RiskItem['likelihood'],
                      })
                    }
                    className="mt-1 w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  >
                    {[1, 2, 3, 4, 5].map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="risk-impact" className="block text-[11px] font-medium text-slate-600 dark:text-slate-300">
                    Impact (1–5)
                  </label>
                  <select
                    id="risk-impact"
                    value={selectedRisk.impact}
                    onChange={(e) =>
                      updateRiskItem(selectedRisk.id, {
                        impact: Number(e.target.value) as RiskItem['impact'],
                      })
                    }
                    className="mt-1 w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  >
                    {[1, 2, 3, 4, 5].map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="risk-status" className="block text-[11px] font-medium text-slate-600 dark:text-slate-300">
                    Status
                  </label>
                  <select
                    id="risk-status"
                    value={selectedRisk.mitigationStatus}
                    onChange={(e) =>
                      updateRiskItem(selectedRisk.id, {
                        mitigationStatus: e.target.value as RiskItem['mitigationStatus'],
                      })
                    }
                    className="mt-1 w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  >
                    <option value="Open">Open</option>
                    <option value="Mitigated">Mitigated</option>
                    <option value="Escalated">Escalated</option>
                  </select>
                </div>
              </div>

              {/* Dynamic Project Flags */}
              <div className="border-t border-slate-200 pt-3 dark:border-slate-800">
                <div className="flex items-center gap-1.5 font-semibold text-[#0B192C] dark:text-white">
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
                  <span>Live Scope Flags ({activeProject.name})</span>
                </div>
                {analysisResult.ambiguityAndRiskFlags.length === 0 ? (
                  <p className="mt-1 text-slate-500 dark:text-slate-400">
                    No active scope ambiguity flags detected for the current configuration.
                  </p>
                ) : (
                  <ul className="mt-1.5 space-y-1 text-[11px] text-amber-900 dark:text-amber-200">
                    {analysisResult.ambiguityAndRiskFlags.map((flag) => (
                      <li key={flag} className="rounded bg-amber-50 px-2 py-1 dark:bg-amber-950/40">
                        {flag}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </SectionCard>
      </div>

      {/* Interactive Human-in-the-Loop Approval System */}
      <SectionCard
        title="Human-in-the-Loop Approval Gate System (Doc 02 §C)"
        subtitle={`Mandatory executive and technical sign-off ledger for "${activeProject.name}". Approving gates updates exported PDF/CSV reports.`}
        headerRight={
          <span
            className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-semibold ${
              gateSummary.readyForCommitment
                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
            }`}
          >
            {gateSummary.readyForCommitment ? (
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>
              {gateSummary.approvedCount} / {gateSummary.totalGates} Gates Approved
            </span>
          </span>
        }
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {approvalGates.map((gate) => (
            <div
              key={gate.id}
              className="flex flex-col justify-between rounded-lg border border-slate-200 p-4 text-xs dark:border-slate-800"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-medium text-[#0077B6] dark:text-[#38BDF8]">
                      {gate.stageRef}
                    </div>
                    <h3 className="text-sm font-semibold text-[#0B192C] dark:text-white">
                      {gate.roleTitle}
                    </h3>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-semibold ${
                      gate.status === 'Approved'
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : gate.status === 'Revision Requested'
                          ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                          : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {gate.status === 'Approved' && <CheckCircle2 className="h-3 w-3" aria-hidden="true" />}
                    {gate.status === 'Revision Requested' && <XCircle className="h-3 w-3" aria-hidden="true" />}
                    <span>{gate.status}</span>
                  </span>
                </div>

                <p className="mt-2 leading-relaxed text-slate-600 dark:text-slate-300">
                  {gate.checklistSummary}
                </p>

                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor={`reviewer-${gate.id}`}
                      className="block text-[11px] font-medium text-slate-600 dark:text-slate-400"
                    >
                      Sign-Off Owner
                    </label>
                    <input
                      id={`reviewer-${gate.id}`}
                      type="text"
                      value={gate.reviewerName}
                      onChange={(e) => updateApprovalGate(gate.id, { reviewerName: e.target.value })}
                      className="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1 text-xs text-[#0B192C] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor={`notes-${gate.id}`}
                      className="block text-[11px] font-medium text-slate-600 dark:text-slate-400"
                    >
                      Approval Rationale / Note
                    </label>
                    <input
                      id={`notes-${gate.id}`}
                      type="text"
                      value={gate.decisionNotes}
                      onChange={(e) => updateApprovalGate(gate.id, { decisionNotes: e.target.value })}
                      className="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1 text-xs text-[#0B192C] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                  </div>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                  Updated: {gate.updatedAt}
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleGateAction(gate, 'Approved')}
                    className="rounded bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700 whitespace-nowrap"
                  >
                    Approve Gate
                  </button>
                  <button
                    type="button"
                    onClick={() => handleGateAction(gate, 'Revision Requested')}
                    className="rounded border border-rose-300 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-800 hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200 whitespace-nowrap"
                  >
                    Request Revision
                  </button>
                  {gate.status !== 'Pending Review' && (
                    <button
                      type="button"
                      onClick={() => handleGateAction(gate, 'Pending Review')}
                      className="rounded border border-slate-200 px-2 py-1 text-[11px] text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 whitespace-nowrap"
                    >
                      Reset
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </SectionCard>

      {/* Epistemic Tagging Standard & Governance Controls */}
      <SectionCard
        title="Epistemic Tagging Standard & Governance Controls"
        subtitle="Filter core governance guardrails enforced across every analytical view."
        headerRight={
          <div className="flex flex-wrap gap-1 rounded-md border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-slate-800">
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
        }
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 text-xs mb-5">
          <div className="rounded-md border border-slate-200 p-3.5 dark:border-slate-800">
            <ClaimTagBadge tag="VERIFIED" evidenceRef="E01–E04" />
            <p className="mt-2 text-slate-600 dark:text-slate-300">
              Directly backed by SEC Form 10-K (E03), FY2025 earnings results (E04), or logged mentor correspondence (E01–E02).
            </p>
          </div>
          <div className="rounded-md border border-slate-200 p-3.5 dark:border-slate-800">
            <ClaimTagBadge tag="ASSUMED" evidenceRef="Team Model" />
            <p className="mt-2 text-slate-600 dark:text-slate-300">
              Academic team interpretation or illustrative parameterization created where internal EPAM operational data is unavailable.
            </p>
          </div>
          <div className="rounded-md border border-slate-200 p-3.5 dark:border-slate-800">
            <ClaimTagBadge tag="PROPOSED" evidenceRef="Doc 02" />
            <p className="mt-2 text-slate-600 dark:text-slate-300">
              Future workflow improvement, reskilling cohort structure, or decision-support feature designed by Learning Team 1.
            </p>
          </div>
          <div className="rounded-md border border-slate-200 p-3.5 dark:border-slate-800">
            <ClaimTagBadge tag="PENDING" evidenceRef="R01–R06" />
            <p className="mt-2 text-slate-600 dark:text-slate-300">
              Items awaiting detailed workflow, tooling, or approval clarification from organisational mentor Madhur Maheshwari.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {items.map((item) => (
            <div
              key={item.id}
              className="rounded-md border border-slate-200 p-4 text-xs dark:border-slate-800"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-mono text-[11px] font-semibold text-[#0077B6] dark:text-[#38BDF8]">
                    {item.ref} · {item.category}
                  </div>
                  <h4 className="mt-0.5 text-sm font-semibold text-[#0B192C] dark:text-white">
                    {item.title}
                  </h4>
                </div>
                <ClaimTagBadge tag={item.claimTag} />
              </div>
              <p className="mt-2 leading-relaxed text-slate-600 dark:text-slate-300">{item.description}</p>
              <div className="mt-2 border-t border-slate-100 pt-2 dark:border-slate-800">
                <span className="font-semibold text-[#0B192C] dark:text-white">Control Measure: </span>
                <span className="text-slate-600 dark:text-slate-300">{item.controlMeasure}</span>
              </div>
              <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                Owner: {item.owner} · Status: {item.status}
              </div>
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
};
