'use client';

import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Layers,
  Code2,
  FileText,
  Palette,
  ArrowRight,
  RefreshCw,
  CheckCircle2,
  Smartphone,
  Monitor,
  Tablet,
  Copy,
  Check,
  SearchCode,
  ShieldCheck,
  TrendingUp,
  Download,
  Flame,
  Save,
  Briefcase,
} from 'lucide-react';
import { Project, WebsiteType } from '../../types';
import { generateFullProjectBundle } from '../../utils/codeRemediation';
import { generateWebsiteCode } from '../../services/aiService';

interface CreateHubViewProps {
  projects?: Project[];
  selectedProjectId?: string | null;
  onSelectTargetProject?: (projectId: string | null) => void;
  onOpenGeneratedWebsite?: (html: string, title: string) => void;
  onOpenGeneratedProject?: (project: Project) => void;
  onAttachGeneratedToProject?: (projectId: string, bundle: Project) => void;
  onSaveInputToDashboard?: (title: string, notes: string) => void;
}

export const CreateHubView: React.FC<CreateHubViewProps> = ({
  projects = [],
  selectedProjectId = null,
  onSelectTargetProject,
  onOpenGeneratedWebsite,
  onOpenGeneratedProject,
  onAttachGeneratedToProject,
  onSaveInputToDashboard,
}) => {
  const targetProject = projects.find((p) => p.id === selectedProjectId) || null;

  const [projectName, setProjectName] = useState('');
  const [clientName, setClientName] = useState('');
  const [websiteType, setWebsiteType] = useState<WebsiteType>('Landing page');
  const [industry, setIndustry] = useState('Technology & AI');
  const [styleTheme, setStyleTheme] = useState('Modern Luxury Dark');
  const [primaryGoal, setPrimaryGoal] = useState('');
  const [mainCTA, setMainCTA] = useState('');
  const [prompt, setPrompt] = useState('');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  // Sync form fields when user picks an existing project from the selector
  const applyProjectToForm = (proj: Project) => {
    setProjectName(proj.name);
    setClientName(proj.clientName || '');
    setIndustry(proj.industry || 'Technology & AI');
    setPrimaryGoal(proj.primaryGoal || '');
    setMainCTA(proj.mainCTA || '');
    const validTypes: WebsiteType[] = [
      'Landing page',
      'Business website',
      'SaaS',
      'Agency',
      'Portfolio',
      'E-commerce',
    ];
    if (validTypes.includes(proj.websiteType as WebsiteType)) {
      setWebsiteType(proj.websiteType as WebsiteType);
    }
    if (!prompt.trim()) {
      setPrompt(
        `Generate a high-converting responsive website for ${proj.name} (${proj.url}). Focus on ${proj.primaryGoal || 'lead generation'} with primary CTA "${proj.mainCTA || 'Get Started'}".`
      );
    }
  };

  useEffect(() => {
    if (targetProject && !projectName.trim()) {
      applyProjectToForm(targetProject);
    }
  }, [targetProject?.id]);

  // Generation Processing States
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationStep, setGenerationStep] = useState(0);
  const [generatedProject, setGeneratedProject] = useState<Project | null>(null);

  // Post-Generation Preview States
  const [previewTab, setPreviewTab] = useState<'preview' | 'design' | 'dev' | 'report'>('preview');
  const [viewportMode, setViewportMode] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [isCopied, setIsCopied] = useState(false);

  const styleOptions = [
    'Modern Luxury Dark',
    'Clean Minimalist Light',
    'High-Converting SaaS Glassmorphism',
    'Editorial Serif Heritage',
    'Organic Botanical Warm Neutral',
  ];

  const industryOptions = [
    'Luxury Aviation & Real Estate',
    'Technology & AI',
    'Healthcare & Aesthetics',
    'Finance & Private Equity',
    'Hospitality & Dining',
    'Legal & Advisory',
    'E-commerce & Retail',
    'Digital Business',
  ];

  const presetTemplates = [
    {
      title: 'Private Aviation & Charter',
      badge: 'High Ticket',
      name: 'Aether Wing',
      client: 'Aether Aviation Club',
      industry: 'Luxury Aviation & Real Estate',
      type: 'Landing page' as WebsiteType,
      style: 'Modern Luxury Dark',
      goal: 'Drive private jet charter inquiries and membership consultations',
      cta: 'Reserve Priority Flight',
      prompt:
        'Build a private aviation club landing page with clean navigation, fleet overview, membership tiers, and VIP consultation booking.',
    },
    {
      title: 'B2B SaaS Platform',
      badge: 'B2B SaaS',
      name: 'Synapse Core',
      client: 'Synapse Technologies Inc.',
      industry: 'Technology & AI',
      type: 'SaaS' as WebsiteType,
      style: 'High-Converting SaaS Glassmorphism',
      goal: 'Acquire enterprise demo requests and cloud pilot signups',
      cta: 'Schedule Live Demo',
      prompt:
        'Build a B2B SaaS platform landing page with product showcase, 3-tier pricing, security trust proof, and demo request section.',
    },
    {
      title: 'Aesthetic Medical Clinic',
      badge: 'Healthcare',
      name: 'Aura Medical',
      client: 'Dr. Evelyn Vance MD',
      industry: 'Healthcare & Aesthetics',
      type: 'Business website' as WebsiteType,
      style: 'Clean Minimalist Light',
      goal: 'Book qualified surgical and aesthetic consultations',
      cta: 'Book Private Consultation',
      prompt:
        'Create a medical aesthetics clinic website with warm neutral tones, doctor credentials, treatment pillars, and appointment booking.',
    },
    {
      title: 'Private Equity & Advisory',
      badge: 'Institutional',
      name: 'Vanguard Capital',
      client: 'Vanguard Partners LLC',
      industry: 'Finance & Private Equity',
      type: 'Portfolio' as WebsiteType,
      style: 'Editorial Serif Heritage',
      goal: 'Showcase portfolio investments and capture institutional LP inquiries',
      cta: 'Inquire for LP Deck',
      prompt:
        'Design an editorial private equity firm website with deep navy palette, serif typography, portfolio highlights, and partner bios.',
    },
  ];

  const generationStepsText = [
    'Synthesizing strategic sitemap hierarchy & conversion pathways...',
    'Formulating 3 visual design systems & custom color palettes...',
    'Compiling complete responsive HTML5/Tailwind production code...',
    'Calculating performance, SEO, and accessibility audit metrics...',
    'Generating executive client deliverable summary...',
  ];

  const handleGenerate = async () => {
    if (!projectName.trim() || isGenerating) return;

    setIsGenerating(true);
    setGenerationStep(0);

    const stepInterval = setInterval(() => {
      setGenerationStep((prev) =>
        prev < generationStepsText.length - 1 ? prev + 1 : prev
      );
    }, 400);

    try {
      let customHtml = '';
      try {
        customHtml = await generateWebsiteCode({
          prompt: `${prompt} Brand: ${projectName}. Industry: ${industry}. Style: ${styleTheme}. Primary CTA: ${mainCTA}. Goal: ${primaryGoal}.`,
          style: styleTheme,
        });
      } catch {
        // Fallback to full bundle builder below
      }

      const projectBundle = generateFullProjectBundle({
        name: projectName.trim(),
        clientName: clientName.trim() || `${projectName} Team`,
        url:
          targetProject?.url ||
          `https://${projectName.toLowerCase().replace(/[^a-z0-9]/g, '')}.com`,
        industry,
        websiteType,
        primaryGoal: primaryGoal.trim(),
        targetAudience:
          targetProject?.targetAudience ||
          'High-intent decision makers and prospective clients',
        mainCTA: mainCTA.trim() || 'Book Consultation',
        style: styleTheme,
        codeHtml: customHtml || undefined,
      });

      clearInterval(stepInterval);
      setGenerationStep(generationStepsText.length - 1);

      setTimeout(() => {
        setGeneratedProject(projectBundle);
        setIsGenerating(false);
      }, 300);
    } catch (err) {
      console.error(err);
      clearInterval(stepInterval);
      setIsGenerating(false);
    }
  };

  const handleOpenWorkspace = () => {
    if (!generatedProject) return;
    if (targetProject && onAttachGeneratedToProject) {
      onAttachGeneratedToProject(targetProject.id, generatedProject);
      return;
    }
    if (onOpenGeneratedProject) {
      onOpenGeneratedProject(generatedProject);
    } else if (onOpenGeneratedWebsite) {
      onOpenGeneratedWebsite(
        generatedProject.codeFiles?.[0]?.content || '',
        generatedProject.name
      );
    }
  };

  const handleCopyCode = () => {
    if (!generatedProject) return;
    const code = generatedProject.codeFiles?.[0]?.content || '';
    navigator.clipboard.writeText(code);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const handleDownloadHtml = () => {
    if (!generatedProject) return;
    const code = generatedProject.codeFiles?.[0]?.content || '';
    const blob = new Blob([code], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${generatedProject.name.toLowerCase().replace(/[^a-z0-9]/g, '-')}-index.html`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const generatedHtml = generatedProject?.codeFiles?.[0]?.content || '';
  const clientReport = generatedProject?.clientReport;

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Top Banner + Target Project Scope Selector */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-400 uppercase tracking-wider">
              <Sparkles className="w-4 h-4" />
              <span>Create Hub · Website & Design Studio</span>
            </div>
            <h1 className="text-2xl font-bold text-slate-100 tracking-tight">
              Generate Website Code, Design Systems & Report
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 max-w-2xl">
              Generate a brand-new client project or build & attach fresh HTML, 3 design directions, and executive copy to any existing project.
            </p>
          </div>

          {/* Target Project Switcher */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs">
              <Briefcase className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
              <select
                value={selectedProjectId || ''}
                onChange={(e) => {
                  const id = e.target.value || null;
                  onSelectTargetProject?.(id);
                  const found = projects.find((p) => p.id === id);
                  if (found) applyProjectToForm(found);
                }}
                className="bg-transparent text-slate-100 font-medium focus:outline-none max-w-[210px]"
              >
                <option value="">Create as New Project</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    Target: {p.name}
                  </option>
                ))}
              </select>
            </div>
            {targetProject && (
              <button
                type="button"
                onClick={() => applyProjectToForm(targetProject)}
                className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 whitespace-nowrap shrink-0"
              >
                Prefill from Project
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Generated Project Showcase */}
      {generatedProject && (
        <div className="p-6 rounded-2xl bg-slate-900 border border-indigo-500/40 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-800">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs">
                <span className="px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-semibold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Ready
                </span>
                <span className="text-slate-600">·</span>
                <span className="text-indigo-300 font-semibold">{generatedProject.industry}</span>
              </div>
              <h2 className="text-xl font-bold text-slate-100">{generatedProject.name}</h2>
              <p className="text-xs text-slate-400 font-mono tabular-nums">
                3 Design Systems · Audit Score {generatedProject.audit?.overallHealth || 96}/100 · {generatedHtml.split('\n').length} lines of HTML
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {targetProject && onAttachGeneratedToProject ? (
                <button
                  type="button"
                  onClick={() => onAttachGeneratedToProject(targetProject.id, generatedProject)}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
                >
                  <Code2 className="w-4 h-4 text-amber-300" />
                  <span>Save & Open in "{targetProject.name}"</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleOpenWorkspace}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
                >
                  <Code2 className="w-4 h-4 text-amber-300" />
                  <span>Save & Open Project Workspace</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}

              <button
                type="button"
                onClick={handleDownloadHtml}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="w-4 h-4 text-slate-400" />
                <span>Export HTML</span>
              </button>

              <button
                type="button"
                onClick={() => setGeneratedProject(null)}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold border border-slate-700 transition-colors whitespace-nowrap shrink-0"
              >
                Reset Preview
              </button>
            </div>
          </div>

          {/* Sub-Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <div className="flex flex-wrap items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
              <button
                type="button"
                onClick={() => setPreviewTab('preview')}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                  previewTab === 'preview'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Monitor className="w-3.5 h-3.5" />
                <span>Live Sandbox</span>
              </button>

              <button
                type="button"
                onClick={() => setPreviewTab('design')}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                  previewTab === 'design'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Palette className="w-3.5 h-3.5 text-amber-400" />
                <span>Design Systems ({generatedProject.designDirections?.length || 0})</span>
              </button>

              <button
                type="button"
                onClick={() => setPreviewTab('dev')}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                  previewTab === 'dev'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Code2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>HTML Code</span>
              </button>

              <button
                type="button"
                onClick={() => setPreviewTab('report')}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                  previewTab === 'report'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <FileText className="w-3.5 h-3.5 text-sky-400" />
                <span>Client Report</span>
              </button>
            </div>

            {previewTab === 'preview' && (
              <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
                <button
                  type="button"
                  onClick={() => setViewportMode('desktop')}
                  className={`p-1.5 rounded-lg text-xs transition-colors ${
                    viewportMode === 'desktop' ? 'bg-slate-800 text-indigo-400' : 'text-slate-400 hover:text-white'
                  }`}
                  title="Desktop View"
                >
                  <Monitor className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewportMode('tablet')}
                  className={`p-1.5 rounded-lg text-xs transition-colors ${
                    viewportMode === 'tablet' ? 'bg-slate-800 text-indigo-400' : 'text-slate-400 hover:text-white'
                  }`}
                  title="Tablet View"
                >
                  <Tablet className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewportMode('mobile')}
                  className={`p-1.5 rounded-lg text-xs transition-colors ${
                    viewportMode === 'mobile' ? 'bg-slate-800 text-indigo-400' : 'text-slate-400 hover:text-white'
                  }`}
                  title="Mobile View"
                >
                  <Smartphone className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          {/* TAB 1: Live Website Sandbox */}
          {previewTab === 'preview' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Interactive DOM Preview</span>
                <span className="font-mono text-indigo-400">Viewport: {viewportMode.toUpperCase()}</span>
              </div>
              <div className="w-full rounded-2xl bg-slate-950 border border-slate-800 p-2 sm:p-4 flex justify-center min-h-[600px] overflow-hidden">
                <div
                  className={`transition-all duration-300 rounded-xl overflow-hidden bg-slate-950 border border-slate-800 ${
                    viewportMode === 'desktop'
                      ? 'w-full h-[600px]'
                      : viewportMode === 'tablet'
                      ? 'w-[768px] h-[600px]'
                      : 'w-[375px] h-[600px]'
                  }`}
                >
                  <iframe
                    srcDoc={generatedHtml}
                    title={generatedProject.name}
                    className="w-full h-full border-none bg-slate-950"
                    sandbox="allow-scripts allow-same-origin allow-forms allow-modals"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: Design Studio (Fixed array rendering for colorPalette & scores) */}
          {previewTab === 'design' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {(generatedProject.designDirections || []).map((dir, idx) => (
                <div
                  key={dir.id || idx}
                  className="p-5 rounded-2xl bg-slate-950 border border-slate-800 space-y-4 flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
                        System {idx + 1} · {dir.style}
                      </span>
                      <span className="text-xs font-bold text-amber-400 font-mono tabular-nums">
                        Design: {dir.scores?.design ?? 95}/100
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-slate-100">{dir.name}</h3>
                    <p className="text-xs text-slate-400 leading-relaxed">{dir.description}</p>

                    <div className="space-y-1.5 pt-2 border-t border-slate-800/80">
                      <div className="text-[10px] uppercase font-bold text-slate-500">
                        Color Tokens
                      </div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        {(dir.colorPalette || []).map((token, tIdx) => (
                          <div key={tIdx} className="text-center">
                            <div
                              className="w-7 h-7 rounded-lg border border-slate-700 mx-auto"
                              style={{ backgroundColor: token.hex }}
                              title={`${token.name} (${token.hex}) — ${token.role}`}
                            />
                            <div className="text-[10px] font-mono text-slate-400 mt-1">
                              {token.hex}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1 pt-2 border-t border-slate-800/80 text-xs">
                      <div className="text-[10px] uppercase font-bold text-slate-500">Typography</div>
                      <div className="text-slate-200">
                        <strong>Display:</strong> {dir.typography?.headingFont || 'Playfair Display'}
                      </div>
                      <div className="text-slate-400 text-[11px]">
                        <strong>Body:</strong> {dir.typography?.bodyFont || 'Plus Jakarta Sans'}
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-xs font-mono tabular-nums text-slate-300">
                    <span>UX {dir.scores?.ux ?? 94}% · CRO {dir.scores?.cro ?? 93}%</span>
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* TAB 3: Production Dev Code */}
          {previewTab === 'dev' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-slate-400 font-mono">
                  /index.html · Standalone Responsive Tailwind CSS
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 border border-slate-700 transition-colors"
                  >
                    {isCopied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-emerald-400">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-slate-400" />
                        <span>Copy Code</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadHtml}
                    className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download HTML</span>
                  </button>
                </div>
              </div>

              <div className="rounded-2xl bg-slate-950 border border-slate-800 p-4 font-mono text-xs text-slate-300 max-h-[500px] overflow-y-auto leading-relaxed">
                <pre>{generatedHtml}</pre>
              </div>
            </div>
          )}

          {/* TAB 4: Executive Client Report (Safe schema matching codeRemediation.ts) */}
          {previewTab === 'report' && clientReport && (
            <div className="space-y-5">
              <div className="p-5 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-amber-400">
                  <span className="flex items-center gap-2">
                    <FileText className="w-4 h-4" />
                    <span>Executive Deliverable Summary</span>
                  </span>
                  <span className="font-mono tabular-nums text-emerald-400">
                    Score: {clientReport.overallScore || generatedProject.audit?.overallHealth || 96}/100
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  {clientReport.executiveSummary}
                </p>
              </div>

              {Array.isArray(clientReport.beforeAfterMetrics) && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {clientReport.beforeAfterMetrics.map((m: any, idx: number) => (
                    <div
                      key={idx}
                      className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-1"
                    >
                      <div className="text-[11px] font-semibold text-slate-400">{m.metric}</div>
                      <div className="flex items-center gap-2 text-sm font-bold font-mono tabular-nums">
                        <span className="text-rose-400 line-through">{m.before}</span>
                        <ArrowRight className="w-3 h-3 text-slate-500" />
                        <span className="text-emerald-400">{m.after}</span>
                      </div>
                      <div className="text-[11px] text-indigo-300 font-medium">
                        {m.improvement}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-5 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-400">
                    <SearchCode className="w-4 h-4" />
                    <span>Key Findings</span>
                  </div>
                  <div className="space-y-2.5 text-xs">
                    {(clientReport.keyFindings || []).map((f: any, i: number) => (
                      <div key={i} className="space-y-0.5">
                        <div className="font-semibold text-slate-100">
                          {typeof f === 'string' ? f : f.title}
                        </div>
                        {f.detail && <div className="text-slate-400">{f.detail}</div>}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="p-5 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-400">
                    <ShieldCheck className="w-4 h-4" />
                    <span>Recommendations & Next Steps</span>
                  </div>
                  <div className="space-y-2.5 text-xs">
                    {(clientReport.recommendations || []).map((r: any, i: number) => (
                      <div key={i} className="space-y-0.5">
                        <div className="font-semibold text-slate-100">
                          {typeof r === 'string' ? r : r.action}
                        </div>
                        {r.expectedResult && (
                          <div className="text-slate-400">{r.expectedResult}</div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {Array.isArray(clientReport.nextSteps) && clientReport.nextSteps.length > 0 && (
                <div className="p-5 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-400">
                    <TrendingUp className="w-4 h-4" />
                    <span>Rollout Checklist</span>
                  </div>
                  <ul className="space-y-1.5 text-xs text-slate-300">
                    {clientReport.nextSteps.map((step: string, i: number) => (
                      <li key={i} className="flex items-center gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span>{step}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Generation Control Center */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-slate-100 flex items-center gap-2">
            <Flame className="w-4 h-4 text-amber-400" />
            <span>Website Specification & Build Form</span>
          </h2>
          <span className="text-xs text-slate-400">
            {targetProject
              ? `Output will update "${targetProject.name}"`
              : 'Creates a standalone project workspace'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-300">
              Brand / Project Name
            </label>
            <input
              type="text"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              placeholder="e.g. Client Brand Name"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 focus:border-indigo-500 text-slate-100 text-xs sm:text-sm focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-300">
              Client / Organization
            </label>
            <input
              type="text"
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              placeholder="e.g. Client Company"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 focus:border-indigo-500 text-slate-100 text-xs sm:text-sm focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-300">Target Industry</label>
            <select
              value={industry}
              onChange={(e) => setIndustry(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 focus:border-indigo-500 text-slate-100 text-xs sm:text-sm focus:outline-none"
            >
              {industryOptions.map((ind) => (
                <option key={ind} value={ind}>
                  {ind}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-300">Website Type</label>
            <select
              value={websiteType}
              onChange={(e) => setWebsiteType(e.target.value as WebsiteType)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 focus:border-indigo-500 text-slate-100 text-xs sm:text-sm focus:outline-none"
            >
              <option value="Landing page">Landing page</option>
              <option value="SaaS">SaaS Platform</option>
              <option value="Business website">Corporate Flagship</option>
              <option value="Agency">Agency</option>
              <option value="Portfolio">Portfolio</option>
              <option value="E-commerce">E-commerce Store</option>
            </select>
          </div>
        </div>

        <div className="space-y-2">
          <label className="block text-xs font-semibold text-slate-300">
            Visual Aesthetic & Design Language
          </label>
          <div className="flex flex-wrap gap-2">
            {styleOptions.map((opt) => (
              <button
                type="button"
                key={opt}
                onClick={() => setStyleTheme(opt)}
                className={`px-3.5 py-2 rounded-xl text-xs font-medium transition-colors ${
                  styleTheme === opt
                    ? 'bg-indigo-600 text-white border border-indigo-500'
                    : 'bg-slate-950 text-slate-400 hover:text-slate-200 border border-slate-800'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-300">
              Primary Conversion Goal
            </label>
            <input
              type="text"
              value={primaryGoal}
              onChange={(e) => setPrimaryGoal(e.target.value)}
              placeholder="e.g. Drive qualified client bookings"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 focus:border-indigo-500 text-slate-100 text-xs sm:text-sm focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-300">
              Main CTA Button Label
            </label>
            <input
              type="text"
              value={mainCTA}
              onChange={(e) => setMainCTA(e.target.value)}
              placeholder="e.g. Book Consultation"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 focus:border-indigo-500 text-slate-100 text-xs sm:text-sm focus:outline-none"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-slate-300">
            Prompt / Design Specification Brief
          </label>
          <textarea
            rows={3}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Describe sections, features, target audience, and conversion components..."
            className="w-full p-3.5 rounded-xl bg-slate-950 border border-slate-800 focus:border-indigo-500 text-slate-100 text-xs sm:text-sm focus:outline-none resize-none leading-relaxed"
          />
        </div>

        {isGenerating && (
          <div className="p-4 rounded-xl bg-slate-950 border border-indigo-500/30 space-y-2.5">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-amber-400 flex items-center gap-2">
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>
                  Step {generationStep + 1} of {generationStepsText.length}:{' '}
                  {generationStepsText[generationStep]}
                </span>
              </span>
              <span className="text-indigo-300 font-mono tabular-nums font-bold">
                {Math.round(((generationStep + 1) / generationStepsText.length) * 100)}%
              </span>
            </div>
            <div className="w-full bg-slate-900 h-1.5 rounded overflow-hidden">
              <div
                className="h-full bg-indigo-500 transition-all duration-300"
                style={{
                  width: `${((generationStep + 1) / generationStepsText.length) * 100}%`,
                }}
              />
            </div>
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-3 border-t border-slate-800">
          <div className="text-xs text-slate-400">
            Synthesizes HTML code, 3 design directions, and executive summary.
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {onSaveInputToDashboard && (
              <button
                type="button"
                disabled={!projectName.trim() && !prompt.trim()}
                onClick={() => {
                  const title = projectName.trim() || 'Website Brief Draft';
                  const notes = [
                    clientName && `Client: ${clientName}`,
                    `Type: ${websiteType} · Industry: ${industry} · Style: ${styleTheme}`,
                    primaryGoal && `Goal: ${primaryGoal}`,
                    mainCTA && `CTA: ${mainCTA}`,
                    prompt && `Brief:\n${prompt}`,
                  ]
                    .filter(Boolean)
                    .join('\n');
                  onSaveInputToDashboard(title, notes);
                  setSavedNotice('Saved brief to Dashboard!');
                  setTimeout(() => setSavedNotice(null), 2500);
                }}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 text-xs font-semibold border border-slate-700 flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
              >
                <Save className="w-4 h-4 text-emerald-400" />
                <span>{savedNotice || 'Save Inputs'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleGenerate}
              disabled={isGenerating || !projectName.trim()}
              className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-xs sm:text-sm font-bold transition-colors flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
            >
              {isGenerating ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin text-amber-300" />
                  <span>Generating...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-amber-300" />
                  <span>
                    {targetProject
                      ? `Generate Bundle for ${targetProject.name}`
                      : 'Generate Complete Website Bundle'}
                  </span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Preset Blueprints */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-300">
          <Layers className="w-4 h-4 text-indigo-400" />
          <span>Quick Starter Templates (1-Click Fill)</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {presetTemplates.map((t, idx) => (
            <div
              key={idx}
              className="p-5 rounded-2xl bg-slate-900 border border-slate-800 hover:border-slate-700 transition-colors space-y-3 flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-amber-400 uppercase">{t.badge}</span>
                  <span className="text-slate-500 font-medium">{t.style.split(' ')[0]}</span>
                </div>
                <h3 className="font-bold text-sm text-slate-100">{t.title}</h3>
                <p className="text-xs text-slate-400 leading-relaxed">{t.goal}</p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setProjectName(t.name);
                  setClientName(t.client);
                  setIndustry(t.industry);
                  setWebsiteType(t.type);
                  setStyleTheme(t.style);
                  setPrimaryGoal(t.goal);
                  setMainCTA(t.cta);
                  setPrompt(t.prompt);
                }}
                className="w-full py-2 rounded-xl bg-slate-950 hover:bg-slate-800 text-indigo-300 hover:text-white text-xs font-semibold border border-slate-800 transition-colors flex items-center justify-center gap-1.5"
              >
                <span>Load Template</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
