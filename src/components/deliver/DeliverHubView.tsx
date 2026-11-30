'use client';

import React, { useState } from 'react';
import {
  Send,
  Download,
  CheckCircle2,
  ArrowRight,
  Trash2,
  AlertTriangle,
  ShieldAlert,
  Briefcase,
  ShieldCheck,
  FileText,
} from 'lucide-react';
import { Project, Stage } from '../../types';
import { WorkspaceSubTab } from '../projects/ProjectWorkspace';

interface DeliverHubViewProps {
  projects: Project[];
  selectedProjectId?: string | null;
  onSelectTargetProject?: (projectId: string | null) => void;
  onSelectProject: (p: Project) => void;
  onOpenProjectTab?: (p: Project, tab: WorkspaceSubTab) => void;
  onUpdateProject?: (p: Project) => void;
  onDeleteProject?: (projectId: string) => void;
}

export const DeliverHubView: React.FC<DeliverHubViewProps> = ({
  projects,
  selectedProjectId = null,
  onSelectTargetProject,
  onSelectProject,
  onOpenProjectTab,
  onUpdateProject,
  onDeleteProject,
}) => {
  const [projectToDelete, setProjectToDelete] = useState<Project | null>(null);
  const [stageFilter, setStageFilter] = useState<'all' | 'ready' | 'delivered'>('all');

  const deliveredProjects = projects.filter((p) => p.stage === 'Delivered');

  const filteredProjects = projects.filter((p) => {
    if (selectedProjectId && p.id !== selectedProjectId) return false;
    if (stageFilter === 'delivered') return p.stage === 'Delivered';
    if (stageFilter === 'ready') return p.stage !== 'Delivered';
    return true;
  });

  const handleExportHtml = (project: Project) => {
    const html = project.codeFiles?.find((f) => f.name === 'index.html')?.content || '';
    if (!html) return;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.name.toLowerCase().replace(/[^a-z0-9]/g, '-')}-release.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleUpdateApproval = (
    project: Project,
    approvalStatus: 'Pending' | 'Approved' | 'Approved with Revisions' | 'Changes Requested'
  ) => {
    if (!onUpdateProject) return;
    onUpdateProject({
      ...project,
      approvalStatus,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleMarkStage = (project: Project, stage: Stage) => {
    if (!onUpdateProject) return;
    onUpdateProject({
      ...project,
      stage,
      updatedAt: new Date().toISOString(),
    });
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Top Banner + Filter & Project Selector */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400 uppercase tracking-wider">
              <Send className="w-4 h-4" />
              <span>Delivery & QA Handover Center</span>
            </div>
            <h1 className="text-2xl font-bold text-slate-100 tracking-tight">
              Client Deliverables, Approvals & Handover
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 max-w-2xl">
              Review QA readiness, update client approval states, export release HTML bundles, mark projects delivered, or remove completed projects to keep storage light.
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
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
              <button
                type="button"
                onClick={() => setStageFilter('all')}
                className={`px-3 py-1.5 rounded-lg font-medium ${
                  stageFilter === 'all' ? 'bg-indigo-600 text-white' : 'text-slate-400'
                }`}
              >
                All ({projects.length})
              </button>
              <button
                type="button"
                onClick={() => setStageFilter('ready')}
                className={`px-3 py-1.5 rounded-lg font-medium ${
                  stageFilter === 'ready' ? 'bg-indigo-600 text-white' : 'text-slate-400'
                }`}
              >
                In Progress ({projects.length - deliveredProjects.length})
              </button>
              <button
                type="button"
                onClick={() => setStageFilter('delivered')}
                className={`px-3 py-1.5 rounded-lg font-medium ${
                  stageFilter === 'delivered' ? 'bg-emerald-600 text-white' : 'text-slate-400'
                }`}
              >
                Delivered ({deliveredProjects.length})
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Delivered Notice */}
      {deliveredProjects.length > 0 && (
        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-slate-300">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>
              <strong>{deliveredProjects.length} project(s) delivered.</strong> Completed projects can be safely deleted after exporting backups to reduce platform load.
            </span>
          </div>
        </div>
      )}

      {/* Projects Delivery List */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-200">
            Portfolio Delivery Readiness ({filteredProjects.length})
          </h2>
        </div>

        {filteredProjects.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400">
            {projects.length === 0
              ? 'No projects in your workspace yet. Create a project to manage deliverables and handovers.'
              : 'No projects match the current filter.'}
          </div>
        ) : (
          <div className="space-y-3">
            {filteredProjects.map((p, idx) => {
              const isDelivered = p.stage === 'Delivered';
              const qaTotal = p.qaChecklist?.length || 0;
              const qaPassed = (p.qaChecklist || []).filter((q) => q.passed).length;
              const tasksTotal = p.qaTasks?.length || 0;
              const tasksDone = (p.qaTasks || []).filter((t) => t.status === 'done').length;
              const hasHtml = Boolean(p.codeFiles?.some((f) => f.content?.trim()));

              return (
                <div
                  key={`${p.id}-${idx}`}
                  className={`p-4 rounded-xl border space-y-3 text-xs transition-colors ${
                    isDelivered
                      ? 'bg-slate-950/90 border-emerald-500/30'
                      : 'bg-slate-950/70 border-slate-800'
                  }`}
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-slate-100 text-sm">{p.name}</span>
                        <span
                          className={`text-[11px] font-semibold ${
                            isDelivered ? 'text-emerald-400' : 'text-indigo-400'
                          }`}
                        >
                          {p.stage}
                        </span>
                      </div>
                      <div className="text-slate-400 text-[11px] font-mono tabular-nums">
                        Client: {p.clientName} · Health: {p.audit ? `${p.audit.overallHealth}%` : '—'} · Checklist: {qaPassed}/{qaTotal} · Tasks: {tasksDone}/{tasksTotal}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {onUpdateProject && (
                        <select
                          value={p.approvalStatus || 'Pending'}
                          onChange={(e) =>
                            handleUpdateApproval(
                              p,
                              e.target.value as 'Pending' | 'Approved' | 'Approved with Revisions' | 'Changes Requested'
                            )
                          }
                          className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-200 text-xs focus:outline-none"
                          title="Update client approval status"
                        >
                          <option value="Pending">Approval: Pending</option>
                          <option value="Approved with Revisions">Approved w/ Revisions</option>
                          <option value="Approved">Approval: Approved</option>
                          <option value="Changes Requested">Changes Requested</option>
                        </select>
                      )}

                      {hasHtml && (
                        <button
                          type="button"
                          onClick={() => handleExportHtml(p)}
                          className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold flex items-center gap-1.5 border border-slate-700 whitespace-nowrap shrink-0"
                        >
                          <Download className="w-3.5 h-3.5 text-sky-400" />
                          <span>HTML</span>
                        </button>
                      )}

                      {onUpdateProject && !isDelivered && (
                        <button
                          type="button"
                          onClick={() => handleMarkStage(p, 'Delivered')}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Mark Delivered</span>
                        </button>
                      )}

                      {onOpenProjectTab && (
                        <>
                          <button
                            type="button"
                            onClick={() => onOpenProjectTab(p, 'QA')}
                            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium flex items-center gap-1"
                          >
                            <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
                            <span>QA</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenProjectTab(p, 'Reports')}
                            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium flex items-center gap-1"
                          >
                            <FileText className="w-3.5 h-3.5 text-indigo-400" />
                            <span>Reports</span>
                          </button>
                        </>
                      )}

                      <button
                        type="button"
                        onClick={() =>
                          onOpenProjectTab ? onOpenProjectTab(p, 'Delivery') : onSelectProject(p)
                        }
                        className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0"
                      >
                        <span>Handover</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>

                      {onDeleteProject && isDelivered && (
                        <button
                          type="button"
                          onClick={() => setProjectToDelete(p)}
                          className="p-2 rounded-lg text-red-400 hover:text-red-300 hover:bg-red-500/10 transition-colors border border-red-500/20"
                          title="Delete delivered project to free platform load"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {projectToDelete && onDeleteProject && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-5 shadow-2xl">
            <div className="flex items-start gap-3">
              <div className="p-3 rounded-xl bg-red-500/10 text-red-400 border border-red-500/20 shrink-0">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-100">
                  Delete Delivered Project?
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  You are about to delete <strong className="text-slate-200">{projectToDelete.name}</strong> ({projectToDelete.clientName}).
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-300 space-y-2">
              <div className="flex items-center gap-2 text-amber-400 font-semibold">
                <AlertTriangle className="w-4 h-4" />
                <span>Platform Load & Memory Optimization:</span>
              </div>
              <p className="text-slate-400 leading-relaxed">
                Removes this delivered workspace, generated HTML code, and audit metrics to reduce browser storage usage.
              </p>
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
                  onDeleteProject(projectToDelete.id);
                  setProjectToDelete(null);
                }}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold flex items-center gap-1.5"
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
