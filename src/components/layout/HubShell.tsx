import React from 'react';
import {
  Activity,
  BarChart3,
  Bot,
  Briefcase,
  Calculator,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Download,
  FileSearch,
  FileText,
  FolderCheck,
  GitBranch,
  GraduationCap,
  Info,
  LayoutDashboard,
  Menu,
  Moon,
  Play,
  RotateCcw,
  Save,
  ShieldCheck,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { useProjectHub } from '../../context/ProjectHubContext';
import type { NavItem, PageId } from '../../types/hub';
import { downloadProjectCsvReport, downloadProjectPdfReport } from '../../utils/reportExporter';

interface HubShellProps {
  navItems: NavItem[];
  activePage: PageId;
  onSelectPage: (page: PageId) => void;
  sidebarCollapsed: boolean;
  onToggleSidebar: () => void;
  mobileMenuOpen: boolean;
  onSetMobileMenuOpen: (open: boolean) => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  liveDemoOpen: boolean;
  onToggleLiveDemo: () => void;
  liveDemoBanner?: React.ReactNode;
  children: React.ReactNode;
}

const PAGE_ICONS: Record<PageId, React.ComponentType<{ className?: string }>> = {
  'executive-dashboard': LayoutDashboard,
  'client-requirement-analyser': FileSearch,
  'service-portfolio-intelligence': Briefcase,
  'workforce-skill-gap-analysis': Users,
  'reskilling-planner': GraduationCap,
  'ai-delivery-optimisation': Cpu,
  'financial-profitability-simulator': Calculator,
  'risk-governance-centre': ShieldCheck,
  'ai-strategic-advisor': Bot,
  'business-process-analysis': GitBranch,
  'performance-evaluation': Activity,
  'evidence-centre': FolderCheck,
  'project-information': Info,
};

const SECTIONS: NavItem['section'][] = [
  'Executive & Strategy',
  'Workforce & Delivery',
  'Governance & Prototype',
];

export const HubShell: React.FC<HubShellProps> = ({
  navItems,
  activePage,
  onSelectPage,
  sidebarCollapsed,
  onToggleSidebar,
  mobileMenuOpen,
  onSetMobileMenuOpen,
  darkMode,
  onToggleDarkMode,
  liveDemoOpen,
  onToggleLiveDemo,
  liveDemoBanner,
  children,
}) => {
  const {
    activeProject,
    savedProjects,
    saveCurrentProject,
    loadSavedProject,
    resetAllToBaseline,
    computedReadiness,
    buildReportPayload,
  } = useProjectHub();

  const activeItem = navItems.find((item) => item.id === activePage) ?? navItems[0];

  const handleNavClick = (id: PageId) => {
    onSelectPage(id);
    onSetMobileMenuOpen(false);
  };

  const renderSidebarNav = (isMobile: boolean) => (
    <nav aria-label="Primary navigation" className="flex-1 overflow-y-auto px-2.5 py-4 space-y-5">
      {SECTIONS.map((section) => {
        const items = navItems.filter((item) => item.section === section);
        return (
          <div key={section}>
            {(!sidebarCollapsed || isMobile) && (
              <div className="px-2.5 pb-1.5 text-[11px] font-semibold tracking-wide text-slate-400">
                {section}
              </div>
            )}
            <ul className="space-y-0.5">
              {items.map((item) => {
                const Icon = PAGE_ICONS[item.id];
                const isActive = item.id === activePage;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => handleNavClick(item.id)}
                      title={sidebarCollapsed && !isMobile ? item.label : undefined}
                      aria-current={isActive ? 'page' : undefined}
                      className={`group flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-[13px] font-medium transition-colors whitespace-nowrap ${
                        isActive
                          ? 'bg-[#00A8E8]/15 text-[#38BDF8]'
                          : 'text-slate-300 hover:bg-white/5 hover:text-white'
                      }`}
                    >
                      <Icon
                        className={`h-4 w-4 shrink-0 ${
                          isActive ? 'text-[#00A8E8]' : 'text-slate-400 group-hover:text-slate-200'
                        }`}
                        aria-hidden="true"
                      />
                      {(!sidebarCollapsed || isMobile) && (
                        <span className="truncate">{item.label}</span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-[#F4F6F9] text-[#0B192C] dark:bg-[#09111E] dark:text-slate-100 flex">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden lg:flex lg:flex-col lg:sticky lg:top-0 lg:h-screen shrink-0 bg-[#0B192C] text-white border-r border-slate-800 transition-all duration-200 ${
          sidebarCollapsed ? 'w-16' : 'w-64'
        }`}
      >
        <div className="flex h-14 items-center justify-between border-b border-slate-800 px-3.5">
          {!sidebarCollapsed ? (
            <button
              type="button"
              onClick={() => onSelectPage('executive-dashboard')}
              className="flex items-center gap-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A8E8] rounded"
            >
              <BarChart3 className="h-5 w-5 text-[#00A8E8] shrink-0" aria-hidden="true" />
              <span className="font-display text-sm font-bold tracking-tight text-white whitespace-nowrap">
                EPAM Decision Hub
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onSelectPage('executive-dashboard')}
              aria-label="EPAM Decision Hub home"
              className="mx-auto flex items-center justify-center rounded p-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A8E8]"
            >
              <BarChart3 className="h-5 w-5 text-[#00A8E8]" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            onClick={onToggleSidebar}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden lg:inline-flex h-7 w-7 items-center justify-center rounded text-slate-400 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A8E8]"
          >
            {sidebarCollapsed ? (
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>

        {renderSidebarNav(false)}

        {!sidebarCollapsed && (
          <div className="border-t border-slate-800 px-4 py-3 text-[11px] leading-snug text-slate-400">
            <div className="font-medium text-slate-200">FIIB Academic Prototype</div>
            <div className="mt-0.5">Learning Team 1 · Independent Study</div>
          </div>
        )}
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => onSetMobileMenuOpen(false)}
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-[#0B192C] text-white shadow-xl">
            <div className="flex h-14 items-center justify-between border-b border-slate-800 px-4">
              <div className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-[#00A8E8]" aria-hidden="true" />
                <span className="font-display text-sm font-bold text-white whitespace-nowrap">
                  EPAM Decision Hub
                </span>
              </div>
              <button
                type="button"
                onClick={() => onSetMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="inline-flex h-9 w-9 items-center justify-center rounded text-slate-300 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            {renderSidebarNav(true)}
            <div className="border-t border-slate-800 px-4 py-3 text-[11px] text-slate-400">
              Independent FIIB Academic Prototype · Not an Official EPAM Application
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 dark:border-slate-800 dark:bg-[#0F1B2D] lg:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => onSetMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-slate-200 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 lg:hidden"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>
            <div className="flex min-w-0 items-center gap-2 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap overflow-hidden">
              <span className="hidden sm:inline font-medium text-[#0B192C] dark:text-slate-200">
                EPAM AI Transformation Hub
              </span>
              <span className="hidden sm:inline" aria-hidden="true">/</span>
              <span className="hidden md:inline">{activeItem.section}</span>
              <span className="hidden md:inline" aria-hidden="true">/</span>
              <span className="truncate font-semibold text-[#0077B6] dark:text-[#38BDF8]">
                {activeItem.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onToggleDarkMode}
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex h-9 items-center gap-2 rounded-md border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
            >
              {darkMode ? (
                <>
                  <Sun className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                  <span className="hidden sm:inline">Light Mode</span>
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5 text-slate-600" aria-hidden="true" />
                  <span className="hidden sm:inline">Dark Mode</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => onSelectPage('financial-profitability-simulator')}
              className="inline-flex h-9 items-center rounded-md bg-[#0B192C] px-3 sm:px-3.5 text-xs font-medium text-white transition-colors hover:bg-[#13294B] dark:bg-[#00A8E8] dark:text-[#09111E] dark:hover:bg-[#38BDF8] whitespace-nowrap shrink-0"
            >
              <span className="sm:hidden">Simulator</span>
              <span className="hidden sm:inline">Run Margin Simulator</span>
            </button>
          </div>
        </header>

        {/* Academic Prototype Disclosure Strip */}
        <div className="border-b border-slate-200 bg-slate-100/80 px-4 py-2 text-xs text-slate-700 dark:border-slate-800 dark:bg-[#0B1525] dark:text-slate-300 lg:px-6">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
            <span>
              <strong className="font-semibold text-[#0B192C] dark:text-white">
                Independent FIIB Academic Prototype
              </strong>{' '}
              — Not an official EPAM Systems application · Public SEC Form 10-K (E03) & WIP 1–2 study models.
            </span>
            <button
              type="button"
              onClick={() => onSelectPage('evidence-centre')}
              className="font-medium text-[#0077B6] hover:underline dark:text-[#38BDF8] whitespace-nowrap shrink-0"
            >
              View Evidence & Disclosures
            </button>
          </div>
        </div>

        {/* Shared Project Context & Persistence Toolbar */}
        <div className="border-b border-slate-200 bg-white/90 px-4 py-2.5 text-xs dark:border-slate-800 dark:bg-[#0D1727] lg:px-6">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-600 dark:text-slate-300">
              <span className="font-semibold text-[#0B192C] dark:text-white">
                Active Model: {activeProject.name}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                Budget ${activeProject.budgetM.toFixed(1)}M
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {activeProject.targetTimelineMonths} mo
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Readiness{' '}
                <strong className="font-mono tabular-nums text-[#0077B6] dark:text-[#38BDF8]">
                  {computedReadiness.overallReadinessScorePct}%
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-[11px] text-violet-700 dark:text-violet-300">
                Synthetic / Modeled Scenario
              </span>
            </div>

            <div className="flex min-w-0 w-full xl:w-auto flex-wrap items-center gap-2">
              <label htmlFor="saved-project-select" className="sr-only">
                Load saved project scenario
              </label>
              <select
                id="saved-project-select"
                value={activeProject.id}
                onChange={(e) => loadSavedProject(e.target.value)}
                className="h-8 w-full sm:w-auto max-w-full sm:max-w-[200px] rounded border border-slate-200 bg-slate-50 px-2 text-xs text-[#0B192C] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                {savedProjects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={onToggleLiveDemo}
                className={`inline-flex h-8 items-center gap-1.5 rounded px-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  liveDemoOpen
                    ? 'bg-[#00A8E8] text-[#09111E]'
                    : 'bg-[#0B192C] text-white hover:bg-[#13294B] dark:bg-[#00A8E8] dark:text-[#09111E] dark:hover:bg-[#38BDF8]'
                }`}
              >
                <Play className="h-3 w-3" aria-hidden="true" />
                <span>{liveDemoOpen ? 'Demo Active' : 'Live Demo Mode'}</span>
              </button>

              <button
                type="button"
                onClick={() => downloadProjectPdfReport(buildReportPayload())}
                className="inline-flex h-8 items-center gap-1 rounded border border-slate-200 bg-white px-2.5 text-xs font-medium text-[#0B192C] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap"
              >
                <FileText className="h-3.5 w-3.5 text-[#00A8E8]" aria-hidden="true" />
                <span>PDF Report</span>
              </button>

              <button
                type="button"
                onClick={() => downloadProjectCsvReport(buildReportPayload())}
                className="inline-flex h-8 items-center gap-1 rounded border border-slate-200 bg-white px-2.5 text-xs font-medium text-[#0B192C] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5 text-[#00A8E8]" aria-hidden="true" />
                <span>CSV Report</span>
              </button>

              <button
                type="button"
                onClick={() => saveCurrentProject()}
                className="inline-flex h-8 items-center gap-1.5 rounded border border-slate-200 bg-white px-2.5 text-xs font-medium text-[#0B192C] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap"
              >
                <Save className="h-3.5 w-3.5 text-[#00A8E8]" aria-hidden="true" />
                <span>Save Project</span>
              </button>

              <button
                type="button"
                onClick={resetAllToBaseline}
                className="inline-flex h-8 items-center gap-1.5 rounded border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset All</span>
              </button>
            </div>
          </div>
        </div>

        {liveDemoBanner}

        {/* Viewport Content */}
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 pt-6 pb-20 lg:px-6">{children}</main>
      </div>
    </div>
  );
};
