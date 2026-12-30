import React from 'react';
import { Product } from '../data/products';
import type { FlightSourceRect } from './FlyingProductOverlay';

export function StoreProductCard({
  product,
  onOpenProduct,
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
  return (
    <button
      type="button"
      data-product-card="true"
      onClick={() => onOpenProduct(product)}
      className={`group w-full text-left cursor-pointer rounded-2xl bg-white dark:bg-[#0D2112] shadow-[0_6px_24px_rgba(3,63,18,0.08)] hover:shadow-[0_10px_28px_rgba(3,63,18,0.14)] transition-shadow flex flex-col h-full ${
        compact ? 'p-3' : 'p-4 sm:p-5'
      }`}
    >
      <div
        className={`relative w-full overflow-hidden rounded-xl bg-[#f4f5f6] dark:bg-[#1a2e23] flex items-center justify-center p-2 ${
          compact ? 'h-[120px]' : 'h-[180px] sm:h-[200px]'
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
        className={`font-display font-bold text-[#142314] dark:text-white line-clamp-2 mt-3 text-center ${
          compact ? 'text-[13.5px] leading-snug' : 'text-[16.5px] leading-snug'
        }`}
      >
        {product.name}
      </h3>
    </button>
  );
}
