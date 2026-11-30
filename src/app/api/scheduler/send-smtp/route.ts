import { NextRequest, NextResponse } from 'next/server';
import { sendScheduledReportViaSmtp } from '@/server/testScheduler';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const { reportId, recipientEmail, agencyName } = body || {};
    if (!reportId || !recipientEmail) {
      return NextResponse.json(
        { error: 'reportId and recipientEmail are required' },
        { status: 400 }
      );
    }
    const result = await sendScheduledReportViaSmtp(reportId, recipientEmail, agencyName);
    if (!result.success) {
      return NextResponse.json(
        { error: result.error || 'Failed to send SMTP email' },
        { status: 400 }
      );
    }
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || 'SMTP send failed' },
      { status: 500 }
    );
  }
}
