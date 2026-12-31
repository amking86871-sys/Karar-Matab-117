import type { IncomingMessage, ServerResponse } from 'node:http';
import crypto from 'node:crypto';
import type { AffiliateProduct, StoreConfig } from '../src/data/products.ts';

export const config = {
  api: {
    bodyParser: false,
  },
};

type ProxyRequest = IncomingMessage & {
  query?: Record<string, unknown>;
  body?: unknown;
};

const MAX_BODY_BYTES = 128 * 1024;
const DEFAULT_ADMIN_EMAIL = 'mushahidrafiqe744@gmail.com';

function sendJson(res: ServerResponse, statusCode: number, body: Record<string, unknown>) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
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

function sanitizeTrackingUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    if (parsed.username || parsed.password) return null;
    return parsed.href;
  } catch {
    return null;
  }
}

function isValidImageUrl(raw: unknown): boolean {
  if (typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(trimmed)) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function getSupabaseCreds(): { url: string; writeKey: string; readKey: string } | null {
  const url = (
    process.env.SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.VITE_SUPABASE_URL ||
    ''
  )
    .trim()
    .replace(/\/+$/, '');
  const readKey = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    ''
  ).trim();
  const writeKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || readKey).trim();
  if (!url || !readKey) return null;
  return { url, writeKey, readKey };
}

async function verifyAdminRequest(req: ProxyRequest): Promise<boolean> {
  const header = req.headers.authorization;
  const token = header && header.startsWith('Bearer ') ? header.slice('Bearer '.length).trim() : '';
  if (!token) return false;

  const creds = getSupabaseCreds();
  if (creds) {
    try {
      const resp = await fetch(`${creds.url}/auth/v1/user`, {
        headers: {
          Authorization: `Bearer ${token}`,
          apikey: creds.readKey,
        },
      });
      if (resp.ok) {
        const userJson = (await resp.json()) as { email?: string };
        const email = (userJson.email || '').trim().toLowerCase();
        const allowed = new Set(
          [process.env.ADMIN_EMAIL?.trim().toLowerCase() || '', DEFAULT_ADMIN_EMAIL].filter(Boolean)
        );
        if (email && allowed.has(email)) return true;
      }
    } catch {
      // ignore
    }
  }
  return false;
}

async function readStoreConfig(creds: { url: string; readKey: string }): Promise<StoreConfig | null> {
  const res = await fetch(`${creds.url}/rest/v1/store_settings?key=eq.store_config&select=value_json`, {
    headers: {
      apikey: creds.readKey,
      Authorization: `Bearer ${creds.readKey}`,
      Accept: 'application/json',
    },
  });
  if (!res.ok) return null;
  const rows = (await res.json()) as Array<{ value_json?: StoreConfig }>;
  return rows[0]?.value_json || null;
}

async function writeStoreConfig(
  creds: { url: string; writeKey: string },
  authToken: string | undefined,
  cfg: StoreConfig
): Promise<boolean> {
  const res = await fetch(`${creds.url}/rest/v1/store_settings?on_conflict=key`, {
    method: 'POST',
    headers: {
      apikey: creds.writeKey,
      Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY ? creds.writeKey : authToken || creds.writeKey}`,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates',
    },
    body: JSON.stringify({
      key: 'store_config',
      value_json: {
        ...cfg,
        updatedAt: new Date().toISOString(),
      },
      updated_at: new Date().toISOString(),
    }),
  });
  return res.ok;
}

export default async function handler(req: ProxyRequest, res: ServerResponse) {
  const method = (req.method || 'GET').toUpperCase();
  const creds = getSupabaseCreds();

  if (!creds) {
    return sendJson(res, 503, { error: 'Shared store storage is not configured.' });
  }

  const parsed = new URL(req.url || '/', 'http://localhost');
  const includeInactive = parsed.searchParams.get('includeInactive') === '1';

  if (method === 'GET') {
    const cfg = await readStoreConfig(creds);
    const list = Array.isArray(cfg?.affiliateProducts) ? cfg.affiliateProducts : [];
    const filtered = includeInactive ? list : list.filter((item) => item.isActive !== false);
    return sendJson(res, 200, { ok: true, affiliateProducts: filtered });
  }

  const isAdmin = await verifyAdminRequest(req);
  if (!isAdmin) {
    return sendJson(res, 401, { error: 'Admin authentication required for this action.' });
  }

  const bearerToken = req.headers.authorization?.slice('Bearer '.length).trim();

  if (method === 'POST' || method === 'PUT') {
    try {
      const body = await readJsonBody(req);
      const name = String(body.name || '').trim();
      const supplierName = String(body.supplierName || '').trim();
      const category = String(body.category || '').trim() || 'Health & Wellness';
      const country = String(body.country || '').trim() || 'Pakistan';
      const currency = String(body.currency || 'PKR').trim().toUpperCase().slice(0, 6) || 'PKR';
      const descriptionText = String(body.description ?? body.shortDescription ?? '').trim();
      const price = Number(body.price);
      const originalPrice =
        body.originalPrice != null && body.originalPrice !== '' ? Number(body.originalPrice) : undefined;
      const rawTrackingUrl = typeof body.trackingUrl === 'string' ? body.trackingUrl.trim() : '';
      const trackingUrl = rawTrackingUrl ? sanitizeTrackingUrl(rawTrackingUrl) : '';
      const requestedDemo = body.isDemo === true || !trackingUrl;
      const isDemo = rawTrackingUrl ? body.isDemo === true : true;
      const image = String(body.image || '/src/assets/images/best_pure_shilajit_1798115738409.jpg').trim();

      if (!name || !supplierName || !Number.isFinite(price) || price < 0) {
        return sendJson(res, 400, {
          error: 'Product name, supplier name, and a valid price are required.',
        });
      }
      if (rawTrackingUrl && !trackingUrl) {
        return sendJson(res, 400, {
          error: 'Please enter a valid affiliate tracking URL starting with https:// or http://.',
        });
      }
      if (!rawTrackingUrl && body.isDemo === false) {
        return sendJson(res, 400, {
          error: 'A genuine affiliate tracking URL starting with https:// or http:// is required for live products.',
        });
      }
      if (!isValidImageUrl(image)) {
        return sendJson(res, 400, { error: 'Please enter a valid product image URL or upload.' });
      }

      const cfg = (await readStoreConfig(creds)) || ({} as StoreConfig);
      const current = Array.isArray(cfg.affiliateProducts) ? cfg.affiliateProducts : [];
      const now = new Date().toISOString();
      const id = String(body.id || '').trim() || `aff-${crypto.randomUUID().slice(0, 8)}`;
      const existing = current.find((p) => p.id === id);

      const item: AffiliateProduct = {
        id,
        name,
        description: descriptionText || undefined,
        shortDescription: descriptionText || undefined,
        price,
        originalPrice:
          originalPrice != null && Number.isFinite(originalPrice) && originalPrice > price
            ? originalPrice
            : undefined,
        currency,
        country,
        image,
        supplierName,
        trackingUrl: trackingUrl || '',
        category,
        isDemo: trackingUrl ? (body.isDemo === true) : requestedDemo && isDemo,
        isFeaturedOnHome: body.isFeaturedOnHome !== false,
        isActive: body.isActive !== false,
        clickCount: existing?.clickCount || 0,
        lastClickedAt: existing?.lastClickedAt,
        createdAt: existing?.createdAt || now,
        updatedAt: now,
      };

      const nextList = existing
        ? current.map((p) => (p.id === id ? item : p))
        : [item, ...current];

      const saved = await writeStoreConfig(creds, bearerToken, {
        ...cfg,
        affiliateProducts: nextList,
      });

      if (!saved) {
        return sendJson(res, 500, { error: 'Could not persist affiliate product.' });
      }
      return sendJson(res, existing ? 200 : 201, {
        ok: true,
        affiliateProduct: item,
        affiliateProducts: nextList,
      });
    } catch (err) {
      return sendJson(res, 400, {
        error: err instanceof Error ? err.message : 'Invalid payload.',
      });
    }
  }

  if (method === 'DELETE') {
    const id = (parsed.searchParams.get('id') || String(req.query?.id || '')).trim();
    if (!id) {
      return sendJson(res, 400, { error: 'Affiliate product ID is required.' });
    }
    const cfg = (await readStoreConfig(creds)) || ({} as StoreConfig);
    const current = Array.isArray(cfg.affiliateProducts) ? cfg.affiliateProducts : [];
    const nextList = current.filter((p) => p.id !== id);
    const saved = await writeStoreConfig(creds, bearerToken, {
      ...cfg,
      affiliateProducts: nextList,
    });
    if (!saved) {
      return sendJson(res, 500, { error: 'Could not delete affiliate product.' });
    }
    return sendJson(res, 200, { ok: true, affiliateProducts: nextList });
  }

  res.setHeader('Allow', 'GET, POST, PUT, DELETE');
  return sendJson(res, 405, { error: 'Method not allowed.' });
}
