import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import type { Express, NextFunction, Request, Response } from 'express';
import type { Product } from './src/data/products.ts';

export const WC_STATUS_LIST = [
  'Pending payment',
  'Processing',
  'On hold',
  'Completed',
  'Cancelled',
  'Refunded',
  'Failed',
  'Confirmed',
  'Preparing Herbal Pack',
  'Dispatched',
  'Delivered',
] as const;

export interface WooShippingTaxConfig {
  currency: string;
  currencySymbol: string;
  flatRateFee: number;
  freeShippingMin: number;
  expressFee: number;
  codFee: number;
  taxEnabled: boolean;
  taxRatePercent: number;
  taxLabel: string;
  defaultOrderStatus: string;
  enableAutoOrderPush: boolean;
  updatedAt?: string;
}

export const DEFAULT_WOO_SHIPPING_TAX: WooShippingTaxConfig = {
  currency: 'PKR',
  currencySymbol: 'Rs.',
  flatRateFee: 250,
  freeShippingMin: 3500,
  expressFee: 499,
  codFee: 0,
  taxEnabled: false,
  taxRatePercent: 0,
  taxLabel: 'GST',
  defaultOrderStatus: 'Processing',
  enableAutoOrderPush: true,
};

export interface WooCommerceDeps {
  db: DatabaseSync;
  safeJsonParse: <T>(raw: unknown, fallback: T) => T;
  rowToProduct: (row: Record<string, unknown>) => Product;
  upsertProductRow: (p: Product) => void;
  requireAdminStrict: (req: Request, res: Response, next: NextFunction) => unknown;
  verifyAdminBearer: (req: Request) => Promise<{ email: string; name: string } | null>;
  broadcastOrderEvent: (
    eventName: 'order:created' | 'order:updated',
    payload: Record<string, unknown>
  ) => void;
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function sanitizeImageUrl(raw: unknown, fallback = '/src/assets/images/best_pure_shilajit_1798115738409.jpg'): string {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  if (!trimmed) return fallback;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return parsed.toString();
  } catch {
    return fallback;
  }
  return fallback;
}

function isBlockedPrivateHost(hostname: string): boolean {
  const host = hostname.trim().toLowerCase();
  if (!host) return true;
  if (
    host === 'localhost' ||
    host === '::1' ||
    host === '0.0.0.0' ||
    host.endsWith('.local') ||
    host.endsWith('.localhost') ||
    host.endsWith('.internal')
  ) {
    return true;
  }
  const ipv4Match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const [, aStr, bStr] = ipv4Match;
    const a = Number(aStr);
    const b = Number(bStr);
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a >= 224) return true;
  }
  if (host.includes(':')) {
    if (
      host.startsWith('fc') ||
      host.startsWith('fd') ||
      host.startsWith('fe80') ||
      host.startsWith('::ffff:127.') ||
      host.startsWith('::ffff:10.') ||
      host.startsWith('::ffff:192.168.') ||
      host.startsWith('::ffff:169.254.')
    ) {
      return true;
    }
  }
  return false;
}

function validateWooStoreUrl(raw: string): string | null {
  try {
    const trimmed = raw.trim().replace(/\/+$/, '');
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return null;
    if (isBlockedPrivateHost(parsed.hostname)) return null;
    if (parsed.username || parsed.password) return null;
    return `${parsed.origin}${parsed.pathname.replace(/\/+$/, '')}`;
  } catch {
    return null;
  }
}

function getWooEnvConfig() {
  const rawUrl = (process.env.WOOCOMMERCE_URL || '').trim();
  const consumerKey = (process.env.WOOCOMMERCE_CONSUMER_KEY || '').trim();
  const consumerSecret = (process.env.WOOCOMMERCE_CONSUMER_SECRET || '').trim();
  const webhookSecret = (process.env.WOOCOMMERCE_WEBHOOK_SECRET || '').trim();
  const apiKey = (process.env.WOOCOMMERCE_API_KEY || '').trim();
  const apiSecret = (process.env.WOOCOMMERCE_API_SECRET || '').trim();

  const validUrl = rawUrl ? validateWooStoreUrl(rawUrl) : null;
  const urlInvalid = Boolean(rawUrl && !validUrl);
  const configured = Boolean(validUrl && consumerKey && consumerSecret);

  return {
    validUrl,
    urlInvalid,
    consumerKey,
    consumerSecret,
    webhookSecret,
    apiKey,
    apiSecret,
    configured,
  };
}

function mapLocalStatusToWcSlug(status: string): string {
  switch (status.toLowerCase()) {
    case 'pending payment':
    case 'pending':
      return 'pending';
    case 'confirmed':
    case 'preparing herbal pack':
    case 'processing':
      return 'processing';
    case 'on hold':
    case 'on-hold':
      return 'on-hold';
    case 'dispatched':
    case 'delivered':
    case 'completed':
      return 'completed';
    case 'cancelled':
      return 'cancelled';
    case 'refunded':
      return 'refunded';
    case 'failed':
      return 'failed';
    default:
      return 'processing';
  }
}

function mapWcSlugToLocalStatus(slug: string): string {
  switch (slug.toLowerCase()) {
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

// Neutralize CSV formula injection (Excel/Sheets)
function csvCell(value: unknown): string {
  let str = value == null ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function parseCsvRows(csvText: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i++) {
    const ch = csvText[i];
    const next = csvText[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\n') {
      row.push(cell);
      if (row.some((c) => c.trim().length > 0)) rows.push(row);
      row = [];
      cell = '';
    } else if (ch === '\r') {
      // skip CR
    } else {
      cell += ch;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    if (row.some((c) => c.trim().length > 0)) rows.push(row);
  }
  return rows;
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72) || `product-${crypto.randomBytes(3).toString('hex')}`;
}

function stripHtmlTags(raw: unknown): string {
  return String(raw || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function productToWooJson(p: Product) {
  const regularPrice = p.originalPrice && p.originalPrice > p.price ? p.originalPrice : p.price;
  const salePrice = p.originalPrice && p.originalPrice > p.price ? p.price : '';
  const stockQty = Math.max(0, Number(p.stock ?? 25));
  return {
    id: p.id,
    name: p.name,
    slug: p.slug || slugify(p.name),
    type: p.sizes && p.sizes.length > 1 ? 'variable' : 'simple',
    status: 'publish',
    featured: Boolean(p.isFeatured),
    catalog_visibility: 'visible',
    description: p.description || '',
    short_description: p.shortDescription || p.subtitle || '',
    sku: p.sku || p.id.toUpperCase(),
    price: String(p.price),
    regular_price: String(regularPrice),
    sale_price: salePrice === '' ? '' : String(salePrice),
    on_sale: salePrice !== '',
    manage_stock: true,
    stock_quantity: stockQty,
    stock_status: stockQty > 0 ? 'instock' : 'outofstock',
    average_rating: String(p.rating ?? 4.8),
    rating_count: Number(p.reviewCount ?? 0),
    categories: [{ id: slugify(p.category), name: p.category, slug: slugify(p.category) }],
    tags: (p.benefits || []).slice(0, 6).map((b) => ({ id: slugify(b), name: b, slug: slugify(b) })),
    images: (p.gallery && p.gallery.length > 0 ? p.gallery : [p.image]).map((src, idx) => ({
      id: idx + 1,
      src,
      name: p.name,
      alt: p.name,
    })),
    attributes: [
      ...(p.sizes && p.sizes.length > 0
        ? [{ id: 1, name: 'Pack Size', visible: true, variation: p.sizes.length > 1, options: p.sizes }]
        : []),
      ...(p.brand
        ? [{ id: 2, name: 'Brand', visible: true, variation: false, options: [p.brand] }]
        : []),
    ],
    date_created: p.createdAt || new Date().toISOString(),
  };
}

function orderRowToWooJson(
  row: Record<string, unknown>,
  safeJsonParse: <T>(raw: unknown, fallback: T) => T,
  currency: string
) {
  const items = safeJsonParse<Array<Record<string, unknown>>>(row.items_json, []);
  const nameParts = String(row.customer_name || '').trim().split(/\s+/);
  const firstName = nameParts[0] || '';
  const lastName = nameParts.slice(1).join(' ');
  const statusStr = String(row.status || 'Processing');
  return {
    id: String(row.order_id),
    number: String(row.order_id),
    status: mapLocalStatusToWcSlug(statusStr),
    local_status: statusStr,
    currency,
    date_created: String(row.created_at),
    discount_total: String(Number(row.discount || 0)),
    shipping_total: String(Number(row.shipping_fee || 0)),
    total_tax: String(Number(row.tax || 0)),
    total: String(Number(row.total || 0)),
    payment_method: slugify(String(row.payment_method || 'cod')),
    payment_method_title: String(row.payment_method || 'Cash on Delivery'),
    billing: {
      first_name: firstName,
      last_name: lastName,
      address_1: String(row.address || ''),
      city: String(row.city || ''),
      postcode: String(row.postal_code || ''),
      country: String(row.country || 'PK'),
      email: String(row.email || ''),
      phone: String(row.phone || ''),
    },
    shipping: {
      first_name: firstName,
      last_name: lastName,
      address_1: String(row.address || ''),
      city: String(row.city || ''),
      postcode: String(row.postal_code || ''),
      country: String(row.country || 'PK'),
    },
    line_items: items.map((item, idx) => ({
      id: idx + 1,
      name: String(item.name || 'Herbal Product'),
      product_id: String(item.id || ''),
      quantity: Math.max(1, Number(item.quantity) || 1),
      price: Number(item.price || 0),
      total: String((Number(item.price || 0) * Math.max(1, Number(item.quantity) || 1)).toFixed(2)),
    })),
    shipping_lines: [
      {
        id: 1,
        method_title: String(row.shipping_method || 'Standard Courier'),
        total: String(Number(row.shipping_fee || 0)),
      },
    ],
    coupon_lines: row.coupon_code
      ? [{ id: 1, code: String(row.coupon_code), discount: String(Number(row.discount || 0)) }]
      : [],
  };
}

export function registerWooCommerceRoutes(app: Express, deps: WooCommerceDeps) {
  const {
    db,
    safeJsonParse,
    rowToProduct,
    upsertProductRow,
    requireAdminStrict,
    verifyAdminBearer,
    broadcastOrderEvent,
  } = deps;

  db.exec(`
    CREATE TABLE IF NOT EXISTS order_notes (
      id TEXT PRIMARY KEY,
      order_id TEXT NOT NULL,
      note TEXT NOT NULL,
      is_customer_note INTEGER NOT NULL DEFAULT 0,
      author_name TEXT DEFAULT 'Admin',
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_order_notes_order_id ON order_notes (order_id);

    CREATE TABLE IF NOT EXISTS woocommerce_sync_log (
      id TEXT PRIMARY KEY,
      direction TEXT NOT NULL,
      entity TEXT NOT NULL,
      status TEXT NOT NULL,
      summary TEXT NOT NULL,
      item_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS woocommerce_entity_map (
      local_type TEXT NOT NULL,
      local_id TEXT NOT NULL,
      wc_id TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      PRIMARY KEY (local_type, local_id)
    );
  `);

  const logSync = (
    direction: 'pull' | 'push' | 'webhook' | 'csv-import' | 'csv-export' | 'test',
    entity: 'products' | 'orders' | 'system',
    status: 'success' | 'error',
    summary: string,
    itemCount = 0
  ) => {
    db.prepare(
      `INSERT INTO woocommerce_sync_log (id, direction, entity, status, summary, item_count, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(
      `wcs-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      direction,
      entity,
      status,
      summary.slice(0, 400),
      itemCount,
      new Date().toISOString()
    );
  };

  const getShippingTaxConfig = (): WooShippingTaxConfig => {
    const row = db
      .prepare('SELECT value_json FROM store_settings WHERE key = ?')
      .get('woocommerce_shipping_tax') as { value_json: string } | undefined;
    const saved = safeJsonParse<Partial<WooShippingTaxConfig>>(row?.value_json, {});
    return { ...DEFAULT_WOO_SHIPPING_TAX, ...saved };
  };

  const callExternalWoo = async (
    apiPath: string,
    options: { method?: string; body?: unknown } = {}
  ): Promise<{ ok: boolean; status: number; data: unknown; error?: string }> => {
    const cfg = getWooEnvConfig();
    if (!cfg.configured || !cfg.validUrl) {
      return {
        ok: false,
        status: 400,
        data: null,
        error: cfg.urlInvalid
          ? 'WOOCOMMERCE_URL must be a public HTTPS URL.'
          : 'WooCommerce API credentials are not configured in server secrets.',
      };
    }

    const cleanPath = apiPath.startsWith('/') ? apiPath : `/${apiPath}`;
    const targetUrl = `${cfg.validUrl}/wp-json/wc/v3${cleanPath}`;
    const authHeader =
      'Basic ' + Buffer.from(`${cfg.consumerKey}:${cfg.consumerSecret}`, 'utf8').toString('base64');

    try {
      const response = await fetch(targetUrl, {
        method: options.method || 'GET',
        headers: {
          Authorization: authHeader,
          Accept: 'application/json',
          ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        },
        body: options.body ? JSON.stringify(options.body) : undefined,
        signal: AbortSignal.timeout(12000),
      });

      const text = await response.text();
      let parsed: unknown = null;
      try {
        parsed = text ? JSON.parse(text) : null;
      } catch {
        parsed = text.slice(0, 300);
      }

      if (!response.ok) {
        const msg =
          typeof parsed === 'object' && parsed !== null && 'message' in parsed
            ? String((parsed as { message: unknown }).message)
            : `WooCommerce responded with HTTP ${response.status}`;
        return { ok: false, status: response.status, data: parsed, error: msg };
      }

      return { ok: true, status: response.status, data: parsed };
    } catch (err) {
      return {
        ok: false,
        status: 502,
        data: null,
        error: err instanceof Error ? err.message : 'Unable to reach WooCommerce store.',
      };
    }
  };

  // Allow either Admin Bearer JWT OR server-side WooCommerce Basic Auth keys
  const requireWcAuth = async (req: Request, res: Response, next: NextFunction) => {
    const admin = await verifyAdminBearer(req);
    if (admin) {
      (req as Request & { adminUser?: { email: string; name: string } }).adminUser = admin;
      return next();
    }

    const cfg = getWooEnvConfig();
    const authHeader = String(req.headers.authorization || '');
    if (cfg.apiKey && cfg.apiSecret && authHeader.startsWith('Basic ')) {
      try {
        const decoded = Buffer.from(authHeader.slice(6).trim(), 'base64').toString('utf8');
        const sep = decoded.indexOf(':');
        if (sep > 0) {
          const user = decoded.slice(0, sep);
          const pass = decoded.slice(sep + 1);
          if (safeEqual(user, cfg.apiKey) && safeEqual(pass, cfg.apiSecret)) {
            return next();
          }
        }
      } catch {
        // invalid basic header
      }
    }

    return res.status(401).json({
      code: 'woocommerce_rest_cannot_view',
      message: 'Valid Admin Bearer token or WooCommerce REST API Basic Auth is required.',
      data: { status: 401 },
    });
  };

  const upsertWcProductLocally = (wcProd: Record<string, unknown>): Product => {
    const wcId = String(wcProd.id || '').trim();
    const mapped = wcId
      ? (db
          .prepare('SELECT local_id FROM woocommerce_entity_map WHERE local_type = ? AND wc_id = ?')
          .get('product', wcId) as { local_id: string } | undefined)
      : undefined;

    const sku = String(wcProd.sku || '').trim();
    const existingBySku = sku
      ? (db.prepare('SELECT * FROM products WHERE UPPER(sku) = UPPER(?) LIMIT 1').get(sku) as
          | Record<string, unknown>
          | undefined)
      : undefined;

    const existingId = mapped?.local_id || (existingBySku ? String(existingBySku.id) : '');
    const slug = slugify(String(wcProd.slug || wcProd.name || `wc-${wcId}`));
    const localId = existingId || (wcId ? `wc-${wcId}` : `wc-${crypto.randomBytes(4).toString('hex')}`);

    const cats = Array.isArray(wcProd.categories)
      ? (wcProd.categories as Array<Record<string, unknown>>)
      : [];
    const primaryCat = String(cats[0]?.name || "Men's Vitality").trim() || "Men's Vitality";

    const images = Array.isArray(wcProd.images)
      ? (wcProd.images as Array<Record<string, unknown>>)
          .map((img) => sanitizeImageUrl(img?.src, ''))
          .filter(Boolean)
      : [];
    const primaryImg = images[0] || '/src/assets/images/best_pure_shilajit_1798115738409.jpg';

    const priceNum = Number(wcProd.sale_price || wcProd.price || wcProd.regular_price || 0);
    const regularNum = Number(wcProd.regular_price || wcProd.price || priceNum);
    const stockNum =
      wcProd.stock_quantity != null
        ? Math.max(0, Number(wcProd.stock_quantity) || 0)
        : wcProd.stock_status === 'outofstock'
        ? 0
        : 25;

    const product: Product = {
      id: localId,
      name: String(wcProd.name || 'Imported Herbal Product').trim(),
      slug,
      sku: sku || `KM-WC-${wcId || localId}`,
      productType: wcProd.type === 'variable' ? 'variable' : 'simple',
      category: primaryCat,
      brand: 'Karar Matab Classical',
      price: Number.isFinite(priceNum) && priceNum >= 0 ? priceNum : 0,
      originalPrice: regularNum > priceNum ? regularNum : undefined,
      rating: Number(wcProd.average_rating) || 4.8,
      reviewCount: Number(wcProd.rating_count) || 0,
      badge: wcProd.on_sale ? 'Sale' : wcProd.featured ? 'Featured' : undefined,
      image: primaryImg,
      gallery: images.length > 0 ? images : [primaryImg],
      shortDescription: stripHtmlTags(wcProd.short_description),
      description: stripHtmlTags(wcProd.description) || stripHtmlTags(wcProd.short_description) || String(wcProd.name || ''),
      benefits: Array.isArray(wcProd.tags)
        ? (wcProd.tags as Array<Record<string, unknown>>)
            .map((t) => String(t?.name || '').trim())
            .filter(Boolean)
            .slice(0, 6)
        : [],
      stock: stockNum,
      lowStockThreshold: 5,
      section: wcProd.featured ? 'super' : wcProd.on_sale ? 'flash-grid' : 'bestselling-top',
      isFeatured: Boolean(wcProd.featured),
      isNewArrival: true,
      isTrending: Boolean(wcProd.featured),
      createdAt: String(wcProd.date_created || new Date().toISOString()),
    };

    upsertProductRow(product);
    if (wcId) {
      db.prepare(
        `INSERT INTO woocommerce_entity_map (local_type, local_id, wc_id, updated_at)
         VALUES ('product', ?, ?, ?)
         ON CONFLICT(local_type, local_id) DO UPDATE SET wc_id = excluded.wc_id, updated_at = excluded.updated_at`
      ).run(localId, wcId, new Date().toISOString());
    }
    return product;
  };

  /* -------------------- PUBLIC SHIPPING / TAX CONFIG -------------------- */
  app.get('/api/woocommerce/config', (_req: Request, res: Response) => {
    const shippingTax = getShippingTaxConfig();
    return res.json({
      currency: shippingTax.currency,
      currencySymbol: shippingTax.currencySymbol,
      flatRateFee: shippingTax.flatRateFee,
      freeShippingMin: shippingTax.freeShippingMin,
      expressFee: shippingTax.expressFee,
      codFee: shippingTax.codFee,
      taxEnabled: shippingTax.taxEnabled,
      taxRatePercent: shippingTax.taxRatePercent,
      taxLabel: shippingTax.taxLabel,
      defaultOrderStatus: shippingTax.defaultOrderStatus,
    });
  });

  /* -------------------- ADMIN WOOCOMMERCE CONTROL PANEL ------------------ */
  app.get('/api/admin/woocommerce/status', requireAdminStrict, (_req: Request, res: Response) => {
    const cfg = getWooEnvConfig();
    const productCount = (db.prepare('SELECT COUNT(*) as c FROM products').get() as { c: number }).c;
    const orderCount = (db.prepare('SELECT COUNT(*) as c FROM orders').get() as { c: number }).c;
    const mappedProducts = (
      db
        .prepare("SELECT COUNT(*) as c FROM woocommerce_entity_map WHERE local_type = 'product'")
        .get() as { c: number }
    ).c;
    const mappedOrders = (
      db
        .prepare("SELECT COUNT(*) as c FROM woocommerce_entity_map WHERE local_type = 'order'")
        .get() as { c: number }
    ).c;
    const lastLog = db
      .prepare('SELECT * FROM woocommerce_sync_log ORDER BY created_at DESC LIMIT 1')
      .get() as Record<string, unknown> | undefined;

    let maskedHost = '';
    if (cfg.validUrl) {
      try {
        maskedHost = new URL(cfg.validUrl).host;
      } catch {
        maskedHost = '';
      }
    }

    return res.json({
      connectedMode: cfg.configured ? 'live-wordpress' : 'standalone-wc-engine',
      configured: cfg.configured,
      urlInvalid: cfg.urlInvalid,
      storeHost: maskedHost,
      webhookConfigured: Boolean(cfg.webhookSecret),
      externalApiAuthConfigured: Boolean(cfg.apiKey && cfg.apiSecret),
      stats: {
        products: productCount,
        orders: orderCount,
        mappedProducts,
        mappedOrders,
      },
      lastSync: lastLog
        ? {
            direction: String(lastLog.direction),
            entity: String(lastLog.entity),
            status: String(lastLog.status),
            summary: String(lastLog.summary),
            itemCount: Number(lastLog.item_count || 0),
            createdAt: String(lastLog.created_at),
          }
        : null,
      shippingTax: getShippingTaxConfig(),
    });
  });

  app.post('/api/admin/woocommerce/test', requireAdminStrict, async (_req: Request, res: Response) => {
    const result = await callExternalWoo('/products?per_page=1');
    if (!result.ok) {
      logSync('test', 'system', 'error', result.error || 'Connection failed', 0);
      return res.status(result.status >= 400 ? result.status : 502).json({
        ok: false,
        error: result.error || 'Failed to connect to WooCommerce.',
      });
    }
    logSync('test', 'system', 'success', 'Live WooCommerce REST API v3 connection verified.', 1);
    return res.json({
      ok: true,
      message: 'Connected to live WordPress / WooCommerce REST API v3 successfully.',
    });
  });

  app.post(
    '/api/admin/woocommerce/sync/pull-products',
    requireAdminStrict,
    async (_req: Request, res: Response) => {
      const result = await callExternalWoo('/products?per_page=100&status=publish');
      if (!result.ok || !Array.isArray(result.data)) {
        logSync('pull', 'products', 'error', result.error || 'Pull failed', 0);
        return res.status(result.status >= 400 ? result.status : 502).json({
          ok: false,
          error: result.error || 'Could not pull products from WooCommerce.',
        });
      }
      let imported = 0;
      for (const item of result.data) {
        if (item && typeof item === 'object') {
          upsertWcProductLocally(item as Record<string, unknown>);
          imported++;
        }
      }
      logSync('pull', 'products', 'success', `Pulled ${imported} products from WooCommerce.`, imported);
      return res.json({
        ok: true,
        imported,
        message: `Pulled ${imported} products from WooCommerce into Karar Matab.`,
      });
    }
  );

  app.post(
    '/api/admin/woocommerce/sync/push-products',
    requireAdminStrict,
    async (_req: Request, res: Response) => {
      const cfg = getWooEnvConfig();
      if (!cfg.configured) {
        return res.status(400).json({
          ok: false,
          error: 'Configure WOOCOMMERCE_URL, WOOCOMMERCE_CONSUMER_KEY, and WOOCOMMERCE_CONSUMER_SECRET first.',
        });
      }

      const rows = db.prepare('SELECT * FROM products ORDER BY created_at DESC LIMIT 100').all() as Array<
        Record<string, unknown>
      >;
      let created = 0;
      let updated = 0;
      let failed = 0;

      for (const row of rows) {
        const p = rowToProduct(row);
        const mapped = db
          .prepare("SELECT wc_id FROM woocommerce_entity_map WHERE local_type = 'product' AND local_id = ?")
          .get(p.id) as { wc_id: string } | undefined;

        const regularPrice = p.originalPrice && p.originalPrice > p.price ? p.originalPrice : p.price;
        const salePrice = p.originalPrice && p.originalPrice > p.price ? p.price : '';

        const payload = {
          name: p.name,
          type: 'simple',
          sku: p.sku || p.id.toUpperCase(),
          regular_price: String(regularPrice),
          sale_price: salePrice === '' ? '' : String(salePrice),
          description: p.description || '',
          short_description: p.shortDescription || p.subtitle || '',
          manage_stock: true,
          stock_quantity: Math.max(0, Number(p.stock ?? 25)),
          featured: Boolean(p.isFeatured),
          categories: p.category ? [{ name: p.category }] : [],
          images:
            p.image && /^https?:\/\//i.test(p.image) ? [{ src: p.image, name: p.name }] : [],
        };

        const endpoint = mapped?.wc_id ? `/products/${encodeURIComponent(mapped.wc_id)}` : '/products';
        const method = mapped?.wc_id ? 'PUT' : 'POST';
        const resp = await callExternalWoo(endpoint, { method, body: payload });
        if (resp.ok && resp.data && typeof resp.data === 'object' && 'id' in resp.data) {
          const remoteId = String((resp.data as { id: unknown }).id);
          db.prepare(
            `INSERT INTO woocommerce_entity_map (local_type, local_id, wc_id, updated_at)
             VALUES ('product', ?, ?, ?)
             ON CONFLICT(local_type, local_id) DO UPDATE SET wc_id = excluded.wc_id, updated_at = excluded.updated_at`
          ).run(p.id, remoteId, new Date().toISOString());
          if (mapped?.wc_id) updated++;
          else created++;
        } else {
          failed++;
        }
      }

      const summary = `Pushed products: ${created} created, ${updated} updated, ${failed} failed.`;
      logSync('push', 'products', failed > 0 && created + updated === 0 ? 'error' : 'success', summary, created + updated);
      return res.json({ ok: true, created, updated, failed, message: summary });
    }
  );

  app.post(
    '/api/admin/woocommerce/sync/pull-orders',
    requireAdminStrict,
    async (_req: Request, res: Response) => {
      const result = await callExternalWoo('/orders?per_page=50');
      if (!result.ok || !Array.isArray(result.data)) {
        logSync('pull', 'orders', 'error', result.error || 'Pull orders failed', 0);
        return res.status(result.status >= 400 ? result.status : 502).json({
          ok: false,
          error: result.error || 'Could not pull orders from WooCommerce.',
        });
      }

      let imported = 0;
      for (const rawOrder of result.data) {
        if (!rawOrder || typeof rawOrder !== 'object') continue;
        const o = rawOrder as Record<string, unknown>;
        const wcOrderId = String(o.id || '').trim();
        if (!wcOrderId) continue;
        const localOrderId = `WC-${String(o.number || wcOrderId)}`;
        const billing = (o.billing || {}) as Record<string, unknown>;
        const lineItems = Array.isArray(o.line_items)
          ? (o.line_items as Array<Record<string, unknown>>).map((li) => ({
              id: String(li.product_id || ''),
              name: String(li.name || 'Product'),
              quantity: Math.max(1, Number(li.quantity) || 1),
              price: Number(li.price || 0),
            }))
          : [];
        const fullName = `${String(billing.first_name || '')} ${String(billing.last_name || '')}`.trim() || 'Woo Customer';
        const statusLocal = mapWcSlugToLocalStatus(String(o.status || 'processing'));
        const total = Number(o.total || 0);

        db.prepare(
          `INSERT INTO orders (
            order_id, customer_name, email, phone, country, city, address, postal_code,
            shipping_method, payment_method, subtotal, discount, tax, shipping_fee, total,
            coupon_code, items_json, status, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(order_id) DO UPDATE SET
            status = excluded.status,
            total = excluded.total`
        ).run(
          localOrderId,
          fullName,
          String(billing.email || ''),
          String(billing.phone || ''),
          String(billing.country || 'Pakistan'),
          String(billing.city || ''),
          String(billing.address_1 || ''),
          String(billing.postcode || ''),
          'WooCommerce Sync',
          String(o.payment_method_title || 'WooCommerce'),
          total,
          Number(o.discount_total || 0),
          Number(o.total_tax || 0),
          Number(o.shipping_total || 0),
          total,
          '',
          JSON.stringify(lineItems),
          statusLocal,
          String(o.date_created || new Date().toISOString())
        );

        db.prepare(
          `INSERT INTO woocommerce_entity_map (local_type, local_id, wc_id, updated_at)
           VALUES ('order', ?, ?, ?)
           ON CONFLICT(local_type, local_id) DO UPDATE SET wc_id = excluded.wc_id, updated_at = excluded.updated_at`
        ).run(localOrderId, wcOrderId, new Date().toISOString());
        imported++;
      }

      logSync('pull', 'orders', 'success', `Pulled ${imported} orders from WooCommerce.`, imported);
      return res.json({
        ok: true,
        imported,
        message: `Pulled ${imported} orders from WooCommerce.`,
      });
    }
  );

  app.post(
    '/api/admin/woocommerce/sync/push-order/:orderId',
    requireAdminStrict,
    async (req: Request, res: Response) => {
      const orderId = String(req.params.orderId || '').trim();
      const row = db
        .prepare('SELECT * FROM orders WHERE UPPER(order_id) = UPPER(?)')
        .get(orderId) as Record<string, unknown> | undefined;
      if (!row) {
        return res.status(404).json({ ok: false, error: 'Order not found.' });
      }
      const pushed = await pushOrderToWoo(row);
      if (!pushed.ok) {
        return res.status(400).json(pushed);
      }
      return res.json(pushed);
    }
  );

  const pushOrderToWoo = async (
    orderRow: Record<string, unknown>
  ): Promise<{ ok: boolean; wcOrderId?: string; message?: string; error?: string }> => {
    const orderId = String(orderRow.order_id);
    const items = safeJsonParse<Array<Record<string, unknown>>>(orderRow.items_json, []);
    const nameParts = String(orderRow.customer_name || '').trim().split(/\s+/);
    const firstName = nameParts[0] || '';
    const lastName = nameParts.slice(1).join(' ');

    const payload = {
      payment_method: slugify(String(orderRow.payment_method || 'cod')),
      payment_method_title: String(orderRow.payment_method || 'Cash on Delivery'),
      set_paid: !String(orderRow.payment_method || '').toLowerCase().includes('cash on delivery'),
      status: mapLocalStatusToWcSlug(String(orderRow.status || 'Processing')),
      billing: {
        first_name: firstName,
        last_name: lastName,
        address_1: String(orderRow.address || ''),
        city: String(orderRow.city || ''),
        postcode: String(orderRow.postal_code || ''),
        country: 'PK',
        email: String(orderRow.email || ''),
        phone: String(orderRow.phone || ''),
      },
      shipping: {
        first_name: firstName,
        last_name: lastName,
        address_1: String(orderRow.address || ''),
        city: String(orderRow.city || ''),
        postcode: String(orderRow.postal_code || ''),
        country: 'PK',
      },
      line_items: items.map((item) => ({
        name: String(item.name || 'Herbal Product'),
        quantity: Math.max(1, Number(item.quantity) || 1),
        total: String((Number(item.price || 0) * Math.max(1, Number(item.quantity) || 1)).toFixed(2)),
      })),
      shipping_lines: [
        {
          method_id: 'flat_rate',
          method_title: String(orderRow.shipping_method || 'Standard Courier'),
          total: String(Number(orderRow.shipping_fee || 0)),
        },
      ],
      customer_note: `Karar Matab Order #${orderId}`,
    };

    const existingMap = db
      .prepare("SELECT wc_id FROM woocommerce_entity_map WHERE local_type = 'order' AND local_id = ?")
      .get(orderId) as { wc_id: string } | undefined;

    const resp = await callExternalWoo(
      existingMap?.wc_id ? `/orders/${encodeURIComponent(existingMap.wc_id)}` : '/orders',
      { method: existingMap?.wc_id ? 'PUT' : 'POST', body: payload }
    );

    if (!resp.ok || !resp.data || typeof resp.data !== 'object' || !('id' in resp.data)) {
      logSync('push', 'orders', 'error', resp.error || `Failed pushing order ${orderId}`, 0);
      return { ok: false, error: resp.error || 'Failed to push order to WooCommerce.' };
    }
    const wcOrderId = String((resp.data as { id: unknown }).id);
    db.prepare(
      `INSERT INTO woocommerce_entity_map (local_type, local_id, wc_id, updated_at)
       VALUES ('order', ?, ?, ?)
       ON CONFLICT(local_type, local_id) DO UPDATE SET wc_id = excluded.wc_id, updated_at = excluded.updated_at`
    ).run(orderId, wcOrderId, new Date().toISOString());
    logSync('push', 'orders', 'success', `Pushed order ${orderId} to WooCommerce (#${wcOrderId}).`, 1);
    return {
      ok: true,
      wcOrderId,
      message: `Order ${orderId} synced to WooCommerce as #${wcOrderId}.`,
    };
  };

  /* -------------------- WOOCOMMERCE CSV EXPORT / IMPORT ------------------- */
  app.get(
    '/api/admin/woocommerce/export/products-csv',
    requireAdminStrict,
    (_req: Request, res: Response) => {
      const headers = [
        'ID',
        'Type',
        'SKU',
        'Name',
        'Published',
        'Is featured?',
        'Visibility in catalog',
        'Short description',
        'Description',
        'In stock?',
        'Stock',
        'Backorders allowed?',
        'Sold individually?',
        'Allow customer reviews?',
        'Regular price',
        'Sale price',
        'Categories',
        'Tags',
        'Images',
        'Attribute 1 name',
        'Attribute 1 value(s)',
        'Attribute 1 visible',
        'Attribute 1 global',
      ];
      const rows = db.prepare('SELECT * FROM products ORDER BY created_at DESC').all() as Array<
        Record<string, unknown>
      >;
      const lines = [headers.map(csvCell).join(',')];
      rows.forEach((row, idx) => {
        const p = rowToProduct(row);
        const regularPrice = p.originalPrice && p.originalPrice > p.price ? p.originalPrice : p.price;
        const salePrice = p.originalPrice && p.originalPrice > p.price ? p.price : '';
        const stock = Math.max(0, Number(p.stock ?? 25));
        const images = (p.gallery && p.gallery.length > 0 ? p.gallery : [p.image]).join(', ');
        const sizes = (p.sizes || []).join(', ');
        lines.push(
          [
            idx + 1,
            sizes && (p.sizes?.length || 0) > 1 ? 'variable' : 'simple',
            p.sku || p.id.toUpperCase(),
            p.name,
            1,
            p.isFeatured ? 1 : 0,
            'visible',
            p.shortDescription || p.subtitle || '',
            p.description || '',
            stock > 0 ? 1 : 0,
            stock,
            0,
            0,
            1,
            regularPrice,
            salePrice,
            p.category,
            (p.benefits || []).join(', '),
            images,
            sizes ? 'Pack Size' : '',
            sizes,
            sizes ? 1 : 0,
            1,
          ]
            .map(csvCell)
            .join(',')
        );
      });

      logSync('csv-export', 'products', 'success', `Exported ${rows.length} products in WooCommerce CSV format.`, rows.length);
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="karar-matab-woocommerce-products.csv"');
      return res.send(`\uFEFF${lines.join('\r\n')}`);
    }
  );

  app.get(
    '/api/admin/woocommerce/export/orders-csv',
    requireAdminStrict,
    (_req: Request, res: Response) => {
      const headers = [
        'Order ID',
        'Order Date',
        'Status',
        'Customer Name',
        'Email',
        'Phone',
        'Address',
        'City',
        'Postal Code',
        'Country',
        'Shipping Method',
        'Payment Method',
        'Coupon Code',
        'Subtotal',
        'Discount',
        'Tax',
        'Shipping Total',
        'Order Total',
        'Line Items',
      ];
      const rows = db.prepare('SELECT * FROM orders ORDER BY created_at DESC').all() as Array<
        Record<string, unknown>
      >;
      const lines = [headers.map(csvCell).join(',')];
      for (const row of rows) {
        const items = safeJsonParse<Array<Record<string, unknown>>>(row.items_json, []);
        const summary = items
          .map((i) => `${String(i.name || 'Item')} x${Number(i.quantity) || 1}`)
          .join(' | ');
        lines.push(
          [
            row.order_id,
            row.created_at,
            mapLocalStatusToWcSlug(String(row.status || 'Processing')),
            row.customer_name,
            row.email,
            row.phone,
            row.address,
            row.city,
            row.postal_code,
            row.country,
            row.shipping_method,
            row.payment_method,
            row.coupon_code,
            row.subtotal,
            row.discount,
            row.tax,
            row.shipping_fee,
            row.total,
            summary,
          ]
            .map(csvCell)
            .join(',')
        );
      }

      logSync('csv-export', 'orders', 'success', `Exported ${rows.length} orders CSV.`, rows.length);
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="karar-matab-woocommerce-orders.csv"');
      return res.send(`\uFEFF${lines.join('\r\n')}`);
    }
  );

  app.post(
    '/api/admin/woocommerce/import/products-csv',
    requireAdminStrict,
    (req: Request, res: Response) => {
      const csvText = typeof req.body?.csv === 'string' ? req.body.csv : '';
      if (!csvText.trim() || csvText.length > 3_000_000) {
        return res.status(400).json({ ok: false, error: 'Valid WooCommerce CSV content is required (max 3 MB).' });
      }
      const rows = parseCsvRows(csvText.replace(/^\uFEFF/, ''));
      if (rows.length < 2) {
        return res.status(400).json({ ok: false, error: 'CSV must contain a header row and at least one product row.' });
      }
      const headerMap = new Map<string, number>();
      rows[0].forEach((h, idx) => headerMap.set(h.trim().toLowerCase(), idx));
      const col = (r: string[], ...names: string[]) => {
        for (const n of names) {
          const i = headerMap.get(n.toLowerCase());
          if (i !== undefined && r[i] !== undefined) return r[i].trim();
        }
        return '';
      };

      let imported = 0;
      for (const r of rows.slice(1).slice(0, 500)) {
        const name = col(r, 'name', 'title');
        if (!name) continue;
        const sku = col(r, 'sku');
        const regularPrice = Number(col(r, 'regular price', 'price')) || 0;
        const salePrice = Number(col(r, 'sale price')) || 0;
        const effectivePrice = salePrice > 0 && salePrice < regularPrice ? salePrice : regularPrice;
        const images = col(r, 'images', 'image')
          .split(',')
          .map((s) => sanitizeImageUrl(s, ''))
          .filter(Boolean);
        const category = col(r, 'categories', 'category').split(',')[0]?.split('>').pop()?.trim() || "Men's Vitality";
        const tags = col(r, 'tags')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
        const stockRaw = col(r, 'stock');
        const inStockRaw = col(r, 'in stock?');
        const stock = stockRaw !== '' ? Math.max(0, Number(stockRaw) || 0) : inStockRaw === '0' ? 0 : 25;
        const isFeatured = col(r, 'is featured?') === '1';
        const attrVal = col(r, 'attribute 1 value(s)');
        const sizes = attrVal
          ? attrVal
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean)
          : [];

        const idBase = sku ? `wc-${slugify(sku)}` : `wc-${slugify(name)}`;
        const product: Product = {
          id: idBase,
          name,
          slug: slugify(name),
          sku: sku || idBase.toUpperCase(),
          productType: col(r, 'type') === 'variable' ? 'variable' : 'simple',
          category,
          brand: 'Karar Matab Classical',
          price: effectivePrice,
          originalPrice: salePrice > 0 && regularPrice > salePrice ? regularPrice : undefined,
          rating: 4.8,
          reviewCount: 0,
          badge: salePrice > 0 ? 'Sale' : isFeatured ? 'Featured' : undefined,
          image: images[0] || '/src/assets/images/best_pure_shilajit_1798115738409.jpg',
          gallery: images.length > 0 ? images : ['/src/assets/images/best_pure_shilajit_1798115738409.jpg'],
          shortDescription: stripHtmlTags(col(r, 'short description')),
          description: stripHtmlTags(col(r, 'description')) || stripHtmlTags(col(r, 'short description')) || name,
          sizes,
          benefits: tags.slice(0, 6),
          stock,
          lowStockThreshold: 5,
          section: isFeatured ? 'super' : 'flash-grid',
          isFeatured,
          isNewArrival: true,
          isTrending: isFeatured,
          createdAt: new Date().toISOString(),
        };
        upsertProductRow(product);
        imported++;
      }

      logSync('csv-import', 'products', 'success', `Imported ${imported} products from WooCommerce CSV.`, imported);
      return res.json({
        ok: true,
        imported,
        message: `Imported ${imported} products from WooCommerce CSV successfully.`,
      });
    }
  );

  /* -------------------- SHIPPING, TAX & SYNC LOGS ------------------------- */
  app.get('/api/admin/woocommerce/shipping-tax', requireAdminStrict, (_req: Request, res: Response) => {
    return res.json({ shippingTax: getShippingTaxConfig() });
  });

  app.put('/api/admin/woocommerce/shipping-tax', requireAdminStrict, (req: Request, res: Response) => {
    const body = (req.body || {}) as Partial<WooShippingTaxConfig>;
    const current = getShippingTaxConfig();
    const next: WooShippingTaxConfig = {
      currency: typeof body.currency === 'string' && body.currency.trim() ? body.currency.trim().toUpperCase().slice(0, 5) : current.currency,
      currencySymbol: typeof body.currencySymbol === 'string' && body.currencySymbol.trim() ? body.currencySymbol.trim().slice(0, 6) : current.currencySymbol,
      flatRateFee: Math.max(0, Number(body.flatRateFee ?? current.flatRateFee) || 0),
      freeShippingMin: Math.max(0, Number(body.freeShippingMin ?? current.freeShippingMin) || 0),
      expressFee: Math.max(0, Number(body.expressFee ?? current.expressFee) || 0),
      codFee: Math.max(0, Number(body.codFee ?? current.codFee) || 0),
      taxEnabled: Boolean(body.taxEnabled ?? current.taxEnabled),
      taxRatePercent: Math.min(50, Math.max(0, Number(body.taxRatePercent ?? current.taxRatePercent) || 0)),
      taxLabel: typeof body.taxLabel === 'string' && body.taxLabel.trim() ? body.taxLabel.trim().slice(0, 24) : current.taxLabel,
      defaultOrderStatus:
        typeof body.defaultOrderStatus === 'string' &&
        (WC_STATUS_LIST as readonly string[]).includes(body.defaultOrderStatus.trim())
          ? body.defaultOrderStatus.trim()
          : current.defaultOrderStatus,
      enableAutoOrderPush: Boolean(body.enableAutoOrderPush ?? current.enableAutoOrderPush),
      updatedAt: new Date().toISOString(),
    };

    db.prepare(
      'INSERT INTO store_settings (key, value_json) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json'
    ).run('woocommerce_shipping_tax', JSON.stringify(next));

    return res.json({ ok: true, shippingTax: next });
  });

  app.get('/api/admin/woocommerce/logs', requireAdminStrict, (_req: Request, res: Response) => {
    const rows = db
      .prepare('SELECT * FROM woocommerce_sync_log ORDER BY created_at DESC LIMIT 30')
      .all() as Array<Record<string, unknown>>;
    return res.json({
      logs: rows.map((r) => ({
        id: String(r.id),
        direction: String(r.direction),
        entity: String(r.entity),
        status: String(r.status),
        summary: String(r.summary),
        itemCount: Number(r.item_count || 0),
        createdAt: String(r.created_at),
      })),
    });
  });

  /* -------------------- WOOCOMMERCE ORDER NOTES --------------------------- */
  app.get('/api/admin/orders/:orderId/notes', requireAdminStrict, (req: Request, res: Response) => {
    const orderId = String(req.params.orderId || '').trim();
    const rows = db
      .prepare('SELECT * FROM order_notes WHERE UPPER(order_id) = UPPER(?) ORDER BY created_at DESC')
      .all(orderId) as Array<Record<string, unknown>>;
    return res.json({
      notes: rows.map((r) => ({
        id: String(r.id),
        orderId: String(r.order_id),
        note: String(r.note),
        isCustomerNote: Boolean(r.is_customer_note),
        authorName: String(r.author_name || 'Admin'),
        createdAt: String(r.created_at),
      })),
    });
  });

  app.post('/api/admin/orders/:orderId/notes', requireAdminStrict, (req: Request, res: Response) => {
    const orderId = String(req.params.orderId || '').trim();
    const note = typeof req.body?.note === 'string' ? req.body.note.trim().slice(0, 1000) : '';
    const isCustomerNote = Boolean(req.body?.isCustomerNote);
    if (!orderId || !note) {
      return res.status(400).json({ error: 'Order ID and note text are required.' });
    }
    const adminUser = (req as Request & { adminUser?: { email: string; name: string } }).adminUser;
    const id = `note-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`;
    const createdAt = new Date().toISOString();
    db.prepare(
      'INSERT INTO order_notes (id, order_id, note, is_customer_note, author_name, created_at) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(id, orderId, note, isCustomerNote ? 1 : 0, adminUser?.name || 'Admin', createdAt);
    return res.status(201).json({
      note: {
        id,
        orderId,
        note,
        isCustomerNote,
        authorName: adminUser?.name || 'Admin',
        createdAt,
      },
    });
  });

  app.delete(
    '/api/admin/orders/:orderId/notes/:noteId',
    requireAdminStrict,
    (req: Request, res: Response) => {
      const noteId = String(req.params.noteId || '').trim();
      db.prepare('DELETE FROM order_notes WHERE id = ?').run(noteId);
      return res.json({ ok: true });
    }
  );

  /* -------------------- REAL WOOCOMMERCE WEBHOOK RECEIVER ----------------- */
  app.post('/api/woocommerce/webhook', (req: Request, res: Response) => {
    const cfg = getWooEnvConfig();
    if (!cfg.webhookSecret) {
      return res.status(503).json({
        error: 'WOOCOMMERCE_WEBHOOK_SECRET is not configured on the server.',
      });
    }
    const signature = String(req.headers['x-wc-webhook-signature'] || '').trim();
    const rawBody = (req as Request & { rawBody?: Buffer }).rawBody;
    if (!signature || !rawBody) {
      return res.status(401).json({ error: 'Missing webhook signature or payload.' });
    }
    const computed = crypto
      .createHmac('sha256', cfg.webhookSecret)
      .update(rawBody)
      .digest('base64');
    if (!safeEqual(signature, computed)) {
      logSync('webhook', 'system', 'error', 'Rejected webhook with invalid HMAC signature.', 0);
      return res.status(401).json({ error: 'Invalid webhook signature.' });
    }

    const topic = String(req.headers['x-wc-webhook-topic'] || '').toLowerCase();
    const payload = (req.body || {}) as Record<string, unknown>;

    if (topic === 'product.created' || topic === 'product.updated') {
      upsertWcProductLocally(payload);
      logSync('webhook', 'products', 'success', `Webhook ${topic}: ${String(payload.name || payload.id)}`, 1);
    } else if (topic === 'product.deleted') {
      const wcId = String(payload.id || '');
      const mapped = wcId
        ? (db
            .prepare("SELECT local_id FROM woocommerce_entity_map WHERE local_type = 'product' AND wc_id = ?")
            .get(wcId) as { local_id: string } | undefined)
        : undefined;
      if (mapped?.local_id) {
        db.prepare('DELETE FROM products WHERE id = ?').run(mapped.local_id);
        db.prepare("DELETE FROM woocommerce_entity_map WHERE local_type = 'product' AND local_id = ?").run(
          mapped.local_id
        );
      }
      logSync('webhook', 'products', 'success', `Webhook product.deleted #${wcId}`, 1);
    } else if (topic === 'order.updated' || topic === 'order.created') {
      const wcOrderId = String(payload.id || '');
      const localStatus = mapWcSlugToLocalStatus(String(payload.status || 'processing'));
      const mapped = wcOrderId
        ? (db
            .prepare("SELECT local_id FROM woocommerce_entity_map WHERE local_type = 'order' AND wc_id = ?")
            .get(wcOrderId) as { local_id: string } | undefined)
        : undefined;
      if (mapped?.local_id) {
        db.prepare('UPDATE orders SET status = ? WHERE order_id = ?').run(localStatus, mapped.local_id);
        broadcastOrderEvent('order:updated', { orderId: mapped.local_id, status: localStatus });
      }
      logSync('webhook', 'orders', 'success', `Webhook ${topic} #${wcOrderId} -> ${localStatus}`, 1);
    }

    return res.json({ ok: true, topic: topic || 'ping' });
  });

  /* -------------------- WOOCOMMERCE-COMPATIBLE REST API v3 ---------------- */
  app.get('/api/wc/v3/system_status', requireWcAuth, (_req: Request, res: Response) => {
    const shippingTax = getShippingTaxConfig();
    const productCount = (db.prepare('SELECT COUNT(*) as c FROM products').get() as { c: number }).c;
    const orderCount = (db.prepare('SELECT COUNT(*) as c FROM orders').get() as { c: number }).c;
    return res.json({
      environment: {
        site_name: 'Karar Matab Herbal Store',
        wc_api_version: 'v3-compatible',
        runtime: `Node.js ${process.version}`,
        live_wp_connected: getWooEnvConfig().configured,
      },
      settings: {
        api_enabled: true,
        currency: shippingTax.currency,
        currency_symbol: shippingTax.currencySymbol,
        taxes_enabled: shippingTax.taxEnabled,
        tax_rate_percent: shippingTax.taxRatePercent,
      },
      counts: {
        products: productCount,
        orders: orderCount,
      },
    });
  });

  app.get('/api/wc/v3/products/categories', requireWcAuth, (_req: Request, res: Response) => {
    const rows = db
      .prepare('SELECT category, COUNT(*) as count FROM products GROUP BY category ORDER BY count DESC')
      .all() as Array<{ category: string; count: number }>;
    return res.json(
      rows.map((r, idx) => ({
        id: idx + 1,
        name: r.category,
        slug: slugify(r.category),
        count: r.count,
      }))
    );
  });

  app.get('/api/wc/v3/products', requireWcAuth, (req: Request, res: Response) => {
    const perPage = Math.min(100, Math.max(1, Number(req.query.per_page) || 50));
    const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
    const rows = db.prepare('SELECT * FROM products ORDER BY created_at DESC').all() as Array<
      Record<string, unknown>
    >;
    let items = rows.map((r) => rowToProduct(r));
    if (search) {
      items = items.filter(
        (p) =>
          p.name.toLowerCase().includes(search) ||
          (p.sku || '').toLowerCase().includes(search) ||
          p.category.toLowerCase().includes(search)
      );
    }
    return res.json(items.slice(0, perPage).map(productToWooJson));
  });

  app.get('/api/wc/v3/products/:id', requireWcAuth, (req: Request, res: Response) => {
    const id = String(req.params.id || '').trim();
    const row = db
      .prepare('SELECT * FROM products WHERE id = ? OR UPPER(sku) = UPPER(?) LIMIT 1')
      .get(id, id) as Record<string, unknown> | undefined;
    if (!row) {
      return res.status(404).json({ code: 'woocommerce_rest_product_invalid_id', message: 'Invalid product ID.' });
    }
    return res.json(productToWooJson(rowToProduct(row)));
  });

  app.get('/api/wc/v3/orders', requireWcAuth, (req: Request, res: Response) => {
    const perPage = Math.min(100, Math.max(1, Number(req.query.per_page) || 50));
    const currency = getShippingTaxConfig().currency;
    const rows = db.prepare('SELECT * FROM orders ORDER BY created_at DESC LIMIT ?').all(perPage) as Array<
      Record<string, unknown>
    >;
    return res.json(rows.map((r) => orderRowToWooJson(r, safeJsonParse, currency)));
  });

  app.get('/api/wc/v3/orders/:id', requireWcAuth, (req: Request, res: Response) => {
    const id = String(req.params.id || '').trim();
    const row = db
      .prepare('SELECT * FROM orders WHERE UPPER(order_id) = UPPER(?) LIMIT 1')
      .get(id) as Record<string, unknown> | undefined;
    if (!row) {
      return res.status(404).json({ code: 'woocommerce_rest_shop_order_invalid_id', message: 'Invalid order ID.' });
    }
    return res.json(orderRowToWooJson(row, safeJsonParse, getShippingTaxConfig().currency));
  });

  app.put('/api/wc/v3/orders/:id', requireWcAuth, (req: Request, res: Response) => {
    const id = String(req.params.id || '').trim();
    const rawStatus = typeof req.body?.status === 'string' ? req.body.status.trim() : '';
    const mapped = mapWcSlugToLocalStatus(rawStatus);
    const existing = db
      .prepare('SELECT * FROM orders WHERE UPPER(order_id) = UPPER(?) LIMIT 1')
      .get(id) as Record<string, unknown> | undefined;
    if (!existing) {
      return res.status(404).json({ code: 'woocommerce_rest_shop_order_invalid_id', message: 'Invalid order ID.' });
    }
    db.prepare('UPDATE orders SET status = ? WHERE order_id = ?').run(mapped, String(existing.order_id));
    broadcastOrderEvent('order:updated', { orderId: String(existing.order_id), status: mapped });
    const updated = db
      .prepare('SELECT * FROM orders WHERE order_id = ? LIMIT 1')
      .get(String(existing.order_id)) as Record<string, unknown>;
    return res.json(orderRowToWooJson(updated, safeJsonParse, getShippingTaxConfig().currency));
  });

  app.get('/api/wc/v3/customers', requireWcAuth, (_req: Request, res: Response) => {
    const rows = db
      .prepare(
        `SELECT customer_name, email, phone, city, address, country, COUNT(*) as orders_count, SUM(total) as total_spent, MAX(created_at) as last_order
         FROM orders
         GROUP BY COALESCE(NULLIF(LOWER(email), ''), phone)
         ORDER BY total_spent DESC
         LIMIT 100`
      )
      .all() as Array<Record<string, unknown>>;
    return res.json(
      rows.map((r, idx) => ({
        id: idx + 1,
        email: String(r.email || ''),
        first_name: String(r.customer_name || '').split(' ')[0] || '',
        last_name: String(r.customer_name || '').split(' ').slice(1).join(' '),
        orders_count: Number(r.orders_count || 0),
        total_spent: String(Number(r.total_spent || 0).toFixed(2)),
        billing: {
          phone: String(r.phone || ''),
          city: String(r.city || ''),
          address_1: String(r.address || ''),
          country: String(r.country || 'PK'),
        },
        date_modified: String(r.last_order || ''),
      }))
    );
  });

  app.get('/api/wc/v3/coupons', requireWcAuth, (_req: Request, res: Response) => {
    const row = db
      .prepare('SELECT value_json FROM store_settings WHERE key = ?')
      .get('coupons') as { value_json: string } | undefined;
    const saved = safeJsonParse<Array<Record<string, unknown>>>(row?.value_json, [
      { id: 'c1', code: 'HIKMAT10', discountType: 'percentage', discountValue: 10, minOrderAmount: 1500, usageCount: 14, isActive: true },
      { id: 'c2', code: 'KARAR200', discountType: 'fixed', discountValue: 200, minOrderAmount: 2000, usageCount: 9, isActive: true },
    ]);
    return res.json(
      saved.map((c) => ({
        id: String(c.id || ''),
        code: String(c.code || ''),
        discount_type: c.discountType === 'percentage' ? 'percent' : 'fixed_cart',
        amount: String(Number(c.discountValue || 0)),
        minimum_amount: String(Number(c.minOrderAmount || 0)),
        usage_count: Number(c.usageCount || 0),
        status: c.isActive === false ? 'draft' : 'publish',
      }))
    );
  });

  app.get('/api/wc/v3/reports/sales', requireWcAuth, (_req: Request, res: Response) => {
    const totals = db
      .prepare(
        `SELECT COUNT(*) as total_orders, COALESCE(SUM(total), 0) as total_sales, COALESCE(SUM(tax), 0) as total_tax, COALESCE(SUM(shipping_fee), 0) as total_shipping, COALESCE(SUM(discount), 0) as total_discount
         FROM orders WHERE status NOT IN ('Cancelled', 'Refunded', 'Failed')`
      )
      .get() as Record<string, number>;
    const totalSales = Number(totals.total_sales || 0);
    const totalTax = Number(totals.total_tax || 0);
    const totalShipping = Number(totals.total_shipping || 0);
    const netSales = Math.max(0, totalSales - totalTax - totalShipping);
    return res.json([
      {
        total_sales: totalSales.toFixed(2),
        net_sales: netSales.toFixed(2),
        average_sales: totals.total_orders > 0 ? (totalSales / totals.total_orders).toFixed(2) : '0.00',
        total_orders: Number(totals.total_orders || 0),
        total_tax: totalTax.toFixed(2),
        total_shipping: totalShipping.toFixed(2),
        total_discount: Number(totals.total_discount || 0).toFixed(2),
      },
    ]);
  });

  app.get('/api/wc/v3/shipping/zones', requireWcAuth, (_req: Request, res: Response) => {
    const st = getShippingTaxConfig();
    return res.json([
      {
        id: 1,
        name: 'Pakistan Nationwide',
        methods: [
          {
            id: 'flat_rate',
            title: 'Standard Courier (Flat Rate)',
            enabled: true,
            cost: st.flatRateFee,
          },
          {
            id: 'free_shipping',
            title: `Free Shipping (Orders >= ${st.currencySymbol} ${st.freeShippingMin})`,
            enabled: st.freeShippingMin > 0,
            min_amount: st.freeShippingMin,
          },
          {
            id: 'express_shipping',
            title: 'Express 24h Delivery',
            enabled: st.expressFee > 0,
            cost: st.expressFee,
          },
        ],
      },
    ]);
  });

  return {
    getShippingTaxConfig,
    pushOrderToWooIfConfigured: (orderRow: Record<string, unknown>) => {
      const cfg = getWooEnvConfig();
      const st = getShippingTaxConfig();
      if (!cfg.configured || !st.enableAutoOrderPush) return;
      void pushOrderToWoo(orderRow).catch(() => {
        // non-blocking background sync
      });
    },
  };
}
