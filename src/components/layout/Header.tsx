'use client';

import React, { useState } from 'react';
import {
  Search,
  Command,
  Sparkles,
  Bell,
  Layers,
  ChevronDown,
  CheckCircle2,
  Plus,
} from 'lucide-react';
import { Project } from '../../types';

interface HeaderProps {
  projects: Project[];
  activeProject: Project | null;
  agencyName?: string;
  onSelectProject: (project: Project | null) => void;
  onOpenCommandPalette: () => void;
  onToggleAIAssistant: () => void;
  onNewProject: () => void;
  isAIAssistantOpen: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  projects,
  activeProject,
  agencyName,
  onSelectProject,
  onOpenCommandPalette,
  onToggleAIAssistant,
  onNewProject,
  isAIAssistantOpen,
}) => {
  const [showProjectDropdown, setShowProjectDropdown] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);

  const realAlerts = projects.flatMap((p) => {
    const items: { id: string; title: string; detail: string; project: Project }[] = [];
    const openIssues = (p.audit?.issues || []).filter((i) => !i.fixed);
    const openTasks = (p.qaTasks || []).filter((t) => t.status !== 'done');
    if (openIssues.length > 0) {
      items.push({
        id: `${p.id}-issues`,
        title: `${p.name}: ${openIssues.length} open audit issue(s)`,
        detail: openIssues[0].title,
        project: p,
      });
    }
    if (openTasks.length > 0) {
      items.push({
        id: `${p.id}-tasks`,
        title: `${p.name}: ${openTasks.length} open QA task(s)`,
        detail: openTasks[0].title,
        project: p,
      });
    }
    if (p.stage === 'Client Review' && p.approvalStatus === 'Approved') {
      items.push({
        id: `${p.id}-approved`,
        title: `${p.name}: Client review approved`,
        detail: 'Ready for final handover.',
        project: p,
      });
    }
    return items;
  });

  const displayWorkspaceName = agencyName?.trim() || 'Web Studio Workspace';

  return (
    <header className="sticky top-0 z-40 h-16 bg-slate-900/95 backdrop-blur-md border-b border-slate-800 px-4 lg:px-6 flex items-center justify-between">
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center">
            <Layers className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="hidden sm:block">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-indigo-400">
              Studio OS
            </div>
            <div className="text-sm font-semibold text-slate-100 leading-none max-w-[180px] truncate">
              {displayWorkspaceName}
            </div>
          </div>
        </div>

        {/* Project Switcher */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowProjectDropdown(!showProjectDropdown)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-xs font-medium text-slate-200 transition-colors max-w-[200px] sm:max-w-[260px]"
          >
            <span className="truncate font-medium">
              {activeProject ? activeProject.name : 'Workspace Overview'}
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0 ml-auto" />
          </button>

          {showProjectDropdown && (
            <>
              <div
                className="fixed inset-0 z-20"
                onClick={() => setShowProjectDropdown(false)}
              />
              <div className="absolute left-0 mt-2 w-72 rounded-xl bg-slate-900 border border-slate-700 shadow-2xl z-30 p-1.5">
                <div className="px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400 border-b border-slate-800">
                  Switch Workspace
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onSelectProject(null);
                    setShowProjectDropdown(false);
                  }}
                  className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium flex items-center justify-between transition-colors ${
                    !activeProject
                      ? 'bg-indigo-600/20 text-indigo-300'
                      : 'text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <span>Studio Dashboard</span>
                  {!activeProject && <CheckCircle2 className="w-3.5 h-3.5 text-indigo-400" />}
                </button>
                <div className="my-1 border-t border-slate-800" />
                <div className="max-h-60 overflow-y-auto space-y-1">
                  {projects.length === 0 ? (
                    <div className="px-3 py-3 text-xs text-slate-500">
                      No projects created yet.
                    </div>
                  ) : (
                    projects.map((p, idx) => (
                      <button
                        type="button"
                        key={`${p.id}-${idx}`}
                        onClick={() => {
                          onSelectProject(p);
                          setShowProjectDropdown(false);
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg text-xs flex items-center justify-between transition-colors ${
                          activeProject?.id === p.id
                            ? 'bg-indigo-600/20 text-indigo-300 font-semibold'
                            : 'text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        <div className="truncate pr-2">
                          <div className="truncate font-medium">{p.name}</div>
                          <div className="text-[10px] text-slate-400">
                            {p.clientName} · {p.stage}
                          </div>
                        </div>
                        {activeProject?.id === p.id && (
                          <CheckCircle2 className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                        )}
                      </button>
                    ))
                  )}
                </div>
                <div className="mt-1 pt-1 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => {
                      setShowProjectDropdown(false);
                      onNewProject();
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg text-xs font-medium text-indigo-400 hover:bg-indigo-500/10 flex items-center gap-2"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Create New Project</span>
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Center: Command Palette Trigger */}
      <div className="hidden md:flex items-center flex-1 max-w-md mx-6">
        <button
          type="button"
          onClick={onOpenCommandPalette}
          className="w-full flex items-center justify-between px-3.5 py-2 rounded-xl bg-slate-950 hover:bg-slate-950/80 border border-slate-800 hover:border-slate-700 text-xs text-slate-400 transition-colors"
        >
          <div className="flex items-center gap-2">
            <Search className="w-3.5 h-3.5 text-slate-400" />
            <span>Search projects, actions, or tools...</span>
          </div>
          <kbd className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-[10px] font-mono text-slate-300">
            <Command className="w-2.5 h-2.5" /> K
          </kbd>
        </button>
      </div>

      {/* Right Actions */}
      <div className="flex items-center gap-2 sm:gap-3">
        <button
          type="button"
          onClick={onOpenCommandPalette}
          className="md:hidden p-2 rounded-lg bg-slate-800 text-slate-300 hover:text-white"
          title="Search"
        >
          <Search className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onToggleAIAssistant}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors border whitespace-nowrap shrink-0 ${
            isAIAssistantOpen
              ? 'bg-indigo-600 text-white border-indigo-500'
              : 'bg-slate-950 hover:bg-slate-800 text-indigo-300 border-slate-800'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
          <span className="hidden sm:inline">AI Partner</span>
        </button>

        <div className="relative">
          <button
            type="button"
            onClick={() => setShowNotifications(!showNotifications)}
            className="p-2 rounded-lg bg-slate-950 border border-slate-800 hover:bg-slate-800 text-slate-300 hover:text-white relative transition-colors"
            title="Notifications"
          >
            <Bell className="w-4 h-4" />
            {realAlerts.length > 0 && (
              <span className="absolute -top-1 -right-1 px-1 min-w-[16px] h-4 rounded bg-amber-500 text-slate-950 text-[10px] font-mono font-bold flex items-center justify-center">
                {realAlerts.length}
              </span>
            )}
          </button>

          {showNotifications && (
            <>
              <div
                className="fixed inset-0 z-20"
                onClick={() => setShowNotifications(false)}
              />
              <div className="absolute right-0 mt-2 w-80 rounded-xl bg-slate-900 border border-slate-700 shadow-2xl z-30 p-2">
                <div className="px-3 py-2 text-xs font-semibold text-slate-200 border-b border-slate-800 flex items-center justify-between">
                  <span>Workspace Alerts</span>
                  <span className="text-[10px] text-slate-400 font-mono tabular-nums">
                    {realAlerts.length} active
                  </span>
                </div>
                {realAlerts.length === 0 ? (
                  <div className="p-4 text-center text-xs text-slate-400">
                    No pending alerts.
                  </div>
                ) : (
                  <div className="py-2 space-y-2 text-xs max-h-64 overflow-y-auto">
                    {realAlerts.map((alert, idx) => (
                      <button
                        type="button"
                        key={`${alert.id}-${idx}`}
                        onClick={() => {
                          onSelectProject(alert.project);
                          setShowNotifications(false);
                        }}
                        className="w-full text-left p-2.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 transition-colors"
                      >
                        <div className="font-semibold text-slate-200">{alert.title}</div>
                        <div className="text-slate-400 text-[11px] mt-0.5 truncate">
                          {alert.detail}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
};
