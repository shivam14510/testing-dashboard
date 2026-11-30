'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  CalendarClock,
  Play,
  Save,
  Mail,
  FileDown,
  FileText,
  Table2,
  Code2,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  FolderKanban,
  ExternalLink,
  SearchCode,
  Send,
  X,
  Copy,
  Check,
  Link2,
  ArrowRight,
  ImageOff,
  Bug,
  ServerCrash,
} from 'lucide-react';
import {
  AgencyBranding,
  Project,
  SavedLinkList,
  SavedQaReport,
  ScheduledTestReport,
  ScheduleFrequency,
  SchedulerProjectSnapshot,
  SchedulerRunProgress,
  TestScheduleConfig,
} from '../../types';
import {
  deleteScheduledReportApi,
  fetchSchedulerState,
  saveScheduleConfigApi,
  sendScheduledReportSmtpApi,
  triggerScheduledRunNowApi,
} from '../../services/schedulerService';
import {
  buildShareEmailContentForReport,
  exportConsolidatedScheduleCsv,
  exportConsolidatedScheduleHtml,
  exportConsolidatedScheduleJson,
  generateConsolidatedSchedulePdf,
} from '../../utils/scheduledReportExporter';
import {
  canonicalUrlKey,
  dedupeAndFilterLinkResults,
  isValidReportHttpUrl,
  summarizeLinkAnalysis,
} from '../../utils/linkAnalysisSummary';

interface TestScheduleViewProps {
  projects: Project[];
  savedLinkLists?: SavedLinkList[];
  agencyBranding: AgencyBranding;
  onSelectProject: (p: Project) => void;
  onTestUrlInAnalyzer: (url: string, projectId?: string) => void;
  onSyncScheduledResultsToProjects: (report: ScheduledTestReport) => number;
  onSaveToQaReports?: (report: SavedQaReport) => void;
  onReportsUpdated?: (reports: ScheduledTestReport[]) => void;
}

const WEEKDAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

function normalizeCandidateLink(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(withScheme);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    const host = parsed.hostname.toLowerCase();
    if (
      !host ||
      !host.includes('.') ||
      host === 'localhost' ||
      host === 'example.com' ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      /^(127\.|10\.|0\.|192\.168\.|169\.254\.)/.test(host)
    ) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

function parseRawLinksText(text: string): string[] {
  const tokens = text
    .split(/[\n,\s]+/)
    .map((t) => t.trim())
    .filter(Boolean);
  const unique = new Set<string>();
  for (const token of tokens) {
    const normalized = normalizeCandidateLink(token);
    if (normalized) {
      unique.add(normalized);
    }
    if (unique.size >= 50) break;
  }
  return Array.from(unique);
}

function extractCleanReportLinks(report: ScheduledTestReport) {
  const uniqueResults = dedupeAndFilterLinkResults(
    report.projectResults.flatMap((proj) => proj.results || [])
  );
  const summaries = uniqueResults.map((r) => ({
    id: r.id,
    summary: summarizeLinkAnalysis(r),
  }));
  const analyzedKeys = new Set(uniqueResults.map((r) => canonicalUrlKey(r.inputUrl)));
  const groupErrors: { id: string; url: string; error: string }[] = [];

  for (const proj of report.projectResults) {
    if (!proj.error || proj.results.length > 0) continue;
    if (!isValidReportHttpUrl(proj.url)) continue;
    const key = canonicalUrlKey(proj.url);
    if (!key || analyzedKeys.has(key)) continue;
    analyzedKeys.add(key);
    groupErrors.push({
      id: proj.projectId,
      url: proj.url,
      error: proj.error,
    });
  }

  const total = summaries.length + groupErrors.length;
  const passed = summaries.filter((x) => x.summary.passed).length;
  const failed = total - passed;
  const hostingAlerts =
    summaries.filter((x) => Boolean(x.summary.hostingAlert)).length + groupErrors.length;

  return { summaries, groupErrors, total, passed, failed, hostingAlerts };
}

export const TestScheduleView: React.FC<TestScheduleViewProps> = ({
  projects,
  savedLinkLists = [],
  agencyBranding,
  onTestUrlInAnalyzer,
  onReportsUpdated,
}) => {
  const [config, setConfig] = useState<TestScheduleConfig>({
    id: 'sched-default',
    name: 'All Projects & Links Automated Analysis',
    enabled: false,
    frequency: 'daily',
    customIntervalMinutes: 60,
    runTimeOfDay: '09:00',
    dayOfWeek: 1,
    targetMode: 'projects_and_links',
    projectScope: 'all_active',
    selectedProjectIds: [],
    customLinks: [],
    selectedLinkListIds: [],
    linkTestMode: 'qa_only',
    maxPagesPerProject: 20,
    recipientEmail: agencyBranding.contactEmail || '',
    includePdfAttachment: true,
    autoEmailViaSmtp: true,
    autoSyncToProjects: false,
    lastRunAt: null,
    nextRunAt: null,
    updatedAt: new Date().toISOString(),
  });
  const [customLinksText, setCustomLinksText] = useState('');
  const hasHydratedConfigRef = useRef(false);
  const [reports, setReports] = useState<ScheduledTestReport[]>([]);
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const [reportLinkFilter, setReportLinkFilter] = useState<'all' | 'failed'>('all');
  const [expandedPassRedirects, setExpandedPassRedirects] = useState<Record<string, boolean>>({});
  const [progress, setProgress] = useState<SchedulerRunProgress>({
    isRunning: false,
    currentProjectIndex: 0,
    totalProjects: 0,
    currentProjectName: '',
    phase: 'Idle',
    startedAt: null,
  });
  const [smtpConfigured, setSmtpConfigured] = useState(false);

  const [isSaving, setIsSaving] = useState(false);
  const [isStartingRun, setIsStartingRun] = useState(false);
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [emailModalReport, setEmailModalReport] =
    useState<ScheduledTestReport | null>(null);
  const [emailModalRecipient, setEmailModalRecipient] = useState('');

  const projectSnapshots: SchedulerProjectSnapshot[] = projects.map((p) => ({
    id: p.id,
    name: p.name,
    clientName: p.clientName,
    url: p.url,
    stage: p.stage,
  }));

  const showNotice = (type: 'success' | 'error', text: string) => {
    setNotice({ type, text });
    setTimeout(() => setNotice(null), 5000);
  };

  const loadState = useCallback(async () => {
    try {
      const data = await fetchSchedulerState();
      if (!hasHydratedConfigRef.current) {
        setConfig((prev) => ({
          ...prev,
          ...data.config,
          targetMode: data.config.targetMode || 'projects_and_links',
          customLinks: data.config.customLinks || [],
          selectedLinkListIds: data.config.selectedLinkListIds || [],
          linkTestMode: 'qa_only',
          recipientEmail:
            data.config.recipientEmail || prev.recipientEmail || agencyBranding.contactEmail || '',
        }));
        setCustomLinksText((data.config.customLinks || []).join('\n'));
        hasHydratedConfigRef.current = true;
      } else {
        setConfig((prev) => ({
          ...prev,
          lastRunAt: data.config.lastRunAt,
          nextRunAt: data.config.nextRunAt,
          updatedAt: data.config.updatedAt,
        }));
      }
      setReports(data.reports);
      setProgress(data.progress);
      setSmtpConfigured(data.smtpConfigured);
      onReportsUpdated?.(data.reports);

      if (data.reports.length > 0) {
        setSelectedReportId((prev) =>
          prev && data.reports.some((r) => r.id === prev) ? prev : data.reports[0].id
        );
      }
    } catch {
      // Silent fetch error when backend is restarting
    }
  }, [agencyBranding.contactEmail, onReportsUpdated]);

  useEffect(() => {
    loadState();
  }, []);

  // Poll live progress while link analysis run is executing (or check periodic schedule ticks)
  useEffect(() => {
    const intervalMs = progress.isRunning ? 1200 : 15000;
    const timer = setInterval(() => {
      loadState();
    }, intervalMs);
    return () => clearInterval(timer);
  }, [progress.isRunning, loadState]);

  const selectedReport =
    reports.find((r) => r.id === selectedReportId) || reports[0] || null;

  const includeProjects =
    config.targetMode === 'projects_only' || config.targetMode === 'projects_and_links';
  const includeLinks =
    config.targetMode === 'links_only' || config.targetMode === 'projects_and_links';

  const seenTargetKeys = new Set<string>();
  const eligibleProjects = includeProjects
    ? projects.filter((p) => {
        if (!p.url || !isValidReportHttpUrl(p.url)) return false;
        if (config.projectScope === 'all_active' && p.stage === 'Delivered') return false;
        if (config.projectScope === 'selected' && !config.selectedProjectIds.includes(p.id)) {
          return false;
        }
        const key = canonicalUrlKey(p.url);
        if (!key || seenTargetKeys.has(key)) return false;
        seenTargetKeys.add(key);
        return true;
      })
    : [];

  const parsedCustomLinks = parseRawLinksText(customLinksText);
  const eligibleLinks = (() => {
    if (!includeLinks) return [];
    const merged: string[] = [];
    const addIfUnique = (raw: string) => {
      if (merged.length >= 50) return;
      const norm = normalizeCandidateLink(raw);
      if (!norm) return;
      const key = canonicalUrlKey(norm);
      if (!key || seenTargetKeys.has(key)) return;
      seenTargetKeys.add(key);
      merged.push(norm);
    };
    for (const u of parsedCustomLinks) {
      addIfUnique(u);
    }
    for (const list of savedLinkLists) {
      if (!config.selectedLinkListIds.includes(list.id)) continue;
      for (const raw of list.urls) {
        addIfUnique(raw);
      }
    }
    return merged;
  })();

  const hasAnyEligibleTargets = eligibleProjects.length > 0 || eligibleLinks.length > 0;

  const handleSaveConfig = async () => {
    setIsSaving(true);
    try {
      const nextCfg: TestScheduleConfig = {
        ...config,
        linkTestMode: 'qa_only',
        customLinks: parsedCustomLinks,
      };
      const updated = await saveScheduleConfigApi(nextCfg, projectSnapshots, savedLinkLists);
      setConfig(updated);
      setCustomLinksText((updated.customLinks || []).join('\n'));
      showNotice(
        'success',
        updated.enabled && updated.nextRunAt
          ? `Schedule saved. Next automatic run: ${new Date(updated.nextRunAt).toLocaleString()}`
          : 'Schedule configuration saved.'
      );
    } catch (err: any) {
      showNotice('error', err?.message || 'Failed to save schedule configuration.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleRunNow = async () => {
    setIsStartingRun(true);
    try {
      const nextCfg: TestScheduleConfig = {
        ...config,
        linkTestMode: 'qa_only',
        customLinks: parsedCustomLinks,
      };
      const updated = await saveScheduleConfigApi(nextCfg, projectSnapshots, savedLinkLists);
      setConfig(updated);
      await triggerScheduledRunNowApi(projectSnapshots, savedLinkLists);
      await loadState();
      const totalUniqueTargets = eligibleProjects.length + eligibleLinks.length;
      showNotice(
        'success',
        `Started direct link analysis across ${totalUniqueTargets} unique URL(s)...`
      );
    } catch (err: any) {
      showNotice('error', err?.message || 'Unable to start scheduled analysis.');
    } finally {
      setIsStartingRun(false);
    }
  };

  const openEmailShareModal = (report: ScheduledTestReport) => {
    setEmailModalRecipient(config.recipientEmail || agencyBranding.contactEmail || '');
    setCopiedSummary(false);
    setEmailModalReport(report);
  };

  const handleSendSmtp = async (report: ScheduledTestReport, overrideRecipient?: string) => {
    const recipient = (
      overrideRecipient ??
      config.recipientEmail ??
      agencyBranding.contactEmail ??
      ''
    ).trim();
    if (!recipient || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient)) {
      showNotice('error', 'Please enter a valid recipient email address.');
      return;
    }
    setIsSendingEmail(true);
    try {
      await sendScheduledReportSmtpApi(report.id, recipient, agencyBranding.agencyName);
      setEmailModalReport(null);
      await loadState();
      showNotice('success', `Report emailed to ${recipient} via server SMTP.`);
    } catch (err: any) {
      showNotice('error', err?.message || 'SMTP send failed.');
    } finally {
      setIsSendingEmail(false);
    }
  };

  const handleCopyShareSummary = async (textBody: string) => {
    try {
      await navigator.clipboard.writeText(textBody);
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2500);
    } catch {
      showNotice('error', 'Could not copy report summary to clipboard.');
    }
  };

  const handleDeleteReport = async (reportId: string) => {
    await deleteScheduledReportApi(reportId);
    await loadState();
    showNotice('success', 'Scheduled report removed.');
  };

  const toggleProjectSelection = (projectId: string) => {
    setConfig((prev) => {
      const exists = prev.selectedProjectIds.includes(projectId);
      return {
        ...prev,
        selectedProjectIds: exists
          ? prev.selectedProjectIds.filter((id) => id !== projectId)
          : [...prev.selectedProjectIds, projectId],
      };
    });
  };

  const toggleLinkListSelection = (listId: string) => {
    setConfig((prev) => {
      const exists = prev.selectedLinkListIds.includes(listId);
      return {
        ...prev,
        selectedLinkListIds: exists
          ? prev.selectedLinkListIds.filter((id) => id !== listId)
          : [...prev.selectedLinkListIds, listId],
      };
    });
  };

  return (
    <div className="p-6 md:p-8 max-w-[1440px] mx-auto space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-100 tracking-tight flex items-center gap-2.5">
            <CalendarClock className="w-6 h-6 text-indigo-400 shrink-0" />
            Automated Link Analysis Schedule &amp; Email Reports
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Analyze project URLs, custom links, and saved link lists directly on schedule—then export or email clean QA reports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleSaveConfig}
            disabled={isSaving}
            className="px-4 py-2 rounded-lg bg-[#0F172A] hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-medium flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
          >
            <Save className="w-3.5 h-3.5" />
            {isSaving ? 'Saving...' : 'Save Schedule'}
          </button>

          <button
            type="button"
            onClick={handleRunNow}
            disabled={progress.isRunning || isStartingRun || !hasAnyEligibleTargets}
            className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
          >
            {progress.isRunning ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Play className="w-3.5 h-3.5" />
            )}
            {progress.isRunning ? 'Analyzing Links...' : 'Run Analysis Now'}
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {notice && (
        <div
          className={`px-4 py-3 rounded-lg border text-sm flex items-center justify-between gap-3 ${
            notice.type === 'success'
              ? 'bg-emerald-950/30 border-emerald-800 text-emerald-300'
              : 'bg-red-950/30 border-red-800 text-red-300'
          }`}
        >
          <span>{notice.text}</span>
          <button type="button" onClick={() => setNotice(null)} className="text-slate-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Live Crawl Progress Bar (only while actively running) */}
      {progress.isRunning && (
        <div className="p-4 rounded-xl bg-[#0F172A] border border-indigo-500/40 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 text-slate-200 font-medium">
              <RefreshCw className="w-4 h-4 text-indigo-400 animate-spin" />
              <span>
                Target <span className="font-mono tabular-nums">{progress.currentProjectIndex}/{progress.totalProjects}</span>: {progress.currentProjectName}
              </span>
            </div>
            <span className="text-slate-400">{progress.phase}</span>
          </div>
          <div className="w-full h-2 bg-slate-900 rounded overflow-hidden">
            <div
              className="h-full bg-indigo-500 transition-all duration-300"
              style={{
                width: `${
                  progress.totalProjects > 0
                    ? Math.round((progress.currentProjectIndex / progress.totalProjects) * 100)
                    : 15
                }%`,
              }}
            />
          </div>
        </div>
      )}

      {/* Configuration Grid (2 Columns, Single Elevation) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Schedule & Scope */}
        <div className="lg:col-span-7 p-6 rounded-xl bg-[#0F172A] border border-slate-800 space-y-5">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-100">01. Link Analysis Schedule</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Analyze project URLs, custom URLs, and saved link lists directly (CTA redirects, broken images, hosting &amp; code bugs).
              </p>
            </div>
            <label className="flex items-center gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={config.enabled}
                onChange={(e) => setConfig((prev) => ({ ...prev, enabled: e.target.checked }))}
                className="w-4 h-4 rounded border-slate-700 bg-slate-900 text-indigo-600 focus:ring-indigo-500"
              />
              <span className="text-xs font-medium text-slate-200 whitespace-nowrap">
                {config.enabled ? 'Schedule Enabled' : 'Paused'}
              </span>
            </label>
          </div>

          {/* Target Mode Switcher */}
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">What to Include in This Schedule</label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {[
                { id: 'projects_and_links', label: 'Projects + Multiple Links' },
                { id: 'projects_only', label: 'Projects Only' },
                { id: 'links_only', label: 'Multiple Links Only' },
              ].map((opt) => {
                const active = config.targetMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      setConfig((prev) => ({
                        ...prev,
                        targetMode: opt.id as TestScheduleConfig['targetMode'],
                      }))
                    }
                    className={`px-3 py-2 rounded-lg border text-xs font-medium text-left transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-indigo-600/20 border-indigo-500 text-indigo-200'
                        : 'bg-[#090D16] border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Schedule Name</label>
              <input
                type="text"
                value={config.name}
                onChange={(e) => setConfig((prev) => ({ ...prev, name: e.target.value }))}
                placeholder="Daily QA & Crawl Schedule"
                className="w-full px-3 py-2 rounded-lg bg-[#090D16] border border-slate-800 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Run Frequency</label>
              <select
                value={config.frequency}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    frequency: e.target.value as ScheduleFrequency,
                  }))
                }
                className="w-full px-3 py-2 rounded-lg bg-[#090D16] border border-slate-800 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
              >
                <option value="hourly">Every Hour</option>
                <option value="every_6h">Every 6 Hours</option>
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="custom_minutes">Custom Interval (Minutes)</option>
              </select>
            </div>

            {config.frequency === 'custom_minutes' && (
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">
                  Interval (Minutes, min 5)
                </label>
                <input
                  type="number"
                  min={5}
                  max={10080}
                  value={config.customIntervalMinutes}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      customIntervalMinutes: Math.max(5, Number(e.target.value) || 60),
                    }))
                  }
                  className="w-full px-3 py-2 rounded-lg bg-[#090D16] border border-slate-800 text-sm font-mono tabular-nums text-slate-100 focus:outline-none focus:border-indigo-500"
                />
              </div>
            )}

            {(config.frequency === 'daily' || config.frequency === 'weekly') && (
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">Run Time (Local)</label>
                <input
                  type="time"
                  value={config.runTimeOfDay}
                  onChange={(e) =>
                    setConfig((prev) => ({ ...prev, runTimeOfDay: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-lg bg-[#090D16] border border-slate-800 text-sm font-mono tabular-nums text-slate-100 focus:outline-none focus:border-indigo-500"
                />
              </div>
            )}

            {config.frequency === 'weekly' && (
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">Day of Week</label>
                <select
                  value={config.dayOfWeek}
                  onChange={(e) =>
                    setConfig((prev) => ({ ...prev, dayOfWeek: Number(e.target.value) }))
                  }
                  className="w-full px-3 py-2 rounded-lg bg-[#090D16] border border-slate-800 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
                >
                  {WEEKDAYS.map((day, idx) => (
                    <option key={day} value={idx}>
                      {day}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {includeProjects && (
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">Project Scope</label>
                <select
                  value={config.projectScope}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      projectScope: e.target.value as TestScheduleConfig['projectScope'],
                    }))
                  }
                  className="w-full px-3 py-2 rounded-lg bg-[#090D16] border border-slate-800 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
                >
                  <option value="all_active">All Active Projects</option>
                  <option value="all_projects">All Projects (incl. Delivered)</option>
                  <option value="selected">Selected Projects Only</option>
                </select>
              </div>
            )}
          </div>

          {includeProjects && config.projectScope === 'selected' && (
            <div className="pt-3 border-t border-slate-800">
              <div className="text-xs font-medium text-slate-300 mb-2">
                Select Projects to Include ({config.selectedProjectIds.length} selected)
              </div>
              {projects.length === 0 ? (
                <p className="text-xs text-slate-500">No projects in workspace yet.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto pr-1">
                  {projects.map((p, idx) => {
                    const checked = config.selectedProjectIds.includes(p.id);
                    return (
                      <label
                        key={`${p.id}-${idx}`}
                        className="flex items-center gap-2.5 px-3 py-2 rounded-lg bg-[#090D16] border border-slate-800 cursor-pointer hover:border-slate-700"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleProjectSelection(p.id)}
                          className="w-3.5 h-3.5 rounded border-slate-700 bg-slate-900 text-indigo-600"
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-medium text-slate-200 truncate">{p.name}</div>
                          <div className="text-[11px] text-slate-500 truncate">{p.url}</div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Multiple Custom Links & Saved Link Lists Configuration */}
          {includeLinks && (
            <div className="pt-3 border-t border-slate-800 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Link2 className="w-4 h-4 text-indigo-400 shrink-0" />
                  <span className="text-xs font-semibold text-slate-200">
                    Multiple Links &amp; Saved Link Lists (Direct Analysis)
                  </span>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs text-slate-400">
                    Paste URLs (one per line or comma-separated, max 50)
                  </label>
                  <div className="flex items-center gap-3 text-[11px] font-mono tabular-nums">
                    <span className="text-slate-400">{parsedCustomLinks.length} valid URL(s)</span>
                    {customLinksText.trim().length > 0 && (
                      <button
                        type="button"
                        onClick={() => setCustomLinksText('')}
                        className="text-slate-400 hover:text-slate-200"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </div>
                <textarea
                  rows={4}
                  value={customLinksText}
                  onChange={(e) => setCustomLinksText(e.target.value)}
                  placeholder={'https://client-site-one.com\nhttps://client-site-two.com/checkout\nhttps://agency-landing.io'}
                  className="w-full px-3 py-2 rounded-lg bg-[#090D16] border border-slate-800 text-xs font-mono text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-indigo-500"
                />
              </div>

              {savedLinkLists.length > 0 && (
                <div>
                  <div className="text-xs font-medium text-slate-300 mb-2">
                    Saved Link Lists ({config.selectedLinkListIds.length} selected)
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-36 overflow-y-auto pr-1">
                    {savedLinkLists.map((list, idx) => {
                      const checked = config.selectedLinkListIds.includes(list.id);
                      return (
                        <label
                          key={`${list.id}-${idx}`}
                          className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#090D16] border border-slate-800 cursor-pointer hover:border-slate-700"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleLinkListSelection(list.id)}
                              className="w-3.5 h-3.5 rounded border-slate-700 bg-slate-900 text-indigo-600"
                            />
                            <span className="text-xs font-medium text-slate-200 truncate">
                              {list.name}
                            </span>
                          </div>
                          <span className="text-[11px] font-mono tabular-nums text-slate-400 shrink-0">
                            {list.urls.length} URLs
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800 text-xs text-slate-400">
            <span className="text-slate-400">
              Duplicate &amp; invalid URLs are automatically removed before analysis
            </span>

            <div className="font-mono tabular-nums text-[11px] text-slate-400">
              Unique targets: {eligibleProjects.length + eligibleLinks.length} URL(s)
              {config.nextRunAt && config.enabled && (
                <span> · Next Run: {new Date(config.nextRunAt).toLocaleString()}</span>
              )}
            </div>
          </div>
        </div>

        {/* Right: Email & Export Delivery */}
        <div className="lg:col-span-5 p-6 rounded-xl bg-[#0F172A] border border-slate-800 space-y-5 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="border-b border-slate-800 pb-4">
              <h2 className="text-base font-semibold text-slate-100">02. Report Email &amp; Sharing</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Share or email clean link-analysis reports directly without any Google login required.
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">
                Recipient Email Address
              </label>
              <input
                type="email"
                value={config.recipientEmail}
                onChange={(e) =>
                  setConfig((prev) => ({ ...prev, recipientEmail: e.target.value }))
                }
                placeholder="you@company.com"
                className="w-full px-3 py-2 rounded-lg bg-[#090D16] border border-slate-800 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="space-y-2.5 text-xs">
              <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                <input
                  type="checkbox"
                  checked={config.includePdfAttachment}
                  onChange={(e) =>
                    setConfig((prev) => ({ ...prev, includePdfAttachment: e.target.checked }))
                  }
                  className="w-3.5 h-3.5 rounded border-slate-700 bg-slate-900 text-indigo-600"
                />
                <span>Include PDF export when sharing report</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                <input
                  type="checkbox"
                  checked={config.autoEmailViaSmtp}
                  onChange={(e) =>
                    setConfig((prev) => ({ ...prev, autoEmailViaSmtp: e.target.checked }))
                  }
                  className="w-3.5 h-3.5 rounded border-slate-700 bg-slate-900 text-indigo-600"
                />
                <span>Auto-send background cron reports when server SMTP is configured</span>
              </label>
            </div>

            <div className="p-3.5 rounded-lg bg-[#090D16] border border-slate-800 space-y-1.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Direct Share / Mail App</span>
                <span className="text-emerald-400 font-medium">Ready (No Login Needed)</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Background Server SMTP</span>
                <span className={smtpConfigured ? 'text-emerald-400 font-medium' : 'text-slate-500'}>
                  {smtpConfigured ? 'Configured in Environment' : 'Optional (Not Set)'}
                </span>
              </div>
              {config.lastRunAt && (
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Last Completed Run</span>
                  <span className="text-slate-300 font-mono tabular-nums">
                    {new Date(config.lastRunAt).toLocaleString()}
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-800 flex flex-wrap items-center gap-2.5">
            {selectedReport && (
              <>
                <button
                  type="button"
                  onClick={() => openEmailShareModal(selectedReport)}
                  disabled={isSendingEmail}
                  className="flex-1 px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-xs font-medium flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <Send className="w-3.5 h-3.5" />
                  Share / Email Latest Report
                </button>
                {smtpConfigured && (
                  <button
                    type="button"
                    onClick={() => handleSendSmtp(selectedReport)}
                    disabled={isSendingEmail}
                    className="px-3 py-2 rounded-lg bg-[#090D16] hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-medium whitespace-nowrap shrink-0"
                  >
                    Send SMTP
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Reports History & Selected Report Export / Inspector */}
      {reports.length === 0 ? (
        <div className="p-10 rounded-xl bg-[#0F172A] border border-slate-800 text-center space-y-3">
          <FolderKanban className="w-8 h-8 text-slate-500 mx-auto" />
          <div className="text-base font-semibold text-slate-200">No Analysis Reports Yet</div>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Click &ldquo;Run Analysis Now&rdquo; to check all eligible project URLs, custom links, or saved link lists, generate a clean exportable report, and email it to your inbox.
          </p>
          <button
            type="button"
            onClick={handleRunNow}
            disabled={progress.isRunning || !hasAnyEligibleTargets}
            className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <Play className="w-3.5 h-3.5" />
            Run First Analysis
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Run History List */}
          <div className="lg:col-span-4 p-4 rounded-xl bg-[#0F172A] border border-slate-800 space-y-3">
            <div className="flex items-center justify-between px-1 pb-2 border-b border-slate-800">
              <h3 className="text-sm font-semibold text-slate-100">
                Report History (<span className="font-mono tabular-nums">{reports.length}</span>)
              </h3>
              <span className="text-[11px] text-slate-500">Latest first</span>
            </div>

            <div className="space-y-2 max-h-[540px] overflow-y-auto pr-1">
              {reports.map((rep, idx) => {
                const active = selectedReport?.id === rep.id;
                const repStats = extractCleanReportLinks(rep);
                return (
                  <div
                    key={`${rep.id}-${idx}`}
                    onClick={() => setSelectedReportId(rep.id)}
                    className={`p-3 rounded-lg border cursor-pointer transition-colors ${
                      active
                        ? 'bg-slate-900 border-indigo-500/60'
                        : 'bg-[#090D16] border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-100 truncate">
                          {rep.scheduleName}
                        </div>
                        <div className="text-[11px] text-slate-400 font-mono tabular-nums mt-0.5">
                          {new Date(rep.completedAt).toLocaleString()} · {rep.triggeredBy}
                        </div>
                      </div>
                      <span
                        className={`text-xs font-mono tabular-nums font-bold shrink-0 ${
                          repStats.failed === 0 ? 'text-emerald-400' : 'text-red-400'
                        }`}
                      >
                        {repStats.failed === 0 ? 'ALL PASS' : `${repStats.failed} FAIL`}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 mt-2 pt-2 border-t border-slate-800/80 text-[11px] text-slate-400 font-mono tabular-nums">
                      <span>
                        {repStats.total} link(s) · {repStats.passed} pass
                      </span>
                      <div className="flex items-center gap-2">
                        <span
                          className={
                            rep.emailStatus === 'sent_smtp' || rep.emailStatus === 'sent_gmail'
                              ? 'text-emerald-400'
                              : rep.emailStatus === 'failed'
                              ? 'text-red-400'
                              : 'text-slate-400'
                          }
                        >
                          {rep.emailStatus === 'sent_smtp' || rep.emailStatus === 'sent_gmail'
                            ? 'Emailed'
                            : rep.emailStatus === 'failed'
                            ? 'Email Failed'
                            : 'Ready to Share'}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteReport(rep.id);
                          }}
                          className="text-slate-500 hover:text-red-400"
                          title="Delete report"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right: Selected Consolidated Report Detail & Exporters */}
          {selectedReport && (() => {
            const {
              summaries: allLinkSummaries,
              groupErrors,
              total: totalLinksTested,
              passed: passedLinksCount,
              failed: failedLinksCount,
              hostingAlerts: hostingAlertsCount,
            } = extractCleanReportLinks(selectedReport);

            const visibleLinkSummaries =
              reportLinkFilter === 'failed'
                ? allLinkSummaries.filter((x) => !x.summary.passed)
                : allLinkSummaries;

            return (
              <div className="lg:col-span-8 p-6 rounded-xl bg-[#0F172A] border border-slate-800 space-y-5">
                {/* Report Action Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
                  <div>
                    <h3 className="text-base font-semibold text-slate-100">
                      {selectedReport.scheduleName}
                    </h3>
                    <div className="text-xs text-slate-400 font-mono tabular-nums mt-0.5">
                      {new Date(selectedReport.completedAt).toLocaleString()} · {totalLinksTested} unique valid link(s)
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => generateConsolidatedSchedulePdf(selectedReport, agencyBranding, 'save')}
                      className="px-3 py-1.5 rounded-lg bg-[#090D16] hover:bg-slate-800 border border-slate-700 text-xs font-medium text-slate-200 flex items-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      <FileDown className="w-3.5 h-3.5 text-indigo-400" />
                      Export PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => exportConsolidatedScheduleHtml(selectedReport, agencyBranding)}
                      className="px-3 py-1.5 rounded-lg bg-[#090D16] hover:bg-slate-800 border border-slate-700 text-xs font-medium text-slate-200 flex items-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      <FileText className="w-3.5 h-3.5 text-sky-400" />
                      HTML
                    </button>
                    <button
                      type="button"
                      onClick={() => exportConsolidatedScheduleCsv(selectedReport)}
                      className="px-3 py-1.5 rounded-lg bg-[#090D16] hover:bg-slate-800 border border-slate-700 text-xs font-medium text-slate-200 flex items-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      <Table2 className="w-3.5 h-3.5 text-emerald-400" />
                      CSV
                    </button>
                    <button
                      type="button"
                      onClick={() => exportConsolidatedScheduleJson(selectedReport)}
                      className="px-3 py-1.5 rounded-lg bg-[#090D16] hover:bg-slate-800 border border-slate-700 text-xs font-medium text-slate-200 flex items-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      <Code2 className="w-3.5 h-3.5 text-amber-400" />
                      JSON
                    </button>
                    <button
                      type="button"
                      onClick={() => openEmailShareModal(selectedReport)}
                      className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white flex items-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      Email / Share
                    </button>
                  </div>
                </div>

                {/* Simple 4-Metric Summary Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3.5 rounded-lg bg-[#090D16] border border-slate-800">
                    <div className="text-xs text-slate-400">Links Analyzed</div>
                    <div className="text-xl font-bold font-mono tabular-nums text-slate-100 mt-1">
                      {totalLinksTested}
                    </div>
                  </div>
                  <div className="p-3.5 rounded-lg bg-[#090D16] border border-slate-800">
                    <div className="text-xs text-slate-400">Passed (All OK)</div>
                    <div className="text-xl font-bold font-mono tabular-nums text-emerald-400 mt-1">
                      {passedLinksCount}
                    </div>
                  </div>
                  <div className="p-3.5 rounded-lg bg-[#090D16] border border-slate-800">
                    <div className="text-xs text-slate-400">Failed / Issues</div>
                    <div
                      className={`text-xl font-bold font-mono tabular-nums mt-1 ${
                        failedLinksCount > 0 ? 'text-red-400' : 'text-emerald-400'
                      }`}
                    >
                      {failedLinksCount}
                    </div>
                  </div>
                  <div className="p-3.5 rounded-lg bg-[#090D16] border border-slate-800">
                    <div className="text-xs text-slate-400">Hosting Alerts</div>
                    <div
                      className={`text-xl font-bold font-mono tabular-nums mt-1 ${
                        hostingAlertsCount > 0 ? 'text-red-400' : 'text-slate-300'
                      }`}
                    >
                      {hostingAlertsCount}
                    </div>
                  </div>
                </div>

                {/* Filter Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setReportLinkFilter('all')}
                      className={`px-3 py-1.5 rounded-lg border text-xs font-medium whitespace-nowrap ${
                        reportLinkFilter === 'all'
                          ? 'bg-indigo-600/20 border-indigo-500 text-indigo-200'
                          : 'bg-[#090D16] border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      All Links ({totalLinksTested})
                    </button>
                    <button
                      type="button"
                      onClick={() => setReportLinkFilter('failed')}
                      className={`px-3 py-1.5 rounded-lg border text-xs font-medium whitespace-nowrap ${
                        reportLinkFilter === 'failed'
                          ? 'bg-red-600/20 border-red-500 text-red-200'
                          : 'bg-[#090D16] border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      Failed Only ({failedLinksCount})
                    </button>
                  </div>
                  <span className="text-[11px] text-slate-500">
                    Clean links show PASS only · Failed links show exact issue details
                  </span>
                </div>

                {/* Flat Deduplicated Link Analysis Results (No Crawl or Extra Info) */}
                <div className="space-y-2.5">
                  {totalLinksTested === 0 && (
                    <div className="p-6 rounded-lg bg-[#090D16] border border-slate-800 text-center text-xs text-slate-400">
                      No valid analyzed links found in this report.
                    </div>
                  )}

                  {totalLinksTested > 0 && reportLinkFilter === 'failed' && failedLinksCount === 0 && (
                    <div className="p-6 rounded-lg bg-[#090D16] border border-emerald-900/40 text-center text-xs text-emerald-300 flex items-center justify-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span>All analyzed links passed — no failed links in this report.</span>
                    </div>
                  )}

                  {groupErrors.map((gErr, idx) => (
                    <div
                      key={`${gErr.id}-${idx}`}
                      className="p-3.5 rounded-lg bg-[#090D16] border border-red-900/60 space-y-2"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-800">
                        <div className="flex items-center gap-2 min-w-0">
                          <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
                          <a
                            href={gErr.url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-xs font-semibold text-slate-100 hover:text-indigo-400 truncate flex items-center gap-1"
                          >
                            <span className="truncate">{gErr.url}</span>
                            <ExternalLink className="w-3 h-3 shrink-0 text-slate-500" />
                          </a>
                        </div>
                        <div className="flex items-center gap-2.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => onTestUrlInAnalyzer(gErr.url)}
                            className="px-2 py-1 rounded bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/30 text-[11px] text-indigo-300 flex items-center gap-1 whitespace-nowrap"
                          >
                            <SearchCode className="w-3 h-3" />
                            Inspect
                          </button>
                          <span className="text-xs font-mono tabular-nums font-bold text-red-400">
                            FAIL
                          </span>
                        </div>
                      </div>
                      <div className="p-2.5 rounded bg-red-950/30 border border-red-900/50 text-xs text-red-300 flex items-start gap-2">
                        <ServerCrash className="w-3.5 h-3.5 shrink-0 mt-0.5 text-red-400" />
                        <div>
                          <span className="font-semibold">Domain / Hosting Alert: </span>
                          <span>{gErr.error}</span>
                        </div>
                      </div>
                    </div>
                  ))}

                  {visibleLinkSummaries.map(({ id, summary: s }, vIdx) => {
                    const showPassLinks = Boolean(expandedPassRedirects[id]);

                    if (s.passed) {
                      return (
                        <div
                          key={`${id}-${vIdx}`}
                          className="px-3.5 py-2.5 rounded-lg bg-[#090D16] border border-slate-800/90 space-y-1.5"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                              <a
                                href={s.url}
                                target="_blank"
                                rel="noreferrer"
                                className="text-xs font-medium text-slate-200 hover:text-indigo-400 truncate flex items-center gap-1"
                              >
                                <span className="truncate">{s.url}</span>
                                <ExternalLink className="w-3 h-3 shrink-0 text-slate-500" />
                              </a>
                            </div>

                            <div className="flex flex-wrap items-center gap-3 text-xs shrink-0">
                              {s.redirects.mode === 'same' && s.redirects.sameUrl ? (
                                <a
                                  href={s.redirects.sameUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-[11px] text-slate-400 hover:text-indigo-300 flex items-center gap-1 max-w-[260px] truncate"
                                  title={`All CTA redirects point to ${s.redirects.sameUrl}`}
                                >
                                  <span className="text-slate-500 shrink-0">CTA Same:</span>
                                  <span className="truncate">{s.redirects.sameUrl}</span>
                                </a>
                              ) : s.redirects.mode === 'different' ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedPassRedirects((prev) => ({
                                      ...prev,
                                      [id]: !prev[id],
                                    }))
                                  }
                                  className="text-[11px] text-sky-400 hover:text-sky-300 font-mono tabular-nums"
                                >
                                  CTA Different ({s.redirects.differentUrls.length} links)
                                </button>
                              ) : (
                                <span className="text-[11px] text-slate-500">No CTA redirect</span>
                              )}

                              <span className="font-mono tabular-nums font-bold text-emerald-400">
                                PASS
                              </span>
                            </div>
                          </div>

                          {showPassLinks && s.redirects.mode === 'different' && (
                            <div className="pl-6 pt-1 space-y-1 text-[11px] text-slate-400 border-t border-slate-800/70">
                              {s.redirects.differentUrls.map((d, idx) => (
                                <div key={`${d.url}-${idx}`} className="flex items-center gap-1.5 truncate">
                                  <ArrowRight className="w-3 h-3 text-slate-500 shrink-0" />
                                  <a
                                    href={d.url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-indigo-300 hover:underline truncate"
                                  >
                                    {d.url}
                                  </a>
                                  {d.ctas.length > 0 && (
                                    <span className="text-slate-500 truncate">
                                      ({d.ctas.slice(0, 2).join(', ')})
                                    </span>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    }

                    return (
                      <div
                        key={`${id}-${vIdx}`}
                        className="p-3.5 rounded-lg bg-[#090D16] border border-red-900/60 space-y-2.5"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-800">
                          <div className="flex items-center gap-2 min-w-0">
                            <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
                            <a
                              href={s.url}
                              target="_blank"
                              rel="noreferrer"
                              className="text-xs font-semibold text-slate-100 hover:text-indigo-400 truncate flex items-center gap-1"
                            >
                              <span className="truncate">{s.url}</span>
                              <ExternalLink className="w-3 h-3 shrink-0 text-slate-500" />
                            </a>
                          </div>

                          <div className="flex items-center gap-2.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => onTestUrlInAnalyzer(s.url)}
                              className="px-2 py-1 rounded bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/30 text-[11px] text-indigo-300 flex items-center gap-1 whitespace-nowrap"
                            >
                              <SearchCode className="w-3 h-3" />
                              Inspect
                            </button>
                            <span className="text-xs font-mono tabular-nums font-bold text-red-400">
                              FAIL
                            </span>
                          </div>
                        </div>

                        <div className="space-y-2 text-xs">
                          {/* 1. Domain / Hosting Alert */}
                          {s.hostingAlert && (
                            <div className="p-2.5 rounded bg-red-950/30 border border-red-900/50 text-red-300 flex items-start gap-2">
                              <ServerCrash className="w-3.5 h-3.5 shrink-0 mt-0.5 text-red-400" />
                              <div>
                                <span className="font-semibold">Domain / Hosting Alert: </span>
                                <span>{s.hostingAlert}</span>
                              </div>
                            </div>
                          )}

                          {/* 2. CTA Redirect Check */}
                          {(!s.hostingAlert || s.redirects.hasAnyCta || s.redirects.brokenCtas.length > 0) && (
                            <div className="p-2.5 rounded bg-[#0F172A] border border-slate-800 space-y-1">
                              <div className="font-medium text-slate-200 flex flex-wrap items-center gap-1.5">
                                <span>CTA Redirect:</span>
                                {s.redirects.mode === 'same' && s.redirects.sameUrl ? (
                                  <>
                                    <span className="text-emerald-400">All Same</span>
                                    <ArrowRight className="w-3 h-3 text-slate-500" />
                                    <a
                                      href={s.redirects.sameUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="text-indigo-400 hover:underline break-all"
                                    >
                                      {s.redirects.sameUrl}
                                    </a>
                                  </>
                                ) : s.redirects.mode === 'different' ? (
                                  <span className="text-amber-300">
                                    Different Redirects ({s.redirects.differentUrls.length} unique links)
                                  </span>
                                ) : (
                                  <span className="text-red-400">Not Redirecting</span>
                                )}
                              </div>

                              {s.redirects.mode === 'different' && (
                                <ul className="pl-4 space-y-0.5 text-[11px] text-slate-300 list-disc">
                                  {s.redirects.differentUrls.map((d, idx) => (
                                    <li key={`${d.url}-${idx}`} className="break-all">
                                      <a
                                        href={d.url}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="text-indigo-400 hover:underline"
                                      >
                                        {d.url}
                                      </a>
                                      {d.ctas.length > 0 && (
                                        <span className="text-slate-500">
                                          {' '}({d.ctas.slice(0, 3).join(', ')})
                                        </span>
                                      )}
                                    </li>
                                  ))}
                                </ul>
                              )}

                              {s.redirects.brokenCtas.length > 0 && (
                                <div className="pt-1 text-[11px] text-red-300 space-y-0.5">
                                  <div className="font-semibold">
                                    Broken / Missing CTAs ({s.redirects.brokenCtas.length}):
                                  </div>
                                  {s.redirects.brokenCtas.map((c, idx) => (
                                    <div key={`${c.text}-${idx}`} className="pl-2">
                                      • {c.text}: <span className="text-slate-400">{c.note}</span>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}

                          {/* 3. Broken Images */}
                          {s.brokenImages.length > 0 && (
                            <div className="p-2.5 rounded bg-[#0F172A] border border-slate-800 space-y-1">
                              <div className="font-medium text-red-300 flex items-center gap-1.5">
                                <ImageOff className="w-3.5 h-3.5 shrink-0" />
                                <span>Broken Images ({s.brokenImages.length})</span>
                              </div>
                              <ul className="pl-4 space-y-0.5 text-[11px] text-slate-300 list-disc">
                                {s.brokenImages.map((img, idx) => (
                                  <li key={`${img.url}-${idx}`} className="break-all">
                                    {img.url}{' '}
                                    <span className="text-slate-500">({img.reason})</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {/* 4. Page Code Bugs / Errors */}
                          {s.codeBugs.length > 0 && (
                            <div className="p-2.5 rounded bg-[#0F172A] border border-slate-800 space-y-1">
                              <div className="font-medium text-amber-300 flex items-center gap-1.5">
                                <Bug className="w-3.5 h-3.5 shrink-0" />
                                <span>Page Code Bugs ({s.codeBugs.length})</span>
                              </div>
                              <ul className="pl-4 space-y-0.5 text-[11px] text-slate-300 list-disc">
                                {s.codeBugs.map((b, idx) => (
                                  <li key={`${b.source}-${idx}`} className="break-all">
                                    <span className="font-mono text-amber-400">[{b.type}]</span>{' '}
                                    {b.message}{' '}
                                    <span className="text-slate-500">({b.source})</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* Login-Free Share & Email Report Dialog */}
      {emailModalReport && (() => {
        const modalStats = extractCleanReportLinks(emailModalReport);
        const shareContent = buildShareEmailContentForReport(
          emailModalReport,
          emailModalRecipient,
          agencyBranding
        );
        return (
          <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
            <div className="w-full max-w-lg rounded-xl bg-[#0F172A] border border-slate-700 p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold text-slate-100">
                    Share / Email Analysis Report
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">
                    No Google login needed—open directly in your email app, copy the clean summary, or send via server SMTP.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEmailModalReport(null)}
                  className="text-slate-400 hover:text-slate-200"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block text-slate-400 mb-1">Recipient Email</label>
                  <input
                    type="email"
                    value={emailModalRecipient}
                    onChange={(e) => setEmailModalRecipient(e.target.value)}
                    placeholder="recipient@company.com"
                    className="w-full px-3 py-2 rounded-lg bg-[#090D16] border border-slate-800 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="p-3.5 rounded-lg bg-[#090D16] border border-slate-800 space-y-1.5 text-slate-300">
                  <div>
                    <span className="text-slate-500">Report:</span> {emailModalReport.scheduleName}
                  </div>
                  <div className="font-mono tabular-nums">
                    <span className="text-slate-500">Summary:</span> {modalStats.total} link(s) · {modalStats.passed} Pass · {modalStats.failed} Fail
                  </div>
                </div>

                <div>
                  <label className="block text-slate-400 mb-1">Email Preview</label>
                  <textarea
                    readOnly
                    rows={6}
                    value={shareContent.textBody}
                    className="w-full px-3 py-2 rounded-lg bg-[#090D16] border border-slate-800 text-xs font-mono text-slate-300 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-800">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => generateConsolidatedSchedulePdf(emailModalReport, agencyBranding, 'save')}
                    className="px-3 py-2 rounded-lg bg-[#090D16] hover:bg-slate-800 border border-slate-700 text-xs font-medium text-slate-200 flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <FileDown className="w-3.5 h-3.5 text-indigo-400" />
                    Download PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopyShareSummary(shareContent.textBody)}
                    className="px-3 py-2 rounded-lg bg-[#090D16] hover:bg-slate-800 border border-slate-700 text-xs font-medium text-slate-200 flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    {copiedSummary ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 text-slate-400" />
                    )}
                    {copiedSummary ? 'Copied' : 'Copy Summary'}
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  {smtpConfigured && (
                    <button
                      type="button"
                      onClick={() => handleSendSmtp(emailModalReport, emailModalRecipient)}
                      disabled={isSendingEmail}
                      className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-xs font-semibold text-white flex items-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      <Send className="w-3.5 h-3.5" />
                      {isSendingEmail ? 'Sending...' : 'Send via SMTP'}
                    </button>
                  )}
                  <a
                    href={shareContent.mailtoHref}
                    onClick={() => {
                      if (config.includePdfAttachment) {
                        generateConsolidatedSchedulePdf(emailModalReport, agencyBranding, 'save');
                      }
                    }}
                    className="px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    Open in Email App
                  </a>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
