import {
  SavedLinkList,
  ScheduledTestReport,
  SchedulerProjectSnapshot,
  SchedulerRunProgress,
  TestScheduleConfig,
} from '../types';

export interface SchedulerStateResponse {
  config: TestScheduleConfig;
  reports: ScheduledTestReport[];
  projectsCount: number;
  progress: SchedulerRunProgress;
  smtpConfigured: boolean;
}

export async function fetchSchedulerState(): Promise<SchedulerStateResponse> {
  const res = await fetch('/api/scheduler/state');
  if (!res.ok) {
    throw new Error(`Failed to fetch scheduler state (HTTP ${res.status})`);
  }
  return (await res.json()) as SchedulerStateResponse;
}

export async function syncProjectsToScheduler(
  projects: SchedulerProjectSnapshot[],
  savedLinkLists?: SavedLinkList[]
): Promise<void> {
  await fetch('/api/scheduler/sync-projects', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ projects, savedLinkLists }),
  }).catch(() => {});
}

export async function saveScheduleConfigApi(
  config: Partial<TestScheduleConfig>,
  projects: SchedulerProjectSnapshot[],
  savedLinkLists?: SavedLinkList[]
): Promise<TestScheduleConfig> {
  const res = await fetch('/api/scheduler/config', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ config, projects, savedLinkLists }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to save schedule configuration');
  }
  const data = await res.json();
  return data.config as TestScheduleConfig;
}

export async function triggerScheduledRunNowApi(
  projects: SchedulerProjectSnapshot[],
  savedLinkLists?: SavedLinkList[]
): Promise<{ started: boolean; report?: ScheduledTestReport }> {
  const res = await fetch('/api/scheduler/run-now', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ projects, savedLinkLists }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to start scheduled crawl & QA run');
  }
  return await res.json();
}

export async function deleteScheduledReportApi(reportId: string): Promise<void> {
  const res = await fetch(`/api/scheduler/reports/${encodeURIComponent(reportId)}`, {
    method: 'DELETE',
  });
  if (!res.ok) {
    throw new Error('Failed to delete scheduled report');
  }
}

export async function sendScheduledReportSmtpApi(
  reportId: string,
  recipientEmail: string,
  agencyName?: string
): Promise<{ success: boolean; error?: string }> {
  const res = await fetch('/api/scheduler/send-smtp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reportId, recipientEmail, agencyName }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Failed to send report via SMTP');
  }
  return data;
}
