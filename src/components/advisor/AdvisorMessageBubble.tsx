import React from 'react';
import { Bot, CheckCircle2, FileText, ShieldAlert, User } from 'lucide-react';
import type { AdvisorMessage, StructuredRecommendation } from '../../utils/advisorEngine';

interface AdvisorMessageBubbleProps {
  message: AdvisorMessage;
  compact?: boolean;
}

const STRUCTURED_SECTIONS: Array<{
  key: keyof Pick<
    StructuredRecommendation,
    | 'businessIssue'
    | 'analysis'
    | 'proposedAction'
    | 'financialImplications'
    | 'assumptions'
    | 'risks'
    | 'humanApprovalRequirements'
  >;
  label: string;
}> = [
  { key: 'businessIssue', label: '1. Business Issue' },
  { key: 'analysis', label: '2. Analysis' },
  { key: 'proposedAction', label: '3. Proposed Action' },
  { key: 'financialImplications', label: '4. Financial Implications' },
  { key: 'assumptions', label: '5. Assumptions' },
  { key: 'risks', label: '6. Risks' },
  { key: 'humanApprovalRequirements', label: '7. Human Approval Requirements' },
];

export const AdvisorMessageBubble: React.FC<AdvisorMessageBubbleProps> = ({
  message,
  compact = false,
}) => {
  const isUser = message.role === 'user';

  if (isUser) {
    return (
      <div
        className={`rounded-lg border border-[#00A8E8]/40 bg-[#00A8E8]/10 text-[#0B192C] dark:text-white ${
          compact ? 'ml-6 p-3 text-xs' : 'ml-10 p-3.5 text-sm'
        }`}
      >
        <div className="mb-1 flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#0077B6] dark:text-[#38BDF8]">
            <User className="h-3 w-3" aria-hidden="true" />
            <span>Executive / Analyst</span>
          </span>
          <span className="font-mono tabular-nums">{message.timestamp}</span>
        </div>
        <p className="leading-relaxed whitespace-pre-line">{message.content}</p>
      </div>
    );
  }

  const structured = message.structured;

  return (
    <div
      className={`rounded-lg border border-slate-200 bg-slate-50/90 text-slate-800 dark:border-slate-800 dark:bg-slate-900/75 dark:text-slate-200 ${
        compact ? 'mr-2 p-3 text-xs' : 'mr-4 p-4 text-sm'
      }`}
    >
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#0B192C] dark:text-white">
            <Bot className="h-3.5 w-3.5 text-[#00A8E8]" aria-hidden="true" />
            <span>EPAM AI Strategic Advisor</span>
          </span>
          <span
            className={`inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
              message.mode === 'gemini'
                ? 'bg-[#00A8E8]/15 text-[#0077B6] dark:bg-[#00A8E8]/20 dark:text-[#38BDF8]'
                : 'bg-violet-100 text-violet-800 dark:bg-violet-950/60 dark:text-violet-300'
            }`}
          >
            {message.mode === 'gemini' ? 'Live Gemini AI' : 'Rules-Based Demo'}
          </span>
          {message.isSummary && (
            <span className="inline-flex items-center gap-1 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
              <FileText className="h-2.5 w-2.5" aria-hidden="true" />
              Project Summary
            </span>
          )}
        </div>
        <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
          {message.timestamp}
        </span>
      </div>

      {!structured ? (
        <p className="leading-relaxed whitespace-pre-line">{message.content}</p>
      ) : (
        <div className="space-y-2.5">
          <div>
            <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {structured.topic}
            </div>
            <h4
              className={`mt-0.5 font-semibold text-[#0B192C] dark:text-white ${
                compact ? 'text-xs leading-snug' : 'text-sm leading-snug'
              }`}
            >
              {structured.headline}
            </h4>
          </div>

          <dl className="divide-y divide-slate-200 border-t border-slate-200 dark:divide-slate-800 dark:border-slate-800">
            {STRUCTURED_SECTIONS.map(({ key, label }) => (
              <div key={key} className="py-2">
                <dt className="flex items-center gap-1.5 text-[11px] font-semibold text-[#0B192C] dark:text-slate-100">
                  {key === 'humanApprovalRequirements' ? (
                    <CheckCircle2 className="h-3 w-3 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  ) : key === 'risks' ? (
                    <ShieldAlert className="h-3 w-3 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                  ) : null}
                  <span>{label}</span>
                </dt>
                <dd
                  className={`mt-0.5 leading-relaxed text-slate-700 dark:text-slate-300 ${
                    compact ? 'text-[11px]' : 'text-xs'
                  }`}
                >
                  {structured[key]}
                </dd>
              </div>
            ))}
          </dl>

          {structured.evidenceCitations?.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-200 pt-2 text-[10px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
              <span className="font-semibold uppercase tracking-wide">Grounding:</span>
              {structured.evidenceCitations.map((cite) => (
                <span
                  key={cite}
                  className="rounded bg-slate-200/80 px-1.5 py-0.5 font-mono text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                >
                  {cite}
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
