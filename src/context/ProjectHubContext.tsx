import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_PROJECT_CONFIG,
  EVIDENCE_RECORDS,
  INITIAL_APPROVAL_GATES,
  INITIAL_EVALUATION_METRICS,
  INITIAL_RESKILLING_COHORTS,
  INITIAL_RISKS,
  SERVICE_LINES,
  SKILL_DOMAINS,
  SYNTHETIC_EMPLOYEES,
  TEAM_TASKS,
} from '../data/epamBaselineData';
import type {
  EmployeeRecord,
  EvaluationMetric,
  HumanApprovalGate,
  PersonalisedRecommendation,
  ProjectConfiguration,
  ReskillingCohort,
  RiskItem,
  ServiceLine,
  SkillDomain,
  TeamTaskItem,
} from '../types/hub';
import type { FullHubReportPayload } from '../utils/governanceAndReportModel';
import { analyzeClientBrief, type RequirementAnalysisResult } from '../utils/analyserEngine';
import {
  SYNTHETIC_CFO_TEST_CASE,
  calculateCfoProjectEconomics,
  type CfoProjectInputs,
  type CfoProjectMetrics,
} from '../utils/cfoFinancialModel';
import {
  buildSkillGapHeatmap,
  computeDomainReadinessFromEmployees,
  derivePortfolioAllocation,
  generatePersonalisedRecommendations,
  type ComputedWorkforceReadiness,
  type HeatmapRow,
} from '../utils/projectHubModel';
import { calculateReskillingPlan, type ReskillingSummary } from '../utils/reskillingModel';

const STORAGE_KEY = 'epam_fiib_hub_shared_state_v2';

export interface EvaluationLogEntry {
  id: string;
  reviewer: string;
  avgScore: number;
  note: string;
  date: string;
}

const INITIAL_EVALUATION_LOGS: EvaluationLogEntry[] = [
  {
    id: 'rev-1',
    reviewer: 'Learning Team 1 Internal Check',
    avgScore: 4.35,
    note: 'Validated FY2023–FY2025 10-K figures (E03), E01–E02 mentor correspondence, and rules-based brief analyser flow.',
    date: 'WIP 2 Review',
  },
];

interface PersistedState {
  activeProject: ProjectConfiguration;
  savedProjects: ProjectConfiguration[];
  serviceLines: ServiceLine[];
  employees: EmployeeRecord[];
  reskillingCohorts: ReskillingCohort[];
  cfoInputs: CfoProjectInputs;
  riskItems: RiskItem[];
  approvalGates: HumanApprovalGate[];
  evaluationMetrics: EvaluationMetric[];
  evaluationLogs: EvaluationLogEntry[];
  teamTasks: TeamTaskItem[];
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (
        parsed.activeProject &&
        Array.isArray(parsed.serviceLines) &&
        Array.isArray(parsed.employees) &&
        Array.isArray(parsed.reskillingCohorts)
      ) {
        return {
          activeProject: parsed.activeProject,
          savedProjects: Array.isArray(parsed.savedProjects) ? parsed.savedProjects : [parsed.activeProject],
          serviceLines: parsed.serviceLines,
          employees: parsed.employees,
          reskillingCohorts: parsed.reskillingCohorts,
          cfoInputs: parsed.cfoInputs ?? SYNTHETIC_CFO_TEST_CASE,
          riskItems: Array.isArray(parsed.riskItems) ? parsed.riskItems : INITIAL_RISKS,
          approvalGates: Array.isArray(parsed.approvalGates) ? parsed.approvalGates : INITIAL_APPROVAL_GATES,
          evaluationMetrics: Array.isArray(parsed.evaluationMetrics)
            ? parsed.evaluationMetrics
            : INITIAL_EVALUATION_METRICS,
          evaluationLogs: Array.isArray(parsed.evaluationLogs)
            ? parsed.evaluationLogs
            : INITIAL_EVALUATION_LOGS,
          teamTasks: Array.isArray(parsed.teamTasks) ? parsed.teamTasks : TEAM_TASKS,
        };
      }
    }
  } catch {
    // Fallback cleanly to baseline synthetic dataset
  }

  return {
    activeProject: DEFAULT_PROJECT_CONFIG,
    savedProjects: [DEFAULT_PROJECT_CONFIG],
    serviceLines: SERVICE_LINES,
    employees: SYNTHETIC_EMPLOYEES,
    reskillingCohorts: INITIAL_RESKILLING_COHORTS,
    cfoInputs: SYNTHETIC_CFO_TEST_CASE,
    riskItems: INITIAL_RISKS,
    approvalGates: INITIAL_APPROVAL_GATES,
    evaluationMetrics: INITIAL_EVALUATION_METRICS,
    evaluationLogs: INITIAL_EVALUATION_LOGS,
    teamTasks: TEAM_TASKS,
  };
}

interface ProjectHubContextValue {
  activeProject: ProjectConfiguration;
  savedProjects: ProjectConfiguration[];
  updateActiveProject: (partial: Partial<ProjectConfiguration>) => void;
  saveCurrentProject: (customName?: string, projectOverride?: ProjectConfiguration) => void;
  loadSavedProject: (projectId: string) => void;
  deleteSavedProject: (projectId: string) => void;
  analysisResult: RequirementAnalysisResult;

  serviceLines: ServiceLine[];
  portfolioAllocation: Array<
    ServiceLine & { projectRecommendedSharePct: number; allocatedBudgetM: number }
  >;
  updateServiceLine: (id: string, patch: Partial<ServiceLine>) => void;
  applyAnalyserMixToPortfolio: (projectOverride?: ProjectConfiguration) => void;

  employees: EmployeeRecord[];
  addEmployee: (emp: EmployeeRecord) => void;
  updateEmployee: (id: string, patch: Partial<EmployeeRecord>) => void;
  deleteEmployee: (id: string) => void;
  replaceEmployeesFromUpload: (uploaded: EmployeeRecord[]) => void;
  loadSyntheticEmployeesSample: () => void;

  computedReadiness: ComputedWorkforceReadiness;
  computedDomains: SkillDomain[];
  heatmapRows: HeatmapRow[];
  personalisedRecommendations: PersonalisedRecommendation[];

  reskillingCohorts: ReskillingCohort[];
  reskillingSummary: ReskillingSummary;
  addReskillingCohort: (cohort: ReskillingCohort) => void;
  updateReskillingCohort: (id: string, patch: Partial<ReskillingCohort>) => void;
  deleteReskillingCohort: (id: string) => void;

  cfoInputs: CfoProjectInputs;
  setCfoInputs: React.Dispatch<React.SetStateAction<CfoProjectInputs>>;
  cfoMetrics: CfoProjectMetrics;

  riskItems: RiskItem[];
  updateRiskItem: (id: string, patch: Partial<RiskItem>) => void;
  resetRisks: () => void;

  approvalGates: HumanApprovalGate[];
  updateApprovalGate: (id: string, patch: Partial<HumanApprovalGate>) => void;
  resetApprovalGates: () => void;

  evaluationMetrics: EvaluationMetric[];
  evaluationLogs: EvaluationLogEntry[];
  updateEvaluationRating: (id: string, rating: number) => void;
  addEvaluationLog: (entry: EvaluationLogEntry) => void;
  resetEvaluations: () => void;

  teamTasks: TeamTaskItem[];
  updateTeamTask: (sno: number, patch: Partial<TeamTaskItem>) => void;
  addTeamTask: (task: Omit<TeamTaskItem, 'sno'>) => void;
  resetTeamTasks: () => void;

  buildReportPayload: () => FullHubReportPayload;

  resetAllToBaseline: () => void;
}

const ProjectHubContext = createContext<ProjectHubContextValue | null>(null);

export const ProjectHubProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [initial] = useState<PersistedState>(() => loadInitialState());
  const [activeProject, setActiveProject] = useState<ProjectConfiguration>(initial.activeProject);
  const [savedProjects, setSavedProjects] = useState<ProjectConfiguration[]>(initial.savedProjects);
  const [serviceLines, setServiceLines] = useState<ServiceLine[]>(initial.serviceLines);
  const [employees, setEmployees] = useState<EmployeeRecord[]>(initial.employees);
  const [reskillingCohorts, setReskillingCohorts] = useState<ReskillingCohort[]>(
    initial.reskillingCohorts
  );
  const [cfoInputs, setCfoInputs] = useState<CfoProjectInputs>(initial.cfoInputs);
  const [riskItems, setRiskItems] = useState<RiskItem[]>(initial.riskItems);
  const [approvalGates, setApprovalGates] = useState<HumanApprovalGate[]>(initial.approvalGates);
  const [evaluationMetrics, setEvaluationMetrics] = useState<EvaluationMetric[]>(
    initial.evaluationMetrics
  );
  const [evaluationLogs, setEvaluationLogs] = useState<EvaluationLogEntry[]>(initial.evaluationLogs);
  const [teamTasks, setTeamTasks] = useState<TeamTaskItem[]>(initial.teamTasks);

  useEffect(() => {
    try {
      const payload: PersistedState = {
        activeProject,
        savedProjects,
        serviceLines,
        employees,
        reskillingCohorts,
        cfoInputs,
        riskItems,
        approvalGates,
        evaluationMetrics,
        evaluationLogs,
        teamTasks,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [
    activeProject,
    savedProjects,
    serviceLines,
    employees,
    reskillingCohorts,
    cfoInputs,
    riskItems,
    approvalGates,
    evaluationMetrics,
    evaluationLogs,
    teamTasks,
  ]);

  const updateActiveProject = (partial: Partial<ProjectConfiguration>) => {
    setActiveProject((prev) => ({ ...prev, ...partial }));
  };

  const saveCurrentProject = (customName?: string, projectOverride?: ProjectConfiguration) => {
    const base = projectOverride && 'briefText' in projectOverride ? projectOverride : activeProject;
    const timestamp = new Date().toLocaleString([], {
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
    const projectToSave: ProjectConfiguration = {
      ...base,
      name: (customName ?? base.name).trim() || 'Untitled Project Scenario',
      savedAt: timestamp,
    };

    setActiveProject(projectToSave);
    setSavedProjects((prev) => {
      const exists = prev.some((p) => p.id === projectToSave.id);
      if (exists) {
        return prev.map((p) => (p.id === projectToSave.id ? projectToSave : p));
      }
      return [projectToSave, ...prev];
    });
  };

  const loadSavedProject = (projectId: string) => {
    const found = savedProjects.find((p) => p.id === projectId);
    if (found) {
      setActiveProject(found);
    }
  };

  const deleteSavedProject = (projectId: string) => {
    setSavedProjects((prev) => prev.filter((p) => p.id !== projectId));
  };

  const analysisResult = useMemo(
    () =>
      analyzeClientBrief({
        clientSector: activeProject.clientSector,
        briefText: activeProject.briefText,
        budgetM: activeProject.budgetM,
        targetTimelineMonths: activeProject.targetTimelineMonths,
        pricingExpectation: activeProject.pricingExpectation,
        aiRequirementLevel: activeProject.aiRequirementLevel,
        requiredTechnicalSkills: activeProject.requiredTechnicalSkills,
      }),
    [activeProject]
  );

  const portfolioAllocation = useMemo(
    () => derivePortfolioAllocation(serviceLines, activeProject, analysisResult),
    [serviceLines, activeProject, analysisResult]
  );

  const updateServiceLine = (id: string, patch: Partial<ServiceLine>) => {
    setServiceLines((prev) => prev.map((line) => (line.id === id ? { ...line, ...patch } : line)));
  };

  const applyAnalyserMixToPortfolio = (projectOverride?: ProjectConfiguration) => {
    const targetProject =
      projectOverride && 'briefText' in projectOverride ? projectOverride : activeProject;
    const targetAnalysis =
      targetProject === activeProject
        ? analysisResult
        : analyzeClientBrief({
            clientSector: targetProject.clientSector,
            briefText: targetProject.briefText,
            budgetM: targetProject.budgetM,
            targetTimelineMonths: targetProject.targetTimelineMonths,
            pricingExpectation: targetProject.pricingExpectation,
            aiRequirementLevel: targetProject.aiRequirementLevel,
            requiredTechnicalSkills: targetProject.requiredTechnicalSkills,
          });
    setServiceLines((prev) => {
      const nextAlloc = derivePortfolioAllocation(prev, targetProject, targetAnalysis);
      return prev.map((line) => {
        const matched = nextAlloc.find((a) => a.id === line.id);
        return matched ? { ...line, targetSharePct: matched.projectRecommendedSharePct } : line;
      });
    });
  };

  const addEmployee = (emp: EmployeeRecord) => {
    setEmployees((prev) => [emp, ...prev]);
  };

  const updateEmployee = (id: string, patch: Partial<EmployeeRecord>) => {
    setEmployees((prev) => prev.map((e) => (e.id === id ? { ...e, ...patch } : e)));
  };

  const deleteEmployee = (id: string) => {
    setEmployees((prev) => prev.filter((e) => e.id !== id));
  };

  const replaceEmployeesFromUpload = (uploaded: EmployeeRecord[]) => {
    setEmployees(uploaded);
  };

  const loadSyntheticEmployeesSample = () => {
    setEmployees(SYNTHETIC_EMPLOYEES);
  };

  const computedReadiness = useMemo(
    () => computeDomainReadinessFromEmployees(employees, SKILL_DOMAINS, activeProject),
    [employees, activeProject]
  );

  const heatmapRows = useMemo(
    () => buildSkillGapHeatmap(employees, activeProject),
    [employees, activeProject]
  );

  const personalisedRecommendations = useMemo(
    () => generatePersonalisedRecommendations(employees, activeProject),
    [employees, activeProject]
  );

  const reskillingSummary = useMemo(
    () => calculateReskillingPlan(reskillingCohorts),
    [reskillingCohorts]
  );

  const addReskillingCohort = (cohort: ReskillingCohort) => {
    setReskillingCohorts((prev) => [cohort, ...prev]);
  };

  const updateReskillingCohort = (id: string, patch: Partial<ReskillingCohort>) => {
    setReskillingCohorts((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  };

  const deleteReskillingCohort = (id: string) => {
    setReskillingCohorts((prev) => prev.filter((c) => c.id !== id));
  };

  const cfoMetrics = useMemo(() => calculateCfoProjectEconomics(cfoInputs), [cfoInputs]);

  const updateRiskItem = (id: string, patch: Partial<RiskItem>) => {
    setRiskItems((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  };

  const resetRisks = () => setRiskItems(INITIAL_RISKS);

  const updateApprovalGate = (id: string, patch: Partial<HumanApprovalGate>) => {
    setApprovalGates((prev) => prev.map((g) => (g.id === id ? { ...g, ...patch } : g)));
  };

  const resetApprovalGates = () => setApprovalGates(INITIAL_APPROVAL_GATES);

  const updateEvaluationRating = (id: string, rating: number) => {
    setEvaluationMetrics((prev) =>
      prev.map((m) => (m.id === id ? { ...m, currentRating: rating } : m))
    );
  };

  const addEvaluationLog = (entry: EvaluationLogEntry) => {
    setEvaluationLogs((prev) => [entry, ...prev]);
  };

  const resetEvaluations = () => {
    setEvaluationMetrics(INITIAL_EVALUATION_METRICS);
    setEvaluationLogs(INITIAL_EVALUATION_LOGS);
  };

  const updateTeamTask = (sno: number, patch: Partial<TeamTaskItem>) => {
    setTeamTasks((prev) => prev.map((t) => (t.sno === sno ? { ...t, ...patch } : t)));
  };

  const addTeamTask = (task: Omit<TeamTaskItem, 'sno'>) => {
    setTeamTasks((prev) => {
      const nextSno = prev.reduce((max, t) => Math.max(max, t.sno), 0) + 1;
      return [...prev, { ...task, sno: nextSno }];
    });
  };

  const resetTeamTasks = () => setTeamTasks(TEAM_TASKS);

  const buildReportPayload = (): FullHubReportPayload => ({
    generatedAtIso: new Date().toISOString(),
    activeProject,
    analysisResult,
    portfolioAllocation,
    computedReadiness,
    personalisedRecommendations,
    reskillingSummary,
    cfoInputs,
    cfoMetrics,
    riskItems,
    approvalGates,
    evaluationMetrics,
    teamTasks,
    evidenceRecords: EVIDENCE_RECORDS,
  });

  const resetAllToBaseline = () => {
    setActiveProject(DEFAULT_PROJECT_CONFIG);
    setSavedProjects([DEFAULT_PROJECT_CONFIG]);
    setServiceLines(SERVICE_LINES);
    setEmployees(SYNTHETIC_EMPLOYEES);
    setReskillingCohorts(INITIAL_RESKILLING_COHORTS);
    setCfoInputs(SYNTHETIC_CFO_TEST_CASE);
    setRiskItems(INITIAL_RISKS);
    setApprovalGates(INITIAL_APPROVAL_GATES);
    setEvaluationMetrics(INITIAL_EVALUATION_METRICS);
    setEvaluationLogs(INITIAL_EVALUATION_LOGS);
    setTeamTasks(TEAM_TASKS);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  };

  return (
    <ProjectHubContext.Provider
      value={{
        activeProject,
        savedProjects,
        updateActiveProject,
        saveCurrentProject,
        loadSavedProject,
        deleteSavedProject,
        analysisResult,
        serviceLines,
        portfolioAllocation,
        updateServiceLine,
        applyAnalyserMixToPortfolio,
        employees,
        addEmployee,
        updateEmployee,
        deleteEmployee,
        replaceEmployeesFromUpload,
        loadSyntheticEmployeesSample,
        computedReadiness,
        computedDomains: computedReadiness.updatedDomains,
        heatmapRows,
        personalisedRecommendations,
        reskillingCohorts,
        reskillingSummary,
        addReskillingCohort,
        updateReskillingCohort,
        deleteReskillingCohort,
        cfoInputs,
        setCfoInputs,
        cfoMetrics,
        riskItems,
        updateRiskItem,
        resetRisks,
        approvalGates,
        updateApprovalGate,
        resetApprovalGates,
        evaluationMetrics,
        evaluationLogs,
        updateEvaluationRating,
        addEvaluationLog,
        resetEvaluations,
        teamTasks,
        updateTeamTask,
        addTeamTask,
        resetTeamTasks,
        buildReportPayload,
        resetAllToBaseline,
      }}
    >
      {children}
    </ProjectHubContext.Provider>
  );
};

export function useProjectHub(): ProjectHubContextValue {
  const ctx = useContext(ProjectHubContext);
  if (!ctx) {
    throw new Error('useProjectHub must be used inside ProjectHubProvider');
  }
  return ctx;
}
