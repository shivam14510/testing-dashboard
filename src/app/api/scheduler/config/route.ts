import { NextRequest, NextResponse } from 'next/server';
import { isValidEmailAddress, updateScheduleConfig } from '@/server/testScheduler';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const { config, projects, savedLinkLists } = body || {};
    if (config?.recipientEmail && !isValidEmailAddress(config.recipientEmail)) {
      return NextResponse.json(
        { error: 'Please enter a valid recipient email address.' },
        { status: 400 }
      );
    }
    const updated = updateScheduleConfig(
      config || {},
      Array.isArray(projects) ? projects : undefined,
      Array.isArray(savedLinkLists) ? savedLinkLists : undefined
    );
    return NextResponse.json({ success: true, config: updated });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || 'Failed to update schedule configuration' },
      { status: 500 }
    );
  }
}
