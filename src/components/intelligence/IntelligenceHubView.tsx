'use client';

import React, { useState } from 'react';
import {
  TrendingUp,
  Target,
  Globe,
  RefreshCw,
  Trash2,
  Briefcase,
  SearchCode,
  Plus,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  X,
} from 'lucide-react';
import {
  CompetitorBenchmarkRecord,
  Project,
  QaActionTask,
} from '../../types';
import { analyzeWebsiteUrl, runLinkQaTest } from '../../services/aiService';

interface IntelligenceHubViewProps {
  projects: Project[];
  selectedProjectId?: string | null;
  onSelectTargetProject?: (projectId: string | null) => void;
  onSelectProject: (p: Project) => void;
  onUpdateProject: (p: Project) => void;
  competitors: CompetitorBenchmarkRecord[];
  onCompetitorsChange: (records: CompetitorBenchmarkRecord[]) => void;
  onTestUrlInAnalyzer?: (url: string, projectId?: string) => void;
}

export const IntelligenceHubView: React.FC<IntelligenceHubViewProps> = ({
  projects,
  selectedProjectId = null,
  onSelectTargetProject,
  onSelectProject,
  onUpdateProject,
  competitors,
  onCompetitorsChange,
  onTestUrlInAnalyzer,
}) => {
  const [compUrl, setCompUrl] = useState('');
  const [compName, setCompName] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [newKeyword, setNewKeyword] = useState('');
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const selectedProject = projects.find((p) => p.id === selectedProjectId) || null;

  const visibleCompetitors = competitors.filter((c) =>
    selectedProject ? !c.projectId || c.projectId === selectedProject.id : true
  );

  const showNotice = (msg: string) => {
    setActionNotice(msg);
    setTimeout(() => setActionNotice(null), 3000);
  };

  const handleScanCompetitor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!compUrl.trim() || isScanning) return;

    const normalizedUrl = /^https?:\/\//i.test(compUrl.trim())
      ? compUrl.trim()
      : `https://${compUrl.trim()}`;

    setIsScanning(true);
    setScanError(null);

    try {
      const [auditRes, linkQaRes] = await Promise.all([
        analyzeWebsiteUrl(normalizedUrl),
        runLinkQaTest(normalizedUrl).catch(() => null),
      ]);

      const host = normalizedUrl.replace(/^https?:\/\/(www\.)?/i, '').split('/')[0];
      const record: CompetitorBenchmarkRecord = {
        id: `comp-${Date.now()}`,
        projectId: selectedProject?.id,
        name: compName.trim() || host,
        url: normalizedUrl,
        scannedAt: new Date().toISOString(),
        overallHealth: auditRes.overallHealth,
        performanceScore: auditRes.categories?.performance ?? 0,
        seoScore: auditRes.categories?.seo ?? 0,
        uxScore: auditRes.categories?.ux ?? 0,
        croScore: auditRes.categories?.cro ?? 0,
        httpStatus: linkQaRes?.httpStatus ?? null,
        responseTimeMs: linkQaRes?.domainHosting?.responseTimeMs ?? null,
        sslValid: linkQaRes?.domainHosting?.sslValid ?? normalizedUrl.startsWith('https://'),
        ctaCount: linkQaRes?.ctaSummary?.total ?? 0,
        brokenCtaCount: linkQaRes?.ctaSummary?.brokenOrMissingCount ?? 0,
        topIssues: (auditRes.issues || []).slice(0, 3).map((i) => i.title),
      };

      onCompetitorsChange([record, ...competitors]);
      setCompUrl('');
      setCompName('');
      showNotice(`Benchmarked ${record.name} (${record.overallHealth}/100 Health).`);
    } catch (err: any) {
      setScanError(err?.message || 'Could not scan competitor URL.');
    } finally {
      setIsScanning(false);
    }
  };

  const handleDeleteCompetitor = (id: string) => {
    onCompetitorsChange(competitors.filter((c) => c.id !== id));
  };

  const handleAddKeywordToProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProject || !newKeyword.trim()) return;

    const existing = selectedProject.discovery?.seoStrategy?.targetKeywords || [];
    if (existing.includes(newKeyword.trim())) {
      setNewKeyword('');
      return;
    }

    const updatedProject: Project = {
      ...selectedProject,
      discovery: selectedProject.discovery
        ? {
            ...selectedProject.discovery,
            seoStrategy: {
              ...selectedProject.discovery.seoStrategy,
              targetKeywords: [...existing, newKeyword.trim()],
            },
          }
        : {
            businessSummary: `${selectedProject.name} (${selectedProject.url})`,
            targetAudience: {
              primary: selectedProject.targetAudience || 'Website visitors',
              painPoints: [],
              motivation: selectedProject.primaryGoal || 'Conversion',
            },
            userIntent: 'Commercial & Informational',
            websiteObjective: selectedProject.primaryGoal || 'Grow qualified leads',
            conversionGoal: selectedProject.mainCTA || 'Get Started',
            recommendedSitemap: [],
            contentHierarchy: [],
            ctaStrategy: {
              primaryCTA: selectedProject.mainCTA || 'Get Started',
              secondaryCTA: 'Learn More',
              placement: ['Hero'],
            },
            trustStrategy: [],
            seoStrategy: {
              targetKeywords: [newKeyword.trim()],
              intentType: 'Commercial',
              contentPillars: [],
            },
            uxStrategy: [],
            performanceStrategy: [],
            designDirection: '',
          },
      updatedAt: new Date().toISOString(),
    };

    onUpdateProject(updatedProject);
    setNewKeyword('');
    showNotice(`Added keyword to "${selectedProject.name}".`);
  };

  const handleRemoveKeyword = (keyword: string) => {
    if (!selectedProject?.discovery) return;
    const nextKeywords = (
      selectedProject.discovery.seoStrategy?.targetKeywords || []
    ).filter((k) => k !== keyword);

    onUpdateProject({
      ...selectedProject,
      discovery: {
        ...selectedProject.discovery,
        seoStrategy: {
          ...selectedProject.discovery.seoStrategy,
          targetKeywords: nextKeywords,
        },
      },
      updatedAt: new Date().toISOString(),
    });
  };

  const handleCreateBenchmarkTask = (comp: CompetitorBenchmarkRecord) => {
    if (!selectedProject) return;
    const task: QaActionTask = {
      id: `intel-task-${Date.now()}`,
      title: `Benchmark & beat ${comp.name} (Health ${comp.overallHealth}% / SEO ${comp.seoScore}%)`,
      priority: 'High',
      category: 'SEO & Alt',
      affectedUrls: [selectedProject.url, comp.url],
      description: `Competitor scan of ${comp.url} scored ${comp.overallHealth}/100 with ${comp.ctaCount} CTAs and ${comp.brokenCtaCount} broken CTAs.`,
      recommendedFix:
        'Review competitor headings, CTA hierarchy, and keyword gaps, then update landing sections accordingly.',
      status: 'todo',
      createdAt: new Date().toISOString(),
    };

    onUpdateProject({
      ...selectedProject,
      qaTasks: [task, ...(selectedProject.qaTasks || [])],
      updatedAt: new Date().toISOString(),
    });
    showNotice(`Added intelligence task to "${selectedProject.name}".`);
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Top Banner + Project Selector */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400 uppercase tracking-wider">
              <TrendingUp className="w-4 h-4" />
              <span>Live Competitor & Keyword Intelligence</span>
            </div>
            <h1 className="text-2xl font-bold text-slate-100 tracking-tight">
              Competitor Benchmark Matrix & SEO Strategy
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 max-w-2xl">
              Scan real competitor URLs live, compare health, speed, SEO, and CTA metrics against any client project, and organize SEO keywords & strategy tasks.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs">
              <Briefcase className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
              <select
                value={selectedProjectId || ''}
                onChange={(e) => onSelectTargetProject?.(e.target.value || null)}
                className="bg-transparent text-slate-100 font-medium focus:outline-none max-w-[210px]"
              >
                <option value="">All Projects ({projects.length})</option>
                {projects.map((p, idx) => (
                  <option key={`${p.id}-${idx}`} value={p.id}>
                    Project: {p.name}
                  </option>
                ))}
              </select>
            </div>
            {selectedProject && (
              <button
                type="button"
                onClick={() => onSelectProject(selectedProject)}
                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 whitespace-nowrap shrink-0"
              >
                Open Project
              </button>
            )}
          </div>
        </div>

        {actionNotice && (
          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{actionNotice}</span>
          </div>
        )}
      </div>

      {/* Selected Project Baseline Comparison */}
      {selectedProject && (
        <div className="p-5 rounded-2xl bg-slate-900 border border-indigo-500/30 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-400">
                Active Project Baseline
              </div>
              <h2 className="text-base font-bold text-slate-100 mt-0.5">
                {selectedProject.name} ({selectedProject.url})
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs font-mono tabular-nums">
              <div>
                <span className="text-slate-400 mr-1">Health:</span>
                <span className="text-slate-100 font-bold">
                  {selectedProject.audit ? `${selectedProject.audit.overallHealth}%` : '—'}
                </span>
              </div>
              <div>
                <span className="text-slate-400 mr-1">Perf:</span>
                <span className="text-emerald-400 font-bold">
                  {selectedProject.audit ? `${selectedProject.audit.categories?.performance ?? 0}%` : '—'}
                </span>
              </div>
              <div>
                <span className="text-slate-400 mr-1">SEO:</span>
                <span className="text-sky-400 font-bold">
                  {selectedProject.audit ? `${selectedProject.audit.categories?.seo ?? 0}%` : '—'}
                </span>
              </div>
              <div>
                <span className="text-slate-400 mr-1">CRO:</span>
                <span className="text-amber-400 font-bold">
                  {selectedProject.audit ? `${selectedProject.audit.categories?.cro ?? 0}%` : '—'}
                </span>
              </div>
            </div>
          </div>

          {/* Project SEO Keywords Editor */}
          <div className="pt-3 border-t border-slate-800 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-300">
                Target SEO Keywords for {selectedProject.name}
              </div>
              <form onSubmit={handleAddKeywordToProject} className="flex items-center gap-2">
                <input
                  type="text"
                  value={newKeyword}
                  onChange={(e) => setNewKeyword(e.target.value)}
                  placeholder="Add target SEO keyword..."
                  className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                />
                <button
                  type="submit"
                  disabled={!newKeyword.trim()}
                  className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-xs font-semibold flex items-center gap-1 whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </form>
            </div>

            {(selectedProject.discovery?.seoStrategy?.targetKeywords || []).length === 0 ? (
              <p className="text-xs text-slate-400">
                No target keywords saved on this project yet. Add keywords above to save them to your project strategy.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {(selectedProject.discovery?.seoStrategy?.targetKeywords || []).map((kw, idx) => (
                  <div
                    key={`${kw}-${idx}`}
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-200"
                  >
                    <span>{kw}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveKeyword(kw)}
                      className="text-slate-500 hover:text-rose-400"
                      title="Remove keyword"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Live Competitor Scan Form */}
      <form
        onSubmit={handleScanCompetitor}
        className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-200">
            <Target className="w-4 h-4 text-indigo-400" />
            <span>Analyze & Benchmark a Real Competitor URL</span>
          </div>
          <span className="text-[11px] text-slate-400">
            Live server scan (Audit + CTA/SSL check)
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-4">
            <input
              type="text"
              value={compName}
              onChange={(e) => setCompName(e.target.value)}
              placeholder="Competitor Name (optional)"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
            />
          </div>
          <div className="sm:col-span-6 flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 focus-within:border-sky-500">
            <Globe className="w-4 h-4 text-sky-400 shrink-0" />
            <input
              type="text"
              value={compUrl}
              onChange={(e) => setCompUrl(e.target.value)}
              placeholder="https://competitor-site.com"
              className="w-full bg-transparent text-xs font-mono text-slate-100 placeholder-slate-500 focus:outline-none"
              required
            />
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={isScanning || !compUrl.trim()}
              className="w-full h-full px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
            >
              {isScanning ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Scanning...</span>
                </>
              ) : (
                <>
                  <SearchCode className="w-3.5 h-3.5" />
                  <span>Scan Live</span>
                </>
              )}
            </button>
          </div>
        </div>

        {scanError && (
          <div className="text-xs text-rose-400 pt-1">{scanError}</div>
        )}
      </form>

      {/* Scanned Competitor Benchmarks List */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300">
            Live Competitor Benchmarks ({visibleCompetitors.length})
          </h2>
        </div>

        {visibleCompetitors.length === 0 ? (
          <div className="p-10 text-center rounded-2xl bg-slate-900 border border-slate-800 space-y-2">
            <p className="text-xs text-slate-400">
              No competitor benchmarks saved yet. Enter any competitor URL above to run a real live audit and compare scores.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {visibleCompetitors.map((comp, cIdx) => (
              <div
                key={`${comp.id}-${cIdx}`}
                className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-bold text-sm text-slate-100 truncate">{comp.name}</h3>
                      <a
                        href={comp.url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[11px] text-sky-400 hover:underline font-mono inline-flex items-center gap-1 truncate max-w-[200px]"
                      >
                        <span className="truncate">{comp.url}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteCompetitor(comp.id)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-800 shrink-0"
                      title="Remove benchmark"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-4 gap-2 pt-2 border-t border-slate-800 text-center text-xs font-mono tabular-nums">
                    <div>
                      <div className="text-[10px] font-sans text-slate-500">Health</div>
                      <div className="font-bold text-indigo-300">{comp.overallHealth}%</div>
                    </div>
                    <div>
                      <div className="text-[10px] font-sans text-slate-500">Perf</div>
                      <div className="font-bold text-emerald-400">{comp.performanceScore}%</div>
                    </div>
                    <div>
                      <div className="text-[10px] font-sans text-slate-500">SEO</div>
                      <div className="font-bold text-sky-400">{comp.seoScore}%</div>
                    </div>
                    <div>
                      <div className="text-[10px] font-sans text-slate-500">CRO</div>
                      <div className="font-bold text-amber-400">{comp.croScore}%</div>
                    </div>
                  </div>

                  <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-[11px] font-mono tabular-nums text-slate-300 flex flex-wrap items-center justify-between gap-2">
                    <span>HTTP {comp.httpStatus ?? '—'}</span>
                    <span>{comp.responseTimeMs !== null ? `${comp.responseTimeMs}ms` : '—'}</span>
                    <span>CTAs: {comp.ctaCount} ({comp.brokenCtaCount} broken)</span>
                  </div>

                  {comp.topIssues.length > 0 && (
                    <div className="space-y-1 text-xs">
                      <div className="text-[10px] font-bold uppercase text-amber-400">
                        Detected Gaps
                      </div>
                      <ul className="space-y-1 text-[11px] text-slate-400">
                        {comp.topIssues.map((iss, idx) => (
                          <li key={idx} className="truncate">
                            · {iss}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                  {onTestUrlInAnalyzer && (
                    <button
                      type="button"
                      onClick={() => onTestUrlInAnalyzer(comp.url, selectedProject?.id)}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300 font-medium"
                    >
                      Run Full QA
                    </button>
                  )}

                  {selectedProject && (
                    <button
                      type="button"
                      onClick={() => handleCreateBenchmarkTask(comp)}
                      className="px-2.5 py-1.5 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 font-medium flex items-center gap-1"
                    >
                      <ClipboardList className="w-3.5 h-3.5" />
                      <span>Add Task to Project</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
