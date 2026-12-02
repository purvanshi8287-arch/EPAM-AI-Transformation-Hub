import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  FileText,
  Loader2,
  Maximize2,
  MessageSquare,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { useAdvisor } from '../../context/AdvisorContext';
import { SUGGESTED_ADVISOR_QUESTIONS } from '../../utils/advisorEngine';
import { AdvisorMessageBubble } from './AdvisorMessageBubble';

interface FloatingAdvisorWidgetProps {
  onOpenFullAdvisor: () => void;
}

const SHORT_TOPIC_LABELS: Record<string, string> = {
  'AI Adoption & Service Transformation': 'AI & Service Mix',
  'Reskilling & Workforce Readiness': 'Reskilling',
  'Delivery Efficiency & Governance': 'Delivery & QA',
  'Pricing, Cost Reduction & Profitability': 'Pricing & Margin',
};

export const FloatingAdvisorWidget: React.FC<FloatingAdvisorWidgetProps> = ({
  onOpenFullAdvisor,
}) => {
  const {
    mode,
    setMode,
    messages,
    loading,
    apiError,
    isDrawerOpen,
    setIsDrawerOpen,
    contextSnapshot,
    submitQuestion,
    generateProjectSummary,
    switchToRulesAndAnswerLast,
    clearHistory,
  } = useAdvisor();

  const [input, setInput] = useState('');
  const feedContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isDrawerOpen && feedContainerRef.current) {
      feedContainerRef.current.scrollTop = feedContainerRef.current.scrollHeight;
    }
  }, [isDrawerOpen, messages.length, loading]);

  const handleSend = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;
    setInput('');
    await submitQuestion(trimmed, 'advice');
  };

  const handleSwitchToRulesAndReplay = () => {
    switchToRulesAndAnswerLast();
  };

  if (!isDrawerOpen) {
    return (
      <div className="fixed bottom-5 right-5 z-40">
        <button
          type="button"
          onClick={() => setIsDrawerOpen(true)}
          aria-label="Open EPAM AI Strategic Advisor"
          aria-expanded="false"
          className="inline-flex items-center gap-2 rounded-full border border-[#00A8E8]/40 bg-[#0B192C] px-4 py-3 text-xs font-semibold text-white shadow-lg transition-all hover:bg-[#13294B] hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A8E8] dark:bg-[#00A8E8] dark:text-[#09111E] dark:hover:bg-[#38BDF8] whitespace-nowrap"
        >
          <Bot className="h-4 w-4 text-[#00A8E8] dark:text-[#09111E]" aria-hidden="true" />
          <span>EPAM AI Strategic Advisor</span>
          <MessageSquare className="h-3.5 w-3.5 opacity-80" aria-hidden="true" />
        </button>
      </div>
    );
  }

  return (
    <div
      role="dialog"
      aria-label="EPAM AI Strategic Advisor"
      aria-modal="false"
      className="fixed bottom-5 right-5 z-50 flex h-[600px] max-h-[calc(100vh-3.5rem)] w-[440px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-xl border border-slate-300 bg-white shadow-2xl dark:border-slate-700 dark:bg-[#0F1B2D]"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-slate-800 bg-[#0B192C] px-3.5 py-2.5 text-white">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <Bot className="h-4 w-4 shrink-0 text-[#00A8E8]" aria-hidden="true" />
            <h3 className="truncate text-xs font-bold tracking-tight">
              EPAM AI Strategic Advisor
            </h3>
          </div>
          <p className="truncate text-[10px] text-slate-300">
            Grounded: {contextSnapshot.project.name} · {contextSnapshot.workforce.overallReadinessScorePct}% ready
          </p>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setMode(mode === 'gemini' ? 'rules' : 'gemini')}
            title="Toggle between Live Gemini AI and Rules-Based Demonstration Mode"
            className={`rounded px-2 py-1 text-[10px] font-semibold transition-colors whitespace-nowrap ${
              mode === 'gemini'
                ? 'bg-[#00A8E8]/20 text-[#38BDF8] hover:bg-[#00A8E8]/30'
                : 'bg-violet-500/25 text-violet-200 hover:bg-violet-500/35'
            }`}
          >
            {mode === 'gemini' ? 'Live Gemini' : 'Rules Demo'}
          </button>

          <button
            type="button"
            onClick={() => {
              setIsDrawerOpen(false);
              onOpenFullAdvisor();
            }}
            aria-label="Expand advisor to full page"
            title="Expand to full Advisor page"
            className="inline-flex h-7 w-7 items-center justify-center rounded text-slate-300 hover:bg-white/10 hover:text-white"
          >
            <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={clearHistory}
            aria-label="Clear advisor chat history"
            title="Clear chat history"
            className="inline-flex h-7 w-7 items-center justify-center rounded text-slate-300 hover:bg-white/10 hover:text-white"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => setIsDrawerOpen(false)}
            aria-label="Close EPAM AI Strategic Advisor"
            title="Minimize chat"
            className="inline-flex h-7 w-7 items-center justify-center rounded text-slate-300 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Mode Banner + Quick Actions */}
      <div className="border-b border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-[#0B1525]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[10px] font-medium text-slate-600 dark:text-slate-300">
            {mode === 'gemini'
              ? 'Server-side Gemini API · Non-PII Grounded'
              : 'Rules-Based Demonstration Mode (Offline Fallback)'}
          </span>
          <button
            type="button"
            disabled={loading}
            onClick={() => void generateProjectSummary()}
            className="inline-flex items-center gap-1 rounded bg-[#00A8E8] px-2.5 py-1 text-[11px] font-semibold text-[#09111E] transition-colors hover:bg-[#38BDF8] disabled:opacity-50 whitespace-nowrap"
          >
            <FileText className="h-3 w-3" aria-hidden="true" />
            <span>Generate Project Summary</span>
          </button>
        </div>

        <div className="mt-2 flex flex-wrap gap-1.5">
          {SUGGESTED_ADVISOR_QUESTIONS.map((item) => (
            <button
              key={item.topic}
              type="button"
              disabled={loading}
              onClick={() => void handleSend(item.prompt)}
              title={item.prompt}
              className="rounded border border-slate-200 bg-white px-2 py-1 text-[10px] font-medium text-slate-700 transition-colors hover:border-[#00A8E8] hover:text-[#0077B6] disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-[#38BDF8] dark:hover:text-[#38BDF8] whitespace-nowrap"
            >
              {SHORT_TOPIC_LABELS[item.topic] ?? item.topic}
            </button>
          ))}
        </div>
      </div>

      {/* Chat History Feed */}
      <div ref={feedContainerRef} className="flex-1 space-y-3 overflow-y-auto p-3">
        {messages.map((msg) => (
          <AdvisorMessageBubble key={msg.id} message={msg} compact />
        ))}

        {loading && (
          <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-300">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#00A8E8]" aria-hidden="true" />
            <span>Synthesizing 7-part strategic recommendation via Gemini...</span>
          </div>
        )}

        {apiError && (
          <div
            role="alert"
            className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200"
          >
            <div className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <div className="font-semibold">Live Gemini Service Notice</div>
                <p className="mt-0.5 leading-snug">{apiError}</p>
                <button
                  type="button"
                  onClick={handleSwitchToRulesAndReplay}
                  className="mt-2 inline-flex items-center rounded bg-amber-900 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-amber-800 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400 whitespace-nowrap"
                >
                  Switch to Rules-Based Demonstration Mode
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Prompt Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void handleSend(input);
        }}
        className="flex items-center gap-2 border-t border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-[#0F1B2D]"
      >
        <label htmlFor="floating-advisor-input" className="sr-only">
          Ask EPAM AI Strategic Advisor
        </label>
        <input
          id="floating-advisor-input"
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about AI adoption, reskilling, pricing..."
          className="flex-1 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs text-[#0B192C] focus:border-[#00A8E8] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          aria-label="Send message"
          className="inline-flex h-8 items-center gap-1 rounded-md bg-[#0B192C] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#13294B] disabled:opacity-50 dark:bg-[#00A8E8] dark:text-[#09111E] dark:hover:bg-[#38BDF8] whitespace-nowrap"
        >
          <Send className="h-3 w-3" aria-hidden="true" />
          <span>Send</span>
        </button>
      </form>
    </div>
  );
};
