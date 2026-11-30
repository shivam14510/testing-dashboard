export type Stage =
  | 'Discovery'
  | 'Audit'
  | 'Strategy'
  | 'Content'
  | 'Design'
  | 'Development'
  | 'SEO'
  | 'Performance'
  | 'CRO/UX'
  | 'QA'
  | 'Client Review'
  | 'Approved'
  | 'Delivered'
  | 'Monitoring';

export type ProjectStage = Stage;

export type WebsiteType =
  | 'Landing page'
  | 'Business website'
  | 'SaaS'
  | 'Agency'
  | 'Portfolio'
  | 'E-commerce'
  | 'Webinar'
  | 'Course'
  | 'Personal brand'
  | 'Product page'
  | 'Blog';

export type IssueSeverity = 'Critical' | 'High' | 'Medium' | 'Low';
export type IssueCategory = 'Technical' | 'SEO' | 'Performance' | 'UX' | 'CRO' | 'Accessibility';

export interface AuditIssue {
  id: string;
  category: IssueCategory;
  severity: IssueSeverity;
  title: string;
  problem: string;
  evidence: string;
  whyItMatters: string;
  estimatedImpact: string;
  recommendedSolution: string;
  autoFixAction?: string;
  fixed?: boolean;
}

export interface WebVitalMetric {
  name: 'LCP' | 'INP' | 'CLS' | 'FCP' | 'TTFB' | 'TBT' | string;
  value: string;
  score: number; // 0 - 100
  status: 'good' | 'needs-improvement' | 'poor' | string;
  recommendation: string;
}

export interface AuditData {
  overallHealth: number; // 0 - 100
  categories: {
    performance: number;
    seo: number;
    ux: number;
    cro: number;
    accessibility: number;
    technical: number;
    bestPractices: number;
    mobile: number;
    [key: string]: number;
  };
  metrics: WebVitalMetric[];
  pageWeight: {
    totalKb: number;
    jsKb: number;
    cssKb: number;
    imagesKb: number;
    fontsKb: number;
    requestsCount: number;
  };
  issues: AuditIssue[];
  analyzedAt: string;
  url: string;
  isDemoData?: boolean;
}

export interface DiscoveryStrategy {
  businessSummary: string;
  targetAudience: {
    primary: string;
    painPoints: string[];
    motivation: string;
  };
  userIntent: string;
  websiteObjective: string;
  conversionGoal: string;
  recommendedSitemap: {
    page: string;
    purpose: string;
    priority: 'High' | 'Medium' | 'Low';
  }[];
  contentHierarchy: string[];
  ctaStrategy: {
    primaryCTA: string;
    secondaryCTA: string;
    placement: string[];
  };
  trustStrategy: string[];
  seoStrategy: {
    targetKeywords: string[];
    intentType: string;
    contentPillars: string[];
  };
  uxStrategy: string[];
  performanceStrategy: string[];
  designDirection: string;
}

export interface DesignDirection {
  id: string;
  name: string;
  style: string;
  description: string;
  colorPalette: {
    name: string;
    hex: string;
    role: string;
  }[];
  typography: {
    headingFont: string;
    bodyFont: string;
    pairingNote: string;
  };
  heroTreatment: string;
  sectionStructure: string[];
  ctaStyle: string;
  cardStyle: string;
  imageryDirection: string;
  animationDirection: string;
  scores: {
    design: number;
    ux: number;
    cro: number;
    seoReadiness: number;
    performance: number;
  };
  previewHtml?: string;
  selected?: boolean;
}

export interface CodeFile {
  name: string;
  path: string;
  language: 'html' | 'css' | 'javascript' | 'typescript' | 'json';
  content: string;
}

export interface CodeVersion {
  id: string;
  timestamp: string;
  author: string;
  summary: string;
  files: CodeFile[];
}

export interface ClientFeedback {
  id: string;
  author?: string;
  clientName?: string;
  role?: 'Client' | 'Developer' | 'Designer' | string;
  message?: string;
  comment?: string;
  timestamp: string;
  targetElement?: string;
  section?: string;
  status?: 'Open' | 'Resolved' | string;
  resolved?: boolean;
}

export interface QACheckItem {
  id: string;
  category: 'Responsive' | 'SEO' | 'Performance' | 'Forms & Links' | 'Accessibility' | 'Security & Tracking' | string;
  title: string;
  description: string;
  passed: boolean;
  notes?: string;
}

export interface Project {
  id: string;
  name: string;
  clientName: string;
  url: string;
  industry: string;
  websiteType: WebsiteType | string;
  primaryGoal: string;
  targetAudience: string;
  mainCTA: string;
  stage: Stage;
  createdAt: string;
  updatedAt: string;
  audit?: AuditData;
  discovery?: DiscoveryStrategy;
  designDirections?: DesignDirection[];
  selectedDesignId?: string;
  codeFiles?: CodeFile[];
  codeVersions?: CodeVersion[];
  qaChecklist?: QACheckItem[];
  clientFeedback?: ClientFeedback[];
  approvalStatus?: 'Pending' | 'Approved' | 'Changes Requested' | 'Approved with Revisions' | string;
  clientReport?: any;
  discoveredPages?: DomainCrawledPage[];
  qaTasks?: QaActionTask[];
  contentCopy?: {
    headline: string;
    subheadline: string;
    primaryCTA: string;
    valueProps: string[];
  };
  monitoring?: {
    uptime: number; // e.g. 99.98
    responseTimeMs: number;
    lastChecked: string;
    history: { date: string; uptime: number; responseMs: number; score: number }[];
  };
}

export interface CompetitorData {
  id: string;
  name: string;
  url: string;
  performanceScore: number;
  seoScore: number;
  uxScore: number;
  croScore: number;
  strengths: string[];
  weaknesses: string[];
  ctaStrategy: string;
  designTone: string;
}

export interface CompetitorBenchmarkRecord {
  id: string;
  projectId?: string;
  name: string;
  url: string;
  scannedAt: string;
  overallHealth: number;
  performanceScore: number;
  seoScore: number;
  uxScore: number;
  croScore: number;
  httpStatus: number | null;
  responseTimeMs: number | null;
  sslValid: boolean;
  ctaCount: number;
  brokenCtaCount: number;
  topIssues: string[];
  notes?: string;
}

export interface TrendItem {
  id: string;
  category: string;
  title: string;
  popularityDirection: 'Rising' | 'Peaking' | 'Emerging' | 'Declining';
  description: string;
  exampleUse: string;
  uxImpact: string;
  croImpact: string;
  performanceConsiderations: string;
  recommended: boolean;
  tags: string[];
}

export interface AgencyBranding {
  agencyName: string;
  agencyLogoUrl?: string;
  logoUrl?: string;
  tagline?: string;
  primaryColor?: string;
  contactEmail: string;
  contactPhone?: string;
  phone?: string;
  website: string;
  accentColor: string;
  customFooterNote?: string;
  footerDisclaimer?: string;
}

export interface IntegrationSettings {
  googlePageSpeedApiKey: string;
  googleSearchConsoleConnected: boolean;
  screamingFrogConnected: boolean;
  googleAnalyticsConnected: boolean;
  geminiModel: string;
  customAiApiKey: string;
  crawlerProvider: 'Internal Scraper' | 'Puppeteer Engine' | 'Mock Demo Engine';
}

export interface LinkTestCtaItem {
  text: string;
  tag: 'a' | 'button' | 'form';
  href: string;
  resolvedUrl: string | null;
  hasLink: boolean;
  redirected: boolean;
  isRazorpay?: boolean;
  redirectCount: number;
  redirectChain: { url: string; status: number }[];
  finalUrl: string | null;
  statusCode: number | null;
  status: 'pass' | 'warning' | 'fail';
  note: string;
}

export interface LinkTestImageItem {
  url: string;
  alt: string;
  sourceType: 'img' | 'picture' | 'bg-style';
  statusCode: number | null;
  contentType: string | null;
  loaded: boolean;
  errorReason?: string;
}

export interface LinkTestSectionError {
  section: string;
  errorCodeOrType: string;
  snippet: string;
}

export interface LinkTestDomainHosting {
  hostname: string;
  rootDomain: string;
  domainAvailable: boolean;
  domainStatus: 'Active (Registered)' | 'Available (Unregistered)' | 'DNS Unresolved';
  hostingAvailable: boolean;
  hostingStatus: 'Online' | 'Server Error (5xx)' | 'Blocked / 403' | 'Unreachable';
  sslValid: boolean;
  httpStatus: number | null;
  responseTimeMs: number | null;
  ipAddresses: string[];
  nameservers: string[];
  hostingProvider: string;
  registrar?: string | null;
  finalUrl?: string | null;
}

export interface LinkTestCodeError {
  type: 'CSS' | 'JS';
  severity: 'Critical' | 'Warning';
  source: string;
  message: string;
  statusCode?: number | null;
}

export interface MultiLinkTestResult {
  id: string;
  inputUrl: string;
  finalUrl: string;
  testedAt: string;
  overallStatus: 'pass' | 'warning' | 'fail';
  pageTitle: string;
  httpStatus: number | null;
  fetchError?: string;
  domainHosting: LinkTestDomainHosting;
  ctaSummary: {
    total: number;
    withValidLink: number;
    redirectingCount: number;
    brokenOrMissingCount: number;
    skippedSectionCount?: number;
    items: LinkTestCtaItem[];
  };
  imageSummary: {
    total: number;
    loadedCount: number;
    brokenCount: number;
    missingAltCount: number;
    items: LinkTestImageItem[];
    sectionErrors: LinkTestSectionError[];
  };
  codeSummary: {
    stylesheetsTotal: number;
    stylesheetsBroken: number;
    scriptsTotal: number;
    scriptsBroken: number;
    inlineJsErrors: number;
    cssErrors: number;
    mixedContentCount: number;
    errors: LinkTestCodeError[];
  };
}

export interface SavedLinkList {
  id: string;
  name: string;
  urls: string[];
  createdAt: string;
  updatedAt: string;
}

export type WorkspaceEntryCategory =
  | 'Website / URL'
  | 'Client Lead'
  | 'QA Note'
  | 'Campaign'
  | 'Custom Data';

export interface SavedWorkspaceEntry {
  id: string;
  title: string;
  category: WorkspaceEntryCategory;
  url?: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface DomainCrawledPage {
  url: string;
  title: string;
  source: 'sitemap' | 'crawl';
  depth: number;
}

export type QaTaskPriority = 'Critical' | 'High' | 'Medium' | 'Low';
export type QaTaskCategory =
  | 'CTA & Redirects'
  | 'Images & Layout'
  | 'Domain & Hosting'
  | 'CSS & JS'
  | 'SEO & Alt'
  | 'Custom';
export type QaTaskStatus = 'todo' | 'in_progress' | 'done';

export interface QaActionTask {
  id: string;
  title: string;
  priority: QaTaskPriority;
  category: QaTaskCategory;
  affectedUrls: string[];
  description: string;
  recommendedFix: string;
  status: QaTaskStatus;
  createdAt: string;
}

export interface SavedQaReport {
  id: string;
  title: string;
  domain?: string;
  createdAt: string;
  totalLinks: number;
  passCount: number;
  warningCount: number;
  failCount: number;
  results: MultiLinkTestResult[];
  tasks?: QaActionTask[];
}

export type ScheduleFrequency =
  | 'hourly'
  | 'every_6h'
  | 'daily'
  | 'weekly'
  | 'custom_minutes';

export interface SchedulerProjectSnapshot {
  id: string;
  name: string;
  clientName: string;
  url: string;
  stage: Stage;
}

export interface TestScheduleConfig {
  id: string;
  name: string;
  enabled: boolean;
  frequency: ScheduleFrequency;
  customIntervalMinutes: number;
  runTimeOfDay: string;
  dayOfWeek: number;
  targetMode: 'projects_only' | 'links_only' | 'projects_and_links';
  projectScope: 'all_active' | 'all_projects' | 'selected';
  selectedProjectIds: string[];
  customLinks: string[];
  selectedLinkListIds: string[];
  linkTestMode: 'qa_only' | 'crawl_and_qa';
  maxPagesPerProject: number;
  recipientEmail: string;
  includePdfAttachment: boolean;
  autoEmailViaSmtp: boolean;
  autoSyncToProjects: boolean;
  lastRunAt: string | null;
  nextRunAt: string | null;
  updatedAt: string;
}

export interface ScheduledProjectRunResult {
  projectId: string;
  sourceType?: 'project' | 'custom_links';
  projectName: string;
  clientName: string;
  url: string;
  crawledPagesCount: number;
  analyzedPagesCount: number;
  overallScore: number;
  grade: 'A' | 'B' | 'C' | 'D' | 'F';
  hostingSslScore: number;
  ctaScore: number;
  mediaLayoutScore: number;
  codeScore: number;
  seoAltScore: number;
  passCount: number;
  warningCount: number;
  failCount: number;
  brokenCtasCount: number;
  brokenImagesCount: number;
  codeErrorsCount: number;
  pages: DomainCrawledPage[];
  results: MultiLinkTestResult[];
  tasks: QaActionTask[];
  error?: string;
}

export interface ScheduledTestReport {
  id: string;
  scheduleId: string;
  scheduleName: string;
  triggeredBy: 'manual' | 'scheduled';
  startedAt: string;
  completedAt: string;
  durationMs: number;
  status: 'completed' | 'partial' | 'failed';
  totalProjects: number;
  totalPagesCrawled: number;
  totalPagesAnalyzed: number;
  aggregateScore: number;
  totalPass: number;
  totalWarning: number;
  totalFail: number;
  totalOpenTasks: number;
  projectResults: ScheduledProjectRunResult[];
  emailStatus: 'not_sent' | 'sent_gmail' | 'sent_smtp' | 'failed' | 'pending_confirmation';
  emailRecipient?: string;
  emailSentAt?: string;
  emailError?: string;
}

export interface SchedulerRunProgress {
  isRunning: boolean;
  currentProjectIndex: number;
  totalProjects: number;
  currentProjectName: string;
  phase: string;
  startedAt: string | null;
}



