'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  Settings,
  Building,
  Palette,
  Save,
  RotateCcw,
  Download,
  Upload,
  HardDrive,
  Check,
} from 'lucide-react';
import {
  AgencyBranding,
  Project,
  SavedLinkList,
  SavedQaReport,
  SavedWorkspaceEntry,
} from '../../types';

interface SettingsViewProps {
  agencyBranding: AgencyBranding;
  onUpdateBranding: (branding: AgencyBranding) => void;
  onResetData: () => void;
  projects?: Project[];
  savedEntries?: SavedWorkspaceEntry[];
  savedLinkLists?: SavedLinkList[];
  savedQaReports?: SavedQaReport[];
  onImportFullBackup?: (backup: {
    projects?: Project[];
    agencyBranding?: AgencyBranding;
    savedEntries?: SavedWorkspaceEntry[];
    savedLinkLists?: SavedLinkList[];
    savedQaReports?: SavedQaReport[];
  }) => void;
  onPurgeDeliveredProjects?: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  agencyBranding,
  onUpdateBranding,
  onResetData,
  projects = [],
  savedEntries = [],
  savedLinkLists = [],
  savedQaReports = [],
  onImportFullBackup,
  onPurgeDeliveredProjects,
}) => {
  const [form, setForm] = useState<AgencyBranding>(agencyBranding);
  const [saved, setSaved] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [backupNotice, setBackupNotice] = useState<string | null>(null);
  const importRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setForm(agencyBranding);
  }, [agencyBranding]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateBranding(form);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleExportFullBackup = () => {
    const backup = {
      version: 1,
      exportedAt: new Date().toISOString(),
      agencyBranding: form,
      projects,
      savedEntries,
      savedLinkLists,
      savedQaReports,
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `studio-full-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupNotice('Full workspace backup JSON downloaded.');
    setTimeout(() => setBackupNotice(null), 3000);
  };

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        onImportFullBackup?.({
          projects: Array.isArray(parsed.projects) ? parsed.projects : undefined,
          agencyBranding: parsed.agencyBranding || undefined,
          savedEntries: Array.isArray(parsed.savedEntries) ? parsed.savedEntries : undefined,
          savedLinkLists: Array.isArray(parsed.savedLinkLists) ? parsed.savedLinkLists : undefined,
          savedQaReports: Array.isArray(parsed.savedQaReports) ? parsed.savedQaReports : undefined,
        });
        setBackupNotice('Workspace backup restored successfully.');
        setTimeout(() => setBackupNotice(null), 3000);
      } catch {
        setBackupNotice('Invalid backup JSON file.');
        setTimeout(() => setBackupNotice(null), 3000);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const approxStorageKb = Math.round(
    (JSON.stringify(projects).length +
      JSON.stringify(savedEntries).length +
      JSON.stringify(savedLinkLists).length +
      JSON.stringify(savedQaReports).length) /
      1024
  );

  const deliveredCount = projects.filter((p) => p.stage === 'Delivered').length;

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto space-y-6">
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800">
        <div className="flex items-center gap-2 text-xs font-semibold text-amber-400 uppercase tracking-wider">
          <Settings className="w-4 h-4" />
          <span>Workspace Preferences & Branding</span>
        </div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-100 mt-1">
          Agency & Report Configuration
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Save your agency identity, report branding, and manage full workspace backups across all projects.
        </p>
      </div>

      {/* Workspace Storage & Backup Panel */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2 font-bold uppercase tracking-wider text-sky-400">
            <HardDrive className="w-4 h-4" />
            <span>Workspace Data & Backups</span>
          </div>
          {backupNotice && (
            <span className="text-emerald-400 font-semibold flex items-center gap-1">
              <Check className="w-3.5 h-3.5" />
              <span>{backupNotice}</span>
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono tabular-nums">
          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
            <div className="text-[10px] font-sans text-slate-400">Projects</div>
            <div className="text-lg font-bold text-slate-100 mt-0.5">{projects.length}</div>
          </div>
          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
            <div className="text-[10px] font-sans text-slate-400">Saved Records</div>
            <div className="text-lg font-bold text-slate-100 mt-0.5">{savedEntries.length}</div>
          </div>
          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
            <div className="text-[10px] font-sans text-slate-400">QA Reports</div>
            <div className="text-lg font-bold text-slate-100 mt-0.5">{savedQaReports.length}</div>
          </div>
          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
            <div className="text-[10px] font-sans text-slate-400">Local Storage</div>
            <div className="text-lg font-bold text-indigo-300 mt-0.5">{approxStorageKb} KB</div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={handleExportFullBackup}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold border border-slate-700 flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5 text-emerald-400" />
            <span>Export Full Backup (JSON)</span>
          </button>

          <input
            ref={importRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportBackup}
            className="hidden"
          />
          {onImportFullBackup && (
            <button
              type="button"
              onClick={() => importRef.current?.click()}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold border border-slate-700 flex items-center gap-1.5"
            >
              <Upload className="w-3.5 h-3.5 text-sky-400" />
              <span>Restore Backup (JSON)</span>
            </button>
          )}

          {deliveredCount > 0 && onPurgeDeliveredProjects && (
            <button
              type="button"
              onClick={onPurgeDeliveredProjects}
              className="px-4 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 font-semibold border border-amber-500/30"
            >
              Remove Delivered Projects ({deliveredCount})
            </button>
          )}
        </div>
      </div>

      {/* Branding Form */}
      <form
        onSubmit={handleSave}
        className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-6 text-xs"
      >
        <div className="space-y-4">
          <div className="text-xs font-bold uppercase tracking-wider text-indigo-400 flex items-center gap-2 border-b border-slate-800 pb-2">
            <Building className="w-4 h-4" />
            <span>Agency Identity</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-slate-300 mb-1">Agency / Studio Name</label>
              <input
                type="text"
                value={form.agencyName}
                onChange={(e) => setForm({ ...form, agencyName: e.target.value })}
                placeholder="Your Studio Name"
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 focus:border-indigo-500 text-slate-100 text-xs focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-300 mb-1">Tagline / Mission</label>
              <input
                type="text"
                value={form.tagline || ''}
                onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                placeholder="Optional studio tagline"
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 focus:border-indigo-500 text-slate-100 text-xs focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-slate-300 mb-1">Contact Email</label>
              <input
                type="email"
                value={form.contactEmail}
                onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
                placeholder="you@yourdomain.com"
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 focus:border-indigo-500 text-slate-100 text-xs focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-300 mb-1">Agency Website</label>
              <input
                type="url"
                value={form.website}
                onChange={(e) => setForm({ ...form, website: e.target.value })}
                placeholder="https://yourdomain.com"
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 focus:border-indigo-500 text-slate-100 text-xs focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-300 mb-1">Report Footer Disclaimer</label>
            <input
              type="text"
              value={form.footerDisclaimer || ''}
              onChange={(e) => setForm({ ...form, footerDisclaimer: e.target.value })}
              placeholder="Optional footer text for client PDFs & reports"
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 focus:border-indigo-500 text-slate-100 text-xs focus:outline-none"
            />
          </div>
        </div>

        <div className="space-y-4 pt-4 border-t border-slate-800">
          <div className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-2 border-b border-slate-800 pb-2">
            <Palette className="w-4 h-4" />
            <span>Brand Colors</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-slate-300 mb-1">Primary Color (Hex)</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={form.primaryColor || '#4F46E5'}
                  onChange={(e) => setForm({ ...form, primaryColor: e.target.value })}
                  className="w-8 h-8 rounded-lg bg-transparent border-0 cursor-pointer"
                />
                <input
                  type="text"
                  value={form.primaryColor || '#4F46E5'}
                  onChange={(e) => setForm({ ...form, primaryColor: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 font-mono text-slate-100 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-300 mb-1">Accent Color (Hex)</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={form.accentColor}
                  onChange={(e) => setForm({ ...form, accentColor: e.target.value })}
                  className="w-8 h-8 rounded-lg bg-transparent border-0 cursor-pointer"
                />
                <input
                  type="text"
                  value={form.accentColor}
                  onChange={(e) => setForm({ ...form, accentColor: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 font-mono text-slate-100 text-xs"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
          {!confirmClear ? (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="px-3.5 py-2 rounded-xl bg-slate-950 hover:bg-rose-950/40 text-rose-300 border border-slate-800 hover:border-rose-500/40 text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Clear All Workspace Data</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onResetData();
                  setConfirmClear(false);
                }}
                className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold"
              >
                Confirm Clear Everything
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="px-3 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold"
              >
                Cancel
              </button>
            </div>
          )}

          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saved ? 'Saved Settings!' : 'Save Agency Settings'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
