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
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.error('Failed to persist data:', err);
  }
}

export function loadProjectsClean(): Project[] {
  const stored = safeReadJson<Project[]>(STORAGE_KEYS.PROJECTS, []);
  const alreadyCleared = localStorage.getItem(STORAGE_KEYS.DEMO_CLEARED_FLAG) === '1';

  if (!alreadyCleared) {
    const filtered = stored.filter((p) => !LEGACY_DEMO_PROJECT_IDS.has(p.id));
    safeWriteJson(STORAGE_KEYS.PROJECTS, filtered);
    try {
      localStorage.setItem(STORAGE_KEYS.DEMO_CLEARED_FLAG, '1');
    } catch {
      // ignore
    }
    return filtered;
  }

  return stored;
}

export function saveProjects(projects: Project[]): void {
  safeWriteJson(STORAGE_KEYS.PROJECTS, projects);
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
  return safeReadJson<SavedWorkspaceEntry[]>(STORAGE_KEYS.SAVED_ENTRIES, []);
}

export function saveSavedEntries(entries: SavedWorkspaceEntry[]): void {
  safeWriteJson(STORAGE_KEYS.SAVED_ENTRIES, entries);
}

export function loadSavedLinkLists(): SavedLinkList[] {
  return safeReadJson<SavedLinkList[]>(STORAGE_KEYS.SAVED_LINK_LISTS, []);
}

export function saveSavedLinkLists(lists: SavedLinkList[]): void {
  safeWriteJson(STORAGE_KEYS.SAVED_LINK_LISTS, lists);
}

export function loadSavedQaReports(): SavedQaReport[] {
  return safeReadJson<SavedQaReport[]>(STORAGE_KEYS.SAVED_QA_REPORTS, []);
}

export function saveSavedQaReports(reports: SavedQaReport[]): void {
  safeWriteJson(STORAGE_KEYS.SAVED_QA_REPORTS, reports);
}

export function loadSavedCompetitors(): CompetitorBenchmarkRecord[] {
  return safeReadJson<CompetitorBenchmarkRecord[]>(STORAGE_KEYS.COMPETITORS, []);
}

export function saveSavedCompetitors(records: CompetitorBenchmarkRecord[]): void {
  safeWriteJson(STORAGE_KEYS.COMPETITORS, records);
}

export function clearAllWorkspaceData(): void {
  try {
    Object.values(STORAGE_KEYS).forEach((key) => {
      if (key !== STORAGE_KEYS.DEMO_CLEARED_FLAG) {
        localStorage.removeItem(key);
      }
    });
    localStorage.setItem(STORAGE_KEYS.DEMO_CLEARED_FLAG, '1');
  } catch (err) {
    console.error('Failed clearing workspace data:', err);
  }
}
