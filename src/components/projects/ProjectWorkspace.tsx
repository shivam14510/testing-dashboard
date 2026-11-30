'use client';

import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  SearchCode,
  Compass,
  Palette,
  Code2,
  Zap,
  ShieldCheck,
  FileText,
  Send,
  Activity,
  ArrowLeft,
  ChevronRight,
  ExternalLink,
  MessageSquare,
  FileEdit,
  Sliders,
  CheckCircle2,
  Gauge,
  Trash2,
  AlertTriangle,
  Download,
  ShieldAlert,
  Radar,
  RefreshCw,
  ClipboardList,
  Plus,
} from 'lucide-react';
import { Project, AgencyBranding, AuditIssue, ProjectStage, QaActionTask } from '../../types';
import { crawlDomainPagesApi } from '../../services/aiService';
import { DiscoveryTab } from '../workspace/DiscoveryTab';
import { AuditTab } from '../workspace/AuditTab';
import { StrategyTab } from '../workspace/StrategyTab';
import { ContentTab } from '../workspace/ContentTab';
import { DesignStudioTab } from '../workspace/DesignStudioTab';
import { DevStudioTab } from '../workspace/DevStudioTab';
import { OptimizationTab } from '../workspace/OptimizationTab';
import { QATab } from '../workspace/QATab';
import { ClientReviewTab } from '../workspace/ClientReviewTab';
import { ReportsTab } from '../workspace/ReportsTab';
import { DeliveryTab } from '../workspace/DeliveryTab';
import { MonitoringTab } from '../workspace/MonitoringTab';
import { ProjectAnalyticsDashboard } from '../workspace/ProjectAnalyticsDashboard';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { getProjectAnalytics } from '../../utils/projectAnalytics';

export type WorkspaceSubTab =
  | 'Overview'
  | 'Analytics'
  | 'Discovery'
  | 'Audit'
  | 'Strategy'
  | 'Content'
  | 'Design'
  | 'Development'
  | 'SEO'
  | 'Performance'
  | 'CRO/UX'
  | 'QA'
  | 'Client Review'
  | 'Reports'
  | 'Delivery'
  | 'Monitoring';

interface ProjectWorkspaceProps {
  project: Project;
  agencyBranding?: AgencyBranding;
  initialTab?: WorkspaceSubTab;
  onUpdateProject: (updated: Project) => void;
  onBackToDashboard: () => void;
  onOpenAI: (prompt?: string) => void;
  onApplyAutoFix: (projectId: string, issue: AuditIssue) => void;
  onApplyAllAutoFixes?: (projectId: string) => void;
  onDeleteProject?: (projectId: string) => void;
  onGrabAndAnalyzeDomain?: (url: string, projectId?: string) => void;
}

export const ProjectWorkspace: React.FC<ProjectWorkspaceProps> = ({
  project,
  agencyBranding,
  initialTab,
  onUpdateProject,
  onBackToDashboard,
  onOpenAI,
  onApplyAutoFix,
  onApplyAllAutoFixes,
  onDeleteProject,
  onGrabAndAnalyzeDomain,
}) => {
  const [activeTab, setActiveTab] = useState<WorkspaceSubTab>(initialTab || 'Overview');
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isGrabbingPages, setIsGrabbingPages] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    } else {
      setActiveTab('Overview');
    }
  }, [project.id, initialTab]);

  const overviewAnalytics = React.useMemo(() => {
    return getProjectAnalytics(project, '7d');
  }, [project]);

  const handleRefreshProjectDomainPages = async () => {
    if (!project.url || project.url === 'https://example.com') return;
    setIsGrabbingPages(true);
    try {
      const crawled = await crawlDomainPagesApi(project.url, 50);
      onUpdateProject({
        ...project,
        discoveredPages: crawled.pages,
        updatedAt: new Date().toISOString(),
      });
    } catch (err) {
      console.error('Failed to grab domain pages for project:', err);
    } finally {
      setIsGrabbingPages(false);
    }
  };

  const handleToggleProjectTask = (taskId: string) => {
    const nextTasks = (project.qaTasks || []).map((t) => {
      if (t.id !== taskId) return t;
      const nextStatus: QaActionTask['status'] =
        t.status === 'todo' ? 'in_progress' : t.status === 'in_progress' ? 'done' : 'todo';
      return { ...t, status: nextStatus };
    });
    onUpdateProject({
      ...project,
      qaTasks: nextTasks,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleAddProjectTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    const task: QaActionTask = {
      id: `proj-task-${Date.now()}`,
      title: newTaskTitle.trim(),
      priority: 'High',
      category: 'Custom',
      affectedUrls: project.url ? [project.url] : [],
      description: `Task created inside ${project.name} workspace.`,
      recommendedFix: 'Complete and mark done before client delivery.',
      status: 'todo',
      createdAt: new Date().toISOString(),
    };
    onUpdateProject({
      ...project,
      qaTasks: [task, ...(project.qaTasks || [])],
      updatedAt: new Date().toISOString(),
    });
    setNewTaskTitle('');
  };

  const handleDeleteProjectTask = (taskId: string) => {
    onUpdateProject({
      ...project,
      qaTasks: (project.qaTasks || []).filter((t) => t.id !== taskId),
      updatedAt: new Date().toISOString(),
    });
  };

  const isDelivered = project.stage === 'Delivered';

  const handleDownloadBackup = () => {
    const mainHtml = project.codeFiles?.find((f) => f.name === 'index.html')?.content || '';
    const blob = new Blob([mainHtml], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.name.toLowerCase().replace(/\s+/g, '-')}-backup.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const tabs: { id: WorkspaceSubTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'Overview', label: 'Overview', icon: Sliders },
    { id: 'Analytics', label: 'Analytics & Vitals', icon: Gauge },
    { id: 'Discovery', label: 'AI Discovery', icon: Sparkles },
    { id: 'Audit', label: 'Full Audit', icon: SearchCode },
    { id: 'Strategy', label: 'Strategy', icon: Compass },
    { id: 'Content', label: 'Content Matrix', icon: FileEdit },
    { id: 'Design', label: 'Design Studio', icon: Palette },
    { id: 'Development', label: 'Dev Studio', icon: Code2 },
    { id: 'Performance', label: 'Performance', icon: Gauge },
    { id: 'SEO', label: 'SEO & Schema', icon: ShieldCheck },
    { id: 'CRO/UX', label: 'CRO & UX', icon: Zap },
    { id: 'QA', label: 'Launch QA', icon: ShieldCheck },
    { id: 'Client Review', label: 'Client Review', icon: MessageSquare },
    { id: 'Reports', label: 'Reports', icon: FileText },
    { id: 'Delivery', label: 'Handover & ZIP', icon: Send },
    { id: 'Monitoring', label: '24/7 Monitor', icon: Activity },
  ];

  const handleApplyIssueFix = (issue: AuditIssue) => {
    onApplyAutoFix(project.id, issue);
  };

  const unfixedIssuesCount = (project.audit?.issues || []).filter((i) => !i.fixed).length;

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6 animate-in fade-in duration-300">
      {/* Breadcrumb & Project Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-900 border border-slate-800 p-5 rounded-2xl shadow-xl">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <button
              onClick={onBackToDashboard}
              className="hover:text-white flex items-center gap-1 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Dashboard</span>
            </button>
            <ChevronRight className="w-3 h-3 text-slate-600" />
            <span className="text-slate-300">{project.clientName}</span>
            <ChevronRight className="w-3 h-3 text-slate-600" />
            <span className="text-indigo-400 font-semibold">{project.name}</span>
          </div>

          <div className="flex flex-wrap items-center gap-3 mt-1">
            <h1 className="text-xl sm:text-2xl font-bold text-slate-100">{project.name}</h1>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-lg bg-indigo-600/20 text-indigo-300 border border-indigo-500/30">
              Stage: {project.stage}
            </span>
          </div>

          <div className="text-xs text-slate-400 flex items-center gap-2">
            <span>{project.websiteType} · {project.industry}</span>
            <span>·</span>
            <a
              href={project.url}
              target="_blank"
              rel="noreferrer"
              className="text-amber-400 hover:underline flex items-center gap-1"
            >
              <span>{project.url}</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="flex flex-wrap items-center gap-2">
          {onGrabAndAnalyzeDomain && project.url && project.url !== 'https://example.com' && (
            <button
              onClick={() => onGrabAndAnalyzeDomain(project.url, project.id)}
              className="px-3.5 py-2 rounded-xl bg-sky-600/20 hover:bg-sky-600/30 text-sky-300 border border-sky-500/30 text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <Radar className="w-3.5 h-3.5 text-sky-400" />
              <span>Grab Pages & Run Site QA</span>
            </button>
          )}

          <button
            onClick={() => onOpenAI(`Analyze the current state of ${project.name} and suggest immediate improvements.`)}
            className="px-3.5 py-2 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 text-xs font-semibold flex items-center gap-1.5 transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>AI Partner Advice</span>
          </button>

          <button
            onClick={() => setActiveTab('Development')}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-all shadow-lg shadow-indigo-600/25 flex items-center gap-1.5"
          >
            <Code2 className="w-4 h-4 text-amber-300" />
            <span>Open Dev IDE</span>
          </button>

          {onDeleteProject && (
            <button
              onClick={() => setIsDeleteModalOpen(true)}
              className={`px-3 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 ${
                isDelivered
                  ? 'bg-red-600/20 hover:bg-red-600/30 text-red-300 border border-red-500/30'
                  : 'bg-slate-900 hover:bg-red-500/10 text-slate-400 hover:text-red-400 border border-slate-800'
              }`}
              title={isDelivered ? 'Delete delivered project to reduce platform load' : 'Delete project'}
            >
              <Trash2 className="w-3.5 h-3.5 text-red-400" />
              <span>{isDelivered ? 'Delete Delivered Project' : 'Delete'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Post-Delivery Platform Resource Optimization Banner */}
      {isDelivered && (
        <div className="p-3.5 rounded-xl bg-gradient-to-r from-slate-900 via-emerald-950/30 to-slate-900 border border-emerald-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-slate-200">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>
              <strong>Project Handover Complete:</strong> You can download source backups and safely delete this workspace to free platform storage and optimize performance.
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setActiveTab('Delivery')}
              className="text-indigo-400 hover:text-indigo-300 font-semibold"
            >
              Export Bundle
            </button>
            {onDeleteProject && (
              <>
                <span className="text-slate-600">•</span>
                <button
                  onClick={() => setIsDeleteModalOpen(true)}
                  className="text-red-400 hover:text-red-300 font-semibold flex items-center gap-1"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Delete to Free Load</span>
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* 15-Stage Sub-Nav Tabs (Scrollable Bar) */}
      <div className="flex gap-1.5 overflow-x-auto pb-2 border-b border-slate-800 no-scrollbar select-none">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition-all ${
                isActive
                  ? 'bg-indigo-600 text-white font-semibold shadow-lg shadow-indigo-600/30 border border-indigo-500'
                  : 'bg-slate-900 text-slate-400 hover:text-slate-200 hover:bg-slate-800 border border-slate-800'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-amber-300' : 'text-slate-400'}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Main Tab Content Render */}
      <div className="mt-4">
        {activeTab === 'Overview' && (
          <div className="space-y-6">
            {/* Quick KPI Overview */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
                <div className="text-[11px] text-slate-400 font-medium">Overall Website Health</div>
                <div className="text-2xl font-bold font-mono tabular-nums text-indigo-400 mt-1">
                  {project.audit ? `${project.audit.overallHealth}/100` : '—'}
                </div>
              </div>
              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
                <div className="text-[11px] text-slate-400 font-medium">Core Web Vitals</div>
                <div className="text-2xl font-bold font-mono tabular-nums text-emerald-400 mt-1">
                  {project.audit ? `${project.audit.categories?.performance ?? 0}%` : '—'}
                </div>
              </div>
              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
                <div className="text-[11px] text-slate-400 font-medium">Launch QA Readiness</div>
                <div className="text-2xl font-bold font-mono tabular-nums text-sky-400 mt-1">
                  {project.qaChecklist && project.qaChecklist.length > 0
                    ? `${Math.round(
                        (project.qaChecklist.filter((q) => q.passed).length /
                          project.qaChecklist.length) *
                          100
                      )}%`
                    : '—'}
                </div>
              </div>
              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
                <div className="text-[11px] text-slate-400 font-medium">Client Approval State</div>
                <div className="text-sm font-bold text-amber-400 mt-2">
                  {project.approvalStatus || 'Pending Review'}
                </div>
              </div>
            </div>

            {/* 1-Click URL Error Remediation Banner on Overview */}
            {unfixedIssuesCount > 0 && (
              <div className="p-5 sm:p-6 rounded-2xl bg-gradient-to-r from-amber-950/40 via-slate-900 to-amber-950/20 border border-amber-500/40 space-y-3 shadow-xl">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs font-bold text-amber-400 uppercase tracking-wider">
                      <Zap className="w-4 h-4 text-amber-400" />
                      <span>URL Error Remediation & Repair Required</span>
                    </div>
                    <h3 className="text-base font-bold text-slate-100">
                      {unfixedIssuesCount} Detected Errors from {project.url} Compromising Performance
                    </h3>
                    <p className="text-xs text-slate-300 max-w-2xl">
                      Unoptimized hero image payloads, missing Schema.org JSON-LD, and displaced mobile CTAs. Auto-repair will inject verified code patches and lift health from {project.audit?.overallHealth || 75}% to 98%.
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <button
                      onClick={() => onApplyAllAutoFixes?.(project.id)}
                      className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-bold text-xs shadow-lg shadow-amber-500/20 flex items-center gap-1.5 transition-all active:scale-95"
                    >
                      <Zap className="w-4 h-4 text-slate-950 fill-slate-950" />
                      <span>Auto-Repair All Errors & Patch HTML</span>
                    </button>
                    <button
                      onClick={() => setActiveTab('Audit')}
                      className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition-colors"
                    >
                      Inspect Errors
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Recharts Analytics Quick Preview Banner on Overview */}
            <div className="p-5 sm:p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4 shadow-xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-200 uppercase tracking-wider">
                    <Gauge className="w-4 h-4 text-indigo-400" />
                    <span>Real-time URL Analytics & Vitals (7-Day Overview)</span>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Live visitor traffic volume and Core Web Vitals progression for {project.url}.
                  </p>
                </div>
                <button
                  onClick={() => setActiveTab('Analytics')}
                  className="px-3.5 py-1.5 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/40 text-xs font-semibold flex items-center gap-1.5 transition-colors self-start sm:self-auto"
                >
                  <span>Open Full Recharts Dashboard</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="h-56 w-full pt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={overviewAnalytics.engagementSeries} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="ovVisitorGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#6366F1" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="#6366F1" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                    <XAxis dataKey="date" stroke="#64748B" fontSize={11} tickLine={false} />
                    <YAxis stroke="#64748B" fontSize={11} tickLine={false} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#020617', borderColor: '#1E293B', borderRadius: '0.75rem', fontSize: '12px' }}
                    />
                    <Area
                      type="monotone"
                      dataKey="visitors"
                      name="Visitors"
                      stroke="#6366F1"
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#ovVisitorGradient)"
                    />
                    <Area
                      type="monotone"
                      dataKey="pageviews"
                      name="Pageviews"
                      stroke="#38BDF8"
                      strokeWidth={2}
                      fillOpacity={0.1}
                      fill="#38BDF8"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Domain Discovered Pages & Client Optimization Tasks */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Discovered Domain Pages */}
              <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                      <Radar className="w-4 h-4 text-sky-400" />
                      <span>Grabbed Domain Pages ({(project.discoveredPages || []).length})</span>
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Internal URLs discovered for {project.url}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleRefreshProjectDomainPages}
                      disabled={isGrabbingPages || !project.url || project.url === 'https://example.com'}
                      className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 text-xs font-semibold flex items-center gap-1.5"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isGrabbingPages ? 'animate-spin' : ''}`} />
                      <span>{isGrabbingPages ? 'Grabbing...' : 'Grab Pages'}</span>
                    </button>
                    {onGrabAndAnalyzeDomain && project.url && project.url !== 'https://example.com' && (
                      <button
                        type="button"
                        onClick={() => onGrabAndAnalyzeDomain(project.url)}
                        className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold"
                      >
                        Run Site QA
                      </button>
                    )}
                  </div>
                </div>

                {!project.discoveredPages || project.discoveredPages.length === 0 ? (
                  <div className="p-5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-400 text-center">
                    No domain pages grabbed yet. Click "Grab Pages" or "Run Site QA" to discover all URLs on this site.
                  </div>
                ) : (
                  <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1">
                    {project.discoveredPages.map((pg, idx) => (
                      <div
                        key={`${pg.url}-${idx}`}
                        className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-medium text-slate-200 truncate">{pg.title}</div>
                          <div className="font-mono text-[11px] text-slate-400 truncate">{pg.url}</div>
                        </div>
                        <span className="text-[10px] font-mono text-slate-500 shrink-0">
                          {pg.source}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Project Client & Dev Action Tasks */}
              <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                      <ClipboardList className="w-4 h-4 text-indigo-400" />
                      <span>Client Optimization Tasks ({(project.qaTasks || []).length})</span>
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Action items to fix and share with your client or team
                    </p>
                  </div>
                </div>

                <form onSubmit={handleAddProjectTask} className="flex items-center gap-2 text-xs">
                  <input
                    type="text"
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                    placeholder="Add task for this website project..."
                    className="flex-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 focus:border-indigo-500 text-slate-100 placeholder-slate-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!newTaskTitle.trim()}
                    className="px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white font-semibold flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add</span>
                  </button>
                </form>

                {!project.qaTasks || project.qaTasks.length === 0 ? (
                  <div className="p-5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-400 text-center">
                    No optimization tasks yet. Run Site QA on this domain or add a task above.
                  </div>
                ) : (
                  <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1">
                    {project.qaTasks.map((t, idx) => (
                      <div
                        key={`${t.id}-${idx}`}
                        className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 flex items-start justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase">
                            <span
                              className={
                                t.priority === 'Critical'
                                  ? 'text-rose-400'
                                  : t.priority === 'High'
                                  ? 'text-amber-400'
                                  : 'text-sky-400'
                              }
                            >
                              {t.priority}
                            </span>
                            <span className="text-slate-600">·</span>
                            <span className="text-indigo-400">{t.category}</span>
                          </div>
                          <div
                            className={`font-medium mt-0.5 ${
                              t.status === 'done' ? 'line-through text-slate-500' : 'text-slate-200'
                            }`}
                          >
                            {t.title}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleToggleProjectTask(t.id)}
                            className={`px-2 py-1 rounded text-[11px] font-semibold ${
                              t.status === 'done'
                                ? 'bg-emerald-600/20 text-emerald-300'
                                : t.status === 'in_progress'
                                ? 'bg-amber-500/20 text-amber-300'
                                : 'bg-slate-800 text-slate-300'
                            }`}
                          >
                            {t.status === 'done'
                              ? 'Done'
                              : t.status === 'in_progress'
                              ? 'In Progress'
                              : 'To Do'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteProjectTask(t.id)}
                            className="p-1 text-slate-500 hover:text-rose-400"
                            title="Delete task"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Quick Navigation Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div
                onClick={() => setActiveTab('Analytics')}
                className="p-5 rounded-2xl bg-slate-900 border border-slate-800 hover:border-indigo-500/60 transition-all cursor-pointer space-y-2 group"
              >
                <div className="flex items-center justify-between text-indigo-400">
                  <Gauge className="w-5 h-5 text-indigo-400" />
                  <span className="text-xs font-mono">Telemetry</span>
                </div>
                <h3 className="font-bold text-slate-100 group-hover:text-indigo-300">
                  Recharts Analytics
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Deep-dive into visitor flow, funnel drop-off, device splits, and CWV telemetry.
                </p>
              </div>

              <div
                onClick={() => setActiveTab('Discovery')}
                className="p-5 rounded-2xl bg-slate-900 border border-slate-800 hover:border-indigo-500/60 transition-all cursor-pointer space-y-2 group"
              >
                <div className="flex items-center justify-between text-indigo-400">
                  <Sparkles className="w-5 h-5 text-amber-400" />
                  <span className="text-xs font-mono">Stage 1</span>
                </div>
                <h3 className="font-bold text-slate-100 group-hover:text-indigo-300">
                  Strategic AI Discovery
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Review the target persona, sitemap hierarchy, and conversion pathways.
                </p>
              </div>

              <div
                onClick={() => setActiveTab('Design')}
                className="p-5 rounded-2xl bg-slate-900 border border-slate-800 hover:border-indigo-500/60 transition-all cursor-pointer space-y-2 group"
              >
                <div className="flex items-center justify-between text-amber-400">
                  <Palette className="w-5 h-5" />
                  <span className="text-xs font-mono">Stage 2</span>
                </div>
                <h3 className="font-bold text-slate-100 group-hover:text-indigo-300">
                  Visual Design Studio
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Explore 3 high-converting design systems and synthesize production code.
                </p>
              </div>

              <div
                onClick={() => setActiveTab('Development')}
                className="p-5 rounded-2xl bg-slate-900 border border-slate-800 hover:border-indigo-500/60 transition-all cursor-pointer space-y-2 group"
              >
                <div className="flex items-center justify-between text-emerald-400">
                  <Code2 className="w-5 h-5" />
                  <span className="text-xs font-mono">Stage 3</span>
                </div>
                <h3 className="font-bold text-slate-100 group-hover:text-indigo-300">
                  Interactive Dev IDE & Sandbox
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Inspect code, preview live on Mobile/Desktop, and run AI coding assistants.
                </p>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'Analytics' && (
          <ProjectAnalyticsDashboard
            project={project}
            onNavigateToTab={(tab) => setActiveTab(tab as WorkspaceSubTab)}
            onApplyAutoFix={handleApplyIssueFix}
          />
        )}

        {activeTab === 'Discovery' && (
          <DiscoveryTab
            project={project}
            onUpdateProject={onUpdateProject}
            onNavigateToTab={(tab) => setActiveTab(tab as WorkspaceSubTab)}
          />
        )}

        {activeTab === 'Audit' && (
          <AuditTab
            project={project}
            onUpdateProject={onUpdateProject}
            onApplyAutoFix={handleApplyIssueFix}
            onApplyAllAutoFixes={() => onApplyAllAutoFixes?.(project.id)}
            onNavigateToTab={(tab) => setActiveTab(tab as WorkspaceSubTab)}
          />
        )}

        {activeTab === 'Strategy' && (
          <StrategyTab
            project={project}
            onNavigateToTab={(tab) => setActiveTab(tab as WorkspaceSubTab)}
          />
        )}

        {activeTab === 'Content' && (
          <ContentTab
            project={project}
            onUpdateProject={onUpdateProject}
            onNavigateToTab={(tab) => setActiveTab(tab as WorkspaceSubTab)}
          />
        )}

        {activeTab === 'Design' && (
          <DesignStudioTab
            project={project}
            onUpdateProject={onUpdateProject}
            onNavigateToTab={(tab) => setActiveTab(tab as WorkspaceSubTab)}
          />
        )}

        {activeTab === 'Development' && (
          <DevStudioTab
            project={project}
            onUpdateProject={onUpdateProject}
          />
        )}

        {(activeTab === 'Performance' || activeTab === 'SEO' || activeTab === 'CRO/UX') && (
          <OptimizationTab
            project={project}
            onUpdateProject={onUpdateProject}
            onApplyAutoFix={handleApplyIssueFix}
            onNavigateToTab={(tab) => setActiveTab(tab as WorkspaceSubTab)}
          />
        )}

        {activeTab === 'QA' && (
          <QATab
            project={project}
            onUpdateProject={onUpdateProject}
            onNavigateToTab={(tab) => setActiveTab(tab as WorkspaceSubTab)}
          />
        )}

        {activeTab === 'Client Review' && (
          <ClientReviewTab
            project={project}
            onUpdateProject={onUpdateProject}
            onNavigateToTab={(tab) => setActiveTab(tab as WorkspaceSubTab)}
          />
        )}

        {activeTab === 'Reports' && (
          <ReportsTab
            project={project}
            agencyBranding={agencyBranding}
            onUpdateProject={onUpdateProject}
          />
        )}

        {activeTab === 'Delivery' && (
          <DeliveryTab
            project={project}
            onUpdateProject={onUpdateProject}
            onNavigateToTab={(tab) => setActiveTab(tab as WorkspaceSubTab)}
            onDeleteProject={onDeleteProject}
          />
        )}

        {activeTab === 'Monitoring' && (
          <MonitoringTab
            project={project}
            onUpdateProject={onUpdateProject}
          />
        )}
      </div>

      {/* Delete Workspace Project Modal */}
      {isDeleteModalOpen && onDeleteProject && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-5 shadow-2xl animate-in zoom-in-95">
            <div className="flex items-start gap-3">
              <div className="p-3 rounded-xl bg-red-500/10 text-red-400 border border-red-500/20 shrink-0">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-100">
                  Delete {isDelivered ? 'Delivered' : ''} Project Workspace?
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  You are about to delete <strong className="text-slate-200">{project.name}</strong> ({project.clientName}).
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-300 space-y-2">
              <div className="flex items-center gap-2 text-amber-400 font-semibold">
                <AlertTriangle className="w-4 h-4" />
                <span>Platform Load & Storage Effect:</span>
              </div>
              <p className="text-slate-400 leading-relaxed">
                Deleting this project completely removes all HTML files, version histories, and audit data from platform storage. This immediately reduces browser memory load and keeps the studio fast and clean.
              </p>
              <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between">
                <span className="text-slate-400 text-[11px]">Save backup copy first:</span>
                <button
                  onClick={handleDownloadBackup}
                  className="text-indigo-400 hover:text-indigo-300 text-[11px] font-semibold flex items-center gap-1"
                >
                  <Download className="w-3 h-3" />
                  <span>Download Backup HTML</span>
                </button>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setIsDeleteModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  setIsDeleteModalOpen(false);
                  onDeleteProject(project.id);
                  onBackToDashboard();
                }}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold transition-all shadow-lg shadow-red-600/30 flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Yes, Delete & Free Platform Load</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
