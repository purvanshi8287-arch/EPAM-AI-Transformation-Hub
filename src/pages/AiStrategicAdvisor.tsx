import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  FileText,
  Loader2,
  Send,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { AdvisorMessageBubble } from '../components/advisor/AdvisorMessageBubble';
import { ClaimTagBadge, PageHeader, SectionCard } from '../components/ui/HubPrimitives';
import { useAdvisor } from '../context/AdvisorContext';
import { SUGGESTED_ADVISOR_QUESTIONS } from '../utils/advisorEngine';

function formatUsdCompact(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return 'N/A';
  return `$${value.toLocaleString('en-US', { maximumFractionDigits: 0 })}`;
}

export const AiStrategicAdvisor: React.FC = () => {
  const {
    mode,
    setMode,
    advisorConfigured,
    focusArea,
    setFocusArea,
    messages,
    loading,
    apiError,
    contextSnapshot,
    submitQuestion,
    generateProjectSummary,
    switchToRulesAndAnswerLast,
    clearHistory,
  } = useAdvisor();

  const [input, setInput] = useState('');
  const feedContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (feedContainerRef.current) {
      feedContainerRef.current.scrollTop = feedContainerRef.current.scrollHeight;
    }
  }, [messages.length, loading]);

  const handleSend = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || loading) return;
    setInput('');
    await submitQuestion(trimmed, 'advice');
  };

  const handleFallbackToRules = () => {
    switchToRulesAndAnswerLast();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="EPAM AI Strategic Advisor"
        description="Server-side Gemini advisory assistant grounded in EPAM's verified FY2023–FY2025 Form 10-K baseline (E03/E04), mentor rules (E01/E02), and your live project, workforce, CFO, and governance state."
        claimTag="PROPOSED"
        evidenceRef="Gemini AI + E01–E04"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={loading}
              onClick={() => void generateProjectSummary()}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#00A8E8] px-3 py-1.5 text-xs font-semibold text-[#09111E] transition-colors hover:bg-[#38BDF8] disabled:opacity-50 whitespace-nowrap"
            >
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Generate Project Summary</span>
            </button>

            <button
              type="button"
              onClick={clearHistory}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear History</span>
            </button>

            <div className="inline-flex rounded-md border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setMode('gemini')}
                className={`rounded px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  mode === 'gemini'
                    ? 'bg-white text-[#0B192C] shadow-xs dark:bg-[#0B192C] dark:text-white'
                    : 'text-slate-600 hover:text-[#0B192C] dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                Live Gemini AI
              </button>
              <button
                type="button"
                onClick={() => setMode('rules')}
                className={`rounded px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  mode === 'rules'
                    ? 'bg-white text-[#0B192C] shadow-xs dark:bg-[#0B192C] dark:text-white'
                    : 'text-slate-600 hover:text-[#0B192C] dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                Rules-Based Demo
              </button>
            </div>
          </div>
        }
      />

      {mode === 'rules' && (
        <div className="rounded-lg border border-violet-300 bg-violet-50 px-4 py-2.5 text-xs text-violet-900 dark:border-violet-800 dark:bg-violet-950/40 dark:text-violet-200">
          <strong className="font-semibold">Rules-Based Demonstration Mode Active:</strong>{' '}
          Responses are generated deterministically using local rules and your live project model when Live Gemini AI is unavailable or deselected.
        </div>
      )}

      {mode === 'gemini' && advisorConfigured === false && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
          <span>
            <strong className="font-semibold">Server Gemini Key Not Detected:</strong>{' '}
            Sending a prompt will verify server availability or you can switch to the explicitly labelled Rules-Based Demonstration Mode.
          </span>
          <button
            type="button"
            onClick={() => setMode('rules')}
            className="rounded bg-amber-900 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-amber-800 dark:bg-amber-500 dark:text-slate-950 whitespace-nowrap"
          >
            Use Rules-Based Demo
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Controls & Live Grounding */}
        <div className="space-y-6 lg:col-span-4">
          <SectionCard
            title="Advisory Focus & Prompts"
            subtitle="Every recommendation includes Business Issue, Analysis, Action, Financials, Assumptions, Risks & Human Approval."
          >
            <div className="space-y-4">
              <div>
                <label
                  htmlFor="advisor-focus"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Strategic Focus Domain
                </label>
                <select
                  id="advisor-focus"
                  value={focusArea}
                  onChange={(e) => setFocusArea(e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-[#0B192C] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                >
                  <option value="AI Adoption & Service Transformation">
                    AI Adoption & Service Transformation
                  </option>
                  <option value="Reskilling & Workforce Readiness">
                    Reskilling & Workforce Readiness
                  </option>
                  <option value="Delivery Efficiency & Governance">
                    Delivery Efficiency & Governance
                  </option>
                  <option value="Pricing, Cost Reduction & Profitability">
                    Pricing, Cost Reduction & Profitability
                  </option>
                </select>
              </div>

              <div>
                <div className="mb-2 text-xs font-medium text-slate-700 dark:text-slate-300">
                  Suggested Executive Questions
                </div>
                <div className="space-y-2">
                  {SUGGESTED_ADVISOR_QUESTIONS.map((q) => (
                    <button
                      key={q.topic}
                      type="button"
                      disabled={loading}
                      onClick={() => void handleSend(q.prompt)}
                      className="w-full rounded-md border border-slate-200 bg-slate-50 p-2.5 text-left text-xs leading-snug text-slate-700 transition-colors hover:border-[#00A8E8] hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200 dark:hover:border-[#38BDF8] dark:hover:bg-slate-800"
                    >
                      <div className="font-semibold text-[#0077B6] dark:text-[#38BDF8]">
                        {q.topic}
                      </div>
                      <div className="mt-0.5">{q.prompt}</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </SectionCard>

          <SectionCard
            title="Live Grounding Snapshot"
            subtitle="Non-confidential project context automatically supplied to the advisor."
            headerRight={<ClaimTagBadge tag="SYNTHETIC" evidenceRef="Live Hub State" />}
          >
            <dl className="divide-y divide-slate-200 text-xs dark:divide-slate-800">
              <div className="flex items-center justify-between gap-2 py-2">
                <dt className="text-slate-500 dark:text-slate-400">Active Project</dt>
                <dd className="text-right font-semibold text-[#0B192C] dark:text-white">
                  {contextSnapshot.project.name}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2 py-2">
                <dt className="text-slate-500 dark:text-slate-400">Budget & Horizon</dt>
                <dd className="font-mono tabular-nums text-[#0B192C] dark:text-slate-200">
                  ${contextSnapshot.project.budgetM.toFixed(1)}M · {contextSnapshot.project.targetTimelineMonths} mo
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2 py-2">
                <dt className="text-slate-500 dark:text-slate-400">Workforce Readiness</dt>
                <dd className="font-mono tabular-nums font-semibold text-[#0077B6] dark:text-[#38BDF8]">
                  {contextSnapshot.workforce.overallReadinessScorePct}% (gap -{contextSnapshot.workforce.readinessGapPp} pp)
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2 py-2">
                <dt className="text-slate-500 dark:text-slate-400">CFO Modeled Savings</dt>
                <dd className="font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                  {formatUsdCompact(contextSnapshot.financials.potentialSavings)} (
                  {contextSnapshot.financials.marginImprovementPp !== null
                    ? `+${contextSnapshot.financials.marginImprovementPp.toFixed(2)} pp`
                    : 'N/A'}
                  )
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2 py-2">
                <dt className="text-slate-500 dark:text-slate-400">Risk & Scope Flags</dt>
                <dd className="inline-flex items-center gap-1 font-mono tabular-nums text-amber-700 dark:text-amber-300">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{contextSnapshot.project.ambiguityAndRiskFlags.length} active</span>
                </dd>
              </div>
            </dl>
          </SectionCard>
        </div>

        {/* Right Conversation */}
        <SectionCard
          title="Structured Advisory Dialogue"
          subtitle={
            mode === 'gemini'
              ? 'Server-side Gemini synthesis grounded in E01–E04 and live project metrics (zero frontend API key exposure).'
              : 'Explicitly labelled Rules-Based Demonstration Mode (local deterministic logic).'
          }
          headerRight={
            <ClaimTagBadge
              tag={mode === 'gemini' ? 'PROPOSED' : 'SYNTHETIC'}
              evidenceRef={mode === 'gemini' ? 'Gemini API' : 'Rules Demo'}
            />
          }
          className="flex flex-col lg:col-span-8"
        >
          <div
            ref={feedContainerRef}
            className="flex-1 space-y-4 overflow-y-auto max-h-[560px] pr-1"
          >
            {messages.map((msg) => (
              <AdvisorMessageBubble key={msg.id} message={msg} />
            ))}

            {loading && (
              <div className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-300">
                <Loader2 className="h-4 w-4 animate-spin text-[#00A8E8]" aria-hidden="true" />
                <span>
                  Synthesizing 7-part structured business recommendation via server-side Gemini endpoint...
                </span>
              </div>
            )}
          </div>

          {apiError && (
            <div
              role="alert"
              className="mt-4 flex flex-wrap items-start justify-between gap-3 rounded-md border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200"
            >
              <div className="flex items-start gap-2 min-w-0 flex-1">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <div>
                  <div className="font-semibold">Live Gemini Service Error</div>
                  <p className="mt-0.5">{apiError}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleFallbackToRules}
                className="rounded bg-amber-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-800 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400 whitespace-nowrap"
              >
                Switch to Rules-Based Demo
              </button>
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSend(input);
            }}
            className="mt-4 flex gap-2 border-t border-slate-200 pt-4 dark:border-slate-800"
          >
            <label htmlFor="advisor-input" className="sr-only">
              Ask a strategic transformation question
            </label>
            <input
              id="advisor-input"
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about AI adoption, reskilling priorities, delivery efficiency, pricing, or margin protection..."
              className="flex-1 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-[#0B192C] focus:border-[#00A8E8] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#0B192C] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#13294B] disabled:opacity-50 dark:bg-[#00A8E8] dark:text-[#09111E] dark:hover:bg-[#38BDF8] whitespace-nowrap"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Send</span>
            </button>
          </form>
        </SectionCard>
      </div>
    </div>
  );
};
