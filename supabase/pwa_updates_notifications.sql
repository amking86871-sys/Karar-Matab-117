-- ==============================================================================
-- KARAR MATAB — PWA UPDATES & WEB PUSH NOTIFICATIONS MIGRATION
-- Compatible with Supabase PostgreSQL & Vercel Deployment
-- ==============================================================================
-- Instructions:
-- 1. Open your Supabase Project Dashboard -> SQL Editor.
-- 2. Click "+ New query", paste this entire file, and click "Run".
-- 3. Idempotent: safe to run multiple times without affecting existing tables.
-- ==============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ==============================================================================
-- 1. APP UPDATES TABLE (Stores every published release & notification history)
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

CREATE INDEX IF NOT EXISTS idx_app_updates_published_at
  ON public.app_updates (published_at DESC);

CREATE INDEX IF NOT EXISTS idx_app_updates_version
  ON public.app_updates (version);

-- ==============================================================================
-- 2. PUSH SUBSCRIPTIONS TABLE (Stores Web Push API browser endpoints)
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

CREATE INDEX IF NOT EXISTS idx_push_subscriptions_active
  ON public.push_subscriptions (is_active)
  WHERE is_active = true;

-- ==============================================================================
-- 3. SAFE ADMIN CHECK (Reuses existing public.is_admin() if present)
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
-- 4. ROW LEVEL SECURITY (RLS) POLICIES
-- ==============================================================================
ALTER TABLE public.app_updates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;

-- App Updates: anyone can read published updates; only admins can create/modify/delete
DROP POLICY IF EXISTS "app_updates_read_public" ON public.app_updates;
CREATE POLICY "app_updates_read_public" ON public.app_updates
  FOR SELECT
  USING (is_published = true OR public.is_admin());

DROP POLICY IF EXISTS "app_updates_admin_insert" ON public.app_updates;
CREATE POLICY "app_updates_admin_insert" ON public.app_updates
  FOR INSERT
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "app_updates_admin_update" ON public.app_updates;
CREATE POLICY "app_updates_admin_update" ON public.app_updates
  FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "app_updates_admin_delete" ON public.app_updates;
CREATE POLICY "app_updates_admin_delete" ON public.app_updates
  FOR DELETE
  USING (public.is_admin());

-- Push Subscriptions: users can register/deactivate their own subscription;
-- only admins (or server service_role) can list/read all subscriber endpoints.
DROP POLICY IF EXISTS "push_subscriptions_insert_public" ON public.push_subscriptions;
CREATE POLICY "push_subscriptions_insert_public" ON public.push_subscriptions
  FOR INSERT
  WITH CHECK (
    endpoint LIKE 'https://%'
    AND char_length(p256dh) >= 20
    AND char_length(auth) >= 8
  );

DROP POLICY IF EXISTS "push_subscriptions_admin_select" ON public.push_subscriptions;
CREATE POLICY "push_subscriptions_admin_select" ON public.push_subscriptions
  FOR SELECT
  USING (public.is_admin() OR (auth.uid() IS NOT NULL AND auth.uid() = user_id));

DROP POLICY IF EXISTS "push_subscriptions_admin_update" ON public.push_subscriptions;
CREATE POLICY "push_subscriptions_admin_update" ON public.push_subscriptions
  FOR UPDATE
  USING (public.is_admin() OR (auth.uid() IS NOT NULL AND auth.uid() = user_id))
  WITH CHECK (public.is_admin() OR (auth.uid() IS NOT NULL AND auth.uid() = user_id));

DROP POLICY IF EXISTS "push_subscriptions_admin_delete" ON public.push_subscriptions;
CREATE POLICY "push_subscriptions_admin_delete" ON public.push_subscriptions
  FOR DELETE
  USING (public.is_admin() OR (auth.uid() IS NOT NULL AND auth.uid() = user_id));

-- Safe public aggregate count helper (exposes count only, never endpoints/keys)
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
-- 5. REALTIME PUBLICATION (So open tabs instantly detect newly published updates)
-- ==============================================================================
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'app_updates'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.app_updates;
  END IF;
END $$;

-- ==============================================================================
-- 6. INITIAL BASELINE RELEASE RECORD (Idempotent)
-- ==============================================================================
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
