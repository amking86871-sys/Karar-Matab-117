import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  Globe2,
  Info,
  Leaf,
  Search,
  Store,
  X,
} from 'lucide-react';
import {
  AFFILIATE_CATEGORIES,
  AFFILIATE_CURRENCIES,
  AFFILIATE_MARKETS,
  AffiliateProduct,
  formatAffiliatePrice,
} from '../data/products';
import { StoreLanguage } from '../i18n/translations';
import { sanitizeExternalTrackingUrl } from '../lib/storefrontSanitize';
import { MaskedTextReveal, ScrollRevealSection, StaggerGrid, StaggerItem } from './MotionPrimitives';

export function trackAffiliateClick(
  productId: string,
  sourcePage: 'homepage' | 'affiliate-store' | 'admin-preview'
): void {
  if (!productId || typeof window === 'undefined') return;
  const payload = JSON.stringify({ productId, sourcePage });
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      const blob = new Blob([payload], { type: 'application/json' });
      const sent = navigator.sendBeacon('/api/affiliate-clicks', blob);
      if (sent) return;
    }
  } catch {
    // Fall back to fetch below
  }
  void fetch('/api/affiliate-clicks', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: payload,
    keepalive: true,
  }).catch(() => undefined);
}

export function AffiliateDisclosureNotice({
  compact = false,
  lang = 'en',
}: {
  compact?: boolean;
  lang?: StoreLanguage;
}) {
  const isUr = lang === 'ur';
  return (
    <div
      role="note"
      aria-label="Affiliate disclosure"
      className={`rounded-xl border border-[#cde6c7] dark:border-emerald-900/70 bg-white/95 dark:bg-[#13241b] text-gray-700 dark:text-emerald-100/90 flex items-start gap-2.5 ${
        compact ? 'px-3.5 py-2.5 text-[11.5px]' : 'px-4 py-3 text-xs'
      }`}
    >
      <Info className="w-4 h-4 text-[#074d1b] dark:text-[#facc15] shrink-0 mt-0.5" />
      <p className="leading-relaxed">
        <span className="font-bold text-[#054223] dark:text-white">
          {isUr ? 'افلیئیٹ ڈسکلوژر: ' : 'Affiliate Disclosure: '}
        </span>
        {isUr
          ? 'کرار مطب مختلف عالمی پارٹنر اسٹورز کی منتخب مصنوعات پیش کرتا ہے۔ جن مصنوعات پر DEMO لکھا ہے وہ صرف نمائش کے لیے ہیں، ان کے Buy Now بٹن غیر فعال ہیں اور ان سے کوئی کمیشن حاصل نہیں ہوتا جب تک ایڈمن مستند پارٹنر لنک شامل نہ کرے۔ تمام پارٹنر آرڈرز کرار مطب کے وو کامرس کارٹ اور چیک آؤٹ سے الگ رہتے ہیں۔'
          : 'Karar Matab curates products across Pakistan, USA, UK, UAE, and global markets. Listings marked DEMO are sample catalog items whose Buy Now buttons are disabled and do not earn commission until replaced by an admin with a genuine partner URL. All affiliate listings remain separate from your Karar Matab WooCommerce cart and checkout.'}
      </p>
    </div>
  );
}

export function AffiliateProductCard({
  item,
  lang = 'en',
  showDescription = true,
  sourcePage = 'affiliate-store',
}: {
  item: AffiliateProduct;
  currency?: 'PKR' | 'USD' | 'AED';
  lang?: StoreLanguage;
  showDescription?: boolean;
  sourcePage?: 'homepage' | 'affiliate-store' | 'admin-preview';
}) {
  const [imgFailed, setImgFailed] = useState(false);
  useEffect(() => {
    setImgFailed(false);
  }, [item.image]);
  const safeTrackingUrl = sanitizeExternalTrackingUrl(item.trackingUrl);
  const isDemoItem = Boolean(item.isDemo) || !safeTrackingUrl;
  const isUr = lang === 'ur';
  const buyNowLabel = isUr ? 'ابھی خریدیں' : 'Buy Now';
  const descText = (item.shortDescription || item.description || '').trim();
  const displayCurrency = item.currency || 'PKR';
  const displayCountry = item.country || 'International';

  return (
    <motion.article
      data-affiliate-card="true"
      data-affiliate-demo={isDemoItem ? 'true' : 'false'}
      whileHover={{ y: -3 }}
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      className="herbal-card-hover group rounded-2xl bg-white dark:bg-[#13241b] border border-gray-200/85 dark:border-emerald-900/70 p-3 flex flex-col justify-between h-full shadow-[0_2px_10px_rgba(0,0,0,0.03)]"
    >
      <div>
        <div className="relative rounded-xl bg-[#f5f6f7] dark:bg-[#1a2e23] h-[160px] w-full flex items-center justify-center p-2.5 overflow-hidden">
          {isDemoItem && (
            <span
              className="absolute top-2 left-2 z-10 px-2 py-0.5 rounded-md bg-amber-100/95 dark:bg-amber-950/95 border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 text-[10px] font-extrabold uppercase tracking-wider shadow-2xs"
              title="Demo product — awaiting genuine affiliate tracking URL"
            >
              DEMO
            </span>
          )}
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
            <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 text-[#074d1b]/65 dark:text-emerald-300/70">
              <Leaf className="w-8 h-8" />
              <span className="text-[11px] font-semibold px-2 text-center line-clamp-1">
                {item.supplierName}
              </span>
            </div>
          )}
        </div>

        <div className="mt-2.5 px-0.5 space-y-1.5">
          <div className="flex items-center flex-wrap gap-x-1.5 gap-y-0.5 text-[11px] font-semibold text-[#074d1b]/85 dark:text-emerald-300/90">
            <span className="inline-flex items-center gap-1 truncate max-w-[140px]">
              <Store className="w-3 h-3 shrink-0" />
              <span className="truncate">{item.supplierName}</span>
            </span>
            <span aria-hidden="true">·</span>
            <span className="text-gray-600 dark:text-emerald-200/80 truncate">{displayCountry}</span>
          </div>

          <p className="text-[11px] text-gray-500 dark:text-gray-400 font-medium truncate">
            {item.category}
          </p>

          <h3 className="text-[13.5px] font-bold text-[#142314] dark:text-white leading-snug line-clamp-2 min-h-[2.3rem]">
            {item.name}
          </h3>

          {showDescription && descText && (
            <p className="text-[11.5px] text-gray-600 dark:text-gray-300 line-clamp-2 leading-relaxed min-h-[2.1rem]">
              {descText}
            </p>
          )}

          <div className="flex items-baseline flex-wrap gap-1.5 pt-0.5 tabular-nums">
            <span className="text-[15.5px] font-extrabold text-[#074d1b] dark:text-[#facc15]">
              {formatAffiliatePrice(item.price, displayCurrency)}
            </span>
            {item.originalPrice && item.originalPrice > item.price && (
              <span className="text-[11.5px] text-gray-400 line-through">
                {formatAffiliatePrice(item.originalPrice, displayCurrency)}
              </span>
            )}
            <span className="text-[10.5px] font-semibold text-gray-400 dark:text-emerald-400/70">
              {displayCurrency}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-3 px-0.5">
        {!isDemoItem && safeTrackingUrl ? (
          <a
            href={safeTrackingUrl}
            target="_blank"
            rel="noopener noreferrer sponsored"
            onClick={() => trackAffiliateClick(item.id, sourcePage)}
            aria-label={`Buy ${item.name} from ${item.supplierName} (${displayCountry}) in a new tab`}
            className="btn-sheen w-full h-9 rounded-lg bg-[#054223] hover:bg-[#074d1b] dark:bg-[#dcb555] dark:hover:bg-[#e5bf60] text-white dark:text-[#142611] text-[12px] font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shadow-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#054223]"
          >
            <span>{buyNowLabel}</span>
            <ExternalLink className="w-3.5 h-3.5 shrink-0" />
          </a>
        ) : (
          <div>
            <button
              type="button"
              disabled
              aria-disabled="true"
              title="Demo product — Buy Now is disabled until a genuine affiliate tracking URL is added by the admin."
              className="w-full h-9 rounded-lg bg-gray-100 dark:bg-emerald-950/60 border border-dashed border-gray-300 dark:border-emerald-800 text-gray-500 dark:text-emerald-300/60 text-[12px] font-bold inline-flex items-center justify-center gap-1.5 cursor-not-allowed opacity-85"
            >
              <span>{buyNowLabel}</span>
              <span className="text-[10px] font-extrabold uppercase tracking-wide text-amber-700 dark:text-amber-300">
                · DEMO
              </span>
            </button>
            <p className="text-[10px] text-amber-800/85 dark:text-amber-300/80 text-center mt-1 font-medium truncate">
              {isUr ? 'ڈیمو آئٹم · ایڈمن کے لنک شامل کرنے تک غیر فعال' : 'Demo · Disabled until admin adds tracking URL'}
            </p>
          </div>
        )}
      </div>
    </motion.article>
  );
}

export function AffiliateProductsHomeSection({
  affiliateProducts,
  lang = 'en',
  onViewAll,
  onOpenWithFilter,
}: {
  affiliateProducts: AffiliateProduct[];
  currency?: 'PKR' | 'USD' | 'AED';
  lang?: StoreLanguage;
  onViewAll: () => void;
  onOpenWithFilter?: (opts: { country?: string; category?: string }) => void;
}) {
  const [selectedMarket, setSelectedMarket] = useState<string>('All');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  const activeItems = useMemo(
    () => affiliateProducts.filter((item) => item.isActive !== false),
    [affiliateProducts]
  );

  const featuredItems = useMemo(() => {
    const byFilters = activeItems.filter((item) => {
      if (
        selectedMarket !== 'All' &&
        (item.country || '').toLowerCase() !== selectedMarket.toLowerCase()
      ) {
        return false;
      }
      if (
        selectedCategory !== 'All' &&
        (item.category || '').toLowerCase() !== selectedCategory.toLowerCase()
      ) {
        return false;
      }
      return true;
    });

    const featured = byFilters.filter((item) => item.isFeaturedOnHome !== false);
    const pool = [...(featured.length > 0 ? featured : byFilters)].sort((a, b) => {
      const aCustom = !a.id.startsWith('demo-aff-') ? 1 : 0;
      const bCustom = !b.id.startsWith('demo-aff-') ? 1 : 0;
      if (aCustom !== bCustom) return bCustom - aCustom;
      const aTime = Date.parse(a.updatedAt || a.createdAt || '') || 0;
      const bTime = Date.parse(b.updatedAt || b.createdAt || '') || 0;
      return bTime - aTime;
    });

    // Always surface custom admin-uploaded products first, then fill remaining slots with 1 diverse item per category
    if (selectedMarket === 'All' && selectedCategory === 'All') {
      const picked: AffiliateProduct[] = [];
      const seenCategories = new Set<string>();
      for (const item of pool) {
        if (!item.id.startsWith('demo-aff-')) {
          picked.push(item);
          seenCategories.add((item.category || '').toLowerCase());
          if (picked.length >= 8) return picked;
        }
      }
      for (const item of pool) {
        if (picked.some((p) => p.id === item.id)) continue;
        const cat = (item.category || '').toLowerCase();
        if (!seenCategories.has(cat)) {
          seenCategories.add(cat);
          picked.push(item);
        }
        if (picked.length >= 8) break;
      }
      if (picked.length < 8) {
        for (const item of pool) {
          if (!picked.some((p) => p.id === item.id)) picked.push(item);
          if (picked.length >= 8) break;
        }
      }
      return picked;
    }

    return pool.slice(0, 8);
  }, [activeItems, selectedMarket, selectedCategory]);

  const availableMarkets = useMemo(() => {
    const found = new Set<string>(['All']);
    for (const m of ['Pakistan', 'USA', 'UK', 'UAE']) {
      if (activeItems.some((i) => (i.country || '').toLowerCase() === m.toLowerCase())) {
        found.add(m);
      }
    }
    for (const i of activeItems) {
      if (i.country?.trim()) found.add(i.country.trim());
    }
    return Array.from(found);
  }, [activeItems]);

  const availableCategories = useMemo(() => {
    const found = new Set<string>(['All', ...AFFILIATE_CATEGORIES]);
    for (const i of activeItems) {
      if (i.category?.trim()) found.add(i.category.trim());
    }
    return Array.from(found);
  }, [activeItems]);

  const demoCount = useMemo(
    () => activeItems.filter((i) => i.isDemo || !sanitizeExternalTrackingUrl(i.trackingUrl)).length,
    [activeItems]
  );

  const isUr = lang === 'ur';

  return (
    <ScrollRevealSection
      id="affiliate-products"
      className="bg-[#f3fbf1] dark:bg-[#102518] py-7 sm:py-8 border-y border-[#d6ecd0] dark:border-emerald-900/60"
    >
      <div className="max-w-[980px] mx-auto px-4 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold tracking-wide text-[#074d1b] dark:text-[#facc15] mb-0.5 flex items-center gap-1.5">
              <Globe2 className="w-3.5 h-3.5" />
              <span>
                {isUr
                  ? 'عالمی افلیئیٹ مارکیٹ پلیس · پاکستان · امریکا · برطانیہ · یو اے ای'
                  : 'International Affiliate Marketplace · Pakistan · USA · UK · UAE'}
              </span>
              {demoCount > 0 && (
                <span className="ml-1 px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950 border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 text-[9.5px] font-extrabold uppercase">
                  {demoCount} Demo
                </span>
              )}
            </p>
            <h2 className="font-display font-bold text-[20px] sm:text-[22px] text-gray-900 dark:text-white leading-tight">
              <MaskedTextReveal>
                {isUr ? 'نمایاں افلیئیٹ اسٹور مصنوعات' : 'Featured Affiliate Store'}
              </MaskedTextReveal>
            </h2>
            <p className="text-xs text-gray-600 dark:text-emerald-200/80 mt-0.5">
              {isUr
                ? '8 کیٹیگریز اور عالمی مارکیٹس میں مصنوعات دیکھیں۔ ڈیمو آئٹمز پر DEMO کا لیبل موجود ہے۔'
                : 'Beauty & Skincare, Fashion, Electronics, Home & Kitchen, Sports & Fitness, Baby & Kids, Health & Wellness, and Automotive.'}
            </p>
          </div>

          <button
            type="button"
            onClick={onViewAll}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#054223] hover:bg-[#074d1b] dark:bg-[#dcb555] dark:hover:bg-[#e5bf60] text-white dark:text-[#142611] text-xs font-extrabold transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-2xs"
          >
            <span>
              {isUr
                ? `مکمل افلیئیٹ اسٹور (${activeItems.length})`
                : `View All ${activeItems.length} Affiliate Products`}
            </span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Country & Category Quick Filters */}
        {activeItems.length > 0 && (
          <div className="space-y-2">
            {availableMarkets.length > 2 && (
              <div className="flex flex-wrap items-center gap-1.5">
                {availableMarkets.map((market) => {
                  const active = selectedMarket === market;
                  return (
                    <button
                      key={market}
                      type="button"
                      onClick={() => setSelectedMarket(market)}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        active
                          ? 'bg-[#054223] text-white dark:bg-[#dcb555] dark:text-[#142611]'
                          : 'bg-white dark:bg-[#13241b] text-gray-700 dark:text-emerald-100 border border-[#d6ecd0] dark:border-emerald-900 hover:bg-emerald-50 dark:hover:bg-emerald-950'
                      }`}
                    >
                      {market === 'All' ? 'All Countries' : market}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-1.5">
              {availableCategories.map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-[#074d1b] text-white dark:bg-emerald-500 dark:text-[#0d1c13]'
                        : 'bg-white/80 dark:bg-[#13241b]/80 text-gray-700 dark:text-emerald-200 border border-[#d6ecd0] dark:border-emerald-900/70 hover:bg-emerald-50 dark:hover:bg-emerald-950'
                    }`}
                  >
                    {cat === 'All' ? 'All Categories' : cat}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {featuredItems.length > 0 ? (
          <StaggerGrid
            key={`${selectedMarket}-${selectedCategory}`}
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-3.5"
            stagger={0.04}
          >
            {featuredItems.map((item) => (
              <StaggerItem key={item.id} className="h-full">
                <AffiliateProductCard
                  item={item}
                  lang={lang}
                  showDescription
                  sourcePage="homepage"
                />
              </StaggerItem>
            ))}
          </StaggerGrid>
        ) : (
          <div className="rounded-2xl bg-white dark:bg-[#13241b] border border-[#d6ecd0] dark:border-emerald-900/70 p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <p className="text-sm font-bold text-[#054223] dark:text-white">
                {isUr
                  ? 'عالمی افلیئیٹ اسٹور فعال ہے'
                  : 'Global Affiliate Marketplace Is Ready'}
              </p>
              <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
                {isUr
                  ? 'ایڈمن ڈیش بورڈ سے پاکستان، امریکا، برطانیہ، یو اے ای یا دیگر ممالک کے لیے مصنوعات شامل کریں تاکہ وہ خودکار طور پر یہاں اور افلیئیٹ اسٹور میں نظر آئیں۔'
                  : 'Explore partner catalogs by country, currency, and category on the Affiliate Store page. Featured partner products added in Admin appear automatically here with direct supplier checkout links.'}
              </p>
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                {AFFILIATE_CATEGORIES.slice(0, 8).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() =>
                      onOpenWithFilter ? onOpenWithFilter({ category: cat }) : onViewAll()
                    }
                    className="px-2.5 py-1 rounded-md bg-[#f3fbf1] dark:bg-[#0e1b14] border border-[#d6ecd0] dark:border-emerald-900 text-[11px] font-semibold text-[#054223] dark:text-emerald-200 hover:bg-[#054223] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap md:flex-col gap-2 shrink-0">
              {['Pakistan', 'USA', 'UK', 'UAE'].map((country) => (
                <button
                  key={country}
                  type="button"
                  onClick={() =>
                    onOpenWithFilter ? onOpenWithFilter({ country }) : onViewAll()
                  }
                  className="px-3 py-1.5 rounded-lg bg-[#f7faf7] dark:bg-[#0e1b14] border border-gray-200 dark:border-emerald-800 text-xs font-bold text-[#054223] dark:text-[#facc15] hover:border-[#074d1b] cursor-pointer whitespace-nowrap"
                >
                  Browse {country}
                </button>
              ))}
            </div>
          </div>
        )}

        <AffiliateDisclosureNotice compact lang={lang} />
      </div>
    </ScrollRevealSection>
  );
}

export function AffiliateStorePage({
  affiliateProducts,
  lang = 'en',
  initialCountry = 'All',
  initialCategory = 'All',
  onBackHome,
}: {
  affiliateProducts: AffiliateProduct[];
  currency?: 'PKR' | 'USD' | 'AED';
  lang?: StoreLanguage;
  initialCountry?: string;
  initialCategory?: string;
  onBackHome: () => void;
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCountry, setSelectedCountry] = useState<string>(initialCountry || 'All');
  const [selectedCurrency, setSelectedCurrency] = useState<string>('All');
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory || 'All');
  const [selectedSupplier, setSelectedSupplier] = useState<string>('All');
  const [sortBy, setSortBy] = useState<'newest' | 'popular' | 'price-asc' | 'price-desc'>('newest');

  useEffect(() => {
    setSelectedCountry(initialCountry || 'All');
  }, [initialCountry]);

  useEffect(() => {
    setSelectedCategory(initialCategory || 'All');
  }, [initialCategory]);

  const activeItems = useMemo(
    () => affiliateProducts.filter((item) => item.isActive !== false),
    [affiliateProducts]
  );

  const countryOptions = useMemo(() => {
    const set = new Set<string>(['All', ...AFFILIATE_MARKETS]);
    for (const item of activeItems) {
      if (item.country?.trim()) set.add(item.country.trim());
    }
    return Array.from(set);
  }, [activeItems]);

  const currencyOptions = useMemo(() => {
    const set = new Set<string>(['All', ...AFFILIATE_CURRENCIES.map((c) => c.code)]);
    for (const item of activeItems) {
      if (item.currency?.trim()) set.add(item.currency.trim().toUpperCase());
    }
    return Array.from(set);
  }, [activeItems]);

  const categories = useMemo(() => {
    const set = new Set<string>(['All', ...AFFILIATE_CATEGORIES]);
    for (const item of activeItems) {
      if (item.category?.trim()) set.add(item.category.trim());
    }
    return Array.from(set);
  }, [activeItems]);

  const suppliers = useMemo(() => {
    const set = new Set<string>(['All']);
    for (const item of activeItems) {
      if (item.supplierName?.trim()) set.add(item.supplierName.trim());
    }
    return Array.from(set);
  }, [activeItems]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = activeItems.filter((item) => {
      if (
        selectedCountry !== 'All' &&
        (item.country || 'Pakistan').toLowerCase() !== selectedCountry.toLowerCase()
      ) {
        return false;
      }
      if (
        selectedCurrency !== 'All' &&
        (item.currency || 'PKR').toUpperCase() !== selectedCurrency.toUpperCase()
      ) {
        return false;
      }
      if (
        selectedCategory !== 'All' &&
        (item.category || '').toLowerCase() !== selectedCategory.toLowerCase()
      ) {
        return false;
      }
      if (
        selectedSupplier !== 'All' &&
        (item.supplierName || '').toLowerCase() !== selectedSupplier.toLowerCase()
      ) {
        return false;
      }
      if (q) {
        const hay = `${item.name} ${item.description || ''} ${item.shortDescription || ''} ${
          item.supplierName
        } ${item.country || ''} ${item.currency || ''} ${item.category}`.toLowerCase();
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
    if (sortBy === 'popular') {
      return [...list].sort((a, b) => Number(b.clickCount || 0) - Number(a.clickCount || 0));
    }
    return [...list].sort((a, b) => {
      const aCustom = !a.id.startsWith('demo-aff-') ? 1 : 0;
      const bCustom = !b.id.startsWith('demo-aff-') ? 1 : 0;
      if (aCustom !== bCustom) return bCustom - aCustom;
      const aTime = Date.parse(a.updatedAt || a.createdAt || '') || 0;
      const bTime = Date.parse(b.updatedAt || b.createdAt || '') || 0;
      return bTime - aTime;
    });
  }, [
    activeItems,
    searchQuery,
    selectedCountry,
    selectedCurrency,
    selectedCategory,
    selectedSupplier,
    sortBy,
  ]);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    selectedCountry !== 'All' ||
    selectedCurrency !== 'All' ||
    selectedCategory !== 'All' ||
    selectedSupplier !== 'All';

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCountry('All');
    setSelectedCurrency('All');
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
            <span className="font-bold text-gray-900 dark:text-white">Affiliate Store</span>
          </div>
          <span className="text-[11px] font-semibold text-[#054223] dark:text-emerald-300 hidden sm:inline tabular-nums">
            {activeItems.length} Affiliate Product{activeItems.length === 1 ? '' : 's'}
            {activeItems.some((i) => i.isDemo || !sanitizeExternalTrackingUrl(i.trackingUrl))
              ? ` · ${
                  activeItems.filter((i) => i.isDemo || !sanitizeExternalTrackingUrl(i.trackingUrl)).length
                } Demo`
              : ''}
          </span>
        </div>
      </div>

      {/* Hero Header */}
      <section className="bg-gradient-to-r from-[#023815] via-[#055821] to-[#023b16] text-white py-7 border-b border-emerald-900/60">
        <div className="max-w-[980px] mx-auto px-4 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="max-w-xl">
            <p className="text-[11px] font-bold tracking-wide text-[#facc15] mb-1 flex items-center gap-1.5">
              <Globe2 className="w-3.5 h-3.5" />
              <span>Pakistan · USA · UK · UAE &amp; Global Markets</span>
            </p>
            <h1 className="font-display font-extrabold text-2xl sm:text-3xl tracking-tight text-balance">
              Karar Matab Affiliate Store
            </h1>
            <p className="text-xs sm:text-sm text-emerald-100/90 mt-1.5 leading-relaxed">
              Shop curated international brands across Beauty, Fashion, Electronics, Home &amp; Kitchen, Sports, Baby &amp; Kids, Health &amp; Wellness, and Automotive. Clicking Buy Now redirects directly to the supplier store in a new tab.
            </p>
          </div>
          <div className="text-xs text-emerald-100/90 bg-white/10 border border-white/15 rounded-xl px-3.5 py-2.5 shrink-0">
            <p className="font-bold text-[#facc15]">External Partner Storefront</p>
            <p className="text-[11px] text-emerald-50/90 mt-0.5">
              Independent of Karar Matab WooCommerce cart &amp; orders
            </p>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <div className="max-w-[980px] mx-auto px-4 py-6 space-y-5">
        {/* Clear Affiliate Disclosure */}
        <AffiliateDisclosureNotice lang={lang} />

        {/* Country, Currency, Supplier & Category Filters */}
        <div className="bg-white dark:bg-[#13241b] rounded-2xl border border-gray-200 dark:border-emerald-900/70 p-4 space-y-3.5 shadow-2xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-center">
            <div className="lg:col-span-4 relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products, brands, or suppliers..."
                aria-label="Search affiliate store products"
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

            <div className="lg:col-span-2">
              <select
                aria-label="Filter by country or market"
                value={selectedCountry}
                onChange={(e) => setSelectedCountry(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-gray-300 dark:border-emerald-800 bg-white dark:bg-[#0e1b14] text-gray-800 dark:text-white font-semibold focus:outline-none focus:ring-2 focus:ring-[#074d1b]"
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
                aria-label="Filter by currency"
                value={selectedCurrency}
                onChange={(e) => setSelectedCurrency(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-gray-300 dark:border-emerald-800 bg-white dark:bg-[#0e1b14] text-gray-800 dark:text-white font-semibold focus:outline-none focus:ring-2 focus:ring-[#074d1b]"
              >
                {currencyOptions.map((cur) => (
                  <option key={cur} value={cur}>
                    {cur === 'All' ? 'All Currencies' : cur}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-2">
              <select
                aria-label="Filter by supplier"
                value={selectedSupplier}
                onChange={(e) => setSelectedSupplier(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-gray-300 dark:border-emerald-800 bg-white dark:bg-[#0e1b14] text-gray-800 dark:text-white font-semibold focus:outline-none focus:ring-2 focus:ring-[#074d1b]"
              >
                {suppliers.map((sup) => (
                  <option key={sup} value={sup}>
                    {sup === 'All' ? 'All Suppliers' : sup}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-2">
              <select
                aria-label="Sort affiliate products"
                value={sortBy}
                onChange={(e) =>
                  setSortBy(e.target.value as 'newest' | 'popular' | 'price-asc' | 'price-desc')
                }
                className="w-full px-3 py-2 text-xs rounded-lg border border-gray-300 dark:border-emerald-800 bg-white dark:bg-[#0e1b14] text-gray-800 dark:text-white font-semibold focus:outline-none focus:ring-2 focus:ring-[#074d1b]"
              >
                <option value="newest">Sort: Newest</option>
                <option value="popular">Sort: Most Clicked</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
            </div>
          </div>

          {/* Interactive Category Filter Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-gray-100 dark:border-emerald-900/50">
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
                ? 'No Partner Products Published Yet'
                : 'No Matching Affiliate Products'}
            </h2>
            <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-300 max-w-md mx-auto">
              {activeItems.length === 0
                ? 'Products added via the Admin Dashboard with verified supplier links for Pakistan, USA, UK, UAE, or global markets will appear here automatically.'
                : 'Try adjusting your country, currency, category, supplier, or search keywords.'}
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
                lang={lang}
                showDescription
                sourcePage="affiliate-store"
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export const AffiliateProductsPage = AffiliateStorePage;
