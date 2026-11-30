'use client';

import React from 'react';
import {
  Compass,
  ArrowRight,
  Layers,
  CheckCircle2,
  FileText,
  Zap,
  Target,
  ShieldCheck
} from 'lucide-react';
import { Project } from '../../types';

interface StrategyTabProps {
  project: Project;
  onNavigateToTab: (tabName: string) => void;
}

export const StrategyTab: React.FC<StrategyTabProps> = ({
  project,
  onNavigateToTab,
}) => {
  const discovery = project.discovery;

  const wireframeFlow = [
    {
      step: 1,
      name: 'Sticky Header & Brand Anchor',
      description: 'Clean logo lockup, high-contrast consultation CTA button, phone link.',
      conversionRole: 'Immediate credibility & frictionless phone/calendar access.',
    },
    {
      step: 2,
      name: 'High-Impact Hero with Value Hook',
      description: 'Bold benefit-first headline, 2-line clarity subhead, primary booking button, authority badges.',
      conversionRole: 'Sub-3-second value proposition clarity & bounce reduction.',
    },
    {
      step: 3,
      name: 'Social Proof & Client Badges Bar',
      description: 'Logos of recognized clients, media features, or patient/customer satisfaction ratings.',
      conversionRole: 'Establishes instant third-party validation and eliminates skepticism.',
    },
    {
      step: 4,
      name: '3-Pillar Solution / Service Grid',
      description: 'Card-based breakdowns of core offerings with benefits, outcomes, and clear feature bullets.',
      conversionRole: 'Directly maps user pain points to concrete solutions.',
    },
    {
      step: 5,
      name: 'Interactive Outcome / Pricing Matrix',
      description: 'Transparent packages with highlighted "Most Popular" high-ticket tier.',
      conversionRole: 'Accelerates purchase intent and anchors high perceived value.',
    },
    {
      step: 6,
      name: 'Authority Testimonials & Case Evidence',
      description: 'Verifiable client quotes with headshots, measurable metrics, and star ratings.',
      conversionRole: 'Risk reversal and emotional decision reinforcement.',
    },
    {
      step: 7,
      name: 'High-Intent FAQ & Objections Resolver',
      description: 'Addresses top 5 buyer objections with clear, concise answers.',
      conversionRole: 'Removes final hesitation barriers before checkout/booking.',
    },
    {
      step: 8,
      name: 'Final High-Contrast CTA Finale',
      description: 'Full-width high-contrast closing banner with direct calendar scheduling widget.',
      conversionRole: 'Catches bottom-of-page scrollers with urgent, benefit-driven CTA.',
    },
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Top Banner */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xl">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-400 uppercase tracking-wider">
            <Compass className="w-3.5 h-3.5" />
            <span>AI Architecture & Strategy Blueprint</span>
          </div>
          <h2 className="text-xl font-bold text-slate-100 mt-0.5">
            Conversion Flow & Section Wireframe Roadmap
          </h2>
          <p className="text-xs text-slate-400">
            Psychologically sequenced layout designed for high-intent visitors and maximum conversion velocity.
          </p>
        </div>

        <button
          onClick={() => onNavigateToTab('Design')}
          className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-all shadow-lg shadow-indigo-600/20 flex items-center gap-2"
        >
          <span>Open Design Studio</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Wireframe Flow Sequence */}
      <div className="space-y-3">
        {wireframeFlow.map((sec) => (
          <div
            key={sec.step}
            className="p-5 rounded-2xl bg-slate-900 border border-slate-800 hover:border-slate-700 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="flex items-start gap-3.5">
              <div className="w-8 h-8 rounded-xl bg-indigo-600/20 border border-indigo-500/30 text-indigo-300 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5 font-mono">
                0{sec.step}
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-100">{sec.name}</h3>
                <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">{sec.description}</p>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800/80 text-xs sm:max-w-xs text-emerald-400 shrink-0">
              <span className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">Conversion Role</span>
              {sec.conversionRole}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
