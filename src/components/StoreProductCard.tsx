import React, { useEffect, useRef, useState } from 'react';
import { Check, Heart, Star } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { Product, formatStorePrice } from '../data/products';
import type { FlightSourceRect } from './FlyingProductOverlay';

function getRect(el: HTMLElement | null): FlightSourceRect | undefined {
  if (!el) return undefined;
  const r = el.getBoundingClientRect();
  return { left: r.left, top: r.top, width: r.width, height: r.height };
}

export function StoreProductCard({
  product,
  currency = 'PKR',
  onOpenProduct,
  onAddToCart,
  onBuyNow,
  isSaved = false,
  onToggleSave,
  compact = false,
}: {
  product: Product;
  currency?: 'PKR' | 'USD' | 'AED';
  onOpenProduct: (p: Product) => void;
  onAddToCart?: (p: Product, rect?: FlightSourceRect) => void;
  onBuyNow?: (p: Product, rect?: FlightSourceRect) => void;
  isSaved?: boolean;
  onToggleSave?: (p: Product, rect?: FlightSourceRect) => void;
  compact?: boolean;
}) {
  const prefersReduced = useReducedMotion();
  const imgBoxRef = useRef<HTMLDivElement>(null);
  const addedTimerRef = useRef<number | null>(null);
  const [justAdded, setJustAdded] = useState(false);

  useEffect(() => {
    return () => {
      if (addedTimerRef.current) window.clearTimeout(addedTimerRef.current);
    };
  }, []);

  const triggerAddedFeedback = () => {
    setJustAdded(true);
    if (addedTimerRef.current) window.clearTimeout(addedTimerRef.current);
    addedTimerRef.current = window.setTimeout(() => {
      setJustAdded(false);
    }, 900);
  };

  const hasDiscount =
    typeof product.originalPrice === 'number' &&
    product.originalPrice > product.price &&
    product.price > 0;
  const discountPct = hasDiscount
    ? Math.round(((product.originalPrice! - product.price) / product.originalPrice!) * 100)
    : 0;
  const ratingValue = Number(product.rating) || 0;
  const reviewCountValue = Number(product.reviewCount) || 0;
  const hasRating = ratingValue > 0 && reviewCountValue > 0;
  const isOutOfStock =
    product.wcInStock === false ||
    (typeof product.stock === 'number' && product.stock <= 0);

  return (
    <motion.div
      data-product-card="true"
      whileHover={prefersReduced ? undefined : { y: -4 }}
      animate={
        justAdded && !prefersReduced
          ? { scale: [1, 0.96, 1.03, 1] }
          : { scale: 1 }
      }
      transition={
        justAdded && !prefersReduced
          ? {
              scale: { duration: 0.38, ease: 'easeOut' },
              y: { type: 'spring', stiffness: 420, damping: 22 },
            }
          : { type: 'spring', stiffness: 420, damping: 22 }
      }
      className={`herbal-card-hover group w-full rounded-2xl bg-white dark:bg-[#0D2112] border transition-all flex flex-col h-full ${
        justAdded
          ? 'border-[#19b34a] ring-2 ring-[#19b34a]/35 shadow-[0_12px_28px_rgba(25,179,74,0.22)]'
          : 'border-gray-100 dark:border-emerald-900/60 shadow-[0_6px_24px_rgba(3,63,18,0.08)]'
      } ${compact ? 'p-3' : 'p-3.5 sm:p-4'}`}
    >
      <div className="relative">
        <button
          type="button"
          onClick={() => onOpenProduct(product)}
          className="w-full text-left cursor-pointer block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#074d1b] rounded-xl"
        >
          <div
            ref={imgBoxRef}
            className={`relative w-full overflow-hidden rounded-xl bg-[#f4f5f6] dark:bg-[#1a2e23] flex items-center justify-center p-2 ${
              compact ? 'h-[120px]' : 'h-[170px] sm:h-[190px]'
            }`}
          >
            <img
              src={product.image}
              alt={product.name}
              loading="lazy"
              className="w-[88%] h-[90%] object-contain object-center mix-blend-multiply dark:mix-blend-normal transition-transform duration-300 group-hover:scale-105"
            />
          </div>

          <h3
            className={`font-display font-bold text-[#142314] dark:text-white line-clamp-2 mt-2.5 ${
              compact ? 'text-[13px] leading-snug' : 'text-[15px] sm:text-[15.5px] leading-snug'
            }`}
          >
            {product.name}
          </h3>

          <div className="mt-1.5 flex flex-wrap items-baseline gap-1.5 tabular-nums">
            <span
              className={`font-extrabold text-[#074d1b] dark:text-[#facc15] ${
                compact ? 'text-[14px]' : 'text-[16px]'
              }`}
            >
              {formatStorePrice(product.price, currency)}
            </span>
            {hasDiscount && (
              <>
                <span className="text-[11.5px] text-gray-400 line-through">
                  {formatStorePrice(product.originalPrice!, currency)}
                </span>
                {discountPct > 0 && (
                  <span className="text-[11px] font-bold text-[#d97706] dark:text-amber-300">
                    -{discountPct}%
                  </span>
                )}
              </>
            )}
          </div>

          {hasRating && (
            <div className="mt-1 flex items-center gap-0.5 text-[11px] text-gray-500 dark:text-gray-400 tabular-nums">
              {[1, 2, 3, 4, 5].map((n) => (
                <Star
                  key={n}
                  className={`w-3 h-3 ${
                    n <= Math.round(ratingValue)
                      ? 'fill-[#f59e0b] text-[#f59e0b]'
                      : 'text-gray-300 dark:text-emerald-800'
                  }`}
                />
              ))}
              <span className="ml-1">({reviewCountValue})</span>
            </div>
          )}

          {product.latestReview && (
            <p className="mt-1 text-[11px] italic text-gray-600 dark:text-gray-300 line-clamp-1">
              &ldquo;{product.latestReview.comment}&rdquo; — {product.latestReview.authorName}
            </p>
          )}
        </button>

        {onToggleSave && (
          <motion.button
            type="button"
            whileHover={prefersReduced ? undefined : { scale: 1.1 }}
            whileTap={prefersReduced ? undefined : { scale: 0.88 }}
            aria-label={isSaved ? 'Remove from saved' : 'Save product'}
            onClick={(e) => {
              e.stopPropagation();
              onToggleSave(product, getRect(e.currentTarget));
            }}
            className={`absolute top-2 right-2 w-7 h-7 rounded-full flex items-center justify-center shadow-xs transition-colors cursor-pointer ${
              isSaved
                ? 'bg-rose-500 text-white'
                : 'bg-white/90 dark:bg-[#0D2112]/90 text-gray-500 hover:text-rose-500'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
          </motion.button>
        )}
      </div>

      {(onAddToCart || onBuyNow) && (
        <div className="mt-auto pt-3 flex items-center gap-1.5">
          {onAddToCart && (
            <motion.button
              type="button"
              whileHover={isOutOfStock || prefersReduced ? undefined : { scale: 1.03 }}
              whileTap={isOutOfStock || prefersReduced ? undefined : { scale: 0.93 }}
              disabled={isOutOfStock}
              onClick={(e) => {
                e.stopPropagation();
                triggerAddedFeedback();
                onAddToCart(product, getRect(imgBoxRef.current));
              }}
              className={`btn-sheen flex-1 rounded-lg text-white font-bold transition-colors cursor-pointer inline-flex items-center justify-center gap-1 disabled:opacity-50 ${
                justAdded ? 'bg-[#19b34a]' : 'bg-[#074d1b] hover:bg-[#053b14]'
              } ${compact ? 'py-1.5 px-2 text-[11.5px]' : 'py-2 px-3 text-[12.5px]'}`}
            >
              {isOutOfStock ? (
                'Out of Stock'
              ) : justAdded ? (
                <>
                  <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                  <span>Added</span>
                </>
              ) : (
                '+ Add'
              )}
            </motion.button>
          )}
          {onBuyNow && !isOutOfStock && (
            <motion.button
              type="button"
              whileHover={prefersReduced ? undefined : { scale: 1.04 }}
              whileTap={prefersReduced ? undefined : { scale: 0.93 }}
              onClick={(e) => {
                e.stopPropagation();
                triggerAddedFeedback();
                onBuyNow(product, getRect(imgBoxRef.current));
              }}
              className={`btn-sheen rounded-lg bg-[#facc15] hover:bg-[#eab308] text-[#142611] font-extrabold transition-colors cursor-pointer ${
                compact ? 'py-1.5 px-2.5 text-[11.5px]' : 'py-2 px-3.5 text-[12.5px]'
              }`}
            >
              Buy
            </motion.button>
          )}
        </div>
      )}
    </motion.div>
  );
}
