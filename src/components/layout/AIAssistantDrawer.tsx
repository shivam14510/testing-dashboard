'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  Sparkles,
  Send,
  X,
  Bot,
  User,
  Zap,
  RefreshCw,
  Layers,
  ArrowRight,
} from 'lucide-react';
import { Project } from '../../types';
import { sendGlobalChatMessage } from '../../services/aiService';

interface AIAssistantDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  activeProject: Project | null;
  totalProjects: number;
  onExecuteAction?: (actionType: string, payload: string) => void;
}

interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
  actions?: { label: string; actionType: string; payload: string }[];
}

export const AIAssistantDrawer: React.FC<AIAssistantDrawerProps> = ({
  isOpen,
  onClose,
  activeProject,
  totalProjects,
  onExecuteAction,
}) => {
  const buildWelcomeMessage = (proj: Project | null, total: number): ChatMessage => ({
    id: `msg-init-${proj?.id || 'global'}`,
    sender: 'assistant',
    text: proj
      ? `Synchronized with ${proj.name} (Stage: ${proj.stage}${
          proj.audit ? `, Health: ${proj.audit.overallHealth}/100` : ''
        }). Ask me to analyze issues, refine design direction, edit HTML code, or prepare a client report.`
      : `Connected to your studio workspace (${total} total project(s)). Select a project or ask me to plan a website build, review QA failures, or analyze optimization opportunities.`,
    timestamp: 'Ready',
    actions: proj
      ? [
          { label: 'Run Full Audit', actionType: 'navigate_tab', payload: 'Audit' },
          { label: 'Open Design Studio', actionType: 'navigate_tab', payload: 'Design' },
          { label: 'Open Optimization', actionType: 'navigate_tab', payload: 'Improve' },
        ]
      : [
          { label: 'Open Analyze & QA', actionType: 'navigate_tab', payload: 'Analyze' },
          { label: 'Open Optimization', actionType: 'navigate_tab', payload: 'Improve' },
          { label: 'Open Create Hub', actionType: 'navigate_tab', payload: 'Create' },
        ],
  });

  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    buildWelcomeMessage(activeProject, totalProjects),
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMessages((prev) => {
      if (prev.length === 1 && prev[0].id.startsWith('msg-init-')) {
        return [buildWelcomeMessage(activeProject, totalProjects)];
      }
      return prev;
    });
  }, [activeProject?.id, totalProjects]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading]);

  const handleSend = async (userPrompt?: string) => {
    const textToSend = userPrompt || input;
    if (!textToSend.trim() || loading) return;

    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      sender: 'user',
      text: textToSend.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!userPrompt) setInput('');
    setLoading(true);

    try {
      const res = await sendGlobalChatMessage({
        message: textToSend,
        activeProject,
        studioState: { totalProjects },
      });

      const assistantMsg: ChatMessage = {
        id: `msg-ai-${Date.now()}`,
        sender: 'assistant',
        text: res.reply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        actions: res.actions,
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `msg-err-${Date.now()}`,
          sender: 'assistant',
          text: 'Could not reach the AI endpoint right now. You can still run live domain crawls, link QA tests, and one-click HTML remediation directly in the workspace tabs.',
          timestamp: 'Just now',
          actions: [
            { label: 'Open Analyze & QA', actionType: 'navigate_tab', payload: 'Analyze' },
            { label: 'Open Optimization', actionType: 'navigate_tab', payload: 'Improve' },
          ],
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const sampleChips = activeProject
    ? [
        `How can we improve ${activeProject.name}${
          activeProject.audit ? ` (Health: ${activeProject.audit.overallHealth}/100)` : ''
        }?`,
        'Generate Schema.org JSON-LD structured data',
        'Prepare an executive client summary for this project',
        'List high-priority CTA and conversion improvements',
      ]
    : [
        'Plan a high-converting website architecture',
        'What should we check during pre-launch link QA?',
        'Draft a client optimization pitch from audit issues',
        'How to prioritize Critical vs High QA tasks',
      ];

  if (!isOpen) return null;

  return (
    <aside className="fixed inset-y-0 right-0 z-50 w-full sm:w-[460px] bg-slate-900 border-l border-slate-800 shadow-2xl flex flex-col">
      <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/70">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-slate-900 border border-slate-700 flex items-center justify-center">
            <Bot className="w-4 h-4 text-indigo-400" />
          </div>
          <div>
            <div className="text-xs font-bold text-slate-100">
              Studio AI Operating Partner
            </div>
            <div className="text-[11px] text-slate-400 truncate max-w-[260px]">
              {activeProject ? `Context: ${activeProject.name}` : 'Global Studio Context'}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {activeProject && (
        <div className="px-4 py-2 bg-indigo-950/40 border-b border-indigo-500/20 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2 text-indigo-300 truncate">
            <Layers className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
            <span className="truncate font-medium">{activeProject.name}</span>
          </div>
          <span className="text-[11px] font-mono tabular-nums px-2 py-0.5 rounded bg-indigo-900/60 text-indigo-200 border border-indigo-500/30">
            {activeProject.audit ? `Health: ${activeProject.audit.overallHealth}%` : 'No Audit'}
          </span>
        </div>
      )}

      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((m, mIdx) => (
          <div
            key={`${m.id}-${mIdx}`}
            className={`flex gap-3 ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            {m.sender === 'assistant' && (
              <div className="w-7 h-7 rounded-lg bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center shrink-0 mt-0.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              </div>
            )}
            <div
              className={`max-w-[85%] rounded-xl px-4 py-3 text-xs leading-relaxed ${
                m.sender === 'user'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-800/90 text-slate-200 border border-slate-700/80'
              }`}
            >
              <div className="whitespace-pre-wrap">{m.text}</div>
              {m.actions && m.actions.length > 0 && (
                <div className="mt-3 pt-2.5 border-t border-slate-700/80 flex flex-wrap gap-1.5">
                  {m.actions.map((act, idx) => (
                    <button
                      type="button"
                      key={idx}
                      onClick={() => onExecuteAction?.(act.actionType, act.payload)}
                      className="px-2.5 py-1 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/40 text-indigo-300 hover:text-white text-[11px] font-semibold border border-indigo-500/30 flex items-center gap-1 transition-colors"
                    >
                      <Zap className="w-3 h-3 text-amber-400" />
                      <span>{act.label}</span>
                      <ArrowRight className="w-2.5 h-2.5" />
                    </button>
                  ))}
                </div>
              )}
              <div
                className={`text-[10px] font-mono tabular-nums mt-1.5 ${
                  m.sender === 'user' ? 'text-indigo-200 text-right' : 'text-slate-400'
                }`}
              >
                {m.timestamp}
              </div>
            </div>
            {m.sender === 'user' && (
              <div className="w-7 h-7 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center shrink-0 mt-0.5 text-slate-300">
                <User className="w-3.5 h-3.5" />
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className="flex gap-3 justify-start">
            <div className="w-7 h-7 rounded-lg bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center shrink-0">
              <RefreshCw className="w-3.5 h-3.5 text-amber-400 animate-spin" />
            </div>
            <div className="bg-slate-800/90 rounded-xl px-4 py-3 text-xs text-slate-400 border border-slate-700 flex items-center gap-2">
              <span>Analyzing workspace context...</span>
            </div>
          </div>
        )}
      </div>

      <div className="px-4 py-2 border-t border-slate-800 bg-slate-950/40 overflow-x-auto no-scrollbar">
        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
          Suggested Prompts
        </div>
        <div className="flex gap-1.5 whitespace-nowrap overflow-x-auto pb-1">
          {sampleChips.map((chip, idx) => (
            <button
              type="button"
              key={idx}
              onClick={() => handleSend(chip)}
              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] border border-slate-700 transition-colors shrink-0"
            >
              {chip}
            </button>
          ))}
        </div>
      </div>

      <div className="p-3 border-t border-slate-800 bg-slate-950">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="flex items-center gap-2 bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 focus-within:border-indigo-500 transition-colors"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask AI partner (e.g. 'Draft client report', 'Check CTA flow')..."
            className="w-full bg-transparent border-none text-slate-100 placeholder-slate-500 text-xs focus:outline-none focus:ring-0"
            disabled={loading}
          />
          <button
            type="submit"
            disabled={!input.trim() || loading}
            className="p-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white transition-colors shrink-0"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>
      </div>
    </aside>
  );
};
