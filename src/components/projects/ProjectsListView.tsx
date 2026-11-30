'use client';

import React, { useState } from 'react';
import {
  FolderKanban,
  PlusCircle,
  Search,
  ArrowRight,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  Zap,
  Download,
  ShieldAlert,
  Radar,
} from 'lucide-react';
import { Project, Stage } from '../../types';
import { WorkspaceSubTab } from './ProjectWorkspace';

interface ProjectsListViewProps {
  projects: Project[];
  onSelectProject: (p: Project) => void;
  onOpenProjectTab?: (p: Project, tab: WorkspaceSubTab) => void;
  onUpdateProject?: (p: Project) => void;
  onCrawlDomainForProject?: (url: string, projectId: string) => void;
  onNewProject: () => void;
  onDeleteProject?: (projectId: string) => void;
  onPurgeDeliveredProjects?: () => void;
}

const STAGES_LIST: Stage[] = [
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

export const ProjectsListView: React.FC<ProjectsListViewProps> = ({
  projects,
  onSelectProject,
  onOpenProjectTab,
  onUpdateProject,
  onCrawlDomainForProject,
  onNewProject,
  onDeleteProject,
  onPurgeDeliveredProjects,
}) => {
  const [search, setSearch] = useState('');
  const [viewScope, setViewScope] = useState<'active' | 'all' | 'delivered'>('active');
  const [stageFilter, setStageFilter] = useState<string>('All');
  const [projectToDelete, setProjectToDelete] = useState<Project | null>(null);
  const [isPurgeModalOpen, setIsPurgeModalOpen] = useState(false);

  const deliveredCount = projects.filter((p) => p.stage === 'Delivered').length;
  const activeCount = projects.filter((p) => p.stage !== 'Delivered').length;

  const stages = [
    'All',
    'Discovery',
    'Audit',
    'Strategy',
    'Design',
    'Development',
    'QA',
    'Client Review',
    ...(viewScope !== 'active' ? ['Delivered'] : []),
  ];

  const filtered = projects.filter((p) => {
    if (viewScope === 'active' && p.stage === 'Delivered') return false;
    if (viewScope === 'delivered' && p.stage !== 'Delivered') return false;

    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.clientName.toLowerCase().includes(q) ||
      p.industry.toLowerCase().includes(q) ||
      p.url.toLowerCase().includes(q);

    const matchesStage = stageFilter === 'All' || p.stage === stageFilter;
    return matchesSearch && matchesStage;
  });

  const handleDownloadBackup = (project: Project) => {
    const mainHtml = project.codeFiles?.find((f) => f.name === 'index.html')?.content || '';
    const blob = new Blob([mainHtml], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.name.toLowerCase().replace(/\s+/g, '-')}-backup.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-slate-100">Client Projects</h1>
            <span className="text-xs font-mono tabular-nums px-2 py-0.5 rounded-lg bg-slate-900 text-indigo-300 border border-slate-800">
              {viewScope === 'active' ? `${activeCount} Active & New` : `${projects.length} Total`}
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Manage client website workspaces, switch stages, run site QA crawls, or remove completed projects to keep storage lean.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {deliveredCount > 0 && (
            <button
              type="button"
              onClick={() => setIsPurgeModalOpen(true)}
              className="px-3.5 py-2 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
              title="Delete all delivered projects to free platform memory"
            >
              <Trash2 className="w-3.5 h-3.5 text-amber-400" />
              <span>Clean Delivered ({deliveredCount})</span>
            </button>
          )}

          <button
            type="button"
            onClick={onNewProject}
            className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Create New Project</span>
          </button>
        </div>
      </div>

      {/* Scope Navigation Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 border border-slate-800 p-2 rounded-2xl">
        <div className="flex flex-wrap items-center gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800/80">
          <button
            type="button"
            onClick={() => {
              setViewScope('active');
              if (stageFilter === 'Delivered') setStageFilter('All');
            }}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 ${
              viewScope === 'active'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Zap className="w-3.5 h-3.5 text-amber-300" />
            <span>Active & New</span>
            <span className="text-[11px] font-mono tabular-nums opacity-80">
              ({activeCount})
            </span>
          </button>

          <button
            type="button"
            onClick={() => setViewScope('all')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 ${
              viewScope === 'all'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <FolderKanban className="w-3.5 h-3.5 text-sky-400" />
            <span>All Projects</span>
            <span className="text-[11px] font-mono tabular-nums opacity-80">
              ({projects.length})
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setViewScope('delivered');
              setStageFilter('All');
            }}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 ${
              viewScope === 'delivered'
                ? 'bg-emerald-600 text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" />
            <span>Delivered</span>
            <span className="text-[11px] font-mono tabular-nums opacity-80">
              ({deliveredCount})
            </span>
          </button>
        </div>

        <div className="text-[11px] text-slate-400 px-3">
          {viewScope === 'active'
            ? 'Showing only active & new projects to reduce platform load.'
            : viewScope === 'delivered'
            ? 'Completed projects ready for archive download or deletion.'
            : 'Showing all workspace projects.'}
        </div>
      </div>

      {/* Delivered Storage Notice */}
      {deliveredCount > 0 && viewScope === 'active' && (
        <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="text-slate-300">
            <strong>{deliveredCount} delivered project(s)</strong> stored in background. Clean them up anytime to free storage.
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setViewScope('delivered')}
              className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold"
            >
              View Delivered ({deliveredCount})
            </button>
            <button
              type="button"
              onClick={() => setIsPurgeModalOpen(true)}
              className="text-xs text-amber-400 hover:text-amber-300 font-semibold flex items-center gap-1"
            >
              <Trash2 className="w-3 h-3" />
              <span>Purge Delivered</span>
            </button>
          </div>
        </div>
      )}

      {/* Filter & Search Bar */}
      <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 w-full md:w-80 text-xs text-slate-200">
          <Search className="w-3.5 h-3.5 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search projects by name, client, URL, or industry..."
            className="w-full bg-transparent border-none focus:outline-none placeholder-slate-500 text-xs"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto no-scrollbar pb-1 md:pb-0">
          {stages.map((st) => (
            <button
              type="button"
              key={st}
              onClick={() => setStageFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                stageFilter === st
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-950 text-slate-400 hover:text-slate-200 border border-slate-800'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Empty State */}
      {filtered.length === 0 && (
        <div className="p-12 text-center rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-slate-800/80 flex items-center justify-center mx-auto text-slate-400">
            {viewScope === 'delivered' ? (
              <CheckCircle2 className="w-6 h-6 text-emerald-400" />
            ) : (
              <FolderKanban className="w-6 h-6" />
            )}
          </div>
          <div className="space-y-1 max-w-md mx-auto">
            <h3 className="text-base font-bold text-slate-200">
              {viewScope === 'delivered'
                ? 'Zero Delivered Projects Stored'
                : 'No Matching Projects Found'}
            </h3>
            <p className="text-xs text-slate-400">
              {viewScope === 'delivered'
                ? 'All completed projects have been cleanly purged to maintain optimal platform performance.'
                : 'Create your first project or switch between Active & All views.'}
            </p>
          </div>
          <div className="flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={onNewProject}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white"
            >
              Create Project
            </button>
            {viewScope === 'active' && projects.length > 0 && (
              <button
                type="button"
                onClick={() => setViewScope('all')}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200"
              >
                View All Projects
              </button>
            )}
          </div>
        </div>
      )}

      {/* Projects Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((p, idx) => {
          const isDelivered = p.stage === 'Delivered';
          const openIssues = (p.audit?.issues || []).filter((i) => !i.fixed).length;
          const openTasks = (p.qaTasks || []).filter((t) => t.status !== 'done').length;

          return (
            <div
              key={`${p.id}-${idx}`}
              className={`p-5 rounded-2xl bg-slate-900 border transition-colors space-y-4 flex flex-col justify-between ${
                isDelivered
                  ? 'border-emerald-500/30 hover:border-emerald-500/60'
                  : 'border-slate-800 hover:border-indigo-500/60'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="truncate cursor-pointer" onClick={() => onSelectProject(p)}>
                    <h3 className="font-bold text-base text-slate-100 hover:text-indigo-300 transition-colors truncate">
                      {p.name}
                    </h3>
                    <div className="text-xs text-slate-400 mt-0.5 truncate">
                      {p.clientName} · {p.industry}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {onUpdateProject ? (
                      <select
                        value={p.stage}
                        onChange={(e) =>
                          onUpdateProject({
                            ...p,
                            stage: e.target.value as Stage,
                            updatedAt: new Date().toISOString(),
                          })
                        }
                        className={`px-2 py-1 rounded-lg bg-slate-950 border border-slate-800 text-[11px] font-semibold focus:outline-none ${
                          isDelivered ? 'text-emerald-400' : 'text-indigo-300'
                        }`}
                      >
                        {STAGES_LIST.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span
                        className={`text-[11px] font-semibold ${
                          isDelivered ? 'text-emerald-400' : 'text-indigo-400'
                        }`}
                      >
                        {p.stage}
                      </span>
                    )}

                    {onDeleteProject && (
                      <button
                        type="button"
                        onClick={() => setProjectToDelete(p)}
                        className={`p-1.5 rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-500/10 transition-colors ${
                          isDelivered ? 'text-red-400/80 hover:text-red-300' : ''
                        }`}
                        title={
                          isDelivered
                            ? 'Delete delivered project to free platform storage'
                            : 'Delete project'
                        }
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div
                  className="pt-2 border-t border-slate-800 grid grid-cols-3 gap-2 text-center text-xs cursor-pointer font-mono tabular-nums"
                  onClick={() => onSelectProject(p)}
                >
                  <div>
                    <div className="text-[10px] font-sans text-slate-400">Health</div>
                    <div className="font-bold text-indigo-300 mt-0.5">
                      {p.audit ? `${p.audit.overallHealth}%` : '—'}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-sans text-slate-400">Pages / Issues</div>
                    <div className="font-bold text-sky-400 mt-0.5">
                      {p.discoveredPages?.length ?? 0} / {openIssues}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-sans text-slate-400">Open Tasks</div>
                    <div className="font-bold text-amber-400 mt-0.5">{openTasks}</div>
                  </div>
                </div>

                {/* Quick Deep Links into Project Workspace Tabs */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px]">
                  {onCrawlDomainForProject && p.url && p.url !== 'https://example.com' && (
                    <button
                      type="button"
                      onClick={() => onCrawlDomainForProject(p.url, p.id)}
                      className="px-2 py-1 rounded-lg bg-sky-600/15 hover:bg-sky-600/25 text-sky-300 border border-sky-500/25 font-medium flex items-center gap-1"
                    >
                      <Radar className="w-3 h-3" />
                      <span>Site QA</span>
                    </button>
                  )}
                  {onOpenProjectTab && (
                    <>
                      <button
                        type="button"
                        onClick={() => onOpenProjectTab(p, 'Audit')}
                        className="px-2 py-1 rounded-lg bg-slate-950 hover:bg-slate-800 text-slate-300 border border-slate-800 font-medium"
                      >
                        Audit
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenProjectTab(p, 'Design')}
                        className="px-2 py-1 rounded-lg bg-slate-950 hover:bg-slate-800 text-slate-300 border border-slate-800 font-medium"
                      >
                        Design
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenProjectTab(p, 'Development')}
                        className="px-2 py-1 rounded-lg bg-slate-950 hover:bg-slate-800 text-slate-300 border border-slate-800 font-medium"
                      >
                        Dev
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenProjectTab(p, 'Delivery')}
                        className="px-2 py-1 rounded-lg bg-slate-950 hover:bg-slate-800 text-emerald-400 border border-slate-800 font-medium"
                      >
                        Deliver
                      </button>
                    </>
                  )}
                </div>

                {isDelivered && (
                  <div className="p-2.5 rounded-xl bg-emerald-950/30 border border-emerald-500/20 text-[11px] text-emerald-300 flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Handover Complete</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setProjectToDelete(p)}
                      className="text-red-400 hover:text-red-300 font-semibold flex items-center gap-1"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Delete</span>
                    </button>
                  </div>
                )}
              </div>

              <div className="pt-2 flex items-center justify-between border-t border-slate-800/80 text-xs">
                <span className="text-[11px] text-slate-400 font-mono truncate max-w-[160px]">
                  {p.url}
                </span>
                <button
                  type="button"
                  onClick={() => onSelectProject(p)}
                  className="font-semibold text-indigo-400 hover:text-indigo-300 flex items-center gap-1 whitespace-nowrap shrink-0"
                >
                  <span>Open Workspace</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Single Project Delete Modal */}
      {projectToDelete && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-5 shadow-2xl">
            <div className="flex items-start gap-3">
              <div className="p-3 rounded-xl bg-red-500/10 text-red-400 border border-red-500/20 shrink-0">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-100">
                  Delete {projectToDelete.stage === 'Delivered' ? 'Delivered' : ''} Project?
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  You are about to delete <strong className="text-slate-200">{projectToDelete.name}</strong> ({projectToDelete.clientName}).
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-300 space-y-2">
              <div className="flex items-center gap-2 text-amber-400 font-semibold">
                <AlertTriangle className="w-4 h-4" />
                <span>Platform Load & Storage Effect:</span>
              </div>
              <p className="text-slate-400 leading-relaxed">
                Deleting this project removes its HTML code files, version snapshots, and audit metrics from local platform storage.
              </p>
              {projectToDelete.stage === 'Delivered' && (
                <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between">
                  <span className="text-slate-400 text-[11px]">Need to save the code first?</span>
                  <button
                    type="button"
                    onClick={() => handleDownloadBackup(projectToDelete)}
                    className="text-indigo-400 hover:text-indigo-300 text-[11px] font-semibold flex items-center gap-1"
                  >
                    <Download className="w-3 h-3" />
                    <span>Download Backup HTML</span>
                  </button>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setProjectToDelete(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteProject?.(projectToDelete.id);
                  setProjectToDelete(null);
                }}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Yes, Delete & Free Load</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Purge Delivered Modal */}
      {isPurgeModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-5 shadow-2xl">
            <div className="flex items-start gap-3">
              <div className="p-3 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20 shrink-0">
                <Trash2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-100">
                  Clean Up All Delivered Projects?
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  This will remove all <strong className="text-amber-400">{deliveredCount} delivered project(s)</strong> from platform storage.
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-300 space-y-1.5">
              <p className="text-slate-300 font-medium">Why clean delivered projects?</p>
              <p className="text-slate-400 leading-relaxed">
                Delivered projects hold large HTML files, asset trees, and audit histories. Purging them frees up local storage and keeps the studio responsive.
              </p>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setIsPurgeModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (onPurgeDeliveredProjects) {
                    onPurgeDeliveredProjects();
                  } else if (onDeleteProject) {
                    projects
                      .filter((p) => p.stage === 'Delivered')
                      .forEach((p) => onDeleteProject(p.id));
                  }
                  setIsPurgeModalOpen(false);
                }}
                className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Confirm Purge ({deliveredCount} Projects)</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
