'use client';

import React from 'react';
import {
  LayoutDashboard,
  PlusCircle,
  SearchCode,
  Zap,
  TrendingUp,
  FolderKanban,
  Send,
  Settings,
  Sparkles,
  ChevronRight,
  ArrowUpRight,
  CalendarClock,
} from 'lucide-react';

export type TopLevelTab =
  | 'Dashboard'
  | 'Create'
  | 'Analyze'
  | 'Schedule'
  | 'Improve'
  | 'Intelligence'
  | 'Projects'
  | 'Deliver'
  | 'Settings';

interface SidebarProps {
  currentTab: TopLevelTab;
  isInsideProjectWorkspace?: boolean;
  onSelectTab: (tab: TopLevelTab) => void;
  contextProjectName?: string;
  onOpenContextProject?: () => void;
  onNewProject: () => void;
  onOpenAI: () => void;
  counts?: {
    activeProjects: number;
    openIssuesAndTasks: number;
    savedReports: number;
    readyToDeliver: number;
    scheduledReports?: number;
  };
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  isInsideProjectWorkspace,
  onSelectTab,
  contextProjectName,
  onOpenContextProject,
  onNewProject,
  onOpenAI,
  counts,
}) => {
  const navItems: {
    id: TopLevelTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    count?: number;
  }[] = [
    { id: 'Dashboard', label: 'Dashboard', icon: LayoutDashboard },
    {
      id: 'Analyze',
      label: 'Analyze & QA Links',
      icon: SearchCode,
      count: counts?.savedReports,
    },
    {
      id: 'Schedule',
      label: 'Test Schedule',
      icon: CalendarClock,
      count: counts?.scheduledReports,
    },
    { id: 'Create', label: 'Create Hub', icon: PlusCircle },
    {
      id: 'Projects',
      label: 'Projects',
      icon: FolderKanban,
      count: counts?.activeProjects,
    },
    {
      id: 'Improve',
      label: 'Optimization',
      icon: Zap,
      count: counts?.openIssuesAndTasks,
    },
    { id: 'Intelligence', label: 'Intelligence', icon: TrendingUp },
    {
      id: 'Deliver',
      label: 'Deliver & QA',
      icon: Send,
      count: counts?.readyToDeliver,
    },
    { id: 'Settings', label: 'Settings', icon: Settings },
  ];

  return (
    <aside className="w-60 bg-slate-900 border-r border-slate-800 flex flex-col justify-between shrink-0 select-none">
      <div className="p-4 space-y-5">
        <button
          type="button"
          onClick={onNewProject}
          className="w-full py-2.5 px-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
        >
          <PlusCircle className="w-4 h-4" />
          <span>New Project</span>
        </button>

        <div className="space-y-1">
          <div className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Navigation
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = isInsideProjectWorkspace
              ? item.id === 'Projects'
              : currentTab === item.id;
            return (
              <button
                type="button"
                key={item.id}
                onClick={() => onSelectTab(item.id)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-medium transition-colors ${
                  isActive
                    ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/30 font-semibold'
                    : 'text-slate-300 hover:bg-slate-800/70 hover:text-slate-100 border border-transparent'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-indigo-400' : 'text-slate-400'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {typeof item.count === 'number' && item.count > 0 && (
                  <span
                    className={`text-[11px] font-mono tabular-nums shrink-0 ${
                      isActive ? 'text-indigo-300' : 'text-slate-500'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="p-4 border-t border-slate-800 space-y-3">
        {contextProjectName && (
          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs space-y-2">
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-indigo-400">
                {isInsideProjectWorkspace ? 'Open Workspace' : 'Selected Project'}
              </div>
              <div className="font-semibold text-slate-200 truncate mt-0.5">
                {contextProjectName}
              </div>
            </div>
            {!isInsideProjectWorkspace && onOpenContextProject && (
              <button
                type="button"
                onClick={onOpenContextProject}
                className="w-full py-1.5 px-2 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/30 text-indigo-300 text-[11px] font-semibold flex items-center justify-center gap-1 transition-colors"
              >
                <span>Open Project Workspace</span>
                <ArrowUpRight className="w-3 h-3" />
              </button>
            )}
          </div>
        )}

        <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs space-y-2">
          <div className="flex items-center gap-2 text-indigo-300 font-semibold">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>Studio Assistant</span>
          </div>
          <p className="text-[11px] text-slate-400 leading-relaxed">
            Discovery, audits, code edits & reporting support.
          </p>
          <button
            type="button"
            onClick={onOpenAI}
            className="w-full py-1.5 px-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors"
          >
            <span>Open Assistant</span>
            <ChevronRight className="w-3 h-3" />
          </button>
        </div>
      </div>
    </aside>
  );
};
