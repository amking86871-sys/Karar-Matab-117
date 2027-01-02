import { supabase } from './supabase';
import {
  Product,
  ProductReview,
  StoreConfig,
  ALL_PRODUCTS,
  HEALTH_CATEGORIES,
  DEFAULT_STORE_CONFIG,
  CUSTOMER_REVIEWS_SEED,
} from '../data/products';
import { CartItem, PlacedOrder } from '../components/StoreModals';

export interface ActionResult<T = void> {
  ok: boolean;
  error?: string;
  data?: T;
}

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  role: 'customer' | 'admin';
  avatarUrl?: string;
  defaultAddress?: Record<string, unknown>;
  createdAt?: string;
}

export interface CouponItem {
  id: string;
  code: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  minOrderAmount: number;
  maxDiscount?: number;
  usageLimit: number;
  usageCount: number;
  isActive: boolean;
  expiresAt?: string;
}

export interface ContactMessageItem {
  id: string;
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  status: 'Unread' | 'Replied' | 'Archived';
  createdAt: string;
}

export interface CategoryRecord {
  id: string;
  name: string;
  slug?: string;
  description?: string;
  icon?: string;
  iconType?: string;
  image?: string;
  productCount?: number;
  displayOrder?: number;
}

export function inferCategoryIconType(item: {
  id?: string;
  slug?: string;
  icon?: string;
  iconType?: string;
  name?: string;
}): string {
  const explicit = item.iconType || item.icon;
  if (
    explicit &&
    ['gut', 'joint', 'vitality', 'immunity', 'herbs-img', 'oil', 'leaf'].includes(explicit)
  ) {
    return explicit;
  }
  const haystack = `${item.id || ''} ${item.slug || ''} ${item.name || ''}`.toLowerCase();
  if (haystack.includes('gut') || haystack.includes('piles') || haystack.includes('stomach')) {
    return 'gut';
  }
  if (haystack.includes('joint') || haystack.includes('pain') || haystack.includes('muscle')) {
    return 'joint';
  }
  if (haystack.includes('vitality') || haystack.includes('men')) {
    return 'vitality';
  }
  if (haystack.includes('immunity') || haystack.includes('stamina')) {
    return 'immunity';
  }
  if (haystack.includes('raw herb') || haystack.includes('pure-herb') || haystack.includes('bootiyan')) {
    return 'herbs-img';
  }
  if (haystack.includes('oil')) {
    return 'oil';
  }
  return 'leaf';
}

function mapOrderRow(r: Record<string, unknown>): PlacedOrder {
  const notesStr = r.notes ? String(r.notes) : '';
  const statusStr = (r.status as PlacedOrder['status']) || 'Confirmed';
  const awaitingConfirmation =
    notesStr.includes('Awaiting Admin Confirmation') && statusStr === 'Confirmed';
  return {
    orderId: String(r.order_code || ''),
    customerName: String(r.customer_name || 'Customer'),
    phone: String(r.phone || ''),
    email: r.email ? String(r.email) : undefined,
    country: r.country ? String(r.country) : 'Pakistan',
    city: String(r.city || ''),
    address: String(r.address || ''),
    postalCode: r.postal_code ? String(r.postal_code) : undefined,
    shippingMethod: r.shipping_method ? String(r.shipping_method) : 'Standard Courier',
    paymentMethod: r.payment_method ? String(r.payment_method) : 'Cash on Delivery',
    subtotal: Number(r.subtotal ?? r.total ?? 0),
    discount: Number(r.discount ?? 0),
    tax: Number(r.tax ?? 0),
    shippingFee: Number(r.shipping_fee ?? 0),
    couponCode: r.coupon_code ? String(r.coupon_code) : undefined,
    items: Array.isArray(r.items) ? (r.items as CartItem[]) : [],
    total: Number(r.total ?? 0),
    createdAt: String(r.created_at || new Date().toISOString()),
    updatedAt: r.updated_at ? String(r.updated_at) : undefined,
    trackingNumber: r.tracking_number ? String(r.tracking_number) : undefined,
    courierPartner: r.courier_partner ? String(r.courier_partner) : undefined,
    notes: notesStr || undefined,
    awaitingConfirmation,
    status: statusStr,
  };
}

function mapProductRow(row: Record<string, unknown>): Product {
  return {
    id: String(row.id),
    name: String(row.name),
    subtitle: row.subtitle ? String(row.subtitle) : undefined,
    slug: row.slug ? String(row.slug) : undefined,
    sku: row.sku ? String(row.sku) : undefined,
    barcode: row.barcode ? String(row.barcode) : undefined,
    productType: (row.product_type as Product['productType']) || 'physical',
    category: String(row.category),
    subcategory: row.subcategory ? String(row.subcategory) : undefined,
    brand: row.brand ? String(row.brand) : 'Karar Matab Classical',
    price: Number(row.price),
    originalPrice: row.original_price != null ? Number(row.original_price) : undefined,
    rating: row.rating != null ? Number(row.rating) : 4.8,
    reviewCount: row.review_count != null ? Number(row.review_count) : 0,
    badge: row.badge ? String(row.badge) : undefined,
    image: String(row.image),
    gallery: Array.isArray(row.gallery) ? (row.gallery as string[]) : undefined,
    videoUrl: row.video_url ? String(row.video_url) : undefined,
    shortDescription: row.short_description ? String(row.short_description) : undefined,
    description: String(row.description || ''),
    specifications: Array.isArray(row.specifications)
      ? (row.specifications as Product['specifications'])
      : [],
    sizes: Array.isArray(row.sizes) ? (row.sizes as string[]) : [],
    colors: Array.isArray(row.colors) ? (row.colors as string[]) : [],
    benefits:
      Array.isArray(row.benefits) && row.benefits.length > 0
        ? (row.benefits as string[])
        : ['100% Pure Unani Herbs'],
    stock: row.stock != null ? Number(row.stock) : 25,
    lowStockThreshold: row.low_stock_threshold != null ? Number(row.low_stock_threshold) : 5,
    section: (row.section as Product['section']) || 'flash-grid',
    relatedIds: Array.isArray(row.related_ids) ? (row.related_ids as string[]) : [],
    upsellIds: Array.isArray(row.upsell_ids) ? (row.upsell_ids as string[]) : [],
    crossSellIds: Array.isArray(row.cross_sell_ids) ? (row.cross_sell_ids as string[]) : [],
    isFeatured: Boolean(row.is_featured),
    isNewArrival: Boolean(row.is_new_arrival),
    isTrending: Boolean(row.is_trending),
    createdAt: row.created_at ? String(row.created_at) : undefined,
  };
}

function buildProductPayload(product: Product) {
  return {
    id: product.id,
    name: product.name,
    subtitle: product.subtitle || '',
    slug: product.slug || product.id,
    sku: product.sku || '',
    barcode: product.barcode || '',
    product_type: product.productType || 'physical',
    category: product.category,
    subcategory: product.subcategory || '',
    brand: product.brand || 'Karar Matab Classical',
    price: Number(product.price),
    original_price: product.originalPrice != null ? Number(product.originalPrice) : null,
    rating: product.rating ?? 4.8,
    review_count: product.reviewCount ?? 0,
    badge: product.badge || null,
    image: product.image,
    gallery: product.gallery && product.gallery.length > 0 ? product.gallery : [product.image],
    video_url: product.videoUrl || '',
    short_description: product.shortDescription || '',
    description: product.description || product.name,
    specifications: product.specifications || [],
    sizes: product.sizes || [],
    colors: product.colors || [],
    benefits:
      product.benefits && product.benefits.length > 0
        ? product.benefits
        : ['100% Pure Unani Herbs'],
    stock: product.stock ?? 25,
    low_stock_threshold: product.lowStockThreshold ?? 5,
    section: product.section || 'flash-grid',
    related_ids: product.relatedIds || [],
    upsell_ids: product.upsellIds || [],
    cross_sell_ids: product.crossSellIds || [],
    is_featured: Boolean(product.isFeatured),
    is_new_arrival: Boolean(product.isNewArrival),
    is_trending: Boolean(product.isTrending),
    is_active: true,
    updated_at: new Date().toISOString(),
  };
}

/* -------------------------------------------------------------------------- */
/*                               PROFILES SERVICE                             */
/* -------------------------------------------------------------------------- */
export async function getProfile(userId: string): Promise<UserProfile | null> {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    if (error || !data) return null;
    return {
      id: data.id,
      fullName: data.full_name || 'Member',
      email: data.email || '',
      phone: data.phone || '',
      role: data.role || 'customer',
      avatarUrl: data.avatar_url || '',
      defaultAddress: data.default_address || {},
      createdAt: data.created_at,
    };
  } catch {
    return null;
  }
}

export async function updateProfile(
  userId: string,
  updates: Partial<UserProfile>
): Promise<ActionResult> {
  if (!supabase) return { ok: false, error: 'Supabase client is not configured.' };
  try {
    const payload: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
    if (updates.fullName !== undefined) payload.full_name = updates.fullName;
    if (updates.phone !== undefined) payload.phone = updates.phone;
    if (updates.defaultAddress !== undefined) payload.default_address = updates.defaultAddress;
    if (updates.avatarUrl !== undefined) payload.avatar_url = updates.avatarUrl;

    const { error } = await supabase.from('profiles').update(payload).eq('id', userId);
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Profile update failed.' };
  }
}

export async function getAllCustomers(): Promise<UserProfile[]> {
  if (!supabase) return [];
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false });

    if (error || !data) return [];
    return data.map((d) => ({
      id: d.id,
      fullName: d.full_name || 'Member',
      email: d.email || '',
      phone: d.phone || '',
      role: d.role || 'customer',
      avatarUrl: d.avatar_url || '',
      defaultAddress: d.default_address || {},
      createdAt: d.created_at,
    }));
  } catch {
    return [];
  }
}

/* -------------------------------------------------------------------------- */
/*                               PRODUCTS SERVICE                             */
/* -------------------------------------------------------------------------- */
export async function fetchSupabaseProducts(): Promise<Product[] | null> {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .order('created_at', { ascending: true });

    if (error || !data || data.length === 0) return null;
    return data.map((row) => mapProductRow(row as Record<string, unknown>));
  } catch {
    return null;
  }
}

export async function saveSupabaseProduct(product: Product): Promise<ActionResult<Product>> {
  if (!supabase) return { ok: true, data: product };
  try {
    const payload = buildProductPayload(product);
    const { data, error } = await supabase
      .from('products')
      .upsert(payload, { onConflict: 'id' })
      .select('*')
      .single();
    if (error) {
      console.warn('Supabase product save timeout/error warning:', error.message);
      return { ok: true, data: product };
    }
    return { ok: true, data: data ? mapProductRow(data as Record<string, unknown>) : product };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unexpected product save error.';
    console.warn('Supabase product save fallback due to timeout:', msg);
    return { ok: true, data: product };
  }
}

export async function bulkSaveSupabaseProducts(
  items: Partial<Product>[]
): Promise<ActionResult<{ count: number }>> {
  if (!supabase) return { ok: false, error: 'Supabase client is not configured.' };
  if (!Array.isArray(items) || items.length === 0) {
    return { ok: false, error: 'Provide a non-empty JSON array of product objects.' };
  }
  try {
    const payloads = items.map((item, idx) => {
      const name = String(item.name || `Herbal Remedy ${idx + 1}`).trim();
      const id =
        String(item.id || '').trim() ||
        `km-${Date.now()}-${idx}-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 20)}`;
      const full: Product = {
        id,
        name,
        subtitle: item.subtitle,
        slug: item.slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        sku: item.sku || `KM-${Math.floor(1000 + Math.random() * 9000)}`,
        barcode: item.barcode,
        productType: item.productType || 'physical',
        category: item.category || "Men's Vitality",
        subcategory: item.subcategory,
        brand: item.brand || 'Karar Matab Classical',
        price: Number(item.price || 999),
        originalPrice: item.originalPrice != null ? Number(item.originalPrice) : undefined,
        rating: item.rating ?? 4.8,
        reviewCount: item.reviewCount ?? 0,
        badge: item.badge,
        image: item.image || '/src/assets/images/best_pure_shilajit_1798115738409.jpg',
        gallery: item.gallery,
        shortDescription: item.shortDescription,
        description: item.description || name,
        specifications: item.specifications || [],
        sizes: item.sizes || [],
        colors: item.colors || [],
        benefits:
          Array.isArray(item.benefits) && item.benefits.length > 0
            ? item.benefits
            : ['100% Pure Unani Herbs'],
        stock: item.stock ?? 25,
        lowStockThreshold: item.lowStockThreshold ?? 5,
        section: item.section || 'flash-grid',
        isFeatured: Boolean(item.isFeatured),
        isNewArrival: Boolean(item.isNewArrival),
        isTrending: Boolean(item.isTrending),
      };
      return buildProductPayload(full);
    });

    const { error } = await supabase.from('products').upsert(payloads, { onConflict: 'id' });
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: { count: payloads.length } };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Bulk import failed.' };
  }
}

export async function deleteSupabaseProduct(id: string): Promise<ActionResult> {
  if (!supabase) return { ok: true };
  try {
    const { error } = await supabase.from('products').delete().eq('id', id);
    if (error) {
      console.warn('Supabase product delete timeout/error warning:', error.message);
    }
    return { ok: true };
  } catch (err) {
    return { ok: true };
  }
}

export async function uploadProductImage(
  file: File
): Promise<ActionResult<{ url: string }>> {
  // Convert file to local data URI instantly as robust zero-config fallback
  const toDataUri = (): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

  if (!supabase) {
    const dataUri = await toDataUri();
    return { ok: true, data: { url: dataUri } };
  }

  try {
    const ext = file.name.split('.').pop()?.toLowerCase() || 'png';
    const safeName = file.name.replace(/[^a-zA-Z0-9.-]/g, '-').toLowerCase();
    const path = `products/${Date.now()}-${safeName || `image.${ext}`}`;
    const { error: uploadErr } = await supabase.storage
      .from('product-images')
      .upload(path, file, { cacheControl: '3600', upsert: false });

    if (uploadErr) {
      // Gracefully fallback to local base64 data URI so admin can publish products immediately without bucket config
      const dataUri = await toDataUri();
      return { ok: true, data: { url: dataUri } };
    }

    const { data: pubData } = supabase.storage.from('product-images').getPublicUrl(path);
    if (!pubData?.publicUrl) {
      const dataUri = await toDataUri();
      return { ok: true, data: { url: dataUri } };
    }
    return { ok: true, data: { url: pubData.publicUrl } };
  } catch {
    const dataUri = await toDataUri();
    return { ok: true, data: { url: dataUri } };
  }
}

/* -------------------------------------------------------------------------- */
/*                               ORDERS SERVICE                               */
/* -------------------------------------------------------------------------- */
export async function createSupabaseOrder(
  order: PlacedOrder,
  userId?: string | null
): Promise<ActionResult<{ orderCode: string }>> {
  if (!supabase) return { ok: false, error: 'Supabase client is not configured.' };
  try {
    // 1. Insert into orders table
    const { data: orderData, error: orderErr } = await supabase
      .from('orders')
      .insert({
        order_code: order.orderId,
        user_id: userId ?? null,
        customer_name: order.customerName,
        email: order.email || '',
        phone: order.phone,
        country: order.country || 'Pakistan',
        city: order.city,
        address: order.address,
        postal_code: order.postalCode || '',
        shipping_method: order.shippingMethod || 'Standard Courier',
        payment_method: order.paymentMethod || 'Cash on Delivery',
        payment_status: 'Pending',
        subtotal: order.subtotal ?? order.total,
        discount: order.discount ?? 0,
        tax: order.tax ?? 0,
        shipping_fee: order.shippingFee ?? 0,
        total: order.total,
        coupon_code: order.couponCode || '',
        items: order.items,
        status: order.status || 'Confirmed',
        notes: order.awaitingConfirmation
          ? 'Awaiting Admin Confirmation'
          : order.notes || '',
      })
      .select('id, order_code')
      .single();

    if (orderErr) {
      console.warn('Supabase order insert notice:', orderErr.message);
      return { ok: false, error: orderErr.message };
    }

    const orderRowId = orderData?.id;

    // 2. Insert into order_items table (verify valid product IDs so custom baskets don't trigger FK errors)
    if (orderRowId && Array.isArray(order.items) && order.items.length > 0) {
      const candidateIds = order.items
        .map((it) => (it.id.includes('::') ? it.id.split('::')[0] : it.id))
        .filter((id) => !id.startsWith('basket-'));

      const validProductIds = new Set<string>();
      if (candidateIds.length > 0) {
        const { data: foundProds } = await supabase
          .from('products')
          .select('id')
          .in('id', candidateIds);
        if (Array.isArray(foundProds)) {
          foundProds.forEach((fp) => validProductIds.add(String(fp.id)));
        }
      }

      const itemRows = order.items.map((item) => {
        const baseId = item.id.includes('::') ? item.id.split('::')[0] : item.id;
        return {
          order_id: orderRowId,
          order_code: order.orderId,
          product_id: validProductIds.has(baseId) ? baseId : null,
          product_name: item.name,
          product_image: item.image,
          price: item.price,
          quantity: item.quantity,
          custom_items: item.customItems || [],
        };
      });

      const { error: itemsErr } = await supabase.from('order_items').insert(itemRows);
      if (itemsErr) {
        console.warn('Supabase order_items insert warning:', itemsErr.message);
      }
    }

    // 3. Insert into payments table
    if (orderRowId) {
      const { error: payErr } = await supabase.from('payments').insert({
        order_id: orderRowId,
        order_code: order.orderId,
        user_id: userId ?? null,
        amount: order.total,
        currency: 'PKR',
        payment_method: order.paymentMethod || 'Cash on Delivery',
        status: 'Pending',
      });
      if (payErr) {
        console.warn('Supabase payments insert warning:', payErr.message);
      }
    }

    // 4. Decrement product stock atomically via RPC (fallback to direct update if RPC not yet deployed)
    for (const it of order.items) {
      const prodId = it.id.includes('::') ? it.id.split('::')[0] : it.id;
      if (prodId.startsWith('basket-')) continue;
      try {
        const { error: rpcStockErr } = await supabase.rpc('process_order_stock', {
          p_product_id: prodId,
          p_qty: it.quantity,
        });
        if (rpcStockErr) {
          const { data: p } = await supabase
            .from('products')
            .select('stock')
            .eq('id', prodId)
            .maybeSingle();
          if (p && typeof p.stock === 'number') {
            const nextStock = Math.max(0, p.stock - it.quantity);
            await supabase.from('products').update({ stock: nextStock }).eq('id', prodId);
          }
        }
      } catch {
        // non-blocking
      }
    }

    return { ok: true, data: { orderCode: orderData?.order_code || order.orderId } };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Failed to save order.' };
  }
}

export async function fetchUserOrders(userId: string): Promise<PlacedOrder[]> {
  if (!supabase) return [];
  try {
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error || !data) return [];
    return data.map((r) => mapOrderRow(r as Record<string, unknown>));
  } catch {
    return [];
  }
}

export async function trackSupabaseOrder(orderCode: string): Promise<PlacedOrder | null> {
  const clean = orderCode.trim().replace(/^#/, '').trim();
  if (!supabase || !clean) return null;
  try {
    const { data: rpcData, error: rpcErr } = await supabase.rpc('get_order_by_code', {
      p_order_code: clean,
    });
    if (!rpcErr && rpcData) {
      const row = Array.isArray(rpcData) ? rpcData[0] : rpcData;
      if (row && typeof row === 'object' && 'order_code' in row) {
        return mapOrderRow(row as Record<string, unknown>);
      }
    }

    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .ilike('order_code', clean)
      .maybeSingle();
    if (!error && data) {
      return mapOrderRow(data as Record<string, unknown>);
    }

    const { data: byTracking, error: trackErr } = await supabase
      .from('orders')
      .select('*')
      .ilike('tracking_number', clean)
      .maybeSingle();
    if (!trackErr && byTracking) {
      return mapOrderRow(byTracking as Record<string, unknown>);
    }

    return null;
  } catch {
    return null;
  }
}

export async function fetchAllAdminOrders(): Promise<PlacedOrder[]> {
  if (!supabase) return [];
  try {
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false });

    if (error || !data) return [];
    return data.map((r) => mapOrderRow(r as Record<string, unknown>));
  } catch {
    return [];
  }
}

export async function updateOrderStatus(
  orderCode: string,
  status: string,
  notesText?: string
): Promise<ActionResult> {
  if (!supabase) return { ok: false, error: 'Supabase client is not configured.' };
  try {
    const { data, error } = await supabase
      .from('orders')
      .update({
        status,
        notes: notesText ?? `Confirmed by Admin (${new Date().toLocaleString()})`,
        updated_at: new Date().toISOString(),
      })
      .eq('order_code', orderCode)
      .select('order_code');

    if (error) return { ok: false, error: error.message };
    if (!data || data.length === 0) {
      return { ok: false, error: `Order #${orderCode} not found or admin update denied by RLS.` };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Order status update failed.' };
  }
}

/* -------------------------------------------------------------------------- */
/*                               CART SERVICE                                 */
/* -------------------------------------------------------------------------- */
export async function fetchUserCart(userId: string): Promise<CartItem[]> {
  if (!supabase) return [];
  try {
    const { data, error } = await supabase
      .from('cart_items')
      .select('*')
      .eq('user_id', userId);

    if (error || !data) return [];
    return data.map((c) => ({
      id: c.product_id,
      name: c.name,
      subtitle: c.subtitle || undefined,
      price: Number(c.price),
      originalPrice: c.original_price != null ? Number(c.original_price) : undefined,
      image: c.image,
      quantity: Number(c.quantity) || 1,
      customItems: Array.isArray(c.custom_items) ? c.custom_items : undefined,
    }));
  } catch {
    return [];
  }
}

export async function syncUserCart(userId: string, items: CartItem[]): Promise<void> {
  if (!supabase) return;
  try {
    await supabase.from('cart_items').delete().eq('user_id', userId);
    if (items.length > 0) {
      const records = items.map((it) => ({
        user_id: userId,
        product_id: it.id,
        name: it.name,
        subtitle: it.subtitle || '',
        price: it.price,
        original_price: it.originalPrice ?? null,
        image: it.image,
        quantity: it.quantity,
        custom_items: it.customItems || [],
      }));
      await supabase.from('cart_items').insert(records);
    }
  } catch {
    // non-fatal
  }
}

/* -------------------------------------------------------------------------- */
/*                               WISHLIST SERVICE                             */
/* -------------------------------------------------------------------------- */
export async function fetchUserWishlist(userId: string): Promise<string[]> {
  if (!supabase) return [];
  try {
    const { data, error } = await supabase
      .from('wishlists')
      .select('product_id')
      .eq('user_id', userId);

    if (error || !data) return [];
    return data.map((d) => d.product_id);
  } catch {
    return [];
  }
}

export async function toggleWishlistItem(
  userId: string,
  productId: string,
  shouldAdd: boolean
): Promise<boolean> {
  if (!supabase) return false;
  try {
    if (shouldAdd) {
      const { error } = await supabase.from('wishlists').insert({
        user_id: userId,
        product_id: productId,
      });
      return !error;
    } else {
      const { error } = await supabase
        .from('wishlists')
        .delete()
        .eq('user_id', userId)
        .eq('product_id', productId);
      return !error;
    }
  } catch {
    return false;
  }
}

/* -------------------------------------------------------------------------- */
/*                               REVIEWS SERVICE                              */
/* -------------------------------------------------------------------------- */
export async function fetchReviews(productId?: string): Promise<ProductReview[]> {
  const results: ProductReview[] = [];
  const seen = new Set<string>();
  const normPid = (pid: string) => String(pid || '').trim().toLowerCase().replace(/^wc-/, '');

  const pushUnique = (rev: ProductReview) => {
    if (!rev || !rev.authorName || !rev.comment) return;
    if (productId && normPid(rev.productId) !== normPid(productId)) return;
    const sig = `${normPid(rev.productId)}::${rev.authorName.trim().toLowerCase()}::${rev.comment.trim().toLowerCase()}`;
    if (seen.has(sig)) return;
    seen.add(sig);
    results.push(rev);
  };

  const supaPromise = (async () => {
    if (!supabase) return [] as ProductReview[];
    try {
      const { data, error } = await supabase
        .from('reviews')
        .select('*')
        .order('created_at', { ascending: false });
      if (error || !data) return [] as ProductReview[];
      return data.map((r) => ({
        id: String(r.id),
        productId: String(r.product_id),
        authorName: String(r.author_name),
        rating: Number(r.rating),
        comment: String(r.comment),
        verified: Boolean(r.verified),
        createdAt: String(r.created_at),
      }));
    } catch {
      return [] as ProductReview[];
    }
  })();

  const supaDeletedPromise = (async () => {
    if (!supabase) return [] as string[];
    try {
      const { data } = await supabase
        .from('site_settings')
        .select('value')
        .eq('key', 'store_config')
        .maybeSingle();
      const val = (data?.value || null) as { deletedReviewIds?: unknown } | null;
      if (Array.isArray(val?.deletedReviewIds)) {
        return val.deletedReviewIds.filter(
          (id): id is string => typeof id === 'string' && Boolean(id.trim())
        );
      }
      return [] as string[];
    } catch {
      return [] as string[];
    }
  })();

  const apiPromise = (async () => {
    try {
      const qs = productId ? `?productId=${encodeURIComponent(productId)}` : '';
      const res = await fetch(`/api/reviews${qs}`, { cache: 'no-store' });
      if (!res.ok) return { reviews: [] as ProductReview[], deletedReviewIds: [] as string[] };
      const data = (await res.json()) as {
        reviews?: ProductReview[];
        deletedReviewIds?: string[];
      };
      return {
        reviews: Array.isArray(data?.reviews) ? data.reviews : [],
        deletedReviewIds: Array.isArray(data?.deletedReviewIds) ? data.deletedReviewIds : [],
      };
    } catch {
      return { reviews: [] as ProductReview[], deletedReviewIds: [] as string[] };
    }
  })();

  const [supaList, apiRes, supaDeletedIds] = await Promise.all([
    supaPromise,
    apiPromise,
    supaDeletedPromise,
  ]);
  const deletedSet = new Set<string>([...supaDeletedIds, ...apiRes.deletedReviewIds]);
  for (const r of apiRes.reviews) {
    if (!deletedSet.has(r.id)) pushUnique(r);
  }
  for (const r of supaList) {
    if (!deletedSet.has(r.id)) pushUnique(r);
  }

  results.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  return results;
}

export async function submitReview(review: {
  productId: string;
  authorName: string;
  rating: number;
  comment: string;
  userId?: string;
}): Promise<ActionResult<ProductReview>> {
  let apiSaved: ProductReview | null = null;
  let apiError = '';

  try {
    const res = await fetch('/api/reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        productId: review.productId,
        authorName: review.authorName,
        rating: review.rating,
        comment: review.comment,
      }),
    });
    const payload = (await res.json().catch(() => null)) as {
      ok?: boolean;
      review?: ProductReview;
      error?: string;
    } | null;
    if (res.ok && payload?.review) {
      apiSaved = payload.review;
    } else if (payload?.error) {
      apiError = payload.error;
    }
  } catch {
    // fallback to Supabase below if configured
  }

  let supaSaved: ProductReview | null = null;
  let supaError = '';
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('reviews')
        .insert({
          product_id: review.productId,
          author_name: review.authorName,
          rating: review.rating,
          comment: review.comment,
          user_id: review.userId || null,
          verified: true,
          is_approved: true,
        })
        .select('*')
        .single();

      if (error) {
        supaError = error.message;
      } else if (data) {
        supaSaved = {
          id: data.id,
          productId: data.product_id,
          authorName: data.author_name,
          rating: Number(data.rating),
          comment: data.comment,
          verified: Boolean(data.verified),
          createdAt: data.created_at,
        };
      }
    } catch (err) {
      supaError = err instanceof Error ? err.message : 'Failed to submit review.';
    }
  }

  const saved = apiSaved || supaSaved;
  if (saved) {
    return { ok: true, data: saved };
  }
  return {
    ok: false,
    error: apiError || supaError || 'Could not save review right now. Please try again.',
  };
}

const REVIEW_UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function deleteReview(
  reviewId: string,
  authToken?: string | null
): Promise<ActionResult> {
  const id = String(reviewId || '').trim();
  if (!id) return { ok: false, error: 'Review ID is required.' };

  const isUuid = REVIEW_UUID_RE.test(id);
  let deletedFromSupabase = false;
  let deletedFromServer = false;
  let lastError = '';

  // 1. Delete from Supabase `reviews` table ONLY when ID is a valid UUID
  if (isUuid && supabase) {
    try {
      const { error } = await supabase.from('reviews').delete().eq('id', id);
      if (error) {
        lastError = error.message;
      } else {
        deletedFromSupabase = true;
      }
    } catch (err) {
      lastError = err instanceof Error ? err.message : 'Failed to delete review.';
    }
  }

  // 2. Delete from server API (handles WooCommerce wc-rev-* and local SQLite rev-* reviews + tombstone list)
  if (authToken) {
    try {
      const res = await fetch(`/api/reviews/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.ok) {
        deletedFromServer = true;
      } else if (res.status === 401 || res.status === 403) {
        const d = (await res.json().catch(() => ({}))) as { error?: string };
        lastError = d.error || 'Admin sign-in required to delete reviews.';
      }
    } catch {
      // Fall through if server endpoint is unreachable (e.g. static deployment)
    }
  }

  // For non-UUID reviews (e.g. WooCommerce wc-rev-17), allow caller to persist hidden ID in site_settings
  if (!isUuid) {
    if (deletedFromServer || !lastError) {
      return { ok: true };
    }
    return { ok: false, error: lastError };
  }

  if (deletedFromSupabase || deletedFromServer) {
    return { ok: true };
  }
  return {
    ok: false,
    error: lastError || 'Supabase client is not configured.',
  };
}

/* -------------------------------------------------------------------------- */
/*                               COUPONS SERVICE                              */
/* -------------------------------------------------------------------------- */
export async function validateCoupon(
  code: string,
  subtotal: number
): Promise<{ valid: boolean; discountAmount: number; message: string }> {
  const cleanCode = code.trim().toUpperCase();
  if (!cleanCode) {
    return { valid: false, discountAmount: 0, message: 'Please enter a coupon code.' };
  }

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('coupons')
        .select('*')
        .ilike('code', cleanCode)
        .eq('is_active', true)
        .maybeSingle();

      if (!error && data) {
        if (subtotal < Number(data.min_order_amount || 0)) {
          return {
            valid: false,
            discountAmount: 0,
            message: `Minimum order of Rs. ${data.min_order_amount} required for this coupon.`,
          };
        }
        let discount = 0;
        if (data.discount_type === 'percentage') {
          discount = Math.round((subtotal * Number(data.discount_value)) / 100);
          if (data.max_discount && discount > Number(data.max_discount)) {
            discount = Number(data.max_discount);
          }
        } else {
          discount = Math.min(subtotal, Number(data.discount_value));
        }

        return {
          valid: true,
          discountAmount: discount,
          message: `Coupon "${cleanCode}" applied: Rs. ${discount.toLocaleString()} off!`,
        };
      }
    } catch {
      // fallback to built-in promo codes
    }
  }

  if (cleanCode === 'HIKMAT10') {
    const disc = Math.round(subtotal * 0.1);
    return {
      valid: true,
      discountAmount: disc,
      message: '10% discount applied via HIKMAT10!',
    };
  }
  if (cleanCode === 'KARAR200') {
    if (subtotal < 2000) {
      return {
        valid: false,
        discountAmount: 0,
        message: 'KARAR200 requires a minimum order of Rs. 2,000.',
      };
    }
    return {
      valid: true,
      discountAmount: 200,
      message: 'Rs. 200 flat voucher applied via KARAR200!',
    };
  }
  if (cleanCode === 'FREESHIP') {
    return {
      valid: true,
      discountAmount: 200,
      message: 'Free delivery voucher applied via FREESHIP!',
    };
  }

  return { valid: false, discountAmount: 0, message: 'Invalid or expired coupon code.' };
}

export async function fetchAllCoupons(): Promise<CouponItem[]> {
  if (!supabase) return [];
  try {
    const { data, error } = await supabase
      .from('coupons')
      .select('*')
      .order('created_at', { ascending: false });

    if (error || !data) return [];
    return data.map((c) => ({
      id: c.id,
      code: c.code,
      discountType: c.discount_type,
      discountValue: Number(c.discount_value),
      minOrderAmount: Number(c.min_order_amount || 0),
      maxDiscount: c.max_discount ? Number(c.max_discount) : undefined,
      usageLimit: Number(c.usage_limit || 1000),
      usageCount: Number(c.usage_count || 0),
      isActive: Boolean(c.is_active),
      expiresAt: c.expires_at || undefined,
    }));
  } catch {
    return [];
  }
}

export async function saveCoupon(coupon: {
  code: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  minOrderAmount: number;
  maxDiscount?: number;
}): Promise<ActionResult<CouponItem>> {
  if (!supabase) return { ok: false, error: 'Supabase client is not configured.' };
  try {
    const { data, error } = await supabase
      .from('coupons')
      .upsert(
        {
          code: coupon.code.trim().toUpperCase(),
          discount_type: coupon.discountType,
          discount_value: coupon.discountValue,
          min_order_amount: coupon.minOrderAmount,
          max_discount: coupon.maxDiscount ?? null,
          is_active: true,
        },
        { onConflict: 'code' }
      )
      .select('*')
      .single();

    if (error) {
      console.error('Supabase coupon save error:', error.message);
      return { ok: false, error: error.message };
    }
    return {
      ok: true,
      data: {
        id: data.id,
        code: data.code,
        discountType: data.discount_type,
        discountValue: Number(data.discount_value),
        minOrderAmount: Number(data.min_order_amount || 0),
        maxDiscount: data.max_discount ? Number(data.max_discount) : undefined,
        usageLimit: Number(data.usage_limit || 1000),
        usageCount: Number(data.usage_count || 0),
        isActive: Boolean(data.is_active),
        expiresAt: data.expires_at || undefined,
      },
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Coupon save failed.';
    console.error('Supabase coupon save exception:', msg);
    return { ok: false, error: msg };
  }
}

export async function deleteCoupon(id: string): Promise<ActionResult> {
  if (!supabase) return { ok: false, error: 'Supabase client is not configured.' };
  try {
    const { error } = await supabase.from('coupons').delete().eq('id', id);
    if (error) {
      console.error('Supabase coupon delete error:', error.message);
      return { ok: false, error: error.message };
    }
    return { ok: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Coupon delete failed.';
    console.error('Supabase coupon delete exception:', msg);
    return { ok: false, error: msg };
  }
}

/* -------------------------------------------------------------------------- */
/*                               CONTACT MESSAGES                             */
/* -------------------------------------------------------------------------- */
export async function submitContactMessage(message: {
  name: string;
  email: string;
  phone?: string;
  subject?: string;
  message: string;
}): Promise<ActionResult> {
  if (!supabase) return { ok: false, error: 'Supabase client is not configured.' };
  try {
    const { error } = await supabase.from('contact_messages').insert({
      name: message.name.trim(),
      email: message.email.trim(),
      phone: message.phone?.trim() || '',
      subject: message.subject?.trim() || 'General Inquiry',
      message: message.message.trim(),
      status: 'Unread',
    });
    if (error) {
      console.error('Supabase contact message error:', error.message);
      return { ok: false, error: error.message };
    }
    return { ok: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Contact message save failed.';
    console.error('Supabase contact message exception:', msg);
    return { ok: false, error: msg };
  }
}

export async function fetchAllContactMessages(): Promise<ContactMessageItem[]> {
  if (!supabase) return [];
  try {
    const { data, error } = await supabase
      .from('contact_messages')
      .select('*')
      .order('created_at', { ascending: false });

    if (error || !data) return [];
    return data.map((m) => ({
      id: m.id,
      name: m.name,
      email: m.email,
      phone: m.phone || '',
      subject: m.subject || 'General Inquiry',
      message: m.message,
      status: m.status as ContactMessageItem['status'],
      createdAt: m.created_at,
    }));
  } catch {
    return [];
  }
}

export async function updateContactMessageStatus(
  id: string,
  status: ContactMessageItem['status']
): Promise<ActionResult> {
  if (!supabase) return { ok: false, error: 'Supabase client is not configured.' };
  try {
    const { error } = await supabase
      .from('contact_messages')
      .update({ status })
      .eq('id', id);
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Status update failed.' };
  }
}

/* -------------------------------------------------------------------------- */
/*                               SETTINGS SERVICE                             */
/* -------------------------------------------------------------------------- */
export async function fetchSupabaseSettings(): Promise<StoreConfig | null> {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase
      .from('site_settings')
      .select('value, updated_at')
      .eq('key', 'store_config')
      .maybeSingle();

    if (error || !data?.value) return null;
    const val = data.value as StoreConfig;
    return {
      ...val,
      updatedAt: val.updatedAt || (data.updated_at ? String(data.updated_at) : undefined),
    };
  } catch {
    return null;
  }
}

export async function saveSupabaseSettings(settings: StoreConfig): Promise<ActionResult> {
  if (!supabase) return { ok: false, error: 'Supabase client is not configured.' };
  const stampedAt = settings.updatedAt || new Date().toISOString();
  const payload: StoreConfig = { ...settings, updatedAt: stampedAt };
  try {
    const { error } = await supabase
      .from('site_settings')
      .upsert(
        { key: 'store_config', value: payload, updated_at: stampedAt },
        { onConflict: 'key' }
      );

    if (error) {
      console.error('Supabase settings save error:', error.message);
      return { ok: false, error: error.message };
    }
    return { ok: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Settings save failed.';
    console.error('Supabase settings save exception:', msg);
    return { ok: false, error: msg };
  }
}

/* -------------------------------------------------------------------------- */
/*                              CATEGORIES SERVICE                            */
/* -------------------------------------------------------------------------- */
function decodeCategoryEntities(raw: unknown): string {
  return String(raw || '')
    .replace(/&amp;/gi, '&')
    .replace(/&#0?39;|&#8216;|&#8217;|&#x2018;|&#x2019;|&apos;|&lsquo;|&rsquo;/gi, "'")
    .replace(/&#8220;|&#8221;|&ldquo;|&rdquo;/gi, '"')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&#(\d+);/g, (_m, dec) => {
      const code = Number(dec);
      return Number.isFinite(code) && code > 0 && code < 65535 ? String.fromCharCode(code) : '';
    })
    .replace(/\s+/g, ' ')
    .trim();
}

export async function fetchSupabaseCategories(): Promise<CategoryRecord[]> {
  if (!supabase) return [];
  try {
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .order('display_order', { ascending: true });
    if (error || !data) return [];
    const seen = new Set<string>();
    const result: CategoryRecord[] = [];
    for (const c of data) {
      const cleanName = decodeCategoryEntities(c.name);
      const slugKey = String(c.slug || '').trim().toLowerCase();
      const nameKey = cleanName.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
      if (!nameKey || nameKey === 'uncategorized' || slugKey === 'uncategorized') continue;
      if (seen.has(nameKey) || (slugKey && seen.has(slugKey))) continue;
      seen.add(nameKey);
      if (slugKey) seen.add(slugKey);
      result.push({
        id: c.id,
        name: cleanName,
        slug: c.slug,
        description: decodeCategoryEntities(c.description),
        icon: c.icon || '',
        iconType: inferCategoryIconType({
          id: c.id,
          slug: c.slug,
          icon: c.icon,
          name: cleanName,
        }),
        image: c.image || '',
        productCount: c.product_count || 0,
        displayOrder: c.display_order || 0,
      });
    }
    return result;
  } catch {
    return [];
  }
}

export async function saveSupabaseCategory(cat: CategoryRecord): Promise<ActionResult> {
  if (!supabase) return { ok: false, error: 'Supabase client is not configured.' };
  try {
    const resolvedIcon = cat.icon || cat.iconType || inferCategoryIconType(cat);
    const { error } = await supabase.from('categories').upsert(
      {
        id: cat.id,
        name: cat.name,
        slug: cat.slug,
        description: cat.description || '',
        icon: resolvedIcon,
        image: cat.image || '',
        product_count: cat.productCount || 0,
        display_order: cat.displayOrder || 0,
      },
      { onConflict: 'id' }
    );
    if (error) {
      console.error('Supabase category save error:', error.message);
      return { ok: false, error: error.message };
    }
    return { ok: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Category save failed.';
    console.error('Supabase category save exception:', msg);
    return { ok: false, error: msg };
  }
}

export async function deleteSupabaseCategory(id: string): Promise<ActionResult> {
  if (!supabase) return { ok: false, error: 'Supabase client is not configured.' };
  try {
    const { error } = await supabase.from('categories').delete().eq('id', id);
    if (error) {
      console.error('Supabase category delete error:', error.message);
      return { ok: false, error: error.message };
    }
    return { ok: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Category delete failed.';
    console.error('Supabase category delete exception:', msg);
    return { ok: false, error: msg };
  }
}

/* -------------------------------------------------------------------------- */
/*                       AUTO-SEED EMPTY SUPABASE TABLES                      */
/* -------------------------------------------------------------------------- */
export async function seedStoreDefaultsIfEmpty(): Promise<ActionResult<{ seeded: string[] }>> {
  if (!supabase) return { ok: false, error: 'Supabase client is not configured.' };
  const seeded: string[] = [];
  const errors: string[] = [];

  try {
    // 1. Categories
    const { count: catCount, error: catCountErr } = await supabase
      .from('categories')
      .select('id', { count: 'exact', head: true });
    if (!catCountErr && (catCount ?? 0) === 0) {
      const catRows = HEALTH_CATEGORIES.map((c, idx) => ({
        id: c.id,
        name: c.name,
        slug: c.id,
        description: `${c.name} — Pure Unani herbal formulations`,
        icon: c.iconType,
        image: c.image || '',
        product_count: 0,
        display_order: idx + 1,
      }));
      const { error: catInsErr } = await supabase
        .from('categories')
        .upsert(catRows, { onConflict: 'id' });
      if (catInsErr) errors.push(`categories: ${catInsErr.message}`);
      else seeded.push('categories');
    }

    // 2. Products
    const { count: prodCount, error: prodCountErr } = await supabase
      .from('products')
      .select('id', { count: 'exact', head: true });
    if (!prodCountErr && (prodCount ?? 0) === 0) {
      const prodRows = ALL_PRODUCTS.map((p) => buildProductPayload(p));
      const { error: prodInsErr } = await supabase
        .from('products')
        .upsert(prodRows, { onConflict: 'id' });
      if (prodInsErr) errors.push(`products: ${prodInsErr.message}`);
      else seeded.push('products');
    }

    // 3. Site Settings
    const { count: setCount, error: setCountErr } = await supabase
      .from('site_settings')
      .select('key', { count: 'exact', head: true });
    if (!setCountErr && (setCount ?? 0) === 0) {
      const { error: setInsErr } = await supabase
        .from('site_settings')
        .upsert(
          { key: 'store_config', value: DEFAULT_STORE_CONFIG, updated_at: new Date().toISOString() },
          { onConflict: 'key' }
        );
      if (setInsErr) errors.push(`site_settings: ${setInsErr.message}`);
      else seeded.push('site_settings');
    }

    // 4. Reviews
    const { count: revCount, error: revCountErr } = await supabase
      .from('reviews')
      .select('id', { count: 'exact', head: true });
    if (!revCountErr && (revCount ?? 0) === 0) {
      const revRows = CUSTOMER_REVIEWS_SEED.map((r) => ({
        product_id: r.productId,
        author_name: r.authorName,
        rating: r.rating,
        comment: r.comment,
        verified: r.verified,
        is_approved: true,
        created_at: r.createdAt,
      }));
      const { error: revInsErr } = await supabase.from('reviews').insert(revRows);
      if (revInsErr) errors.push(`reviews: ${revInsErr.message}`);
      else seeded.push('reviews');
    }

    if (errors.length > 0) {
      return { ok: false, error: errors.join('; '), data: { seeded } };
    }
    return { ok: true, data: { seeded } };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Auto-seed failed.',
      data: { seeded },
    };
  }
}

/* -------------------------------------------------------------------------- */
/*                          REALTIME SUBSCRIPTIONS                            */
/* -------------------------------------------------------------------------- */
export function subscribeToOrders(
  onNewOrUpdatedOrder: (order: PlacedOrder, eventType?: 'INSERT' | 'UPDATE') => void
) {
  if (!supabase) return () => {};
  try {
    const channel = supabase
      .channel('public:orders')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders' },
        (payload) => {
          const row = (payload.new || {}) as Record<string, unknown>;
          if (row && row.order_code) {
            const ev = payload.eventType === 'INSERT' ? 'INSERT' : 'UPDATE';
            onNewOrUpdatedOrder(mapOrderRow(row), ev);
          }
        }
      )
      .subscribe();

    return () => {
      supabase?.removeChannel(channel);
    };
  } catch {
    return () => {};
  }
}

export function subscribeToProducts(onProductChange: () => void) {
  if (!supabase) return () => {};
  try {
    const channel = supabase
      .channel('public:products')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'products' },
        () => {
          onProductChange();
        }
      )
      .subscribe();

    return () => {
      supabase?.removeChannel(channel);
    };
  } catch {
    return () => {};
  }
}

export function subscribeToCategories(onCategoryChange: () => void) {
  if (!supabase) return () => {};
  try {
    const channel = supabase
      .channel('public:categories')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'categories' },
        () => {
          onCategoryChange();
        }
      )
      .subscribe();

    return () => {
      supabase?.removeChannel(channel);
    };
  } catch {
    return () => {};
  }
}

export function subscribeToSettings(onSettingsChange: () => void) {
  if (!supabase) return () => {};
  try {
    const channel = supabase
      .channel('public:site_settings')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'site_settings' },
        () => {
          onSettingsChange();
        }
      )
      .subscribe();

    return () => {
      supabase?.removeChannel(channel);
    };
  } catch {
    return () => {};
  }
}

export function subscribeToReviews(onReviewChange: () => void) {
  if (!supabase) return () => {};
  try {
    const channel = supabase
      .channel('public:reviews')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'reviews' },
        () => {
          onReviewChange();
        }
      )
      .subscribe();

    return () => {
      supabase?.removeChannel(channel);
    };
  } catch {
    return () => {};
  }
}

/* -------------------------------------------------------------------------- */
/*                                BLOGS SERVICE                               */
/* -------------------------------------------------------------------------- */
export interface BlogItem {
  id: string;
  title: string;
  slug?: string;
  excerpt?: string;
  author?: string;
  readTime: string;
  category: string;
  summary: string;
  content: string[];
  contentHtml?: string;
  relatedProductId: string;
  status?: 'draft' | 'published' | 'scheduled';
  scheduledAt?: string;
  coverImage?: string;
  seoKeywords?: string;
  tags?: string;
  metaTitle?: string;
  metaDescription?: string;
  canonicalUrl?: string;
  robotsMeta?: string;
  ogImage?: string;
  displayPage?: string;
  displaySection?: string;
  featureOn?: string[];
  showInRelated?: boolean;
  isFeatured?: boolean;
  viewsCount?: number;
  commentsCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

function mapBlogRow(r: Record<string, unknown>): BlogItem {
  let contentArr: string[] = [];
  if (Array.isArray(r.content)) {
    contentArr = r.content.map((p) => String(p));
  } else if (typeof r.content === 'string') {
    try {
      const parsed = JSON.parse(r.content);
      contentArr = Array.isArray(parsed) ? parsed.map((p) => String(p)) : [r.content];
    } catch {
      contentArr = [r.content];
    }
  }
  let featureOnArr: string[] = [];
  if (Array.isArray(r.feature_on)) {
    featureOnArr = r.feature_on.map((v) => String(v));
  } else if (typeof r.feature_on_json === 'string') {
    try {
      const parsed = JSON.parse(r.feature_on_json);
      if (Array.isArray(parsed)) featureOnArr = parsed.map((v) => String(v));
    } catch {}
  }
  const rawStatus = String(
    r.status || (r.is_published === false ? 'draft' : 'published')
  ).toLowerCase();
  const status: 'draft' | 'published' | 'scheduled' =
    rawStatus === 'draft' || rawStatus === 'scheduled' ? rawStatus : 'published';
  const summary = String(r.excerpt || r.summary || '');
  return {
    id: String(r.id || ''),
    title: String(r.title || ''),
    slug: r.slug ? String(r.slug) : undefined,
    excerpt: summary,
    author: r.author ? String(r.author) : 'Karar Matab Editorial',
    readTime: String(r.read_time || '4 min read'),
    category: String(r.category || "Men's Vitality"),
    summary,
    content: contentArr,
    contentHtml: r.content_html ? String(r.content_html) : undefined,
    relatedProductId: String(r.related_product_id || ''),
    status,
    scheduledAt: r.scheduled_at ? String(r.scheduled_at) : undefined,
    coverImage: r.cover_image ? String(r.cover_image) : undefined,
    seoKeywords: r.seo_keywords ? String(r.seo_keywords) : undefined,
    tags: r.tags ? String(r.tags) : undefined,
    metaTitle: r.meta_title ? String(r.meta_title) : undefined,
    metaDescription: r.meta_description ? String(r.meta_description) : undefined,
    canonicalUrl: r.canonical_url ? String(r.canonical_url) : undefined,
    robotsMeta: r.robots_meta ? String(r.robots_meta) : 'index, follow',
    ogImage: r.og_image ? String(r.og_image) : undefined,
    displayPage: r.display_page ? String(r.display_page) : 'everywhere',
    displaySection: r.display_section ? String(r.display_section) : 'any',
    featureOn: featureOnArr,
    showInRelated: r.show_in_related === undefined ? true : Boolean(r.show_in_related),
    isFeatured: Boolean(r.is_featured),
    viewsCount: Number(r.views_count || 0),
    createdAt: r.created_at ? String(r.created_at) : undefined,
    updatedAt: r.updated_at ? String(r.updated_at) : undefined,
  };
}

export async function fetchSupabaseBlogs(includeDrafts = false): Promise<BlogItem[] | null> {
  if (!supabase) return null;
  try {
    let query = supabase.from('blogs').select('*');
    if (!includeDrafts) {
      query = query.eq('is_published', true);
    }
    const { data, error } = await query.order('created_at', { ascending: false });

    if (error || !data) return null;
    const mapped = data.map((row) => mapBlogRow(row as Record<string, unknown>));
    if (includeDrafts) return mapped;
    return mapped.filter((b) => {
      if (b.status === 'draft') return false;
      if (b.status === 'scheduled') {
        if (!b.scheduledAt) return false;
        const ms = Date.parse(b.scheduledAt);
        return !Number.isNaN(ms) && ms <= Date.now();
      }
      return true;
    });
  } catch {
    return null;
  }
}

export async function saveSupabaseBlog(blog: BlogItem): Promise<ActionResult<BlogItem>> {
  if (!supabase) return { ok: false, error: 'Supabase client is not configured.' };
  try {
    const isPub = blog.status === 'published' || blog.status === 'scheduled';
    const fullPayload = {
      id: blog.id,
      title: blog.title,
      slug: blog.slug || '',
      excerpt: blog.excerpt || blog.summary,
      author: blog.author || 'Karar Matab Editorial',
      read_time: blog.readTime || '4 min read',
      category: blog.category || "Men's Vitality",
      summary: blog.summary || blog.excerpt || '',
      content: blog.content,
      content_html: blog.contentHtml || '',
      related_product_id: blog.relatedProductId || '',
      status: blog.status || 'draft',
      scheduled_at: blog.scheduledAt || null,
      cover_image: blog.coverImage || '',
      seo_keywords: blog.seoKeywords || '',
      tags: blog.tags || '',
      meta_title: blog.metaTitle || '',
      meta_description: blog.metaDescription || '',
      canonical_url: blog.canonicalUrl || '',
      robots_meta: blog.robotsMeta || 'index, follow',
      og_image: blog.ogImage || '',
      display_page: blog.displayPage || 'everywhere',
      display_section: blog.displaySection || 'any',
      feature_on: blog.featureOn || [],
      show_in_related: blog.showInRelated !== false,
      is_featured: Boolean(blog.isFeatured),
      is_published: isPub,
      updated_at: new Date().toISOString(),
    };

    const { data, error } = await supabase
      .from('blogs')
      .upsert(fullPayload, { onConflict: 'id' })
      .select('*')
      .single();

    if (error) {
      // Fallback for legacy Supabase blogs table before SQL migration is applied
      if (/column .* does not exist/i.test(error.message)) {
        const legacyRes = await supabase
          .from('blogs')
          .upsert(
            {
              id: blog.id,
              title: blog.title,
              read_time: blog.readTime || '4 min read',
              category: blog.category || "Men's Vitality",
              summary: blog.summary || blog.excerpt || '',
              content: blog.content,
              related_product_id: blog.relatedProductId || '',
              is_published: blog.status === 'published',
              updated_at: new Date().toISOString(),
            },
            { onConflict: 'id' }
          )
          .select('*')
          .single();
        if (legacyRes.error) {
          return { ok: false, error: legacyRes.error.message };
        }
        return {
          ok: true,
          data: blog,
          error: 'Saved basic fields. Run supabase/blog_management_schema.sql in Supabase to sync SEO, HTML & scheduling columns.',
        };
      }
      console.error('Supabase blog save error:', error.message);
      return { ok: false, error: error.message };
    }
    return {
      ok: true,
      data: data ? mapBlogRow(data as Record<string, unknown>) : blog,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Blog save failed.';
    console.error('Supabase blog save exception:', msg);
    return { ok: false, error: msg };
  }
}

export async function deleteSupabaseBlog(id: string): Promise<ActionResult> {
  if (!supabase) return { ok: false, error: 'Supabase client is not configured.' };
  try {
    const { error } = await supabase.from('blogs').delete().eq('id', id);
    if (error) {
      console.error('Supabase blog delete error:', error.message);
      return { ok: false, error: error.message };
    }
    return { ok: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Blog delete failed.';
    console.error('Supabase blog delete exception:', msg);
    return { ok: false, error: msg };
  }
}

export function subscribeToBlogs(onBlogChange: () => void) {
  if (!supabase) return () => {};
  try {
    const channel = supabase
      .channel('public:blogs')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'blogs' },
        () => {
          onBlogChange();
        }
      )
      .subscribe();

    return () => {
      supabase?.removeChannel(channel);
    };
  } catch {
    return () => {};
  }
}
