-- ==============================================================================
-- KARAR MATAB — SECURE WOOCOMMERCE WEBHOOK IDEMPOTENCY & AUDIT LOG (Supabase)
-- ==============================================================================
-- Run inside Supabase Dashboard -> SQL Editor (idempotent, safe to re-run).
-- Stores event delivery keys to prevent duplicate processing without storing
-- webhook secrets, HMAC signatures, or raw customer PII.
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

CREATE INDEX IF NOT EXISTS idx_wc_webhook_events_created_at
  ON public.woocommerce_webhook_events (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_wc_webhook_events_wc_order_id
  ON public.woocommerce_webhook_events (wc_order_id);

ALTER TABLE public.woocommerce_webhook_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "wc_webhook_events_admin_select" ON public.woocommerce_webhook_events;
CREATE POLICY "wc_webhook_events_admin_select" ON public.woocommerce_webhook_events
  FOR SELECT USING (public.is_admin());

DROP POLICY IF EXISTS "wc_webhook_events_admin_all" ON public.woocommerce_webhook_events;
CREATE POLICY "wc_webhook_events_admin_all" ON public.woocommerce_webhook_events
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ==============================================================================
-- OPTIONAL: Expand public.orders status CHECK constraint to include all
-- WooCommerce order statuses safely (keeps all existing statuses valid).
-- ==============================================================================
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
