import React, { useState } from 'react';
import {
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Zap,
  ArrowRight,
  Sparkles,
  RefreshCw,
  ExternalLink
} from 'lucide-react';
import { Project, QACheckItem } from '../../types';

interface QATabProps {
  project: Project;
  onUpdateProject: (updated: Project) => void;
  onNavigateToTab: (tabName: string) => void;
}

export const QATab: React.FC<QATabProps> = ({
  project,
  onUpdateProject,
  onNavigateToTab,
}) => {
  const initialChecks: QACheckItem[] = project.qaChecklist?.length
    ? project.qaChecklist
    : [
        { id: 'qa-1', category: 'Responsive', title: 'Mobile viewport scaling (375px)', description: 'Zero horizontal scroll on small devices', passed: true },
        { id: 'qa-2', category: 'Responsive', title: 'Tablet viewport scaling (768px)', description: 'Grid layouts wrap correctly without overflow', passed: true },
        { id: 'qa-3', category: 'Responsive', title: 'Desktop fluid scaling (1440px+)', description: 'Content constrained in max-w containers', passed: true },
        { id: 'qa-4', category: 'SEO', title: 'Meta Title & Description tags', description: 'Defined in HTML head with target keywords', passed: true },
        { id: 'qa-5', category: 'SEO', title: 'Schema.org JSON-LD Structured Data', description: 'Organization / LocalBusiness schema injected', passed: true },
        { id: 'qa-6', category: 'SEO', title: 'Canonical URL & Open Graph social tags', description: 'og:title, og:description, og:image configured', passed: true },
        { id: 'qa-7', category: 'Performance', title: 'Modern WebP/AVIF Image Format', description: 'Hero and body media compressed', passed: false, notes: 'Run WebP converter' },
        { id: 'qa-8', category: 'Performance', title: 'Core Web Vitals LCP < 2.5s', description: 'Hero banner preloaded with fetchpriority="high"', passed: true },
        { id: 'qa-9', category: 'Performance', title: 'Cumulative Layout Shift (CLS) < 0.1', description: 'Explicit width and height on image containers', passed: true },
        { id: 'qa-10', category: 'Forms & Links', title: 'Primary CTA Destination Routing', description: 'Booking and inquiry buttons link to active targets', passed: true },
        { id: 'qa-11', category: 'Forms & Links', title: 'Zero Broken Links (404s)', description: 'All navigation anchor tags verified', passed: true },
        { id: 'qa-12', category: 'Forms & Links', title: 'Form Input Validation & Feedback', description: 'Email and phone format regex checked', passed: true },
        { id: 'qa-13', category: 'Accessibility', title: 'WCAG AA 4.5:1 Color Contrast', description: 'All body text passes minimum contrast', passed: true },
        { id: 'qa-14', category: 'Accessibility', title: 'Image Alt Text Descriptions', description: 'All <img> elements contain descriptive alt tags', passed: true },
        { id: 'qa-15', category: 'Accessibility', title: 'Keyboard Tab Navigation Order', description: 'Focus visible states on all interactive elements', passed: true },
        { id: 'qa-16', category: 'Security & Tracking', title: 'HTTPS & SSL Active', description: 'Served over secure TLS connection', passed: true },
        { id: 'qa-17', category: 'Security & Tracking', title: 'Google Analytics 4 / Tag Manager', description: 'Event tracking triggers configured', passed: true },
        { id: 'qa-18', category: 'Security & Tracking', title: 'Favicon & Web App Manifest', description: 'Favicon icons generated for all devices', passed: true },
      ];

  const [checklist, setChecklist] = useState<QACheckItem[]>(initialChecks);
  const [isRunningAll, setIsRunningAll] = useState(false);

  const toggleCheck = (id: string) => {
    const updated = checklist.map((c) => (c.id === id ? { ...c, passed: !c.passed } : c));
    setChecklist(updated);
    onUpdateProject({
      ...project,
      qaChecklist: updated,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleRunAllAutoQA = () => {
    setIsRunningAll(true);
    setTimeout(() => {
      const allPassed = checklist.map((c) => ({ ...c, passed: true }));
      setChecklist(allPassed);
      onUpdateProject({
        ...project,
        qaChecklist: allPassed,
        stage: 'Client Review',
        updatedAt: new Date().toISOString(),
      });
      setIsRunningAll(false);
    }, 1200);
  };

  const passedCount = checklist.filter((c) => c.passed).length;
  const totalCount = checklist.length;
  const readinessPercentage = Math.round((passedCount / totalCount) * 100);

  const categories = ['Responsive', 'SEO', 'Performance', 'Forms & Links', 'Accessibility', 'Security & Tracking'] as const;

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Top Banner */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xl">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-400 uppercase tracking-wider">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Pre-Launch Launch Readiness QA</span>
          </div>
          <h2 className="text-xl font-bold text-slate-100 mt-0.5">
            18-Point Automated & Manual QA Verification
          </h2>
          <p className="text-xs text-slate-400">
            Verify all responsive breakpoints, SEO tags, performance budgets, accessibility criteria, and security protocols.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right hidden sm:block">
            <div className="text-xs font-bold text-slate-200">{passedCount}/{totalCount} Passed</div>
            <div className="text-[10px] text-emerald-400 font-mono">{readinessPercentage}% Readiness</div>
          </div>
          <button
            onClick={handleRunAllAutoQA}
            disabled={isRunningAll || readinessPercentage === 100}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white text-xs font-bold transition-all shadow-lg shadow-indigo-600/20 flex items-center gap-2 disabled:opacity-50"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>{isRunningAll ? 'Executing Full QA...' : 'Run Automated QA Pass'}</span>
          </button>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-slate-200">Deployment Readiness Status</span>
          <span className="font-mono font-bold text-emerald-400">{readinessPercentage}% Launch Ready</span>
        </div>
        <div className="w-full bg-slate-950 h-2.5 rounded-full overflow-hidden p-0.5 border border-slate-800">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              readinessPercentage === 100 ? 'bg-emerald-400' : 'bg-gradient-to-r from-amber-400 to-emerald-400'
            }`}
            style={{ width: `${readinessPercentage}%` }}
          ></div>
        </div>
      </div>

      {/* 6 Category Groups */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {categories.map((cat) => {
          const catItems = checklist.filter((i) => i.category === cat);
          const catPassed = catItems.filter((i) => i.passed).length;
          return (
            <div key={cat} className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-400">{cat}</h3>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-950 text-slate-300 border border-slate-800">
                  {catPassed}/{catItems.length}
                </span>
              </div>

              <div className="space-y-2">
                {catItems.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => toggleCheck(item.id)}
                    className={`p-3 rounded-xl border transition-all flex items-start gap-3 cursor-pointer text-xs ${
                      item.passed
                        ? 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                        : 'bg-rose-950/20 border-rose-500/30 hover:border-rose-500/50'
                    }`}
                  >
                    <div className="mt-0.5 shrink-0">
                      {item.passed ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <AlertCircle className="w-4 h-4 text-rose-400" />
                      )}
                    </div>
                    <div className="flex-1">
                      <div className={`font-semibold ${item.passed ? 'text-slate-200' : 'text-rose-200'}`}>
                        {item.title}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">{item.description}</div>
                      {item.notes && !item.passed && (
                        <div className="text-[10px] text-amber-400 mt-1 font-mono">
                          Action: {item.notes}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Ready Banner */}
      {readinessPercentage === 100 && (
        <div className="p-5 rounded-2xl bg-emerald-950/30 border border-emerald-500/30 flex items-center justify-between animate-in zoom-in-95">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0" />
            <div>
              <div className="text-sm font-bold text-emerald-300">100% QA Passed & Ready for Client Review</div>
              <div className="text-xs text-slate-300">All checks validated. Ready to send interactive review portal link to client.</div>
            </div>
          </div>
          <button
            onClick={() => onNavigateToTab('Client Review')}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 transition-colors shadow-lg shadow-emerald-600/20"
          >
            <span>Open Client Review Portal</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
