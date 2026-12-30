import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';

export const config = {
  api: {
    bodyParser: false,
  },
};

function isBlockedPrivateHost(hostname: string): boolean {
  const host = hostname.trim().toLowerCase().replace(/^\[|\]$/g, '');
  if (!host) return true;
  if (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    return true;
  }
  const ipv4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4) {
    const [a, b] = [Number(ipv4[1]), Number(ipv4[2])];
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
  }
  if (host.startsWith('fc') || host.startsWith('fd') || host.startsWith('fe80:')) {
    return true;
  }
  return false;
}

function validateWooBaseUrl(raw: string): string | null {
  try {
    const trimmed = raw.trim().replace(/\/+$/, '');
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return null;
    if (parsed.username || parsed.password) return null;
    if (isBlockedPrivateHost(parsed.hostname)) return null;
    return `${parsed.origin}${parsed.pathname.replace(/\/+$/, '')}`;
  } catch {
    return null;
  }
}

type ApiRequest = IncomingMessage & {
  query?: Record<string, unknown>;
  body?: unknown;
};

const UPSTREAM_TIMEOUT_MS = 15_000;

function sendJson(res: ServerResponse, statusCode: number, body: Record<string, unknown>) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Vary', 'Origin, Cookie');
  res.end(JSON.stringify(body));
}

function readHeader(req: IncomingMessage, name: string): string {
  const raw = req.headers[name.toLowerCase()];
  if (Array.isArray(raw)) return String(raw[0] || '').trim();
  return typeof raw === 'string' ? raw.trim() : '';
}

function safeEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a, 'utf8');
  const bb = Buffer.from(b, 'utf8');
  if (ba.length !== bb.length) return false;
  return crypto.timingSafeEqual(ba, bb);
}

function mapWcStatusLabel(slug: string): string {
  switch (String(slug || '').trim().toLowerCase()) {
    case 'pending':
      return 'Pending payment';
    case 'processing':
      return 'Processing';
    case 'on-hold':
      return 'On hold';
    case 'completed':
      return 'Completed';
    case 'cancelled':
      return 'Cancelled';
    case 'refunded':
      return 'Refunded';
    case 'failed':
      return 'Failed';
    default:
      return slug ? slug.charAt(0).toUpperCase() + slug.slice(1) : 'Processing';
  }
}

export function formatRestOrderToClient(raw: any) {
  const billing = raw?.billing || {};
  const shipping = raw?.shipping || {};
  const fullName =
    `${shipping.first_name || billing.first_name || ''} ${shipping.last_name || billing.last_name || ''}`.trim() ||
    'Customer';
  const lineItems = Array.isArray(raw?.line_items) ? raw.line_items : [];
  const shippingLines = Array.isArray(raw?.shipping_lines) ? raw.shipping_lines : [];
  const couponLines = Array.isArray(raw?.coupon_lines) ? raw.coupon_lines : [];
  const metaData = Array.isArray(raw?.meta_data) ? raw.meta_data : [];

  const findMeta = (keys: string[]): string => {
    for (const k of keys) {
      const m = metaData.find((item: any) => String(item?.key || '').toLowerCase() === k);
      if (m && m.value !== undefined && m.value !== null && String(m.value).trim()) {
        return String(m.value).trim();
      }
    }
    return '';
  };

  const shippingAddressParts = [
    shipping.address_1 || billing.address_1 || '',
    shipping.address_2 || billing.address_2 || '',
    shipping.state || billing.state || '',
    shipping.postcode || billing.postcode || '',
    shipping.country || billing.country || '',
  ].filter(Boolean);

  const billingAddressParts = [
    billing.address_1 || '',
    billing.address_2 || '',
    billing.city || '',
    billing.state || '',
    billing.postcode || '',
    billing.country || '',
  ].filter(Boolean);

  const total = Number(raw?.total || 0);
  const shippingFee = Number(raw?.shipping_total || 0);
  const discount = Number(raw?.discount_total || 0);
  const tax = Number(raw?.total_tax || 0);
  const subtotal = Math.max(0, Math.round((total - shippingFee - tax + discount) * 100) / 100);

  return {
    orderId: String(raw?.number || raw?.id || ''),
    wcOrderId: Number(raw?.id || 0) || undefined,
    wcOrderKey: typeof raw?.order_key === 'string' ? raw.order_key : undefined,
    wcStatus: String(raw?.status || 'pending'),
    currency: String(raw?.currency || 'PKR'),
    source: 'woocommerce' as const,
    customerName: fullName,
    email: String(billing.email || ''),
    phone: String(billing.phone || shipping.phone || ''),
    country: String(shipping.country || billing.country || 'PK'),
    postalCode: String(shipping.postcode || billing.postcode || ''),
    city: String(shipping.city || billing.city || ''),
    address: shippingAddressParts.join(', '),
    billingAddress: billingAddressParts.join(', '),
    shippingMethod: String(shippingLines[0]?.method_title || 'Standard Courier'),
    paymentMethod: String(raw?.payment_method_title || raw?.payment_method || 'Cash on Delivery'),
    paymentMethodId: String(raw?.payment_method || 'cod'),
    subtotal,
    discount,
    tax,
    shippingFee,
    couponCode: couponLines.map((c: any) => c?.code).filter(Boolean).join(', ') || undefined,
    total,
    trackingNumber: findMeta(['_tracking_number', 'tracking_number', '_wc_shipment_tracking_number']) || undefined,
    courierPartner: findMeta(['_tracking_provider', 'courier_partner', 'courier']) || undefined,
    notes: String(raw?.customer_note || ''),
    status: mapWcStatusLabel(String(raw?.status || 'processing')),
    createdAt: raw?.date_created_gmt ? `${raw.date_created_gmt}Z` : raw?.date_created || new Date().toISOString(),
    updatedAt: raw?.date_modified_gmt ? `${raw.date_modified_gmt}Z` : raw?.date_modified || undefined,
    awaitingConfirmation: String(raw?.status || '').toLowerCase() === 'pending',
    items: lineItems.map((it: any) => ({
      id: `wc-${it.variation_id || it.product_id || it.id}`,
      wcProductId: Number(it.product_id || 0) || undefined,
      wcVariationId: Number(it.variation_id || 0) || undefined,
      name: String(it.name || 'Product'),
      quantity: Math.max(1, Number(it.quantity || 1)),
      price: Number(it.price ?? (Number(it.total || 0) / Math.max(1, Number(it.quantity || 1)))),
      image: String(it.image?.src || '/images/cat-pure-herbs.png'),
      subtitle: Array.isArray(it.meta_data)
        ? it.meta_data
            .filter((m: any) => m?.display_key && m?.display_value && !String(m.key || '').startsWith('_'))
            .map((m: any) => `${m.display_key}: ${m.display_value}`)
            .join(' · ') || undefined
        : undefined,
    })),
  };
}

export async function verifySupabaseBearerUser(
  authHeader: string
): Promise<{ ok: true; email: string; userId: string } | { ok: false; status: number; error: string }> {
  const token = authHeader.replace(/^Bearer\s+/i, '').trim();
  if (!token) {
    return { ok: false, status: 401, error: 'Sign-in required.' };
  }
  const supaUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const supaKey = (
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    ''
  ).trim();

  if (!supaUrl || !supaKey) {
    return { ok: false, status: 503, error: 'Authentication verification service is not configured.' };
  }

  try {
    const resp = await fetch(`${supaUrl}/auth/v1/user`, {
      method: 'GET',
      headers: {
        apikey: supaKey,
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
    });
    if (!resp.ok) {
      return { ok: false, status: 401, error: 'Invalid or expired session.' };
    }
    const user = (await resp.json()) as { id?: string; email?: string };
    const email = String(user?.email || '').trim().toLowerCase();
    if (!email) {
      return { ok: false, status: 401, error: 'Authenticated account has no verified email.' };
    }
    return { ok: true, email, userId: String(user?.id || '') };
  } catch {
    return { ok: false, status: 502, error: 'Unable to verify authentication session.' };
  }
}

export async function wcRestFetch(
  endpoint: string,
  options: { method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'; body?: Record<string, unknown> } = {}
): Promise<{
  ok: boolean;
  status: number;
  data: any;
  headers?: Headers;
  notConfigured?: boolean;
  error?: string;
}> {
  const rawBase = (process.env.WOOCOMMERCE_URL || '').trim();
  const ck = (process.env.WOOCOMMERCE_CONSUMER_KEY || '').trim();
  const cs = (process.env.WOOCOMMERCE_CONSUMER_SECRET || '').trim();

  if (!rawBase || !ck || !cs) {
    return {
      ok: false,
      status: 503,
      data: null,
      notConfigured: true,
      error: 'WooCommerce REST API v3 credentials are not configured on the server.',
    };
  }

  const baseUrl = validateWooBaseUrl(rawBase);
  if (!baseUrl) {
    return {
      ok: false,
      status: 503,
      data: null,
      notConfigured: true,
      error: 'WOOCOMMERCE_URL must be a valid public HTTPS URL.',
    };
  }

  const basic = Buffer.from(`${ck}:${cs}`, 'utf8').toString('base64');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);

  try {
    const cleanEndpoint = endpoint.replace(/^\/+/, '');
    const resp = await fetch(`${baseUrl}/wp-json/wc/v3/${cleanEndpoint}`, {
      method: options.method || 'GET',
      headers: {
        Accept: 'application/json',
        Authorization: `Basic ${basic}`,
        'User-Agent': 'KararMatabRestProxy/1.0',
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: options.body ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });

    const contentType = (resp.headers.get('content-type') || '').toLowerCase();
    const rawText = await resp.text();

    if (!contentType.includes('application/json')) {
      const blocked = rawText.includes('/aes.js') || rawText.trimStart().startsWith('<');
      return {
        ok: false,
        status: 502,
        data: null,
        error: blocked
          ? 'WooCommerce host blocked the API request with an HTML challenge page.'
          : 'WooCommerce REST API did not return JSON.',
      };
    }

    let parsed: any = null;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      parsed = null;
    }

    if (!resp.ok) {
      return {
        ok: false,
        status: resp.status,
        data: parsed,
        error:
          (parsed && typeof parsed.message === 'string' && parsed.message.replace(/<[^>]+>/g, '').trim()) ||
          `WooCommerce API error (${resp.status}).`,
      };
    }

    return { ok: true, status: resp.status, data: parsed, headers: resp.headers };
  } catch (err) {
    const aborted = err instanceof Error && err.name === 'AbortError';
    return {
      ok: false,
      status: aborted ? 504 : 502,
      data: null,
      error: aborted ? 'WooCommerce REST API timed out.' : 'Unable to reach WooCommerce REST API.',
    };
  } finally {
    clearTimeout(timer);
  }
}

const SESSION_COOKIE_NAME = 'km_wc_session';
const SESSION_ISSUER = 'karar-matab';
const SESSION_AUDIENCE = 'wc-storefront';
const CLOCK_SKEW_SECONDS = 30;
const META_SESSION_VERSION = '_karar_session_version';
const META_REVOKED_JTIS = '_karar_revoked_jtis';
const SHARED_FALLBACK_KEY_SYM = Symbol.for('karar.wcAuth.fallbackSigningKey');

function parseCookies(cookieHeader: string): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (!key) continue;
    try {
      out[key] = decodeURIComponent(val);
    } catch {
      out[key] = val;
    }
  }
  return out;
}

function clearSessionCookie(res: ServerResponse) {
  const existing = res.getHeader('Set-Cookie');
  const cleared = `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; Secure; SameSite=None; Partitioned; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT`;
  if (!existing) res.setHeader('Set-Cookie', cleared);
  else if (Array.isArray(existing)) res.setHeader('Set-Cookie', [...existing.map(String), cleared]);
  else res.setHeader('Set-Cookie', [String(existing), cleared]);
}

function resolveWcAuthSigningKey(): { key: Buffer; kid: string } | null {
  const explicitSecret = (
    process.env.WC_AUTH_SESSION_SECRET ||
    process.env.SESSION_SECRET ||
    ''
  ).trim();
  if (explicitSecret.length >= 16) {
    const key = Buffer.from(
      crypto.hkdfSync('sha256', explicitSecret, 'karar-matab:wc-auth', 'session-signing:v1', 32)
    );
    const kid = crypto.createHash('sha256').update(key).digest('hex').slice(0, 12);
    return { key, kid };
  }

  const wcSecret = (process.env.WOOCOMMERCE_CONSUMER_SECRET || '').trim();
  const wcBase = validateWooBaseUrl(process.env.WOOCOMMERCE_URL || '') || '';
  if (wcSecret.length >= 16 && wcBase) {
    const key = Buffer.from(
      crypto.hkdfSync('sha256', wcSecret, `${wcBase}|karar-matab`, 'wc-auth-session-derived:v1', 32)
    );
    const kid = crypto.createHash('sha256').update(key).digest('hex').slice(0, 12);
    return { key, kid };
  }

  if (process.env.VERCEL || process.env.NODE_ENV === 'production') {
    return null;
  }

  const g = globalThis as Record<symbol, string | undefined>;
  if (!g[SHARED_FALLBACK_KEY_SYM]) {
    g[SHARED_FALLBACK_KEY_SYM] = crypto.randomBytes(32).toString('hex');
  }
  const key = Buffer.from(
    crypto.hkdfSync('sha256', g[SHARED_FALLBACK_KEY_SYM]!, 'karar-matab:dev', 'session-signing:v1', 32)
  );
  const kid = crypto.createHash('sha256').update(key).digest('hex').slice(0, 12);
  return { key, kid };
}

function verifyWcSessionCookieClaims(
  cookieHeader: string
):
  | {
      ok: true;
      email: string;
      customerId: number;
      sessionVersion: number;
      jti: string;
    }
  | { ok: false; hadCookie: boolean } {
  const cookies = parseCookies(cookieHeader);
  const token = cookies[SESSION_COOKIE_NAME] || '';
  if (!token) return { ok: false, hadCookie: false };

  const signing = resolveWcAuthSigningKey();
  if (!signing) return { ok: false, hadCookie: true };

  const parts = token.split('.');
  if (parts.length !== 3) return { ok: false, hadCookie: true };
  const [headerB64, payloadB64, sigB64] = parts;
  const expectedSig = crypto
    .createHmac('sha256', signing.key)
    .update(`${headerB64}.${payloadB64}`)
    .digest('base64url');
  if (!safeEqual(sigB64, expectedSig)) return { ok: false, hadCookie: true };

  try {
    const header = JSON.parse(Buffer.from(headerB64, 'base64url').toString('utf8')) as {
      alg?: string;
      typ?: string;
      kid?: string;
    };
    if (header.alg !== 'HS256' || header.typ !== 'JWT' || (header.kid && header.kid !== signing.kid)) {
      return { ok: false, hadCookie: true };
    }
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as {
      typ?: string;
      iss?: string;
      aud?: string;
      cid?: number;
      email?: string;
      sv?: number;
      iat?: number;
      exp?: number;
      jti?: string;
    };
    const nowSec = Math.floor(Date.now() / 1000);
    if (
      parsed.typ !== 'wc_customer' ||
      parsed.iss !== SESSION_ISSUER ||
      parsed.aud !== SESSION_AUDIENCE ||
      !Number.isInteger(parsed.cid) ||
      Number(parsed.cid) <= 0 ||
      typeof parsed.email !== 'string' ||
      !parsed.email.trim() ||
      typeof parsed.jti !== 'string' ||
      parsed.jti.length < 16 ||
      !Number.isFinite(parsed.iat) ||
      !Number.isFinite(parsed.exp) ||
      Number(parsed.iat) > nowSec + CLOCK_SKEW_SECONDS ||
      nowSec >= Number(parsed.exp)
    ) {
      return { ok: false, hadCookie: true };
    }
    return {
      ok: true,
      email: parsed.email.trim().toLowerCase(),
      customerId: Number(parsed.cid),
      sessionVersion: Math.max(1, Number(parsed.sv || 1)),
      jti: parsed.jti,
    };
  } catch {
    return { ok: false, hadCookie: true };
  }
}

function isWcSessionRevoked(
  rawCustomer: any,
  sessionVersion: number,
  jti: string
): boolean {
  const meta = Array.isArray(rawCustomer?.meta_data) ? rawCustomer.meta_data : [];
  const versionEntry = meta.find((m: any) => m?.key === META_SESSION_VERSION);
  const currentVersion =
    Number.isInteger(Number(versionEntry?.value)) && Number(versionEntry?.value) >= 1
      ? Number(versionEntry.value)
      : 1;
  if (sessionVersion !== currentVersion) return true;

  const revokedEntry = meta.find((m: any) => m?.key === META_REVOKED_JTIS);
  if (!revokedEntry || revokedEntry.value === undefined || revokedEntry.value === null) {
    return false;
  }
  const nowSec = Math.floor(Date.now() / 1000);
  const targetHash = crypto.createHash('sha256').update(jti, 'utf8').digest('hex').slice(0, 16);
  try {
    const parsed =
      typeof revokedEntry.value === 'string'
        ? JSON.parse(revokedEntry.value)
        : revokedEntry.value;
    if (!Array.isArray(parsed)) return false;
    return parsed.some(
      (entry: any) => entry && entry.j === targetHash && typeof entry.e === 'number' && entry.e > nowSec
    );
  } catch {
    return false;
  }
}

export default async function handler(req: ApiRequest, res: ServerResponse) {
  if ((req.method || 'GET').toUpperCase() !== 'GET') {
    res.setHeader('Allow', 'GET');
    return sendJson(res, 405, { error: 'Method not allowed. Use GET.' });
  }

  const parsed = new URL(req.url || '', 'http://localhost');
  const getParam = (key: string): string => {
    const v = parsed.searchParams.get(key);
    if (v !== null) return v.trim();
    const q = req.query?.[key];
    if (Array.isArray(q)) return String(q[0] || '').trim();
    return typeof q === 'string' ? q.trim() : '';
  };

  // Mode 1: Authenticated customer's own WooCommerce orders (accepts HttpOnly WC session cookie OR Supabase Bearer token)
  const mine = getParam('mine');
  if (mine === '1' || mine === 'true') {
    const authHeader = readHeader(req, 'authorization');
    const cookieHeader = readHeader(req, 'cookie');
    const wcCookie = verifyWcSessionCookieClaims(cookieHeader);
    let authEmail = '';
    let authCustomerId = 0;

    if (wcCookie.ok) {
      const custRes = await wcRestFetch(`customers/${wcCookie.customerId}`);
      if (!custRes.ok) {
        if (custRes.status === 404) {
          clearSessionCookie(res);
          return sendJson(res, 401, { error: 'Session expired. Please sign in again.' });
        }
        return sendJson(res, custRes.status, {
          configured: !custRes.notConfigured,
          error: custRes.error || 'Could not verify customer session.',
        });
      }
      if (!custRes.data?.id || isWcSessionRevoked(custRes.data, wcCookie.sessionVersion, wcCookie.jti)) {
        clearSessionCookie(res);
        return sendJson(res, 401, { error: 'Session has been signed out. Please sign in again.' });
      }
      authEmail = wcCookie.email;
      authCustomerId = wcCookie.customerId;
    } else if (authHeader) {
      const supaAuth = await verifySupabaseBearerUser(authHeader);
      if (!supaAuth.ok) {
        return sendJson(res, supaAuth.status, { error: supaAuth.error });
      }
      authEmail = supaAuth.email;
    } else {
      if (wcCookie.hadCookie) clearSessionCookie(res);
      return sendJson(res, 401, { error: 'Sign-in required.' });
    }

    const fetches = [
      wcRestFetch(`orders?search=${encodeURIComponent(authEmail)}&per_page=50&orderby=date&order=desc`),
    ];
    if (authCustomerId > 0) {
      fetches.push(
        wcRestFetch(`orders?customer=${authCustomerId}&per_page=50&orderby=date&order=desc`)
      );
    }

    const results = await Promise.all(fetches);
    const anyOk = results.some((r) => r.ok);
    if (!anyOk) {
      const firstErr = results[0];
      return sendJson(res, firstErr.status, {
        configured: !firstErr.notConfigured,
        code: firstErr.notConfigured ? 'WC_REST_NOT_CONFIGURED' : 'WC_ORDERS_ERROR',
        error: firstErr.error || 'Could not load WooCommerce orders.',
      });
    }

    const dedup = new Map<number, any>();
    for (const r of results) {
      if (!r.ok || !Array.isArray(r.data)) continue;
      for (const row of r.data) {
        const oid = Number(row?.id || 0);
        if (!oid) continue;
        const rowEmail = String(row?.billing?.email || '').trim().toLowerCase();
        const rowCustId = Number(row?.customer_id || 0);
        if (rowEmail === authEmail || (authCustomerId > 0 && rowCustId === authCustomerId)) {
          dedup.set(oid, row);
        }
      }
    }

    const matched = Array.from(dedup.values())
      .sort((a, b) => new Date(b?.date_created_gmt || b?.date_created || 0).getTime() - new Date(a?.date_created_gmt || a?.date_created || 0).getTime())
      .map(formatRestOrderToClient);

    return sendJson(res, 200, { ok: true, orders: matched });
  }

  // Mode 2: Single order tracking lookup (requires matching email OR order_key)
  const rawOrderId = getParam('order_id').replace(/^#/, '').replace(/^wc-/i, '').trim();
  const orderEmail = getParam('email').toLowerCase();
  const orderKey = getParam('order_key');

  if (!rawOrderId || !/^\d+$/.test(rawOrderId)) {
    return sendJson(res, 400, { error: 'Please provide a valid numeric WooCommerce order_id.' });
  }

  if (!orderEmail && !orderKey) {
    return sendJson(res, 400, {
      error: 'Please provide the billing email or order key to verify order ownership.',
    });
  }

  const orderRes = await wcRestFetch(`orders/${encodeURIComponent(rawOrderId)}`);
  if (!orderRes.ok) {
    return sendJson(res, orderRes.status, {
      configured: !orderRes.notConfigured,
      code: orderRes.notConfigured ? 'WC_REST_NOT_CONFIGURED' : 'WC_ORDER_LOOKUP_ERROR',
      error: orderRes.status === 404 ? 'Order not found in WooCommerce.' : orderRes.error,
    });
  }

  const raw = orderRes.data;
  const billingEmail = String(raw?.billing?.email || '').trim().toLowerCase();
  const rawKey = String(raw?.order_key || '').trim();

  const emailMatch = Boolean(orderEmail && billingEmail && safeEqual(orderEmail, billingEmail));
  const keyMatch = Boolean(orderKey && rawKey && safeEqual(orderKey, rawKey));

  if (!emailMatch && !keyMatch) {
    return sendJson(res, 403, { error: 'Order verification failed. Check the email used at checkout.' });
  }

  return sendJson(res, 200, { ok: true, order: formatRestOrderToClient(raw) });
}
