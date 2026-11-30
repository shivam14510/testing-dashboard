import {
  AgencyBranding,
  CompetitorBenchmarkRecord,
  Project,
  SavedLinkList,
  SavedQaReport,
  SavedWorkspaceEntry,
} from '../types';

export const STORAGE_KEYS = {
  PROJECTS: 'apex_studio_projects',
  BRANDING: 'apex_studio_branding',
  SAVED_ENTRIES: 'apex_studio_saved_entries',
  SAVED_LINK_LISTS: 'apex_studio_saved_link_lists',
  SAVED_QA_REPORTS: 'apex_studio_saved_qa_reports',
  COMPETITORS: 'apex_studio_competitors',
  ACTIVE_LINK_QUEUE: 'apex_studio_active_link_queue',
  ACTIVE_REPORT_TITLE: 'apex_studio_active_report_title',
  TEST_SCHEDULE_CONFIG: 'apex_studio_test_schedule_config',
  SCHEDULED_REPORTS: 'apex_studio_scheduled_reports',
  DEMO_CLEARED_FLAG: 'apex_studio_demo_cleared_v1',
} as const;

const LEGACY_DEMO_PROJECT_IDS = new Set([
  'proj-abc-astrology',
  'proj-aura-saas',
  'proj-nordic-luxe',
  'proj-vanguard-jets',
]);

export const defaultAgencyBranding: AgencyBranding = {
  agencyName: 'Web Studio Workspace',
  tagline: '',
  contactEmail: '',
  phone: '',
  website: '',
  primaryColor: '#4F46E5',
  accentColor: '#F59E0B',
  footerDisclaimer: '',
  customFooterNote: '',
};

function safeReadJson<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJson<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.error('Failed to persist data:', err);
  }
}

function deduplicateById<T extends { id?: string }>(items: T[], prefix: string): T[] {
  if (!Array.isArray(items)) return [];
  const seen = new Set<string>();
  return items.map((item, idx) => {
    const baseId = item?.id && String(item.id).trim() ? String(item.id).trim() : `${prefix}-${idx + 1}`;
    let uniqueId = baseId;
    if (seen.has(uniqueId)) {
      let counter = idx + 1;
      while (seen.has(`${baseId}-${counter}`)) counter++;
      uniqueId = `${baseId}-${counter}`;
    }
    seen.add(uniqueId);
    return { ...item, id: uniqueId };
  });
}

export function sanitizeProjectIds(project: Project, projectIdx = 0): Project {
  const cleanId =
    project?.id && String(project.id).trim()
      ? String(project.id).trim()
      : `proj-${Date.now().toString(36)}-${projectIdx + 1}`;

  const sanitizedAudit = project.audit
    ? {
        ...project.audit,
        issues: deduplicateById(project.audit.issues || [], `iss-${cleanId}`),
      }
    : project.audit;

  return {
    ...project,
    id: cleanId,
    audit: sanitizedAudit,
    qaTasks: project.qaTasks ? deduplicateById(project.qaTasks, `task-${cleanId}`) : project.qaTasks,
    qaChecklist: project.qaChecklist
      ? deduplicateById(project.qaChecklist, `qa-${cleanId}`)
      : project.qaChecklist,
    clientFeedback: project.clientFeedback
      ? deduplicateById(project.clientFeedback, `fb-${cleanId}`)
      : project.clientFeedback,
    codeVersions: project.codeVersions
      ? deduplicateById(project.codeVersions, `ver-${cleanId}`)
      : project.codeVersions,
    designDirections: project.designDirections
      ? deduplicateById(project.designDirections, `dir-${cleanId}`)
      : project.designDirections,
  };
}

export function sanitizeProjectsList(projects: Project[]): Project[] {
  const dedupedProjects = deduplicateById(Array.isArray(projects) ? projects : [], 'proj');
  return dedupedProjects.map((p, idx) => sanitizeProjectIds(p, idx));
}

export function loadProjectsClean(): Project[] {
  const stored = safeReadJson<Project[]>(STORAGE_KEYS.PROJECTS, []);
  if (typeof window === 'undefined') return sanitizeProjectsList(stored);
  const alreadyCleared = window.localStorage.getItem(STORAGE_KEYS.DEMO_CLEARED_FLAG) === '1';

  const filtered = !alreadyCleared
    ? stored.filter((p) => !LEGACY_DEMO_PROJECT_IDS.has(p.id))
    : stored;

  const cleaned = sanitizeProjectsList(filtered);
  if (!alreadyCleared || JSON.stringify(filtered) !== JSON.stringify(cleaned)) {
    safeWriteJson(STORAGE_KEYS.PROJECTS, cleaned);
    if (!alreadyCleared) {
      try {
        window.localStorage.setItem(STORAGE_KEYS.DEMO_CLEARED_FLAG, '1');
      } catch {
        // ignore
      }
    }
  }

  return cleaned;
}

export function saveProjects(projects: Project[]): void {
  safeWriteJson(STORAGE_KEYS.PROJECTS, sanitizeProjectsList(projects));
}

export function loadBrandingClean(): AgencyBranding {
  const stored = safeReadJson<Partial<AgencyBranding> | null>(STORAGE_KEYS.BRANDING, null);
  if (!stored) return defaultAgencyBranding;
  if (
    stored.agencyName === 'Apex Web Studio OS' &&
    stored.contactEmail === 'hello@apexwebstudio.io'
  ) {
    saveBranding(defaultAgencyBranding);
    return defaultAgencyBranding;
  }
  return { ...defaultAgencyBranding, ...stored };
}

export function saveBranding(branding: AgencyBranding): void {
  safeWriteJson(STORAGE_KEYS.BRANDING, branding);
}

export function loadSavedEntries(): SavedWorkspaceEntry[] {
  return deduplicateById(safeReadJson<SavedWorkspaceEntry[]>(STORAGE_KEYS.SAVED_ENTRIES, []), 'entry');
}

export function saveSavedEntries(entries: SavedWorkspaceEntry[]): void {
  safeWriteJson(STORAGE_KEYS.SAVED_ENTRIES, deduplicateById(entries, 'entry'));
}

export function loadSavedLinkLists(): SavedLinkList[] {
  return deduplicateById(safeReadJson<SavedLinkList[]>(STORAGE_KEYS.SAVED_LINK_LISTS, []), 'list');
}

export function saveSavedLinkLists(lists: SavedLinkList[]): void {
  safeWriteJson(STORAGE_KEYS.SAVED_LINK_LISTS, deduplicateById(lists, 'list'));
}

export function loadSavedQaReports(): SavedQaReport[] {
  return deduplicateById(safeReadJson<SavedQaReport[]>(STORAGE_KEYS.SAVED_QA_REPORTS, []), 'rep');
}

export function saveSavedQaReports(reports: SavedQaReport[]): void {
  safeWriteJson(STORAGE_KEYS.SAVED_QA_REPORTS, deduplicateById(reports, 'rep'));
}

export function loadSavedCompetitors(): CompetitorBenchmarkRecord[] {
  return deduplicateById(safeReadJson<CompetitorBenchmarkRecord[]>(STORAGE_KEYS.COMPETITORS, []), 'comp');
}

export function saveSavedCompetitors(records: CompetitorBenchmarkRecord[]): void {
  safeWriteJson(STORAGE_KEYS.COMPETITORS, deduplicateById(records, 'comp'));
}

export function clearAllWorkspaceData(): void {
  if (typeof window === 'undefined') return;
  try {
    Object.values(STORAGE_KEYS).forEach((key) => {
      if (key !== STORAGE_KEYS.DEMO_CLEARED_FLAG) {
        window.localStorage.removeItem(key);
      }
    });
    window.localStorage.setItem(STORAGE_KEYS.DEMO_CLEARED_FLAG, '1');
  } catch (err) {
    console.error('Failed clearing workspace data:', err);
  }
}
