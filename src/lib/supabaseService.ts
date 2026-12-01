import { supabase } from './supabase';
import { Product, ProductReview, StoreConfig, ALL_PRODUCTS } from '../data/products';
import { CartItem, PlacedOrder } from '../components/StoreModals';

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
  slug: string;
  description?: string;
  icon?: string;
  image?: string;
  productCount?: number;
  displayOrder?: number;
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
): Promise<boolean> {
  if (!supabase) return false;
  try {
    const payload: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
    if (updates.fullName !== undefined) payload.full_name = updates.fullName;
    if (updates.phone !== undefined) payload.phone = updates.phone;
    if (updates.defaultAddress !== undefined) payload.default_address = updates.defaultAddress;
    if (updates.avatarUrl !== undefined) payload.avatar_url = updates.avatarUrl;

    const { error } = await supabase.from('profiles').update(payload).eq('id', userId);
    return !error;
  } catch {
    return false;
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

    return data.map((row) => ({
      id: String(row.id),
      name: String(row.name),
      subtitle: row.subtitle || undefined,
      slug: row.slug || undefined,
      sku: row.sku || undefined,
      barcode: row.barcode || undefined,
      productType: row.product_type || 'physical',
      category: String(row.category),
      subcategory: row.subcategory || undefined,
      brand: row.brand || 'Karar Matab Classical',
      price: Number(row.price),
      originalPrice: row.original_price != null ? Number(row.original_price) : undefined,
      rating: row.rating != null ? Number(row.rating) : 4.8,
      reviewCount: row.review_count != null ? Number(row.review_count) : 0,
      badge: row.badge || undefined,
      image: String(row.image),
      gallery: Array.isArray(row.gallery) ? row.gallery : undefined,
      videoUrl: row.video_url || undefined,
      shortDescription: row.short_description || undefined,
      description: String(row.description),
      specifications: Array.isArray(row.specifications) ? row.specifications : [],
      sizes: Array.isArray(row.sizes) ? row.sizes : [],
      colors: Array.isArray(row.colors) ? row.colors : [],
      benefits: Array.isArray(row.benefits) && row.benefits.length > 0 ? row.benefits : ['100% Pure Unani Herbs'],
      stock: row.stock != null ? Number(row.stock) : 25,
      lowStockThreshold: row.low_stock_threshold != null ? Number(row.low_stock_threshold) : 5,
      section: row.section || 'flash-grid',
      relatedIds: Array.isArray(row.related_ids) ? row.related_ids : [],
      upsellIds: Array.isArray(row.upsell_ids) ? row.upsell_ids : [],
      crossSellIds: Array.isArray(row.cross_sell_ids) ? row.cross_sell_ids : [],
      isFeatured: Boolean(row.is_featured),
      isNewArrival: Boolean(row.is_new_arrival),
      isTrending: Boolean(row.is_trending),
      createdAt: row.created_at,
    }));
  } catch {
    return null;
  }
}

export async function saveSupabaseProduct(product: Product): Promise<boolean> {
  if (!supabase) return false;
  try {
    const payload = {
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
      price: product.price,
      original_price: product.originalPrice ?? null,
      rating: product.rating ?? 4.8,
      review_count: product.reviewCount ?? 0,
      badge: product.badge || null,
      image: product.image,
      gallery: product.gallery || [product.image],
      video_url: product.videoUrl || '',
      short_description: product.shortDescription || '',
      description: product.description,
      specifications: product.specifications || [],
      sizes: product.sizes || [],
      colors: product.colors || [],
      benefits: product.benefits || ['100% Pure Unani Herbs'],
      stock: product.stock ?? 25,
      low_stock_threshold: product.lowStockThreshold ?? 5,
      section: product.section || 'flash-grid',
      related_ids: product.relatedIds || [],
      upsell_ids: product.upsellIds || [],
      cross_sell_ids: product.crossSellIds || [],
      is_featured: Boolean(product.isFeatured),
      is_new_arrival: Boolean(product.isNewArrival),
      is_trending: Boolean(product.isTrending),
      updated_at: new Date().toISOString(),
    };

    const { error } = await supabase.from('products').upsert(payload);
    return !error;
  } catch {
    return false;
  }
}

export async function deleteSupabaseProduct(id: string): Promise<boolean> {
  if (!supabase) return false;
  try {
    const { error } = await supabase.from('products').delete().eq('id', id);
    return !error;
  } catch {
    return false;
  }
}

/* -------------------------------------------------------------------------- */
/*                               ORDERS SERVICE                               */
/* -------------------------------------------------------------------------- */
export async function createSupabaseOrder(
  order: PlacedOrder,
  userId?: string | null
): Promise<boolean> {
  if (!supabase) return false;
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
        payment_status: order.paymentMethod === 'Cash on Delivery' ? 'Pending' : 'Pending',
        subtotal: order.subtotal ?? order.total,
        discount: order.discount ?? 0,
        tax: order.tax ?? 0,
        shipping_fee: order.shippingFee ?? 0,
        total: order.total,
        coupon_code: order.couponCode || '',
        items: order.items,
        status: order.status || 'Confirmed',
      })
      .select('id')
      .single();

    if (orderErr) {
      console.warn('Supabase order insert notice:', orderErr.message);
      return false;
    }

    const orderRowId = orderData?.id;

    // 2. Insert into order_items table
    if (orderRowId && Array.isArray(order.items) && order.items.length > 0) {
      const itemRows = order.items.map((item) => ({
        order_id: orderRowId,
        order_code: order.orderId,
        product_id: item.id.includes('::') ? item.id.split('::')[0] : item.id,
        product_name: item.name,
        product_image: item.image,
        price: item.price,
        quantity: item.quantity,
        custom_items: item.customItems || [],
      }));

      try {
        await supabase.from('order_items').insert(itemRows);
      } catch {
        // non-blocking
      }
    }

    // 3. Decrement product stock in Supabase
    for (const it of order.items) {
      const prodId = it.id.includes('::') ? it.id.split('::')[0] : it.id;
      try {
        const { data: p } = await supabase.from('products').select('stock').eq('id', prodId).single();
        if (p && typeof p.stock === 'number') {
          const nextStock = Math.max(0, p.stock - it.quantity);
          await supabase.from('products').update({ stock: nextStock }).eq('id', prodId);
        }
      } catch {
        // non-blocking
      }
    }

    return true;
  } catch {
    return false;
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
    return data.map((r) => ({
      orderId: r.order_code,
      customerName: r.customer_name,
      phone: r.phone,
      email: r.email || undefined,
      country: r.country || 'Pakistan',
      city: r.city,
      address: r.address,
      postalCode: r.postal_code || undefined,
      shippingMethod: r.shipping_method || 'Standard Courier',
      paymentMethod: r.payment_method || 'Cash on Delivery',
      subtotal: Number(r.subtotal || r.total),
      discount: Number(r.discount || 0),
      tax: Number(r.tax || 0),
      shippingFee: Number(r.shipping_fee || 0),
      couponCode: r.coupon_code || undefined,
      items: Array.isArray(r.items) ? r.items : [],
      total: Number(r.total),
      createdAt: r.created_at,
      status: r.status as PlacedOrder['status'],
    }));
  } catch {
    return [];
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
    return data.map((r) => ({
      orderId: r.order_code,
      customerName: r.customer_name,
      phone: r.phone,
      email: r.email || undefined,
      country: r.country || 'Pakistan',
      city: r.city,
      address: r.address,
      postalCode: r.postal_code || undefined,
      shippingMethod: r.shipping_method || 'Standard Courier',
      paymentMethod: r.payment_method || 'Cash on Delivery',
      subtotal: Number(r.subtotal || r.total),
      discount: Number(r.discount || 0),
      tax: Number(r.tax || 0),
      shippingFee: Number(r.shipping_fee || 0),
      couponCode: r.coupon_code || undefined,
      items: Array.isArray(r.items) ? r.items : [],
      total: Number(r.total),
      createdAt: r.created_at,
      status: r.status as PlacedOrder['status'],
    }));
  } catch {
    return [];
  }
}

export async function updateOrderStatus(orderCode: string, status: string): Promise<boolean> {
  if (!supabase) return false;
  try {
    const { error } = await supabase
      .from('orders')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('order_code', orderCode);

    return !error;
  } catch {
    return false;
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
    // Clear previous items and insert new ones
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
  if (!supabase) return [];
  try {
    let query = supabase.from('reviews').select('*').order('created_at', { ascending: false });
    if (productId) {
      query = query.eq('product_id', productId);
    }
    const { data, error } = await query;
    if (error || !data) return [];

    return data.map((r) => ({
      id: r.id,
      productId: r.product_id,
      authorName: r.author_name,
      rating: Number(r.rating),
      comment: r.comment,
      verified: Boolean(r.verified),
      createdAt: r.created_at,
    }));
  } catch {
    return [];
  }
}

export async function submitReview(review: {
  productId: string;
  authorName: string;
  rating: number;
  comment: string;
  userId?: string;
}): Promise<boolean> {
  if (!supabase) return false;
  try {
    const { error } = await supabase.from('reviews').insert({
      product_id: review.productId,
      author_name: review.authorName,
      rating: review.rating,
      comment: review.comment,
      user_id: review.userId || null,
      verified: true,
      is_approved: true,
    });
    return !error;
  } catch {
    return false;
  }
}

export async function deleteReview(reviewId: string): Promise<boolean> {
  if (!supabase) return false;
  try {
    const { error } = await supabase.from('reviews').delete().eq('id', reviewId);
    return !error;
  } catch {
    return false;
  }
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

  // 1. Try Supabase coupons table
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
      // fallback to hardcoded coupons
    }
  }

  // 2. Built-in promo code fallbacks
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
}): Promise<boolean> {
  if (!supabase) return false;
  try {
    const { error } = await supabase.from('coupons').upsert({
      code: coupon.code.trim().toUpperCase(),
      discount_type: coupon.discountType,
      discount_value: coupon.discountValue,
      min_order_amount: coupon.minOrderAmount,
      max_discount: coupon.maxDiscount ?? null,
      is_active: true,
    });
    return !error;
  } catch {
    return false;
  }
}

export async function deleteCoupon(id: string): Promise<boolean> {
  if (!supabase) return false;
  try {
    const { error } = await supabase.from('coupons').delete().eq('id', id);
    return !error;
  } catch {
    return false;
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
}): Promise<boolean> {
  if (!supabase) return false;
  try {
    const { error } = await supabase.from('contact_messages').insert({
      name: message.name.trim(),
      email: message.email.trim(),
      phone: message.phone?.trim() || '',
      subject: message.subject?.trim() || 'General Inquiry',
      message: message.message.trim(),
      status: 'Unread',
    });
    return !error;
  } catch {
    return false;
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

/* -------------------------------------------------------------------------- */
/*                               SETTINGS SERVICE                             */
/* -------------------------------------------------------------------------- */
export async function fetchSupabaseSettings(): Promise<StoreConfig | null> {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase
      .from('site_settings')
      .select('value')
      .eq('key', 'store_config')
      .maybeSingle();

    if (error || !data?.value) return null;
    return data.value as StoreConfig;
  } catch {
    return null;
  }
}

export async function saveSupabaseSettings(settings: StoreConfig): Promise<boolean> {
  if (!supabase) return false;
  try {
    const { error } = await supabase
      .from('site_settings')
      .upsert({ key: 'store_config', value: settings, updated_at: new Date().toISOString() });

    return !error;
  } catch {
    return false;
  }
}

/* -------------------------------------------------------------------------- */
/*                          REALTIME SUBSCRIPTIONS                            */
/* -------------------------------------------------------------------------- */
export function subscribeToOrders(onNewOrUpdatedOrder: (order: PlacedOrder) => void) {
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
            onNewOrUpdatedOrder({
              orderId: String(row.order_code),
              customerName: String(row.customer_name || 'Customer'),
              phone: String(row.phone || ''),
              email: row.email ? String(row.email) : undefined,
              country: row.country ? String(row.country) : 'Pakistan',
              city: String(row.city || ''),
              address: String(row.address || ''),
              items: Array.isArray(row.items) ? (row.items as CartItem[]) : [],
              total: Number(row.total || 0),
              createdAt: String(row.created_at || new Date().toISOString()),
              status: (row.status as PlacedOrder['status']) || 'Confirmed',
            });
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
