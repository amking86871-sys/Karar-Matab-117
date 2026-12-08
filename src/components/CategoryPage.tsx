import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  CheckCircle2,
  MessageCircle,
  ShoppingCart,
  Sparkles,
  SlidersHorizontal,
} from 'lucide-react';
import {
  ALL_PRODUCTS,
  HEALTH_CATEGORIES,
  Product,
  formatStorePrice,
} from '../data/products';
import { CategoryRecord, inferCategoryIconType } from '../lib/supabaseService';
import { CategoryIcon } from './CategoryIcons';
import { OnlineOrderContext, buildWhatsAppOrderUrl, launchWhatsAppLink } from './StoreModals';
import {
  AmbientBotanicalBackdrop,
  AnimatedImageReveal,
  EASE_PREMIUM,
  MaskedTextReveal,
  ScrollRevealSection,
  StaggerGrid,
  StaggerItem,
} from './MotionPrimitives';

const CATEGORY_DETAILS: Record<
  string,
  {
    tagline: string;
    description: string;
    highlights: string[];
  }
> = {
  'Piles & Gut Care': {
    tagline: 'Gentle Unani Relief for Digestion, Acidity & Piles Care',
    description:
      'Classical Unani formulations crafted with figs, neem, triphala, and soothing herbs to calm gut inflammation, ease bowel comfort, and restore digestive balance naturally.',
    highlights: ['Non-habit forming botanicals', 'Soothes piles & digestive heat', '100% steroid-free Unani care'],
  },
  'Joint & Pain Relief': {
    tagline: 'Deep-Penetrating Relief for Joints, Knees & Muscular Stiffness',
    description:
      'Traditional warming herbs and mineral-rich botanical blends designed to nourish cartilage, ease joint stiffness, and support active mobility every day.',
    highlights: ['Supports knee & back comfort', 'Reduces morning stiffness', 'Time-tested Hikmat extracts'],
  },
  "Men's Vitality": {
    tagline: 'Pure Himalayan Shilajit, Ashwagandha & Saffron Tonics',
    description:
      'Potent Unani rejuvenators formulated to boost physical stamina, mental clarity, energy reserves, and natural strength without synthetic stimulants.',
    highlights: ['Purified Shilajit & pure roots', 'Sustained daily energy', 'Prepared in hygienic small batches'],
  },
  'Immunity & Stamina': {
    tagline: 'Daily Defense & Respiratory Strength for the Whole Family',
    description:
      'Nutrient-dense herbal syrups, tulsi capsules, and classical tonics that fortify seasonal immunity, support blood vitality, and keep fatigue away.',
    highlights: ['Rich in natural antioxidants', 'Seasonal respiratory support', 'Safe for daily family routine'],
  },
  'Pure Raw Herbs': {
    tagline: 'Sun-Dried, Stone-Ground Single Herbs & Botanical Powders',
    description:
      'Single-origin Amla, Moringa, Turmeric, and Neem harvested at peak potency and finely milled without fillers, dyes, or artificial preservatives.',
    highlights: ['Zero fillers or additives', 'Freshly milled botanical powders', 'Authentic Unani purity'],
  },
  'Herbal Oils': {
    tagline: 'Cold-Pressed Botanical & Argan Oils for Hair, Scalp & Massage',
    description:
      'Nourishing cold-pressed oils infused with juniper berry, argan, and restorative Unani herbs to strengthen hair roots and relax tired muscles.',
    highlights: ['100% mineral-oil free', 'Cold-pressed herbal infusion', 'Dual scalp & massage care'],
  },
};

export function CategoryPage({
  categoryName,
  catalog = ALL_PRODUCTS,
  categories = HEALTH_CATEGORIES,
  currency = 'PKR',
  onBackHome,
  onSelectCategory,
  onOpenProduct,
  onAddToCart,
  onBookRemedy,
  onOpenOnlineSend,
}: {
  categoryName: string;
  catalog?: Product[];
  categories?: CategoryRecord[];
  currency?: 'PKR' | 'USD' | 'AED';
  onBackHome: () => void;
  onSelectCategory: (name: string) => void;
  onOpenProduct: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  onBookRemedy: () => void;
  onOpenOnlineSend?: (ctx: OnlineOrderContext) => void;
}) {
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc'>('featured');

  const categoryMeta = categories.find((c) => c.name === categoryName);
  const details = CATEGORY_DETAILS[categoryName] ?? {
    tagline: '100% Pure Unani Herbal Care Formulations',
    description: 'Explore authentic Unani herbal remedies crafted by Karar Matab.',
    highlights: ['100% pure herbs', 'Cash on Delivery nationwide', 'Free delivery over Rs. 2,000'],
  };

  const categoryProducts = useMemo(() => {
    const list = catalog.filter((p) => p.category === categoryName);
    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => a.price - b.price);
    }
    if (sortBy === 'price-desc') {
      return [...list].sort((a, b) => b.price - a.price);
    }
    return list;
  }, [catalog, categoryName, sortBy]);

  return (
    <main className="flex-1 bg-[#f7f9f7] dark:bg-[#0b1610]">
      {/* Breadcrumb & Back Bar */}
      <div className="bg-white dark:bg-[#0e1b14] border-b border-gray-200 dark:border-emerald-900">
        <div className="max-w-[980px] mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-300">
            <motion.button
              whileHover={{ x: -2 }}
              whileTap={{ scale: 0.97 }}
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 font-bold text-[#074d1b] dark:text-[#facc15] hover:underline cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Home</span>
            </motion.button>
            <span className="text-gray-300 dark:text-emerald-800">/</span>
            <span>Health Categories</span>
            <span className="text-gray-300 dark:text-emerald-800">/</span>
            <span className="font-bold text-gray-900 dark:text-white">{categoryName}</span>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <SlidersHorizontal className="w-3.5 h-3.5 text-gray-500 dark:text-gray-400" />
            <label htmlFor="category-sort" className="text-gray-600 dark:text-gray-300 font-medium">
              Sort:
            </label>
            <select
              id="category-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'featured' | 'price-asc' | 'price-desc')}
              className="border border-gray-300 dark:border-emerald-800 rounded-md px-2.5 py-1 text-xs font-semibold text-gray-800 dark:text-white bg-white dark:bg-[#13241b] focus:outline-none focus:border-[#074d1b]"
            >
              <option value="featured">Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
        </div>
      </div>

      {/* Category Hero Header */}
      <section className="relative overflow-hidden bg-gradient-to-r from-[#043c22] via-[#074d1b] to-[#043c22] text-white py-7">
        <AmbientBotanicalBackdrop variant="hero" />
        <div className="max-w-[980px] mx-auto px-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative z-10">
          <div className="flex items-center gap-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.88 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.45, ease: EASE_PREMIUM }}
              className="w-[78px] h-[78px] rounded-full bg-[#dde7df] flex items-center justify-center shrink-0 overflow-hidden shadow-md ring-2 ring-[#facc15]/60"
            >
              {categoryMeta?.iconType === 'herbs-img' && categoryMeta.image ? (
                <img
                  src={categoryMeta.image}
                  alt={categoryName}
                  className="w-full h-full object-cover scale-115"
                />
              ) : (
                <CategoryIcon
                  type={
                    categoryMeta
                      ? categoryMeta.iconType || inferCategoryIconType(categoryMeta)
                      : 'leaf'
                  }
                />
              )}
            </motion.div>
            <div>
              <motion.p
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, ease: EASE_PREMIUM }}
                className="text-[11px] font-bold uppercase tracking-wider text-[#facc15]"
              >
                Karar Matab · Unani Category
              </motion.p>
              <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-white mt-0.5">
                <MaskedTextReveal delay={0.05}>{categoryName}</MaskedTextReveal>
              </h1>
              <motion.p
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.42, delay: 0.12, ease: EASE_PREMIUM }}
                className="text-xs sm:text-sm text-green-100 mt-1"
              >
                {details.tagline}
              </motion.p>
            </div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.42, delay: 0.14, ease: EASE_PREMIUM }}
            className="flex flex-wrap gap-2"
          >
            {details.highlights.map((h) => (
              <span
                key={h}
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold bg-white/10 border border-white/15 px-3 py-1.5 rounded-lg text-white"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-[#facc15] shrink-0" />
                <span>{h}</span>
              </span>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Quick Category Switcher Strip */}
      <section className="bg-[#fef4d0] dark:bg-[#142318] border-b border-amber-200/70 dark:border-emerald-900 py-3">
        <div className="max-w-[980px] mx-auto px-4 flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-[#054223] dark:text-[#facc15] mr-1">Switch Category:</span>
          {categories.map((cat) => {
            const active = cat.name === categoryName;
            return (
              <motion.button
                key={cat.id}
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => onSelectCategory(cat.name)}
                className={`text-xs font-bold px-3 py-1.5 rounded-md transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#074d1b] text-white shadow-xs'
                    : 'bg-white dark:bg-[#13241b] text-gray-800 dark:text-gray-100 border border-amber-200 dark:border-emerald-800 hover:border-[#074d1b]'
                }`}
              >
                {cat.name}
              </motion.button>
            );
          })}
        </div>
      </section>

      {/* Dedicated Category Products Grid */}
      <ScrollRevealSection className="py-7">
        <div className="max-w-[980px] mx-auto px-4">
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm text-gray-700 dark:text-gray-300 max-w-2xl leading-relaxed">{details.description}</p>
            <span className="text-xs font-bold text-[#054223] dark:text-[#facc15] whitespace-nowrap ml-4 tabular-nums">
              {categoryProducts.length} Remedies Found
            </span>
          </div>

          <StaggerGrid
            key={`${categoryName}-${sortBy}`}
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4"
            stagger={0.05}
          >
            {categoryProducts.map((product) => (
              <StaggerItem key={`catpage-${product.id}`}>
                <div className="herbal-card-hover relative bg-white dark:bg-[#13241b] rounded-xl border border-gray-200 dark:border-emerald-900/70 hover:border-[#074d1b] p-3.5 pt-7 flex flex-col justify-between shadow-xs h-full">
                  {product.badge && (
                    <span className="absolute top-2.5 left-2.5 bg-[#e61610] text-white text-[9px] font-bold px-2.5 py-0.5 rounded-full leading-none z-10">
                      {product.badge}
                    </span>
                  )}

                  <button
                    onClick={() => onOpenProduct(product)}
                    className="text-center cursor-pointer group"
                  >
                    <div className="h-32 flex items-center justify-center bg-[#fafafa] dark:bg-[#0c1811] rounded-lg p-2 mb-3 border border-gray-100 dark:border-emerald-950 overflow-hidden">
                      <AnimatedImageReveal
                        src={product.image}
                        alt={product.name}
                        className="max-h-24 object-contain group-hover:scale-108 transition-transform duration-300"
                      />
                    </div>
                    <h2 className="text-sm font-bold text-gray-900 dark:text-white leading-snug group-hover:text-[#074d1b] dark:group-hover:text-[#facc15] transition-colors">
                      {product.name}
                    </h2>
                    {product.subtitle && (
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{product.subtitle}</p>
                    )}
                    <p className="text-[11.5px] text-gray-600 dark:text-gray-300 mt-1.5 line-clamp-2 leading-relaxed">
                      {product.description}
                    </p>
                  </button>

                  <div className="mt-3 pt-2.5 border-t border-gray-100 dark:border-emerald-900/60">
                    <div className="flex items-baseline justify-center gap-2 mb-2.5 tabular-nums">
                      {product.originalPrice && (
                        <span className="text-xs text-gray-400 line-through">
                          {formatStorePrice(product.originalPrice, currency)}
                        </span>
                      )}
                      <span className="text-base font-extrabold text-[#054223] dark:text-emerald-300">
                        {formatStorePrice(product.price, currency)}
                      </span>
                    </div>

                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.96 }}
                      onClick={() => onAddToCart(product)}
                      className="btn-sheen w-full bg-[#074d1b] hover:bg-[#053b14] text-white text-xs font-bold py-2 rounded-md flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <ShoppingCart className="w-3.5 h-3.5" />
                      <span>Add to Cart</span>
                    </motion.button>
                  </div>
                </div>
              </StaggerItem>
            ))}
          </StaggerGrid>
        </div>
      </ScrollRevealSection>

      {/* Hakeem Consultation Banner for this Category */}
      <ScrollRevealSection className="pb-8">
        <div className="max-w-[980px] mx-auto px-4">
          <div className="relative overflow-hidden bg-[#c7e8bd] dark:bg-[#132a1d] border border-[#a8d69c] dark:border-emerald-800 rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
            <AmbientBotanicalBackdrop variant="soft" />
            <div className="flex items-start gap-3 relative z-10">
              <div className="w-10 h-10 rounded-full bg-[#074d1b] text-[#facc15] flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display font-bold text-base text-[#054223] dark:text-white">
                  Need guidance for {categoryName}?
                </h3>
                <p className="text-xs text-gray-800 dark:text-gray-300 mt-0.5">
                  Consult a senior Karar Matab Hakeem free of charge for dosage &amp; personalized Unani recommendations.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0 relative z-10">
              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.96 }}
                onClick={onBookRemedy}
                className="btn-sheen bg-[#074d1b] hover:bg-[#053b14] text-white text-xs font-bold px-4 py-2.5 rounded-md cursor-pointer"
              >
                Book Free Hakeem Consult
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.96 }}
                type="button"
                onClick={() => {
                  const defaultMsg = `Assalam-o-Alaikum Karar Matab! I need advice regarding ${categoryName}.`;
                  if (onOpenOnlineSend) {
                    onOpenOnlineSend({
                      title: `${categoryName} — Online Inquiry`,
                      defaultMessage: defaultMsg,
                    });
                  } else {
                    launchWhatsAppLink(buildWhatsAppOrderUrl(defaultMsg));
                  }
                }}
                className="btn-sheen bg-[#1db344] hover:bg-[#189b39] text-white text-xs font-bold px-4 py-2.5 rounded-md inline-flex items-center gap-1.5 cursor-pointer"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Ask on WhatsApp</span>
              </motion.button>
            </div>
          </div>
        </div>
      </ScrollRevealSection>
    </main>
  );
}

