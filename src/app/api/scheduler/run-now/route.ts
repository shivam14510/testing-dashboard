import { NextRequest, NextResponse } from 'next/server';
import {
  executeScheduledCrawlAndAnalyze,
  getSchedulerState,
  resolveEligibleSchedulerTargets,
  syncSchedulerProjects,
} from '@/server/testScheduler';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const { projects, savedLinkLists } = body || {};
    if (Array.isArray(projects) || Array.isArray(savedLinkLists)) {
      syncSchedulerProjects(
        Array.isArray(projects) ? projects : [],
        Array.isArray(savedLinkLists) ? savedLinkLists : undefined
      );
    }

    const current = getSchedulerState();
    if (current.progress.isRunning) {
      return NextResponse.json(
        { error: 'A scheduled crawl & analysis run is already in progress.' },
        { status: 409 }
      );
    }

    const { candidateProjects, candidateLinks } = resolveEligibleSchedulerTargets(
      current.config,
      Array.isArray(projects) ? projects : [],
      Array.isArray(savedLinkLists) ? savedLinkLists : []
    );

    if (candidateProjects.length === 0 && candidateLinks.length === 0) {
      return NextResponse.json(
        {
          error:
            'No eligible projects or public URLs found for this schedule. Add a project URL or paste multiple links in the schedule.',
        },
        { status: 400 }
      );
    }

    executeScheduledCrawlAndAnalyze(
      'manual',
      Array.isArray(projects) ? projects : undefined,
      Array.isArray(savedLinkLists) ? savedLinkLists : undefined
    ).catch((err) => {
      console.error('Manual scheduled crawl failed:', err);
    });

    return NextResponse.json({ success: true, started: true });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || 'Failed to start scheduled run' },
      { status: 500 }
    );
  }
}
