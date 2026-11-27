import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { AgencyBranding, ScheduledTestReport } from '../types';
import {
  canonicalUrlKey,
  ConciseLinkAnalysis,
  dedupeAndFilterLinkResults,
  isValidReportHttpUrl,
  summarizeLinkAnalysis,
} from './linkAnalysisSummary';

function truncateStr(val: string, maxLen: number): string {
  if (!val) return '';
  return val.length > maxLen ? val.slice(0, maxLen - 3) + '...' : val;
}

function getLastTableY(doc: jsPDF, fallbackY: number): number {
  const lastTable = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable;
  return lastTable?.finalY ?? fallbackY;
}

function ensureSpace(doc: jsPDF, currentY: number, neededHeight: number): number {
  const pageHeight = doc.internal.pageSize.getHeight();
  if (currentY + neededHeight > pageHeight - 16) {
    doc.addPage();
    return 18;
  }
  return currentY;
}

function escapeHtml(raw: string): string {
  return String(raw || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

interface ReportLinkRow {
  summary: ConciseLinkAnalysis;
}

function collectAllLinkSummaries(report: ScheduledTestReport): {
  rows: ReportLinkRow[];
  groupErrors: { url: string; error: string }[];
  passedCount: number;
  failedCount: number;
} {
  const uniqueResults = dedupeAndFilterLinkResults(
    report.projectResults.flatMap((p) => p.results || [])
  );
  const rows: ReportLinkRow[] = uniqueResults.map((r) => ({
    summary: summarizeLinkAnalysis(r),
  }));

  const seenUrls = new Set(uniqueResults.map((r) => canonicalUrlKey(r.inputUrl)));
  const groupErrors: { url: string; error: string }[] = [];

  for (const proj of report.projectResults) {
    if (!proj.error || proj.results.length > 0) continue;
    if (!isValidReportHttpUrl(proj.url)) continue;
    const key = canonicalUrlKey(proj.url);
    if (!key || seenUrls.has(key)) continue;
    seenUrls.add(key);
    groupErrors.push({
      url: proj.url,
      error: proj.error,
    });
  }

  const passedCount = rows.filter((x) => x.summary.passed).length;
  const failedCount = rows.length - passedCount + groupErrors.length;

  return { rows, groupErrors, passedCount, failedCount };
}

function formatCtaShort(summary: ConciseLinkAnalysis): string {
  if (summary.redirects.mode === 'same' && summary.redirects.sameUrl) {
    return `Same -> ${truncateStr(summary.redirects.sameUrl, 44)}`;
  }
  if (summary.redirects.mode === 'different') {
    return `Different (${summary.redirects.differentUrls.length} links)`;
  }
  if (summary.redirects.brokenCtas.length > 0) {
    return `No redirect (${summary.redirects.brokenCtas.length} dead)`;
  }
  return 'No redirect';
}

function formatIssuesShort(summary: ConciseLinkAnalysis): string {
  if (summary.passed) return 'PASS';
  const parts: string[] = [];
  if (summary.hostingAlert) parts.push('Hosting Alert');
  if (summary.redirects.brokenCtas.length > 0) {
    parts.push(`${summary.redirects.brokenCtas.length} Dead CTA`);
  }
  if (summary.brokenImages.length > 0) {
    parts.push(`${summary.brokenImages.length} Broken Img`);
  }
  if (summary.codeBugs.length > 0) {
    parts.push(`${summary.codeBugs.length} Code Bug`);
  }
  return parts.length > 0 ? parts.join(' | ') : 'Warning';
}

export function generateConsolidatedSchedulePdf(
  report: ScheduledTestReport,
  agencyBranding?: AgencyBranding,
  mode: 'save' | 'base64' = 'save'
): string | void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const agencyName = agencyBranding?.agencyName || 'Web Studio Workspace';
  const { rows, groupErrors, passedCount, failedCount } = collectAllLinkSummaries(report);

  // Compact Header Banner
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 28, 'F');

  doc.setTextColor(248, 250, 252);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(truncateStr(report.scheduleName || 'Link Analysis Report', 65), 14, 11);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(148, 163, 184);
  doc.text(
    `${truncateStr(agencyName, 32)}  |  ${new Date(report.completedAt).toLocaleString()}  |  Links: ${
      rows.length + groupErrors.length
    }  |  Pass: ${passedCount}  |  Fail: ${failedCount}`,
    14,
    20
  );

  let y = 35;

  // Section 1: Concise Summary Table of Unique Valid Links
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text('1. Link Analysis Summary', 14, y);
  y += 3.5;

  const summaryBody = [
    ...rows.map((item, idx) => [
      String(idx + 1),
      truncateStr(item.summary.url, 46),
      item.summary.statusLabel,
      formatCtaShort(item.summary),
      formatIssuesShort(item.summary),
    ]),
    ...groupErrors.map((g, idx) => [
      String(rows.length + idx + 1),
      truncateStr(g.url, 46),
      'FAIL',
      '-',
      truncateStr(g.error, 42),
    ]),
  ];

  autoTable(doc, {
    startY: y,
    head: [['#', 'Analyzed Link', 'Result', 'CTA Redirect', 'Status']],
    body: summaryBody.length > 0 ? summaryBody : [['-', 'No valid links analyzed', '-', '-', '-']],
    theme: 'striped',
    headStyles: { fillColor: [30, 41, 59], textColor: [248, 250, 252], fontSize: 7.5 },
    bodyStyles: { fontSize: 7.2, textColor: [30, 41, 59], cellPadding: 2 },
    columnStyles: {
      0: { cellWidth: 8, halign: 'center' },
      2: { cellWidth: 14, halign: 'center', fontStyle: 'bold' },
    },
    margin: { left: 14, right: 14 },
  });

  y = getLastTableY(doc, y + 20) + 8;

  // Section 2: Only Failed Links get details (Pass links show PASS only)
  const failedRows = rows.filter((r) => !r.summary.passed);

  y = ensureSpace(doc, y, 22);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text(`2. Failed Links — Details (${failedRows.length + groupErrors.length})`, 14, y);
  y += 4;

  if (failedRows.length === 0 && groupErrors.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(22, 163, 74);
    doc.text('All analyzed links passed.', 14, y + 2);
  } else {
    const detailRows: string[][] = [];

    for (const errGroup of groupErrors) {
      detailRows.push([
        truncateStr(errGroup.url, 42),
        `Domain / Hosting Alert: ${truncateStr(errGroup.error, 85)}`,
      ]);
    }

    for (const item of failedRows) {
      const s = item.summary;
      const lines: string[] = [];

      if (s.hostingAlert) {
        lines.push(`Domain/Hosting Alert: ${s.hostingAlert}`);
      }

      if (s.redirects.mode === 'same' && s.redirects.sameUrl) {
        lines.push(`CTA Redirect (Same): ${s.redirects.sameUrl}`);
      } else if (s.redirects.mode === 'different') {
        const diffList = s.redirects.differentUrls
          .slice(0, 6)
          .map((d) => d.url)
          .join(' | ');
        lines.push(
          `CTA Redirects (Different - ${s.redirects.differentUrls.length}): ${diffList}${
            s.redirects.differentUrls.length > 6 ? ' ...' : ''
          }`
        );
      } else {
        lines.push('CTA Redirect: None');
      }

      if (s.redirects.brokenCtas.length > 0) {
        const deadList = s.redirects.brokenCtas
          .slice(0, 4)
          .map((c) => `${c.text} (${c.note})`)
          .join('; ');
        lines.push(`Dead/Broken CTAs (${s.redirects.brokenCtas.length}): ${deadList}`);
      }

      if (s.brokenImages.length > 0) {
        const imgList = s.brokenImages
          .slice(0, 5)
          .map((img) => `${truncateStr(img.url, 55)} [${img.reason}]`)
          .join('; ');
        lines.push(
          `Broken Images (${s.brokenImages.length}): ${imgList}${
            s.brokenImages.length > 5 ? ' ...' : ''
          }`
        );
      }

      if (s.codeBugs.length > 0) {
        const bugList = s.codeBugs
          .slice(0, 5)
          .map((b) => `[${b.type}] ${truncateStr(b.message, 65)}`)
          .join('; ');
        lines.push(
          `Code Bugs (${s.codeBugs.length}): ${bugList}${s.codeBugs.length > 5 ? ' ...' : ''}`
        );
      }

      detailRows.push([truncateStr(s.url, 44), lines.join('\n')]);
    }

    autoTable(doc, {
      startY: y,
      head: [['Failed Link', 'Issues (Hosting Alert / CTA Redirects / Broken Images / Code Bugs)']],
      body: detailRows,
      theme: 'grid',
      headStyles: { fillColor: [153, 27, 27], textColor: [254, 242, 242], fontSize: 7.5 },
      bodyStyles: { fontSize: 7.2, textColor: [30, 41, 59], cellPadding: 2.5, valign: 'top' },
      columnStyles: {
        0: { cellWidth: 52, fontStyle: 'bold' },
      },
      margin: { left: 14, right: 14 },
    });
  }

  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFontSize(7.5);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `Link Analysis Report  •  Page ${p} of ${totalPages}`,
      pageWidth / 2,
      doc.internal.pageSize.getHeight() - 8,
      { align: 'center' }
    );
  }

  if (mode === 'base64') {
    const dataUri = doc.output('datauristring');
    return dataUri.split(',')[1] || '';
  }

  const slug = new Date(report.completedAt).toISOString().slice(0, 10);
  doc.save(`link-analysis-report-${slug}.pdf`);
}

export function generateConsolidatedScheduleHtmlString(
  report: ScheduledTestReport,
  agencyBranding?: AgencyBranding
): string {
  const agency = escapeHtml(agencyBranding?.agencyName || 'Web Studio Workspace');
  const title = escapeHtml(report.scheduleName || 'Link Analysis Report');
  const { rows, groupErrors, passedCount, failedCount } = collectAllLinkSummaries(report);
  const failedRows = rows.filter((r) => !r.summary.passed);

  const summaryRowsHtml = [
    ...rows.map((item) => {
      const s = item.summary;
      const badgeColor = s.passed ? '#16a34a' : '#dc2626';
      const ctaText =
        s.redirects.mode === 'same' && s.redirects.sameUrl
          ? `Same &rarr; <a href="${escapeHtml(s.redirects.sameUrl)}" style="color:#2563eb;">${escapeHtml(s.redirects.sameUrl)}</a>`
          : s.redirects.mode === 'different'
          ? `Different (${s.redirects.differentUrls.length} links)`
          : 'No redirect';

      return `<tr>
        <td><a href="${escapeHtml(s.url)}" style="color:#0f172a;font-weight:600;text-decoration:none;">${escapeHtml(s.url)}</a></td>
        <td style="font-weight:700;color:${badgeColor};">${s.statusLabel}</td>
        <td>${ctaText}</td>
        <td>${escapeHtml(formatIssuesShort(s))}</td>
      </tr>`;
    }),
    ...groupErrors.map(
      (g) => `<tr>
        <td><strong>${escapeHtml(g.url)}</strong></td>
        <td style="font-weight:700;color:#dc2626;">FAIL</td>
        <td>-</td>
        <td style="color:#dc2626;">${escapeHtml(g.error)}</td>
      </tr>`
    ),
  ].join('\n');

  const failedBlocksHtml =
    failedRows.length === 0 && groupErrors.length === 0
      ? `<p style="color:#16a34a;font-size:13px;font-weight:600;">All analyzed links passed.</p>`
      : [
          ...groupErrors.map(
            (g) => `<div style="margin-top:14px;border:1px solid #fecaca;background:#fef2f2;border-radius:8px;padding:12px 16px;">
              <strong style="color:#991b1b;">${escapeHtml(g.url)}</strong>
              <p style="margin:6px 0 0;font-size:13px;color:#b91c1c;">Domain / Hosting Alert: ${escapeHtml(g.error)}</p>
            </div>`
          ),
          ...failedRows.map((item) => {
            const s = item.summary;
            const redirectHtml =
              s.redirects.mode === 'same' && s.redirects.sameUrl
                ? `<div><strong>CTA Redirect (Same):</strong> <a href="${escapeHtml(s.redirects.sameUrl)}">${escapeHtml(s.redirects.sameUrl)}</a></div>`
                : s.redirects.mode === 'different'
                ? `<div><strong>CTA Redirects (Different):</strong><ul style="margin:4px 0 0 18px;padding:0;">${s.redirects.differentUrls
                    .map(
                      (d) =>
                        `<li><a href="${escapeHtml(d.url)}">${escapeHtml(d.url)}</a> <span style="color:#64748b;">(${escapeHtml(d.ctas.slice(0, 3).join(', '))})</span></li>`
                    )
                    .join('')}</ul></div>`
                : `<div><strong>CTA Redirect:</strong> None</div>`;

            const deadCtaHtml =
              s.redirects.brokenCtas.length > 0
                ? `<div><strong>Broken / Missing CTAs:</strong><ul style="margin:4px 0 0 18px;padding:0;">${s.redirects.brokenCtas
                    .map((c) => `<li>${escapeHtml(c.text)} — ${escapeHtml(c.note)}</li>`)
                    .join('')}</ul></div>`
                : '';

            const brokenImgHtml =
              s.brokenImages.length > 0
                ? `<div><strong>Broken Images (${s.brokenImages.length}):</strong><ul style="margin:4px 0 0 18px;padding:0;">${s.brokenImages
                    .map((img) => `<li>${escapeHtml(img.url)} (${escapeHtml(img.reason)})</li>`)
                    .join('')}</ul></div>`
                : '';

            const codeBugHtml =
              s.codeBugs.length > 0
                ? `<div><strong>Page Code Bugs (${s.codeBugs.length}):</strong><ul style="margin:4px 0 0 18px;padding:0;">${s.codeBugs
                    .map(
                      (b) =>
                        `<li><strong>[${escapeHtml(b.type)}]</strong> ${escapeHtml(b.message)} <span style="color:#64748b;">(${escapeHtml(b.source)})</span></li>`
                    )
                    .join('')}</ul></div>`
                : '';

            return `<div style="margin-top:14px;border:1px solid #e2e8f0;border-radius:8px;overflow:hidden;">
              <div style="background:#fef2f2;padding:10px 14px;border-bottom:1px solid #fecaca;display:flex;justify-content:space-between;">
                <strong style="color:#0f172a;font-size:13px;">${escapeHtml(s.url)}</strong>
                <span style="color:#dc2626;font-weight:700;font-size:12px;">FAIL</span>
              </div>
              <div style="padding:12px 14px;font-size:12.5px;line-height:1.55;color:#334155;">
                ${
                  s.hostingAlert
                    ? `<div style="color:#dc2626;font-weight:600;margin-bottom:6px;">Domain / Hosting Alert: ${escapeHtml(s.hostingAlert)}</div>`
                    : ''
                }
                ${redirectHtml}
                ${deadCtaHtml}
                ${brokenImgHtml}
                ${codeBugHtml}
              </div>
            </div>`;
          }),
        ].join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${title} — ${agency}</title>
  <style>
    body { font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif; background:#f8fafc; color:#0f172a; margin:0; padding:28px 16px; }
    .container { max-width:980px; margin:0 auto; background:#fff; border:1px solid #e2e8f0; border-radius:12px; overflow:hidden; }
    .header { background:#0f172a; color:#f8fafc; padding:20px 24px; }
    .body { padding:20px 24px; }
    td, th { border-bottom:1px solid #e2e8f0; padding:8px 10px; font-size:12.5px; text-align:left; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1 style="margin:0;font-size:18px;">${title}</h1>
      <p style="margin:6px 0 0;color:#94a3b8;font-size:12.5px;">${agency} · ${escapeHtml(new Date(report.completedAt).toLocaleString())} · Links: ${rows.length + groupErrors.length} · Pass: ${passedCount} · Fail: ${failedCount}</p>
    </div>
    <div class="body">
      <h2 style="font-size:14px;margin:0 0 10px;">1. Link Analysis Summary</h2>
      <table style="width:100%;border-collapse:collapse;">
        <thead>
          <tr style="background:#f1f5f9;">
            <th>Link</th>
            <th>Result</th>
            <th>CTA Redirect</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>${summaryRowsHtml}</tbody>
      </table>
      <h2 style="font-size:14px;margin:22px 0 6px;">2. Failed Links — Details</h2>
      ${failedBlocksHtml}
    </div>
  </div>
</body>
</html>`;
}

export function exportConsolidatedScheduleHtml(
  report: ScheduledTestReport,
  agencyBranding?: AgencyBranding
): void {
  const html = generateConsolidatedScheduleHtmlString(report, agencyBranding);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `link-analysis-report-${new Date(report.completedAt).toISOString().slice(0, 10)}.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportConsolidatedScheduleCsv(report: ScheduledTestReport): void {
  const rows: string[][] = [
    [
      'Link URL',
      'Result',
      'CTA Redirect Mode',
      'CTA Redirect Links',
      'Domain / Hosting Alert',
      'Broken CTAs',
      'Broken Images',
      'Code Bugs',
    ],
  ];

  const csvCell = (val: unknown) => {
    const str = String(val ?? '').replace(/"/g, '""');
    return `"${str}"`;
  };

  const { rows: analyzed, groupErrors } = collectAllLinkSummaries(report);

  for (const g of groupErrors) {
    rows.push([g.url, 'FAIL', '-', '-', g.error, '-', '-', '-']);
  }

  for (const item of analyzed) {
    const s = item.summary;
    const ctaLinks =
      s.redirects.mode === 'same' && s.redirects.sameUrl
        ? s.redirects.sameUrl
        : s.redirects.differentUrls.map((d) => d.url).join(' | ');

    if (s.passed) {
      rows.push([
        s.url,
        'PASS',
        s.redirects.mode.toUpperCase(),
        ctaLinks || 'None',
        '',
        '',
        '',
        '',
      ]);
    } else {
      rows.push([
        s.url,
        'FAIL',
        s.redirects.mode.toUpperCase(),
        ctaLinks || 'None',
        s.hostingAlert || '',
        s.redirects.brokenCtas.map((c) => `${c.text}: ${c.note}`).join(' | '),
        s.brokenImages.map((i) => `${i.url} (${i.reason})`).join(' | '),
        s.codeBugs.map((b) => `[${b.type}] ${b.message}`).join(' | '),
      ]);
    }
  }

  const csvContent = rows.map((row) => row.map(csvCell).join(',')).join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `link-analysis-report-${new Date(report.completedAt).toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportConsolidatedScheduleJson(report: ScheduledTestReport): void {
  const { rows, groupErrors, passedCount, failedCount } = collectAllLinkSummaries(report);
  const cleanPayload = {
    reportName: report.scheduleName,
    completedAt: report.completedAt,
    totalAnalyzed: rows.length + groupErrors.length,
    passed: passedCount,
    failed: failedCount,
    links: [
      ...rows.map(({ summary: s }) =>
        s.passed
          ? {
              url: s.url,
              status: 'PASS',
              ctaRedirectMode: s.redirects.mode,
              ctaRedirectLinks:
                s.redirects.mode === 'same' && s.redirects.sameUrl
                  ? [s.redirects.sameUrl]
                  : s.redirects.differentUrls.map((d) => d.url),
            }
          : {
              url: s.url,
              status: 'FAIL',
              hostingAlert: s.hostingAlert,
              ctaRedirectMode: s.redirects.mode,
              ctaRedirectLinks:
                s.redirects.mode === 'same' && s.redirects.sameUrl
                  ? [s.redirects.sameUrl]
                  : s.redirects.differentUrls.map((d) => d.url),
              brokenCtas: s.redirects.brokenCtas,
              brokenImages: s.brokenImages,
              codeBugs: s.codeBugs,
            }
      ),
      ...groupErrors.map((g) => ({
        url: g.url,
        status: 'FAIL',
        hostingAlert: g.error,
      })),
    ],
  };

  const blob = new Blob([JSON.stringify(cleanPayload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `link-analysis-report-${new Date(report.completedAt).toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function buildShareEmailContentForReport(
  report: ScheduledTestReport,
  recipientEmail: string,
  agencyBranding?: AgencyBranding
): { subject: string; textBody: string; mailtoHref: string } {
  const agencyName = agencyBranding?.agencyName || 'Web Studio Workspace';
  const { rows, groupErrors, passedCount, failedCount } = collectAllLinkSummaries(report);
  const subject = `[${agencyName}] Link Analysis Report — ${passedCount} Pass, ${failedCount} Fail (${rows.length + groupErrors.length} Links)`;

  const failedLines = [
    ...groupErrors.map((g) => `- FAIL: ${g.url} | Hosting Alert: ${g.error}`),
    ...rows
      .filter((x) => !x.summary.passed)
      .map(
        (x) =>
          `- FAIL: ${x.summary.url} | ${formatIssuesShort(x.summary)} | CTA: ${formatCtaShort(x.summary)}`
      ),
  ];

  const passLines = rows
    .filter((x) => x.summary.passed)
    .map((x) => `- PASS: ${x.summary.url} | CTA: ${formatCtaShort(x.summary)}`);

  const textBody = [
    `${agencyName} — ${report.scheduleName}`,
    `Completed: ${new Date(report.completedAt).toLocaleString()}`,
    `Links Analyzed: ${rows.length + groupErrors.length} | Pass: ${passedCount} | Fail: ${failedCount}`,
    '',
    ...(failedLines.length > 0
      ? ['Failed Links:', ...failedLines]
      : ['All analyzed links PASSED.']),
    ...(passLines.length > 0 && failedLines.length > 0
      ? ['', `Passed Links (${passLines.length}):`, ...passLines]
      : []),
  ].join('\n');

  const mailtoBody =
    textBody.length > 1500
      ? `${textBody.slice(0, 1450)}\n...\n(Attach exported PDF/HTML report for full details.)`
      : textBody;

  const cleanRecipient = (recipientEmail || '').trim();
  const mailtoHref = `mailto:${encodeURIComponent(cleanRecipient)}?subject=${encodeURIComponent(
    subject
  )}&body=${encodeURIComponent(mailtoBody)}`;

  return {
    subject,
    textBody,
    mailtoHref,
  };
}
