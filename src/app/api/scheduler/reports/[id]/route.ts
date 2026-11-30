import { NextRequest, NextResponse } from 'next/server';
import { deleteScheduledReport } from '@/server/testScheduler';

export const dynamic = 'force-dynamic';

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const deleted = deleteScheduledReport(id);
  return NextResponse.json({ success: deleted });
}
