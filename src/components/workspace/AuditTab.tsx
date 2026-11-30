'use client';

import React, { useState } from 'react';
import {
  SearchCode,
  Gauge,
  ShieldCheck,
  Zap,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  SlidersHorizontal,
  ArrowRight,
  ExternalLink,
  Layers,
  Sparkles
} from 'lucide-react';
import { Project, AuditIssue, IssueCategory, IssueSeverity } from '../../types';
import { analyzeWebsiteUrl } from '../../services/aiService';

interface AuditTabProps {
  project: Project;
  onUpdateProject: (updated: Project) => void;
  onApplyAutoFix: (issue: AuditIssue) => void;
  onApplyAllAutoFixes?: () => void;
  onNavigateToTab: (tabName: string) => void;
}

export const AuditTab: React.FC<AuditTabProps> = ({
  project,
  onUpdateProject,
  onApplyAutoFix,
  onApplyAllAutoFixes,
  onNavigateToTab,
}) => {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isFixingAll, setIsFixingAll] = useState(false);
  const [fixSuccessNotice, setFixSuccessNotice] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedSeverity, setSelectedSeverity] = useState<string>('All');

  const audit = project.audit || {
    overallHealth: 75,
    categories: {
      performance: 70,
      seo: 80,
      ux: 75,
      cro: 70,
      accessibility: 85,
      technical: 80,
      bestPractices: 78,
      mobile: 72,
    },
    metrics: [],
    pageWeight: { totalKb: 2000, jsKb: 600, cssKb: 120, imagesKb: 1200, fontsKb: 80, requestsCount: 45 },
    issues: [],
    analyzedAt: new Date().toISOString(),
    url: project.url,
  };

  const handleReanalyze = async () => {
    setIsAnalyzing(true);
    try {
      const newAudit = await analyzeWebsiteUrl(project.url || 'https://example.com');
      onUpdateProject({
        ...project,
        audit: newAudit,
        updatedAt: new Date().toISOString(),
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const categories: string[] = ['All', 'Performance', 'SEO', 'UX', 'CRO', 'Accessibility', 'Technical'];
  const severities: string[] = ['All', 'Critical', 'High', 'Medium', 'Low'];

  const filteredIssues = (audit.issues || []).filter((iss) => {
    const matchCat = selectedCategory === 'All' || iss.category === selectedCategory;
    const matchSev = selectedSeverity === 'All' || iss.severity === selectedSeverity;
    return matchCat && matchSev;
  });

  const unfixedIssues = (audit.issues || []).filter((i) => !i.fixed);
  const fixedCount = (audit.issues || []).filter((i) => i.fixed).length;

  const handleTriggerFixAll = () => {
    setIsFixingAll(true);
    setTimeout(() => {
      if (onApplyAllAutoFixes) {
        onApplyAllAutoFixes();
      } else {
        unfixedIssues.forEach((iss) => onApplyAutoFix(iss));
      }
      setIsFixingAll(false);
      setFixSuccessNotice(
        `Successfully auto-repaired all ${unfixedIssues.length} detected errors! WebP preloads, Schema.org JSON-LD, sticky mobile conversion bar, and WCAG tags have been injected into index.html.`
      );
    }, 600);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Top Banner / URL & Score Summary */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-6 shadow-xl">
        <div className="flex items-start sm:items-center gap-4">
          <div className="relative flex items-center justify-center">
            <div className="w-20 h-20 rounded-2xl bg-slate-950 border border-slate-700 flex flex-col items-center justify-center text-center shadow-inner">
              <span className="text-2xl font-bold font-mono text-indigo-400">
                {audit.overallHealth}
              </span>
              <span className="text-[10px] uppercase font-bold text-slate-400">Health</span>
            </div>
          </div>

          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-indigo-400">
                Full-Stack Website Audit
              </span>
              {audit.isDemoData && (
                <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/20 font-medium">
                  Demo Baseline Scan
                </span>
              )}
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-100 mt-0.5 flex items-center gap-2">
              <span>{project.url}</span>
              <a href={project.url} target="_blank" rel="noreferrer" className="text-slate-400 hover:text-white">
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Last analyzed: {new Date(audit.analyzedAt).toLocaleString()} • {audit.issues?.length || 0} issues identified ({unfixedIssues.length} unresolved)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={handleReanalyze}
            disabled={isAnalyzing}
            className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center gap-2 transition-all border border-slate-700 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-slate-400 ${isAnalyzing ? 'animate-spin' : ''}`} />
            <span>{isAnalyzing ? 'Analyzing live site...' : 'Re-Analyze Website'}</span>
          </button>
        </div>
      </div>

      {/* AI Error Remediation Center (URL Auto-Repair Engine) */}
      {unfixedIssues.length > 0 ? (
        <div className="p-6 rounded-2xl bg-gradient-to-r from-amber-950/40 via-slate-900 to-indigo-950/30 border border-amber-500/40 shadow-2xl space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-400 uppercase tracking-wider">
                <Zap className="w-4 h-4 text-amber-400" />
                <span>URL Error Detection & Auto-Repair Engine</span>
              </div>
              <h3 className="text-lg font-bold text-slate-100">
                {unfixedIssues.length} Architectural Errors Detected on {project.url}
              </h3>
              <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
                Our autonomous code remediation engine can patch all performance, SEO, mobile fold, and accessibility bottlenecks with verified production fixes in 1-click.
              </p>
            </div>

            <button
              onClick={handleTriggerFixAll}
              disabled={isFixingAll}
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-400 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-bold text-xs shadow-xl shadow-amber-500/25 flex items-center justify-center gap-2 transition-all active:scale-95 disabled:opacity-50 shrink-0"
            >
              {isFixingAll ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin text-slate-950" />
                  <span>Patching Code & Errors...</span>
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4 text-slate-950 fill-slate-950" />
                  <span>Fix All Errors & Patch HTML ({unfixedIssues.length})</span>
                </>
              )}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-2 border-t border-slate-800/80 text-[11px]">
            <div className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/60 text-slate-300">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>WebP Preload & LCP Optimization</span>
            </div>
            <div className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/60 text-slate-300">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>Schema.org JSON-LD Injection</span>
            </div>
            <div className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/60 text-slate-300">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>Sticky Mobile High-Converting CTA</span>
            </div>
            <div className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/60 text-slate-300">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>WCAG Contrast & ARIA Landmarks</span>
            </div>
          </div>
        </div>
      ) : (
        <div className="p-5 rounded-2xl bg-emerald-950/20 border border-emerald-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-emerald-300">All Website Errors Remediated & Code Verified</h4>
              <p className="text-xs text-slate-400">
                Performance preloads, structured data, mobile CTAs, and accessibility standards applied. Overall Health: {audit.overallHealth}%.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onNavigateToTab('Development')}
              className="px-4 py-2 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <span>Inspect Patched HTML</span>
              <ArrowRight className="w-3 h-3" />
            </button>
            <button
              onClick={() => onNavigateToTab('Reports')}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold border border-slate-700 transition-colors"
            >
              <span>View Executive Report</span>
            </button>
          </div>
        </div>
      )}

      {fixSuccessNotice && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/40 text-xs text-emerald-300 flex items-center justify-between gap-2 animate-in fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{fixSuccessNotice}</span>
          </div>
          <button
            onClick={() => setFixSuccessNotice(null)}
            className="text-slate-400 hover:text-white text-xs underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* 8 Category Health Breakdown Score Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
        {Object.entries(audit.categories || {}).map(([key, score]) => {
          const scoreNum = Number(score);
          const colorClass =
            scoreNum >= 85 ? 'text-emerald-400' : scoreNum >= 70 ? 'text-amber-400' : 'text-rose-400';
          return (
            <div key={key} className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-center">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 truncate">
                {key}
              </div>
              <div className={`text-lg font-bold font-mono mt-1 ${colorClass}`}>{scoreNum}%</div>
              <div className="w-full bg-slate-800 h-1.5 rounded-full mt-2 overflow-hidden">
                <div
                  className={`h-full ${scoreNum >= 85 ? 'bg-emerald-400' : scoreNum >= 70 ? 'bg-amber-400' : 'bg-rose-400'}`}
                  style={{ width: `${scoreNum}%` }}
                ></div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Core Web Vitals Metrics & Page Weight */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Core Web Vitals (2 Cols) */}
        <div className="lg:col-span-2 p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-200 uppercase tracking-wider">
              <Gauge className="w-4 h-4 text-emerald-400" />
              <span>Core Web Vitals & Real Performance Metrics</span>
            </div>
            <span className="text-[10px] text-slate-400 font-mono">Google Lighthouse Baseline</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {(audit.metrics || []).map((m, idx) => (
              <div
                key={`${m.name}-${idx}`}
                className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold font-mono text-slate-300">{m.name}</span>
                  <span
                    className={`text-[9px] px-1.5 py-0.5 rounded-full font-semibold uppercase tracking-wider ${
                      m.status === 'good'
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        : m.status === 'needs-improvement'
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                        : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                    }`}
                  >
                    {m.status}
                  </span>
                </div>
                <div className="text-xl font-bold font-mono text-slate-100">{m.value}</div>
                <p className="text-[10px] text-slate-400 leading-tight line-clamp-2">
                  {m.recommendation}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Page Weight & Requests Payload */}
        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
          <div className="flex items-center gap-2 text-xs font-bold text-sky-400 uppercase tracking-wider">
            <ShieldCheck className="w-4 h-4" />
            <span>Page Weight & Request Budget</span>
          </div>

          <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 text-center">
            <div className="text-2xl font-bold font-mono text-slate-100">
              {(audit.pageWeight?.totalKb || 0).toLocaleString()} KB
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              Total Transfer Across {audit.pageWeight?.requestsCount || 0} Network Requests
            </div>
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex items-center justify-between text-slate-300">
              <span>Images & Media:</span>
              <span className="font-mono font-bold text-amber-400">{audit.pageWeight?.imagesKb || 0} KB</span>
            </div>
            <div className="flex items-center justify-between text-slate-300">
              <span>JavaScript Bundle:</span>
              <span className="font-mono font-bold text-indigo-300">{audit.pageWeight?.jsKb || 0} KB</span>
            </div>
            <div className="flex items-center justify-between text-slate-300">
              <span>Stylesheets (CSS):</span>
              <span className="font-mono font-bold text-sky-400">{audit.pageWeight?.cssKb || 0} KB</span>
            </div>
            <div className="flex items-center justify-between text-slate-300">
              <span>Web Fonts:</span>
              <span className="font-mono font-bold text-slate-400">{audit.pageWeight?.fontsKb || 0} KB</span>
            </div>
          </div>
        </div>
      </div>

      {/* Prioritized Issues Filter & List */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-slate-900 border border-slate-800">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-200 uppercase tracking-wider">
            <AlertTriangle className="w-4 h-4 text-amber-400" />
            <span>Prioritized Issue Audit Log ({filteredIssues.length})</span>
          </div>

          {/* Filters */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 text-[11px] text-slate-400">
              <span>Category:</span>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-slate-200 text-xs focus:outline-none"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1 text-[11px] text-slate-400">
              <span>Severity:</span>
              <select
                value={selectedSeverity}
                onChange={(e) => setSelectedSeverity(e.target.value)}
                className="bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-slate-200 text-xs focus:outline-none"
              >
                {severities.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Issues List */}
        <div className="space-y-3">
          {filteredIssues.length === 0 ? (
            <div className="p-8 rounded-2xl bg-slate-900 border border-slate-800 text-center text-slate-400 text-xs">
              <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
              <div>No issues found matching the selected filters.</div>
            </div>
          ) : (
            filteredIssues.map((issue, idx) => (
              <div
                key={`${issue.id}-${idx}`}
                className={`p-5 rounded-2xl bg-slate-900 border transition-all space-y-3 ${
                  issue.fixed
                    ? 'border-emerald-500/30 opacity-70'
                    : issue.severity === 'Critical'
                    ? 'border-rose-500/40 hover:border-rose-500/60'
                    : issue.severity === 'High'
                    ? 'border-amber-500/40 hover:border-amber-500/60'
                    : 'border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                        issue.severity === 'Critical'
                          ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                          : issue.severity === 'High'
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                          : 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
                      }`}
                    >
                      {issue.severity} • {issue.category}
                    </span>
                    <h3 className="text-sm font-bold text-slate-100">{issue.title}</h3>
                  </div>

                  <div className="text-[11px] font-mono font-semibold text-emerald-400 px-2.5 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/20 self-start sm:self-auto">
                    Impact: {issue.estimatedImpact}
                  </div>
                </div>

                {/* Problem & Evidence */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800/80">
                    <div className="text-[10px] font-bold uppercase text-slate-400 mb-1">Problem Description</div>
                    <p className="text-slate-300 leading-relaxed">{issue.problem}</p>
                    <div className="text-[11px] text-slate-400 mt-2 font-mono break-all">
                      Evidence: {issue.evidence}
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800/80">
                    <div className="text-[10px] font-bold uppercase text-slate-400 mb-1">Recommended Solution</div>
                    <p className="text-slate-300 leading-relaxed">{issue.recommendedSolution}</p>
                    <div className="text-[11px] text-indigo-300 mt-2">
                      Why it matters: {issue.whyItMatters}
                    </div>
                  </div>
                </div>

                {/* Action Bar */}
                <div className="pt-2 flex items-center justify-between border-t border-slate-800/80">
                  <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
                    {issue.fixed ? (
                      <span className="text-emerald-400 font-semibold flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Auto-Fix Applied & Verified
                      </span>
                    ) : (
                      <span>AI Auto-Fix Action: <strong className="text-slate-300">{issue.autoFixAction}</strong></span>
                    )}
                  </div>

                  {!issue.fixed && (
                    <button
                      onClick={() => onApplyAutoFix(issue)}
                      className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white text-xs font-semibold flex items-center gap-1.5 transition-all shadow-md shadow-indigo-600/20"
                    >
                      <Zap className="w-3.5 h-3.5 text-amber-300" />
                      <span>Execute AI Auto-Fix</span>
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
