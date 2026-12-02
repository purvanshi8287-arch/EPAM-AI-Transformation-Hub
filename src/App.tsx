import { useEffect, useState } from 'react';
import { FloatingAdvisorWidget } from './components/advisor/FloatingAdvisorWidget';
import { DEMO_STAGES, LiveDemoOverlay } from './components/demo/LiveDemoOverlay';
import { HubShell } from './components/layout/HubShell';
import { AdvisorProvider } from './context/AdvisorContext';
import { ProjectHubProvider } from './context/ProjectHubContext';
import { NAV_ITEMS } from './data/epamBaselineData';
import { AiDeliveryOptimisation } from './pages/AiDeliveryOptimisation';
import { AiStrategicAdvisor } from './pages/AiStrategicAdvisor';
import { BusinessProcessAnalysis } from './pages/BusinessProcessAnalysis';
import { ClientRequirementAnalyser } from './pages/ClientRequirementAnalyser';
import { EvidenceCentre } from './pages/EvidenceCentre';
import { ExecutiveDashboard } from './pages/ExecutiveDashboard';
import { FinancialProfitabilitySimulator } from './pages/FinancialProfitabilitySimulator';
import { PerformanceEvaluation } from './pages/PerformanceEvaluation';
import { ProjectInformation } from './pages/ProjectInformation';
import { ReskillingPlanner } from './pages/ReskillingPlanner';
import { RiskGovernanceCentre } from './pages/RiskGovernanceCentre';
import { ServicePortfolioIntelligence } from './pages/ServicePortfolioIntelligence';
import { WorkforceSkillGapAnalysis } from './pages/WorkforceSkillGapAnalysis';
import type { PageId } from './types/hub';

export default function App() {
  const [activePage, setActivePage] = useState<PageId>('executive-dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [liveDemoOpen, setLiveDemoOpen] = useState(false);
  const [liveDemoStep, setLiveDemoStep] = useState(0);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [darkMode]);

  const handleToggleLiveDemo = () => {
    setLiveDemoOpen((prev) => {
      const next = !prev;
      if (next) {
        setLiveDemoStep(0);
        setActivePage(DEMO_STAGES[0].pageId);
      }
      return next;
    });
  };

  const renderPage = () => {
    switch (activePage) {
      case 'executive-dashboard':
        return <ExecutiveDashboard onNavigate={setActivePage} darkMode={darkMode} />;
      case 'client-requirement-analyser':
        return <ClientRequirementAnalyser darkMode={darkMode} />;
      case 'service-portfolio-intelligence':
        return <ServicePortfolioIntelligence darkMode={darkMode} />;
      case 'workforce-skill-gap-analysis':
        return <WorkforceSkillGapAnalysis darkMode={darkMode} />;
      case 'reskilling-planner':
        return <ReskillingPlanner darkMode={darkMode} />;
      case 'ai-delivery-optimisation':
        return <AiDeliveryOptimisation darkMode={darkMode} />;
      case 'financial-profitability-simulator':
        return <FinancialProfitabilitySimulator darkMode={darkMode} />;
      case 'risk-governance-centre':
        return <RiskGovernanceCentre />;
      case 'ai-strategic-advisor':
        return <AiStrategicAdvisor />;
      case 'business-process-analysis':
        return <BusinessProcessAnalysis darkMode={darkMode} onNavigate={setActivePage} />;
      case 'performance-evaluation':
        return <PerformanceEvaluation darkMode={darkMode} />;
      case 'evidence-centre':
        return <EvidenceCentre />;
      case 'project-information':
        return <ProjectInformation />;
      default:
        return <ExecutiveDashboard onNavigate={setActivePage} darkMode={darkMode} />;
    }
  };

  return (
    <ProjectHubProvider>
      <AdvisorProvider>
        <HubShell
          navItems={NAV_ITEMS}
          activePage={activePage}
          onSelectPage={setActivePage}
          sidebarCollapsed={sidebarCollapsed}
          onToggleSidebar={() => setSidebarCollapsed((c) => !c)}
          mobileMenuOpen={mobileMenuOpen}
          onSetMobileMenuOpen={setMobileMenuOpen}
          darkMode={darkMode}
          onToggleDarkMode={() => setDarkMode((d) => !d)}
          liveDemoOpen={liveDemoOpen}
          onToggleLiveDemo={handleToggleLiveDemo}
          liveDemoBanner={
            <LiveDemoOverlay
              isOpen={liveDemoOpen}
              currentStepIndex={liveDemoStep}
              onSelectStep={setLiveDemoStep}
              onNavigate={setActivePage}
              onClose={() => setLiveDemoOpen(false)}
            />
          }
        >
          {renderPage()}
        </HubShell>
        <FloatingAdvisorWidget onOpenFullAdvisor={() => setActivePage('ai-strategic-advisor')} />
      </AdvisorProvider>
    </ProjectHubProvider>
  );
}
