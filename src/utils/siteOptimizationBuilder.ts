import {
  AgencyBranding,
  MultiLinkTestResult,
  QaActionTask,
  QaTaskPriority,
} from '../types';

export interface SiteOptimizationReport {
  overallScore: number;
  grade: 'A' | 'B' | 'C' | 'D' | 'F';
  totalPagesTested: number;
  passCount: number;
  warningCount: number;
  failCount: number;
  hostingSslScore: number;
  ctaScore: number;
  mediaLayoutScore: number;
  codeScore: number;
  seoAltScore: number;
  avgResponseTimeMs: number | null;
  totals: {
    brokenCtas: number;
    warningCtas: number;
    totalCtas: number;
    brokenImages: number;
    missingAltImages: number;
    totalImages: number;
    sectionErrors: number;
    brokenCss: number;
    brokenJs: number;
    inlineJsErrors: number;
    cssErrors: number;
    mixedContent: number;
    unreachablePages: number;
    noSslPages: number;
    slowPages: number;
  };
}

function clampScore(val: number): number {
  return Math.max(0, Math.min(100, Math.round(val)));
}

export function buildSiteOptimizationReport(
  results: MultiLinkTestResult[]
): SiteOptimizationReport {
  if (!results || results.length === 0) {
    return {
      overallScore: 0,
      grade: 'F',
      totalPagesTested: 0,
      passCount: 0,
      warningCount: 0,
      failCount: 0,
      hostingSslScore: 0,
      ctaScore: 0,
      mediaLayoutScore: 0,
      codeScore: 0,
      seoAltScore: 0,
      avgResponseTimeMs: null,
      totals: {
        brokenCtas: 0,
        warningCtas: 0,
        totalCtas: 0,
        brokenImages: 0,
        missingAltImages: 0,
        totalImages: 0,
        sectionErrors: 0,
        brokenCss: 0,
        brokenJs: 0,
        inlineJsErrors: 0,
        cssErrors: 0,
        mixedContent: 0,
        unreachablePages: 0,
        noSslPages: 0,
        slowPages: 0,
      },
    };
  }

  const totalPagesTested = results.length;
  const passCount = results.filter((r) => r.overallStatus === 'pass').length;
  const warningCount = results.filter((r) => r.overallStatus === 'warning').length;
  const failCount = results.filter((r) => r.overallStatus === 'fail').length;

  let brokenCtas = 0;
  let warningCtas = 0;
  let totalCtas = 0;
  let brokenImages = 0;
  let missingAltImages = 0;
  let totalImages = 0;
  let sectionErrors = 0;
  let brokenCss = 0;
  let brokenJs = 0;
  let inlineJsErrors = 0;
  let cssErrors = 0;
  let mixedContent = 0;
  let unreachablePages = 0;
  let noSslPages = 0;
  let slowPages = 0;
  const responseTimes: number[] = [];

  for (const r of results) {
    if (!r.domainHosting.hostingAvailable || (r.httpStatus !== null && r.httpStatus >= 400)) {
      unreachablePages++;
    }
    if (!r.domainHosting.sslValid) {
      noSslPages++;
    }
    if (r.domainHosting.responseTimeMs !== null) {
      responseTimes.push(r.domainHosting.responseTimeMs);
      if (r.domainHosting.responseTimeMs > 1500) {
        slowPages++;
      }
    }

    totalCtas += r.ctaSummary.total;
    brokenCtas += r.ctaSummary.brokenOrMissingCount;
    warningCtas += r.ctaSummary.items.filter((c) => c.status === 'warning').length;

    totalImages += r.imageSummary.total;
    brokenImages += r.imageSummary.brokenCount;
    missingAltImages += r.imageSummary.missingAltCount;
    sectionErrors += r.imageSummary.sectionErrors.length;

    brokenCss += r.codeSummary.stylesheetsBroken;
    brokenJs += r.codeSummary.scriptsBroken;
    inlineJsErrors += r.codeSummary.inlineJsErrors;
    cssErrors += r.codeSummary.cssErrors;
    mixedContent += r.codeSummary.mixedContentCount;
  }

  const avgResponseTimeMs =
    responseTimes.length > 0
      ? Math.round(responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length)
      : null;

  // 1. Domain, Hosting & SSL Score (0-100)
  const hostingPenalty =
    (unreachablePages / totalPagesTested) * 65 +
    (noSslPages / totalPagesTested) * 20 +
    (slowPages / totalPagesTested) * 15;
  const hostingSslScore = clampScore(100 - hostingPenalty);

  // 2. CTA Redirect Health Score (0-100)
  const ctaScore =
    totalCtas > 0
      ? clampScore(
          ((totalCtas - brokenCtas - warningCtas * 0.35) / totalCtas) * 100
        )
      : unreachablePages === totalPagesTested
      ? 0
      : 100;

  // 3. Images & Section Layout Integrity Score (0-100)
  const imgRatioScore =
    totalImages > 0 ? ((totalImages - brokenImages) / totalImages) * 100 : 100;
  const sectionPenalty = Math.min(60, sectionErrors * 18);
  const mediaLayoutScore =
    unreachablePages === totalPagesTested
      ? 0
      : clampScore(imgRatioScore - sectionPenalty);

  // 4. CSS & JS Code Health Score (0-100)
  const codePenalty =
    brokenCss * 15 +
    brokenJs * 18 +
    inlineJsErrors * 15 +
    cssErrors * 6 +
    mixedContent * 8;
  const codeScore =
    unreachablePages === totalPagesTested
      ? 0
      : clampScore(100 - Math.min(100, codePenalty));

  // 5. SEO Image Alt Attribute Score (0-100)
  const seoAltScore =
    totalImages > 0
      ? clampScore(((totalImages - missingAltImages) / totalImages) * 100)
      : unreachablePages === totalPagesTested
      ? 0
      : 100;

  // Weighted overall site optimization score
  const overallScore = clampScore(
    hostingSslScore * 0.25 +
      ctaScore * 0.25 +
      mediaLayoutScore * 0.22 +
      codeScore * 0.2 +
      seoAltScore * 0.08
  );

  const grade: SiteOptimizationReport['grade'] =
    overallScore >= 90
      ? 'A'
      : overallScore >= 75
      ? 'B'
      : overallScore >= 60
      ? 'C'
      : overallScore >= 40
      ? 'D'
      : 'F';

  return {
    overallScore,
    grade,
    totalPagesTested,
    passCount,
    warningCount,
    failCount,
    hostingSslScore,
    ctaScore,
    mediaLayoutScore,
    codeScore,
    seoAltScore,
    avgResponseTimeMs,
    totals: {
      brokenCtas,
      warningCtas,
      totalCtas,
      brokenImages,
      missingAltImages,
      totalImages,
      sectionErrors,
      brokenCss,
      brokenJs,
      inlineJsErrors,
      cssErrors,
      mixedContent,
      unreachablePages,
      noSslPages,
      slowPages,
    },
  };
}

export function generateTasksFromQaResults(
  results: MultiLinkTestResult[]
): QaActionTask[] {
  if (!results || results.length === 0) return [];
  const tasks: QaActionTask[] = [];
  const now = new Date().toISOString();

  // 1. Unreachable / Error HTTP Status pages
  const badHostingPages = results.filter(
    (r) => !r.domainHosting.hostingAvailable || (r.httpStatus !== null && r.httpStatus >= 400)
  );
  if (badHostingPages.length > 0) {
    tasks.push({
      id: `task-hosting-${Date.now()}-1`,
      title: `Restore ${badHostingPages.length} unreachable or HTTP error page(s)`,
      priority: 'Critical',
      category: 'Domain & Hosting',
      affectedUrls: badHostingPages.map((r) => r.inputUrl),
      description: badHostingPages
        .map(
          (r) =>
            `${r.inputUrl} (${r.domainHosting.hostingStatus}${
              r.httpStatus ? `, HTTP ${r.httpStatus}` : ''
            })`
        )
        .slice(0, 4)
        .join('; '),
      recommendedFix:
        'Verify DNS A/CNAME records, origin web server health, and remove or redirect dead URLs with 301 rules.',
      status: 'todo',
      createdAt: now,
    });
  }

  // 2. SSL / HTTPS missing
  const noSslPages = results.filter(
    (r) => r.domainHosting.hostingAvailable && !r.domainHosting.sslValid
  );
  if (noSslPages.length > 0) {
    tasks.push({
      id: `task-ssl-${Date.now()}-2`,
      title: `Enforce valid HTTPS / SSL certificate on ${noSslPages.length} page(s)`,
      priority: 'High',
      category: 'Domain & Hosting',
      affectedUrls: noSslPages.map((r) => r.inputUrl),
      description: `Pages served without active HTTPS redirect: ${noSslPages
        .map((r) => r.inputUrl)
        .slice(0, 3)
        .join(', ')}`,
      recommendedFix:
        'Provision/renew TLS certificate (Let’s Encrypt or Cloudflare) and enable HTTP -> HTTPS 301 redirects.',
      status: 'todo',
      createdAt: now,
    });
  }

  // 3. Slow server TTFB / Response
  const slowPages = results.filter(
    (r) =>
      r.domainHosting.hostingAvailable &&
      r.domainHosting.responseTimeMs !== null &&
      r.domainHosting.responseTimeMs > 1500
  );
  if (slowPages.length > 0) {
    tasks.push({
      id: `task-speed-${Date.now()}-3`,
      title: `Optimize slow server response time (>1.5s) on ${slowPages.length} page(s)`,
      priority: 'High',
      category: 'Domain & Hosting',
      affectedUrls: slowPages.map((r) => r.inputUrl),
      description: slowPages
        .map((r) => `${r.inputUrl} (${r.domainHosting.responseTimeMs}ms)`)
        .slice(0, 3)
        .join(', '),
      recommendedFix:
        'Enable page/CDN edge caching, optimize backend queries, and enable Brotli/Gzip compression.',
      status: 'todo',
      createdAt: now,
    });
  }

  // 4. Broken or Dead CTAs
  const brokenCtaPages = results.filter((r) => r.ctaSummary.brokenOrMissingCount > 0);
  if (brokenCtaPages.length > 0) {
    const sampleBroken: string[] = [];
    for (const p of brokenCtaPages) {
      for (const c of p.ctaSummary.items) {
        if (c.status === 'fail' && sampleBroken.length < 4) {
          sampleBroken.push(`"${c.text}" (${c.href})`);
        }
      }
    }
    const totalBroken = brokenCtaPages.reduce(
      (sum, p) => sum + p.ctaSummary.brokenOrMissingCount,
      0
    );
    tasks.push({
      id: `task-cta-broken-${Date.now()}-4`,
      title: `Fix ${totalBroken} broken or dead CTA redirect(s) across ${brokenCtaPages.length} page(s)`,
      priority: 'Critical',
      category: 'CTA & Redirects',
      affectedUrls: brokenCtaPages.map((r) => r.inputUrl),
      description: `Non-working CTAs detected: ${sampleBroken.join(', ')}`,
      recommendedFix:
        'Attach working destination URLs to dead buttons/anchors and replace 404/unreachable CTA targets.',
      status: 'todo',
      createdAt: now,
    });
  }

  // 5. Protected / Warning CTAs needing manual verification
  const warnCtaPages = results.filter((r) =>
    r.ctaSummary.items.some((c) => c.status === 'warning')
  );
  if (warnCtaPages.length > 0) {
    tasks.push({
      id: `task-cta-warn-${Date.now()}-5`,
      title: `Manually verify protected checkout/CTA redirects on ${warnCtaPages.length} page(s)`,
      priority: 'Medium',
      category: 'CTA & Redirects',
      affectedUrls: warnCtaPages.map((r) => r.inputUrl),
      description:
        'Some payment/checkout buttons returned bot-protection or session-required HTTP codes (403/429/405).',
      recommendedFix:
        'Use the "Open Link" manual check button in the CTA inspector to verify live checkout flow in a real browser.',
      status: 'todo',
      createdAt: now,
    });
  }

  // 6. Broken Images
  const brokenImgPages = results.filter((r) => r.imageSummary.brokenCount > 0);
  if (brokenImgPages.length > 0) {
    const totalBrokenImgs = brokenImgPages.reduce(
      (sum, r) => sum + r.imageSummary.brokenCount,
      0
    );
    tasks.push({
      id: `task-img-${Date.now()}-6`,
      title: `Repair ${totalBrokenImgs} broken or missing image asset(s) on ${brokenImgPages.length} page(s)`,
      priority: 'Critical',
      category: 'Images & Layout',
      affectedUrls: brokenImgPages.map((r) => r.inputUrl),
      description: `${totalBrokenImgs} image source(s) failed to load (HTTP 404/timeout or HTML error fallback).`,
      recommendedFix:
        'Re-upload missing media files, fix relative/CDN paths, and convert heavy banners to WebP.',
      status: 'todo',
      createdAt: now,
    });
  }

  // 7. DOM Section Errors
  const sectionErrPages = results.filter((r) => r.imageSummary.sectionErrors.length > 0);
  if (sectionErrPages.length > 0) {
    const totalSecErrs = sectionErrPages.reduce(
      (sum, r) => sum + r.imageSummary.sectionErrors.length,
      0
    );
    tasks.push({
      id: `task-sec-${Date.now()}-7`,
      title: `Resolve ${totalSecErrs} visible section error message(s) in page DOM`,
      priority: 'Critical',
      category: 'Images & Layout',
      affectedUrls: sectionErrPages.map((r) => r.inputUrl),
      description: sectionErrPages
        .flatMap((r) =>
          r.imageSummary.sectionErrors.map(
            (s) => `${s.section}: ${s.errorCodeOrType}`
          )
        )
        .slice(0, 4)
        .join('; '),
      recommendedFix:
        'Inspect affected template sections for failed embeds, PHP/JS exceptions, or missing widget shortcodes.',
      status: 'todo',
      createdAt: now,
    });
  }

  // 8. Broken CSS / JS Bundles & Inline JS Syntax Errors
  const criticalCodePages = results.filter(
    (r) =>
      r.codeSummary.stylesheetsBroken > 0 ||
      r.codeSummary.scriptsBroken > 0 ||
      r.codeSummary.inlineJsErrors > 0
  );
  if (criticalCodePages.length > 0) {
    const totalCritCode = criticalCodePages.reduce(
      (sum, r) =>
        sum +
        r.codeSummary.stylesheetsBroken +
        r.codeSummary.scriptsBroken +
        r.codeSummary.inlineJsErrors,
      0
    );
    tasks.push({
      id: `task-code-crit-${Date.now()}-8`,
      title: `Fix ${totalCritCode} broken CSS/JS bundle(s) or script syntax error(s)`,
      priority: 'Critical',
      category: 'CSS & JS',
      affectedUrls: criticalCodePages.map((r) => r.inputUrl),
      description: criticalCodePages
        .flatMap((r) =>
          r.codeSummary.errors
            .filter((e) => e.severity === 'Critical')
            .map((e) => `${e.type}: ${e.message}`)
        )
        .slice(0, 4)
        .join('; '),
      recommendedFix:
        'Rebuild & redeploy missing CSS/JS assets, clear stale CDN cache, and fix inline JavaScript syntax errors.',
      status: 'todo',
      createdAt: now,
    });
  }

  // 9. Mixed Content & CSS Warnings
  const warnCodePages = results.filter(
    (r) => r.codeSummary.mixedContentCount > 0 || r.codeSummary.cssErrors > 0
  );
  if (warnCodePages.length > 0 && criticalCodePages.length === 0) {
    tasks.push({
      id: `task-code-warn-${Date.now()}-9`,
      title: `Clean up CSS syntax / insecure HTTP mixed-content warnings on ${warnCodePages.length} page(s)`,
      priority: 'Medium',
      category: 'CSS & JS',
      affectedUrls: warnCodePages.map((r) => r.inputUrl),
      description:
        'Detected unclosed CSS blocks or insecure http:// stylesheet/script references on HTTPS pages.',
      recommendedFix:
        'Upgrade all external CSS/JS URLs to https:// and validate stylesheets.',
      status: 'todo',
      createdAt: now,
    });
  }

  // 10. Missing Alt Attributes (SEO & Accessibility)
  const missingAltPages = results.filter((r) => r.imageSummary.missingAltCount > 0);
  if (missingAltPages.length > 0) {
    const totalMissingAlt = missingAltPages.reduce(
      (sum, r) => sum + r.imageSummary.missingAltCount,
      0
    );
    tasks.push({
      id: `task-seo-alt-${Date.now()}-10`,
      title: `Add descriptive alt attributes to ${totalMissingAlt} image(s) for SEO & Accessibility`,
      priority: 'Medium',
      category: 'SEO & Alt',
      affectedUrls: missingAltPages.map((r) => r.inputUrl),
      description: `${totalMissingAlt} <img> tag(s) across ${missingAltPages.length} page(s) have empty or missing alt text.`,
      recommendedFix:
        'Add keyword-relevant descriptive alt text on content images and empty alt="" only on purely decorative icons.',
      status: 'todo',
      createdAt: now,
    });
  }

  // Sort Critical -> High -> Medium -> Low
  const weight: Record<QaTaskPriority, number> = {
    Critical: 0,
    High: 1,
    Medium: 2,
    Low: 3,
  };
  return tasks.sort((a, b) => weight[a.priority] - weight[b.priority]);
}

export function buildClientShareSummaryText(
  results: MultiLinkTestResult[],
  tasks: QaActionTask[],
  reportTitle: string,
  branding?: AgencyBranding
): string {
  const opt = buildSiteOptimizationReport(results);
  const agency = branding?.agencyName || 'Web Studio';
  const openTasks = tasks.filter((t) => t.status !== 'done');
  const lines: string[] = [
    `*${reportTitle || 'Website Optimization & QA Report'}*`,
    `Prepared by: ${agency}`,
    `Date: ${new Date().toLocaleDateString()}`,
    '',
    `*Overall Site Optimization Score: ${opt.overallScore}/100 (Grade ${opt.grade})*`,
    `- Pages Audited: ${opt.totalPagesTested} (${opt.passCount} Pass / ${opt.warningCount} Warn / ${opt.failCount} Fail)`,
    `- Domain, Hosting & SSL: ${opt.hostingSslScore}/100`,
    `- CTA & Redirect Health: ${opt.ctaScore}/100`,
    `- Images & Section Layout: ${opt.mediaLayoutScore}/100`,
    `- CSS & JS Code Health: ${opt.codeScore}/100`,
    `- SEO Image Alt Coverage: ${opt.seoAltScore}/100`,
    '',
    `*Prioritized Action Plan (${openTasks.length} Open Tasks):*`,
  ];

  if (openTasks.length === 0) {
    lines.push('- All QA checks passed! No pending fixes required.');
  } else {
    openTasks.forEach((t, idx) => {
      lines.push(`${idx + 1}. [${t.priority.toUpperCase()}] ${t.title}`);
      lines.push(`   Fix: ${t.recommendedFix}`);
    });
  }

  return lines.join('\n');
}

function escapeHtml(raw: string): string {
  return String(raw || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function exportClientShareHtml(
  results: MultiLinkTestResult[],
  tasks: QaActionTask[],
  reportTitle: string,
  branding?: AgencyBranding
): void {
  if (!results || results.length === 0) return;

  const opt = buildSiteOptimizationReport(results);
  const agencyName = escapeHtml(branding?.agencyName || 'Web Studio');
  const contactEmail = escapeHtml(branding?.contactEmail || '');
  const titleSafe = escapeHtml(reportTitle || 'Website Optimization & QA Report');
  const generated = escapeHtml(new Date().toLocaleString());

  const pageRows = results
    .map((r) => {
      const codeErrs =
        r.codeSummary.stylesheetsBroken +
        r.codeSummary.scriptsBroken +
        r.codeSummary.inlineJsErrors +
        r.codeSummary.cssErrors;
      const badgeColor =
        r.overallStatus === 'pass'
          ? '#10b981'
          : r.overallStatus === 'warning'
          ? '#f59e0b'
          : '#ef4444';
      return `<tr>
        <td><strong>${escapeHtml(r.pageTitle || r.domainHosting.hostname)}</strong><br><small style="color:#64748b">${escapeHtml(r.inputUrl)}</small></td>
        <td><span style="color:${badgeColor};font-weight:700">${escapeHtml(r.overallStatus.toUpperCase())}</span></td>
        <td>${escapeHtml(r.domainHosting.hostingStatus)}${r.httpStatus ? ` (${r.httpStatus})` : ''}</td>
        <td>${r.ctaSummary.redirectingCount}/${r.ctaSummary.total} OK (${r.ctaSummary.brokenOrMissingCount} Fail)</td>
        <td>${r.imageSummary.loadedCount}/${r.imageSummary.total} OK (${r.imageSummary.brokenCount} Broken, ${r.imageSummary.sectionErrors.length} Sec Err)</td>
        <td>${codeErrs} Error(s)</td>
      </tr>`;
    })
    .join('\n');

  const taskRows =
    tasks.length === 0
      ? '<tr><td colspan="5" style="text-align:center;color:#64748b;padding:16px">All checks passed with zero open action items.</td></tr>'
      : tasks
          .map((t) => {
            const pColor =
              t.priority === 'Critical'
                ? '#dc2626'
                : t.priority === 'High'
                ? '#d97706'
                : t.priority === 'Medium'
                ? '#2563eb'
                : '#475569';
            const statusText =
              t.status === 'done'
                ? 'Done'
                : t.status === 'in_progress'
                ? 'In Progress'
                : 'To Do';
            return `<tr>
              <td style="font-weight:700;color:${pColor}">${escapeHtml(t.priority)}</td>
              <td>${escapeHtml(t.category)}</td>
              <td><strong>${escapeHtml(t.title)}</strong><br><small style="color:#475569">${escapeHtml(t.description)}</small></td>
              <td>${escapeHtml(t.recommendedFix)}</td>
              <td>${escapeHtml(statusText)}</td>
            </tr>`;
          })
          .join('\n');

  const htmlDoc = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${titleSafe} — ${agencyName}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background:#f8fafc; color:#0f172a; margin:0; padding:32px 16px; }
    .container { max-width:1040px; margin:0 auto; background:#ffffff; border:1px solid #e2e8f0; border-radius:16px; overflow:hidden; box-shadow:0 10px 30px rgba(15,23,42,0.06); }
    .header { background:#0f172a; color:#f8fafc; padding:28px 32px; display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:16px; }
    .header h1 { margin:0; font-size:22px; }
    .header p { margin:6px 0 0; color:#94a3b8; font-size:13px; }
    .score-box { background:#1e293b; border:1px solid #334155; padding:12px 20px; border-radius:12px; text-align:center; }
    .score-num { font-size:28px; font-weight:800; color:#38bdf8; }
    .section { padding:24px 32px; border-top:1px solid #e2e8f0; }
    .section h2 { margin:0 0 14px; font-size:16px; color:#0f172a; }
    .grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(170px,1fr)); gap:12px; }
    .metric { background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; padding:14px; }
    .metric-label { font-size:12px; color:#64748b; }
    .metric-val { font-size:20px; font-weight:700; margin-top:4px; color:#0f172a; }
    table { width:100%; border-collapse:collapse; font-size:13px; }
    th { text-align:left; background:#f1f5f9; color:#334155; padding:10px 12px; border-bottom:1px solid #cbd5e1; font-size:12px; }
    td { padding:10px 12px; border-bottom:1px solid #e2e8f0; vertical-align:top; }
    .footer { background:#f8fafc; padding:18px 32px; font-size:12px; color:#64748b; text-align:center; border-top:1px solid #e2e8f0; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div>
        <h1>${titleSafe}</h1>
        <p>Prepared by ${agencyName}${contactEmail ? ` • ${contactEmail}` : ''} • Generated ${generated}</p>
      </div>
      <div class="score-box">
        <div style="font-size:11px;color:#94a3b8;text-transform:uppercase">Site Optimization Score</div>
        <div class="score-num">${opt.overallScore}/100 (${opt.grade})</div>
      </div>
    </div>

    <div class="section">
      <h2>Category Optimization Health</h2>
      <div class="grid">
        <div class="metric"><div class="metric-label">Pages Tested</div><div class="metric-val">${opt.totalPagesTested} (${opt.passCount} Pass)</div></div>
        <div class="metric"><div class="metric-label">Domain, Hosting & SSL</div><div class="metric-val">${opt.hostingSslScore}/100</div></div>
        <div class="metric"><div class="metric-label">CTA & Redirects</div><div class="metric-val">${opt.ctaScore}/100</div></div>
        <div class="metric"><div class="metric-label">Images & Section DOM</div><div class="metric-val">${opt.mediaLayoutScore}/100</div></div>
        <div class="metric"><div class="metric-label">CSS & JS Code</div><div class="metric-val">${opt.codeScore}/100</div></div>
        <div class="metric"><div class="metric-label">SEO Alt Attributes</div><div class="metric-val">${opt.seoAltScore}/100</div></div>
      </div>
    </div>

    <div class="section">
      <h2>Prioritized Client Action Plan & Dev Tasks (${tasks.length})</h2>
      <table>
        <thead>
          <tr><th>Priority</th><th>Category</th><th>Issue / Task</th><th>Recommended Fix</th><th>Status</th></tr>
        </thead>
        <tbody>${taskRows}</tbody>
      </table>
    </div>

    <div class="section">
      <h2>Audited Domain Pages (${results.length})</h2>
      <table>
        <thead>
          <tr><th>Page</th><th>Status</th><th>Hosting</th><th>CTA Redirects</th><th>Images & Sections</th><th>CSS / JS</th></tr>
        </thead>
        <tbody>${pageRows}</tbody>
      </table>
    </div>

    <div class="footer">
      Generated by ${agencyName} • Shareable Client Optimization & QA Report
    </div>
  </div>
</body>
</html>`;

  const blob = new Blob([htmlDoc], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `client-site-optimization-${new Date().toISOString().slice(0, 10)}.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
