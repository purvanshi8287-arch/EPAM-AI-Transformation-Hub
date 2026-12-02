import React, { useMemo, useState } from 'react';
import { Download, FileText, Plus, RotateCcw } from 'lucide-react';
import { ClaimTagBadge, KpiCard, PageHeader, SectionCard } from '../components/ui/HubPrimitives';
import { useProjectHub } from '../context/ProjectHubContext';
import type { TeamTaskItem } from '../types/hub';
import { computeTaskTrackerSummary } from '../utils/governanceAndReportModel';
import { downloadProjectCsvReport, downloadProjectPdfReport } from '../utils/reportExporter';

const TEAM_MEMBERS = [
  { name: 'Krish Gupta', role: 'Learning Team 1 · Process Mapping & Mentor Questions (R01–R06)' },
  { name: 'Krishnakant Agrawal', role: 'Learning Team 1 · EPAM Problem Origination, Mentor Liaison & Solution Consolidation' },
  { name: 'Purvanshi Mittal', role: 'Learning Team 1 · Current Process Diagnosis, Bottlenecks & Evidence Audit' },
  { name: 'Aaditya Dhull', role: 'Learning Team 1 · Proposed To-Be Workflow, AI Advisory Method & MVP' },
  { name: 'Dewank Gupta', role: 'Learning Team 1 · Evidence Compilation, Gap Register & Action Tracking' },
];

const DOC_GROUPS: Array<'All' | TeamTaskItem['documentGroup']> = [
  'All',
  'Document 01 · Business Diagnosis',
  'Document 02 · Solution & Method',
  'Document 03 · Mentor Consultation',
];

export const ProjectInformation: React.FC = () => {
  const { teamTasks, updateTeamTask, addTeamTask, resetTeamTasks, buildReportPayload } =
    useProjectHub();

  const [groupFilter, setGroupFilter] = useState<'All' | TeamTaskItem['documentGroup']>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | TeamTaskItem['status']>('All');

  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskOwner, setNewTaskOwner] = useState('Learning Team 1');
  const [newTaskGroup, setNewTaskGroup] = useState<TeamTaskItem['documentGroup']>(
    'Document 02 · Solution & Method'
  );
  const [newTaskNotes, setNewTaskNotes] = useState('');

  const taskSummary = useMemo(() => computeTaskTrackerSummary(teamTasks), [teamTasks]);

  const filteredTasks = teamTasks.filter((t) => {
    const matchesGroup = groupFilter === 'All' || t.documentGroup === groupFilter;
    const matchesStatus = statusFilter === 'All' || t.status === statusFilter;
    return matchesGroup && matchesStatus;
  });

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    addTeamTask({
      documentGroup: newTaskGroup,
      task: newTaskTitle.trim(),
      owner: newTaskOwner.trim() || 'Learning Team 1',
      status: 'In progress',
      notes: newTaskNotes.trim() || 'Added in live hub tracker',
    });
    setNewTaskTitle('');
    setNewTaskNotes('');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Project Information & Task Tracker"
        description="Academic project charter, FIIB PGDM-FM Learning Team 1 roster, mentor attribution, and interactive WIP 2 task completion tracker."
        claimTag="VERIFIED"
        evidenceRef="WIP 1 & WIP 2"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => downloadProjectPdfReport(buildReportPayload())}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#0B192C] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#13294B] dark:bg-[#00A8E8] dark:text-[#09111E] whitespace-nowrap"
            >
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Export PDF</span>
            </button>
            <button
              type="button"
              onClick={() => downloadProjectCsvReport(buildReportPayload())}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-[#0B192C] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5 text-[#00A8E8]" aria-hidden="true" />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              onClick={resetTeamTasks}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset Tasks</span>
            </button>
          </div>
        }
      />

      <SectionCard
        title="Academic Prototype Disclosure"
        subtitle="Mandatory attribution and scope boundary."
      >
        <div className="space-y-2.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
          <p>
            <strong className="text-[#0B192C] dark:text-white">Independent Academic Prototype:</strong>{' '}
            This application is an independent PGDM-FM academic prototype developed by{' '}
            <strong>Learning Team 1</strong> at the{' '}
            <strong>Fortune Institute of International Business (FIIB), New Delhi</strong>. It is{' '}
            <strong>not an official EPAM Systems application</strong>, and does not represent internal
            EPAM proprietary tools, operational records, or corporate financial forecasts.
          </p>
          <p>
            <strong className="text-[#0B192C] dark:text-white">
              Approved Problem Statement (WIP 1, 26 Oct 2026):
            </strong>{' '}
            “How can EPAM Systems adapt its service mix, workforce skills and delivery model to
            changing AI-driven client expectations while protecting competitiveness and profitability?”
          </p>
          <p>
            <strong className="text-[#0B192C] dark:text-white">Organisational Mentor:</strong>{' '}
            Madhur Maheshwari, Senior DevOps Engineer, EPAM Systems (qualitative industry validation
            via 15 Oct & 19 Nov 2026 correspondence, E01 & E02).
          </p>
        </div>
      </SectionCard>

      {/* Task Tracker KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Deliverable Completion"
          value={`${taskSummary.completionPct}%`}
          delta={`${taskSummary.complete} / ${taskSummary.total} Complete`}
          deltaTone="positive"
          footnote="Tracked across WIP 2 Documents 01, 02, and 03."
          claimTag="VERIFIED"
        />
        <KpiCard
          label="Tasks Complete"
          value={`${taskSummary.complete}`}
          footnote="Signed off in academic submission & verified evidence logs."
          claimTag="VERIFIED"
        />
        <KpiCard
          label="Tasks In Progress"
          value={`${taskSummary.inProgress}`}
          footnote="Active prototype refinement and human control alignment."
          claimTag="PROPOSED"
        />
        <KpiCard
          label="Blocked / Pending Mentor"
          value={`${taskSummary.blocked}`}
          deltaTone={taskSummary.blocked > 0 ? 'negative' : 'positive'}
          footnote="Awaiting internal EPAM workflow validation (R01)."
          claimTag="PENDING"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-4">
          <SectionCard title="Learning Team 1 Roster" subtitle="FIIB PGDM (FM) Batch 2026–28">
            <ul className="divide-y divide-slate-100 text-xs dark:divide-slate-800">
              {TEAM_MEMBERS.map((member, idx) => (
                <li key={member.name} className="py-2.5 first:pt-0 last:pb-0">
                  <div className="font-semibold text-[#0B192C] dark:text-white">
                    0{idx + 1}. {member.name}
                  </div>
                  <div className="mt-0.5 text-slate-600 dark:text-slate-400">{member.role}</div>
                </li>
              ))}
            </ul>
          </SectionCard>

          <SectionCard title="Add Project Task" subtitle="Append deliverable or mentor action item.">
            <form onSubmit={handleAddTask} className="space-y-3 text-xs">
              <div>
                <label htmlFor="new-task-title" className="block font-medium text-slate-700 dark:text-slate-300">
                  Task Description
                </label>
                <input
                  id="new-task-title"
                  type="text"
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  placeholder="e.g. Present Live Demo to Faculty Panel"
                  className="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-[#0B192C] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div>
                  <label htmlFor="new-task-owner" className="block font-medium text-slate-700 dark:text-slate-300">
                    Owner
                  </label>
                  <input
                    id="new-task-owner"
                    type="text"
                    value={newTaskOwner}
                    onChange={(e) => setNewTaskOwner(e.target.value)}
                    className="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-[#0B192C] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label htmlFor="new-task-group" className="block font-medium text-slate-700 dark:text-slate-300">
                    Document Group
                  </label>
                  <select
                    id="new-task-group"
                    value={newTaskGroup}
                    onChange={(e) => setNewTaskGroup(e.target.value as TeamTaskItem['documentGroup'])}
                    className="mt-1 w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-xs text-[#0B192C] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  >
                    <option value="Document 01 · Business Diagnosis">Doc 01 · Diagnosis</option>
                    <option value="Document 02 · Solution & Method">Doc 02 · Solution</option>
                    <option value="Document 03 · Mentor Consultation">Doc 03 · Mentor Log</option>
                  </select>
                </div>
              </div>
              <div>
                <label htmlFor="new-task-notes" className="block font-medium text-slate-700 dark:text-slate-300">
                  Notes
                </label>
                <input
                  id="new-task-notes"
                  type="text"
                  value={newTaskNotes}
                  onChange={(e) => setNewTaskNotes(e.target.value)}
                  placeholder="Optional verification or evidence note"
                  className="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-[#0B192C] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <button
                type="submit"
                disabled={!newTaskTitle.trim()}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-[#0B192C] px-3 py-2 text-xs font-semibold text-white hover:bg-[#13294B] disabled:opacity-50 dark:bg-[#00A8E8] dark:text-[#09111E]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add Task to Tracker</span>
              </button>
            </form>
          </SectionCard>
        </div>

        <SectionCard
          title="Interactive WIP 2 Project Task Tracker"
          subtitle="Filter deliverables, update status inline, and edit notes; changes persist and export."
          className="lg:col-span-8"
          headerRight={
            <div className="flex flex-wrap gap-1.5">
              <label htmlFor="task-group-filter" className="sr-only">
                Filter tasks by document group
              </label>
              <select
                id="task-group-filter"
                value={groupFilter}
                onChange={(e) =>
                  setGroupFilter(e.target.value as 'All' | TeamTaskItem['documentGroup'])
                }
                className="rounded border border-slate-300 bg-white px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              >
                {DOC_GROUPS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>

              <label htmlFor="task-status-filter" className="sr-only">
                Filter tasks by status
              </label>
              <select
                id="task-status-filter"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'All' | TeamTaskItem['status'])}
                className="rounded border border-slate-300 bg-white px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              >
                <option value="All">All Statuses</option>
                <option value="Complete">Complete</option>
                <option value="In progress">In progress</option>
                <option value="Blocked">Blocked</option>
              </select>
            </div>
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="py-2 pr-2 font-semibold">#</th>
                  <th className="py-2 px-2 font-semibold">Deliverable Task & Notes</th>
                  <th className="py-2 px-2 font-semibold">Owner</th>
                  <th className="py-2 px-2 font-semibold">Status</th>
                  <th className="py-2 pl-2 font-semibold">Tag</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredTasks.map((t) => (
                  <tr key={t.sno} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-2.5 pr-2 font-mono tabular-nums text-slate-500">{t.sno}</td>
                    <td className="py-2.5 px-2 min-w-[230px]">
                      <div className="font-medium text-[#0B192C] dark:text-white">{t.task}</div>
                      <div className="text-[10px] text-[#0077B6] dark:text-[#38BDF8]">
                        {t.documentGroup}
                      </div>
                      <input
                        aria-label={`Notes for task ${t.sno}`}
                        type="text"
                        value={t.notes}
                        onChange={(e) => updateTeamTask(t.sno, { notes: e.target.value })}
                        className="mt-1 w-full rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] text-slate-600 focus:border-[#00A8E8] focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
                      />
                    </td>
                    <td className="py-2.5 px-2 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {t.owner}
                    </td>
                    <td className="py-2.5 px-2">
                      <select
                        aria-label={`Status for task ${t.sno}`}
                        value={t.status}
                        onChange={(e) =>
                          updateTeamTask(t.sno, { status: e.target.value as TeamTaskItem['status'] })
                        }
                        className="rounded border border-slate-300 bg-white px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      >
                        <option value="Complete">Complete</option>
                        <option value="In progress">In progress</option>
                        <option value="Blocked">Blocked</option>
                      </select>
                    </td>
                    <td className="py-2.5 pl-2">
                      <ClaimTagBadge
                        tag={
                          t.status === 'Complete'
                            ? 'VERIFIED'
                            : t.status === 'Blocked'
                              ? 'PENDING'
                              : 'PROPOSED'
                        }
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SectionCard>
      </div>
    </div>
  );
};
