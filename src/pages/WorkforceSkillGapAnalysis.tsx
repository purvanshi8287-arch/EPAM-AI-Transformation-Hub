import React, { useRef, useState } from 'react';
import {
  Legend,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { Download, Plus, RotateCcw, Trash2, Upload } from 'lucide-react';
import { ClaimTagBadge, KpiCard, PageHeader, SectionCard } from '../components/ui/HubPrimitives';
import { useProjectHub } from '../context/ProjectHubContext';
import type { EmployeeRecord, SkillDomain, SkillKey } from '../types/hub';
import { exportWorkforceTemplateBuffer, parseWorkforceSpreadsheet } from '../utils/datasetParser';
import { SKILL_KEY_META } from '../utils/projectHubModel';

interface WorkforceSkillGapAnalysisProps {
  darkMode: boolean;
}

export const WorkforceSkillGapAnalysis: React.FC<WorkforceSkillGapAnalysisProps> = ({
  darkMode,
}) => {
  const {
    activeProject,
    employees,
    addEmployee,
    updateEmployee,
    deleteEmployee,
    replaceEmployeesFromUpload,
    loadSyntheticEmployeesSample,
    computedReadiness,
    computedDomains,
    heatmapRows,
  } = useProjectHub();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [priorityFilter, setPriorityFilter] = useState<'All' | SkillDomain['priority']>('All');
  const [uploadStatus, setUploadStatus] = useState<{
    warnings: string[];
    errors: string[];
    successMessage?: string;
  } | null>(null);

  const [newEmpId, setNewEmpId] = useState('');
  const [newRole, setNewRole] = useState('Cloud Software Engineer');
  const [newPractice, setNewPractice] = useState<EmployeeRecord['practice']>('Engineering');
  const [newAvailability, setNewAvailability] = useState(70);
  const [newGenaiScore, setNewGenaiScore] = useState(2.5);
  const [formError, setFormError] = useState<string | null>(null);

  const filteredDomains =
    priorityFilter === 'All'
      ? computedDomains
      : computedDomains.filter((d) => d.priority === priorityFilter);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const buffer = await file.arrayBuffer();
    const parsed = parseWorkforceSpreadsheet(buffer, file.name);
    if (parsed.errors.length > 0) {
      setUploadStatus({ warnings: parsed.warnings, errors: parsed.errors });
    } else {
      replaceEmployeesFromUpload(parsed.employees);
      setUploadStatus({
        warnings: parsed.warnings,
        errors: [],
        successMessage: `Imported ${parsed.employees.length} anonymised workforce records from "${file.name}". Readiness scores, heatmap, and training recommendations updated.`,
      });
    }
    e.target.value = '';
  };

  const handleDownloadTemplate = (format: 'csv' | 'xlsx') => {
    const bytes = exportWorkforceTemplateBuffer(employees, format);
    const mime =
      format === 'csv'
        ? 'text/csv;charset=utf-8;'
        : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    const blob = new Blob([bytes.buffer as ArrayBuffer], { type: mime });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `epam_anonymised_workforce_sample.${format}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleAddEmployee = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedId = newEmpId.trim();
    if (!trimmedId) {
      setFormError('Enter an anonymised Employee ID (e.g., EMP-109).');
      return;
    }
    if (/@/.test(trimmedId)) {
      setFormError('Personal emails are not allowed. Use an anonymised ID like EMP-109.');
      return;
    }
    if (newAvailability < 0 || newAvailability > 100) {
      setFormError('Availability must be between 0% and 100%.');
      return;
    }
    setFormError(null);
    addEmployee({
      id: `emp-${Date.now()}`,
      anonymisedId: trimmedId,
      role: newRole.trim() || 'Software Engineer',
      practice: newPractice,
      availabilityPct: newAvailability,
      skills: {
        genai: Math.min(5, Math.max(1, newGenaiScore)),
        cloudAIOps: 3.2,
        dataLineage: 3.0,
        qaValidation: 3.1,
        outcomeDelivery: 3.0,
      },
      primaryTech: ['Python', 'Cloud'],
      origin: 'Synthetic Sample',
    });
    setNewEmpId('');
  };

  const handleSkillCellChange = (emp: EmployeeRecord, key: SkillKey, val: number) => {
    const clamped = Math.min(5, Math.max(1, Number.isFinite(val) ? val : 1));
    updateEmployee(emp.id, {
      skills: { ...emp.skills, [key]: clamped },
    });
  };

  const radarStroke = darkMode ? '#334155' : '#CBD5E1';
  const tickColor = darkMode ? '#CBD5E1' : '#334155';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Workforce Skill Gap Analysis"
        description={`Evaluates synthetic/uploaded anonymised skill pools against "${activeProject.name}" (${activeProject.aiRequirementLevel}) alongside EPAM's verified ~62,850 global workforce context.`}
        claimTag="SYNTHETIC"
        evidenceRef="E04 Baseline + Sample Pool"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.xlsx,.xls"
              onChange={handleFileUpload}
              className="sr-only"
              aria-label="Upload anonymised CSV or Excel workforce dataset"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#0B192C] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#13294B] dark:bg-[#00A8E8] dark:text-[#09111E] whitespace-nowrap"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Upload CSV / Excel</span>
            </button>
            <button
              type="button"
              onClick={() => handleDownloadTemplate('csv')}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-[#0B192C] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sample CSV</span>
            </button>
            <button
              type="button"
              onClick={() => handleDownloadTemplate('xlsx')}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-[#0B192C] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sample Excel</span>
            </button>
            <button
              type="button"
              onClick={() => {
                loadSyntheticEmployeesSample();
                setUploadStatus({
                  warnings: [],
                  errors: [],
                  successMessage: 'Restored synthetic sample workforce roster.',
                });
              }}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset Sample</span>
            </button>
          </div>
        }
      />

      {uploadStatus && (
        <div className="space-y-2">
          {uploadStatus.errors.map((err) => (
            <div
              key={err}
              role="alert"
              className="rounded-md border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-900 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200"
            >
              {err}
            </div>
          ))}
          {uploadStatus.warnings.map((warn) => (
            <div
              key={warn}
              className="rounded-md border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
            >
              {warn}
            </div>
          ))}
          {uploadStatus.successMessage && (
            <div
              role="status"
              className="rounded-md border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200"
            >
              {uploadStatus.successMessage}
            </div>
          )}
        </div>
      )}

      {/* KPI Strip clearly separating Verified EPAM vs Synthetic/Uploaded Pool */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="EPAM Global Workforce"
          value="62,850"
          delta="FY2025 Actual"
          footnote="Official year-end corporate headcount from EPAM investor release."
          claimTag="VERIFIED"
          evidenceRef="E04"
        />
        <KpiCard
          label="Sample Pool Readiness Score"
          value={`${computedReadiness.overallReadinessScorePct}%`}
          delta={`Target ${computedReadiness.targetReadinessScorePct}%`}
          deltaTone={computedReadiness.readinessGapPp > 18 ? 'negative' : 'neutral'}
          footnote={`Live readiness across ${employees.length} anonymised sample/uploaded records.`}
          claimTag="SYNTHETIC"
        />
        <KpiCard
          label="Avg. Employee Availability"
          value={`${computedReadiness.averageAvailabilityPct}%`}
          delta={`${computedReadiness.availableFteEquivalent} FTE`}
          deltaTone="positive"
          footnote="Available bench/redeployable capacity computed from table below."
          claimTag="SYNTHETIC"
        />
        <KpiCard
          label="Critical Skill Gap Domains"
          value={`${computedReadiness.criticalGapDomains}`}
          delta={`-${computedReadiness.readinessGapPp} pp gap`}
          footnote="Domains where project demand exceeds pool readiness by >=24 pp."
          claimTag="ASSUMED"
        />
      </div>

      {/* Radar + Domain Breakdown */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <SectionCard
          title="Readiness Radar (Pool vs. Project Target)"
          subtitle="Automatically updates when project requirements or employee scores change."
          className="lg:col-span-2"
        >
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart
                data={computedDomains}
                outerRadius="58%"
                margin={{ top: 12, right: 36, bottom: 12, left: 36 }}
              >
                <PolarGrid stroke={radarStroke} />
                <PolarAngleAxis
                  dataKey="roleGroup"
                  tick={{ fill: tickColor, fontSize: 11 }}
                  tickFormatter={(val: string) => {
                    if (val.includes('Senior Software')) return 'ML & GenAI Eng.';
                    if (val.includes('DevOps')) return 'DevOps & SRE';
                    if (val.includes('Data Architects')) return 'Data & Platform';
                    if (val.includes('Quality Assurance')) return 'QA & SDETs';
                    if (val.includes('Delivery Leads')) return 'Delivery & Arch.';
                    return val;
                  }}
                />
                <PolarRadiusAxis domain={[0, 100]} tick={{ fill: tickColor, fontSize: 10 }} />
                <Radar
                  name="Pool Readiness (%)"
                  dataKey="currentReadinessPct"
                  stroke="#64748B"
                  fill="#64748B"
                  fillOpacity={0.25}
                />
                <Radar
                  name="Project Target (%)"
                  dataKey="targetReadinessPct"
                  stroke="#00A8E8"
                  fill="#00A8E8"
                  fillOpacity={0.3}
                />
                <Legend wrapperStyle={{ fontSize: '12px', color: darkMode ? '#E2E8F0' : '#334155' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: darkMode ? '#0F1B2D' : '#FFFFFF',
                    borderColor: darkMode ? '#334155' : '#CBD5E1',
                    borderRadius: '6px',
                    fontSize: '12px',
                    color: darkMode ? '#E2E8F0' : '#334155',
                  }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>

        <SectionCard
          title="Domain Readiness & Bottleneck Matrix"
          subtitle="Filtered by gap severity relative to the active project."
          className="lg:col-span-3"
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
          <div className="space-y-4">
            {filteredDomains.map((item) => {
              const gap = item.targetReadinessPct - item.currentReadinessPct;
              return (
                <div
                  key={item.id}
                  className="border-b border-slate-100 pb-3 last:border-b-0 last:pb-0 dark:border-slate-800"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-sm font-semibold text-[#0B192C] dark:text-white">
                        {item.domain}
                      </span>
                      <span className="ml-2 text-xs text-slate-500 dark:text-slate-400">
                        · {item.priority} Priority
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold tabular-nums text-[#0077B6] dark:text-[#38BDF8]">
                        {item.currentReadinessPct}% → {item.targetReadinessPct}% ({gap > 0 ? `-${gap} pp` : 'On Target'})
                      </span>
                      <ClaimTagBadge tag={item.claimTag} />
                    </div>
                  </div>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{item.bottleneckNote}</p>
                </div>
              );
            })}
          </div>
        </SectionCard>
      </div>

      {/* Skill Gap Heatmap */}
      <SectionCard
        title="Skill Gap Heatmap (Anonymised Workforce vs. Active Project Requirements)"
        subtitle="Cell values show Current Score / Target Score (1–5 scale). Colors indicate Nominal, Moderate Gap, or Critical Gap."
        headerRight={<ClaimTagBadge tag="SYNTHETIC" evidenceRef="Heatmap" />}
      >
        <div className="mb-3 flex flex-wrap items-center gap-4 text-[11px] text-slate-600 dark:text-slate-300">
          <span>
            <strong className="text-emerald-700 dark:text-emerald-400">Nominal</strong> (Gap &lt; 0.6)
          </span>
          <span>
            <strong className="text-amber-700 dark:text-amber-400">Moderate Gap</strong> (0.6 – 1.4)
          </span>
          <span>
            <strong className="text-rose-700 dark:text-rose-400">Critical Gap</strong> (&ge; 1.5)
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs" data-testid="skill-gap-heatmap">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="py-2 pr-3 font-semibold">Anonymised ID</th>
                <th className="py-2 px-2 font-semibold">Role</th>
                <th className="py-2 px-2 text-right font-semibold">Avail.</th>
                <th className="py-2 px-2 text-right font-semibold">Readiness</th>
                {SKILL_KEY_META.map((meta) => (
                  <th key={meta.key} className="py-2 px-2 text-center font-semibold">
                    {meta.shortLabel}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {heatmapRows.map((row) => (
                <tr key={row.employeeId}>
                  <td className="py-2 pr-3 font-mono font-semibold text-[#0B192C] dark:text-white">
                    {row.anonymisedId}
                  </td>
                  <td className="py-2 px-2 text-slate-700 dark:text-slate-300">{row.role}</td>
                  <td className="py-2 px-2 text-right font-mono tabular-nums">{row.availabilityPct}%</td>
                  <td className="py-2 px-2 text-right font-mono font-semibold tabular-nums">
                    {row.readinessPct}%
                  </td>
                  {row.cells.map((cell) => {
                    const heatClass =
                      cell.severity === 'critical'
                        ? 'bg-rose-100 text-rose-900 dark:bg-rose-950/60 dark:text-rose-200'
                        : cell.severity === 'moderate'
                          ? 'bg-amber-100 text-amber-900 dark:bg-amber-950/50 dark:text-amber-200'
                          : 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200';
                    return (
                      <td key={cell.skillKey} className="p-1.5 text-center">
                        <div className={`rounded px-2 py-1 font-mono text-[11px] font-medium tabular-nums ${heatClass}`}>
                          {cell.current.toFixed(1)} / {cell.target.toFixed(1)}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>

      {/* Editable Employee Table + Add Employee */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <SectionCard
          title="Editable Anonymised Workforce Roster"
          subtitle="Modify availability % or skill scores (1–5) directly; Heatmap and Reskilling recommendations update immediately."
          className="lg:col-span-9"
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="py-2 pr-2 font-semibold">ID</th>
                  <th className="py-2 px-2 font-semibold">Role</th>
                  <th className="py-2 px-2 text-right font-semibold">Avail %</th>
                  <th className="py-2 px-1 text-center font-semibold">GenAI</th>
                  <th className="py-2 px-1 text-center font-semibold">Cloud</th>
                  <th className="py-2 px-1 text-center font-semibold">Data</th>
                  <th className="py-2 px-1 text-center font-semibold">QA</th>
                  <th className="py-2 px-1 text-center font-semibold">Deliv.</th>
                  <th className="py-2 px-2 font-semibold">Origin</th>
                  <th className="py-2 pl-2 text-right font-semibold">Remove</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {employees.map((emp) => (
                  <tr key={emp.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-2 pr-2 font-mono font-semibold text-[#0B192C] dark:text-white whitespace-nowrap">
                      {emp.anonymisedId}
                    </td>
                    <td className="py-2 px-2">
                      <input
                        aria-label={`Role for ${emp.anonymisedId}`}
                        type="text"
                        value={emp.role}
                        onChange={(e) => updateEmployee(emp.id, { role: e.target.value })}
                        className="w-36 rounded border border-slate-300 bg-white px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      />
                    </td>
                    <td className="py-2 px-2 text-right">
                      <input
                        aria-label={`Availability percentage for ${emp.anonymisedId}`}
                        type="number"
                        min={0}
                        max={100}
                        value={emp.availabilityPct}
                        onChange={(e) =>
                          updateEmployee(emp.id, {
                            availabilityPct: Math.min(100, Math.max(0, Number(e.target.value) || 0)),
                          })
                        }
                        className="w-14 rounded border border-slate-300 bg-white px-1.5 py-1 text-right font-mono tabular-nums dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      />
                    </td>
                    {SKILL_KEY_META.map((meta) => (
                      <td key={meta.key} className="py-2 px-1 text-center">
                        <input
                          aria-label={`${meta.shortLabel} score for ${emp.anonymisedId}`}
                          type="number"
                          min={1}
                          max={5}
                          step={0.1}
                          value={emp.skills[meta.key]}
                          onChange={(e) =>
                            handleSkillCellChange(emp, meta.key, Number(e.target.value))
                          }
                          className="w-12 rounded border border-slate-300 bg-white px-1 py-1 text-center font-mono tabular-nums dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                        />
                      </td>
                    ))}
                    <td className="py-2 px-2 text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {emp.origin}
                    </td>
                    <td className="py-2 pl-2 text-right">
                      <button
                        type="button"
                        onClick={() => deleteEmployee(emp.id)}
                        aria-label={`Delete ${emp.anonymisedId}`}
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

        <SectionCard
          title="Add Anonymised Profile"
          subtitle="No personal names or emails permitted."
          className="lg:col-span-3"
        >
          <form onSubmit={handleAddEmployee} className="space-y-3 text-xs">
            <div>
              <label htmlFor="new-emp-id" className="block font-medium text-slate-700 dark:text-slate-300">
                Anonymised ID
              </label>
              <input
                id="new-emp-id"
                type="text"
                value={newEmpId}
                onChange={(e) => setNewEmpId(e.target.value)}
                placeholder="e.g., EMP-109"
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label htmlFor="new-emp-role" className="block font-medium text-slate-700 dark:text-slate-300">
                Role
              </label>
              <input
                id="new-emp-role"
                type="text"
                value={newRole}
                onChange={(e) => setNewRole(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label htmlFor="new-emp-practice" className="block font-medium text-slate-700 dark:text-slate-300">
                Practice
              </label>
              <select
                id="new-emp-practice"
                value={newPractice}
                onChange={(e) => setNewPractice(e.target.value as EmployeeRecord['practice'])}
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              >
                <option value="Engineering">Engineering</option>
                <option value="DevOps / SRE">DevOps / SRE</option>
                <option value="Data & Analytics">Data & Analytics</option>
                <option value="Quality Assurance">Quality Assurance</option>
                <option value="Delivery Leadership">Delivery Leadership</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="new-emp-avail" className="block font-medium text-slate-700 dark:text-slate-300">
                  Avail. (%)
                </label>
                <input
                  id="new-emp-avail"
                  type="number"
                  min={0}
                  max={100}
                  value={newAvailability}
                  onChange={(e) => setNewAvailability(Number(e.target.value))}
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 font-mono text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label htmlFor="new-emp-genai" className="block font-medium text-slate-700 dark:text-slate-300">
                  GenAI (1–5)
                </label>
                <input
                  id="new-emp-genai"
                  type="number"
                  min={1}
                  max={5}
                  step={0.1}
                  value={newGenaiScore}
                  onChange={(e) => setNewGenaiScore(Number(e.target.value))}
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 font-mono text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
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
              className="inline-flex w-full items-center justify-center gap-1 rounded-md bg-[#0B192C] px-3 py-2 text-xs font-semibold text-white hover:bg-[#13294B] dark:bg-[#00A8E8] dark:text-[#09111E]"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add Anonymised Record</span>
            </button>
          </form>
        </SectionCard>
      </div>
    </div>
  );
};
