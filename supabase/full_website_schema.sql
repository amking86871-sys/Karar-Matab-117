-- ==============================================================================
-- KARAR MATAB — COMPLETE ALL-IN-ONE SUPABASE POSTGRESQL DATABASE SCHEMA
-- Covers the ENTIRE website: Storefront, Auth, Orders, Payments, Blogs,
-- Affiliate Marketplace, Click Tracking, Loyalty Coins, Newsletter, Consultations,
-- PWA Updates, Web Push Notifications, WooCommerce Sync & Secure Webhooks.
-- ==============================================================================
--
-- Instructions:
-- 1. Open Supabase Dashboard -> SQL Editor -> "+ New query".
-- 2. Paste this ENTIRE file and click "Run".
-- 3. Safe & idempotent: can be re-run without destroying existing data.
-- 4. Includes ALL 26 tables, hardened RLS policies, triggers, RPC functions,
--    Storage bucket (`product-images`), Realtime publications, and seed data.
-- ==============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ==============================================================================
-- 1. PROFILES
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
-- 2. CATEGORIES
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
-- 3. PRODUCTS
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
-- 4. ORDERS (Supports both Karar Matab & WooCommerce order statuses)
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
  status TEXT NOT NULL DEFAULT 'Confirmed' CHECK (
    status IN (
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
      'Delivered'
    )
  ),
  tracking_number TEXT DEFAULT '',
  courier_partner TEXT DEFAULT 'TCS / Leopards Courier',
  notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Ensure existing installations also get the expanded status CHECK constraint
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE table_schema = 'public'
      AND table_name = 'orders'
      AND constraint_name = 'orders_status_check'
  ) THEN
    ALTER TABLE public.orders DROP CONSTRAINT orders_status_check;
  END IF;
  ALTER TABLE public.orders
    ADD CONSTRAINT orders_status_check CHECK (
      status IN (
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
        'Delivered'
      )
    );
EXCEPTION
  WHEN others THEN
    RAISE NOTICE 'Skipped orders_status_check update: %', SQLERRM;
END $$;

-- ==============================================================================
-- 5. ORDER_ITEMS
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
-- 6. PAYMENTS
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
-- 7. CART_ITEMS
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
-- 8. WISHLISTS
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.wishlists (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT unique_user_wishlist UNIQUE (user_id, product_id)
);

-- ==============================================================================
-- 9. REVIEWS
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
-- 10. COUPONS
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
-- 11. CONTACT_MESSAGES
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
-- 12. SITE_SETTINGS
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.site_settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==============================================================================
-- 13. BLOGS (Unani Wellness Journal & Full CMS Management)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.blogs (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  slug TEXT DEFAULT '',
  excerpt TEXT DEFAULT '',
  author TEXT DEFAULT 'Karar Matab Editorial',
  read_time TEXT DEFAULT '4 min read',
  category TEXT NOT NULL DEFAULT 'Men''s Vitality',
  summary TEXT NOT NULL DEFAULT '',
  content JSONB NOT NULL DEFAULT '[]'::jsonb,
  content_html TEXT DEFAULT '',
  related_product_id TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published', 'scheduled')),
  scheduled_at TIMESTAMPTZ,
  cover_image TEXT DEFAULT '',
  seo_keywords TEXT DEFAULT '',
  tags TEXT DEFAULT '',
  meta_title TEXT DEFAULT '',
  meta_description TEXT DEFAULT '',
  canonical_url TEXT DEFAULT '',
  robots_meta TEXT DEFAULT 'index, follow',
  og_image TEXT DEFAULT '',
  display_page TEXT DEFAULT 'everywhere',
  display_section TEXT DEFAULT 'any',
  feature_on JSONB NOT NULL DEFAULT '[]'::jsonb,
  show_in_related BOOLEAN NOT NULL DEFAULT true,
  is_featured BOOLEAN NOT NULL DEFAULT false,
  views_count INTEGER NOT NULL DEFAULT 0,
  is_published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Safe migrations for existing blogs tables
ALTER TABLE public.blogs ADD COLUMN IF NOT EXISTS slug TEXT DEFAULT '';
ALTER TABLE public.blogs ADD COLUMN IF NOT EXISTS excerpt TEXT DEFAULT '';
ALTER TABLE public.blogs ADD COLUMN IF NOT EXISTS author TEXT DEFAULT 'Karar Matab Editorial';
ALTER TABLE public.blogs ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'published';
ALTER TABLE public.blogs ADD COLUMN IF NOT EXISTS scheduled_at TIMESTAMPTZ;
ALTER TABLE public.blogs ADD COLUMN IF NOT EXISTS cover_image TEXT DEFAULT '';
ALTER TABLE public.blogs ADD COLUMN IF NOT EXISTS content_html TEXT DEFAULT '';
ALTER TABLE public.blogs ADD COLUMN IF NOT EXISTS seo_keywords TEXT DEFAULT '';
ALTER TABLE public.blogs ADD COLUMN IF NOT EXISTS tags TEXT DEFAULT '';
ALTER TABLE public.blogs ADD COLUMN IF NOT EXISTS meta_title TEXT DEFAULT '';
ALTER TABLE public.blogs ADD COLUMN IF NOT EXISTS meta_description TEXT DEFAULT '';
ALTER TABLE public.blogs ADD COLUMN IF NOT EXISTS canonical_url TEXT DEFAULT '';
ALTER TABLE public.blogs ADD COLUMN IF NOT EXISTS robots_meta TEXT DEFAULT 'index, follow';
ALTER TABLE public.blogs ADD COLUMN IF NOT EXISTS og_image TEXT DEFAULT '';
ALTER TABLE public.blogs ADD COLUMN IF NOT EXISTS display_page TEXT DEFAULT 'everywhere';
ALTER TABLE public.blogs ADD COLUMN IF NOT EXISTS display_section TEXT DEFAULT 'any';
ALTER TABLE public.blogs ADD COLUMN IF NOT EXISTS feature_on JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.blogs ADD COLUMN IF NOT EXISTS show_in_related BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE public.blogs ADD COLUMN IF NOT EXISTS is_featured BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE public.blogs ADD COLUMN IF NOT EXISTS views_count INTEGER NOT NULL DEFAULT 0;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'blogs_status_check'
  ) THEN
    ALTER TABLE public.blogs
      ADD CONSTRAINT blogs_status_check
      CHECK (status IN ('draft', 'published', 'scheduled'));
  END IF;
EXCEPTION
  WHEN others THEN
    RAISE NOTICE 'Skipped blogs_status_check update: %', SQLERRM;
END $$;

-- ==============================================================================
-- 13B. BLOG_COMMENTS (Moderated Blog Comments & Admin Replies)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.blog_comments (
  id TEXT PRIMARY KEY,
  blog_id TEXT NOT NULL REFERENCES public.blogs(id) ON DELETE CASCADE,
  parent_id TEXT DEFAULT '',
  author_name TEXT NOT NULL,
  author_email TEXT DEFAULT '',
  is_admin_reply BOOLEAN NOT NULL DEFAULT false,
  content TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'spam')),
  likes INTEGER NOT NULL DEFAULT 0,
  dislikes INTEGER NOT NULL DEFAULT 0,
  ip_hash TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==============================================================================
-- 14. APP_UPDATES (PWA Release Notes & Update Detection)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.app_updates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  version TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  release_notes TEXT DEFAULT '',
  target_url TEXT NOT NULL DEFAULT '/updates',
  is_published BOOLEAN NOT NULL DEFAULT true,
  push_sent_count INTEGER NOT NULL DEFAULT 0,
  push_failed_count INTEGER NOT NULL DEFAULT 0,
  published_by TEXT DEFAULT '',
  published_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==============================================================================
-- 15. PUSH_SUBSCRIPTIONS (Web Push API Browser Endpoints)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.push_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  endpoint TEXT NOT NULL UNIQUE,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  user_email TEXT DEFAULT '',
  device_label TEXT DEFAULT 'Web Browser',
  user_agent TEXT DEFAULT '',
  is_active BOOLEAN NOT NULL DEFAULT true,
  last_notified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==============================================================================
-- 16. ORDER_NOTES (Admin & Customer Order Timeline Notes)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.order_notes (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL,
  note TEXT NOT NULL,
  is_customer_note BOOLEAN NOT NULL DEFAULT false,
  author_name TEXT DEFAULT 'Admin',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==============================================================================
-- 17. WOOCOMMERCE_SYNC_LOG
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.woocommerce_sync_log (
  id TEXT PRIMARY KEY,
  direction TEXT NOT NULL,
  entity TEXT NOT NULL,
  status TEXT NOT NULL,
  summary TEXT NOT NULL,
  item_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==============================================================================
-- 18. WOOCOMMERCE_ENTITY_MAP
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.woocommerce_entity_map (
  local_type TEXT NOT NULL,
  local_id TEXT NOT NULL,
  wc_id TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (local_type, local_id)
);

-- ==============================================================================
-- 19. WOOCOMMERCE_WEBHOOK_EVENTS (Idempotency & Safe Audit Log — No PII/Secrets)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.woocommerce_webhook_events (
  event_key TEXT PRIMARY KEY,
  delivery_id TEXT DEFAULT '',
  topic TEXT NOT NULL,
  wc_order_id TEXT DEFAULT '',
  local_order_code TEXT DEFAULT '',
  outcome TEXT NOT NULL CHECK (
    outcome IN ('processed', 'duplicate', 'ignored', 'ping', 'invalid_signature', 'invalid_payload', 'error')
  ),
  status_code INTEGER NOT NULL DEFAULT 200,
  summary TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==============================================================================
-- 20. AFFILIATE_PRODUCTS (International Affiliate Marketplace)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.affiliate_products (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT DEFAULT '',
  price NUMERIC(12,2) NOT NULL CHECK (price >= 0),
  original_price NUMERIC(12,2),
  currency TEXT NOT NULL DEFAULT 'PKR',
  country TEXT NOT NULL DEFAULT 'Pakistan',
  image TEXT NOT NULL,
  supplier_name TEXT NOT NULL,
  tracking_url TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'Health & Wellness',
  short_description TEXT DEFAULT '',
  is_demo BOOLEAN NOT NULL DEFAULT false,
  is_featured_on_home BOOLEAN NOT NULL DEFAULT true,
  is_active BOOLEAN NOT NULL DEFAULT true,
  clicks_count INTEGER NOT NULL DEFAULT 0,
  last_clicked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==============================================================================
-- 21. AFFILIATE_CLICKS (Affiliate Click Tracking & Reporting)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.affiliate_clicks (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL,
  product_name TEXT NOT NULL,
  supplier_name TEXT NOT NULL,
  country TEXT NOT NULL DEFAULT 'Pakistan',
  currency TEXT NOT NULL DEFAULT 'PKR',
  category TEXT NOT NULL DEFAULT 'Health & Wellness',
  tracking_url TEXT NOT NULL,
  source_page TEXT NOT NULL DEFAULT 'affiliate-store',
  user_agent TEXT DEFAULT '',
  clicked_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==============================================================================
-- 22. SUBSCRIBERS (Newsletter Subscriptions)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.subscribers (
  email TEXT PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==============================================================================
-- 23. CONSULTATIONS (Hakim / Wellness Consultation Requests)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.consultations (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  concern TEXT NOT NULL DEFAULT 'General',
  notes TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Queued' CHECK (status IN ('Pending', 'Queued', 'Reviewed', 'Completed', 'Cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==============================================================================
-- 24. COIN_WALLETS (Daily Reward & Loyalty Coin Vault)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.coin_wallets (
  wallet_key TEXT PRIMARY KEY,
  owner_name TEXT DEFAULT 'Store Owner',
  coins INTEGER NOT NULL DEFAULT 0,
  streak_day INTEGER NOT NULL DEFAULT 0,
  last_claimed_date TEXT DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==============================================================================
-- 25. COIN_TRANSACTIONS (Loyalty Coin Audit Ledger)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.coin_transactions (
  id TEXT PRIMARY KEY,
  wallet_key TEXT NOT NULL REFERENCES public.coin_wallets(wallet_key) ON DELETE CASCADE,
  amount INTEGER NOT NULL,
  reason TEXT NOT NULL,
  streak_day INTEGER DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==============================================================================
-- PERFORMANCE INDEXES
-- ==============================================================================
CREATE INDEX IF NOT EXISTS idx_products_category ON public.products (category);
CREATE INDEX IF NOT EXISTS idx_products_section ON public.products (section);
CREATE INDEX IF NOT EXISTS idx_orders_user_id ON public.orders (user_id);
CREATE INDEX IF NOT EXISTS idx_orders_order_code ON public.orders (order_code);
CREATE INDEX IF NOT EXISTS idx_reviews_product_id ON public.reviews (product_id);
CREATE INDEX IF NOT EXISTS idx_blogs_created_at ON public.blogs (created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS idx_blogs_unique_slug
  ON public.blogs (lower(slug))
  WHERE slug IS NOT NULL AND slug <> '';
CREATE INDEX IF NOT EXISTS idx_blogs_status_scheduled
  ON public.blogs (status, scheduled_at DESC);
CREATE INDEX IF NOT EXISTS idx_blog_comments_blog_id
  ON public.blog_comments (blog_id, status);
CREATE INDEX IF NOT EXISTS idx_app_updates_published_at ON public.app_updates (published_at DESC);
CREATE INDEX IF NOT EXISTS idx_app_updates_version ON public.app_updates (version);
CREATE INDEX IF NOT EXISTS idx_push_subscriptions_active
  ON public.push_subscriptions (is_active) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_order_notes_order_id ON public.order_notes (order_id);
CREATE INDEX IF NOT EXISTS idx_wc_webhook_events_created_at
  ON public.woocommerce_webhook_events (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_wc_webhook_events_wc_order_id
  ON public.woocommerce_webhook_events (wc_order_id);
CREATE INDEX IF NOT EXISTS idx_affiliate_products_category ON public.affiliate_products (category);
CREATE INDEX IF NOT EXISTS idx_affiliate_products_country ON public.affiliate_products (country);
CREATE INDEX IF NOT EXISTS idx_affiliate_clicks_product_id ON public.affiliate_clicks (product_id);
CREATE INDEX IF NOT EXISTS idx_affiliate_clicks_clicked_at ON public.affiliate_clicks (clicked_at DESC);
CREATE INDEX IF NOT EXISTS idx_coin_transactions_wallet_key ON public.coin_transactions (wallet_key);

-- ==============================================================================
-- ADMIN ROLE HELPER & AUTH USER PROFILE SYNC TRIGGER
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

  INSERT INTO public.profiles (id, full_name, email, phone, avatar_url, role)
  VALUES (
    NEW.id,
    COALESCE(
      NULLIF(NEW.raw_user_meta_data->>'full_name', ''),
      NULLIF(NEW.raw_user_meta_data->>'name', ''),
      NULLIF(split_part(COALESCE(NEW.email, ''), '@', 1), ''),
      'Customer'
    ),
    COALESCE(NEW.email, ''),
    COALESCE(NEW.raw_user_meta_data->>'phone', ''),
    COALESCE(
      NULLIF(NEW.raw_user_meta_data->>'avatar_url', ''),
      NULLIF(NEW.raw_user_meta_data->>'picture', ''),
      ''
    ),
    v_role
  )
  ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    avatar_url = CASE WHEN EXCLUDED.avatar_url <> '' THEN EXCLUDED.avatar_url ELSE public.profiles.avatar_url END,
    role = CASE WHEN LOWER(EXCLUDED.email) = 'mushahidrafiqe744@gmail.com' THEN 'admin' ELSE public.profiles.role END,
    updated_at = NOW();

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

INSERT INTO public.profiles (id, full_name, email, phone, avatar_url, role)
SELECT
  id,
  COALESCE(
    NULLIF(raw_user_meta_data->>'full_name', ''),
    NULLIF(raw_user_meta_data->>'name', ''),
    NULLIF(split_part(COALESCE(email, ''), '@', 1), ''),
    'Member'
  ),
  COALESCE(email, ''),
  COALESCE(raw_user_meta_data->>'phone', ''),
  COALESCE(
    NULLIF(raw_user_meta_data->>'avatar_url', ''),
    NULLIF(raw_user_meta_data->>'picture', ''),
    ''
  ),
  CASE WHEN LOWER(COALESCE(email, '')) = 'mushahidrafiqe744@gmail.com' THEN 'admin' ELSE 'customer' END
FROM auth.users
ON CONFLICT (id) DO UPDATE SET
  avatar_url = CASE WHEN EXCLUDED.avatar_url <> '' THEN EXCLUDED.avatar_url ELSE public.profiles.avatar_url END,
  role = CASE WHEN LOWER(EXCLUDED.email) = 'mushahidrafiqe744@gmail.com' THEN 'admin' ELSE public.profiles.role END;

-- ==============================================================================
-- ROW LEVEL SECURITY (RLS) — Reset & Recreate Clean Hardened Policies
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
        'contact_messages', 'site_settings', 'blogs', 'blog_comments', 'app_updates',
        'push_subscriptions', 'order_notes', 'woocommerce_sync_log',
        'woocommerce_entity_map', 'woocommerce_webhook_events',
        'affiliate_products', 'affiliate_clicks', 'subscribers',
        'consultations', 'coin_wallets', 'coin_transactions'
      )
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', pol.policyname, pol.tablename);
  END LOOP;
END $$;

-- 1. profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "profiles_select_policy" ON public.profiles
  FOR SELECT USING (auth.uid() = id OR public.is_admin());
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
  FOR INSERT WITH CHECK (public.is_admin() OR (auth.uid() = id AND role = 'customer'));

-- 2. categories
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "categories_read_public" ON public.categories FOR SELECT USING (true);
CREATE POLICY "categories_admin_insert" ON public.categories FOR INSERT WITH CHECK (public.is_admin());
CREATE POLICY "categories_admin_update" ON public.categories FOR UPDATE USING (public.is_admin());
CREATE POLICY "categories_admin_delete" ON public.categories FOR DELETE USING (public.is_admin());

-- 3. products
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
CREATE POLICY "products_read_public" ON public.products FOR SELECT USING (true);
CREATE POLICY "products_admin_insert" ON public.products FOR INSERT WITH CHECK (public.is_admin());
CREATE POLICY "products_admin_update" ON public.products FOR UPDATE USING (public.is_admin());
CREATE POLICY "products_admin_delete" ON public.products FOR DELETE USING (public.is_admin());

-- 4. orders
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "orders_select_policy" ON public.orders
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "orders_insert_policy" ON public.orders
  FOR INSERT WITH CHECK (auth.uid() = user_id OR user_id IS NULL OR public.is_admin());
CREATE POLICY "orders_update_admin" ON public.orders FOR UPDATE USING (public.is_admin());
CREATE POLICY "orders_delete_admin" ON public.orders FOR DELETE USING (public.is_admin());

-- 5. order_items
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "order_items_select" ON public.order_items
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_items.order_id
        AND (o.user_id = auth.uid() OR public.is_admin())
    )
  );
CREATE POLICY "order_items_insert" ON public.order_items FOR INSERT WITH CHECK (true);
CREATE POLICY "order_items_modify_admin" ON public.order_items FOR ALL USING (public.is_admin());

-- 6. payments
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "payments_select" ON public.payments
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "payments_insert" ON public.payments
  FOR INSERT WITH CHECK (auth.uid() = user_id OR user_id IS NULL OR public.is_admin());
CREATE POLICY "payments_update_admin" ON public.payments FOR UPDATE USING (public.is_admin());

-- 7. cart_items
ALTER TABLE public.cart_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "cart_items_owner" ON public.cart_items
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- 8. wishlists
ALTER TABLE public.wishlists ENABLE ROW LEVEL SECURITY;
CREATE POLICY "wishlists_owner" ON public.wishlists
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- 9. reviews
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
CREATE POLICY "reviews_select" ON public.reviews FOR SELECT USING (is_approved = true OR public.is_admin());
CREATE POLICY "reviews_insert" ON public.reviews FOR INSERT WITH CHECK (true);
CREATE POLICY "reviews_admin" ON public.reviews FOR ALL USING (public.is_admin());

-- 10. coupons
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;
CREATE POLICY "coupons_select" ON public.coupons FOR SELECT USING (is_active = true OR public.is_admin());
CREATE POLICY "coupons_admin" ON public.coupons FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 11. contact_messages
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "contact_insert" ON public.contact_messages FOR INSERT WITH CHECK (true);
CREATE POLICY "contact_admin" ON public.contact_messages FOR ALL USING (public.is_admin());

-- 12. site_settings
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "site_settings_read" ON public.site_settings FOR SELECT USING (true);
CREATE POLICY "site_settings_admin" ON public.site_settings
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 13. blogs (Public reads published or due scheduled posts; admin manages all)
ALTER TABLE public.blogs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "blogs_read_public" ON public.blogs
  FOR SELECT USING (
    status = 'published'
    OR (status = 'scheduled' AND scheduled_at IS NOT NULL AND scheduled_at <= NOW())
    OR public.is_admin()
  );
CREATE POLICY "blogs_admin_all" ON public.blogs
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 13B. blog_comments (Public reads approved & submits pending; admin moderates all)
ALTER TABLE public.blog_comments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "blog_comments_read_approved" ON public.blog_comments
  FOR SELECT USING (status = 'approved' OR public.is_admin());
CREATE POLICY "blog_comments_insert_public" ON public.blog_comments
  FOR INSERT WITH CHECK (status = 'pending' AND is_admin_reply = false);
CREATE POLICY "blog_comments_admin_all" ON public.blog_comments
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 14. app_updates
ALTER TABLE public.app_updates ENABLE ROW LEVEL SECURITY;
CREATE POLICY "app_updates_read_public" ON public.app_updates
  FOR SELECT USING (is_published = true OR public.is_admin());
CREATE POLICY "app_updates_admin_all" ON public.app_updates
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 15. push_subscriptions
ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "push_subscriptions_insert_public" ON public.push_subscriptions
  FOR INSERT WITH CHECK (
    endpoint LIKE 'https://%'
    AND char_length(p256dh) >= 20
    AND char_length(auth) >= 8
  );
CREATE POLICY "push_subscriptions_owner_or_admin_select" ON public.push_subscriptions
  FOR SELECT USING (public.is_admin() OR (auth.uid() IS NOT NULL AND auth.uid() = user_id));
CREATE POLICY "push_subscriptions_owner_or_admin_update" ON public.push_subscriptions
  FOR UPDATE
  USING (public.is_admin() OR (auth.uid() IS NOT NULL AND auth.uid() = user_id))
  WITH CHECK (public.is_admin() OR (auth.uid() IS NOT NULL AND auth.uid() = user_id));
CREATE POLICY "push_subscriptions_owner_or_admin_delete" ON public.push_subscriptions
  FOR DELETE USING (public.is_admin() OR (auth.uid() IS NOT NULL AND auth.uid() = user_id));

-- 16. order_notes
ALTER TABLE public.order_notes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "order_notes_admin_all" ON public.order_notes
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 17. woocommerce_sync_log
ALTER TABLE public.woocommerce_sync_log ENABLE ROW LEVEL SECURITY;
CREATE POLICY "woocommerce_sync_log_admin_all" ON public.woocommerce_sync_log
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 18. woocommerce_entity_map
ALTER TABLE public.woocommerce_entity_map ENABLE ROW LEVEL SECURITY;
CREATE POLICY "woocommerce_entity_map_admin_all" ON public.woocommerce_entity_map
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 19. woocommerce_webhook_events
ALTER TABLE public.woocommerce_webhook_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "wc_webhook_events_admin_all" ON public.woocommerce_webhook_events
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 20. affiliate_products
ALTER TABLE public.affiliate_products ENABLE ROW LEVEL SECURITY;
CREATE POLICY "affiliate_products_read_public" ON public.affiliate_products
  FOR SELECT USING (is_active = true OR public.is_admin());
CREATE POLICY "affiliate_products_admin_all" ON public.affiliate_products
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 21. affiliate_clicks
ALTER TABLE public.affiliate_clicks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "affiliate_clicks_insert_public" ON public.affiliate_clicks
  FOR INSERT WITH CHECK (true);
CREATE POLICY "affiliate_clicks_admin_read" ON public.affiliate_clicks
  FOR SELECT USING (public.is_admin());
CREATE POLICY "affiliate_clicks_admin_delete" ON public.affiliate_clicks
  FOR DELETE USING (public.is_admin());

-- 22. subscribers
ALTER TABLE public.subscribers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "subscribers_insert_public" ON public.subscribers
  FOR INSERT WITH CHECK (true);
CREATE POLICY "subscribers_admin_all" ON public.subscribers
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 23. consultations
ALTER TABLE public.consultations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "consultations_insert_public" ON public.consultations
  FOR INSERT WITH CHECK (true);
CREATE POLICY "consultations_admin_all" ON public.consultations
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 24. coin_wallets
ALTER TABLE public.coin_wallets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "coin_wallets_admin_all" ON public.coin_wallets
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 25. coin_transactions
ALTER TABLE public.coin_transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "coin_transactions_admin_all" ON public.coin_transactions
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ==============================================================================
-- RPC FUNCTIONS
-- ==============================================================================

-- Safe order tracking lookup by exact order code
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

-- Atomic checkout stock decrement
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

-- Safe public push subscriber count (returns count only)
CREATE OR REPLACE FUNCTION public.get_push_subscriber_count()
RETURNS INTEGER
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COUNT(*)::INTEGER FROM public.push_subscriptions WHERE is_active = true;
$$;

GRANT EXECUTE ON FUNCTION public.get_push_subscriber_count() TO anon, authenticated;

-- ==============================================================================
-- STORAGE BUCKET & RLS POLICIES (product-images)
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
  FOREACH t IN ARRAY ARRAY[
    'products', 'categories', 'orders', 'site_settings', 'reviews', 'blogs', 'blog_comments', 'app_updates', 'affiliate_products'
  ]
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
-- INITIAL SEED DATA (Idempotent)
-- ==============================================================================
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

INSERT INTO public.coupons (code, discount_type, discount_value, min_order_amount, max_discount, is_active)
VALUES
  ('HIKMAT10', 'percentage', 10.00, 1500.00, 500.00, true),
  ('KARAR200', 'fixed', 200.00, 2000.00, 200.00, true),
  ('FREESHIP', 'fixed', 200.00, 1000.00, 200.00, true)
ON CONFLICT (code) DO NOTHING;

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
    "whatsappNumber": "+923097668510",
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

INSERT INTO public.app_updates (version, title, description, release_notes, target_url, is_published, published_by)
SELECT
  '1.0.0',
  'Karar Matab App Launch & PWA Support',
  'Install Karar Matab directly on Android, Windows PC, and iOS devices with automatic updates and instant push alerts.',
  E'- Full Progressive Web App (PWA) install support\n- Automatic update detection with Update Now popup\n- Real-time Web Push notification alerts\n- Public /updates release notes page',
  '/updates',
  true,
  'Karar Matab Team'
WHERE NOT EXISTS (
  SELECT 1 FROM public.app_updates WHERE version = '1.0.0'
);

-- ==============================================================================
-- END OF COMPLETE WEBSITE SCHEMA
-- ==============================================================================
