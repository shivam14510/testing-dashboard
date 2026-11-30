'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  MessageSquare,
  Monitor,
  Smartphone,
  Send,
  ShieldCheck,
  Sparkles,
  FileText,
} from 'lucide-react';
import { Project, ClientFeedback, AgencyBranding } from '../../../types';
import {
  loadProjectsClean,
  saveProjects,
  loadBrandingClean,
  defaultAgencyBranding,
} from '../../../utils/workspaceStorage';

export default function ClientReviewPortalPage() {
  const params = useParams<{ id: string }>();
  const projectId = params?.id;

  const [isLoaded, setIsLoaded] = useState(false);
  const [project, setProject] = useState<Project | null>(null);
  const [branding, setBranding] = useState<AgencyBranding>(defaultAgencyBranding);
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [reviewerName, setReviewerName] = useState('');
  const [commentSection, setCommentSection] = useState('Hero Section');
  const [commentText, setCommentText] = useState('');
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  useEffect(() => {
    const allProjects = loadProjectsClean();
    const matched = allProjects.find((p) => p.id === projectId) || null;
    setProject(matched);
    setBranding(loadBrandingClean());
    if (matched?.clientName) {
      setReviewerName(matched.clientName);
    }
    setIsLoaded(true);
  }, [projectId]);

  const persistProjectUpdate = (updated: Project, notice: string) => {
    const allProjects = loadProjectsClean();
    const nextList = allProjects.map((p) => (p.id === updated.id ? updated : p));
    saveProjects(nextList);
    setProject(updated);
    setSaveNotice(notice);
    setTimeout(() => setSaveNotice(null), 3000);
  };

  const handleSetApproval = (
    status: 'Pending' | 'Approved' | 'Approved with Revisions' | 'Changes Requested'
  ) => {
    if (!project) return;
    persistProjectUpdate(
      {
        ...project,
        approvalStatus: status,
        stage: status === 'Approved' ? 'Delivered' : 'Client Review',
        updatedAt: new Date().toISOString(),
      },
      `Approval status updated to "${status}".`
    );
  };

  const handlePostFeedback = (e: React.FormEvent) => {
    e.preventDefault();
    if (!project || !commentText.trim()) return;

    const entry: ClientFeedback = {
      id: `fb-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      clientName: reviewerName.trim() || project.clientName || 'Client Reviewer',
      comment: commentText.trim(),
      timestamp: new Date().toLocaleString([], {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
      resolved: false,
      section: commentSection,
    };

    const updatedFeedback = [entry, ...(project.clientFeedback || [])];
    persistProjectUpdate(
      {
        ...project,
        clientFeedback: updatedFeedback,
        updatedAt: new Date().toISOString(),
      },
      'Feedback submitted to the studio team.'
    );
    setCommentText('');
  };

  const handleToggleResolve = (fbId: string) => {
    if (!project) return;
    const updatedFeedback = (project.clientFeedback || []).map((f) =>
      f.id === fbId ? { ...f, resolved: !f.resolved } : f
    );
    persistProjectUpdate(
      {
        ...project,
        clientFeedback: updatedFeedback,
        updatedAt: new Date().toISOString(),
      },
      'Feedback status updated.'
    );
  };

  if (!isLoaded) {
    return (
      <div className="min-h-screen bg-[#070A11] text-slate-100 flex items-center justify-center text-sm">
        Loading Client Review Portal...
      </div>
    );
  }

  if (!project) {
    return (
      <div className="min-h-screen bg-[#070A11] text-slate-100 flex items-center justify-center p-6">
        <div className="max-w-md w-full p-8 rounded-2xl bg-slate-900 border border-slate-800 text-center space-y-4 shadow-2xl">
          <AlertCircle className="w-10 h-10 text-amber-400 mx-auto" />
          <h1 className="text-lg font-bold text-slate-100">Project Review Not Found</h1>
          <p className="text-xs text-slate-400 leading-relaxed">
            This client review portal link could not locate a matching project in local workspace storage.
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to Studio Workspace</span>
          </Link>
        </div>
      </div>
    );
  }

  const mainHtml =
    project.codeFiles?.find((f) => f.name === 'index.html')?.content ||
    project.codeFiles?.[0]?.content ||
    '';

  const feedbackList = project.clientFeedback || [];

  return (
    <div className="min-h-screen bg-[#070A11] text-slate-100 flex flex-col">
      {/* Top Portal Bar */}
      <header className="sticky top-0 z-40 bg-slate-950/90 backdrop-blur-md border-b border-slate-800 px-6 py-4">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs text-slate-300 flex items-center gap-1.5 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Studio</span>
            </Link>
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
                {branding.agencyName} • Client Review Portal
              </div>
              <h1 className="text-lg font-bold text-slate-100">
                {project.name} — {project.clientName}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className={`text-xs font-bold font-mono px-3 py-1.5 rounded-full uppercase tracking-wider ${
                project.approvalStatus === 'Approved'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                  : project.approvalStatus === 'Approved with Revisions'
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                  : project.approvalStatus === 'Changes Requested'
                  ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                  : 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
              }`}
            >
              Status: {project.approvalStatus || 'Pending Review'}
            </span>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto p-6 space-y-6">
        {saveNotice && (
          <div className="px-4 py-3 rounded-xl bg-emerald-950/50 border border-emerald-500/40 text-emerald-300 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{saveNotice}</span>
          </div>
        )}

        {/* Executive Overview & Sign-off */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-400">
              <FileText className="w-4 h-4" />
              <span>Project Summary & Objectives</span>
            </div>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              {project.clientReport?.executiveSummary ||
                project.discovery?.businessSummary ||
                project.primaryGoal ||
                `Interactive staging deliverable prepared for ${project.clientName}.`}
            </p>
            <div className="flex flex-wrap gap-3 pt-2 text-xs font-mono">
              <span className="px-3 py-1 rounded-lg bg-slate-950 border border-slate-800 text-slate-300">
                URL: {project.url}
              </span>
              {project.audit && (
                <span className="px-3 py-1 rounded-lg bg-slate-950 border border-slate-800 text-emerald-400">
                  Audit Health: {project.audit.overallHealth}/100
                </span>
              )}
              <span className="px-3 py-1 rounded-lg bg-slate-950 border border-slate-800 text-amber-400">
                Stage: {project.stage}
              </span>
            </div>
          </div>

          <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-400">
              <ShieldCheck className="w-4 h-4" />
              <span>Client Approval Decision</span>
            </div>
            <div className="grid grid-cols-1 gap-2">
              <button
                type="button"
                onClick={() => handleSetApproval('Approved')}
                className={`px-4 py-2.5 rounded-xl text-xs font-bold text-left flex items-center justify-between transition-all ${
                  project.approvalStatus === 'Approved'
                    ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/20'
                    : 'bg-slate-950 hover:bg-emerald-950/40 text-emerald-300 border border-emerald-500/30'
                }`}
              >
                <span>Approve for Launch</span>
                <CheckCircle2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => handleSetApproval('Approved with Revisions')}
                className={`px-4 py-2.5 rounded-xl text-xs font-bold text-left flex items-center justify-between transition-all ${
                  project.approvalStatus === 'Approved with Revisions'
                    ? 'bg-amber-600 text-white'
                    : 'bg-slate-950 hover:bg-amber-950/30 text-amber-300 border border-amber-500/30'
                }`}
              >
                <span>Approved with Minor Revisions</span>
                <Sparkles className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => handleSetApproval('Changes Requested')}
                className={`px-4 py-2.5 rounded-xl text-xs font-bold text-left flex items-center justify-between transition-all ${
                  project.approvalStatus === 'Changes Requested'
                    ? 'bg-rose-600 text-white'
                    : 'bg-slate-950 hover:bg-rose-950/30 text-rose-300 border border-rose-500/30'
                }`}
              >
                <span>Request Changes</span>
                <AlertCircle className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Interactive Live Preview + Feedback Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Staging Preview (2 cols) */}
          <div className="lg:col-span-2 rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden flex flex-col">
            <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-200">
                Live Interactive Staging Preview
              </div>
              <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-lg border border-slate-800">
                <button
                  type="button"
                  onClick={() => setPreviewDevice('desktop')}
                  className={`px-2.5 py-1 rounded text-xs flex items-center gap-1 ${
                    previewDevice === 'desktop'
                      ? 'bg-indigo-600 text-white font-semibold'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Monitor className="w-3.5 h-3.5" />
                  <span>Desktop</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewDevice('mobile')}
                  className={`px-2.5 py-1 rounded text-xs flex items-center gap-1 ${
                    previewDevice === 'mobile'
                      ? 'bg-indigo-600 text-white font-semibold'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Mobile</span>
                </button>
              </div>
            </div>

            <div className="p-4 bg-slate-950 flex justify-center min-h-[540px]">
              {mainHtml ? (
                <iframe
                  title={`${project.name} Staging Preview`}
                  srcDoc={mainHtml}
                  className={`bg-white rounded-xl border border-slate-800 transition-all duration-300 h-[560px] ${
                    previewDevice === 'mobile' ? 'w-[375px]' : 'w-full'
                  }`}
                  sandbox="allow-scripts"
                />
              ) : (
                <div className="flex items-center justify-center text-xs text-slate-400 p-8 text-center">
                  No production HTML generated for this project yet. Open Dev Studio to generate or paste HTML.
                </div>
              )}
            </div>
          </div>

          {/* Client Feedback Thread (1 col) */}
          <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-5 flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-200">
                <MessageSquare className="w-4 h-4 text-amber-400" />
                <span>Review Comments ({feedbackList.length})</span>
              </div>
              <span className="text-[11px] text-slate-400">
                {feedbackList.filter((f) => f.resolved).length} resolved
              </span>
            </div>

            <form onSubmit={handlePostFeedback} className="space-y-3 text-xs">
              <input
                type="text"
                value={reviewerName}
                onChange={(e) => setReviewerName(e.target.value)}
                placeholder="Your name"
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 focus:border-indigo-500 focus:outline-none"
              />
              <select
                value={commentSection}
                onChange={(e) => setCommentSection(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 focus:border-indigo-500 focus:outline-none"
              >
                {['Hero Section', 'Value Proposition', 'Services Grid', 'Pricing Table', 'Testimonials', 'Booking Form', 'Footer'].map((sec) => (
                  <option key={sec} value={sec}>
                    {sec}
                  </option>
                ))}
              </select>
              <textarea
                rows={3}
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Write a review comment or revision note..."
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 focus:border-indigo-500 focus:outline-none resize-none"
              />
              <button
                type="submit"
                disabled={!commentText.trim()}
                className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Submit Review Note</span>
              </button>
            </form>

            <div className="flex-1 space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
              {feedbackList.length === 0 ? (
                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-400 text-center">
                  No comments yet. Add a note above.
                </div>
              ) : (
                feedbackList.map((item, idx) => (
                  <div
                    key={`${item.id}-${idx}`}
                    className={`p-3.5 rounded-xl bg-slate-950 border text-xs space-y-1.5 ${
                      item.resolved ? 'border-emerald-500/30 opacity-75' : 'border-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-200 truncate">
                        {item.clientName || 'Reviewer'}
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-slate-900 text-indigo-300 font-mono shrink-0">
                        {item.section || 'General'}
                      </span>
                    </div>
                    <p className="text-slate-300 leading-relaxed">{item.comment || item.message}</p>
                    <div className="flex items-center justify-between pt-1 text-[10px] text-slate-500">
                      <span>{item.timestamp}</span>
                      <button
                        type="button"
                        onClick={() => handleToggleResolve(item.id)}
                        className={`font-semibold ${
                          item.resolved ? 'text-emerald-400' : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {item.resolved ? 'Resolved ✓' : 'Mark Resolved'}
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
