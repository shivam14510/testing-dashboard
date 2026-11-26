import React, { useState } from 'react';
import {
  FileText,
  Sparkles,
  Save,
  RefreshCw,
  Zap,
  CheckCircle2,
  ArrowRight
} from 'lucide-react';
import { Project } from '../../types';

interface ContentTabProps {
  project: Project;
  onUpdateProject: (updated: Project) => void;
  onNavigateToTab: (tabName: string) => void;
}

export const ContentTab: React.FC<ContentTabProps> = ({
  project,
  onUpdateProject,
  onNavigateToTab,
}) => {
  const [headline, setHeadline] = useState(
    `Experience the Pinnacle of ${project.industry} Excellence.`
  );
  const [subheadline, setSubheadline] = useState(
    `Bespoke digital experiences, clinical precision, and transformative outcomes tailored for discerning clients.`
  );
  const [primaryCTA, setPrimaryCTA] = useState(project.mainCTA || 'Schedule Consultation');
  const [valueProps, setValueProps] = useState([
    'Tailored Solutions: Personalized strategy built around your exact outcomes.',
    'Proven Track Record: 99.4% client satisfaction and verified measurable growth.',
    'Rapid Execution: Dedicated priority onboarding and zero-downtime integration.',
  ]);
  const [saved, setSaved] = useState(false);
  const [isEnhancing, setIsEnhancing] = useState(false);

  const handleEnhanceWithAI = () => {
    setIsEnhancing(true);
    setTimeout(() => {
      setHeadline(`Architecting the Future of High-Impact ${project.industry}.`);
      setSubheadline(
        `Precision-engineered solutions designed to elevate your brand authority and drive measurable high-ticket conversions.`
      );
      setValueProps([
        'Elite Architecture: Purpose-built for maximum reliability and conversion velocity.',
        'Data-Driven Results: Backed by continuous Core Web Vitals optimization and CRO.',
        'VIP Experience: White-glove implementation with ongoing strategic support.',
      ]);
      setIsEnhancing(false);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    }, 1000);
  };

  const handleSave = () => {
    setSaved(true);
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

        <div className="flex items-center gap-2.5">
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
            <Save className="w-3.5 h-3.5" />
            <span>{saved ? 'Saved!' : 'Save Content'}</span>
          </button>
        </div>
      </div>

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
