'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  MessageSquare,
  CheckCircle2,
  Share2,
  ExternalLink,
  ArrowRight,
  Send,
  AlertCircle,
} from 'lucide-react';
import { Project, ClientFeedback } from '../../types';

interface ClientReviewTabProps {
  project: Project;
  onUpdateProject: (updated: Project) => void;
  onNavigateToTab: (tabName: string) => void;
}

export const ClientReviewTab: React.FC<ClientReviewTabProps> = ({
  project,
  onUpdateProject,
  onNavigateToTab,
}) => {
  const [copied, setCopied] = useState(false);
  const [feedbackList, setFeedbackList] = useState<ClientFeedback[]>(
    project.clientFeedback || []
  );
  const [newComment, setNewComment] = useState('');
  const [newSection, setNewSection] = useState('Hero Section');

  useEffect(() => {
    setFeedbackList(project.clientFeedback || []);
  }, [project.id, project.clientFeedback]);

  const handleToggleResolve = (id: string) => {
    const updated = feedbackList.map((f) => (f.id === id ? { ...f, resolved: !f.resolved } : f));
    setFeedbackList(updated);
    onUpdateProject({
      ...project,
      clientFeedback: updated,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleAddFeedback = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    const newItem: ClientFeedback = {
      id: `fb-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      clientName: project.clientName || 'Client',
      comment: newComment.trim(),
      timestamp: new Date().toLocaleString([], {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
      resolved: false,
      section: newSection,
    };

    const updated = [newItem, ...feedbackList];
    setFeedbackList(updated);
    onUpdateProject({
      ...project,
      clientFeedback: updated,
      updatedAt: new Date().toISOString(),
    });
    setNewComment('');
  };

  const handleSetApproval = (
    status: 'Pending' | 'Approved' | 'Approved with Revisions' | 'Changes Requested'
  ) => {
    onUpdateProject({
      ...project,
      approvalStatus: status,
      stage: status === 'Approved' ? 'Delivered' : 'Client Review',
      updatedAt: new Date().toISOString(),
    });
  };

  const handleCopyReviewLink = () => {
    navigator.clipboard?.writeText(`${window.location.origin}/review/${project.id}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Top Banner */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xl">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-400 uppercase tracking-wider">
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Interactive Client Review Portal</span>
          </div>
          <h2 className="text-xl font-bold text-slate-100 mt-0.5">
            Client Sign-Off & Pinpoint Feedback Hub
          </h2>
          <p className="text-xs text-slate-400">
            Share an interactive presentation link with {project.clientName} for seamless section reviews and final sign-off.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={handleCopyReviewLink}
            className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 flex items-center gap-2 transition-colors"
          >
            <Share2 className="w-3.5 h-3.5 text-indigo-400" />
            <span>{copied ? 'Review Link Copied!' : 'Copy Client Review Link'}</span>
          </button>

          <Link
            href={`/review/${project.id}`}
            className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 transition-colors shadow-lg shadow-indigo-600/20"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Open Client Portal</span>
          </Link>
        </div>
      </div>

      {/* Approval Status Selector */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-200">
            Current Client Approval State
          </span>
          <span
            className={`text-xs font-bold font-mono px-3 py-1 rounded-full uppercase tracking-wider ${
              project.approvalStatus === 'Approved'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                : project.approvalStatus === 'Approved with Revisions'
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                : project.approvalStatus === 'Changes Requested'
                ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                : 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
            }`}
          >
            {project.approvalStatus || 'Pending'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <button
            onClick={() => handleSetApproval('Pending')}
            className={`p-4 rounded-xl border text-left transition-all ${
              project.approvalStatus === 'Pending' || !project.approvalStatus
                ? 'bg-indigo-600/20 border-indigo-500 text-indigo-200'
                : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700'
            }`}
          >
            <div className="font-bold text-xs">Pending Review</div>
            <div className="text-[11px] mt-0.5 opacity-80">Awaiting client review & notes</div>
          </button>

          <button
            onClick={() => handleSetApproval('Changes Requested')}
            className={`p-4 rounded-xl border text-left transition-all ${
              project.approvalStatus === 'Changes Requested'
                ? 'bg-rose-500/20 border-rose-500 text-rose-200'
                : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700'
            }`}
          >
            <div className="font-bold text-xs flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 text-rose-400" />
              <span>Changes Requested</span>
            </div>
            <div className="text-[11px] mt-0.5 opacity-80">Client requested design/copy updates</div>
          </button>

          <button
            onClick={() => handleSetApproval('Approved with Revisions')}
            className={`p-4 rounded-xl border text-left transition-all ${
              project.approvalStatus === 'Approved with Revisions'
                ? 'bg-amber-500/20 border-amber-500 text-amber-200'
                : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700'
            }`}
          >
            <div className="font-bold text-xs">Approved with Revisions</div>
            <div className="text-[11px] mt-0.5 opacity-80">Signed off with minor polish</div>
          </button>

          <button
            onClick={() => handleSetApproval('Approved')}
            className={`p-4 rounded-xl border text-left transition-all ${
              project.approvalStatus === 'Approved'
                ? 'bg-emerald-600/20 border-emerald-500 text-emerald-200'
                : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700'
            }`}
          >
            <div className="font-bold text-xs flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>100% Client Approved</span>
            </div>
            <div className="text-[11px] mt-0.5 opacity-80">Ready for final handover & delivery</div>
          </button>
        </div>
      </div>

      {/* Grid: Feedback Feed & New Comment Box */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Feedback List (2 Cols) */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">
              Client Feedback History ({feedbackList.length})
            </h3>
            <span className="text-[10px] text-slate-400">
              {feedbackList.filter((f) => f.resolved).length} Resolved
            </span>
          </div>

          {feedbackList.length === 0 ? (
            <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 text-xs text-slate-400 text-center">
              No client comments recorded yet. Share the Client Portal link or log a client note on the right.
            </div>
          ) : (
            <div className="space-y-3">
              {feedbackList.map((item, idx) => (
                <div
                  key={`${item.id}-${idx}`}
                  className={`p-4 rounded-2xl bg-slate-900 border transition-all space-y-2 text-xs ${
                    item.resolved ? 'border-emerald-500/30 opacity-70' : 'border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full bg-slate-800 flex items-center justify-center font-bold text-[10px] text-amber-400">
                        {(item.clientName || 'C').charAt(0)}
                      </div>
                      <span className="font-bold text-slate-200">{item.clientName || 'Client'}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-indigo-300 font-mono">
                        {item.section || 'General'}
                      </span>
                    </div>
                    <span className="text-[10px] text-slate-400">{item.timestamp}</span>
                  </div>

                  <p className="text-slate-300 leading-relaxed pl-8">{item.comment || item.message}</p>

                <div className="pt-2 pl-8 flex items-center justify-between border-t border-slate-800/60">
                  <button
                    onClick={() => handleToggleResolve(item.id)}
                    className={`text-[11px] font-semibold flex items-center gap-1.5 transition-colors ${
                      item.resolved
                        ? 'text-emerald-400 hover:text-emerald-300'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{item.resolved ? 'Resolved' : 'Mark as Resolved'}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
          )}
        </div>

        {/* Add Comment / Simulator Box (1 Col) */}
        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4 text-xs self-start">
          <div className="font-bold uppercase tracking-wider text-slate-200">
            Simulate Client Comment
          </div>
          <p className="text-slate-400 leading-relaxed text-[11px]">
            Test client feedback workflows or log meeting notes directly into the workspace audit trail.
          </p>

          <form onSubmit={handleAddFeedback} className="space-y-3">
            <div>
              <label className="block text-slate-400 font-medium mb-1">Target Section</label>
              <select
                value={newSection}
                onChange={(e) => setNewSection(e.target.value)}
                className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 text-xs focus:outline-none"
              >
                {['Hero Section', 'Value Proposition', 'Services Grid', 'Pricing Table', 'Testimonials', 'Booking Form', 'Footer'].map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-slate-400 font-medium mb-1">Feedback / Request</label>
              <textarea
                rows={3}
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="e.g. Please update our phone number in the contact block..."
                className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 text-xs focus:outline-none resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={!newComment.trim()}
              className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors shadow-md"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Post Client Note</span>
            </button>
          </form>
        </div>
      </div>

      {/* Next Step Banner */}
      {project.approvalStatus === 'Approved' && (
        <div className="p-5 rounded-2xl bg-gradient-to-r from-emerald-950/40 to-slate-900 border border-emerald-500/30 flex items-center justify-between">
          <div>
            <div className="text-sm font-bold text-emerald-300">Client Approval Completed</div>
            <div className="text-xs text-slate-300">Proceed to Deliver & QA Center for final source code export and ZIP bundle.</div>
          </div>
          <button
            onClick={() => onNavigateToTab('Delivery')}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 transition-colors shadow-lg shadow-emerald-600/20"
          >
            <span>Open Delivery Center</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
