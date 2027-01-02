-- ============================================================================
-- Karar Matab — Blog Post Management SQL Migration + Strict RLS & Storage Rules
-- Run this in your Supabase SQL Editor (idempotent / safe to re-run).
-- ============================================================================

-- 1. Create blogs table if it does not already exist
CREATE TABLE IF NOT EXISTS public.blogs (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  read_time TEXT DEFAULT '4 min read',
  category TEXT NOT NULL DEFAULT 'General Wellness',
  summary TEXT NOT NULL DEFAULT '',
  content JSONB NOT NULL DEFAULT '[]'::jsonb,
  related_product_id TEXT DEFAULT '',
  is_published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Add new Blog Post Management columns safely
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

-- 3. Enforce status check and unique slug (ignores empty legacy slugs)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'blogs_status_check'
  ) THEN
    ALTER TABLE public.blogs
      ADD CONSTRAINT blogs_status_check
      CHECK (status IN ('draft', 'published', 'scheduled'));
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS idx_blogs_unique_slug
  ON public.blogs (lower(slug))
  WHERE slug IS NOT NULL AND slug <> '';

CREATE INDEX IF NOT EXISTS idx_blogs_status_scheduled
  ON public.blogs (status, scheduled_at DESC);

-- 4. Row Level Security (RLS) on public.blogs
--    Only the configured admin email can create, edit, delete, or view drafts.
ALTER TABLE public.blogs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read published blogs" ON public.blogs;
DROP POLICY IF EXISTS "Admins can read all blogs" ON public.blogs;
DROP POLICY IF EXISTS "Admins can insert blogs" ON public.blogs;
DROP POLICY IF EXISTS "Admins can update blogs" ON public.blogs;
DROP POLICY IF EXISTS "Admins can delete blogs" ON public.blogs;

-- Replace the email below with your own admin email if different
CREATE POLICY "Public can read published blogs"
  ON public.blogs
  FOR SELECT
  USING (
    status = 'published'
    OR (status = 'scheduled' AND scheduled_at IS NOT NULL AND scheduled_at <= now())
  );

CREATE POLICY "Admins can read all blogs"
  ON public.blogs
  FOR SELECT
  TO authenticated
  USING (lower(auth.jwt() ->> 'email') = 'mushahidrafiqe744@gmail.com');

CREATE POLICY "Admins can insert blogs"
  ON public.blogs
  FOR INSERT
  TO authenticated
  WITH CHECK (lower(auth.jwt() ->> 'email') = 'mushahidrafiqe744@gmail.com');

CREATE POLICY "Admins can update blogs"
  ON public.blogs
  FOR UPDATE
  TO authenticated
  USING (lower(auth.jwt() ->> 'email') = 'mushahidrafiqe744@gmail.com')
  WITH CHECK (lower(auth.jwt() ->> 'email') = 'mushahidrafiqe744@gmail.com');

CREATE POLICY "Admins can delete blogs"
  ON public.blogs
  FOR DELETE
  TO authenticated
  USING (lower(auth.jwt() ->> 'email') = 'mushahidrafiqe744@gmail.com');

-- 5. Storage bucket policies (public read, admin-only upload/update/delete)
--    Make sure the "product-images" bucket exists in Supabase Storage.
DROP POLICY IF EXISTS "Public read product-images" ON storage.objects;
DROP POLICY IF EXISTS "Admin upload product-images" ON storage.objects;
DROP POLICY IF EXISTS "Admin update product-images" ON storage.objects;
DROP POLICY IF EXISTS "Admin delete product-images" ON storage.objects;

CREATE POLICY "Public read product-images"
  ON storage.objects
  FOR SELECT
  USING (bucket_id = 'product-images');

CREATE POLICY "Admin upload product-images"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'product-images'
    AND lower(auth.jwt() ->> 'email') = 'mushahidrafiqe744@gmail.com'
  );

CREATE POLICY "Admin update product-images"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'product-images'
    AND lower(auth.jwt() ->> 'email') = 'mushahidrafiqe744@gmail.com'
  );

CREATE POLICY "Admin delete product-images"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'product-images'
    AND lower(auth.jwt() ->> 'email') = 'mushahidrafiqe744@gmail.com'
  );
