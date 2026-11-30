import { GoogleGenAI } from '@google/genai';

export function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

/**
 * Resilient Gemini Caller with Retry & Multi-Model Failover
 * - Uses 'gemini-4-hydrogen' as primary recommended model
 * - Automatically retries on 503 (high demand/UNAVAILABLE) and 429
 * - Falls back to 'gemini-3.1-flash-lite' if primary model is unavailable
 */
export async function callGeminiResilient(
  ai: GoogleGenAI,
  options: {
    contents: any;
    config?: any;
    systemInstruction?: string;
    primaryModel?: string;
  }
): Promise<string | null> {
  const models = [
    options.primaryModel || 'gemini-4-hydrogen',
    'gemini-3.1-flash-lite',
  ];

  const fullConfig = { ...(options.config || {}) };
  if (options.systemInstruction) {
    fullConfig.systemInstruction = options.systemInstruction;
  }

  for (const model of models) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents: options.contents,
          config: fullConfig,
        });

        if (response && response.text) {
          return response.text;
        }
      } catch (err: any) {
        const errMsg = err?.message || String(err);
        const isTransient =
          err?.status === 'UNAVAILABLE' ||
          err?.status === 503 ||
          err?.code === 503 ||
          errMsg.includes('503') ||
          errMsg.includes('high demand') ||
          errMsg.includes('RESOURCE_EXHAUSTED') ||
          errMsg.includes('429');

        if (isTransient && attempt === 0) {
          await new Promise((resolve) => setTimeout(resolve, 800));
          continue;
        }
        break;
      }
    }
  }

  return null;
}

/**
 * Extracts valid JSON from an AI response even if wrapped in markdown code fences or prose.
 */
export function extractJsonFromAiResponse<T = any>(rawText: string): T {
  let cleaned = (rawText || '').trim();
  const fenceMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch && fenceMatch[1]) {
    cleaned = fenceMatch[1].trim();
  }

  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const firstObj = cleaned.indexOf('{');
    const firstArr = cleaned.indexOf('[');
    let start = -1;
    let end = -1;

    if (firstArr !== -1 && (firstObj === -1 || firstArr < firstObj)) {
      start = firstArr;
      end = cleaned.lastIndexOf(']');
    } else if (firstObj !== -1) {
      start = firstObj;
      end = cleaned.lastIndexOf('}');
    }

    if (start !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1)) as T;
    }
    throw new Error('Failed to parse AI JSON payload');
  }
}
