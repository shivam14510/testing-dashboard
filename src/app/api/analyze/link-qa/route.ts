import { NextRequest, NextResponse } from 'next/server';
import { analyzeSingleLinkQa } from '@/server/linkAnalyzer';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { url } = body || {};
    if (!url || typeof url !== 'string' || !url.trim()) {
      return NextResponse.json({ error: 'URL is required' }, { status: 400 });
    }
    const result = await analyzeSingleLinkQa(url.trim());
    return NextResponse.json({ success: true, result });
  } catch (error: any) {
    console.error('Link QA error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to run link QA check' },
      { status: 500 }
    );
  }
}
