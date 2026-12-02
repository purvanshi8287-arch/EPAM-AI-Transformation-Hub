import React, { useMemo, useState } from 'react';
import { Download, FileText, Search } from 'lucide-react';
import { ClaimTagBadge, KpiCard, PageHeader, SectionCard } from '../components/ui/HubPrimitives';
import { useProjectHub } from '../context/ProjectHubContext';
import {
  EVIDENCE_RECORDS,
  EXTENDED_EVIDENCE_LIBRARY,
  MENTOR_REQUEST_REGISTER,
} from '../data/epamBaselineData';
import type { ExtendedEvidenceEntry } from '../types/hub';
import { downloadProjectCsvReport, downloadProjectPdfReport } from '../utils/reportExporter';

const EVIDENCE_CATEGORIES: Array<'All' | ExtendedEvidenceEntry['category']> = [
  'All',
  'VERIFIED',
  'ASSUMED',
  'PROPOSED',
  'PENDING',
];

export const EvidenceCentre: React.FC = () => {
  const { buildReportPayload } = useProjectHub();
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | ExtendedEvidenceEntry['category']>('All');

  const q = query.trim().toLowerCase();

  const categoryCounts = useMemo(
    () => ({
      VERIFIED: EXTENDED_EVIDENCE_LIBRARY.filter((e) => e.category === 'VERIFIED').length,
      ASSUMED: EXTENDED_EVIDENCE_LIBRARY.filter((e) => e.category === 'ASSUMED').length,
      PROPOSED: EXTENDED_EVIDENCE_LIBRARY.filter((e) => e.category === 'PROPOSED').length,
      PENDING: EXTENDED_EVIDENCE_LIBRARY.filter((e) => e.category === 'PENDING').length,
    }),
    []
  );

  const filteredPrimary = EVIDENCE_RECORDS.filter(
    (e) =>
      (!q ||
        e.ref.toLowerCase().includes(q) ||
        e.title.toLowerCase().includes(q) ||
        e.summary.toLowerCase().includes(q)) &&
      (selectedCategory === 'All' || selectedCategory === 'VERIFIED')
  );

  const filteredLibrary = EXTENDED_EVIDENCE_LIBRARY.filter((item) => {
    const matchesCategory = selectedCategory === 'All' || item.category === selectedCategory;
    const matchesSearch =
      !q ||
      item.ref.toLowerCase().includes(q) ||
      item.title.toLowerCase().includes(q) ||
      item.summary.toLowerCase().includes(q) ||
      item.appliesToModule.toLowerCase().includes(q);
    return matchesCategory && matchesSearch;
  });

  const filteredRegister = MENTOR_REQUEST_REGISTER.filter(
    (r) =>
      !q ||
      r.ref.toLowerCase().includes(q) ||
      r.gapArea.toLowerCase().includes(q) ||
      r.mentorResponse.toLowerCase().includes(q)
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Evidence Library & Audit Centre"
        description="Complete evidence index classified by VERIFIED, ASSUMED, PROPOSED, and PENDING categories, anchored by E01–E04 primary sources and the R01–R06 mentor log."
        claimTag="VERIFIED"
        evidenceRef="E01–E04"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Filter evidence and mentor records"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter (e.g. 10-K, E02, R04)..."
                className="w-52 rounded-md border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-xs text-[#0B192C] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>

            <button
              type="button"
              onClick={() => downloadProjectPdfReport(buildReportPayload())}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#0B192C] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#13294B] dark:bg-[#00A8E8] dark:text-[#09111E] dark:hover:bg-[#38BDF8] whitespace-nowrap"
            >
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Export PDF</span>
            </button>

            <button
              type="button"
              onClick={() => downloadProjectCsvReport(buildReportPayload())}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-[#0B192C] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5 text-[#00A8E8]" aria-hidden="true" />
              <span>Export CSV</span>
            </button>
          </div>
        }
      />

      {/* 4 Epistemic Category Summary KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="VERIFIED Sources"
          value={`${categoryCounts.VERIFIED} Primary Docs`}
          footnote="E01 (WIP 1 mentor), E02 (WIP 2 mentor), E03 (FY2025 Form 10-K), E04 (FY2025 results)."
          claimTag="VERIFIED"
          evidenceRef="E01–E04"
        />
        <KpiCard
          label="ASSUMED Models"
          value={`${categoryCounts.ASSUMED} Baselines`}
          footnote="Team working process assumptions, synthetic workforce scores & SDLC stage splits."
          claimTag="ASSUMED"
          evidenceRef="Doc 01"
        />
        <KpiCard
          label="PROPOSED Design"
          value={`${categoryCounts.PROPOSED} Workflows`}
          footnote="To-Be AI advisory workflow, CFO economics simulator & 4-gate human sign-off."
          claimTag="PROPOSED"
          evidenceRef="Doc 02"
        />
        <KpiCard
          label="PENDING Clarifications"
          value={`${categoryCounts.PENDING} Open Tracks`}
          footnote="Internal EPAM workflow details & corporate rollout scope awaiting confirmation."
          claimTag="PENDING"
          evidenceRef="R01–R06"
        />
      </div>

      {/* Category Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Filter evidence library by epistemic category"
          className="inline-flex flex-wrap gap-1 rounded-md border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-slate-800"
        >
          {EVIDENCE_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`rounded px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                selectedCategory === cat
                  ? 'bg-white text-[#0B192C] shadow-xs dark:bg-[#0B192C] dark:text-white'
                  : 'text-slate-600 hover:text-[#0B192C] dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
        <span className="text-xs text-slate-500 dark:text-slate-400">
          Showing <strong className="font-mono">{filteredLibrary.length}</strong> evidence entries
        </span>
      </div>

      {/* Primary E01-E04 Sources */}
      {filteredPrimary.length > 0 && (
        <SectionCard
          title="Verified Primary & Public Evidence Index (E01–E04)"
          subtitle="Core references substantiating corporate context and qualitative mentor validation."
        >
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {filteredPrimary.map((item) => (
              <div
                key={item.ref}
                className="rounded-md border border-slate-200 p-4 text-xs dark:border-slate-800"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono font-semibold text-[#0077B6] dark:text-[#38BDF8]">
                      {item.ref}
                    </span>
                    <span className="mx-1.5 text-slate-400">·</span>
                    <span className="text-slate-500 dark:text-slate-400">
                      {item.sourceType} ({item.date})
                    </span>
                  </div>
                  <ClaimTagBadge tag="VERIFIED" />
                </div>
                <h3 className="mt-1.5 text-sm font-semibold text-[#0B192C] dark:text-white">
                  {item.title}
                </h3>
                <p className="mt-1.5 leading-relaxed text-slate-600 dark:text-slate-300">
                  {item.summary}
                </p>
                <p className="mt-2 border-t border-slate-100 pt-2 text-[11px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <strong>Boundary:</strong> {item.boundaryNote}
                </p>
              </div>
            ))}
          </div>
        </SectionCard>
      )}

      {/* Complete Epistemic Evidence Library */}
      <SectionCard
        title="Full Epistemic Evidence Library (VERIFIED / ASSUMED / PROPOSED / PENDING)"
        subtitle="Audit mapping showing exact evidence classification and module traceability."
      >
        {filteredLibrary.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
            No evidence library entries match your current filter and search term.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="py-2 pr-3 font-semibold">Ref.</th>
                  <th className="py-2 px-3 font-semibold">Evidence Item & Origin</th>
                  <th className="py-2 px-3 font-semibold">Summary & Scope Boundary</th>
                  <th className="py-2 px-3 font-semibold">Used In</th>
                  <th className="py-2 pl-3 font-semibold">Category</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredLibrary.map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-3 pr-3 font-mono font-semibold text-[#0077B6] dark:text-[#38BDF8] whitespace-nowrap">
                      {entry.ref}
                    </td>
                    <td className="py-3 px-3 min-w-[200px]">
                      <div className="font-semibold text-[#0B192C] dark:text-white">{entry.title}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {entry.sourceOrigin}
                      </div>
                    </td>
                    <td className="py-3 px-3 max-w-md text-slate-600 dark:text-slate-300">
                      <div>{entry.summary}</div>
                      <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                        Boundary: {entry.boundaryNote}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-slate-600 dark:text-slate-300">
                      {entry.appliesToModule}
                    </td>
                    <td className="py-3 pl-3">
                      <ClaimTagBadge tag={entry.category} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      {/* Mentor Request Register */}
      <SectionCard
        title="Mentor Consultation & Action Log (R01–R06)"
        subtitle="Organisational Mentor: Madhur Maheshwari, Senior DevOps Engineer, EPAM Systems (19 Nov 2026 email reply)."
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="py-2 pr-3 font-semibold">Ref.</th>
                <th className="py-2 px-3 font-semibold">Gap / Decision Needed</th>
                <th className="py-2 px-3 font-semibold">Question Requested</th>
                <th className="py-2 px-3 font-semibold">Mentor Input (19 Nov)</th>
                <th className="py-2 px-3 font-semibold">Impact on Scope</th>
                <th className="py-2 pl-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredRegister.map((row) => (
                <tr key={row.ref} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="py-3 pr-3 font-mono font-semibold text-[#0077B6] dark:text-[#38BDF8]">
                    {row.ref}
                  </td>
                  <td className="py-3 px-3 font-semibold text-[#0B192C] dark:text-white">
                    {row.gapArea}
                  </td>
                  <td className="py-3 px-3 max-w-xs text-slate-600 dark:text-slate-300">
                    {row.questionAsked}
                  </td>
                  <td className="py-3 px-3 max-w-xs text-slate-700 dark:text-slate-200">
                    {row.mentorResponse}
                  </td>
                  <td className="py-3 px-3 max-w-xs text-slate-600 dark:text-slate-300">
                    {row.whatChanged}
                  </td>
                  <td className="py-3 pl-3">
                    <ClaimTagBadge
                      tag={row.status === 'LOGGED' ? 'VERIFIED' : 'PENDING'}
                      evidenceRef={row.evidenceRef}
                    />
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
