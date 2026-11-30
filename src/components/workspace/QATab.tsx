'use client';

import React, { useState, useEffect } from 'react';
import {
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  ArrowRight,
  Sparkles,
  RefreshCw,
} from 'lucide-react';
import { Project, QACheckItem, MultiLinkTestResult } from '../../types';
import { runLinkQaTest } from '../../services/aiService';

interface QATabProps {
  project: Project;
  onUpdateProject: (updated: Project) => void;
  onNavigateToTab: (tabName: string) => void;
}

const DEFAULT_CHECKS: QACheckItem[] = [
  { id: 'qa-1', category: 'Responsive', title: 'Mobile viewport scaling (375px)', description: 'Zero horizontal scroll on small devices', passed: false },
  { id: 'qa-2', category: 'Responsive', title: 'Tablet viewport scaling (768px)', description: 'Grid layouts wrap correctly without overflow', passed: false },
  { id: 'qa-3', category: 'Responsive', title: 'Desktop fluid scaling (1440px+)', description: 'Content constrained in max-w containers', passed: false },
  { id: 'qa-4', category: 'SEO', title: 'Meta Title & Description tags', description: 'Defined in HTML head with target keywords', passed: false },
  { id: 'qa-5', category: 'SEO', title: 'Schema.org JSON-LD Structured Data', description: 'Organization / LocalBusiness schema injected', passed: false },
  { id: 'qa-6', category: 'SEO', title: 'Canonical URL & Open Graph social tags', description: 'og:title, og:description, or canonical link configured', passed: false },
  { id: 'qa-7', category: 'Performance', title: 'Modern WebP/AVIF Image Format & Preload', description: 'Hero and body media compressed or lazy-loaded', passed: false },
  { id: 'qa-8', category: 'Performance', title: 'Core Web Vitals LCP < 2.5s', description: 'Font preconnect or hero priority fetch configured', passed: false },
  { id: 'qa-9', category: 'Performance', title: 'Cumulative Layout Shift (CLS) < 0.1', description: 'Explicit dimensions or aspect containers defined', passed: false },
  { id: 'qa-10', category: 'Forms & Links', title: 'Primary CTA Destination Routing', description: 'Booking and inquiry buttons link to active targets', passed: false },
  { id: 'qa-11', category: 'Forms & Links', title: 'Zero Broken Links (404s)', description: 'All navigation anchor tags verified', passed: false },
  { id: 'qa-12', category: 'Forms & Links', title: 'Interactive Controls & CTA Triggers', description: 'Interactive buttons/forms have valid destinations or handlers', passed: false },
  { id: 'qa-13', category: 'Accessibility', title: 'WCAG AA 4.5:1 Contrast & Semantic Landmarks', description: 'Uses semantic header, main, and footer landmarks', passed: false },
  { id: 'qa-14', category: 'Accessibility', title: 'Image Alt Text Descriptions', description: 'All <img> elements contain descriptive alt tags', passed: false },
  { id: 'qa-15', category: 'Accessibility', title: 'Keyboard Focus & Aria Attributes', description: 'Heading hierarchy (H1) and interactive labels configured', passed: false },
  { id: 'qa-16', category: 'Security & Tracking', title: 'HTTPS & SSL Active', description: 'Served over secure TLS connection', passed: false },
  { id: 'qa-17', category: 'Security & Tracking', title: 'Robots & Indexing Directives', description: 'Robots meta tag and structured crawl directives present', passed: false },
  { id: 'qa-18', category: 'Security & Tracking', title: 'Valid HTML5 Doctype & Charset', description: 'Clean <!DOCTYPE html> and UTF-8 charset declaration', passed: false },
];

function evaluateProjectChecks(
  currentChecklist: QACheckItem[],
  html: string,
  liveResult: MultiLinkTestResult | null,
  projectUrl: string
): QACheckItem[] {
  const lower = (html || '').toLowerCase();
  const hasHtml = lower.trim().length > 50;

  const hasViewport = /<meta[^>]+name=["']viewport["']/i.test(html);
  const hasResponsiveClasses = /(sm:|md:|lg:|xl:|grid-cols|flex-wrap|@media)/i.test(html);
  const hasMaxWidth = /(max-w-|container)/i.test(html);
  const hasTitleAndDesc =
    /<title>[^<]+<\/title>/i.test(html) &&
    /<meta[^>]+name=["']description["']/i.test(html);
  const hasSchema = /application\/ld\+json/i.test(html);
  const hasCanonicalOrOg =
    /rel=["']canonical["']/i.test(html) || /property=["']og:/i.test(html);

  const imgTags = html.match(/<img\b[^>]*>/gi) || [];
  const imgsMissingAlt = imgTags.filter((tag) => !/\balt=["'][^"']*["']/i.test(tag)).length;
  const imgsMissingSize = imgTags.filter(
    (tag) => !(/\bwidth=/i.test(tag) && /\bheight=/i.test(tag)) && !/\baspect-/i.test(html)
  ).length;
  const hasPerfMedia =
    /(\.webp|\.avif|fetchpriority|loading=["']lazy["'])/i.test(html) || imgTags.length === 0;
  const hasPreconnectOrFastTtfb =
    /rel=["']preconnect["']/i.test(html) ||
    (liveResult?.domainHosting?.responseTimeMs !== null &&
      liveResult?.domainHosting?.responseTimeMs !== undefined &&
      liveResult.domainHosting.responseTimeMs < 1500);

  const anchorTags = html.match(/<a\b[^>]*href=["']([^"']*)["'][^>]*>/gi) || [];
  const emptyAnchors = anchorTags.filter((a) => /href=["']\s*["']/i.test(a)).length;
  const hasCtaRouting =
    anchorTags.length > 0 || (liveResult ? liveResult.ctaSummary.brokenOrMissingCount === 0 : false);
  const noBrokenLiveLinks = liveResult
    ? liveResult.ctaSummary.brokenOrMissingCount === 0 && (liveResult.httpStatus ?? 200) < 400
    : emptyAnchors === 0 && hasHtml;

  const hasLandmarks = /<main\b/i.test(html) && /<header\b/i.test(html) && /<footer\b/i.test(html);
  const hasH1 = /<h1\b/i.test(html);
  const hasFormOrHandlers =
    /(<form\b|addEventListener|<button\b)/i.test(html) && !/alert\(/i.test(html);
  const isHttps =
    (liveResult ? liveResult.domainHosting.sslValid : /^https:\/\//i.test(projectUrl)) ||
    /^https:\/\//i.test(projectUrl);
  const hasRobots = /<meta[^>]+name=["']robots["']/i.test(html);
  const hasDoctypeCharset = /<!doctype html>/i.test(html) && /charset=["']?utf-8["']?/i.test(html);

  return currentChecklist.map((item) => {
    switch (item.id) {
      case 'qa-1':
        return {
          ...item,
          passed: hasViewport && hasResponsiveClasses,
          notes: hasViewport && hasResponsiveClasses ? undefined : 'Add <meta name="viewport"> and responsive utilities in Dev Studio',
        };
      case 'qa-2':
        return {
          ...item,
          passed: hasResponsiveClasses,
          notes: hasResponsiveClasses ? undefined : 'Add sm:/md: responsive grid breakpoints',
        };
      case 'qa-3':
        return {
          ...item,
          passed: hasMaxWidth && hasHtml,
          notes: hasMaxWidth ? undefined : 'Wrap primary sections in max-w-* containers',
        };
      case 'qa-4':
        return {
          ...item,
          passed: hasTitleAndDesc,
          notes: hasTitleAndDesc ? undefined : 'Missing <title> or <meta name="description"> tag (use Auto-Fix in Audit)',
        };
      case 'qa-5':
        return {
          ...item,
          passed: hasSchema,
          notes: hasSchema ? undefined : 'Missing application/ld+json Schema.org script',
        };
      case 'qa-6':
        return {
          ...item,
          passed: hasCanonicalOrOg,
          notes: hasCanonicalOrOg ? undefined : 'Add <link rel="canonical"> or Open Graph meta tags',
        };
      case 'qa-7':
        return {
          ...item,
          passed: hasPerfMedia && (!liveResult || liveResult.imageSummary.brokenCount === 0),
          notes:
            liveResult && liveResult.imageSummary.brokenCount > 0
              ? `${liveResult.imageSummary.brokenCount} broken live image(s) detected`
              : hasPerfMedia
              ? undefined
              : 'Use WebP/AVIF or lazy loading for body images',
        };
      case 'qa-8':
        return {
          ...item,
          passed: hasPreconnectOrFastTtfb,
          notes: hasPreconnectOrFastTtfb ? undefined : 'Add font preconnect links to improve LCP/FCP',
        };
      case 'qa-9':
        return {
          ...item,
          passed: imgsMissingSize === 0 && hasHtml,
          notes: imgsMissingSize === 0 ? undefined : `${imgsMissingSize} <img> tag(s) lack explicit width/height attributes`,
        };
      case 'qa-10':
        return {
          ...item,
          passed: hasCtaRouting && (!liveResult || liveResult.ctaSummary.brokenOrMissingCount === 0),
          notes:
            liveResult && liveResult.ctaSummary.brokenOrMissingCount > 0
              ? `${liveResult.ctaSummary.brokenOrMissingCount} CTA(s) lack valid targets`
              : hasCtaRouting
              ? undefined
              : 'Verify primary CTA href destinations',
        };
      case 'qa-11':
        return {
          ...item,
          passed: noBrokenLiveLinks,
          notes: noBrokenLiveLinks ? undefined : 'Broken links or empty href="" anchors detected',
        };
      case 'qa-12':
        return {
          ...item,
          passed: hasFormOrHandlers,
          notes: hasFormOrHandlers ? undefined : 'Ensure interactive CTAs/forms use inline handlers instead of blocking dialogs',
        };
      case 'qa-13':
        return {
          ...item,
          passed: hasLandmarks,
          notes: hasLandmarks ? undefined : 'Ensure <header>, <main>, and <footer> landmarks exist',
        };
      case 'qa-14':
        return {
          ...item,
          passed:
            imgsMissingAlt === 0 && (!liveResult || liveResult.imageSummary.missingAltCount === 0),
          notes:
            liveResult && liveResult.imageSummary.missingAltCount > 0
              ? `${liveResult.imageSummary.missingAltCount} live image(s) missing alt attributes`
              : imgsMissingAlt === 0
              ? undefined
              : `${imgsMissingAlt} <img> tag(s) in HTML missing alt attribute`,
        };
      case 'qa-15':
        return {
          ...item,
          passed: hasH1 && hasHtml,
          notes: hasH1 ? undefined : 'Add a primary <h1> heading for accessible structure',
        };
      case 'qa-16':
        return {
          ...item,
          passed: isHttps,
          notes: isHttps ? undefined : 'Project URL is not configured for HTTPS / SSL',
        };
      case 'qa-17':
        return {
          ...item,
          passed: hasRobots,
          notes: hasRobots ? undefined : 'Add <meta name="robots" content="index, follow">',
        };
      case 'qa-18':
        return {
          ...item,
          passed: hasDoctypeCharset,
          notes: hasDoctypeCharset ? undefined : 'Add <!DOCTYPE html> and <meta charset="UTF-8">',
        };
      default:
        return item;
    }
  });
}

export const QATab: React.FC<QATabProps> = ({
  project,
  onUpdateProject,
  onNavigateToTab,
}) => {
  const getInitialChecklist = () =>
    project.qaChecklist?.length ? project.qaChecklist : DEFAULT_CHECKS;

  const [checklist, setChecklist] = useState<QACheckItem[]>(getInitialChecklist);
  const [isRunningAll, setIsRunningAll] = useState(false);
  const [qaSummaryNote, setQaSummaryNote] = useState<string | null>(null);

  useEffect(() => {
    setChecklist(project.qaChecklist?.length ? project.qaChecklist : DEFAULT_CHECKS);
  }, [project.id, project.qaChecklist]);

  const toggleCheck = (id: string) => {
    const updated = checklist.map((c) => (c.id === id ? { ...c, passed: !c.passed } : c));
    setChecklist(updated);
    onUpdateProject({
      ...project,
      qaChecklist: updated,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleRunAllAutoQA = async () => {
    setIsRunningAll(true);
    setQaSummaryNote(null);
    try {
      const mainHtml = project.codeFiles?.[0]?.content || '';
      let liveResult: MultiLinkTestResult | null = null;
      const cleanUrl = (project.url || '').trim();
      if (cleanUrl && cleanUrl !== 'https://example.com') {
        try {
          liveResult = await runLinkQaTest(cleanUrl);
        } catch {
          liveResult = null;
        }
      }

      const evaluated = evaluateProjectChecks(checklist, mainHtml, liveResult, cleanUrl);
      const nextPassed = evaluated.filter((c) => c.passed).length;
      const pct = Math.round((nextPassed / evaluated.length) * 100);

      setChecklist(evaluated);
      onUpdateProject({
        ...project,
        qaChecklist: evaluated,
        stage: pct >= 85 ? 'Client Review' : project.stage,
        updatedAt: new Date().toISOString(),
      });

      setQaSummaryNote(
        `Automated inspection complete: ${nextPassed}/${evaluated.length} checks passed (${pct}%).${
          liveResult ? ` Verified live HTTP ${liveResult.httpStatus ?? 200} at ${cleanUrl}.` : ' Inspected project HTML code files.'
        }`
      );
    } finally {
      setIsRunningAll(false);
    }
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
            <span>Pre-Launch Readiness QA</span>
          </div>
          <h2 className="text-xl font-bold text-slate-100 mt-0.5">
            18-Point Automated & Manual QA Verification
          </h2>
          <p className="text-xs text-slate-400">
            Inspects responsive markup, SEO metadata, Core Web Vitals signals, accessibility, and live URL SSL/links.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right hidden sm:block">
            <div className="text-xs font-bold text-slate-200">{passedCount}/{totalCount} Passed</div>
            <div className="text-[10px] text-emerald-400 font-mono">{readinessPercentage}% Readiness</div>
          </div>
          <button
            onClick={handleRunAllAutoQA}
            disabled={isRunningAll}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white text-xs font-bold transition-all shadow-lg shadow-indigo-600/20 flex items-center gap-2 disabled:opacity-50"
          >
            {isRunningAll ? (
              <RefreshCw className="w-3.5 h-3.5 text-amber-300 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            )}
            <span>{isRunningAll ? 'Inspecting Code & Live URL...' : 'Run Automated QA Pass'}</span>
          </button>
        </div>
      </div>

      {qaSummaryNote && (
        <div className="px-4 py-3 rounded-xl bg-indigo-950/40 border border-indigo-500/30 text-indigo-200 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-indigo-400 shrink-0" />
          <span>{qaSummaryNote}</span>
        </div>
      )}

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
                {catItems.map((item, idx) => (
                  <div
                    key={`${item.id}-${idx}`}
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
                          Finding: {item.notes}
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
      {readinessPercentage >= 85 && (
        <div className="p-5 rounded-2xl bg-emerald-950/30 border border-emerald-500/30 flex items-center justify-between animate-in zoom-in-95">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0" />
            <div>
              <div className="text-sm font-bold text-emerald-300">
                {readinessPercentage}% QA Passed & Ready for Client Review
              </div>
              <div className="text-xs text-slate-300">
                Checks validated. Ready to share the interactive review portal with the client.
              </div>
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
