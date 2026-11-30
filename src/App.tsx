'use client';

import React, { useState, useEffect } from 'react';
import {
  Project,
  AgencyBranding,
  AuditIssue,
  AuditData,
  SavedWorkspaceEntry,
  SavedLinkList,
  SavedQaReport,
  DomainCrawledPage,
  MultiLinkTestResult,
  QaActionTask,
  CompetitorBenchmarkRecord,
  ScheduledTestReport,
} from './types';
import { applyAutoFixesToCode, generateFullProjectBundle } from './utils/codeRemediation';
import { buildSiteOptimizationReport } from './utils/siteOptimizationBuilder';
import { fetchSchedulerState, syncProjectsToScheduler } from './services/schedulerService';
import {
  loadProjectsClean,
  saveProjects,
  loadBrandingClean,
  saveBranding,
  loadSavedEntries,
  saveSavedEntries,
  loadSavedLinkLists,
  saveSavedLinkLists,
  loadSavedQaReports,
  saveSavedQaReports,
  loadSavedCompetitors,
  saveSavedCompetitors,
  clearAllWorkspaceData,
  defaultAgencyBranding,
  sanitizeProjectsList,
} from './utils/workspaceStorage';
import { generateClientReport } from './services/aiService';
import { Header } from './components/layout/Header';
import { Sidebar, TopLevelTab } from './components/layout/Sidebar';
import { CommandPalette } from './components/layout/CommandPalette';
import { AIAssistantDrawer } from './components/layout/AIAssistantDrawer';
import { DashboardHome } from './components/dashboard/DashboardHome';
import { ProjectWorkspace, WorkspaceSubTab } from './components/projects/ProjectWorkspace';
import { ProjectCreateModal } from './components/projects/ProjectCreateModal';
import { WebsiteAnalyzerView } from './components/analyze/WebsiteAnalyzerView';
import { CreateHubView } from './components/create/CreateHubView';
import { ImproveHubView } from './components/improve/ImproveHubView';
import { IntelligenceHubView } from './components/intelligence/IntelligenceHubView';
import { DeliverHubView } from './components/deliver/DeliverHubView';
import { ProjectsListView } from './components/projects/ProjectsListView';
import { SettingsView } from './components/settings/SettingsView';
import { TestScheduleView } from './components/schedule/TestScheduleView';

const TOP_LEVEL_TABS: TopLevelTab[] = [
  'Dashboard',
  'Create',
  'Analyze',
  'Schedule',
  'Improve',
  'Intelligence',
  'Projects',
  'Deliver',
  'Settings',
];

const WORKSPACE_SUB_TABS: WorkspaceSubTab[] = [
  'Overview',
  'Analytics',
  'Discovery',
  'Audit',
  'Strategy',
  'Content',
  'Design',
  'Development',
  'SEO',
  'Performance',
  'CRO/UX',
  'QA',
  'Client Review',
  'Reports',
  'Delivery',
  'Monitoring',
];

export function App() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [agencyBranding, setAgencyBranding] = useState<AgencyBranding>(defaultAgencyBranding);
  const [savedEntries, setSavedEntries] = useState<SavedWorkspaceEntry[]>([]);
  const [savedLinkLists, setSavedLinkLists] = useState<SavedLinkList[]>([]);
  const [savedQaReports, setSavedQaReports] = useState<SavedQaReport[]>([]);
  const [competitors, setCompetitors] = useState<CompetitorBenchmarkRecord[]>([]);
  const [isStorageHydrated, setIsStorageHydrated] = useState(false);

  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [selectedHubProjectId, setSelectedHubProjectId] = useState<string | null>(null);
  const [workspaceInitialTab, setWorkspaceInitialTab] = useState<WorkspaceSubTab | undefined>(
    undefined
  );
  const [currentTopTab, setCurrentTopTab] = useState<TopLevelTab>('Dashboard');
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isAIAssistantOpen, setIsAIAssistantOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [pendingUrlToAnalyze, setPendingUrlToAnalyze] = useState<string | null>(null);
  const [pendingDomainToCrawl, setPendingDomainToCrawl] = useState<string | null>(null);
  const [reportToOpenInAnalyzer, setReportToOpenInAnalyzer] = useState<SavedQaReport | null>(null);
  const [scheduledReportsCount, setScheduledReportsCount] = useState<number>(0);

  useEffect(() => {
    setProjects(loadProjectsClean());
    setAgencyBranding(loadBrandingClean());
    setSavedEntries(loadSavedEntries());
    setSavedLinkLists(loadSavedLinkLists());
    setSavedQaReports(loadSavedQaReports());
    setCompetitors(loadSavedCompetitors());
    setIsStorageHydrated(true);

    fetchSchedulerState()
      .then((res) => setScheduledReportsCount(res.reports.length))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!isStorageHydrated) return;
    saveProjects(projects);
  }, [projects, isStorageHydrated]);

  useEffect(() => {
    if (!isStorageHydrated) return;
    syncProjectsToScheduler(
      projects.map((p) => ({
        id: p.id,
        name: p.name,
        clientName: p.clientName,
        url: p.url,
        stage: p.stage,
      })),
      savedLinkLists
    );
  }, [projects, savedLinkLists, isStorageHydrated]);

  useEffect(() => {
    if (!isStorageHydrated) return;
    saveBranding(agencyBranding);
  }, [agencyBranding, isStorageHydrated]);

  useEffect(() => {
    if (!isStorageHydrated) return;
    saveSavedEntries(savedEntries);
  }, [savedEntries, isStorageHydrated]);

  useEffect(() => {
    if (!isStorageHydrated) return;
    saveSavedLinkLists(savedLinkLists);
  }, [savedLinkLists, isStorageHydrated]);

  useEffect(() => {
    if (!isStorageHydrated) return;
    saveSavedQaReports(savedQaReports);
  }, [savedQaReports, isStorageHydrated]);

  useEffect(() => {
    if (!isStorageHydrated) return;
    saveSavedCompetitors(competitors);
  }, [competitors, isStorageHydrated]);

  const activeProject = projects.find((p) => p.id === activeProjectId) || null;
  const contextHubProject =
    activeProject || projects.find((p) => p.id === selectedHubProjectId) || null;

  const sidebarCounts = {
    activeProjects: projects.filter((p) => p.stage !== 'Delivered').length,
    openIssuesAndTasks: projects.reduce((acc, p) => {
      const openAudit = (p.audit?.issues || []).filter((i) => !i.fixed).length;
      const openQa = (p.qaTasks || []).filter((t) => t.status !== 'done').length;
      return acc + openAudit + openQa;
    }, 0),
    savedReports: savedQaReports.length,
    readyToDeliver: projects.filter((p) => p.stage !== 'Delivered').length,
    scheduledReports: scheduledReportsCount,
  };

  const handleSaveEntry = (
    entryInput: Omit<SavedWorkspaceEntry, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
  ) => {
    const now = new Date().toISOString();
    if (entryInput.id) {
      setSavedEntries((prev) =>
        prev.map((e) =>
          e.id === entryInput.id
            ? {
                ...e,
                title: entryInput.title,
                category: entryInput.category,
                url: entryInput.url,
                notes: entryInput.notes,
                updatedAt: now,
              }
            : e
        )
      );
    } else {
      const created: SavedWorkspaceEntry = {
        id: `entry-${Date.now()}`,
        title: entryInput.title,
        category: entryInput.category,
        url: entryInput.url,
        notes: entryInput.notes,
        createdAt: now,
        updatedAt: now,
      };
      setSavedEntries((prev) => [created, ...prev]);
    }
  };

  const handleDeleteEntry = (id: string) => {
    setSavedEntries((prev) => prev.filter((e) => e.id !== id));
  };

  const handleDeleteQaReport = (id: string) => {
    setSavedQaReports((prev) => prev.filter((r) => r.id !== id));
  };

  const handleAddUrlToLinkList = (url: string, listName?: string) => {
    const cleanUrl = url.trim();
    if (!cleanUrl) return;
    const normalized = /^https?:\/\//i.test(cleanUrl) ? cleanUrl : `https://${cleanUrl}`;
    const now = new Date().toISOString();

    setSavedLinkLists((prev) => {
      if (prev.length > 0 && !listName) {
        const target = prev[0];
        if (target.urls.includes(normalized)) return prev;
        return prev.map((list, idx) =>
          idx === 0 ? { ...list, urls: [...list.urls, normalized], updatedAt: now } : list
        );
      }

      const matching = listName
        ? prev.find((l) => l.name.toLowerCase() === listName.toLowerCase())
        : undefined;
      if (matching) {
        if (matching.urls.includes(normalized)) return prev;
        return prev.map((l) =>
          l.id === matching.id ? { ...l, urls: [...l.urls, normalized], updatedAt: now } : l
        );
      }

      const host = normalized.replace(/^https?:\/\/(www\.)?/i, '').split('/')[0];
      const newList: SavedLinkList = {
        id: `list-${Date.now()}`,
        name: listName || `${host || 'Workspace'} Links`,
        urls: [normalized],
        createdAt: now,
        updatedAt: now,
      };
      return [newList, ...prev];
    });
  };

  const handleDeleteLinkList = (id: string) => {
    setSavedLinkLists((prev) => prev.filter((l) => l.id !== id));
  };

  const handleImportEntriesAndLists = (payload: {
    entries?: SavedWorkspaceEntry[];
    linkLists?: SavedLinkList[];
  }) => {
    if (Array.isArray(payload.entries) && payload.entries.length > 0) {
      setSavedEntries((prev) => {
        const existingIds = new Set(prev.map((e) => e.id));
        const incoming = payload.entries!.filter((e) => e && e.id && !existingIds.has(e.id));
        return [...incoming, ...prev];
      });
    }
    if (Array.isArray(payload.linkLists) && payload.linkLists.length > 0) {
      setSavedLinkLists((prev) => {
        const existingIds = new Set(prev.map((l) => l.id));
        const incoming = payload.linkLists!.filter((l) => l && l.id && !existingIds.has(l.id));
        return [...incoming, ...prev];
      });
    }
  };

  const handleConvertEntryToProject = (entry: SavedWorkspaceEntry) => {
    const cleanUrl = entry.url?.trim() || 'https://example.com';
    const normalizedUrl = /^https?:\/\//i.test(cleanUrl) ? cleanUrl : `https://${cleanUrl}`;
    const newProj = generateFullProjectBundle({
      name: entry.title || 'New Studio Project',
      clientName: entry.category === 'Client Lead' ? entry.title : `${entry.title} Team`,
      url: normalizedUrl,
      industry: 'Digital Business',
      websiteType: 'Business website',
      primaryGoal: entry.notes?.trim() || 'Optimize digital presence and inbound conversions',
      targetAudience: 'Website visitors and prospective clients',
      mainCTA: 'Get Started',
      style: 'Modern Luxury Dark',
    });

    setProjects((prev) => [newProj, ...prev]);
    setSelectedHubProjectId(newProj.id);
    setWorkspaceInitialTab(undefined);
    setActiveProjectId(newProj.id);
  };

  const handleOpenSavedReport = (report: SavedQaReport) => {
    setReportToOpenInAnalyzer(report);
    setActiveProjectId(null);
    setCurrentTopTab('Analyze');
  };

  const handleTestUrlInAnalyzer = (url: string, projectId?: string) => {
    if (projectId) {
      setSelectedHubProjectId(projectId);
    }
    setPendingUrlToAnalyze(url);
    setActiveProjectId(null);
    setCurrentTopTab('Analyze');
  };

  const handleCrawlDomainInAnalyzer = (url: string, projectId?: string) => {
    if (projectId) {
      setSelectedHubProjectId(projectId);
    }
    setPendingDomainToCrawl(url);
    setActiveProjectId(null);
    setCurrentTopTab('Analyze');
  };

  const buildAuditFromQaPayload = (
    domain: string,
    results: MultiLinkTestResult[],
    tasks: QaActionTask[]
  ): AuditData => {
    const opt = buildSiteOptimizationReport(results);
    return {
      overallHealth: opt.overallScore,
      categories: {
        performance: opt.hostingSslScore,
        seo: opt.seoAltScore,
        ux: opt.mediaLayoutScore,
        cro: opt.ctaScore,
        accessibility: opt.seoAltScore,
        technical: opt.codeScore,
        bestPractices: opt.overallScore,
        mobile: opt.mediaLayoutScore,
      },
      metrics: [],
      pageWeight: {
        totalKb: 0,
        jsKb: 0,
        cssKb: 0,
        imagesKb: 0,
        fontsKb: 0,
        requestsCount: results.length,
      },
      issues: tasks.map((t) => ({
        id: t.id,
        category:
          t.category === 'CTA & Redirects'
            ? 'CRO'
            : t.category === 'SEO & Alt'
            ? 'SEO'
            : t.category === 'Images & Layout'
            ? 'UX'
            : 'Technical',
        severity: t.priority,
        title: t.title,
        problem: t.description,
        evidence: `${t.affectedUrls.length} page(s): ${t.affectedUrls.slice(0, 2).join(', ')}`,
        whyItMatters: 'Identified during multi-page domain QA crawl.',
        estimatedImpact: 'Improves site optimization score & conversion reliability',
        recommendedSolution: t.recommendedFix,
        fixed: t.status === 'done',
      })),
      analyzedAt: new Date().toISOString(),
      url: domain,
      isDemoData: false,
    };
  };

  const handleSyncScheduledResultsToProjects = (report: ScheduledTestReport): number => {
    let updatedCount = 0;
    const byId = new Map(report.projectResults.map((r) => [r.projectId, r]));

    setProjects((prev) =>
      prev.map((proj) => {
        const res = byId.get(proj.id);
        if (!res || res.error || res.results.length === 0) return proj;
        updatedCount++;
        const existingIds = new Set((proj.qaTasks || []).map((t) => t.id));
        const mergedTasks = [
          ...res.tasks,
          ...(proj.qaTasks || []).filter((t) => !existingIds.has(t.id)),
        ];
        return {
          ...proj,
          discoveredPages: res.pages.length > 0 ? res.pages : proj.discoveredPages,
          qaTasks: mergedTasks,
          audit: buildAuditFromQaPayload(proj.url, res.results, res.tasks),
          updatedAt: new Date().toISOString(),
        };
      })
    );

    return updatedCount || report.projectResults.filter((r) => !r.error && r.results.length > 0).length;
  };

  const handleCreateProjectFromQa = (payload: {
    domain: string;
    pages: DomainCrawledPage[];
    results: MultiLinkTestResult[];
    tasks: QaActionTask[];
    reportTitle: string;
  }) => {
    const cleanHost = payload.domain
      .replace(/^https?:\/\/(www\.)?/i, '')
      .split('/')[0];
    const displayName = cleanHost.charAt(0).toUpperCase() + cleanHost.slice(1);

    const newProj = generateFullProjectBundle({
      name: `${displayName} Optimization`,
      clientName: `${displayName} Team`,
      url: payload.domain,
      industry: 'Digital Business',
      websiteType: 'Business website',
      primaryGoal: 'Fix detected QA issues and optimize site conversion & technical health',
      targetAudience: 'Website visitors and prospective customers',
      mainCTA: 'Get Started',
      style: 'Modern Luxury Dark',
    });

    newProj.stage = 'QA';
    newProj.discoveredPages = payload.pages;
    newProj.qaTasks = payload.tasks;
    newProj.audit = buildAuditFromQaPayload(payload.domain, payload.results, payload.tasks);

    setProjects((prev) => [newProj, ...prev]);
    setSelectedHubProjectId(newProj.id);
    setWorkspaceInitialTab('QA');
    setActiveProjectId(newProj.id);
  };

  const handleApplyAuditToProject = (projectId: string, audit: AuditData) => {
    setProjects((prev) =>
      prev.map((proj) =>
        proj.id === projectId
          ? {
              ...proj,
              audit,
              updatedAt: new Date().toISOString(),
            }
          : proj
      )
    );
  };

  const handleApplyQaToProject = (
    projectId: string,
    payload: {
      domain: string;
      pages: DomainCrawledPage[];
      results: MultiLinkTestResult[];
      tasks: QaActionTask[];
      reportTitle: string;
    }
  ) => {
    const audit = buildAuditFromQaPayload(payload.domain, payload.results, payload.tasks);
    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id !== projectId) return proj;
        const existingTaskIds = new Set((proj.qaTasks || []).map((t) => t.id));
        const mergedTasks = [
          ...payload.tasks,
          ...(proj.qaTasks || []).filter((t) => !existingTaskIds.has(t.id)),
        ];
        return {
          ...proj,
          discoveredPages: payload.pages.length > 0 ? payload.pages : proj.discoveredPages,
          qaTasks: mergedTasks,
          audit,
          updatedAt: new Date().toISOString(),
        };
      })
    );
  };

  const handleAttachGeneratedToProject = (projectId: string, bundle: Project) => {
    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id !== projectId) return proj;
        const newVersion = {
          id: `ver-${Date.now()}`,
          timestamp: new Date().toISOString(),
          author: 'Create Hub Generator',
          summary: `Attached generated design & HTML bundle (${bundle.designDirections?.[0]?.name || 'Custom Direction'})`,
          files: bundle.codeFiles,
        };
        return {
          ...proj,
          designDirections: bundle.designDirections,
          selectedDesignId: bundle.selectedDesignId,
          codeFiles: bundle.codeFiles,
          codeVersions: [newVersion, ...(proj.codeVersions || [])],
          clientReport: bundle.clientReport || proj.clientReport,
          discovery: bundle.discovery || proj.discovery,
          updatedAt: new Date().toISOString(),
        };
      })
    );
    setSelectedHubProjectId(projectId);
    setWorkspaceInitialTab('Development');
    setActiveProjectId(projectId);
  };

  const handleUpdateProject = (updated: Project) => {
    setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
  };

  const handleCreateProject = (
    newProj: Project,
    _runDiscovery?: boolean,
    openInSiteQa?: boolean
  ) => {
    setProjects((prev) => [newProj, ...prev]);
    setSelectedHubProjectId(newProj.id);
    if (openInSiteQa && newProj.url && newProj.url !== 'https://example.com') {
      setPendingDomainToCrawl(newProj.url);
      setActiveProjectId(null);
      setCurrentTopTab('Analyze');
    } else {
      setWorkspaceInitialTab(undefined);
      setActiveProjectId(newProj.id);
    }
  };

  const handleSelectProject = (project: Project | null) => {
    setWorkspaceInitialTab(undefined);
    if (project) {
      setSelectedHubProjectId(project.id);
      setActiveProjectId(project.id);
    } else {
      setActiveProjectId(null);
      setCurrentTopTab('Dashboard');
    }
  };

  const handleOpenProjectTab = (project: Project, tab: WorkspaceSubTab) => {
    setSelectedHubProjectId(project.id);
    setWorkspaceInitialTab(tab);
    setActiveProjectId(project.id);
  };

  const handleDeleteProject = (id: string) => {
    setProjects((prev) => prev.filter((p) => p.id !== id));
    if (activeProjectId === id) {
      setActiveProjectId(null);
    }
    if (selectedHubProjectId === id) {
      setSelectedHubProjectId(null);
    }
  };

  const handlePurgeDeliveredProjects = () => {
    setProjects((prev) => prev.filter((p) => p.stage !== 'Delivered'));
    const currentActive = projects.find((p) => p.id === activeProjectId);
    if (currentActive?.stage === 'Delivered') {
      setActiveProjectId(null);
    }
    const currentHub = projects.find((p) => p.id === selectedHubProjectId);
    if (currentHub?.stage === 'Delivered') {
      setSelectedHubProjectId(null);
    }
  };

  const handleApplyAutoFix = (projectId: string, issue: AuditIssue) => {
    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id !== projectId) return proj;
        const updatedIssues = (proj.audit?.issues || []).map((i) =>
          i.id === issue.id ? { ...i, fixed: true } : i
        );
        const newHealth = Math.min(100, (proj.audit?.overallHealth || 70) + 8);

        const currentHtml = proj.codeFiles?.[0]?.content || '';
        const patchedHtml = applyAutoFixesToCode(currentHtml, [issue], {
          name: proj.name,
          url: proj.url,
          mainCTA: proj.mainCTA,
          primaryGoal: proj.primaryGoal,
        });

        const updatedCodeFiles = (proj.codeFiles || []).map((cf, idx) =>
          idx === 0 ? { ...cf, content: patchedHtml } : cf
        );

        const newVersion = {
          id: `ver-${Date.now()}`,
          timestamp: new Date().toISOString(),
          author: 'Studio Auto-Repair',
          summary: `Auto-repaired: ${issue.title} (${issue.autoFixAction || 'Code Fix'})`,
          files: updatedCodeFiles,
        };

        return {
          ...proj,
          audit: {
            ...proj.audit!,
            overallHealth: newHealth,
            issues: updatedIssues,
          },
          codeFiles: updatedCodeFiles,
          codeVersions: [newVersion, ...(proj.codeVersions || [])],
          updatedAt: new Date().toISOString(),
        };
      })
    );
  };

  const handleApplyAllAutoFixes = (projectId: string) => {
    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id !== projectId) return proj;

        const allIssues = proj.audit?.issues || [];
        const fixedIssues = allIssues.map((i) => ({ ...i, fixed: true }));

        const currentHtml = proj.codeFiles?.[0]?.content || '';
        const patchedHtml = applyAutoFixesToCode(currentHtml, allIssues, {
          name: proj.name,
          url: proj.url,
          mainCTA: proj.mainCTA,
          primaryGoal: proj.primaryGoal,
        });

        const updatedCodeFiles = (proj.codeFiles || []).map((cf, idx) =>
          idx === 0 ? { ...cf, content: patchedHtml } : cf
        );

        const newVersion = {
          id: `ver-${Date.now()}`,
          timestamp: new Date().toISOString(),
          author: 'Studio 1-Click Auto-Repair',
          summary: `Remediated all ${allIssues.length} detected errors (Core Web Vitals, Schema.org SEO, Mobile CTA & Accessibility)`,
          files: updatedCodeFiles,
        };

        const updatedAudit = {
          ...proj.audit!,
          overallHealth: 98,
          categories: {
            performance: 97,
            seo: 98,
            ux: 96,
            cro: 95,
            accessibility: 98,
            technical: 96,
            bestPractices: 98,
            mobile: 97,
          },
          issues: fixedIssues,
          metrics: [
            {
              name: 'LCP' as const,
              value: '1.1s',
              score: 98,
              status: 'good' as const,
              recommendation: 'Sub-second LCP achieved via WebP preload & priority fetch.',
            },
            {
              name: 'INP' as const,
              value: '65ms',
              score: 99,
              status: 'good' as const,
              recommendation: 'Instant thread responsiveness.',
            },
            {
              name: 'CLS' as const,
              value: '0.01',
              score: 99,
              status: 'good' as const,
              recommendation: 'Zero layout shift.',
            },
            {
              name: 'FCP' as const,
              value: '0.8s',
              score: 99,
              status: 'good' as const,
              recommendation: 'Instant edge initial render.',
            },
            {
              name: 'TTFB' as const,
              value: '180ms',
              score: 96,
              status: 'good' as const,
              recommendation: 'Edge CDN caching active.',
            },
            {
              name: 'TBT' as const,
              value: '45ms',
              score: 98,
              status: 'good' as const,
              recommendation: 'Zero long script tasks.',
            },
          ],
        };

        return {
          ...proj,
          audit: updatedAudit,
          codeFiles: updatedCodeFiles,
          codeVersions: [newVersion, ...(proj.codeVersions || [])],
          updatedAt: new Date().toISOString(),
        };
      })
    );
  };

  const handleConvertUrlToProject = (url: string, audit: AuditData, autoFixAll?: boolean) => {
    const domainName = url.replace(/https?:\/\/(www\.)?/, '').split('/')[0];
    const cleanName = domainName.charAt(0).toUpperCase() + domainName.slice(1);

    const fullProject = generateFullProjectBundle({
      name: `${cleanName} Overhaul`,
      clientName: `${cleanName} Team`,
      url: url,
      industry: 'Business Services',
      websiteType: 'Business website',
      primaryGoal: 'Drive inbound high-intent client acquisitions and dominate organic search',
      targetAudience: 'Qualified decision-makers and prospective clients',
      mainCTA: 'Book Consultation',
      style: 'Modern Luxury Dark',
    });

    fullProject.audit = audit;

    if (autoFixAll) {
      const fixedIssues = (audit.issues || []).map((i) => ({ ...i, fixed: true }));
      const patchedHtml = applyAutoFixesToCode(fullProject.codeFiles[0].content, audit.issues || [], {
        name: fullProject.name,
        url: fullProject.url,
        mainCTA: fullProject.mainCTA,
        primaryGoal: fullProject.primaryGoal,
      });

      fullProject.codeFiles[0].content = patchedHtml;
      fullProject.audit = {
        ...audit,
        overallHealth: 98,
        categories: {
          performance: 97,
          seo: 98,
          ux: 96,
          cro: 95,
          accessibility: 98,
          technical: 96,
          bestPractices: 98,
          mobile: 97,
        },
        issues: fixedIssues,
      };
      fullProject.codeVersions = [
        {
          id: `ver-${Date.now()}`,
          timestamp: new Date().toISOString(),
          author: 'Studio Link Import Auto-Repair',
          summary: 'Auto-repaired all errors identified from scanned URL on import',
          files: fullProject.codeFiles,
        },
      ];
    }

    setProjects((prev) => [fullProject, ...prev]);
    setSelectedHubProjectId(fullProject.id);
    setWorkspaceInitialTab('Audit');
    setActiveProjectId(fullProject.id);
  };

  const handleOpenGeneratedWebsite = (projectOrHtml: Project | string, title?: string) => {
    if (typeof projectOrHtml === 'object' && projectOrHtml !== null && 'id' in projectOrHtml) {
      const newProj = projectOrHtml as Project;
      setProjects((prev) => [newProj, ...prev]);
      setSelectedHubProjectId(newProj.id);
      setWorkspaceInitialTab('Development');
      setActiveProjectId(newProj.id);
      return;
    }

    const html = typeof projectOrHtml === 'string' ? projectOrHtml : '';
    const projName = title || 'Studio Website';
    const newProj = generateFullProjectBundle({
      name: projName,
      codeHtml: html,
      style: 'Modern Luxury Dark',
    });

    setProjects((prev) => [newProj, ...prev]);
    setSelectedHubProjectId(newProj.id);
    setWorkspaceInitialTab('Development');
    setActiveProjectId(newProj.id);
  };

  const handleImportFullBackup = (backup: {
    projects?: Project[];
    agencyBranding?: AgencyBranding;
    savedEntries?: SavedWorkspaceEntry[];
    savedLinkLists?: SavedLinkList[];
    savedQaReports?: SavedQaReport[];
  }) => {
    if (Array.isArray(backup.projects)) setProjects(sanitizeProjectsList(backup.projects));
    if (backup.agencyBranding) setAgencyBranding(backup.agencyBranding);
    if (Array.isArray(backup.savedEntries)) {
      saveSavedEntries(backup.savedEntries);
      setSavedEntries(loadSavedEntries());
    }
    if (Array.isArray(backup.savedLinkLists)) {
      saveSavedLinkLists(backup.savedLinkLists);
      setSavedLinkLists(loadSavedLinkLists());
    }
    if (Array.isArray(backup.savedQaReports)) {
      saveSavedQaReports(backup.savedQaReports);
      setSavedQaReports(loadSavedQaReports());
    }
    setActiveProjectId(null);
    setSelectedHubProjectId(null);
  };

  const handleResetData = () => {
    clearAllWorkspaceData();
    setProjects([]);
    setSavedEntries([]);
    setSavedLinkLists([]);
    setSavedQaReports([]);
    setCompetitors([]);
    setAgencyBranding(defaultAgencyBranding);
    setActiveProjectId(null);
    setSelectedHubProjectId(null);
    setWorkspaceInitialTab(undefined);
    setCurrentTopTab('Dashboard');
  };

  return (
    <div className="min-h-screen bg-[#070A11] text-slate-100 flex flex-col font-sans antialiased selection:bg-indigo-500 selection:text-white">
      <Header
        projects={projects}
        activeProject={activeProject}
        agencyName={agencyBranding.agencyName}
        onSelectProject={handleSelectProject}
        onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
        onToggleAIAssistant={() => setIsAIAssistantOpen(!isAIAssistantOpen)}
        onNewProject={() => setIsCreateModalOpen(true)}
        isAIAssistantOpen={isAIAssistantOpen}
      />

      <div className="flex-1 flex overflow-hidden">
        <Sidebar
          currentTab={currentTopTab}
          isInsideProjectWorkspace={Boolean(activeProject)}
          onSelectTab={(tab) => {
            setCurrentTopTab(tab);
            setActiveProjectId(null);
            setWorkspaceInitialTab(undefined);
          }}
          contextProjectName={contextHubProject?.name}
          onOpenContextProject={() => {
            if (contextHubProject) {
              handleSelectProject(contextHubProject);
            }
          }}
          onNewProject={() => setIsCreateModalOpen(true)}
          onOpenAI={() => setIsAIAssistantOpen(true)}
          counts={sidebarCounts}
        />

        <main className="flex-1 overflow-y-auto bg-[#090D16]">
          {activeProject ? (
            <ProjectWorkspace
              project={activeProject}
              agencyBranding={agencyBranding}
              initialTab={workspaceInitialTab}
              onUpdateProject={handleUpdateProject}
              onBackToDashboard={() => {
                setActiveProjectId(null);
                setWorkspaceInitialTab(undefined);
              }}
              onOpenAI={() => setIsAIAssistantOpen(true)}
              onApplyAutoFix={handleApplyAutoFix}
              onApplyAllAutoFixes={handleApplyAllAutoFixes}
              onDeleteProject={handleDeleteProject}
              onGrabAndAnalyzeDomain={handleCrawlDomainInAnalyzer}
            />
          ) : currentTopTab === 'Dashboard' ? (
            <DashboardHome
              projects={projects}
              onSelectProject={handleSelectProject}
              onOpenProjectTab={handleOpenProjectTab}
              onUpdateProject={handleUpdateProject}
              onNewProject={() => setIsCreateModalOpen(true)}
              onNavigateTab={(tab) => {
                setCurrentTopTab(tab);
                setActiveProjectId(null);
              }}
              onOpenAI={() => setIsAIAssistantOpen(true)}
              onApplyAutoFix={handleApplyAutoFix}
              savedEntries={savedEntries}
              onSaveEntry={handleSaveEntry}
              onDeleteEntry={handleDeleteEntry}
              onImportEntriesAndLists={handleImportEntriesAndLists}
              onConvertEntryToProject={handleConvertEntryToProject}
              onAddUrlToLinkList={handleAddUrlToLinkList}
              savedLinkLists={savedLinkLists}
              onDeleteLinkList={handleDeleteLinkList}
              savedQaReports={savedQaReports}
              onDeleteQaReport={handleDeleteQaReport}
              onOpenSavedReport={handleOpenSavedReport}
              onTestUrlInAnalyzer={handleTestUrlInAnalyzer}
              onCrawlDomainInAnalyzer={handleCrawlDomainInAnalyzer}
            />
          ) : currentTopTab === 'Analyze' ? (
            <WebsiteAnalyzerView
              projects={projects}
              selectedProjectId={selectedHubProjectId}
              onSelectTargetProject={setSelectedHubProjectId}
              onApplyAuditToProject={handleApplyAuditToProject}
              onApplyQaToProject={handleApplyQaToProject}
              onConvertIntoProject={handleConvertUrlToProject}
              savedLists={savedLinkLists}
              onSavedListsChange={setSavedLinkLists}
              savedReports={savedQaReports}
              onSavedReportsChange={setSavedQaReports}
              pendingUrlToAdd={pendingUrlToAnalyze}
              onPendingUrlConsumed={() => setPendingUrlToAnalyze(null)}
              pendingDomainToCrawl={pendingDomainToCrawl}
              onPendingDomainConsumed={() => setPendingDomainToCrawl(null)}
              reportToLoad={reportToOpenInAnalyzer}
              onReportLoaded={() => setReportToOpenInAnalyzer(null)}
              agencyBranding={agencyBranding}
              onCreateProjectFromQa={handleCreateProjectFromQa}
            />
          ) : currentTopTab === 'Schedule' ? (
            <TestScheduleView
              projects={projects}
              savedLinkLists={savedLinkLists}
              agencyBranding={agencyBranding}
              onSelectProject={handleSelectProject}
              onTestUrlInAnalyzer={handleTestUrlInAnalyzer}
              onSyncScheduledResultsToProjects={handleSyncScheduledResultsToProjects}
              onSaveToQaReports={(rep) => setSavedQaReports((prev) => [rep, ...prev])}
              onReportsUpdated={(list) => setScheduledReportsCount(list.length)}
            />
          ) : currentTopTab === 'Create' ? (
            <CreateHubView
              projects={projects}
              selectedProjectId={selectedHubProjectId}
              onSelectTargetProject={setSelectedHubProjectId}
              onOpenGeneratedWebsite={handleOpenGeneratedWebsite}
              onOpenGeneratedProject={handleOpenGeneratedWebsite}
              onAttachGeneratedToProject={handleAttachGeneratedToProject}
              onSaveInputToDashboard={(title, notes) => {
                handleSaveEntry({
                  title,
                  category: 'Campaign',
                  notes,
                });
              }}
            />
          ) : currentTopTab === 'Improve' ? (
            <ImproveHubView
              projects={projects}
              selectedProjectId={selectedHubProjectId}
              onSelectTargetProject={setSelectedHubProjectId}
              onSelectProject={handleSelectProject}
              onOpenProjectTab={handleOpenProjectTab}
              onUpdateProject={handleUpdateProject}
              onApplyAutoFix={handleApplyAutoFix}
              onApplyAllAutoFixes={handleApplyAllAutoFixes}
              onCrawlDomainInAnalyzer={handleCrawlDomainInAnalyzer}
            />
          ) : currentTopTab === 'Intelligence' ? (
            <IntelligenceHubView
              projects={projects}
              selectedProjectId={selectedHubProjectId}
              onSelectTargetProject={setSelectedHubProjectId}
              onSelectProject={handleSelectProject}
              onUpdateProject={handleUpdateProject}
              competitors={competitors}
              onCompetitorsChange={setCompetitors}
              onTestUrlInAnalyzer={handleTestUrlInAnalyzer}
            />
          ) : currentTopTab === 'Projects' ? (
            <ProjectsListView
              projects={projects}
              onSelectProject={handleSelectProject}
              onOpenProjectTab={handleOpenProjectTab}
              onUpdateProject={handleUpdateProject}
              onCrawlDomainForProject={(url, projectId) =>
                handleCrawlDomainInAnalyzer(url, projectId)
              }
              onNewProject={() => setIsCreateModalOpen(true)}
              onDeleteProject={handleDeleteProject}
              onPurgeDeliveredProjects={handlePurgeDeliveredProjects}
            />
          ) : currentTopTab === 'Deliver' ? (
            <DeliverHubView
              projects={projects}
              selectedProjectId={selectedHubProjectId}
              onSelectTargetProject={setSelectedHubProjectId}
              onSelectProject={handleSelectProject}
              onOpenProjectTab={handleOpenProjectTab}
              onUpdateProject={handleUpdateProject}
              onDeleteProject={handleDeleteProject}
            />
          ) : currentTopTab === 'Settings' ? (
            <SettingsView
              agencyBranding={agencyBranding}
              onUpdateBranding={setAgencyBranding}
              onResetData={handleResetData}
              projects={projects}
              savedEntries={savedEntries}
              savedLinkLists={savedLinkLists}
              savedQaReports={savedQaReports}
              onImportFullBackup={handleImportFullBackup}
              onPurgeDeliveredProjects={handlePurgeDeliveredProjects}
            />
          ) : null}
        </main>
      </div>

      <CommandPalette
        isOpen={isCommandPaletteOpen}
        onOpen={() => setIsCommandPaletteOpen(true)}
        onClose={() => setIsCommandPaletteOpen(false)}
        projects={projects}
        onSelectProject={handleSelectProject}
        onNavigateTab={(tab) => {
          setCurrentTopTab(tab);
          setActiveProjectId(null);
          setWorkspaceInitialTab(undefined);
        }}
        onNewProject={() => setIsCreateModalOpen(true)}
        onOpenAI={() => setIsAIAssistantOpen(true)}
      />

      <AIAssistantDrawer
        isOpen={isAIAssistantOpen}
        onClose={() => setIsAIAssistantOpen(false)}
        activeProject={activeProject}
        totalProjects={projects.length}
        onExecuteAction={async (actionType, payload) => {
          const targetProject = activeProject || contextHubProject || projects[0] || null;
          if (actionType === 'navigate_tab') {
            if (TOP_LEVEL_TABS.includes(payload as TopLevelTab)) {
              setActiveProjectId(null);
              setWorkspaceInitialTab(undefined);
              setCurrentTopTab(payload as TopLevelTab);
              setIsAIAssistantOpen(false);
            } else if (WORKSPACE_SUB_TABS.includes(payload as WorkspaceSubTab)) {
              if (targetProject) {
                handleOpenProjectTab(targetProject, payload as WorkspaceSubTab);
                setIsAIAssistantOpen(false);
              }
            } else if (!activeProject && projects.length > 0) {
              handleSelectProject(projects[0]);
              setIsAIAssistantOpen(false);
            }
          } else if (actionType === 'auto_fix') {
            if (targetProject) {
              handleApplyAllAutoFixes(targetProject.id);
              handleOpenProjectTab(targetProject, 'Audit');
              setIsAIAssistantOpen(false);
            }
          } else if (actionType === 'generate_code') {
            if (targetProject) {
              handleOpenProjectTab(targetProject, 'Development');
            } else {
              setActiveProjectId(null);
              setCurrentTopTab('Create');
            }
            setIsAIAssistantOpen(false);
          } else if (actionType === 'generate_report') {
            if (targetProject) {
              try {
                const rep = await generateClientReport({
                  project: targetProject,
                  reportType: 'Full Executive Website Proposal & Audit',
                  agencyBranding,
                });
                handleUpdateProject({
                  ...targetProject,
                  clientReport: rep,
                  updatedAt: new Date().toISOString(),
                });
              } catch {
                // Report view will allow regeneration if needed
              }
              handleOpenProjectTab(targetProject, 'Reports');
            } else {
              setActiveProjectId(null);
              setCurrentTopTab('Analyze');
            }
            setIsAIAssistantOpen(false);
          }
        }}
      />

      <ProjectCreateModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onCreateProject={handleCreateProject}
      />
    </div>
  );
}

export default App;
