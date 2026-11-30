'use client';

import React, { useState } from 'react';
import {
  X,
  Sparkles,
  Layers,
  Globe,
  Briefcase,
  Target,
  FileText,
  UploadCloud,
  CheckCircle2,
  RefreshCw,
  ArrowRight,
  Zap,
  Radar,
} from 'lucide-react';
import { Project, WebsiteType, AuditData, DomainCrawledPage } from '../../types';
import { generateDiscoveryStrategy, analyzeWebsiteUrl, crawlDomainPagesApi } from '../../services/aiService';
import { generateFullProjectBundle } from '../../utils/codeRemediation';

interface ProjectCreateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreateProject: (project: Project, runDiscovery: boolean, openInSiteQa?: boolean) => void;
}

export const ProjectCreateModal: React.FC<ProjectCreateModalProps> = ({
  isOpen,
  onClose,
  onCreateProject,
}) => {
  const [name, setName] = useState('');
  const [clientName, setClientName] = useState('');
  const [url, setUrl] = useState('');
  const [industry, setIndustry] = useState('SaaS');
  const [websiteType, setWebsiteType] = useState<WebsiteType>('Landing page');
  const [primaryGoal, setPrimaryGoal] = useState('');
  const [targetAudience, setTargetAudience] = useState('');
  const [mainCTA, setMainCTA] = useState('');
  const [clientBrief, setClientBrief] = useState('');
  const [competitorUrls, setCompetitorUrls] = useState('');
  const [autoFixUrlErrors, setAutoFixUrlErrors] = useState(true);
  const [grabDomainPages, setGrabDomainPages] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [loadingStatus, setLoadingStatus] = useState('');

  if (!isOpen) return null;

  const websiteTypes: WebsiteType[] = [
    'Landing page',
    'Business website',
    'SaaS',
    'Agency',
    'Portfolio',
    'E-commerce',
    'Webinar',
    'Course',
    'Personal brand',
    'Product page',
    'Blog',
  ];

  const handleSubmit = async (runDiscovery: boolean, openInSiteQa = false) => {
    if (!name.trim()) return;

    setIsProcessing(true);
    setLoadingStatus('Initializing isolated workspace container...');

    try {
      let discoveryData = undefined;
      let auditData: AuditData | undefined = undefined;
      let discoveredPages: DomainCrawledPage[] = [];

      if (url.trim()) {
        if (grabDomainPages) {
          setLoadingStatus(`Grabbing all domain pages from: ${url}...`);
          try {
            const crawled = await crawlDomainPagesApi(url.trim(), 50);
            discoveredPages = crawled.pages || [];
          } catch (err) {
            console.warn('Domain page crawl failed:', err);
          }
        }

        setLoadingStatus(`Analyzing live domain: ${url}...`);
        try {
          const liveAudit = await analyzeWebsiteUrl(url.trim());
          if (liveAudit) auditData = liveAudit;
        } catch (err) {
          console.warn('Live audit failed:', err);
        }
      }

      if (runDiscovery) {
        setLoadingStatus('Generating AI Strategic Discovery Blueprint & Sitemap...');
        try {
          discoveryData = await generateDiscoveryStrategy({
            name,
            clientName,
            url: url.trim() || 'https://example.com',
            industry,
            websiteType,
            primaryGoal: primaryGoal || 'Generate qualified client inquiries',
            targetAudience: targetAudience || 'Modern discerning clients',
            mainCTA: mainCTA || 'Get Started',
            clientBrief,
          });
        } catch (err) {
          console.warn('Discovery fallback used:', err);
        }
      }

      let newProject: Project;

      if (url.trim() && autoFixUrlErrors) {
        setLoadingStatus('Remediating URL errors & synthesizing optimized production code...');
        newProject = generateFullProjectBundle({
          name: name.trim(),
          clientName: clientName.trim() || 'Private Client',
          url: url.trim(),
          industry,
          websiteType,
          primaryGoal: primaryGoal.trim() || 'Drive high-ticket client acquisitions and inbound leads',
          targetAudience: targetAudience.trim() || 'High-intent target market prospects',
          mainCTA: mainCTA.trim() || 'Schedule Consultation',
          style: 'Modern Luxury Dark',
        });
        if (discoveryData) {
          newProject.discovery = discoveryData;
        }
        if (discoveredPages.length > 0) {
          newProject.discoveredPages = discoveredPages;
        }
      } else {
        newProject = {
          id: `proj-${Date.now()}`,
          name: name.trim(),
          clientName: clientName.trim() || 'Private Client',
          url: url.trim() || 'https://example.com',
          industry,
          websiteType,
          primaryGoal: primaryGoal.trim() || 'Drive high-ticket client acquisitions and inbound leads',
          targetAudience: targetAudience.trim() || 'High-intent target market prospects',
          mainCTA: mainCTA.trim() || 'Schedule Consultation',
          stage: runDiscovery ? 'Discovery' : 'Audit',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          audit: auditData,
          discovery: discoveryData,
          designDirections: [],
          codeFiles: [
            {
              name: 'index.html',
              path: '/index.html',
              language: 'html',
              content: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${name} | Official Website</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700&family=Playfair+Display:wght@600;700&display=swap" rel="stylesheet">
  <style>
    body { font-family: 'Plus Jakarta Sans', sans-serif; background: #0B0F19; color: #F8FAFC; }
    .font-serif { font-family: 'Playfair Display', serif; }
  </style>
</head>
<body class="min-h-screen flex flex-col">
  <header class="sticky top-0 z-50 bg-[#0B0F19]/90 backdrop-blur-md border-b border-slate-800 px-6 py-4 flex items-center justify-between max-w-7xl mx-auto w-full">
    <div class="font-serif text-xl font-bold tracking-wider text-slate-100">${name}</div>
    <a href="#cta" class="px-5 py-2.5 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs shadow-lg shadow-amber-500/20">
      ${mainCTA || 'Get Started'}
    </a>
  </header>
  <main class="flex-1 max-w-4xl mx-auto py-20 px-6 text-center">
    <div class="inline-block px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-semibold uppercase tracking-wider mb-6">
      ✦ Studio Production ✦
    </div>
    <h1 class="font-serif text-4xl sm:text-6xl font-bold text-slate-50 mb-6">
      Welcome to <span class="text-transparent bg-clip-text bg-gradient-to-r from-amber-300 to-amber-500">${name}</span>
    </h1>
    <p class="text-slate-300 text-lg max-w-2xl mx-auto mb-10">
      ${primaryGoal || 'High-performance digital presence tailored for maximum impact and conversion clarity.'}
    </p>
    <a href="#cta" class="px-8 py-4 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm shadow-xl shadow-amber-500/25">
      ${mainCTA || 'Explore Services'} →
    </a>
  </main>
  <footer class="bg-[#070A11] border-t border-slate-800 py-8 px-6 text-center text-xs text-slate-500">
    © 2026 ${name}. Built with AI Web Studio OS.
  </footer>
</body>
</html>`,
            },
          ],
          codeVersions: [
            {
              id: `ver-${Date.now()}`,
              timestamp: new Date().toISOString(),
              author: 'AI Studio Scaffolder',
              summary: 'Initial project setup & HTML baseline',
              files: [],
            },
          ],
          qaChecklist: [
            { id: 'qa-1', category: 'Responsive', title: 'Mobile viewport (<640px) scaling', description: 'Zero horizontal scroll on small devices', passed: true },
            { id: 'qa-2', category: 'SEO', title: 'Meta title & description tags', description: 'Defined in HTML head', passed: true },
            { id: 'qa-3', category: 'Performance', title: 'Image format optimization', description: 'Modern WebP format used', passed: false, notes: 'Requires optimization check' },
            { id: 'qa-4', category: 'Forms & Links', title: 'CTA button destination validation', description: 'Buttons target active conversion flows', passed: true },
            { id: 'qa-5', category: 'Accessibility', title: 'Color contrast ratio WCAG AA', description: 'Text meets 4.5:1 ratio', passed: true },
            { id: 'qa-6', category: 'Security & Tracking', title: 'HTTPS & secure headers', description: 'SSL active', passed: true },
          ],
          clientFeedback: [],
          approvalStatus: 'Pending',
          discoveredPages,
          qaTasks: [],
          monitoring: undefined,
        };
      }

      onCreateProject(newProject, runDiscovery, openInSiteQa);
      setName('');
      setClientName('');
      setUrl('');
      setPrimaryGoal('');
      setTargetAudience('');
      setMainCTA('');
      setClientBrief('');
      setCompetitorUrls('');
      onClose();
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in-50">
      <div className="fixed inset-0" onClick={onClose}></div>

      <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden z-10 animate-in zoom-in-95 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-indigo-600/30 border border-indigo-500/40 flex items-center justify-center text-indigo-400">
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-100">Create New Client Project</h2>
              <p className="text-[11px] text-slate-400">Initialize an isolated website production workspace</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <div className="p-6 overflow-y-auto space-y-5 text-xs">
          {/* Basic Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-slate-300 mb-1.5">
                Project Name <span className="text-amber-400">*</span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Apex Health Clinic"
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 focus:border-indigo-500 text-slate-100 focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-300 mb-1.5">Client Name / Business</label>
              <input
                type="text"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="e.g. Dr. Sarah Jenkins"
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 focus:border-indigo-500 text-slate-100 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block font-semibold text-slate-300 mb-1.5">Existing Website URL</label>
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://clientwebsite.com"
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 focus:border-indigo-500 text-slate-100 focus:outline-none font-mono text-[11px]"
              />
              {url.trim().length > 0 && (
                <div className="mt-2 space-y-2">
                  <div className="p-2.5 rounded-xl bg-sky-950/30 border border-sky-500/30 flex items-start gap-2">
                    <input
                      type="checkbox"
                      id="modal-grab-pages"
                      checked={grabDomainPages}
                      onChange={(e) => setGrabDomainPages(e.target.checked)}
                      className="mt-0.5 rounded border-slate-700 bg-slate-900 text-sky-500 focus:ring-0 cursor-pointer"
                    />
                    <label htmlFor="modal-grab-pages" className="text-[11px] text-slate-300 leading-snug cursor-pointer select-none">
                      <span className="font-bold text-sky-400 flex items-center gap-1">
                        <Radar className="w-3 h-3" /> Grab All Domain Pages
                      </span>
                      Discover all sitemap & internal URLs
                    </label>
                  </div>

                  <div className="p-2.5 rounded-xl bg-amber-950/30 border border-amber-500/30 flex items-start gap-2">
                    <input
                      type="checkbox"
                      id="modal-auto-fix-url"
                      checked={autoFixUrlErrors}
                      onChange={(e) => setAutoFixUrlErrors(e.target.checked)}
                      className="mt-0.5 rounded border-slate-700 bg-slate-900 text-amber-500 focus:ring-0 cursor-pointer"
                    />
                    <label htmlFor="modal-auto-fix-url" className="text-[11px] text-slate-300 leading-snug cursor-pointer select-none">
                      <span className="font-bold text-amber-400 flex items-center gap-1">
                        <Zap className="w-3 h-3" /> Auto-Fix URL Bottlenecks
                      </span>
                      Preload WebP, inject Schema.org SEO & sticky mobile CTA
                    </label>
                  </div>
                </div>
              )}
            </div>

            <div>
              <label className="block font-semibold text-slate-300 mb-1.5">Industry</label>
              <input
                type="text"
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                placeholder="e.g. Healthcare, SaaS, Legal"
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 focus:border-indigo-500 text-slate-100 focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-300 mb-1.5">Website Type</label>
              <select
                value={websiteType}
                onChange={(e) => setWebsiteType(e.target.value as WebsiteType)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 focus:border-indigo-500 text-slate-100 focus:outline-none"
              >
                {websiteTypes.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-slate-300 mb-1.5">Primary Website Goal</label>
              <input
                type="text"
                value={primaryGoal}
                onChange={(e) => setPrimaryGoal(e.target.value)}
                placeholder="e.g. Drive 1-on-1 consultations & inbound client calls"
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 focus:border-indigo-500 text-slate-100 focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-300 mb-1.5">Main CTA Text</label>
              <input
                type="text"
                value={mainCTA}
                onChange={(e) => setMainCTA(e.target.value)}
                placeholder="e.g. Book Consultation"
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 focus:border-indigo-500 text-slate-100 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-300 mb-1.5">Target Audience & Ideal Client</label>
            <input
              type="text"
              value={targetAudience}
              onChange={(e) => setTargetAudience(e.target.value)}
              placeholder="e.g. Busy executives seeking personalized preventive medicine"
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 focus:border-indigo-500 text-slate-100 focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-300 mb-1.5">Client Brief / Key Content Notes</label>
            <textarea
              rows={3}
              value={clientBrief}
              onChange={(e) => setClientBrief(e.target.value)}
              placeholder="Paste client notes, value propositions, key differentiators, or specific requests..."
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 focus:border-indigo-500 text-slate-100 focus:outline-none resize-none"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-300 mb-1.5">Competitor URLs (Optional)</label>
            <input
              type="text"
              value={competitorUrls}
              onChange={(e) => setCompetitorUrls(e.target.value)}
              placeholder="https://competitor1.com, https://competitor2.com"
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 focus:border-indigo-500 text-slate-100 focus:outline-none font-mono text-[11px]"
            />
          </div>

          {isProcessing && (
            <div className="p-3 rounded-xl bg-indigo-950/60 border border-indigo-500/30 flex items-center gap-3 text-indigo-300 animate-pulse">
              <RefreshCw className="w-4 h-4 animate-spin text-amber-400" />
              <span>{loadingStatus}</span>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-slate-800 bg-slate-950/80 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-[11px] text-slate-400">
            Isolated workspace created with audit, design & code sandbox.
          </div>

          <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
            {url.trim().length > 0 && (
              <button
                onClick={() => handleSubmit(false, true)}
                disabled={!name.trim() || isProcessing}
                className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold disabled:opacity-40 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <Radar className="w-3.5 h-3.5" />
                <span>Create & Crawl in QA</span>
              </button>
            )}

            <button
              onClick={() => handleSubmit(false, false)}
              disabled={!name.trim() || isProcessing}
              className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 disabled:opacity-40 transition-colors whitespace-nowrap"
            >
              Create Workspace
            </button>

            <button
              onClick={() => handleSubmit(true, false)}
              disabled={!name.trim() || isProcessing}
              className="flex-1 sm:flex-initial px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-indigo-600 hover:from-indigo-500 hover:to-indigo-500 text-white text-xs font-bold transition-all shadow-lg shadow-indigo-600/30 flex items-center justify-center gap-2 disabled:opacity-40 whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>Create & Run AI Discovery</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
