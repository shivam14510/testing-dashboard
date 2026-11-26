import React, { useState } from 'react';
import {
  Zap,
  Gauge,
  ShieldCheck,
  Smartphone,
  Eye,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  RefreshCw,
  Sparkles,
  Layers,
  Sliders
} from 'lucide-react';
import { Project, AuditIssue } from '../../types';

interface OptimizationTabProps {
  project: Project;
  onUpdateProject: (updated: Project) => void;
  onApplyAutoFix: (issue: AuditIssue) => void;
  onNavigateToTab: (tabName: string) => void;
}

export const OptimizationTab: React.FC<OptimizationTabProps> = ({
  project,
  onUpdateProject,
  onApplyAutoFix,
  onNavigateToTab,
}) => {
  const [activeCategory, setActiveCategory] = useState<'Performance' | 'SEO' | 'UX & CRO' | 'Mobile' | 'Accessibility'>('Performance');
  const [isFixingAll, setIsFixingAll] = useState(false);

  const issues = project.audit?.issues || [];

  const filteredIssues = issues.filter((iss) => {
    if (activeCategory === 'UX & CRO') return iss.category === 'UX' || iss.category === 'CRO';
    return iss.category === activeCategory;
  });

  const handleFixAllCategory = () => {
    setIsFixingAll(true);
    setTimeout(() => {
      const updatedIssues = issues.map((iss) => {
        if (
          (activeCategory === 'UX & CRO' && (iss.category === 'UX' || iss.category === 'CRO')) ||
          iss.category === activeCategory
        ) {
          return { ...iss, fixed: true };
        }
        return iss;
      });

      const updatedAudit = {
        ...project.audit!,
        overallHealth: Math.min(100, (project.audit?.overallHealth || 75) + 12),
        issues: updatedIssues,
      };

      onUpdateProject({
        ...project,
        audit: updatedAudit,
        updatedAt: new Date().toISOString(),
      });
      setIsFixingAll(false);
    }, 1200);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Top Banner */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xl">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-400 uppercase tracking-wider">
            <Zap className="w-3.5 h-3.5" />
            <span>AI Optimization & Auto-Fix Engine</span>
          </div>
          <h2 className="text-xl font-bold text-slate-100 mt-0.5">
            Full-Spectrum Website Enhancement
          </h2>
          <p className="text-xs text-slate-400">
            One-click automated engineering fixes for Core Web Vitals, Schema.org SEO, Mobile UX, and Conversion rate.
          </p>
        </div>

        <button
          onClick={handleFixAllCategory}
          disabled={isFixingAll || filteredIssues.every((i) => i.fixed)}
          className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white text-xs font-bold transition-all shadow-lg shadow-indigo-600/20 flex items-center gap-2 disabled:opacity-40"
        >
          <Sparkles className="w-3.5 h-3.5 text-amber-300" />
          <span>{isFixingAll ? 'Applying AI Auto-Fixes...' : `Fix All ${activeCategory} Issues`}</span>
        </button>
      </div>

      {/* Before / After Projection Matrix */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-indigo-950/40 via-slate-900 to-indigo-950/40 border border-indigo-500/30 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold text-indigo-300 uppercase tracking-wider">
            <Sliders className="w-4 h-4 text-amber-400" />
            <span>Before vs. After Optimization Impact Projection</span>
          </div>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-900/60 text-indigo-200 border border-indigo-500/30">
            Validated by AI Auditing Sandbox
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800">
            <div className="text-[10px] text-slate-400 font-medium">Overall Health</div>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-sm font-mono text-slate-400 line-through">74%</span>
              <span className="text-base font-mono font-bold text-emerald-400">96%</span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800">
            <div className="text-[10px] text-slate-400 font-medium">LCP (Speed)</div>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-sm font-mono text-rose-400 line-through">3.4s</span>
              <span className="text-base font-mono font-bold text-emerald-400">1.1s</span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800">
            <div className="text-[10px] text-slate-400 font-medium">CLS (Visual Shift)</div>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-sm font-mono text-amber-400 line-through">0.18</span>
              <span className="text-base font-mono font-bold text-emerald-400">0.02</span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800">
            <div className="text-[10px] text-slate-400 font-medium">Page Weight</div>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-sm font-mono text-slate-400 line-through">2.4MB</span>
              <span className="text-base font-mono font-bold text-indigo-300">620KB</span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 col-span-2 sm:col-span-1">
            <div className="text-[10px] text-slate-400 font-medium">Est. Conversion Lift</div>
            <div className="text-base font-mono font-bold text-amber-400 mt-1">+34.8%</div>
          </div>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex gap-2 border-b border-slate-800 pb-3 overflow-x-auto no-scrollbar">
        {(['Performance', 'SEO', 'UX & CRO', 'Mobile', 'Accessibility'] as const).map((cat) => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all shrink-0 ${
              activeCategory === cat
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Issue Cards */}
      <div className="space-y-3">
        {filteredIssues.length === 0 ? (
          <div className="p-8 rounded-2xl bg-slate-900 border border-slate-800 text-center text-slate-400 text-xs">
            <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
            <div>All issues in this category have been resolved.</div>
          </div>
        ) : (
          filteredIssues.map((issue) => (
            <div
              key={issue.id}
              className={`p-5 rounded-2xl bg-slate-900 border transition-all space-y-3 ${
                issue.fixed
                  ? 'border-emerald-500/30 bg-emerald-950/10'
                  : 'border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                      issue.severity === 'Critical'
                        ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                        : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                    }`}
                  >
                    {issue.severity}
                  </span>
                  <h3 className="text-sm font-bold text-slate-100">{issue.title}</h3>
                </div>

                <span className="text-[11px] font-mono text-emerald-400 font-semibold">
                  +{issue.estimatedImpact}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800/80">
                  <div className="text-[10px] font-bold uppercase text-slate-400 mb-1">Issue Context</div>
                  <p className="text-slate-300">{issue.problem}</p>
                </div>
                <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800/80">
                  <div className="text-[10px] font-bold uppercase text-slate-400 mb-1">Engineered Fix</div>
                  <p className="text-slate-300">{issue.recommendedSolution}</p>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-between border-t border-slate-800">
                <span className="text-[11px] text-slate-400">
                  Action: <strong className="text-slate-200">{issue.autoFixAction}</strong>
                </span>

                {issue.fixed ? (
                  <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1">
                    <CheckCircle2 className="w-4 h-4" /> Fixed & Applied
                  </span>
                ) : (
                  <button
                    onClick={() => onApplyAutoFix(issue)}
                    className="px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-md"
                  >
                    <Zap className="w-3.5 h-3.5 text-amber-300" />
                    <span>Apply Fix</span>
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
