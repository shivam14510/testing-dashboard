'use client';

import React, { useState, useEffect } from 'react';
import {
  Link2,
  Plus,
  Trash2,
  Play,
  FileDown,
  FolderPlus,
  FolderOpen,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Globe,
  Server,
  Image as ImageIcon,
  Code2,
  MousePointerClick,
  RefreshCw,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  ListChecks,
  ShieldCheck,
  ShieldAlert,
  Save,
  Clock,
  Radar,
  Copy,
  Check,
  FileCode2,
  ClipboardList,
  Briefcase,
  Sparkles,
} from 'lucide-react';
import {
  AgencyBranding,
  DomainCrawledPage,
  MultiLinkTestResult,
  Project,
  QaActionTask,
  QaTaskPriority,
  SavedLinkList,
  SavedQaReport,
} from '../../types';
import { runLinkQaTest, crawlDomainPagesApi } from '../../services/aiService';
import { exportMultiLinkQaPdf } from '../../utils/pdfReportGenerator';
import {
  buildSiteOptimizationReport,
  generateTasksFromQaResults,
  buildClientShareSummaryText,
  exportClientShareHtml,
} from '../../utils/siteOptimizationBuilder';
import {
  STORAGE_KEYS,
  loadSavedLinkLists,
  loadSavedQaReports,
  saveSavedLinkLists,
  saveSavedQaReports,
} from '../../utils/workspaceStorage';

interface QueueItem {
  id: string;
  url: string;
  selected: boolean;
}

type DetailSubTab = 'cta' | 'images' | 'domain' | 'code';

interface MultiLinkTesterProps {
  targetProject?: Project | null;
  onApplyQaToProject?: (
    projectId: string,
    payload: {
      domain: string;
      pages: DomainCrawledPage[];
      results: MultiLinkTestResult[];
      tasks: QaActionTask[];
      reportTitle: string;
    }
  ) => void;
  pendingQueueUrls?: string[] | null;
  onPendingQueueUrlsConsumed?: () => void;
  pendingCrawlerInput?: string | null;
  onPendingCrawlerInputConsumed?: () => void;
  savedListsProp?: SavedLinkList[];
  onSavedListsChange?: (lists: SavedLinkList[]) => void;
  savedReportsProp?: SavedQaReport[];
  onSavedReportsChange?: (reports: SavedQaReport[]) => void;
  pendingUrlToAdd?: string | null;
  onPendingUrlConsumed?: () => void;
  pendingDomainToCrawl?: string | null;
  onPendingDomainConsumed?: () => void;
  reportToLoad?: SavedQaReport | null;
  onReportLoaded?: () => void;
  agencyBranding?: AgencyBranding;
  onCreateProjectFromQa?: (payload: {
    domain: string;
    pages: DomainCrawledPage[];
    results: MultiLinkTestResult[];
    tasks: QaActionTask[];
    reportTitle: string;
  }) => void;
}

export const MultiLinkTester: React.FC<MultiLinkTesterProps> = ({
  targetProject,
  onApplyQaToProject,
  pendingQueueUrls,
  onPendingQueueUrlsConsumed,
  pendingCrawlerInput,
  onPendingCrawlerInputConsumed,
  savedListsProp,
  onSavedListsChange,
  savedReportsProp,
  onSavedReportsChange,
  pendingUrlToAdd,
  onPendingUrlConsumed,
  pendingDomainToCrawl,
  onPendingDomainConsumed,
  reportToLoad,
  onReportLoaded,
  agencyBranding,
  onCreateProjectFromQa,
}) => {
  const [singleUrlInput, setSingleUrlInput] = useState('');
  const [bulkPasteInput, setBulkPasteInput] = useState('');
  const [showBulkPaste, setShowBulkPaste] = useState(true);

  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [internalSavedLists, setInternalSavedLists] = useState<SavedLinkList[]>([]);
  const savedLists = savedListsProp ?? internalSavedLists;
  const setSavedLists = (updater: React.SetStateAction<SavedLinkList[]>) => {
    const next = typeof updater === 'function' ? updater(savedLists) : updater;
    if (onSavedListsChange) {
      onSavedListsChange(next);
    } else {
      setInternalSavedLists(next);
      saveSavedLinkLists(next);
    }
  };

  const [internalSavedReports, setInternalSavedReports] = useState<SavedQaReport[]>([]);
  const savedReports = savedReportsProp ?? internalSavedReports;
  const setSavedReports = (updater: React.SetStateAction<SavedQaReport[]>) => {
    const next = typeof updater === 'function' ? updater(savedReports) : updater;
    if (onSavedReportsChange) {
      onSavedReportsChange(next);
    } else {
      setInternalSavedReports(next);
      saveSavedQaReports(next);
    }
  };

  const [newListName, setNewListName] = useState('');
  const [activeListId, setActiveListId] = useState<string>('');
  const [reportTitle, setReportTitle] = useState<string>('');
  const [isQueueHydrated, setIsQueueHydrated] = useState(false);

  const [isTesting, setIsTesting] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number; currentUrl: string }>({
    done: 0,
    total: 0,
    currentUrl: '',
  });
  const [results, setResults] = useState<MultiLinkTestResult[]>([]);
  const [statusFilter, setStatusFilter] = useState<'all' | 'pass' | 'warning' | 'fail'>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [detailTabById, setDetailTabById] = useState<Record<string, DetailSubTab>>({});
  const [imageFilterById, setImageFilterById] = useState<Record<string, 'all' | 'broken'>>({});
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Domain Page Grabber state
  const [domainCrawlInput, setDomainCrawlInput] = useState('');
  const [isCrawlingDomain, setIsCrawlingDomain] = useState(false);
  const [crawledDomainMeta, setCrawledDomainMeta] = useState<{
    baseUrl: string;
    rootDomain: string;
  } | null>(null);
  const [crawledPages, setCrawledPages] = useState<(DomainCrawledPage & { selected: boolean })[]>([]);
  const [crawlError, setCrawlError] = useState<string | null>(null);

  // Optimization Report & Client Action Tasks state
  const [qaTasks, setQaTasks] = useState<QaActionTask[]>([]);
  const [resultsSectionTab, setResultsSectionTab] = useState<'tasks' | 'matrix'>('matrix');
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskPriority, setNewTaskPriority] = useState<QaTaskPriority>('High');
  const [newTaskFix, setNewTaskFix] = useState('');
  const [copiedSummary, setCopiedSummary] = useState(false);

  useEffect(() => {
    try {
      const rawQueue = localStorage.getItem(STORAGE_KEYS.ACTIVE_LINK_QUEUE);
      if (rawQueue) {
        const parsed = JSON.parse(rawQueue);
        if (Array.isArray(parsed)) setQueue(parsed);
      }
      const savedTitle = localStorage.getItem(STORAGE_KEYS.ACTIVE_REPORT_TITLE);
      if (savedTitle) setReportTitle(savedTitle);
    } catch {
      // ignore
    }
    setInternalSavedLists(loadSavedLinkLists());
    setInternalSavedReports(loadSavedQaReports());
    setIsQueueHydrated(true);
  }, []);

  useEffect(() => {
    if (!isQueueHydrated) return;
    try {
      localStorage.setItem(STORAGE_KEYS.ACTIVE_LINK_QUEUE, JSON.stringify(queue));
    } catch {
      // ignore
    }
  }, [queue, isQueueHydrated]);

  useEffect(() => {
    if (!isQueueHydrated) return;
    try {
      localStorage.setItem(STORAGE_KEYS.ACTIVE_REPORT_TITLE, reportTitle);
    } catch {
      // ignore
    }
  }, [reportTitle, isQueueHydrated]);

  useEffect(() => {
    if (pendingUrlToAdd) {
      const normalized = normalizeUrl(pendingUrlToAdd);
      if (normalized) {
        setQueue((prev) => {
          if (prev.some((q) => q.url.toLowerCase() === normalized.toLowerCase())) return prev;
          return [{ id: `q-${Date.now()}`, url: normalized, selected: true }, ...prev];
        });
        showToast(`Added ${normalized} to test queue.`);
      }
      onPendingUrlConsumed?.();
    }
  }, [pendingUrlToAdd]);

  useEffect(() => {
    if (pendingDomainToCrawl) {
      setDomainCrawlInput(pendingDomainToCrawl);
      handleCrawlDomain(pendingDomainToCrawl, true);
      onPendingDomainConsumed?.();
    }
  }, [pendingDomainToCrawl]);

  useEffect(() => {
    if (reportToLoad) {
      setResults(reportToLoad.results);
      setReportTitle(reportToLoad.title);
      const restoredTasks =
        reportToLoad.tasks && reportToLoad.tasks.length > 0
          ? reportToLoad.tasks
          : generateTasksFromQaResults(reportToLoad.results);
      setQaTasks(restoredTasks);
      if (reportToLoad.results.length > 0) {
        setExpandedId(reportToLoad.results[0].id);
      }
      showToast(`Loaded saved report "${reportToLoad.title}".`);
      onReportLoaded?.();
    }
  }, [reportToLoad]);

  useEffect(() => {
    if (pendingQueueUrls && pendingQueueUrls.length > 0) {
      const normalizedItems: QueueItem[] = pendingQueueUrls
        .map((u) => normalizeUrl(u))
        .filter(Boolean)
        .slice(0, 50)
        .map((u, idx) => ({
          id: `q-proj-${Date.now()}-${idx}`,
          url: u,
          selected: true,
        }));
      if (normalizedItems.length > 0) {
        setQueue(normalizedItems);
        showToast(`Loaded ${normalizedItems.length} URL(s) from selected project into QA queue.`);
      }
      onPendingQueueUrlsConsumed?.();
    }
  }, [pendingQueueUrls]);

  useEffect(() => {
    if (pendingCrawlerInput) {
      setDomainCrawlInput(pendingCrawlerInput);
      onPendingCrawlerInputConsumed?.();
    }
  }, [pendingCrawlerInput]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const normalizeUrl = (raw: string): string => {
    const trimmed = raw.trim();
    if (!trimmed) return '';
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    return `https://${trimmed}`;
  };

  const handleCrawlDomain = async (overrideUrl?: string, autoRunQa = false) => {
    const targetRaw = (overrideUrl ?? domainCrawlInput).trim();
    if (!targetRaw) return;
    const normalized = normalizeUrl(targetRaw);

    setIsCrawlingDomain(true);
    setCrawlError(null);
    setCrawledPages([]);

    try {
      const data = await crawlDomainPagesApi(normalized, 50);
      setCrawledDomainMeta({ baseUrl: data.baseUrl, rootDomain: data.rootDomain });
      const pagesWithSelection = data.pages.map((p) => ({ ...p, selected: true }));
      setCrawledPages(pagesWithSelection);
      if (!reportTitle.trim()) {
        setReportTitle(`${data.rootDomain} — Full Website Optimization & QA`);
      }

      if (pagesWithSelection.length === 0) {
        setCrawlError('No internal HTML pages could be discovered on this domain.');
        setIsCrawlingDomain(false);
        return;
      }

      showToast(
        `Grabbed ${pagesWithSelection.length} page(s) from ${data.rootDomain}.`
      );

      if (autoRunQa) {
        const nextQueue: QueueItem[] = pagesWithSelection.slice(0, 50).map((p, idx) => ({
          id: `q-crawl-${Date.now()}-${idx}`,
          url: p.url,
          selected: true,
        }));
        setQueue(nextQueue);
        setReportTitle(`${data.rootDomain} — Full Website Optimization & QA`);
        setIsCrawlingDomain(false);
        await runBatchTestOnUrls(nextQueue.map((q) => q.url));
        return;
      }
    } catch (err: any) {
      setCrawlError(err?.message || 'Failed to crawl domain pages');
    } finally {
      setIsCrawlingDomain(false);
    }
  };

  const handleToggleCrawledPage = (url: string) => {
    setCrawledPages((prev) =>
      prev.map((p) => (p.url === url ? { ...p, selected: !p.selected } : p))
    );
  };

  const handleToggleAllCrawled = (selected: boolean) => {
    setCrawledPages((prev) => prev.map((p) => ({ ...p, selected })));
  };

  const handleLoadCrawledIntoQueue = (replace: boolean) => {
    const chosen = crawledPages.filter((p) => p.selected);
    if (chosen.length === 0) {
      showToast('Select at least 1 grabbed page to add to queue.');
      return;
    }

    if (replace) {
      setQueue(
        chosen.slice(0, 50).map((p, idx) => ({
          id: `q-crawl-${Date.now()}-${idx}`,
          url: p.url,
          selected: true,
        }))
      );
      showToast(`Loaded ${Math.min(50, chosen.length)} domain pages into QA queue.`);
    } else {
      const existingSet = new Set(queue.map((q) => q.url.toLowerCase()));
      const additions: QueueItem[] = [];
      for (const p of chosen) {
        if (!existingSet.has(p.url.toLowerCase())) {
          existingSet.add(p.url.toLowerCase());
          additions.push({
            id: `q-crawl-${Date.now()}-${additions.length}`,
            url: p.url,
            selected: true,
          });
        }
      }
      setQueue((prev) => [...prev, ...additions].slice(0, 50));
      showToast(`Added ${additions.length} new domain pages to queue.`);
    }
  };

  const handleAddSingleUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const url = normalizeUrl(singleUrlInput);
    if (!url) return;
    if (queue.some((q) => q.url.toLowerCase() === url.toLowerCase())) {
      showToast('URL is already in the test list.');
      return;
    }
    setQueue((prev) => [...prev, { id: `q-${Date.now()}`, url, selected: true }].slice(0, 50));
    setSingleUrlInput('');
  };

  const handleAddBulkUrls = () => {
    const rawTokens = bulkPasteInput
      .split(/[\n,;]+/)
      .map((s) => normalizeUrl(s))
      .filter(Boolean);

    if (rawTokens.length === 0) return;

    const existingSet = new Set(queue.map((q) => q.url.toLowerCase()));
    const additions: QueueItem[] = [];
    for (const u of rawTokens) {
      if (!existingSet.has(u.toLowerCase())) {
        existingSet.add(u.toLowerCase());
        additions.push({ id: `q-${Date.now()}-${additions.length}`, url: u, selected: true });
      }
    }

    if (additions.length === 0) {
      showToast('All pasted URLs are already in the queue.');
      return;
    }

    setQueue((prev) => [...prev, ...additions].slice(0, 50));
    setBulkPasteInput('');
    showToast(`Added ${additions.length} link(s) to queue.`);
  };

  const handleRemoveQueueItem = (id: string) => {
    setQueue((prev) => prev.filter((item) => item.id !== id));
  };

  const handleToggleQueueItem = (id: string) => {
    setQueue((prev) =>
      prev.map((item) => (item.id === id ? { ...item, selected: !item.selected } : item))
    );
  };

  const handleToggleAllQueue = (selected: boolean) => {
    setQueue((prev) => prev.map((item) => ({ ...item, selected })));
  };

  const handleSaveCurrentList = () => {
    const urls = queue.map((q) => q.url);
    if (urls.length === 0) {
      showToast('Add at least one link before saving a list.');
      return;
    }
    const name = newListName.trim() || `Link List (${urls.length} URLs)`;
    const now = new Date().toISOString();

    if (activeListId) {
      setSavedLists((prev) =>
        prev.map((l) => (l.id === activeListId ? { ...l, name, urls, updatedAt: now } : l))
      );
      showToast(`Updated saved list "${name}".`);
    } else {
      const created: SavedLinkList = {
        id: `list-${Date.now()}`,
        name,
        urls,
        createdAt: now,
        updatedAt: now,
      };
      setSavedLists((prev) => [created, ...prev]);
      setActiveListId(created.id);
      setNewListName(name);
      showToast(`Saved "${name}" (${urls.length} links).`);
    }
  };

  const handleLoadSavedList = (listId: string) => {
    setActiveListId(listId);
    const found = savedLists.find((l) => l.id === listId);
    if (!found) return;
    setNewListName(found.name);
    setReportTitle(`${found.name} — QA Report`);
    setQueue(
      found.urls.map((url, idx) => ({
        id: `q-${Date.now()}-${idx}`,
        url,
        selected: true,
      }))
    );
    showToast(`Loaded "${found.name}" (${found.urls.length} links).`);
  };

  const handleDeleteSavedList = (listId: string) => {
    setSavedLists((prev) => prev.filter((l) => l.id !== listId));
    if (activeListId === listId) {
      setActiveListId('');
      setNewListName('');
    }
    showToast('Deleted saved link list.');
  };

  const runBatchTestOnUrls = async (selectedUrls: string[]) => {
    if (selectedUrls.length === 0) {
      showToast('Select at least 1 URL to test.');
      return;
    }

    setIsTesting(true);
    setResults([]);
    setQaTasks([]);
    setExpandedId(null);
    setProgress({ done: 0, total: selectedUrls.length, currentUrl: selectedUrls[0] });

    const collected: MultiLinkTestResult[] = new Array(selectedUrls.length);
    let nextIdx = 0;
    let completed = 0;

    const worker = async () => {
      while (nextIdx < selectedUrls.length) {
        const idx = nextIdx++;
        const targetUrl = selectedUrls[idx];
        setProgress((prev) => ({ ...prev, currentUrl: targetUrl }));

        try {
          const res = await runLinkQaTest(targetUrl);
          collected[idx] = res;
        } catch (err: any) {
          collected[idx] = {
            id: `qa-err-${Date.now()}-${idx}`,
            inputUrl: targetUrl,
            finalUrl: targetUrl,
            testedAt: new Date().toISOString(),
            overallStatus: 'fail',
            pageTitle: 'Scan Error',
            httpStatus: null,
            fetchError: err?.message || 'Failed to execute QA scan',
            domainHosting: {
              hostname: targetUrl,
              rootDomain: targetUrl,
              domainAvailable: false,
              domainStatus: 'DNS Unresolved',
              hostingAvailable: false,
              hostingStatus: 'Unreachable',
              sslValid: false,
              httpStatus: null,
              responseTimeMs: null,
              ipAddresses: [],
              nameservers: [],
              hostingProvider: 'Unknown',
            },
            ctaSummary: { total: 0, withValidLink: 0, redirectingCount: 0, brokenOrMissingCount: 0, skippedSectionCount: 0, items: [] },
            imageSummary: { total: 0, loadedCount: 0, brokenCount: 0, missingAltCount: 0, items: [], sectionErrors: [] },
            codeSummary: {
              stylesheetsTotal: 0,
              stylesheetsBroken: 0,
              scriptsTotal: 0,
              scriptsBroken: 0,
              inlineJsErrors: 0,
              cssErrors: 0,
              mixedContentCount: 0,
              errors: [],
            },
          };
        }

        completed++;
        setProgress({ done: completed, total: selectedUrls.length, currentUrl: targetUrl });
        setResults(collected.filter(Boolean));
      }
    };

    const concurrency = Math.min(3, selectedUrls.length);
    await Promise.all(Array.from({ length: concurrency }, () => worker()));

    const finalResults = collected.filter(Boolean);
    setResults(finalResults);
    const autoTasks = generateTasksFromQaResults(finalResults);
    setQaTasks(autoTasks);
    if (finalResults.length > 0) {
      setExpandedId(finalResults[0].id);
    }
    setIsTesting(false);
  };

  const handleRunBatchTest = async () => {
    const selectedUrls = queue.filter((q) => q.selected).map((q) => q.url);
    await runBatchTestOnUrls(selectedUrls);
  };

  const handleSaveQaReport = () => {
    if (results.length === 0) {
      showToast('Run a link test first before saving a report.');
      return;
    }
    const title =
      reportTitle.trim() || `QA Report (${new Date().toLocaleDateString()})`;
    const newReport: SavedQaReport = {
      id: `rep-${Date.now()}`,
      title,
      domain: crawledDomainMeta?.rootDomain || results[0]?.domainHosting?.rootDomain,
      createdAt: new Date().toISOString(),
      totalLinks: results.length,
      passCount: results.filter((r) => r.overallStatus === 'pass').length,
      warningCount: results.filter((r) => r.overallStatus === 'warning').length,
      failCount: results.filter((r) => r.overallStatus === 'fail').length,
      results,
      tasks: qaTasks,
    };
    setSavedReports((prev) => [newReport, ...prev]);
    showToast(`Saved report "${title}" with ${qaTasks.length} action task(s).`);
  };

  const handleLoadSavedReport = (rep: SavedQaReport) => {
    setResults(rep.results);
    setReportTitle(rep.title);
    setStatusFilter('all');
    setQaTasks(
      rep.tasks && rep.tasks.length > 0
        ? rep.tasks
        : generateTasksFromQaResults(rep.results)
    );
    if (rep.results.length > 0) {
      setExpandedId(rep.results[0].id);
    }
    showToast(`Loaded "${rep.title}".`);
  };

  const handleDeleteSavedReport = (reportId: string) => {
    setSavedReports((prev) => prev.filter((r) => r.id !== reportId));
    showToast('Deleted saved QA report.');
  };

  const handleExportPdf = () => {
    if (results.length === 0) return;
    exportMultiLinkQaPdf(
      results,
      reportTitle.trim() || 'Multi-Link QA & Technical Audit Report',
      qaTasks,
      agencyBranding?.agencyName
    );
    showToast('Client PDF report (with optimization scores & tasks) downloaded.');
  };

  const handleExportClientHtml = () => {
    if (results.length === 0) return;
    exportClientShareHtml(
      results,
      qaTasks,
      reportTitle.trim() || 'Website Optimization & QA Report',
      agencyBranding
    );
    showToast('Shareable Client HTML report downloaded.');
  };

  const handleCopyClientSummary = () => {
    if (results.length === 0) return;
    const summaryText = buildClientShareSummaryText(
      results,
      qaTasks,
      reportTitle.trim() || 'Website Optimization & QA Report',
      agencyBranding
    );
    navigator.clipboard.writeText(summaryText);
    setCopiedSummary(true);
    showToast('Copied client optimization summary & task list to clipboard.');
    setTimeout(() => setCopiedSummary(false), 2000);
  };

  const handleCycleTaskStatus = (taskId: string) => {
    setQaTasks((prev) =>
      prev.map((t) => {
        if (t.id !== taskId) return t;
        const nextStatus =
          t.status === 'todo' ? 'in_progress' : t.status === 'in_progress' ? 'done' : 'todo';
        return { ...t, status: nextStatus };
      })
    );
  };

  const handleDeleteTask = (taskId: string) => {
    setQaTasks((prev) => prev.filter((t) => t.id !== taskId));
  };

  const handleAddCustomTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    const customTask: QaActionTask = {
      id: `task-custom-${Date.now()}`,
      title: newTaskTitle.trim(),
      priority: newTaskPriority,
      category: 'Custom',
      affectedUrls: results.slice(0, 3).map((r) => r.inputUrl),
      description: 'Manually added task from site optimization audit.',
      recommendedFix: newTaskFix.trim() || 'Review and implement fix with client.',
      status: 'todo',
      createdAt: new Date().toISOString(),
    };
    setQaTasks((prev) => [customTask, ...prev]);
    setNewTaskTitle('');
    setNewTaskFix('');
    showToast('Added custom client/dev task.');
  };

  const buildQaSyncPayload = () => {
    const domain =
      crawledDomainMeta?.baseUrl || results[0]?.finalUrl || results[0]?.inputUrl;
    const pages: DomainCrawledPage[] =
      crawledPages.length > 0
        ? crawledPages.map(({ url, title, source, depth }) => ({ url, title, source, depth }))
        : results.map((r) => ({
            url: r.inputUrl,
            title: r.pageTitle || r.domainHosting.hostname,
            source: 'crawl' as const,
            depth: 0,
          }));
    return {
      domain,
      pages,
      results,
      tasks: qaTasks,
      reportTitle:
        reportTitle.trim() || `${results[0]?.domainHosting?.rootDomain || 'Site'} Optimization`,
    };
  };

  const handleSyncQaToTargetProject = () => {
    if (!targetProject || !onApplyQaToProject || results.length === 0) return;
    onApplyQaToProject(targetProject.id, buildQaSyncPayload());
    showToast(`Saved ${results.length} page results & ${qaTasks.length} tasks to "${targetProject.name}".`);
  };

  const handleConvertQaToProject = () => {
    if (!onCreateProjectFromQa || results.length === 0) return;
    onCreateProjectFromQa(buildQaSyncPayload());
  };

  const siteOptimization = React.useMemo(
    () => buildSiteOptimizationReport(results),
    [results]
  );

  const filteredResults = results.filter((r) =>
    statusFilter === 'all' ? true : r.overallStatus === statusFilter
  );

  const selectedQueueCount = queue.filter((q) => q.selected).length;
  const passCount = results.filter((r) => r.overallStatus === 'pass').length;
  const warnCount = results.filter((r) => r.overallStatus === 'warning').length;
  const failCount = results.filter((r) => r.overallStatus === 'fail').length;
  const totalBrokenCtas = results.reduce((sum, r) => sum + r.ctaSummary.brokenOrMissingCount, 0);
  const totalBrokenImagesAndSections = results.reduce(
    (sum, r) => sum + r.imageSummary.brokenCount + r.imageSummary.sectionErrors.length,
    0
  );
  const totalCodeErrors = results.reduce(
    (sum, r) =>
      sum +
      r.codeSummary.stylesheetsBroken +
      r.codeSummary.scriptsBroken +
      r.codeSummary.inlineJsErrors +
      r.codeSummary.cssErrors,
    0
  );

  return (
    <div className="space-y-6">
      {toastMessage && (
        <div className="p-3 rounded-xl bg-slate-900 border border-sky-500/40 text-xs text-sky-200 flex items-center justify-between">
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Full Website Domain Page Grabber / Crawler */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-100 flex items-center gap-2">
              <Radar className="w-4 h-4 text-sky-400" />
              <span>Full Website Page Grabber & Domain Crawler</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Enter any website URL to automatically grab all internal domain pages (via sitemaps & link crawl) and load them into QA testing.
            </p>
          </div>
          {crawledDomainMeta && crawledPages.length > 0 && (
            <span className="text-xs font-mono text-emerald-400">
              {crawledPages.length} page(s) discovered on {crawledDomainMeta.rootDomain}
            </span>
          )}
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="flex-1 flex items-center gap-2 bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 focus-within:border-sky-500">
            <Globe className="w-4 h-4 text-sky-400 shrink-0" />
            <input
              type="text"
              value={domainCrawlInput}
              onChange={(e) => setDomainCrawlInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleCrawlDomain();
                }
              }}
              placeholder="https://clientwebsite.com"
              className="w-full bg-transparent text-xs sm:text-sm font-mono text-slate-100 placeholder-slate-500 focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() => handleCrawlDomain(undefined, false)}
            disabled={isCrawlingDomain || isTesting || !domainCrawlInput.trim()}
            className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-100 text-xs font-semibold border border-slate-700 transition-colors flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
          >
            {isCrawlingDomain ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-sky-400" />
                <span>Grabbing Pages...</span>
              </>
            ) : (
              <>
                <Radar className="w-3.5 h-3.5 text-sky-400" />
                <span>Grab Domain Pages</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => handleCrawlDomain(undefined, true)}
            disabled={isCrawlingDomain || isTesting || !domainCrawlInput.trim()}
            className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-xs font-bold transition-colors flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>Grab & Run Full Site QA</span>
          </button>
        </div>

        {crawlError && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
            {crawlError}
          </div>
        )}

        {crawledPages.length > 0 && (
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-3">
                <span className="font-semibold text-slate-200">
                  Selected: {crawledPages.filter((p) => p.selected).length}/{crawledPages.length} pages
                </span>
                <button
                  type="button"
                  onClick={() => handleToggleAllCrawled(true)}
                  className="text-sky-400 hover:text-sky-300"
                >
                  Select All
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleAllCrawled(false)}
                  className="text-slate-400 hover:text-slate-200"
                >
                  Deselect All
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleLoadCrawledIntoQueue(false)}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold border border-slate-700 whitespace-nowrap shrink-0"
                >
                  + Append Selected to Queue
                </button>
                <button
                  type="button"
                  onClick={() => handleLoadCrawledIntoQueue(true)}
                  className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-semibold whitespace-nowrap shrink-0"
                >
                  Load Selected into QA Queue
                </button>
              </div>
            </div>

            <div className="max-h-48 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-1.5 pr-1">
              {crawledPages.map((p, idx) => (
                <label
                  key={`${p.url}-${idx}`}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 hover:border-slate-700 cursor-pointer text-xs"
                >
                  <input
                    type="checkbox"
                    checked={p.selected}
                    onChange={() => handleToggleCrawledPage(p.url)}
                    className="rounded border-slate-700 bg-slate-950 text-sky-500 focus:ring-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-slate-200 font-medium truncate">{p.title}</div>
                    <div className="font-mono text-[11px] text-slate-400 truncate">{p.url}</div>
                  </div>
                  <span className="text-[10px] font-mono text-slate-500 shrink-0">
                    {p.source}
                  </span>
                </label>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Link Queue Builder & Saved Lists Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left 7 Cols: Multi-URL Input & Bulk Paste */}
        <div className="lg:col-span-7 p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-100">
                1. Add Multiple Links (Up to 50 URLs)
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Paste multiple URLs at once or grab pages from a domain above to check CTAs, images, hosting, and CSS/JS errors.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowBulkPaste(!showBulkPaste)}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition-colors whitespace-nowrap shrink-0"
            >
              {showBulkPaste ? 'Hide Bulk Paste' : 'Bulk Paste Links'}
            </button>
          </div>

          {showBulkPaste && (
            <div className="space-y-2.5">
              <textarea
                rows={4}
                value={bulkPasteInput}
                onChange={(e) => setBulkPasteInput(e.target.value)}
                placeholder={
                  'Paste 5-10 URLs (one per line or comma separated):\nhttps://example.com\nhttps://example.com/pricing\nhttps://example.com/contact'
                }
                className="w-full rounded-xl bg-slate-950 border border-slate-700 focus:border-sky-500 px-3.5 py-2.5 text-xs font-mono text-slate-100 placeholder-slate-500 focus:outline-none"
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] text-slate-400">
                  Max 50 links per queue · Duplicate URLs skipped automatically
                </span>
                <button
                  type="button"
                  onClick={handleAddBulkUrls}
                  disabled={!bulkPasteInput.trim()}
                  className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-40 text-white text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Pasted Links to List</span>
                </button>
              </div>
            </div>
          )}

          {/* Single URL Quick Add */}
          <form onSubmit={handleAddSingleUrl} className="flex items-center gap-2">
            <div className="flex-1 flex items-center gap-2 bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 focus-within:border-sky-500">
              <Link2 className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="text"
                value={singleUrlInput}
                onChange={(e) => setSingleUrlInput(e.target.value)}
                placeholder="https://yourclientpage.com/landing"
                className="w-full bg-transparent text-xs font-mono text-slate-100 placeholder-slate-500 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={!singleUrlInput.trim()}
              className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-100 text-xs font-semibold border border-slate-700 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Link</span>
            </button>
          </form>

          {/* Saved Reusable Link Lists */}
          <div className="pt-4 border-t border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <FolderOpen className="w-3.5 h-3.5 text-amber-400" />
                <span>Saved Link Lists ({savedLists.length})</span>
              </span>
              {activeListId && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveListId('');
                    setNewListName('');
                  }}
                  className="text-[11px] text-slate-400 hover:text-slate-200"
                >
                  Save as New List
                </button>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={newListName}
                onChange={(e) => setNewListName(e.target.value)}
                placeholder="List name (e.g. Client Funnel Pages)"
                className="flex-1 rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
              />
              <button
                type="button"
                onClick={handleSaveCurrentList}
                disabled={queue.length === 0}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <FolderPlus className="w-3.5 h-3.5" />
                <span>{activeListId ? 'Update Saved List' : 'Save Current List'}</span>
              </button>
            </div>

            {savedLists.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {savedLists.map((list, idx) => (
                  <div
                    key={`${list.id}-${idx}`}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs ${
                      activeListId === list.id
                        ? 'bg-indigo-600/20 border-indigo-500/50 text-indigo-200'
                        : 'bg-slate-950 border-slate-800 text-slate-300'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleLoadSavedList(list.id)}
                      className="font-medium hover:text-white truncate max-w-[180px]"
                    >
                      {list.name} ({list.urls.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteSavedList(list.id)}
                      aria-label={`Delete ${list.name}`}
                      className="text-slate-500 hover:text-rose-400"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right 5 Cols: Active Link Queue & Run Controls */}
        <div className="lg:col-span-5 p-6 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ListChecks className="w-4 h-4 text-sky-400" />
                <h2 className="text-base font-bold text-slate-100">
                  2. Test Queue ({selectedQueueCount}/{queue.length})
                </h2>
              </div>
              <div className="flex items-center gap-2 text-[11px]">
                <button
                  type="button"
                  onClick={() => handleToggleAllQueue(true)}
                  className="text-sky-400 hover:text-sky-300"
                >
                  Select All
                </button>
                <span className="text-slate-600">·</span>
                <button
                  type="button"
                  onClick={() => setQueue([])}
                  className="text-rose-400 hover:text-rose-300"
                >
                  Clear
                </button>
              </div>
            </div>

            {queue.length === 0 ? (
              <div className="p-6 rounded-xl bg-slate-950 border border-slate-800 text-center space-y-2">
                <p className="text-xs text-slate-400">
                  Your link queue is empty. Paste 5–10 links on the left or add a URL to start.
                </p>
              </div>
            ) : (
              <div className="max-h-60 overflow-y-auto space-y-1.5 pr-1">
                {queue.map((item, idx) => (
                  <div
                    key={`${item.id}-${idx}`}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs"
                  >
                    <label className="flex items-center gap-2.5 min-w-0 flex-1 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={item.selected}
                        onChange={() => handleToggleQueueItem(item.id)}
                        className="rounded border-slate-700 bg-slate-900 text-sky-500 focus:ring-0"
                      />
                      <span className="text-slate-500 font-mono tabular-nums w-5 shrink-0">
                        {idx + 1}.
                      </span>
                      <span className="font-mono text-slate-200 truncate">{item.url}</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => handleRemoveQueueItem(item.id)}
                      aria-label={`Remove ${item.url}`}
                      className="text-slate-500 hover:text-rose-400 shrink-0 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-3 pt-2 border-t border-slate-800">
            <div className="text-[11px] text-slate-400 leading-relaxed">
              Checks: CTA Redirects · Image Load & Section Error Codes · Domain & Hosting Status · CSS & JS Errors
            </div>
            <button
              type="button"
              onClick={handleRunBatchTest}
              disabled={isTesting || selectedQueueCount === 0}
              className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-500 hover:to-indigo-500 disabled:opacity-40 text-white text-xs sm:text-sm font-bold transition-all shadow-lg shadow-sky-600/20 flex items-center justify-center gap-2"
            >
              {isTesting ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>
                    Testing {progress.done}/{progress.total} Links...
                  </span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-current" />
                  <span>Run Multi-Link QA Test ({selectedQueueCount} Links)</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Live Progress Bar */}
      {isTesting && (
        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-200 font-semibold">
              Scanning: <span className="font-mono text-sky-400">{progress.currentUrl}</span>
            </span>
            <span className="font-mono tabular-nums text-slate-300">
              {progress.done} / {progress.total}
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-950 overflow-hidden">
            <div
              className="h-full bg-sky-500 transition-all duration-300"
              style={{
                width: `${progress.total > 0 ? Math.round((progress.done / progress.total) * 100) : 0}%`,
              }}
            />
          </div>
        </div>
      )}

      {/* Saved QA Reports History Strip */}
      {savedReports.length > 0 && (
        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-200 flex items-center gap-2">
              <Clock className="w-3.5 h-3.5 text-sky-400" />
              <span>Saved QA Reports ({savedReports.length})</span>
            </span>
            <span className="text-[11px] text-slate-400">
              Click any saved report to view results or export PDF
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {savedReports.map((rep, idx) => (
              <div
                key={`${rep.id}-${idx}`}
                className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs"
              >
                <button
                  type="button"
                  onClick={() => handleLoadSavedReport(rep)}
                  className="text-left hover:text-white text-slate-200 font-medium flex items-center gap-2"
                >
                  <span className="truncate max-w-[180px]">{rep.title}</span>
                  <span className="text-[11px] font-mono tabular-nums text-slate-400">
                    {rep.totalLinks} links · {rep.passCount}P/{rep.warningCount}W/{rep.failCount}F
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportMultiLinkQaPdf(
                      rep.results,
                      rep.title,
                      rep.tasks || generateTasksFromQaResults(rep.results),
                      agencyBranding?.agencyName
                    )
                  }
                  title="Download PDF"
                  className="text-emerald-400 hover:text-emerald-300 p-0.5"
                >
                  <FileDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteSavedReport(rep.id)}
                  title="Delete report"
                  className="text-slate-500 hover:text-rose-400 p-0.5"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Results, Site Optimization Report, Client Tasks & Export Section */}
      {results.length > 0 && (
        <div className="space-y-6">
          {/* Report Controls, Save, Client Sharing & Convert to Project */}
          <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div className="flex-1 space-y-1">
                <div className="text-xs font-semibold text-slate-400">
                  Report & Optimization Plan Title (Client-Ready)
                </div>
                <input
                  type="text"
                  value={reportTitle}
                  onChange={(e) => setReportTitle(e.target.value)}
                  placeholder="e.g. Client Website Optimization & QA Audit"
                  className="w-full max-w-lg rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm font-semibold text-slate-100 placeholder-slate-500 focus:outline-none focus:border-sky-500"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleSaveQaReport}
                  className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Report & Tasks</span>
                </button>

                <button
                  type="button"
                  onClick={handleExportPdf}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <FileDown className="w-3.5 h-3.5" />
                  <span>Export PDF</span>
                </button>

                <button
                  type="button"
                  onClick={handleExportClientHtml}
                  className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-semibold border border-slate-700 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <FileCode2 className="w-3.5 h-3.5 text-sky-400" />
                  <span>Client HTML Report</span>
                </button>

                <button
                  type="button"
                  onClick={handleCopyClientSummary}
                  className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-semibold border border-slate-700 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  {copiedSummary ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-amber-400" />
                  )}
                  <span>{copiedSummary ? 'Copied!' : 'Copy Client Summary'}</span>
                </button>

                {targetProject && onApplyQaToProject && (
                  <button
                    type="button"
                    onClick={handleSyncQaToTargetProject}
                    className="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Sync to "{targetProject.name}"</span>
                  </button>
                )}

                {onCreateProjectFromQa && (
                  <button
                    type="button"
                    onClick={handleConvertQaToProject}
                    className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <Briefcase className="w-3.5 h-3.5" />
                    <span>Create New Project</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Full Website Optimization Scorecard */}
          <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-2xl bg-slate-950 border border-slate-700 flex flex-col items-center justify-center shrink-0">
                  <span
                    className={`text-2xl font-bold font-mono tabular-nums ${
                      siteOptimization.overallScore >= 85
                        ? 'text-emerald-400'
                        : siteOptimization.overallScore >= 65
                        ? 'text-amber-400'
                        : 'text-rose-400'
                    }`}
                  >
                    {siteOptimization.overallScore}
                  </span>
                  <span className="text-[10px] font-bold text-slate-400 uppercase">
                    Grade {siteOptimization.grade}
                  </span>
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-sky-400" />
                    <span>Full Website Optimization Report</span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Aggregated across {siteOptimization.totalPagesTested} tested page(s) ·{' '}
                    {qaTasks.filter((t) => t.status !== 'done').length} open optimization task(s) · Avg Latency:{' '}
                    {siteOptimization.avgResponseTimeMs !== null
                      ? `${siteOptimization.avgResponseTimeMs} ms`
                      : 'N/A'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-950 border border-slate-800 text-xs self-start md:self-auto">
                <button
                  type="button"
                  onClick={() => setResultsSectionTab('matrix')}
                  className={`px-3.5 py-1.5 rounded-lg font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    resultsSectionTab === 'matrix'
                      ? 'bg-sky-600 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Page-by-Page Matrix ({results.length})
                </button>
                <button
                  type="button"
                  onClick={() => setResultsSectionTab('tasks')}
                  className={`px-3.5 py-1.5 rounded-lg font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                    resultsSectionTab === 'tasks'
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <ClipboardList className="w-3.5 h-3.5" />
                  <span>Client & Dev Tasks ({qaTasks.length})</span>
                </button>
              </div>
            </div>

            {/* 5 Category Optimization Bars */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {[
                { label: 'Domain, Hosting & SSL', score: siteOptimization.hostingSslScore },
                { label: 'CTA Redirects', score: siteOptimization.ctaScore },
                { label: 'Images & Section DOM', score: siteOptimization.mediaLayoutScore },
                { label: 'CSS & JS Code', score: siteOptimization.codeScore },
                { label: 'SEO Image Alt Tags', score: siteOptimization.seoAltScore },
              ].map((cat) => (
                <div key={cat.label} className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-400 truncate pr-1">{cat.label}</span>
                    <span className="font-mono font-bold tabular-nums text-slate-100">
                      {cat.score}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        cat.score >= 85
                          ? 'bg-emerald-500'
                          : cat.score >= 65
                          ? 'bg-amber-500'
                          : 'bg-rose-500'
                      }`}
                      style={{ width: `${cat.score}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 6 Aggregate Summary KPIs */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
              <div className="text-xs text-slate-400">Links Tested</div>
              <div className="text-xl font-bold font-mono tabular-nums text-slate-100 mt-1">
                {results.length}
              </div>
            </div>
            <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
              <div className="text-xs text-slate-400">Passed / Warn</div>
              <div className="text-xl font-bold font-mono tabular-nums text-emerald-400 mt-1">
                {passCount} / <span className="text-amber-400">{warnCount}</span>
              </div>
            </div>
            <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
              <div className="text-xs text-slate-400">Failed Pages</div>
              <div className="text-xl font-bold font-mono tabular-nums text-rose-400 mt-1">
                {failCount}
              </div>
            </div>
            <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
              <div className="text-xs text-slate-400">Broken / Dead CTAs</div>
              <div className="text-xl font-bold font-mono tabular-nums text-amber-400 mt-1">
                {totalBrokenCtas}
              </div>
            </div>
            <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
              <div className="text-xs text-slate-400">Img & Section Errors</div>
              <div className="text-xl font-bold font-mono tabular-nums text-rose-400 mt-1">
                {totalBrokenImagesAndSections}
              </div>
            </div>
            <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
              <div className="text-xs text-slate-400">CSS & JS Errors</div>
              <div className="text-xl font-bold font-mono tabular-nums text-rose-400 mt-1">
                {totalCodeErrors}
              </div>
            </div>
          </div>

          {/* CLIENT & DEV ACTION TASKS VIEW */}
          {resultsSectionTab === 'tasks' && (
            <div className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden">
              <div className="p-5 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                    <ClipboardList className="w-4 h-4 text-indigo-400" />
                    <span>Prioritized Client Optimization & Dev Tasks ({qaTasks.length})</span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Auto-generated from failed/warning checks across all tested domain pages. Track progress, add custom tasks, or export to PDF/HTML.
                  </p>
                </div>
              </div>

              {/* Quick Add Custom Task Bar */}
              <form
                onSubmit={handleAddCustomTask}
                className="p-4 bg-slate-950/60 border-b border-slate-800 grid grid-cols-1 md:grid-cols-12 gap-2.5 text-xs"
              >
                <input
                  type="text"
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  placeholder="Add custom client or developer task..."
                  className="md:col-span-5 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 focus:border-indigo-500 text-slate-100 placeholder-slate-500 focus:outline-none"
                />
                <input
                  type="text"
                  value={newTaskFix}
                  onChange={(e) => setNewTaskFix(e.target.value)}
                  placeholder="Recommended action / fix details..."
                  className="md:col-span-4 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 focus:border-indigo-500 text-slate-100 placeholder-slate-500 focus:outline-none"
                />
                <select
                  value={newTaskPriority}
                  onChange={(e) => setNewTaskPriority(e.target.value as QaTaskPriority)}
                  className="md:col-span-1 px-2 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-200 focus:outline-none"
                >
                  <option value="Critical">Critical</option>
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
                <button
                  type="submit"
                  disabled={!newTaskTitle.trim()}
                  className="md:col-span-2 px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Task</span>
                </button>
              </form>

              {qaTasks.length === 0 ? (
                <div className="p-8 text-center text-xs text-emerald-400">
                  Zero issues found across tested pages — your site passes all automated QA checks!
                </div>
              ) : (
                <div className="divide-y divide-slate-800">
                  {qaTasks.map((task, idx) => (
                    <div
                      key={`${task.id}-${idx}`}
                      className={`p-4 flex flex-col md:flex-row md:items-start justify-between gap-4 text-xs ${
                        task.status === 'done' ? 'opacity-60 bg-slate-950/30' : ''
                      }`}
                    >
                      <div className="space-y-1.5 flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`font-bold uppercase text-[11px] ${
                              task.priority === 'Critical'
                                ? 'text-rose-400'
                                : task.priority === 'High'
                                ? 'text-amber-400'
                                : task.priority === 'Medium'
                                ? 'text-sky-400'
                                : 'text-slate-400'
                            }`}
                          >
                            {task.priority}
                          </span>
                          <span className="text-slate-600">·</span>
                          <span className="text-indigo-400 font-medium">{task.category}</span>
                          <span className="text-slate-600">·</span>
                          <span className="text-slate-400 font-mono text-[11px]">
                            {task.affectedUrls.length} page(s)
                          </span>
                        </div>
                        <div
                          className={`font-semibold text-sm ${
                            task.status === 'done'
                              ? 'line-through text-slate-400'
                              : 'text-slate-100'
                          }`}
                        >
                          {task.title}
                        </div>
                        <p className="text-slate-400 leading-relaxed">{task.description}</p>
                        <div className="text-emerald-400/90">
                          Recommended Fix: <span className="text-slate-300">{task.recommendedFix}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleCycleTaskStatus(task.id)}
                          className={`px-3 py-1.5 rounded-lg font-semibold border transition-colors whitespace-nowrap ${
                            task.status === 'done'
                              ? 'bg-emerald-600/20 border-emerald-500/40 text-emerald-300'
                              : task.status === 'in_progress'
                              ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                              : 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700'
                          }`}
                        >
                          {task.status === 'done'
                            ? 'Done'
                            : task.status === 'in_progress'
                            ? 'In Progress'
                            : 'To Do'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteTask(task.id)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-800"
                          title="Remove task"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* PAGE-BY-PAGE QA MATRIX & INSPECTOR */}
          {resultsSectionTab === 'matrix' && (
          <div className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden">
            <div className="px-4 py-3 bg-slate-950/60 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-300">
                Audited Pages Matrix ({filteredResults.length})
              </span>
              <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-950 border border-slate-800 text-xs">
                {(
                  [
                    { id: 'all', label: `All (${results.length})` },
                    { id: 'pass', label: `Passed (${passCount})` },
                    { id: 'warning', label: `Warn (${warnCount})` },
                    { id: 'fail', label: `Failed (${failCount})` },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setStatusFilter(tab.id)}
                    className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      statusFilter === tab.id
                        ? 'bg-slate-800 text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950 border-b border-slate-800 text-slate-400">
                  <tr>
                    <th className="py-3 px-4 font-semibold">URL & Page</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold">Domain & Hosting</th>
                    <th className="py-3 px-4 font-semibold">CTA Redirects</th>
                    <th className="py-3 px-4 font-semibold">Images & Sections</th>
                    <th className="py-3 px-4 font-semibold">CSS & JS Errors</th>
                    <th className="py-3 px-4 font-semibold text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {filteredResults.map((res, rIdx) => {
                    const isExpanded = expandedId === res.id;
                    const activeDetailTab: DetailSubTab = detailTabById[res.id] || 'cta';
                    const imgFilter = imageFilterById[res.id] || 'all';
                    const codeErrTotal =
                      res.codeSummary.stylesheetsBroken +
                      res.codeSummary.scriptsBroken +
                      res.codeSummary.inlineJsErrors +
                      res.codeSummary.cssErrors;

                    return (
                      <React.Fragment key={`${res.id}-${rIdx}`}>
                        <tr
                          onClick={() => setExpandedId(isExpanded ? null : res.id)}
                          className="hover:bg-slate-800/40 cursor-pointer transition-colors"
                        >
                          <td className="py-3 px-4 max-w-[240px]">
                            <div className="font-semibold text-slate-100 truncate">
                              {res.pageTitle || res.domainHosting.hostname}
                            </div>
                            <div className="font-mono text-[11px] text-slate-400 truncate mt-0.5">
                              {res.inputUrl}
                            </div>
                          </td>

                          <td className="py-3 px-4 whitespace-nowrap">
                            {res.overallStatus === 'pass' ? (
                              <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-400">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Pass</span>
                              </span>
                            ) : res.overallStatus === 'warning' ? (
                              <span className="inline-flex items-center gap-1.5 font-semibold text-amber-400">
                                <AlertTriangle className="w-3.5 h-3.5" />
                                <span>Warning</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 font-semibold text-rose-400">
                                <XCircle className="w-3.5 h-3.5" />
                                <span>Fail</span>
                              </span>
                            )}
                          </td>

                          <td className="py-3 px-4 whitespace-nowrap">
                            <div className="text-slate-200 font-medium">
                              {res.domainHosting.domainStatus}
                            </div>
                            <div className="text-[11px] text-slate-400 font-mono tabular-nums mt-0.5">
                              Hosting: {res.domainHosting.hostingStatus}
                              {res.httpStatus ? ` · HTTP ${res.httpStatus}` : ''}
                            </div>
                          </td>

                          <td className="py-3 px-4 whitespace-nowrap font-mono tabular-nums">
                            <div className="text-slate-200">
                              {res.ctaSummary.redirectingCount}/{res.ctaSummary.total} redirecting
                            </div>
                            <div
                              className={`text-[11px] mt-0.5 ${
                                res.ctaSummary.brokenOrMissingCount > 0
                                  ? 'text-rose-400'
                                  : 'text-emerald-400'
                              }`}
                            >
                              {res.ctaSummary.brokenOrMissingCount} broken/dead
                              {(res.ctaSummary.skippedSectionCount || 0) > 0
                                ? ` · ${res.ctaSummary.skippedSectionCount} section skipped`
                                : ''}
                            </div>
                          </td>

                          <td className="py-3 px-4 whitespace-nowrap font-mono tabular-nums">
                            <div className="text-slate-200">
                              {res.imageSummary.loadedCount}/{res.imageSummary.total} loaded
                            </div>
                            <div
                              className={`text-[11px] mt-0.5 ${
                                res.imageSummary.brokenCount + res.imageSummary.sectionErrors.length > 0
                                  ? 'text-rose-400'
                                  : 'text-emerald-400'
                              }`}
                            >
                              {res.imageSummary.brokenCount} broken img · {res.imageSummary.sectionErrors.length} sec err
                            </div>
                          </td>

                          <td className="py-3 px-4 whitespace-nowrap font-mono tabular-nums">
                            <div
                              className={`font-semibold ${
                                codeErrTotal > 0 ? 'text-rose-400' : 'text-emerald-400'
                              }`}
                            >
                              {codeErrTotal} error{codeErrTotal === 1 ? '' : 's'}
                            </div>
                            <div className="text-[11px] text-slate-400 mt-0.5">
                              {res.codeSummary.stylesheetsTotal} CSS · {res.codeSummary.scriptsTotal} JS
                            </div>
                          </td>

                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setExpandedId(isExpanded ? null : res.id);
                              }}
                              className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium inline-flex items-center gap-1"
                            >
                              <span>{isExpanded ? 'Hide' : 'Inspect'}</span>
                              {isExpanded ? (
                                <ChevronUp className="w-3.5 h-3.5" />
                              ) : (
                                <ChevronDown className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </td>
                        </tr>

                        {/* Expanded Per-URL 4-Check Detail Inspector */}
                        {isExpanded && (
                          <tr>
                            <td colSpan={7} className="bg-slate-950/80 p-5 border-t border-slate-800">
                              <div className="space-y-4">
                                {res.fetchError && (
                                  <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
                                    Fetch Error: {res.fetchError}
                                  </div>
                                )}

                                {/* Sub-navigation Tabs for the 4 Mandatory Test Categories */}
                                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    {(
                                      [
                                        {
                                          id: 'cta',
                                          label: `1. CTA Redirects (${res.ctaSummary.total})`,
                                          icon: MousePointerClick,
                                        },
                                        {
                                          id: 'images',
                                          label: `2. Images & Section Errors (${res.imageSummary.total})`,
                                          icon: ImageIcon,
                                        },
                                        {
                                          id: 'domain',
                                          label: '3. Domain & Hosting',
                                          icon: Server,
                                        },
                                        {
                                          id: 'code',
                                          label: `4. CSS & JS Errors (${res.codeSummary.errors.length})`,
                                          icon: Code2,
                                        },
                                      ] as const
                                    ).map((tab) => {
                                      const Icon = tab.icon;
                                      const active = activeDetailTab === tab.id;
                                      return (
                                        <button
                                          key={tab.id}
                                          type="button"
                                          onClick={() =>
                                            setDetailTabById((prev) => ({
                                              ...prev,
                                              [res.id]: tab.id,
                                            }))
                                          }
                                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                                            active
                                              ? 'bg-sky-600 text-white'
                                              : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
                                          }`}
                                        >
                                          <Icon className="w-3.5 h-3.5" />
                                          <span>{tab.label}</span>
                                        </button>
                                      );
                                    })}
                                  </div>

                                  <a
                                    href={res.finalUrl || res.inputUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-xs text-sky-400 hover:text-sky-300 flex items-center gap-1"
                                  >
                                    <span>Open Live URL</span>
                                    <ExternalLink className="w-3 h-3" />
                                  </a>
                                </div>

                                {/* TAB 1: CTA & Redirect Links */}
                                {activeDetailTab === 'cta' && (
                                  <div className="space-y-3">
                                    {(res.ctaSummary.skippedSectionCount || 0) > 0 && (
                                      <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-400">
                                        {res.ctaSummary.skippedSectionCount} in-page section redirection anchor(s) (<span className="font-mono text-slate-300">#section</span>) skipped from redirect validation.
                                      </div>
                                    )}

                                    {res.ctaSummary.items.length === 0 ? (
                                      <p className="text-xs text-slate-400">
                                        No external/page CTA redirect elements extracted (page unreachable, empty HTML, or only section anchors present).
                                      </p>
                                    ) : (
                                      <div className="overflow-x-auto rounded-xl border border-slate-800">
                                        <table className="w-full text-left text-xs">
                                          <thead className="bg-slate-900 text-slate-400 border-b border-slate-800">
                                            <tr>
                                              <th className="py-2 px-3">CTA Text</th>
                                              <th className="py-2 px-3">Tag</th>
                                              <th className="py-2 px-3">Href / Target</th>
                                              <th className="py-2 px-3">Final Destination</th>
                                              <th className="py-2 px-3">HTTP</th>
                                              <th className="py-2 px-3">Redirect Check</th>
                                              <th className="py-2 px-3 text-right">Manual Check</th>
                                            </tr>
                                          </thead>
                                          <tbody className="divide-y divide-slate-800">
                                            {res.ctaSummary.items.map((cta, idx) => {
                                              const openableUrl =
                                                cta.finalUrl && /^https?:\/\//i.test(cta.finalUrl)
                                                  ? cta.finalUrl
                                                  : cta.resolvedUrl && /^https?:\/\//i.test(cta.resolvedUrl)
                                                  ? cta.resolvedUrl
                                                  : null;

                                              return (
                                                <tr key={idx} className="hover:bg-slate-900/50">
                                                  <td className="py-2 px-3 font-medium text-slate-100 max-w-[170px] truncate">
                                                    {cta.text}
                                                  </td>
                                                  <td className="py-2 px-3 font-mono text-slate-400 uppercase">
                                                    {cta.tag}
                                                  </td>
                                                  <td className="py-2 px-3 font-mono text-slate-300 max-w-[170px] truncate">
                                                    {cta.href}
                                                  </td>
                                                  <td className="py-2 px-3 font-mono text-slate-400 max-w-[190px] truncate">
                                                    {cta.finalUrl || '-'}
                                                  </td>
                                                  <td className="py-2 px-3 font-mono tabular-nums text-slate-200">
                                                    {cta.statusCode ?? '-'}
                                                  </td>
                                                  <td className="py-2 px-3">
                                                    <span
                                                      className={`inline-flex items-center gap-1 font-medium ${
                                                        cta.status === 'pass'
                                                          ? 'text-emerald-400'
                                                          : cta.status === 'warning'
                                                          ? 'text-amber-400'
                                                          : 'text-rose-400'
                                                      }`}
                                                    >
                                                      {cta.status === 'pass' ? (
                                                        <CheckCircle2 className="w-3 h-3 shrink-0" />
                                                      ) : cta.status === 'warning' ? (
                                                        <AlertTriangle className="w-3 h-3 shrink-0" />
                                                      ) : (
                                                        <XCircle className="w-3 h-3 shrink-0" />
                                                      )}
                                                      <span>{cta.note}</span>
                                                    </span>
                                                  </td>
                                                  <td className="py-2 px-3 text-right whitespace-nowrap">
                                                    {openableUrl ? (
                                                      <a
                                                        href={openableUrl}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        onClick={(e) => e.stopPropagation()}
                                                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                                                          cta.isRazorpay
                                                            ? 'bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30'
                                                            : 'bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-700'
                                                        }`}
                                                      >
                                                        <span>{cta.isRazorpay ? 'Open Razorpay' : 'Open Link'}</span>
                                                        <ExternalLink className="w-3 h-3" />
                                                      </a>
                                                    ) : (
                                                      <span className="text-slate-600 text-[11px]">-</span>
                                                    )}
                                                  </td>
                                                </tr>
                                              );
                                            })}
                                          </tbody>
                                        </table>
                                      </div>
                                    )}
                                  </div>
                                )}

                                {/* TAB 2: Images & Section Error Codes */}
                                {activeDetailTab === 'images' && (
                                  <div className="space-y-4">
                                    {/* Section Errors */}
                                    <div className="space-y-2">
                                      <h4 className="text-xs font-bold text-slate-200">
                                        DOM Section Error Code Scan ({res.imageSummary.sectionErrors.length} Found)
                                      </h4>
                                      {res.imageSummary.sectionErrors.length === 0 ? (
                                        <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-300 flex items-center gap-2">
                                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                                          <span>
                                            No visible error codes (404, 500, Fatal Error, NaN, etc.) found in page sections.
                                          </span>
                                        </div>
                                      ) : (
                                        <div className="space-y-2">
                                          {res.imageSummary.sectionErrors.map((sec, idx) => (
                                            <div
                                              key={idx}
                                              className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs space-y-1"
                                            >
                                              <div className="font-bold text-rose-300">
                                                Section {sec.section} — Detected: {sec.errorCodeOrType}
                                              </div>
                                              <div className="font-mono text-[11px] text-slate-300">
                                                "{sec.snippet}"
                                              </div>
                                            </div>
                                          ))}
                                        </div>
                                      )}
                                    </div>

                                    {/* Images List */}
                                    <div className="space-y-2">
                                      <div className="flex items-center justify-between">
                                        <h4 className="text-xs font-bold text-slate-200">
                                          Image Assets ({res.imageSummary.loadedCount}/{res.imageSummary.total} Loaded ·{' '}
                                          {res.imageSummary.missingAltCount} Missing Alt)
                                        </h4>
                                        <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-lg border border-slate-800 text-[11px]">
                                          <button
                                            type="button"
                                            onClick={() =>
                                              setImageFilterById((p) => ({ ...p, [res.id]: 'all' }))
                                            }
                                            className={`px-2.5 py-1 rounded ${
                                              imgFilter === 'all' ? 'bg-slate-800 text-white' : 'text-slate-400'
                                            }`}
                                          >
                                            All ({res.imageSummary.items.length})
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() =>
                                              setImageFilterById((p) => ({ ...p, [res.id]: 'broken' }))
                                            }
                                            className={`px-2.5 py-1 rounded ${
                                              imgFilter === 'broken'
                                                ? 'bg-rose-600 text-white'
                                                : 'text-slate-400'
                                            }`}
                                          >
                                            Broken ({res.imageSummary.brokenCount})
                                          </button>
                                        </div>
                                      </div>

                                      {res.imageSummary.items.length === 0 ? (
                                        <p className="text-xs text-slate-400">No images detected in HTML.</p>
                                      ) : (
                                        <div className="overflow-x-auto rounded-xl border border-slate-800 max-h-72 overflow-y-auto">
                                          <table className="w-full text-left text-xs">
                                            <thead className="bg-slate-900 text-slate-400 border-b border-slate-800 sticky top-0">
                                              <tr>
                                                <th className="py-2 px-3">Image URL</th>
                                                <th className="py-2 px-3">Source</th>
                                                <th className="py-2 px-3">HTTP / Type</th>
                                                <th className="py-2 px-3">Status</th>
                                              </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-800">
                                              {res.imageSummary.items
                                                .filter((img) => (imgFilter === 'broken' ? !img.loaded : true))
                                                .map((img, idx) => (
                                                  <tr key={idx} className="hover:bg-slate-900/50">
                                                    <td className="py-2 px-3 font-mono text-slate-300 max-w-[300px] truncate">
                                                      {img.url}
                                                    </td>
                                                    <td className="py-2 px-3 text-slate-400">{img.sourceType}</td>
                                                    <td className="py-2 px-3 font-mono text-slate-400">
                                                      {img.statusCode ?? '-'} · {img.contentType || '-'}
                                                    </td>
                                                    <td className="py-2 px-3">
                                                      {img.loaded ? (
                                                        <span className="text-emerald-400 font-medium inline-flex items-center gap-1">
                                                          <CheckCircle2 className="w-3 h-3" />
                                                          <span>Loaded</span>
                                                        </span>
                                                      ) : (
                                                        <span className="text-rose-400 font-medium inline-flex items-center gap-1">
                                                          <XCircle className="w-3 h-3" />
                                                          <span>{img.errorReason || 'Broken'}</span>
                                                        </span>
                                                      )}
                                                    </td>
                                                  </tr>
                                                ))}
                                            </tbody>
                                          </table>
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                )}

                                {/* TAB 3: Domain & Hosting Availability */}
                                {activeDetailTab === 'domain' && (
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                                    <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2.5">
                                      <div className="flex items-center justify-between">
                                        <span className="font-bold text-slate-200 flex items-center gap-1.5">
                                          <Globe className="w-4 h-4 text-sky-400" />
                                          <span>Domain Availability & DNS</span>
                                        </span>
                                        <span
                                          className={`font-semibold ${
                                            res.domainHosting.domainStatus === 'Active (Registered)'
                                              ? 'text-emerald-400'
                                              : res.domainHosting.domainAvailable
                                              ? 'text-amber-400'
                                              : 'text-rose-400'
                                          }`}
                                        >
                                          {res.domainHosting.domainStatus}
                                        </span>
                                      </div>
                                      <div className="space-y-1 text-slate-400">
                                        <div>
                                          Root Domain:{' '}
                                          <span className="font-mono text-slate-200">
                                            {res.domainHosting.rootDomain}
                                          </span>
                                        </div>
                                        <div>
                                          Registration:{' '}
                                          <span className="text-slate-200">
                                            {res.domainHosting.domainAvailable
                                              ? 'Available to Register (Unregistered)'
                                              : 'Registered / In Use'}
                                          </span>
                                        </div>
                                        {res.domainHosting.registrar && (
                                          <div>
                                            Registrar:{' '}
                                            <span className="text-slate-200">{res.domainHosting.registrar}</span>
                                          </div>
                                        )}
                                        <div>
                                          IP Addresses:{' '}
                                          <span className="font-mono text-slate-200">
                                            {res.domainHosting.ipAddresses.length > 0
                                              ? res.domainHosting.ipAddresses.join(', ')
                                              : 'None resolved'}
                                          </span>
                                        </div>
                                        <div>
                                          Nameservers:{' '}
                                          <span className="font-mono text-slate-200">
                                            {res.domainHosting.nameservers.length > 0
                                              ? res.domainHosting.nameservers.join(', ')
                                              : 'None found'}
                                          </span>
                                        </div>
                                      </div>
                                    </div>

                                    <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2.5">
                                      <div className="flex items-center justify-between">
                                        <span className="font-bold text-slate-200 flex items-center gap-1.5">
                                          <Server className="w-4 h-4 text-indigo-400" />
                                          <span>Hosting & SSL Status</span>
                                        </span>
                                        <span
                                          className={`font-semibold ${
                                            res.domainHosting.hostingAvailable
                                              ? 'text-emerald-400'
                                              : 'text-rose-400'
                                          }`}
                                        >
                                          {res.domainHosting.hostingStatus}
                                        </span>
                                      </div>
                                      <div className="space-y-1 text-slate-400">
                                        <div>
                                          Hosting / CDN Provider:{' '}
                                          <span className="text-slate-200 font-medium">
                                            {res.domainHosting.hostingProvider}
                                          </span>
                                        </div>
                                        <div>
                                          SSL / HTTPS:{' '}
                                          <span
                                            className={`inline-flex items-center gap-1 font-medium ${
                                              res.domainHosting.sslValid ? 'text-emerald-400' : 'text-rose-400'
                                            }`}
                                          >
                                            {res.domainHosting.sslValid ? (
                                              <>
                                                <ShieldCheck className="w-3.5 h-3.5" />
                                                <span>Valid HTTPS Active</span>
                                              </>
                                            ) : (
                                              <>
                                                <ShieldAlert className="w-3.5 h-3.5" />
                                                <span>No Valid HTTPS</span>
                                              </>
                                            )}
                                          </span>
                                        </div>
                                        <div>
                                          HTTP Status Code:{' '}
                                          <span className="font-mono tabular-nums text-slate-200">
                                            {res.domainHosting.httpStatus ?? 'N/A'}
                                          </span>
                                        </div>
                                        <div>
                                          Response Time:{' '}
                                          <span className="font-mono tabular-nums text-slate-200">
                                            {res.domainHosting.responseTimeMs !== null
                                              ? `${res.domainHosting.responseTimeMs} ms`
                                              : 'Timeout / Unreachable'}
                                          </span>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                )}

                                {/* TAB 4: CSS & JS Errors */}
                                {activeDetailTab === 'code' && (
                                  <div className="space-y-3">
                                    <div className="flex flex-wrap gap-4 text-xs text-slate-300 font-mono tabular-nums">
                                      <span>Stylesheets: {res.codeSummary.stylesheetsTotal}</span>
                                      <span
                                        className={
                                          res.codeSummary.stylesheetsBroken > 0
                                            ? 'text-rose-400'
                                            : 'text-emerald-400'
                                        }
                                      >
                                        Broken CSS: {res.codeSummary.stylesheetsBroken}
                                      </span>
                                      <span>Scripts: {res.codeSummary.scriptsTotal}</span>
                                      <span
                                        className={
                                          res.codeSummary.scriptsBroken > 0
                                            ? 'text-rose-400'
                                            : 'text-emerald-400'
                                        }
                                      >
                                        Broken JS: {res.codeSummary.scriptsBroken}
                                      </span>
                                      <span
                                        className={
                                          res.codeSummary.inlineJsErrors > 0
                                            ? 'text-rose-400'
                                            : 'text-emerald-400'
                                        }
                                      >
                                        Inline JS Syntax Errors: {res.codeSummary.inlineJsErrors}
                                      </span>
                                      <span>Mixed Content: {res.codeSummary.mixedContentCount}</span>
                                    </div>

                                    {res.codeSummary.errors.length === 0 ? (
                                      <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-300 flex items-center gap-2">
                                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                                        <span>
                                          Zero broken CSS files, broken JS bundles, or inline script syntax errors detected.
                                        </span>
                                      </div>
                                    ) : (
                                      <div className="overflow-x-auto rounded-xl border border-slate-800">
                                        <table className="w-full text-left text-xs">
                                          <thead className="bg-slate-900 text-slate-400 border-b border-slate-800">
                                            <tr>
                                              <th className="py-2 px-3">Type</th>
                                              <th className="py-2 px-3">Severity</th>
                                              <th className="py-2 px-3">Source</th>
                                              <th className="py-2 px-3">Error Details</th>
                                            </tr>
                                          </thead>
                                          <tbody className="divide-y divide-slate-800">
                                            {res.codeSummary.errors.map((err, idx) => (
                                              <tr key={idx} className="hover:bg-slate-900/50">
                                                <td className="py-2 px-3 font-mono font-bold text-slate-200">
                                                  {err.type}
                                                </td>
                                                <td className="py-2 px-3">
                                                  <span
                                                    className={`font-semibold ${
                                                      err.severity === 'Critical'
                                                        ? 'text-rose-400'
                                                        : 'text-amber-400'
                                                    }`}
                                                  >
                                                    {err.severity}
                                                  </span>
                                                </td>
                                                <td className="py-2 px-3 font-mono text-slate-300 max-w-[260px] truncate">
                                                  {err.source}
                                                </td>
                                                <td className="py-2 px-3 text-slate-200">{err.message}</td>
                                              </tr>
                                            ))}
                                          </tbody>
                                        </table>
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
          )}
        </div>
      )}
    </div>
  );
};
