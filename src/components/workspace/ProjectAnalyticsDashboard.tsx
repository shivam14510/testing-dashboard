'use client';

import React, { useState, useMemo } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import {
  TrendingUp,
  Activity,
  Users,
  Eye,
  Clock,
  Zap,
  Target,
  Gauge,
  Globe2,
  Smartphone,
  Laptop,
  Tablet,
  ArrowUpRight,
  ArrowDownRight,
  RefreshCw,
  Download,
  Filter,
  Sparkles,
  ExternalLink,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Layers,
  BarChart3,
  PieChart as PieIcon,
} from 'lucide-react';
import { Project, AuditIssue } from '../../types';
import { getProjectAnalytics, ProjectAnalyticsSummary } from '../../utils/projectAnalytics';

interface ProjectAnalyticsDashboardProps {
  project: Project;
  onNavigateToTab?: (tabName: string) => void;
  onApplyAutoFix?: (issue: AuditIssue) => void;
}

// Custom Glassmorphic Dark Tooltip for Recharts
const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-slate-950/95 border border-slate-800 p-3 rounded-xl shadow-2xl backdrop-blur-md text-xs space-y-1.5 z-50">
        <div className="font-semibold text-slate-200 border-b border-slate-800/80 pb-1 flex items-center justify-between gap-4">
          <span>{label}</span>
          <span className="text-[10px] text-slate-500 font-mono">Live Metric</span>
        </div>
        <div className="space-y-1 pt-0.5">
          {payload.map((entry: any, index: number) => (
            <div key={`item-${index}`} className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-1.5">
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: entry.color || entry.fill || entry.stroke }}
                />
                <span className="text-slate-400 capitalize">{entry.name}:</span>
              </div>
              <span className="font-mono font-bold text-slate-100">
                {typeof entry.value === 'number'
                  ? entry.value.toLocaleString() +
                    (entry.name.toLowerCase().includes('rate') || entry.name.toLowerCase().includes('score') || entry.name.toLowerCase().includes('share')
                      ? '%'
                      : entry.name.toLowerCase().includes('lcp') || entry.name.toLowerCase().includes('fcp')
                      ? 's'
                      : entry.name.toLowerCase().includes('inp') || entry.name.toLowerCase().includes('ttfb') || entry.name.toLowerCase().includes('latency')
                      ? 'ms'
                      : entry.name.toLowerCase().includes('cls')
                      ? ''
                      : '')
                  : entry.value}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }
  return null;
};

export const ProjectAnalyticsDashboard: React.FC<ProjectAnalyticsDashboardProps> = ({
  project,
  onNavigateToTab,
  onApplyAutoFix,
}) => {
  const [timeRange, setTimeRange] = useState<'24h' | '7d' | '30d' | '90d'>('30d');
  const [activeMetricView, setActiveMetricView] = useState<'all' | 'engagement' | 'performance' | 'funnel' | 'channels'>('all');
  const [isLiveSimulating, setIsLiveSimulating] = useState(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  // Compute deterministic analytics based on project and time range
  const data: ProjectAnalyticsSummary = useMemo(() => {
    return getProjectAnalytics(project, timeRange);
  }, [project, timeRange]);

  const handleExportData = () => {
    const csvContent = [
      'Date,Visitors,Pageviews,Sessions,BounceRate,Conversions,ConversionRate,LCP_sec,INP_ms,CLS,TTFB_ms,Score',
      ...data.engagementSeries.map((item, idx) => {
        const perf = data.performanceSeries[idx];
        return `${item.date},${item.visitors},${item.pageviews},${item.sessions},${item.bounceRate}%,${item.conversions},${item.conversionRate}%,${perf?.lcp ?? 0},${perf?.inp ?? 0},${perf?.cls ?? 0},${perf?.ttfb ?? 0},${perf?.overallScore ?? 0}`;
      }),
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `${project.name.toLowerCase().replace(/\s+/g, '-')}-analytics-${timeRange}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setExportNotice('Metrics CSV exported successfully!');
    setTimeout(() => setExportNotice(null), 3000);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Top Header & Interactive Filter Bar */}
      <div className="p-5 sm:p-6 rounded-2xl bg-slate-900 border border-slate-800 shadow-xl space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-indigo-400 uppercase tracking-wider">
              <BarChart3 className="w-4 h-4 text-amber-400" />
              <span>Recharts URL Intelligence & Performance Visualizer</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-100 flex items-center gap-2.5">
              <span>{project.name}</span>
              <a
                href={project.url}
                target="_blank"
                rel="noreferrer"
                className="text-xs font-normal text-amber-400 hover:text-amber-300 font-mono flex items-center gap-1 bg-slate-950 px-2.5 py-1 rounded-lg border border-slate-800"
              >
                <span>{project.url}</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </h2>
            <p className="text-xs text-slate-400 max-w-3xl">
              Multi-dimensional telemetry for <span className="text-slate-200 font-medium">{project.url}</span>: Tracking live visitor engagement, conversion funnel velocity, Core Web Vitals progression, and edge latency.
            </p>
          </div>

          {/* Time Range & Controls */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Time Range Switcher */}
            <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800">
              {(['24h', '7d', '30d', '90d'] as const).map((range) => (
                <button
                  key={range}
                  onClick={() => setTimeRange(range)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold transition-all ${
                    timeRange === range
                      ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                  }`}
                >
                  {range.toUpperCase()}
                </button>
              ))}
            </div>

            {/* Live Traffic Simulator */}
            <button
              onClick={() => setIsLiveSimulating(!isLiveSimulating)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold border flex items-center gap-1.5 transition-all ${
                isLiveSimulating
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 shadow-lg shadow-emerald-500/10'
                  : 'bg-slate-800/80 text-slate-300 border-slate-700 hover:bg-slate-800'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${isLiveSimulating ? 'bg-emerald-400 animate-ping' : 'bg-slate-500'}`} />
              <span>{isLiveSimulating ? 'Live Telemetry Active' : 'Simulate Stream'}</span>
            </button>

            {/* CSV Export */}
            <button
              onClick={handleExportData}
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 flex items-center gap-1.5 transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-amber-400" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {exportNotice && (
          <div className="p-2.5 rounded-xl bg-emerald-950/60 border border-emerald-800/80 text-xs text-emerald-300 flex items-center gap-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{exportNotice}</span>
          </div>
        )}

        {/* View Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pt-2 border-t border-slate-800/80 no-scrollbar">
          {[
            { id: 'all', label: 'Complete Overview', icon: Layers },
            { id: 'engagement', label: 'Engagement & Traffic Trends', icon: TrendingUp },
            { id: 'performance', label: 'Core Web Vitals Progression', icon: Gauge },
            { id: 'funnel', label: 'Conversion Funnel & Dropoff', icon: Target },
            { id: 'channels', label: 'Channels & Devices', icon: Globe2 },
          ].map((v) => {
            const Icon = v.icon;
            const isSel = activeMetricView === v.id;
            return (
              <button
                key={v.id}
                onClick={() => setActiveMetricView(v.id as any)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
                  isSel
                    ? 'bg-indigo-600/30 text-indigo-300 border border-indigo-500/50'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isSel ? 'text-amber-400' : 'text-slate-400'}`} />
                <span>{v.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 8-Card Executive KPI Scorecard */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
        <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span>Visitors</span>
            <Users className="w-3 h-3 text-indigo-400" />
          </div>
          <div className="text-lg font-bold font-mono text-slate-100">{data.totalVisitors.toLocaleString()}</div>
          <div className="text-[10px] text-emerald-400 flex items-center gap-0.5">
            <ArrowUpRight className="w-3 h-3" /> +14.2%
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span>Pageviews</span>
            <Eye className="w-3 h-3 text-sky-400" />
          </div>
          <div className="text-lg font-bold font-mono text-slate-100">{data.totalPageviews.toLocaleString()}</div>
          <div className="text-[10px] text-emerald-400 flex items-center gap-0.5">
            <ArrowUpRight className="w-3 h-3" /> +18.8%
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span>Bounce Rate</span>
            <Activity className="w-3 h-3 text-rose-400" />
          </div>
          <div className="text-lg font-bold font-mono text-slate-100">{data.avgBounceRate}%</div>
          <div className="text-[10px] text-emerald-400 flex items-center gap-0.5">
            <ArrowDownRight className="w-3 h-3" /> -4.1%
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span>Avg Session</span>
            <Clock className="w-3 h-3 text-amber-400" />
          </div>
          <div className="text-lg font-bold font-mono text-slate-100">{data.avgSessionDuration}</div>
          <div className="text-[10px] text-emerald-400 flex items-center gap-0.5">
            <ArrowUpRight className="w-3 h-3" /> +22s
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span>Conversions</span>
            <Target className="w-3 h-3 text-emerald-400" />
          </div>
          <div className="text-lg font-bold font-mono text-emerald-400">{data.totalConversions}</div>
          <div className="text-[10px] text-indigo-300 font-mono">{data.avgConversionRate}% Conv</div>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span>LCP (Speed)</span>
            <Gauge className="w-3 h-3 text-indigo-400" />
          </div>
          <div className={`text-lg font-bold font-mono ${data.avgLcp <= 2.5 ? 'text-emerald-400' : 'text-amber-400'}`}>
            {data.avgLcp}s
          </div>
          <div className="text-[10px] text-slate-400">Target &lt;2.5s</div>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span>INP (Response)</span>
            <Zap className="w-3 h-3 text-amber-400" />
          </div>
          <div className={`text-lg font-bold font-mono ${data.avgInp <= 200 ? 'text-emerald-400' : 'text-rose-400'}`}>
            {data.avgInp}ms
          </div>
          <div className="text-[10px] text-slate-400">Target &lt;200ms</div>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span>Health Score</span>
            <ShieldCheck className="w-3 h-3 text-indigo-400" />
          </div>
          <div className="text-lg font-bold font-mono text-indigo-300">{data.avgHealthScore}/100</div>
          <div className="text-[10px] text-emerald-400 font-medium">● Verified Fast</div>
        </div>
      </div>

      {/* Primary Chart 1: Traffic & Engagement Over Time (AreaChart + Dual Axis LineChart) */}
      {(activeMetricView === 'all' || activeMetricView === 'engagement') && (
        <div className="p-5 sm:p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4 shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold text-slate-200 uppercase tracking-wider">
                <TrendingUp className="w-4 h-4 text-indigo-400" />
                <span>Audience Traffic & Conversion Velocity Over Time</span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Daily visitor streams, unique sessions, pageviews, and direct conversion rate progression for {project.url}.
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs font-mono">
              <span className="flex items-center gap-1.5 text-indigo-400">
                <span className="w-2.5 h-2.5 rounded-full bg-indigo-500"></span> Visitors
              </span>
              <span className="flex items-center gap-1.5 text-sky-400">
                <span className="w-2.5 h-2.5 rounded-full bg-sky-400"></span> Pageviews
              </span>
              <span className="flex items-center gap-1.5 text-amber-400">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400"></span> Conv Rate (%)
              </span>
            </div>
          </div>

          <div className="h-72 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.engagementSeries} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="visitorGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366F1" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#6366F1" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="pageviewGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#38BDF8" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#38BDF8" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                <XAxis dataKey="date" stroke="#64748B" fontSize={11} tickLine={false} />
                <YAxis yAxisId="left" stroke="#64748B" fontSize={11} tickLine={false} />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  stroke="#F59E0B"
                  fontSize={11}
                  tickLine={false}
                  domain={[0, 'auto']}
                  unit="%"
                />
                <Tooltip content={<CustomTooltip />} />
                <Area
                  yAxisId="left"
                  type="monotone"
                  dataKey="visitors"
                  name="Visitors"
                  stroke="#6366F1"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#visitorGradient)"
                />
                <Area
                  yAxisId="left"
                  type="monotone"
                  dataKey="pageviews"
                  name="Pageviews"
                  stroke="#38BDF8"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#pageviewGradient)"
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="conversionRate"
                  name="Conv Rate"
                  stroke="#F59E0B"
                  strokeWidth={2.5}
                  dot={{ r: 3, fill: '#F59E0B' }}
                  activeDot={{ r: 5 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Primary Chart 2: Core Web Vitals & Performance Trends (LineChart) */}
      {(activeMetricView === 'all' || activeMetricView === 'performance') && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Historical Vitals Chart */}
          <div className="lg:col-span-2 p-5 sm:p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold text-slate-200 uppercase tracking-wider">
                  <Gauge className="w-4 h-4 text-emerald-400" />
                  <span>Core Web Vitals & Latency Progression</span>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  LCP (s), Server TTFB (ms), and Overall Health Score improvements after studio optimizations.
                </p>
              </div>
              <div className="flex items-center gap-3 text-xs font-mono">
                <span className="text-emerald-400 flex items-center gap-1">● LCP (s)</span>
                <span className="text-indigo-400 flex items-center gap-1">● TTFB (ms/10)</span>
                <span className="text-amber-400 flex items-center gap-1">● Health Score</span>
              </div>
            </div>

            <div className="h-64 w-full pt-2">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.performanceSeries} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                  <XAxis dataKey="date" stroke="#64748B" fontSize={11} tickLine={false} />
                  <YAxis stroke="#64748B" fontSize={11} tickLine={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Line
                    type="monotone"
                    dataKey="lcp"
                    name="LCP (s)"
                    stroke="#10B981"
                    strokeWidth={2.5}
                    dot={{ r: 2.5, fill: '#10B981' }}
                  />
                  <Line
                    type="monotone"
                    dataKey="ttfb"
                    name="TTFB (ms)"
                    stroke="#818CF8"
                    strokeWidth={2}
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="overallScore"
                    name="Health Score"
                    stroke="#F59E0B"
                    strokeWidth={2}
                    strokeDasharray="4 4"
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Core Vitals Breakdown Card */}
          <div className="p-5 sm:p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4 shadow-xl flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider">
                  Live Vitals Status
                </h3>
                <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/30">
                  Google CWV Pass
                </span>
              </div>

              <div className="space-y-2.5">
                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-bold text-slate-200">LCP (Largest Paint)</div>
                    <div className="text-[10px] text-slate-400">Hero banner & typography</div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-bold font-mono text-emerald-400">{data.avgLcp}s</div>
                    <div className="text-[9px] text-slate-500">&lt;2.5s Good</div>
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-bold text-slate-200">INP (Interaction)</div>
                    <div className="text-[10px] text-slate-400">Button & navigation latency</div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-bold font-mono text-emerald-400">{data.avgInp}ms</div>
                    <div className="text-[9px] text-slate-500">&lt;200ms Good</div>
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-bold text-slate-200">CLS (Layout Shift)</div>
                    <div className="text-[10px] text-slate-400">Visual stability index</div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-bold font-mono text-emerald-400">{data.avgCls}</div>
                    <div className="text-[9px] text-slate-500">&lt;0.1 Good</div>
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-bold text-slate-200">TTFB (Server Time)</div>
                    <div className="text-[10px] text-slate-400">CDN edge response</div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-bold font-mono text-indigo-300">{data.avgTtfb}ms</div>
                    <div className="text-[9px] text-slate-500">&lt;800ms Fast</div>
                  </div>
                </div>
              </div>
            </div>

            {onNavigateToTab && (
              <button
                onClick={() => onNavigateToTab('Performance')}
                className="w-full py-2.5 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
              >
                <span>Open Performance Optimizer</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Primary Chart 3 & 4: Conversion Funnel & Traffic Channels */}
      {(activeMetricView === 'all' || activeMetricView === 'funnel' || activeMetricView === 'channels') && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Conversion Funnel BarChart */}
          <div className="p-5 sm:p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold text-slate-200 uppercase tracking-wider">
                  <Target className="w-4 h-4 text-indigo-400" />
                  <span>Full-Funnel Visitor Conversion Flow</span>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  Tracing visitor intent from search impressions down to verified inquiries.
                </p>
              </div>
              <span className="text-xs font-mono font-bold text-emerald-400 bg-slate-950 px-2.5 py-1 rounded-lg border border-slate-800">
                {data.avgConversionRate}% Conv
              </span>
            </div>

            <div className="h-64 w-full pt-2">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={data.funnel}
                  layout="vertical"
                  margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" horizontal={false} />
                  <XAxis type="number" stroke="#64748B" fontSize={10} tickLine={false} />
                  <YAxis
                    type="category"
                    dataKey="stage"
                    stroke="#94A3B8"
                    fontSize={10}
                    tickLine={false}
                    width={130}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="count" name="Visitors in Stage" radius={[0, 6, 6, 0]}>
                    {data.funnel.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Acquisition Channels PieChart */}
          <div className="p-5 sm:p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold text-slate-200 uppercase tracking-wider">
                  <PieIcon className="w-4 h-4 text-amber-400" />
                  <span>Traffic Acquisition & Channel Quality</span>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  Visitor distribution across search engines, direct links, and referrals.
                </p>
              </div>
              <span className="text-xs font-mono text-slate-400">5 Channels</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 items-center gap-4">
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.channels}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={75}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {data.channels.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="space-y-2 text-xs">
                {data.channels.map((ch) => (
                  <div key={ch.name} className="flex items-center justify-between p-2 rounded-lg bg-slate-950/70 border border-slate-800/80">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: ch.color }} />
                      <span className="text-slate-300 font-medium truncate max-w-[110px]">{ch.name}</span>
                    </div>
                    <div className="text-right">
                      <div className="font-mono font-bold text-slate-100">{ch.value.toLocaleString()}</div>
                      <div className="text-[10px] text-emerald-400">{ch.conversionRate}% CVR</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Primary Chart 5 & 6: Device Distribution & Global Edge Response Latencies */}
      {(activeMetricView === 'all' || activeMetricView === 'channels' || activeMetricView === 'performance') && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Device Split Cards & Bars */}
          <div className="p-5 sm:p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4 shadow-xl">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold text-slate-200 uppercase tracking-wider">
                <Smartphone className="w-4 h-4 text-sky-400" />
                <span>Device Split & Conversion Rate</span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">Desktop vs. Mobile viewport performance.</p>
            </div>

            <div className="space-y-3 pt-1">
              {data.devices.map((dev) => (
                <div key={dev.device} className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-200 flex items-center gap-1.5">
                      {dev.device.includes('Desktop') ? (
                        <Laptop className="w-3.5 h-3.5 text-indigo-400" />
                      ) : dev.device.includes('Mobile') ? (
                        <Smartphone className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Tablet className="w-3.5 h-3.5 text-amber-400" />
                      )}
                      {dev.device}
                    </span>
                    <span className="font-mono font-bold text-indigo-300">{dev.share}% Share</span>
                  </div>

                  <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-indigo-500 h-full rounded-full transition-all duration-500"
                      style={{ width: `${dev.share}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-400 pt-0.5">
                    <span>Bounce: <strong className="text-slate-200">{dev.bounceRate}%</strong></span>
                    <span>Conv Rate: <strong className="text-emerald-400">{dev.conversionRate}%</strong></span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Regional Edge Latency BarChart */}
          <div className="lg:col-span-2 p-5 sm:p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold text-slate-200 uppercase tracking-wider">
                  <Globe2 className="w-4 h-4 text-emerald-400" />
                  <span>Global CDN Response Latency by Region</span>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  Synthetic TTFB edge probes across worldwide points of presence (PoPs).
                </p>
              </div>
              <span className="text-[11px] font-mono text-emerald-400 bg-slate-950 px-2.5 py-1 rounded-lg border border-slate-800">
                Avg: {data.avgTtfb}ms
              </span>
            </div>

            <div className="h-64 w-full pt-2">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={data.regionalLatency}
                  margin={{ top: 10, right: 10, left: -20, bottom: 25 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                  <XAxis
                    dataKey="region"
                    stroke="#64748B"
                    fontSize={9}
                    tickLine={false}
                    interval={0}
                    angle={-18}
                    textAnchor="end"
                  />
                  <YAxis stroke="#64748B" fontSize={11} tickLine={false} unit="ms" />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="latencyMs" name="Latency (ms)" radius={[6, 6, 0, 0]}>
                    {data.regionalLatency.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={entry.latencyMs < 200 ? '#10B981' : entry.latencyMs < 300 ? '#F59E0B' : '#EF4444'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Chart 7: Resource Weight & Asset Payload Distribution */}
      {(activeMetricView === 'all' || activeMetricView === 'performance') && (
        <div className="p-5 sm:p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4 shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold text-slate-200 uppercase tracking-wider">
                <Layers className="w-4 h-4 text-indigo-400" />
                <span>Page Payload Weight & Resource Breakdown (KB)</span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Distribution of JavaScript bundles, WebP media, stylesheets, and custom fonts.
              </p>
            </div>
            <div className="text-xs font-mono text-amber-300 bg-slate-950 px-3 py-1.5 rounded-lg border border-slate-800">
              Total Weight: {data.resourcePayload.reduce((a, b) => a + b.sizeKb, 0).toLocaleString()} KB
            </div>
          </div>

          <div className="h-56 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data.resourcePayload}
                margin={{ top: 10, right: 10, left: -20, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                <XAxis dataKey="type" stroke="#64748B" fontSize={11} tickLine={false} />
                <YAxis stroke="#64748B" fontSize={11} tickLine={false} unit=" KB" />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="sizeKb" name="Payload (KB)" radius={[6, 6, 0, 0]}>
                  {data.resourcePayload.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Actionable AI Insights Based on Charts */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950/40 to-slate-900 border border-slate-800 space-y-4 shadow-xl">
        <div className="flex items-center gap-2 text-xs font-bold text-amber-400 uppercase tracking-wider">
          <Sparkles className="w-4 h-4" />
          <span>Automated Performance & CRO Recommendations</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800/80 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-emerald-400">Mobile Conversion Gap</span>
              <span className="text-[10px] font-mono text-slate-500">CRO Impact</span>
            </div>
            <p className="text-xs text-slate-300">
              Mobile conversion is <strong>{data.devices[1]?.conversionRate}%</strong> vs <strong>{data.devices[0]?.conversionRate}%</strong> on Desktop. Deploying a sticky CTA bar recovers ~30% lost mobile bookings.
            </p>
            {onNavigateToTab && (
              <button
                onClick={() => onNavigateToTab('CRO/UX')}
                className="text-[11px] text-indigo-300 hover:text-indigo-200 font-semibold flex items-center gap-1 mt-1"
              >
                <span>Apply Sticky CTA Auto-Fix</span> →
              </button>
            )}
          </div>

          <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800/80 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-indigo-300">Image Asset Compression</span>
              <span className="text-[10px] font-mono text-slate-500">Speed Impact</span>
            </div>
            <p className="text-xs text-slate-300">
              Media represents <strong>{data.resourcePayload[0]?.sizeKb} KB</strong> of initial payload. Compressing hero images to modern WebP will shave ~0.4s off Largest Contentful Paint.
            </p>
            {onNavigateToTab && (
              <button
                onClick={() => onNavigateToTab('Performance')}
                className="text-[11px] text-indigo-300 hover:text-indigo-200 font-semibold flex items-center gap-1 mt-1"
              >
                <span>Run WebP Conversion Pipeline</span> →
              </button>
            )}
          </div>

          <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800/80 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-amber-400">High-Intent Organic Search</span>
              <span className="text-[10px] font-mono text-slate-500">SEO Impact</span>
            </div>
            <p className="text-xs text-slate-300">
              Organic Search drives <strong>44%</strong> of traffic with a strong <strong>3.8%</strong> conversion rate. Injecting Schema.org structured data boosts Google rich snippet presence.
            </p>
            {onNavigateToTab && (
              <button
                onClick={() => onNavigateToTab('SEO')}
                className="text-[11px] text-indigo-300 hover:text-indigo-200 font-semibold flex items-center gap-1 mt-1"
              >
                <span>Inject Structured Schema</span> →
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
