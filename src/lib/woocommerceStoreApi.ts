import { Product, WcCurrencyConfig, setWcCurrencyConfig } from '../data/products';
import type { CategoryRecord } from './supabaseService';
import type { CartItem, PlacedOrder } from '../components/StoreModals';

const CART_TOKEN_STORAGE_KEY = 'karar_matab_wc_cart_token';
const NONCE_STORAGE_KEY = 'karar_matab_wc_nonce';

interface WcStorePrice {
  price?: string;
  regular_price?: string;
  sale_price?: string;
  currency_code?: string;
  currency_symbol?: string;
  currency_minor_unit?: number;
  currency_decimal_separator?: string;
  currency_thousand_separator?: string;
  currency_prefix?: string;
  currency_suffix?: string;
}

interface WcStoreImage {
  src?: string;
  thumbnail?: string;
}

interface WcStoreCategory {
  id: number;
  name: string;
  slug: string;
  description?: string;
  image?: { src?: string } | null;
  count?: number;
}

interface WcStoreAttributeTerm {
  id?: number;
  name?: string;
  slug?: string;
}

interface WcStoreAttribute {
  id?: number;
  name?: string;
  taxonomy?: string;
  has_variations?: boolean;
  terms?: WcStoreAttributeTerm[];
}

interface WcStoreProduct {
  id: number;
  parent?: number;
  name: string;
  slug?: string;
  sku?: string;
  type?: string;
  short_description?: string;
  description?: string;
  on_sale?: boolean;
  prices?: WcStorePrice;
  average_rating?: string;
  review_count?: number;
  images?: WcStoreImage[];
  categories?: WcStoreCategory[];
  attributes?: WcStoreAttribute[];
  variation?: string;
  is_in_stock?: boolean;
  is_purchasable?: boolean;
  low_stock_remaining?: number | null;
  stock_availability?: { text?: string; class?: string };
  add_to_cart?: {
    text?: string;
    minimum?: number;
    maximum?: number;
    multiple_of?: number;
  };
}

export interface WcProductVariation {
  id: number;
  parentId: number;
  sku: string;
  price: number;
  originalPrice?: number;
  image?: string;
  isInStock: boolean;
  isPurchasable: boolean;
  stockStatus: string;
  stockQty: number;
  maxQty: number;
  label: string;
  attributes: Array<{ attribute: string; value: string }>;
}

export interface WcShippingRate {
  packageId: number;
  rateId: string;
  name: string;
  description: string;
  price: number;
  selected: boolean;
}

export interface WcCartCoupon {
  code: string;
  discountTotal: number;
}

export interface WcCartTotals {
  subtotal: number;
  discount: number;
  shipping: number;
  tax: number;
  total: number;
  currencyCode: string;
  currencySymbol: string;
}

export interface WcPaymentMethodInfo {
  id: string;
  title: string;
  description: string;
}

export interface WcCartState {
  items: CartItem[];
  itemsCount: number;
  totals: WcCartTotals;
  coupons: WcCartCoupon[];
  shippingRates: WcShippingRate[];
  paymentMethods: string[];
  needsPayment: boolean;
  needsShipping: boolean;
}

interface WcRawCartItem {
  key: string;
  id: number;
  type?: string;
  quantity: number;
  name: string;
  short_description?: string;
  images?: WcStoreImage[];
  prices?: WcStorePrice;
  totals?: {
    line_subtotal?: string;
    line_total?: string;
    currency_minor_unit?: number;
  };
  variation?: Array<{ attribute?: string; value?: string }>;
  quantity_limits?: {
    minimum?: number;
    maximum?: number;
    multiple_of?: number;
  };
}

interface WcRawCartResponse {
  items?: WcRawCartItem[];
  items_count?: number;
  needs_payment?: boolean;
  needs_shipping?: boolean;
  payment_methods?: string[];
  coupons?: Array<{
    code?: string;
    totals?: { total_discount?: string; currency_minor_unit?: number };
  }>;
  shipping_rates?: Array<{
    package_id?: number;
    shipping_rates?: Array<{
      rate_id?: string;
      name?: string;
      description?: string;
      price?: string;
      currency_minor_unit?: number;
      selected?: boolean;
    }>;
  }>;
  totals?: {
    total_items?: string;
    total_discount?: string;
    total_shipping?: string;
    total_tax?: string;
    total_price?: string;
    currency_code?: string;
    currency_symbol?: string;
    currency_minor_unit?: number;
    currency_decimal_separator?: string;
    currency_thousand_separator?: string;
    currency_prefix?: string;
    currency_suffix?: string;
  };
}

export interface WcAddressInput {
  firstName: string;
  lastName: string;
  address1: string;
  address2?: string;
  city: string;
  state?: string;
  postcode?: string;
  country: string;
  phone: string;
  email?: string;
}

export interface WcCheckoutResult {
  ok: boolean;
  orderId?: number;
  orderNumber?: string;
  orderKey?: string;
  status?: string;
  paymentMethod?: string;
  paymentRedirectUrl?: string;
  totals?: WcCartTotals;
  error?: string;
  unavailable?: boolean;
}

function readStorage(key: string): string {
  try {
    return typeof window !== 'undefined' ? window.localStorage.getItem(key) || '' : '';
  } catch {
    return '';
  }
}

function writeStorage(key: string, value: string): void {
  try {
    if (typeof window === 'undefined') return;
    if (value) window.localStorage.setItem(key, value);
    else window.localStorage.removeItem(key);
  } catch {
    // ignore storage quota errors
  }
}

function stripHtml(html: string | undefined): string {
  if (!html) return '';
  return html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&#8360;|&#x20a8;/gi, 'Rs.')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function syncCurrencyFromPriceObj(p?: {
  currency_code?: string;
  currency_symbol?: string;
  currency_minor_unit?: number;
  currency_decimal_separator?: string;
  currency_thousand_separator?: string;
  currency_prefix?: string;
  currency_suffix?: string;
}): WcCurrencyConfig | null {
  if (!p || !p.currency_code) return null;
  const decodedSymbol = stripHtml(p.currency_symbol) || p.currency_code;
  const decodedPrefix =
    p.currency_prefix !== undefined ? stripHtml(p.currency_prefix) : `${decodedSymbol} `;
  const cfg: Partial<WcCurrencyConfig> = {
    code: p.currency_code,
    symbol: decodedSymbol === '₨' && p.currency_code.toUpperCase() === 'PKR' ? 'Rs.' : decodedSymbol,
    minorUnit: typeof p.currency_minor_unit === 'number' ? p.currency_minor_unit : 0,
    decimalSeparator: p.currency_decimal_separator || '.',
    thousandSeparator: p.currency_thousand_separator ?? ',',
    prefix:
      decodedPrefix.includes('₨') && p.currency_code.toUpperCase() === 'PKR'
        ? 'Rs. '
        : decodedPrefix || (p.currency_code.toUpperCase() === 'PKR' ? 'Rs. ' : `${decodedSymbol} `),
    suffix: p.currency_suffix !== undefined ? stripHtml(p.currency_suffix) : '',
  };
  setWcCurrencyConfig(cfg);
  return cfg as WcCurrencyConfig;
}

function parseMinorPrice(raw: string | undefined, minorUnit = 2): number {
  if (!raw) return 0;
  const num = Number(raw);
  if (!Number.isFinite(num) || num <= 0) return 0;
  const divisor = Math.pow(10, Math.max(0, Math.min(4, minorUnit)));
  return Math.round((num / divisor) * 100) / 100;
}

function mapWcProductToLocal(raw: WcStoreProduct, index: number): Product {
  syncCurrencyFromPriceObj(raw.prices);
  const minor = raw.prices?.currency_minor_unit ?? 2;
  const currentPrice = parseMinorPrice(raw.prices?.price, minor);
  const regularPrice = parseMinorPrice(raw.prices?.regular_price, minor);
  const salePrice = parseMinorPrice(raw.prices?.sale_price, minor);
  const effectivePrice = currentPrice || salePrice || regularPrice;
  const originalPrice =
    raw.on_sale && regularPrice > effectivePrice ? regularPrice : undefined;

  const images = Array.isArray(raw.images)
    ? raw.images.map((img) => img.src || img.thumbnail || '').filter(Boolean)
    : [];

  const allCategoryNames = Array.isArray(raw.categories)
    ? raw.categories
        .map((c) => stripHtml(c.name) || c.name)
        .filter((name) => name && name.toLowerCase() !== 'uncategorized')
    : [];
  const categoryName = allCategoryNames[0] || 'Herbal Remedies';

  const shortDesc = stripHtml(raw.short_description);
  const fullDesc = stripHtml(raw.description) || shortDesc || `${stripHtml(raw.name) || raw.name} from Karar Matab.`;
  const inStock = raw.is_in_stock !== false;
  const purchasable = raw.is_purchasable !== false;
  const maxLimit =
    typeof raw.add_to_cart?.maximum === 'number' && raw.add_to_cart.maximum > 0
      ? raw.add_to_cart.maximum
      : 99;
  const stockQty = !inStock
    ? 0
    : typeof raw.low_stock_remaining === 'number' && raw.low_stock_remaining >= 0
    ? raw.low_stock_remaining
    : Math.min(maxLimit, 99);

  let badge: string | undefined;
  if (!inStock) badge = 'Out of Stock';
  else if (raw.on_sale && originalPrice) {
    const pct = Math.round(((originalPrice - effectivePrice) / originalPrice) * 100);
    if (pct >= 5) badge = `-${pct}% OFF`;
  } else if (typeof raw.low_stock_remaining === 'number' && raw.low_stock_remaining <= 5 && raw.low_stock_remaining > 0) {
    badge = `Only ${raw.low_stock_remaining} left`;
  }

  const wcAttributes = Array.isArray(raw.attributes)
    ? raw.attributes
        .map((attr) => ({
          name: stripHtml(attr.name) || 'Option',
          taxonomy: attr.taxonomy,
          hasVariations: Boolean(attr.has_variations),
          options: Array.isArray(attr.terms)
            ? attr.terms.map((t) => stripHtml(t.name) || String(t.slug || '')).filter(Boolean)
            : [],
        }))
        .filter((a) => a.options.length > 0)
    : [];

  const specs = wcAttributes.map((a) => ({
    label: a.name,
    value: a.options.join(', '),
  }));

  return {
    id: `wc-${raw.id}`,
    wcProductId: raw.id,
    wcInStock: inStock,
    wcIsPurchasable: purchasable,
    wcLowStockRemaining: raw.low_stock_remaining ?? null,
    wcStockStatus: stripHtml(raw.stock_availability?.text) || (inStock ? 'In stock' : 'Out of stock'),
    wcCurrencyCode: raw.prices?.currency_code || 'PKR',
    wcAttributes: wcAttributes.length > 0 ? wcAttributes : undefined,
    wcAddToCartLimit: raw.add_to_cart
      ? {
          min: raw.add_to_cart.minimum || 1,
          max: maxLimit,
          multipleOf: raw.add_to_cart.multiple_of || 1,
        }
      : undefined,
    categories: allCategoryNames.length > 0 ? allCategoryNames : [categoryName],
    name: stripHtml(raw.name) || raw.name,
    subtitle: shortDesc ? shortDesc.slice(0, 90) : categoryName,
    slug: raw.slug || String(raw.id),
    sku: raw.sku || `WC-${raw.id}`,
    productType: raw.type === 'variable' ? 'variable' : 'simple',
    category: categoryName,
    brand: 'Karar Matab',
    price: effectivePrice,
    originalPrice,
    rating: Number(raw.average_rating) || 0,
    reviewCount: Number(raw.review_count) || 0,
    badge,
    image: images[0] || '/images/cat-pure-herbs.png',
    gallery: images.length > 0 ? images : undefined,
    shortDescription: shortDesc,
    description: fullDesc,
    specifications: specs.length > 0 ? specs : undefined,
    sizes: wcAttributes.find((a) => a.hasVariations)?.options,
    benefits: [
      'Authentic Karar Matab Formulation',
      inStock ? 'In Stock — Ready for Dispatch' : 'Currently Out of Stock',
    ],
    stock: stockQty,
    lowStockThreshold: 5,
    section:
      index < 4 ? 'bestselling-top' : raw.on_sale ? 'super' : 'flash-grid',
    isFeatured: index < 6,
  };
}

function mapWcCategoryToLocal(raw: WcStoreCategory, idx: number): CategoryRecord {
  return {
    id: raw.slug || `wc-cat-${raw.id}`,
    name: stripHtml(raw.name) || raw.name,
    slug: raw.slug,
    description: stripHtml(raw.description),
    image: raw.image?.src || '',
    productCount: typeof raw.count === 'number' ? raw.count : 0,
    displayOrder: idx + 1,
  };
}

function mapWcCartResponse(raw: WcRawCartResponse): WcCartState {
  syncCurrencyFromPriceObj(raw.totals);
  const minor = raw.totals?.currency_minor_unit ?? 2;

  const items: CartItem[] = Array.isArray(raw.items)
    ? raw.items.map((it) => {
        const itMinor = it.prices?.currency_minor_unit ?? minor;
        const unitPrice = parseMinorPrice(it.prices?.price, itMinor);
        const regularPrice = parseMinorPrice(it.prices?.regular_price, itMinor);
        const variationAttrs = Array.isArray(it.variation)
          ? it.variation
              .filter((v) => v?.attribute && v?.value)
              .map((v) => ({
                attribute: stripHtml(v.attribute),
                value: stripHtml(v.value),
              }))
          : [];
        const variationLabel = variationAttrs.map((v) => `${v.attribute}: ${v.value}`).join(' · ');

        return {
          id: `wc-item-${it.id}-${it.key}`,
          name: stripHtml(it.name) || it.name,
          subtitle: variationLabel || stripHtml(it.short_description) || undefined,
          price: unitPrice,
          originalPrice: regularPrice > unitPrice ? regularPrice : undefined,
          image: it.images?.[0]?.src || it.images?.[0]?.thumbnail || '/images/cat-pure-herbs.png',
          quantity: Math.max(1, Number(it.quantity) || 1),
          wcProductId: it.id,
          wcCartItemKey: it.key,
          wcVariationLabel: variationLabel || undefined,
          wcAttributes: variationAttrs.length > 0 ? variationAttrs : undefined,
          maxStock:
            typeof it.quantity_limits?.maximum === 'number' && it.quantity_limits.maximum > 0
              ? it.quantity_limits.maximum
              : undefined,
        };
      })
    : [];

  const shippingRates: WcShippingRate[] = [];
  if (Array.isArray(raw.shipping_rates)) {
    for (const pkg of raw.shipping_rates) {
      const packageId = typeof pkg.package_id === 'number' ? pkg.package_id : 0;
      if (Array.isArray(pkg.shipping_rates)) {
        for (const r of pkg.shipping_rates) {
          if (!r.rate_id) continue;
          shippingRates.push({
            packageId,
            rateId: r.rate_id,
            name: stripHtml(r.name) || r.rate_id,
            description: stripHtml(r.description),
            price: parseMinorPrice(r.price, r.currency_minor_unit ?? minor),
            selected: Boolean(r.selected),
          });
        }
      }
    }
  }

  const coupons: WcCartCoupon[] = Array.isArray(raw.coupons)
    ? raw.coupons
        .filter((c) => c?.code)
        .map((c) => ({
          code: String(c.code).toUpperCase(),
          discountTotal: parseMinorPrice(c.totals?.total_discount, c.totals?.currency_minor_unit ?? minor),
        }))
    : [];

  const totals: WcCartTotals = {
    subtotal: parseMinorPrice(raw.totals?.total_items, minor),
    discount: parseMinorPrice(raw.totals?.total_discount, minor),
    shipping: parseMinorPrice(raw.totals?.total_shipping, minor),
    tax: parseMinorPrice(raw.totals?.total_tax, minor),
    total: parseMinorPrice(raw.totals?.total_price, minor),
    currencyCode: raw.totals?.currency_code || 'PKR',
    currencySymbol: stripHtml(raw.totals?.currency_symbol) || 'Rs.',
  };

  return {
    items,
    itemsCount: typeof raw.items_count === 'number' ? raw.items_count : items.reduce((s, i) => s + i.quantity, 0),
    totals,
    coupons,
    shippingRates,
    paymentMethods: Array.isArray(raw.payment_methods) ? raw.payment_methods.filter(Boolean) : [],
    needsPayment: raw.needs_payment !== false,
    needsShipping: raw.needs_shipping !== false,
  };
}

async function wcProxyRequest(
  path: string,
  options: { method?: 'GET' | 'POST'; body?: Record<string, unknown> } = {}
): Promise<{
  ok: boolean;
  status: number;
  data: unknown;
  headers?: Headers;
  unavailable?: boolean;
  notConfigured?: boolean;
  error?: string;
}> {
  const method = options.method || 'GET';
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };
  if (method === 'POST') {
    headers['Content-Type'] = 'application/json';
  }

  const cartToken = readStorage(CART_TOKEN_STORAGE_KEY);
  if (cartToken) headers['Cart-Token'] = cartToken;

  const nonce = readStorage(NONCE_STORAGE_KEY);
  if (nonce) {
    headers['Nonce'] = nonce;
    headers['X-WC-Store-API-Nonce'] = nonce;
  }

  try {
    const res = await fetch(`/api/wc-store/${path.replace(/^\/+/, '')}`, {
      method,
      headers,
      body: method === 'POST' ? JSON.stringify(options.body || {}) : undefined,
      cache: 'no-store',
    });

    const nextCartToken = res.headers.get('Cart-Token');
    if (nextCartToken) writeStorage(CART_TOKEN_STORAGE_KEY, nextCartToken);

    const nextNonce =
      res.headers.get('Nonce') || res.headers.get('X-WC-Store-API-Nonce');
    if (nextNonce) writeStorage(NONCE_STORAGE_KEY, nextNonce);

    const data = await res.json().catch(() => null);
    const code = (data as { code?: string } | null)?.code || '';

    if (res.status === 503 && (code === 'WC_NOT_CONFIGURED' || code === 'WC_INVALID_URL')) {
      return {
        ok: false,
        status: res.status,
        data,
        headers: res.headers,
        unavailable: true,
        notConfigured: true,
        error:
          (data as { error?: string } | null)?.error ||
          'WooCommerce Store API is not configured.',
      };
    }

    if (res.status === 404 && code !== 'woocommerce_rest_product_invalid_id') {
      return {
        ok: false,
        status: res.status,
        data,
        headers: res.headers,
        unavailable: true,
        notConfigured: code === '',
        error:
          (data as { error?: string; message?: string } | null)?.error ||
          (data as { message?: string } | null)?.message ||
          'WooCommerce endpoint not found.',
      };
    }

    if (!res.ok) {
      const msg =
        (data as { message?: string; error?: string } | null)?.message ||
        (data as { message?: string; error?: string } | null)?.error ||
        `WooCommerce API error (${res.status}).`;
      return {
        ok: false,
        status: res.status,
        data,
        headers: res.headers,
        unavailable: res.status === 502 || res.status === 504,
        error: stripHtml(msg),
      };
    }

    return { ok: true, status: res.status, data, headers: res.headers };
  } catch {
    return {
      ok: false,
      status: 0,
      data: null,
      unavailable: true,
      error: 'Unable to connect to WooCommerce Store API.',
    };
  }
}

export async function fetchWcStoreProducts(
  perPage = 100
): Promise<{
  ok: boolean;
  products: Product[];
  unavailable?: boolean;
  notConfigured?: boolean;
  error?: string;
}> {
  const safePerPage = Math.max(1, Math.min(100, perPage));
  const first = await wcProxyRequest(`products?per_page=${safePerPage}&page=1`);
  if (!first.ok) {
    return {
      ok: false,
      products: [],
      unavailable: first.unavailable,
      notConfigured: first.notConfigured,
      error: first.error,
    };
  }

  const allRows: WcStoreProduct[] = Array.isArray(first.data) ? [...(first.data as WcStoreProduct[])] : [];
  const totalPages = Math.min(10, Math.max(1, Number(first.headers?.get('X-WC-TotalPages') || 1) || 1));

  if (totalPages > 1) {
    const restPages = await Promise.all(
      Array.from({ length: totalPages - 1 }, (_, i) =>
        wcProxyRequest(`products?per_page=${safePerPage}&page=${i + 2}`)
      )
    );
    for (const pg of restPages) {
      if (pg.ok && Array.isArray(pg.data)) {
        allRows.push(...(pg.data as WcStoreProduct[]));
      }
    }
  }

  return {
    ok: true,
    products: allRows.map((row, idx) => mapWcProductToLocal(row, idx)),
  };
}

export async function fetchWcProductVariations(
  parentWcProductId: number
): Promise<{ ok: boolean; variations: WcProductVariation[]; error?: string }> {
  const res = await wcProxyRequest(
    `products?type=variation&parent=${encodeURIComponent(String(parentWcProductId))}&per_page=100`
  );
  if (!res.ok) {
    return { ok: false, variations: [], error: res.error };
  }
  const rows = Array.isArray(res.data) ? (res.data as WcStoreProduct[]) : [];
  const variations: WcProductVariation[] = rows.map((raw) => {
    const minor = raw.prices?.currency_minor_unit ?? 2;
    const price = parseMinorPrice(raw.prices?.price, minor) || parseMinorPrice(raw.prices?.regular_price, minor);
    const regularPrice = parseMinorPrice(raw.prices?.regular_price, minor);
    const attrs = Array.isArray(raw.attributes)
      ? raw.attributes
          .map((a) => ({
            attribute: stripHtml(a.name) || a.taxonomy || '',
            value: Array.isArray(a.terms) && a.terms[0]?.name ? stripHtml(a.terms[0].name) : '',
          }))
          .filter((a) => a.attribute && a.value)
      : [];
    const label =
      stripHtml(raw.variation) ||
      attrs.map((a) => a.value).join(' · ') ||
      stripHtml(raw.name) ||
      `Variant #${raw.id}`;
    const inStock = raw.is_in_stock !== false;
    const maxQty =
      typeof raw.add_to_cart?.maximum === 'number' && raw.add_to_cart.maximum > 0
        ? raw.add_to_cart.maximum
        : 99;
    const stockQty = !inStock
      ? 0
      : typeof raw.low_stock_remaining === 'number' && raw.low_stock_remaining >= 0
      ? raw.low_stock_remaining
      : Math.min(maxQty, 99);

    return {
      id: raw.id,
      parentId: parentWcProductId,
      sku: raw.sku || `WC-${raw.id}`,
      price,
      originalPrice: raw.on_sale && regularPrice > price ? regularPrice : undefined,
      image: raw.images?.[0]?.src || raw.images?.[0]?.thumbnail || undefined,
      isInStock: inStock,
      isPurchasable: raw.is_purchasable !== false,
      stockStatus: stripHtml(raw.stock_availability?.text) || (inStock ? 'In stock' : 'Out of stock'),
      stockQty,
      maxQty,
      label,
      attributes: attrs,
    };
  });
  return { ok: true, variations };
}

export async function fetchWcSingleProduct(
  wcProductId: number
): Promise<{ ok: boolean; product?: Product; error?: string }> {
  const res = await wcProxyRequest(`products/${encodeURIComponent(String(wcProductId))}`);
  if (!res.ok || !res.data) {
    return { ok: false, error: res.error };
  }
  return { ok: true, product: mapWcProductToLocal(res.data as WcStoreProduct, 0) };
}

export async function fetchWcStoreCategories(): Promise<{
  ok: boolean;
  categories: CategoryRecord[];
  unavailable?: boolean;
  notConfigured?: boolean;
  error?: string;
}> {
  const res = await wcProxyRequest('products/categories?per_page=100&hide_empty=false');
  if (!res.ok) {
    return {
      ok: false,
      categories: [],
      unavailable: res.unavailable,
      notConfigured: res.notConfigured,
      error: res.error,
    };
  }
  const rows = Array.isArray(res.data) ? (res.data as WcStoreCategory[]) : [];
  return {
    ok: true,
    categories: rows
      .filter((c) => c.slug !== 'uncategorized')
      .map((row, idx) => mapWcCategoryToLocal(row, idx)),
  };
}

export async function ensureWcCartSession(): Promise<{
  ok: boolean;
  cart?: WcCartState;
  rawCart?: WcRawCartResponse;
  error?: string;
}> {
  const res = await wcProxyRequest('cart', { method: 'GET' });
  if (!res.ok) return { ok: false, error: res.error };
  const raw = res.data as WcRawCartResponse;
  return { ok: true, cart: mapWcCartResponse(raw), rawCart: raw };
}

export async function addWcCartItem(
  wcProductId: number,
  quantity = 1,
  variation?: Array<{ attribute: string; value: string }>
): Promise<{ ok: boolean; itemKey?: string; cart?: WcCartState; error?: string }> {
  if (!readStorage(NONCE_STORAGE_KEY)) {
    await ensureWcCartSession();
  }
  const body: Record<string, unknown> = {
    id: wcProductId,
    quantity: Math.max(1, Math.floor(quantity)),
  };
  if (Array.isArray(variation) && variation.length > 0) {
    body.variation = variation;
  }
  const res = await wcProxyRequest('cart/add-item', { method: 'POST', body });
  if (!res.ok) return { ok: false, error: res.error };
  const cart = mapWcCartResponse(res.data as WcRawCartResponse);
  const match = cart.items.find((it) => it.wcProductId === wcProductId);
  return { ok: true, itemKey: match?.wcCartItemKey, cart };
}

export async function updateWcCartItem(
  itemKey: string,
  quantity: number
): Promise<{ ok: boolean; cart?: WcCartState; error?: string }> {
  if (!itemKey) return { ok: false, error: 'Missing WooCommerce cart item key.' };
  if (!readStorage(NONCE_STORAGE_KEY)) await ensureWcCartSession();
  const res = await wcProxyRequest('cart/update-item', {
    method: 'POST',
    body: { key: itemKey, quantity: Math.max(0, Math.floor(quantity)) },
  });
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true, cart: mapWcCartResponse(res.data as WcRawCartResponse) };
}

export async function removeWcCartItem(
  itemKey: string
): Promise<{ ok: boolean; cart?: WcCartState; error?: string }> {
  if (!itemKey) return { ok: false, error: 'Missing WooCommerce cart item key.' };
  if (!readStorage(NONCE_STORAGE_KEY)) await ensureWcCartSession();
  const res = await wcProxyRequest('cart/remove-item', {
    method: 'POST',
    body: { key: itemKey },
  });
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true, cart: mapWcCartResponse(res.data as WcRawCartResponse) };
}

export async function applyWcCoupon(
  code: string
): Promise<{ ok: boolean; cart?: WcCartState; error?: string }> {
  if (!code.trim()) return { ok: false, error: 'Please enter a coupon code.' };
  if (!readStorage(NONCE_STORAGE_KEY)) await ensureWcCartSession();
  const res = await wcProxyRequest('cart/apply-coupon', {
    method: 'POST',
    body: { code: code.trim() },
  });
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true, cart: mapWcCartResponse(res.data as WcRawCartResponse) };
}

export async function removeWcCoupon(
  code: string
): Promise<{ ok: boolean; cart?: WcCartState; error?: string }> {
  if (!readStorage(NONCE_STORAGE_KEY)) await ensureWcCartSession();
  const res = await wcProxyRequest('cart/remove-coupon', {
    method: 'POST',
    body: { code: code.trim() },
  });
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true, cart: mapWcCartResponse(res.data as WcRawCartResponse) };
}

export async function selectWcShippingRate(
  packageId: number,
  rateId: string
): Promise<{ ok: boolean; cart?: WcCartState; error?: string }> {
  if (!readStorage(NONCE_STORAGE_KEY)) await ensureWcCartSession();
  const res = await wcProxyRequest('cart/select-shipping-rate', {
    method: 'POST',
    body: { package_id: packageId, rate_id: rateId },
  });
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true, cart: mapWcCartResponse(res.data as WcRawCartResponse) };
}

export async function updateWcCartCustomer(params: {
  billing: Partial<WcAddressInput>;
  shipping?: Partial<WcAddressInput>;
}): Promise<{ ok: boolean; cart?: WcCartState; error?: string }> {
  if (!readStorage(NONCE_STORAGE_KEY)) await ensureWcCartSession();
  const toWcAddr = (a: Partial<WcAddressInput>) => ({
    first_name: a.firstName || '',
    last_name: a.lastName || '',
    address_1: a.address1 || '',
    address_2: a.address2 || '',
    city: a.city || '',
    state: a.state || '',
    postcode: a.postcode || '',
    country: a.country || 'PK',
    phone: a.phone || '',
    ...(a.email ? { email: a.email } : {}),
  });
  const res = await wcProxyRequest('cart/update-customer', {
    method: 'POST',
    body: {
      billing_address: toWcAddr(params.billing),
      shipping_address: toWcAddr(params.shipping || params.billing),
    },
  });
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true, cart: mapWcCartResponse(res.data as WcRawCartResponse) };
}

export function splitCustomerName(fullName: string): { firstName: string; lastName: string } {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return { firstName: 'Customer', lastName: 'Guest' };
  if (parts.length === 1) return { firstName: parts[0], lastName: parts[0] };
  return {
    firstName: parts[0],
    lastName: parts.slice(1).join(' '),
  };
}

function normalizeCountryCode(country?: string): string {
  const c = String(country || '').trim().toLowerCase();
  if (!c || c === 'pk' || c.includes('pakistan')) return 'PK';
  if (c === 'ae' || c.includes('uae') || c.includes('emirates')) return 'AE';
  if (c === 'us' || c.includes('united states')) return 'US';
  if (c === 'gb' || c === 'uk' || c.includes('united kingdom')) return 'GB';
  return country!.trim().slice(0, 2).toUpperCase();
}

export function formatPaymentMethodLabel(id: string): string {
  switch (String(id || '').toLowerCase()) {
    case 'cod':
      return 'Cash on Delivery (COD)';
    case 'bacs':
      return 'Direct Bank Transfer (BACS)';
    case 'cheque':
      return 'Check / Manual Payment';
    case 'stripe':
      return 'Credit / Debit Card (Stripe)';
    case 'ppcp-gateway':
    case 'paypal':
      return 'PayPal';
    case 'jazzcash':
      return 'JazzCash';
    case 'easypaisa':
      return 'Easypaisa';
    case 'safepay':
      return 'Safepay (Card / Wallet)';
    default:
      return id
        .replace(/[_-]+/g, ' ')
        .replace(/\b\w/g, (m) => m.toUpperCase());
  }
}

export async function createWcOrder(params: {
  customerName: string;
  email?: string;
  phone: string;
  address: string;
  addressLine2?: string;
  city: string;
  state?: string;
  country?: string;
  postalCode?: string;
  billingAddress?: string;
  paymentMethodId?: string;
  note?: string;
  items: CartItem[];
  couponCode?: string;
}): Promise<WcCheckoutResult> {
  const wcItems = params.items.filter(
    (it) => typeof it.wcProductId === 'number' && it.wcProductId > 0
  );
  if (wcItems.length === 0) {
    return {
      ok: false,
      unavailable: true,
      error: 'No WooCommerce products found in your bag.',
    };
  }

  // Ensure a valid session + Nonce exists and verify live cart contents
  const session = await ensureWcCartSession();
  if (!session.ok || !session.cart) {
    return { ok: false, unavailable: true, error: session.error || 'Could not start WooCommerce checkout session.' };
  }

  // Reconcile cart only if local items differ from server cart to avoid redundant requests
  const serverItems = session.cart.items;
  const sameCart =
    serverItems.length === wcItems.length &&
    wcItems.every((it) =>
      serverItems.some((sv) => sv.wcProductId === it.wcProductId && sv.quantity === it.quantity)
    );

  if (!sameCart) {
    for (const existing of serverItems) {
      if (existing.wcCartItemKey) {
        await removeWcCartItem(existing.wcCartItemKey);
      }
    }
    for (const item of wcItems) {
      const targetId = item.wcVariationId || item.wcProductId!;
      const added = await addWcCartItem(targetId, item.quantity, item.wcAttributes);
      if (!added.ok) {
        return {
          ok: false,
          error: added.error || `Could not add "${item.name}" to WooCommerce checkout.`,
        };
      }
    }
  }

  if (params.couponCode) {
    const alreadyApplied = session.cart.coupons.some(
      (c) => c.code.toLowerCase() === params.couponCode!.toLowerCase()
    );
    if (!alreadyApplied) {
      await applyWcCoupon(params.couponCode);
    }
  }

  const { firstName, lastName } = splitCustomerName(params.customerName);
  const countryCode = normalizeCountryCode(params.country);
  const shippingAddr = {
    first_name: firstName,
    last_name: lastName,
    address_1: params.address.trim(),
    address_2: (params.addressLine2 || '').trim(),
    city: params.city.trim(),
    state: (params.state || '').trim(),
    postcode: (params.postalCode || '').trim(),
    country: countryCode,
    phone: params.phone.trim(),
  };
  const billingAddr = {
    ...shippingAddr,
    address_1: (params.billingAddress || params.address).trim(),
    email: (params.email || '').trim() || `guest-${Date.now()}@kararmatab.com`,
  };

  const chosenPaymentId = (params.paymentMethodId || 'cod').trim() || 'cod';
  const checkoutRes = await wcProxyRequest('checkout', {
    method: 'POST',
    body: {
      billing_address: billingAddr,
      shipping_address: shippingAddr,
      payment_method: chosenPaymentId,
      customer_note: (params.note || 'Order placed via Karar Matab storefront').trim(),
    },
  });

  if (!checkoutRes.ok) {
    return {
      ok: false,
      unavailable: checkoutRes.unavailable,
      error: checkoutRes.error || 'WooCommerce checkout could not be completed.',
    };
  }

  const payload = checkoutRes.data as {
    order_id?: number;
    order_number?: string;
    order_key?: string;
    status?: string;
    payment_method?: string;
    payment_result?: {
      payment_status?: string;
      redirect_url?: string;
    };
  };

  // Validate redirect_url strictly to HTTPS before passing to UI
  let safeRedirectUrl: string | undefined;
  const rawRedirect = payload.payment_result?.redirect_url;
  if (typeof rawRedirect === 'string' && rawRedirect.trim()) {
    try {
      const u = new URL(rawRedirect.trim());
      if (u.protocol === 'https:') safeRedirectUrl = u.toString();
    } catch {
      safeRedirectUrl = undefined;
    }
  }

  // Clear local WC cart token so the next order begins with a clean empty cart
  writeStorage(CART_TOKEN_STORAGE_KEY, '');

  return {
    ok: true,
    orderId: payload.order_id,
    orderNumber: payload.order_number || (payload.order_id ? String(payload.order_id) : undefined),
    orderKey: payload.order_key,
    status: payload.status || 'processing',
    paymentMethod: payload.payment_method || chosenPaymentId,
    paymentRedirectUrl: safeRedirectUrl,
  };
}

export async function createWcCodOrder(params: {
  customerName: string;
  email?: string;
  phone: string;
  address: string;
  city: string;
  country?: string;
  postalCode?: string;
  note?: string;
  items: CartItem[];
}): Promise<WcCheckoutResult> {
  return createWcOrder({ ...params, paymentMethodId: 'cod' });
}

export async function fetchMyWcOrders(bearerToken: string): Promise<{
  ok: boolean;
  orders: PlacedOrder[];
  restNotConfigured?: boolean;
  error?: string;
}> {
  if (!bearerToken) return { ok: false, orders: [], error: 'Sign in required.' };
  try {
    const res = await fetch('/api/wc-orders?mine=1', {
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${bearerToken}`,
      },
      cache: 'no-store',
    });
    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      code?: string;
      orders?: PlacedOrder[];
      error?: string;
    } | null;

    if (!res.ok) {
      return {
        ok: false,
        orders: [],
        restNotConfigured: res.status === 503 || data?.code === 'WC_REST_NOT_CONFIGURED',
        error: data?.error || `Could not load WooCommerce orders (${res.status}).`,
      };
    }
    return { ok: true, orders: Array.isArray(data?.orders) ? data!.orders! : [] };
  } catch {
    return { ok: false, orders: [], error: 'Unable to reach order lookup service.' };
  }
}

export async function trackWcOrder(
  orderId: string,
  auth: { email?: string; orderKey?: string }
): Promise<{
  ok: boolean;
  order?: PlacedOrder;
  restNotConfigured?: boolean;
  error?: string;
}> {
  const cleanId = orderId.replace(/^#/, '').replace(/^wc-/i, '').trim();
  if (!cleanId || !/^\d+$/.test(cleanId)) {
    return { ok: false, error: 'Enter a numeric WooCommerce order number.' };
  }
  const qs = new URLSearchParams({ order_id: cleanId });
  if (auth.email) qs.set('email', auth.email.trim());
  if (auth.orderKey) qs.set('order_key', auth.orderKey.trim());

  try {
    const res = await fetch(`/api/wc-orders?${qs.toString()}`, {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    });
    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      code?: string;
      order?: PlacedOrder;
      error?: string;
    } | null;

    if (!res.ok) {
      return {
        ok: false,
        restNotConfigured: res.status === 503 || data?.code === 'WC_REST_NOT_CONFIGURED',
        error: data?.error || `Order lookup failed (${res.status}).`,
      };
    }
    return { ok: true, order: data?.order };
  } catch {
    return { ok: false, error: 'Unable to reach order tracking service.' };
  }
}
