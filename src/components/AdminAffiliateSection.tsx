import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Check,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  Globe2,
  Home,
  Image as ImageIcon,
  Link2,
  MousePointerClick,
  Plus,
  RefreshCw,
  Search,
  Store,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  AFFILIATE_CATEGORIES,
  AFFILIATE_CURRENCIES,
  AFFILIATE_MARKETS,
  AffiliateClickReport,
  AffiliateProduct,
  formatAffiliatePrice,
} from '../data/products';
import {
  mergeAffiliateProductLists,
  normalizeImageUrlInput,
  sanitizeExternalTrackingUrl,
} from '../lib/storefrontSanitize';
import { uploadProductImage } from '../lib/supabaseService';

interface AdminAffiliateSectionProps {
  affiliateProducts: AffiliateProduct[];
  currency: 'PKR' | 'USD' | 'AED';
  authToken: string | null;
  onSyncAffiliateProducts: (
    nextList: AffiliateProduct[],
    deletedIds?: string[]
  ) => Promise<void> | void;
  onOpenPublicAffiliatePage?: () => void;
  onNotify: (msg: string) => void;
}

const DEFAULT_IMAGE = '/src/assets/images/best_pure_shilajit_1798115738409.jpg';

function escapeCsvCell(value: unknown): string {
  const raw = String(value ?? '');
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

function formatClickTime(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function AdminAffiliateSection({
  affiliateProducts,
  currency,
  authToken,
  onSyncAffiliateProducts,
  onOpenPublicAffiliatePage,
  onNotify,
}: AdminAffiliateSectionProps) {
  const [subView, setSubView] = useState<'catalog' | 'reports'>('catalog');
  const [items, setItems] = useState<AffiliateProduct[]>(affiliateProducts);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [countryFilter, setCountryFilter] = useState('All');
  const [currencyFilter, setCurrencyFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Partial<AffiliateProduct> | null>(null);
  const [customCountryMode, setCustomCountryMode] = useState(false);
  const [customCategoryMode, setCustomCategoryMode] = useState(false);

  const [report, setReport] = useState<AffiliateClickReport | null>(null);
  const [reportLoading, setReportLoading] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);

  useEffect(() => {
    setItems(affiliateProducts);
  }, [affiliateProducts]);

  useEffect(() => {
    if (!editing) {
      setCustomCountryMode(false);
      setCustomCategoryMode(false);
    }
  }, [editing]);

  const loadAffiliateList = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/affiliate-products?includeInactive=1', {
        cache: 'no-store',
      });
      if (res.ok) {
        const data = (await res.json()) as {
          ok?: boolean;
          affiliateProducts?: AffiliateProduct[];
          deletedAffiliateIds?: string[];
        };
        if (Array.isArray(data.affiliateProducts) && data.affiliateProducts.length > 0) {
          setItems((prev) =>
            mergeAffiliateProductLists(
              data.affiliateProducts!,
              prev.length > 0 ? prev : affiliateProducts,
              data.deletedAffiliateIds
            )
          );
        }
      }
    } catch {
      // Keep prop-supplied list
    } finally {
      setLoading(false);
    }
  }, [affiliateProducts]);

  const loadClickReport = useCallback(async () => {
    if (!authToken) {
      setReportError('Admin session token is required to load click analytics.');
      return;
    }
    setReportLoading(true);
    setReportError(null);
    try {
      const res = await fetch('/api/affiliate-clicks/report', {
        headers: { Authorization: `Bearer ${authToken}` },
        cache: 'no-store',
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        report?: AffiliateClickReport;
      };
      if (!res.ok || !data.ok || !data.report) {
        setReportError(data.error || `Could not load click report (HTTP ${res.status}).`);
        return;
      }
      setReport(data.report);
    } catch {
      setReportError('Network error loading click tracking report.');
    } finally {
      setReportLoading(false);
    }
  }, [authToken]);

  useEffect(() => {
    void loadAffiliateList();
  }, [loadAffiliateList]);

  useEffect(() => {
    if (subView === 'reports') {
      void loadClickReport();
    }
  }, [subView, loadClickReport]);

  const countryOptions = useMemo(() => {
    const set = new Set<string>(['All', ...AFFILIATE_MARKETS]);
    for (const item of items) {
      if (item.country?.trim()) set.add(item.country.trim());
    }
    return Array.from(set);
  }, [items]);

  const currencyOptions = useMemo(() => {
    const set = new Set<string>(['All', ...AFFILIATE_CURRENCIES.map((c) => c.code)]);
    for (const item of items) {
      if (item.currency?.trim()) set.add(item.currency.trim().toUpperCase());
    }
    return Array.from(set);
  }, [items]);

  const categories = useMemo(() => {
    const set = new Set<string>(['All', ...AFFILIATE_CATEGORIES]);
    for (const item of items) {
      if (item.category?.trim()) set.add(item.category.trim());
    }
    return Array.from(set);
  }, [items]);

  const countrySelectOptions = useMemo(() => {
    const set = new Set<string>(countryOptions.filter((c) => c !== 'All'));
    if (editing?.country?.trim()) set.add(editing.country.trim());
    return Array.from(set);
  }, [countryOptions, editing?.country]);

  const categorySelectOptions = useMemo(() => {
    const set = new Set<string>(categories.filter((c) => c !== 'All'));
    if (editing?.category?.trim()) set.add(editing.category.trim());
    return Array.from(set);
  }, [categories, editing?.category]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (
        countryFilter !== 'All' &&
        (item.country || 'Pakistan').toLowerCase() !== countryFilter.toLowerCase()
      ) {
        return false;
      }
      if (
        currencyFilter !== 'All' &&
        (item.currency || 'PKR').toUpperCase() !== currencyFilter.toUpperCase()
      ) {
        return false;
      }
      if (
        categoryFilter !== 'All' &&
        (item.category || '').toLowerCase() !== categoryFilter.toLowerCase()
      ) {
        return false;
      }
      if (q) {
        const hay = `${item.name} ${item.description || ''} ${item.shortDescription || ''} ${
          item.supplierName
        } ${item.country || ''} ${item.currency || ''} ${item.category} ${
          item.trackingUrl
        }`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, searchQuery, countryFilter, currencyFilter, categoryFilter]);

  const startNewItem = () => {
    setFormError(null);
    setCustomCountryMode(false);
    setCustomCategoryMode(false);
    setSubView('catalog');
    setEditing({
      name: '',
      description: '',
      shortDescription: '',
      supplierName: '',
      country: 'Pakistan',
      currency: currency || 'PKR',
      price: undefined,
      originalPrice: undefined,
      category: AFFILIATE_CATEGORIES[0] || 'Beauty & Skincare',
      image: DEFAULT_IMAGE,
      trackingUrl: '',
      isDemo: false,
      isFeaturedOnHome: true,
      isActive: true,
    });
  };

  const handleUploadImage = async (file: File) => {
    if (!file) return;
    setUploadingImg(true);
    setFormError(null);
    try {
      // 1. Prefer Supabase Storage first so uploaded images resolve on shared links & every device
      const supaUpload = await uploadProductImage(file);
      if (supaUpload.ok && supaUpload.data?.url && /^https?:\/\//i.test(supaUpload.data.url)) {
        setEditing((prev) => ({ ...(prev || {}), image: supaUpload.data!.url }));
        onNotify('Product image uploaded & synced across all links!');
        return;
      }

      // 2. Try Express media upload endpoint if Supabase Storage bucket is unavailable
      const res = await fetch('/api/admin/upload-media', {
        method: 'POST',
        headers: {
          'Content-Type': file.type || 'application/octet-stream',
          'X-File-Name': encodeURIComponent(file.name),
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        body: file,
      });
      if (res.ok) {
        const data = (await res.json()) as { url?: string };
        if (data.url) {
          setEditing((prev) => ({ ...(prev || {}), image: data.url }));
          onNotify('Product image uploaded!');
          return;
        }
      }

      // 3. Final fallback: inline data URI from uploadProductImage
      if (supaUpload.ok && supaUpload.data?.url) {
        setEditing((prev) => ({ ...(prev || {}), image: supaUpload.data!.url }));
        onNotify('Product image ready!');
      } else {
        onNotify('Image upload failed. Please paste a valid image URL.');
      }
    } catch {
      onNotify('Image upload failed. Please paste a valid image URL.');
    } finally {
      setUploadingImg(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setFormError(null);

    const name = String(editing.name || '').trim();
    const supplierName = String(editing.supplierName || '').trim();
    const country = String(editing.country || '').trim() || 'Pakistan';
    const itemCurrency =
      String(editing.currency || 'PKR').trim().toUpperCase().slice(0, 6) || 'PKR';
    const category = String(editing.category || '').trim() || 'Health & Wellness';
    const description = String(editing.description ?? editing.shortDescription ?? '').trim();
    const price = Number(editing.price);
    const originalPrice =
      editing.originalPrice != null && String(editing.originalPrice).trim() !== ''
        ? Number(editing.originalPrice)
        : undefined;
    const image = normalizeImageUrlInput(String(editing.image || DEFAULT_IMAGE).trim()) || DEFAULT_IMAGE;
    const rawTrackingUrl = String(editing.trackingUrl || '').trim();
    const safeUrl = rawTrackingUrl ? sanitizeExternalTrackingUrl(rawTrackingUrl) : '';
    const isDemoMode = Boolean(editing.isDemo);

    if (!name) {
      setFormError('Please enter the affiliate product name.');
      return;
    }
    if (!supplierName) {
      setFormError('Please enter the supplier or marketplace name.');
      return;
    }
    if (!country) {
      setFormError('Please select or enter the target country/market.');
      return;
    }
    if (!Number.isFinite(price) || price < 0) {
      setFormError('Please enter a valid price (0 or higher).');
      return;
    }
    if (rawTrackingUrl && !safeUrl) {
      setFormError('Please enter a valid affiliate tracking URL (e.g. https://www.daraz.pk/...).');
      return;
    }
    if (!safeUrl && !isDemoMode) {
      setFormError(
        'Please enter a genuine affiliate tracking URL (e.g. https://www.daraz.pk/...), or mark this listing as DEMO.'
      );
      return;
    }

    const isExisting = Boolean(editing.id && items.some((p) => p.id === editing.id));
    const payload: AffiliateProduct = {
      id: editing.id || `aff-${Date.now()}`,
      name,
      description: description || undefined,
      shortDescription: description || undefined,
      price,
      originalPrice:
        originalPrice != null && Number.isFinite(originalPrice) && originalPrice > price
          ? originalPrice
          : undefined,
      currency: itemCurrency,
      country,
      image,
      supplierName,
      trackingUrl: safeUrl || '',
      category,
      isDemo: safeUrl ? Boolean(editing.isDemo) : true,
      isFeaturedOnHome: editing.isFeaturedOnHome !== false,
      isActive: editing.isActive !== false,
      clickCount: editing.clickCount || 0,
      lastClickedAt: editing.lastClickedAt,
      createdAt: editing.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    setSaving(true);
    try {
      let nextList: AffiliateProduct[] | null = null;
      if (authToken) {
        const endpoint = isExisting
          ? `/api/affiliate-products/${encodeURIComponent(payload.id)}`
          : '/api/affiliate-products';
        try {
          const res = await fetch(endpoint, {
            method: isExisting ? 'PUT' : 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${authToken}`,
            },
            body: JSON.stringify(payload),
          });
          const data = (await res.json().catch(() => ({}))) as {
            ok?: boolean;
            error?: string;
            affiliateProducts?: AffiliateProduct[];
            deletedAffiliateIds?: string[];
          };
          if (res.ok && data.ok && Array.isArray(data.affiliateProducts)) {
            nextList = mergeAffiliateProductLists(
              data.affiliateProducts,
              items.length > 0 ? items : affiliateProducts,
              data.deletedAffiliateIds
            );
          } else if (
            res.status === 400 ||
            res.status === 401 ||
            res.status === 403 ||
            res.status === 413
          ) {
            setFormError(data.error || `Failed to save affiliate product (HTTP ${res.status}).`);
            return;
          } else if (res.status !== 404 && res.status !== 503 && data.error) {
            setFormError(data.error);
            return;
          }
        } catch {
          // Fall through to Supabase settings sync when server API is unreachable
        }
      }

      if (!nextList) {
        const baseList = items.length > 0 ? items : affiliateProducts;
        nextList = isExisting
          ? mergeAffiliateProductLists([payload], baseList.filter((item) => item.id !== payload.id))
          : mergeAffiliateProductLists([payload], baseList);
      }

      setItems(nextList);
      await onSyncAffiliateProducts(nextList);
      setEditing(null);
      onNotify(
        isExisting
          ? `"${payload.name}" updated on Home Page & Affiliate Store!`
          : `"${payload.name}" added and live on Home Page & Affiliate Store!`
      );
    } finally {
      setSaving(false);
    }
  };

  const handleQuickUpdate = async (
    target: AffiliateProduct,
    patch: Partial<AffiliateProduct>,
    successMsg: string
  ) => {
    const updated: AffiliateProduct = {
      ...target,
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    let nextList: AffiliateProduct[] | null = null;
    if (authToken) {
      try {
        const res = await fetch(`/api/affiliate-products/${encodeURIComponent(target.id)}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify(updated),
        });
        const data = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          error?: string;
          affiliateProducts?: AffiliateProduct[];
          deletedAffiliateIds?: string[];
        };
        if (res.ok && data.ok && Array.isArray(data.affiliateProducts)) {
          nextList = mergeAffiliateProductLists(
            data.affiliateProducts,
            items.length > 0 ? items : affiliateProducts,
            data.deletedAffiliateIds
          );
        } else if (res.status === 400 || res.status === 401 || res.status === 403 || res.status === 413) {
          onNotify(data.error || `Update failed (HTTP ${res.status}).`);
          return;
        }
      } catch {
        // Fallback below
      }
    }
    if (!nextList) {
      const baseList = items.length > 0 ? items : affiliateProducts;
      nextList = baseList.map((item) => (item.id === target.id ? updated : item));
    }
    setItems(nextList);
    await onSyncAffiliateProducts(nextList);
    onNotify(successMsg);
  };

  const handleDelete = async (target: AffiliateProduct) => {
    let nextList: AffiliateProduct[] | null = null;
    let deletedIds: string[] = [target.id];
    if (authToken) {
      try {
        const res = await fetch(`/api/affiliate-products/${encodeURIComponent(target.id)}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${authToken}` },
        });
        const data = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          error?: string;
          affiliateProducts?: AffiliateProduct[];
          deletedAffiliateIds?: string[];
        };
        if (res.ok && data.ok && Array.isArray(data.affiliateProducts)) {
          if (Array.isArray(data.deletedAffiliateIds)) {
            deletedIds = Array.from(new Set([...data.deletedAffiliateIds, target.id]));
          }
          nextList = data.affiliateProducts.filter((item) => !deletedIds.includes(item.id));
        } else if (res.status === 401 || res.status === 403) {
          onNotify(data.error || 'Admin sign-in required to delete affiliate products.');
          return;
        }
      } catch {
        // Fallback below
      }
    }
    if (!nextList) {
      const baseList = items.length > 0 ? items : affiliateProducts;
      nextList = baseList.filter((item) => !deletedIds.includes(item.id));
    }
    setConfirmDeleteId(null);
    setItems(nextList);
    await onSyncAffiliateProducts(nextList, deletedIds);
    onNotify(`"${target.name}" deleted from Affiliate Store.`);
  };

  const handleExportCsv = () => {
    if (!report) return;
    const header = [
      'Product ID',
      'Product Name',
      'Supplier',
      'Country',
      'Category',
      'Currency',
      'Price',
      'Recorded Clicks',
      'Last Clicked At',
    ];
    const lines = [
      header.map(escapeCsvCell).join(','),
      ...report.byProduct.map((row) =>
        [
          row.productId,
          row.productName,
          row.supplierName,
          row.country,
          row.category,
          row.currency,
          row.price,
          row.clicks,
          row.lastClickedAt || '',
        ]
          .map(escapeCsvCell)
          .join(',')
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `karar-matab-affiliate-clicks-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('Affiliate click report downloaded.');
  };

  const activeCount = items.filter((i) => i.isActive !== false).length;
  const activeMarketsCount = useMemo(
    () => new Set(items.filter((i) => i.isActive !== false).map((i) => i.country || 'Pakistan')).size,
    [items]
  );
  const totalRecordedClicks = useMemo(
    () => items.reduce((sum, i) => sum + Number(i.clickCount || 0), 0),
    [items]
  );

  return (
    <div className="space-y-5">
      {/* Header Toolbar */}
      <div className="bg-white dark:bg-[#13241b] rounded-2xl border border-emerald-200 dark:border-emerald-900 p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display font-extrabold text-base sm:text-lg text-gray-900 dark:text-white flex items-center gap-2">
            <Globe2 className="w-4 h-4 text-[#074d1b] dark:text-[#facc15]" />
            <span>International Affiliate Marketplace Manager</span>
          </h2>
          <p className="text-xs text-gray-600 dark:text-emerald-200/80 mt-0.5">
            Manage global partner products (Pakistan, USA, UK, UAE &amp; more) and review verified click reports. Kept separate from WooCommerce cart and checkout.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {onOpenPublicAffiliatePage && (
            <button
              type="button"
              onClick={onOpenPublicAffiliatePage}
              className="px-3 py-2 rounded-xl border border-emerald-300 dark:border-emerald-700 text-xs font-bold text-[#054223] dark:text-[#facc15] hover:bg-emerald-50 dark:hover:bg-emerald-950 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>View Affiliate Store</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => void (subView === 'reports' ? loadClickReport() : loadAffiliateList())}
            disabled={loading || reportLoading}
            className="px-3 py-2 rounded-xl border border-gray-200 dark:border-emerald-800 text-xs font-bold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-emerald-950 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading || reportLoading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={startNewItem}
            className="px-4 py-2 rounded-xl bg-[#054223] hover:bg-[#074d1b] text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer shadow-xs whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Add Affiliate Product</span>
          </button>
        </div>
      </div>

      {/* Sub-Navigation: Catalog Manager vs Click Tracking & Reports */}
      <div className="flex items-center gap-1.5 p-1 bg-[#edf3ed] dark:bg-[#0c1811] rounded-xl w-fit border border-gray-200 dark:border-emerald-900/70">
        <button
          type="button"
          onClick={() => setSubView('catalog')}
          className={`px-3.5 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
            subView === 'catalog'
              ? 'bg-white dark:bg-[#13241b] text-[#054223] dark:text-[#facc15] shadow-2xs'
              : 'text-gray-600 dark:text-gray-300 hover:text-gray-900'
          }`}
        >
          <Store className="w-3.5 h-3.5" />
          <span>Catalog Manager ({items.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setSubView('reports')}
          className={`px-3.5 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
            subView === 'reports'
              ? 'bg-white dark:bg-[#13241b] text-[#054223] dark:text-[#facc15] shadow-2xs'
              : 'text-gray-600 dark:text-gray-300 hover:text-gray-900'
          }`}
        >
          <BarChart3 className="w-3.5 h-3.5" />
          <span>Click Tracking &amp; Reports ({totalRecordedClicks})</span>
        </button>
      </div>

      {/* Summary Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white dark:bg-[#13241b] rounded-xl border border-gray-200 dark:border-emerald-900 p-3.5">
          <p className="text-xs text-gray-500 dark:text-emerald-300/80 font-medium">Total Products</p>
          <p className="text-xl font-extrabold text-gray-900 dark:text-white mt-0.5 tabular-nums">
            {items.length}
          </p>
        </div>
        <div className="bg-white dark:bg-[#13241b] rounded-xl border border-gray-200 dark:border-emerald-900 p-3.5">
          <p className="text-xs text-gray-500 dark:text-emerald-300/80 font-medium">Active in Store</p>
          <p className="text-xl font-extrabold text-[#074d1b] dark:text-emerald-300 mt-0.5 tabular-nums">
            {activeCount}
          </p>
        </div>
        <div className="bg-white dark:bg-[#13241b] rounded-xl border border-gray-200 dark:border-emerald-900 p-3.5">
          <p className="text-xs text-gray-500 dark:text-emerald-300/80 font-medium">Markets Covered</p>
          <p className="text-xl font-extrabold text-[#074d1b] dark:text-emerald-300 mt-0.5 tabular-nums">
            {activeMarketsCount}
          </p>
        </div>
        <div className="bg-white dark:bg-[#13241b] rounded-xl border border-gray-200 dark:border-emerald-900 p-3.5">
          <p className="text-xs text-gray-500 dark:text-emerald-300/80 font-medium">Recorded Clicks</p>
          <p className="text-xl font-extrabold text-[#074d1b] dark:text-[#facc15] mt-0.5 tabular-nums">
            {report ? report.totalClicks : totalRecordedClicks}
          </p>
        </div>
      </div>

      {/* Add / Edit Form */}
      {subView === 'catalog' && editing && (
        <form
          onSubmit={handleSave}
          className="bg-white dark:bg-[#13241b] rounded-2xl border-2 border-[#054223]/30 dark:border-emerald-700 p-5 space-y-4 shadow-sm"
        >
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-gray-100 dark:border-emerald-900">
            <h3 className="font-display font-bold text-sm sm:text-base text-gray-900 dark:text-white">
              {editing.id && items.some((i) => i.id === editing.id)
                ? 'Edit Affiliate Product'
                : 'Add New Affiliate Product'}
            </h3>
            <button
              type="button"
              onClick={() => {
                setEditing(null);
                setFormError(null);
              }}
              aria-label="Close form"
              className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-emerald-950 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {formError && (
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300 font-semibold">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 dark:text-gray-200 mb-1">
                Product Name *
              </label>
              <input
                type="text"
                required
                value={editing.name || ''}
                onChange={(e) => setEditing((prev) => ({ ...(prev || {}), name: e.target.value }))}
                placeholder="e.g. Organic Vitamin C Serum / Wireless Earbuds"
                className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-gray-300 dark:border-emerald-800 bg-white dark:bg-[#0e1b14] text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#074d1b]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 dark:text-gray-200 mb-1">
                Supplier / Store Name *
              </label>
              <input
                type="text"
                required
                value={editing.supplierName || ''}
                onChange={(e) =>
                  setEditing((prev) => ({ ...(prev || {}), supplierName: e.target.value }))
                }
                placeholder="e.g. Amazon US, Noon UAE, Daraz, Boots UK"
                className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-gray-300 dark:border-emerald-800 bg-white dark:bg-[#0e1b14] text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#074d1b]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 dark:text-gray-200 mb-1">
                Country / Market *
              </label>
              <select
                required={!customCountryMode}
                value={customCountryMode ? '__custom__' : (editing.country || 'Pakistan')}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === '__custom__') {
                    setCustomCountryMode(true);
                    setEditing((prev) => ({ ...(prev || {}), country: '' }));
                  } else {
                    setCustomCountryMode(false);
                    setEditing((prev) => ({ ...(prev || {}), country: val }));
                  }
                }}
                aria-label="Country or market"
                className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-gray-300 dark:border-emerald-800 bg-white dark:bg-[#0e1b14] text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#074d1b]"
              >
                {countrySelectOptions.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
                <option value="__custom__">+ Custom Country / Market...</option>
              </select>
              {customCountryMode && (
                <input
                  type="text"
                  required
                  value={editing.country || ''}
                  onChange={(e) =>
                    setEditing((prev) => ({ ...(prev || {}), country: e.target.value }))
                  }
                  placeholder="Enter country or market name..."
                  className="mt-2 w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-gray-300 dark:border-emerald-800 bg-white dark:bg-[#0e1b14] text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#074d1b]"
                />
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 dark:text-gray-200 mb-1">
                Category *
              </label>
              <select
                required={!customCategoryMode}
                value={
                  customCategoryMode
                    ? '__custom__'
                    : (editing.category || AFFILIATE_CATEGORIES[0] || 'Beauty & Skincare')
                }
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === '__custom__') {
                    setCustomCategoryMode(true);
                    setEditing((prev) => ({ ...(prev || {}), category: '' }));
                  } else {
                    setCustomCategoryMode(false);
                    setEditing((prev) => ({ ...(prev || {}), category: val }));
                  }
                }}
                aria-label="Affiliate product category"
                className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-gray-300 dark:border-emerald-800 bg-white dark:bg-[#0e1b14] text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#074d1b]"
              >
                {categorySelectOptions.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
                <option value="__custom__">+ Custom Category...</option>
              </select>
              {customCategoryMode && (
                <input
                  type="text"
                  required
                  value={editing.category || ''}
                  onChange={(e) =>
                    setEditing((prev) => ({ ...(prev || {}), category: e.target.value }))
                  }
                  placeholder="Enter custom category name..."
                  className="mt-2 w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-gray-300 dark:border-emerald-800 bg-white dark:bg-[#0e1b14] text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#074d1b]"
                />
              )}
            </div>

            <div className="grid grid-cols-3 gap-2.5 md:col-span-2">
              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-200 mb-1">
                  Currency *
                </label>
                <select
                  value={editing.currency || 'PKR'}
                  onChange={(e) =>
                    setEditing((prev) => ({ ...(prev || {}), currency: e.target.value }))
                  }
                  className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-gray-300 dark:border-emerald-800 bg-white dark:bg-[#0e1b14] text-gray-900 dark:text-white font-semibold focus:outline-none focus:ring-2 focus:ring-[#074d1b]"
                >
                  {AFFILIATE_CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-200 mb-1">
                  Price ({editing.currency || 'PKR'}) *
                </label>
                <input
                  type="number"
                  required
                  min={0}
                  step="any"
                  value={editing.price ?? ''}
                  onChange={(e) =>
                    setEditing((prev) => ({
                      ...(prev || {}),
                      price: e.target.value === '' ? undefined : Number(e.target.value),
                    }))
                  }
                  placeholder="49.99"
                  className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-gray-300 dark:border-emerald-800 bg-white dark:bg-[#0e1b14] text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#074d1b] tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-200 mb-1">
                  Original Price (Optional)
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={editing.originalPrice ?? ''}
                  onChange={(e) =>
                    setEditing((prev) => ({
                      ...(prev || {}),
                      originalPrice: e.target.value === '' ? undefined : Number(e.target.value),
                    }))
                  }
                  placeholder="65.00"
                  className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-gray-300 dark:border-emerald-800 bg-white dark:bg-[#0e1b14] text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#074d1b] tabular-nums"
                />
              </div>
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-gray-700 dark:text-gray-200 mb-1">
                Exact Affiliate Tracking URL {editing.isDemo ? '(Optional while DEMO)' : '*'}
              </label>
              <div className="relative">
                <Link2 className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  inputMode="url"
                  required={!editing.isDemo}
                  value={editing.trackingUrl || ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    const valid = Boolean(sanitizeExternalTrackingUrl(val));
                    setEditing((prev) => ({
                      ...(prev || {}),
                      trackingUrl: val,
                      isDemo: valid ? false : prev?.isDemo,
                    }));
                  }}
                  placeholder="Paste partner/affiliate URL (https://www.daraz.pk/... or daraz.pk/...)"
                  className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm rounded-xl border border-gray-300 dark:border-emerald-800 bg-white dark:bg-[#0e1b14] text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#074d1b]"
                />
              </div>
              <p className={`text-[11px] mt-1 ${
                !editing.isDemo && sanitizeExternalTrackingUrl(editing.trackingUrl)
                  ? 'text-[#074d1b] dark:text-emerald-300 font-semibold'
                  : 'text-gray-500 dark:text-gray-400'
              }`}>
                {editing.isDemo
                  ? 'Currently labeled DEMO with Buy Now disabled. Paste a genuine tracking URL above to automatically convert this listing into a live clickable product.'
                  : sanitizeExternalTrackingUrl(editing.trackingUrl)
                  ? 'Live link ready — Buy Now opens this exact URL in a new tab with all tracking parameters preserved.'
                  : 'Paste a valid partner URL (bare domains like daraz.pk/... are converted to https:// automatically).'}
              </p>
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-gray-700 dark:text-gray-200 mb-1">
                Product Image URL or Upload
              </label>
              <div className="flex flex-wrap items-center gap-3">
                <div className="w-14 h-14 rounded-xl bg-[#f4f5f6] dark:bg-[#1a2e23] border border-gray-200 dark:border-emerald-800 flex items-center justify-center overflow-hidden shrink-0">
                  {editing.image ? (
                    <img
                      src={editing.image}
                      alt="Preview"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <ImageIcon className="w-5 h-5 text-gray-400" />
                  )}
                </div>
                <input
                  type="text"
                  value={editing.image || ''}
                  onChange={(e) => setEditing((prev) => ({ ...(prev || {}), image: e.target.value }))}
                  placeholder="https://... or /src/assets/images/..."
                  className="flex-1 min-w-[200px] px-3 py-2 text-xs sm:text-sm rounded-xl border border-gray-300 dark:border-emerald-800 bg-white dark:bg-[#0e1b14] text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#074d1b]"
                />
                <label className="px-3 py-2 rounded-xl bg-[#eef8eb] dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700 text-xs font-bold text-[#054223] dark:text-[#facc15] inline-flex items-center gap-1.5 cursor-pointer hover:bg-emerald-100">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploadingImg ? 'Uploading...' : 'Upload Image'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    disabled={uploadingImg}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleUploadImage(f);
                    }}
                  />
                </label>
              </div>
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-gray-700 dark:text-gray-200 mb-1">
                Product Description
              </label>
              <textarea
                rows={3}
                value={editing.description ?? editing.shortDescription ?? ''}
                onChange={(e) =>
                  setEditing((prev) => ({
                    ...(prev || {}),
                    description: e.target.value,
                    shortDescription: e.target.value,
                  }))
                }
                placeholder="Key features, specifications, shipping region, or partner details shown on product cards..."
                className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-gray-300 dark:border-emerald-800 bg-white dark:bg-[#0e1b14] text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#074d1b]"
              />
            </div>

            <div className="md:col-span-2 flex flex-wrap items-center gap-5 pt-1">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-gray-800 dark:text-gray-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.isFeaturedOnHome !== false}
                  onChange={(e) =>
                    setEditing((prev) => ({ ...(prev || {}), isFeaturedOnHome: e.target.checked }))
                  }
                  className="rounded text-[#074d1b]"
                />
                <span>Featured on Homepage</span>
              </label>

              <label className="inline-flex items-center gap-2 text-xs font-semibold text-gray-800 dark:text-gray-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.isActive !== false}
                  onChange={(e) =>
                    setEditing((prev) => ({ ...(prev || {}), isActive: e.target.checked }))
                  }
                  className="rounded text-[#074d1b]"
                />
                <span>Active in Affiliate Store</span>
              </label>

              <label className="inline-flex items-center gap-2 text-xs font-semibold text-amber-800 dark:text-amber-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(editing.isDemo)}
                  onChange={(e) =>
                    setEditing((prev) => ({ ...(prev || {}), isDemo: e.target.checked }))
                  }
                  className="rounded text-amber-600"
                />
                <span>DEMO Listing (Buy Now Disabled)</span>
              </label>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-100 dark:border-emerald-900">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="px-4 py-2 rounded-xl border border-gray-300 dark:border-emerald-800 text-xs font-bold text-gray-700 dark:text-gray-200 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-[#054223] hover:bg-[#074d1b] text-white text-xs font-extrabold inline-flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{saving ? 'Saving...' : 'Save Affiliate Product'}</span>
            </button>
          </div>
        </form>
      )}

      {/* SUBVIEW 1: CATALOG MANAGER */}
      {subView === 'catalog' && (
        <div className="bg-white dark:bg-[#13241b] rounded-2xl border border-gray-200 dark:border-emerald-900 p-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5">
            <div className="lg:col-span-5 relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name, supplier, country, or tracking URL..."
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-gray-300 dark:border-emerald-800 bg-white dark:bg-[#0e1b14] text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#074d1b]"
              />
            </div>

            <div className="lg:col-span-2">
              <select
                value={countryFilter}
                onChange={(e) => setCountryFilter(e.target.value)}
                aria-label="Filter admin catalog by country"
                className="w-full px-3 py-2 text-xs rounded-xl border border-gray-300 dark:border-emerald-800 bg-white dark:bg-[#0e1b14] text-gray-800 dark:text-white font-semibold"
              >
                {countryOptions.map((c) => (
                  <option key={c} value={c}>
                    {c === 'All' ? 'All Countries' : c}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-2">
              <select
                value={currencyFilter}
                onChange={(e) => setCurrencyFilter(e.target.value)}
                aria-label="Filter admin catalog by currency"
                className="w-full px-3 py-2 text-xs rounded-xl border border-gray-300 dark:border-emerald-800 bg-white dark:bg-[#0e1b14] text-gray-800 dark:text-white font-semibold"
              >
                {currencyOptions.map((cur) => (
                  <option key={cur} value={cur}>
                    {cur === 'All' ? 'All Currencies' : cur}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-3">
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                aria-label="Filter admin catalog by category"
                className="w-full px-3 py-2 text-xs rounded-xl border border-gray-300 dark:border-emerald-800 bg-white dark:bg-[#0e1b14] text-gray-800 dark:text-white font-semibold"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat === 'All' ? 'All Categories' : cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {filteredItems.length === 0 ? (
            <div className="py-12 text-center space-y-2.5">
              <Store className="w-9 h-9 text-[#074d1b]/50 dark:text-emerald-400/50 mx-auto" />
              <p className="text-sm font-bold text-gray-800 dark:text-white">
                {items.length === 0
                  ? 'No Affiliate Products Added Yet'
                  : 'No Matching Affiliate Products'}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400 max-w-md mx-auto">
                Click &ldquo;Add Affiliate Product&rdquo; to publish an international partner listing with country, currency, category, and an exact supplier tracking link.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-emerald-900 text-[11px] font-bold text-gray-500 dark:text-emerald-300/80 uppercase">
                    <th className="py-2.5 pr-3">Product &amp; Tracking URL</th>
                    <th className="py-2.5 px-2.5">Supplier / Market</th>
                    <th className="py-2.5 px-2.5 text-right">Price</th>
                    <th className="py-2.5 px-2 text-right">Clicks</th>
                    <th className="py-2.5 px-2.5">Placement</th>
                    <th className="py-2.5 pl-2.5 pr-1 text-right sticky right-0 bg-white dark:bg-[#13241b] shadow-[-6px_0_10px_-8px_rgba(0,0,0,0.18)]">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-emerald-900/50 text-xs">
                  {filteredItems.map((item) => {
                    const safeUrl = sanitizeExternalTrackingUrl(item.trackingUrl);
                    return (
                      <tr
                        key={item.id}
                        className="group hover:bg-[#f7faf7] dark:hover:bg-emerald-950/30 transition-colors"
                      >
                        <td className="py-3 pr-3">
                          <div className="flex items-center gap-2.5 min-w-[180px] max-w-[260px]">
                            <div className="w-10 h-10 rounded-lg bg-[#f4f5f6] dark:bg-[#1a2e23] p-1 flex items-center justify-center shrink-0 overflow-hidden">
                              <img
                                src={item.image}
                                alt={item.name}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-contain"
                              />
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <p className="font-bold text-gray-900 dark:text-white line-clamp-1">
                                  {item.name}
                                </p>
                                {(item.isDemo || !safeUrl) && (
                                  <span className="px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950 border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 text-[9.5px] font-extrabold uppercase shrink-0">
                                    DEMO
                                  </span>
                                )}
                              </div>
                              {safeUrl && !item.isDemo ? (
                                <a
                                  href={safeUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-[11px] text-[#074d1b] dark:text-[#facc15] hover:underline inline-flex items-center gap-1 truncate max-w-[195px]"
                                >
                                  <span className="truncate">{safeUrl}</span>
                                  <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                                </a>
                              ) : (
                                <span className="text-[11px] text-amber-700 dark:text-amber-300 font-medium">
                                  Demo item — edit to add URL
                                </span>
                              )}
                            </div>
                          </div>
                        </td>

                        <td className="py-3 px-2.5 min-w-[135px]">
                          <p className="font-semibold text-gray-800 dark:text-gray-100 truncate max-w-[155px]">
                            {item.supplierName}
                          </p>
                          <p className="text-[11px] text-gray-500 dark:text-gray-400 leading-snug">
                            <span>{item.country || 'Pakistan'}</span>
                            <span> · </span>
                            <span className="font-bold text-gray-700 dark:text-gray-300">
                              {item.currency || 'PKR'}
                            </span>
                            <span> · </span>
                            <span>{item.category}</span>
                          </p>
                        </td>

                        <td className="py-3 px-2.5 text-right font-extrabold text-[#074d1b] dark:text-[#facc15] tabular-nums whitespace-nowrap">
                          {formatAffiliatePrice(item.price, item.currency || 'PKR')}
                        </td>

                        <td className="py-3 px-2 text-right font-bold text-gray-900 dark:text-white tabular-nums whitespace-nowrap">
                          {Number(item.clickCount || 0).toLocaleString()}
                        </td>

                        <td className="py-3 px-2.5 whitespace-nowrap">
                          <div className="flex flex-wrap items-center gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                void handleQuickUpdate(
                                  item,
                                  { isFeaturedOnHome: item.isFeaturedOnHome === false },
                                  item.isFeaturedOnHome === false
                                    ? `"${item.name}" featured on Homepage.`
                                    : `"${item.name}" shown in Affiliate Store only.`
                                )
                              }
                              title="Toggle Homepage visibility"
                              className={`px-2 py-1 rounded-md text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                                item.isFeaturedOnHome !== false
                                  ? 'bg-emerald-100 text-[#054223] dark:bg-emerald-900/60 dark:text-emerald-200'
                                  : 'bg-gray-100 text-gray-500 dark:bg-emerald-950 dark:text-gray-400'
                              }`}
                            >
                              <Home className="w-3 h-3" />
                              <span>{item.isFeaturedOnHome !== false ? 'Home' : 'Store'}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                void handleQuickUpdate(
                                  item,
                                  { isActive: item.isActive === false },
                                  item.isActive === false
                                    ? `"${item.name}" published live.`
                                    : `"${item.name}" hidden from storefront.`
                                )
                              }
                              title="Toggle Active / Hidden"
                              className={`px-2 py-1 rounded-md text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                                item.isActive !== false
                                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
                                  : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                              }`}
                            >
                              {item.isActive !== false ? (
                                <Eye className="w-3 h-3" />
                              ) : (
                                <EyeOff className="w-3 h-3" />
                              )}
                              <span>{item.isActive !== false ? 'Active' : 'Hidden'}</span>
                            </button>
                          </div>
                        </td>

                        <td className="py-3 pl-2.5 pr-1 text-right whitespace-nowrap sticky right-0 bg-white dark:bg-[#13241b] group-hover:bg-[#f7faf7] dark:group-hover:bg-[#162b20] shadow-[-6px_0_10px_-8px_rgba(0,0,0,0.18)]">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setFormError(null);
                                setCustomCountryMode(false);
                                setCustomCategoryMode(false);
                                setEditing({ ...item });
                              }}
                              className="p-1.5 rounded-lg border border-gray-200 dark:border-emerald-800 text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-emerald-950 cursor-pointer"
                              title="Edit affiliate product"
                              aria-label={`Edit ${item.name}`}
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>

                            {confirmDeleteId === item.id ? (
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => void handleDelete(item)}
                                  className="px-2 py-1 rounded-md bg-red-600 hover:bg-red-700 text-white text-[11px] font-bold cursor-pointer"
                                >
                                  Confirm
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="px-2 py-1 rounded-md bg-gray-200 dark:bg-emerald-900 text-gray-700 dark:text-gray-200 text-[11px] font-bold cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(item.id)}
                                className="px-2 py-1.5 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50/60 dark:bg-red-950/30 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-950/60 inline-flex items-center gap-1 text-[11px] font-bold cursor-pointer"
                                title="Delete affiliate product"
                                aria-label={`Delete ${item.name}`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Delete</span>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* SUBVIEW 2: CLICK TRACKING & REPORTING */}
      {subView === 'reports' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-[#13241b] rounded-2xl border border-gray-200 dark:border-emerald-900 p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display font-bold text-sm sm:text-base text-gray-900 dark:text-white flex items-center gap-2">
                <MousePointerClick className="w-4 h-4 text-[#074d1b] dark:text-[#facc15]" />
                <span>Affiliate Click Tracking &amp; Outbound Analytics</span>
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-300 mt-0.5">
                Verified outbound Buy Now click logs across Homepage and Affiliate Store. Partner commission figures are tracked inside each supplier portal.
              </p>
            </div>
            <button
              type="button"
              disabled={!report}
              onClick={handleExportCsv}
              className="px-3.5 py-2 rounded-xl bg-[#054223] hover:bg-[#074d1b] disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV Report</span>
            </button>
          </div>

          {reportError && (
            <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300 font-semibold">
              {reportError}
            </div>
          )}

          {reportLoading && !report ? (
            <div className="bg-white dark:bg-[#13241b] rounded-2xl border border-gray-200 dark:border-emerald-900 p-8 text-center text-xs text-gray-500">
              Loading click tracking report...
            </div>
          ) : report ? (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-white dark:bg-[#13241b] rounded-xl border border-gray-200 dark:border-emerald-900 p-3.5">
                  <p className="text-xs text-gray-500 dark:text-emerald-300/80">Total Clicks</p>
                  <p className="text-xl font-extrabold text-[#054223] dark:text-[#facc15] mt-0.5 tabular-nums">
                    {report.totalClicks.toLocaleString()}
                  </p>
                </div>
                <div className="bg-white dark:bg-[#13241b] rounded-xl border border-gray-200 dark:border-emerald-900 p-3.5">
                  <p className="text-xs text-gray-500 dark:text-emerald-300/80">Clicks Today</p>
                  <p className="text-xl font-extrabold text-gray-900 dark:text-white mt-0.5 tabular-nums">
                    {report.clicksToday.toLocaleString()}
                  </p>
                </div>
                <div className="bg-white dark:bg-[#13241b] rounded-xl border border-gray-200 dark:border-emerald-900 p-3.5">
                  <p className="text-xs text-gray-500 dark:text-emerald-300/80">Last 7 Days</p>
                  <p className="text-xl font-extrabold text-gray-900 dark:text-white mt-0.5 tabular-nums">
                    {report.clicksLast7Days.toLocaleString()}
                  </p>
                </div>
                <div className="bg-white dark:bg-[#13241b] rounded-xl border border-gray-200 dark:border-emerald-900 p-3.5">
                  <p className="text-xs text-gray-500 dark:text-emerald-300/80">Clicked Products</p>
                  <p className="text-xl font-extrabold text-gray-900 dark:text-white mt-0.5 tabular-nums">
                    {report.trackedProductsCount.toLocaleString()}
                  </p>
                </div>
              </div>

              {/* Country & Category Breakdown */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-white dark:bg-[#13241b] rounded-2xl border border-gray-200 dark:border-emerald-900 p-4">
                  <h4 className="font-display font-bold text-xs uppercase tracking-wide text-gray-500 dark:text-emerald-300/80 mb-3">
                    Clicks by Country / Market
                  </h4>
                  {report.byCountry.length === 0 ? (
                    <p className="text-xs text-gray-500 py-4">No clicks recorded yet.</p>
                  ) : (
                    <div className="space-y-2">
                      {report.byCountry.map((row) => {
                        const pct =
                          report.totalClicks > 0
                            ? Math.round((row.clicks / report.totalClicks) * 100)
                            : 0;
                        return (
                          <div key={row.country} className="space-y-1 text-xs">
                            <div className="flex items-center justify-between font-semibold text-gray-800 dark:text-gray-200 tabular-nums">
                              <span>{row.country}</span>
                              <span>
                                {row.clicks.toLocaleString()} ({pct}%)
                              </span>
                            </div>
                            <div className="h-1.5 rounded-full bg-gray-100 dark:bg-emerald-950 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-[#074d1b] dark:bg-[#facc15]"
                                style={{ width: `${Math.max(4, pct)}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="bg-white dark:bg-[#13241b] rounded-2xl border border-gray-200 dark:border-emerald-900 p-4">
                  <h4 className="font-display font-bold text-xs uppercase tracking-wide text-gray-500 dark:text-emerald-300/80 mb-3">
                    Clicks by Category
                  </h4>
                  {report.byCategory.length === 0 ? (
                    <p className="text-xs text-gray-500 py-4">No clicks recorded yet.</p>
                  ) : (
                    <div className="space-y-2">
                      {report.byCategory.map((row) => {
                        const pct =
                          report.totalClicks > 0
                            ? Math.round((row.clicks / report.totalClicks) * 100)
                            : 0;
                        return (
                          <div key={row.category} className="space-y-1 text-xs">
                            <div className="flex items-center justify-between font-semibold text-gray-800 dark:text-gray-200 tabular-nums">
                              <span>{row.category}</span>
                              <span>
                                {row.clicks.toLocaleString()} ({pct}%)
                              </span>
                            </div>
                            <div className="h-1.5 rounded-full bg-gray-100 dark:bg-emerald-950 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-[#19b34a] dark:bg-emerald-400"
                                style={{ width: `${Math.max(4, pct)}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Per-Product Performance Table */}
              <div className="bg-white dark:bg-[#13241b] rounded-2xl border border-gray-200 dark:border-emerald-900 p-4">
                <h4 className="font-display font-bold text-xs uppercase tracking-wide text-gray-500 dark:text-emerald-300/80 mb-3">
                  Product Click Report
                </h4>
                {report.byProduct.length === 0 ? (
                  <p className="text-xs text-gray-500 py-4">
                    Add affiliate products to start tracking Buy Now clicks.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-gray-200 dark:border-emerald-900 text-[11px] font-bold text-gray-500 dark:text-emerald-300/80 uppercase">
                          <th className="py-2 pr-3">Product</th>
                          <th className="py-2 px-3">Supplier</th>
                          <th className="py-2 px-3">Market</th>
                          <th className="py-2 px-3">Category</th>
                          <th className="py-2 px-3 text-right">Price</th>
                          <th className="py-2 px-3 text-right">Clicks</th>
                          <th className="py-2 pl-3 text-right">Last Click</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-emerald-900/50">
                        {report.byProduct.map((row) => (
                          <tr key={row.productId}>
                            <td className="py-2.5 pr-3 font-bold text-gray-900 dark:text-white">
                              {row.productName}
                            </td>
                            <td className="py-2.5 px-3 text-gray-600 dark:text-gray-300">
                              {row.supplierName}
                            </td>
                            <td className="py-2.5 px-3 text-gray-600 dark:text-gray-300">
                              {row.country}
                            </td>
                            <td className="py-2.5 px-3 text-gray-600 dark:text-gray-300">
                              {row.category}
                            </td>
                            <td className="py-2.5 px-3 text-right font-semibold tabular-nums">
                              {formatAffiliatePrice(row.price, row.currency)}
                            </td>
                            <td className="py-2.5 px-3 text-right font-extrabold text-[#074d1b] dark:text-[#facc15] tabular-nums">
                              {row.clicks.toLocaleString()}
                            </td>
                            <td className="py-2.5 pl-3 text-right text-gray-500 dark:text-gray-400 tabular-nums whitespace-nowrap">
                              {formatClickTime(row.lastClickedAt)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Recent Click Activity Log */}
              <div className="bg-white dark:bg-[#13241b] rounded-2xl border border-gray-200 dark:border-emerald-900 p-4">
                <h4 className="font-display font-bold text-xs uppercase tracking-wide text-gray-500 dark:text-emerald-300/80 mb-3">
                  Recent Outbound Click Log
                </h4>
                {report.recentClicks.length === 0 ? (
                  <p className="text-xs text-gray-500 py-4">
                    No outbound Buy Now clicks recorded yet.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-gray-200 dark:border-emerald-900 text-[11px] font-bold text-gray-500 dark:text-emerald-300/80 uppercase">
                          <th className="py-2 pr-3">Time</th>
                          <th className="py-2 px-3">Product</th>
                          <th className="py-2 px-3">Supplier</th>
                          <th className="py-2 px-3">Market</th>
                          <th className="py-2 pl-3 text-right">Source Page</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-emerald-900/50">
                        {report.recentClicks.map((log) => (
                          <tr key={log.id}>
                            <td className="py-2 pr-3 text-gray-500 dark:text-gray-400 tabular-nums whitespace-nowrap">
                              {formatClickTime(log.clickedAt)}
                            </td>
                            <td className="py-2 px-3 font-semibold text-gray-900 dark:text-white">
                              {log.productName}
                            </td>
                            <td className="py-2 px-3 text-gray-600 dark:text-gray-300">
                              {log.supplierName}
                            </td>
                            <td className="py-2 px-3 text-gray-600 dark:text-gray-300">
                              {log.country} · {log.currency}
                            </td>
                            <td className="py-2 pl-3 text-right text-gray-600 dark:text-emerald-200 capitalize">
                              {log.sourcePage === 'homepage' ? 'Homepage' : 'Affiliate Store'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          ) : null}
        </div>
      )}
    </div>
  );
}
