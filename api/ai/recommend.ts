import { GoogleGenAI } from '@google/genai';

type VercelRequest = {
  method?: string;
  body?: unknown;
  headers?: Record<string, string | string[] | undefined>;
};

type VercelResponse = {
  status: (code: number) => VercelResponse;
  json: (payload: unknown) => VercelResponse;
  setHeader: (name: string, value: string) => void;
};

interface CatalogSnippet {
  id: string;
  name: string;
  category: string;
  price: number;
  benefits?: string[];
  description?: string;
}

function parseJsonSafely<T>(raw: string | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    const start = raw.indexOf('{');
    const end = raw.lastIndexOf('}');
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(raw.slice(start, end + 1)) as T;
      } catch {
        return fallback;
      }
    }
    return fallback;
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed. Use POST.' });
  }

  const body =
    typeof req.body === 'string'
      ? parseJsonSafely<Record<string, unknown>>(req.body, {})
      : req.body && typeof req.body === 'object'
      ? (req.body as Record<string, unknown>)
      : {};

  const concern =
    typeof body.concern === 'string' && body.concern.trim()
      ? body.concern.trim().slice(0, 320)
      : '';

  if (!concern) {
    return res.status(400).json({ error: 'Please enter a wellness goal so we can suggest suitable remedies.' });
  }

  const language = body.language === 'ur' ? 'Urdu' : 'English';
  const cartIds = Array.isArray(body.cartIds)
    ? body.cartIds.filter((x): x is string => typeof x === 'string').slice(0, 20)
    : [];
  const viewedIds = Array.isArray(body.viewedIds)
    ? body.viewedIds.filter((x): x is string => typeof x === 'string').slice(0, 20)
    : [];
  const rawCatalog = Array.isArray(body.catalog) ? body.catalog : [];
  const catalog: CatalogSnippet[] = rawCatalog
    .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
    .slice(0, 45)
    .map((p) => ({
      id: String(p.id || '').slice(0, 80),
      name: String(p.name || '').slice(0, 120),
      category: String(p.category || '').slice(0, 80),
      price: Number(p.price) || 0,
      benefits: Array.isArray(p.benefits)
        ? p.benefits.filter((b): b is string => typeof b === 'string').slice(0, 4)
        : [],
      description: String(p.description || '').slice(0, 120),
    }))
    .filter((p) => p.id && p.name);

  if (catalog.length === 0) {
    return res.status(400).json({
      error: 'Product catalog is still loading. Please try again in a moment.',
    });
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim() || '';
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return res.status(503).json({
      error:
        'AI Wellness Concierge is temporarily unavailable because GEMINI_API_KEY is not configured on the server. You can still consult our Hakeem desk directly on WhatsApp or the Hakeem Consult page.',
    });
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  const systemInstruction = `You are the Karar Matab Unani Wellness Concierge (Lahore, Pakistan).
Rules:
- Recommend 2 to 4 relevant products ONLY using exact product IDs from the provided Catalog JSON.
- Give general traditional Unani wellness support only. NEVER diagnose diseases, claim cures, or prescribe dosages for acute medical emergencies.
- If the user mentions pregnancy, children, chest pain, severe bleeding, high fever, or chronic disease medication, include a clear safety reminder in the headline to consult a licensed physician or qualified Hakeem before using herbal products.
- Keep reasons concise (1 short sentence each), practical, and in ${language}.`;

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: `Customer wellness goal: "${concern}"
Cart IDs: ${JSON.stringify(cartIds)}
Recently viewed IDs: ${JSON.stringify(viewedIds)}
Catalog JSON: ${JSON.stringify(catalog)}`,
      system_instruction: systemInstruction,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            headline: { type: 'string' },
            recommendations: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  productId: { type: 'string' },
                  reason: { type: 'string' },
                },
                required: ['productId', 'reason'],
              },
            },
          },
          required: ['headline', 'recommendations'],
        },
      },
    });

    const parsed = parseJsonSafely<{
      headline?: string;
      recommendations?: { productId: string; reason: string }[];
    }>(interaction.output_text, {});

    const validIds = new Set(catalog.map((p) => p.id));
    const safeRecs = (Array.isArray(parsed.recommendations) ? parsed.recommendations : [])
      .filter((r) => r && typeof r.productId === 'string' && validIds.has(r.productId))
      .slice(0, 4)
      .map((r) => ({
        productId: r.productId,
        reason: String(r.reason || 'Traditional Unani botanical support for your goal.').slice(0, 220),
      }));

    if (safeRecs.length === 0) {
      return res.status(422).json({
        error:
          'We could not match a specific herbal remedy for that query. Try a broader wellness goal (e.g. digestion, joint comfort, immunity) or speak with our Hakeem desk.',
      });
    }

    return res.status(200).json({
      headline:
        typeof parsed.headline === 'string' && parsed.headline.trim()
          ? parsed.headline.trim()
          : language === 'Urdu'
          ? 'قرار مطب تجاویز'
          : 'Personalized Unani Wellness Picks',
      recommendations: safeRecs,
    });
  } catch (err) {
    const raw = err instanceof Error ? err.message : String(err || 'AI service failed');
    const lower = raw.toLowerCase();
    if (lower.includes('resource_exhausted') || lower.includes('429')) {
      return res.status(429).json({
        error: 'AI Wellness Concierge is busy right now. Please wait a moment and try again.',
      });
    }
    if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('403')) {
      return res.status(502).json({
        error: 'AI Wellness Concierge configuration needs attention. Please check GEMINI_API_KEY in server settings.',
      });
    }
    return res.status(502).json({
      error: 'AI Wellness Concierge could not respond right now. Please try again or visit Hakeem Consult.',
    });
  }
}
