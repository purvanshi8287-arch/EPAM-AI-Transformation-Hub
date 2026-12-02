import React, { useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Plus, RotateCcw, Trash2, UserCheck } from 'lucide-react';
import { ClaimTagBadge, KpiCard, PageHeader, SectionCard } from '../components/ui/HubPrimitives';
import { useProjectHub } from '../context/ProjectHubContext';
import { INITIAL_RESKILLING_COHORTS } from '../data/epamBaselineData';
import type { PersonalisedRecommendation, ReskillingCohort } from '../types/hub';
import { SKILL_KEY_META } from '../utils/projectHubModel';

interface ReskillingPlannerProps {
  darkMode: boolean;
}

export const ReskillingPlanner: React.FC<ReskillingPlannerProps> = ({ darkMode }) => {
  const {
    activeProject,
    personalisedRecommendations,
    reskillingCohorts,
    reskillingSummary,
    addReskillingCohort,
    updateReskillingCohort,
    deleteReskillingCohort,
  } = useProjectHub();

  const [trackName, setTrackName] = useState('');
  const [sourceRole, setSourceRole] = useState('Software Engineer');
  const [targetRole, setTargetRole] = useState('AI Integration Engineer');
  const [headcount, setHeadcount] = useState(500);
  const [hoursPerEngineer, setHoursPerEngineer] = useState(48);
  const [durationWeeks, setDurationWeeks] = useState(6);
  const [formError, setFormError] = useState<string | null>(null);
  const [enrolledIds, setEnrolledIds] = useState<Record<string, boolean>>({});
  const [priorityFilter, setPriorityFilter] = useState<'All' | PersonalisedRecommendation['priority']>('All');

  const filteredRecs =
    priorityFilter === 'All'
      ? personalisedRecommendations
      : personalisedRecommendations.filter((r) => r.priority === priorityFilter);

  const handleAddCohort = (e: React.FormEvent) => {
    e.preventDefault();
    if (!trackName.trim()) {
      setFormError('Please enter a reskilling track name.');
      return;
    }
    if (headcount <= 0 || hoursPerEngineer <= 0) {
      setFormError('Headcount and training hours must be positive numbers.');
      return;
    }
    setFormError(null);
    addReskillingCohort({
      id: `rc-${Date.now()}`,
      trackName: trackName.trim(),
      sourceRole: sourceRole.trim() || 'Engineer',
      targetRole: targetRole.trim() || 'AI Specialist',
      headcount,
      hoursPerEngineer,
      durationWeeks,
      readinessLiftPct: Math.min(30, Math.round(hoursPerEngineer * 0.4)),
      status: 'Planned',
    });
    setTrackName('');
  };

  const handleEnrollRecommendation = (rec: PersonalisedRecommendation) => {
    const meta = SKILL_KEY_META.find((m) => m.key === rec.skillKey);
    addReskillingCohort({
      id: `rc-rec-${Date.now()}`,
      trackName: `${rec.anonymisedId}: ${rec.recommendedCourse}`,
      sourceRole: rec.role,
      targetRole: meta?.targetRole ?? 'AI-Enabled Specialist',
      headcount: 1,
      hoursPerEngineer: rec.estimatedHours,
      durationWeeks: Math.max(2, Math.ceil(rec.estimatedHours / 10)),
      readinessLiftPct: Math.min(30, Math.round(rec.gapScore * 12)),
      status: 'Active',
    });
    setEnrolledIds((prev) => ({ ...prev, [rec.id]: true }));
  };

  const cycleStatus = (cohort: ReskillingCohort) => {
    const order: ReskillingCohort['status'][] = ['Planned', 'Active', 'Completed'];
    const nextStatus = order[(order.indexOf(cohort.status) + 1) % order.length];
    updateReskillingCohort(cohort.id, { status: nextStatus });
  };

  const handleResetCohorts = () => {
    reskillingCohorts.forEach((c) => deleteReskillingCohort(c.id));
    INITIAL_RESKILLING_COHORTS.forEach((base) => addReskillingCohort(base));
    setEnrolledIds({});
  };

  const gridStroke = darkMode ? '#1E293B' : '#E2E8F0';
  const axisTick = darkMode ? '#94A3B8' : '#475569';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reskilling Planner"
        description={`Generates personalised training paths from "${activeProject.name}" skill gaps and employee availability, connected to editable macro reskilling cohorts.`}
        claimTag="PROPOSED"
        evidenceRef="Shared Project Model"
        actions={
          <button
            type="button"
            onClick={handleResetCohorts}
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset Cohorts</span>
          </button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Engineers in Reskilling Plan"
          value={reskillingSummary.totalEngineersTargeted.toLocaleString('en-US')}
          delta={`${reskillingSummary.projectedCoverageOfHeadcountPct}% of 62,850`}
          footnote="Proportion of verified FY2025 global workforce covered by modeled cohorts."
          claimTag="PROPOSED"
          evidenceRef="E04 Baseline"
        />
        <KpiCard
          label="Total Upskilling Effort"
          value={`${(reskillingSummary.totalTrainingHours / 1000).toFixed(1)}k hrs`}
          footnote={`Avg. ${reskillingSummary.averageDurationWeeks} weeks per cohort track.`}
          claimTag="ASSUMED"
        />
        <KpiCard
          label="Weighted Readiness Lift"
          value={`+${reskillingSummary.weightedReadinessLiftPp} pp`}
          deltaTone="positive"
          footnote="Projected capability score improvement across enrolled cohorts."
          claimTag="ASSUMED"
        />
        <KpiCard
          label="Personalised Recommendations"
          value={`${personalisedRecommendations.length} Staff`}
          delta={`${personalisedRecommendations.filter((r) => r.priority === 'Critical').length} Critical`}
          footnote="Auto-computed from employee skill gaps & availability vs. active project."
          claimTag="SYNTHETIC"
        />
      </div>

      {/* Personalised Training Recommendations */}
      <SectionCard
        title="Personalised Training Recommendations (Driven by Skill Gap & Availability)"
        subtitle={`Tailored to close gaps against "${activeProject.name}" (${activeProject.aiRequirementLevel}).`}
        headerRight={
          <div className="inline-flex rounded-md border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-slate-800">
            {(['All', 'Critical', 'High', 'Moderate'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPriorityFilter(p)}
                className={`rounded px-2 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  priorityFilter === p
                    ? 'bg-white text-[#0B192C] shadow-xs dark:bg-[#0B192C] dark:text-white'
                    : 'text-slate-600 hover:text-[#0B192C] dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        }
      >
        {filteredRecs.length === 0 ? (
          <p className="py-4 text-xs text-slate-500 dark:text-slate-400">
            No training gaps match this priority filter for the active project.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="py-2 pr-3 font-semibold">Anonymised ID</th>
                  <th className="py-2 px-2 font-semibold">Role · Avail.</th>
                  <th className="py-2 px-2 font-semibold">Primary Gap</th>
                  <th className="py-2 px-2 font-semibold">Recommended Training Track</th>
                  <th className="py-2 px-2 text-right font-semibold">Hours</th>
                  <th className="py-2 px-2 font-semibold">Priority</th>
                  <th className="py-2 pl-2 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredRecs.map((rec) => {
                  const enrolled = Boolean(enrolledIds[rec.id]);
                  return (
                    <tr key={rec.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-2.5 pr-3 font-mono font-semibold text-[#0B192C] dark:text-white whitespace-nowrap">
                        {rec.anonymisedId}
                      </td>
                      <td className="py-2.5 px-2">
                        <div className="font-medium text-slate-800 dark:text-slate-200">{rec.role}</div>
                        <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                          {rec.availabilityPct}% available
                        </div>
                      </td>
                      <td className="py-2.5 px-2">
                        <div className="font-medium text-[#0B192C] dark:text-white">{rec.targetSkillDomain}</div>
                        <div className="font-mono text-[11px] text-rose-700 dark:text-rose-400">
                          {rec.currentScore.toFixed(1)} → {rec.requiredScore.toFixed(1)} (-{rec.gapScore.toFixed(1)})
                        </div>
                      </td>
                      <td className="py-2.5 px-2 max-w-xs">
                        <div className="font-medium text-slate-800 dark:text-slate-200">
                          {rec.recommendedCourse}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">{rec.rationale}</div>
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono tabular-nums">{rec.estimatedHours}h</td>
                      <td className="py-2.5 px-2 font-semibold">{rec.priority}</td>
                      <td className="py-2.5 pl-2 text-right">
                        <button
                          type="button"
                          disabled={enrolled}
                          onClick={() => handleEnrollRecommendation(rec)}
                          className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-[#0B192C] hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 whitespace-nowrap"
                        >
                          <UserCheck className="h-3 w-3 text-[#00A8E8]" aria-hidden="true" />
                          <span>{enrolled ? 'Enrolled' : 'Enroll into Cohort'}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <SectionCard
            title="Headcount Allocation by Reskilling Track"
            subtitle="Reflects live edits and newly enrolled training tracks."
          >
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={reskillingCohorts} margin={{ top: 10, right: 16, left: 0, bottom: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                  <XAxis dataKey="targetRole" tick={{ fill: axisTick, fontSize: 11 }} />
                  <YAxis tick={{ fill: axisTick, fontSize: 12 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: darkMode ? '#0F1B2D' : '#FFFFFF',
                      borderColor: darkMode ? '#334155' : '#CBD5E1',
                      borderRadius: '6px',
                      fontSize: '12px',
                      color: darkMode ? '#E2E8F0' : '#334155',
                    }}
                  />
                  <Bar dataKey="headcount" name="Engineers Targeted" fill="#00A8E8" radius={[4, 4, 0, 0]} barSize={38} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </SectionCard>

          <SectionCard
            title="Editable Reskilling Cohort Schedule"
            subtitle="Edit headcount or hours inline, cycle status, or remove cohorts."
          >
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    <th className="py-2 pr-2 font-semibold">Track Name</th>
                    <th className="py-2 px-2 text-right font-semibold">Staff</th>
                    <th className="py-2 px-2 text-right font-semibold">Hrs/Eng</th>
                    <th className="py-2 px-2 text-right font-semibold">Lift</th>
                    <th className="py-2 px-2 font-semibold">Status</th>
                    <th className="py-2 pl-2 text-right font-semibold">Remove</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {reskillingCohorts.map((cohort) => (
                    <tr key={cohort.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-2.5 pr-2">
                        <div className="font-semibold text-[#0B192C] dark:text-white">{cohort.trackName}</div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {cohort.sourceRole} → {cohort.targetRole}
                        </div>
                      </td>
                      <td className="py-2.5 px-2 text-right">
                        <input
                          aria-label={`Headcount for ${cohort.trackName}`}
                          type="number"
                          min={1}
                          value={cohort.headcount}
                          onChange={(e) =>
                            updateReskillingCohort(cohort.id, {
                              headcount: Math.max(1, Number(e.target.value) || 1),
                            })
                          }
                          className="w-20 rounded border border-slate-300 bg-white px-2 py-1 text-right font-mono tabular-nums dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                        />
                      </td>
                      <td className="py-2.5 px-2 text-right">
                        <input
                          aria-label={`Hours per engineer for ${cohort.trackName}`}
                          type="number"
                          min={4}
                          value={cohort.hoursPerEngineer}
                          onChange={(e) =>
                            updateReskillingCohort(cohort.id, {
                              hoursPerEngineer: Math.max(4, Number(e.target.value) || 4),
                            })
                          }
                          className="w-16 rounded border border-slate-300 bg-white px-2 py-1 text-right font-mono tabular-nums dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                        />
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                        +{cohort.readinessLiftPct} pp
                      </td>
                      <td className="py-2.5 px-2">
                        <button
                          type="button"
                          onClick={() => cycleStatus(cohort)}
                          className="rounded border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-[#0B192C] hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        >
                          {cohort.status}
                        </button>
                      </td>
                      <td className="py-2.5 pl-2 text-right">
                        <button
                          type="button"
                          onClick={() => deleteReskillingCohort(cohort.id)}
                          aria-label={`Delete cohort ${cohort.trackName}`}
                          className="inline-flex h-7 w-7 items-center justify-center rounded text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </SectionCard>
        </div>

        {/* Add Cohort Form */}
        <SectionCard
          title="Add Reskilling Cohort"
          subtitle="Model custom role transition capacity."
          headerRight={<ClaimTagBadge tag="PROPOSED" />}
          className="lg:col-span-4"
        >
          <form onSubmit={handleAddCohort} className="space-y-3.5">
            <div>
              <label htmlFor="cohort-track" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Track Name
              </label>
              <input
                id="cohort-track"
                type="text"
                value={trackName}
                onChange={(e) => setTrackName(e.target.value)}
                placeholder="e.g., Data Engineers to RAG Ops"
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-[#0B192C] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label htmlFor="source-role" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Current Role
              </label>
              <input
                id="source-role"
                type="text"
                value={sourceRole}
                onChange={(e) => setSourceRole(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-[#0B192C] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label htmlFor="target-role" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Target AI-Era Role
              </label>
              <input
                id="target-role"
                type="text"
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-[#0B192C] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label htmlFor="cohort-headcount" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Staff
                </label>
                <input
                  id="cohort-headcount"
                  type="number"
                  min={1}
                  step={10}
                  value={headcount}
                  onChange={(e) => setHeadcount(Number(e.target.value) || 0)}
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-2 font-mono text-sm text-[#0B192C] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label htmlFor="cohort-hours" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Hours
                </label>
                <input
                  id="cohort-hours"
                  type="number"
                  min={4}
                  value={hoursPerEngineer}
                  onChange={(e) => setHoursPerEngineer(Number(e.target.value) || 0)}
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-2 font-mono text-sm text-[#0B192C] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label htmlFor="cohort-weeks" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Weeks
                </label>
                <input
                  id="cohort-weeks"
                  type="number"
                  min={1}
                  value={durationWeeks}
                  onChange={(e) => setDurationWeeks(Number(e.target.value) || 1)}
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-2 font-mono text-sm text-[#0B192C] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
            </div>

            {formError ? (
              <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
                {formError}
              </p>
            ) : null}

            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-[#0B192C] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#13294B] dark:bg-[#00A8E8] dark:text-[#09111E] dark:hover:bg-[#38BDF8]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add Cohort to Plan</span>
            </button>
          </form>
        </SectionCard>
      </div>
    </div>
  );
};
