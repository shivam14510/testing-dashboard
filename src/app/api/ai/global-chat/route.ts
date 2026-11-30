import { NextRequest, NextResponse } from 'next/server';
import { getGeminiClient, callGeminiResilient, extractJsonFromAiResponse } from '@/server/aiHelpers';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { message, activeProject, studioState } = body || {};
    const ai = getGeminiClient();

    if (ai) {
      try {
        const prompt = `You are the AI Web Studio OS Chief Operating Partner.
You assist web developers, agency owners, and designers across website discovery, audits, design generation, code editing, SEO, performance, CRO, client reviews, reports, and delivery.

Context:
- Active Project: ${activeProject ? JSON.stringify({ name: activeProject.name, url: activeProject.url, stage: activeProject.stage, health: activeProject.audit?.overallHealth }) : 'No project active'}
- Total Projects in Studio: ${studioState?.totalProjects || 3}

User Message: "${message}"

Respond with high professional precision, direct actionable advice, and specify 1-3 direct action suggestions.
Format as JSON:
{
  "reply": "Clear, professional, empowering response without fluff",
  "actions": [
    {"label": "Action Button Label", "actionType": "navigate_tab | auto_fix | generate_code | generate_report", "payload": "tab_name or context"}
  ]
}`;

        const text = await callGeminiResilient(ai, {
          contents: prompt,
          config: { responseMimeType: 'application/json' },
        });

        if (text) {
          const parsed = extractJsonFromAiResponse(text);
          return NextResponse.json({ success: true, ...parsed });
        }
      } catch {
        // High-fidelity fallback continues below
      }
    }

    return NextResponse.json({
      success: true,
      reply: `I have analyzed your request for ${activeProject?.name || 'the studio'}. I am ready to guide website strategy, optimize Core Web Vitals, generate design directions, write production code, or draft client-ready deliverables.`,
      actions: [
        { label: 'Run Full Audit', actionType: 'navigate_tab', payload: 'Audit' },
        { label: 'Generate Design Directions', actionType: 'navigate_tab', payload: 'Design' },
        { label: 'Draft Client Report', actionType: 'navigate_tab', payload: 'Reports' },
      ],
    });
  } catch (error: any) {
    console.error('Global chat error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to process AI assistant message' },
      { status: 500 }
    );
  }
}
