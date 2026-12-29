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

  // Mode 1: Authenticated customer's own WooCommerce orders
  const mine = getParam('mine');
  if (mine === '1' || mine === 'true') {
    const auth = await verifySupabaseBearerUser(readHeader(req, 'authorization'));
    if (!auth.ok) {
      return sendJson(res, auth.status, { error: auth.error });
    }

    const searchRes = await wcRestFetch(
      `orders?search=${encodeURIComponent(auth.email)}&per_page=50&orderby=date&order=desc`
    );
    if (!searchRes.ok) {
      return sendJson(res, searchRes.status, {
        configured: !searchRes.notConfigured,
        code: searchRes.notConfigured ? 'WC_REST_NOT_CONFIGURED' : 'WC_ORDERS_ERROR',
        error: searchRes.error || 'Could not load WooCommerce orders.',
      });
    }

    const rows = Array.isArray(searchRes.data) ? searchRes.data : [];
    const matched = rows
      .filter((o: any) => String(o?.billing?.email || '').trim().toLowerCase() === auth.email)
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
