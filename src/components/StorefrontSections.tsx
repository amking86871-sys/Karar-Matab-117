import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  Award,
  Clock,
  Flame,
  HeartHandshake,
  Instagram,
  Loader2,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Star,
  TrendingUp,
  Wand2,
} from 'lucide-react';
import {
  ALL_PRODUCTS,
  Product,
  ProductReview,
  TOP_BRANDS,
  formatStorePrice,
} from '../data/products';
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

/* -------------------------------------------------------------------------- */
/*                          LIVE FLASH SALE COUNTDOWN                         */
/* -------------------------------------------------------------------------- */
export function FlashSaleCountdownBar({
  endsAt,
  lang,
  onShopDeals,
}: {
  endsAt: string;
  lang: StoreLanguage;
  onShopDeals: () => void;
}) {
  const [remaining, setRemaining] = useState({ d: 1, h: 12, m: 30, s: 0 });
  const t = getTranslations(lang);

  useEffect(() => {
    const compute = () => {
      const target = new Date(endsAt).getTime();
      const diff = Math.max(0, (Number.isFinite(target) ? target : Date.now() + 86400000) - Date.now());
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

  return (
    <section className="bg-gradient-to-r from-[#043c22] via-[#074d1b] to-[#043c22] dark:from-[#031f12] dark:via-[#06341c] dark:to-[#031f12] text-white py-3.5 border-y border-[#dcb555]/40">
      <div className="max-w-[980px] mx-auto px-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-[#e61610] text-white flex items-center justify-center shrink-0 shadow-sm">
            <Flame className="w-4 h-4" />
          </div>
          <div>
            <p className="text-xs sm:text-sm font-extrabold tracking-tight text-[#facc15]">
              {t.flashCountdownTitle}
            </p>
            <p className="text-[11px] text-green-100/90">
              Limited-batch herbal savings — Free COD over Rs. 2,000
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <div className="flex items-center gap-1.5 tabular-nums">
            {[
              { val: remaining.d, lbl: 'D' },
              { val: remaining.h, lbl: 'H' },
              { val: remaining.m, lbl: 'M' },
              { val: remaining.s, lbl: 'S' },
            ].map((slot) => (
              <div
                key={slot.lbl}
                className="min-w-[38px] px-2 py-1 rounded-md bg-black/35 border border-white/15 text-center"
              >
                <span className="font-extrabold text-xs sm:text-sm text-white block leading-none">
                  {String(slot.val).padStart(2, '0')}
                </span>
                <span className="text-[9px] text-[#facc15] font-bold">{slot.lbl}</span>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={onShopDeals}
            className="btn-sheen bg-[#facc15] hover:bg-[#eab308] text-[#142611] font-extrabold text-[11.5px] px-3.5 py-2 rounded-md whitespace-nowrap cursor-pointer"
          >
            Grab Deals →
          </button>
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
  onAddToCart: (p: Product) => void;
}) {
  const t = getTranslations(lang);
  if (products.length === 0) return null;

  return (
    <ScrollRevealSection id={id} className={`${bgClass} py-6 border-b border-gray-100 dark:border-emerald-950/60`}>
      <div className="max-w-[980px] mx-auto px-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2.5">
            {badgeText && (
              <span className="px-2.5 py-0.5 rounded-md bg-[#074d1b] text-[#facc15] text-[10px] font-extrabold uppercase tracking-wide">
                {badgeText}
              </span>
            )}
            <h2 className="font-display font-extrabold text-[17px] sm:text-[19px] text-gray-900 dark:text-gray-100">
              <MaskedTextReveal>{title}</MaskedTextReveal>
            </h2>
          </div>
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
                      onClick={() => onAddToCart(product)}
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
  onAddToCart: (p: Product) => void;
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
            <button
              type="submit"
              disabled={loading || !concernInput.trim()}
              className="btn-sheen px-4 py-2 rounded-lg bg-[#054223] hover:bg-[#074d1b] disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wand2 className="w-3.5 h-3.5" />}
              <span>Match</span>
            </button>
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
                      onClick={() => onAddToCart(product)}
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
}: {
  reviews: ProductReview[];
  catalog: Product[];
  lang: StoreLanguage;
  onOpenProduct: (p: Product) => void;
}) {
  const t = getTranslations(lang);
  if (reviews.length === 0) return null;

  return (
    <ScrollRevealSection className="bg-[#f4f6f5] dark:bg-[#0b1610] py-6">
      <div className="max-w-[980px] mx-auto px-4">
        <h2 className="section-heading-lines font-display font-bold text-[17px] text-gray-900 dark:text-gray-100 text-center mb-4">
          <MaskedTextReveal>{t.customerReviewsTitle}</MaskedTextReveal>
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {reviews.slice(0, 4).map((rev) => {
            const product = catalog.find((p) => p.id === rev.productId) || ALL_PRODUCTS[0];
            return (
              <div
                key={rev.id}
                className="bg-white dark:bg-[#13241b] rounded-xl border border-gray-200 dark:border-emerald-900/70 p-4 flex flex-col justify-between shadow-2xs"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-0.5 text-[#f59e0b]">
                      {[...Array(rev.rating)].map((_, idx) => (
                        <Star key={idx} className="w-3.5 h-3.5 fill-current" />
                      ))}
                    </div>
                    {rev.verified && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#074d1b] dark:text-emerald-300">
                        <ShieldCheck className="w-3 h-3" />
                        Verified
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-gray-700 dark:text-gray-300 leading-relaxed line-clamp-3">
                    &ldquo;{rev.comment}&rdquo;
                  </p>
                </div>

                <div className="mt-3 pt-2.5 border-t border-gray-100 dark:border-emerald-900/60 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-gray-900 dark:text-gray-100 truncate">
                    {rev.authorName}
                  </span>
                  {product && (
                    <button
                      type="button"
                      onClick={() => onOpenProduct(product)}
                      className="text-[10.5px] font-semibold text-[#074d1b] dark:text-[#facc15] hover:underline truncate max-w-[110px] cursor-pointer"
                    >
                      {product.name}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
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
