import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';

// Disable Vercel's automatic body parser so HMAC SHA-256 is verified against exact raw bytes.
export const config = {
  api: {
    bodyParser: false,
  },
};

const MAX_BODY_BYTES = 2 * 1024 * 1024; // 2 MB
const SUPPORTED_ORDER_TOPICS = new Set(['order.created', 'order.updated']);
const SUPPORTED_PRODUCT_TOPICS = new Set([
  'product.created',
  'product.updated',
  'product.deleted',
  'product.restored',
]);
const SUPPORTED_TOPICS = new Set([...SUPPORTED_ORDER_TOPICS, ...SUPPORTED_PRODUCT_TOPICS]);
const IN_MEMORY_SEEN_KEYS = new Map<string, number>();
const IN_MEMORY_TTL_MS = 10 * 60 * 1000;
const ECHO_WINDOW_MS = 30 * 1000;

interface ValidatedProduct {
  wcProductId: string;
  localId: string;
  name: string;
  slug: string;
  sku: string;
  status: string;
  price: number;
  regularPrice: number;
  salePrice: number | null;
  stockQuantity: number | null;
  inStock: boolean;
  category: string;
  image: string;
  gallery: string[];
  description: string;
  shortDescription: string;
  dateModified: string;
}

interface ValidatedOrder {
  wcOrderId: string;
  orderCode: string;
  status: string;
  customerName: string;
  email: string;
  phone: string;
  country: string;
  city: string;
  address: string;
  postalCode: string;
  shippingMethod: string;
  paymentMethod: string;
  subtotal: number;
  discount: number;
  tax: number;
  shippingFee: number;
  total: number;
  couponCode: string;
  items: Array<{
    id: string;
    name: string;
    quantity: number;
    price: number;
    subtotal: number;
  }>;
  createdAt: string;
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

function safeEqualBase64(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function decodeHtmlEntities(input: string): string {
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

function cleanText(value: unknown, maxLen = 250): string {
  if (typeof value !== 'string') return '';
  return decodeHtmlEntities(value.replace(/<[^>]+>/g, ' ').replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim()).slice(0, maxLen);
}

function cleanNumber(value: unknown): number {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.round(n * 100) / 100;
}

function readMetaValue(payload: Record<string, unknown>, key: string): string {
  const meta = Array.isArray(payload.meta_data) ? payload.meta_data : [];
  const entry = meta.find(
    (m: unknown) => m && typeof m === 'object' && String((m as Record<string, unknown>).key || '') === key
  ) as Record<string, unknown> | undefined;
  return entry && entry.value !== undefined && entry.value !== null ? String(entry.value).trim() : '';
}

function isEchoProductWebhook(payload: Record<string, unknown>): boolean {
  const source = readMetaValue(payload, '_karar_matab_sync_source').toLowerCase();
  if (source !== 'karar_matab') return false;
  const tsRaw = Number(readMetaValue(payload, '_karar_matab_sync_ts'));
  if (!Number.isFinite(tsRaw) || tsRaw <= 0) return false;
  return Math.abs(Date.now() - tsRaw) <= ECHO_WINDOW_MS;
}

function validateProductPayload(
  payload: Record<string, unknown>,
  topic: string
): { ok: true; product: ValidatedProduct } | { ok: false; error: string } {
  const rawId = payload.id;
  const wcProductId =
    typeof rawId === 'number' && Number.isInteger(rawId) && rawId > 0
      ? String(rawId)
      : typeof rawId === 'string' && /^\d+$/.test(rawId.trim()) && Number(rawId.trim()) > 0
      ? rawId.trim()
      : '';

  if (!wcProductId) {
    return { ok: false, error: 'Invalid or missing WooCommerce product id.' };
  }

  const name = cleanText(payload.name, 200) || (topic === 'product.deleted' ? `Product #${wcProductId}` : '');
  if (!name) {
    return { ok: false, error: 'Product name is required.' };
  }

  const imagesRaw = Array.isArray(payload.images) ? payload.images : [];
  const gallery = imagesRaw
    .map((img) => {
      if (!img || typeof img !== 'object') return '';
      const src = String((img as Record<string, unknown>).src || '').trim();
      return /^https:\/\//i.test(src) ? src : '';
    })
    .filter(Boolean)
    .slice(0, 10);

  const catsRaw = Array.isArray(payload.categories) ? payload.categories : [];
  const firstCat = (catsRaw[0] && typeof catsRaw[0] === 'object' ? catsRaw[0] : {}) as Record<string, unknown>;
  const regularPrice = cleanNumber(payload.regular_price || payload.price);
  const price = cleanNumber(payload.price || payload.regular_price);
  const saleRaw = payload.sale_price !== undefined && payload.sale_price !== '' && payload.sale_price !== null
    ? cleanNumber(payload.sale_price)
    : null;
  const stockQty = typeof payload.stock_quantity === 'number' && Number.isFinite(payload.stock_quantity)
    ? Math.max(0, Math.floor(payload.stock_quantity))
    : null;
  const localIdMeta = cleanText(readMetaValue(payload, '_karar_matab_id'), 120);

  return {
    ok: true,
    product: {
      wcProductId,
      localId: localIdMeta || `wc-${wcProductId}`,
      name,
      slug: cleanText(payload.slug, 140),
      sku: cleanText(payload.sku, 80),
      status: cleanText(payload.status, 32).toLowerCase() || (topic === 'product.deleted' ? 'trash' : 'publish'),
      price,
      regularPrice: regularPrice || price,
      salePrice: saleRaw !== null && saleRaw > 0 && saleRaw < (regularPrice || price) ? saleRaw : null,
      stockQuantity: stockQty,
      inStock: String(payload.stock_status || 'instock').toLowerCase() !== 'outofstock',
      category: cleanText(firstCat.name, 80) || 'Uncategorized',
      image: gallery[0] || '/images/cat-pure-herbs.png',
      gallery,
      description: cleanText(payload.description, 4000),
      shortDescription: cleanText(payload.short_description, 1000),
      dateModified: cleanText(payload.date_modified_gmt || payload.date_modified, 64) || new Date().toISOString(),
    },
  };
}

function mapWcStatus(slug: string): string {
  switch (slug.trim().toLowerCase()) {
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
      return 'Processing';
  }
}

async function readRawBody(req: IncomingMessage): Promise<{ ok: true; buffer: Buffer } | { ok: false; status: number; error: string }> {
  return new Promise((resolve) => {
    const chunks: Buffer[] = [];
    let total = 0;
    let settled = false;

    const done = (result: { ok: true; buffer: Buffer } | { ok: false; status: number; error: string }) => {
      if (settled) return;
      settled = true;
      resolve(result);
    };

    req.on('data', (chunk: Buffer | string) => {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      total += buf.length;
      if (total > MAX_BODY_BYTES) {
        done({ ok: false, status: 413, error: 'Webhook payload exceeds 2 MB limit.' });
        req.destroy();
        return;
      }
      chunks.push(buf);
    });

    req.on('end', () => done({ ok: true, buffer: Buffer.concat(chunks) }));
    req.on('error', () => done({ ok: false, status: 400, error: 'Could not read webhook request body.' }));
  });
}

function validateOrderPayload(payload: Record<string, unknown>): { ok: true; order: ValidatedOrder } | { ok: false; error: string } {
  const rawId = payload.id;
  const wcOrderId =
    typeof rawId === 'number' && Number.isInteger(rawId) && rawId > 0
      ? String(rawId)
      : typeof rawId === 'string' && /^\d+$/.test(rawId.trim()) && Number(rawId.trim()) > 0
      ? rawId.trim()
      : '';

  if (!wcOrderId) {
    return { ok: false, error: 'Invalid or missing WooCommerce order id.' };
  }

  const billing = (payload.billing && typeof payload.billing === 'object' ? payload.billing : {}) as Record<string, unknown>;
  const shipping = (payload.shipping && typeof payload.shipping === 'object' ? payload.shipping : {}) as Record<string, unknown>;

  const firstName = cleanText(billing.first_name || shipping.first_name, 80);
  const lastName = cleanText(billing.last_name || shipping.last_name, 80);
  const customerName = `${firstName} ${lastName}`.trim() || 'WooCommerce Customer';

  const lineItemsRaw = Array.isArray(payload.line_items) ? payload.line_items : [];
  const items = lineItemsRaw.slice(0, 100).map((entry, idx) => {
    const it = (entry && typeof entry === 'object' ? entry : {}) as Record<string, unknown>;
    const qty = Math.max(1, Math.min(1000, Math.floor(Number(it.quantity) || 1)));
    const itemTotal = cleanNumber(it.total);
    const unitPrice = cleanNumber(it.price) || (qty > 0 ? Math.round((itemTotal / qty) * 100) / 100 : 0);
    return {
      id: cleanText(String(it.product_id || it.sku || `wc-item-${idx}`), 80),
      name: cleanText(it.name, 160) || `Item ${idx + 1}`,
      quantity: qty,
      price: unitPrice,
      subtotal: itemTotal || Math.round(unitPrice * qty * 100) / 100,
    };
  });

  const shippingLines = Array.isArray(payload.shipping_lines) ? payload.shipping_lines : [];
  const firstShippingLine = (shippingLines[0] && typeof shippingLines[0] === 'object' ? shippingLines[0] : {}) as Record<string, unknown>;
  const couponLines = Array.isArray(payload.coupon_lines) ? payload.coupon_lines : [];
  const firstCoupon = (couponLines[0] && typeof couponLines[0] === 'object' ? couponLines[0] : {}) as Record<string, unknown>;

  const shippingFee = cleanNumber(payload.shipping_total);
  const discount = cleanNumber(payload.discount_total);
  const tax = cleanNumber(payload.total_tax);
  const total = cleanNumber(payload.total);
  const subtotalFromItems = items.reduce((acc, item) => acc + item.subtotal, 0);
  const subtotal = Math.round((subtotalFromItems || Math.max(0, total - shippingFee - tax + discount)) * 100) / 100;

  const addressParts = [
    cleanText(shipping.address_1 || billing.address_1, 160),
    cleanText(shipping.address_2 || billing.address_2, 160),
  ].filter(Boolean);

  const createdRaw = cleanText(payload.date_created_gmt || payload.date_created, 64);
  const createdAt = createdRaw && !Number.isNaN(Date.parse(createdRaw))
    ? new Date(createdRaw).toISOString()
    : new Date().toISOString();

  return {
    ok: true,
    order: {
      wcOrderId,
      orderCode: `WC-${wcOrderId}`,
      status: mapWcStatus(cleanText(payload.status, 40)),
      customerName,
      email: cleanText(billing.email, 160),
      phone: cleanText(billing.phone || shipping.phone, 40) || 'N/A',
      country: cleanText(shipping.country || billing.country, 60) || 'Pakistan',
      city: cleanText(shipping.city || billing.city, 80) || 'Unknown',
      address: addressParts.join(', ') || 'Not provided',
      postalCode: cleanText(shipping.postcode || billing.postcode, 24),
      shippingMethod: cleanText(firstShippingLine.method_title, 100) || 'Standard Courier',
      paymentMethod: cleanText(payload.payment_method_title || payload.payment_method, 100) || 'WooCommerce Order',
      subtotal,
      discount,
      tax,
      shippingFee,
      total,
      couponCode: cleanText(firstCoupon.code, 60),
      items,
      createdAt,
    },
  };
}

function getSupabaseServerConfig(): { url: string; serviceKey: string } | null {
  const url = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim().replace(/\/$/, '');
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!url || !serviceKey) return null;
  return { url, serviceKey };
}

function pruneMemorySeenKeys() {
  const now = Date.now();
  for (const [k, ts] of IN_MEMORY_SEEN_KEYS.entries()) {
    if (now - ts > IN_MEMORY_TTL_MS) IN_MEMORY_SEEN_KEYS.delete(k);
  }
}

async function claimEventKey(
  supa: { url: string; serviceKey: string } | null,
  event: {
    eventKey: string;
    deliveryId: string;
    topic: string;
    wcOrderId: string;
    localOrderCode: string;
    outcome: string;
    statusCode: number;
    summary: string;
  }
): Promise<'claimed' | 'duplicate'> {
  pruneMemorySeenKeys();
  if (IN_MEMORY_SEEN_KEYS.has(event.eventKey)) {
    return 'duplicate';
  }

  if (supa) {
    try {
      const insertRes = await fetch(`${supa.url}/rest/v1/woocommerce_webhook_events`, {
        method: 'POST',
        headers: {
          apikey: supa.serviceKey,
          Authorization: `Bearer ${supa.serviceKey}`,
          'Content-Type': 'application/json',
          Prefer: 'return=minimal',
        },
        body: JSON.stringify({
          event_key: event.eventKey,
          delivery_id: event.deliveryId,
          topic: event.topic,
          wc_order_id: event.wcOrderId,
          local_order_code: event.localOrderCode,
          outcome: event.outcome,
          status_code: event.statusCode,
          summary: event.summary,
        }),
      });
      if (insertRes.status === 409) {
        IN_MEMORY_SEEN_KEYS.set(event.eventKey, Date.now());
        return 'duplicate';
      }
    } catch {
      // Fall back to in-memory dedup if table/migration isn't applied yet.
    }
  }

  IN_MEMORY_SEEN_KEYS.set(event.eventKey, Date.now());
  return 'claimed';
}

async function logAuditEvent(
  supa: { url: string; serviceKey: string } | null,
  entry: {
    eventKey: string;
    deliveryId: string;
    topic: string;
    wcOrderId?: string;
    localOrderCode?: string;
    outcome: string;
    statusCode: number;
    summary: string;
  }
) {
  console.info('[wc-webhook]', JSON.stringify({
    keyPrefix: entry.eventKey.slice(0, 12),
    topic: entry.topic || 'unknown',
    wcOrderId: entry.wcOrderId || '',
    outcome: entry.outcome,
    statusCode: entry.statusCode,
    ts: new Date().toISOString(),
  }));

  if (!supa) return;
  try {
    await fetch(`${supa.url}/rest/v1/woocommerce_webhook_events`, {
      method: 'POST',
      headers: {
        apikey: supa.serviceKey,
        Authorization: `Bearer ${supa.serviceKey}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=minimal',
      },
      body: JSON.stringify({
        event_key: entry.eventKey,
        delivery_id: entry.deliveryId,
        topic: entry.topic || 'unknown',
        wc_order_id: entry.wcOrderId || '',
        local_order_code: entry.localOrderCode || '',
        outcome: entry.outcome,
        status_code: entry.statusCode,
        summary: entry.summary.slice(0, 280),
      }),
    });
  } catch {
    // Logging must never break webhook acknowledgment.
  }
}

async function upsertOrderInSupabase(
  supa: { url: string; serviceKey: string },
  order: ValidatedOrder
): Promise<{ ok: boolean; error?: string }> {
  const res = await fetch(`${supa.url}/rest/v1/orders?on_conflict=order_code`, {
    method: 'POST',
    headers: {
      apikey: supa.serviceKey,
      Authorization: `Bearer ${supa.serviceKey}`,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates,return=minimal',
    },
    body: JSON.stringify({
      order_code: order.orderCode,
      customer_name: order.customerName,
      email: order.email,
      phone: order.phone,
      country: order.country,
      city: order.city,
      address: order.address,
      postal_code: order.postalCode,
      shipping_method: order.shippingMethod,
      payment_method: order.paymentMethod,
      subtotal: order.subtotal,
      discount: order.discount,
      tax: order.tax,
      shipping_fee: order.shippingFee,
      total: order.total,
      coupon_code: order.couponCode,
      items: order.items,
      status: order.status,
      notes: `Synced via WooCommerce webhook (#${order.wcOrderId})`,
      created_at: order.createdAt,
      updated_at: new Date().toISOString(),
    }),
  });
  if (!res.ok) {
    return { ok: false, error: `Supabase upsert failed (${res.status})` };
  }
  return { ok: true };
}

async function upsertProductInSupabase(
  supa: { url: string; serviceKey: string },
  product: ValidatedProduct
): Promise<{ ok: boolean; error?: string }> {
  const res = await fetch(`${supa.url}/rest/v1/products?on_conflict=id`, {
    method: 'POST',
    headers: {
      apikey: supa.serviceKey,
      Authorization: `Bearer ${supa.serviceKey}`,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates,return=minimal',
    },
    body: JSON.stringify({
      id: product.localId,
      name: product.name,
      category: product.category,
      price: product.price,
      original_price: product.salePrice !== null ? product.regularPrice : null,
      image: product.image,
      gallery: product.gallery,
      description: product.description || product.shortDescription,
      stock: product.stockQuantity ?? (product.inStock ? 25 : 0),
      sku: product.sku || null,
      updated_at: new Date().toISOString(),
    }),
  });
  if (!res.ok) {
    // Do not fail webhook ack if optional Supabase products schema differs
    return { ok: false, error: `Supabase product upsert returned ${res.status}` };
  }
  return { ok: true };
}

async function deleteProductInSupabase(
  supa: { url: string; serviceKey: string },
  product: ValidatedProduct
): Promise<{ ok: boolean; error?: string }> {
  const res = await fetch(
    `${supa.url}/rest/v1/products?id=eq.${encodeURIComponent(product.localId)}`,
    {
      method: 'DELETE',
      headers: {
        apikey: supa.serviceKey,
        Authorization: `Bearer ${supa.serviceKey}`,
      },
    }
  );
  if (!res.ok && res.status !== 404) {
    return { ok: false, error: `Supabase product delete returned ${res.status}` };
  }
  return { ok: true };
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return sendJson(res, 405, { error: 'Method not allowed. Use POST.' });
  }

  const webhookSecret = (process.env.WOOCOMMERCE_WEBHOOK_SECRET || '').trim();
  if (!webhookSecret) {
    return sendJson(res, 503, { error: 'Webhook receiver is not configured.' });
  }

  const bodyResult = await readRawBody(req);
  if (!bodyResult.ok) {
    return sendJson(res, bodyResult.status, { error: bodyResult.error });
  }
  const rawBody = bodyResult.buffer;

  const supa = getSupabaseServerConfig();
  const topic = readHeader(req, 'x-wc-webhook-topic').toLowerCase();
  const deliveryId = readHeader(req, 'x-wc-webhook-delivery-id');
  const signature = readHeader(req, 'x-wc-webhook-signature');
  const eventKey = deliveryId
    ? `wc:${topic || 'unknown'}:${deliveryId}`
    : `wc-hash:${crypto.createHash('sha256').update(topic || '').update(':').update(rawBody).digest('hex')}`;

  if (!signature || rawBody.length === 0) {
    await logAuditEvent(supa, {
      eventKey: `invalid:${crypto.randomUUID()}`,
      deliveryId,
      topic,
      outcome: 'invalid_signature',
      statusCode: 401,
      summary: 'Rejected webhook with missing signature or empty body.',
    });
    return sendJson(res, 401, { error: 'Missing webhook signature or payload.' });
  }

  const expectedSignature = crypto
    .createHmac('sha256', webhookSecret)
    .update(rawBody)
    .digest('base64');

  if (!safeEqualBase64(signature, expectedSignature)) {
    await logAuditEvent(supa, {
      eventKey: `invalid:${crypto.randomUUID()}`,
      deliveryId,
      topic,
      outcome: 'invalid_signature',
      statusCode: 401,
      summary: 'Rejected webhook with invalid HMAC SHA-256 signature.',
    });
    return sendJson(res, 401, { error: 'Invalid webhook signature.' });
  }

  // Handle WooCommerce save-time verification ping (application/x-www-form-urlencoded: webhook_id=123)
  const rawText = rawBody.toString('utf8');
  const contentType = readHeader(req, 'content-type').toLowerCase();
  if (contentType.includes('application/x-www-form-urlencoded') && /^webhook_id=\d+(&.*)?$/.test(rawText.trim())) {
    await logAuditEvent(supa, {
      eventKey: `ping:${deliveryId || crypto.randomUUID()}`,
      deliveryId,
      topic: topic || 'ping',
      outcome: 'ping',
      statusCode: 200,
      summary: 'Verified WooCommerce webhook ping delivery.',
    });
    return sendJson(res, 200, { ok: true, ping: true });
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    await logAuditEvent(supa, {
      eventKey: `badjson:${crypto.randomUUID()}`,
      deliveryId,
      topic,
      outcome: 'invalid_payload',
      statusCode: 400,
      summary: 'Rejected webhook with malformed JSON payload.',
    });
    return sendJson(res, 400, { error: 'Invalid JSON payload.' });
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return sendJson(res, 422, { error: 'Webhook payload must be a JSON object.' });
  }

  if (!SUPPORTED_TOPICS.has(topic)) {
    await logAuditEvent(supa, {
      eventKey,
      deliveryId,
      topic: topic || 'unknown',
      outcome: 'ignored',
      statusCode: 200,
      summary: `Ignored unsupported webhook topic: ${topic || 'none'}`,
    });
    return sendJson(res, 200, { ok: true, ignored: true, topic: topic || 'unknown' });
  }

  // Handle WooCommerce product sync topics (product.created, product.updated, product.deleted, product.restored)
  if (SUPPORTED_PRODUCT_TOPICS.has(topic)) {
    const payloadObj = parsed as Record<string, unknown>;
    if (topic !== 'product.deleted' && isEchoProductWebhook(payloadObj)) {
      const wcId = String(payloadObj.id || '');
      await logAuditEvent(supa, {
        eventKey: `echo:${eventKey}`,
        deliveryId,
        topic,
        wcOrderId: wcId,
        outcome: 'echo_skipped',
        statusCode: 200,
        summary: `Skipped echo ${topic} for WC product #${wcId} originating from Karar Matab.`,
      });
      return sendJson(res, 200, {
        ok: true,
        topic,
        action: 'echo_skipped',
        echoSkipped: true,
        productId: wcId ? `wc-${wcId}` : '',
      });
    }

    const pValidation = validateProductPayload(payloadObj, topic);
    if (!pValidation.ok) {
      await logAuditEvent(supa, {
        eventKey: `invalid:${crypto.randomUUID()}`,
        deliveryId,
        topic,
        outcome: 'invalid_payload',
        statusCode: 422,
        summary: `Invalid ${topic} payload: ${pValidation.error}`,
      });
      return sendJson(res, 422, { error: pValidation.error });
    }

    const product = pValidation.product;
    const isDelete = topic === 'product.deleted' || product.status === 'trash';
    const action = isDelete ? 'deleted' : topic === 'product.restored' ? 'restored' : 'upserted';

    const pClaim = await claimEventKey(supa, {
      eventKey,
      deliveryId,
      topic,
      wcOrderId: product.wcProductId,
      localOrderCode: product.localId,
      outcome: 'processed',
      statusCode: 200,
      summary: `Webhook ${topic} #${product.wcProductId} (${product.name}) -> ${action}`,
    });

    if (pClaim === 'duplicate') {
      return sendJson(res, 200, {
        ok: true,
        duplicate: true,
        topic,
        action: 'duplicate',
        productId: product.localId,
      });
    }

    let persisted = false;
    if (supa) {
      const dbRes = isDelete
        ? await deleteProductInSupabase(supa, product)
        : await upsertProductInSupabase(supa, product);
      persisted = dbRes.ok;
    }

    return sendJson(res, 200, {
      ok: true,
      topic,
      action,
      productId: product.localId,
      wcProductId: Number(product.wcProductId),
      persisted,
    });
  }

  const validation = validateOrderPayload(parsed as Record<string, unknown>);
  if (!validation.ok) {
    await logAuditEvent(supa, {
      eventKey: `invalid:${crypto.randomUUID()}`,
      deliveryId,
      topic,
      outcome: 'invalid_payload',
      statusCode: 422,
      summary: `Invalid ${topic} payload: ${validation.error}`,
    });
    return sendJson(res, 422, { error: validation.error });
  }

  const order = validation.order;

  // Claim unique event key BEFORE applying mutation to guarantee idempotency.
  const claim = await claimEventKey(supa, {
    eventKey,
    deliveryId,
    topic,
    wcOrderId: order.wcOrderId,
    localOrderCode: order.orderCode,
    outcome: 'processed',
    statusCode: 200,
    summary: `Webhook ${topic} #${order.wcOrderId} -> ${order.status}`,
  });

  if (claim === 'duplicate') {
    console.info('[wc-webhook]', JSON.stringify({
      keyPrefix: eventKey.slice(0, 12),
      topic,
      wcOrderId: order.wcOrderId,
      outcome: 'duplicate',
      statusCode: 200,
      ts: new Date().toISOString(),
    }));
    return sendJson(res, 200, { ok: true, duplicate: true, topic, orderId: order.orderCode });
  }

  try {
    if (supa) {
      const saved = await upsertOrderInSupabase(supa, order);
      if (!saved.ok) {
        IN_MEMORY_SEEN_KEYS.delete(eventKey);
        try {
          await fetch(
            `${supa.url}/rest/v1/woocommerce_webhook_events?event_key=eq.${encodeURIComponent(eventKey)}`,
            {
              method: 'DELETE',
              headers: {
                apikey: supa.serviceKey,
                Authorization: `Bearer ${supa.serviceKey}`,
              },
            }
          );
        } catch {
          // ignore cleanup failure
        }
        await logAuditEvent(supa, {
          eventKey: `error:${crypto.randomUUID()}`,
          deliveryId,
          topic,
          wcOrderId: order.wcOrderId,
          localOrderCode: order.orderCode,
          outcome: 'error',
          statusCode: 500,
          summary: saved.error || 'Order persistence failed.',
        });
        return sendJson(res, 500, { error: 'Failed to process order update.' });
      }
    }

    return sendJson(res, 200, {
      ok: true,
      topic,
      orderId: order.orderCode,
      status: order.status,
      persisted: Boolean(supa),
    });
  } catch {
    IN_MEMORY_SEEN_KEYS.delete(eventKey);
    if (supa) {
      try {
        await fetch(
          `${supa.url}/rest/v1/woocommerce_webhook_events?event_key=eq.${encodeURIComponent(eventKey)}`,
          {
            method: 'DELETE',
            headers: {
              apikey: supa.serviceKey,
              Authorization: `Bearer ${supa.serviceKey}`,
            },
          }
        );
      } catch {
        // ignore cleanup failure
      }
    }
    await logAuditEvent(supa, {
      eventKey: `error:${crypto.randomUUID()}`,
      deliveryId,
      topic,
      wcOrderId: order.wcOrderId,
      localOrderCode: order.orderCode,
      outcome: 'error',
      statusCode: 500,
      summary: `Unexpected error processing ${topic} #${order.wcOrderId}.`,
    });
    return sendJson(res, 500, { error: 'Internal webhook processing error.' });
  }
}
