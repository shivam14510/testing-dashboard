'use client';

import React, { useState, useEffect } from 'react';
import {
  SearchCode,
  Globe,
  Zap,
  AlertTriangle,
  RefreshCw,
  PlusCircle,
  ListChecks,
  Briefcase,
  CheckCircle2,
  Radar,
} from 'lucide-react';
import {
  AgencyBranding,
  AuditData,
  DomainCrawledPage,
  MultiLinkTestResult,
  Project,
  QaActionTask,
  SavedLinkList,
  SavedQaReport,
} from '../../types';
import { analyzeWebsiteUrl } from '../../services/aiService';
import { MultiLinkTester } from './MultiLinkTester';

interface WebsiteAnalyzerViewProps {
  projects?: Project[];
  selectedProjectId?: string | null;
  onSelectTargetProject?: (projectId: string | null) => void;
  onApplyAuditToProject?: (projectId: string, audit: AuditData) => void;
  onApplyQaToProject?: (
    projectId: string,
    payload: {
      domain: string;
      pages: DomainCrawledPage[];
      results: MultiLinkTestResult[];
      tasks: QaActionTask[];
      reportTitle: string;
    }
  ) => void;
  onConvertIntoProject: (url: string, audit: AuditData, autoFixAll?: boolean) => void;
  savedLists?: SavedLinkList[];
  onSavedListsChange?: (lists: SavedLinkList[]) => void;
  savedReports?: SavedQaReport[];
  onSavedReportsChange?: (reports: SavedQaReport[]) => void;
  pendingUrlToAdd?: string | null;
  onPendingUrlConsumed?: () => void;
  pendingDomainToCrawl?: string | null;
  onPendingDomainConsumed?: () => void;
  reportToLoad?: SavedQaReport | null;
  onReportLoaded?: () => void;
  agencyBranding?: AgencyBranding;
  onCreateProjectFromQa?: (payload: {
    domain: string;
    pages: DomainCrawledPage[];
    results: MultiLinkTestResult[];
    tasks: QaActionTask[];
    reportTitle: string;
  }) => void;
}

export const WebsiteAnalyzerView: React.FC<WebsiteAnalyzerViewProps> = ({
  projects = [],
  selectedProjectId = null,
  onSelectTargetProject,
  onApplyAuditToProject,
  onApplyQaToProject,
  onConvertIntoProject,
  savedLists,
  onSavedListsChange,
  savedReports,
  onSavedReportsChange,
  pendingUrlToAdd,
  onPendingUrlConsumed,
  pendingDomainToCrawl,
  onPendingDomainConsumed,
  reportToLoad,
  onReportLoaded,
  agencyBranding,
  onCreateProjectFromQa,
}) => {
  const targetProject = projects.find((p) => p.id === selectedProjectId) || null;

  const [analyzerMode, setAnalyzerMode] = useState<'single' | 'multi'>('multi');
  const [url, setUrl] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const [isAutoFixing, setIsAutoFixing] = useState(false);
  const [auditResult, setAuditResult] = useState<AuditData | null>(null);
  const [projectQueueLoad, setProjectQueueLoad] = useState<string[] | null>(null);
  const [projectCrawlerPrefill, setProjectCrawlerPrefill] = useState<string | null>(null);
  const [savedToProjectNotice, setSavedToProjectNotice] = useState(false);

  useEffect(() => {
    if (targetProject?.url && targetProject.url !== 'https://example.com') {
      if (!url) setUrl(targetProject.url);
    }
  }, [targetProject?.id]);

  const handleLoadProjectUrlIntoTools = (proj: Project) => {
    if (!proj.url || proj.url === 'https://example.com') return;
    setUrl(proj.url);
    setProjectCrawlerPrefill(proj.url);
  };

  const handleLoadProjectPagesIntoQueue = (proj: Project) => {
    const urls = (proj.discoveredPages || []).map((p) => p.url);
    if (urls.length === 0 && proj.url && proj.url !== 'https://example.com') {
      setProjectQueueLoad([proj.url]);
    } else if (urls.length > 0) {
      setProjectQueueLoad(urls);
    }
    setAnalyzerMode('multi');
  };

  const handleScan = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!url.trim()) return;

    setIsScanning(true);
    try {
      const result = await analyzeWebsiteUrl(url.trim());
      setAuditResult(result);
    } catch (err) {
      console.error(err);
    } finally {
      setIsScanning(false);
    }
  };

  const handleFixAllAndConvert = () => {
    if (!auditResult) return;
    setIsAutoFixing(true);
    setTimeout(() => {
      onConvertIntoProject(url, auditResult, true);
      setIsAutoFixing(false);
    }, 500);
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Top Banner with Project Scope Selector & Mode Switcher */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-sky-400">
              <SearchCode className="w-4 h-4" />
              <span>Analyze & QA Links</span>
            </div>
            <h1 className="text-2xl font-bold text-slate-100 tracking-tight">
              {analyzerMode === 'multi'
                ? 'Domain Crawler, Multi-Link QA & Optimization Report'
                : 'Single URL Website Audit & Health Scanner'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 max-w-2xl">
              {analyzerMode === 'multi'
                ? 'Grab all pages from any domain or test up to 50 URLs across CTAs, images, hosting/SSL, and CSS/JS — then save directly onto any project or export PDF/HTML reports.'
                : 'Enter any URL to scan Performance, SEO, UX, CRO, Accessibility, and Core Web Vitals, then save directly to a project.'}
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-950 border border-slate-800 self-start lg:self-center shrink-0">
            <button
              type="button"
              onClick={() => setAnalyzerMode('multi')}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 ${
                analyzerMode === 'multi'
                  ? 'bg-sky-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <ListChecks className="w-3.5 h-3.5" />
              <span>Domain Crawl & Link QA</span>
            </button>
            <button
              type="button"
              onClick={() => setAnalyzerMode('single')}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 ${
                analyzerMode === 'single'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <SearchCode className="w-3.5 h-3.5" />
              <span>Single URL Audit</span>
            </button>
          </div>
        </div>

        {/* Target Project Connection Bar */}
        {projects.length > 0 && (
          <div className="pt-3 border-t border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2">
                <Briefcase className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                <select
                  value={selectedProjectId || ''}
                  onChange={(e) => {
                    const id = e.target.value || null;
                    onSelectTargetProject?.(id);
                    const found = projects.find((p) => p.id === id);
                    if (found) handleLoadProjectUrlIntoTools(found);
                  }}
                  className="bg-transparent text-slate-100 font-medium focus:outline-none max-w-[220px]"
                >
                  <option value="">Standalone Mode (No Project Linked)</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      Target Project: {p.name}
                    </option>
                  ))}
                </select>
              </div>

              {targetProject && (
                <>
                  <button
                    type="button"
                    onClick={() => handleLoadProjectUrlIntoTools(targetProject)}
                    className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium border border-slate-700 flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <Radar className="w-3.5 h-3.5 text-sky-400" />
                    <span>Load Project URL</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLoadProjectPagesIntoQueue(targetProject)}
                    className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium border border-slate-700 whitespace-nowrap shrink-0"
                  >
                    Load Saved Pages ({targetProject.discoveredPages?.length ?? 0})
                  </button>
                </>
              )}
            </div>

            {targetProject && (
              <span className="text-slate-400 font-mono text-[11px] truncate">
                Linked: {targetProject.url}
              </span>
            )}
          </div>
        )}

        {/* Single URL Scan Form */}
        {analyzerMode === 'single' && (
          <form onSubmit={handleScan} className="flex flex-col sm:flex-row gap-3 pt-1 max-w-3xl">
            <div className="flex-1 flex items-center gap-2 bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 focus-within:border-sky-500">
              <Globe className="w-4 h-4 text-sky-400 shrink-0" />
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://clientwebsite.com"
                className="w-full bg-transparent border-none text-slate-100 placeholder-slate-500 text-xs sm:text-sm focus:outline-none focus:ring-0 font-mono"
                required
              />
            </div>
            <button
              type="submit"
              disabled={isScanning || !url.trim()}
              className="px-6 py-3 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-40 text-white text-xs sm:text-sm font-bold transition-colors flex items-center justify-center gap-2 shrink-0 whitespace-nowrap"
            >
              {isScanning ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin text-amber-300" />
                  <span>Auditing Live DOM...</span>
                </>
              ) : (
                <>
                  <SearchCode className="w-4 h-4 text-amber-300" />
                  <span>Run Full Website Scan</span>
                </>
              )}
            </button>
          </form>
        )}
      </div>

      {/* Multi-Link QA Suite */}
      {analyzerMode === 'multi' && (
        <MultiLinkTester
          targetProject={targetProject}
          onApplyQaToProject={onApplyQaToProject}
          pendingQueueUrls={projectQueueLoad}
          onPendingQueueUrlsConsumed={() => setProjectQueueLoad(null)}
          pendingCrawlerInput={projectCrawlerPrefill}
          onPendingCrawlerInputConsumed={() => setProjectCrawlerPrefill(null)}
          savedListsProp={savedLists}
          onSavedListsChange={onSavedListsChange}
          savedReportsProp={savedReports}
          onSavedReportsChange={onSavedReportsChange}
          pendingUrlToAdd={pendingUrlToAdd}
          onPendingUrlConsumed={onPendingUrlConsumed}
          pendingDomainToCrawl={pendingDomainToCrawl}
          onPendingDomainConsumed={onPendingDomainConsumed}
          reportToLoad={reportToLoad}
          onReportLoaded={onReportLoaded}
          agencyBranding={agencyBranding}
          onCreateProjectFromQa={onCreateProjectFromQa}
        />
      )}

      {/* Single Audit Results View */}
      {analyzerMode === 'single' && auditResult && (
        <div className="space-y-6">
          <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-slate-950 border border-slate-700 flex flex-col items-center justify-center text-center shrink-0">
                <span className="text-xl font-bold font-mono tabular-nums text-indigo-400">
                  {auditResult.overallHealth}
                </span>
                <span className="text-[10px] uppercase font-bold text-slate-400">Health</span>
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-100 truncate max-w-md">{url}</h2>
                <p className="text-xs text-slate-400 mt-0.5 font-mono tabular-nums">
                  {(auditResult.issues || []).length} issue(s) identified · Projected lift: {auditResult.overallHealth}% → 98%
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {targetProject && onApplyAuditToProject && (
                <button
                  type="button"
                  onClick={() => {
                    onApplyAuditToProject(targetProject.id, auditResult);
                    setSavedToProjectNotice(true);
                    setTimeout(() => setSavedToProjectNotice(false), 2500);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-2 whitespace-nowrap shrink-0"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    {savedToProjectNotice
                      ? `Saved to "${targetProject.name}"!`
                      : `Save Audit to "${targetProject.name}"`}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={handleFixAllAndConvert}
                disabled={isAutoFixing}
                className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center gap-2 disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                {isAutoFixing ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Auto-Repairing...</span>
                  </>
                ) : (
                  <>
                    <Zap className="w-4 h-4" />
                    <span>Fix All & Create Project</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => onConvertIntoProject(url, auditResult, false)}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <PlusCircle className="w-4 h-4 text-slate-400" />
                <span>Import as New Project</span>
              </button>
            </div>
          </div>

          {(auditResult.issues || []).length > 0 && (
            <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between gap-4 text-xs">
              <div className="flex items-center gap-2.5 text-amber-300">
                <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400" />
                <span>
                  <strong>{(auditResult.issues || []).length} Active Errors Detected:</strong> Use "Fix All & Create Project" or save this audit directly onto your selected project.
                </span>
              </div>
              <span className="text-[11px] font-mono tabular-nums text-emerald-400 font-bold shrink-0">
                Target: 98%
              </span>
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
            {Object.entries(auditResult.categories || {}).map(([key, score]) => (
              <div key={key} className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-center">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 truncate">
                  {key}
                </div>
                <div className="text-lg font-bold font-mono tabular-nums mt-1 text-slate-100">
                  {Number(score)}%
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Identified Issues ({(auditResult.issues || []).length})
            </h3>
            {(auditResult.issues || []).map((iss, idx) => (
              <div
                key={`${iss.id}-${idx}`}
                className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-amber-400 uppercase">
                    {iss.severity} · {iss.category}
                  </span>
                  <span className="text-emerald-400 font-mono font-semibold">{iss.estimatedImpact}</span>
                </div>
                <div className="font-bold text-slate-100">{iss.title}</div>
                <p className="text-slate-400 leading-relaxed">{iss.problem}</p>
                <div className="text-[11px] text-indigo-300">Fix: {iss.recommendedSolution}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
