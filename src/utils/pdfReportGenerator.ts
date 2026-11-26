import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { MultiLinkTestResult, QaActionTask } from '../types';
import { buildSiteOptimizationReport } from './siteOptimizationBuilder';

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

export function exportMultiLinkQaPdf(
  results: MultiLinkTestResult[],
  reportTitle = 'Multi-Link QA & Technical Audit Report',
  tasks: QaActionTask[] = [],
  agencyName?: string
): void {
  if (!results || results.length === 0) return;

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const optReport = buildSiteOptimizationReport(results);

  // Header Banner
  doc.setFillColor(15, 23, 42); // #0F172A
  doc.rect(0, 0, pageWidth, 34, 'F');

  doc.setTextColor(248, 250, 252);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text(truncateStr(reportTitle, 64), 14, 14);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(148, 163, 184);
  const agencyLabel = agencyName ? `Prepared by ${agencyName}  |  ` : '';
  const generatedLabel = `${agencyLabel}Generated: ${new Date().toLocaleString()}  |  Pages Tested: ${results.length}  |  Site Score: ${optReport.overallScore}/100 (Grade ${optReport.grade})`;
  doc.text(truncateStr(generatedLabel, 105), 14, 21);
  doc.text(
    'Scope: Site Optimization Score, CTA Redirects, Images & Section Errors, Domain/Hosting, CSS & JS, Action Tasks',
    14,
    28
  );

  // Aggregate Summary Stats
  const passCount = results.filter((r) => r.overallStatus === 'pass').length;
  const warnCount = results.filter((r) => r.overallStatus === 'warning').length;
  const failCount = results.filter((r) => r.overallStatus === 'fail').length;
  const totalBrokenCtas = results.reduce((acc, r) => acc + r.ctaSummary.brokenOrMissingCount, 0);
  const totalBrokenImages = results.reduce((acc, r) => acc + r.imageSummary.brokenCount, 0);
  const totalCodeErrors = results.reduce(
    (acc, r) =>
      acc +
      r.codeSummary.stylesheetsBroken +
      r.codeSummary.scriptsBroken +
      r.codeSummary.inlineJsErrors +
      r.codeSummary.cssErrors,
    0
  );

  let y = 41;

  autoTable(doc, {
    startY: y,
    head: [['Optimization Score', 'Passed / Warn / Fail', 'Broken CTAs', 'Broken Images', 'CSS/JS Errors', 'Open Tasks']],
    body: [
      [
        `${optReport.overallScore}/100 (${optReport.grade})`,
        `${passCount}P / ${warnCount}W / ${failCount}F`,
        String(totalBrokenCtas),
        String(totalBrokenImages),
        String(totalCodeErrors),
        String(tasks.filter((t) => t.status !== 'done').length),
      ],
    ],
    theme: 'grid',
    headStyles: { fillColor: [30, 41, 59], textColor: [226, 232, 240], fontSize: 7.5, halign: 'center' },
    bodyStyles: { fontSize: 9.5, fontStyle: 'bold', halign: 'center', textColor: [15, 23, 42] },
    margin: { left: 14, right: 14 },
  });

  y = getLastTableY(doc, y + 18) + 6;

  // Category Optimization Health Row
  autoTable(doc, {
    startY: y,
    head: [['Domain & Hosting', 'CTA & Redirects', 'Images & Section DOM', 'CSS & JS Code', 'SEO Alt Attributes']],
    body: [
      [
        `${optReport.hostingSslScore}/100`,
        `${optReport.ctaScore}/100`,
        `${optReport.mediaLayoutScore}/100`,
        `${optReport.codeScore}/100`,
        `${optReport.seoAltScore}/100`,
      ],
    ],
    theme: 'grid',
    headStyles: { fillColor: [51, 65, 85], textColor: [226, 232, 240], fontSize: 7.5, halign: 'center' },
    bodyStyles: { fontSize: 8.5, fontStyle: 'bold', halign: 'center', textColor: [15, 23, 42] },
    margin: { left: 14, right: 14 },
  });

  y = getLastTableY(doc, y + 18) + 8;

  // Prioritized Action Tasks Table (if present)
  if (tasks && tasks.length > 0) {
    y = ensureSpace(doc, y, 28);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text(`1. Prioritized Client Optimization Tasks (${tasks.length})`, 14, y);
    y += 4;

    autoTable(doc, {
      startY: y,
      head: [['Priority', 'Category', 'Task / Issue', 'Recommended Fix', 'Status']],
      body: tasks.map((t) => [
        t.priority.toUpperCase(),
        t.category,
        truncateStr(t.title, 48),
        truncateStr(t.recommendedFix, 56),
        t.status === 'done' ? 'Done' : t.status === 'in_progress' ? 'In Progress' : 'To Do',
      ]),
      theme: 'striped',
      headStyles: { fillColor: [30, 41, 59], textColor: [248, 250, 252], fontSize: 7.5 },
      bodyStyles: { fontSize: 7.2, textColor: [30, 41, 59] },
      columnStyles: {
        0: { cellWidth: 18, fontStyle: 'bold' },
        1: { cellWidth: 28 },
        2: { cellWidth: 52 },
        3: { cellWidth: 64 },
        4: { cellWidth: 20 },
      },
      didParseCell: (data) => {
        if (data.section === 'body' && data.column.index === 0) {
          const val = String(data.cell.raw);
          if (val === 'CRITICAL') data.cell.styles.textColor = [220, 38, 38];
          else if (val === 'HIGH') data.cell.styles.textColor = [217, 119, 6];
          else data.cell.styles.textColor = [37, 99, 235];
        }
      },
      margin: { left: 14, right: 14 },
    });

    y = getLastTableY(doc, y + 24) + 8;
  }

  // Executive Matrix Table across all tested links
  y = ensureSpace(doc, y, 28);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text(`${tasks.length > 0 ? '2' : '1'}. Executive Multi-URL Summary Matrix`, 14, y);
  y += 4;

  autoTable(doc, {
    startY: y,
    head: [['URL', 'Status', 'Domain & Hosting', 'CTAs (Redirecting / Broken)', 'Images (Loaded / Err)', 'CSS / JS Errors']],
    body: results.map((r) => {
      const codeErrCount =
        r.codeSummary.stylesheetsBroken +
        r.codeSummary.scriptsBroken +
        r.codeSummary.inlineJsErrors +
        r.codeSummary.cssErrors;
      const sectionErrCount = r.imageSummary.sectionErrors.length;
      return [
        truncateStr(r.inputUrl, 34),
        r.overallStatus.toUpperCase(),
        `${r.domainHosting.domainStatus === 'Active (Registered)' ? 'Domain Active' : r.domainHosting.domainStatus} / ${
          r.domainHosting.hostingStatus
        }${r.httpStatus ? ` (${r.httpStatus})` : ''}`,
        `${r.ctaSummary.redirectingCount}/${r.ctaSummary.total} Redir (${r.ctaSummary.brokenOrMissingCount} Fail)`,
        `${r.imageSummary.loadedCount}/${r.imageSummary.total} OK (${r.imageSummary.brokenCount} Img, ${sectionErrCount} Sec)`,
        `${codeErrCount} Error(s)`,
      ];
    }),
    theme: 'striped',
    headStyles: { fillColor: [30, 41, 59], textColor: [248, 250, 252], fontSize: 7.5 },
    bodyStyles: { fontSize: 7.5, textColor: [30, 41, 59] },
    columnStyles: {
      0: { cellWidth: 42 },
      1: { cellWidth: 16, fontStyle: 'bold' },
      2: { cellWidth: 38 },
      3: { cellWidth: 32 },
      4: { cellWidth: 32 },
      5: { cellWidth: 22 },
    },
    didParseCell: (data) => {
      if (data.section === 'body' && data.column.index === 1) {
        const val = String(data.cell.raw);
        if (val === 'PASS') data.cell.styles.textColor = [22, 163, 74];
        else if (val === 'WARNING') data.cell.styles.textColor = [217, 119, 6];
        else data.cell.styles.textColor = [220, 38, 38];
      }
    },
    margin: { left: 14, right: 14 },
  });

  y = getLastTableY(doc, y + 30) + 10;

  // Detailed Breakdown per URL
  results.forEach((r, idx) => {
    doc.addPage();
    y = 18;

    // URL Section Banner
    doc.setFillColor(241, 245, 249);
    doc.roundedRect(14, y - 5, pageWidth - 28, 18, 2, 2, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text(`Link ${idx + 1}: ${truncateStr(r.inputUrl, 68)}`, 18, y + 2);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(71, 85, 105);
    doc.text(
      `Title: ${truncateStr(r.pageTitle, 45)}  |  Status: ${r.overallStatus.toUpperCase()}  |  HTTP: ${
        r.httpStatus ?? 'N/A'
      }  |  Latency: ${r.domainHosting.responseTimeMs ? `${r.domainHosting.responseTimeMs}ms` : 'N/A'}`,
      18,
      y + 8
    );

    y += 19;

    if (r.fetchError) {
      doc.setTextColor(220, 38, 38);
      doc.setFontSize(8.5);
      doc.text(`Fetch Warning: ${truncateStr(r.fetchError, 95)}`, 14, y);
      y += 6;
    }

    // 1. Domain & Hosting Availability
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text('A. Domain & Hosting Availability', 14, y);
    y += 3;

    autoTable(doc, {
      startY: y,
      head: [['Domain Status', 'Hosting Status', 'SSL / HTTPS', 'Hosting / Server', 'IP & Nameservers']],
      body: [
        [
          `${r.domainHosting.domainStatus}${r.domainHosting.registrar ? ` (${r.domainHosting.registrar})` : ''}`,
          r.domainHosting.hostingStatus,
          r.domainHosting.sslValid ? 'Valid HTTPS' : 'No HTTPS / Invalid',
          r.domainHosting.hostingProvider || 'Unknown',
          truncateStr(
            [
              r.domainHosting.ipAddresses.length > 0 ? `IP: ${r.domainHosting.ipAddresses.join(', ')}` : 'No IP',
              r.domainHosting.nameservers.length > 0 ? `NS: ${r.domainHosting.nameservers.slice(0, 2).join(', ')}` : '',
            ]
              .filter(Boolean)
              .join(' | '),
            55
          ),
        ],
      ],
      theme: 'grid',
      headStyles: { fillColor: [51, 65, 85], textColor: [248, 250, 252], fontSize: 7.5 },
      bodyStyles: { fontSize: 7.5, textColor: [30, 41, 59] },
      margin: { left: 14, right: 14 },
    });

    y = getLastTableY(doc, y + 15) + 7;

    // 2. CTA Redirect Audit
    y = ensureSpace(doc, y, 28);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    const skippedNote =
      (r.ctaSummary.skippedSectionCount || 0) > 0
        ? `, ${r.ctaSummary.skippedSectionCount} Section Skipped`
        : '';
    doc.text(
      `B. Page CTA & Redirect Check (${r.ctaSummary.redirectingCount} Redirecting / ${r.ctaSummary.total} Total, ${r.ctaSummary.brokenOrMissingCount} Issues${skippedNote})`,
      14,
      y
    );
    y += 3;

    if (r.ctaSummary.items.length > 0) {
      autoTable(doc, {
        startY: y,
        head: [['CTA Label', 'Tag', 'Href / Target', 'HTTP', 'Redirect / Status Note']],
        body: r.ctaSummary.items.slice(0, 20).map((c) => [
          truncateStr(c.text, 24),
          c.tag.toUpperCase(),
          truncateStr(c.finalUrl || c.href, 42),
          c.statusCode ? String(c.statusCode) : '-',
          `${c.status.toUpperCase()}: ${truncateStr(c.note, 42)}`,
        ]),
        theme: 'striped',
        headStyles: { fillColor: [51, 65, 85], textColor: [248, 250, 252], fontSize: 7.5 },
        bodyStyles: { fontSize: 7, textColor: [30, 41, 59] },
        margin: { left: 14, right: 14 },
      });
      y = getLastTableY(doc, y + 20) + 7;
    } else {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text(
        'No external/page CTA redirect elements extracted (only section anchors or empty HTML).',
        14,
        y + 3
      );
      y += 9;
    }

    // 3. Images & Section Error Codes
    y = ensureSpace(doc, y, 28);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text(
      `C. Images & Section Error Check (${r.imageSummary.loadedCount}/${r.imageSummary.total} Loaded, ${r.imageSummary.brokenCount} Broken, ${r.imageSummary.sectionErrors.length} Section Errors)`,
      14,
      y
    );
    y += 3;

    const brokenImgs = r.imageSummary.items.filter((i) => !i.loaded);
    if (brokenImgs.length > 0 || r.imageSummary.sectionErrors.length > 0) {
      const rows = [
        ...brokenImgs.map((img) => [
          'Broken Image',
          truncateStr(img.url, 48),
          img.statusCode ? `HTTP ${img.statusCode}` : 'Err',
          truncateStr(img.errorReason || 'Failed to load', 40),
        ]),
        ...r.imageSummary.sectionErrors.map((sec) => [
          `Section (${sec.section})`,
          truncateStr(sec.errorCodeOrType, 48),
          'DOM Err',
          truncateStr(sec.snippet, 40),
        ]),
      ];

      autoTable(doc, {
        startY: y,
        head: [['Type', 'Asset / Error Code', 'Code', 'Details']],
        body: rows,
        theme: 'striped',
        headStyles: { fillColor: [153, 27, 27], textColor: [254, 242, 242], fontSize: 7.5 },
        bodyStyles: { fontSize: 7, textColor: [30, 41, 59] },
        margin: { left: 14, right: 14 },
      });
      y = getLastTableY(doc, y + 18) + 7;
    } else {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(22, 163, 74);
      doc.text(
        `All ${r.imageSummary.total} detected images loaded cleanly with zero section error codes.`,
        14,
        y + 3
      );
      y += 9;
    }

    // 4. CSS & JS Errors
    y = ensureSpace(doc, y, 28);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text(
      `D. CSS & JS Error Scan (${r.codeSummary.stylesheetsTotal} CSS, ${r.codeSummary.scriptsTotal} JS, ${r.codeSummary.errors.length} Issues Found)`,
      14,
      y
    );
    y += 3;

    if (r.codeSummary.errors.length > 0) {
      autoTable(doc, {
        startY: y,
        head: [['Type', 'Severity', 'Source File / Script', 'Error Message']],
        body: r.codeSummary.errors.slice(0, 20).map((e) => [
          e.type,
          e.severity,
          truncateStr(e.source, 44),
          truncateStr(e.message, 52),
        ]),
        theme: 'striped',
        headStyles: { fillColor: [51, 65, 85], textColor: [248, 250, 252], fontSize: 7.5 },
        bodyStyles: { fontSize: 7, textColor: [30, 41, 59] },
        margin: { left: 14, right: 14 },
      });
    } else {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(22, 163, 74);
      doc.text('Zero broken CSS stylesheets, broken JS bundles, or inline syntax errors detected.', 14, y + 3);
    }
  });

  // Footer Page Numbers
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFontSize(7.5);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `Multi-Link QA Audit Report  •  Page ${p} of ${totalPages}`,
      pageWidth / 2,
      doc.internal.pageSize.getHeight() - 8,
      { align: 'center' }
    );
  }

  const dateSlug = new Date().toISOString().slice(0, 10);
  doc.save(`link-qa-report-${dateSlug}.pdf`);
}
