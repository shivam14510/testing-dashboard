'use client';

import React, { useState, useEffect } from 'react';
import {
  Search,
  PlusCircle,
  SearchCode,
  Zap,
  TrendingUp,
  FolderKanban,
  FileText,
  Sparkles,
  ArrowRight,
  Settings,
  X,
  CalendarClock,
} from 'lucide-react';
import { Project } from '../../types';
import { TopLevelTab } from './Sidebar';

interface CommandPaletteProps {
  isOpen: boolean;
  onOpen?: () => void;
  onClose: () => void;
  projects: Project[];
  onSelectProject: (p: Project) => void;
  onNavigateTab: (tab: TopLevelTab) => void;
  onNewProject: () => void;
  onOpenAI: (initialPrompt?: string) => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  isOpen,
  onOpen,
  onClose,
  projects,
  onSelectProject,
  onNavigateTab,
  onNewProject,
}) => {
  const [query, setQuery] = useState('');

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (isOpen) {
          onClose();
        } else {
          onOpen?.();
        }
      }
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onOpen, onClose]);

  if (!isOpen) return null;

  const filteredProjects = projects.filter(
    (p) =>
      p.name.toLowerCase().includes(query.toLowerCase()) ||
      p.clientName.toLowerCase().includes(query.toLowerCase()) ||
      p.industry.toLowerCase().includes(query.toLowerCase()) ||
      p.url.toLowerCase().includes(query.toLowerCase())
  );

  const quickActions = [
    {
      label: 'Create New Project',
      sub: 'Start new website workspace with Domain Crawl & Discovery',
      icon: PlusCircle,
      action: () => {
        onNewProject();
        onClose();
      },
    },
    {
      label: 'Analyze & QA Links',
      sub: 'Crawl domain pages, run multi-link CTA/image/JS checks & export PDF',
      icon: SearchCode,
      action: () => {
        onNavigateTab('Analyze');
        onClose();
      },
    },
    {
      label: 'Testing Schedule & Auto-Crawl',
      sub: 'Schedule all-project crawls, export consolidated reports & email via Gmail',
      icon: CalendarClock,
      action: () => {
        onNavigateTab('Schedule');
        onClose();
      },
    },
    {
      label: 'Create Hub (Prompt-to-Site)',
      sub: 'Generate full responsive HTML/Tailwind production code',
      icon: Sparkles,
      action: () => {
        onNavigateTab('Create');
        onClose();
      },
    },
    {
      label: 'Projects Directory',
      sub: 'Browse, filter, and manage all active or delivered projects',
      icon: FolderKanban,
      action: () => {
        onNavigateTab('Projects');
        onClose();
      },
    },
    {
      label: 'Optimization & Auto-Fix',
      sub: 'Review audit issues, open QA tasks, and apply one-click fixes',
      icon: Zap,
      action: () => {
        onNavigateTab('Improve');
        onClose();
      },
    },
    {
      label: 'Competitor & Keyword Intelligence',
      sub: 'Benchmark live competitor URLs & organize project SEO keywords',
      icon: TrendingUp,
      action: () => {
        onNavigateTab('Intelligence');
        onClose();
      },
    },
    {
      label: 'Deliver & QA Center',
      sub: 'Manage QA checklists, approvals, exports, and handover cleanup',
      icon: FileText,
      action: () => {
        onNavigateTab('Deliver');
        onClose();
      },
    },
    {
      label: 'Workspace Settings & Backups',
      sub: 'Configure agency branding and export/import full backups',
      icon: Settings,
      action: () => {
        onNavigateTab('Settings');
        onClose();
      },
    },
  ];

  const filteredActions = quickActions.filter(
    (a) =>
      !query.trim() ||
      a.label.toLowerCase().includes(query.toLowerCase()) ||
      a.sub.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-slate-950/80 backdrop-blur-sm">
      <div className="fixed inset-0" onClick={onClose} />

      <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden z-10">
        <div className="flex items-center px-4 py-3.5 border-b border-slate-800 gap-3">
          <Search className="w-5 h-5 text-indigo-400 shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search projects, trigger tools, or jump to any navigation tab..."
            className="w-full bg-transparent border-none text-slate-100 placeholder-slate-500 text-sm focus:outline-none focus:ring-0"
            autoFocus
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="text-slate-400 hover:text-white text-xs"
            >
              Clear
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md text-slate-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-3 space-y-4">
          <div>
            <div className="px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center justify-between">
              <span>Projects ({filteredProjects.length})</span>
              <span className="text-[10px] text-slate-500">Click to open workspace</span>
            </div>
            <div className="mt-1 space-y-1">
              {filteredProjects.length === 0 ? (
                <div className="px-3 py-2 text-xs text-slate-400">No matching projects found</div>
              ) : (
                filteredProjects.map((p) => (
                  <button
                    type="button"
                    key={p.id}
                    onClick={() => {
                      onSelectProject(p);
                      onClose();
                    }}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-left hover:bg-slate-800 transition-colors group"
                  >
                    <div className="flex items-center gap-3 truncate">
                      <FolderKanban className="w-4 h-4 text-indigo-400 shrink-0" />
                      <div className="truncate">
                        <div className="text-xs font-semibold text-slate-200 group-hover:text-indigo-300">
                          {p.name}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {p.clientName} · {p.industry} · {p.stage}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs font-mono tabular-nums px-2 py-0.5 rounded bg-slate-950 text-amber-400 border border-slate-800">
                        {p.audit ? `${p.audit.overallHealth}/100` : 'No Audit'}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-white" />
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>

          <div>
            <div className="px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Navigation & Quick Actions
            </div>
            <div className="mt-1 space-y-1">
              {filteredActions.map((act, idx) => {
                const Icon = act.icon;
                return (
                  <button
                    type="button"
                    key={idx}
                    onClick={act.action}
                    className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-left hover:bg-slate-800 transition-colors group"
                  >
                    <div className="w-8 h-8 rounded-lg bg-slate-800 group-hover:bg-indigo-600/30 flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4 text-indigo-400 group-hover:text-indigo-300" />
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-slate-200 group-hover:text-indigo-300">
                        {act.label}
                      </div>
                      <div className="text-[11px] text-slate-400">{act.sub}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="px-4 py-2 bg-slate-950/80 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
          <span>Click any project or navigation hub</span>
          <div>ESC to close</div>
        </div>
      </div>
    </div>
  );
};
