import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  AlertCircle,
  ArrowRight,
  Award,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flame,
  Heart,
  HeartHandshake,
  Instagram,
  Loader2,
  MessageSquarePlus,
  Quote,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Star,
  TrendingUp,
  Wand2,
  X,
} from 'lucide-react';
import {
  ALL_PRODUCTS,
  Product,
  ProductReview,
  TOP_BRANDS,
  formatStorePrice,
} from '../data/products';
import { submitReview } from '../lib/supabaseService';
import {
  sanitizePublicReviews,
  validateReviewInput,
} from '../lib/storefrontSanitize';
import { StoreLanguage, getTranslations } from '../i18n/translations';
import {
  AmbientBotanicalBackdrop,
  AnimatedImageReveal,
  EASE_PREMIUM,
  EASE_ZOOM_OUT,
  MaskedTextReveal,
  PRODUCT_ZOOM_OUT_DURATION,
  ProductZoomOutBlock,
  ScrollRevealSection,
  StaggerGrid,
  StaggerItem,
  ZOOM_FORWARD_DURATION,
} from './MotionPrimitives';
import type { FlightSourceRect } from './FlyingProductOverlay';
import { SendAnimatedButton } from './SendAnimatedButton';

/* -------------------------------------------------------------------------- */
/*                          LIVE FLASH SALE COUNTDOWN                         */
/* -------------------------------------------------------------------------- */
const ROLLING_FLASH_STORAGE_KEY = 'karar_matab_flash_cycle_end_v1';
const DEFAULT_FLASH_DURATION_MS = 36 * 60 * 60 * 1000; // 36 hours

function resolveActiveTargetMs(endsAt?: string): number {
  const now = Date.now();
  if (endsAt) {
    const parsed = new Date(endsAt).getTime();
    if (Number.isFinite(parsed) && parsed > now + 1000) {
      return parsed;
    }
  }
  try {
    const stored = localStorage.getItem(ROLLING_FLASH_STORAGE_KEY);
    if (stored) {
      const storedMs = Number(stored);
      if (Number.isFinite(storedMs) && storedMs > now + 1000) {
        return storedMs;
      }
    }
    const nextCycle = now + DEFAULT_FLASH_DURATION_MS;
    localStorage.setItem(ROLLING_FLASH_STORAGE_KEY, String(nextCycle));
    return nextCycle;
  } catch {
    return now + DEFAULT_FLASH_DURATION_MS;
  }
}

export function FlashSaleCountdownBar({
  endsAt,
  lang,
  onShopDeals,
}: {
  endsAt?: string;
  lang: StoreLanguage;
  onShopDeals: () => void;
}) {
  const [remaining, setRemaining] = useState({ d: 1, h: 11, m: 59, s: 59 });
  const t = getTranslations(lang);
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    let targetMs = resolveActiveTargetMs(endsAt);

    const compute = () => {
      const now = Date.now();
      let diff = targetMs - now;
      if (diff <= 0) {
        // Automatically roll over into a fresh flash sale cycle if expired
        targetMs = now + DEFAULT_FLASH_DURATION_MS;
        try {
          localStorage.setItem(ROLLING_FLASH_STORAGE_KEY, String(targetMs));
        } catch {}
        diff = targetMs - now;
      }
      const d = Math.floor(diff / (1000 * 60 * 60 * 24));
      const h = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const m = Math.floor((diff / (1000 * 60)) % 60);
      const s = Math.floor((diff / 1000) % 60);
      setRemaining({ d, h, m, s });
    };

    compute();
    const id = window.setInterval(compute, 1000);
    return () => window.clearInterval(id);
  }, [endsAt]);

  const slots = [
    { val: remaining.d, lbl: 'DAYS', short: 'D', isSeconds: false },
    { val: remaining.h, lbl: 'HRS', short: 'H', isSeconds: false },
    { val: remaining.m, lbl: 'MIN', short: 'M', isSeconds: false },
    { val: remaining.s, lbl: 'SEC', short: 'S', isSeconds: true },
  ];

  return (
    <motion.section
      initial={prefersReduced ? false : { opacity: 0, scale: 0.85 }}
      whileInView={{ opacity: 1, scale: 1 }}
      viewport={{ once: true, amount: 'some' }}
      transition={{ duration: prefersReduced ? 0 : ZOOM_FORWARD_DURATION, ease: EASE_ZOOM_OUT }}
      className="relative overflow-hidden bg-gradient-to-r from-[#032e1a] via-[#074d1b] to-[#032e1a] dark:from-[#02190e] dark:via-[#06341c] dark:to-[#02190e] text-white py-4 border-y border-[#dcb555]/45 shadow-sm"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(250,204,21,0.12),transparent_65%)]"
      />
      <div className="max-w-[980px] mx-auto px-4 relative z-10 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="relative w-10 h-10 rounded-xl bg-gradient-to-br from-[#ef4444] to-[#b91c1c] text-white flex items-center justify-center shrink-0 shadow-[0_0_16px_rgba(239,68,68,0.45)] border border-red-300/30">
            <Flame className="w-5 h-5" />
            <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#facc15] opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#facc15]" />
            </span>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-black uppercase tracking-[0.14em] px-2 py-0.5 rounded bg-[#facc15]/15 text-[#facc15] border border-[#facc15]/35">
                Live Offer
              </span>
              <p className="text-xs sm:text-sm font-extrabold tracking-tight text-white">
                {t.flashCountdownTitle}
              </p>
            </div>
            <p className="text-[12.5px] text-emerald-100/85 mt-0.5 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[#facc15] shrink-0" />
              <span>{t.flashFreeDelivery}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 sm:gap-3.5 ml-auto sm:ml-0">
          <div
            aria-label="Flash sale countdown timer"
            className="flex items-center gap-1 sm:gap-1.5 tabular-nums bg-black/25 backdrop-blur-xs px-2.5 py-1.5 rounded-xl border border-white/10 shadow-inner"
          >
            {slots.map((slot, idx) => (
              <React.Fragment key={slot.short}>
                <div className="relative min-w-[44px] sm:min-w-[48px] px-2 py-1.5 rounded-lg bg-gradient-to-b from-[#0a2917] to-[#04140b] border border-[#dcb555]/30 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] text-center overflow-hidden">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-black/40"
                  />
                  <motion.span
                    key={slot.isSeconds ? `${slot.short}-${slot.val}` : slot.short}
                    initial={slot.isSeconds ? { y: -4, opacity: 0.65 } : false}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ duration: 0.22, ease: EASE_PREMIUM }}
                    className={`relative z-10 font-display font-black text-sm sm:text-base tracking-tight block leading-none ${
                      slot.isSeconds ? 'text-[#facc15]' : 'text-white'
                    }`}
                  >
                    {String(slot.val).padStart(2, '0')}
                  </motion.span>
                  <span className="relative z-10 text-[8.5px] tracking-widest text-emerald-200/80 font-bold mt-1 block leading-none">
                    {slot.lbl}
                  </span>
                </div>
                {idx < slots.length - 1 && (
                  <span
                    aria-hidden="true"
                    className="font-black text-[#facc15]/80 text-sm sm:text-base leading-none select-none pb-2"
                  >
                    :
                  </span>
                )}
              </React.Fragment>
            ))}
          </div>

          <motion.button
            type="button"
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.96 }}
            onClick={onShopDeals}
            className="btn-sheen bg-[#facc15] hover:bg-[#eab308] text-[#142611] font-extrabold text-xs px-4 py-2.5 rounded-xl whitespace-nowrap cursor-pointer shadow-[0_4px_14px_rgba(250,204,21,0.28)] border border-yellow-200/50"
          >
            Grab Deals →
          </motion.button>
        </div>
      </div>
    </motion.section>
  );
}

/* -------------------------------------------------------------------------- */
/*                    REUSABLE PRODUCT SHOWCASE SECTION                       */
/* -------------------------------------------------------------------------- */
export function ProductShowcaseSection({
  id,
  title,
  badgeText,
  products,
  currency,
  lang,
  bgClass = 'bg-white dark:bg-[#0e1b14]',
  savedProductIds = [],
  onOpenProduct,
  onAddToCart,
  onBuyNow,
  onToggleSave,
}: {
  id: string;
  title: string;
  badgeText?: string;
  products: Product[];
  currency: 'PKR' | 'USD' | 'AED';
  lang: StoreLanguage;
  bgClass?: string;
  savedProductIds?: string[];
  onOpenProduct: (p: Product) => void;
  onAddToCart: (p: Product, sourceRect?: FlightSourceRect) => void;
  onBuyNow?: (p: Product) => void;
  onToggleSave?: (p: Product, sourceRect?: FlightSourceRect) => void;
}) {
  const prefersReduced = useReducedMotion();
  const isRtl = lang === 'ur';
  if (products.length === 0) return null;

  return (
    <section
      id={id}
      className={`${bgClass} scroll-mt-20 overflow-x-clip py-12 sm:py-16 lg:py-20 border-b border-gray-100 dark:border-emerald-950/60`}
    >
      <div className="max-w-[1120px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center text-center mb-10 sm:mb-14">
          <div className="flex items-center justify-center gap-3 sm:gap-5 w-full">
            <motion.div
              aria-hidden="true"
              initial={prefersReduced ? false : { scaleX: 0, opacity: 0 }}
              whileInView={{ scaleX: 1, opacity: 1 }}
              viewport={{ once: true, amount: 'some' }}
              transition={{ duration: prefersReduced ? 0 : 0.6, ease: EASE_PREMIUM }}
              style={{ originX: 1 }}
              className="relative flex-1 min-w-[28px] max-w-[180px] h-[2px] rounded-full overflow-hidden bg-gradient-to-r from-transparent via-[#74b66c] to-[#074d1b] dark:to-[#dcb555]"
            >
              <span className="heading-line-glow heading-line-glow-left" />
            </motion.div>

            <div className="flex flex-wrap items-center justify-center gap-2.5 text-center max-w-[76%] sm:max-w-none">
              {badgeText && (
                <span className="px-3 py-1 rounded-md bg-[#074d1b] text-[#facc15] text-[11.5px] font-extrabold uppercase tracking-wider shadow-xs">
                  {badgeText}
                </span>
              )}
              <h2 className="font-display font-extrabold text-[24px] sm:text-[30px] lg:text-[34px] tracking-tight text-gray-900 dark:text-gray-100 leading-tight">
                <MaskedTextReveal>{title}</MaskedTextReveal>
              </h2>
            </div>

            <motion.div
              aria-hidden="true"
              initial={prefersReduced ? false : { scaleX: 0, opacity: 0 }}
              whileInView={{ scaleX: 1, opacity: 1 }}
              viewport={{ once: true, amount: 'some' }}
              transition={{ duration: prefersReduced ? 0 : 0.6, ease: EASE_PREMIUM }}
              style={{ originX: 0 }}
              className="relative flex-1 min-w-[28px] max-w-[180px] h-[2px] rounded-full overflow-hidden bg-gradient-to-l from-transparent via-[#74b66c] to-[#074d1b] dark:to-[#dcb555]"
            >
              <span className="heading-line-glow heading-line-glow-right" />
            </motion.div>
          </div>
        </div>

        <div className="space-y-10 sm:space-y-14 lg:space-y-16">
          {products.slice(0, 4).map((product, idx) => {
            const reverseDesktop = idx % 2 === 1;
            const discountPct =
              product.originalPrice && product.originalPrice > product.price
                ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
                : 0;
            const isOutOfStock =
              product.wcInStock === false ||
              product.wcIsPurchasable === false ||
              (typeof product.stock === 'number' && product.stock <= 0);
            const isVariable = product.productType === 'variable' && Boolean(product.wcProductId);
            const isSaved = savedProductIds.includes(product.id);
            const badgeLabel = isOutOfStock
              ? 'Out of Stock'
              : discountPct > 0
              ? `${discountPct}% OFF`
              : product.badge || '';
            const descriptionText = (product.shortDescription || product.description || '').trim();
            const benefits = Array.isArray(product.benefits) ? product.benefits.slice(0, 3) : [];
            const rowDelay = Math.min(idx * 0.08, 0.24);

            return (
              <ProductZoomOutBlock
                key={`${id}-${product.id}`}
                delay={rowDelay}
                className="w-full"
              >
                <article
                  data-product-card="true"
                  className="group relative rounded-3xl bg-white dark:bg-[#0D2112] border border-emerald-900/10 dark:border-emerald-900/60 shadow-[0_14px_40px_rgba(3,63,18,0.08)] dark:shadow-[0_16px_44px_rgba(0,0,0,0.35)] overflow-hidden p-5 sm:p-8 lg:p-10 transition-shadow duration-300 hover:shadow-[0_20px_52px_rgba(3,63,18,0.13)]"
                >
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 sm:gap-9 lg:gap-12 items-center">
                    {/* Visual Column */}
                    <div
                      className={`lg:col-span-6 ${
                        reverseDesktop ? 'lg:order-2' : 'lg:order-1'
                      }`}
                    >
                      <div className="relative rounded-2xl bg-gradient-to-br from-[#f3f8f2] via-[#eef6ec] to-[#f8faf7] dark:from-[#122a1b] dark:via-[#163120] dark:to-[#0f2216] border border-emerald-900/8 dark:border-emerald-800/50 p-6 sm:p-8 flex items-center justify-center min-h-[260px] sm:min-h-[320px] lg:min-h-[360px]">
                        {badgeLabel && (
                          <span
                            className={`absolute top-4 left-4 z-10 rounded-lg text-white text-[11px] sm:text-[12px] font-extrabold uppercase tracking-wide px-3 py-1.5 leading-none shadow-sm ${
                              isOutOfStock ? 'bg-gray-700' : 'bg-[#c93b3b]'
                            }`}
                          >
                            {badgeLabel}
                          </span>
                        )}

                        {onToggleSave && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              const imgEl =
                                e.currentTarget.closest('[data-product-card]')?.querySelector('img') ||
                                e.currentTarget;
                              const r = imgEl.getBoundingClientRect();
                              onToggleSave(product, {
                                left: r.left,
                                top: r.top,
                                width: r.width,
                                height: r.height,
                              });
                            }}
                            aria-label={isSaved ? 'Remove from wishlist' : 'Add to wishlist'}
                            className={`absolute top-4 right-4 z-10 w-10 h-10 rounded-full flex items-center justify-center cursor-pointer shadow-sm transition-colors ${
                              isSaved
                                ? 'bg-[#074d1b] text-[#facc15]'
                                : 'bg-white/95 dark:bg-[#0D2112]/90 text-gray-500 dark:text-emerald-200 hover:text-[#074d1b]'
                            }`}
                          >
                            <Heart className={`w-4.5 h-4.5 ${isSaved ? 'fill-current' : ''}`} />
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => onOpenProduct(product)}
                          aria-label={`View ${product.name}`}
                          className="w-full h-full flex items-center justify-center cursor-pointer"
                        >
                          <img
                            src={product.image}
                            alt={product.name}
                            loading="lazy"
                            className={`w-[86%] max-w-[330px] h-[220px] sm:h-[268px] lg:h-[300px] object-contain object-center mix-blend-multiply dark:mix-blend-normal transition-transform duration-500 ease-out group-hover:scale-[1.04] ${
                              isOutOfStock ? 'opacity-60 grayscale-[35%]' : ''
                            }`}
                          />
                        </button>
                      </div>
                    </div>

                    {/* Details Column */}
                    <div
                      className={`lg:col-span-6 flex flex-col justify-center ${
                        reverseDesktop ? 'lg:order-1' : 'lg:order-2'
                      } ${isRtl ? 'text-right' : 'text-left'}`}
                    >
                      <motion.div
                        initial={prefersReduced ? false : { opacity: 0, y: 14 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, amount: 'some' }}
                        transition={{
                          duration: prefersReduced ? 0 : Math.min(0.75, PRODUCT_ZOOM_OUT_DURATION * 0.75),
                          delay: prefersReduced ? 0 : rowDelay + 0.14,
                          ease: EASE_ZOOM_OUT,
                        }}
                        className="space-y-4 sm:space-y-5"
                      >
                        <div className="flex flex-wrap items-center gap-3">
                          <span className="text-[12px] font-extrabold uppercase tracking-[0.12em] text-[#074d1b] dark:text-[#4ade80]">
                            {product.category || product.brand || 'Karar Matab'}
                          </span>
                          {(product.reviewCount ?? 0) > 0 && (
                            <span className="inline-flex items-center gap-1 text-[12.5px] tabular-nums text-gray-700 dark:text-gray-200 font-semibold">
                              <Star className="w-3.5 h-3.5 fill-[#d4a017] text-[#d4a017]" />
                              <span>{(product.rating || 4.8).toFixed(1)}</span>
                              <span className="text-gray-400 dark:text-gray-400">
                                ({product.reviewCount})
                              </span>
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => onOpenProduct(product)}
                          className="text-left cursor-pointer block w-full"
                        >
                          <h3 className="font-display font-extrabold text-[23px] sm:text-[27px] lg:text-[31px] text-[#142314] dark:text-white leading-[1.18] tracking-tight hover:text-[#074d1b] dark:hover:text-[#facc15] transition-colors">
                            {product.name}
                          </h3>
                        </button>

                        {descriptionText && (
                          <p className="text-[14.5px] sm:text-[15.5px] text-gray-600 dark:text-emerald-100/80 leading-relaxed line-clamp-3 max-w-[54ch]">
                            {descriptionText}
                          </p>
                        )}

                        {benefits.length > 0 && (
                          <ul className="space-y-2 pt-0.5">
                            {benefits.map((benefit, bIdx) => (
                              <li
                                key={`${product.id}-b-${bIdx}`}
                                className="flex items-start gap-2.5 text-[13.5px] sm:text-[14px] text-gray-700 dark:text-emerald-100/90"
                              >
                                <span className="w-5 h-5 rounded-full bg-[#eef8eb] dark:bg-[#13331f] text-[#074d1b] dark:text-[#4ade80] flex items-center justify-center shrink-0 mt-0.5">
                                  <Check className="w-3 h-3 stroke-[3]" />
                                </span>
                                <span>{benefit}</span>
                              </li>
                            ))}
                          </ul>
                        )}

                        <div className="pt-2 flex flex-wrap items-baseline gap-3 tabular-nums">
                          <span className="font-display font-extrabold text-[26px] sm:text-[30px] text-[#033F12] dark:text-emerald-300 leading-none">
                            {formatStorePrice(product.price, currency)}
                          </span>
                          {product.originalPrice && product.originalPrice > product.price && (
                            <span className="text-[16px] sm:text-[17px] text-gray-400 line-through">
                              {formatStorePrice(product.originalPrice, currency)}
                            </span>
                          )}
                        </div>

                        <div className="pt-2 flex flex-wrap items-center gap-3">
                          <button
                            type="button"
                            disabled={isOutOfStock}
                            onClick={(e) => {
                              if (isOutOfStock) return;
                              if (isVariable) {
                                onOpenProduct(product);
                                return;
                              }
                              const imgEl =
                                e.currentTarget.closest('[data-product-card]')?.querySelector('img') ||
                                e.currentTarget;
                              const r = imgEl.getBoundingClientRect();
                              onAddToCart(product, {
                                left: r.left,
                                top: r.top,
                                width: r.width,
                                height: r.height,
                              });
                            }}
                            className={`btn-sheen rounded-xl text-white font-bold inline-flex items-center justify-center gap-2 px-6 py-3.5 text-[14.5px] sm:text-[15px] shadow-sm transition-colors ${
                              isOutOfStock
                                ? 'bg-gray-400 cursor-not-allowed opacity-75'
                                : 'bg-[#033F12] hover:bg-[#074d1b] cursor-pointer'
                            }`}
                          >
                            <ShoppingBag
                              className={`w-4.5 h-4.5 ${isOutOfStock ? 'text-white' : 'text-[#FCE014]'}`}
                            />
                            <span>
                              {isOutOfStock
                                ? 'Out of Stock'
                                : isVariable
                                ? 'Select Options'
                                : 'Add to Cart'}
                            </span>
                          </button>

                          <button
                            type="button"
                            disabled={isOutOfStock}
                            onClick={() => {
                              if (isOutOfStock) return;
                              if (isVariable) {
                                onOpenProduct(product);
                                return;
                              }
                              if (onBuyNow) {
                                onBuyNow(product);
                              } else {
                                onOpenProduct(product);
                              }
                            }}
                            className={`rounded-xl font-extrabold px-6 py-3.5 text-[14.5px] sm:text-[15px] transition-colors shadow-xs ${
                              isOutOfStock
                                ? 'bg-gray-200 text-gray-500 cursor-not-allowed'
                                : 'bg-[#FCE014] hover:bg-[#f0d30e] text-[#142314] cursor-pointer'
                            }`}
                          >
                            {isVariable ? 'View Product' : 'Buy Now'}
                          </button>

                          <button
                            type="button"
                            onClick={() => onOpenProduct(product)}
                            className="inline-flex items-center gap-1.5 text-[14px] font-bold text-[#074d1b] dark:text-[#facc15] hover:underline px-2 py-2 cursor-pointer"
                          >
                            <span>View Details</span>
                            <ArrowRight className="w-4 h-4" />
                          </button>
                        </div>
                      </motion.div>
                    </div>
                  </div>
                </article>
              </ProductZoomOutBlock>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/*                       AI RECOMMENDED PRODUCTS SECTION                      */
/* -------------------------------------------------------------------------- */
export function AiRecommendedSection({
  catalog,
  cartIds,
  viewedIds,
  currency,
  lang,
  onOpenProduct,
  onAddToCart,
}: {
  catalog: Product[];
  cartIds: string[];
  viewedIds: string[];
  currency: 'PKR' | 'USD' | 'AED';
  lang: StoreLanguage;
  onOpenProduct: (p: Product) => void;
  onAddToCart: (p: Product, sourceRect?: FlightSourceRect) => void;
}) {
  const t = getTranslations(lang);
  const [concernInput, setConcernInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [headline, setHeadline] = useState<string>('');
  const [recs, setRecs] = useState<{ product: Product; reason: string }[]>([]);

  const quickConcerns = [
    'Joint stiffness & back ache',
    'Daily energy, fatigue & stamina',
    'Digestion, acidity & gut relief',
    'Hair fall & natural immunity',
  ];

  const runAiRecommendation = async (goalText: string) => {
    const cleanGoal = goalText.trim();
    if (!cleanGoal) return;
    setLoading(true);
    setAiError(null);

    try {
      const compactCatalog = catalog.slice(0, 45).map((p) => ({
        id: p.id,
        name: p.name,
        category: p.category,
        price: p.price,
        benefits: (p.benefits || []).slice(0, 3),
        description: (p.shortDescription || p.description || '').slice(0, 100),
      }));
      const res = await fetch('/api/ai/recommend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          concern: cleanGoal,
          cartIds,
          viewedIds,
          language: lang,
          catalog: compactCatalog,
        }),
      });
      const contentType = res.headers.get('content-type') || '';
      const rawText = await res.text();
      let data: {
        error?: string;
        headline?: string;
        recommendations?: { productId: string; reason: string }[];
      } = {};
      if (contentType.includes('application/json') && rawText) {
        try {
          data = JSON.parse(rawText);
        } catch {
          data = {};
        }
      }
      if (!res.ok) {
        const fallbackMsg =
          res.status === 404
            ? 'AI Wellness Concierge is temporarily offline on this deployment. Please browse our categories or book a free Hakeem Consult.'
            : data.error || 'AI Wellness Concierge is temporarily unavailable. Please try again shortly.';
        setAiError(fallbackMsg);
        setRecs([]);
        return;
      }

      const map = new Map(catalog.map((p) => [p.id, p]));
      const resolved = (data.recommendations || [])
        .map((r) => {
          const prod = map.get(r.productId);
          return prod ? { product: prod, reason: r.reason } : null;
        })
        .filter((x): x is { product: Product; reason: string } => Boolean(x));

      if (resolved.length === 0) {
        setAiError(
          'No exact herbal match was found for that phrase. Try keywords like digestion, joint comfort, energy, or immunity.'
        );
        setRecs([]);
        return;
      }

      setHeadline(data.headline || 'Recommended by Karar Matab AI');
      setRecs(resolved);
    } catch {
      setAiError(
        'Could not reach AI Wellness Concierge. Check your internet connection or use Hakeem Consult for personalized guidance.'
      );
      setRecs([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollRevealSection
      id="ai-recommended"
      className="relative overflow-hidden bg-gradient-to-br from-[#eef8eb] via-[#f7fbf4] to-[#fef4d0]/70 dark:from-[#0a1911] dark:via-[#0e2217] dark:to-[#13261b] py-7 border-y border-[#c7e8bd] dark:border-emerald-900/60"
    >
      <AmbientBotanicalBackdrop variant="soft" />
      <div className="max-w-[980px] mx-auto px-4 relative z-10 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-wider text-[#074d1b] dark:text-[#facc15] bg-white dark:bg-[#054223] border border-[#c7e8bd] dark:border-emerald-800 px-2.5 py-1 rounded-full">
              <Sparkles className="w-3.5 h-3.5 text-[#dcb555]" />
              <span>AI-Powered Hikmat Matching</span>
            </span>
            <h2 className="font-display font-extrabold text-xl text-[#054223] dark:text-white mt-2">
              {t.aiRecommendedTitle}
            </h2>
            <p className="text-xs text-gray-600 dark:text-gray-300 mt-0.5 max-w-xl">
              {t.aiRecommendedSubtitle}
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              runAiRecommendation(concernInput);
            }}
            className="flex items-center gap-2 w-full md:w-auto md:min-w-[360px]"
          >
            <input
              type="text"
              value={concernInput}
              onChange={(e) => setConcernInput(e.target.value)}
              placeholder="e.g. knee pain, low stamina, acidity..."
              className="flex-1 px-3.5 py-2 text-xs rounded-lg border border-[#a8d69c] dark:border-emerald-800 bg-white dark:bg-[#13241b] text-gray-900 dark:text-white focus:outline-none focus:border-[#074d1b]"
            />
            <SendAnimatedButton
              type="submit"
              variant="emerald"
              size="sm"
              label="Match"
              sentLabel="Sent!"
              isSending={loading}
              hasError={Boolean(aiError)}
              disabled={loading || !concernInput.trim()}
              autoResetMs={1800}
              className="btn-sheen shrink-0"
            />
          </form>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold text-gray-600 dark:text-gray-400">Quick wellness goals:</span>
          {quickConcerns.map((chip) => (
            <button
              key={chip}
              type="button"
              disabled={loading}
              onClick={() => {
                setConcernInput(chip);
                runAiRecommendation(chip);
              }}
              className="text-[11px] font-semibold px-3 py-1 rounded-full bg-white dark:bg-[#13241b] border border-[#b5dcb0] dark:border-emerald-800 text-[#054223] dark:text-emerald-200 hover:bg-[#074d1b] hover:text-white transition-colors cursor-pointer"
            >
              {chip}
            </button>
          ))}
        </div>

        {aiError && (
          <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-start gap-2.5 flex-1 min-w-[200px]">
              <AlertCircle className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
              <span>{aiError}</span>
            </div>
            {concernInput.trim() && (
              <button
                type="button"
                disabled={loading}
                onClick={() => runAiRecommendation(concernInput)}
                className="px-3 py-1 rounded-lg bg-[#074d1b] text-white font-bold text-[11px] hover:bg-[#053b14] cursor-pointer shrink-0"
              >
                Retry
              </button>
            )}
          </div>
        )}
        <p className="text-[10.5px] text-gray-500 dark:text-emerald-200/65">
          Note: Traditional Unani wellness guidance only — not a medical diagnosis. Consult a qualified Hakeem or physician for chronic conditions, pregnancy, or acute symptoms.
        </p>

        {recs.length > 0 && (
          <div className="space-y-3 pt-1">
            <p className="text-xs font-bold text-[#054223] dark:text-[#facc15] flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4" />
              <span>{headline}</span>
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {recs.map(({ product, reason }) => (
                <div
                  key={`ai-rec-${product.id}`}
                  className="bg-white dark:bg-[#13241b] rounded-xl border border-[#b5dcb0] dark:border-emerald-800 p-3 flex flex-col justify-between shadow-xs"
                >
                  <button
                    type="button"
                    onClick={() => onOpenProduct(product)}
                    className="text-left cursor-pointer group"
                  >
                    <div className="h-24 bg-[#fafafa] dark:bg-[#0b1610] rounded-lg p-2 flex items-center justify-center mb-2">
                      <img
                        src={product.image}
                        alt={product.name}
                        className="max-h-20 object-contain group-hover:scale-105 transition-transform"
                      />
                    </div>
                    <h3 className="text-xs font-extrabold text-gray-900 dark:text-white group-hover:text-[#074d1b] dark:group-hover:text-[#facc15]">
                      {product.name}
                    </h3>
                    <p className="text-[11px] text-gray-600 dark:text-gray-300 mt-1 line-clamp-2 leading-relaxed">
                      {reason}
                    </p>
                  </button>
                  <div className="mt-2.5 pt-2 border-t border-gray-100 dark:border-emerald-900/60 flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-[#054223] dark:text-emerald-300 tabular-nums">
                      {formatStorePrice(product.price, currency)}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        const cardEl = e.currentTarget.closest('.bg-white, .dark\\:bg-\\[\\#13241b\\]') || e.currentTarget.parentElement?.parentElement;
                        const imgEl = cardEl?.querySelector('img') || cardEl || e.currentTarget;
                        const r = imgEl.getBoundingClientRect();
                        onAddToCart(product, { left: r.left, top: r.top, width: r.width, height: r.height });
                      }}
                      className="btn-sheen px-2.5 py-1 rounded bg-[#074d1b] text-white text-[11px] font-bold cursor-pointer"
                    >
                      Add
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </ScrollRevealSection>
  );
}

/* -------------------------------------------------------------------------- */
/*                              TOP BRANDS STRIP                              */
/* -------------------------------------------------------------------------- */
export function TopBrandsSection({
  lang,
  onSelectBrand,
}: {
  lang: StoreLanguage;
  onSelectBrand: (brandName: string) => void;
}) {
  const t = getTranslations(lang);
  return (
    <ScrollRevealSection className="bg-white dark:bg-[#0e1b14] py-6 border-b border-gray-100 dark:border-emerald-950/60">
      <div className="max-w-[980px] mx-auto px-4">
        <h2 className="section-heading-lines font-display font-bold text-[19.5px] text-gray-900 dark:text-gray-100 text-center mb-4">
          <MaskedTextReveal>{t.topBrandsTitle}</MaskedTextReveal>
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {TOP_BRANDS.map((brand) => (
            <button
              key={brand.id}
              type="button"
              onClick={() => onSelectBrand(brand.name)}
              className="herbal-card-hover text-left p-3.5 rounded-xl border border-gray-200 dark:border-emerald-900/70 bg-[#fafafa] dark:bg-[#13241b] hover:border-[#074d1b] cursor-pointer"
            >
              <div className="flex items-center gap-2 mb-1.5">
                <Award className="w-4 h-4 text-[#dcb555] shrink-0" />
                <span className="text-xs font-extrabold text-[#054223] dark:text-emerald-200 truncate">
                  {brand.name}
                </span>
              </div>
              <p className="text-[11px] text-gray-600 dark:text-gray-400 leading-snug line-clamp-2">
                {brand.specialty}
              </p>
              <p className="text-[10px] font-semibold text-[#197254] dark:text-emerald-400 mt-1.5">
                {brand.origin} →
              </p>
            </button>
          ))}
        </div>
      </div>
    </ScrollRevealSection>
  );
}

/* -------------------------------------------------------------------------- */
/*                           VERIFIED CUSTOMER REVIEWS                        */
/* -------------------------------------------------------------------------- */
export function CustomerReviewsSection({
  reviews,
  catalog,
  lang,
  onOpenProduct,
  onReviewAdded,
  onNotify,
}: {
  reviews: ProductReview[];
  catalog: Product[];
  lang: StoreLanguage;
  onOpenProduct: (p: Product) => void;
  onReviewAdded?: () => Promise<void> | void;
  onNotify?: (msg: string) => void;
}) {
  const t = getTranslations(lang);
  const [showForm, setShowForm] = useState(false);
  const [selectedProdId, setSelectedProdId] = useState(catalog[0]?.id || 'best-1');
  const [authorName, setAuthorName] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [itemsPerView, setItemsPerView] = useState(3);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);
  const [autoTick, setAutoTick] = useState(0);

  useEffect(() => {
    const updatePerView = () => {
      if (typeof window === 'undefined') return;
      if (window.innerWidth < 640) {
        setItemsPerView(1);
      } else if (window.innerWidth < 1024) {
        setItemsPerView(2);
      } else {
        setItemsPerView(3);
      }
    };
    updatePerView();
    window.addEventListener('resize', updatePerView);
    return () => window.removeEventListener('resize', updatePerView);
  }, []);

  const safeReviews = React.useMemo(() => sanitizePublicReviews(reviews), [reviews]);

  useEffect(() => {
    if (catalog.length > 0 && !catalog.some((p) => p.id === selectedProdId)) {
      setSelectedProdId(catalog[0].id);
    }
  }, [catalog, selectedProdId]);

  const maxIndex = Math.max(0, safeReviews.length - itemsPerView);

  useEffect(() => {
    setCurrentIndex((prev) => Math.min(prev, maxIndex));
  }, [maxIndex]);

  useEffect(() => {
    if (showForm || maxIndex <= 0) return;
    const timer = window.setInterval(() => {
      setCurrentIndex((prev) => (prev >= maxIndex ? 0 : prev + 1));
    }, 5000);
    return () => window.clearInterval(timer);
  }, [showForm, maxIndex, autoTick]);

  const handlePrev = () => {
    if (maxIndex <= 0) return;
    setCurrentIndex((prev) => (prev <= 0 ? maxIndex : prev - 1));
    setAutoTick((n) => n + 1);
  };

  const handleNext = () => {
    if (maxIndex <= 0) return;
    setCurrentIndex((prev) => (prev >= maxIndex ? 0 : prev + 1));
    setAutoTick((n) => n + 1);
  };

  const handleGoTo = (idx: number) => {
    setCurrentIndex(Math.max(0, Math.min(idx, maxIndex)));
    setAutoTick((n) => n + 1);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStartX(e.touches[0]?.clientX ?? null);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX;
    const diff = touchStartX - endX;
    setTouchStartX(null);
    if (Math.abs(diff) > 40) {
      if (diff > 0) handleNext();
      else handlePrev();
    }
  };

  const handleHomepageReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationError = validateReviewInput(authorName, comment);
    if (validationError) {
      setFormError(validationError);
      return;
    }
    setSubmitting(true);
    setFormError(null);
    try {
      const res = await submitReview({
        productId: selectedProdId || catalog[0]?.id || 'best-1',
        authorName: authorName.trim(),
        rating,
        comment: comment.trim(),
      });
      if (!res.ok) {
        const errText = res.error || 'Could not save review.';
        setFormError(errText);
        onNotify?.(`Review error: ${errText}`);
        return;
      }
      await new Promise((resolve) => window.setTimeout(resolve, 820));
      setAuthorName('');
      setComment('');
      setRating(5);
      setShowForm(false);
      setCurrentIndex(0);
      await onReviewAdded?.();
      onNotify?.('Thank you! Your review is now live.');
    } finally {
      setSubmitting(false);
    }
  };

  const totalDots = maxIndex + 1;

  return (
    <ScrollRevealSection id="customer-reviews" className="bg-[#f4f6f5] dark:bg-[#0b1610] py-6">
      <div className="max-w-[980px] mx-auto px-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h2 className="section-heading-lines font-display font-bold text-[19.5px] text-gray-900 dark:text-gray-100">
            <MaskedTextReveal>{t.customerReviewsTitle}</MaskedTextReveal>
          </h2>
          <div className="flex items-center gap-2">
            {maxIndex > 0 && (
              <div className="flex items-center gap-1.5 mr-1">
                <button
                  type="button"
                  onClick={handlePrev}
                  aria-label="Previous review"
                  className="w-8 h-8 rounded-full border border-gray-200 dark:border-emerald-800 bg-white dark:bg-[#13241b] text-[#074d1b] dark:text-[#facc15] flex items-center justify-center shadow-2xs cursor-pointer transition-colors hover:bg-[#074d1b] hover:text-white dark:hover:bg-[#074d1b]"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  aria-label="Next review"
                  className="w-8 h-8 rounded-full border border-gray-200 dark:border-emerald-800 bg-white dark:bg-[#13241b] text-[#074d1b] dark:text-[#facc15] flex items-center justify-center shadow-2xs cursor-pointer transition-colors hover:bg-[#074d1b] hover:text-white dark:hover:bg-[#074d1b]"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
            <button
              type="button"
              onClick={() => {
                setShowForm((v) => !v);
                setFormError(null);
              }}
              className="btn-sheen inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#074d1b] hover:bg-[#053b14] text-white text-xs font-bold cursor-pointer"
            >
              {showForm ? <X className="w-3.5 h-3.5" /> : <MessageSquarePlus className="w-3.5 h-3.5" />}
              <span>{showForm ? 'Close Form' : 'Write a Review'}</span>
            </button>
          </div>
        </div>

        {showForm && (
          <form
            onSubmit={handleHomepageReviewSubmit}
            className="mb-5 p-4 rounded-xl bg-white dark:bg-[#13241b] border border-[#b5dcb0] dark:border-emerald-800 shadow-xs space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-gray-700 dark:text-gray-200 mb-1">
                  Product
                </label>
                <select
                  value={selectedProdId}
                  onChange={(e) => setSelectedProdId(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-gray-300 dark:border-emerald-800 bg-white dark:bg-[#0b1610] text-gray-900 dark:text-white"
                >
                  {(catalog.length > 0 ? catalog : ALL_PRODUCTS).map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-gray-700 dark:text-gray-200 mb-1">
                  Your Name &amp; City *
                </label>
                <input
                  required
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  placeholder="e.g. Tariq Mahmood (Lahore)"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-gray-300 dark:border-emerald-800 bg-white dark:bg-[#0b1610] text-gray-900 dark:text-white"
                />
                <p className="text-[10px] text-gray-500 dark:text-emerald-300/70 mt-0.5">
                  Shown publicly — do not enter your email address.
                </p>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-gray-700 dark:text-gray-200 mb-1">
                  Rating
                </label>
                <div className="flex items-center gap-1 h-[34px] px-2 rounded-lg border border-gray-200 dark:border-emerald-800 bg-[#f9fbf9] dark:bg-[#0b1610]">
                  {[1, 2, 3, 4, 5].map((starVal) => (
                    <button
                      key={starVal}
                      type="button"
                      onClick={() => setRating(starVal)}
                      className="p-0.5 cursor-pointer"
                      aria-label={`Rate ${starVal} stars`}
                    >
                      <Star
                        className={`w-4 h-4 ${
                          starVal <= rating ? 'fill-[#f59e0b] text-[#f59e0b]' : 'text-gray-300'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="ml-1.5 text-[11px] font-bold text-gray-600 dark:text-gray-300">
                    {rating}/5
                  </span>
                </div>
              </div>
            </div>

            <textarea
              required
              rows={2}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Share your experience with Karar Matab herbal remedies..."
              className="w-full px-3 py-2 text-xs rounded-lg border border-gray-300 dark:border-emerald-800 bg-white dark:bg-[#0b1610] text-gray-900 dark:text-white"
            />

            {formError && (
              <p className="text-xs font-semibold text-red-600 dark:text-red-400">{formError}</p>
            )}

            <div className="flex justify-end">
              <SendAnimatedButton
                type="submit"
                variant="emerald"
                size="sm"
                label="Submit Verified Review"
                sentLabel="Sent!"
                isSending={submitting}
                hasError={Boolean(formError)}
                disabled={submitting}
                className="btn-sheen"
              />
            </div>
          </form>
        )}

        {safeReviews.length === 0 ? (
          <div className="bg-white dark:bg-[#13241b] rounded-xl border border-gray-200 dark:border-emerald-900/70 p-6 text-center text-xs text-gray-600 dark:text-gray-300">
            No customer reviews yet. Click &ldquo;Write a Review&rdquo; above to share your feedback.
          </div>
        ) : (
          <div className="space-y-3.5">
            <div
              className="overflow-hidden -mx-1.5"
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
            >
              <div
                className="flex transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{ transform: `translateX(-${(currentIndex * 100) / itemsPerView}%)` }}
              >
                {safeReviews.map((rev, cardIdx) => {
                  const product = catalog.find((p) => p.id === rev.productId) || ALL_PRODUCTS[0];
                  const iconTypeIdx = cardIdx % 4;
                  const cardIcon =
                    iconTypeIdx === 0 ? (
                      <ShieldCheck className="w-4 h-4" />
                    ) : iconTypeIdx === 1 ? (
                      <Quote className="w-4 h-4" />
                    ) : iconTypeIdx === 2 ? (
                      <Award className="w-4 h-4" />
                    ) : (
                      <Sparkles className="w-4 h-4" />
                    );

                  return (
                    <div
                      key={rev.id}
                      className="shrink-0 px-1.5"
                      style={{ width: `${100 / itemsPerView}%` }}
                    >
                      <article className="h-full min-h-[214px] rounded-2xl bg-white dark:bg-[#13241b] text-gray-900 dark:text-gray-100 border border-gray-200 dark:border-emerald-900/70 shadow-2xs p-4 flex flex-col justify-between gap-3">
                        {/* Top Row: Icon Badge + Stars & Verified Badge */}
                        <div className="flex items-center justify-between gap-2">
                          <div className="w-8 h-8 rounded-lg bg-[#eef7ee] dark:bg-[#0d3b22] border border-[#c7e8bd] dark:border-emerald-600/35 text-[#074d1b] dark:text-[#4ade80] flex items-center justify-center shrink-0">
                            {cardIcon}
                          </div>
                          <div className="flex items-center gap-1.5 min-w-0">
                            <div className="flex items-center gap-0.5 text-[#f59e0b] shrink-0">
                              {[...Array(rev.rating)].map((_, idx) => (
                                <Star key={idx} className="w-3.5 h-3.5 fill-current" />
                              ))}
                            </div>
                            {rev.verified !== false && (
                              <span className="px-2 py-0.5 rounded-full bg-[#eef7ee] dark:bg-[#0d3b22] border border-[#b5dcb0] dark:border-[#4ade80]/40 text-[#074d1b] dark:text-[#86efac] text-[9.5px] font-bold whitespace-nowrap">
                                Verified
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Middle Review Content */}
                        <div className="space-y-1.5 my-auto min-w-0">
                          <h3 className="font-display font-extrabold text-[14px] text-gray-900 dark:text-white truncate">
                            {rev.authorName}
                          </h3>
                          <p className="text-xs text-gray-600 dark:text-gray-200/90 leading-relaxed line-clamp-3">
                            &ldquo;{rev.comment}&rdquo;
                          </p>
                          {product && (
                            <p className="text-[11px] font-semibold text-[#197254] dark:text-[#4ade80] truncate">
                              Product: {product.name}
                            </p>
                          )}
                        </div>

                        {/* Bottom Action */}
                        {product && (
                          <div className="pt-1">
                            <button
                              type="button"
                              onClick={() => onOpenProduct(product)}
                              className="px-3 py-1.5 rounded-lg bg-[#074d1b] hover:bg-[#053b14] text-white text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                            >
                              <span>View Product</span>
                              <ArrowRight className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                      </article>
                    </div>
                  );
                })}
              </div>
            </div>

            {totalDots > 1 && (
              <div className="flex items-center justify-center gap-1.5 pt-0.5">
                {Array.from({ length: totalDots }, (_, idx) => {
                  const isActive = idx === currentIndex;
                  return (
                    <button
                      key={`rev-dot-${idx}`}
                      type="button"
                      onClick={() => handleGoTo(idx)}
                      aria-label={`Go to review slide ${idx + 1}`}
                      className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                        isActive
                          ? 'w-6 bg-[#074d1b] dark:bg-[#facc15]'
                          : 'w-2 bg-gray-300 dark:bg-emerald-900 hover:bg-[#74b66c]'
                      }`}
                    />
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </ScrollRevealSection>
  );
}

/* -------------------------------------------------------------------------- */
/*                     INSTAGRAM / COMMUNITY GALLERY SECTION                  */
/* -------------------------------------------------------------------------- */
export function SocialShowcaseSection({
  lang,
  onOpenProduct,
  catalog,
}: {
  lang: StoreLanguage;
  catalog: Product[];
  onOpenProduct: (p: Product) => void;
}) {
  const t = getTranslations(lang);
  const tiles = [
    {
      img: '/src/assets/images/hero_herbs_clean_1798270209169.jpg',
      label: 'Pure Unani Mortar & Botanicals',
      productId: 'super-2',
    },
    {
      img: '/src/assets/images/hero_slide_unani_oils_1795867640787.jpg',
      label: 'Cold-Pressed Argan & Herbal Oils',
      productId: 'flash-4',
    },
    {
      img: '/src/assets/images/hero_slide_immunity_jars_1795867639411.jpg',
      label: 'Seasonal Immunity Jars',
      productId: 'bundle-1',
    },
    {
      img: '/src/assets/images/cat_pure_raw_herbs_1795874986147.jpg',
      label: 'Sun-Dried Amla & Moringa Harvest',
      productId: 'buy-1',
    },
  ];

  return (
    <ScrollRevealSection className="bg-white dark:bg-[#0e1b14] py-6">
      <div className="max-w-[980px] mx-auto px-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h2 className="font-display font-bold text-[19.5px] text-gray-900 dark:text-gray-100 flex items-center gap-2">
            <Instagram className="w-4 h-4 text-[#074d1b] dark:text-[#facc15]" />
            <span>{t.socialShowcaseTitle}</span>
          </h2>
          <span className="text-xs font-semibold text-[#197254] dark:text-emerald-300 flex items-center gap-1">
            <HeartHandshake className="w-4 h-4" />
            @KararMatabOfficial
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {tiles.map((tile) => {
            const target = catalog.find((p) => p.id === tile.productId) || catalog[0];
            return (
              <button
                key={tile.label}
                type="button"
                onClick={() => target && onOpenProduct(target)}
                className="group relative rounded-xl overflow-hidden border border-gray-200 dark:border-emerald-900/70 aspect-[4/3] bg-[#054223] text-left cursor-pointer"
              >
                <img
                  src={tile.img}
                  alt={tile.label}
                  className="w-full h-full object-cover group-hover:scale-108 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent flex items-end p-3">
                  <span className="text-[11px] font-bold text-white leading-snug">
                    {tile.label}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </ScrollRevealSection>
  );
}

