import React from 'react';
import { Heart, ShoppingBag, Star } from 'lucide-react';
import { Product, formatStorePrice } from '../data/products';
import type { FlightSourceRect } from './FlyingProductOverlay';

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
  onAddToCart: (p: Product, rect?: FlightSourceRect) => void;
  onBuyNow?: (p: Product, rect?: FlightSourceRect) => void;
  isSaved?: boolean;
  onToggleSave?: (p: Product, rect?: FlightSourceRect) => void;
  compact?: boolean;
}) {
  const discountPct =
    product.originalPrice && product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : 0;
  const isOutOfStock =
    product.wcInStock === false ||
    product.wcIsPurchasable === false ||
    (typeof product.stock === 'number' && product.stock <= 0);
  const isVariable = product.productType === 'variable' && Boolean(product.wcProductId);
  const badgeLabel = isOutOfStock
    ? 'Out of Stock'
    : discountPct > 0
    ? `${discountPct}% OFF`
    : product.badge || '';

  return (
    <div
      data-product-card="true"
      className={`relative rounded-2xl bg-white dark:bg-[#0D2112] shadow-[0_6px_24px_rgba(3,63,18,0.08)] flex flex-col justify-between h-full ${
        compact ? 'p-3' : 'p-4 sm:p-5'
      }`}
    >
      {/* Top-right wishlist heart */}
      {onToggleSave && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            const imgEl = e.currentTarget.closest('[data-product-card]')?.querySelector('img') || e.currentTarget;
            const r = imgEl.getBoundingClientRect();
            onToggleSave(product, { left: r.left, top: r.top, width: r.width, height: r.height });
          }}
          aria-label={isSaved ? 'Remove from wishlist' : 'Add to wishlist'}
          className={`absolute top-2.5 right-2.5 z-10 w-8 h-8 rounded-full flex items-center justify-center cursor-pointer shadow-xs ${
            isSaved ? 'bg-[#EFF9EE] text-[#024414]' : 'bg-white/95 text-gray-500'
          }`}
        >
          <Heart className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
        </button>
      )}

      {/* Clickable product image + title + price */}
      <button
        type="button"
        onClick={() => onOpenProduct(product)}
        className="text-left cursor-pointer flex-1 flex flex-col"
      >
        <div
          className={`relative w-full overflow-hidden rounded-xl bg-[#f4f5f6] dark:bg-[#1a2e23] flex items-center justify-center p-2 ${
            compact ? 'h-[104px]' : 'h-[164px] sm:h-[182px]'
          }`}
        >
          {badgeLabel && (
            <span
              className={`absolute top-2 left-2 z-10 rounded-md text-white text-[10.5px] font-bold uppercase tracking-wide px-2 py-0.5 leading-none shadow-xs ${
                isOutOfStock ? 'bg-gray-700' : 'bg-[#c93b3b]'
              }`}
            >
              {badgeLabel}
            </span>
          )}
          <img
            src={product.image}
            alt={product.name}
            loading="lazy"
            className={`w-[88%] h-[90%] object-contain object-center mix-blend-multiply dark:mix-blend-normal ${
              isOutOfStock ? 'opacity-60 grayscale-[35%]' : ''
            }`}
          />
        </div>

        <div className="mt-3 flex items-center justify-between gap-1">
          <span className="text-[11px] font-bold uppercase tracking-wide text-[#033F12]/75 dark:text-emerald-400 truncate">
            {product.category || product.brand || 'Karar Matab'}
          </span>
          {(product.reviewCount ?? 0) > 0 && (
            <span className="inline-flex items-center gap-0.5 text-[11.5px] shrink-0 tabular-nums text-gray-600 dark:text-gray-300">
              <Star className="w-3 h-3 fill-[#d4a017] text-[#d4a017]" />
              <span className="font-bold">{(product.rating || 4.8).toFixed(1)}</span>
            </span>
          )}
        </div>

        <h3
          className={`font-display font-bold text-[#142314] dark:text-white line-clamp-1 mt-1 ${
            compact ? 'text-[13px]' : 'text-[16.5px]'
          }`}
        >
          {product.name}
        </h3>

        <div className="mt-1.5 flex flex-wrap items-baseline gap-2 tabular-nums">
          <span
            className={`font-extrabold text-[#033F12] dark:text-emerald-300 ${
              compact ? 'text-[13.5px]' : 'text-[18.5px]'
            }`}
          >
            {formatStorePrice(product.price, currency)}
          </span>
          {product.originalPrice && product.originalPrice > product.price && (
            <span className="text-[13px] text-gray-400 line-through">
              {formatStorePrice(product.originalPrice, currency)}
            </span>
          )}
        </div>
      </button>

      {/* Bottom Action Row (+ Add green + Buy yellow) matching kararmatab370.vercel.app */}
      <div className="mt-3.5 flex items-center gap-2">
        <button
          type="button"
          disabled={isOutOfStock}
          onClick={(e) => {
            if (isOutOfStock) return;
            if (isVariable) {
              onOpenProduct(product);
              return;
            }
            const imgEl = e.currentTarget.closest('[data-product-card]')?.querySelector('img') || e.currentTarget;
            const r = imgEl.getBoundingClientRect();
            onAddToCart(product, { left: r.left, top: r.top, width: r.width, height: r.height });
          }}
          className={`flex-1 rounded-lg text-white font-bold inline-flex items-center justify-center gap-1.5 ${
            isOutOfStock
              ? 'bg-gray-400 cursor-not-allowed opacity-75'
              : 'bg-[#033F12] hover:bg-[#074d1b] cursor-pointer transition-colors'
          } ${compact ? 'py-2 text-[12px]' : 'py-2.5 text-[14px]'}`}
        >
          <ShoppingBag className={`w-4 h-4 ${isOutOfStock ? 'text-white' : 'text-[#FCE014]'}`} />
          <span>{isOutOfStock ? 'Out of Stock' : isVariable ? 'Options' : '+ Add'}</span>
        </button>
        <button
          type="button"
          disabled={isOutOfStock}
          onClick={(e) => {
            if (isOutOfStock) return;
            if (isVariable) {
              onOpenProduct(product);
              return;
            }
            const imgEl = e.currentTarget.closest('[data-product-card]')?.querySelector('img') || e.currentTarget;
            const r = imgEl.getBoundingClientRect();
            if (onBuyNow) {
              onBuyNow(product, { left: r.left, top: r.top, width: r.width, height: r.height });
            } else {
              onOpenProduct(product);
            }
          }}
          className={`shrink-0 rounded-lg font-extrabold ${
            isOutOfStock
              ? 'bg-gray-200 text-gray-500 cursor-not-allowed'
              : 'bg-[#FCE014] hover:bg-[#f0d30e] text-[#142314] cursor-pointer transition-colors'
          } ${compact ? 'px-3 py-2 text-[12px]' : 'px-4 py-2.5 text-[14px]'}`}
        >
          {isVariable ? 'View' : 'Buy'}
        </button>
      </div>
    </div>
  );
}
