import React from 'react';
import { Heart, ShoppingBag, Star } from 'lucide-react';
import { Product, formatStorePrice } from '../data/products';
import type { FlightSourceRect } from './FlyingProductOverlay';

export function StoreProductCard({
  product,
  currency = 'PKR',
  onOpenProduct,
  onAddToCart,
  isSaved = false,
  onToggleSave,
  compact = false,
}: {
  product: Product;
  currency?: 'PKR' | 'USD' | 'AED';
  onOpenProduct: (p: Product) => void;
  onAddToCart: (p: Product, rect?: FlightSourceRect) => void;
  isSaved?: boolean;
  onToggleSave?: (p: Product, rect?: FlightSourceRect) => void;
  compact?: boolean;
}) {
  const discountPct =
    product.originalPrice && product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : 0;
  const badgeLabel = discountPct > 0 ? `${discountPct}% OFF` : product.badge || '';
  const ratingValue = (product.rating || 4.8).toFixed(product.rating && product.rating % 1 !== 0 ? 2 : 1);
  const reviewCount = product.reviewCount ?? 0;

  return (
    <div
      data-product-card="true"
      className="relative rounded-2xl overflow-hidden bg-white dark:bg-[#13241b] shadow-[0_2px_14px_rgba(0,0,0,0.06)] flex flex-col h-full"
    >
      {/* Top Soft Rounded Media Area (no border, no hover zoom) */}
      <div
        className={`relative w-full overflow-hidden bg-[#f4f5f6] dark:bg-[#1a2e23] rounded-t-2xl flex items-center justify-center ${
          compact ? 'h-[120px]' : 'h-[158px] sm:h-[172px]'
        }`}
      >
        {badgeLabel && (
          <span className="absolute top-2.5 left-2.5 z-10 rounded-md bg-[#c93b3b] text-white text-[9.5px] font-bold uppercase tracking-wide px-2 py-1 leading-none shadow-xs">
            {badgeLabel}
          </span>
        )}

        {onToggleSave && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              const imgEl = e.currentTarget.closest('[data-product-card]')?.querySelector('img') || e.currentTarget;
              const r = imgEl.getBoundingClientRect();
              onToggleSave(product, { left: r.left, top: r.top, width: r.width, height: r.height });
            }}
            aria-label={isSaved ? 'Remove from saved' : 'Save product'}
            className="absolute top-2.5 right-2.5 z-10 w-8 h-8 rounded-full bg-white shadow-[0_2px_8px_rgba(0,0,0,0.12)] flex items-center justify-center cursor-pointer"
          >
            <Heart
              className={`w-4 h-4 ${
                isSaved ? 'fill-[#c93b3b] text-[#c93b3b]' : 'text-gray-700'
              }`}
            />
          </button>
        )}

        <button
          type="button"
          onClick={() => onOpenProduct(product)}
          className="w-full h-full flex items-center justify-center p-2 cursor-pointer"
        >
          <img
            src={product.image}
            alt={product.name}
            loading="lazy"
            className={`object-contain object-center mix-blend-multiply dark:mix-blend-normal ${
              compact ? 'w-[86%] h-[86%] max-h-[104px]' : 'w-[86%] h-[88%] max-h-[144px]'
            }`}
          />
        </button>
      </div>

      {/* Card Content Area */}
      <div className={`${compact ? 'p-2.5' : 'p-3.5 sm:p-4'} flex flex-col flex-1 justify-between`}>
        <button
          type="button"
          onClick={() => onOpenProduct(product)}
          className="text-left cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[9.5px] sm:text-[10px] font-extrabold uppercase tracking-[0.06em] text-[#074d1b]/85 dark:text-emerald-400 truncate">
              {product.category || product.brand || 'Karar Matab'}
            </span>
            {!compact && (
              <span className="inline-flex items-center gap-0.5 text-[10.5px] shrink-0 tabular-nums">
                <Star className="w-3 h-3 fill-[#d4a017] text-[#d4a017]" />
                <span className="font-bold text-gray-900 dark:text-gray-100">{ratingValue}</span>
                {reviewCount > 0 && (
                  <span className="text-gray-500 dark:text-gray-400">({reviewCount})</span>
                )}
              </span>
            )}
          </div>

          <h3
            className={`font-display font-bold text-gray-900 dark:text-white truncate mt-1 ${
              compact ? 'text-[12.5px]' : 'text-[14.5px] sm:text-[15px]'
            }`}
          >
            {product.name}
          </h3>
        </button>

        <div className={`${compact ? 'mt-2 pt-2' : 'mt-3 pt-3'} border-t border-gray-100 dark:border-emerald-900/60 flex items-center justify-between gap-2`}>
          <div className="flex flex-col leading-tight min-w-0 tabular-nums">
            <span
              className={`font-display font-extrabold text-gray-900 dark:text-emerald-300 truncate ${
                compact ? 'text-[13px]' : 'text-[15.5px]'
              }`}
            >
              {formatStorePrice(product.price, currency)}
            </span>
            {product.originalPrice && product.originalPrice > product.price && (
              <span className="text-[10.5px] font-semibold text-gray-400 line-through truncate mt-0.5">
                {formatStorePrice(product.originalPrice, currency)}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={(e) => {
              const imgEl = e.currentTarget.closest('[data-product-card]')?.querySelector('img') || e.currentTarget;
              const r = imgEl.getBoundingClientRect();
              onAddToCart(product, { left: r.left, top: r.top, width: r.width, height: r.height });
            }}
            className={`shrink-0 rounded-xl bg-[#054223] dark:bg-[#0b5c2f] text-white font-extrabold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 cursor-pointer ${
              compact ? 'px-2.5 py-1.5 text-[9.5px]' : 'px-3 py-2 text-[10.5px]'
            }`}
          >
            <ShoppingBag className={`${compact ? 'w-3 h-3' : 'w-3.5 h-3.5'} text-[#dcb555]`} />
            <span>{compact ? 'Add' : 'Quick Add'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
