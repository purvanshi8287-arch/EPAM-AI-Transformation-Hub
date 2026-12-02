import React, { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CheckSquare, Plus, RotateCcw, Save, Square, X } from 'lucide-react';
import { ClaimTagBadge, PageHeader, SectionCard } from '../components/ui/HubPrimitives';
import { useProjectHub } from '../context/ProjectHubContext';
import { DEFAULT_PROJECT_CONFIG } from '../data/epamBaselineData';
import type { AiRequirementLevel, ProjectConfiguration } from '../types/hub';

const SAMPLE_PRESETS: Array<{ label: string; config: Omit<ProjectConfiguration, 'savedAt'> }> = [
  {
    label: 'Core Banking GenAI ($12.5M)',
    config: {
      id: 'proj-default-banking',
      name: 'Core Banking GenAI Modernization (Synthetic Sample)',
      clientSector: 'Financial Services',
      briefText:
        'Modernize legacy Java core banking APIs onto AWS Kubernetes, deploy an LLM RAG agent for internal policy search, enforce strict GDPR and SOC2 data privacy compliance, and implement automated QA regression testing.',
      budgetM: 12.5,
      targetTimelineMonths: 6,
      pricingExpectation: 'AI-Accelerated T&M',
      aiRequirementLevel: 'RAG & Enterprise Agents',
      requiredTechnicalSkills: ['Java / Spring', 'AWS Kubernetes', 'LLM RAG', 'Python', 'Automated QA', 'SOC2 Privacy'],
    },
  },
  {
    label: 'Healthcare Data & Copilot ($6.8M)',
    config: {
      id: 'proj-healthcare-copilot',
      name: 'Healthcare Data Lakehouse & Copilot (Synthetic Sample)',
      clientSector: 'Healthcare & Life Sciences',
      briefText:
        'Build a HIPAA-compliant Databricks data pipeline for clinical trial documents and introduce a clinical documentation copilot with human physician review gates.',
      budgetM: 6.8,
      targetTimelineMonths: 4,
      pricingExpectation: 'Fixed Outcome',
      aiRequirementLevel: 'Autonomous AI Platform',
      requiredTechnicalSkills: ['Databricks', 'Python', 'HIPAA Privacy', 'LLM Eval', 'React'],
    },
  },
  {
    label: 'Retail Cloud & AIOps ($4.2M)',
    config: {
      id: 'proj-retail-aiops',
      name: 'Retail Cloud & AIOps Migration (Synthetic Sample)',
      clientSector: 'Retail & Consumer',
      briefText:
        'Migrate e-commerce platform microservices to Azure with Terraform CI/CD automation, automated SRE shift handover summaries, and latency SLA monitoring.',
      budgetM: 4.2,
      targetTimelineMonths: 5,
      pricingExpectation: 'Managed Platform',
      aiRequirementLevel: 'Standard Copilot',
      requiredTechnicalSkills: ['Azure', 'Terraform', 'Kubernetes', 'SRE AIOps', 'Node.js'],
    },
  },
];

interface ClientRequirementAnalyserProps {
  darkMode: boolean;
}

export const ClientRequirementAnalyser: React.FC<ClientRequirementAnalyserProps> = ({ darkMode }) => {
  const {
    activeProject,
    updateActiveProject,
    saveCurrentProject,
    analysisResult,
    applyAnalyserMixToPortfolio,
  } = useProjectHub();

  const [draft, setDraft] = useState<ProjectConfiguration>(activeProject);
  const [newSkill, setNewSkill] = useState('');
  const [checkedGates, setCheckedGates] = useState<Record<number, boolean>>({ 0: true });
  const [validationError, setValidationError] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  useEffect(() => {
    setDraft(activeProject);
  }, [activeProject]);

  const chartData = [
    { name: 'AI-Native', pct: analysisResult.recommendedServiceMix.aiNativePct },
    { name: 'Cloud & DevOps', pct: analysisResult.recommendedServiceMix.cloudDevOpsPct },
    { name: 'Data & Gov.', pct: analysisResult.recommendedServiceMix.dataEngineeringPct },
    { name: 'Core Eng.', pct: analysisResult.recommendedServiceMix.coreEngineeringPct },
  ];

  const handleSaveAndSync = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.name.trim()) {
      setValidationError('Project name is required.');
      return;
    }
    if (!Number.isFinite(draft.budgetM) || draft.budgetM <= 0) {
      setValidationError('Project budget ($M) must be greater than zero.');
      return;
    }
    if (!Number.isFinite(draft.targetTimelineMonths) || draft.targetTimelineMonths < 1) {
      setValidationError('Timeline must be at least 1 month.');
      return;
    }
    if (draft.briefText.trim().length < 15) {
      setValidationError('Please enter at least 15 characters describing the client brief.');
      return;
    }

    setValidationError(null);
    saveCurrentProject(draft.name, draft);
    setStatusNotice(
      `Saved "${draft.name}" and synchronized Service Portfolio, Skill Gap targets, and Reskilling recommendations.`
    );
  };

  const handleAddSkill = () => {
    const trimmed = newSkill.trim();
    if (!trimmed) return;
    if (draft.requiredTechnicalSkills.includes(trimmed)) {
      setNewSkill('');
      return;
    }
    const updatedSkills = [...draft.requiredTechnicalSkills, trimmed];
    setDraft((prev) => ({ ...prev, requiredTechnicalSkills: updatedSkills }));
    setNewSkill('');
  };

  const handleRemoveSkill = (skill: string) => {
    const updatedSkills = draft.requiredTechnicalSkills.filter((s) => s !== skill);
    setDraft((prev) => ({ ...prev, requiredTechnicalSkills: updatedSkills }));
  };

  const handlePushMixToPortfolio = () => {
    updateActiveProject(draft);
    applyAnalyserMixToPortfolio(draft);
    setStatusNotice(
      `Applied "${draft.name}" recommended mix weights to Service Portfolio Intelligence.`
    );
  };

  const handlePresetLoad = (preset: (typeof SAMPLE_PRESETS)[number]) => {
    const nextConfig: ProjectConfiguration = {
      ...preset.config,
      savedAt: 'Loaded Synthetic Sample',
    };
    setDraft(nextConfig);
    updateActiveProject(nextConfig);
    setValidationError(null);
    setStatusNotice(`Loaded synthetic sample "${preset.label}" across all connected modules.`);
  };

  const handleResetProject = () => {
    setDraft(DEFAULT_PROJECT_CONFIG);
    updateActiveProject(DEFAULT_PROJECT_CONFIG);
    setValidationError(null);
    setStatusNotice('Reset Client Requirement Analyser to baseline synthetic sample.');
  };

  const toggleGate = (idx: number) => {
    setCheckedGates((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const gridStroke = darkMode ? '#1E293B' : '#E2E8F0';
  const axisTick = darkMode ? '#94A3B8' : '#475569';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Client Requirement Analyser"
        description="Connected project scoping workspace: enter requirements, budget, timeline, AI level, and technical skills to update Service Portfolio, Skill Gaps, and Reskilling live."
        claimTag="SYNTHETIC"
        evidenceRef="Connected Model"
        actions={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handlePushMixToPortfolio}
              className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-[#0B192C] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700 whitespace-nowrap"
            >
              Push Mix to Service Portfolio
            </button>
            <button
              type="button"
              onClick={handleResetProject}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset Brief</span>
            </button>
          </div>
        }
      />

      {statusNotice && (
        <div
          role="status"
          className="rounded-md border border-cyan-200 bg-cyan-50/80 px-4 py-2.5 text-xs text-cyan-900 dark:border-cyan-800/70 dark:bg-cyan-950/40 dark:text-cyan-200"
        >
          {statusNotice}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Brief Input Form */}
        <SectionCard
          title="Project Scope, Budget & AI Parameters"
          subtitle="Load a synthetic sample or customize inputs — changes synchronize across modules."
          className="lg:col-span-5"
        >
          <div className="mb-4 flex flex-wrap gap-1.5">
            {SAMPLE_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => handlePresetLoad(preset)}
                className="rounded border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                {preset.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleSaveAndSync} className="space-y-3.5">
            <div>
              <label htmlFor="project-name" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Project / Opportunity Name
              </label>
              <input
                id="project-name"
                type="text"
                value={draft.name}
                onChange={(e) => setDraft((prev) => ({ ...prev, name: e.target.value }))}
                placeholder="e.g., Enterprise Cloud & RAG Assistant"
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-[#0B192C] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="client-sector" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Client Sector
                </label>
                <select
                  id="client-sector"
                  value={draft.clientSector}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      clientSector: e.target.value as ProjectConfiguration['clientSector'],
                    }))
                  }
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-2 text-sm text-[#0B192C] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                >
                  <option value="Financial Services">Financial Services</option>
                  <option value="Healthcare & Life Sciences">Healthcare & Life Sciences</option>
                  <option value="Retail & Consumer">Retail & Consumer</option>
                  <option value="Enterprise SaaS & Tech">Enterprise SaaS & Tech</option>
                </select>
              </div>
              <div>
                <label htmlFor="ai-req-level" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  AI Requirement Level
                </label>
                <select
                  id="ai-req-level"
                  value={draft.aiRequirementLevel}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      aiRequirementLevel: e.target.value as AiRequirementLevel,
                    }))
                  }
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-2 text-sm text-[#0B192C] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                >
                  <option value="Standard Copilot">Standard Copilot</option>
                  <option value="RAG & Enterprise Agents">RAG & Enterprise Agents</option>
                  <option value="Autonomous AI Platform">Autonomous AI Platform</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label htmlFor="project-budget" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Budget ($M)
                </label>
                <input
                  id="project-budget"
                  type="number"
                  step="0.5"
                  min={0.5}
                  max={250}
                  value={draft.budgetM}
                  onChange={(e) => setDraft((prev) => ({ ...prev, budgetM: Number(e.target.value) }))}
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-2 font-mono text-sm text-[#0B192C] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label htmlFor="target-timeline" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Months
                </label>
                <input
                  id="target-timeline"
                  type="number"
                  min={1}
                  max={60}
                  value={draft.targetTimelineMonths}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      targetTimelineMonths: Number(e.target.value),
                    }))
                  }
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-2 font-mono text-sm text-[#0B192C] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label htmlFor="pricing-model" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Pricing
                </label>
                <select
                  id="pricing-model"
                  value={draft.pricingExpectation}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      pricingExpectation: e.target.value as ProjectConfiguration['pricingExpectation'],
                    }))
                  }
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2 py-2 text-xs text-[#0B192C] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                >
                  <option value="AI-Accelerated T&M">AI-Accelerated T&M</option>
                  <option value="Fixed Outcome">Fixed Outcome</option>
                  <option value="Managed Platform">Managed Platform</option>
                </select>
              </div>
            </div>

            {/* Required Technical Skills */}
            <div>
              <label htmlFor="add-skill-input" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Required Technical Skills
              </label>
              <div className="mt-1 flex gap-2">
                <input
                  id="add-skill-input"
                  type="text"
                  value={newSkill}
                  onChange={(e) => setNewSkill(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddSkill();
                    }
                  }}
                  placeholder="Add skill (e.g., LangGraph, Snowflake)"
                  className="flex-1 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs text-[#0B192C] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
                <button
                  type="button"
                  onClick={handleAddSkill}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-[#0B192C] hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Add</span>
                </button>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {draft.requiredTechnicalSkills.map((skill) => (
                  <button
                    key={skill}
                    type="button"
                    onClick={() => handleRemoveSkill(skill)}
                    aria-label={`Remove skill ${skill}`}
                    className="inline-flex items-center gap-1 rounded border border-slate-200 bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-rose-50 hover:text-rose-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-rose-950/40 dark:hover:text-rose-300"
                  >
                    <span>{skill}</span>
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="brief-text" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Client Requirement Brief (Synthetic / Non-Confidential)
              </label>
              <textarea
                id="brief-text"
                rows={4}
                value={draft.briefText}
                onChange={(e) => setDraft((prev) => ({ ...prev, briefText: e.target.value }))}
                placeholder="Describe technical stack, AI goals, timeline, and compliance constraints..."
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-[#0B192C] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
              {validationError ? (
                <p role="alert" className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">
                  {validationError}
                </p>
              ) : null}
            </div>

            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#0B192C] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#13294B] dark:bg-[#00A8E8] dark:text-[#09111E] dark:hover:bg-[#38BDF8]"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              <span>Save & Sync Project Across Hub</span>
            </button>
          </form>
        </SectionCard>

        {/* Right: Structured Diagnostic Output */}
        <div className="space-y-6 lg:col-span-7">
          <SectionCard
            title="Recommended Service Mix & Budget Allocation"
            subtitle={`${analysisResult.recommendedDeliveryModel} · Budget $${activeProject.budgetM.toFixed(1)}M`}
            headerRight={<ClaimTagBadge tag="PROPOSED" evidenceRef="Rules Engine" />}
          >
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} layout="vertical" margin={{ top: 4, right: 24, left: 20, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} horizontal={false} />
                  <XAxis
                    type="number"
                    domain={[0, 100]}
                    tickFormatter={(v) => `${v}%`}
                    tick={{ fill: axisTick, fontSize: 12 }}
                  />
                  <YAxis type="category" dataKey="name" width={105} tick={{ fill: axisTick, fontSize: 12 }} />
                  <Tooltip
                    formatter={(value) => [`${value}%`, 'Allocation']}
                    contentStyle={{
                      backgroundColor: darkMode ? '#0F1B2D' : '#FFFFFF',
                      borderColor: darkMode ? '#334155' : '#CBD5E1',
                      borderRadius: '6px',
                      fontSize: '12px',
                      color: darkMode ? '#E2E8F0' : '#334155',
                    }}
                  />
                  <Bar dataKey="pct" fill="#00A8E8" radius={[0, 4, 4, 0]} barSize={22} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              {analysisResult.estimatedVelocityGainLabel}
            </p>
          </SectionCard>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <SectionCard title="Detected Capabilities & Skill Tracks" subtitle="Feeds Workforce Skill Gap & Reskilling modules">
              <div className="space-y-3 text-xs">
                <div>
                  <div className="font-semibold text-[#0B192C] dark:text-white">Capabilities Required</div>
                  <ul className="mt-1.5 space-y-1 text-slate-600 dark:text-slate-300 list-disc pl-4">
                    {analysisResult.detectedCapabilities.map((cap) => (
                      <li key={cap}>{cap}</li>
                    ))}
                  </ul>
                </div>
                <div className="border-t border-slate-100 pt-2.5 dark:border-slate-800">
                  <div className="font-semibold text-[#0B192C] dark:text-white">Reskilling / Staffing Tracks</div>
                  <ul className="mt-1.5 space-y-1 text-slate-600 dark:text-slate-300 list-disc pl-4">
                    {analysisResult.requiredSkillTracks.map((track) => (
                      <li key={track}>{track}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </SectionCard>

            <SectionCard title="Ambiguity Flags & Human Gates" subtitle="Mandatory verification before pricing approval">
              <div className="space-y-3 text-xs">
                <div>
                  <div className="font-semibold text-amber-700 dark:text-amber-400">Risk & Ambiguity Alerts</div>
                  <ul className="mt-1.5 space-y-1.5 text-slate-600 dark:text-slate-300 list-disc pl-4">
                    {analysisResult.ambiguityAndRiskFlags.map((flag) => (
                      <li key={flag}>{flag}</li>
                    ))}
                  </ul>
                </div>
                <div className="border-t border-slate-100 pt-2.5 dark:border-slate-800">
                  <div className="mb-1.5 font-semibold text-[#0B192C] dark:text-white">
                    Human Sign-Off Checklist
                  </div>
                  <div className="space-y-1.5">
                    {analysisResult.humanReviewChecklist.map((item, idx) => {
                      const checked = Boolean(checkedGates[idx]);
                      return (
                        <button
                          key={item}
                          type="button"
                          onClick={() => toggleGate(idx)}
                          className="flex w-full items-start gap-2 rounded p-1 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60"
                        >
                          {checked ? (
                            <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-[#00A8E8]" aria-hidden="true" />
                          ) : (
                            <Square className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                          )}
                          <span className={checked ? 'line-through opacity-70' : ''}>{item}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </SectionCard>
          </div>
        </div>
      </div>
    </div>
  );
};
