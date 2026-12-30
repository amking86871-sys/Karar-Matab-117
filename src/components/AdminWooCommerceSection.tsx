import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Globe,
  Loader2,
  MessageSquarePlus,
  RefreshCw,
  Send,
  Settings2,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Truck,
  Upload,
} from 'lucide-react';
import type { PlacedOrder } from './StoreModals';
import { adminFetch } from '../lib/adminFetch';

interface WooStatusPayload {
  connectedMode: 'live-wordpress' | 'standalone-wc-engine';
  configured: boolean;
  urlInvalid: boolean;
  storeHost: string;
  webhookConfigured: boolean;
  externalApiAuthConfigured: boolean;
  stats: {
    products: number;
    orders: number;
    mappedProducts: number;
    mappedOrders: number;
  };
  lastSync: {
    direction: string;
    entity: string;
    status: string;
    summary: string;
    itemCount: number;
    createdAt: string;
  } | null;
  lastProductSync?: {
    direction?: string;
    entity?: string;
    status: string;
    summary: string;
    itemCount: number;
    createdAt: string;
  } | null;
  syncInProgress?: boolean;
  supportedWebhookTopics?: string[];
  shippingTax: WooShippingTax;
}

interface WooShippingTax {
  currency: string;
  currencySymbol: string;
  flatRateFee: number;
  freeShippingMin: number;
  expressFee: number;
  codFee: number;
  taxEnabled: boolean;
  taxRatePercent: number;
  taxLabel: string;
  defaultOrderStatus: string;
  enableAutoOrderPush: boolean;
}

interface WooSyncLog {
  id: string;
  direction: string;
  entity: string;
  status: string;
  summary: string;
  itemCount: number;
  createdAt: string;
}

interface OrderNote {
  id: string;
  orderId: string;
  note: string;
  isCustomerNote: boolean;
  authorName: string;
  createdAt: string;
}

const WOO_ORDER_STATUSES = [
  'Pending payment',
  'Processing',
  'On hold',
  'Completed',
  'Cancelled',
  'Refunded',
  'Failed',
];

const WC_ENDPOINTS = [
  { label: 'Products List', path: '/api/wc/v3/products' },
  { label: 'Categories', path: '/api/wc/v3/products/categories' },
  { label: 'Orders List', path: '/api/wc/v3/orders' },
  { label: 'Customers', path: '/api/wc/v3/customers' },
  { label: 'Coupons', path: '/api/wc/v3/coupons' },
  { label: 'Sales Reports', path: '/api/wc/v3/reports/sales' },
  { label: 'Shipping Zones', path: '/api/wc/v3/shipping/zones' },
  { label: 'System Status', path: '/api/wc/v3/system_status' },
];

export function AdminWooCommerceSection({
  authToken,
  orders,
  onNotify,
  onRefreshAdminData,
}: {
  authToken: string | null;
  orders: PlacedOrder[];
  onNotify: (msg: string) => void;
  onRefreshAdminData?: () => void;
}) {
  const [status, setStatus] = useState<WooStatusPayload | null>(null);
  const [logs, setLogs] = useState<WooSyncLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [shippingTax, setShippingTax] = useState<WooShippingTax>({
    currency: 'PKR',
    currencySymbol: 'Rs.',
    flatRateFee: 250,
    freeShippingMin: 3500,
    expressFee: 499,
    codFee: 0,
    taxEnabled: false,
    taxRatePercent: 0,
    taxLabel: 'GST',
    defaultOrderStatus: 'Processing',
    enableAutoOrderPush: true,
  });

  const [selectedOrderId, setSelectedOrderId] = useState<string>(orders[0]?.orderId || '');
  const [orderNotes, setOrderNotes] = useState<OrderNote[]>([]);
  const [newNote, setNewNote] = useState('');
  const [isCustomerNote, setIsCustomerNote] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [previewEndpoint, setPreviewEndpoint] = useState<string | null>(null);
  const [previewJson, setPreviewJson] = useState<string>('');

  const getHeaders = useCallback(
    (json = false): HeadersInit => ({
      ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
      ...(json ? { 'Content-Type': 'application/json' } : {}),
    }),
    [authToken]
  );

  const loadWooStatus = useCallback(async () => {
    setLoading(true);
    try {
      const [statusRes, logsRes] = await Promise.all([
        adminFetch('/api/admin/woocommerce/status', { headers: getHeaders() }, authToken),
        adminFetch('/api/admin/woocommerce/logs', { headers: getHeaders() }, authToken),
      ]);
      if (statusRes.ok) {
        const data = (await statusRes.json()) as WooStatusPayload;
        setStatus(data);
        if (data.shippingTax) setShippingTax(data.shippingTax);
      } else {
        const err = await statusRes.json().catch(() => ({}));
        setBanner({
          type: 'err',
          text:
            statusRes.status === 401
              ? 'Admin session expired or missing. Please sign out and sign in again from the Admin login screen.'
              : statusRes.status === 404
              ? 'WooCommerce sync API is not deployed on this host (404). Only /api/webhooks/woocommerce runs on Vercel right now; full sync buttons require the Express server or serverless API routes.'
              : err.error || `Failed to load WooCommerce status (HTTP ${statusRes.status}).`,
        });
      }
      if (logsRes.ok) {
        const logData = await logsRes.json();
        setLogs(Array.isArray(logData.logs) ? logData.logs : []);
      }
    } catch {
      setBanner({ type: 'err', text: 'Failed to load WooCommerce status.' });
    } finally {
      setLoading(false);
    }
  }, [getHeaders, authToken]);

  const loadOrderNotes = useCallback(
    async (orderId: string) => {
      if (!orderId) {
        setOrderNotes([]);
        return;
      }
      try {
        const res = await adminFetch(
          `/api/admin/orders/${encodeURIComponent(orderId)}/notes`,
          { headers: getHeaders() },
          authToken
        );
        if (res.ok) {
          const data = await res.json();
          setOrderNotes(Array.isArray(data.notes) ? data.notes : []);
        }
      } catch {
        setOrderNotes([]);
      }
    },
    [getHeaders, authToken]
  );

  useEffect(() => {
    void loadWooStatus();
  }, [loadWooStatus]);

  useEffect(() => {
    if (!selectedOrderId && orders.length > 0) {
      setSelectedOrderId(orders[0].orderId);
    }
  }, [orders, selectedOrderId]);

  useEffect(() => {
    if (selectedOrderId) {
      void loadOrderNotes(selectedOrderId);
    }
  }, [selectedOrderId, loadOrderNotes]);

  const copyText = (key: string, value: string) => {
    void navigator.clipboard?.writeText(value);
    setCopiedKey(key);
    onNotify('Copied to clipboard');
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const runSyncAction = async (key: string, url: string, method: 'POST' | 'GET' = 'POST') => {
    setBusyAction(key);
    setBanner(null);
    try {
      const res = await adminFetch(url, { method, headers: getHeaders(method === 'POST') }, authToken);
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.ok === false) {
        setBanner({ type: 'err', text: data.error || 'Action failed.' });
      } else {
        setBanner({ type: 'ok', text: data.message || 'WooCommerce action completed.' });
        onNotify(data.message || 'WooCommerce synced.');
        await loadWooStatus();
        onRefreshAdminData?.();
      }
    } catch {
      setBanner({ type: 'err', text: 'Network error while reaching WooCommerce endpoint.' });
    } finally {
      setBusyAction(null);
    }
  };

  const handleDownloadCsv = async (url: string, filename: string, key: string) => {
    setBusyAction(key);
    setBanner(null);
    try {
      const res = await adminFetch(url, { headers: getHeaders() }, authToken);
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setBanner({ type: 'err', text: err.error || 'CSV export failed.' });
        return;
      }
      const blob = await res.blob();
      const objUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = objUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(objUrl);
      setBanner({ type: 'ok', text: `Downloaded ${filename}` });
      void loadWooStatus();
    } catch {
      setBanner({ type: 'err', text: 'Could not export CSV.' });
    } finally {
      setBusyAction(null);
    }
  };

  const handleImportCsv = async (file: File | null) => {
    if (!file) return;
    setBusyAction('import-csv');
    setBanner(null);
    try {
      const csv = await file.text();
      const res = await adminFetch(
        '/api/admin/woocommerce/import/products-csv',
        {
          method: 'POST',
          headers: getHeaders(true),
          body: JSON.stringify({ csv }),
        },
        authToken
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.ok === false) {
        setBanner({ type: 'err', text: data.error || 'CSV import failed.' });
      } else {
        setBanner({ type: 'ok', text: data.message || 'Products imported successfully.' });
        onNotify(data.message || 'WooCommerce CSV imported.');
        await loadWooStatus();
        onRefreshAdminData?.();
      }
    } catch {
      setBanner({ type: 'err', text: 'Failed reading CSV file.' });
    } finally {
      setBusyAction(null);
    }
  };

  const handleSaveShippingTax = async () => {
    setBusyAction('save-shipping');
    setBanner(null);
    try {
      const res = await adminFetch(
        '/api/admin/woocommerce/shipping-tax',
        {
          method: 'PUT',
          headers: getHeaders(true),
          body: JSON.stringify(shippingTax),
        },
        authToken
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setBanner({ type: 'err', text: data.error || 'Could not save shipping & tax settings.' });
      } else {
        setShippingTax(data.shippingTax);
        setBanner({ type: 'ok', text: 'WooCommerce shipping zones, tax rates & order settings saved.' });
        onNotify('Shipping & tax saved.');
      }
    } catch {
      setBanner({ type: 'err', text: 'Failed saving settings.' });
    } finally {
      setBusyAction(null);
    }
  };

  const handleUpdateOrderStatus = async (orderId: string, nextStatus: string) => {
    setBusyAction('order-status');
    try {
      const res = await adminFetch(
        `/api/admin/orders/${encodeURIComponent(orderId)}`,
        {
          method: 'PATCH',
          headers: getHeaders(true),
          body: JSON.stringify({ status: nextStatus }),
        },
        authToken
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setBanner({ type: 'err', text: data.error || 'Failed updating status.' });
      } else {
        setBanner({ type: 'ok', text: `Order ${orderId} updated to "${nextStatus}".` });
        onNotify(`Order status: ${nextStatus}`);
        onRefreshAdminData?.();
      }
    } catch {
      setBanner({ type: 'err', text: 'Status update request failed.' });
    } finally {
      setBusyAction(null);
    }
  };

  const handleAddOrderNote = async () => {
    if (!selectedOrderId || !newNote.trim()) return;
    setBusyAction('add-note');
    try {
      const res = await adminFetch(
        `/api/admin/orders/${encodeURIComponent(selectedOrderId)}/notes`,
        {
          method: 'POST',
          headers: getHeaders(true),
          body: JSON.stringify({ note: newNote.trim(), isCustomerNote }),
        },
        authToken
      );
      if (res.ok) {
        setNewNote('');
        await loadOrderNotes(selectedOrderId);
        onNotify('Order note added.');
      } else {
        const err = await res.json().catch(() => ({}));
        setBanner({ type: 'err', text: err.error || 'Could not add order note.' });
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleDeleteNote = async (noteId: string) => {
    if (!selectedOrderId) return;
    await adminFetch(
      `/api/admin/orders/${encodeURIComponent(selectedOrderId)}/notes/${encodeURIComponent(noteId)}`,
      { method: 'DELETE', headers: getHeaders() },
      authToken
    );
    await loadOrderNotes(selectedOrderId);
  };

  const handlePreviewEndpoint = async (path: string) => {
    setPreviewEndpoint(path);
    setPreviewJson('Loading...');
    try {
      const res = await fetch(path, { headers: getHeaders() });
      const data = await res.json();
      setPreviewJson(JSON.stringify(data, null, 2).slice(0, 6000));
    } catch {
      setPreviewJson('Failed to fetch endpoint response.');
    }
  };

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const webhookUrl = `${origin}/api/webhooks/woocommerce`;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-[#043616] via-[#074d1b] to-[#0a5c22] text-white p-5 sm:p-6 shadow-md">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 text-xs font-bold px-2.5 py-1 rounded-full bg-white/15 border border-white/25">
              <ShoppingBag className="w-3.5 h-3.5 text-[#facc15]" />
              <span>WooCommerce Engine & REST API v3</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
              Full WooCommerce Control Center
            </h2>
            <p className="text-xs sm:text-sm text-emerald-100 max-w-2xl">
              Manage WooCommerce-compatible REST API v3 endpoints, live WordPress store sync,
              standard WooCommerce CSV import/export, Pakistan shipping zones, GST tax rates,
              webhooks, and order notes from one dashboard.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold border ${
                status?.configured
                  ? 'bg-emerald-400/20 border-emerald-300/40 text-emerald-50'
                  : 'bg-amber-400/20 border-amber-300/40 text-amber-50'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  status?.configured ? 'bg-emerald-300' : 'bg-amber-300'
                }`}
              />
              {status?.configured
                ? `Live Sync: ${status.storeHost}`
                : 'Built-in WC Engine Active'}
            </span>
            <button
              type="button"
              onClick={() => void loadWooStatus()}
              disabled={loading}
              className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* KPI Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-5">
          {[
            { label: 'Store Products', value: status?.stats.products ?? 0, sub: 'WC REST v3 ready' },
            { label: 'Total Orders', value: status?.stats.orders ?? 0, sub: 'Full WC statuses' },
            {
              label: 'Synced Mapped',
              value: `${status?.stats.mappedProducts ?? 0} / ${status?.stats.mappedOrders ?? 0}`,
              sub: 'Products / Orders',
            },
            {
              label: 'Webhook Guard',
              value: status?.webhookConfigured ? 'HMAC Ready' : 'Set Secret',
              sub: status?.webhookConfigured ? 'SHA-256 verified' : 'Optional for WP sync',
            },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-xl bg-white/10 border border-white/15 p-3"
            >
              <div className="text-[11px] font-semibold text-emerald-100">{stat.label}</div>
              <div className="text-lg sm:text-xl font-extrabold mt-0.5 tabular-nums">
                {stat.value}
              </div>
              <div className="text-[11px] text-emerald-200/80">{stat.sub}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Feedback Banner */}
      {banner && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-semibold flex items-center justify-between gap-3 ${
            banner.type === 'ok'
              ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
              : 'bg-red-50 dark:bg-red-950/50 border-red-200 dark:border-red-800 text-red-700 dark:text-red-300'
          }`}
        >
          <div className="flex items-center gap-2">
            {banner.type === 'ok' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{banner.text}</span>
          </div>
          <button type="button" onClick={() => setBanner(null)} className="font-bold cursor-pointer">
            ✕
          </button>
        </div>
      )}

      {/* Live WordPress / WooCommerce Sync + CSV Export/Import */}
      <div className="grid lg:grid-cols-2 gap-5">
        {/* Live Sync */}
        <div className="bg-white dark:bg-[#102017] rounded-2xl border border-gray-200 dark:border-emerald-900 p-5 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950 flex items-center justify-center text-[#074d1b] dark:text-emerald-300">
              <Globe className="w-4.5 h-4.5" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-gray-900 dark:text-white">
                Live WordPress / WooCommerce Sync
              </h3>
              <p className="text-[11px] text-gray-500 dark:text-gray-400">
                Two-way sync using server-side REST API v3 secrets (keys never exposed to browser)
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              disabled={busyAction !== null || Boolean(status?.syncInProgress)}
              onClick={() => void runSyncAction('two-way-prod', '/api/admin/woocommerce/sync/products')}
              className="w-full px-4 py-2.5 rounded-xl bg-[#033F12] hover:bg-[#053814] text-white text-xs font-extrabold inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              {busyAction === 'two-way-prod' || status?.syncInProgress ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5" />
              )}
              <span>
                {busyAction === 'two-way-prod' || status?.syncInProgress
                  ? 'Syncing Products (Two-Way)…'
                  : 'Sync Products (Two-Way)'}
              </span>
            </button>

            <div className="grid sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => void runSyncAction('test', '/api/admin/woocommerce/test')}
                className="px-3.5 py-2.5 rounded-xl bg-[#074d1b] hover:bg-[#053814] text-white text-xs font-bold inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
              >
                {busyAction === 'test' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ShieldCheck className="w-3.5 h-3.5" />}
                <span>Test WP Connection</span>
              </button>
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => void runSyncAction('pull-prod', '/api/admin/woocommerce/sync/pull-products')}
                className="px-3.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
              >
                {busyAction === 'pull-prod' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                <span>Pull Products from Woo</span>
              </button>
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => void runSyncAction('push-prod', '/api/admin/woocommerce/sync/push-products')}
                className="px-3.5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-[#142611] text-xs font-extrabold inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
              >
                {busyAction === 'push-prod' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                <span>Push Products to Woo</span>
              </button>
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => void runSyncAction('pull-orders', '/api/admin/woocommerce/sync/pull-orders')}
                className="px-3.5 py-2.5 rounded-xl bg-gray-900 dark:bg-emerald-900 hover:bg-gray-800 text-white text-xs font-bold inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
              >
                {busyAction === 'pull-orders' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ShoppingBag className="w-3.5 h-3.5" />}
                <span>Pull Orders from Woo</span>
              </button>
            </div>

            {status?.lastProductSync && (
              <div className="rounded-lg bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 px-3 py-2 text-[11px] text-emerald-900 dark:text-emerald-200">
                <span className="font-bold">Last Product Sync ({status.lastProductSync.status}):</span>{' '}
                {status.lastProductSync.summary}{' '}
                <span className="text-emerald-700/80 dark:text-emerald-300/75">
                  ({new Date(status.lastProductSync.createdAt).toLocaleString()})
                </span>
              </div>
            )}
          </div>

          <div className="rounded-xl bg-gray-50 dark:bg-[#0b1610] border border-gray-200 dark:border-emerald-900 p-3 space-y-1.5">
            <div className="text-[11px] font-bold text-gray-700 dark:text-gray-300">
              Webhook Receiver URL (add in WooCommerce → Settings → Advanced → Webhooks)
            </div>
            <div className="flex items-center gap-2">
              <code className="flex-1 text-[11px] bg-white dark:bg-[#102017] border border-gray-200 dark:border-emerald-800 px-2.5 py-1.5 rounded-lg truncate text-gray-800 dark:text-emerald-200">
                {webhookUrl}
              </code>
              <button
                type="button"
                onClick={() => copyText('webhook', webhookUrl)}
                className="px-2.5 py-1.5 rounded-lg bg-emerald-100 dark:bg-emerald-900 text-[#074d1b] dark:text-emerald-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                {copiedKey === 'webhook' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>Copy</span>
              </button>
            </div>
            <div className="text-[11px] text-gray-500 dark:text-gray-400">
              Supported topics: <span className="font-mono">product.created</span>,{' '}
              <span className="font-mono">product.updated</span>,{' '}
              <span className="font-mono">product.deleted</span>,{' '}
              <span className="font-mono">product.restored</span>,{' '}
              <span className="font-mono">order.created</span>,{' '}
              <span className="font-mono">order.updated</span>
            </div>
          </div>
        </div>

        {/* CSV Import & Export */}
        <div className="bg-white dark:bg-[#102017] rounded-2xl border border-gray-200 dark:border-emerald-900 p-5 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-950/40 flex items-center justify-center text-amber-700 dark:text-amber-300">
              <FileSpreadsheet className="w-4.5 h-4.5" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-gray-900 dark:text-white">
                Standard WooCommerce CSV Import & Export
              </h3>
              <p className="text-[11px] text-gray-500 dark:text-gray-400">
                Direct 1-click compatibility with WordPress → WooCommerce → Products → Import
              </p>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() =>
                void handleDownloadCsv(
                  '/api/admin/woocommerce/export/products-csv',
                  'karar-matab-woocommerce-products.csv',
                  'exp-prod'
                )
              }
              className="px-3.5 py-2.5 rounded-xl border border-[#074d1b]/30 bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 text-[#074d1b] dark:text-emerald-200 text-xs font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              {busyAction === 'exp-prod' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
              <span>Export Products CSV</span>
            </button>
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() =>
                void handleDownloadCsv(
                  '/api/admin/woocommerce/export/orders-csv',
                  'karar-matab-woocommerce-orders.csv',
                  'exp-ord'
                )
              }
              className="px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-emerald-800 bg-gray-50 dark:bg-[#0b1610] hover:bg-gray-100 text-gray-800 dark:text-gray-200 text-xs font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              {busyAction === 'exp-ord' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
              <span>Export Orders CSV</span>
            </button>
          </div>

          <label className="block rounded-xl border-2 border-dashed border-emerald-300 dark:border-emerald-800 bg-emerald-50/40 dark:bg-emerald-950/20 p-4 text-center cursor-pointer hover:border-[#074d1b] transition-colors">
            <input
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0] || null;
                void handleImportCsv(file);
                e.target.value = '';
              }}
            />
            <div className="inline-flex flex-col items-center gap-1">
              {busyAction === 'import-csv' ? (
                <Loader2 className="w-5 h-5 animate-spin text-[#074d1b]" />
              ) : (
                <Upload className="w-5 h-5 text-[#074d1b] dark:text-emerald-300" />
              )}
              <span className="text-xs font-extrabold text-gray-900 dark:text-white">
                Import WooCommerce Products CSV
              </span>
              <span className="text-[11px] text-gray-500 dark:text-gray-400">
                Supports SKU, Regular/Sale Price, Stock, Categories, Tags, Images & Pack Sizes
              </span>
            </div>
          </label>
        </div>
      </div>

      {/* Shipping Zones, Tax Rates & Order Settings */}
      <div className="bg-white dark:bg-[#102017] rounded-2xl border border-gray-200 dark:border-emerald-900 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950 flex items-center justify-center text-[#074d1b] dark:text-emerald-300">
              <Truck className="w-4.5 h-4.5" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-gray-900 dark:text-white">
                Shipping Zones, Tax Rates & WooCommerce Checkout Rules
              </h3>
              <p className="text-[11px] text-gray-500 dark:text-gray-400">
                Configure nationwide Pakistan shipping fees, free shipping threshold, GST, and default order status
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={busyAction === 'save-shipping'}
            onClick={() => void handleSaveShippingTax()}
            className="px-4 py-2 rounded-xl bg-[#074d1b] hover:bg-[#053814] text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
          >
            {busyAction === 'save-shipping' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Settings2 className="w-3.5 h-3.5" />}
            <span>Save Shipping & Tax</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <label className="space-y-1">
            <span className="font-bold text-gray-700 dark:text-gray-300">Flat Rate Fee (Rs.)</span>
            <input
              type="number"
              min={0}
              value={shippingTax.flatRateFee}
              onChange={(e) => setShippingTax({ ...shippingTax, flatRateFee: Number(e.target.value) || 0 })}
              className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-emerald-800 bg-white dark:bg-[#0b1610] text-gray-900 dark:text-white"
            />
          </label>
          <label className="space-y-1">
            <span className="font-bold text-gray-700 dark:text-gray-300">Free Shipping Min (Rs.)</span>
            <input
              type="number"
              min={0}
              value={shippingTax.freeShippingMin}
              onChange={(e) => setShippingTax({ ...shippingTax, freeShippingMin: Number(e.target.value) || 0 })}
              className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-emerald-800 bg-white dark:bg-[#0b1610] text-gray-900 dark:text-white"
            />
          </label>
          <label className="space-y-1">
            <span className="font-bold text-gray-700 dark:text-gray-300">Express 24h Fee (Rs.)</span>
            <input
              type="number"
              min={0}
              value={shippingTax.expressFee}
              onChange={(e) => setShippingTax({ ...shippingTax, expressFee: Number(e.target.value) || 0 })}
              className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-emerald-800 bg-white dark:bg-[#0b1610] text-gray-900 dark:text-white"
            />
          </label>
          <label className="space-y-1">
            <span className="font-bold text-gray-700 dark:text-gray-300">COD Handling Fee (Rs.)</span>
            <input
              type="number"
              min={0}
              value={shippingTax.codFee}
              onChange={(e) => setShippingTax({ ...shippingTax, codFee: Number(e.target.value) || 0 })}
              className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-emerald-800 bg-white dark:bg-[#0b1610] text-gray-900 dark:text-white"
            />
          </label>
          <label className="space-y-1">
            <span className="font-bold text-gray-700 dark:text-gray-300">Tax Label</span>
            <input
              type="text"
              value={shippingTax.taxLabel}
              onChange={(e) => setShippingTax({ ...shippingTax, taxLabel: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-emerald-800 bg-white dark:bg-[#0b1610] text-gray-900 dark:text-white"
            />
          </label>
          <label className="space-y-1">
            <span className="font-bold text-gray-700 dark:text-gray-300">Tax Rate (%)</span>
            <input
              type="number"
              min={0}
              max={50}
              step={0.5}
              value={shippingTax.taxRatePercent}
              onChange={(e) => setShippingTax({ ...shippingTax, taxRatePercent: Number(e.target.value) || 0 })}
              className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-emerald-800 bg-white dark:bg-[#0b1610] text-gray-900 dark:text-white"
            />
          </label>
          <label className="space-y-1">
            <span className="font-bold text-gray-700 dark:text-gray-300">Default Order Status</span>
            <select
              value={shippingTax.defaultOrderStatus}
              onChange={(e) => setShippingTax({ ...shippingTax, defaultOrderStatus: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-emerald-800 bg-white dark:bg-[#0b1610] text-gray-900 dark:text-white"
            >
              {WOO_ORDER_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </label>
          <div className="flex flex-col justify-end gap-2">
            <label className="inline-flex items-center gap-2 font-semibold text-gray-700 dark:text-gray-300 cursor-pointer">
              <input
                type="checkbox"
                checked={shippingTax.taxEnabled}
                onChange={(e) => setShippingTax({ ...shippingTax, taxEnabled: e.target.checked })}
                className="rounded text-[#074d1b]"
              />
              <span>Enable Tax</span>
            </label>
            <label className="inline-flex items-center gap-2 font-semibold text-gray-700 dark:text-gray-300 cursor-pointer">
              <input
                type="checkbox"
                checked={shippingTax.enableAutoOrderPush}
                onChange={(e) => setShippingTax({ ...shippingTax, enableAutoOrderPush: e.target.checked })}
                className="rounded text-[#074d1b]"
              />
              <span>Auto-push orders to WP</span>
            </label>
          </div>
        </div>
      </div>

      {/* WooCommerce Order Status & Notes Manager */}
      <div className="bg-white dark:bg-[#102017] rounded-2xl border border-gray-200 dark:border-emerald-900 p-5 space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950 flex items-center justify-center text-[#074d1b] dark:text-emerald-300">
            <MessageSquarePlus className="w-4.5 h-4.5" />
          </div>
          <div>
            <h3 className="font-extrabold text-sm text-gray-900 dark:text-white">
              WooCommerce Order Workflow & Notes
            </h3>
            <p className="text-[11px] text-gray-500 dark:text-gray-400">
              Switch orders between exact WooCommerce statuses, push to WordPress, and attach private or customer notes
            </p>
          </div>
        </div>

        {orders.length === 0 ? (
          <p className="text-xs text-gray-500 dark:text-gray-400">
            No orders available yet. Orders placed on the storefront will appear here automatically.
          </p>
        ) : (
          <div className="grid lg:grid-cols-2 gap-4">
            <div className="space-y-3">
              <label className="block space-y-1 text-xs">
                <span className="font-bold text-gray-700 dark:text-gray-300">Select Order</span>
                <select
                  value={selectedOrderId}
                  onChange={(e) => setSelectedOrderId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-emerald-800 bg-white dark:bg-[#0b1610] text-gray-900 dark:text-white"
                >
                  {orders.map((o) => (
                    <option key={o.orderId} value={o.orderId}>
                      #{o.orderId} — {o.customerName} (Rs. {o.total}) [{o.status}]
                    </option>
                  ))}
                </select>
              </label>

              <div className="flex flex-wrap gap-1.5">
                {WOO_ORDER_STATUSES.map((st) => (
                  <button
                    key={st}
                    type="button"
                    disabled={busyAction === 'order-status' || !selectedOrderId}
                    onClick={() => void handleUpdateOrderStatus(selectedOrderId, st)}
                    className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold border border-gray-200 dark:border-emerald-800 hover:bg-[#074d1b] hover:text-white dark:hover:bg-emerald-700 text-gray-700 dark:text-gray-200 transition-colors cursor-pointer"
                  >
                    {st}
                  </button>
                ))}
              </div>

              <button
                type="button"
                disabled={busyAction === 'push-ord' || !selectedOrderId}
                onClick={() =>
                  void runSyncAction(
                    'push-ord',
                    `/api/admin/woocommerce/sync/push-order/${encodeURIComponent(selectedOrderId)}`
                  )
                }
                className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-[#142611] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Push Order #{selectedOrderId} to WordPress WooCommerce</span>
              </button>
            </div>

            <div className="space-y-2.5">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  placeholder="Write order note (tracking ID, packing note, etc.)..."
                  className="flex-1 px-3 py-2 rounded-lg border border-gray-300 dark:border-emerald-800 bg-white dark:bg-[#0b1610] text-xs text-gray-900 dark:text-white"
                />
                <button
                  type="button"
                  disabled={busyAction === 'add-note' || !newNote.trim()}
                  onClick={() => void handleAddOrderNote()}
                  className="px-3.5 py-2 rounded-lg bg-[#074d1b] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  Add
                </button>
              </div>
              <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-gray-600 dark:text-gray-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isCustomerNote}
                  onChange={(e) => setIsCustomerNote(e.target.checked)}
                  className="rounded text-[#074d1b]"
                />
                <span>Mark as Customer Note (unchecked = Private Admin Note)</span>
              </label>

              <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
                {orderNotes.length === 0 ? (
                  <p className="text-[11px] text-gray-500 dark:text-gray-400">
                    No notes for order #{selectedOrderId} yet.
                  </p>
                ) : (
                  orderNotes.map((n) => (
                    <div
                      key={n.id}
                      className={`p-2.5 rounded-lg border text-xs flex items-start justify-between gap-2 ${
                        n.isCustomerNote
                          ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800'
                          : 'bg-gray-50 dark:bg-[#0b1610] border-gray-200 dark:border-emerald-900'
                      }`}
                    >
                      <div className="space-y-0.5">
                        <div className="font-medium text-gray-900 dark:text-white">{n.note}</div>
                        <div className="text-[10px] text-gray-500 dark:text-gray-400">
                          {n.isCustomerNote ? 'Customer Note' : 'Private Note'} • {n.authorName} •{' '}
                          {new Date(n.createdAt).toLocaleString()}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleDeleteNote(n.id)}
                        className="text-red-500 hover:text-red-700 cursor-pointer"
                        aria-label="Delete note"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* REST API v3 Endpoint Explorer & Sync Logs */}
      <div className="grid lg:grid-cols-2 gap-5">
        <div className="bg-white dark:bg-[#102017] rounded-2xl border border-gray-200 dark:border-emerald-900 p-5 space-y-3">
          <h3 className="font-extrabold text-sm text-gray-900 dark:text-white">
            Built-in WooCommerce REST API v3 Endpoints
          </h3>
          <p className="text-[11px] text-gray-500 dark:text-gray-400">
            Protected by Admin Bearer token or Basic Auth (<span className="font-mono">WOOCOMMERCE_API_KEY</span> /{' '}
            <span className="font-mono">WOOCOMMERCE_API_SECRET</span>).
          </p>
          <div className="space-y-1.5">
            {WC_ENDPOINTS.map((ep) => (
              <div
                key={ep.path}
                className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-gray-50 dark:bg-[#0b1610] border border-gray-200 dark:border-emerald-900"
              >
                <div className="min-w-0">
                  <div className="text-[11px] font-bold text-gray-800 dark:text-gray-200">{ep.label}</div>
                  <div className="text-[10px] font-mono text-gray-500 truncate">{ep.path}</div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => void handlePreviewEndpoint(ep.path)}
                    className="px-2 py-1 rounded bg-white dark:bg-[#102017] border border-gray-200 dark:border-emerald-800 text-[10px] font-bold text-[#074d1b] dark:text-emerald-300 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <ExternalLink className="w-3 h-3" />
                    <span>Preview</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => copyText(ep.path, `${origin}${ep.path}`)}
                    className="p-1 rounded bg-emerald-100 dark:bg-emerald-900 text-[#074d1b] dark:text-emerald-200 cursor-pointer"
                    aria-label={`Copy ${ep.label}`}
                  >
                    {copiedKey === ep.path ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  </button>
                </div>
              </div>
            ))}
          </div>

          {previewEndpoint && (
            <div className="mt-2 space-y-1">
              <div className="flex items-center justify-between text-[11px] font-bold text-gray-700 dark:text-gray-300">
                <span>Live JSON Preview: {previewEndpoint}</span>
                <button
                  type="button"
                  onClick={() => setPreviewEndpoint(null)}
                  className="text-gray-500 hover:text-gray-800 cursor-pointer"
                >
                  Close
                </button>
              </div>
              <pre className="max-h-52 overflow-auto rounded-xl bg-[#071910] text-emerald-200 text-[10px] p-3 font-mono">
                {previewJson}
              </pre>
            </div>
          )}
        </div>

        <div className="bg-white dark:bg-[#102017] rounded-2xl border border-gray-200 dark:border-emerald-900 p-5 space-y-3">
          <h3 className="font-extrabold text-sm text-gray-900 dark:text-white">
            Sync Activity Log & Environment Setup
          </h3>
          <div className="rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 p-3 text-[11px] text-amber-900 dark:text-amber-200 space-y-1">
            <div className="font-extrabold">Server Secrets for Live WordPress Sync:</div>
            <div className="font-mono text-[10px] leading-relaxed">
              WOOCOMMERCE_URL=https://your-wordpress-site.com<br />
              WOOCOMMERCE_CONSUMER_KEY=ck_...<br />
              WOOCOMMERCE_CONSUMER_SECRET=cs_...<br />
              WOOCOMMERCE_WEBHOOK_SECRET=...
            </div>
          </div>

          <div className="max-h-64 overflow-y-auto space-y-1.5 pr-1">
            {logs.length === 0 ? (
              <p className="text-xs text-gray-500 dark:text-gray-400">
                No sync or CSV export logs recorded yet.
              </p>
            ) : (
              logs.map((log) => (
                <div
                  key={log.id}
                  className="p-2.5 rounded-lg border border-gray-200 dark:border-emerald-900 bg-gray-50 dark:bg-[#0b1610] text-xs flex items-start justify-between gap-2"
                >
                  <div>
                    <div className="font-bold text-gray-900 dark:text-white">
                      [{log.direction.toUpperCase()} • {log.entity}] {log.summary}
                    </div>
                    <div className="text-[10px] text-gray-500 dark:text-gray-400">
                      {new Date(log.createdAt).toLocaleString()}
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                      log.status === 'success'
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200'
                        : 'bg-red-100 text-red-700 dark:bg-red-900/60 dark:text-red-200'
                    }`}
                  >
                    {log.status}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
