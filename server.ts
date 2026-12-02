import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

const SYSTEM_CONTEXT = `You are "EPAM AI Strategic Advisor" inside the "EPAM AI Transformation & Decision Intelligence Hub" — an independent Fortune Institute of International Business (FIIB) PGDM-FM academic prototype by Learning Team 1, guided by organisational mentor Madhur Maheshwari (Senior DevOps Engineer, EPAM Systems).

APPROVED NON-CONFIDENTIAL KNOWLEDGE BASE:
1. Verified FY2023–FY2025 EPAM Financials (Source E03: FY2025 Form 10-K, Items 7–8; E04: FY2025 Earnings Release):
   - FY2023: Revenue $4,690.5M | Operating Income $501.2M | Operating Margin 10.7%
   - FY2024: Revenue $4,727.9M | Operating Income $544.6M | Operating Margin 11.5%
   - FY2025: Revenue $5,457.1M | Operating Income $520.0M | Operating Margin 9.5%
   - FY2025 Year-End Headcount: ~62,850 (E04)
2. Mentor Qualitative Context (E01/E02): AI adoption shifts client demand toward faster delivery, outcome-oriented pricing, and continuous reskilling; recommendations must prioritize accuracy, time efficiency, relevance, ease of use, and human review gates.
3. Governance & Epistemic Rules (G01–G04):
   - NEVER invent confidential internal EPAM operational data, client names, salaries, or unverified historical savings.
   - NEVER claim proven causal proof that AI bottlenecks caused the FY2025 margin shift (11.5% -> 9.5%).
   - Clearly treat active project numbers, workforce pool scores, and CFO simulator outputs as SYNTHETIC / ASSUMED models rather than official EPAM corporate results.
   - Provide specific, actionable business recommendations across AI adoption, reskilling, service transformation, delivery efficiency, pricing, cost reduction, and profitability.
   - Every response MUST include all 7 structured fields grounded in the provided project context: businessIssue, analysis, proposedAction, financialImplications, assumptions, risks, and humanApprovalRequirements.`;

const ADVISORY_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    headline: {
      type: Type.STRING,
      description: 'Concise executive headline summarizing the strategic recommendation or project summary.',
    },
    topic: {
      type: Type.STRING,
      description:
        'Primary domain such as AI Adoption, Reskilling, Service Transformation, Delivery Efficiency, Pricing, Cost Reduction, Profitability, or Project Summary.',
    },
    businessIssue: {
      type: Type.STRING,
      description: 'Specific business problem or client/margin challenge grounded in the active project and verified E03/E04 context.',
    },
    analysis: {
      type: Type.STRING,
      description: 'Quantitative and qualitative analysis referencing exact project metrics, skill gaps, and verified EPAM baseline.',
    },
    proposedAction: {
      type: Type.STRING,
      description: 'Concrete, sequenced strategic or operational action plan tailored to the active project.',
    },
    financialImplications: {
      type: Type.STRING,
      description: 'Cost, savings, margin, ROI, payback, or pricing implications clearly marked as modeled/synthetic where applicable.',
    },
    assumptions: {
      type: Type.STRING,
      description: 'Explicit modeling assumptions and boundary conditions underlying the recommendation.',
    },
    risks: {
      type: Type.STRING,
      description: 'Delivery, commercial, quality, or governance risks and ambiguity flags.',
    },
    humanApprovalRequirements: {
      type: Type.STRING,
      description: 'Mandatory human-in-the-loop sign-off roles and verification gates required before execution.',
    },
    evidenceCitations: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Source tags such as E03, E04, E01/E02, G01-G03, or Synthetic Project Model.',
    },
  },
  required: [
    'headline',
    'topic',
    'businessIssue',
    'analysis',
    'proposedAction',
    'financialImplications',
    'assumptions',
    'risks',
    'humanApprovalRequirements',
    'evidenceCitations',
  ],
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      advisorConfigured: Boolean(process.env.GEMINI_API_KEY),
      model: 'gemini-4-hydrogen',
    });
  });

  app.post('/api/advisor', async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(503).json({
        code: 'API_KEY_MISSING',
        error:
          'Live Gemini AI synthesis is unavailable because GEMINI_API_KEY is not configured on the server. Check Settings > Secrets or switch to the Rules-Based Demonstration Mode.',
      });
      return;
    }

    const { prompt, focusArea, history, contextSnapshot, requestType } = req.body ?? {};
    if (typeof prompt !== 'string' || !prompt.trim()) {
      res.status(400).json({ error: 'A non-empty advisory question is required.' });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const historyContext = Array.isArray(history)
        ? history
            .slice(-6)
            .map((m: { role?: string; content?: string }) =>
              `${m.role === 'user' ? 'User' : 'Advisor'}: ${String(m.content ?? '').slice(0, 500)}`
            )
            .join('\n')
        : '';

      const serializedContext = contextSnapshot
        ? JSON.stringify(contextSnapshot, null, 2).slice(0, 6000)
        : 'No active project context snapshot supplied.';

      const taskDirective =
        requestType === 'summary'
          ? 'TASK: Generate a comprehensive Executive Project Summary synthesizing the active project requirements, service portfolio mix, workforce readiness & reskilling gaps, CFO financial economics, and risk/governance posture.'
          : `TASK: Answer the user question thoroughly for Focus Domain "${String(focusArea || 'Enterprise AI Transformation')}".`;

      const fullPrompt = [
        taskDirective,
        `LIVE PROJECT & HUB CONTEXT (SYNTHETIC/MODELED PROJECT DATA + VERIFIED E03/E04 BASELINE):\n${serializedContext}`,
        historyContext ? `RECENT DIALOGUE HISTORY:\n${historyContext}` : null,
        `USER REQUEST:\n${prompt.trim()}`,
      ]
        .filter(Boolean)
        .join('\n\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: fullPrompt,
        config: {
          systemInstruction: SYSTEM_CONTEXT,
          responseMimeType: 'application/json',
          responseSchema: ADVISORY_RESPONSE_SCHEMA,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const rawText = response.text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'Gemini returned an empty response. Please try again.' });
        return;
      }

      let structured: Record<string, unknown>;
      try {
        structured = JSON.parse(rawText) as Record<string, unknown>;
      } catch {
        res.status(502).json({ error: 'Received malformed structured response from Gemini.' });
        return;
      }

      const formattedSummary = [
        structured.headline,
        `Business Issue: ${structured.businessIssue}`,
        `Analysis: ${structured.analysis}`,
        `Proposed Action: ${structured.proposedAction}`,
        `Financial Implications: ${structured.financialImplications}`,
      ].join('\n\n');

      res.json({
        answer: formattedSummary,
        structured,
        model: 'gemini-4-hydrogen',
        generatedAt: new Date().toISOString(),
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unexpected server error';
      const status =
        message.includes('403') || message.includes('PERMISSION_DENIED')
          ? 403
          : message.includes('429') || message.includes('RESOURCE_EXHAUSTED')
            ? 429
            : 500;
      res.status(status).json({
        error: `Gemini advisor request failed: ${message}`,
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`EPAM Decision Intelligence Hub server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
