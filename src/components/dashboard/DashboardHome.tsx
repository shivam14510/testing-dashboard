'use client';

import React, { useState, useRef } from 'react';
import {
  PlusCircle,
  SearchCode,
  Sparkles,
  Zap,
  FolderKanban,
  AlertTriangle,
  ArrowRight,
  Gauge,
  ExternalLink,
  Eye,
  Save,
  Trash2,
  Edit3,
  Copy,
  Check,
  FileDown,
  Database,
  Link2,
  ListChecks,
  Search,
  Download,
  Upload,
  Radar,
  ClipboardList,
  Briefcase,
  CheckCircle2,
  Send,
  CalendarClock,
} from 'lucide-react';
import {
  Project,
  AuditIssue,
  SavedWorkspaceEntry,
  WorkspaceEntryCategory,
  SavedLinkList,
  SavedQaReport,
  Stage,
  QaTaskStatus,
} from '../../types';
import { TopLevelTab } from '../layout/Sidebar';
import { WorkspaceSubTab } from '../projects/ProjectWorkspace';
import { exportMultiLinkQaPdf } from '../../utils/pdfReportGenerator';

interface DashboardHomeProps {
  projects: Project[];
  onSelectProject: (p: Project) => void;
  onOpenProjectTab?: (p: Project, tab: WorkspaceSubTab) => void;
  onUpdateProject?: (p: Project) => void;
  onNewProject: () => void;
  onNavigateTab: (tab: TopLevelTab) => void;
  onOpenAI: (prompt?: string) => void;
  onApplyAutoFix: (projectId: string, issue: AuditIssue) => void;
  savedEntries: SavedWorkspaceEntry[];
  onSaveEntry: (
    entry: Omit<SavedWorkspaceEntry, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
  ) => void;
  onDeleteEntry: (id: string) => void;
  onImportEntriesAndLists?: (payload: {
    entries?: SavedWorkspaceEntry[];
    linkLists?: SavedLinkList[];
  }) => void;
  onConvertEntryToProject?: (entry: SavedWorkspaceEntry) => void;
  onAddUrlToLinkList?: (url: string, listName?: string) => void;
  savedLinkLists: SavedLinkList[];
  onDeleteLinkList?: (id: string) => void;
  savedQaReports: SavedQaReport[];
  onDeleteQaReport: (id: string) => void;
  onOpenSavedReport: (report: SavedQaReport) => void;
  onTestUrlInAnalyzer: (url: string, projectId?: string) => void;
  onCrawlDomainInAnalyzer?: (url: string, projectId?: string) => void;
}

const ENTRY_CATEGORIES: WorkspaceEntryCategory[] = [
  'Website / URL',
  'Client Lead',
  'QA Note',
  'Campaign',
  'Custom Data',
];

const PROJECT_STAGES: Stage[] = [
  'Discovery',
  'Audit',
  'Strategy',
  'Design',
  'Development',
  'QA',
  'Client Review',
  'Approved',
  'Delivered',
];

export const DashboardHome: React.FC<DashboardHomeProps> = ({
  projects,
  onSelectProject,
  onOpenProjectTab,
  onUpdateProject,
  onNewProject,
  onNavigateTab,
  onApplyAutoFix,
  savedEntries,
  onSaveEntry,
  onDeleteEntry,
  onImportEntriesAndLists,
  onConvertEntryToProject,
  onAddUrlToLinkList,
  savedLinkLists,
  onDeleteLinkList,
  savedQaReports,
  onDeleteQaReport,
  onOpenSavedReport,
  onTestUrlInAnalyzer,
  onCrawlDomainInAnalyzer,
}) => {
  const [filterScope, setFilterScope] = useState<'active' | 'all'>('active');
  const [projectSearch, setProjectSearch] = useState('');
  const [quickUrl, setQuickUrl] = useState('');

  // Quick Save Input Data form state
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [entryTitle, setEntryTitle] = useState('');
  const [entryCategory, setEntryCategory] = useState<WorkspaceEntryCategory>('Website / URL');
  const [entryUrl, setEntryUrl] = useState('');
  const [entryNotes, setEntryNotes] = useState('');
  const [entrySearch, setEntrySearch] = useState('');
  const [entryCategoryFilter, setEntryCategoryFilter] = useState<'All' | WorkspaceEntryCategory>('All');
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [taskProjectFilter, setTaskProjectFilter] = useState<string>('all');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const activeProjects = projects.filter((p) => p.stage !== 'Delivered');
  const deliveredProjects = projects.filter((p) => p.stage === 'Delivered');

  const displayProjects = (filterScope === 'active' ? activeProjects : projects).filter((p) => {
    const q = projectSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      p.clientName.toLowerCase().includes(q) ||
      p.url.toLowerCase().includes(q) ||
      p.stage.toLowerCase().includes(q)
    );
  });

  // Strictly real, computed stats
  const auditedProjects = projects.filter((p) => Boolean(p.audit));
  const avgHealth =
    auditedProjects.length > 0
      ? Math.round(
          auditedProjects.reduce((acc, p) => acc + (p.audit?.overallHealth || 0), 0) /
            auditedProjects.length
        )
      : null;

  const totalLinksTested =
    savedQaReports.reduce((sum, r) => sum + r.totalLinks, 0) + auditedProjects.length;

  const totalOpenIssues = projects.reduce(
    (acc, p) => acc + (p.audit?.issues?.filter((i) => !i.fixed).length || 0),
    0
  );

  const allProjectTasks = projects.flatMap((p) =>
    (p.qaTasks || []).map((t) => ({
      ...t,
      projectId: p.id,
      projectName: p.name,
      project: p,
    }))
  );
  const openTasksCount = allProjectTasks.filter((t) => t.status !== 'done').length;

  const filteredTasks = allProjectTasks.filter((t) => {
    if (taskProjectFilter !== 'all' && t.projectId !== taskProjectFilter) return false;
    return t.status !== 'done';
  });

  const allIssuesWithProject = projects.flatMap((p) =>
    (p.audit?.issues || [])
      .filter((i) => !i.fixed)
      .map((i) => ({ ...i, projectId: p.id, projectName: p.name }))
  );

  const filteredEntries = savedEntries.filter((entry) => {
    const matchesCat =
      entryCategoryFilter === 'All' || entry.category === entryCategoryFilter;
    const q = entrySearch.trim().toLowerCase();
    const matchesSearch =
      !q ||
      entry.title.toLowerCase().includes(q) ||
      entry.notes.toLowerCase().includes(q) ||
      (entry.url || '').toLowerCase().includes(q);
    return matchesCat && matchesSearch;
  });

  const notify = (msg: string) => {
    setSaveFeedback(msg);
    setTimeout(() => setSaveFeedback(null), 3000);
  };

  const handleEntrySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!entryTitle.trim() && !entryUrl.trim() && !entryNotes.trim()) return;

    const finalTitle =
      entryTitle.trim() ||
      entryUrl.trim().replace(/^https?:\/\//i, '').split('/')[0] ||
      'Saved Entry';

    onSaveEntry({
      id: editingEntryId || undefined,
      title: finalTitle,
      category: entryCategory,
      url: entryUrl.trim() || undefined,
      notes: entryNotes.trim(),
    });

    notify(editingEntryId ? `Updated "${finalTitle}"` : `Saved "${finalTitle}" to workspace`);

    setEditingEntryId(null);
    setEntryTitle('');
    setEntryUrl('');
    setEntryNotes('');
  };

  const handleStartEdit = (entry: SavedWorkspaceEntry) => {
    setEditingEntryId(entry.id);
    setEntryTitle(entry.title);
    setEntryCategory(entry.category);
    setEntryUrl(entry.url || '');
    setEntryNotes(entry.notes);
  };

  const handleCancelEdit = () => {
    setEditingEntryId(null);
    setEntryTitle('');
    setEntryUrl('');
    setEntryNotes('');
  };

  const handleCopyEntry = (entry: SavedWorkspaceEntry) => {
    const text = [entry.title, entry.url, entry.notes].filter(Boolean).join('\n');
    navigator.clipboard.writeText(text);
    setCopiedId(entry.id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const handleExportEntriesJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      savedEntries,
      savedLinkLists,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `workspace-saved-data-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJsonFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        onImportEntriesAndLists?.({
          entries: Array.isArray(parsed.savedEntries) ? parsed.savedEntries : undefined,
          linkLists: Array.isArray(parsed.savedLinkLists) ? parsed.savedLinkLists : undefined,
        });
        notify('Imported workspace records from JSON.');
      } catch {
        notify('Could not parse JSON file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleCycleTaskStatus = (project: Project, taskId: string) => {
    if (!onUpdateProject) return;
    const nextTasks = (project.qaTasks || []).map((t) => {
      if (t.id !== taskId) return t;
      const nextStatus: QaTaskStatus =
        t.status === 'todo' ? 'in_progress' : t.status === 'in_progress' ? 'done' : 'todo';
      return { ...t, status: nextStatus };
    });
    onUpdateProject({
      ...project,
      qaTasks: nextTasks,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleStageChange = (project: Project, nextStage: Stage) => {
    if (!onUpdateProject) return;
    onUpdateProject({
      ...project,
      stage: nextStage,
      updatedAt: new Date().toISOString(),
    });
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-900 border border-slate-800 px-6 py-5 rounded-2xl">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-100 tracking-tight">
            Workspace Dashboard
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Manage client projects, save custom inputs, run full domain crawls, and track open optimization tasks.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onNewProject}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <PlusCircle className="w-4 h-4" />
            <span>New Project</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('Analyze')}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <SearchCode className="w-4 h-4 text-sky-400" />
            <span>Link QA Tester</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('Schedule')}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <CalendarClock className="w-4 h-4 text-indigo-400" />
            <span>Test Schedule</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('Create')}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <Sparkles className="w-4 h-4 text-amber-400" />
            <span>Create Site</span>
          </button>
        </div>
      </div>

      {/* Quick Domain & Project Action Bar */}
      <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col lg:flex-row lg:items-center gap-3">
        <div className="flex-1 flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 focus-within:border-sky-500">
          <Radar className="w-4 h-4 text-sky-400 shrink-0" />
          <input
            type="text"
            value={quickUrl}
            onChange={(e) => setQuickUrl(e.target.value)}
            placeholder="Paste any website URL to crawl all pages or test links immediately..."
            className="w-full bg-transparent text-xs sm:text-sm font-mono text-slate-100 placeholder-slate-500 focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onCrawlDomainInAnalyzer && (
            <button
              type="button"
              disabled={!quickUrl.trim()}
              onClick={() => onCrawlDomainInAnalyzer(quickUrl.trim())}
              className="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-40 text-white text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Radar className="w-3.5 h-3.5" />
              <span>Grab Pages & QA</span>
            </button>
          )}
          <button
            type="button"
            disabled={!quickUrl.trim()}
            onClick={() => onTestUrlInAnalyzer(quickUrl.trim())}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 text-xs font-semibold border border-slate-700 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <SearchCode className="w-3.5 h-3.5 text-indigo-400" />
            <span>Add to Link Queue</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('Improve')}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Zap className="w-3.5 h-3.5 text-amber-400" />
            <span>Optimization</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('Deliver')}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Send className="w-3.5 h-3.5 text-emerald-400" />
            <span>Deliverables</span>
          </button>
        </div>
      </div>

      {/* 6 Real-Data KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
            <span>Active Projects</span>
            <FolderKanban className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-100 font-mono tabular-nums">
            {activeProjects.length}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5 font-mono tabular-nums">
            {deliveredProjects.length} delivered
          </div>
        </div>

        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
            <span>Saved Data</span>
            <Database className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-100 font-mono tabular-nums">
            {savedEntries.length}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5 font-mono tabular-nums">
            {savedLinkLists.length} link lists
          </div>
        </div>

        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
            <span>Links Tested</span>
            <SearchCode className="w-4 h-4 text-sky-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-100 font-mono tabular-nums">
            {totalLinksTested}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5 font-mono tabular-nums">
            {savedQaReports.length} saved reports
          </div>
        </div>

        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
            <span>Open Tasks</span>
            <ClipboardList className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-100 font-mono tabular-nums">
            {openTasksCount}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5 font-mono tabular-nums">
            {allProjectTasks.length} total tasks
          </div>
        </div>

        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
            <span>Avg Health</span>
            <Gauge className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-100 font-mono tabular-nums">
            {avgHealth !== null ? `${avgHealth}%` : '—'}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5 font-mono tabular-nums">
            {auditedProjects.length} audited
          </div>
        </div>

        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
            <span>Open Issues</span>
            <AlertTriangle className="w-4 h-4 text-amber-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-100 font-mono tabular-nums">
            {totalOpenIssues}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            Pending audit fixes
          </div>
        </div>
      </div>

      {/* Main 12-Col Workspace Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left 7 Cols: Input & Save Data + Saved Records + Saved QA Reports */}
        <div className="lg:col-span-7 space-y-6">
          {/* Quick Input & Save Form */}
          <div className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                  <Save className="w-4 h-4 text-indigo-400" />
                  <span>{editingEntryId ? 'Edit Saved Data' : 'Input & Save Data'}</span>
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Save website links, client details, campaign info, or QA notes and convert them to projects or link queues.
                </p>
              </div>
              {saveFeedback && (
                <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" />
                  <span>{saveFeedback}</span>
                </span>
              )}
            </div>

            <form onSubmit={handleEntrySubmit} className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2 space-y-1.5">
                  <label className="block font-medium text-slate-300">
                    Title / Name <span className="text-amber-400">*</span>
                  </label>
                  <input
                    type="text"
                    value={entryTitle}
                    onChange={(e) => setEntryTitle(e.target.value)}
                    placeholder="e.g. Client Checkout Funnel or Project Note"
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 focus:border-indigo-500 text-slate-100 placeholder-slate-500 focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block font-medium text-slate-300">Category</label>
                  <select
                    value={entryCategory}
                    onChange={(e) => setEntryCategory(e.target.value as WorkspaceEntryCategory)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 focus:border-indigo-500 text-slate-100 focus:outline-none"
                  >
                    {ENTRY_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block font-medium text-slate-300">
                  Link / URL (Optional)
                </label>
                <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 focus-within:border-indigo-500">
                  <Link2 className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  <input
                    type="text"
                    value={entryUrl}
                    onChange={(e) => setEntryUrl(e.target.value)}
                    placeholder="https://example.com/checkout"
                    className="w-full bg-transparent text-slate-100 font-mono placeholder-slate-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block font-medium text-slate-300">
                  Notes / Custom Input Data
                </label>
                <textarea
                  rows={3}
                  value={entryNotes}
                  onChange={(e) => setEntryNotes(e.target.value)}
                  placeholder="Enter any details, client notes, links list, or requirements you want to save..."
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 focus:border-indigo-500 text-slate-100 placeholder-slate-500 focus:outline-none resize-y"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex items-center gap-2">
                  {editingEntryId && (
                    <button
                      type="button"
                      onClick={handleCancelEdit}
                      className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium transition-colors"
                    >
                      Cancel Edit
                    </button>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={!entryTitle.trim() && !entryUrl.trim() && !entryNotes.trim()}
                  className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{editingEntryId ? 'Update Saved Data' : 'Save Data'}</span>
                </button>
              </div>
            </form>
          </div>

          {/* Saved User Data Records List */}
          <div className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Database className="w-4 h-4 text-emerald-400" />
                <h2 className="text-sm font-bold text-slate-100">
                  Saved Data Records ({savedEntries.length})
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs">
                  <Search className="w-3.5 h-3.5 text-slate-500" />
                  <input
                    type="text"
                    value={entrySearch}
                    onChange={(e) => setEntrySearch(e.target.value)}
                    placeholder="Filter saved..."
                    className="bg-transparent text-slate-200 placeholder-slate-500 focus:outline-none w-28"
                  />
                </div>

                <select
                  value={entryCategoryFilter}
                  onChange={(e) =>
                    setEntryCategoryFilter(e.target.value as 'All' | WorkspaceEntryCategory)
                  }
                  className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-300 focus:outline-none"
                >
                  <option value="All">All Categories</option>
                  {ENTRY_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={handleImportJsonFile}
                  className="hidden"
                />
                {onImportEntriesAndLists && (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium flex items-center gap-1"
                    title="Import saved entries or link lists JSON"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Import</span>
                  </button>
                )}

                {savedEntries.length > 0 && (
                  <button
                    type="button"
                    onClick={handleExportEntriesJson}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium flex items-center gap-1"
                    title="Export saved data as JSON"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>JSON</span>
                  </button>
                )}
              </div>
            </div>

            {filteredEntries.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <p className="text-xs text-slate-400">
                  {savedEntries.length === 0
                    ? 'No saved data yet. Use the form above to save any link, client note, or custom information.'
                    : 'No saved records match your current filter.'}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-800">
                {filteredEntries.map((entry, idx) => (
                  <div key={`${entry.id}-${idx}`} className="p-4 hover:bg-slate-800/30 transition-colors space-y-2">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-semibold text-slate-100">{entry.title}</span>
                          <span className="text-slate-600">·</span>
                          <span className="text-indigo-400 font-medium">{entry.category}</span>
                          <span className="text-slate-600">·</span>
                          <span className="text-slate-500 font-mono tabular-nums text-[11px]">
                            {new Date(entry.updatedAt).toLocaleDateString()}
                          </span>
                        </div>
                        {entry.url && (
                          <div className="mt-1 flex items-center gap-2 text-[11px] font-mono">
                            <a
                              href={/^https?:\/\//i.test(entry.url) ? entry.url : `https://${entry.url}`}
                              target="_blank"
                              rel="noreferrer"
                              className="text-sky-400 hover:underline truncate max-w-md inline-flex items-center gap-1"
                            >
                              <span className="truncate">{entry.url}</span>
                              <ExternalLink className="w-3 h-3 shrink-0" />
                            </a>
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1 shrink-0">
                        {entry.url && (
                          <>
                            {onCrawlDomainInAnalyzer && (
                              <button
                                type="button"
                                onClick={() => onCrawlDomainInAnalyzer(entry.url!)}
                                className="px-2 py-1 rounded-md bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 text-[11px] font-medium transition-colors"
                                title="Grab all domain pages & run full Site QA"
                              >
                                Crawl Site
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onTestUrlInAnalyzer(entry.url!)}
                              className="px-2 py-1 rounded-md bg-slate-800 hover:bg-sky-600/20 text-sky-400 text-[11px] font-medium transition-colors"
                              title="Send URL to Multi-Link QA Tester"
                            >
                              Test QA
                            </button>
                            {onAddUrlToLinkList && (
                              <button
                                type="button"
                                onClick={() => {
                                  onAddUrlToLinkList(entry.url!, entry.title);
                                  notify(`Added ${entry.url} to Link List.`);
                                }}
                                className="px-2 py-1 rounded-md bg-slate-800 hover:bg-emerald-600/20 text-emerald-400 text-[11px] font-medium transition-colors"
                                title="Save URL into a Link List"
                              >
                                + Link List
                              </button>
                            )}
                          </>
                        )}
                        {onConvertEntryToProject && (
                          <button
                            type="button"
                            onClick={() => onConvertEntryToProject(entry)}
                            className="px-2 py-1 rounded-md bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 text-[11px] font-medium transition-colors flex items-center gap-1"
                            title="Create a Project directly from this saved record"
                          >
                            <Briefcase className="w-3 h-3" />
                            <span>Project</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleCopyEntry(entry)}
                          className="p-1.5 rounded-md text-slate-400 hover:text-slate-200 hover:bg-slate-800"
                          title="Copy entry"
                        >
                          {copiedId === entry.id ? (
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStartEdit(entry)}
                          className="p-1.5 rounded-md text-slate-400 hover:text-indigo-400 hover:bg-slate-800"
                          title="Edit"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteEntry(entry.id)}
                          className="p-1.5 rounded-md text-slate-400 hover:text-rose-400 hover:bg-slate-800"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {entry.notes && (
                      <p className="text-xs text-slate-300 whitespace-pre-wrap leading-relaxed">
                        {entry.notes}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Saved Link Lists + Saved QA Reports */}
          <div className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ListChecks className="w-4 h-4 text-sky-400" />
                <h2 className="text-sm font-bold text-slate-100">
                  Saved Link QA Reports ({savedQaReports.length})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('Analyze')}
                className="text-xs text-sky-400 hover:text-sky-300 font-semibold flex items-center gap-1"
              >
                <span>Open Link Tester</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {savedQaReports.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400">
                No saved QA reports yet. Run a test in Link QA Tester and click Save Report to store it here.
              </div>
            ) : (
              <div className="divide-y divide-slate-800">
                {savedQaReports.map((rep, idx) => (
                  <div
                    key={`${rep.id}-${idx}`}
                    className="p-4 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-800/30 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-100 truncate">{rep.title}</div>
                      <div className="text-[11px] text-slate-400 font-mono tabular-nums mt-0.5">
                        {rep.totalLinks} links · {rep.passCount} pass · {rep.warningCount} warn ·{' '}
                        {rep.failCount} fail
                        {rep.tasks && rep.tasks.length > 0 ? ` · ${rep.tasks.length} tasks` : ''} ·{' '}
                        {new Date(rep.createdAt).toLocaleDateString()}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenSavedReport(rep)}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium"
                      >
                        Inspect
                      </button>
                      <button
                        type="button"
                        onClick={() => exportMultiLinkQaPdf(rep.results, rep.title, rep.tasks || [])}
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 font-medium flex items-center gap-1"
                      >
                        <FileDown className="w-3.5 h-3.5" />
                        <span>PDF</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteQaReport(rep.id)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400"
                        title="Delete report"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {savedLinkLists.length > 0 && (
              <div className="border-t border-slate-800 p-4 space-y-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Saved URL Queues ({savedLinkLists.length})
                </div>
                <div className="flex flex-wrap gap-2">
                  {savedLinkLists.map((list, idx) => (
                    <div
                      key={`${list.id}-${idx}`}
                      className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs"
                    >
                      <button
                        type="button"
                        onClick={() => onNavigateTab('Analyze')}
                        className="text-slate-200 hover:text-sky-300 font-medium"
                      >
                        {list.name}
                      </button>
                      <span className="text-slate-500 font-mono tabular-nums text-[11px]">
                        ({list.urls.length})
                      </span>
                      {onDeleteLinkList && (
                        <button
                          type="button"
                          onClick={() => onDeleteLinkList(list.id)}
                          className="text-slate-500 hover:text-rose-400"
                          title="Delete URL list"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right 5 Cols: Projects + Client & Dev Tasks + Open Audit Actions */}
        <div className="lg:col-span-5 space-y-6">
          {/* Active Projects */}
          <div className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-800 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <FolderKanban className="w-4 h-4 text-indigo-400" />
                  <h2 className="text-sm font-bold text-slate-100">
                    {filterScope === 'active' ? 'Active Projects' : 'All Projects'} ({displayProjects.length})
                  </h2>
                </div>

                <div className="flex items-center gap-2">
                  <div className="flex items-center bg-slate-950 p-0.5 rounded-lg border border-slate-800 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setFilterScope('active')}
                      className={`px-2 py-1 rounded-md font-medium ${
                        filterScope === 'active' ? 'bg-indigo-600 text-white' : 'text-slate-400'
                      }`}
                    >
                      Active ({activeProjects.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setFilterScope('all')}
                      className={`px-2 py-1 rounded-md font-medium ${
                        filterScope === 'all' ? 'bg-indigo-600 text-white' : 'text-slate-400'
                      }`}
                    >
                      All ({projects.length})
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onNavigateTab('Projects')}
                    className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold"
                  >
                    Directory
                  </button>
                </div>
              </div>

              {projects.length > 0 && (
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs">
                  <Search className="w-3.5 h-3.5 text-slate-500" />
                  <input
                    type="text"
                    value={projectSearch}
                    onChange={(e) => setProjectSearch(e.target.value)}
                    placeholder="Filter projects by name, client, URL..."
                    className="w-full bg-transparent text-slate-200 placeholder-slate-500 focus:outline-none"
                  />
                </div>
              )}
            </div>

            {displayProjects.length === 0 ? (
              <div className="p-8 text-center space-y-3">
                <p className="text-xs text-slate-400">
                  {projects.length === 0
                    ? 'No projects in your workspace yet. Create a new project or import an analyzed URL.'
                    : 'No projects match your current filter.'}
                </p>
                <div className="flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={onNewProject}
                    className="px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
                  >
                    Create Project
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigateTab('Analyze')}
                    className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold"
                  >
                    Analyze URL
                  </button>
                </div>
              </div>
            ) : (
              <div className="divide-y divide-slate-800 max-h-[460px] overflow-y-auto">
                {displayProjects.map((p, idx) => (
                  <div key={`${p.id}-${idx}`} className="p-4 hover:bg-slate-800/30 transition-colors space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="text-sm font-bold text-slate-100 truncate">{p.name}</h3>
                        </div>
                        <div className="text-xs text-slate-400 mt-0.5 truncate">
                          {p.clientName} · {p.websiteType}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {onUpdateProject ? (
                          <select
                            value={p.stage}
                            onChange={(e) => handleStageChange(p, e.target.value as Stage)}
                            className="px-2 py-1 rounded-lg bg-slate-950 border border-slate-800 text-[11px] font-medium text-indigo-300 focus:outline-none"
                            title="Update project stage"
                          >
                            {PROJECT_STAGES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span className="text-[11px] font-medium text-indigo-400">{p.stage}</span>
                        )}

                        <button
                          type="button"
                          onClick={() => onSelectProject(p)}
                          className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-indigo-600 text-slate-200 hover:text-white text-xs font-semibold transition-colors flex items-center gap-1"
                        >
                          <span>Open</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-1 text-xs font-mono tabular-nums">
                      <div>
                        <span className="text-[10px] font-sans text-slate-500 block">Health</span>
                        <span className="text-slate-200 font-semibold">
                          {p.audit ? `${p.audit.overallHealth}/100` : '—'}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] font-sans text-slate-500 block">Pages</span>
                        <span className="text-sky-400 font-semibold">
                          {p.discoveredPages?.length ?? 0}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] font-sans text-slate-500 block">Open Tasks</span>
                        <span className="text-amber-400 font-semibold">
                          {(p.qaTasks || []).filter((t) => t.status !== 'done').length}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px]">
                      {onCrawlDomainInAnalyzer && p.url && p.url !== 'https://example.com' && (
                        <button
                          type="button"
                          onClick={() => onCrawlDomainInAnalyzer(p.url, p.id)}
                          className="px-2 py-1 rounded-md bg-slate-950 hover:bg-slate-800 text-sky-400 border border-slate-800 font-medium"
                        >
                          Site QA
                        </button>
                      )}
                      {onOpenProjectTab && (
                        <>
                          <button
                            type="button"
                            onClick={() => onOpenProjectTab(p, 'Audit')}
                            className="px-2 py-1 rounded-md bg-slate-950 hover:bg-slate-800 text-slate-300 border border-slate-800 font-medium"
                          >
                            Audit
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenProjectTab(p, 'Development')}
                            className="px-2 py-1 rounded-md bg-slate-950 hover:bg-slate-800 text-slate-300 border border-slate-800 font-medium"
                          >
                            Dev IDE
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenProjectTab(p, 'Delivery')}
                            className="px-2 py-1 rounded-md bg-slate-950 hover:bg-slate-800 text-emerald-400 border border-slate-800 font-medium"
                          >
                            Deliver
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Interactive Client & Dev Tasks Across All Projects */}
          <div className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ClipboardList className="w-4 h-4 text-indigo-400" />
                <h2 className="text-sm font-bold text-slate-100">
                  Client & QA Tasks ({openTasksCount})
                </h2>
              </div>

              {projects.length > 0 && (
                <select
                  value={taskProjectFilter}
                  onChange={(e) => setTaskProjectFilter(e.target.value)}
                  className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-[11px] text-slate-300 focus:outline-none max-w-[160px]"
                >
                  <option value="all">All Projects</option>
                  {projects.map((p, idx) => (
                    <option key={`${p.id}-${idx}`} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {filteredTasks.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400">
                No open QA tasks. Run a Site QA crawl on any project URL to generate client & dev tasks.
              </div>
            ) : (
              <div className="divide-y divide-slate-800 max-h-72 overflow-y-auto">
                {filteredTasks.slice(0, 8).map((task, idx) => (
                  <div key={`${task.projectId}-${task.id}-${idx}`} className="p-3.5 flex items-start justify-between gap-2 text-xs">
                    <div className="min-w-0 space-y-0.5">
                      <div className="font-semibold text-slate-100 truncate">{task.title}</div>
                      <div className="text-[11px] text-slate-400 truncate">
                        {task.projectName} · {task.priority} · {task.category}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleCycleTaskStatus(task.project, task.id)}
                        className={`px-2 py-1 rounded-md text-[11px] font-semibold border transition-colors ${
                          task.status === 'in_progress'
                            ? 'bg-sky-500/15 text-sky-300 border-sky-500/30'
                            : 'bg-slate-950 text-slate-300 border-slate-700 hover:border-indigo-500'
                        }`}
                        title="Click to cycle task status (To Do -> In Progress -> Done)"
                      >
                        {task.status === 'in_progress' ? 'In Progress' : 'To Do'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onSelectProject(task.project)}
                        className="p-1.5 rounded-md text-slate-400 hover:text-slate-200 hover:bg-slate-800"
                        title="Open Project"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Prioritized Open Audit Issues */}
          <div className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-amber-400" />
                <h2 className="text-sm font-bold text-slate-100">
                  Open Audit Actions ({allIssuesWithProject.length})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('Improve')}
                className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold"
              >
                View All
              </button>
            </div>

            {allIssuesWithProject.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400">
                No pending audit issues. Audit a project URL to see actionable fixes here.
              </div>
            ) : (
              <div className="divide-y divide-slate-800">
                {allIssuesWithProject.slice(0, 5).map((item, idx) => (
                  <div key={`${item.projectId}-${item.id}-${idx}`} className="p-4 space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`font-semibold uppercase text-[11px] ${
                          item.severity === 'Critical'
                            ? 'text-rose-400'
                            : item.severity === 'High'
                            ? 'text-amber-400'
                            : 'text-indigo-400'
                        }`}
                      >
                        {item.severity} · {item.category}
                      </span>
                      <span className="text-[11px] text-slate-500 truncate max-w-[140px]">
                        {item.projectName}
                      </span>
                    </div>

                    <div className="font-semibold text-slate-100">{item.title}</div>
                    <p className="text-slate-400 line-clamp-2">{item.problem}</p>

                    <div className="flex items-center justify-between pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          const proj = projects.find((p) => p.id === item.projectId);
                          if (proj) onSelectProject(proj);
                        }}
                        className="text-slate-400 hover:text-slate-200 flex items-center gap-1"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>View Project</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onApplyAutoFix(item.projectId, item)}
                        className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold flex items-center gap-1"
                      >
                        <Zap className="w-3 h-3" />
                        <span>Auto-Fix</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
