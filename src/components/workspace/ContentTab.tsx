'use client';

import React, { useState, useEffect } from 'react';
import {
  FileText,
  Sparkles,
  Save,
  CheckCircle2,
  ArrowRight,
  Code2,
} from 'lucide-react';
import { Project } from '../../types';
import { enhanceProjectCopy } from '../../services/aiService';

interface ContentTabProps {
  project: Project;
  onUpdateProject: (updated: Project) => void;
  onNavigateToTab: (tabName: string) => void;
}

function getDefaultCopy(project: Project) {
  return {
    headline:
      project.contentCopy?.headline ||
      `Experience the Pinnacle of ${project.industry || 'Digital'} Excellence.`,
    subheadline:
      project.contentCopy?.subheadline ||
      project.primaryGoal ||
      `Bespoke digital experiences, precision architecture, and measurable outcomes tailored for ${project.targetAudience || 'discerning clients'}.`,
    primaryCTA: project.contentCopy?.primaryCTA || project.mainCTA || 'Schedule Consultation',
    valueProps:
      project.contentCopy?.valueProps?.length === 3
        ? project.contentCopy.valueProps
        : [
            'Tailored Solutions: Personalized strategy built around your exact outcomes.',
            'Proven Track Record: Verified client satisfaction and measurable conversion growth.',
            'Rapid Execution: Dedicated priority onboarding and zero-downtime integration.',
          ],
  };
}

function syncCopyIntoHtml(
  html: string,
  copy: { headline: string; subheadline: string; primaryCTA: string },
  previousCTA?: string
): string {
  if (!html) return html;
  let next = html;
  // Replace first hero h1 text if simple inner text or keep existing inner markup replaced cleanly
  if (/<h1[^>]*>[\s\S]*?<\/h1>/i.test(next)) {
    next = next.replace(
      /(<h1[^>]*>)[\s\S]*?(<\/h1>)/i,
      `$1${copy.headline}$2`
    );
  }
  // Replace CTA text occurrences if exact previousCTA exists
  if (previousCTA && previousCTA.trim() && previousCTA !== copy.primaryCTA) {
    const escaped = previousCTA.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    next = next.replace(new RegExp(escaped, 'g'), copy.primaryCTA);
  }
  return next;
}

export const ContentTab: React.FC<ContentTabProps> = ({
  project,
  onUpdateProject,
  onNavigateToTab,
}) => {
  const initial = getDefaultCopy(project);
  const [headline, setHeadline] = useState(initial.headline);
  const [subheadline, setSubheadline] = useState(initial.subheadline);
  const [primaryCTA, setPrimaryCTA] = useState(initial.primaryCTA);
  const [valueProps, setValueProps] = useState<string[]>(initial.valueProps);
  const [saved, setSaved] = useState(false);
  const [isEnhancing, setIsEnhancing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    const next = getDefaultCopy(project);
    setHeadline(next.headline);
    setSubheadline(next.subheadline);
    setPrimaryCTA(next.primaryCTA);
    setValueProps(next.valueProps);
  }, [project.id]);

  const handleEnhanceWithAI = async () => {
    setIsEnhancing(true);
    setStatusMessage(null);
    try {
      const enhanced = await enhanceProjectCopy({
        projectName: project.name,
        industry: project.industry,
        targetAudience: project.targetAudience,
        headline,
        subheadline,
        primaryCTA,
        valueProps,
      });

      setHeadline(enhanced.headline);
      setSubheadline(enhanced.subheadline);
      setPrimaryCTA(enhanced.primaryCTA);
      setValueProps(enhanced.valueProps);

      const contentCopy = {
        headline: enhanced.headline,
        subheadline: enhanced.subheadline,
        primaryCTA: enhanced.primaryCTA,
        valueProps: enhanced.valueProps,
      };

      const mainHtml = project.codeFiles?.[0]?.content || '';
      const patchedHtml = syncCopyIntoHtml(mainHtml, contentCopy, project.mainCTA);
      const updatedCodeFiles =
        mainHtml && patchedHtml !== mainHtml && project.codeFiles
          ? project.codeFiles.map((f, idx) =>
              idx === 0 ? { ...f, content: patchedHtml } : f
            )
          : project.codeFiles;

      onUpdateProject({
        ...project,
        mainCTA: enhanced.primaryCTA,
        contentCopy,
        codeFiles: updatedCodeFiles,
        updatedAt: new Date().toISOString(),
      });

      setSaved(true);
      setStatusMessage('AI copy enhanced and synced to project workspace.');
      setTimeout(() => setSaved(false), 2500);
    } catch {
      setStatusMessage('Failed to enhance copy. Please try again.');
    } finally {
      setIsEnhancing(false);
    }
  };

  const handleSave = () => {
    const contentCopy = {
      headline: headline.trim(),
      subheadline: subheadline.trim(),
      primaryCTA: primaryCTA.trim(),
      valueProps: valueProps.map((v) => v.trim()),
    };

    const mainHtml = project.codeFiles?.[0]?.content || '';
    const patchedHtml = syncCopyIntoHtml(mainHtml, contentCopy, project.mainCTA);
    const htmlChanged = Boolean(mainHtml && patchedHtml !== mainHtml);
    const updatedCodeFiles =
      htmlChanged && project.codeFiles
        ? project.codeFiles.map((f, idx) =>
            idx === 0 ? { ...f, content: patchedHtml } : f
          )
        : project.codeFiles;

    const updatedVersions =
      htmlChanged && updatedCodeFiles
        ? [
            {
              id: `ver-${Date.now()}`,
              timestamp: new Date().toISOString(),
              author: 'Content Matrix',
              summary: `Updated hero headline & primary CTA ("${contentCopy.primaryCTA}")`,
              files: updatedCodeFiles,
            },
            ...(project.codeVersions || []),
          ]
        : project.codeVersions;

    onUpdateProject({
      ...project,
      mainCTA: contentCopy.primaryCTA || project.mainCTA,
      contentCopy,
      codeFiles: updatedCodeFiles,
      codeVersions: updatedVersions,
      updatedAt: new Date().toISOString(),
    });

    setSaved(true);
    setStatusMessage(
      htmlChanged
        ? 'Content saved and synced to index.html.'
        : 'Content matrix saved to project workspace.'
    );
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Top Action Bar */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xl">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-400 uppercase tracking-wider">
            <FileText className="w-3.5 h-3.5" />
            <span>Structured Content & Copywriting Matrix</span>
          </div>
          <h2 className="text-xl font-bold text-slate-100 mt-0.5">
            Conversion Copy & Value Propositions
          </h2>
          <p className="text-xs text-slate-400">
            Edit and enhance core messaging pillars with AI copywriting tuned for high-converting authority.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={handleEnhanceWithAI}
            disabled={isEnhancing}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white text-xs font-bold transition-all shadow-lg shadow-indigo-600/20 flex items-center gap-1.5 disabled:opacity-50"
          >
            <Sparkles className={`w-3.5 h-3.5 text-amber-300 ${isEnhancing ? 'animate-spin' : ''}`} />
            <span>{isEnhancing ? 'Enhancing Copy...' : 'AI Copy Polish'}</span>
          </button>

          <button
            onClick={handleSave}
            className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors flex items-center gap-1.5"
          >
            {saved ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
            <span>{saved ? 'Saved & Synced!' : 'Save & Sync Copy'}</span>
          </button>

          <button
            onClick={() => onNavigateToTab('Development')}
            className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 flex items-center gap-1.5 transition-colors"
          >
            <Code2 className="w-3.5 h-3.5 text-indigo-400" />
            <span>Preview in Dev Studio</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {statusMessage && (
        <div className="px-4 py-2.5 rounded-xl bg-emerald-950/40 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Inputs Form */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-5 text-xs">
        <div>
          <label className="block font-bold text-slate-300 mb-1.5 uppercase tracking-wider text-[11px]">
            Primary Hero Headline (H1)
          </label>
          <input
            type="text"
            value={headline}
            onChange={(e) => setHeadline(e.target.value)}
            className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-800 focus:border-indigo-500 text-slate-100 text-sm focus:outline-none font-medium"
          />
        </div>

        <div>
          <label className="block font-bold text-slate-300 mb-1.5 uppercase tracking-wider text-[11px]">
            Supporting Subheadline & Value Proposition
          </label>
          <textarea
            rows={3}
            value={subheadline}
            onChange={(e) => setSubheadline(e.target.value)}
            className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-800 focus:border-indigo-500 text-slate-100 text-xs focus:outline-none resize-none leading-relaxed"
          />
        </div>

        <div>
          <label className="block font-bold text-slate-300 mb-1.5 uppercase tracking-wider text-[11px]">
            Primary Action Button (CTA)
          </label>
          <input
            type="text"
            value={primaryCTA}
            onChange={(e) => setPrimaryCTA(e.target.value)}
            className="w-full max-w-sm px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 focus:border-indigo-500 text-slate-100 text-xs focus:outline-none font-semibold"
          />
        </div>

        <div>
          <label className="block font-bold text-slate-300 mb-2 uppercase tracking-wider text-[11px]">
            3 Core Value Proposition Bullets
          </label>
          <div className="space-y-2">
            {valueProps.map((vp, idx) => (
              <input
                key={idx}
                type="text"
                value={vp}
                onChange={(e) => {
                  const updated = [...valueProps];
                  updated[idx] = e.target.value;
                  setValueProps(updated);
                }}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 focus:border-indigo-500 text-slate-200 text-xs focus:outline-none"
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
