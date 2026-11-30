import { NextResponse } from 'next/server';
import { getSchedulerState } from '@/server/testScheduler';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json(getSchedulerState());
}
