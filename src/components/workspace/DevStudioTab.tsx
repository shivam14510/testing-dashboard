'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  Code2,
  FileCode,
  FolderTree,
  Play,
  Copy,
  Check,
  RotateCcw,
  Smartphone,
  Tablet,
  Monitor,
  ExternalLink,
  Sparkles,
  Zap,
  RefreshCw,
  Plus,
  Trash2,
  Download,
  Eye,
  Layers,
  History,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { Project, CodeFile, CodeVersion } from '../../types';
import { askCodeAssistant } from '../../services/aiService';

interface DevStudioTabProps {
  project: Project;
  onUpdateProject: (updated: Project) => void;
}

export const DevStudioTab: React.FC<DevStudioTabProps> = ({
  project,
  onUpdateProject,
}) => {
  const files: CodeFile[] = project.codeFiles?.length
    ? project.codeFiles
    : [
        {
          name: 'index.html',
          path: '/index.html',
          language: 'html',
          content: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${project.name}</title>
  <script src="https://cdn.tailwindcss.com"></script>
</head>
<body class="bg-slate-900 text-slate-100 p-8">
  <h1 class="text-3xl font-bold text-indigo-400">${project.name}</h1>
  <p class="text-slate-400 mt-2">Production code ready for development.</p>
</body>
</html>`,
        },
      ];

  const [activeFileName, setActiveFileName] = useState<string>(files[0].name);
  const [viewport, setViewport] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [copied, setCopied] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [isAiProcessing, setIsAiProcessing] = useState(false);
  const [aiDiff, setAiDiff] = useState<{ summary: string; modifiedHtml: string } | null>(null);
  const [previewKey, setPreviewKey] = useState(0);

  const activeFile = files.find((f) => f.name === activeFileName) || files[0];
  const [codeContent, setCodeContent] = useState<string>(activeFile.content);

  useEffect(() => {
    setCodeContent(activeFile.content);
  }, [activeFileName, activeFile.content]);

  const handleCodeChange = (newCode: string) => {
    setCodeContent(newCode);
    const updatedFiles = files.map((f) =>
      f.name === activeFileName ? { ...f, content: newCode } : f
    );
    onUpdateProject({
      ...project,
      codeFiles: updatedFiles,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(codeContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleRunAiAssistant = async (presetPrompt?: string) => {
    const promptToRun = presetPrompt || aiPrompt;
    if (!promptToRun.trim() || isAiProcessing) return;

    setIsAiProcessing(true);
    try {
      const result = await askCodeAssistant({
        currentCode: codeContent,
        instruction: promptToRun,
        project,
      });
      setAiDiff(result);
    } catch (err) {
      console.error(err);
    } finally {
      setIsAiProcessing(false);
    }
  };

  const handleApplyDiff = () => {
    if (!aiDiff) return;

    const newVersion: CodeVersion = {
      id: `ver-${Date.now()}`,
      timestamp: new Date().toISOString(),
      author: 'AI Code Assistant',
      summary: aiDiff.summary,
      files: files.map((f) => (f.name === activeFileName ? { ...f, content: aiDiff.modifiedHtml } : f)),
    };

    const updatedFiles = files.map((f) =>
      f.name === activeFileName ? { ...f, content: aiDiff.modifiedHtml } : f
    );

    setCodeContent(aiDiff.modifiedHtml);
    onUpdateProject({
      ...project,
      codeFiles: updatedFiles,
      codeVersions: [newVersion, ...(project.codeVersions || [])],
      updatedAt: new Date().toISOString(),
    });

    setAiDiff(null);
    setAiPrompt('');
    setPreviewKey((k) => k + 1);
  };

  const handleRollbackVersion = (version: CodeVersion) => {
    const fileInVersion = version.files.find((f) => f.name === activeFileName);
    if (fileInVersion) {
      handleCodeChange(fileInVersion.content);
      setPreviewKey((k) => k + 1);
    }
  };

  const promptChips = [
    'Fix mobile responsiveness & padding',
    'Optimize images & LCP preload tags',
    'Inject Schema.org LocalBusiness JSON-LD',
    'Improve contrast ratio to WCAG AA',
    'Add conversion sticky CTA bar',
    'Add FAQ accordion component with schema',
  ];

  return (
    <div className="space-y-4 animate-in fade-in duration-200">
      {/* 3-Pane IDE Container */}
      <div className="h-[740px] rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl flex flex-col overflow-hidden">
        {/* IDE Top Tool Bar */}
        <div className="h-12 bg-slate-950 border-b border-slate-800 px-4 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-rose-500/80"></span>
              <span className="w-3 h-3 rounded-full bg-amber-500/80"></span>
              <span className="w-3 h-3 rounded-full bg-emerald-500/80"></span>
            </div>
            <span className="text-xs font-mono font-bold text-slate-300 ml-2">
              AI Code Studio • {project.name}
            </span>
          </div>

          {/* Viewport Switcher */}
          <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-lg border border-slate-800">
            <button
              onClick={() => setViewport('desktop')}
              className={`p-1.5 rounded-md text-xs transition-colors flex items-center gap-1 ${
                viewport === 'desktop' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Desktop View (100%)"
            >
              <Monitor className="w-3.5 h-3.5" />
              <span className="hidden sm:inline text-[10px]">Desktop</span>
            </button>
            <button
              onClick={() => setViewport('tablet')}
              className={`p-1.5 rounded-md text-xs transition-colors flex items-center gap-1 ${
                viewport === 'tablet' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Tablet View (768px)"
            >
              <Tablet className="w-3.5 h-3.5" />
              <span className="hidden sm:inline text-[10px]">Tablet</span>
            </button>
            <button
              onClick={() => setViewport('mobile')}
              className={`p-1.5 rounded-md text-xs transition-colors flex items-center gap-1 ${
                viewport === 'mobile' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Mobile View (375px)"
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span className="hidden sm:inline text-[10px]">Mobile</span>
            </button>
          </div>

          {/* Right Tools */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPreviewKey((k) => k + 1)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 text-xs flex items-center gap-1"
              title="Refresh Preview"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={handleCopy}
              className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium flex items-center gap-1.5 transition-colors"
            >
              {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
              <span>{copied ? 'Copied' : 'Copy Code'}</span>
            </button>
          </div>
        </div>

        {/* 3 Columns Workspace */}
        <div className="flex-1 flex overflow-hidden">
          {/* Left Column: File Explorer (200px) */}
          <div className="w-48 bg-slate-950/70 border-r border-slate-800 p-3 flex flex-col justify-between shrink-0 hidden md:flex">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
                <FolderTree className="w-3.5 h-3.5 text-indigo-400" />
                <span>Files</span>
              </div>
              <div className="space-y-1">
                {files.map((file, idx) => (
                  <button
                    key={`${file.name}-${idx}`}
                    onClick={() => setActiveFileName(file.name)}
                    className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-mono flex items-center gap-2 transition-colors ${
                      activeFileName === file.name
                        ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/30 font-semibold'
                        : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                    }`}
                  >
                    <FileCode className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span className="truncate">{file.name}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Version History Rollback */}
            <div className="pt-3 border-t border-slate-800">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1">
                <History className="w-3 h-3 text-emerald-400" />
                <span>Snapshots ({(project.codeVersions || []).length})</span>
              </div>
              <div className="max-h-36 overflow-y-auto space-y-1 text-[11px]">
                {(project.codeVersions || []).slice(0, 4).map((ver, idx) => (
                  <button
                    key={`${ver.id}-${idx}`}
                    onClick={() => handleRollbackVersion(ver)}
                    className="w-full text-left p-1.5 rounded-lg bg-slate-900/60 hover:bg-slate-800 border border-slate-800/80 text-slate-300 hover:text-white transition-colors"
                  >
                    <div className="font-semibold truncate text-[10px] text-indigo-300">{ver.author}</div>
                    <div className="text-[9px] text-slate-400 truncate">{ver.summary}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Center Column: Code Editor */}
          <div className="flex-1 flex flex-col bg-slate-900 border-r border-slate-800 min-w-0">
            <div className="px-4 py-2 bg-slate-950/40 border-b border-slate-800 flex items-center justify-between text-xs text-slate-400">
              <div className="flex items-center gap-2 font-mono">
                <span className="text-indigo-400">{activeFileName}</span>
                <span className="text-[10px] text-slate-400">({codeContent.split('\n').length} lines)</span>
              </div>
              <span className="text-[10px] text-emerald-400 font-mono">Auto-saved</span>
            </div>

            <div className="flex-1 relative overflow-auto bg-[#070A11]">
              <textarea
                value={codeContent}
                onChange={(e) => handleCodeChange(e.target.value)}
                className="w-full h-full p-4 bg-transparent font-mono text-xs text-slate-200 leading-relaxed resize-none focus:outline-none focus:ring-0 border-none select-text"
                spellCheck={false}
              />
            </div>
          </div>

          {/* Right Column: Live Sandbox Preview */}
          <div
            className={`flex flex-col bg-slate-950 transition-all duration-300 shrink-0 ${
              viewport === 'desktop'
                ? 'w-[45%]'
                : viewport === 'tablet'
                ? 'w-[400px]'
                : 'w-[320px]'
            }`}
          >
            <div className="px-3 py-2 bg-slate-900 border-b border-slate-800 flex items-center justify-between text-xs text-slate-400">
              <div className="flex items-center gap-1.5 font-medium">
                <Eye className="w-3.5 h-3.5 text-indigo-400" />
                <span>Live Sandbox Preview</span>
              </div>
              <span className="text-[10px] font-mono text-slate-400">
                {viewport === 'desktop' ? '100% Fluid' : viewport === 'tablet' ? '768px' : '375px'}
              </span>
            </div>

            <div className="flex-1 bg-slate-900 p-2 overflow-hidden flex items-center justify-center">
              <div
                className={`h-full bg-white rounded-xl shadow-2xl overflow-hidden border border-slate-700 transition-all ${
                  viewport === 'desktop'
                    ? 'w-full'
                    : viewport === 'tablet'
                    ? 'w-[380px]'
                    : 'w-[300px]'
                }`}
              >
                <iframe
                  key={previewKey}
                  title="Sandbox Live Preview"
                  srcDoc={codeContent}
                  className="w-full h-full border-none"
                  sandbox="allow-scripts allow-same-origin"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Bottom AI Coding Assistant Bar */}
        <div className="p-3 bg-slate-950 border-t border-slate-800 space-y-2 shrink-0">
          {/* Diff confirmation overlay if diff exists */}
          {aiDiff && (
            <div className="p-3 rounded-xl bg-indigo-950/80 border border-indigo-500/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-in fade-in">
              <div>
                <div className="text-xs font-bold text-indigo-200 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>AI Code Modification Ready</span>
                </div>
                <div className="text-[11px] text-slate-300 mt-0.5">{aiDiff.summary}</div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setAiDiff(null)}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs"
                >
                  Discard
                </button>
                <button
                  onClick={handleApplyDiff}
                  className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1 shadow-lg shadow-emerald-600/20"
                >
                  <span>Apply Modification</span>
                </button>
              </div>
            </div>
          )}

          {/* Suggested AI Prompts Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 shrink-0">
              AI Actions:
            </span>
            {promptChips.map((chip, idx) => (
              <button
                key={idx}
                onClick={() => handleRunAiAssistant(chip)}
                disabled={isAiProcessing}
                className="px-2.5 py-1 rounded-full bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white text-[10px] border border-slate-800 shrink-0 transition-colors disabled:opacity-40"
              >
                {chip}
              </button>
            ))}
          </div>

          {/* Input Form */}
          <div className="flex items-center gap-2">
            <div className="flex-1 flex items-center gap-2 bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 focus-within:border-indigo-500 shadow-inner">
              <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
              <input
                type="text"
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleRunAiAssistant();
                }}
                placeholder="Instruct AI Coder (e.g. 'Add modern gradient badges', 'Convert layout to 3-column bento grid', 'Fix contrast')..."
                className="w-full bg-transparent border-none text-slate-100 placeholder-slate-500 text-xs focus:outline-none focus:ring-0"
                disabled={isAiProcessing}
              />
            </div>
            <button
              onClick={() => handleRunAiAssistant()}
              disabled={!aiPrompt.trim() || isAiProcessing}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-xs font-bold flex items-center gap-1.5 transition-all shadow-md shadow-indigo-600/20 shrink-0"
            >
              {isAiProcessing ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-amber-300" />
                  <span>Synthesizing...</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 text-amber-300 fill-amber-300" />
                  <span>Execute AI Code</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
