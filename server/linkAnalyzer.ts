import dns from 'dns/promises';
import vm from 'vm';
import * as cheerio from 'cheerio';
import type {
  MultiLinkTestResult,
  LinkTestCtaItem,
  LinkTestImageItem,
  LinkTestSectionError,
  LinkTestDomainHosting,
  LinkTestCodeError,
  DomainCrawledPage,
} from '../src/types/index.js';

const BROWSER_HEADERS: Record<string, string> = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
  Accept:
    'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
  'Accept-Language': 'en-US,en;q=0.9',
};

async function runWithConcurrency<T, R>(
  items: T[],
  limit: number,
  worker: (item: T, index: number) => Promise<R>
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let nextIndex = 0;

  async function next(): Promise<void> {
    while (nextIndex < items.length) {
      const current = nextIndex++;
      results[current] = await worker(items[current], current);
    }
  }

  const runners = Array.from({ length: Math.min(limit, items.length) }, () => next());
  await Promise.all(runners);
  return results;
}

export function sanitizeInputUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function getRootDomain(hostname: string): string {
  const clean = hostname.replace(/^www\./i, '').toLowerCase();
  const parts = clean.split('.').filter(Boolean);
  if (parts.length <= 2) return clean;
  const twoPartTlds = new Set([
    'co.uk',
    'org.uk',
    'ac.uk',
    'co.in',
    'org.in',
    'net.in',
    'com.au',
    'net.au',
    'org.au',
    'co.nz',
    'co.jp',
    'com.br',
    'com.sg',
    'com.my',
    'co.za',
  ]);
  const lastTwo = parts.slice(-2).join('.');
  if (twoPartTlds.has(lastTwo) && parts.length >= 3) {
    return parts.slice(-3).join('.');
  }
  return parts.slice(-2).join('.');
}

function detectHostingProvider(headers: Headers): string {
  const server = (headers.get('server') || '').toLowerCase();
  if (headers.get('cf-ray') || server.includes('cloudflare')) return 'Cloudflare';
  if (headers.get('x-vercel-id') || server.includes('vercel')) return 'Vercel';
  if (headers.get('x-nf-request-id') || server.includes('netlify')) return 'Netlify';
  if (headers.get('x-amz-cf-id') || server.includes('cloudfront') || server.includes('amazons3')) {
    return 'AWS / CloudFront';
  }
  if (headers.get('x-github-request-id') || server.includes('github.com')) return 'GitHub Pages';
  if (headers.get('x-shopify-stage') || server.includes('shopify')) return 'Shopify';
  if (headers.get('x-wix-request-id')) return 'Wix';
  if (server.includes('squarespace')) return 'Squarespace';
  if (server.includes('litespeed')) return 'LiteSpeed';
  if (server.includes('nginx')) return 'Nginx';
  if (server.includes('apache')) return 'Apache';
  if (server.includes('gse') || server.includes('google')) return 'Google Cloud / Hosting';
  if (server.includes('microsoft-iis')) return 'Microsoft IIS';
  const rawServer = headers.get('server');
  return rawServer ? rawServer : 'Standard Web Host';
}

function resolveUrlSafe(raw: string, base: string): string | null {
  try {
    return new URL(raw, base).toString();
  } catch {
    return null;
  }
}

async function fetchWithTimeout(
  url: string,
  options: RequestInit & { timeoutMs?: number } = {}
): Promise<Response> {
  const { timeoutMs = 6000, ...rest } = options;
  return fetch(url, {
    ...rest,
    headers: {
      ...BROWSER_HEADERS,
      ...(rest.headers || {}),
    },
    signal: AbortSignal.timeout(timeoutMs),
  });
}

async function checkDomainAndHosting(
  targetUrl: string
): Promise<{
  domainHosting: LinkTestDomainHosting;
  html: string;
  finalUrl: string;
  fetchError?: string;
}> {
  const parsed = new URL(targetUrl);
  const hostname = parsed.hostname;
  const rootDomain = getRootDomain(hostname);

  // Parallel DNS & RDAP check
  const [aRes, aaaaRes, nsRes, cnameRes, rdapRes] = await Promise.allSettled([
    dns.resolve4(hostname),
    dns.resolve6(hostname),
    dns.resolveNs(rootDomain),
    dns.resolveCname(hostname),
    fetch(`https://rdap.org/domain/${encodeURIComponent(rootDomain)}`, {
      signal: AbortSignal.timeout(3500),
      headers: { Accept: 'application/rdap+json, application/json' },
    }),
  ]);

  const ipAddresses: string[] = [];
  if (aRes.status === 'fulfilled') ipAddresses.push(...aRes.value);
  if (aaaaRes.status === 'fulfilled') ipAddresses.push(...aaaaRes.value);
  if (ipAddresses.length === 0 && cnameRes.status === 'fulfilled' && cnameRes.value.length > 0) {
    try {
      const lookup = await dns.lookup(hostname);
      if (lookup?.address) ipAddresses.push(lookup.address);
    } catch {
      // ignore
    }
  }

  const nameservers = nsRes.status === 'fulfilled' ? nsRes.value : [];

  let rdapRegistered: boolean | null = null;
  let registrar: string | null = null;

  if (rdapRes.status === 'fulfilled') {
    if (rdapRes.value.status === 200) {
      rdapRegistered = true;
      try {
        const rdapData: any = await rdapRes.value.json();
        const registrarEntity = (rdapData.entities || []).find(
          (e: any) => Array.isArray(e.roles) && e.roles.includes('registrar')
        );
        const fnField = registrarEntity?.vcardArray?.[1]?.find(
          (item: any) => Array.isArray(item) && item[0] === 'fn'
        );
        if (fnField?.[3]) registrar = String(fnField[3]);
      } catch {
        // ignore JSON parse issues
      }
    } else if (rdapRes.value.status === 404) {
      rdapRegistered = false;
    }
  }

  // HTTP / HTTPS Fetch
  let html = '';
  let finalUrl = targetUrl;
  let httpStatus: number | null = null;
  let responseTimeMs: number | null = null;
  let sslValid = false;
  let hostingProvider = 'Unknown';
  let fetchError: string | undefined;

  const start = Date.now();
  try {
    const res = await fetchWithTimeout(targetUrl, {
      method: 'GET',
      redirect: 'follow',
      timeoutMs: 8000,
    });
    responseTimeMs = Date.now() - start;
    httpStatus = res.status;
    finalUrl = res.url || targetUrl;
    sslValid = finalUrl.startsWith('https://');
    hostingProvider = detectHostingProvider(res.headers);
    const ct = (res.headers.get('content-type') || '').toLowerCase();
    if (ct.includes('text/html') || ct.includes('application/xhtml') || ct === '') {
      html = await res.text();
    }
  } catch (err: any) {
    // If HTTPS failed, try HTTP fallback to test if hosting exists without SSL
    if (targetUrl.startsWith('https://')) {
      const httpFallback = targetUrl.replace(/^https:\/\//i, 'http://');
      const fallbackStart = Date.now();
      try {
        const res = await fetchWithTimeout(httpFallback, {
          method: 'GET',
          redirect: 'follow',
          timeoutMs: 6000,
        });
        responseTimeMs = Date.now() - fallbackStart;
        httpStatus = res.status;
        finalUrl = res.url || httpFallback;
        sslValid = finalUrl.startsWith('https://');
        hostingProvider = detectHostingProvider(res.headers);
        html = await res.text();
        fetchError = 'HTTPS failed (SSL invalid or unavailable); reachable over HTTP only';
      } catch (fallbackErr: any) {
        responseTimeMs = Date.now() - start;
        fetchError = err?.cause?.message || err?.message || fallbackErr?.message || 'Host unreachable';
      }
    } else {
      responseTimeMs = Date.now() - start;
      fetchError = err?.cause?.message || err?.message || 'Host unreachable';
    }
  }

  const hasDns = ipAddresses.length > 0 || nameservers.length > 0 || httpStatus !== null;
  let domainAvailable = false;
  let domainStatus: LinkTestDomainHosting['domainStatus'] = 'DNS Unresolved';

  if (hasDns || rdapRegistered === true) {
    domainAvailable = false;
    domainStatus = 'Active (Registered)';
  } else if (rdapRegistered === false) {
    domainAvailable = true;
    domainStatus = 'Available (Unregistered)';
  }

  let hostingAvailable = false;
  let hostingStatus: LinkTestDomainHosting['hostingStatus'] = 'Unreachable';

  if (httpStatus !== null) {
    if (httpStatus >= 500) {
      hostingAvailable = false;
      hostingStatus = 'Server Error (5xx)';
    } else if (httpStatus === 403) {
      hostingAvailable = true;
      hostingStatus = 'Blocked / 403';
    } else {
      hostingAvailable = true;
      hostingStatus = 'Online';
    }
  }

  return {
    domainHosting: {
      hostname,
      rootDomain,
      domainAvailable,
      domainStatus,
      hostingAvailable,
      hostingStatus,
      sslValid,
      httpStatus,
      responseTimeMs,
      ipAddresses: Array.from(new Set(ipAddresses)).slice(0, 5),
      nameservers: Array.from(new Set(nameservers)).slice(0, 5),
      hostingProvider,
      registrar,
      finalUrl,
    },
    html,
    finalUrl,
    fetchError,
  };
}

function extractHtmlMetaOrJsRedirect(htmlSnippet: string, baseUrl: string): string | null {
  if (!htmlSnippet || htmlSnippet.length > 150000) return null;

  // 1. <meta http-equiv="refresh" content="0;url=https://...">
  const metaMatch = htmlSnippet.match(
    /<meta[^>]+http-equiv\s*=\s*["']?refresh["']?[^>]+content\s*=\s*["'][^"']*?url\s*=\s*([^"'\s>]+)/i
  );
  if (metaMatch?.[1]) {
    const resolved = resolveUrlSafe(metaMatch[1].replace(/['"]/g, '').trim(), baseUrl);
    if (resolved && /^https?:\/\//i.test(resolved)) return resolved;
  }

  // 2. Immediate JS redirect in short redirect-bridge pages (< 25KB)
  if (htmlSnippet.length < 25000) {
    const jsRedirectMatch = htmlSnippet.match(
      /(?:window\.location(?:\.href)?|location\.href|top\.location(?:\.href)?)\s*=\s*["']([^"']+)["']|(?:location\.replace|location\.assign)\(\s*["']([^"']+)["']\s*\)/i
    );
    const rawTarget = jsRedirectMatch?.[1] || jsRedirectMatch?.[2];
    if (rawTarget && !rawTarget.startsWith('#')) {
      const resolved = resolveUrlSafe(rawTarget.trim(), baseUrl);
      if (resolved && /^https?:\/\//i.test(resolved) && resolved !== baseUrl) {
        return resolved;
      }
    }
  }

  return null;
}

async function traceRedirectTarget(
  url: string,
  refererUrl?: string
): Promise<{
  redirected: boolean;
  redirectCount: number;
  redirectChain: { url: string; status: number }[];
  finalUrl: string | null;
  statusCode: number | null;
  error?: string;
}> {
  const chain: { url: string; status: number }[] = [];
  let current = url;
  const seen = new Set<string>();
  const extraHeaders: Record<string, string> = refererUrl ? { Referer: refererUrl } : {};

  try {
    for (let hop = 0; hop < 6; hop++) {
      if (seen.has(current)) break;
      seen.add(current);

      let res: Response;
      let usedGet = false;
      try {
        res = await fetchWithTimeout(current, {
          method: 'HEAD',
          redirect: 'manual',
          timeoutMs: 5000,
          headers: extraHeaders,
        });
        // Many checkout / payment / funnel servers reject or misreport HEAD with 400/403/404/405/501
        if (res.status >= 400) {
          usedGet = true;
          res = await fetchWithTimeout(current, {
            method: 'GET',
            redirect: 'manual',
            timeoutMs: 5000,
            headers: extraHeaders,
          });
        }
      } catch {
        usedGet = true;
        res = await fetchWithTimeout(current, {
          method: 'GET',
          redirect: 'manual',
          timeoutMs: 5000,
          headers: extraHeaders,
        });
      }

      chain.push({ url: current, status: res.status });

      if (res.status >= 300 && res.status < 400) {
        const loc = res.headers.get('location');
        if (!loc) {
          return {
            redirected: chain.length > 1 || res.status >= 300,
            redirectCount: Math.max(0, chain.length - 1),
            redirectChain: chain,
            finalUrl: current,
            statusCode: res.status,
          };
        }
        const nextUrl = resolveUrlSafe(loc, current);
        if (!nextUrl) break;
        current = nextUrl;
        continue;
      }

      // Check for <meta refresh> or JS redirect bridge on 200 HTML responses
      if (res.status >= 200 && res.status < 300) {
        const ct = (res.headers.get('content-type') || '').toLowerCase();
        if (ct.includes('text/html')) {
          let htmlBody = '';
          try {
            if (!usedGet) {
              const getRes = await fetchWithTimeout(current, {
                method: 'GET',
                redirect: 'manual',
                timeoutMs: 4500,
                headers: extraHeaders,
              });
              if (getRes.ok) htmlBody = await getRes.text();
            } else {
              htmlBody = await res.text();
            }
          } catch {
            // ignore body read error
          }
          const bridgeNext = extractHtmlMetaOrJsRedirect(htmlBody, current);
          if (bridgeNext && !seen.has(bridgeNext)) {
            current = bridgeNext;
            continue;
          }
        }
      }

      return {
        redirected: chain.length > 1,
        redirectCount: Math.max(0, chain.length - 1),
        redirectChain: chain,
        finalUrl: current,
        statusCode: res.status,
      };
    }

    return {
      redirected: chain.length > 1,
      redirectCount: Math.max(0, chain.length - 1),
      redirectChain: chain,
      finalUrl: current,
      statusCode: chain[chain.length - 1]?.status ?? null,
    };
  } catch (err: any) {
    return {
      redirected: chain.length > 1,
      redirectCount: Math.max(0, chain.length - 1),
      redirectChain: chain,
      finalUrl: current,
      statusCode: null,
      error: err?.message || 'Request failed or timed out',
    };
  }
}

const CTA_CLASS_PATTERN =
  /\b(btn|button|cta|action|primary|secondary|hero-btn|nav-cta|shop-now|buy-now|get-started|book-now|signup|sign-up|checkout|pay-now|enroll|rounded-full)\b/i;
const CTA_TEXT_PATTERN =
  /\b(book|buy|order|shop|get started|start|sign up|signup|log in|login|register|subscribe|contact|call|schedule|demo|try|download|learn more|explore|view|apply|join|checkout|cart|quote|consult|enquire|whatsapp|claim|request|talk to|free trial|get quote|pay|donate|enroll|reserve|grab|unlock|access|upgrade|activate|proceed|continue|confirm|purchase|place order|add to cart|complete|instant|seat|spot|ticket|pass|workshop|masterclass|course|bundle|offer|get access)\b/i;

function isRazorpayUrl(urlStr: string): boolean {
  if (!urlStr) return false;
  try {
    const parsed = new URL(urlStr);
    const host = parsed.hostname.toLowerCase();
    return (
      host === 'rzp.io' ||
      host.endsWith('.rzp.io') ||
      host === 'rzp.in' ||
      host.endsWith('.rzp.in') ||
      host.includes('razorpay') ||
      host.includes('razerpay')
    );
  } catch {
    return /(razorpay|razerpay|rzp\.io|rzp\.in)/i.test(urlStr);
  }
}

function isCheckoutOrPaymentUrl(urlStr: string): boolean {
  if (!urlStr) return false;
  if (isRazorpayUrl(urlStr)) return true;
  return /(\/checkout|\/cart|\/pay\b|\/payment|\/order|\/billing|\/enroll|stripe\.com|cashfree|instamojo|payumoney|payu\.in|paypal\.com|gumroad\.com|lemonsqueezy\.com|cosmofeed\.com|superprofile\.bio|tagmango\.com|topmate\.io|myshopify\.com|shopify\.com|phonepe\.com)/i.test(
    urlStr
  );
}

function isSectionAnchorHref(rawHref: string, pageFinalUrl: string): boolean {
  if (!rawHref) return false;
  // In-page section anchor like #services, #contact, #pricing (but NOT bare '#')
  if (rawHref.startsWith('#') && rawHref.length > 1) {
    return true;
  }
  // Same-page URL with a #section hash (e.g., /#contact or https://site.com/#pricing)
  const hashIdx = rawHref.indexOf('#');
  if (hashIdx > 0 && hashIdx < rawHref.length - 1) {
    try {
      const target = new URL(rawHref, pageFinalUrl);
      const base = new URL(pageFinalUrl);
      const targetBase = `${target.origin}${target.pathname.replace(/\/$/, '')}${target.search}`;
      const pageBase = `${base.origin}${base.pathname.replace(/\/$/, '')}${base.search}`;
      if (targetBase === pageBase && target.hash.length > 1) {
        return true;
      }
    } catch {
      // ignore invalid URL
    }
  }
  return false;
}

const DATA_REDIRECT_ATTRS = [
  'formaction',
  'data-href',
  'data-url',
  'data-link',
  'data-redirect',
  'data-redirect-url',
  'data-target-url',
  'data-checkout',
  'data-checkout-url',
  'data-payment-url',
  'data-buy-url',
  'data-action',
];

function extractJsCtaBindings($: cheerio.CheerioAPI) {
  let combinedScripts = '';
  $('script:not([src])').each((_, el) => {
    const type = ($(el).attr('type') || '').trim().toLowerCase();
    if (type && type.includes('json')) return;
    combinedScripts += '\n' + ($(el).html() || '');
  });

  const extractUrlFromJsSnippet = (snippet: string): string | null => {
    if (!snippet) return null;
    const locMatch = snippet.match(
      /(?:window\.location(?:\.href)?|location\.href|location\.assign|location\.replace|window\.open)\s*(?:=|\()\s*[`'"]([^`'"]+)[`'"]/i
    );
    if (locMatch?.[1]) return locMatch[1].trim();
    const urlMatch = snippet.match(/[`'"](https?:\/\/[^`'"]+|[./][^`'"]*?(?:checkout|pay|cart|order|razorpay|rzp)[^`'"]*)[`'"]/i);
    if (urlMatch?.[1]) return urlMatch[1].trim();
    return null;
  };

  const resolveFunctionUrl = (fnName: string): string | null => {
    if (!fnName || !combinedScripts) return null;
    const escaped = fnName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const fnRegex = new RegExp(
      `(?:function\\s+${escaped}\\s*\\([^)]*\\)|(?:const|let|var)\\s+${escaped}\\s*=\\s*(?:async\\s*)?(?:\\([^)]*\\)|[a-zA-Z0-9_$]+)\\s*=>|${escaped}\\s*=\\s*function\\s*\\([^)]*\\))\\s*\\{([\\s\\S]{1,1200}?)\\}`,
      'i'
    );
    const match = combinedScripts.match(fnRegex);
    if (match?.[1]) {
      return extractUrlFromJsSnippet(match[1]);
    }
    return null;
  };

  const resolveSelectorUrl = (id?: string, classes?: string): string | null => {
    if (!combinedScripts) return null;
    const selectors: string[] = [];
    if (id) selectors.push(`#${id}`, id);
    if (classes) {
      for (const cls of classes.split(/\s+/).filter(Boolean)) {
        if (CTA_CLASS_PATTERN.test(cls)) selectors.push(`.${cls}`);
      }
    }
    for (const sel of selectors) {
      const escaped = sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const listenerRegex = new RegExp(
        `(?:getElementById|querySelector(?:All)?|\\$)\\s*\\(\\s*['"\`]${escaped}['"\`]\\s*\\)[\\s\\S]{0,250}?(?:window\\.location(?:\\.href)?|location\\.href|location\\.assign|location\\.replace|window\\.open)\\s*(?:=|\\()\\s*['"\`]([^'"\`]+)['"\`]`,
        'i'
      );
      const m = combinedScripts.match(listenerRegex);
      if (m?.[1]) return m[1].trim();
    }
    return null;
  };

  const resolveOnclickUrl = (onclick: string): string | null => {
    if (!onclick) return null;
    // Direct URL inside onclick
    const directMatch = onclick.match(/[`'"](https?:\/\/[^`'"]+|\/[^`'"]+|#[^`'"]+|[a-zA-Z0-9_.-]+\.(?:html?|php|aspx?)(?:\?[^`'"]*)?)[`'"]/i);
    if (directMatch?.[1]) return directMatch[1].trim();

    // Function invocation e.g. onclick="goToCheckout()"
    const fnCallMatch = onclick.match(/^[\s;]*(?:return\s+)?([a-zA-Z_$][a-zA-Z0-9_$]*)\s*\(/);
    if (fnCallMatch?.[1]) {
      return resolveFunctionUrl(fnCallMatch[1]);
    }
    return null;
  };

  return { resolveSelectorUrl, resolveOnclickUrl };
}

function getRedirectAttrUrl($el: cheerio.Cheerio<any>): string {
  for (const attr of DATA_REDIRECT_ATTRS) {
    const val = ($el.attr(attr) || '').trim();
    if (val && val !== '#' && !/^javascript:/i.test(val)) {
      return val;
    }
  }
  const attrs = $el.attr() || {};
  for (const [key, rawVal] of Object.entries(attrs)) {
    if (!key.startsWith('data-')) continue;
    const val = (rawVal || '').trim();
    if (/^https?:\/\//i.test(val) && !/\.(png|jpe?g|webp|gif|svg|css|js)(\?|$)/i.test(val)) {
      return val;
    }
  }
  return '';
}

async function checkCtasAndRedirects(
  $: cheerio.CheerioAPI,
  pageFinalUrl: string
): Promise<{ items: LinkTestCtaItem[]; skippedSectionCount: number }> {
  const baseTagHref = ($('base[href]').attr('href') || '').trim();
  const baseResolveUrl = baseTagHref ? resolveUrlSafe(baseTagHref, pageFinalUrl) || pageFinalUrl : pageFinalUrl;

  const { resolveSelectorUrl, resolveOnclickUrl } = extractJsCtaBindings($);

  const candidates: {
    text: string;
    tag: 'a' | 'button' | 'form';
    href: string;
    formMethod?: string;
    razorpayEmbed?: boolean;
  }[] = [];
  const seenKeys = new Set<string>();
  let skippedSectionCount = 0;

  $('a').each((_, el) => {
    const $el = $(el);
    let href = ($el.attr('href') || '').trim();
    const classAttr = $el.attr('class') || '';
    const childClasses = $el
      .find('button, span, div')
      .map((_, c) => $(c).attr('class') || '')
      .get()
      .join(' ');
    const roleAttr = $el.attr('role') || '';
    const rawText = (
      $el.text() ||
      $el.attr('aria-label') ||
      $el.attr('title') ||
      $el.find('img').attr('alt') ||
      ''
    )
      .replace(/\s+/g, ' ')
      .trim();

    // Check data-* / onclick / inline script binding if href is missing, '#', or javascript:
    if (!href || href === '#' || /^javascript:/i.test(href)) {
      const dataAttrUrl = getRedirectAttrUrl($el);
      const onclickUrl = resolveOnclickUrl(($el.attr('onclick') || '').trim());
      const scriptUrl = resolveSelectorUrl($el.attr('id'), `${classAttr} ${childClasses}`);
      href = dataAttrUrl || onclickUrl || scriptUrl || href;
    }

    const inActionZone =
      $el.closest('header, nav, section:first-of-type, .hero, footer').length > 0;

    const isLikelyCta =
      CTA_CLASS_PATTERN.test(classAttr) ||
      CTA_CLASS_PATTERN.test(childClasses) ||
      roleAttr.toLowerCase() === 'button' ||
      CTA_TEXT_PATTERN.test(rawText) ||
      isCheckoutOrPaymentUrl(href) ||
      (inActionZone && rawText.length > 1 && rawText.length <= 45);

    if (!isLikelyCta) return;

    // Skip section redirections (#section / same-page #hash)
    if (isSectionAnchorHref(href, baseResolveUrl)) {
      skippedSectionCount++;
      return;
    }

    const label = rawText || '[Icon / Image CTA]';
    const key = `a:${label.toLowerCase()}:${href}`;
    if (seenKeys.has(key)) return;
    seenKeys.add(key);

    candidates.push({
      text: label.slice(0, 70),
      tag: 'a',
      href,
    });
  });

  // Fallback: if no CTA matched heuristics, sample primary non-section <a> links on page
  if (candidates.length === 0) {
    $('a[href]').each((_, el) => {
      if (candidates.length >= 15) return false;
      const $el = $(el);
      const href = ($el.attr('href') || '').trim();
      if (isSectionAnchorHref(href, baseResolveUrl)) {
        skippedSectionCount++;
        return;
      }
      const label = ($el.text() || $el.attr('aria-label') || href).replace(/\s+/g, ' ').trim();
      if (!label) return;
      const key = `a:${label.toLowerCase()}:${href}`;
      if (seenKeys.has(key)) return;
      seenKeys.add(key);
      candidates.push({ text: label.slice(0, 70), tag: 'a', href });
    });
  }

  // Detect Razorpay embedded payment button forms (<form><script src="...razorpay..."></script></form>)
  $('form').each((_, el) => {
    const $form = $(el);
    const rzpScript = $form.find('script[src*="razorpay"], script[src*="razerpay"], script[data-payment_button_id]');
    if (rzpScript.length > 0) {
      const btnId = rzpScript.attr('data-payment_button_id') || '';
      const srcUrl = rzpScript.attr('src') || 'https://checkout.razorpay.com';
      const label = $form.attr('aria-label') || 'Razorpay Checkout Button';
      const key = `form:${label.toLowerCase()}:${btnId || srcUrl}`;
      if (!seenKeys.has(key)) {
        seenKeys.add(key);
        candidates.push({
          text: label.slice(0, 70),
          tag: 'form',
          href: btnId ? `https://pages.razorpay.com/pl_${btnId}` : srcUrl,
          razorpayEmbed: true,
        });
      }
    }
  });

  // Inspect <button>, <input type="submit|button">, and [role="button"]/[onclick] CTA elements not inside <a>
  $('button, input[type="submit"], input[type="button"], [role="button"][onclick], [onclick].btn, [onclick].cta').each((_, el) => {
    const $el = $(el);
    if ($el.closest('a').length > 0) return;
    const nodeName = ((el as any).tagName || '').toLowerCase();
    const typeAttr = ($el.attr('type') || '').toLowerCase();
    const $form = $el.closest('form');
    const formAction = $form.length > 0 ? ($form.attr('action') || '').trim() : '';
    const formMethod = $form.length > 0 ? ($form.attr('method') || 'GET').trim().toUpperCase() : undefined;
    const onclick = ($el.attr('onclick') || '').trim();
    const dataAttrUrl = getRedirectAttrUrl($el);
    const label = (
      nodeName === 'input'
        ? $el.attr('value') || $el.attr('aria-label') || '[Submit]'
        : $el.text() || $el.attr('aria-label') || '[Button]'
    )
      .replace(/\s+/g, ' ')
      .trim();
    if (!label || label.length > 60) return;

    // Skip obvious mobile hamburger / accordion / carousel controls unless they have CTA text
    const isUiToggle =
      /menu|toggle|close|dismiss|prev|next|slide|accordion|search/i.test(label) ||
      /menu|toggle|close|dismiss/i.test($el.attr('aria-label') || '');
    if (isUiToggle && !CTA_TEXT_PATTERN.test(label)) return;

    let href = '';
    let tag: 'button' | 'form' = 'button';

    if (dataAttrUrl) {
      href = dataAttrUrl;
    } else if (onclick) {
      href = resolveOnclickUrl(onclick) || '';
    } else {
      href = resolveSelectorUrl($el.attr('id'), $el.attr('class')) || '';
    }

    if (!href && formAction) {
      href = formAction;
      tag = 'form';
    }

    if (href && isSectionAnchorHref(href, baseResolveUrl)) {
      skippedSectionCount++;
      return;
    }

    // If inside a form with type=submit and no action (SPA/JS form), note it
    if ((typeAttr === 'submit' || nodeName === 'input') && $form.length > 0 && !href) {
      href = '[Form Submit]';
      tag = 'form';
    }

    const key = `${tag}:${label.toLowerCase()}:${href}`;
    if (seenKeys.has(key)) return;
    seenKeys.add(key);
    candidates.push({ text: label.slice(0, 70), tag, href, formMethod });
  });

  const limited = candidates.slice(0, 28);
  const urlTraceCache = new Map<string, Awaited<ReturnType<typeof traceRedirectTarget>>>();

  const items = await runWithConcurrency(limited, 6, async (item): Promise<LinkTestCtaItem> => {
    const rawHref = item.href;

    if (item.razorpayEmbed) {
      return {
        text: item.text,
        tag: item.tag,
        href: rawHref,
        resolvedUrl: rawHref,
        hasLink: true,
        redirected: true,
        isRazorpay: true,
        redirectCount: 0,
        redirectChain: [],
        finalUrl: rawHref,
        statusCode: 200,
        status: 'pass',
        note: 'Razorpay payment button/redirect detected — Passed (click Open Link to test manually)',
      };
    }

    if (!rawHref || rawHref === '#' || /^javascript:/i.test(rawHref)) {
      return {
        text: item.text,
        tag: item.tag,
        href: rawHref || '(missing href)',
        resolvedUrl: null,
        hasLink: false,
        redirected: false,
        redirectCount: 0,
        redirectChain: [],
        finalUrl: null,
        statusCode: null,
        status: 'fail',
        note:
          item.tag === 'button'
            ? 'Button CTA has no redirect href or form action'
            : `Dead CTA link (${rawHref || 'missing href'}) — does not redirect anywhere`,
      };
    }

    if (rawHref === '[Form Submit]') {
      return {
        text: item.text,
        tag: 'form',
        href: rawHref,
        resolvedUrl: null,
        hasLink: true,
        redirected: false,
        redirectCount: 0,
        redirectChain: [],
        finalUrl: null,
        statusCode: null,
        status: 'warning',
        note: 'Form submit button without explicit action URL (likely JS-handled)',
      };
    }

    if (/^(mailto:|tel:|sms:|whatsapp:)/i.test(rawHref)) {
      return {
        text: item.text,
        tag: item.tag,
        href: rawHref,
        resolvedUrl: rawHref,
        hasLink: true,
        redirected: false,
        redirectCount: 0,
        redirectChain: [],
        finalUrl: rawHref,
        statusCode: null,
        status: 'pass',
        note: 'Direct protocol action link (mailto/tel/messaging)',
      };
    }

    const resolved = resolveUrlSafe(rawHref, baseResolveUrl);
    if (!resolved || !/^https?:\/\//i.test(resolved)) {
      return {
        text: item.text,
        tag: item.tag,
        href: rawHref,
        resolvedUrl: resolved,
        hasLink: false,
        redirected: false,
        redirectCount: 0,
        redirectChain: [],
        finalUrl: null,
        statusCode: null,
        status: 'fail',
        note: 'Invalid or unresolvable CTA URL',
      };
    }

    let traced = urlTraceCache.get(resolved);
    if (!traced) {
      traced = await traceRedirectTarget(resolved, pageFinalUrl);
      urlTraceCache.set(resolved, traced);
    }

    const code = traced.statusCode;
    const isRedirected =
      traced.redirected ||
      (traced.finalUrl !== null &&
        traced.finalUrl.replace(/\/$/, '') !== resolved.replace(/\/$/, ''));
    const navigatesToPage =
      resolved.replace(/\/$/, '') !== pageFinalUrl.replace(/\/$/, '') || isRedirected;

    // Auto-pass Razorpay payment gateway links/redirects even if Razorpay blocks server bots (403/405/429/etc.)
    const isRzp =
      isRazorpayUrl(resolved) ||
      (traced.finalUrl ? isRazorpayUrl(traced.finalUrl) : false) ||
      traced.redirectChain.some((hop) => isRazorpayUrl(hop.url));

    if (isRzp) {
      return {
        text: item.text,
        tag: item.tag,
        href: rawHref,
        resolvedUrl: resolved,
        hasLink: true,
        redirected: true,
        isRazorpay: true,
        redirectCount: traced.redirectCount,
        redirectChain: traced.redirectChain,
        finalUrl: traced.finalUrl || resolved,
        statusCode: code,
        status: 'pass',
        note: `Razorpay payment redirect detected — Passed${code ? ` (HTTP ${code})` : ''} · Open Link for manual check`,
      };
    }

    // POST checkout forms that return 405 Method Not Allowed to GET/HEAD are valid POST endpoints
    if (item.formMethod === 'POST' && code === 405) {
      return {
        text: item.text,
        tag: item.tag,
        href: rawHref,
        resolvedUrl: resolved,
        hasLink: true,
        redirected: true,
        redirectCount: traced.redirectCount,
        redirectChain: traced.redirectChain,
        finalUrl: traced.finalUrl || resolved,
        statusCode: code,
        status: 'pass',
        note: 'POST checkout form endpoint active (HTTP 405 on GET)',
      };
    }

    if (traced.error || code === null) {
      return {
        text: item.text,
        tag: item.tag,
        href: rawHref,
        resolvedUrl: resolved,
        hasLink: true,
        redirected: isRedirected,
        redirectCount: traced.redirectCount,
        redirectChain: traced.redirectChain,
        finalUrl: traced.finalUrl,
        statusCode: null,
        status: 'fail',
        note: `Target unreachable: ${traced.error || 'Network timeout'}`,
      };
    }

    if (code >= 400) {
      const isCheckout =
        isCheckoutOrPaymentUrl(resolved) ||
        (traced.finalUrl ? isCheckoutOrPaymentUrl(traced.finalUrl) : false);

      if (code === 403 || code === 429 || (isCheckout && (code === 400 || code === 401 || code === 405))) {
        return {
          text: item.text,
          tag: item.tag,
          href: rawHref,
          resolvedUrl: resolved,
          hasLink: true,
          redirected: isRedirected || navigatesToPage,
          redirectCount: traced.redirectCount,
          redirectChain: traced.redirectChain,
          finalUrl: traced.finalUrl || resolved,
          statusCode: code,
          status: 'warning',
          note: isCheckout
            ? `Checkout link requires browser session or blocks bots (HTTP ${code}) · Open Link to verify`
            : `Link exists but bot-protected (HTTP ${code})`,
        };
      }
      return {
        text: item.text,
        tag: item.tag,
        href: rawHref,
        resolvedUrl: resolved,
        hasLink: true,
        redirected: isRedirected,
        redirectCount: traced.redirectCount,
        redirectChain: traced.redirectChain,
        finalUrl: traced.finalUrl,
        statusCode: code,
        status: 'fail',
        note: `Broken destination (HTTP ${code})`,
      };
    }

    return {
      text: item.text,
      tag: item.tag,
      href: rawHref,
      resolvedUrl: resolved,
      hasLink: true,
      redirected: isRedirected || navigatesToPage,
      redirectCount: traced.redirectCount,
      redirectChain: traced.redirectChain,
      finalUrl: traced.finalUrl,
      statusCode: code,
      status: 'pass',
      note:
        traced.redirectCount > 0
          ? `Redirects (${traced.redirectCount} hop${traced.redirectCount > 1 ? 's' : ''}) → HTTP ${code}`
          : navigatesToPage
          ? `Navigates to active page (HTTP ${code} OK)`
          : `Resolves to current URL (HTTP ${code} OK)`,
    };
  });

  return { items, skippedSectionCount };
}

async function checkImagesAndSections(
  $: cheerio.CheerioAPI,
  pageFinalUrl: string
): Promise<{
  items: LinkTestImageItem[];
  missingAltCount: number;
  sectionErrors: LinkTestSectionError[];
}> {
  const imageCandidates: {
    url: string;
    alt: string;
    sourceType: 'img' | 'picture' | 'bg-style';
    missingSrc?: boolean;
  }[] = [];
  const seenUrls = new Set<string>();
  let missingAltCount = 0;

  $('img').each((_, el) => {
    const $el = $(el);
    const alt = ($el.attr('alt') || '').trim();
    if (!alt) missingAltCount++;

    let rawSrc =
      ($el.attr('src') || '').trim() ||
      ($el.attr('data-src') || '').trim() ||
      ($el.attr('data-lazy-src') || '').trim();

    const srcset = ($el.attr('srcset') || $el.attr('data-srcset') || '').trim();
    if ((!rawSrc || rawSrc.startsWith('data:image/gif')) && srcset) {
      const firstSrcset = srcset.split(',')[0]?.trim().split(/\s+/)[0];
      if (firstSrcset) rawSrc = firstSrcset;
    }

    if (!rawSrc) {
      imageCandidates.push({
        url: '(missing src)',
        alt,
        sourceType: 'img',
        missingSrc: true,
      });
      return;
    }

    if (rawSrc.startsWith('data:image/')) {
      // Data URI check
      const isTinyBlank = rawSrc.length < 120 && !($el.attr('data-src') || $el.attr('srcset'));
      if (!seenUrls.has(rawSrc.slice(0, 80))) {
        seenUrls.add(rawSrc.slice(0, 80));
        imageCandidates.push({
          url: rawSrc.slice(0, 90) + (rawSrc.length > 90 ? '...' : ''),
          alt,
          sourceType: 'img',
          missingSrc: isTinyBlank,
        });
      }
      return;
    }

    const resolved = resolveUrlSafe(rawSrc, pageFinalUrl);
    if (resolved && !seenUrls.has(resolved)) {
      seenUrls.add(resolved);
      imageCandidates.push({ url: resolved, alt, sourceType: 'img' });
    }
  });

  $('picture source[srcset]').each((_, el) => {
    const srcset = ($(el).attr('srcset') || '').trim();
    const first = srcset.split(',')[0]?.trim().split(/\s+/)[0];
    if (!first || first.startsWith('data:')) return;
    const resolved = resolveUrlSafe(first, pageFinalUrl);
    if (resolved && !seenUrls.has(resolved)) {
      seenUrls.add(resolved);
      imageCandidates.push({ url: resolved, alt: 'Picture source', sourceType: 'picture' });
    }
  });

  $('[style*="background"]').each((_, el) => {
    const style = $(el).attr('style') || '';
    const matches = style.matchAll(/url\((['"]?)(.*?)\1\)/gi);
    for (const m of matches) {
      const raw = (m[2] || '').trim();
      if (!raw || raw.startsWith('data:')) continue;
      const resolved = resolveUrlSafe(raw, pageFinalUrl);
      if (resolved && !seenUrls.has(resolved)) {
        seenUrls.add(resolved);
        imageCandidates.push({ url: resolved, alt: 'CSS background', sourceType: 'bg-style' });
      }
    }
  });

  const limitedImages = imageCandidates.slice(0, 40);

  const items = await runWithConcurrency(limitedImages, 8, async (img): Promise<LinkTestImageItem> => {
    if (img.missingSrc) {
      return {
        url: img.url,
        alt: img.alt,
        sourceType: img.sourceType,
        statusCode: null,
        contentType: null,
        loaded: false,
        errorReason: 'Missing or blank image src attribute',
      };
    }

    if (img.url.startsWith('data:image/')) {
      return {
        url: img.url,
        alt: img.alt,
        sourceType: img.sourceType,
        statusCode: 200,
        contentType: 'data:image',
        loaded: true,
      };
    }

    try {
      let res = await fetchWithTimeout(img.url, {
        method: 'HEAD',
        redirect: 'follow',
        timeoutMs: 4500,
      });
      if (res.status === 405 || res.status === 403 || res.status === 501) {
        res = await fetchWithTimeout(img.url, {
          method: 'GET',
          redirect: 'follow',
          timeoutMs: 4500,
          headers: { Range: 'bytes=0-1023' },
        });
      }

      const ct = (res.headers.get('content-type') || '').toLowerCase();
      if (!res.ok) {
        return {
          url: img.url,
          alt: img.alt,
          sourceType: img.sourceType,
          statusCode: res.status,
          contentType: ct || null,
          loaded: false,
          errorReason: `HTTP ${res.status} error loading image`,
        };
      }

      if (ct.includes('text/html')) {
        return {
          url: img.url,
          alt: img.alt,
          sourceType: img.sourceType,
          statusCode: res.status,
          contentType: ct,
          loaded: false,
          errorReason: 'Server returned HTML error page instead of image',
        };
      }

      return {
        url: img.url,
        alt: img.alt,
        sourceType: img.sourceType,
        statusCode: res.status,
        contentType: ct || 'image/*',
        loaded: true,
      };
    } catch (err: any) {
      return {
        url: img.url,
        alt: img.alt,
        sourceType: img.sourceType,
        statusCode: null,
        contentType: null,
        loaded: false,
        errorReason: err?.message || 'Image request failed / timed out',
      };
    }
  });

  // Section Error Code Detection
  const sectionErrors: LinkTestSectionError[] = [];
  const seenSnippets = new Set<string>();

  const errorSignatureRegex =
    /(404\s*(?:not\s*found|page\s*not\s*found|error)|500\s*internal\s*server\s*error|502\s*bad\s*gateway|503\s*service\s*unavailable|504\s*gateway\s*timeout|403\s*forbidden|cloudflare\s*error\s*\d+|error\s*establishing\s*a\s*database\s*connection|fatal\s*error:|parse\s*error:|warning:\s*include\(|application\s*error:\s*a\s*client-side\s*exception|chunkloaderror|uncaught\s*(?:type|reference|syntax)error|\[object\s*object\]|failed\s*to\s*load\s*(?:image|resource|module)|image\s*not\s*found)/i;

  const $clone = cheerio.load($.html());
  $clone('script, style, noscript, svg').remove();

  $clone('section, main, article, header, footer, div').each((_, el) => {
    if (sectionErrors.length >= 15) return false;
    const $el = $clone(el);
    // Inspect leaf-ish containers to pinpoint the exact broken section
    if ($el.children('section, main, article, div').length > 2) return;
    const text = $el.text().replace(/\s+/g, ' ').trim();
    if (!text || text.length > 500) return;

    const match = text.match(errorSignatureRegex);
    if (match) {
      const snippetKey = text.slice(0, 80).toLowerCase();
      if (seenSnippets.has(snippetKey)) return;
      seenSnippets.add(snippetKey);

      const tagName = (el as any).tagName || 'section';
      const idOrClass =
        $el.attr('id') ? `#${$el.attr('id')}` : $el.attr('class') ? `.${($el.attr('class') || '').split(/\s+/)[0]}` : '';
      sectionErrors.push({
        section: `${tagName}${idOrClass}`,
        errorCodeOrType: match[0],
        snippet: text.slice(0, 160),
      });
    }
  });

  return { items, missingAltCount, sectionErrors };
}

function checkCssBraceBalance(cssText: string): string | null {
  let depth = 0;
  let inComment = false;
  let inString: string | null = null;

  for (let i = 0; i < cssText.length; i++) {
    const ch = cssText[i];
    const next = cssText[i + 1];

    if (inComment) {
      if (ch === '*' && next === '/') {
        inComment = false;
        i++;
      }
      continue;
    }

    if (inString) {
      if (ch === '\\') {
        i++;
        continue;
      }
      if (ch === inString) {
        inString = null;
      }
      continue;
    }

    if (ch === '/' && next === '*') {
      inComment = true;
      i++;
      continue;
    }
    if (ch === '"' || ch === "'") {
      inString = ch;
      continue;
    }
    if (ch === '{') depth++;
    if (ch === '}') {
      depth--;
      if (depth < 0) return 'Unexpected closing brace "}" in CSS';
    }
  }

  if (depth > 0) return `Unclosed CSS block (${depth} missing closing "}")`;
  return null;
}

async function checkCssAndJsErrors(
  $: cheerio.CheerioAPI,
  pageFinalUrl: string
): Promise<MultiLinkTestResult['codeSummary']> {
  const errors: LinkTestCodeError[] = [];
  const isHttpsPage = pageFinalUrl.startsWith('https://');
  let mixedContentCount = 0;

  // 1. External stylesheets
  const stylesheetUrls: string[] = [];
  const seenCss = new Set<string>();
  $('link[rel="stylesheet"][href], link[rel~="stylesheet"][href]').each((_, el) => {
    const href = ($(el).attr('href') || '').trim();
    if (!href) return;
    const resolved = resolveUrlSafe(href, pageFinalUrl);
    if (resolved && !seenCss.has(resolved)) {
      seenCss.add(resolved);
      stylesheetUrls.push(resolved);
    }
  });

  let stylesheetsBroken = 0;
  let cssErrors = 0;

  await runWithConcurrency(stylesheetUrls.slice(0, 20), 6, async (cssUrl) => {
    if (isHttpsPage && cssUrl.startsWith('http://')) {
      mixedContentCount++;
      cssErrors++;
      errors.push({
        type: 'CSS',
        severity: 'Warning',
        source: cssUrl,
        message: 'Mixed Content: insecure http:// stylesheet loaded on HTTPS page',
      });
    }

    try {
      const res = await fetchWithTimeout(cssUrl, { method: 'GET', redirect: 'follow', timeoutMs: 4500 });
      const ct = (res.headers.get('content-type') || '').toLowerCase();
      if (!res.ok) {
        stylesheetsBroken++;
        cssErrors++;
        errors.push({
          type: 'CSS',
          severity: 'Critical',
          source: cssUrl,
          statusCode: res.status,
          message: `Stylesheet failed to load (HTTP ${res.status})`,
        });
        return;
      }
      if (ct.includes('text/html')) {
        stylesheetsBroken++;
        cssErrors++;
        errors.push({
          type: 'CSS',
          severity: 'Critical',
          source: cssUrl,
          statusCode: res.status,
          message: 'Server returned text/html instead of text/css (broken CSS route)',
        });
        return;
      }
      const cssBody = await res.text();
      if (cssBody.length < 300000) {
        const braceErr = checkCssBraceBalance(cssBody);
        if (braceErr) {
          cssErrors++;
          errors.push({
            type: 'CSS',
            severity: 'Warning',
            source: cssUrl,
            statusCode: res.status,
            message: braceErr,
          });
        }
      }
    } catch (err: any) {
      stylesheetsBroken++;
      cssErrors++;
      errors.push({
        type: 'CSS',
        severity: 'Critical',
        source: cssUrl,
        message: `Stylesheet fetch failed: ${err?.message || 'Timeout'}`,
      });
    }
  });

  // 2. Inline <style> syntax checks
  $('style').each((idx, el) => {
    const content = $(el).html() || '';
    if (!content.trim() || content.length > 200000) return;
    const braceErr = checkCssBraceBalance(content);
    if (braceErr) {
      cssErrors++;
      errors.push({
        type: 'CSS',
        severity: 'Warning',
        source: `Inline <style> #${idx + 1}`,
        message: braceErr,
      });
    }
  });

  // 3. External JS files
  const scriptUrls: string[] = [];
  const seenJs = new Set<string>();
  $('script[src]').each((_, el) => {
    const src = ($(el).attr('src') || '').trim();
    if (!src) return;
    const resolved = resolveUrlSafe(src, pageFinalUrl);
    if (resolved && !seenJs.has(resolved)) {
      seenJs.add(resolved);
      scriptUrls.push(resolved);
    }
  });

  let scriptsBroken = 0;
  let inlineJsErrors = 0;

  await runWithConcurrency(scriptUrls.slice(0, 25), 6, async (jsUrl) => {
    if (isHttpsPage && jsUrl.startsWith('http://')) {
      mixedContentCount++;
      errors.push({
        type: 'JS',
        severity: 'Warning',
        source: jsUrl,
        message: 'Mixed Content: insecure http:// script loaded on HTTPS page',
      });
    }

    try {
      const res = await fetchWithTimeout(jsUrl, { method: 'GET', redirect: 'follow', timeoutMs: 4500 });
      const ct = (res.headers.get('content-type') || '').toLowerCase();
      if (!res.ok) {
        scriptsBroken++;
        errors.push({
          type: 'JS',
          severity: 'Critical',
          source: jsUrl,
          statusCode: res.status,
          message: `JavaScript bundle failed to load (HTTP ${res.status})`,
        });
        return;
      }
      if (ct.includes('text/html')) {
        scriptsBroken++;
        errors.push({
          type: 'JS',
          severity: 'Critical',
          source: jsUrl,
          statusCode: res.status,
          message: 'Server returned HTML instead of JavaScript (broken chunk / 404 fallback)',
        });
      }
    } catch (err: any) {
      scriptsBroken++;
      errors.push({
        type: 'JS',
        severity: 'Critical',
        source: jsUrl,
        message: `Script fetch failed: ${err?.message || 'Timeout'}`,
      });
    }
  });

  // 4. Inline <script> syntax check (non-module, non-JSON)
  $('script:not([src])').each((idx, el) => {
    const type = ($(el).attr('type') || '').trim().toLowerCase();
    const executableTypes = new Set(['', 'text/javascript', 'application/javascript', 'application/ecmascript']);
    if (!executableTypes.has(type)) return;

    const code = ($(el).html() || '').trim();
    if (!code || code.length > 200000) return;

    try {
      new vm.Script(code);
    } catch (err: any) {
      inlineJsErrors++;
      errors.push({
        type: 'JS',
        severity: 'Critical',
        source: `Inline <script> #${idx + 1}`,
        message: `SyntaxError: ${err?.message || 'Invalid inline JavaScript'}`,
      });
    }
  });

  // 5. Framework runtime error overlays in HTML
  if ($('#__next_error__, vite-error-overlay').length > 0) {
    inlineJsErrors++;
    errors.push({
      type: 'JS',
      severity: 'Critical',
      source: 'DOM Error Overlay',
      message: 'Framework runtime/build error overlay detected in rendered HTML',
    });
  }

  return {
    stylesheetsTotal: stylesheetUrls.length,
    stylesheetsBroken,
    scriptsTotal: scriptUrls.length,
    scriptsBroken,
    inlineJsErrors,
    cssErrors,
    mixedContentCount,
    errors,
  };
}

export async function analyzeSingleLinkQa(rawUrl: string): Promise<MultiLinkTestResult> {
  const sanitized = sanitizeInputUrl(rawUrl);
  const testedAt = new Date().toISOString();
  const id = `qa-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  try {
    new URL(sanitized);
  } catch {
    return {
      id,
      inputUrl: rawUrl,
      finalUrl: sanitized || rawUrl,
      testedAt,
      overallStatus: 'fail',
      pageTitle: 'Invalid URL',
      httpStatus: null,
      fetchError: 'Malformed URL format',
      domainHosting: {
        hostname: rawUrl,
        rootDomain: rawUrl,
        domainAvailable: false,
        domainStatus: 'DNS Unresolved',
        hostingAvailable: false,
        hostingStatus: 'Unreachable',
        sslValid: false,
        httpStatus: null,
        responseTimeMs: null,
        ipAddresses: [],
        nameservers: [],
        hostingProvider: 'Unknown',
      },
      ctaSummary: { total: 0, withValidLink: 0, redirectingCount: 0, brokenOrMissingCount: 0, items: [] },
      imageSummary: { total: 0, loadedCount: 0, brokenCount: 0, missingAltCount: 0, items: [], sectionErrors: [] },
      codeSummary: {
        stylesheetsTotal: 0,
        stylesheetsBroken: 0,
        scriptsTotal: 0,
        scriptsBroken: 0,
        inlineJsErrors: 0,
        cssErrors: 0,
        mixedContentCount: 0,
        errors: [],
      },
    };
  }

  const { domainHosting, html, finalUrl, fetchError } = await checkDomainAndHosting(sanitized);

  if (!html) {
    return {
      id,
      inputUrl: rawUrl,
      finalUrl,
      testedAt,
      overallStatus: 'fail',
      pageTitle: domainHosting.httpStatus ? `HTTP ${domainHosting.httpStatus}` : 'Unreachable',
      httpStatus: domainHosting.httpStatus,
      fetchError:
        fetchError ||
        (domainHosting.httpStatus
          ? `Server returned HTTP ${domainHosting.httpStatus} without HTML document`
          : 'Could not connect to server'),
      domainHosting,
      ctaSummary: { total: 0, withValidLink: 0, redirectingCount: 0, brokenOrMissingCount: 0, skippedSectionCount: 0, items: [] },
      imageSummary: { total: 0, loadedCount: 0, brokenCount: 0, missingAltCount: 0, items: [], sectionErrors: [] },
      codeSummary: {
        stylesheetsTotal: 0,
        stylesheetsBroken: 0,
        scriptsTotal: 0,
        scriptsBroken: 0,
        inlineJsErrors: 0,
        cssErrors: 0,
        mixedContentCount: 0,
        errors: [],
      },
    };
  }

  const $ = cheerio.load(html);
  const pageTitle = $('title').first().text().replace(/\s+/g, ' ').trim() || domainHosting.hostname;

  const [ctaResult, imageCheck, codeSummary] = await Promise.all([
    checkCtasAndRedirects($, finalUrl),
    checkImagesAndSections($, finalUrl),
    checkCssAndJsErrors($, finalUrl),
  ]);

  const ctaItems = ctaResult.items;
  const skippedSectionCount = ctaResult.skippedSectionCount;
  const withValidLink = ctaItems.filter((c) => c.hasLink).length;
  const redirectingCount = ctaItems.filter((c) => c.redirected).length;
  const brokenOrMissingCount = ctaItems.filter((c) => c.status === 'fail').length;

  const loadedCount = imageCheck.items.filter((i) => i.loaded).length;
  const brokenCount = imageCheck.items.filter((i) => !i.loaded).length;

  const hasCriticalFailures =
    !domainHosting.hostingAvailable ||
    (domainHosting.httpStatus !== null && domainHosting.httpStatus >= 400) ||
    brokenOrMissingCount > 0 ||
    brokenCount > 0 ||
    imageCheck.sectionErrors.length > 0 ||
    codeSummary.stylesheetsBroken > 0 ||
    codeSummary.scriptsBroken > 0 ||
    codeSummary.inlineJsErrors > 0;

  const hasWarnings =
    !domainHosting.sslValid ||
    ctaItems.some((c) => c.status === 'warning') ||
    codeSummary.cssErrors > 0 ||
    codeSummary.mixedContentCount > 0;

  const overallStatus: MultiLinkTestResult['overallStatus'] = hasCriticalFailures
    ? 'fail'
    : hasWarnings
    ? 'warning'
    : 'pass';

  return {
    id,
    inputUrl: rawUrl,
    finalUrl,
    testedAt,
    overallStatus,
    pageTitle,
    httpStatus: domainHosting.httpStatus,
    fetchError,
    domainHosting,
    ctaSummary: {
      total: ctaItems.length,
      withValidLink,
      redirectingCount,
      brokenOrMissingCount,
      skippedSectionCount,
      items: ctaItems,
    },
    imageSummary: {
      total: imageCheck.items.length,
      loadedCount,
      brokenCount,
      missingAltCount: imageCheck.missingAltCount,
      items: imageCheck.items,
      sectionErrors: imageCheck.sectionErrors,
    },
    codeSummary,
  };
}

export async function analyzeBatchLinksQa(urls: string[]): Promise<MultiLinkTestResult[]> {
  const uniqueUrls = Array.from(new Set(urls.map((u) => u.trim()).filter(Boolean))).slice(0, 50);
  return runWithConcurrency(uniqueUrls, 3, (u) => analyzeSingleLinkQa(u));
}

const NON_PAGE_EXT_RE =
  /\.(jpg|jpeg|png|gif|webp|avif|svg|ico|css|js|mjs|cjs|json|xml|pdf|zip|rar|7z|mp4|webm|mp3|wav|woff|woff2|ttf|eot|otf|map|txt)(\?|$)/i;

function normalizePageUrl(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    parsed.hash = '';
    // Strip common tracking query params only, keep meaningful query params like ?page=2 or ?id=
    const trackingParams = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'fbclid', 'gclid'];
    for (const p of trackingParams) parsed.searchParams.delete(p);
    let normalized = parsed.toString();
    if (parsed.pathname !== '/' && parsed.pathname.endsWith('/') && !parsed.search) {
      normalized = normalized.slice(0, -1);
    }
    return normalized;
  } catch {
    return null;
  }
}

function isSameDomainHost(candidateHost: string, baseHost: string): boolean {
  const a = candidateHost.replace(/^www\./i, '').toLowerCase();
  const b = baseHost.replace(/^www\./i, '').toLowerCase();
  return a === b;
}

function shouldSkipPath(urlStr: string): boolean {
  try {
    const u = new URL(urlStr);
    const p = u.pathname.toLowerCase();
    if (NON_PAGE_EXT_RE.test(p)) return true;
    if (
      p.startsWith('/wp-json') ||
      p.startsWith('/wp-content/') ||
      p.startsWith('/cdn-cgi/') ||
      p === '/feed' ||
      p.endsWith('/feed/') ||
      p.endsWith('/rss')
    ) {
      return true;
    }
    return false;
  } catch {
    return true;
  }
}

async function fetchSitemapUrls(sitemapUrl: string, baseHost: string, depth = 0): Promise<string[]> {
  if (depth > 1) return [];
  try {
    const res = await fetchWithTimeout(sitemapUrl, { method: 'GET', timeoutMs: 4500 });
    if (!res.ok) return [];
    const xml = await res.text();
    if (!xml || (!xml.includes('<urlset') && !xml.includes('<sitemapindex') && !xml.includes('<loc>'))) {
      return [];
    }
    const $ = cheerio.load(xml, { xmlMode: true });
    const discovered: string[] = [];

    if (xml.includes('<sitemapindex')) {
      const childSitemaps: string[] = [];
      $('sitemap > loc, loc').each((_, el) => {
        const loc = $(el).text().trim();
        if (loc && loc.includes('.xml')) childSitemaps.push(loc);
      });
      const nested = await runWithConcurrency(childSitemaps.slice(0, 4), 2, (child) =>
        fetchSitemapUrls(child, baseHost, depth + 1)
      );
      for (const list of nested) discovered.push(...list);
      return discovered;
    }

    $('url > loc, loc').each((_, el) => {
      const loc = $(el).text().trim();
      const norm = normalizePageUrl(loc);
      if (!norm) return;
      try {
        const parsed = new URL(norm);
        if (isSameDomainHost(parsed.hostname, baseHost) && !shouldSkipPath(norm)) {
          discovered.push(norm);
        }
      } catch {
        // ignore
      }
    });
    return discovered;
  } catch {
    return [];
  }
}

export async function crawlDomainPages(
  rawUrl: string,
  maxPages = 50
): Promise<{
  baseUrl: string;
  rootDomain: string;
  pages: DomainCrawledPage[];
}> {
  const sanitized = sanitizeInputUrl(rawUrl);
  const startParsed = new URL(sanitized);
  if (startParsed.protocol !== 'http:' && startParsed.protocol !== 'https:') {
    throw new Error('Only HTTP and HTTPS URLs are supported');
  }

  const origin = `${startParsed.protocol}//${startParsed.host}`;
  const baseHost = startParsed.hostname;
  const rootDomain = getRootDomain(baseHost);
  const cappedMax = Math.max(5, Math.min(80, maxPages));

  const pageMap = new Map<string, DomainCrawledPage>();
  const addDiscovered = (page: DomainCrawledPage) => {
    if (pageMap.size >= cappedMax) return;
    const existing = pageMap.get(page.url);
    if (!existing) {
      pageMap.set(page.url, page);
    } else if ((!existing.title || existing.title === existing.url) && page.title) {
      pageMap.set(page.url, { ...existing, title: page.title });
    }
  };

  // 1. Check robots.txt for Sitemap directives + common sitemap URLs
  const sitemapCandidates = new Set<string>([
    `${origin}/sitemap.xml`,
    `${origin}/sitemap_index.xml`,
    `${origin}/wp-sitemap.xml`,
  ]);

  try {
    const robotsRes = await fetchWithTimeout(`${origin}/robots.txt`, {
      method: 'GET',
      timeoutMs: 3000,
    });
    if (robotsRes.ok) {
      const robotsTxt = await robotsRes.text();
      for (const line of robotsTxt.split('\n')) {
        const match = line.match(/^sitemap:\s*(https?:\/\/\S+)/i);
        if (match?.[1]) sitemapCandidates.add(match[1].trim());
      }
    }
  } catch {
    // ignore robots errors
  }

  const sitemapLists = await runWithConcurrency(Array.from(sitemapCandidates), 3, (sm) =>
    fetchSitemapUrls(sm, baseHost, 0)
  );
  for (const urls of sitemapLists) {
    for (const u of urls) {
      if (pageMap.size >= cappedMax) break;
      const pathname = new URL(u).pathname;
      addDiscovered({
        url: u,
        title: pathname === '/' ? 'Home' : pathname.replace(/^\/|\/$/g, '') || u,
        source: 'sitemap',
        depth: pathname === '/' ? 0 : 1,
      });
    }
  }

  // 2. Crawl internal <a href> links starting from homepage + input URL (BFS up to depth 2)
  const visited = new Set<string>();
  const queue: { url: string; depth: number }[] = [];
  const startNorm = normalizePageUrl(sanitized);
  const homeNorm = normalizePageUrl(origin);
  if (homeNorm) queue.push({ url: homeNorm, depth: 0 });
  if (startNorm && startNorm !== homeNorm) queue.push({ url: startNorm, depth: 0 });

  let crawlPagesFetched = 0;
  const maxCrawlFetches = 18;

  while (queue.length > 0 && crawlPagesFetched < maxCrawlFetches && pageMap.size < cappedMax) {
    const batch = queue.splice(0, 4).filter((item) => !visited.has(item.url));
    if (batch.length === 0) continue;

    for (const item of batch) visited.add(item.url);

    await Promise.all(
      batch.map(async (item) => {
        if (crawlPagesFetched >= maxCrawlFetches) return;
        crawlPagesFetched++;
        try {
          const res = await fetchWithTimeout(item.url, {
            method: 'GET',
            redirect: 'follow',
            timeoutMs: 5000,
          });
          if (!res.ok) return;
          const ct = (res.headers.get('content-type') || '').toLowerCase();
          if (!ct.includes('text/html') && !ct.includes('application/xhtml')) return;

          const finalUrl = normalizePageUrl(res.url || item.url) || item.url;
          const finalHost = new URL(finalUrl).hostname;
          if (!isSameDomainHost(finalHost, baseHost)) return;

          const html = await res.text();
          const $ = cheerio.load(html);
          const title =
            $('title').first().text().replace(/\s+/g, ' ').trim() ||
            $('h1').first().text().replace(/\s+/g, ' ').trim() ||
            new URL(finalUrl).pathname;

          addDiscovered({
            url: finalUrl,
            title,
            source: 'crawl',
            depth: item.depth,
          });

          if (item.depth < 2) {
            $('a[href]').each((_, el) => {
              const rawHref = ($(el).attr('href') || '').trim();
              if (
                !rawHref ||
                rawHref.startsWith('#') ||
                rawHref.startsWith('mailto:') ||
                rawHref.startsWith('tel:') ||
                rawHref.startsWith('javascript:')
              ) {
                return;
              }
              const resolved = resolveUrlSafe(rawHref, finalUrl);
              if (!resolved) return;
              const norm = normalizePageUrl(resolved);
              if (!norm || shouldSkipPath(norm)) return;
              try {
                const candidateHost = new URL(norm).hostname;
                if (!isSameDomainHost(candidateHost, baseHost)) return;
                const candidatePath = new URL(norm).pathname;
                addDiscovered({
                  url: norm,
                  title:
                    $(el).text().replace(/\s+/g, ' ').trim() ||
                    (candidatePath === '/' ? 'Home' : candidatePath),
                  source: 'crawl',
                  depth: item.depth + 1,
                });
                if (!visited.has(norm) && queue.length < 40) {
                  queue.push({ url: norm, depth: item.depth + 1 });
                }
              } catch {
                // ignore invalid URL
              }
            });
          }
        } catch {
          // ignore fetch errors for individual subpages
        }
      })
    );
  }

  // Fallback: ensure at least the input URL is returned if reachable or as entry
  if (pageMap.size === 0 && startNorm) {
    addDiscovered({
      url: startNorm,
      title: 'Entry Page',
      source: 'crawl',
      depth: 0,
    });
  }

  return {
    baseUrl: origin,
    rootDomain,
    pages: Array.from(pageMap.values()).slice(0, cappedMax),
  };
}

