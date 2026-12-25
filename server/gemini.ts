import { GoogleGenAI } from '@google/genai';

let cachedClient: GoogleGenAI | null = null;

export function hasGeminiKey(): boolean {
  const key = process.env.GEMINI_API_KEY;
  return Boolean(key && key.trim().length > 0 && key !== 'MY_GEMINI_API_KEY');
}

export function getGeminiClient(): GoogleGenAI {
  if (!hasGeminiKey()) {
    throw new Error('GEMINI_API_KEY is not configured. Please check the Settings > Secrets panel.');
  }
  if (!cachedClient) {
    cachedClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return cachedClient;
}

export function extractCitedSources(steps: unknown): Array<{ url: string; title: string }> {
  const seen = new Set<string>();
  const sources: Array<{ url: string; title: string }> = [];
  if (!Array.isArray(steps)) return sources;

  for (const step of steps as Array<Record<string, unknown>>) {
    if (step?.type === 'model_output' && Array.isArray(step.content)) {
      for (const block of step.content as Array<Record<string, unknown>>) {
        if (block?.type === 'text' && Array.isArray(block.annotations)) {
          for (const ann of block.annotations as Array<Record<string, unknown>>) {
            if (ann?.type === 'url_citation' && typeof ann.url === 'string' && ann.url.startsWith('http')) {
              if (!seen.has(ann.url)) {
                seen.add(ann.url);
                sources.push({
                  url: ann.url,
                  title: typeof ann.title === 'string' && ann.title.trim() ? ann.title.trim() : ann.url,
                });
              }
            }
          }
        }
      }
    }
  }
  return sources.slice(0, 12);
}

export function safeJsonParse<T>(raw: string | undefined, fallback: T): T {
  if (!raw) return fallback;
  const trimmed = raw.trim();
  // Strip markdown code fences if present
  const cleaned = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1)) as T;
      } catch {
        return fallback;
      }
    }
    return fallback;
  }
}

export function buildVerifiedSearchUrl(platform: string, query: string): string {
  const q = encodeURIComponent(query.trim());
  const p = platform.toLowerCase();
  if (p.includes('youtube')) return `https://www.youtube.com/results?search_query=${q}`;
  if (p.includes('coursera')) return `https://www.coursera.org/search?query=${q}`;
  if (p.includes('edx')) return `https://www.edx.org/search?q=${q}`;
  if (p.includes('freecodecamp')) return `https://www.freecodecamp.org/news/search/?query=${q}`;
  if (p.includes('microsoft')) return `https://learn.microsoft.com/en-us/search/?terms=${q}`;
  if (p.includes('aws')) return `https://skillbuilder.aws/`;
  if (p.includes('google cloud') || p.includes('skills boost')) return `https://www.cloudskillsboost.google/catalog?keywords=${q}`;
  if (p.includes('cisco') || p.includes('netacad')) return `https://www.netacad.com/`;
  if (p.includes('mdn')) return `https://developer.mozilla.org/en-US/search?q=${q}`;
  if (p.includes('react')) return `https://react.dev/learn`;
  if (p.includes('python')) return `https://docs.python.org/3/search.html?q=${q}`;
  if (p.includes('android')) return `https://developer.android.com/courses`;
  if (p.includes('geeksforgeeks')) return `https://www.geeksforgeeks.org/search/?q=${q}`;
  if (p.includes('github')) return `https://github.com/search?q=${q}&type=repositories`;
  if (p.includes('kaggle')) return `https://www.kaggle.com/search?q=${q}`;
  if (p.includes('nptel')) return `https://nptel.ac.in/courses?search=${q}`;
  if (p.includes('ibm')) return `https://skillsbuild.org/students/course-catalog?search=${q}`;
  if (p.includes('linkedin')) return `https://www.linkedin.com/jobs/search/?keywords=${q}`;
  if (p.includes('indeed')) return `https://www.indeed.com/jobs?q=${q}`;
  return `https://www.google.com/search?q=${q}`;
}

export function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('GEMINI_API_KEY')) {
    return { status: 503, message: 'AI service key is not configured yet. Please check Settings > Secrets.' };
  }
  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
    return { status: 403, message: 'Gemini API authentication failed. Please verify the API key in Settings > Secrets.' };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return { status: 429, message: 'AI quota limit reached. Please wait a moment and try again.' };
  }
  return { status: 500, message: raw.slice(0, 240) || 'An unexpected error occurred while contacting Gemini.' };
}
