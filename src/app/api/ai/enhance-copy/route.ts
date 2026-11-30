import { NextRequest, NextResponse } from 'next/server';
import {
  getGeminiClient,
  callGeminiResilient,
  extractJsonFromAiResponse,
} from '@/server/aiHelpers';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      projectName,
      industry,
      targetAudience,
      headline,
      subheadline,
      primaryCTA,
      valueProps,
    } = body || {};

    const ai = getGeminiClient();

    if (ai) {
      try {
        const prompt = `You are a Principal Conversion Copywriter at an elite digital studio.
Rewrite and elevate the website hero copy and value propositions for maximum clarity, authority, and conversion velocity.

Context:
- Brand / Project: ${projectName || 'Client Website'}
- Industry: ${industry || 'Professional Services'}
- Target Audience: ${targetAudience || 'Decision-makers'}
- Current Headline: ${headline || ''}
- Current Subheadline: ${subheadline || ''}
- Current Primary CTA: ${primaryCTA || 'Get Started'}
- Current Value Props: ${JSON.stringify(valueProps || [])}

Return strictly valid JSON:
{
  "headline": "Sharp, authoritative 6-12 word H1 headline",
  "subheadline": "Compelling 18-30 word supporting value proposition",
  "primaryCTA": "Action-oriented 2-4 word button CTA",
  "valueProps": [
    "Title: Concise outcome-driven pillar 1",
    "Title: Concise outcome-driven pillar 2",
    "Title: Concise outcome-driven pillar 3"
  ]
}`;

        const text = await callGeminiResilient(ai, {
          contents: prompt,
          config: { responseMimeType: 'application/json' },
        });

        if (text) {
          const parsed = extractJsonFromAiResponse(text);
          if (parsed?.headline && parsed?.subheadline) {
            return NextResponse.json({
              success: true,
              copy: {
                headline: String(parsed.headline),
                subheadline: String(parsed.subheadline),
                primaryCTA: String(parsed.primaryCTA || primaryCTA || 'Schedule Consultation'),
                valueProps: Array.isArray(parsed.valueProps) && parsed.valueProps.length > 0
                  ? parsed.valueProps.map(String).slice(0, 5)
                  : valueProps || [],
              },
            });
          }
        }
      } catch {
        // Fallback below
      }
    }

    const cleanName = projectName || 'Your Brand';
    const cleanIndustry = industry || 'Digital Solutions';
    return NextResponse.json({
      success: true,
      copy: {
        headline: `${cleanName}: Engineering Unmatched ${cleanIndustry} Performance.`,
        subheadline: `High-authority digital architecture crafted to convert ${targetAudience || 'qualified prospects'} with measurable speed, clarity, and trust.`,
        primaryCTA: primaryCTA || 'Book Priority Consultation',
        valueProps: [
          `Precision ${cleanIndustry} Execution: Built around your highest-value customer outcomes.`,
          'Sub-Second Speed & SEO Authority: Tuned for Core Web Vitals and top search visibility.',
          'Conversion-First Architecture: Clear calls-to-action with frictionless onboarding.',
        ],
      },
    });
  } catch (error: any) {
    console.error('Enhance copy error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to enhance website copy' },
      { status: 500 }
    );
  }
}
