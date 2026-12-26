-- ==============================================================================
-- KARAR MATAB — PURE UNANI HERBAL CARE
-- COMPLETE SUPABASE POSTGRESQL PRODUCTION DATABASE SCHEMA
-- Compatible with Supabase SQL Editor & Vercel
-- ==============================================================================
--
-- Instructions:
-- 1. Open your Supabase Project Dashboard: https://supabase.com/dashboard/project/jirkcdetzrrmcjtlrefz
-- 2. Click "SQL Editor" in the left navigation.
-- 3. Click "+ New query", paste this ENTIRE file, and click "Run".
-- 4. All 13 tables, Row Level Security (RLS) policies, triggers, and seed data
--    will be created automatically.
-- ==============================================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ==============================================================================
-- 1. PROFILES TABLE
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT 'Member',
  email TEXT NOT NULL DEFAULT '',
  phone TEXT DEFAULT '',
  role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
  avatar_url TEXT DEFAULT '',
  default_address JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==============================================================================
-- 2. CATEGORIES TABLE
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT DEFAULT '',
  icon TEXT DEFAULT '',
  image TEXT DEFAULT '',
  product_count INTEGER DEFAULT 0,
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==============================================================================
-- 3. PRODUCTS TABLE
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.products (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  subtitle TEXT DEFAULT '',
  slug TEXT DEFAULT '',
  sku TEXT DEFAULT '',
  barcode TEXT DEFAULT '',
  product_type TEXT DEFAULT 'physical',
  category TEXT NOT NULL,
  category_id TEXT REFERENCES public.categories(id) ON DELETE SET NULL,
  subcategory TEXT DEFAULT '',
  brand TEXT DEFAULT 'Karar Matab Classical',
  price NUMERIC(12,2) NOT NULL,
  original_price NUMERIC(12,2),
  rating NUMERIC(3,2) DEFAULT 4.8,
  review_count INTEGER DEFAULT 0,
  badge TEXT,
  image TEXT NOT NULL,
  gallery JSONB DEFAULT '[]'::jsonb,
  video_url TEXT DEFAULT '',
  short_description TEXT DEFAULT '',
  description TEXT NOT NULL,
  specifications JSONB DEFAULT '[]'::jsonb,
  sizes JSONB DEFAULT '[]'::jsonb,
  colors JSONB DEFAULT '[]'::jsonb,
  benefits JSONB DEFAULT '["100% Pure Unani Herbs"]'::jsonb,
  stock INTEGER DEFAULT 25,
  low_stock_threshold INTEGER DEFAULT 5,
  section TEXT DEFAULT 'flash-grid',
  related_ids JSONB DEFAULT '[]'::jsonb,
  upsell_ids JSONB DEFAULT '[]'::jsonb,
  cross_sell_ids JSONB DEFAULT '[]'::jsonb,
  is_featured BOOLEAN DEFAULT false,
  is_new_arrival BOOLEAN DEFAULT false,
  is_trending BOOLEAN DEFAULT false,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==============================================================================
-- 4. ORDERS TABLE
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_code TEXT NOT NULL UNIQUE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  customer_name TEXT NOT NULL,
  email TEXT DEFAULT '',
  phone TEXT NOT NULL,
  country TEXT DEFAULT 'Pakistan',
  city TEXT NOT NULL,
  address TEXT NOT NULL,
  postal_code TEXT DEFAULT '',
  shipping_method TEXT DEFAULT 'Standard Courier',
  payment_method TEXT DEFAULT 'Cash on Delivery',
  payment_status TEXT DEFAULT 'Pending' CHECK (payment_status IN ('Pending', 'Paid', 'Failed', 'Refunded')),
  subtotal NUMERIC(12,2) DEFAULT 0,
  discount NUMERIC(12,2) DEFAULT 0,
  tax NUMERIC(12,2) DEFAULT 0,
  shipping_fee NUMERIC(12,2) DEFAULT 0,
  total NUMERIC(12,2) NOT NULL,
  coupon_code TEXT DEFAULT '',
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'Confirmed' CHECK (status IN ('Confirmed', 'Preparing Herbal Pack', 'Dispatched', 'Delivered', 'Cancelled')),
  tracking_number TEXT DEFAULT '',
  courier_partner TEXT DEFAULT 'TCS / Leopards Courier',
  notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==============================================================================
-- 5. ORDER_ITEMS TABLE
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID REFERENCES public.orders(id) ON DELETE CASCADE,
  order_code TEXT NOT NULL,
  product_id TEXT REFERENCES public.products(id) ON DELETE SET NULL,
  product_name TEXT NOT NULL,
  product_image TEXT DEFAULT '',
  price NUMERIC(12,2) NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 1,
  custom_items JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==============================================================================
-- 6. PAYMENTS TABLE
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID REFERENCES public.orders(id) ON DELETE CASCADE,
  order_code TEXT NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  amount NUMERIC(12,2) NOT NULL,
  currency TEXT DEFAULT 'PKR',
  payment_method TEXT NOT NULL,
  transaction_reference TEXT DEFAULT '',
  screenshot_url TEXT DEFAULT '',
  status TEXT DEFAULT 'Pending' CHECK (status IN ('Pending', 'Verified', 'Rejected', 'Refunded')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==============================================================================
-- 7. CART_ITEMS TABLE
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.cart_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL,
  name TEXT NOT NULL,
  subtitle TEXT DEFAULT '',
  price NUMERIC(12,2) NOT NULL,
  original_price NUMERIC(12,2),
  image TEXT NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
  custom_items JSONB DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==============================================================================
-- 8. WISHLISTS TABLE
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.wishlists (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT unique_user_wishlist UNIQUE (user_id, product_id)
);

-- ==============================================================================
-- 9. REVIEWS TABLE
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id TEXT NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  author_name TEXT NOT NULL,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment TEXT NOT NULL,
  verified BOOLEAN DEFAULT true,
  is_approved BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==============================================================================
-- 10. COUPONS TABLE
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.coupons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  discount_type TEXT NOT NULL DEFAULT 'percentage' CHECK (discount_type IN ('percentage', 'fixed')),
  discount_value NUMERIC(12,2) NOT NULL,
  min_order_amount NUMERIC(12,2) DEFAULT 0,
  max_discount NUMERIC(12,2),
  usage_limit INTEGER DEFAULT 1000,
  usage_count INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==============================================================================
-- 11. CONTACT_MESSAGES TABLE
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.contact_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT DEFAULT '',
  subject TEXT DEFAULT 'General Inquiry',
  message TEXT NOT NULL,
  status TEXT DEFAULT 'Unread' CHECK (status IN ('Unread', 'Replied', 'Archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==============================================================================
-- 12. SITE_SETTINGS TABLE
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.site_settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==============================================================================
-- 13. BLOGS TABLE (Unani Wellness Journal)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.blogs (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  read_time TEXT DEFAULT '4 min read',
  category TEXT NOT NULL DEFAULT 'Men''s Vitality',
  summary TEXT NOT NULL,
  content JSONB NOT NULL DEFAULT '[]'::jsonb,
  related_product_id TEXT DEFAULT '',
  is_published BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Performance Indexes
CREATE INDEX IF NOT EXISTS idx_products_category ON public.products (category);
CREATE INDEX IF NOT EXISTS idx_products_section ON public.products (section);
CREATE INDEX IF NOT EXISTS idx_orders_user_id ON public.orders (user_id);
CREATE INDEX IF NOT EXISTS idx_orders_order_code ON public.orders (order_code);
CREATE INDEX IF NOT EXISTS idx_reviews_product_id ON public.reviews (product_id);
CREATE INDEX IF NOT EXISTS idx_blogs_created_at ON public.blogs (created_at DESC);

-- ==============================================================================
-- HELPER ADMIN ROLE FUNCTION
-- Checks if current user is admin either via role='admin' or email
-- ==============================================================================
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    (
      SELECT true FROM public.profiles
      WHERE id = auth.uid() AND (role = 'admin' OR LOWER(email) = 'mushahidrafiqe744@gmail.com')
      LIMIT 1
    ),
    (
      LOWER(COALESCE(auth.jwt()->>'email', '')) = 'mushahidrafiqe744@gmail.com'
    ),
    false
  );
$$;

-- ==============================================================================
-- TRIGGER FUNCTION: AUTO CREATE / SYNC USER PROFILE ON SIGNUP
-- ==============================================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role TEXT := 'customer';
BEGIN
  IF LOWER(COALESCE(NEW.email, '')) = 'mushahidrafiqe744@gmail.com' THEN
    v_role := 'admin';
  END IF;

  INSERT INTO public.profiles (id, full_name, email, phone, role)
  VALUES (
    NEW.id,
    COALESCE(
      NULLIF(NEW.raw_user_meta_data->>'full_name', ''),
      NULLIF(split_part(COALESCE(NEW.email, ''), '@', 1), ''),
      'Customer'
    ),
    COALESCE(NEW.email, ''),
    COALESCE(NEW.raw_user_meta_data->>'phone', ''),
    v_role
  )
  ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    role = CASE WHEN LOWER(EXCLUDED.email) = 'mushahidrafiqe744@gmail.com' THEN 'admin' ELSE public.profiles.role END,
    updated_at = NOW();

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Sync any existing auth users into public.profiles
INSERT INTO public.profiles (id, full_name, email, phone, role)
SELECT
  id,
  COALESCE(
    NULLIF(raw_user_meta_data->>'full_name', ''),
    NULLIF(split_part(COALESCE(email, ''), '@', 1), ''),
    'Member'
  ),
  COALESCE(email, ''),
  COALESCE(raw_user_meta_data->>'phone', ''),
  CASE WHEN LOWER(COALESCE(email, '')) = 'mushahidrafiqe744@gmail.com' THEN 'admin' ELSE 'customer' END
FROM auth.users
ON CONFLICT (id) DO UPDATE SET
  role = CASE WHEN LOWER(EXCLUDED.email) = 'mushahidrafiqe744@gmail.com' THEN 'admin' ELSE public.profiles.role END;

-- ==============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- First drop ALL prior policies on all 12 tables so no old permissive policy survives
-- ==============================================================================
DO $$
DECLARE
  pol RECORD;
BEGIN
  FOR pol IN
    SELECT policyname, tablename
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename IN (
        'profiles', 'categories', 'products', 'orders', 'order_items',
        'payments', 'cart_items', 'wishlists', 'reviews', 'coupons',
        'contact_messages', 'site_settings', 'blogs'
      )
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', pol.policyname, pol.tablename);
  END LOOP;
END $$;

-- 1. PROFILES RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "profiles_select_policy" ON public.profiles
  FOR SELECT
  USING (auth.uid() = id OR public.is_admin());

CREATE POLICY "profiles_update_policy" ON public.profiles
  FOR UPDATE
  USING (auth.uid() = id OR public.is_admin())
  WITH CHECK (
    public.is_admin()
    OR (
      auth.uid() = id
      AND role = (SELECT p.role FROM public.profiles p WHERE p.id = auth.uid())
    )
  );

CREATE POLICY "profiles_insert_policy" ON public.profiles
  FOR INSERT
  WITH CHECK (
    public.is_admin()
    OR (auth.uid() = id AND role = 'customer')
  );

-- 2. CATEGORIES RLS
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "categories_read_public" ON public.categories;
CREATE POLICY "categories_read_public" ON public.categories
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "categories_admin_insert" ON public.categories;
CREATE POLICY "categories_admin_insert" ON public.categories
  FOR INSERT WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "categories_admin_update" ON public.categories;
CREATE POLICY "categories_admin_update" ON public.categories
  FOR UPDATE USING (public.is_admin());

DROP POLICY IF EXISTS "categories_admin_delete" ON public.categories;
CREATE POLICY "categories_admin_delete" ON public.categories
  FOR DELETE USING (public.is_admin());

-- 3. PRODUCTS RLS
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "products_read_public" ON public.products;
CREATE POLICY "products_read_public" ON public.products
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "products_admin_insert" ON public.products;
CREATE POLICY "products_admin_insert" ON public.products
  FOR INSERT WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "products_admin_update" ON public.products;
CREATE POLICY "products_admin_update" ON public.products
  FOR UPDATE USING (public.is_admin());

DROP POLICY IF EXISTS "products_admin_delete" ON public.products;
CREATE POLICY "products_admin_delete" ON public.products
  FOR DELETE USING (public.is_admin());

-- 4. ORDERS RLS
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "orders_select_policy" ON public.orders;
CREATE POLICY "orders_select_policy" ON public.orders
  FOR SELECT
  USING (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "orders_insert_policy" ON public.orders;
CREATE POLICY "orders_insert_policy" ON public.orders
  FOR INSERT
  WITH CHECK (auth.uid() = user_id OR user_id IS NULL OR public.is_admin());

DROP POLICY IF EXISTS "orders_update_admin" ON public.orders;
CREATE POLICY "orders_update_admin" ON public.orders
  FOR UPDATE USING (public.is_admin());

DROP POLICY IF EXISTS "orders_delete_admin" ON public.orders;
CREATE POLICY "orders_delete_admin" ON public.orders
  FOR DELETE USING (public.is_admin());

-- 5. ORDER_ITEMS RLS
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "order_items_select" ON public.order_items;
CREATE POLICY "order_items_select" ON public.order_items
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_items.order_id
        AND (o.user_id = auth.uid() OR public.is_admin())
    )
  );

DROP POLICY IF EXISTS "order_items_insert" ON public.order_items;
CREATE POLICY "order_items_insert" ON public.order_items
  FOR INSERT
  WITH CHECK (true);

DROP POLICY IF EXISTS "order_items_modify_admin" ON public.order_items;
CREATE POLICY "order_items_modify_admin" ON public.order_items
  FOR ALL USING (public.is_admin());

-- 6. PAYMENTS RLS
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "payments_select" ON public.payments;
CREATE POLICY "payments_select" ON public.payments
  FOR SELECT
  USING (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "payments_insert" ON public.payments;
CREATE POLICY "payments_insert" ON public.payments
  FOR INSERT
  WITH CHECK (auth.uid() = user_id OR user_id IS NULL OR public.is_admin());

DROP POLICY IF EXISTS "payments_update_admin" ON public.payments;
CREATE POLICY "payments_update_admin" ON public.payments
  FOR UPDATE USING (public.is_admin());

-- 7. CART_ITEMS RLS
ALTER TABLE public.cart_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "cart_items_owner" ON public.cart_items;
CREATE POLICY "cart_items_owner" ON public.cart_items
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 8. WISHLISTS RLS
ALTER TABLE public.wishlists ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "wishlists_owner" ON public.wishlists;
CREATE POLICY "wishlists_owner" ON public.wishlists
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 9. REVIEWS RLS
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "reviews_select" ON public.reviews;
CREATE POLICY "reviews_select" ON public.reviews
  FOR SELECT
  USING (is_approved = true OR public.is_admin());

DROP POLICY IF EXISTS "reviews_insert" ON public.reviews;
CREATE POLICY "reviews_insert" ON public.reviews
  FOR INSERT
  WITH CHECK (true);

DROP POLICY IF EXISTS "reviews_admin" ON public.reviews;
CREATE POLICY "reviews_admin" ON public.reviews
  FOR ALL USING (public.is_admin());

-- 10. COUPONS RLS
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "coupons_select" ON public.coupons;
CREATE POLICY "coupons_select" ON public.coupons
  FOR SELECT
  USING (is_active = true OR public.is_admin());

DROP POLICY IF EXISTS "coupons_admin" ON public.coupons;
CREATE POLICY "coupons_admin" ON public.coupons
  FOR ALL USING (public.is_admin());

-- 11. CONTACT_MESSAGES RLS
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "contact_insert" ON public.contact_messages;
CREATE POLICY "contact_insert" ON public.contact_messages
  FOR INSERT
  WITH CHECK (true);

DROP POLICY IF EXISTS "contact_admin" ON public.contact_messages;
CREATE POLICY "contact_admin" ON public.contact_messages
  FOR ALL USING (public.is_admin());

-- 12. SITE_SETTINGS RLS
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "site_settings_read" ON public.site_settings;
CREATE POLICY "site_settings_read" ON public.site_settings
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "site_settings_admin" ON public.site_settings;
CREATE POLICY "site_settings_admin" ON public.site_settings
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 13. BLOGS RLS
ALTER TABLE public.blogs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "blogs_read_public" ON public.blogs;
CREATE POLICY "blogs_read_public" ON public.blogs
  FOR SELECT USING (is_published = true OR public.is_admin());

DROP POLICY IF EXISTS "blogs_admin_all" ON public.blogs;
CREATE POLICY "blogs_admin_all" ON public.blogs
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ==============================================================================
-- INITIAL SEED DATA
-- ==============================================================================

-- Seed Categories (Aligned with HEALTH_CATEGORIES)
INSERT INTO public.categories (id, name, slug, description, icon, image, display_order)
VALUES
  ('pain-gut', 'Piles & Gut Care', 'pain-gut', 'Pure Triphala, Safoof, and digestive soothing syrups', 'gut', '', 1),
  ('joint-pain', 'Joint & Pain Relief', 'joint-pain', 'Herbal liniments, oils, and restorative joint pastes', 'joint', '', 2),
  ('mens-vitality', 'Men''s Vitality', 'mens-vitality', 'Classical Shilajit, Majoon, and vitality herbal formulations', 'vitality', '', 3),
  ('immunity', 'Immunity & Stamina', 'immunity', 'Wild mountain herbs and revitalizing tonics', 'immunity', '', 4),
  ('pure-herbs', 'Pure Raw Herbs', 'pure-herbs', 'Authentic mountain-harvested Jari Bootiyan', 'herbs-img', '/images/cat-pure-herbs.png', 5),
  ('herbal-oils', 'Herbal Oils', 'herbal-oils', 'Pure cold-pressed and botanically slow-infused oils', 'oil', '', 6)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  slug = EXCLUDED.slug,
  icon = EXCLUDED.icon,
  image = CASE WHEN EXCLUDED.image <> '' THEN EXCLUDED.image ELSE public.categories.image END;

-- Seed Default Active Coupons
INSERT INTO public.coupons (code, discount_type, discount_value, min_order_amount, max_discount, is_active)
VALUES
  ('HIKMAT10', 'percentage', 10.00, 1500.00, 500.00, true),
  ('KARAR200', 'fixed', 200.00, 2000.00, 200.00, true),
  ('FREESHIP', 'fixed', 200.00, 1000.00, 200.00, true)
ON CONFLICT (code) DO NOTHING;

-- Seed Initial Site Settings
INSERT INTO public.site_settings (key, value)
VALUES (
  'store_config',
  '{
    "storeName": "Karar Matab",
    "brandName": "Karar Matab",
    "currency": "PKR",
    "freeDeliveryThreshold": 2000,
    "standardShippingFee": 200,
    "expressShippingFee": 350,
    "taxRatePercent": 0,
    "whatsappNumber": "+923001234567",
    "supportEmail": "info@kararmatab.com",
    "announcementText": "Free Delivery Across Pakistan on Orders Over PKR 2,000 | 100% Pure Unani Herbs",
    "sections": {
      "announcementBar": true,
      "hero": true,
      "categories": true,
      "flashCountdown": true,
      "todaysDeals": true,
      "customBaskets": true,
      "trustBar": true,
      "featuredProducts": true,
      "bestsellingAndRecent": true,
      "newArrivals": true,
      "trendingProducts": true,
      "flashGrid": true,
      "recommendedProducts": true,
      "aiRecommended": true,
      "topBrands": true,
      "customerReviews": true,
      "upcomingFormulations": true,
      "socialShowcase": true
    },
    "customSections": []
  }'::jsonb
)
ON CONFLICT (key) DO NOTHING;

-- ==============================================================================
-- PUBLIC ORDER TRACKING RPC (Safe lookup by exact order code only)
-- ==============================================================================
CREATE OR REPLACE FUNCTION public.get_order_by_code(p_order_code TEXT)
RETURNS TABLE (
  order_code TEXT,
  customer_name TEXT,
  phone TEXT,
  email TEXT,
  country TEXT,
  city TEXT,
  address TEXT,
  postal_code TEXT,
  shipping_method TEXT,
  payment_method TEXT,
  subtotal NUMERIC,
  discount NUMERIC,
  tax NUMERIC,
  shipping_fee NUMERIC,
  coupon_code TEXT,
  items JSONB,
  total NUMERIC,
  status TEXT,
  notes TEXT,
  tracking_number TEXT,
  courier_partner TEXT,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    o.order_code,
    o.customer_name,
    o.phone,
    o.email,
    o.country,
    o.city,
    o.address,
    o.postal_code,
    o.shipping_method,
    o.payment_method,
    o.subtotal,
    o.discount,
    o.tax,
    o.shipping_fee,
    o.coupon_code,
    o.items,
    o.total,
    o.status,
    o.notes,
    o.tracking_number,
    o.courier_partner,
    o.created_at,
    o.updated_at
  FROM public.orders o
  WHERE LOWER(o.order_code) = LOWER(TRIM(p_order_code))
  LIMIT 1;
$$;

GRANT EXECUTE ON FUNCTION public.get_order_by_code(TEXT) TO anon, authenticated;

-- ==============================================================================
-- ATOMIC CHECKOUT STOCK DECREMENT RPC
-- ==============================================================================
CREATE OR REPLACE FUNCTION public.process_order_stock(p_product_id TEXT, p_qty INTEGER)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF p_qty IS NULL OR p_qty <= 0 THEN
    RETURN;
  END IF;
  UPDATE public.products
  SET stock = GREATEST(0, COALESCE(stock, 0) - p_qty),
      updated_at = NOW()
  WHERE id = p_product_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.process_order_stock(TEXT, INTEGER) TO anon, authenticated;

-- ==============================================================================
-- PRODUCT IMAGES STORAGE BUCKET & RLS POLICIES
-- ==============================================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('product-images', 'product-images', true)
ON CONFLICT (id) DO UPDATE SET public = true;

DROP POLICY IF EXISTS "product_images_public_read" ON storage.objects;
CREATE POLICY "product_images_public_read" ON storage.objects
  FOR SELECT USING (bucket_id = 'product-images');

DROP POLICY IF EXISTS "product_images_admin_insert" ON storage.objects;
CREATE POLICY "product_images_admin_insert" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'product-images' AND public.is_admin());

DROP POLICY IF EXISTS "product_images_admin_update" ON storage.objects;
CREATE POLICY "product_images_admin_update" ON storage.objects
  FOR UPDATE USING (bucket_id = 'product-images' AND public.is_admin());

DROP POLICY IF EXISTS "product_images_admin_delete" ON storage.objects;
CREATE POLICY "product_images_admin_delete" ON storage.objects
  FOR DELETE USING (bucket_id = 'product-images' AND public.is_admin());

-- ==============================================================================
-- REALTIME PUBLICATIONS (Idempotent)
-- ==============================================================================
DO $$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['products', 'categories', 'orders', 'site_settings', 'reviews', 'blogs']
  LOOP
    IF NOT EXISTS (
      SELECT 1
      FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime'
        AND schemaname = 'public'
        AND tablename = t
    ) THEN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', t);
    END IF;
  END LOOP;
END $$;

-- ==============================================================================
-- END OF SCHEMA
-- ==============================================================================
