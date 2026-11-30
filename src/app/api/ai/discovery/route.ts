import { NextRequest, NextResponse } from 'next/server';
import { getGeminiClient, callGeminiResilient, extractJsonFromAiResponse } from '@/server/aiHelpers';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, clientName, url, industry, websiteType, primaryGoal, targetAudience, mainCTA, clientBrief } =
      body || {};
    const ai = getGeminiClient();

    if (ai) {
      try {
        const prompt = `You are a world-class Web Strategy Director at an elite digital agency.
Generate an end-to-end strategic discovery blueprint for a client website project:
- Project Name: ${name}
- Client Name: ${clientName}
- Website URL: ${url}
- Industry: ${industry}
- Website Type: ${websiteType}
- Primary Goal: ${primaryGoal}
- Target Audience: ${targetAudience}
- Main CTA: ${mainCTA}
- Additional Brief/Notes: ${clientBrief || 'None provided'}

Return a JSON object conforming strictly to this format:
{
  "businessSummary": "Concise high-authority summary of business value proposition",
  "targetAudience": {
    "primary": "Detailed demographic and psychographic breakdown",
    "painPoints": ["Pain point 1", "Pain point 2", "Pain point 3"],
    "motivation": "Core conversion driver"
  },
  "userIntent": "Search and browsing intent category",
  "websiteObjective": "Primary digital business objective",
  "conversionGoal": "Exact measurable conversion metric and action",
  "recommendedSitemap": [
    {"page": "Page Name", "purpose": "Strategic purpose", "priority": "High"}
  ],
  "contentHierarchy": ["Section 1", "Section 2", "Section 3", "Section 4", "Section 5", "Section 6"],
  "ctaStrategy": {
    "primaryCTA": "${mainCTA || 'Primary Action'}",
    "secondaryCTA": "Low-friction secondary action",
    "placement": ["Hero", "Sticky Mobile Bar", "Mid-Page Value Anchor", "Footer"]
  },
  "trustStrategy": ["Trust signal 1", "Trust signal 2", "Trust signal 3", "Trust signal 4"],
  "seoStrategy": {
    "targetKeywords": ["keyword 1", "keyword 2", "keyword 3", "keyword 4"],
    "intentType": "Commercial / Transactional",
    "contentPillars": ["Pillar 1", "Pillar 2", "Pillar 3"]
  },
  "uxStrategy": ["UX principle 1", "UX principle 2", "UX principle 3"],
  "performanceStrategy": ["Performance guideline 1", "Performance guideline 2"],
  "designDirection": "Recommended visual aesthetic and typography mood"
}`;

        const text = await callGeminiResilient(ai, {
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
          },
        });

        if (text) {
          const parsed = extractJsonFromAiResponse(text);
          return NextResponse.json({ success: true, strategy: parsed });
        }
      } catch {
        // High-fidelity fallback continues below
      }
    }

    return NextResponse.json({
      success: true,
      strategy: {
        businessSummary: `${name || 'Client Business'} is a premier ${industry || 'professional service'} provider positioned for high-conversion growth and market authority.`,
        targetAudience: {
          primary: targetAudience || 'Modern discerning clients seeking specialized expertise.',
          painPoints: ['Slow unresponsive booking workflows', 'Lack of transparent pricing', 'Generic market offerings with poor support'],
          motivation: 'Seeking verified outcomes, seamless digital interaction, and premium craftsmanship.',
        },
        userIntent: 'Commercial Investigation & Direct Transaction',
        websiteObjective: primaryGoal || 'Generate qualified inbound client inquiries and direct online reservations.',
        conversionGoal: mainCTA || 'Schedule Initial Consultation',
        recommendedSitemap: [
          { page: 'Home / Hero Hub', purpose: 'Establish value proposition, social proof, and instant conversion entry', priority: 'High' },
          { page: 'Core Services & Pricing', purpose: 'Transparent package comparison and feature breakdown', priority: 'High' },
          { page: 'Client Case Studies & Proof', purpose: 'Video testimonials and verified transformation metrics', priority: 'Medium' },
          { page: 'About & Credentials', purpose: 'Team authority, founder story, and industry certifications', priority: 'Low' },
          { page: 'Contact / Booking Portal', purpose: 'Frictionless 3-step scheduling with calendar sync', priority: 'High' },
        ],
        contentHierarchy: [
          'High-Contrast Value Proposition Hero',
          '3-Tier Signature Services Grid',
          'Social Proof Wall (Verified Reviews & Press)',
          'Interactive Feature / Process Walkthrough',
          'FAQ Objection Handling Accordion',
          'High-Impact Final Conversion Footer',
        ],
        ctaStrategy: {
          primaryCTA: mainCTA || 'Get Started Now',
          secondaryCTA: 'View Client Case Studies',
          placement: ['Hero Header', 'Sticky Floating Mobile Bar', 'Pricing Matrix', 'Footer Finale'],
        },
        trustStrategy: [
          '100+ Verified 5-Star Client Reviews',
          'Industry Certification & Accreditation Badges',
          'Money-Back Satisfaction Guarantee',
          'Encrypted & Secure Client Privacy Protection',
        ],
        seoStrategy: {
          targetKeywords: [
            `${(name || 'brand').toLowerCase()} services`,
            `best ${(industry || 'solutions').toLowerCase()} company`,
            `expert ${(industry || 'services').toLowerCase()} consultation`,
          ],
          intentType: 'High-Intent Commercial',
          contentPillars: ['Industry Best Practices', 'Case Study Breakdowns', 'Comparison Guides'],
        },
        uxStrategy: [
          'Clean responsive typography with minimum 16px body and 1.6 line height',
          'Optimized touch targets (minimum 48px) for mobile conversions',
          'Zero cumulative layout shift with reserved media aspect ratios',
        ],
        performanceStrategy: [
          'Modern WebP/AVIF image delivery with eager hero preloading',
          'Async non-critical JavaScript execution',
          'Edge caching for static asset delivery',
        ],
        designDirection: 'Clean, modern, high-contrast aesthetic with generous negative space and refined typography.',
      },
    });
  } catch (error: any) {
    console.error('Discovery error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to generate discovery strategy' },
      { status: 500 }
    );
  }
}
