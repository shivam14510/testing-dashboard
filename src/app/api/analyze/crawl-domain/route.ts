import { NextRequest, NextResponse } from 'next/server';
import { crawlDomainPages } from '@/server/linkAnalyzer';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { url, maxPages } = body || {};
    if (!url || typeof url !== 'string' || !url.trim()) {
      return NextResponse.json({ error: 'Domain URL is required' }, { status: 400 });
    }
    const capped = typeof maxPages === 'number' && maxPages > 0 ? maxPages : 50;
    const data = await crawlDomainPages(url.trim(), capped);
    return NextResponse.json({ success: true, ...data });
  } catch (error: any) {
    console.error('Crawl domain error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to grab domain pages' },
      { status: 500 }
    );
  }
}
