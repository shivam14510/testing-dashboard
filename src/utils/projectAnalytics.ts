import { Project } from '../types';

export interface EngagementDataPoint {
  date: string;
  visitors: number;
  pageviews: number;
  sessions: number;
  bounceRate: number; // percentage (e.g. 38.5)
  avgDurationSec: number;
  conversions: number;
  conversionRate: number; // percentage (e.g. 3.4)
}

export interface PerformanceDataPoint {
  date: string;
  lcp: number; // seconds (e.g. 1.8)
  inp: number; // ms (e.g. 120)
  cls: number; // score (e.g. 0.04)
  ttfb: number; // ms (e.g. 210)
  fcp: number; // seconds (e.g. 0.9)
  overallScore: number; // 0 - 100
}

export interface ChannelDataPoint {
  name: string;
  value: number;
  color: string;
  conversionRate: number;
}

export interface FunnelDataPoint {
  stage: string;
  count: number;
  percentage: number;
  dropoffRate: number;
  fill: string;
}

export interface DeviceDataPoint {
  device: string;
  sessions: number;
  share: number;
  bounceRate: number;
  conversionRate: number;
}

export interface RegionalLatencyPoint {
  region: string;
  location: string;
  latencyMs: number;
  status: 'optimal' | 'good' | 'fair';
}

export interface ResourcePayloadPoint {
  type: string;
  sizeKb: number;
  requests: number;
  color: string;
}

export interface ProjectAnalyticsSummary {
  totalVisitors: number;
  totalPageviews: number;
  avgBounceRate: number;
  avgSessionDuration: string;
  totalConversions: number;
  avgConversionRate: number;
  avgLcp: number;
  avgInp: number;
  avgCls: number;
  avgTtfb: number;
  avgHealthScore: number;
  engagementSeries: EngagementDataPoint[];
  performanceSeries: PerformanceDataPoint[];
  channels: ChannelDataPoint[];
  funnel: FunnelDataPoint[];
  devices: DeviceDataPoint[];
  regionalLatency: RegionalLatencyPoint[];
  resourcePayload: ResourcePayloadPoint[];
  hourlyTraffic: { hour: string; visitors: number; latency: number }[];
}

// Generate URL-deterministic analytics data for any project
export function getProjectAnalytics(
  project: Project,
  timeRange: '24h' | '7d' | '30d' | '90d' = '30d'
): ProjectAnalyticsSummary {
  // Deterministic seed based on project ID and URL
  const seedString = `${project.id}-${project.url}-${project.name}`;
  let seed = 0;
  for (let i = 0; i < seedString.length; i++) {
    seed = (seed * 31 + seedString.charCodeAt(i)) % 1000000;
  }

  const baseVisitors = 1200 + (seed % 3500);
  const baseConversionRate = 2.4 + ((seed % 30) / 10); // e.g. 2.4% - 5.4%
  const baseHealth = project.audit?.overallHealth || 85;
  const baseLcp = Math.max(1.1, +(3.8 - (baseHealth / 100) * 2.2).toFixed(2));
  const baseInp = Math.max(70, Math.round(280 - (baseHealth / 100) * 170));
  const baseCls = +(0.15 - (baseHealth / 100) * 0.12).toFixed(3);
  const baseTtfb = Math.max(120, Math.round(450 - (baseHealth / 100) * 290));

  const daysCount = timeRange === '24h' ? 24 : timeRange === '7d' ? 7 : timeRange === '30d' ? 30 : 90;
  const engagementSeries: EngagementDataPoint[] = [];
  const performanceSeries: PerformanceDataPoint[] = [];

  const now = new Date();

  for (let i = daysCount - 1; i >= 0; i--) {
    const d = new Date(now);
    let label = '';
    if (timeRange === '24h') {
      d.setHours(d.getHours() - i);
      label = `${d.getHours()}:00`;
    } else {
      d.setDate(d.getDate() - i);
      label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    }

    // Sine wave trend + noise
    const progress = (daysCount - i) / daysCount;
    const wave = Math.sin(i * 0.45) * 0.2;
    const upwardTrend = 1 + progress * 0.35; // growing performance and traffic

    const dayVisitors = Math.round((baseVisitors / (timeRange === '24h' ? 24 : 30)) * (1 + wave) * (0.85 + ((seed * (i + 1)) % 30) / 100));
    const dayPageviews = Math.round(dayVisitors * (2.4 + ((seed * 7 + i) % 15) / 10));
    const daySessions = Math.round(dayVisitors * 1.15);
    const dayBounceRate = Math.max(22, +(42 - progress * 8 + Math.sin(i) * 4).toFixed(1));
    const dayConversions = Math.round(dayVisitors * (baseConversionRate / 100) * (1 + progress * 0.2));
    const dayConvRate = +((dayConversions / Math.max(1, dayVisitors)) * 100).toFixed(2);
    const dayDuration = Math.round(140 + progress * 35 + Math.cos(i) * 20);

    engagementSeries.push({
      date: label,
      visitors: dayVisitors,
      pageviews: dayPageviews,
      sessions: daySessions,
      bounceRate: dayBounceRate,
      avgDurationSec: dayDuration,
      conversions: dayConversions,
      conversionRate: dayConvRate,
    });

    // Performance progression (improving over time with studio optimizations)
    const perfTrend = 1 - progress * 0.3; // values get lower/better
    const dayLcp = +(baseLcp * (0.8 + perfTrend * 0.3) + (Math.sin(i) * 0.1)).toFixed(2);
    const dayInp = Math.round(baseInp * (0.85 + perfTrend * 0.25) + (Math.cos(i) * 8));
    const dayCls = +(baseCls * (0.8 + perfTrend * 0.3)).toFixed(3);
    const dayTtfb = Math.round(baseTtfb * (0.85 + perfTrend * 0.25) + (Math.sin(i * 2) * 12));
    const dayScore = Math.min(99, Math.round(baseHealth + progress * 12 + Math.cos(i) * 2));

    performanceSeries.push({
      date: label,
      lcp: Math.max(0.8, dayLcp),
      inp: Math.max(50, dayInp),
      cls: Math.max(0.01, dayCls),
      ttfb: Math.max(90, dayTtfb),
      fcp: +(dayLcp * 0.55).toFixed(2),
      overallScore: dayScore,
    });
  }

  const totalVisitors = engagementSeries.reduce((acc, curr) => acc + curr.visitors, 0);
  const totalPageviews = engagementSeries.reduce((acc, curr) => acc + curr.pageviews, 0);
  const totalConversions = engagementSeries.reduce((acc, curr) => acc + curr.conversions, 0);
  const avgBounceRate = +(engagementSeries.reduce((acc, curr) => acc + curr.bounceRate, 0) / engagementSeries.length).toFixed(1);
  const avgConversionRate = +((totalConversions / Math.max(1, totalVisitors)) * 100).toFixed(2);
  const avgSec = Math.round(engagementSeries.reduce((acc, curr) => acc + curr.avgDurationSec, 0) / engagementSeries.length);
  const avgSessionDuration = `${Math.floor(avgSec / 60)}m ${avgSec % 60}s`;

  const avgLcp = +(performanceSeries.reduce((acc, curr) => acc + curr.lcp, 0) / performanceSeries.length).toFixed(2);
  const avgInp = Math.round(performanceSeries.reduce((acc, curr) => acc + curr.inp, 0) / performanceSeries.length);
  const avgCls = +(performanceSeries.reduce((acc, curr) => acc + curr.cls, 0) / performanceSeries.length).toFixed(3);
  const avgTtfb = Math.round(performanceSeries.reduce((acc, curr) => acc + curr.ttfb, 0) / performanceSeries.length);
  const avgHealthScore = Math.round(performanceSeries.reduce((acc, curr) => acc + curr.overallScore, 0) / performanceSeries.length);

  // Channels
  const channels: ChannelDataPoint[] = [
    { name: 'Organic Search (Google)', value: Math.round(totalVisitors * 0.44), color: '#6366F1', conversionRate: 3.8 },
    { name: 'Direct Traffic', value: Math.round(totalVisitors * 0.26), color: '#10B981', conversionRate: 4.6 },
    { name: 'Social & Referral', value: Math.round(totalVisitors * 0.16), color: '#F59E0B', conversionRate: 2.2 },
    { name: 'Paid Campaigns', value: Math.round(totalVisitors * 0.10), color: '#EC4899', conversionRate: 5.1 },
    { name: 'Email & CRM', value: Math.round(totalVisitors * 0.04), color: '#8B5CF6', conversionRate: 6.4 },
  ];

  // Funnel
  const imp = totalVisitors * 4;
  const visits = totalVisitors;
  const engaged = Math.round(visits * (1 - avgBounceRate / 100));
  const ctaClicks = Math.round(engaged * 0.38);
  const formStarts = Math.round(ctaClicks * 0.62);
  const conversions = totalConversions;

  const funnel: FunnelDataPoint[] = [
    { stage: '1. Impressions & SERP Views', count: imp, percentage: 100, dropoffRate: 0, fill: '#4F46E5' },
    { stage: '2. URL Landings / Visits', count: visits, percentage: Math.round((visits / imp) * 100), dropoffRate: 75, fill: '#6366F1' },
    { stage: '3. Engaged Sessions (>15s)', count: engaged, percentage: Math.round((engaged / visits) * 100), dropoffRate: avgBounceRate, fill: '#818CF8' },
    { stage: '4. CTA / Pricing Interactions', count: ctaClicks, percentage: Math.round((ctaClicks / engaged) * 100), dropoffRate: 62, fill: '#A5B4FC' },
    { stage: '5. Form / Checkout Initiated', count: formStarts, percentage: Math.round((formStarts / ctaClicks) * 100), dropoffRate: 38, fill: '#F59E0B' },
    { stage: '6. Verified Conversions / Inquiries', count: conversions, percentage: Math.round((conversions / formStarts) * 100), dropoffRate: 25, fill: '#10B981' },
  ];

  // Devices
  const devices: DeviceDataPoint[] = [
    { device: 'Desktop (1440px+)', sessions: Math.round(totalVisitors * 0.54), share: 54, bounceRate: 31.2, conversionRate: 4.8 },
    { device: 'Mobile (iOS & Android)', sessions: Math.round(totalVisitors * 0.40), share: 40, bounceRate: 41.5, conversionRate: 3.1 },
    { device: 'Tablet & iPad', sessions: Math.round(totalVisitors * 0.06), share: 6, bounceRate: 34.0, conversionRate: 3.9 },
  ];

  // Regional Latencies
  const regionalLatency: RegionalLatencyPoint[] = [
    { region: 'US East (N. Virginia)', location: 'AWS / Cloudflare Edge', latencyMs: Math.round(avgTtfb * 0.65), status: 'optimal' },
    { region: 'US West (Oregon)', location: 'Google Cloud Edge', latencyMs: Math.round(avgTtfb * 0.75), status: 'optimal' },
    { region: 'Europe (Frankfurt)', location: 'Fastly CDN PoP', latencyMs: Math.round(avgTtfb * 0.9), status: 'optimal' },
    { region: 'Europe (London)', location: 'Cloudflare Edge', latencyMs: Math.round(avgTtfb * 0.85), status: 'optimal' },
    { region: 'Asia Pacific (Tokyo)', location: 'Vercel Edge Node', latencyMs: Math.round(avgTtfb * 1.15), status: 'good' },
    { region: 'Asia Pacific (Singapore)', location: 'Cloudflare PoP', latencyMs: Math.round(avgTtfb * 1.25), status: 'good' },
    { region: 'Australia (Sydney)', location: 'AWS CloudFront', latencyMs: Math.round(avgTtfb * 1.35), status: 'good' },
    { region: 'South America (São Paulo)', location: 'Edge Node', latencyMs: Math.round(avgTtfb * 1.55), status: 'fair' },
  ];

  // Resource Payload
  const weight = project.audit?.pageWeight || {
    totalKb: 1850,
    jsKb: 540,
    cssKb: 120,
    imagesKb: 1050,
    fontsKb: 80,
    requestsCount: 42,
  };

  const resourcePayload: ResourcePayloadPoint[] = [
    { type: 'Images (WebP/SVG)', sizeKb: weight.imagesKb, requests: Math.round(weight.requestsCount * 0.45), color: '#EC4899' },
    { type: 'JavaScript Bundles', sizeKb: weight.jsKb, requests: Math.round(weight.requestsCount * 0.28), color: '#F59E0B' },
    { type: 'Tailwind / CSS', sizeKb: weight.cssKb, requests: Math.round(weight.requestsCount * 0.12), color: '#6366F1' },
    { type: 'Web Fonts (WOFF2)', sizeKb: weight.fontsKb, requests: Math.round(weight.requestsCount * 0.08), color: '#10B981' },
    { type: 'HTML & API Requests', sizeKb: Math.max(20, weight.totalKb - (weight.imagesKb + weight.jsKb + weight.cssKb + weight.fontsKb)), requests: Math.round(weight.requestsCount * 0.07), color: '#38BDF8' },
  ];

  // Hourly Traffic (24 hours breakdown)
  const hourlyTraffic = Array.from({ length: 24 }).map((_, h) => {
    const isPeak = (h >= 9 && h <= 12) || (h >= 14 && h <= 18);
    const hourlyVis = Math.round((totalVisitors / 28) * (isPeak ? 1.8 : h < 6 ? 0.25 : 0.9) * (0.8 + ((seed + h) % 40) / 100));
    const latency = Math.round(avgTtfb * (isPeak ? 1.15 : 0.9) + (Math.sin(h) * 15));
    return {
      hour: `${h.toString().padStart(2, '0')}:00`,
      visitors: hourlyVis,
      latency,
    };
  });

  return {
    totalVisitors,
    totalPageviews,
    avgBounceRate,
    avgSessionDuration,
    totalConversions,
    avgConversionRate,
    avgLcp,
    avgInp,
    avgCls,
    avgTtfb,
    avgHealthScore,
    engagementSeries,
    performanceSeries,
    channels,
    funnel,
    devices,
    regionalLatency,
    resourcePayload,
    hourlyTraffic,
  };
}
