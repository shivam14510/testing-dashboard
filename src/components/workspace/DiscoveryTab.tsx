'use client';

import React, { useState } from 'react';
import {
  Sparkles,
  Target,
  Users,
  Compass,
  FileText,
  ShieldCheck,
  Zap,
  ArrowRight,
  CheckCircle2,
  RefreshCw,
  Edit3,
  Save
} from 'lucide-react';
import { Project, DiscoveryStrategy } from '../../types';
import { generateDiscoveryStrategy } from '../../services/aiService';

interface DiscoveryTabProps {
  project: Project;
  onUpdateProject: (updated: Project) => void;
  onNavigateToTab: (tabName: string) => void;
}

export const DiscoveryTab: React.FC<DiscoveryTabProps> = ({
  project,
  onUpdateProject,
  onNavigateToTab,
}) => {
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editedStrategy, setEditedStrategy] = useState<DiscoveryStrategy>(
    project.discovery || {
      businessSummary: '',
      targetAudience: { primary: '', painPoints: [], motivation: '' },
      userIntent: '',
      websiteObjective: '',
      conversionGoal: '',
      recommendedSitemap: [],
      contentHierarchy: [],
      ctaStrategy: { primaryCTA: '', secondaryCTA: '', placement: [] },
      trustStrategy: [],
      seoStrategy: { targetKeywords: [], intentType: '', contentPillars: [] },
      uxStrategy: [],
      performanceStrategy: [],
      designDirection: '',
    }
  );

  const handleRegenerate = async () => {
    setIsRegenerating(true);
    try {
      const newStrategy = await generateDiscoveryStrategy({
        name: project.name,
        clientName: project.clientName,
        url: project.url,
        industry: project.industry,
        websiteType: project.websiteType,
        primaryGoal: project.primaryGoal,
        targetAudience: project.targetAudience,
        mainCTA: project.mainCTA,
      });
      setEditedStrategy(newStrategy);
      onUpdateProject({
        ...project,
        discovery: newStrategy,
        stage: 'Strategy',
        updatedAt: new Date().toISOString(),
      });
    } finally {
      setIsRegenerating(false);
    }
  };

  const handleSave = () => {
    onUpdateProject({
      ...project,
      discovery: editedStrategy,
      updatedAt: new Date().toISOString(),
    });
    setIsEditing(false);
  };

  const discovery = project.discovery || editedStrategy;

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Top Action Bar */}
      <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-indigo-400 uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>AI Strategic Discovery Blueprint</span>
          </div>
          <h2 className="text-lg font-bold text-slate-100 mt-0.5">
            Website Business Strategy & Architecture
          </h2>
          <p className="text-xs text-slate-400">
            AI synthesized target audience, intent mapping, sitemap hierarchy, and conversion pathways.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {isEditing ? (
            <button
              onClick={handleSave}
              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save Changes</span>
            </button>
          ) : (
            <button
              onClick={() => setIsEditing(true)}
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 flex items-center gap-1.5 transition-colors"
            >
              <Edit3 className="w-3.5 h-3.5 text-slate-400" />
              <span>Edit Strategy</span>
            </button>
          )}

          <button
            onClick={handleRegenerate}
            disabled={isRegenerating}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 transition-colors shadow-lg shadow-indigo-600/20 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-amber-300 ${isRegenerating ? 'animate-spin' : ''}`} />
            <span>{isRegenerating ? 'Regenerating...' : 'Regenerate Strategy'}</span>
          </button>
        </div>
      </div>

      {/* Grid: Business Summary & Target Audience */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Business Summary & Core Objectives */}
        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
          <div className="flex items-center gap-2 text-xs font-bold text-indigo-400 uppercase tracking-wider">
            <Briefcase className="w-4 h-4" />
            <span>Executive Business Summary</span>
          </div>

          {isEditing ? (
            <textarea
              rows={4}
              value={editedStrategy.businessSummary}
              onChange={(e) => setEditedStrategy({ ...editedStrategy, businessSummary: e.target.value })}
              className="w-full p-3 rounded-xl bg-slate-950 border border-slate-700 text-slate-100 text-xs focus:outline-none"
            />
          ) : (
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed font-light">
              {discovery.businessSummary || 'Strategic business summary initialized.'}
            </p>
          )}

          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-800">
            <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800">
              <div className="text-[10px] text-slate-400 font-medium uppercase">Website Objective</div>
              <div className="text-xs font-semibold text-slate-200 mt-1">{discovery.websiteObjective}</div>
            </div>
            <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800">
              <div className="text-[10px] text-slate-400 font-medium uppercase">Conversion Goal</div>
              <div className="text-xs font-semibold text-amber-400 mt-1">{discovery.conversionGoal}</div>
            </div>
          </div>
        </div>

        {/* Target Audience & Intent */}
        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
          <div className="flex items-center gap-2 text-xs font-bold text-sky-400 uppercase tracking-wider">
            <Users className="w-4 h-4" />
            <span>Audience & Conversion Intent</span>
          </div>

          <div>
            <div className="text-[11px] font-bold text-slate-300">Primary Persona & Demographics</div>
            <p className="text-xs text-slate-300 mt-1 leading-relaxed">
              {discovery.targetAudience?.primary}
            </p>
          </div>

          <div>
            <div className="text-[11px] font-bold text-slate-300 mb-1.5">Identified Core Pain Points</div>
            <div className="space-y-1.5">
              {(discovery.targetAudience?.painPoints || []).map((pt, idx) => (
                <div key={idx} className="flex items-start gap-2 text-xs text-slate-300">
                  <span className="text-rose-400 text-xs shrink-0 font-bold">✕</span>
                  <span>{pt}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 text-xs text-slate-300">
            <span className="text-[10px] uppercase font-bold text-indigo-400 block mb-0.5">Primary Conversion Motivation</span>
            {discovery.targetAudience?.motivation}
          </div>
        </div>
      </div>

      {/* Recommended Sitemap & Content Hierarchy */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Sitemap */}
        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-400 uppercase tracking-wider">
              <Compass className="w-4 h-4" />
              <span>Recommended Sitemap Architecture</span>
            </div>
            <span className="text-[10px] text-slate-400 font-mono">
              {(discovery.recommendedSitemap || []).length} Pages
            </span>
          </div>

          <div className="space-y-2">
            {(discovery.recommendedSitemap || []).map((page, idx) => (
              <div
                key={idx}
                className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 flex items-center justify-between gap-3 text-xs"
              >
                <div>
                  <div className="font-semibold text-slate-200">{page.page}</div>
                  <div className="text-[11px] text-slate-400">{page.purpose}</div>
                </div>
                <span
                  className={`text-[10px] px-2 py-0.5 rounded-full font-semibold uppercase tracking-wider shrink-0 ${
                    page.priority === 'High'
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {page.priority} Priority
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Content Hierarchy */}
        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-400 uppercase tracking-wider">
              <FileText className="w-4 h-4" />
              <span>Landing Page Content Order</span>
            </div>
            <span className="text-[10px] text-slate-400 font-mono">Sequential Flow</span>
          </div>

          <div className="space-y-2">
            {(discovery.contentHierarchy || []).map((sec, idx) => (
              <div
                key={idx}
                className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 flex items-center gap-3 text-xs"
              >
                <div className="w-6 h-6 rounded-lg bg-emerald-500/20 text-emerald-400 font-bold text-xs flex items-center justify-center shrink-0">
                  {idx + 1}
                </div>
                <span className="text-slate-200 font-medium">{sec}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* CTA, Trust & SEO Strategies */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* CTA Strategy */}
        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2.5">
          <div className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5" />
            <span>CTA Placement Strategy</span>
          </div>
          <div className="text-xs text-slate-300">
            <div><strong>Primary:</strong> {discovery.ctaStrategy?.primaryCTA}</div>
            <div className="mt-1"><strong>Secondary:</strong> {discovery.ctaStrategy?.secondaryCTA}</div>
          </div>
          <div className="pt-2 border-t border-slate-800 text-[11px] text-slate-400">
            Placements: {(discovery.ctaStrategy?.placement || []).join(' • ')}
          </div>
        </div>

        {/* Trust Strategy */}
        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2.5">
          <div className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Trust & Proof Anchors</span>
          </div>
          <div className="space-y-1 text-xs text-slate-300">
            {(discovery.trustStrategy || []).map((t, idx) => (
              <div key={idx} className="flex items-center gap-1.5">
                <span className="text-emerald-400 text-xs">✓</span>
                <span>{t}</span>
              </div>
            ))}
          </div>
        </div>

        {/* SEO Strategy */}
        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2.5">
          <div className="text-xs font-bold uppercase tracking-wider text-indigo-400 flex items-center gap-1.5">
            <Target className="w-3.5 h-3.5" />
            <span>Target Organic Keywords</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(discovery.seoStrategy?.targetKeywords || []).map((kw, idx) => (
              <span key={idx} className="px-2 py-0.5 rounded-md bg-slate-950 text-indigo-300 border border-slate-800 text-[11px]">
                {kw}
              </span>
            ))}
          </div>
          <div className="text-[11px] text-slate-400 pt-1">
            Intent: {discovery.seoStrategy?.intentType}
          </div>
        </div>
      </div>

      {/* Next Step Banner */}
      <div className="p-4 rounded-2xl bg-gradient-to-r from-indigo-950/60 to-slate-900 border border-indigo-500/30 flex items-center justify-between">
        <div>
          <div className="text-xs font-bold text-indigo-300">Strategy Approved?</div>
          <div className="text-[11px] text-slate-400">Proceed to generate 3-5 visual design directions in Design Studio.</div>
        </div>
        <button
          onClick={() => onNavigateToTab('Design')}
          className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-lg shadow-indigo-600/20"
        >
          <span>Open Design Studio</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};

function Briefcase(props: any) {
  return <Target {...props} />;
}
