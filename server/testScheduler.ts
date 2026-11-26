import fs from 'fs';
import path from 'path';
import nodemailer from 'nodemailer';
import { analyzeBatchLinksQa, sanitizeInputUrl } from './linkAnalyzer.js';
import {
  buildSiteOptimizationReport,
  generateTasksFromQaResults,
} from '../src/utils/siteOptimizationBuilder.js';
import {
  canonicalUrlKey,
  dedupeAndFilterLinkResults,
  summarizeLinkAnalysis,
} from '../src/utils/linkAnalysisSummary.js';
import type {
  MultiLinkTestResult,
  SavedLinkList,
  ScheduledProjectRunResult,
  ScheduledTestReport,
  SchedulerProjectSnapshot,
  SchedulerRunProgress,
  TestScheduleConfig,
} from '../src/types/index.js';

const STATE_DIR = process.cwd();
const STATE_FILE = path.resolve(STATE_DIR, '.scheduler-state.json');

interface PersistedSchedulerState {
  config: TestScheduleConfig;
  projects: SchedulerProjectSnapshot[];
  savedLinkLists: SavedLinkList[];
  reports: ScheduledTestReport[];
}

function createDefaultConfig(): TestScheduleConfig {
  const now = new Date().toISOString();
  return {
    id: 'sched-default',
    name: 'All Projects & Links Automated Analysis',
    enabled: false,
    frequency: 'daily',
    customIntervalMinutes: 60,
    runTimeOfDay: '09:00',
    dayOfWeek: 1,
    targetMode: 'projects_and_links',
    projectScope: 'all_active',
    selectedProjectIds: [],
    customLinks: [],
    selectedLinkListIds: [],
    linkTestMode: 'qa_only',
    maxPagesPerProject: 20,
    recipientEmail: '',
    includePdfAttachment: true,
    autoEmailViaSmtp: true,
    autoSyncToProjects: true,
    lastRunAt: null,
    nextRunAt: null,
    updatedAt: now,
  };
}

let state: PersistedSchedulerState = {
  config: createDefaultConfig(),
  projects: [],
  savedLinkLists: [],
  reports: [],
};

let progress: SchedulerRunProgress = {
  isRunning: false,
  currentProjectIndex: 0,
  totalProjects: 0,
  currentProjectName: '',
  phase: 'Idle',
  startedAt: null,
};

let schedulerTimer: NodeJS.Timeout | null = null;

function loadStateFromDisk(): void {
  try {
    if (!STATE_FILE.startsWith(STATE_DIR + path.sep)) return;
    if (!fs.existsSync(STATE_FILE)) return;
    const raw = fs.readFileSync(STATE_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<PersistedSchedulerState>;
    if (parsed.config) {
      state.config = { ...createDefaultConfig(), ...parsed.config };
    }
    if (Array.isArray(parsed.projects)) {
      state.projects = parsed.projects;
    }
    if (Array.isArray(parsed.savedLinkLists)) {
      state.savedLinkLists = parsed.savedLinkLists;
    }
    if (Array.isArray(parsed.reports)) {
      state.reports = parsed.reports.slice(0, 20);
    }
  } catch (err) {
    console.warn('Could not load scheduler state from disk:', err);
  }
}

function saveStateToDisk(): void {
  try {
    if (!STATE_FILE.startsWith(STATE_DIR + path.sep)) return;
    fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2), 'utf-8');
  } catch (err) {
    console.warn('Could not persist scheduler state:', err);
  }
}

export function sanitizeHeaderText(val: string): string {
  return String(val || '')
    .replace(/[\r\n\0]+/g, ' ')
    .trim();
}

export function isValidEmailAddress(email: string): boolean {
  const clean = sanitizeHeaderText(email);
  return /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(clean) && clean.length <= 254;
}

export function isSafePublicHttpUrl(rawUrl: string): boolean {
  try {
    const normalized = sanitizeInputUrl(rawUrl);
    if (!normalized) return false;
    const parsed = new URL(normalized);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return false;
    }
    const host = parsed.hostname.toLowerCase();
    if (
      !host ||
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host === '[::1]' ||
      host.endsWith('.local') ||
      host.endsWith('.internal')
    ) {
      return false;
    }

    // Block private IPv4 ranges
    const ipv4Match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
    if (ipv4Match) {
      const a = Number(ipv4Match[1]);
      const b = Number(ipv4Match[2]);
      if (
        a === 10 ||
        a === 127 ||
        a === 0 ||
        (a === 169 && b === 254) ||
        (a === 172 && b >= 16 && b <= 31) ||
        (a === 192 && b === 168)
      ) {
        return false;
      }
    }

    return true;
  } catch {
    return false;
  }
}

export function computeNextRunAt(config: TestScheduleConfig, fromDate = new Date()): string | null {
  if (!config.enabled) return null;

  const base = new Date(fromDate.getTime());

  if (config.frequency === 'hourly') {
    base.setMinutes(base.getMinutes() + 60);
    return base.toISOString();
  }

  if (config.frequency === 'every_6h') {
    base.setHours(base.getHours() + 6);
    return base.toISOString();
  }

  if (config.frequency === 'custom_minutes') {
    const mins = Math.max(5, Math.min(10080, Number(config.customIntervalMinutes) || 60));
    base.setMinutes(base.getMinutes() + mins);
    return base.toISOString();
  }

  const [hhStr, mmStr] = (config.runTimeOfDay || '09:00').split(':');
  const hh = Math.max(0, Math.min(23, Number(hhStr) || 9));
  const mm = Math.max(0, Math.min(59, Number(mmStr) || 0));

  if (config.frequency === 'daily') {
    const next = new Date(base);
    next.setHours(hh, mm, 0, 0);
    if (next.getTime() <= base.getTime() + 10000) {
      next.setDate(next.getDate() + 1);
    }
    return next.toISOString();
  }

  if (config.frequency === 'weekly') {
    const targetDay = Math.max(0, Math.min(6, Number(config.dayOfWeek) || 1));
    const next = new Date(base);
    next.setHours(hh, mm, 0, 0);
    let diff = (targetDay - next.getDay() + 7) % 7;
    if (diff === 0 && next.getTime() <= base.getTime() + 10000) {
      diff = 7;
    }
    next.setDate(next.getDate() + diff);
    return next.toISOString();
  }

  return null;
}

export function isSmtpConfigured(): boolean {
  return Boolean(
    process.env.SMTP_HOST &&
      process.env.SMTP_USER &&
      process.env.SMTP_PASS
  );
}

export function getSchedulerState() {
  return {
    config: state.config,
    reports: state.reports,
    projectsCount: state.projects.length,
    progress,
    smtpConfigured: isSmtpConfigured(),
  };
}

export function syncSchedulerProjects(
  projects: SchedulerProjectSnapshot[],
  savedLinkLists?: SavedLinkList[]
): void {
  state.projects = (projects || []).map((p) => ({
    id: String(p.id),
    name: String(p.name || 'Project'),
    clientName: String(p.clientName || ''),
    url: String(p.url || ''),
    stage: p.stage,
  }));
  if (Array.isArray(savedLinkLists)) {
    state.savedLinkLists = savedLinkLists;
  }
  saveStateToDisk();
}

export function resolveEligibleSchedulerTargets(
  cfg: TestScheduleConfig,
  projects: SchedulerProjectSnapshot[],
  savedLinkLists: SavedLinkList[]
): {
  candidateProjects: SchedulerProjectSnapshot[];
  candidateLinks: string[];
} {
  const mode = cfg.targetMode || 'projects_and_links';
  const includeProjects = mode === 'projects_only' || mode === 'projects_and_links';
  const includeLinks = mode === 'links_only' || mode === 'projects_and_links';

  const seenKeys = new Set<string>();
  const candidateProjects: SchedulerProjectSnapshot[] = [];

  if (includeProjects) {
    for (const p of projects || []) {
      if (!p.url || !isSafePublicHttpUrl(p.url)) continue;
      if (p.url.includes('example.com')) continue;
      if (cfg.projectScope === 'all_active' && p.stage === 'Delivered') continue;
      if (cfg.projectScope === 'selected' && !cfg.selectedProjectIds.includes(p.id)) continue;

      const normalized = sanitizeInputUrl(p.url);
      const key = canonicalUrlKey(normalized);
      if (!key || seenKeys.has(key)) continue;
      seenKeys.add(key);
      candidateProjects.push({ ...p, url: normalized });
    }
  }

  const candidateLinks: string[] = [];
  if (includeLinks) {
    const addLinkIfUnique = (raw: string) => {
      if (candidateLinks.length >= 50) return;
      const normalized = sanitizeInputUrl(raw);
      if (!normalized || !isSafePublicHttpUrl(normalized) || normalized.includes('example.com')) {
        return;
      }
      const key = canonicalUrlKey(normalized);
      if (!key || seenKeys.has(key)) return;
      seenKeys.add(key);
      candidateLinks.push(normalized);
    };

    for (const raw of cfg.customLinks || []) {
      addLinkIfUnique(raw);
    }
    for (const list of savedLinkLists || []) {
      if (!(cfg.selectedLinkListIds || []).includes(list.id)) continue;
      for (const raw of list.urls || []) {
        addLinkIfUnique(raw);
      }
    }
  }

  return {
    candidateProjects,
    candidateLinks,
  };
}

export function updateScheduleConfig(
  incoming: Partial<TestScheduleConfig>,
  projects?: SchedulerProjectSnapshot[],
  savedLinkLists?: SavedLinkList[]
): TestScheduleConfig {
  if (Array.isArray(projects) || Array.isArray(savedLinkLists)) {
    syncSchedulerProjects(projects ?? state.projects, savedLinkLists);
  }

  const merged: TestScheduleConfig = {
    ...state.config,
    ...incoming,
    updatedAt: new Date().toISOString(),
  };

  merged.nextRunAt = merged.enabled ? computeNextRunAt(merged, new Date()) : null;
  state.config = merged;
  saveStateToDisk();
  return merged;
}

export function deleteScheduledReport(reportId: string): boolean {
  const before = state.reports.length;
  state.reports = state.reports.filter((r) => r.id !== reportId);
  if (state.reports.length !== before) {
    saveStateToDisk();
    return true;
  }
  return false;
}

export function updateScheduledReportEmailStatus(
  reportId: string,
  status: ScheduledTestReport['emailStatus'],
  recipient?: string,
  error?: string
): ScheduledTestReport | null {
  let updated: ScheduledTestReport | null = null;
  state.reports = state.reports.map((r) => {
    if (r.id !== reportId) return r;
    updated = {
      ...r,
      emailStatus: status,
      emailRecipient: recipient || r.emailRecipient,
      emailSentAt:
        status === 'sent_gmail' || status === 'sent_smtp'
          ? new Date().toISOString()
          : r.emailSentAt,
      emailError: error,
    };
    return updated;
  });
  if (updated) saveStateToDisk();
  return updated;
}

function escapeHtmlStr(raw: string): string {
  return String(raw || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildReportEmailHtmlAndText(
  report: ScheduledTestReport,
  agencyName = 'Web Studio Workspace'
): { subject: string; htmlBody: string; textBody: string } {
  const uniqueResults = dedupeAndFilterLinkResults(
    report.projectResults.flatMap((p) => p.results || [])
  );
  const summaries = uniqueResults.map((r) => ({ s: summarizeLinkAnalysis(r) }));
  const analyzedKeys = new Set(uniqueResults.map((r) => canonicalUrlKey(r.inputUrl)));
  const groupErrors = report.projectResults.filter(
    (p) =>
      p.error &&
      p.results.length === 0 &&
      isSafePublicHttpUrl(p.url) &&
      !p.url.includes('example.com') &&
      !analyzedKeys.has(canonicalUrlKey(p.url))
  );
  const passedCount = summaries.filter((x) => x.s.passed).length;
  const failedItems = summaries.filter((x) => !x.s.passed);
  const failedCount = failedItems.length + groupErrors.length;

  const subject = sanitizeHeaderText(
    `[${agencyName}] QA Analysis Report — ${passedCount} Pass, ${failedCount} Fail (${summaries.length + groupErrors.length} Links)`
  );

  const summaryRowsHtml = [
    ...summaries.map(({ s }) => {
      const badgeColor = s.passed ? '#16a34a' : '#dc2626';
      const ctaText =
        s.redirects.mode === 'same' && s.redirects.sameUrl
          ? `Same &rarr; <a href="${escapeHtmlStr(s.redirects.sameUrl)}" style="color:#2563eb;">${escapeHtmlStr(s.redirects.sameUrl)}</a>`
          : s.redirects.mode === 'different'
          ? `Different (${s.redirects.differentUrls.length} links)`
          : 'No redirect';

      const issueParts: string[] = [];
      if (s.hostingAlert) issueParts.push('Hosting Alert');
      if (s.redirects.brokenCtas.length > 0) issueParts.push(`${s.redirects.brokenCtas.length} Dead CTA`);
      if (s.brokenImages.length > 0) issueParts.push(`${s.brokenImages.length} Broken Img`);
      if (s.codeBugs.length > 0) issueParts.push(`${s.codeBugs.length} Code Bug`);

      return `<tr>
        <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;"><a href="${escapeHtmlStr(s.url)}" style="color:#0f172a;font-weight:600;text-decoration:none;">${escapeHtmlStr(s.url)}</a></td>
        <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;font-weight:700;color:${badgeColor};">${s.statusLabel}</td>
        <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;">${ctaText}</td>
        <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;">${s.passed ? 'PASS (All OK)' : escapeHtmlStr(issueParts.join(' | ') || 'Warning')}</td>
      </tr>`;
    }),
    ...groupErrors.map(
      (g) => `<tr>
        <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;"><strong>${escapeHtmlStr(g.url)}</strong></td>
        <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;font-weight:700;color:#dc2626;">FAIL</td>
        <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;">-</td>
        <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;color:#dc2626;">${escapeHtmlStr(g.error || 'Unreachable')}</td>
      </tr>`
    ),
  ].join('\n');

  const failedBlocksHtml =
    failedItems.length === 0 && groupErrors.length === 0
      ? '<p style="color:#16a34a;font-size:13px;font-weight:600;">All analyzed links passed (Hosting online, CTA redirects valid, 0 broken images, 0 code bugs).</p>'
      : [
          ...groupErrors.map(
            (g) => `<div style="margin-top:12px;border:1px solid #fecaca;background:#fef2f2;border-radius:8px;padding:12px;">
              <strong>${escapeHtmlStr(g.url)}</strong>
              <p style="margin:4px 0 0;color:#dc2626;font-size:12.5px;">Domain / Hosting Alert: ${escapeHtmlStr(g.error || 'Host unreachable')}</p>
            </div>`
          ),
          ...failedItems.map(({ s }) => {
            const redirectHtml =
              s.redirects.mode === 'same' && s.redirects.sameUrl
                ? `<div><strong>CTA Redirect (All Same):</strong> ${escapeHtmlStr(s.redirects.sameUrl)}</div>`
                : s.redirects.mode === 'different'
                ? `<div><strong>CTA Redirects (Different Links):</strong><ul style="margin:4px 0 0 18px;padding:0;">${s.redirects.differentUrls
                    .map((d) => `<li>${escapeHtmlStr(d.url)}</li>`)
                    .join('')}</ul></div>`
                : '<div><strong>CTA Redirect:</strong> None</div>';

            const deadCtaHtml =
              s.redirects.brokenCtas.length > 0
                ? `<div><strong>Broken / Missing CTAs:</strong> ${escapeHtmlStr(
                    s.redirects.brokenCtas.map((c) => `${c.text} (${c.note})`).join('; ')
                  )}</div>`
                : '';

            const brokenImgHtml =
              s.brokenImages.length > 0
                ? `<div><strong>Broken Images (${s.brokenImages.length}):</strong><ul style="margin:4px 0 0 18px;padding:0;">${s.brokenImages
                    .map((img) => `<li>${escapeHtmlStr(img.url)} (${escapeHtmlStr(img.reason)})</li>`)
                    .join('')}</ul></div>`
                : '';

            const codeBugHtml =
              s.codeBugs.length > 0
                ? `<div><strong>Page Code Bugs (${s.codeBugs.length}):</strong><ul style="margin:4px 0 0 18px;padding:0;">${s.codeBugs
                    .map((b) => `<li>[${escapeHtmlStr(b.type)}] ${escapeHtmlStr(b.message)}</li>`)
                    .join('')}</ul></div>`
                : '';

            return `<div style="margin-top:12px;border:1px solid #e2e8f0;border-radius:8px;padding:12px;font-size:12.5px;line-height:1.5;">
              <div style="font-weight:700;color:#dc2626;margin-bottom:4px;">FAIL — ${escapeHtmlStr(s.url)}</div>
              ${s.hostingAlert ? `<div style="color:#dc2626;font-weight:600;">Domain / Hosting Alert: ${escapeHtmlStr(s.hostingAlert)}</div>` : ''}
              ${redirectHtml}
              ${deadCtaHtml}
              ${brokenImgHtml}
              ${codeBugHtml}
            </div>`;
          }),
        ].join('\n');

  const htmlBody = `<!DOCTYPE html>
<html>
<body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;background:#f8fafc;color:#0f172a;margin:0;padding:24px;">
  <div style="max-width:780px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;">
    <div style="background:#0f172a;color:#f8fafc;padding:20px 24px;">
      <div style="font-size:12px;color:#94a3b8;">${escapeHtmlStr(agencyName)} · Automated QA Schedule</div>
      <h1 style="margin:6px 0 4px;font-size:18px;">${escapeHtmlStr(report.scheduleName)}</h1>
      <div style="font-size:12.5px;color:#cbd5e1;">${escapeHtmlStr(new Date(report.completedAt).toLocaleString())} · Tested: ${summaries.length + groupErrors.length} · Pass: ${passedCount} · Fail: ${failedCount}</div>
    </div>
    <div style="padding:20px 24px;">
      <h2 style="font-size:14px;margin:0 0 10px;">1. All Links Summary</h2>
      <table style="width:100%;border-collapse:collapse;font-size:12.5px;">
        <thead>
          <tr style="background:#f1f5f9;color:#334155;text-align:left;">
            <th style="padding:8px 10px;">Link</th>
            <th style="padding:8px 10px;">Result</th>
            <th style="padding:8px 10px;">CTA Redirect</th>
            <th style="padding:8px 10px;">Summary</th>
          </tr>
        </thead>
        <tbody>${summaryRowsHtml}</tbody>
      </table>
      <h2 style="font-size:14px;margin:20px 0 8px;">2. Failed Links — Issue Details</h2>
      ${failedBlocksHtml}
    </div>
  </div>
</body>
</html>`;

  const textLines = [
    `${agencyName} — ${report.scheduleName}`,
    `Completed: ${new Date(report.completedAt).toLocaleString()}`,
    `Tested: ${summaries.length + groupErrors.length} | Pass: ${passedCount} | Fail: ${failedCount}`,
    '',
    ...(failedItems.length > 0
      ? [
          'Failed Links:',
          ...failedItems.map(
            ({ s }) =>
              `- FAIL: ${s.url} | Hosting: ${s.hostingAlert || 'OK'} | Broken Imgs: ${s.brokenImages.length} | Code Bugs: ${s.codeBugs.length}`
          ),
        ]
      : ['All analyzed links PASSED.']),
  ];

  return {
    subject,
    htmlBody,
    textBody: textLines.join('\n'),
  };
}

export async function sendScheduledReportViaSmtp(
  reportId: string,
  recipientEmail: string,
  agencyName?: string
): Promise<{ success: boolean; error?: string }> {
  const report = state.reports.find((r) => r.id === reportId);
  if (!report) {
    return { success: false, error: 'Report not found' };
  }
  if (!isValidEmailAddress(recipientEmail)) {
    return { success: false, error: 'Invalid recipient email address' };
  }
  if (!isSmtpConfigured()) {
    return {
      success: false,
      error: 'Server SMTP credentials (SMTP_HOST, SMTP_USER, SMTP_PASS) are not configured. Use Gmail delivery instead.',
    };
  }

  try {
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: Number(process.env.SMTP_PORT || 587) === 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    const { subject, htmlBody, textBody } = buildReportEmailHtmlAndText(report, agencyName);
    const fromAddr = sanitizeHeaderText(process.env.SMTP_FROM || process.env.SMTP_USER || '');

    await transporter.sendMail({
      from: fromAddr,
      to: sanitizeHeaderText(recipientEmail),
      subject,
      text: textBody,
      html: htmlBody,
    });

    updateScheduledReportEmailStatus(report.id, 'sent_smtp', recipientEmail);
    return { success: true };
  } catch (err: any) {
    const msg = err?.message || 'SMTP delivery failed';
    updateScheduledReportEmailStatus(report.id, 'failed', recipientEmail, msg);
    return { success: false, error: msg };
  }
}

export async function sendRawMimeViaGmailApi(options: {
  accessToken: string;
  to: string;
  subject: string;
  htmlBody: string;
  textBody: string;
  pdfBase64?: string;
  pdfFilename?: string;
  htmlAttachment?: string;
  htmlFilename?: string;
}): Promise<{ messageId?: string }> {
  const cleanTo = sanitizeHeaderText(options.to);
  if (!isValidEmailAddress(cleanTo)) {
    throw new Error('Invalid recipient email address.');
  }

  const cleanSubject = sanitizeHeaderText(options.subject);
  const boundaryMixed = `=_mixed_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const boundaryAlt = `=_alt_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  const lines: string[] = [
    `To: ${cleanTo}`,
    `Subject: =?UTF-8?B?${Buffer.from(cleanSubject, 'utf-8').toString('base64')}?=`,
    'MIME-Version: 1.0',
    `Content-Type: multipart/mixed; boundary="${boundaryMixed}"`,
    '',
    `--${boundaryMixed}`,
    `Content-Type: multipart/alternative; boundary="${boundaryAlt}"`,
    '',
    `--${boundaryAlt}`,
    'Content-Type: text/plain; charset="UTF-8"',
    'Content-Transfer-Encoding: base64',
    '',
    Buffer.from(options.textBody || '', 'utf-8').toString('base64'),
    '',
    `--${boundaryAlt}`,
    'Content-Type: text/html; charset="UTF-8"',
    'Content-Transfer-Encoding: base64',
    '',
    Buffer.from(options.htmlBody || '', 'utf-8').toString('base64'),
    '',
    `--${boundaryAlt}--`,
  ];

  if (options.pdfBase64) {
    const cleanFilename = sanitizeHeaderText(options.pdfFilename || 'scheduled-qa-report.pdf').replace(/"/g, '');
    const cleanPdfB64 = options.pdfBase64.replace(/^data:application\/pdf[^,]*,/, '').replace(/\s+/g, '');
    lines.push(
      `--${boundaryMixed}`,
      `Content-Type: application/pdf; name="${cleanFilename}"`,
      'Content-Transfer-Encoding: base64',
      `Content-Disposition: attachment; filename="${cleanFilename}"`,
      '',
      cleanPdfB64
    );
  }

  if (options.htmlAttachment) {
    const cleanHtmlFilename = sanitizeHeaderText(
      options.htmlFilename || 'scheduled-qa-report.html'
    ).replace(/"/g, '');
    lines.push(
      `--${boundaryMixed}`,
      `Content-Type: text/html; charset="UTF-8"; name="${cleanHtmlFilename}"`,
      'Content-Transfer-Encoding: base64',
      `Content-Disposition: attachment; filename="${cleanHtmlFilename}"`,
      '',
      Buffer.from(options.htmlAttachment, 'utf-8').toString('base64')
    );
  }

  lines.push(`--${boundaryMixed}--`, '');

  const rawMime = lines.join('\r\n');
  const rawBase64Url = Buffer.from(rawMime, 'utf-8')
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

  const gmailRes = await fetch(
    'https://gmail.googleapis.com/gmail/v1/users/me/messages/send',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${options.accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ raw: rawBase64Url }),
    }
  );

  if (!gmailRes.ok) {
    const errText = await gmailRes.text().catch(() => '');
    throw new Error(`Gmail API error (${gmailRes.status}): ${errText || gmailRes.statusText}`);
  }

  const json = (await gmailRes.json()) as { id?: string };
  return { messageId: json.id };
}

export async function executeScheduledCrawlAndAnalyze(
  trigger: 'manual' | 'scheduled',
  overrideProjects?: SchedulerProjectSnapshot[],
  overrideLinkLists?: SavedLinkList[]
): Promise<ScheduledTestReport> {
  if (progress.isRunning) {
    throw new Error('A scheduled analysis run is already in progress.');
  }

  if (Array.isArray(overrideProjects) || Array.isArray(overrideLinkLists)) {
    syncSchedulerProjects(overrideProjects ?? state.projects, overrideLinkLists);
  }

  const cfg = state.config;
  const { candidateProjects, candidateLinks } = resolveEligibleSchedulerTargets(
    cfg,
    state.projects,
    state.savedLinkLists
  );

  if (candidateProjects.length === 0 && candidateLinks.length === 0) {
    throw new Error(
      'No eligible projects or public URLs found for this schedule. Add a project URL or enter multiple links first.'
    );
  }

  const startedAt = new Date().toISOString();
  const startMs = Date.now();
  const totalSteps = candidateProjects.length + (candidateLinks.length > 0 ? 1 : 0);

  progress = {
    isRunning: true,
    currentProjectIndex: 0,
    totalProjects: totalSteps,
    currentProjectName: candidateProjects[0]?.name || candidateLinks[0] || 'Links',
    phase: 'Starting direct link analysis...',
    startedAt,
  };

  const projectResults: ScheduledProjectRunResult[] = [];
  let stepCounter = 0;

  try {
    // 1. Analyze scoped Project URLs directly (no domain crawling)
    for (let i = 0; i < candidateProjects.length; i++) {
      const proj = candidateProjects[i];
      stepCounter++;
      progress = {
        isRunning: true,
        currentProjectIndex: stepCounter,
        totalProjects: totalSteps,
        currentProjectName: proj.name,
        phase: `Analyzing ${proj.url}...`,
        startedAt,
      };

      try {
        const batchResults: MultiLinkTestResult[] = await analyzeBatchLinksQa([proj.url]);
        const opt = buildSiteOptimizationReport(batchResults);
        const tasks = generateTasksFromQaResults(batchResults);

        projectResults.push({
          projectId: proj.id,
          sourceType: 'project',
          projectName: proj.name,
          clientName: proj.clientName,
          url: proj.url,
          crawledPagesCount: batchResults.length,
          analyzedPagesCount: batchResults.length,
          overallScore: opt.overallScore,
          grade: opt.grade,
          hostingSslScore: opt.hostingSslScore,
          ctaScore: opt.ctaScore,
          mediaLayoutScore: opt.mediaLayoutScore,
          codeScore: opt.codeScore,
          seoAltScore: opt.seoAltScore,
          passCount: opt.passCount,
          warningCount: opt.warningCount,
          failCount: opt.failCount,
          brokenCtasCount: opt.totals.brokenCtas,
          brokenImagesCount: opt.totals.brokenImages,
          codeErrorsCount:
            opt.totals.brokenCss +
            opt.totals.brokenJs +
            opt.totals.inlineJsErrors +
            opt.totals.cssErrors,
          pages: [
            {
              url: proj.url,
              title: batchResults[0]?.pageTitle || proj.name,
              source: 'crawl' as const,
              depth: 0,
            },
          ],
          results: batchResults,
          tasks,
        });
      } catch (err: any) {
        projectResults.push({
          projectId: proj.id,
          sourceType: 'project',
          projectName: proj.name,
          clientName: proj.clientName,
          url: proj.url,
          crawledPagesCount: 0,
          analyzedPagesCount: 0,
          overallScore: 0,
          grade: 'F',
          hostingSslScore: 0,
          ctaScore: 0,
          mediaLayoutScore: 0,
          codeScore: 0,
          seoAltScore: 0,
          passCount: 0,
          warningCount: 0,
          failCount: 1,
          brokenCtasCount: 0,
          brokenImagesCount: 0,
          codeErrorsCount: 0,
          pages: [],
          results: [],
          tasks: [],
          error: err?.message || 'Failed to analyze URL',
        });
      }
    }

    // 2. Analyze Multiple Custom Links & Saved Link Lists directly (no domain crawling)
    if (candidateLinks.length > 0) {
      stepCounter++;
      progress = {
        isRunning: true,
        currentProjectIndex: stepCounter,
        totalProjects: totalSteps,
        currentProjectName: `Analyzed Links (${candidateLinks.length})`,
        phase: `Analyzing ${candidateLinks.length} unique link(s)...`,
        startedAt,
      };

      try {
        const batchResults = await analyzeBatchLinksQa(candidateLinks);
        const opt = buildSiteOptimizationReport(batchResults);
        const tasks = generateTasksFromQaResults(batchResults);

        projectResults.push({
          projectId: 'custom-links-batch',
          sourceType: 'custom_links',
          projectName: `Analyzed Links (${candidateLinks.length})`,
          clientName: 'Custom & Saved Link Lists',
          url: candidateLinks[0],
          crawledPagesCount: candidateLinks.length,
          analyzedPagesCount: batchResults.length,
          overallScore: opt.overallScore,
          grade: opt.grade,
          hostingSslScore: opt.hostingSslScore,
          ctaScore: opt.ctaScore,
          mediaLayoutScore: opt.mediaLayoutScore,
          codeScore: opt.codeScore,
          seoAltScore: opt.seoAltScore,
          passCount: opt.passCount,
          warningCount: opt.warningCount,
          failCount: opt.failCount,
          brokenCtasCount: opt.totals.brokenCtas,
          brokenImagesCount: opt.totals.brokenImages,
          codeErrorsCount:
            opt.totals.brokenCss +
            opt.totals.brokenJs +
            opt.totals.inlineJsErrors +
            opt.totals.cssErrors,
          pages: candidateLinks.map((u) => ({
            url: u,
            title: u,
            source: 'crawl' as const,
            depth: 0,
          })),
          results: batchResults,
          tasks,
        });
      } catch (err: any) {
        projectResults.push({
          projectId: 'custom-links-batch',
          sourceType: 'custom_links',
          projectName: `Analyzed Links (${candidateLinks.length})`,
          clientName: 'Custom & Saved Link Lists',
          url: candidateLinks[0],
          crawledPagesCount: candidateLinks.length,
          analyzedPagesCount: 0,
          overallScore: 0,
          grade: 'F',
          hostingSslScore: 0,
          ctaScore: 0,
          mediaLayoutScore: 0,
          codeScore: 0,
          seoAltScore: 0,
          passCount: 0,
          warningCount: 0,
          failCount: candidateLinks.length,
          brokenCtasCount: 0,
          brokenImagesCount: 0,
          codeErrorsCount: 0,
          pages: [],
          results: [],
          tasks: [],
          error: err?.message || 'Failed to analyze links',
        });
      }
    }

    const completedAt = new Date().toISOString();
    const durationMs = Date.now() - startMs;
    const totalPagesCrawled = projectResults.reduce((s, p) => s + p.crawledPagesCount, 0);
    const totalPagesAnalyzed = projectResults.reduce((s, p) => s + p.analyzedPagesCount, 0);
    const totalPass = projectResults.reduce((s, p) => s + p.passCount, 0);
    const totalWarning = projectResults.reduce((s, p) => s + p.warningCount, 0);
    const totalFail = projectResults.reduce((s, p) => s + p.failCount, 0);
    const totalOpenTasks = projectResults.reduce(
      (s, p) => s + p.tasks.filter((t) => t.status !== 'done').length,
      0
    );
    const validScoreProjects = projectResults.filter((p) => !p.error);
    const aggregateScore =
      validScoreProjects.length > 0
        ? Math.round(
            validScoreProjects.reduce((s, p) => s + p.overallScore, 0) /
              validScoreProjects.length
          )
        : 0;

    const failedProjectsCount = projectResults.filter((p) => Boolean(p.error)).length;
    const status: ScheduledTestReport['status'] =
      failedProjectsCount === 0
        ? 'completed'
        : failedProjectsCount < projectResults.length
        ? 'partial'
        : 'failed';

    const report: ScheduledTestReport = {
      id: `sched-rep-${Date.now()}`,
      scheduleId: cfg.id,
      scheduleName: cfg.name,
      triggeredBy: trigger,
      startedAt,
      completedAt,
      durationMs,
      status,
      totalProjects: projectResults.length,
      totalPagesCrawled,
      totalPagesAnalyzed,
      aggregateScore,
      totalPass,
      totalWarning,
      totalFail,
      totalOpenTasks,
      projectResults,
      emailStatus:
        cfg.recipientEmail && isValidEmailAddress(cfg.recipientEmail)
          ? 'pending_confirmation'
          : 'not_sent',
      emailRecipient: cfg.recipientEmail || undefined,
    };

    state.reports = [report, ...state.reports].slice(0, 20);
    state.config = {
      ...state.config,
      lastRunAt: completedAt,
      nextRunAt: state.config.enabled
        ? computeNextRunAt(state.config, new Date())
        : null,
      updatedAt: completedAt,
    };
    saveStateToDisk();

    if (
      cfg.autoEmailViaSmtp &&
      isSmtpConfigured() &&
      cfg.recipientEmail &&
      isValidEmailAddress(cfg.recipientEmail)
    ) {
      await sendScheduledReportViaSmtp(report.id, cfg.recipientEmail);
    }

    return state.reports[0];
  } finally {
    progress = {
      isRunning: false,
      currentProjectIndex: 0,
      totalProjects: 0,
      currentProjectName: '',
      phase: 'Idle',
      startedAt: null,
    };
  }
}

export function startBackgroundScheduler(): void {
  loadStateFromDisk();

  if (schedulerTimer) {
    clearInterval(schedulerTimer);
  }

  schedulerTimer = setInterval(() => {
    const cfg = state.config;
    if (!cfg.enabled || !cfg.nextRunAt || progress.isRunning) return;

    const dueMs = new Date(cfg.nextRunAt).getTime();
    if (!Number.isFinite(dueMs) || Date.now() < dueMs) return;

    // Advance nextRunAt immediately to prevent duplicate ticks
    state.config = {
      ...state.config,
      nextRunAt: computeNextRunAt(state.config, new Date(Date.now() + 60000)),
    };
    saveStateToDisk();

    executeScheduledCrawlAndAnalyze('scheduled').catch((err) => {
      console.error('Background scheduled crawl failed:', err);
    });
  }, 30000);
}
