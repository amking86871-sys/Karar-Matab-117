import type { IncomingMessage, ServerResponse } from 'node:http';

export const config = {
  api: {
    bodyParser: false,
  },
};

type ApiRequest = IncomingMessage & {
  query?: Record<string, unknown>;
  body?: unknown;
};

const MAX_BODY_BYTES = 256 * 1024;
const UPSTREAM_TIMEOUT_MS = 15_000;
const DEFAULT_ADMIN_EMAIL = 'mushahidrafiqe744@gmail.com';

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

function formatRestOrderToClient(raw: any) {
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

async function verifySupabaseBearerUser(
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

async function wcRestFetch(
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

const ALLOWED_WC_STATUSES = new Set([
  'pending',
  'processing',
  'on-hold',
  'completed',
  'cancelled',
  'refunded',
  'failed',
]);

function mapUiStatusToWcSlug(status: string): string {
  const s = String(status || '').trim().toLowerCase();
  if (ALLOWED_WC_STATUSES.has(s)) return s;
  if (s === 'pending payment') return 'pending';
  if (s === 'on hold') return 'on-hold';
  if (s === 'confirmed' || s === 'preparing herbal pack' || s === 'dispatched') return 'processing';
  if (s === 'delivered') return 'completed';
  return 'processing';
}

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

function readBodyJson(req: ApiRequest): Promise<{ ok: true; data: Record<string, unknown> } | { ok: false; status: number; error: string }> {
  if (req.body !== undefined) {
    if (typeof req.body === 'object' && req.body !== null && !Buffer.isBuffer(req.body)) {
      return Promise.resolve({ ok: true, data: req.body as Record<string, unknown> });
    }
    const text = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : String(req.body || '');
    if (!text.trim()) return Promise.resolve({ ok: true, data: {} });
    try {
      return Promise.resolve({ ok: true, data: JSON.parse(text) });
    } catch {
      return Promise.resolve({ ok: false, status: 400, error: 'Invalid JSON request body.' });
    }
  }

  return new Promise((resolve) => {
    const chunks: Buffer[] = [];
    let total = 0;
    let settled = false;
    const finish = (r: { ok: true; data: Record<string, unknown> } | { ok: false; status: number; error: string }) => {
      if (settled) return;
      settled = true;
      resolve(r);
    };
    req.on('data', (chunk: Buffer | string) => {
      const b = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      total += b.length;
      if (total > MAX_BODY_BYTES) {
        finish({ ok: false, status: 413, error: 'Payload exceeds 256 KB limit.' });
        req.destroy();
        return;
      }
      chunks.push(b);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) return finish({ ok: true, data: {} });
      try {
        finish({ ok: true, data: JSON.parse(raw) });
      } catch {
        finish({ ok: false, status: 400, error: 'Invalid JSON request body.' });
      }
    });
    req.on('error', () => finish({ ok: false, status: 400, error: 'Failed to read request body.' }));
  });
}

function extractSubPath(req: ApiRequest): { path: string; searchParams: URLSearchParams } {
  const parsed = new URL(req.url || '', 'http://localhost');
  let pathname = parsed.pathname;
  if (
    pathname === '' ||
    pathname === '/' ||
    pathname === '/api/wc-admin' ||
    pathname === '/api/wc-admin/'
  ) {
    const fromUrl = parsed.searchParams
      .getAll('path')
      .map((s) => s.trim())
      .filter(Boolean);
    if (fromUrl.length > 0) {
      pathname = fromUrl.join('/');
    } else {
      const q = req.query?.path;
      if (Array.isArray(q)) pathname = q.map((s) => String(s || '').trim()).filter(Boolean).join('/');
      else if (typeof q === 'string') pathname = q.trim();
      else pathname = '';
    }
  } else if (pathname.startsWith('/api/wc-admin/')) {
    pathname = pathname.slice('/api/wc-admin/'.length);
  }
  return {
    path: pathname.replace(/^\/+|\/+$/g, ''),
    searchParams: parsed.searchParams,
  };
}

function decodeWcEntities(input: string): string {
  return String(input || '')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#0?39;|&apos;|&#8217;|&#x2019;/gi, "'")
    .replace(/&#8216;|&#x2018;/gi, "'")
    .replace(/&#8220;|&#8221;/gi, '"')
    .replace(/&#8211;|&#8212;/gi, '-')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&#(\d+);/g, (_m, n) => {
      const code = Number(n);
      return Number.isFinite(code) && code > 0 && code < 0x10ffff ? String.fromCodePoint(code) : '';
    });
}

function stripAndDecodeWcText(input: unknown): string {
  return decodeWcEntities(String(input || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
}

function sanitizeHttpsImageUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return null;
    if (parsed.username || parsed.password) return null;
    if (isBlockedPrivateHost(parsed.hostname)) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

function slugifyProductName(raw: string): string {
  return String(raw || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
}

function formatAdminProduct(raw: any) {
  const images = Array.isArray(raw?.images) ? raw.images.map((i: any) => i?.src).filter(Boolean) : [];
  const cats = Array.isArray(raw?.categories)
    ? raw.categories.map((c: any) => stripAndDecodeWcText(c?.name)).filter(Boolean)
    : [];
  const metaData = Array.isArray(raw?.meta_data) ? raw.meta_data : [];
  const localIdMeta = metaData.find((m: any) => String(m?.key || '') === '_karar_matab_id');
  return {
    id: `wc-${raw.id}`,
    localId: localIdMeta?.value ? String(localIdMeta.value) : undefined,
    wcProductId: Number(raw.id),
    name: stripAndDecodeWcText(raw.name),
    slug: String(raw.slug || ''),
    sku: String(raw.sku || ''),
    type: String(raw.type || 'simple'),
    status: String(raw.status || 'publish'),
    price: Number(raw.price || raw.regular_price || 0),
    regularPrice: Number(raw.regular_price || raw.price || 0),
    salePrice: raw.sale_price ? Number(raw.sale_price) : undefined,
    onSale: Boolean(raw.on_sale),
    stockStatus: String(raw.stock_status || 'instock'),
    manageStock: Boolean(raw.manage_stock),
    stockQuantity: typeof raw.stock_quantity === 'number' ? raw.stock_quantity : null,
    category: cats[0] || 'Uncategorized',
    categories: cats,
    image: images[0] || '/images/cat-pure-herbs.png',
    gallery: images,
    shortDescription: stripAndDecodeWcText(raw.short_description),
    description: stripAndDecodeWcText(raw.description),
    dateModified: raw.date_modified || null,
  };
}

function createHandler(externalAdminCheck?: (req: IncomingMessage) => boolean) {
  return async function handler(req: ApiRequest, res: ServerResponse) {
    const method = (req.method || 'GET').toUpperCase();
    if (!['GET', 'POST', 'PATCH', 'PUT', 'DELETE'].includes(method)) {
      res.setHeader('Allow', 'GET, POST, PATCH, PUT, DELETE');
      return sendJson(res, 405, { error: 'Method not allowed.' });
    }

    // Verify admin identity strictly on the server
    const allowedAdminEmail = (process.env.ADMIN_EMAIL || DEFAULT_ADMIN_EMAIL).trim().toLowerCase();
    let isAuthorized = Boolean(externalAdminCheck && externalAdminCheck(req));
    if (!isAuthorized) {
      const auth = await verifySupabaseBearerUser(readHeader(req, 'authorization'));
      if (!auth.ok) {
        return sendJson(res, auth.status, { error: auth.error });
      }
      if (auth.email !== allowedAdminEmail) {
        return sendJson(res, 403, { error: 'Admin access required for WooCommerce management.' });
      }
      isAuthorized = true;
    }

    const { path: subPath, searchParams } = extractSubPath(req);
    const rawBase = (process.env.WOOCOMMERCE_URL || '').trim();
    const baseUrl = rawBase ? validateWooBaseUrl(rawBase) : null;
    const hasRestKeys = Boolean(
      baseUrl &&
        (process.env.WOOCOMMERCE_CONSUMER_KEY || '').trim() &&
        (process.env.WOOCOMMERCE_CONSUMER_SECRET || '').trim()
    );

    if (subPath === 'status' && method === 'GET') {
      if (!hasRestKeys) {
        return sendJson(res, 200, {
          configured: Boolean(baseUrl),
          restConfigured: false,
          storeHost: baseUrl ? new URL(baseUrl).host : '',
          currency: 'PKR',
          error: !baseUrl
            ? 'WOOCOMMERCE_URL is not configured.'
            : 'Add WOOCOMMERCE_CONSUMER_KEY and WOOCOMMERCE_CONSUMER_SECRET to enable full admin product & order management.',
        });
      }

      const [settingsRes, gatewaysRes] = await Promise.all([
        wcRestFetch('settings/general/woocommerce_currency'),
        wcRestFetch('payment_gateways'),
      ]);

      const enabledGateways = Array.isArray(gatewaysRes.data)
        ? gatewaysRes.data
            .filter((g: any) => Boolean(g?.enabled))
            .map((g: any) => ({
              id: String(g.id),
              title: String(g.title || g.id),
              description: String(g.description || '').replace(/<[^>]+>/g, '').trim(),
            }))
        : [];

      return sendJson(res, 200, {
        configured: true,
        restConfigured: true,
        storeHost: new URL(baseUrl!).host,
        currency: String(settingsRes.data?.value || 'PKR'),
        enabledGateways,
      });
    }

    if (subPath === 'orders' && method === 'GET') {
      const page = Math.max(1, Number(searchParams.get('page') || 1) || 1);
      const perPage = Math.max(1, Math.min(100, Number(searchParams.get('per_page') || 50) || 50));
      const status = (searchParams.get('status') || '').trim().toLowerCase();
      const search = (searchParams.get('search') || '').trim();
      const qs = new URLSearchParams({
        page: String(page),
        per_page: String(perPage),
        orderby: 'date',
        order: 'desc',
      });
      if (status && status !== 'all' && ALLOWED_WC_STATUSES.has(status)) qs.set('status', status);
      if (search) qs.set('search', search);

      const ordRes = await wcRestFetch(`orders?${qs.toString()}`);
      if (!ordRes.ok) {
        return sendJson(res, ordRes.status, {
          restConfigured: !ordRes.notConfigured,
          error: ordRes.error || 'Could not load WooCommerce orders.',
        });
      }
      const rows = Array.isArray(ordRes.data) ? ordRes.data : [];
      return sendJson(res, 200, {
        ok: true,
        orders: rows.map(formatRestOrderToClient),
        total: Number(ordRes.headers?.get('x-wc-total') || rows.length),
        totalPages: Number(ordRes.headers?.get('x-wc-totalpages') || 1),
      });
    }

    const orderMatch = subPath.match(/^orders\/(\d+)$/);
    if (orderMatch && (method === 'PATCH' || method === 'PUT')) {
      const id = orderMatch[1];
      const bodyRes = await readBodyJson(req);
      if (!bodyRes.ok) return sendJson(res, bodyRes.status, { error: bodyRes.error });

      const payload: Record<string, unknown> = {};
      if (typeof bodyRes.data.status === 'string') {
        payload.status = mapUiStatusToWcSlug(bodyRes.data.status);
      }
      if (typeof bodyRes.data.customer_note === 'string') {
        payload.customer_note = bodyRes.data.customer_note.trim().slice(0, 1000);
      }
      if (Object.keys(payload).length === 0) {
        return sendJson(res, 400, { error: 'No updatable order fields provided.' });
      }

      const updRes = await wcRestFetch(`orders/${id}`, { method: 'PUT', body: payload });
      if (!updRes.ok) {
        return sendJson(res, updRes.status, { error: updRes.error || 'Failed to update WooCommerce order.' });
      }
      return sendJson(res, 200, { ok: true, order: formatRestOrderToClient(updRes.data) });
    }

    const orderNotesMatch = subPath.match(/^orders\/(\d+)\/notes$/);
    if (orderNotesMatch && method === 'GET') {
      const id = orderNotesMatch[1];
      const notesRes = await wcRestFetch(`orders/${id}/notes`);
      if (!notesRes.ok) {
        return sendJson(res, notesRes.status, { error: notesRes.error || 'Failed to load order notes.' });
      }
      const notes = Array.isArray(notesRes.data)
        ? notesRes.data.map((n: any) => ({
            id: String(n.id),
            orderId: id,
            note: String(n.note || ''),
            isCustomerNote: Boolean(n.customer_note),
            authorName: String(n.author || 'WooCommerce'),
            createdAt: n.date_created_gmt ? `${n.date_created_gmt}Z` : n.date_created || '',
          }))
        : [];
      return sendJson(res, 200, { ok: true, notes });
    }

    if (orderNotesMatch && method === 'POST') {
      const id = orderNotesMatch[1];
      const bodyRes = await readBodyJson(req);
      if (!bodyRes.ok) return sendJson(res, bodyRes.status, { error: bodyRes.error });
      const note = String(bodyRes.data.note || '').trim();
      if (!note) return sendJson(res, 400, { error: 'Order note cannot be empty.' });

      const addRes = await wcRestFetch(`orders/${id}/notes`, {
        method: 'POST',
        body: {
          note: note.slice(0, 1000),
          customer_note: Boolean(bodyRes.data.isCustomerNote),
        },
      });
      if (!addRes.ok) {
        return sendJson(res, addRes.status, { error: addRes.error || 'Failed to add WooCommerce order note.' });
      }
      return sendJson(res, 201, { ok: true, note: addRes.data });
    }

    if (subPath === 'products' && method === 'GET') {
      const page = Math.max(1, Number(searchParams.get('page') || 1) || 1);
      const perPage = Math.max(1, Math.min(100, Number(searchParams.get('per_page') || 100) || 100));
      const search = (searchParams.get('search') || '').trim();
      const qs = new URLSearchParams({
        page: String(page),
        per_page: String(perPage),
      });
      if (search) qs.set('search', search);

      const prodRes = await wcRestFetch(`products?${qs.toString()}`);
      if (!prodRes.ok) {
        return sendJson(res, prodRes.status, {
          restConfigured: !prodRes.notConfigured,
          error: prodRes.error || 'Could not load WooCommerce products.',
        });
      }
      const rows = Array.isArray(prodRes.data) ? prodRes.data : [];
      return sendJson(res, 200, {
        ok: true,
        products: rows.map(formatAdminProduct),
        total: Number(prodRes.headers?.get('x-wc-total') || rows.length),
        totalPages: Number(prodRes.headers?.get('x-wc-totalpages') || 1),
      });
    }

    if (subPath === 'products' && method === 'POST') {
      const bodyRes = await readBodyJson(req);
      if (!bodyRes.ok) return sendJson(res, bodyRes.status, { error: bodyRes.error });

      const d = bodyRes.data;
      const name = typeof d.name === 'string' ? d.name.trim().slice(0, 200) : '';
      if (!name) {
        return sendJson(res, 400, { error: 'Product name is required.' });
      }
      const sku = typeof d.sku === 'string' ? d.sku.trim().slice(0, 80) : '';
      const slug = typeof d.slug === 'string' && d.slug.trim() ? slugifyProductName(d.slug) : slugifyProductName(name);
      const localId = typeof d.local_id === 'string' ? d.local_id.trim().slice(0, 120) : (typeof d.id === 'string' ? d.id.trim().slice(0, 120) : '');

      // Duplicate guard: look up existing WooCommerce product by SKU or slug before creating
      if (sku) {
        const bySku = await wcRestFetch(`products?sku=${encodeURIComponent(sku)}&per_page=1`);
        if (bySku.notConfigured) {
          return sendJson(res, 503, { restConfigured: false, notConfigured: true, error: bySku.error });
        }
        if (bySku.ok && Array.isArray(bySku.data) && bySku.data.length > 0) {
          const existing = bySku.data[0];
          const updPayload: Record<string, unknown> = {
            name,
            meta_data: [
              ...(localId ? [{ key: '_karar_matab_id', value: localId }] : []),
              { key: '_karar_matab_sync_source', value: 'karar_matab' },
              { key: '_karar_matab_sync_ts', value: String(Date.now()) },
            ],
          };
          if (d.regular_price !== undefined) updPayload.regular_price = String(d.regular_price);
          if (d.sale_price !== undefined) updPayload.sale_price = d.sale_price === null ? '' : String(d.sale_price);
          if (typeof d.description === 'string') updPayload.description = d.description;
          if (typeof d.short_description === 'string') updPayload.short_description = d.short_description;
          const updRes = await wcRestFetch(`products/${existing.id}`, { method: 'PUT', body: updPayload });
          return sendJson(res, 200, {
            ok: true,
            deduplicated: true,
            product: formatAdminProduct(updRes.ok ? updRes.data : existing),
          });
        }
      }
      if (slug) {
        const bySlug = await wcRestFetch(`products?slug=${encodeURIComponent(slug)}&per_page=1`);
        if (bySlug.notConfigured) {
          return sendJson(res, 503, { restConfigured: false, notConfigured: true, error: bySlug.error });
        }
        if (bySlug.ok && Array.isArray(bySlug.data) && bySlug.data.length > 0) {
          const existing = bySlug.data[0];
          return sendJson(res, 200, {
            ok: true,
            deduplicated: true,
            product: formatAdminProduct(existing),
          });
        }
      }

      const regularNum = Number(d.regular_price ?? d.price ?? 0);
      const saleRaw = d.sale_price !== undefined && d.sale_price !== null && String(d.sale_price).trim() !== ''
        ? Number(d.sale_price)
        : undefined;

      const metaData: Array<{ key: string; value: string }> = [
        { key: '_karar_matab_sync_source', value: 'karar_matab' },
        { key: '_karar_matab_sync_ts', value: String(Date.now()) },
      ];
      if (localId) metaData.unshift({ key: '_karar_matab_id', value: localId });

      const payload: Record<string, unknown> = {
        name,
        type: 'simple',
        status: d.status === 'draft' || d.status === 'private' ? d.status : 'publish',
        regular_price: Number.isFinite(regularNum) && regularNum >= 0 ? String(regularNum) : '0',
        meta_data: metaData,
      };
      if (sku) payload.sku = sku;
      if (slug) payload.slug = slug;
      if (saleRaw !== undefined && Number.isFinite(saleRaw) && saleRaw >= 0 && saleRaw < regularNum) {
        payload.sale_price = String(saleRaw);
      }
      if (typeof d.description === 'string') payload.description = d.description.slice(0, 10000);
      if (typeof d.short_description === 'string') payload.short_description = d.short_description.slice(0, 2000);
      if (d.stock_status === 'instock' || d.stock_status === 'outofstock' || d.stock_status === 'onbackorder') {
        payload.stock_status = d.stock_status;
      }
      if (typeof d.stock_quantity === 'number' && Number.isFinite(d.stock_quantity)) {
        payload.manage_stock = true;
        payload.stock_quantity = Math.max(0, Math.floor(d.stock_quantity));
      } else if (typeof d.manage_stock === 'boolean') {
        payload.manage_stock = d.manage_stock;
      }

      const rawImages = Array.isArray(d.images)
        ? d.images
        : typeof d.image === 'string' && d.image
        ? [d.image]
        : [];
      const safeImages = rawImages
        .map((img: any) => sanitizeHttpsImageUrl(typeof img === 'string' ? img : img?.src))
        .filter((u): u is string => Boolean(u))
        .slice(0, 8)
        .map((src) => ({ src }));
      if (safeImages.length > 0) {
        payload.images = safeImages;
      }

      const createRes = await wcRestFetch('products', { method: 'POST', body: payload });
      if (!createRes.ok) {
        return sendJson(res, createRes.status, {
          restConfigured: !createRes.notConfigured,
          notConfigured: Boolean(createRes.notConfigured),
          error: createRes.error || 'Failed to create WooCommerce product.',
        });
      }
      return sendJson(res, 201, { ok: true, product: formatAdminProduct(createRes.data) });
    }

    if (subPath === 'sync/products' && method === 'POST') {
      const allRows: any[] = [];
      let total = 0;
      let totalPages = 1;
      for (let page = 1; page <= Math.min(totalPages, 20); page++) {
        const resPage = await wcRestFetch(`products?page=${page}&per_page=100`);
        if (!resPage.ok) {
          return sendJson(res, resPage.status, {
            restConfigured: !resPage.notConfigured,
            notConfigured: Boolean(resPage.notConfigured),
            error: resPage.error || 'Failed to sync WooCommerce products.',
          });
        }
        const rows = Array.isArray(resPage.data) ? resPage.data : [];
        allRows.push(...rows);
        if (page === 1) {
          total = Number(resPage.headers?.get('x-wc-total') || rows.length);
          totalPages = Math.max(1, Number(resPage.headers?.get('x-wc-totalpages') || 1));
        }
        if (rows.length < 100) break;
      }
      const syncedAt = new Date().toISOString();
      return sendJson(res, 200, {
        ok: true,
        products: allRows.map(formatAdminProduct),
        total: total || allRows.length,
        totalPages,
        syncedAt,
        message: `Synced ${allRows.length} product(s) from WooCommerce.`,
      });
    }

    const productMatch = subPath.match(/^products\/(\d+)$/);
    if (productMatch && (method === 'PATCH' || method === 'PUT')) {
      const id = productMatch[1];
      const bodyRes = await readBodyJson(req);
      if (!bodyRes.ok) return sendJson(res, bodyRes.status, { error: bodyRes.error });

      const d = bodyRes.data;
      const payload: Record<string, unknown> = {
        meta_data: [
          { key: '_karar_matab_sync_source', value: 'karar_matab' },
          { key: '_karar_matab_sync_ts', value: String(Date.now()) },
        ],
      };
      if (typeof d.name === 'string' && d.name.trim()) payload.name = d.name.trim();
      if (typeof d.sku === 'string') payload.sku = d.sku.trim();
      if (d.status === 'publish' || d.status === 'draft' || d.status === 'private' || d.status === 'pending') {
        payload.status = d.status;
      }
      if (d.regular_price !== undefined) payload.regular_price = String(d.regular_price);
      if (d.sale_price !== undefined) payload.sale_price = d.sale_price === null ? '' : String(d.sale_price);
      if (d.stock_status === 'instock' || d.stock_status === 'outofstock' || d.stock_status === 'onbackorder') {
        payload.stock_status = d.stock_status;
      }
      if (typeof d.manage_stock === 'boolean') payload.manage_stock = d.manage_stock;
      if (typeof d.stock_quantity === 'number' && Number.isFinite(d.stock_quantity)) {
        payload.manage_stock = true;
        payload.stock_quantity = Math.max(0, Math.floor(d.stock_quantity));
      }
      if (typeof d.description === 'string') payload.description = d.description;
      if (typeof d.short_description === 'string') payload.short_description = d.short_description;
      if (Array.isArray(d.images)) {
        const safeImages = d.images
          .map((img: any) => sanitizeHttpsImageUrl(typeof img === 'string' ? img : img?.src))
          .filter((u): u is string => Boolean(u))
          .slice(0, 8)
          .map((src) => ({ src }));
        if (safeImages.length > 0) payload.images = safeImages;
      }

      const updRes = await wcRestFetch(`products/${id}`, { method: 'PUT', body: payload });
      if (!updRes.ok) {
        return sendJson(res, updRes.status, {
          restConfigured: !updRes.notConfigured,
          error: updRes.error || 'Failed to update WooCommerce product.',
        });
      }
      return sendJson(res, 200, { ok: true, product: formatAdminProduct(updRes.data) });
    }

    if (productMatch && method === 'DELETE') {
      const id = productMatch[1];
      const delRes = await wcRestFetch(`products/${id}?force=false`, { method: 'DELETE' });
      if (delRes.status === 404) {
        return sendJson(res, 200, { ok: true, alreadyDeleted: true });
      }
      if (!delRes.ok) {
        return sendJson(res, delRes.status, {
          restConfigured: !delRes.notConfigured,
          error: delRes.error || 'Failed to trash WooCommerce product.',
        });
      }
      return sendJson(res, 200, { ok: true });
    }

    return sendJson(res, 404, { error: 'Requested WooCommerce admin endpoint is not supported.' });
  };
}

export { createHandler as createWcAdminHandler };
export default createHandler();
