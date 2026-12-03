import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  Loader2,
  MessageCircle,
  Mic,
  Minus,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Square,
  Star,
  Truck,
  Video,
  Zap,
} from 'lucide-react';
import {
  ALL_PRODUCTS,
  HEALTH_CATEGORIES,
  Product,
  ProductReview,
  TOP_BRANDS,
  formatStorePrice,
} from '../data/products';
import { StoreLanguage } from '../i18n/translations';
import { OnlineOrderContext, buildWhatsAppOrderUrl, launchWhatsAppLink } from './StoreModals';
import { CategoryRecord, fetchReviews, submitReview } from '../lib/supabaseService';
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
import { VoiceWaveVisualizer } from './VoiceWaveVisualizer';
import { useVoiceSearch } from '../hooks/useVoiceSearch';

export function rankSearchProducts(query: string, catalog: Product[] = ALL_PRODUCTS): Product[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];

  const scored = catalog
    .map((product) => {
      const name = product.name.toLowerCase();
      const category = product.category.toLowerCase();
      const brand = (product.brand || '').toLowerCase();
      const sku = (product.sku || '').toLowerCase();
      const subtitle = (product.subtitle || '').toLowerCase();
      const desc = product.description.toLowerCase();
      const badge = (product.badge || '').toLowerCase();

      let score = 0;
      if (name === q || sku === q) score = 100;
      else if (name.startsWith(q)) score = 80;
      else if (name.includes(q)) score = 60;
      else if (sku.includes(q)) score = 55;
      else if (brand.includes(q)) score = 45;
      else if (subtitle.includes(q)) score = 40;
      else if (category.includes(q)) score = 30;
      else if (badge.includes(q)) score = 20;
      else if (desc.includes(q)) score = 10;

      return { product, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score);

  return scored.map((entry) => entry.product);
}

/* -------------------------------------------------------------------------- */
/*                            DEDICATED PRODUCT PAGE                          */
/* -------------------------------------------------------------------------- */
export function ProductDetailPage({
  product,
  catalog = ALL_PRODUCTS,
  recentlyViewedProducts = [],
  currency = 'PKR',
  savedProductIds,
  onBackHome,
  onOpenCategory,
  onOpenProduct,
  onAddToCart,
  onBuyNow,
  onToggleSave,
  onOpenOnlineSend,
  onNotify,
  onReviewAdded,
}: {
  product: Product;
  catalog?: Product[];
  recentlyViewedProducts?: Product[];
  currency?: 'PKR' | 'USD' | 'AED';
  savedProductIds: string[];
  onBackHome: () => void;
  onOpenCategory: (categoryName: string) => void;
  onOpenProduct: (product: Product) => void;
  onAddToCart: (product: Product, qty: number, variantNote?: string, sourceRect?: FlightSourceRect) => void;
  onBuyNow?: (product: Product, qty: number, variantNote?: string) => void;
  onToggleSave: (product: Product, sourceRect?: FlightSourceRect) => void;
  onOpenOnlineSend?: (ctx: OnlineOrderContext) => void;
  onNotify?: (msg: string) => void;
  onReviewAdded?: () => Promise<void> | void;
}) {
  const galleryImages =
    product.gallery && product.gallery.length > 0 ? product.gallery : [product.image];

  const [qty, setQty] = useState(1);
  const [selectedImage, setSelectedImage] = useState(galleryImages[0]);
  const [selectedSize, setSelectedSize] = useState<string>(product.sizes?.[0] || '');
  const [selectedColor, setSelectedColor] = useState<string>(product.colors?.[0] || '');
  const [infoTab, setInfoTab] = useState<'specs' | 'delivery' | 'returns'>('specs');

  // Reviews from SQLite
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [revAuthor, setRevAuthor] = useState('');
  const [revRating, setRevRating] = useState(5);
  const [revComment, setRevComment] = useState('');
  const [revSubmitting, setRevSubmitting] = useState(false);

  useEffect(() => {
    setQty(1);
    const imgs = product.gallery && product.gallery.length > 0 ? product.gallery : [product.image];
    setSelectedImage(imgs[0]);
    setSelectedSize(product.sizes?.[0] || '');
    setSelectedColor(product.colors?.[0] || '');
  }, [product.id]);

  useEffect(() => {
    let active = true;
    fetchReviews(product.id)
      .then((supaReviews) => {
        if (active) setReviews(supaReviews);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [product.id]);

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!revAuthor.trim() || revComment.trim().length < 4) return;
    setRevSubmitting(true);
    try {
      const res = await submitReview({
        productId: product.id,
        authorName: revAuthor.trim(),
        rating: revRating,
        comment: revComment.trim(),
      });
      if (!res.ok || !res.data) {
        onNotify?.(`Error saving review: ${res.error || 'Unknown error'}`);
        return;
      }
      setReviews((prev) => [res.data!, ...prev]);
      setRevAuthor('');
      setRevComment('');
      setRevRating(5);
      await onReviewAdded?.();
      onNotify?.('Thank you! Your verified review has been saved to Supabase.');
    } finally {
      setRevSubmitting(false);
    }
  };

  const isSaved = savedProductIds.includes(product.id);
  const stockCount = typeof product.stock === 'number' ? product.stock : 25;
  const isOutOfStock = stockCount <= 0;
  const isLowStock = stockCount > 0 && stockCount <= (product.lowStockThreshold ?? 5);

  const savingsPercent =
    product.originalPrice && product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : 0;

  const variantNote = [selectedSize, selectedColor].filter(Boolean).join(' · ') || undefined;

  const relatedProducts = useMemo(() => {
    const preferredIds = [
      ...(product.relatedIds || []),
      ...(product.upsellIds || []),
      ...(product.crossSellIds || []),
    ];
    const map = new Map(catalog.map((p) => [p.id, p]));
    const explicit = preferredIds
      .map((id) => map.get(id))
      .filter((p): p is Product => Boolean(p && p.id !== product.id));
    const unique: Product[] = [];
    for (const p of [...explicit, ...catalog.filter((p) => p.id !== product.id && p.category === product.category)]) {
      if (!unique.some((u) => u.id === p.id)) unique.push(p);
      if (unique.length >= 4) break;
    }
    return unique;
  }, [catalog, product]);

  const whatsappUrl = buildWhatsAppOrderUrl(
    `Assalam-o-Alaikum Karar Matab! I would like to order:\n- ${product.name}${
      variantNote ? ` (${variantNote})` : ''
    } x${qty} (${formatStorePrice(product.price * qty, currency)})\nPlease confirm Cash on Delivery.`
  );

  return (
    <main className="flex-1 bg-white dark:bg-[#0b1610]">
      {/* Breadcrumb Strip */}
      <div className="bg-[#f4fbf1] dark:bg-[#0e1e15] border-b border-[#d6ebd0] dark:border-emerald-900/60 py-3">
        <div className="max-w-[980px] mx-auto px-4 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-gray-600 dark:text-gray-300">
            <button
              type="button"
              onClick={onBackHome}
              className="hover:text-[#054223] dark:hover:text-[#facc15] font-medium cursor-pointer"
            >
              Home
            </button>
            <span aria-hidden="true">/</span>
            <button
              type="button"
              onClick={() => onOpenCategory(product.category)}
              className="hover:text-[#054223] dark:hover:text-[#facc15] font-medium cursor-pointer"
            >
              {product.category}
            </button>
            <span aria-hidden="true">/</span>
            <span className="font-bold text-[#054223] dark:text-emerald-200 truncate max-w-[240px] sm:max-w-none">
              {product.name}
            </span>
          </div>

          <motion.button
            whileHover={{ x: -2 }}
            whileTap={{ scale: 0.97 }}
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 font-bold text-[#074d1b] dark:text-[#facc15] hover:underline cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Store
          </motion.button>
        </div>
      </div>

      {/* Main 2-Column Product Detail Module */}
      <section className="max-w-[980px] mx-auto px-4 py-8 sm:py-10">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-10 items-start">
          {/* Left: Product Image Gallery */}
          <motion.div
            key={`gallery-${product.id}`}
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.45, ease: EASE_PREMIUM }}
            className="space-y-3"
          >
            <div className="relative rounded-2xl bg-[#fafafa] dark:bg-[#13241b] border border-gray-200 dark:border-emerald-900/70 p-8 flex items-center justify-center min-h-[320px] sm:min-h-[370px] overflow-hidden group">
              {product.badge && (
                <span className="absolute top-4 left-4 bg-[#e61610] text-white text-[11px] font-bold px-3 py-1 rounded-md tracking-wide z-10">
                  {product.badge}
                </span>
              )}
              {savingsPercent > 0 && (
                <span className="absolute top-4 right-4 bg-[#074d1b] text-[#facc15] text-[11px] font-extrabold px-2.5 py-1 rounded-md z-10">
                  -{savingsPercent}% OFF
                </span>
              )}
              <motion.img
                key={selectedImage}
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.35, ease: EASE_PREMIUM }}
                src={selectedImage}
                alt={product.name}
                className="max-h-[270px] sm:max-h-[310px] w-auto object-contain transition-transform duration-500 group-hover:scale-105"
              />
            </div>

            {/* Thumbnail Strip */}
            {galleryImages.length > 1 && (
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {galleryImages.map((img, i) => (
                  <button
                    key={`${img}-${i}`}
                    type="button"
                    onClick={() => setSelectedImage(img)}
                    className={`w-16 h-16 rounded-xl border p-1.5 flex items-center justify-center bg-[#fafafa] dark:bg-[#13241b] shrink-0 cursor-pointer transition-all ${
                      selectedImage === img
                        ? 'border-[#074d1b] ring-2 ring-[#074d1b]/30 dark:border-[#facc15]'
                        : 'border-gray-200 dark:border-emerald-900 opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img src={img} alt={`${product.name} view ${i + 1}`} className="max-h-full object-contain" />
                  </button>
                ))}
                {product.videoUrl && (
                  <a
                    href={product.videoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-16 h-16 rounded-xl border border-gray-200 dark:border-emerald-900 bg-[#f4fbf1] dark:bg-[#13241b] flex flex-col items-center justify-center text-[10px] font-bold text-[#074d1b] dark:text-[#facc15] shrink-0"
                  >
                    <Video className="w-4 h-4 mb-0.5" />
                    <span>Video</span>
                  </a>
                )}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-xl bg-[#faf6ec] dark:bg-[#1a2214] border border-[#ece2c8] dark:border-amber-900/50 px-3.5 py-2.5 flex items-center gap-2 text-[#054223] dark:text-amber-200 font-semibold">
                <ShieldCheck className="w-4 h-4 text-[#074d1b] dark:text-[#facc15] shrink-0" />
                <span>100% Pure Unani Herbs</span>
              </div>
              <div className="rounded-xl bg-[#f4fbf1] dark:bg-[#13241b] border border-[#d6ebd0] dark:border-emerald-900/70 px-3.5 py-2.5 flex items-center gap-2 text-[#054223] dark:text-emerald-200 font-semibold">
                <Truck className="w-4 h-4 text-[#074d1b] dark:text-emerald-400 shrink-0" />
                <span>Free Delivery &gt; Rs. 2,000</span>
              </div>
            </div>
          </motion.div>

          {/* Right: Purchase & Variant Controls */}
          <motion.div
            key={`info-${product.id}`}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.05, ease: EASE_PREMIUM }}
            className="space-y-4"
          >
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onOpenCategory(product.category)}
                  className="text-xs font-bold uppercase tracking-wider text-[#074d1b] dark:text-[#facc15] hover:underline cursor-pointer"
                >
                  {product.category} {product.subcategory ? `· ${product.subcategory}` : ''}
                </button>
                {product.sku && (
                  <span className="text-[11px] font-mono text-gray-500 dark:text-gray-400">
                    SKU: {product.sku}
                  </span>
                )}
              </div>

              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white leading-tight mt-1">
                <MaskedTextReveal delay={0.04}>{product.name}</MaskedTextReveal>
              </h1>
              <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-gray-500 dark:text-gray-400">
                {product.brand && (
                  <span>
                    Brand: <strong className="text-gray-800 dark:text-gray-200">{product.brand}</strong>
                  </span>
                )}
                {product.subtitle && (
                  <>
                    <span>·</span>
                    <span className="font-medium text-[#197254] dark:text-emerald-300">{product.subtitle}</span>
                  </>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs text-gray-600 dark:text-gray-300">
              <div className="flex items-center gap-0.5 text-[#f59e0b]">
                {[0, 1, 2, 3, 4].map((i) => (
                  <Star key={i} className="w-3.5 h-3.5 fill-current" />
                ))}
              </div>
              <span className="font-semibold text-gray-800 dark:text-white tabular-nums">
                {(product.rating || 4.8).toFixed(1)}
              </span>
              <span className="text-gray-400">({reviews.length || product.reviewCount || 12} reviews)</span>
              <span aria-hidden="true">·</span>
              <span
                className={`font-bold ${
                  isOutOfStock
                    ? 'text-red-600 dark:text-red-400'
                    : isLowStock
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-[#074d1b] dark:text-emerald-300'
                }`}
              >
                {isOutOfStock
                  ? 'Out of Stock'
                  : isLowStock
                  ? `Low Stock — Only ${stockCount} Left`
                  : `In Stock (${stockCount} Ready to Dispatch)`}
              </span>
            </div>

            <div className="flex items-baseline gap-3 py-2 border-y border-gray-100 dark:border-emerald-900/60">
              <span className="text-2xl sm:text-3xl font-extrabold text-[#054223] dark:text-emerald-300 tabular-nums">
                {formatStorePrice(product.price, currency)}
              </span>
              {product.originalPrice && (
                <span className="text-sm text-gray-400 line-through tabular-nums">
                  {formatStorePrice(product.originalPrice, currency)}
                </span>
              )}
              {savingsPercent > 0 && (
                <span className="text-xs font-bold text-[#e61610]">Save {savingsPercent}%</span>
              )}
            </div>

            <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">{product.description}</p>

            {/* Available Sizes / Pack Options */}
            {product.sizes && product.sizes.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs font-bold text-gray-700 dark:text-gray-200">
                  Pack Size: <span className="text-[#074d1b] dark:text-[#facc15]">{selectedSize}</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {product.sizes.map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setSelectedSize(sz)}
                      className={`px-3 py-1.5 rounded-lg border text-xs font-bold transition-colors cursor-pointer ${
                        selectedSize === sz
                          ? 'bg-[#074d1b] text-white border-[#074d1b]'
                          : 'bg-white dark:bg-[#13241b] text-gray-800 dark:text-gray-200 border-gray-300 dark:border-emerald-900 hover:border-[#074d1b]'
                      }`}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Available Colors / Formulations */}
            {product.colors && product.colors.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs font-bold text-gray-700 dark:text-gray-200">
                  Variant / Jar Style: <span className="text-[#074d1b] dark:text-[#facc15]">{selectedColor}</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {product.colors.map((cl) => (
                    <button
                      key={cl}
                      type="button"
                      onClick={() => setSelectedColor(cl)}
                      className={`px-3 py-1 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                        selectedColor === cl
                          ? 'bg-[#eef8eb] dark:bg-emerald-950 border-[#074d1b] dark:border-[#facc15] text-[#054223] dark:text-[#facc15]'
                          : 'bg-white dark:bg-[#13241b] text-gray-700 dark:text-gray-300 border-gray-300 dark:border-emerald-900'
                      }`}
                    >
                      {cl}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-1.5 pt-1">
              <h2 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                Key Herbal Benefits
              </h2>
              <ul className="space-y-1.5">
                {product.benefits.map((b) => (
                  <li key={b} className="text-xs sm:text-sm text-gray-700 dark:text-gray-300 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#19b34a] shrink-0" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Action Buttons */}
            <div className="pt-2 space-y-2.5">
              <div className="flex items-center gap-2.5">
                <div className="flex items-center border border-gray-300 dark:border-emerald-800 rounded-xl bg-white dark:bg-[#13241b]">
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="px-3 py-2.5 text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-emerald-950 rounded-l-xl cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="px-4 text-sm font-bold tabular-nums dark:text-white">{qty}</span>
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.min(Math.max(1, stockCount), q + 1))}
                    aria-label="Increase quantity"
                    className="px-3 py-2.5 text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-emerald-950 rounded-r-xl cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <motion.button
                  whileHover={{ scale: 1.015 }}
                  whileTap={{ scale: 0.97 }}
                  disabled={isOutOfStock}
                  type="button"
                  onClick={(e) => {
                    const imgEl = e.currentTarget.closest('section')?.querySelector('img') || e.currentTarget;
                    const r = imgEl.getBoundingClientRect();
                    onAddToCart(product, qty, variantNote, { left: r.left, top: r.top, width: r.width, height: r.height });
                  }}
                  className="btn-sheen flex-1 py-3 px-4 rounded-xl bg-[#074d1b] hover:bg-[#053b14] disabled:opacity-45 text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>Add to Bag — {formatStorePrice(product.price * qty, currency)}</span>
                </motion.button>

                <button
                  type="button"
                  onClick={(e) => {
                    const imgEl = e.currentTarget.closest('section')?.querySelector('img') || e.currentTarget;
                    const r = imgEl.getBoundingClientRect();
                    onToggleSave(product, { left: r.left, top: r.top, width: r.width, height: r.height });
                  }}
                  aria-label={isSaved ? 'Remove from wishlist' : 'Add to wishlist'}
                  title={isSaved ? 'In Wishlist' : 'Add to Wishlist'}
                  className={`p-3 rounded-xl border transition-colors cursor-pointer ${
                    isSaved
                      ? 'border-[#dcb555] bg-[#faf6ec] dark:bg-amber-950/40 text-[#054223] dark:text-[#dcb555]'
                      : 'border-gray-300 dark:border-emerald-800 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-[#13241b]'
                  }`}
                >
                  <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current text-[#dcb555]' : ''}`} />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {onBuyNow && (
                  <button
                    type="button"
                    disabled={isOutOfStock}
                    onClick={() => onBuyNow(product, qty, variantNote)}
                    className="btn-sheen py-2.5 px-4 rounded-xl bg-[#dcb555] hover:bg-[#e5bf60] disabled:opacity-45 text-[#142611] font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Zap className="w-4 h-4" />
                    <span>Buy Now (Express Checkout)</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    const defaultMsg = `Assalam-o-Alaikum Karar Matab! I would like to order:\n- ${product.name}${
                      variantNote ? ` (${variantNote})` : ''
                    } x${qty} (${formatStorePrice(product.price * qty, currency)})\nPlease confirm my order.`;
                    if (onOpenOnlineSend) {
                      onOpenOnlineSend({
                        title: `Order ${product.name}`,
                        defaultMessage: defaultMsg,
                        items: [
                          {
                            id: product.id,
                            name: product.name,
                            subtitle: variantNote || product.subtitle,
                            price: product.price,
                            originalPrice: product.originalPrice,
                            image: product.image,
                            quantity: qty,
                          },
                        ],
                        total: product.price * qty,
                        clearCartOnPlace: false,
                      });
                    } else {
                      launchWhatsAppLink(whatsappUrl);
                    }
                  }}
                  className="btn-sheen py-2.5 px-4 rounded-xl bg-[#1ec856] hover:bg-[#19b34a] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Order on WhatsApp</span>
                </button>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Product Specifications, Delivery Info & Return Policy Tabs */}
        <div className="mt-10 rounded-2xl border border-gray-200 dark:border-emerald-900/70 bg-[#fafafa] dark:bg-[#112118] overflow-hidden">
          <div className="flex border-b border-gray-200 dark:border-emerald-900/70 bg-white dark:bg-[#0e1b14]">
            {[
              { id: 'specs' as const, label: 'Specifications & Purity' },
              { id: 'delivery' as const, label: 'Delivery Information' },
              { id: 'returns' as const, label: 'Return & Replacement Policy' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setInfoTab(tab.id)}
                className={`px-4 sm:px-6 py-3 text-xs sm:text-sm font-bold border-b-2 transition-colors cursor-pointer ${
                  infoTab === tab.id
                    ? 'border-[#074d1b] dark:border-[#facc15] text-[#054223] dark:text-[#facc15] bg-[#f4fbf1] dark:bg-[#13241b]'
                    : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="p-5 sm:p-6 text-xs sm:text-sm text-gray-700 dark:text-gray-300">
            {infoTab === 'specs' && (
              <div className="grid sm:grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-white dark:bg-[#0b1610] border border-gray-200 dark:border-emerald-900/60 flex justify-between">
                  <span className="text-gray-500 dark:text-gray-400">SKU / Barcode</span>
                  <span className="font-bold text-gray-900 dark:text-white font-mono">
                    {product.sku || product.id} {product.barcode ? `· ${product.barcode}` : ''}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-white dark:bg-[#0b1610] border border-gray-200 dark:border-emerald-900/60 flex justify-between">
                  <span className="text-gray-500 dark:text-gray-400">Product Format</span>
                  <span className="font-bold text-gray-900 dark:text-white capitalize">
                    {product.productType || 'Physical Herbal Remedy'}
                  </span>
                </div>
                {(product.specifications || []).map((spec) => (
                  <div
                    key={spec.label}
                    className="p-3 rounded-xl bg-white dark:bg-[#0b1610] border border-gray-200 dark:border-emerald-900/60 flex justify-between gap-2"
                  >
                    <span className="text-gray-500 dark:text-gray-400">{spec.label}</span>
                    <span className="font-bold text-gray-900 dark:text-white text-right">{spec.value}</span>
                  </div>
                ))}
              </div>
            )}

            {infoTab === 'delivery' && (
              <div className="space-y-2.5 leading-relaxed">
                <p className="flex items-center gap-2 font-bold text-[#054223] dark:text-emerald-300">
                  <Truck className="w-4 h-4" />
                  Nationwide Courier &amp; Cash on Delivery
                </p>
                <p>
                  Orders placed before 4:00 PM PKT dispatch the same business day from our Lahore dispensary via TCS / Leopards Courier. Standard delivery takes 2–4 working days (Free above Rs. 2,000, otherwise Rs. 200 flat). Express Next-Day Delivery is available across major cities for Rs. 350.
                </p>
              </div>
            )}

            {infoTab === 'returns' && (
              <div className="space-y-2.5 leading-relaxed">
                <p className="flex items-center gap-2 font-bold text-[#054223] dark:text-emerald-300">
                  <RotateCcw className="w-4 h-4" />
                  7-Day Sealed Integrity Guarantee
                </p>
                <p>
                  If your jar seal arrives damaged, leaked, or mismatched during transit, share a quick photo on our 24/7 WhatsApp desk (+92 300 1234567) within 7 days of delivery for a zero-cost replacement or full refund.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Customer Reviews & Write a Review */}
        <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-3">
            <h2 className="font-display text-lg font-extrabold text-[#054223] dark:text-white">
              Verified Customer Reviews ({reviews.length})
            </h2>
            {reviews.length === 0 ? (
              <div className="p-5 rounded-xl bg-[#fafafa] dark:bg-[#13241b] border border-gray-200 dark:border-emerald-900 text-xs text-gray-600 dark:text-gray-300">
                Be the first verified customer to review {product.name}.
              </div>
            ) : (
              reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="p-4 rounded-xl bg-white dark:bg-[#13241b] border border-gray-200 dark:border-emerald-900/70 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-gray-900 dark:text-white">{rev.authorName}</span>
                    <div className="flex items-center gap-0.5 text-[#f59e0b]">
                      {[...Array(rev.rating)].map((_, i) => (
                        <Star key={i} className="w-3.5 h-3.5 fill-current" />
                      ))}
                    </div>
                  </div>
                  <p className="text-xs text-gray-700 dark:text-gray-300 leading-relaxed">{rev.comment}</p>
                </div>
              ))
            )}
          </div>

          <form
            onSubmit={handleReviewSubmit}
            className="lg:col-span-5 p-5 rounded-2xl bg-[#f4fbf1] dark:bg-[#13241b] border border-[#c7e8bd] dark:border-emerald-900 space-y-3"
          >
            <h3 className="font-display font-bold text-sm text-[#054223] dark:text-[#facc15]">
              Write a Customer Review
            </h3>
            <input
              required
              value={revAuthor}
              onChange={(e) => setRevAuthor(e.target.value)}
              placeholder="Your Name & City (e.g. Bilal — Lahore)"
              className="w-full px-3 py-2 text-xs rounded-lg border border-gray-300 dark:border-emerald-800 bg-white dark:bg-[#0b1610] dark:text-white focus:outline-none focus:border-[#074d1b]"
            />
            <div className="flex items-center gap-2 text-xs">
              <span className="font-semibold text-gray-700 dark:text-gray-200">Rating:</span>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((starVal) => (
                  <button
                    key={starVal}
                    type="button"
                    onClick={() => setRevRating(starVal)}
                    className="p-0.5 cursor-pointer"
                  >
                    <Star
                      className={`w-4 h-4 ${
                        starVal <= revRating ? 'fill-[#f59e0b] text-[#f59e0b]' : 'text-gray-300'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>
            <textarea
              required
              rows={3}
              value={revComment}
              onChange={(e) => setRevComment(e.target.value)}
              placeholder="Share how this herbal formulation worked for you..."
              className="w-full px-3 py-2 text-xs rounded-lg border border-gray-300 dark:border-emerald-800 bg-white dark:bg-[#0b1610] dark:text-white focus:outline-none focus:border-[#074d1b]"
            />
            <button
              type="submit"
              disabled={revSubmitting}
              className="btn-sheen w-full py-2.5 rounded-lg bg-[#074d1b] hover:bg-[#053b14] disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
            >
              {revSubmitting ? 'Submitting...' : 'Submit Review'}
            </button>
          </form>
        </div>

        {/* Related / Upsell Remedies */}
        {relatedProducts.length > 0 && (
          <ScrollRevealSection className="mt-12 pt-8 border-t border-gray-200 dark:border-emerald-900">
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#054223] dark:text-white">
                <MaskedTextReveal>Related &amp; Upsell Herbal Remedies</MaskedTextReveal>
              </h2>
              <button
                type="button"
                onClick={() => onOpenCategory(product.category)}
                className="text-xs font-bold text-[#074d1b] dark:text-[#facc15] hover:underline cursor-pointer"
              >
                View All in {product.category} →
              </button>
            </div>

            <StaggerGrid className="grid grid-cols-2 md:grid-cols-4 gap-4" stagger={0.055}>
              {relatedProducts.map((rel) => (
                <StaggerItem key={`rel-${rel.id}`}>
                  <div className="herbal-card-hover rounded-xl border border-gray-200 dark:border-emerald-900/70 hover:border-[#074d1b]/60 bg-white dark:bg-[#13241b] p-3.5 flex flex-col justify-between h-full">
                    <button
                      type="button"
                      onClick={() => onOpenProduct(rel)}
                      className="text-left cursor-pointer group"
                    >
                      <div className="h-32 bg-[#fafafa] dark:bg-[#0b1610] rounded-lg border border-gray-100 dark:border-emerald-950 p-2 flex items-center justify-center mb-3 overflow-hidden">
                        <AnimatedImageReveal
                          src={rel.image}
                          alt={rel.name}
                          className="max-h-24 object-contain group-hover:scale-108 transition-transform duration-300"
                        />
                      </div>
                      <p className="text-[11px] text-gray-500 dark:text-emerald-400 font-medium truncate">
                        {rel.category}
                      </p>
                      <h3 className="text-xs sm:text-sm font-bold text-gray-900 dark:text-white leading-snug mt-0.5 line-clamp-2 group-hover:text-[#074d1b] dark:group-hover:text-[#facc15] transition-colors">
                        {rel.name}
                      </h3>
                    </button>
                    <div className="mt-3 pt-2 border-t border-gray-100 dark:border-emerald-900/60 flex items-center justify-between gap-2">
                      <span className="text-sm font-extrabold text-[#054223] dark:text-emerald-300 tabular-nums">
                        {formatStorePrice(rel.price, currency)}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          const imgEl = e.currentTarget.closest('.herbal-card-hover')?.querySelector('img') || e.currentTarget;
                          const r = imgEl.getBoundingClientRect();
                          onAddToCart(rel, 1, undefined, { left: r.left, top: r.top, width: r.width, height: r.height });
                        }}
                        className="btn-sheen px-2.5 py-1.5 rounded-lg bg-[#074d1b] hover:bg-[#053b14] text-white text-[11px] font-bold cursor-pointer"
                      >
                        Add
                      </button>
                    </div>
                  </div>
                </StaggerItem>
              ))}
            </StaggerGrid>
          </ScrollRevealSection>
        )}

        {/* Recently Viewed Strip */}
        {recentlyViewedProducts.filter((p) => p.id !== product.id).length > 0 && (
          <div className="mt-10 pt-6 border-t border-gray-200 dark:border-emerald-900">
            <h3 className="font-display text-sm font-extrabold text-gray-800 dark:text-gray-200 mb-3">
              Recently Viewed Remedies
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {recentlyViewedProducts
                .filter((p) => p.id !== product.id)
                .slice(0, 4)
                .map((rv) => (
                  <button
                    key={`rv-${rv.id}`}
                    type="button"
                    onClick={() => onOpenProduct(rv)}
                    className="flex items-center gap-2.5 p-2.5 rounded-xl border border-gray-200 dark:border-emerald-900 bg-white dark:bg-[#13241b] hover:border-[#074d1b] text-left cursor-pointer"
                  >
                    <img src={rv.image} alt={rv.name} className="w-11 h-11 object-contain shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-gray-900 dark:text-white truncate">{rv.name}</p>
                      <p className="text-[11px] font-extrabold text-[#054223] dark:text-emerald-300 tabular-nums">
                        {formatStorePrice(rv.price, currency)}
                      </p>
                    </div>
                  </button>
                ))}
            </div>
          </div>
        )}
      </section>
    </main>
  );
}

/* -------------------------------------------------------------------------- */
/*                         DEDICATED SEARCH & FILTER PAGE                     */
/* -------------------------------------------------------------------------- */
export function SearchResultsPage({
  query,
  catalog = ALL_PRODUCTS,
  categories = HEALTH_CATEGORIES,
  currency = 'PKR',
  lang = 'en',
  savedProductIds,
  onSearchSubmit,
  onBackHome,
  onOpenProduct,
  onAddToCart,
  onToggleSave,
}: {
  query: string;
  catalog?: Product[];
  categories?: CategoryRecord[];
  currency?: 'PKR' | 'USD' | 'AED';
  lang?: StoreLanguage;
  savedProductIds: string[];
  onSearchSubmit: (newQuery: string) => void;
  onBackHome: () => void;
  onOpenProduct: (product: Product) => void;
  onAddToCart: (product: Product, qty?: number, variantNote?: string, sourceRect?: FlightSourceRect) => void;
  onToggleSave: (product: Product, sourceRect?: FlightSourceRect) => void;
}) {
  const [localInput, setLocalInput] = useState(query);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedBrand, setSelectedBrand] = useState('All');
  const [maxPrice, setMaxPrice] = useState<number>(5000);
  const [minRating, setMinRating] = useState<number>(0);
  const [selectedSize, setSelectedSize] = useState('All');
  const [selectedColor, setSelectedColor] = useState('All');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'relevance' | 'price-asc' | 'price-desc' | 'rating' | 'newest' | 'popularity'>('relevance');

  // Voice & AI Search state
  const [aiLoading, setAiLoading] = useState(false);
  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [aiProductIds, setAiProductIds] = useState<string[] | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  const {
    isRecording: listening,
    interimTranscript: voiceTranscript,
    voiceNote,
    analyser: voiceAnalyser,
    toggleRecording: handleVoiceSearch,
    stopRecording: stopVoiceSearch,
  } = useVoiceSearch({
    lang: lang === 'ur' ? 'ur' : 'en',
    onTranscript: (spoken, isFinal) => {
      if (spoken.trim()) {
        setLocalInput(spoken.trim());
        if (isFinal) {
          onSearchSubmit(spoken.trim());
        }
      }
    },
  });

  useEffect(() => {
    setLocalInput(query);
    setAiProductIds(null);
    setAiSummary(null);
    setAiError(null);
  }, [query]);

  const allSizes = useMemo(() => {
    const set = new Set<string>();
    catalog.forEach((p) => (p.sizes || []).forEach((s) => set.add(s)));
    return ['All', ...Array.from(set)];
  }, [catalog]);

  const allColors = useMemo(() => {
    const set = new Set<string>();
    catalog.forEach((p) => (p.colors || []).forEach((c) => set.add(c)));
    return ['All', ...Array.from(set)];
  }, [catalog]);

  const handleAiSearch = async () => {
    const q = localInput.trim() || query.trim();
    if (!q) return;
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await fetch('/api/ai/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: q, language: lang }),
      });
      const data = (await res.json()) as {
        error?: string;
        productIds?: string[];
        summary?: string;
      };
      if (!res.ok) {
        setAiError(data.error || 'AI search unavailable.');
        setAiProductIds(null);
        return;
      }
      setAiProductIds(data.productIds || []);
      setAiSummary(data.summary || null);
    } catch {
      setAiError('Unable to reach AI search service.');
    } finally {
      setAiLoading(false);
    }
  };

  const results = useMemo(() => {
    let base: Product[];
    if (aiProductIds && aiProductIds.length > 0) {
      const map = new Map(catalog.map((p) => [p.id, p]));
      base = aiProductIds.map((id) => map.get(id)).filter((p): p is Product => Boolean(p));
    } else if (query.trim()) {
      base = rankSearchProducts(query, catalog);
    } else {
      base = catalog;
    }

    const filtered = base.filter((p) => {
      if (selectedCategory !== 'All' && p.category !== selectedCategory) return false;
      if (selectedBrand !== 'All' && (p.brand || 'Karar Matab Classical') !== selectedBrand) return false;
      if (p.price > maxPrice) return false;
      if ((p.rating || 4.8) < minRating) return false;
      if (selectedSize !== 'All' && !(p.sizes || []).includes(selectedSize)) return false;
      if (selectedColor !== 'All' && !(p.colors || []).includes(selectedColor)) return false;
      if (inStockOnly && (p.stock ?? 25) <= 0) return false;
      return true;
    });

    if (sortBy === 'price-asc') return [...filtered].sort((a, b) => a.price - b.price);
    if (sortBy === 'price-desc') return [...filtered].sort((a, b) => b.price - a.price);
    if (sortBy === 'rating') return [...filtered].sort((a, b) => (b.rating || 0) - (a.rating || 0));
    if (sortBy === 'popularity') return [...filtered].sort((a, b) => (b.reviewCount || 0) - (a.reviewCount || 0));
    if (sortBy === 'newest') return [...filtered].sort((a, b) => (b.isNewArrival ? 1 : 0) - (a.isNewArrival ? 1 : 0));
    return filtered;
  }, [
    aiProductIds,
    catalog,
    query,
    selectedCategory,
    selectedBrand,
    maxPrice,
    minRating,
    selectedSize,
    selectedColor,
    inStockOnly,
    sortBy,
  ]);

  return (
    <main className="flex-1 bg-white dark:bg-[#0b1610]">
      {/* Header Banner */}
      <div className="relative overflow-hidden bg-[#f4fbf1] dark:bg-[#0e1e15] border-b border-[#d6ebd0] dark:border-emerald-900/60 py-6">
        <AmbientBotanicalBackdrop variant="soft" />
        <div className="max-w-[980px] mx-auto px-4 space-y-4 relative z-10">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-gray-600 dark:text-gray-300">
              <button
                type="button"
                onClick={onBackHome}
                className="hover:text-[#054223] dark:hover:text-[#facc15] font-medium cursor-pointer"
              >
                Home
              </button>
              <span aria-hidden="true">/</span>
              <span className="font-bold text-[#054223] dark:text-emerald-200">Smart Search &amp; Filters</span>
            </div>
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 font-bold text-[#074d1b] dark:text-[#facc15] hover:underline cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Store
            </button>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <h1 className="font-display text-xl sm:text-2xl font-extrabold text-[#054223] dark:text-white">
                <MaskedTextReveal>
                  {query ? `Search Results for “${query}”` : 'Smart Remedy Finder'}
                </MaskedTextReveal>
              </h1>
              <p className="text-xs text-gray-600 dark:text-gray-300 mt-0.5 tabular-nums">
                {results.length} {results.length === 1 ? 'herbal product' : 'herbal products'} matched
              </p>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (localInput.trim()) onSearchSubmit(localInput.trim());
              }}
              className="flex flex-wrap items-center gap-2 w-full lg:w-auto lg:min-w-[440px]"
            >
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={localInput}
                  onChange={(e) => setLocalInput(e.target.value)}
                  placeholder="Search remedy name, symptom, or SKU..."
                  className="w-full pl-9 pr-10 py-2 text-xs bg-white dark:bg-[#13241b] dark:text-white border border-gray-300 dark:border-emerald-800 rounded-lg focus:outline-none focus:border-[#074d1b]"
                />
                <button
                  type="button"
                  onClick={handleVoiceSearch}
                  title={listening ? 'Stop voice recording' : 'Voice Search'}
                  aria-label={listening ? 'Stop voice recording' : 'Voice search'}
                  className={`absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full flex items-center justify-center cursor-pointer transition-all ${
                    listening
                      ? 'bg-sky-500 text-white shadow-[0_0_12px_rgba(56,189,248,0.75)]'
                      : 'text-gray-400 hover:text-[#074d1b] dark:hover:text-[#facc15]'
                  }`}
                >
                  {listening ? <Square className="w-2.5 h-2.5 fill-current" /> : <Mic className="w-3.5 h-3.5" />}
                </button>
              </div>
              <button
                type="submit"
                className="btn-sheen px-3.5 py-2 rounded-lg bg-[#054223] hover:bg-[#074d1b] text-white text-xs font-bold cursor-pointer shrink-0"
              >
                Search
              </button>
              <button
                type="button"
                disabled={aiLoading}
                onClick={handleAiSearch}
                className="btn-sheen px-3.5 py-2 rounded-lg bg-[#dcb555] hover:bg-[#e5bf60] text-[#142611] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                {aiLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                <span>AI Search</span>
              </button>
            </form>
          </div>

          {listening && (
            <div className="bg-[#030b16] border border-sky-500/35 rounded-2xl p-3 space-y-2 shadow-[0_12px_34px_rgba(2,132,199,0.22)]">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-sky-500/20 text-sky-300 shrink-0">
                    <Mic className="w-3.5 h-3.5" />
                  </span>
                  <p className="text-xs font-bold text-sky-100 truncate">
                    {voiceTranscript ? `“${voiceTranscript}”` : 'Listening… speak remedy or symptom'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={stopVoiceSearch}
                  className="px-3 py-1 rounded-full bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/40 text-[11px] font-bold text-sky-200 cursor-pointer shrink-0 transition-colors"
                >
                  Stop
                </button>
              </div>
              <VoiceWaveVisualizer
                isRecording={listening}
                analyser={voiceAnalyser}
                height={108}
                barCount={104}
                className="border border-sky-500/20"
              />
            </div>
          )}

          {voiceNote && !listening && (
            <p className="text-xs text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 rounded-lg px-3 py-2">
              {voiceNote}
            </p>
          )}
          {aiError && (
            <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{aiError}</span>
            </div>
          )}
          {aiSummary && (
            <div className="p-3 rounded-lg bg-white dark:bg-[#13241b] border border-[#074d1b]/30 text-xs text-[#054223] dark:text-emerald-200 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#dcb555] shrink-0" />
              <span>{aiSummary}</span>
            </div>
          )}

          {/* Quick Search Suggestions */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-gray-500 dark:text-gray-400 font-medium">Popular:</span>
            {[
              'Pure Shilajit',
              'Amla Powder',
              'Neem Powder',
              'Moringa Powder',
              'Ashwagandha',
              'Triphala Churna',
              'Majoon e Ajeeb',
            ].map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => onSearchSubmit(term)}
                className="px-2.5 py-1 rounded-md bg-white dark:bg-[#13241b] border border-[#c7e8bd] dark:border-emerald-800 text-[#054223] dark:text-emerald-200 font-semibold hover:bg-[#074d1b] hover:text-white transition-colors cursor-pointer"
              >
                {term}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="border-b border-gray-200 dark:border-emerald-900/60 bg-[#fafafa] dark:bg-[#0e1b14] py-3">
        <div className="max-w-[980px] mx-auto px-4 flex flex-wrap items-center gap-2.5 text-xs">
          <span className="inline-flex items-center gap-1 font-bold text-[#054223] dark:text-[#facc15]">
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Filters:
          </span>

          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-2.5 py-1.5 rounded-md border border-gray-300 dark:border-emerald-800 bg-white dark:bg-[#13241b] text-gray-800 dark:text-gray-200 font-medium"
          >
            <option value="All">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.name}>{c.name}</option>
            ))}
          </select>

          <select
            value={selectedBrand}
            onChange={(e) => setSelectedBrand(e.target.value)}
            className="px-2.5 py-1.5 rounded-md border border-gray-300 dark:border-emerald-800 bg-white dark:bg-[#13241b] text-gray-800 dark:text-gray-200 font-medium"
          >
            <option value="All">All Brands</option>
            {TOP_BRANDS.map((b) => (
              <option key={b.id} value={b.name}>{b.name}</option>
            ))}
          </select>

          <select
            value={maxPrice}
            onChange={(e) => setMaxPrice(Number(e.target.value))}
            className="px-2.5 py-1.5 rounded-md border border-gray-300 dark:border-emerald-800 bg-white dark:bg-[#13241b] text-gray-800 dark:text-gray-200 font-medium"
          >
            <option value={5000}>Any Price</option>
            <option value={1000}>Under Rs. 1,000</option>
            <option value={1500}>Under Rs. 1,500</option>
            <option value={2000}>Under Rs. 2,000</option>
          </select>

          <select
            value={minRating}
            onChange={(e) => setMinRating(Number(e.target.value))}
            className="px-2.5 py-1.5 rounded-md border border-gray-300 dark:border-emerald-800 bg-white dark:bg-[#13241b] text-gray-800 dark:text-gray-200 font-medium"
          >
            <option value={0}>Any Rating</option>
            <option value={4.5}>4.5★ &amp; Up</option>
            <option value={4.8}>4.8★ &amp; Up</option>
          </select>

          <select
            value={selectedSize}
            onChange={(e) => setSelectedSize(e.target.value)}
            className="px-2.5 py-1.5 rounded-md border border-gray-300 dark:border-emerald-800 bg-white dark:bg-[#13241b] text-gray-800 dark:text-gray-200 font-medium"
          >
            {allSizes.map((s) => (
              <option key={s} value={s}>{s === 'All' ? 'All Sizes' : s}</option>
            ))}
          </select>

          <select
            value={selectedColor}
            onChange={(e) => setSelectedColor(e.target.value)}
            className="px-2.5 py-1.5 rounded-md border border-gray-300 dark:border-emerald-800 bg-white dark:bg-[#13241b] text-gray-800 dark:text-gray-200 font-medium"
          >
            {allColors.map((c) => (
              <option key={c} value={c}>{c === 'All' ? 'All Variants' : c}</option>
            ))}
          </select>

          <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-gray-300 dark:border-emerald-800 bg-white dark:bg-[#13241b] text-gray-800 dark:text-gray-200 cursor-pointer">
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => setInStockOnly(e.target.checked)}
              className="accent-[#074d1b]"
            />
            <span>In Stock</span>
          </label>

          <select
            value={sortBy}
            onChange={(e) =>
              setSortBy(
                e.target.value as 'relevance' | 'price-asc' | 'price-desc' | 'rating' | 'newest' | 'popularity'
              )
            }
            className="ml-auto px-2.5 py-1.5 rounded-md border border-[#074d1b] bg-white dark:bg-[#13241b] text-[#054223] dark:text-[#facc15] font-bold"
          >
            <option value="relevance">Sort: Relevance</option>
            <option value="popularity">Sort: Popularity</option>
            <option value="rating">Sort: Highest Rated</option>
            <option value="newest">Sort: Newest</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      {/* Results Grid */}
      <ScrollRevealSection className="max-w-[980px] mx-auto px-4 py-8">
        {results.length === 0 ? (
          <div className="text-center py-14 px-4 rounded-2xl border border-gray-200 dark:border-emerald-900 bg-[#fafafa] dark:bg-[#13241b]">
            <div className="w-14 h-14 rounded-full bg-[#e8f5e3] text-[#074d1b] flex items-center justify-center mx-auto mb-4">
              <Search className="w-7 h-7" />
            </div>
            <h2 className="text-lg font-extrabold text-gray-900 dark:text-white">
              No product matched your current filters
            </h2>
            <p className="text-xs text-gray-600 dark:text-gray-300 mt-1 max-w-md mx-auto">
              Reset filters or try AI Search to discover natural Unani remedies by symptom.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('All');
                setSelectedBrand('All');
                setMaxPrice(5000);
                setMinRating(0);
                setSelectedSize('All');
                setSelectedColor('All');
                setInStockOnly(false);
                setAiProductIds(null);
              }}
              className="btn-sheen mt-5 px-5 py-2.5 rounded-lg bg-[#074d1b] hover:bg-[#053b14] text-white text-xs font-bold cursor-pointer"
            >
              Reset All Filters
            </button>
          </div>
        ) : (
          <StaggerGrid
            key={`search-grid-${query}-${results.length}`}
            className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5"
            stagger={0.04}
          >
            {results.map((product) => {
              const isSaved = savedProductIds.includes(product.id);
              return (
                <StaggerItem key={`search-page-${product.id}`}>
                  <div className="herbal-card-hover relative rounded-2xl border border-gray-200 dark:border-emerald-900/70 hover:border-[#074d1b]/60 bg-white dark:bg-[#13241b] p-4 flex flex-col justify-between h-full">
                    {product.badge && (
                      <span className="absolute top-3 left-3 bg-[#e61610] text-white text-[10px] font-bold px-2.5 py-0.5 rounded-md z-10">
                        {product.badge}
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={(e) => {
                        const imgEl = e.currentTarget.closest('.herbal-card-hover')?.querySelector('img') || e.currentTarget;
                        const r = imgEl.getBoundingClientRect();
                        onToggleSave(product, { left: r.left, top: r.top, width: r.width, height: r.height });
                      }}
                      aria-label={isSaved ? 'Remove from saved' : 'Save for later'}
                      className={`absolute top-3 right-3 p-1.5 rounded-lg border transition-colors cursor-pointer z-10 ${
                        isSaved
                          ? 'border-[#dcb555] bg-[#faf6ec] text-[#dcb555]'
                          : 'border-gray-200 dark:border-emerald-800 bg-white dark:bg-[#0b1610] text-gray-400 hover:text-[#074d1b]'
                      }`}
                    >
                      <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
                    </button>

                    <button
                      type="button"
                      onClick={() => onOpenProduct(product)}
                      className="text-left cursor-pointer group"
                    >
                      <div className="h-40 rounded-xl bg-[#fafafa] dark:bg-[#0b1610] border border-gray-100 dark:border-emerald-950 p-3 flex items-center justify-center mb-3 overflow-hidden">
                        <AnimatedImageReveal
                          src={product.image}
                          alt={product.name}
                          className="max-h-32 object-contain group-hover:scale-108 transition-transform duration-300"
                        />
                      </div>
                      <p className="text-[11px] font-semibold text-[#197254] dark:text-emerald-400 uppercase tracking-wide truncate">
                        {product.category}
                      </p>
                      <h3 className="font-bold text-sm text-gray-900 dark:text-white leading-snug mt-0.5 line-clamp-2 group-hover:text-[#074d1b] dark:group-hover:text-[#facc15] transition-colors">
                        {product.name}
                      </h3>
                      <p className="text-xs text-gray-600 dark:text-gray-300 mt-1.5 line-clamp-2">
                        {product.description}
                      </p>
                    </button>

                    <div className="mt-4 pt-3 border-t border-gray-100 dark:border-emerald-900/60 space-y-2.5">
                      <div className="flex items-baseline gap-2 tabular-nums">
                        <span className="text-base font-extrabold text-[#054223] dark:text-emerald-300">
                          {formatStorePrice(product.price, currency)}
                        </span>
                        {product.originalPrice && (
                          <span className="text-xs text-gray-400 line-through">
                            {formatStorePrice(product.originalPrice, currency)}
                          </span>
                        )}
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenProduct(product)}
                          className="py-2 px-2.5 rounded-lg border border-[#074d1b] dark:border-emerald-700 text-[#074d1b] dark:text-emerald-200 hover:bg-[#f2faf4] dark:hover:bg-emerald-950 text-xs font-bold cursor-pointer"
                        >
                          View Page
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            const imgEl = e.currentTarget.closest('.herbal-card-hover')?.querySelector('img') || e.currentTarget;
                            const r = imgEl.getBoundingClientRect();
                            onAddToCart(product, 1, undefined, { left: r.left, top: r.top, width: r.width, height: r.height });
                          }}
                          className="btn-sheen py-2 px-2.5 rounded-lg bg-[#074d1b] hover:bg-[#053b14] text-white text-xs font-bold cursor-pointer"
                        >
                          Add to Bag
                        </button>
                      </div>
                    </div>
                  </div>
                </StaggerItem>
              );
            })}
          </StaggerGrid>
        )}
      </ScrollRevealSection>
    </main>
  );
}
