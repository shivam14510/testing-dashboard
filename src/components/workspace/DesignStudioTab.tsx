'use client';

import React, { useState } from 'react';
import {
  Sparkles,
  Palette,
  Type,
  Layout,
  Layers,
  CheckCircle2,
  RefreshCw,
  Zap,
  Code2,
  ArrowRight,
  Eye,
  Sliders,
  Maximize2
} from 'lucide-react';
import { Project, DesignDirection } from '../../types';
import {
  generateDesignDirections,
  generateWebsiteCode,
  askCodeAssistant,
} from '../../services/aiService';

interface DesignStudioTabProps {
  project: Project;
  onUpdateProject: (updated: Project) => void;
  onNavigateToTab: (tabName: string) => void;
}

export const DesignStudioTab: React.FC<DesignStudioTabProps> = ({
  project,
  onUpdateProject,
  onNavigateToTab,
}) => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [selectedDirectionId, setSelectedDirectionId] = useState<string>(
    project.selectedDesignId || project.designDirections?.[0]?.id || 'dir-1'
  );
  const [activeSectionType, setActiveSectionType] = useState('Hero');
  const [customSectionPrompt, setCustomSectionPrompt] = useState('');
  const [isGeneratingCode, setIsGeneratingCode] = useState(false);
  const [isGeneratingSection, setIsGeneratingSection] = useState(false);

  const directions = project.designDirections?.length ? project.designDirections : [];

  const handleRegenerateDirections = async () => {
    setIsGenerating(true);
    try {
      const newDirs = await generateDesignDirections(project);
      onUpdateProject({
        ...project,
        designDirections: newDirs,
        selectedDesignId: newDirs[0]?.id,
        updatedAt: new Date().toISOString(),
      });
      if (newDirs[0]) setSelectedDirectionId(newDirs[0].id);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSelectDirection = (dir: DesignDirection) => {
    setSelectedDirectionId(dir.id);
    onUpdateProject({
      ...project,
      selectedDesignId: dir.id,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleGenerateFullCode = async (dir: DesignDirection) => {
    setIsGeneratingCode(true);
    try {
      const generatedHtml = await generateWebsiteCode({
        project,
        style: dir.style,
        prompt: `Generate complete production HTML using ${dir.name} theme, ${dir.typography.headingFont} headings, and color palette ${dir.colorPalette.map((c) => `${c.role}: ${c.hex}`).join(', ')}.`,
      });

      const updatedFiles = [
        {
          name: 'index.html',
          path: '/index.html',
          language: 'html' as const,
          content: generatedHtml,
        },
        ...(project.codeFiles?.filter((f) => f.name !== 'index.html') || []),
      ];

      const newVersion = {
        id: `ver-${Date.now()}`,
        timestamp: new Date().toISOString(),
        author: `AI Design Studio (${dir.name})`,
        summary: `Synthesized full production code based on ${dir.name} visual design system`,
        files: updatedFiles,
      };

      onUpdateProject({
        ...project,
        codeFiles: updatedFiles,
        codeVersions: [newVersion, ...(project.codeVersions || [])],
        stage: 'Development',
        updatedAt: new Date().toISOString(),
      });

      onNavigateToTab('Development');
    } finally {
      setIsGeneratingCode(false);
    }
  };

  const handleGenerateSectionComponent = async (dir: DesignDirection) => {
    setIsGeneratingSection(true);
    try {
      const currentCode = project.codeFiles?.[0]?.content || '';
      const paletteSummary = dir.colorPalette.map((c) => `${c.role}: ${c.hex}`).join(', ');
      const instruction = `Update or insert the "${activeSectionType}" section in index.html using the "${dir.name}" (${dir.style}) design system with ${dir.typography.headingFont} / ${dir.typography.bodyFont} and palette (${paletteSummary}). ${
        customSectionPrompt.trim() ? `Specific instructions: ${customSectionPrompt.trim()}. ` : ''
      }Keep all other existing sections intact.`;

      const res = await askCodeAssistant({
        currentCode,
        instruction,
        project,
      });

      const nextHtml = res.modifiedHtml || currentCode;
      const updatedFiles = project.codeFiles?.length
        ? project.codeFiles.map((f, idx) => (idx === 0 ? { ...f, content: nextHtml } : f))
        : [{ name: 'index.html', path: '/index.html', language: 'html' as const, content: nextHtml }];

      const newVersion = {
        id: `ver-${Date.now()}`,
        timestamp: new Date().toISOString(),
        author: `AI Section Generator (${activeSectionType})`,
        summary: res.summary || `Updated ${activeSectionType} section using ${dir.name}`,
        files: updatedFiles,
      };

      onUpdateProject({
        ...project,
        codeFiles: updatedFiles,
        codeVersions: [newVersion, ...(project.codeVersions || [])],
        stage: 'Development',
        updatedAt: new Date().toISOString(),
      });

      setCustomSectionPrompt('');
      onNavigateToTab('Development');
    } finally {
      setIsGeneratingSection(false);
    }
  };

  const currentDir = directions.find((d) => d.id === selectedDirectionId) || directions[0];

  const sectionOptions = ['Navbar', 'Hero', 'Benefits', 'Features', 'Process', 'Testimonials', 'Pricing', 'FAQ', 'CTA', 'Footer'];

  return (
    <div className="space-y-8 animate-in fade-in duration-200">
      {/* Top Header */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xl">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-400 uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI Design Direction Studio</span>
          </div>
          <h2 className="text-xl font-bold text-slate-100 mt-0.5">
            Visual Systems, Palettes & Typography
          </h2>
          <p className="text-xs text-slate-400">
            Compare 3 distinct creative directions tailored to {project.industry} with calculated UX, CRO, and performance scores.
          </p>
        </div>

        <button
          onClick={handleRegenerateDirections}
          disabled={isGenerating}
          className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 flex items-center gap-2 transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-amber-400 ${isGenerating ? 'animate-spin' : ''}`} />
          <span>{isGenerating ? 'Generating 3 Directions...' : 'Regenerate Directions'}</span>
        </button>
      </div>

      {/* 3 Design Direction Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {directions.map((dir, dIdx) => {
          const isSelected = dir.id === selectedDirectionId;
          return (
            <div
              key={`${dir.id}-${dIdx}`}
              className={`p-6 rounded-2xl bg-slate-900 border transition-all flex flex-col justify-between space-y-5 cursor-pointer relative ${
                isSelected
                  ? 'border-indigo-500 shadow-xl shadow-indigo-600/10 ring-1 ring-indigo-500/50'
                  : 'border-slate-800 hover:border-slate-700'
              }`}
              onClick={() => handleSelectDirection(dir)}
            >
              {isSelected && (
                <div className="absolute -top-3 right-6 px-3 py-0.5 rounded-full bg-indigo-600 text-white text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 shadow">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>Selected Direction</span>
                </div>
              )}

              <div className="space-y-4">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
                    {dir.style}
                  </span>
                  <h3 className="text-lg font-bold text-slate-100 mt-2">{dir.name}</h3>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">{dir.description}</p>
                </div>

                {/* Color Palette Swatches */}
                <div>
                  <div className="text-[11px] font-bold text-slate-300 mb-1.5 flex items-center gap-1.5">
                    <Palette className="w-3.5 h-3.5 text-indigo-400" />
                    <span>Color Palette</span>
                  </div>
                  <div className="flex gap-2">
                    {dir.colorPalette.map((col, idx) => (
                      <div key={idx} className="group relative flex-1">
                        <div
                          className="h-9 rounded-lg border border-slate-700/80 shadow-sm"
                          style={{ backgroundColor: col.hex }}
                        ></div>
                        <div className="text-[10px] text-slate-400 font-mono text-center mt-1 truncate">
                          {col.hex}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Typography Pairings */}
                <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1 text-xs">
                  <div className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1.5">
                    <Type className="w-3.5 h-3.5 text-amber-400" />
                    <span>Typography Pair</span>
                  </div>
                  <div className="text-slate-200">
                    <strong>Display:</strong> {dir.typography.headingFont}
                  </div>
                  <div className="text-slate-200">
                    <strong>Body:</strong> {dir.typography.bodyFont}
                  </div>
                  <div className="text-[11px] text-slate-400 italic mt-0.5">
                    "{dir.typography.pairingNote}"
                  </div>
                </div>

                {/* Scores Matrix */}
                <div className="grid grid-cols-3 gap-2 text-center text-xs pt-1">
                  <div className="p-2 rounded-lg bg-slate-950/60 border border-slate-800">
                    <div className="text-[10px] text-slate-400">UX Score</div>
                    <div className="font-mono font-bold text-emerald-400">{dir.scores?.ux || 92}%</div>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-950/60 border border-slate-800">
                    <div className="text-[10px] text-slate-400">CRO Score</div>
                    <div className="font-mono font-bold text-amber-400">{dir.scores?.cro || 90}%</div>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-950/60 border border-slate-800">
                    <div className="text-[10px] text-slate-400">Speed Score</div>
                    <div className="font-mono font-bold text-sky-400">{dir.scores?.performance || 94}%</div>
                  </div>
                </div>
              </div>

              {/* Action Button */}
              <div className="pt-2">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleGenerateFullCode(dir);
                  }}
                  disabled={isGeneratingCode}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white text-xs font-bold transition-all shadow-md shadow-indigo-600/20 flex items-center justify-center gap-2"
                >
                  <Code2 className="w-4 h-4 text-amber-300" />
                  <span>{isGeneratingCode ? 'Synthesizing Code...' : 'Use & Generate Production Code'}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Selected Direction Deep-Dive & Section Generator */}
      {currentDir && (
        <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-indigo-400">
                Active Visual Specification
              </div>
              <h3 className="text-lg font-bold text-slate-100 mt-0.5">
                {currentDir.name} • Deep Dive
              </h3>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400">Hero Layout:</span>
              <span className="text-xs font-semibold text-slate-200 px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700">
                {currentDir.heroTreatment}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2">
              <div className="font-bold text-slate-200">CTA & Button Architecture</div>
              <p className="text-slate-400 leading-relaxed">{currentDir.ctaStyle}</p>
            </div>
            <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2">
              <div className="font-bold text-slate-200">Cards & Surface Treatment</div>
              <p className="text-slate-400 leading-relaxed">{currentDir.cardStyle}</p>
            </div>
          </div>

          {/* Section Generator Studio */}
          <div className="pt-4 border-t border-slate-800 space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-400 uppercase tracking-wider">
              <Sliders className="w-4 h-4" />
              <span>Modular Section Generator</span>
            </div>
            <p className="text-xs text-slate-400">
              Generate or refine individual sections without regenerating the entire website code.
            </p>

            <div className="flex flex-wrap gap-2">
              {sectionOptions.map((sec) => (
                <button
                  key={sec}
                  onClick={() => setActiveSectionType(sec)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                    activeSectionType === sec
                      ? 'bg-emerald-600 text-white shadow'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {sec}
                </button>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={customSectionPrompt}
                onChange={(e) => setCustomSectionPrompt(e.target.value)}
                placeholder={`Refine ${activeSectionType} (e.g. 'Make it more conversion-focused with 3-tier pricing', 'Use minimal editorial typography')...`}
                className="flex-1 px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 focus:border-indigo-500 text-slate-100 text-xs focus:outline-none"
              />
              <button
                onClick={() => handleGenerateSectionComponent(currentDir)}
                disabled={isGeneratingSection}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold transition-all flex items-center justify-center gap-2 shrink-0 shadow-lg shadow-emerald-600/20"
              >
                <Sparkles className={`w-3.5 h-3.5 text-amber-300 ${isGeneratingSection ? 'animate-spin' : ''}`} />
                <span>{isGeneratingSection ? `Updating ${activeSectionType}...` : `Generate ${activeSectionType} Component`}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
