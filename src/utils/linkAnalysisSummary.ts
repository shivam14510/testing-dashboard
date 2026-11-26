import { MultiLinkTestResult } from '../types';

export interface LinkRedirectSummary {
  hasAnyCta: boolean;
  isRedirecting: boolean;
  mode: 'same' | 'different' | 'none';
  sameUrl: string | null;
  differentUrls: { url: string; ctas: string[] }[];
  brokenCtas: { text: string; note: string }[];
}

export interface ConciseLinkAnalysis {
  url: string;
  title: string;
  passed: boolean;
  statusLabel: 'PASS' | 'FAIL';
  httpStatus: number | null;
  hostingAlert: string | null;
  redirects: LinkRedirectSummary;
  brokenImages: { url: string; reason: string }[];
  codeBugs: { type: string; source: string; message: string }[];
}

export function isValidReportHttpUrl(raw: string): boolean {
  const trimmed = (raw || '').trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (!host || !host.includes('.') || host === 'example.com' || host.endsWith('.example.com')) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function canonicalUrlKey(raw: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    const path = parsed.pathname.replace(/\/+$/, '') || '';
    return `${parsed.protocol.toLowerCase()}//${host}${path}${parsed.search}`;
  } catch {
    return trimmed.toLowerCase().replace(/\/+$/, '');
  }
}

export function dedupeAndFilterLinkResults(
  results: MultiLinkTestResult[]
): MultiLinkTestResult[] {
  const seen = new Set<string>();
  const clean: MultiLinkTestResult[] = [];
  for (const r of results || []) {
    if (!isValidReportHttpUrl(r.inputUrl)) continue;
    const key = canonicalUrlKey(r.inputUrl);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    clean.push(r);
  }
  return clean;
}

export function summarizeLinkAnalysis(r: MultiLinkTestResult): ConciseLinkAnalysis {
  const urlToCtas = new Map<string, { displayUrl: string; ctas: Set<string> }>();
  const brokenCtaSeen = new Set<string>();
  const brokenCtas: { text: string; note: string }[] = [];

  for (const cta of r.ctaSummary.items) {
    if (!cta.hasLink || cta.status === 'fail') {
      const text = (cta.text || 'Button / Link').trim();
      const note = (cta.note || 'Broken or missing redirect link').trim();
      const key = `${text.toLowerCase()}|${note.toLowerCase()}`;
      if (!brokenCtaSeen.has(key)) {
        brokenCtaSeen.add(key);
        brokenCtas.push({ text, note });
      }
    }

    const dest = (cta.finalUrl || cta.resolvedUrl || '').trim();
    if (!cta.hasLink || !dest || !isValidReportHttpUrl(dest)) continue;

    const key = canonicalUrlKey(dest);
    if (!key) continue;
    if (!urlToCtas.has(key)) {
      urlToCtas.set(key, { displayUrl: dest, ctas: new Set() });
    }
    if (cta.text) {
      urlToCtas.get(key)!.ctas.add(cta.text.trim());
    }
  }

  const differentUrls = Array.from(urlToCtas.values()).map((entry) => ({
    url: entry.displayUrl,
    ctas: Array.from(entry.ctas),
  }));

  const mode: LinkRedirectSummary['mode'] =
    differentUrls.length === 0
      ? 'none'
      : differentUrls.length === 1
      ? 'same'
      : 'different';

  const sameUrl = mode === 'same' ? differentUrls[0].url : null;
  const isRedirecting = r.ctaSummary.redirectingCount > 0 || differentUrls.length > 0;

  let hostingAlert: string | null = null;
  if (!r.domainHosting.hostingAvailable || r.domainHosting.domainAvailable) {
    hostingAlert = `${r.domainHosting.domainStatus} · Hosting ${r.domainHosting.hostingStatus}${
      r.fetchError ? ` (${r.fetchError})` : ''
    }`;
  } else if (r.httpStatus !== null && r.httpStatus >= 400) {
    hostingAlert = `Site returned HTTP ${r.httpStatus} (${r.domainHosting.hostingStatus})`;
  } else if (!r.domainHosting.sslValid) {
    hostingAlert = 'SSL / HTTPS not active — page loaded without valid SSL';
  }

  const brokenImgSeen = new Set<string>();
  const brokenImages: { url: string; reason: string }[] = [];
  for (const img of r.imageSummary.items) {
    if (img.loaded) continue;
    const rawImgUrl = (img.url || '').trim();
    if (!rawImgUrl || rawImgUrl === '(missing src)') continue;
    const imgKey = canonicalUrlKey(rawImgUrl) || rawImgUrl.toLowerCase();
    if (brokenImgSeen.has(imgKey)) continue;
    brokenImgSeen.add(imgKey);
    brokenImages.push({
      url: rawImgUrl,
      reason:
        img.errorReason ||
        (img.statusCode ? `HTTP ${img.statusCode}` : 'Image failed to load'),
    });
  }

  const bugSeen = new Set<string>();
  const codeBugs: { type: string; source: string; message: string }[] = [];
  for (const e of r.codeSummary.errors) {
    const key = `${e.type}|${e.message}`.toLowerCase();
    if (bugSeen.has(key)) continue;
    bugSeen.add(key);
    codeBugs.push({ type: e.type, source: e.source, message: e.message });
  }
  for (const s of r.imageSummary.sectionErrors) {
    const msg = `${s.errorCodeOrType}: ${s.snippet}`;
    const key = `DOM|${msg}`.toLowerCase();
    if (bugSeen.has(key)) continue;
    bugSeen.add(key);
    codeBugs.push({ type: 'DOM', source: s.section, message: msg });
  }

  const hasIssues =
    Boolean(hostingAlert) ||
    brokenCtas.length > 0 ||
    brokenImages.length > 0 ||
    codeBugs.length > 0 ||
    r.overallStatus !== 'pass';

  return {
    url: r.inputUrl,
    title: r.pageTitle || r.domainHosting.hostname || r.inputUrl,
    passed: !hasIssues,
    statusLabel: hasIssues ? 'FAIL' : 'PASS',
    httpStatus: r.httpStatus,
    hostingAlert,
    redirects: {
      hasAnyCta: r.ctaSummary.total > 0,
      isRedirecting,
      mode,
      sameUrl,
      differentUrls,
      brokenCtas,
    },
    brokenImages,
    codeBugs,
  };
}
