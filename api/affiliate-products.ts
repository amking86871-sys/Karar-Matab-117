import type { IncomingMessage, ServerResponse } from 'node:http';
import crypto from 'node:crypto';
import { DEFAULT_AFFILIATE_PRODUCTS } from '../src/data/products.ts';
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

const MAX_BODY_BYTES = 4 * 1024 * 1024;
const DEFAULT_ADMIN_EMAIL = 'mushahidrafiqe744@gmail.com';
const DEFAULT_IMAGE = '/src/assets/images/best_pure_shilajit_1798115738409.jpg';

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
  let trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^(javascript|data|vbscript|file|blob|mailto|tel):/i.test(trimmed)) return null;
  if (!/^https?:\/\//i.test(trimmed)) {
    if (trimmed.startsWith('//')) {
      trimmed = `https:${trimmed}`;
    } else if (/^[a-z0-9-]+(\.[a-z0-9-]+)+([/?#:].*)?$/i.test(trimmed)) {
      trimmed = `https://${trimmed}`;
    } else {
      return null;
    }
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    if (parsed.username || parsed.password) return null;
    const host = parsed.hostname.trim().toLowerCase();
    if (!host || host === 'localhost' || !host.includes('.')) return null;
    return parsed.href;
  } catch {
    return null;
  }
}

function normalizeImageUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;
  if (/^data:image\/(png|jpeg|jpg|webp|gif|avif);base64,/i.test(trimmed)) return trimmed;
  const normalized = sanitizeTrackingUrl(trimmed);
  return normalized || null;
}

function mergeWithDefaults(
  saved: AffiliateProduct[],
  deletedIds: string[] = []
): AffiliateProduct[] {
  const deletedSet = new Set(deletedIds);
  const byId = new Map<string, AffiliateProduct>();

  const timeOf = (item: AffiliateProduct): number => {
    const t = Date.parse(item.updatedAt || item.createdAt || '');
    return Number.isFinite(t) ? t : 0;
  };

  for (const item of DEFAULT_AFFILIATE_PRODUCTS) {
    if (!deletedSet.has(item.id)) {
      byId.set(item.id, item);
    }
  }
  for (const item of saved) {
    if (item && typeof item.id === 'string' && item.id.trim() && !deletedSet.has(item.id)) {
      byId.set(item.id, item);
    }
  }

  return Array.from(byId.values()).sort((a, b) => {
    const aCustom = !a.id.startsWith('demo-aff-') ? 1 : 0;
    const bCustom = !b.id.startsWith('demo-aff-') ? 1 : 0;
    if (aCustom !== bCustom) return bCustom - aCustom;
    return timeOf(b) - timeOf(a);
  });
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
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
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

type StoredConfigWithDeletes = StoreConfig & {
  deletedAffiliateIds?: string[];
};

async function readStoreConfig(creds: { url: string; readKey: string }): Promise<StoredConfigWithDeletes | null> {
  const res = await fetch(`${creds.url}/rest/v1/site_settings?key=eq.store_config&select=value,updated_at`, {
    headers: {
      apikey: creds.readKey,
      Authorization: `Bearer ${creds.readKey}`,
      Accept: 'application/json',
    },
  });
  if (!res.ok) return null;
  const rows = (await res.json()) as Array<{ value?: StoredConfigWithDeletes; updated_at?: string }>;
  const val = rows[0]?.value || null;
  if (!val) return null;
  return {
    ...val,
    updatedAt: val.updatedAt || rows[0]?.updated_at,
  };
}

async function writeStoreConfig(
  creds: { url: string; writeKey: string },
  authToken: string | undefined,
  cfg: StoredConfigWithDeletes
): Promise<boolean> {
  const stampedAt = new Date().toISOString();
  const res = await fetch(`${creds.url}/rest/v1/site_settings?on_conflict=key`, {
    method: 'POST',
    headers: {
      apikey: creds.writeKey,
      Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY ? creds.writeKey : authToken || creds.writeKey}`,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates',
    },
    body: JSON.stringify({
      key: 'store_config',
      value: {
        ...cfg,
        updatedAt: stampedAt,
      },
      updated_at: stampedAt,
    }),
  });
  return res.ok;
}

export default async function handler(req: ProxyRequest, res: ServerResponse) {
  const method = (req.method || 'GET').toUpperCase();
  const creds = getSupabaseCreds();

  if (!creds) {
    if (method === 'GET') {
      return sendJson(res, 200, { ok: true, affiliateProducts: DEFAULT_AFFILIATE_PRODUCTS });
    }
    return sendJson(res, 503, { error: 'Shared store storage is not configured.' });
  }

  const parsed = new URL(req.url || '/', 'http://localhost');
  const includeInactive = parsed.searchParams.get('includeInactive') === '1';

  if (method === 'GET') {
    const cfg = await readStoreConfig(creds);
    const savedList = Array.isArray(cfg?.affiliateProducts) ? cfg.affiliateProducts : [];
    const deletedIds = Array.isArray(cfg?.deletedAffiliateIds) ? cfg.deletedAffiliateIds : [];
    const merged = mergeWithDefaults(savedList, deletedIds);
    const filtered = includeInactive ? merged : merged.filter((item) => item.isActive !== false);
    return sendJson(res, 200, { ok: true, affiliateProducts: filtered, deletedAffiliateIds: deletedIds });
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
        body.originalPrice != null && String(body.originalPrice).trim() !== ''
          ? Number(body.originalPrice)
          : undefined;
      const rawTrackingUrl = typeof body.trackingUrl === 'string' ? body.trackingUrl.trim() : '';
      const trackingUrl = rawTrackingUrl ? sanitizeTrackingUrl(rawTrackingUrl) : '';
      const isDemo = trackingUrl ? body.isDemo === true : true;
      const rawImage = typeof body.image === 'string' && body.image.trim() ? body.image.trim() : DEFAULT_IMAGE;
      const normalizedImage = normalizeImageUrl(rawImage);

      if (!name || !supplierName || !Number.isFinite(price) || price < 0) {
        return sendJson(res, 400, {
          error: 'Product name, supplier name, and a valid price are required.',
        });
      }
      if (rawTrackingUrl && !trackingUrl) {
        return sendJson(res, 400, {
          error: 'Please enter a valid affiliate tracking URL (e.g. https://www.daraz.pk/...).',
        });
      }
      if (!rawTrackingUrl && body.isDemo === false) {
        return sendJson(res, 400, {
          error: 'A genuine affiliate tracking URL is required for live products.',
        });
      }
      if (!normalizedImage) {
        return sendJson(res, 400, { error: 'Please enter a valid product image URL or upload.' });
      }

      const cfg = (await readStoreConfig(creds)) || ({} as StoredConfigWithDeletes);
      const savedList = Array.isArray(cfg.affiliateProducts) ? cfg.affiliateProducts : [];
      const deletedIds = Array.isArray(cfg.deletedAffiliateIds) ? cfg.deletedAffiliateIds : [];
      const current = mergeWithDefaults(savedList, deletedIds);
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
        image: normalizedImage,
        supplierName,
        trackingUrl: trackingUrl || '',
        category,
        isDemo,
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
      const nextDeleted = deletedIds.filter((delId) => delId !== id);

      const saved = await writeStoreConfig(creds, bearerToken, {
        ...cfg,
        affiliateProducts: nextList,
        deletedAffiliateIds: nextDeleted,
      });

      if (!saved) {
        return sendJson(res, 500, { error: 'Could not persist affiliate product.' });
      }
      return sendJson(res, existing ? 200 : 201, {
        ok: true,
        affiliateProduct: item,
        affiliateProducts: nextList,
        deletedAffiliateIds: nextDeleted,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Invalid payload.';
      const status = msg.toLowerCase().includes('too large') ? 413 : 400;
      return sendJson(res, status, { error: msg });
    }
  }

  if (method === 'DELETE') {
    const id = (parsed.searchParams.get('id') || String(req.query?.id || '')).trim();
    if (!id) {
      return sendJson(res, 400, { error: 'Affiliate product ID is required.' });
    }
    const cfg = (await readStoreConfig(creds)) || ({} as StoredConfigWithDeletes);
    const savedList = Array.isArray(cfg.affiliateProducts) ? cfg.affiliateProducts : [];
    const prevDeleted = Array.isArray(cfg.deletedAffiliateIds) ? cfg.deletedAffiliateIds : [];
    const nextDeleted = Array.from(new Set([...prevDeleted, id]));
    const nextList = mergeWithDefaults(savedList, nextDeleted).filter((p) => p.id !== id);
    const saved = await writeStoreConfig(creds, bearerToken, {
      ...cfg,
      affiliateProducts: nextList,
      deletedAffiliateIds: nextDeleted,
    });
    if (!saved) {
      return sendJson(res, 500, { error: 'Could not delete affiliate product.' });
    }
    return sendJson(res, 200, {
      ok: true,
      affiliateProducts: nextList,
      deletedAffiliateIds: nextDeleted,
    });
  }

  res.setHeader('Allow', 'GET, POST, PUT, DELETE');
  return sendJson(res, 405, { error: 'Method not allowed.' });
}
