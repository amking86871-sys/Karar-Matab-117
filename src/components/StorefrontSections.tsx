import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  ArrowRight,
  Award,
  Clock,
  Flame,
  HeartHandshake,
  Instagram,
  Loader2,
  MessageSquarePlus,
  Quote,
  ShieldCheck,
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
import { StoreLanguage, getTranslations } from '../i18n/translations';
import {
  AmbientBotanicalBackdrop,
  AnimatedImageReveal,
  EASE_PREMIUM,
  MaskedTextReveal,
  ScrollRevealSection,
  StaggerGrid,
  StaggerItem,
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
    <section className="relative overflow-hidden bg-gradient-to-r from-[#032e1a] via-[#074d1b] to-[#032e1a] dark:from-[#02190e] dark:via-[#06341c] dark:to-[#02190e] text-white py-4 border-y border-[#dcb555]/45 shadow-sm">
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
              <span className="text-[10px] font-black uppercase tracking-[0.14em] px-2 py-0.5 rounded bg-[#facc15]/15 text-[#facc15] border border-[#facc15]/35">
                Live Offer
              </span>
              <p className="text-xs sm:text-sm font-extrabold tracking-tight text-white">
                {t.flashCountdownTitle}
              </p>
            </div>
            <p className="text-[11px] text-emerald-100/85 mt-0.5 flex items-center gap-1.5">
              <Clock className="w-3 h-3 text-[#facc15] shrink-0" />
              <span>Limited-batch herbal savings — Free COD over Rs. 2,000</span>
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
    </section>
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
  onOpenProduct,
  onAddToCart,
}: {
  id: string;
  title: string;
  badgeText?: string;
  products: Product[];
  currency: 'PKR' | 'USD' | 'AED';
  lang: StoreLanguage;
  bgClass?: string;
  onOpenProduct: (p: Product) => void;
  onAddToCart: (p: Product, sourceRect?: FlightSourceRect) => void;
}) {
  const t = getTranslations(lang);
  if (products.length === 0) return null;

  return (
    <ScrollRevealSection id={id} className={`${bgClass} scroll-mt-20 py-6 border-b border-gray-100 dark:border-emerald-950/60`}>
      <div className="max-w-[980px] mx-auto px-4">
        <div className="flex items-center justify-center gap-3 sm:gap-4 mb-5">
          <motion.div
            aria-hidden="true"
            initial={{ scaleX: 0, opacity: 0 }}
            whileInView={{ scaleX: 1, opacity: 1 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.55, ease: EASE_PREMIUM }}
            style={{ originX: 1 }}
            className="relative flex-1 min-w-[28px] max-w-[160px] h-[2px] rounded-full overflow-hidden bg-gradient-to-r from-transparent via-[#74b66c] to-[#074d1b] dark:to-[#dcb555]"
          >
            <span className="heading-line-glow heading-line-glow-left" />
          </motion.div>

          <div className="flex flex-wrap items-center justify-center gap-2 text-center max-w-[72%] sm:max-w-none">
            {badgeText && (
              <span className="px-2.5 py-0.5 rounded-md bg-[#074d1b] text-[#facc15] text-[10px] font-extrabold uppercase tracking-wide shadow-xs">
                {badgeText}
              </span>
            )}
            <h2 className="font-display font-extrabold text-[17px] sm:text-[19px] text-gray-900 dark:text-gray-100">
              <MaskedTextReveal>{title}</MaskedTextReveal>
            </h2>
          </div>

          <motion.div
            aria-hidden="true"
            initial={{ scaleX: 0, opacity: 0 }}
            whileInView={{ scaleX: 1, opacity: 1 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.55, ease: EASE_PREMIUM }}
            style={{ originX: 0 }}
            className="relative flex-1 min-w-[28px] max-w-[160px] h-[2px] rounded-full overflow-hidden bg-gradient-to-l from-transparent via-[#74b66c] to-[#074d1b] dark:to-[#dcb555]"
          >
            <span className="heading-line-glow heading-line-glow-right" />
          </motion.div>
        </div>

        <StaggerGrid className="grid grid-cols-2 sm:grid-cols-4 gap-3.5" stagger={0.05}>
          {products.slice(0, 4).map((product) => {
            const discountPct =
              product.originalPrice && product.originalPrice > product.price
                ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
                : 0;
            return (
              <StaggerItem key={`${id}-${product.id}`}>
                <div className="herbal-card-hover relative bg-white dark:bg-[#13241b] rounded-xl border border-gray-200 dark:border-emerald-900/70 hover:border-[#074d1b] p-3 pt-7 flex flex-col justify-between shadow-2xs h-full">
                  {(product.badge || discountPct > 0) && (
                    <span className="absolute top-2 left-2 bg-[#e61610] text-white text-[9px] font-bold px-2 py-0.5 rounded-full leading-none z-10">
                      {discountPct > 0 ? `-${discountPct}%` : product.badge}
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() => onOpenProduct(product)}
                    className="text-left cursor-pointer group"
                  >
                    <div className="h-28 rounded-lg bg-[#fafafa] dark:bg-[#0c1811] border border-gray-100 dark:border-emerald-950 p-2 flex items-center justify-center mb-2.5 overflow-hidden">
                      <AnimatedImageReveal
                        src={product.image}
                        alt={product.name}
                        className="max-h-24 object-contain group-hover:scale-108 transition-transform duration-300"
                      />
                    </div>
                    <p className="text-[10.5px] font-semibold text-[#197254] dark:text-emerald-400 truncate">
                      {product.brand || product.category}
                    </p>
                    <h3 className="text-xs sm:text-[13px] font-bold text-gray-900 dark:text-gray-100 leading-snug mt-0.5 line-clamp-1 group-hover:text-[#074d1b] dark:group-hover:text-[#facc15] transition-colors">
                      {product.name}
                    </h3>
                    <div className="flex items-center gap-1 mt-1 text-[10.5px] text-gray-500 dark:text-gray-400">
                      <Star className="w-3 h-3 fill-[#f59e0b] text-[#f59e0b]" />
                      <span className="font-semibold text-gray-800 dark:text-gray-200 tabular-nums">
                        {(product.rating || 4.8).toFixed(1)}
                      </span>
                      {typeof product.stock === 'number' && product.stock <= (product.lowStockThreshold ?? 5) && (
                        <span className="ml-auto text-[10px] font-bold text-amber-600 dark:text-amber-400">
                          Low Stock ({product.stock})
                        </span>
                      )}
                    </div>
                  </button>

                  <div className="mt-2.5 pt-2 border-t border-gray-100 dark:border-emerald-900/60">
                    <div className="flex items-baseline gap-1.5 mb-2 tabular-nums">
                      <span className="text-sm font-extrabold text-[#054223] dark:text-emerald-300">
                        {formatStorePrice(product.price, currency)}
                      </span>
                      {product.originalPrice && (
                        <span className="text-[11px] text-gray-400 line-through">
                          {formatStorePrice(product.originalPrice, currency)}
                        </span>
                      )}
                    </div>
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.96 }}
                      type="button"
                      onClick={(e) => {
                        const cardEl = e.currentTarget.closest('.herbal-card-hover');
                        const imgBox = cardEl?.querySelector('img') || cardEl || e.currentTarget;
                        const r = imgBox.getBoundingClientRect();
                        onAddToCart(product, { left: r.left, top: r.top, width: r.width, height: r.height });
                      }}
                      className="btn-sheen w-full bg-[#074d1b] hover:bg-[#053b14] text-white text-[11px] font-bold py-1.5 rounded-md flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <ShoppingCart className="w-3.5 h-3.5" />
                      <span>{t.addToCart}</span>
                    </motion.button>
                  </div>
                </div>
              </StaggerItem>
            );
          })}
        </StaggerGrid>
      </div>
    </ScrollRevealSection>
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
      const res = await fetch('/api/ai/recommend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          concern: cleanGoal,
          cartIds,
          viewedIds,
          language: lang,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        headline?: string;
        recommendations?: { productId: string; reason: string }[];
      };
      if (!res.ok) {
        setAiError(data.error || 'AI service unavailable.');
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

      setHeadline(data.headline || 'Recommended by Karar Matab AI');
      setRecs(resolved);
    } catch {
      setAiError('Could not connect to AI recommendation endpoint.');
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
          <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <span>{aiError}</span>
          </div>
        )}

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
        <h2 className="section-heading-lines font-display font-bold text-[17px] text-gray-900 dark:text-gray-100 text-center mb-4">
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
  const [showAll, setShowAll] = useState(false);
  const [selectedProdId, setSelectedProdId] = useState(catalog[0]?.id || 'best-1');
  const [authorName, setAuthorName] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [activeReviewId, setActiveReviewId] = useState<string>(() => reviews[0]?.id || '');

  useEffect(() => {
    if (catalog.length > 0 && !catalog.some((p) => p.id === selectedProdId)) {
      setSelectedProdId(catalog[0].id);
    }
  }, [catalog, selectedProdId]);

  useEffect(() => {
    if (reviews.length > 0 && !reviews.some((r) => r.id === activeReviewId)) {
      setActiveReviewId(reviews[0].id);
    }
  }, [reviews, activeReviewId]);

  const handleHomepageReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authorName.trim() || comment.trim().length < 4) {
      setFormError('Please enter your name and at least a short review.');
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
      await onReviewAdded?.();
      onNotify?.('Thank you! Your review is now live.');
    } finally {
      setSubmitting(false);
    }
  };

  const visibleReviews = showAll ? reviews.slice(0, 8) : reviews.slice(0, 4);

  return (
    <ScrollRevealSection id="customer-reviews" className="bg-[#f4f6f5] dark:bg-[#0b1610] py-6">
      <div className="max-w-[980px] mx-auto px-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h2 className="section-heading-lines font-display font-bold text-[17px] text-gray-900 dark:text-gray-100">
            <MaskedTextReveal>{t.customerReviewsTitle}</MaskedTextReveal>
          </h2>
          <div className="flex items-center gap-2">
            {reviews.length > 4 && (
              <button
                type="button"
                onClick={() => setShowAll((v) => !v)}
                className="text-xs font-bold text-[#074d1b] dark:text-[#facc15] hover:underline cursor-pointer"
              >
                {showAll ? 'Show Less' : `View All (${reviews.length})`}
              </button>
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
                  placeholder="e.g. Tariq Mahmood — Lahore"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-gray-300 dark:border-emerald-800 bg-white dark:bg-[#0b1610] text-gray-900 dark:text-white"
                />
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

        {visibleReviews.length === 0 ? (
          <div className="bg-white dark:bg-[#13241b] rounded-xl border border-gray-200 dark:border-emerald-900/70 p-6 text-center text-xs text-gray-600 dark:text-gray-300">
            No customer reviews yet. Click &ldquo;Write a Review&rdquo; above to share your feedback.
          </div>
        ) : (
          <div className="space-y-4">
            {Array.from({ length: Math.ceil(visibleReviews.length / 4) }, (_, rowIdx) =>
              visibleReviews.slice(rowIdx * 4, rowIdx * 4 + 4)
            ).map((rowReviews, rowIdx) => {
              const rowHasActive = rowReviews.some((r) => r.id === activeReviewId);
              const resolvedActiveId = rowHasActive ? activeReviewId : rowReviews[0]?.id;

              return (
                <div
                  key={`review-deck-row-${rowIdx}`}
                  className="flex flex-col md:flex-row items-stretch gap-3.5"
                >
                  {rowReviews.map((rev, cardIdx) => {
                    const product = catalog.find((p) => p.id === rev.productId) || ALL_PRODUCTS[0];
                    const isExpanded = rev.id === resolvedActiveId;
                    const iconTypeIdx = (rowIdx * 4 + cardIdx) % 4;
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
                        role="button"
                        tabIndex={0}
                        aria-expanded={isExpanded}
                        onMouseEnter={() => setActiveReviewId(rev.id)}
                        onFocus={() => setActiveReviewId(rev.id)}
                        onClick={() => setActiveReviewId(rev.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setActiveReviewId(rev.id);
                          }
                        }}
                        className={`rounded-2xl overflow-hidden cursor-pointer transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] flex flex-col justify-between p-4 sm:p-5 outline-none focus-visible:ring-2 focus-visible:ring-[#074d1b] ${
                          isExpanded
                            ? 'md:flex-[2.45] md:min-w-0 min-h-[218px] bg-gradient-to-br from-[#072a18] via-[#04140c] to-[#020504] text-white border border-emerald-800/75 shadow-[0_18px_44px_rgba(3,30,17,0.38)]'
                            : 'md:flex-[1] md:min-w-0 min-h-[128px] md:min-h-[218px] bg-white dark:bg-[#13241b] text-gray-900 dark:text-gray-100 border border-gray-200 dark:border-emerald-900/70 hover:border-[#074d1b]/45 shadow-2xs'
                        }`}
                      >
                        {isExpanded ? (
                          <motion.div
                            key={`expanded-${rev.id}`}
                            initial={{ opacity: 0.72, y: 4 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.28, ease: EASE_PREMIUM }}
                            className="flex flex-col justify-between h-full gap-3"
                          >
                            {/* Top Row: Icon Badge Left + Stars & Verified Buyer Badge Right */}
                            <div className="flex items-center justify-between gap-2">
                              <div className="w-9 h-9 rounded-lg bg-[#0d3b22] border border-emerald-500/35 text-[#4ade80] flex items-center justify-center shrink-0">
                                {cardIcon}
                              </div>
                              <div className="flex items-center gap-2">
                                <div className="flex items-center gap-0.5 text-[#f59e0b]">
                                  {[...Array(rev.rating)].map((_, idx) => (
                                    <Star key={idx} className="w-3.5 h-3.5 fill-current" />
                                  ))}
                                </div>
                                {rev.verified !== false && (
                                  <span className="px-2.5 py-0.5 rounded-full bg-[#0d3b22] border border-[#4ade80]/45 text-[#86efac] text-[10px] font-bold whitespace-nowrap">
                                    Verified Buyer
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Center Review Content */}
                            <div className="space-y-1.5 my-auto">
                              <h3 className="font-display font-extrabold text-[15px] sm:text-base text-white truncate">
                                {rev.authorName}
                              </h3>
                              <p className="text-xs text-gray-200/95 leading-relaxed line-clamp-3">
                                &ldquo;{rev.comment}&rdquo;
                              </p>
                              {product && (
                                <p className="text-[11px] font-bold text-[#4ade80] truncate">
                                  Product: {product.name}
                                </p>
                              )}
                            </div>

                            {/* Bottom View Product Action */}
                            {product && (
                              <div>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onOpenProduct(product);
                                  }}
                                  className="px-4 py-2 rounded-lg bg-white hover:bg-[#facc15] text-[#052e16] text-xs font-extrabold inline-flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                                >
                                  <span>View Product</span>
                                  <ArrowRight className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </motion.div>
                        ) : (
                          <div className="flex flex-col justify-between h-full gap-4">
                            <div className="w-9 h-9 rounded-lg border border-gray-200 dark:border-emerald-800 bg-[#f8faf8] dark:bg-[#0e1b14] text-[#074d1b] dark:text-[#4ade80] flex items-center justify-center shrink-0">
                              {cardIcon}
                            </div>

                            <div className="space-y-1 mt-auto min-w-0">
                              <div className="flex items-center gap-0.5 text-[#f59e0b]">
                                {[...Array(rev.rating)].map((_, idx) => (
                                  <Star key={idx} className="w-3.5 h-3.5 fill-current" />
                                ))}
                              </div>
                              <h3 className="font-display font-bold text-[13px] text-gray-900 dark:text-white truncate">
                                {rev.authorName}
                              </h3>
                              {product && (
                                <p className="text-[11px] text-gray-500 dark:text-emerald-200/75 truncate">
                                  {product.name}
                                </p>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })}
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
      img: '/images/hero-herbs.png',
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
          <h2 className="font-display font-bold text-[17px] text-gray-900 dark:text-gray-100 flex items-center gap-2">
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

