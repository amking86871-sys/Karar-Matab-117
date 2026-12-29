import type { Product } from '../data/products';
import type { CategoryRecord } from './supabaseService';
import type { CartItem } from '../components/StoreModals';

const CART_TOKEN_STORAGE_KEY = 'karar_matab_wc_cart_token';
const NONCE_STORAGE_KEY = 'karar_matab_wc_nonce';

interface WcStorePrice {
  price?: string;
  regular_price?: string;
  sale_price?: string;
  currency_minor_unit?: number;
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

interface WcStoreProduct {
  id: number;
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
  is_in_stock?: boolean;
  is_purchasable?: boolean;
  low_stock_remaining?: number | null;
  stock_availability?: { text?: string; class?: string };
  add_to_cart?: { text?: string };
}

interface WcCartItem {
  key: string;
  id: number;
  quantity: number;
  name: string;
}

interface WcCartResponse {
  items?: WcCartItem[];
  items_count?: number;
  totals?: {
    total_price?: string;
    currency_minor_unit?: number;
  };
}

export interface WcCheckoutResult {
  ok: boolean;
  orderId?: number;
  orderNumber?: string;
  status?: string;
  paymentMethod?: string;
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
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function parseMinorPrice(raw: string | undefined, minorUnit = 2): number {
  if (!raw) return 0;
  const num = Number(raw);
  if (!Number.isFinite(num) || num <= 0) return 0;
  const divisor = Math.pow(10, Math.max(0, Math.min(4, minorUnit)));
  return Math.round((num / divisor) * 100) / 100;
}

function mapWcProductToLocal(raw: WcStoreProduct, index: number): Product {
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

  const firstCat = raw.categories?.[0];
  const categoryName = firstCat?.name || 'Pure Raw Herbs';
  const shortDesc = stripHtml(raw.short_description);
  const fullDesc = stripHtml(raw.description) || shortDesc || `${raw.name} from Karar Matab.`;
  const inStock = raw.is_in_stock !== false;
  const stockQty =
    !inStock
      ? 0
      : typeof raw.low_stock_remaining === 'number' && raw.low_stock_remaining >= 0
      ? raw.low_stock_remaining
      : 25;

  let badge: string | undefined;
  if (!inStock) badge = 'Out of Stock';
  else if (raw.on_sale && originalPrice) {
    const pct = Math.round(((originalPrice - effectivePrice) / originalPrice) * 100);
    if (pct >= 5) badge = `-${pct}% OFF`;
  } else if (stockQty <= 5 && stockQty > 0) {
    badge = `Only ${stockQty} left`;
  }

  return {
    id: `wc-${raw.id}`,
    wcProductId: raw.id,
    wcInStock: inStock,
    wcStockStatus: raw.stock_availability?.text || (inStock ? 'In stock' : 'Out of stock'),
    name: raw.name,
    subtitle: shortDesc ? shortDesc.slice(0, 80) : categoryName,
    slug: raw.slug || String(raw.id),
    sku: raw.sku || `WC-${raw.id}`,
    productType: raw.type === 'variable' ? 'variable' : 'simple',
    category: categoryName,
    brand: 'Karar Matab',
    price: effectivePrice,
    originalPrice,
    rating: Number(raw.average_rating) || 4.8,
    reviewCount: Number(raw.review_count) || 0,
    badge,
    image: images[0] || '/images/cat-pure-herbs.png',
    gallery: images.length > 0 ? images : undefined,
    shortDescription: shortDesc,
    description: fullDesc,
    benefits: ['Authentic Karar Matab Formulation', inStock ? 'Ready to Ship Across Pakistan' : 'Currently Out of Stock'],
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

async function wcProxyRequest(
  path: string,
  options: { method?: 'GET' | 'POST'; body?: Record<string, unknown> } = {}
): Promise<{
  ok: boolean;
  status: number;
  data: unknown;
  unavailable?: boolean;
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

    if (res.status === 503 || res.status === 404) {
      return {
        ok: false,
        status: res.status,
        data,
        unavailable: true,
        error:
          (data as { error?: string } | null)?.error ||
          'WooCommerce Store API is not configured.',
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
        unavailable: res.status === 502 || res.status === 504,
        error: stripHtml(msg),
      };
    }

    return { ok: true, status: res.status, data };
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
  error?: string;
}> {
  const res = await wcProxyRequest(
    `products?per_page=${Math.max(1, Math.min(100, perPage))}&page=1`
  );
  if (!res.ok) {
    return {
      ok: false,
      products: [],
      unavailable: res.unavailable,
      error: res.error,
    };
  }
  const rows = Array.isArray(res.data) ? (res.data as WcStoreProduct[]) : [];
  return {
    ok: true,
    products: rows.map((row, idx) => mapWcProductToLocal(row, idx)),
  };
}

export async function fetchWcStoreCategories(): Promise<{
  ok: boolean;
  categories: CategoryRecord[];
  unavailable?: boolean;
  error?: string;
}> {
  const res = await wcProxyRequest('products/categories?per_page=50&hide_empty=false');
  if (!res.ok) {
    return {
      ok: false,
      categories: [],
      unavailable: res.unavailable,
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
  cart?: WcCartResponse;
  error?: string;
}> {
  const res = await wcProxyRequest('cart', { method: 'GET' });
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true, cart: res.data as WcCartResponse };
}

export async function addWcCartItem(
  wcProductId: number,
  quantity = 1
): Promise<{ ok: boolean; itemKey?: string; error?: string }> {
  if (!readStorage(NONCE_STORAGE_KEY)) {
    await ensureWcCartSession();
  }
  const res = await wcProxyRequest('cart/add-item', {
    method: 'POST',
    body: { id: wcProductId, quantity: Math.max(1, Math.floor(quantity)) },
  });
  if (!res.ok) return { ok: false, error: res.error };
  const cart = res.data as WcCartResponse;
  const match = Array.isArray(cart?.items)
    ? cart.items.find((it) => it.id === wcProductId)
    : undefined;
  return { ok: true, itemKey: match?.key };
}

export async function updateWcCartItem(
  itemKey: string,
  quantity: number
): Promise<{ ok: boolean; error?: string }> {
  if (!itemKey) return { ok: false, error: 'Missing WooCommerce cart item key.' };
  const res = await wcProxyRequest('cart/update-item', {
    method: 'POST',
    body: { key: itemKey, quantity: Math.max(0, Math.floor(quantity)) },
  });
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true };
}

export async function removeWcCartItem(
  itemKey: string
): Promise<{ ok: boolean; error?: string }> {
  if (!itemKey) return { ok: false, error: 'Missing WooCommerce cart item key.' };
  const res = await wcProxyRequest('cart/remove-item', {
    method: 'POST',
    body: { key: itemKey },
  });
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true };
}

function splitName(fullName: string): { firstName: string; lastName: string } {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return { firstName: 'Customer', lastName: 'Guest' };
  if (parts.length === 1) return { firstName: parts[0], lastName: parts[0] };
  return {
    firstName: parts[0],
    lastName: parts.slice(1).join(' '),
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
  const wcItems = params.items.filter(
    (it) => typeof it.wcProductId === 'number' && it.wcProductId > 0
  );
  if (wcItems.length === 0) {
    return { ok: false, unavailable: true, error: 'No WooCommerce-linked items in cart.' };
  }

  // Ensure a valid session + Nonce exists and reconcile items into the WC cart
  const session = await ensureWcCartSession();
  if (!session.ok) {
    return { ok: false, unavailable: true, error: session.error };
  }

  const existingItems = Array.isArray(session.cart?.items) ? session.cart!.items! : [];
  for (const existing of existingItems) {
    await removeWcCartItem(existing.key);
  }

  for (const item of wcItems) {
    const added = await addWcCartItem(item.wcProductId!, item.quantity);
    if (!added.ok) {
      return {
        ok: false,
        error: added.error || `Could not add "${item.name}" to WooCommerce checkout.`,
      };
    }
  }

  const { firstName, lastName } = splitName(params.customerName);
  const countryCode =
    !params.country || params.country.toLowerCase().includes('pakistan')
      ? 'PK'
      : params.country.slice(0, 2).toUpperCase();

  const addressObj = {
    first_name: firstName,
    last_name: lastName,
    address_1: params.address.trim(),
    city: params.city.trim(),
    postcode: (params.postalCode || '').trim(),
    country: countryCode,
    phone: params.phone.trim(),
  };

  const checkoutRes = await wcProxyRequest('checkout', {
    method: 'POST',
    body: {
      billing_address: {
        ...addressObj,
        email: (params.email || '').trim() || `guest-${Date.now()}@kararmatab.com`,
      },
      shipping_address: addressObj,
      payment_method: 'cod',
      customer_note: (params.note || 'Order placed via Karar Matab web storefront').trim(),
    },
  });

  if (!checkoutRes.ok) {
    return {
      ok: false,
      unavailable: checkoutRes.unavailable,
      error: checkoutRes.error || 'WooCommerce COD checkout failed.',
    };
  }

  const payload = checkoutRes.data as {
    order_id?: number;
    order_number?: string;
    status?: string;
    payment_method?: string;
  };

  // Clear local WC cart token so the next order starts with a fresh cart session
  writeStorage(CART_TOKEN_STORAGE_KEY, '');

  return {
    ok: true,
    orderId: payload.order_id,
    orderNumber: payload.order_number || (payload.order_id ? String(payload.order_id) : undefined),
    status: payload.status || 'processing',
    paymentMethod: payload.payment_method || 'cod',
  };
}
