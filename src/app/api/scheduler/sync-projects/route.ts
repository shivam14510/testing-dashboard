import { NextRequest, NextResponse } from 'next/server';
import { syncSchedulerProjects } from '@/server/testScheduler';

export const dynamic = 'force-dynamic';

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
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || 'Failed to sync projects' },
      { status: 500 }
    );
  }
}
