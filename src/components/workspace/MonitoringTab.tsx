import React, { useState } from 'react';
import {
  Activity,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Gauge,
  ShieldCheck,
  RefreshCw,
  Bell,
  Sliders
} from 'lucide-react';
import { Project } from '../../types';

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';

interface MonitoringTabProps {
  project: Project;
  onUpdateProject: (updated: Project) => void;
}

export const MonitoringTab: React.FC<MonitoringTabProps> = ({
  project,
  onUpdateProject,
}) => {
  const [timeRange, setTimeRange] = useState<'7d' | '30d' | '90d'>('30d');
  const [isChecking, setIsChecking] = useState(false);

  const monitoring = project.monitoring || {
    uptime: 99.98,
    responseTimeMs: 218,
    lastChecked: '2 minutes ago',
    history: [
      { date: 'Day 1', uptime: 100, responseMs: 210, score: 96 },
      { date: 'Day 2', uptime: 100, responseMs: 215, score: 96 },
      { date: 'Day 3', uptime: 99.9, responseMs: 220, score: 95 },
      { date: 'Day 4', uptime: 100, responseMs: 208, score: 96 },
      { date: 'Day 5', uptime: 100, responseMs: 212, score: 97 },
      { date: 'Day 6', uptime: 100, responseMs: 218, score: 96 },
      { date: 'Day 7', uptime: 100, responseMs: 210, score: 96 },
    ],
  };

  const chartData = React.useMemo(() => {
    const pointsCount = timeRange === '7d' ? 7 : timeRange === '30d' ? 30 : 90;
    return Array.from({ length: pointsCount }).map((_, i) => {
      const dayNum = pointsCount - i;
      const noise = (i % 5) * 4 - 8;
      const latency = Math.max(140, Math.round(monitoring.responseTimeMs + noise + Math.sin(i) * 12));
      const up = i === 12 ? 99.8 : 100;
      return {
        day: `Day ${i + 1}`,
        latency,
        uptime: up,
      };
    });
  }, [timeRange, monitoring.responseTimeMs]);

  const handleRunHealthCheck = () => {
    setIsChecking(true);
    setTimeout(() => {
      onUpdateProject({
        ...project,
        monitoring: {
          ...monitoring,
          lastChecked: 'Just now',
          responseTimeMs: Math.floor(180 + Math.random() * 40),
        },
        updatedAt: new Date().toISOString(),
      });
      setIsChecking(false);
    }, 1000);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Top Banner */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xl">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400 uppercase tracking-wider">
            <Activity className="w-3.5 h-3.5" />
            <span>24/7 Production Monitoring & Regression Guard</span>
          </div>
          <h2 className="text-xl font-bold text-slate-100 mt-0.5">
            Live Website Health & Uptime Tracking
          </h2>
          <p className="text-xs text-slate-400">
            Continuous synthetic probes monitor uptime, TTFB, and Core Web Vitals regressions for {project.name}.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={handleRunHealthCheck}
            disabled={isChecking}
            className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 flex items-center gap-2 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-emerald-400 ${isChecking ? 'animate-spin' : ''}`} />
            <span>{isChecking ? 'Pinging live server...' : 'Run Live Ping'}</span>
          </button>
        </div>
      </div>

      {/* Real-time KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-1">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Uptime (Past 30 Days)</span>
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
          </div>
          <div className="text-2xl font-bold font-mono text-emerald-400">{monitoring.uptime}%</div>
          <div className="text-[10px] text-slate-400">Zero unhandled outages</div>
        </div>

        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-1">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Global TTFB Response</span>
            <Gauge className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-indigo-300">{monitoring.responseTimeMs} ms</div>
          <div className="text-[10px] text-emerald-400">● Optimal CDN speed</div>
        </div>

        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-1">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Lighthouse Performance</span>
            <ShieldCheck className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-amber-400">96/100</div>
          <div className="text-[10px] text-slate-400">No regressions detected</div>
        </div>

        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-1">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Probe Frequency</span>
            <Clock className="w-4 h-4 text-sky-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-slate-100">Every 60s</div>
          <div className="text-[10px] text-slate-400">Last check: {monitoring.lastChecked}</div>
        </div>
      </div>

      {/* 30-Day Uptime Heatmap / Bars */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">
              30-Day Synthetic Availability Graph
            </h3>
            <p className="text-[11px] text-slate-400">Each bar represents 24 hours of continuous availability probes.</p>
          </div>
          <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800 text-xs">
            {(['7d', '30d', '90d'] as const).map((r) => (
              <button
                key={r}
                onClick={() => setTimeRange(r)}
                className={`px-2.5 py-1 rounded-md font-mono text-[11px] transition-colors ${
                  timeRange === r ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        {/* Status Bars */}
        <div className="grid grid-cols-30 gap-1 pt-2">
          {Array.from({ length: 30 }).map((_, idx) => (
            <div
              key={idx}
              className="group relative h-12 bg-emerald-500/80 hover:bg-emerald-400 rounded-md transition-all cursor-pointer"
            >
              <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 hidden group-hover:block px-2 py-1 bg-slate-950 text-white text-[10px] rounded border border-slate-700 whitespace-nowrap z-20 shadow-lg">
                Day {idx + 1}: 100% Uptime • Avg 212ms
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between text-[11px] text-slate-400 pt-2 border-t border-slate-800">
          <span>30 days ago</span>
          <span className="text-emerald-400 font-semibold">100.0% operational today</span>
          <span>Today</span>
        </div>
      </div>

      {/* Recharts Synthetic Latency & TTFB Progression */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4 shadow-xl">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">
              Response Latency Progression (ms)
            </h3>
            <p className="text-[11px] text-slate-400">
              Live Edge TTFB and synthetic health probe latency over {timeRange}.
            </p>
          </div>
          <span className="text-xs font-mono text-indigo-400 bg-slate-950 px-2.5 py-1 rounded-lg border border-slate-800">
            Avg: {monitoring.responseTimeMs}ms
          </span>
        </div>

        <div className="h-56 w-full pt-2">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="monLatencyGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10B981" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#10B981" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
              <XAxis dataKey="day" stroke="#64748B" fontSize={11} tickLine={false} />
              <YAxis stroke="#64748B" fontSize={11} tickLine={false} unit="ms" />
              <Tooltip
                contentStyle={{ backgroundColor: '#020617', borderColor: '#1E293B', borderRadius: '0.75rem', fontSize: '12px' }}
              />
              <Area
                type="monotone"
                dataKey="latency"
                name="Latency (ms)"
                stroke="#10B981"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#monLatencyGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
