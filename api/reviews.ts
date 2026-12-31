import type { IncomingMessage, ServerResponse } from 'node:http';
import crypto from 'node:crypto';

export const config = {
  api: {
    bodyParser: false,
  },
};

type ProxyRequest = IncomingMessage & {
  query?: Record<string, unknown>;
  body?: unknown;
};

const DEFAULT_WC_URL = 'https://illustrious-darkviolet-spoonbill-85.hostingersite.com';
const MAX_BODY_BYTES = 64 * 1024;
const UPSTREAM_TIMEOUT_MS = 12_000;
const EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;

export interface SharedProductReview {
  id: string;
  productId: string;
  authorName: string;
  rating: number;
  comment: string;
  verified: boolean;
  createdAt: string;
}

function sendJson(res: ServerResponse, statusCode: number, body: Record<string, unknown>) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

function stripAndDecode(raw: unknown): string {
  return String(raw || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#0?39;|&#8216;|&#8217;|&#x2018;|&#x2019;|&apos;|&lsquo;|&rsquo;/gi, "'")
    .replace(/&#8220;|&#8221;|&ldquo;|&rdquo;/gi, '"')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function readJsonBody(req: ProxyRequest): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    return Promise.resolve(req.body as Record<string, unknown>);
  }
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let total = 0;
    req.on('data', (chunk: Buffer | string) => {
      const b = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      total += b.length;
      if (total > MAX_BODY_BYTES) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(b);
    });
    req.on('end', () => {
      try {
        const text = Buffer.concat(chunks).toString('utf8').trim();
        resolve(text ? (JSON.parse(text) as Record<string, unknown>) : {});
      } catch {
        reject(new Error('Invalid JSON payload'));
      }
    });
    req.on('error', () => reject(new Error('Failed to read request body')));
  });
}

function matchesProductId(reviewProductId: string, requestedProductId: string): boolean {
  if (!requestedProductId) return true;
  const norm = (s: string) => s.trim().toLowerCase().replace(/^wc-/, '');
  return norm(reviewProductId) === norm(requestedProductId);
}

function extractWcNumericId(productId: string): number | null {
  const clean = String(productId || '').trim().replace(/^wc-/i, '');
  if (!/^\d+$/.test(clean)) return null;
  const n = Number(clean);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function getWcBaseUrl(): string {
  const raw = (process.env.WOOCOMMERCE_URL || '').trim().replace(/\/+$/, '');
  if (!raw || raw.includes('.vercel.app') || !raw.startsWith('https://')) {
    return DEFAULT_WC_URL;
  }
  return raw;
}

function getWcAuthHeader(): string | null {
  const ck = (process.env.WOOCOMMERCE_CONSUMER_KEY || '').trim();
  const cs = (process.env.WOOCOMMERCE_CONSUMER_SECRET || '').trim();
  if (!ck || !cs) return null;
  return `Basic ${Buffer.from(`${ck}:${cs}`).toString('base64')}`;
}

async function fetchWooReviews(): Promise<SharedProductReview[]> {
  const baseUrl = getWcBaseUrl();
  const auth = getWcAuthHeader();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);
  try {
    if (auth) {
      const r = await fetch(`${baseUrl}/wp-json/wc/v3/products/reviews?per_page=100&status=approved`, {
        headers: { Authorization: auth, Accept: 'application/json' },
        signal: controller.signal,
      });
      if (r.ok) {
        const rows = (await r.json()) as Array<Record<string, unknown>>;
        if (Array.isArray(rows)) {
          return rows.map((row) => ({
            id: `wc-rev-${row.id}`,
            productId: `wc-${row.product_id}`,
            authorName: stripAndDecode(row.reviewer || 'Customer'),
            rating: Math.min(5, Math.max(1, Number(row.rating) || 5)),
            comment: stripAndDecode(row.review),
            verified: Boolean(row.verified ?? true),
            createdAt: String(row.date_created_gmt || row.date_created || new Date().toISOString()),
          }));
        }
      }
    }
    const storeRes = await fetch(`${baseUrl}/wp-json/wc/store/v1/products/reviews?per_page=100`, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!storeRes.ok) return [];
    const storeRows = (await storeRes.json()) as Array<Record<string, unknown>>;
    if (!Array.isArray(storeRows)) return [];
    return storeRows.map((row) => ({
      id: `wc-rev-${row.id}`,
      productId: `wc-${row.product_id}`,
      authorName: stripAndDecode(row.reviewer || 'Customer'),
      rating: Math.min(5, Math.max(1, Number(row.rating) || 5)),
      comment: stripAndDecode(row.review),
      verified: Boolean(row.verified ?? true),
      createdAt: String(row.date_created_gmt || row.date_created || new Date().toISOString()),
    }));
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

async function createWooReview(input: {
  wcProductId: number;
  authorName: string;
  rating: number;
  comment: string;
}): Promise<SharedProductReview | null> {
  const auth = getWcAuthHeader();
  if (!auth) return null;
  const baseUrl = getWcBaseUrl();
  const hash = crypto.createHash('sha256').update(`${input.authorName}-${Date.now()}`).digest('hex').slice(0, 10);
  try {
    const res = await fetch(`${baseUrl}/wp-json/wc/v3/products/reviews`, {
      method: 'POST',
      headers: {
        Authorization: auth,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        product_id: input.wcProductId,
        review: input.comment,
        reviewer: input.authorName,
        reviewer_email: `customer+${hash}@kararmatab.com`,
        rating: input.rating,
        status: 'approved',
        verified: true,
      }),
    });
    if (!res.ok) return null;
    const row = (await res.json()) as Record<string, unknown>;
    return {
      id: `wc-rev-${row.id}`,
      productId: `wc-${row.product_id || input.wcProductId}`,
      authorName: stripAndDecode(row.reviewer || input.authorName),
      rating: Math.min(5, Math.max(1, Number(row.rating) || input.rating)),
      comment: stripAndDecode(row.review || input.comment),
      verified: true,
      createdAt: String(row.date_created_gmt || row.date_created || new Date().toISOString()),
    };
  } catch {
    return null;
  }
}

function getSupabaseCreds(): { url: string; key: string } | null {
  const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const key = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    ''
  ).trim();
  if (!url || !key) return null;
  return { url, key };
}

async function fetchSupabaseServerReviews(): Promise<SharedProductReview[]> {
  const creds = getSupabaseCreds();
  if (!creds) return [];
  try {
    const res = await fetch(`${creds.url}/rest/v1/reviews?select=*&order=created_at.desc&limit=100`, {
      headers: {
        apikey: creds.key,
        Authorization: `Bearer ${creds.key}`,
        Accept: 'application/json',
      },
    });
    if (!res.ok) return [];
    const rows = (await res.json()) as Array<Record<string, unknown>>;
    if (!Array.isArray(rows)) return [];
    return rows.map((r) => ({
      id: String(r.id || ''),
      productId: String(r.product_id || ''),
      authorName: stripAndDecode(r.author_name || ''),
      rating: Math.min(5, Math.max(1, Number(r.rating) || 5)),
      comment: stripAndDecode(r.comment || ''),
      verified: Boolean(r.verified ?? true),
      createdAt: String(r.created_at || new Date().toISOString()),
    }));
  } catch {
    return [];
  }
}

async function insertSupabaseServerReview(input: {
  productId: string;
  authorName: string;
  rating: number;
  comment: string;
}): Promise<SharedProductReview | null> {
  const creds = getSupabaseCreds();
  if (!creds) return null;
  try {
    const res = await fetch(`${creds.url}/rest/v1/reviews`, {
      method: 'POST',
      headers: {
        apikey: creds.key,
        Authorization: `Bearer ${creds.key}`,
        'Content-Type': 'application/json',
        Prefer: 'return=representation',
      },
      body: JSON.stringify({
        product_id: input.productId,
        author_name: input.authorName,
        rating: input.rating,
        comment: input.comment,
        verified: true,
        is_approved: true,
      }),
    });
    if (!res.ok) return null;
    const rows = (await res.json()) as Array<Record<string, unknown>>;
    const r = Array.isArray(rows) ? rows[0] : rows;
    if (!r) return null;
    return {
      id: String(r.id || `rev-${Date.now()}`),
      productId: String(r.product_id || input.productId),
      authorName: stripAndDecode(r.author_name || input.authorName),
      rating: Math.min(5, Math.max(1, Number(r.rating) || input.rating)),
      comment: stripAndDecode(r.comment || input.comment),
      verified: Boolean(r.verified ?? true),
      createdAt: String(r.created_at || new Date().toISOString()),
    };
  } catch {
    return null;
  }
}

async function fetchDeletedReviewIds(): Promise<Set<string>> {
  const creds = getSupabaseCreds();
  if (!creds) return new Set();
  try {
    const res = await fetch(`${creds.url}/rest/v1/site_settings?key=eq.store_config&select=value&limit=1`, {
      headers: {
        apikey: creds.key,
        Authorization: `Bearer ${creds.key}`,
        Accept: 'application/json',
      },
    });
    if (!res.ok) return new Set();
    const rows = (await res.json()) as Array<{ value?: { deletedReviewIds?: unknown } }>;
    const list = rows?.[0]?.value?.deletedReviewIds;
    if (!Array.isArray(list)) return new Set();
    return new Set(list.filter((id): id is string => typeof id === 'string' && Boolean(id.trim())));
  } catch {
    return new Set();
  }
}

export default async function handler(req: ProxyRequest, res: ServerResponse) {
  const method = (req.method || 'GET').toUpperCase();

  if (method === 'GET') {
    const parsed = new URL(req.url || '/', 'http://localhost');
    const productId = (parsed.searchParams.get('productId') || String(req.query?.productId || '')).trim();
    const [supaList, wcList, deletedSet] = await Promise.all([
      fetchSupabaseServerReviews(),
      fetchWooReviews(),
      fetchDeletedReviewIds(),
    ]);

    const seen = new Set<string>();
    const merged: SharedProductReview[] = [];
    for (const r of [...supaList, ...wcList]) {
      if (deletedSet.has(r.id)) continue;
      if (!r.authorName || !r.comment) continue;
      if (EMAIL_RE.test(r.authorName) || EMAIL_RE.test(r.comment)) continue;
      const sig = `${r.productId.toLowerCase()}::${r.authorName.toLowerCase()}::${r.comment.toLowerCase()}`;
      if (seen.has(sig)) continue;
      seen.add(sig);
      if (matchesProductId(r.productId, productId)) {
        merged.push(r);
      }
    }

    merged.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return sendJson(res, 200, { ok: true, reviews: merged, deletedReviewIds: Array.from(deletedSet) });
  }

  if (method === 'POST') {
    try {
      const body = await readJsonBody(req);
      const productId = String(body.productId || '').trim();
      const authorName = stripAndDecode(body.authorName);
      const comment = stripAndDecode(body.comment);
      const rating = Math.min(5, Math.max(1, Math.round(Number(body.rating) || 5)));

      if (!productId || authorName.length < 2 || comment.length < 4) {
        return sendJson(res, 400, {
          error: 'Please enter your name, select a product, and write a brief feedback message.',
        });
      }
      if (EMAIL_RE.test(authorName) || authorName.includes('@') || EMAIL_RE.test(comment)) {
        return sendJson(res, 400, {
          error: 'Please enter your display name without an email address (feedback is public).',
        });
      }

      const wcProductId = extractWcNumericId(productId);
      const [supaSaved, wcSaved] = await Promise.all([
        insertSupabaseServerReview({ productId, authorName, rating, comment }),
        wcProductId ? createWooReview({ wcProductId, authorName, rating, comment }) : Promise.resolve(null),
      ]);

      const review = supaSaved || wcSaved;
      if (!review) {
        return sendJson(res, 503, {
          error: 'Shared feedback storage is not configured on this server.',
        });
      }

      return sendJson(res, 201, { ok: true, review });
    } catch (err) {
      return sendJson(res, 400, {
        error: err instanceof Error ? err.message : 'Invalid feedback payload.',
      });
    }
  }

  res.setHeader('Allow', 'GET, POST');
  return sendJson(res, 405, { error: 'Method not allowed.' });
}
