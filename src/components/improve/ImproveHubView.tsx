'use client';

import React, { useState } from 'react';
import {
  Zap,
  CheckCircle2,
  Eye,
  RefreshCw,
  Radar,
  Briefcase,
  ClipboardList,
  Plus,
  SearchCode,
} from 'lucide-react';
import { Project, AuditIssue, QaActionTask } from '../../types';
import { analyzeWebsiteUrl } from '../../services/aiService';
import { WorkspaceSubTab } from '../projects/ProjectWorkspace';

interface ImproveHubViewProps {
  projects: Project[];
  selectedProjectId?: string | null;
  onSelectTargetProject?: (projectId: string | null) => void;
  onSelectProject: (p: Project) => void;
  onOpenProjectTab?: (p: Project, tab: WorkspaceSubTab) => void;
  onUpdateProject?: (p: Project) => void;
  onApplyAutoFix: (projectId: string, issue: AuditIssue) => void;
  onApplyAllAutoFixes?: (projectId: string) => void;
  onCrawlDomainInAnalyzer?: (url: string, projectId?: string) => void;
}

export const ImproveHubView: React.FC<ImproveHubViewProps> = ({
  projects,
  selectedProjectId = null,
  onSelectTargetProject,
  onSelectProject,
  onOpenProjectTab,
  onUpdateProject,
  onApplyAutoFix,
  onApplyAllAutoFixes,
  onCrawlDomainInAnalyzer,
}) => {
  const [selectedCat, setSelectedCat] = useState('All');
  const [statusFilter, setStatusFilter] = useState<'open' | 'all'>('open');
  const [activeSection, setActiveSection] = useState<'issues' | 'tasks'>('issues');
  const [isScanningId, setIsScanningId] = useState<string | null>(null);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskProjectId, setNewTaskProjectId] = useState('');

  const scopedProjects = selectedProjectId
    ? projects.filter((p) => p.id === selectedProjectId)
    : projects;

  const selectedProject = projects.find((p) => p.id === selectedProjectId) || null;

  const allIssues = scopedProjects.flatMap((p) =>
    (p.audit?.issues || []).map((i) => ({ ...i, projectId: p.id, projectName: p.name }))
  );

  const filteredIssues = allIssues.filter((i) => {
    if (statusFilter === 'open' && i.fixed) return false;
    if (selectedCat === 'All') return true;
    return i.category === selectedCat;
  });

  const allTasks = scopedProjects.flatMap((p) =>
    (p.qaTasks || []).map((t) => ({ ...t, projectId: p.id, projectName: p.name, project: p }))
  );

  const filteredTasks = allTasks.filter((t) =>
    statusFilter === 'open' ? t.status !== 'done' : true
  );

  const handleRunLiveAuditForProject = async (proj: Project) => {
    if (!proj.url || !onUpdateProject) return;
    setIsScanningId(proj.id);
    try {
      const freshAudit = await analyzeWebsiteUrl(proj.url);
      onUpdateProject({
        ...proj,
        audit: freshAudit,
        updatedAt: new Date().toISOString(),
      });
    } catch (err) {
      console.error('Failed to run project audit:', err);
    } finally {
      setIsScanningId(null);
    }
  };

  const handleToggleTaskStatus = (proj: Project, taskId: string) => {
    if (!onUpdateProject) return;
    const nextTasks = (proj.qaTasks || []).map((t) => {
      if (t.id !== taskId) return t;
      const nextStatus: QaActionTask['status'] =
        t.status === 'todo' ? 'in_progress' : t.status === 'in_progress' ? 'done' : 'todo';
      return { ...t, status: nextStatus };
    });
    onUpdateProject({
      ...proj,
      qaTasks: nextTasks,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    const targetId = selectedProjectId || newTaskProjectId || projects[0]?.id;
    const targetProj = projects.find((p) => p.id === targetId);
    if (!targetProj || !newTaskTitle.trim() || !onUpdateProject) return;

    const newTask: QaActionTask = {
      id: `opt-task-${Date.now()}`,
      title: newTaskTitle.trim(),
      priority: 'High',
      category: 'Custom',
      affectedUrls: targetProj.url ? [targetProj.url] : [],
      description: `Added from Optimization hub for ${targetProj.name}.`,
      recommendedFix: 'Complete and verify before launch handover.',
      status: 'todo',
      createdAt: new Date().toISOString(),
    };

    onUpdateProject({
      ...targetProj,
      qaTasks: [newTask, ...(targetProj.qaTasks || [])],
      updatedAt: new Date().toISOString(),
    });
    setNewTaskTitle('');
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Top Banner + Project Selector */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-400 uppercase tracking-wider">
              <Zap className="w-4 h-4" />
              <span>Optimization & Task Remediation</span>
            </div>
            <h1 className="text-2xl font-bold text-slate-100 tracking-tight">
              Cross-Project Issues, Live Audits & QA Tasks
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 max-w-2xl">
              Filter by any project, run live URL audits, apply one-click AI code fixes, or manage client & developer optimization tasks.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs">
              <Briefcase className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
              <select
                value={selectedProjectId || ''}
                onChange={(e) => onSelectTargetProject?.(e.target.value || null)}
                className="bg-transparent text-slate-100 font-medium focus:outline-none max-w-[200px]"
              >
                <option value="">All Projects ({projects.length})</option>
                {projects.map((p, idx) => (
                  <option key={`${p.id}-${idx}`} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            {selectedProject && (
              <>
                <button
                  type="button"
                  onClick={() => handleRunLiveAuditForProject(selectedProject)}
                  disabled={isScanningId === selectedProject.id}
                  className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-100 text-xs font-semibold border border-slate-700 flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 text-sky-400 ${
                      isScanningId === selectedProject.id ? 'animate-spin' : ''
                    }`}
                  />
                  <span>Run Live Audit</span>
                </button>

                {onApplyAllAutoFixes &&
                  (selectedProject.audit?.issues || []).some((i) => !i.fixed) && (
                    <button
                      type="button"
                      onClick={() => onApplyAllAutoFixes(selectedProject.id)}
                      className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      <Zap className="w-3.5 h-3.5 text-amber-300" />
                      <span>Auto-Fix All</span>
                    </button>
                  )}

                {onCrawlDomainInAnalyzer && selectedProject.url && (
                  <button
                    type="button"
                    onClick={() =>
                      onCrawlDomainInAnalyzer(selectedProject.url, selectedProject.id)
                    }
                    className="px-3.5 py-2 rounded-xl bg-sky-600/20 hover:bg-sky-600/30 text-sky-300 border border-sky-500/30 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <Radar className="w-3.5 h-3.5" />
                    <span>Grab Domain QA</span>
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        {/* Project Health Quick Strip when All Projects selected and projects exist */}
        {projects.length > 0 && !selectedProject && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
            {projects.slice(0, 4).map((p, idx) => {
              const openIss = (p.audit?.issues || []).filter((i) => !i.fixed).length;
              const openT = (p.qaTasks || []).filter((t) => t.status !== 'done').length;
              return (
                <div
                  key={`${p.id}-${idx}`}
                  className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-200 truncate">{p.name}</div>
                    <div className="text-[11px] text-slate-400 font-mono tabular-nums mt-0.5">
                      {p.audit ? `${p.audit.overallHealth}%` : 'No Audit'} · {openIss} iss · {openT} tasks
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRunLiveAuditForProject(p)}
                    disabled={isScanningId === p.id}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-indigo-600 text-slate-300 hover:text-white transition-colors shrink-0"
                    title="Run live audit on this project URL"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${
                        isScanningId === p.id ? 'animate-spin' : ''
                      }`}
                    />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Controls Bar: Issues vs Tasks + Open/All Filter + Category Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center bg-slate-900 p-1 rounded-xl border border-slate-800 text-xs">
            <button
              type="button"
              onClick={() => setActiveSection('issues')}
              className={`px-3.5 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                activeSection === 'issues'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <SearchCode className="w-3.5 h-3.5" />
              <span>Audit Issues ({allIssues.filter((i) => !i.fixed).length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('tasks')}
              className={`px-3.5 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                activeSection === 'tasks'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <ClipboardList className="w-3.5 h-3.5" />
              <span>Project QA Tasks ({allTasks.filter((t) => t.status !== 'done').length})</span>
            </button>
          </div>

          <div className="flex items-center bg-slate-900 p-1 rounded-xl border border-slate-800 text-xs">
            <button
              type="button"
              onClick={() => setStatusFilter('open')}
              className={`px-3 py-1.5 rounded-lg font-medium ${
                statusFilter === 'open' ? 'bg-slate-800 text-slate-100' : 'text-slate-400'
              }`}
            >
              Open Only
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className={`px-3 py-1.5 rounded-lg font-medium ${
                statusFilter === 'all' ? 'bg-slate-800 text-slate-100' : 'text-slate-400'
              }`}
            >
              All
            </button>
          </div>
        </div>

        {activeSection === 'issues' && (
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1 md:pb-0">
            {['All', 'Performance', 'SEO', 'UX', 'CRO', 'Accessibility', 'Technical'].map((cat) => (
              <button
                type="button"
                key={cat}
                onClick={() => setSelectedCat(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  selectedCat === cat
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* SECTION 1: Audit Issues */}
      {activeSection === 'issues' && (
        <div className="space-y-3">
          {filteredIssues.length === 0 ? (
            <div className="p-10 text-center rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
              <p className="text-xs text-slate-400">
                {projects.length === 0
                  ? 'No projects created yet. Create a project or analyze a URL to start optimizing.'
                  : 'No matching audit issues in this view. Select a project above and click "Run Live Audit" to scan its URL.'}
              </p>
              {selectedProject && (
                <button
                  type="button"
                  onClick={() => handleRunLiveAuditForProject(selectedProject)}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
                >
                  Run Live Audit on {selectedProject.name}
                </button>
              )}
            </div>
          ) : (
            filteredIssues.map((item, idx) => (
              <div
                key={`${item.projectId}-${item.id}-${idx}`}
                className={`p-5 rounded-2xl bg-slate-900 border transition-colors space-y-3 ${
                  item.fixed ? 'border-emerald-500/30 opacity-75' : 'border-slate-800'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span
                      className={`font-bold uppercase text-[11px] ${
                        item.severity === 'Critical'
                          ? 'text-rose-400'
                          : item.severity === 'High'
                          ? 'text-amber-400'
                          : 'text-indigo-400'
                      }`}
                    >
                      {item.severity} · {item.category}
                    </span>
                    <span className="text-slate-600">·</span>
                    <span className="text-slate-400 font-medium">
                      Project: <strong className="text-slate-200">{item.projectName}</strong>
                    </span>
                  </div>
                  <span className="text-xs font-mono text-emerald-400 font-semibold">
                    {item.estimatedImpact}
                  </span>
                </div>

                <h3 className="font-bold text-sm text-slate-100">{item.title}</h3>
                <p className="text-xs text-slate-400 leading-relaxed">{item.problem}</p>

                <div className="pt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 text-xs">
                  <span className="text-slate-400">
                    Fix: <strong className="text-slate-300">{item.autoFixAction || item.recommendedSolution}</strong>
                  </span>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const p = projects.find((proj) => proj.id === item.projectId);
                        if (p) {
                          if (onOpenProjectTab) onOpenProjectTab(p, 'Audit');
                          else onSelectProject(p);
                        }
                      }}
                      className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs flex items-center gap-1"
                    >
                      <Eye className="w-3 h-3" />
                      <span>Open Audit</span>
                    </button>

                    {!item.fixed ? (
                      <button
                        type="button"
                        onClick={() => onApplyAutoFix(item.projectId, item)}
                        className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center gap-1"
                      >
                        <Zap className="w-3 h-3 text-amber-300" />
                        <span>Apply AI Fix</span>
                      </button>
                    ) : (
                      <span className="text-emerald-400 font-semibold flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Fixed</span>
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* SECTION 2: Project QA & Optimization Tasks */}
      {activeSection === 'tasks' && (
        <div className="space-y-4">
          {projects.length > 0 && onUpdateProject && (
            <form
              onSubmit={handleAddTask}
              className="p-4 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row gap-2.5 text-xs"
            >
              {!selectedProject && (
                <select
                  value={newTaskProjectId || projects[0]?.id || ''}
                  onChange={(e) => setNewTaskProjectId(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 focus:outline-none sm:w-52"
                >
                  {projects.map((p, idx) => (
                    <option key={`${p.id}-${idx}`} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              )}
              <input
                type="text"
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                placeholder="Add new optimization or client action task..."
                className="flex-1 px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
              />
              <button
                type="submit"
                disabled={!newTaskTitle.trim()}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Task</span>
              </button>
            </form>
          )}

          {filteredTasks.length === 0 ? (
            <div className="p-10 text-center rounded-2xl bg-slate-900 border border-slate-800 text-xs text-slate-400">
              No QA tasks found. Run "Grab Domain QA" on a project or add a task above.
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredTasks.map((task, idx) => (
                <div
                  key={`${task.projectId}-${task.id}-${idx}`}
                  className={`p-4 rounded-2xl bg-slate-900 border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs ${
                    task.status === 'done' ? 'border-emerald-500/30 opacity-70' : 'border-slate-800'
                  }`}
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`font-bold uppercase text-[11px] ${
                          task.priority === 'Critical'
                            ? 'text-rose-400'
                            : task.priority === 'High'
                            ? 'text-amber-400'
                            : 'text-indigo-400'
                        }`}
                      >
                        {task.priority} · {task.category}
                      </span>
                      <span className="text-slate-600">·</span>
                      <span className="text-slate-400 font-medium">{task.projectName}</span>
                    </div>
                    <div className="font-semibold text-sm text-slate-100">{task.title}</div>
                    <div className="text-slate-400">{task.recommendedFix}</div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleToggleTaskStatus(task.project, task.id)}
                      className={`px-3 py-1.5 rounded-lg font-semibold border transition-colors ${
                        task.status === 'done'
                          ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                          : task.status === 'in_progress'
                          ? 'bg-sky-500/15 text-sky-300 border-sky-500/30'
                          : 'bg-slate-950 text-slate-300 border-slate-700 hover:border-indigo-500'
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
                      onClick={() => onSelectProject(task.project)}
                      className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium"
                    >
                      Workspace
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
