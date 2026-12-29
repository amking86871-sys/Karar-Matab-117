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
      className="relative rounded-xl bg-white dark:bg-[#0D2112] shadow-[0_2px_12px_rgba(0,0,0,0.06)] flex flex-col justify-between h-full p-2.5"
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
          className={`absolute top-2.5 right-2.5 z-10 w-7 h-7 rounded-full flex items-center justify-center cursor-pointer shadow-xs ${
            isSaved ? 'bg-[#EFF9EE] text-[#024414]' : 'bg-white/95 text-gray-500'
          }`}
        >
          <Heart className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
        </button>
      )}

      {/* Clickable product image + title + price */}
      <button
        type="button"
        onClick={() => onOpenProduct(product)}
        className="text-left cursor-pointer flex-1 flex flex-col"
      >
        <div
          className={`relative w-full overflow-hidden rounded-lg bg-[#f4f5f6] dark:bg-[#1a2e23] flex items-center justify-center p-1.5 ${
            compact ? 'h-[92px]' : 'h-[118px] sm:h-[126px]'
          }`}
        >
          {badgeLabel && (
            <span
              className={`absolute top-1.5 left-1.5 z-10 rounded-md text-white text-[9px] font-bold uppercase tracking-wide px-1.5 py-0.5 leading-none shadow-xs ${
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
            className={`w-[86%] h-[88%] object-contain object-center mix-blend-multiply dark:mix-blend-normal ${
              isOutOfStock ? 'opacity-60 grayscale-[35%]' : ''
            }`}
          />
        </div>

        <div className="mt-2 flex items-center justify-between gap-1">
          <span className="text-[9.5px] font-bold uppercase tracking-wide text-[#033F12]/75 dark:text-emerald-400 truncate">
            {product.category || product.brand || 'Karar Matab'}
          </span>
          {(product.reviewCount ?? 0) > 0 && (
            <span className="inline-flex items-center gap-0.5 text-[10px] shrink-0 tabular-nums text-gray-600 dark:text-gray-300">
              <Star className="w-2.5 h-2.5 fill-[#d4a017] text-[#d4a017]" />
              <span className="font-bold">{(product.rating || 4.8).toFixed(1)}</span>
            </span>
          )}
        </div>

        <h3
          className={`font-display font-bold text-[#142314] dark:text-white line-clamp-1 mt-0.5 ${
            compact ? 'text-[11.5px]' : 'text-[13px]'
          }`}
        >
          {product.name}
        </h3>

        <div className="mt-1 flex flex-wrap items-baseline gap-1.5 tabular-nums">
          <span
            className={`font-extrabold text-[#033F12] dark:text-emerald-300 ${
              compact ? 'text-[12px]' : 'text-[14px]'
            }`}
          >
            {formatStorePrice(product.price, currency)}
          </span>
          {product.originalPrice && product.originalPrice > product.price && (
            <span className="text-[10.5px] text-gray-400 line-through">
              {formatStorePrice(product.originalPrice, currency)}
            </span>
          )}
        </div>
      </button>

      {/* Bottom Action Row (+ Add green + Buy yellow) matching kararmatab370.vercel.app */}
      <div className="mt-2.5 flex items-center gap-1.5">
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
          className={`flex-1 rounded-md text-white font-bold inline-flex items-center justify-center gap-1 ${
            isOutOfStock
              ? 'bg-gray-400 cursor-not-allowed opacity-75'
              : 'bg-[#033F12] cursor-pointer'
          } ${compact ? 'py-1.5 text-[10.5px]' : 'py-1.5 text-[11.5px]'}`}
        >
          <ShoppingBag className={`w-3 h-3 ${isOutOfStock ? 'text-white' : 'text-[#FCE014]'}`} />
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
          className={`shrink-0 rounded-md font-extrabold ${
            isOutOfStock
              ? 'bg-gray-200 text-gray-500 cursor-not-allowed'
              : 'bg-[#FCE014] text-[#142314] cursor-pointer'
          } ${compact ? 'px-2.5 py-1.5 text-[10.5px]' : 'px-3 py-1.5 text-[11.5px]'}`}
        >
          {isVariable ? 'View' : 'Buy'}
        </button>
      </div>
    </div>
  );
}
