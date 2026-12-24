-- ==============================================================================
-- KARAR MATAB — WOOCOMMERCE INTEGRATION & ORDER NOTES MIGRATION (Supabase)
-- ==============================================================================
-- Run inside Supabase Dashboard -> SQL Editor (idempotent, safe to re-run).
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.order_notes (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL,
  note TEXT NOT NULL,
  is_customer_note BOOLEAN NOT NULL DEFAULT false,
  author_name TEXT DEFAULT 'Admin',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_order_notes_order_id ON public.order_notes (order_id);

CREATE TABLE IF NOT EXISTS public.woocommerce_sync_log (
  id TEXT PRIMARY KEY,
  direction TEXT NOT NULL,
  entity TEXT NOT NULL,
  status TEXT NOT NULL,
  summary TEXT NOT NULL,
  item_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.woocommerce_entity_map (
  local_type TEXT NOT NULL,
  local_id TEXT NOT NULL,
  wc_id TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (local_type, local_id)
);

ALTER TABLE public.order_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.woocommerce_sync_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.woocommerce_entity_map ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "order_notes_admin_all" ON public.order_notes;
CREATE POLICY "order_notes_admin_all" ON public.order_notes
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "woocommerce_sync_log_admin_all" ON public.woocommerce_sync_log;
CREATE POLICY "woocommerce_sync_log_admin_all" ON public.woocommerce_sync_log
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "woocommerce_entity_map_admin_all" ON public.woocommerce_entity_map;
CREATE POLICY "woocommerce_entity_map_admin_all" ON public.woocommerce_entity_map
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
