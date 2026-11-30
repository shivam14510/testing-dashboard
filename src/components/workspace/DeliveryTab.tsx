'use client';

import React, { useState } from 'react';
import {
  Send,
  Download,
  FolderArchive,
  CheckCircle2,
  FileCode,
  Globe,
  Terminal,
  ArrowRight,
  Sparkles,
  ExternalLink,
  ShieldCheck,
  Zap,
  Trash2,
  AlertTriangle,
  ShieldAlert
} from 'lucide-react';
import { Project } from '../../types';
import { buildExportBundleFiles, createZipBlob } from '../../utils/zipBuilder';

interface DeliveryTabProps {
  project: Project;
  onUpdateProject: (updated: Project) => void;
  onNavigateToTab: (tabName: string) => void;
  onDeleteProject?: (projectId: string) => void;
}

export const DeliveryTab: React.FC<DeliveryTabProps> = ({
  project,
  onUpdateProject,
  onNavigateToTab,
  onDeleteProject,
}) => {
  const [isZipping, setIsZipping] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState<string | null>(null);
  const [selectedFormat, setSelectedFormat] = useState<'standalone' | 'react' | 'vite'>('standalone');
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  const handleDownloadZip = () => {
    setIsZipping(true);
    try {
      const bundle = buildExportBundleFiles(project, selectedFormat);
      const zipBlob = createZipBlob(bundle.files);
      const url = URL.createObjectURL(zipBlob);
      const element = document.createElement('a');
      element.href = url;
      element.download = bundle.filename;
      document.body.appendChild(element);
      element.click();
      document.body.removeChild(element);
      URL.revokeObjectURL(url);

      setDownloadSuccess(`${bundle.filename} (${bundle.files.length} files packaged)`);
      setTimeout(() => setDownloadSuccess(null), 5000);
    } finally {
      setIsZipping(false);
    }
  };

  const handleMarkDelivered = () => {
    onUpdateProject({
      ...project,
      stage: 'Delivered',
      updatedAt: new Date().toISOString(),
    });
  };

  const isDelivered = project.stage === 'Delivered';

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Top Banner */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xl">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-400 uppercase tracking-wider">
            <Send className="w-3.5 h-3.5" />
            <span>Final Handover & Delivery Center</span>
          </div>
          <h2 className="text-xl font-bold text-slate-100 mt-0.5">
            Production Export & Deployment Hub
          </h2>
          <p className="text-xs text-slate-400">
            Generate clean, self-contained, high-performance website packages ready for instant production hosting.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {!isDelivered ? (
            <button
              onClick={handleMarkDelivered}
              className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all shadow-lg shadow-emerald-600/20 flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Mark Project as Delivered</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <span className="px-3.5 py-2 rounded-xl bg-emerald-950/80 text-emerald-300 border border-emerald-500/40 text-xs font-bold flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Officially Delivered</span>
              </span>

              {onDeleteProject && (
                <button
                  onClick={() => setIsDeleteModalOpen(true)}
                  className="px-3.5 py-2 rounded-xl bg-red-600/20 hover:bg-red-600/30 text-red-300 border border-red-500/30 text-xs font-bold transition-all flex items-center gap-1.5"
                  title="Delete delivered project to reduce platform load"
                >
                  <Trash2 className="w-3.5 h-3.5 text-red-400" />
                  <span>Delete Delivered Project</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Post-Delivery Platform Optimization Card (Shown when Delivered) */}
      {isDelivered && (
        <div className="p-5 rounded-2xl bg-gradient-to-r from-slate-900 via-emerald-950/20 to-slate-900 border border-emerald-500/30 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-400">
              <CheckCircle2 className="w-4 h-4" />
              <span>Client Handover Completed • Platform Resource Optimization</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed max-w-2xl">
              This project is finished. You can export your final source bundle and then permanently delete this project to eliminate background memory footprint, free platform storage, and keep your workspace focused only on active projects.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              onClick={handleDownloadZip}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-colors border border-slate-700"
            >
              <Download className="w-3.5 h-3.5 text-indigo-400" />
              <span>Download Backup</span>
            </button>

            {onDeleteProject && (
              <button
                onClick={() => setIsDeleteModalOpen(true)}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold transition-all shadow-md shadow-red-600/20 flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Project & Free Load</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Export Bundle Selector & Download Card */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-6">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div>
            <h3 className="text-sm font-bold text-slate-100">Select Export Format</h3>
            <p className="text-xs text-slate-400">Choose how source code will be bundled and extracted.</p>
          </div>
          <span className="text-xs font-mono text-emerald-400">100% Validated Syntax</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <button
            onClick={() => setSelectedFormat('standalone')}
            className={`p-4 rounded-xl border text-left transition-all ${
              selectedFormat === 'standalone'
                ? 'bg-indigo-600/20 border-indigo-500 text-indigo-200 shadow-md'
                : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700'
            }`}
          >
            <div className="flex items-center gap-2 font-bold text-xs">
              <FileCode className="w-4 h-4 text-amber-400" />
              <span>Standalone HTML + Tailwind</span>
            </div>
            <p className="text-[11px] mt-1 text-slate-300">
              Zero dependencies, zero build step. Double-click or upload to any hosting provider.
            </p>
          </button>

          <button
            onClick={() => setSelectedFormat('react')}
            className={`p-4 rounded-xl border text-left transition-all ${
              selectedFormat === 'react'
                ? 'bg-indigo-600/20 border-indigo-500 text-indigo-200 shadow-md'
                : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700'
            }`}
          >
            <div className="flex items-center gap-2 font-bold text-xs">
              <Zap className="w-4 h-4 text-sky-400" />
              <span>React / Next.js Component</span>
            </div>
            <p className="text-[11px] mt-1 text-slate-300">
              Clean modular JSX components with typed props ready for modern web apps.
            </p>
          </button>

          <button
            onClick={() => setSelectedFormat('vite')}
            className={`p-4 rounded-xl border text-left transition-all ${
              selectedFormat === 'vite'
                ? 'bg-indigo-600/20 border-indigo-500 text-indigo-200 shadow-md'
                : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700'
            }`}
          >
            <div className="flex items-center gap-2 font-bold text-xs">
              <FolderArchive className="w-4 h-4 text-emerald-400" />
              <span>Full Vite + Tailwind Project</span>
            </div>
            <p className="text-[11px] mt-1 text-slate-300">
              Includes package.json, vite.config, PostCSS setup, and asset directories.
            </p>
          </button>
        </div>

        {/* Download Button */}
        <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="text-xs text-slate-400">
            Package contains: HTML, CSS, Font declarations, Schema.org SEO, Favicon assets.
          </div>

          <button
            onClick={handleDownloadZip}
            disabled={isZipping}
            className="px-6 py-3 rounded-xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-indigo-600 hover:from-indigo-500 hover:to-indigo-400 text-white text-xs font-bold transition-all shadow-xl shadow-indigo-600/25 flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <Download className="w-4 h-4 text-amber-300" />
            <span>{isZipping ? 'Generating Package...' : 'Download Production ZIP Bundle'}</span>
          </button>
        </div>

        {downloadSuccess && (
          <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4" />
            <span>Generated &amp; downloaded ZIP bundle: <strong className="font-mono">{downloadSuccess}</strong></span>
          </div>
        )}
      </div>

      {/* Deployment Targets & Quick Guides */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-200">
            <Globe className="w-4 h-4 text-sky-400" />
            <span>Vercel / Netlify</span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Drag and drop the downloaded bundle folder onto Vercel dashboard for instant global CDN deployment with HTTPS.
          </p>
          <div className="p-2.5 rounded-lg bg-slate-950 font-mono text-[11px] text-slate-300 border border-slate-800">
            npx vercel --prod
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-200">
            <Terminal className="w-4 h-4 text-amber-400" />
            <span>Cloudflare Pages</span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Connect Git repository or use Direct Upload to publish on Cloudflare edge network with sub-50ms latency.
          </p>
          <div className="p-2.5 rounded-lg bg-slate-950 font-mono text-[11px] text-slate-300 border border-slate-800">
            npx wrangler pages deploy ./dist
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-200">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>24/7 Monitoring Handover</span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Activate automated 24/7 uptime and Core Web Vitals regression monitoring in the Monitoring tab.
          </p>
          <button
            onClick={() => onNavigateToTab('Monitoring')}
            className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 flex items-center gap-1 mt-1"
          >
            <span>Open Production Monitoring</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Delete Delivered Project Modal */}
      {isDeleteModalOpen && onDeleteProject && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-5 shadow-2xl animate-in zoom-in-95">
            <div className="flex items-start gap-3">
              <div className="p-3 rounded-xl bg-red-500/10 text-red-400 border border-red-500/20 shrink-0">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-100">
                  Delete Delivered Project?
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  You are about to delete <strong className="text-slate-200">{project.name}</strong> ({project.clientName}).
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-300 space-y-2">
              <div className="flex items-center gap-2 text-amber-400 font-semibold">
                <AlertTriangle className="w-4 h-4" />
                <span>Platform Load & Memory Optimization:</span>
              </div>
              <p className="text-slate-400 leading-relaxed">
                Deleting this delivered project permanently frees up HTML/CSS code files, audits, and version logs from platform storage, immediately reducing browser memory consumption.
              </p>
              <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between">
                <span className="text-slate-400 text-[11px]">Save backup copy before deleting:</span>
                <button
                  onClick={handleDownloadZip}
                  className="text-indigo-400 hover:text-indigo-300 text-[11px] font-semibold flex items-center gap-1"
                >
                  <Download className="w-3 h-3" />
                  <span>Download HTML</span>
                </button>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setIsDeleteModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  setIsDeleteModalOpen(false);
                  onDeleteProject(project.id);
                }}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold transition-all shadow-lg shadow-red-600/30 flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Yes, Delete & Free Platform Load</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
