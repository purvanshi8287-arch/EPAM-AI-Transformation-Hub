import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useProjectHub } from './ProjectHubContext';
import {
  buildAdvisorContextSnapshot,
  buildRulesBasedStructuredAdvice,
  type AdvisorContextSnapshot,
  type AdvisorMessage,
  type StructuredRecommendation,
} from '../utils/advisorEngine';

const ADVISOR_STORAGE_KEY = 'epam_fiib_advisor_history_v1';

const INITIAL_MESSAGE: AdvisorMessage = {
  id: 'init-advisor-1',
  role: 'assistant',
  mode: 'gemini',
  timestamp: 'Session Ready',
  content:
    'Welcome to the EPAM AI Strategic Advisor. I am grounded in EPAM’s verified FY2023–FY2025 Form 10-K baseline (E03/E04), mentor guidance (E01/E02), and your live project requirements, workforce readiness, CFO financials, and governance controls. Ask any transformation question or click "Generate Project Summary".',
};

interface AdvisorContextValue {
  mode: 'gemini' | 'rules';
  setMode: (mode: 'gemini' | 'rules') => void;
  advisorConfigured: boolean | null;
  focusArea: string;
  setFocusArea: (area: string) => void;
  messages: AdvisorMessage[];
  loading: boolean;
  apiError: string | null;
  clearError: () => void;
  isDrawerOpen: boolean;
  setIsDrawerOpen: React.Dispatch<React.SetStateAction<boolean>>;
  contextSnapshot: AdvisorContextSnapshot;
  submitQuestion: (
    questionText: string,
    requestType?: 'advice' | 'summary',
    modeOverride?: 'gemini' | 'rules'
  ) => Promise<void>;
  generateProjectSummary: (modeOverride?: 'gemini' | 'rules') => Promise<void>;
  switchToRulesAndAnswerLast: () => void;
  clearHistory: () => void;
}

const AdvisorContext = createContext<AdvisorContextValue | null>(null);

function loadPersistedMessages(): AdvisorMessage[] {
  try {
    const raw = localStorage.getItem(ADVISOR_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AdvisorMessage[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // Ignore storage errors
  }
  return [INITIAL_MESSAGE];
}

export const AdvisorProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    activeProject,
    analysisResult,
    portfolioAllocation,
    employees,
    computedReadiness,
    personalisedRecommendations,
    reskillingSummary,
    cfoInputs,
    cfoMetrics,
  } = useProjectHub();

  const [mode, setModeState] = useState<'gemini' | 'rules'>('gemini');
  const [advisorConfigured, setAdvisorConfigured] = useState<boolean | null>(null);
  const [focusArea, setFocusArea] = useState('AI Adoption & Service Transformation');
  const [messages, setMessages] = useState<AdvisorMessage[]>(() => loadPersistedMessages());
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/health')
      .then((res) => res.json())
      .then((data: { advisorConfigured?: boolean }) => {
        if (active) {
          setAdvisorConfigured(Boolean(data.advisorConfigured));
        }
      })
      .catch(() => {
        if (active) {
          setAdvisorConfigured(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(ADVISOR_STORAGE_KEY, JSON.stringify(messages.slice(-30)));
    } catch {
      // Ignore quota errors
    }
  }, [messages]);

  const contextSnapshot = useMemo(
    () =>
      buildAdvisorContextSnapshot({
        activeProject,
        analysisResult,
        portfolioAllocation,
        employeeCount: employees.length,
        computedReadiness,
        personalisedRecommendations,
        reskillingSummary,
        cfoInputs,
        cfoMetrics,
      }),
    [
      activeProject,
      analysisResult,
      portfolioAllocation,
      employees.length,
      computedReadiness,
      personalisedRecommendations,
      reskillingSummary,
      cfoInputs,
      cfoMetrics,
    ]
  );

  const setMode = (nextMode: 'gemini' | 'rules') => {
    setModeState(nextMode);
    setApiError(null);
  };

  const clearError = () => setApiError(null);

  const submitQuestion = async (
    questionText: string,
    requestType: 'advice' | 'summary' = 'advice',
    modeOverride?: 'gemini' | 'rules'
  ) => {
    const trimmed = questionText.trim();
    if (!trimmed || loading) return;

    const effectiveMode = modeOverride ?? mode;
    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const userMsg: AdvisorMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      mode: effectiveMode,
      timestamp,
      content: trimmed,
      isSummary: requestType === 'summary',
    };

    const nextHistorySnapshot = [...messages, userMsg];
    setMessages(nextHistorySnapshot);
    setApiError(null);

    if (effectiveMode === 'rules') {
      const structured = buildRulesBasedStructuredAdvice(
        trimmed,
        focusArea,
        contextSnapshot,
        requestType === 'summary'
      );
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          mode: 'rules',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          content: structured.headline,
          structured,
          isSummary: requestType === 'summary',
        },
      ]);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/advisor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: trimmed,
          focusArea,
          requestType,
          contextSnapshot,
          history: nextHistorySnapshot
            .slice(-6)
            .map((m) => ({ role: m.role, content: m.structured?.headline ?? m.content })),
        }),
      });

      const data = (await res.json()) as {
        answer?: string;
        structured?: StructuredRecommendation;
        error?: string;
      };

      if (!res.ok || (!data.answer && !data.structured)) {
        setApiError(
          data.error ??
            'Live Gemini API is currently unavailable. Switch to the explicitly labelled Rules-Based Demonstration Mode to continue locally.'
        );
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: 'assistant',
            mode: 'gemini',
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            content: data.structured?.headline ?? data.answer ?? '',
            structured: data.structured,
            isSummary: requestType === 'summary',
          },
        ]);
      }
    } catch {
      setApiError(
        'Network error contacting the server-side Gemini endpoint (/api/advisor). You can retry or switch to Rules-Based Demonstration Mode.'
      );
    } finally {
      setLoading(false);
    }
  };

  const generateProjectSummary = async (modeOverride?: 'gemini' | 'rules') => {
    await submitQuestion(
      `Generate an executive project summary and prioritized transformation recommendations for "${activeProject.name}" covering requirements, workforce readiness, CFO financials, and governance risks.`,
      'summary',
      modeOverride
    );
  };

  const switchToRulesAndAnswerLast = () => {
    setModeState('rules');
    setApiError(null);
    const lastMessage = messages[messages.length - 1];
    if (lastMessage && lastMessage.role === 'user') {
      const structured = buildRulesBasedStructuredAdvice(
        lastMessage.content,
        focusArea,
        contextSnapshot,
        Boolean(lastMessage.isSummary)
      );
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          mode: 'rules',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          content: structured.headline,
          structured,
          isSummary: lastMessage.isSummary,
        },
      ]);
    }
  };

  const clearHistory = () => {
    setMessages([INITIAL_MESSAGE]);
    setApiError(null);
    try {
      localStorage.removeItem(ADVISOR_STORAGE_KEY);
    } catch {
      // Ignore
    }
  };

  return (
    <AdvisorContext.Provider
      value={{
        mode,
        setMode,
        advisorConfigured,
        focusArea,
        setFocusArea,
        messages,
        loading,
        apiError,
        clearError,
        isDrawerOpen,
        setIsDrawerOpen,
        contextSnapshot,
        submitQuestion,
        generateProjectSummary,
        switchToRulesAndAnswerLast,
        clearHistory,
      }}
    >
      {children}
    </AdvisorContext.Provider>
  );
};

export function useAdvisor(): AdvisorContextValue {
  const ctx = useContext(AdvisorContext);
  if (!ctx) {
    throw new Error('useAdvisor must be used inside AdvisorProvider');
  }
  return ctx;
}
