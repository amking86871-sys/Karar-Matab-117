import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, ArrowRight, ExternalLink, Leaf, Search, Store, X } from 'lucide-react';
import { AffiliateProduct, formatStorePrice } from '../data/products';
import { StoreLanguage } from '../i18n/translations';
import { sanitizeExternalTrackingUrl } from '../lib/storefrontSanitize';
import { MaskedTextReveal, ScrollRevealSection, StaggerGrid, StaggerItem } from './MotionPrimitives';

export function AffiliateProductCard({
  item,
  currency,
  lang = 'en',
  showDescription = false,
}: {
  item: AffiliateProduct;
  currency: 'PKR' | 'USD' | 'AED';
  lang?: StoreLanguage;
  showDescription?: boolean;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const safeTrackingUrl = sanitizeExternalTrackingUrl(item.trackingUrl);
  const buyNowLabel = lang === 'ur' ? 'ابھی خریدیں' : 'Buy Now';

  return (
    <motion.article
      data-affiliate-card="true"
      whileHover={{ y: -3 }}
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      className="herbal-card-hover group rounded-2xl bg-white dark:bg-[#13241b] border border-gray-200/80 dark:border-emerald-900/70 p-2.5 flex flex-col justify-between h-full shadow-[0_2px_10px_rgba(0,0,0,0.03)]"
    >
      <div>
        <div className="relative rounded-xl bg-[#f4f5f6] dark:bg-[#1a2e23] h-[156px] w-full flex items-center justify-center p-2.5 overflow-hidden">
          {!imgFailed && item.image ? (
            <img
              src={item.image}
              alt={item.name}
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-[88%] h-[88%] object-contain mix-blend-multiply dark:mix-blend-normal transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 text-[#074d1b]/60 dark:text-emerald-300/60">
              <Leaf className="w-8 h-8" />
              <span className="text-[11px] font-semibold px-2 text-center line-clamp-1">
                {item.supplierName}
              </span>
            </div>
          )}
        </div>

        <div className="mt-2.5 px-1 space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#074d1b]/80 dark:text-emerald-300/90 truncate">
            <Store className="w-3 h-3 shrink-0" />
            <span className="truncate">{item.supplierName}</span>
            {item.category && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-gray-500 dark:text-gray-400 font-medium truncate">
                  {item.category}
                </span>
              </>
            )}
          </div>

          <h3 className="text-[13.5px] font-bold text-[#142314] dark:text-white leading-snug line-clamp-2 min-h-[2.35rem]">
            {item.name}
          </h3>

          {showDescription && item.shortDescription && (
            <p className="text-[11.5px] text-gray-600 dark:text-gray-300 line-clamp-2 leading-relaxed">
              {item.shortDescription}
            </p>
          )}

          <div className="flex items-baseline gap-1.5 pt-0.5 tabular-nums">
            <span className="text-[15.5px] font-extrabold text-[#074d1b] dark:text-[#facc15]">
              {formatStorePrice(item.price, currency)}
            </span>
            {item.originalPrice && item.originalPrice > item.price && (
              <span className="text-[11.5px] text-gray-400 line-through">
                {formatStorePrice(item.originalPrice, currency)}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="mt-3 px-1">
        {safeTrackingUrl ? (
          <a
            href={safeTrackingUrl}
            target="_blank"
            rel="noopener noreferrer sponsored"
            aria-label={`Buy ${item.name} from ${item.supplierName} in a new tab`}
            className="btn-sheen w-full h-9 rounded-lg bg-[#054223] hover:bg-[#074d1b] dark:bg-[#dcb555] dark:hover:bg-[#e5bf60] text-white dark:text-[#142611] text-[12px] font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shadow-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#054223]"
          >
            <span>{buyNowLabel}</span>
            <ExternalLink className="w-3.5 h-3.5 shrink-0" />
          </a>
        ) : (
          <span className="w-full h-9 rounded-lg bg-gray-100 dark:bg-emerald-950/60 text-gray-500 dark:text-gray-400 text-[11.5px] font-semibold inline-flex items-center justify-center">
            Link Unavailable
          </span>
        )}
      </div>
    </motion.article>
  );
}

export function AffiliateProductsHomeSection({
  affiliateProducts,
  currency,
  lang = 'en',
  onViewAll,
}: {
  affiliateProducts: AffiliateProduct[];
  currency: 'PKR' | 'USD' | 'AED';
  lang?: StoreLanguage;
  onViewAll: () => void;
}) {
  const visibleItems = useMemo(() => {
    const active = affiliateProducts.filter((item) => item.isActive !== false);
    const featured = active.filter((item) => item.isFeaturedOnHome !== false);
    const list = featured.length > 0 ? featured : active;
    return list.slice(0, 10);
  }, [affiliateProducts]);

  if (visibleItems.length === 0) return null;

  const isUr = lang === 'ur';

  return (
    <ScrollRevealSection
      id="affiliate-products"
      className="bg-[#f3fbf1] dark:bg-[#102518] py-7 sm:py-8 border-y border-[#d6ecd0] dark:border-emerald-900/60"
    >
      <div className="max-w-[980px] mx-auto px-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#074d1b] dark:text-[#facc15] mb-0.5">
              {isUr ? 'پارٹنر اور سپلائر اسٹورز' : 'Verified Partner Stores'}
            </p>
            <h2 className="font-display font-bold text-[20px] sm:text-[22px] text-gray-900 dark:text-white leading-tight">
              <MaskedTextReveal>
                {isUr ? 'افلیئیٹ ہربل مصنوعات' : 'Affiliate Products'}
              </MaskedTextReveal>
            </h2>
            <p className="text-xs text-gray-600 dark:text-emerald-200/80 mt-0.5">
              {isUr
                ? 'مستند پارٹنر سپلائرز سے منتخب مصنوعات — آرڈر کے لیے سپلائر ویب سائٹ پر جائیں۔'
                : 'Handpicked wellness items fulfilled directly by trusted external suppliers.'}
            </p>
          </div>

          <button
            type="button"
            onClick={onViewAll}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white dark:bg-[#13241b] border border-[#074d1b]/25 dark:border-emerald-700 text-[#054223] dark:text-[#facc15] hover:bg-[#054223] hover:text-white dark:hover:bg-[#074d1b] text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-2xs"
          >
            <span>{isUr ? 'تمام افلیئیٹ مصنوعات دیکھیں' : 'View All Affiliate Products'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <StaggerGrid
          className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-3.5"
          stagger={0.04}
        >
          {visibleItems.map((item) => (
            <StaggerItem key={item.id} className="h-full">
              <AffiliateProductCard item={item} currency={currency} lang={lang} />
            </StaggerItem>
          ))}
        </StaggerGrid>
      </div>
    </ScrollRevealSection>
  );
}

export function AffiliateProductsPage({
  affiliateProducts,
  currency,
  lang = 'en',
  onBackHome,
}: {
  affiliateProducts: AffiliateProduct[];
  currency: 'PKR' | 'USD' | 'AED';
  lang?: StoreLanguage;
  onBackHome: () => void;
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedSupplier, setSelectedSupplier] = useState<string>('All');
  const [sortBy, setSortBy] = useState<'newest' | 'price-asc' | 'price-desc'>('newest');

  const activeItems = useMemo(
    () => affiliateProducts.filter((item) => item.isActive !== false),
    [affiliateProducts]
  );

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const item of activeItems) {
      if (item.category?.trim()) set.add(item.category.trim());
    }
    return ['All', ...Array.from(set)];
  }, [activeItems]);

  const suppliers = useMemo(() => {
    const set = new Set<string>();
    for (const item of activeItems) {
      if (item.supplierName?.trim()) set.add(item.supplierName.trim());
    }
    return ['All', ...Array.from(set)];
  }, [activeItems]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = activeItems.filter((item) => {
      if (selectedCategory !== 'All' && item.category !== selectedCategory) return false;
      if (selectedSupplier !== 'All' && item.supplierName !== selectedSupplier) return false;
      if (q) {
        const hay = `${item.name} ${item.supplierName} ${item.category} ${item.shortDescription || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => a.price - b.price);
    }
    if (sortBy === 'price-desc') {
      return [...list].sort((a, b) => b.price - a.price);
    }
    return list;
  }, [activeItems, searchQuery, selectedCategory, selectedSupplier, sortBy]);

  const hasActiveFilters =
    searchQuery.trim() !== '' || selectedCategory !== 'All' || selectedSupplier !== 'All';

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('All');
    setSelectedSupplier('All');
    setSortBy('newest');
  };

  return (
    <div className="min-h-[75vh] bg-[#f7faf7] dark:bg-[#0b1610]">
      {/* Breadcrumb Strip */}
      <div className="bg-white dark:bg-[#0e1b14] border-b border-gray-200 dark:border-emerald-900/70">
        <div className="max-w-[980px] mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs">
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 font-semibold text-[#054223] dark:text-[#facc15] hover:underline cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Home</span>
            </button>
            <span className="text-gray-300 dark:text-emerald-800">/</span>
            <span className="font-bold text-gray-900 dark:text-white">Affiliate Products</span>
          </div>
          <span className="text-[11px] font-semibold text-[#054223] dark:text-emerald-300 hidden sm:inline tabular-nums">
            {activeItems.length} Partner Product{activeItems.length === 1 ? '' : 's'}
          </span>
        </div>
      </div>

      {/* Hero Header */}
      <section className="bg-gradient-to-r from-[#023815] via-[#055821] to-[#023b16] text-white py-7 border-b border-emerald-900/60">
        <div className="max-w-[980px] mx-auto px-4 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="max-w-xl">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#facc15] mb-1">
              Karar Matab Partner Marketplace
            </p>
            <h1 className="font-display font-extrabold text-2xl sm:text-3xl tracking-tight text-balance">
              Affiliate Products
            </h1>
            <p className="text-xs sm:text-sm text-emerald-100/90 mt-1.5 leading-relaxed">
              Browse curated herbal, organic, and wellness items from trusted suppliers. Clicking Buy Now opens the official supplier page in a new tab directly.
            </p>
          </div>
          <div className="text-xs text-emerald-100/90 bg-white/10 border border-white/15 rounded-xl px-3.5 py-2.5 shrink-0">
            <p className="font-bold text-[#facc15]">External Partner Checkout</p>
            <p className="text-[11px] text-emerald-50/90 mt-0.5">
              Separate from Karar Matab cart &amp; COD orders
            </p>
          </div>
        </div>
      </section>

      {/* Search, Category Filter & Supplier Controls */}
      <div className="max-w-[980px] mx-auto px-4 py-6 space-y-5">
        <div className="bg-white dark:bg-[#13241b] rounded-2xl border border-gray-200 dark:border-emerald-900/70 p-4 space-y-3.5 shadow-2xs">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
            <div className="md:col-span-6 relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search affiliate products, suppliers, or herbs..."
                aria-label="Search affiliate products"
                className="w-full pl-9 pr-8 py-2 text-xs sm:text-sm rounded-lg border border-gray-300 dark:border-emerald-800 bg-white dark:bg-[#0e1b14] text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#074d1b]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="md:col-span-3">
              <select
                aria-label="Filter by supplier"
                value={selectedSupplier}
                onChange={(e) => setSelectedSupplier(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-gray-300 dark:border-emerald-800 bg-white dark:bg-[#0e1b14] text-gray-800 dark:text-white font-medium focus:outline-none focus:ring-2 focus:ring-[#074d1b]"
              >
                {suppliers.map((sup) => (
                  <option key={sup} value={sup}>
                    {sup === 'All' ? 'All Suppliers' : sup}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3">
              <select
                aria-label="Sort affiliate products"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'newest' | 'price-asc' | 'price-desc')}
                className="w-full px-3 py-2 text-xs rounded-lg border border-gray-300 dark:border-emerald-800 bg-white dark:bg-[#0e1b14] text-gray-800 dark:text-white font-medium focus:outline-none focus:ring-2 focus:ring-[#074d1b]"
              >
                <option value="newest">Sort: Featured &amp; Newest</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
            </div>
          </div>

          {/* Interactive Category Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-gray-100 dark:border-emerald-900/50">
            <div className="flex flex-wrap items-center gap-1.5">
              {categories.map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-[#054223] text-white dark:bg-[#dcb555] dark:text-[#142611]'
                        : 'bg-[#f4f6f5] dark:bg-[#0e1b14] text-gray-700 dark:text-emerald-100 hover:bg-emerald-50 dark:hover:bg-emerald-950'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-3 text-xs text-gray-500 dark:text-emerald-300/80 tabular-nums">
              <span>
                Showing {filteredItems.length} of {activeItems.length}
              </span>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="font-bold text-[#074d1b] dark:text-[#facc15] hover:underline cursor-pointer"
                >
                  Reset Filters
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Results Grid or Empty State */}
        {filteredItems.length === 0 ? (
          <div className="bg-white dark:bg-[#13241b] rounded-2xl border border-gray-200 dark:border-emerald-900/70 py-14 px-6 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-[#eef8eb] dark:bg-emerald-950 text-[#054223] dark:text-[#facc15] mx-auto flex items-center justify-center">
              <Store className="w-6 h-6" />
            </div>
            <h2 className="font-display font-bold text-lg text-gray-900 dark:text-white">
              {activeItems.length === 0
                ? 'No Affiliate Products Available Yet'
                : 'No Matching Affiliate Products'}
            </h2>
            <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-300 max-w-md mx-auto">
              {activeItems.length === 0
                ? 'Our partner catalog is being curated. Check back soon or explore our pure Unani remedies on the home page.'
                : 'Try adjusting your search keywords, supplier selection, or category filter.'}
            </p>
            <div className="pt-1 flex items-center justify-center gap-2">
              {hasActiveFilters ? (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="px-4 py-2 rounded-lg bg-[#054223] text-white text-xs font-bold hover:bg-[#074d1b] cursor-pointer"
                >
                  Clear All Filters
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onBackHome}
                  className="px-4 py-2 rounded-lg bg-[#054223] text-white text-xs font-bold hover:bg-[#074d1b] cursor-pointer"
                >
                  Back to Home
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {filteredItems.map((item) => (
              <AffiliateProductCard
                key={item.id}
                item={item}
                currency={currency}
                lang={lang}
                showDescription
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
