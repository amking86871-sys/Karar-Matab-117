import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  Home,
  Image as ImageIcon,
  Link2,
  Plus,
  RefreshCw,
  Search,
  Store,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  AffiliateProduct,
  HEALTH_CATEGORIES,
  formatStorePrice,
} from '../data/products';
import { sanitizeExternalTrackingUrl } from '../lib/storefrontSanitize';
import { uploadProductImage } from '../lib/supabaseService';

interface AdminAffiliateSectionProps {
  affiliateProducts: AffiliateProduct[];
  currency: 'PKR' | 'USD' | 'AED';
  authToken: string | null;
  onSyncAffiliateProducts: (nextList: AffiliateProduct[]) => Promise<void> | void;
  onOpenPublicAffiliatePage?: () => void;
  onNotify: (msg: string) => void;
}

const DEFAULT_IMAGE = '/src/assets/images/best_pure_shilajit_1798115738409.jpg';

export function AdminAffiliateSection({
  affiliateProducts,
  currency,
  authToken,
  onSyncAffiliateProducts,
  onOpenPublicAffiliatePage,
  onNotify,
}: AdminAffiliateSectionProps) {
  const [items, setItems] = useState<AffiliateProduct[]>(affiliateProducts);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const [editing, setEditing] = useState<Partial<AffiliateProduct> | null>(null);

  useEffect(() => {
    setItems(affiliateProducts);
  }, [affiliateProducts]);

  const loadAffiliateList = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/affiliate-products?includeInactive=1', {
        cache: 'no-store',
      });
      if (res.ok) {
        const data = (await res.json()) as {
          ok?: boolean;
          affiliateProducts?: AffiliateProduct[];
        };
        if (Array.isArray(data.affiliateProducts)) {
          setItems(data.affiliateProducts);
        }
      }
    } catch {
      // Keep prop-supplied list
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAffiliateList();
  }, []);

  const categories = useMemo(() => {
    const set = new Set<string>(HEALTH_CATEGORIES.map((c) => c.name));
    for (const item of items) {
      if (item.category?.trim()) set.add(item.category.trim());
    }
    return ['All', ...Array.from(set)];
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (categoryFilter !== 'All' && item.category !== categoryFilter) return false;
      if (q) {
        const hay = `${item.name} ${item.supplierName} ${item.category} ${item.trackingUrl}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, searchQuery, categoryFilter]);

  const startNewItem = () => {
    setFormError(null);
    setEditing({
      name: '',
      supplierName: '',
      price: undefined,
      originalPrice: undefined,
      category: HEALTH_CATEGORIES[0]?.name || 'Herbal Oils',
      image: DEFAULT_IMAGE,
      trackingUrl: '',
      shortDescription: '',
      isFeaturedOnHome: true,
      isActive: true,
    });
  };

  const handleUploadImage = async (file: File) => {
    if (!file) return;
    setUploadingImg(true);
    try {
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
      const fallback = await uploadProductImage(file);
      if (fallback.ok && fallback.data?.url) {
        setEditing((prev) => ({ ...(prev || {}), image: fallback.data!.url }));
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
    const category = String(editing.category || '').trim() || 'Herbal Remedies';
    const price = Number(editing.price);
    const originalPrice =
      editing.originalPrice != null && String(editing.originalPrice).trim() !== ''
        ? Number(editing.originalPrice)
        : undefined;
    const image = String(editing.image || DEFAULT_IMAGE).trim();
    const safeUrl = sanitizeExternalTrackingUrl(editing.trackingUrl);

    if (!name) {
      setFormError('Please enter the affiliate product name.');
      return;
    }
    if (!supplierName) {
      setFormError('Please enter the supplier / store name.');
      return;
    }
    if (!Number.isFinite(price) || price < 0) {
      setFormError('Please enter a valid price (0 or higher).');
      return;
    }
    if (!safeUrl) {
      setFormError('Please enter a valid affiliate tracking URL starting with https:// or http://.');
      return;
    }

    const isExisting = Boolean(editing.id && items.some((p) => p.id === editing.id));
    const payload: AffiliateProduct = {
      id: editing.id || `aff-${Date.now()}`,
      name,
      price,
      originalPrice:
        originalPrice != null && Number.isFinite(originalPrice) && originalPrice > price
          ? originalPrice
          : undefined,
      image,
      supplierName,
      trackingUrl: safeUrl,
      category,
      shortDescription: String(editing.shortDescription || '').trim() || undefined,
      isFeaturedOnHome: editing.isFeaturedOnHome !== false,
      isActive: editing.isActive !== false,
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
        };
        if (res.ok && data.ok && Array.isArray(data.affiliateProducts)) {
          nextList = data.affiliateProducts;
        } else if (res.status === 400 || res.status === 401) {
          setFormError(data.error || `Failed to save (HTTP ${res.status}).`);
          return;
        }
      }

      if (!nextList) {
        nextList = isExisting
          ? items.map((item) => (item.id === payload.id ? payload : item))
          : [payload, ...items];
      }

      setItems(nextList);
      await onSyncAffiliateProducts(nextList);
      setEditing(null);
      onNotify(
        isExisting
          ? `"${payload.name}" updated on Home Page & Affiliate Products page!`
          : `"${payload.name}" added and live on Home Page & Affiliate Products page!`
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
          affiliateProducts?: AffiliateProduct[];
        };
        if (res.ok && data.ok && Array.isArray(data.affiliateProducts)) {
          nextList = data.affiliateProducts;
        }
      } catch {
        // Fallback below
      }
    }
    if (!nextList) {
      nextList = items.map((item) => (item.id === target.id ? updated : item));
    }
    setItems(nextList);
    await onSyncAffiliateProducts(nextList);
    onNotify(successMsg);
  };

  const handleDelete = async (target: AffiliateProduct) => {
    let nextList: AffiliateProduct[] | null = null;
    if (authToken) {
      try {
        const res = await fetch(`/api/affiliate-products/${encodeURIComponent(target.id)}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${authToken}` },
        });
        const data = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          affiliateProducts?: AffiliateProduct[];
        };
        if (res.ok && data.ok && Array.isArray(data.affiliateProducts)) {
          nextList = data.affiliateProducts;
        }
      } catch {
        // Fallback below
      }
    }
    if (!nextList) {
      nextList = items.filter((item) => item.id !== target.id);
    }
    setConfirmDeleteId(null);
    setItems(nextList);
    await onSyncAffiliateProducts(nextList);
    onNotify(`"${target.name}" removed from Affiliate Products.`);
  };

  const activeCount = items.filter((i) => i.isActive !== false).length;
  const homeCount = items.filter((i) => i.isActive !== false && i.isFeaturedOnHome !== false).length;

  return (
    <div className="space-y-5">
      {/* Header Toolbar */}
      <div className="bg-white dark:bg-[#13241b] rounded-2xl border border-emerald-200 dark:border-emerald-900 p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display font-extrabold text-base sm:text-lg text-gray-900 dark:text-white">
            Affiliate Products Manager
          </h2>
          <p className="text-xs text-gray-600 dark:text-emerald-200/80 mt-0.5">
            Separate from WooCommerce cart &amp; checkout. Added products appear automatically on both the Home Page and Affiliate Products Page.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {onOpenPublicAffiliatePage && (
            <button
              type="button"
              onClick={onOpenPublicAffiliatePage}
              className="px-3 py-2 rounded-xl border border-emerald-300 dark:border-emerald-700 text-xs font-bold text-[#054223] dark:text-[#facc15] hover:bg-emerald-50 dark:hover:bg-emerald-950 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>View Live Page</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => void loadAffiliateList()}
            disabled={loading}
            className="px-3 py-2 rounded-xl border border-gray-200 dark:border-emerald-800 text-xs font-bold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-emerald-950 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={startNewItem}
            className="px-4 py-2 rounded-xl bg-[#054223] hover:bg-[#074d1b] text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>Add Affiliate Product</span>
          </button>
        </div>
      </div>

      {/* Summary Metrics */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-white dark:bg-[#13241b] rounded-xl border border-gray-200 dark:border-emerald-900 p-3.5">
          <p className="text-xs text-gray-500 dark:text-emerald-300/80 font-medium">Total Items</p>
          <p className="text-xl font-extrabold text-gray-900 dark:text-white mt-0.5 tabular-nums">
            {items.length}
          </p>
        </div>
        <div className="bg-white dark:bg-[#13241b] rounded-xl border border-gray-200 dark:border-emerald-900 p-3.5">
          <p className="text-xs text-gray-500 dark:text-emerald-300/80 font-medium">Active on Catalog</p>
          <p className="text-xl font-extrabold text-[#074d1b] dark:text-emerald-300 mt-0.5 tabular-nums">
            {activeCount}
          </p>
        </div>
        <div className="bg-white dark:bg-[#13241b] rounded-xl border border-gray-200 dark:border-emerald-900 p-3.5">
          <p className="text-xs text-gray-500 dark:text-emerald-300/80 font-medium">Shown on Homepage</p>
          <p className="text-xl font-extrabold text-[#074d1b] dark:text-[#facc15] mt-0.5 tabular-nums">
            {homeCount}
          </p>
        </div>
      </div>

      {/* Add / Edit Affiliate Product Form */}
      {editing && (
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
                placeholder="e.g. Organic Sidr Berry Honey 500g"
                className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-gray-300 dark:border-emerald-800 bg-white dark:bg-[#0e1b14] text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#074d1b]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 dark:text-gray-200 mb-1">
                Supplier Name *
              </label>
              <input
                type="text"
                required
                value={editing.supplierName || ''}
                onChange={(e) =>
                  setEditing((prev) => ({ ...(prev || {}), supplierName: e.target.value }))
                }
                placeholder="e.g. Hamdard Partner Mall / ChiltanPure"
                className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-gray-300 dark:border-emerald-800 bg-white dark:bg-[#0e1b14] text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#074d1b]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-200 mb-1">
                  Price ({currency}) *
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
                  placeholder="1450"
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
                  placeholder="1800"
                  className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-gray-300 dark:border-emerald-800 bg-white dark:bg-[#0e1b14] text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#074d1b] tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 dark:text-gray-200 mb-1">
                Category *
              </label>
              <input
                type="text"
                required
                list="affiliate-category-suggestions"
                value={editing.category || ''}
                onChange={(e) => setEditing((prev) => ({ ...(prev || {}), category: e.target.value }))}
                placeholder="Herbal Oils, Immunity & Stamina..."
                className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-gray-300 dark:border-emerald-800 bg-white dark:bg-[#0e1b14] text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#074d1b]"
              />
              <datalist id="affiliate-category-suggestions">
                {HEALTH_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.name} />
                ))}
              </datalist>
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-gray-700 dark:text-gray-200 mb-1">
                Exact Affiliate Tracking URL *
              </label>
              <div className="relative">
                <Link2 className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="url"
                  required
                  value={editing.trackingUrl || ''}
                  onChange={(e) =>
                    setEditing((prev) => ({ ...(prev || {}), trackingUrl: e.target.value }))
                  }
                  placeholder="https://supplier-store.com/product?ref=kararmatab"
                  className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm rounded-xl border border-gray-300 dark:border-emerald-800 bg-white dark:bg-[#0e1b14] text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#074d1b]"
                />
              </div>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
                Buy Now opens this exact URL in a new tab with all tracking tags preserved.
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
                Short Description (Shown on Affiliate Products Page)
              </label>
              <textarea
                rows={2}
                value={editing.shortDescription || ''}
                onChange={(e) =>
                  setEditing((prev) => ({ ...(prev || {}), shortDescription: e.target.value }))
                }
                placeholder="Brief details about supplier authenticity, weight, or formulation..."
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
                <span>Show on Homepage Affiliate Section</span>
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
                <span>Active &amp; Published</span>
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

      {/* Search & Category Filter */}
      <div className="bg-white dark:bg-[#13241b] rounded-2xl border border-gray-200 dark:border-emerald-900 p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search affiliate product, supplier, or tracking URL..."
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-gray-300 dark:border-emerald-800 bg-white dark:bg-[#0e1b14] text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#074d1b]"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter affiliate products by category"
            className="px-3 py-2 text-xs rounded-xl border border-gray-300 dark:border-emerald-800 bg-white dark:bg-[#0e1b14] text-gray-800 dark:text-white font-semibold"
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat === 'All' ? 'All Categories' : cat}
              </option>
            ))}
          </select>
        </div>

        {/* Table / Cards List */}
        {filteredItems.length === 0 ? (
          <div className="py-10 text-center space-y-2.5">
            <Store className="w-9 h-9 text-[#074d1b]/50 dark:text-emerald-400/50 mx-auto" />
            <p className="text-sm font-bold text-gray-800 dark:text-white">
              No affiliate products matched
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Click "Add Affiliate Product" to publish a partner listing with an external tracking URL.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-200 dark:border-emerald-900 text-[11px] font-bold text-gray-500 dark:text-emerald-300/80 uppercase">
                  <th className="py-2.5 pr-3">Product</th>
                  <th className="py-2.5 px-3">Supplier</th>
                  <th className="py-2.5 px-3">Category</th>
                  <th className="py-2.5 px-3 text-right">Price</th>
                  <th className="py-2.5 px-3">Placement</th>
                  <th className="py-2.5 pl-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-emerald-900/50 text-xs">
                {filteredItems.map((item) => {
                  const safeUrl = sanitizeExternalTrackingUrl(item.trackingUrl);
                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-[#f7faf7] dark:hover:bg-emerald-950/30 transition-colors"
                    >
                      <td className="py-3 pr-3">
                        <div className="flex items-center gap-2.5 min-w-[200px]">
                          <div className="w-11 h-11 rounded-lg bg-[#f4f5f6] dark:bg-[#1a2e23] p-1 flex items-center justify-center shrink-0 overflow-hidden">
                            <img
                              src={item.image}
                              alt={item.name}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-contain"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-gray-900 dark:text-white line-clamp-1">
                              {item.name}
                            </p>
                            {safeUrl ? (
                              <a
                                href={safeUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[11px] text-[#074d1b] dark:text-[#facc15] hover:underline inline-flex items-center gap-1 truncate max-w-[220px]"
                              >
                                <span className="truncate">{safeUrl}</span>
                                <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                              </a>
                            ) : (
                              <span className="text-[11px] text-red-600">Invalid URL</span>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-3 font-medium text-gray-700 dark:text-gray-200 whitespace-nowrap">
                        {item.supplierName}
                      </td>

                      <td className="py-3 px-3 text-gray-600 dark:text-gray-300 whitespace-nowrap">
                        {item.category}
                      </td>

                      <td className="py-3 px-3 text-right font-extrabold text-[#074d1b] dark:text-[#facc15] tabular-nums whitespace-nowrap">
                        {formatStorePrice(item.price, currency)}
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              void handleQuickUpdate(
                                item,
                                { isFeaturedOnHome: item.isFeaturedOnHome === false },
                                item.isFeaturedOnHome === false
                                  ? `"${item.name}" enabled on Homepage.`
                                  : `"${item.name}" kept on Affiliate Page only.`
                              )
                            }
                            title="Toggle Homepage visibility"
                            className={`px-2 py-1 rounded-md text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                              item.isFeaturedOnHome !== false
                                ? 'bg-emerald-100 text-[#054223] dark:bg-emerald-900/60 dark:text-emerald-200'
                                : 'bg-gray-100 text-gray-500 dark:bg-emerald-950 dark:text-gray-400'
                            }`}
                          >
                            <Home className="w-3 h-3" />
                            <span>{item.isFeaturedOnHome !== false ? 'Home' : 'Page Only'}</span>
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
                            className={`px-2 py-1 rounded-md text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${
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

                      <td className="py-3 pl-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setFormError(null);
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
                                className="px-2 py-1 rounded-md bg-red-600 text-white text-[11px] font-bold cursor-pointer"
                              >
                                Delete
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
                              className="p-1.5 rounded-lg border border-red-200 dark:border-red-900/60 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                              title="Delete affiliate product"
                              aria-label={`Delete ${item.name}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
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
    </div>
  );
}
