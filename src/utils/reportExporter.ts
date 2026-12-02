import { jsPDF } from 'jspdf';
import {
  buildProjectCsvReport,
  classifyRiskScore,
  computeApprovalGateSummary,
  computeEvaluationSummary,
  computeRiskMatrixSummary,
  computeTaskTrackerSummary,
  type FullHubReportPayload,
} from './governanceAndReportModel';

function fmtCurrency(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return 'N/A';
  return `$${value.toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
}

function fmtPct(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return 'N/A';
  return `${value.toFixed(2)}%`;
}

function slugifyName(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '')
      .slice(0, 40) || 'epam_transformation_project'
  );
}

export function downloadProjectCsvReport(payload: FullHubReportPayload): void {
  const csv = buildProjectCsvReport(payload);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `EPAM_Decision_Hub_Report_${slugifyName(payload.activeProject.name)}.csv`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export function downloadProjectPdfReport(payload: FullHubReportPayload): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 15;
  const maxTextWidth = pageWidth - margin * 2;
  let y = 18;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > pageHeight - 16) {
      doc.addPage();
      y = 18;
    }
  };

  const addSectionTitle = (title: string) => {
    ensureSpace(14);
    doc.setFillColor(241, 245, 249);
    doc.rect(margin, y - 4, maxTextWidth, 7, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(11, 25, 44);
    doc.text(title, margin + 2, y + 0.5);
    y += 7;
  };

  const addBodyLine = (text: string, boldPrefix?: string) => {
    doc.setFontSize(9);
    doc.setTextColor(51, 65, 85);
    const full = boldPrefix ? `${boldPrefix} ${text}` : text;
    const lines = doc.splitTextToSize(full, maxTextWidth) as string[];
    ensureSpace(lines.length * 4.5 + 2);
    if (boldPrefix && lines.length === 1) {
      doc.setFont('helvetica', 'bold');
      doc.text(boldPrefix, margin, y);
      const prefixWidth = doc.getTextWidth(`${boldPrefix} `);
      doc.setFont('helvetica', 'normal');
      doc.text(text, margin + prefixWidth, y);
      y += 4.6;
    } else {
      doc.setFont('helvetica', 'normal');
      doc.text(lines, margin, y);
      y += lines.length * 4.4 + 1;
    }
  };

  // Top Navy Header Banner
  doc.setFillColor(11, 25, 44);
  doc.rect(0, 0, pageWidth, 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('EPAM AI Transformation & Decision Intelligence Hub', margin, 11);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(186, 230, 253);
  doc.text(
    'Independent FIIB PGDM-FM Academic Prototype (Learning Team 1) — Not an Official EPAM Systems Application',
    margin,
    17
  );
  doc.setTextColor(226, 232, 240);
  doc.text(`Project Report: ${payload.activeProject.name}  |  Generated: ${new Date(payload.generatedAtIso).toLocaleString()}`, margin, 23);

  y = 35;

  // 1. Verified EPAM Baseline
  addSectionTitle('1. Verified EPAM Historical Baseline (E03 Form 10-K & E04 Financial Results)');
  addBodyLine(
    'FY2023: Revenue $4,690.5M, Operating Income $501.2M (10.7% margin) | FY2024: Revenue $4,727.9M, Operating Income $544.6M (11.5% margin) | FY2025: Revenue $5,457.1M, Operating Income $520.0M (9.5% margin).',
    '[VERIFIED E03]'
  );
  addBodyLine(
    'FY2025 global workforce ~62,850 employees with active management investment in AI-native transformation and continuous talent upskilling. Public filings establish corporate context, not causal proof of internal AI bottlenecks.',
    '[VERIFIED E04]'
  );

  // 2. Active Project & Requirement Analysis
  y += 2;
  addSectionTitle('2. Active Project Scope & Client Requirement Analysis (Synthetic / Proposed)');
  addBodyLine(
    `Sector: ${payload.activeProject.clientSector} | Budget: $${payload.activeProject.budgetM.toFixed(1)}M | Timeline: ${payload.activeProject.targetTimelineMonths} months | Pricing: ${payload.activeProject.pricingExpectation} | AI Complexity: ${payload.activeProject.aiRequirementLevel}.`,
    '[SYNTHETIC]'
  );
  addBodyLine(payload.analysisResult.recommendedDeliveryModel, '[PROPOSED Delivery Model]');
  addBodyLine(
    payload.analysisResult.ambiguityAndRiskFlags.join(' | ') || 'No immediate scope ambiguity flags triggered.',
    '[Scope Risk Flags]'
  );

  // 3. Portfolio & Workforce Readiness
  y += 2;
  addSectionTitle('3. Service Portfolio Mix & Workforce Reskilling Readiness');
  for (const line of payload.portfolioAllocation) {
    addBodyLine(
      `${line.name}: Current ${line.currentSharePct}% -> Target ${line.targetSharePct}% | Project Allocation ${line.projectRecommendedSharePct}% ($${line.allocatedBudgetM.toFixed(2)}M) [${line.claimTag}]`
    );
  }
  addBodyLine(
    `Pool Readiness: ${payload.computedReadiness.overallReadinessScorePct}% vs Target ${payload.computedReadiness.targetReadinessScorePct}% (Gap -${payload.computedReadiness.readinessGapPp} pp) | Available FTE Equivalent: ${payload.computedReadiness.availableFteEquivalent} | Reskilling Plan: ${payload.reskillingSummary.totalEngineersTargeted.toLocaleString('en-US')} seats (${payload.reskillingSummary.totalTrainingHours.toLocaleString('en-US')} modeled hrs).`,
    '[SYNTHETIC/PROPOSED]'
  );

  // 4. CFO Financial & Profitability Simulation
  y += 2;
  addSectionTitle('4. CFO Financial & Profitability Simulation (Illustrative Model — Not Actual EPAM Results)');
  const f = payload.cfoMetrics;
  addBodyLine(
    `Revenue: ${fmtCurrency(payload.cfoInputs.projectRevenue)} | Traditional Cost: ${fmtCurrency(f.traditionalCost)} (${fmtPct(f.traditionalMarginPct)} margin) | AI-Assisted Cost: ${fmtCurrency(f.aiAssistedCost)} (${fmtPct(f.aiAssistedMarginPct)} margin).`
  );
  addBodyLine(
    `Modeled Savings: ${fmtCurrency(f.potentialSavings)} | Margin Improvement: ${f.marginImprovementPp !== null ? `+${f.marginImprovementPp.toFixed(2)} pp` : 'N/A'} | ROI: ${fmtPct(f.roiPct)} | Payback: ${f.paybackMonths !== null ? `${f.paybackMonths.toFixed(2)} months` : 'N/A'} | Break-Even Reduction: ${fmtPct(f.breakEvenHoursReductionPct)}.`
  );

  // 5. Risk Heatmap & Human Approval Gates
  y += 2;
  const riskSum = computeRiskMatrixSummary(payload.riskItems, payload.analysisResult.ambiguityAndRiskFlags);
  const gateSum = computeApprovalGateSummary(payload.approvalGates);
  addSectionTitle('5. Risk Assessment Matrix & Human-in-the-Loop Approval Gates');
  addBodyLine(
    `Tracked Risks: ${riskSum.totalRisks} (${riskSum.criticalCount} Critical, ${riskSum.highCount} High, ${riskSum.openCount} Open/Escalated, ${riskSum.mitigatedCount} Mitigated) | Approval Gates Signed Off: ${gateSum.approvedCount}/${gateSum.totalGates}.`
  );
  for (const r of payload.riskItems.slice(0, 5)) {
    const { score, band } = classifyRiskScore(r.likelihood, r.impact);
    addBodyLine(`${r.ref} [${r.claimTag} | L${r.likelihood}xI${r.impact}=${score} ${band} | ${r.mitigationStatus}]: ${r.title} — ${r.mitigationPlan}`);
  }
  for (const gate of payload.approvalGates) {
    addBodyLine(`${gate.roleTitle} (${gate.stageRef}): ${gate.status} — ${gate.decisionNotes}`);
  }

  // 6. Performance Evaluation, Task Tracker & Evidence E01-E04
  y += 2;
  const evalSum = computeEvaluationSummary(payload.evaluationMetrics);
  const taskSum = computeTaskTrackerSummary(payload.teamTasks);
  addSectionTitle('6. Performance Evaluation (E02), Task Tracker & Evidence References');
  addBodyLine(
    `Mentor E02 Evaluation Scores (1–5): Response Accuracy ${evalSum.accuracyScore.toFixed(1)}, Time Efficiency ${evalSum.timeEfficiencyScore.toFixed(1)}, Strategic Relevance ${evalSum.relevanceScore.toFixed(1)}, Ease of Use ${evalSum.easeOfUseScore.toFixed(1)} (4-Pillar Avg: ${evalSum.mentorFourPillarAvg}/5.0).`
  );
  addBodyLine(
    `WIP 2 Task Tracker: ${taskSum.complete} of ${taskSum.total} tasks complete (${taskSum.completionPct}%), ${taskSum.inProgress} in progress, ${taskSum.blocked} blocked (awaiting internal workflow clarification).`
  );
  addBodyLine(
    'Evidence Citations: E01 (WIP 1 mentor communication) | E02 (WIP 2 mentor follow-up) | E03 (EPAM FY2025 Form 10-K) | E04 (EPAM FY2025 financial results). Epistemic Categories: VERIFIED, ASSUMED, PROPOSED, PENDING.'
  );

  // Page Numbers Footer
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i += 1) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `Independent FIIB Academic Prototype · EPAM AI Transformation Hub · Page ${i} of ${totalPages}`,
      margin,
      pageHeight - 8
    );
  }

  doc.save(`EPAM_AI_Transformation_Report_${slugifyName(payload.activeProject.name)}.pdf`);
}
