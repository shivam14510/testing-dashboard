import { NextRequest, NextResponse } from 'next/server';
import { analyzeBatchLinksQa } from '@/server/linkAnalyzer';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { urls } = body || {};
    if (!Array.isArray(urls) || urls.length === 0) {
      return NextResponse.json({ error: 'An array of URLs is required' }, { status: 400 });
    }
    const results = await analyzeBatchLinksQa(urls);
    return NextResponse.json({ success: true, results });
  } catch (error: any) {
    console.error('Batch Link QA error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to run batch link QA' },
      { status: 500 }
    );
  }
}
