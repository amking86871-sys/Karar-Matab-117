import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  Lock,
  MessageCircle,
  Minus,
  Package,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Tag,
  Trash2,
  Truck,
} from 'lucide-react';
import { motion } from 'motion/react';
import { Product, formatStorePrice } from '../data/products';
import { CartItem, OnlineOrderContext, PlacedOrder } from './StoreModals';
import { FlightSourceRect } from './FlyingProductOverlay';
import { validateCoupon } from '../lib/supabaseService';
import type { WcCartCoupon, WcCartTotals } from '../lib/woocommerceStoreApi';

export interface CartPageProps {
  items: CartItem[];
  orders: PlacedOrder[];
  savedItems: Product[];
  catalog: Product[];
  currency?: 'PKR' | 'USD' | 'AED';
  taxRatePercent?: number;
  freeDeliveryThreshold?: number;
  standardShippingFee?: number;
  justAddedProductName?: string | null;
  onDismissJustAdded?: () => void;
  wcActive?: boolean;
  wcCartTotals?: WcCartTotals | null;
  wcAppliedCoupons?: WcCartCoupon[];
  onApplyWcCoupon?: (code: string) => Promise<{ ok: boolean; error?: string }>;
  onRemoveWcCoupon?: (code: string) => Promise<{ ok: boolean; error?: string }>;
  onUpdateQty: (id: string, delta: number) => void;
  onRemove: (id: string) => void;
  onAddToCart: (product: Product, sourceRect?: FlightSourceRect) => void;
  onToggleSaveProduct: (product: Product) => void;
  onMoveSavedToCart: (product: Product) => void;
  onOpenProduct: (product: Product) => void;
  onBackHome: () => void;
  onProceedToCheckout: (appliedPromo?: string | null) => void;
  onOpenOnlineSend?: (ctx: OnlineOrderContext) => void;
  onTrackOrder: (orderId?: string) => void;
  onNotify: (msg: string) => void;
}

export function CartPage({
  items,
  orders,
  savedItems,
  catalog,
  currency = 'PKR',
  taxRatePercent = 0,
  freeDeliveryThreshold = 2000,
  standardShippingFee = 200,
  justAddedProductName = null,
  onDismissJustAdded,
  wcActive = false,
  wcCartTotals = null,
  wcAppliedCoupons = [],
  onApplyWcCoupon,
  onRemoveWcCoupon,
  onUpdateQty,
  onRemove,
  onAddToCart,
  onToggleSaveProduct,
  onMoveSavedToCart,
  onOpenProduct,
  onBackHome,
  onProceedToCheckout,
  onOpenOnlineSend,
  onTrackOrder,
  onNotify,
}: CartPageProps) {
  const [activeTab, setActiveTab] = useState<'bag' | 'saved' | 'orders'>('bag');
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<string | null>(null);
  const [customDiscountAmount, setCustomDiscountAmount] = useState<number | null>(null);
  const [promoError, setPromoError] = useState('');

  const bagCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const localSubtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  let localDiscount = customDiscountAmount != null ? customDiscountAmount : 0;
  if (customDiscountAmount == null) {
    if (appliedPromo === 'HIKMAT10') {
      localDiscount = Math.round(localSubtotal * 0.1);
    } else if (appliedPromo === 'KARAR200') {
      localDiscount = Math.min(localSubtotal, 200);
    }
  }

  const useWcTotals = Boolean(wcActive && wcCartTotals && items.length > 0 && wcCartTotals.subtotal > 0);
  const subtotal = useWcTotals ? wcCartTotals!.subtotal : localSubtotal;
  const discount = useWcTotals ? wcCartTotals!.discount : localDiscount;
  const discountedSubtotal = Math.max(0, subtotal - discount);
  const deliveryFee = useWcTotals
    ? wcCartTotals!.shipping
    : localSubtotal === 0
    ? 0
    : appliedPromo === 'FREESHIP' || localSubtotal >= freeDeliveryThreshold
    ? 0
    : standardShippingFee;
  const taxAmount = useWcTotals
    ? wcCartTotals!.tax
    : Math.round(discountedSubtotal * (Math.max(0, taxRatePercent) / 100));
  const total = useWcTotals ? wcCartTotals!.total : discountedSubtotal + deliveryFee + taxAmount;
  const remainingForFree = Math.max(0, freeDeliveryThreshold - subtotal);
  const progressPercent = Math.min(100, Math.round((subtotal / freeDeliveryThreshold) * 100));
  const activeCouponLabel =
    wcActive && wcAppliedCoupons.length > 0
      ? wcAppliedCoupons.map((c) => c.code).join(', ')
      : appliedPromo;

  const recommendedProducts = useMemo(() => {
    const cartIds = new Set(items.map((item) => item.id.split('::')[0]));
    return catalog
      .filter((p) => !cartIds.has(p.id) && p.wcInStock !== false && p.wcIsPurchasable !== false)
      .slice(0, 4);
  }, [catalog, items]);

  const applyPromoCode = async (rawCode: string) => {
    const code = rawCode.trim().toUpperCase();
    if (!code) {
      setPromoError('Please enter a promo code.');
      return;
    }
    if (wcActive && onApplyWcCoupon) {
      const res = await onApplyWcCoupon(code);
      if (res.ok) {
        setAppliedPromo(code);
        setPromoInput(code);
        setPromoError('');
        onNotify(`Coupon ${code} applied!`);
      } else {
        setPromoError(res.error || 'Coupon could not be applied.');
      }
      return;
    }
    const result = await validateCoupon(code, subtotal);
    if (result.valid) {
      setAppliedPromo(code);
      setCustomDiscountAmount(result.discountAmount);
      setPromoInput(code);
      setPromoError('');
      onNotify(result.message);
    } else {
      setCustomDiscountAmount(null);
      setPromoError(result.message || 'Invalid code. Try HIKMAT10, KARAR200, or FREESHIP.');
    }
  };

  const handleSaveFromCart = (item: CartItem) => {
    const matched = catalog.find((p) => p.id === item.id.split('::')[0]);
    const product: Product = matched ?? {
      id: item.id,
      name: item.name,
      subtitle: item.subtitle,
      price: item.price,
      originalPrice: item.originalPrice,
      image: item.image,
      category: 'Pure Herbal Care',
      description: item.customItems
        ? `Includes: ${item.customItems.join(', ')}`
        : `${item.name} — 100% pure Unani formulation by Karar Matab.`,
      benefits: ['100% Pure Botanicals', 'Cash on Delivery Nationwide'],
      section: 'bestselling-top',
    };
    onToggleSaveProduct(product);
  };

  const handleWhatsAppSummary = () => {
    const lines = items.map(
      (i) => `- ${i.name} x${i.quantity} (${formatStorePrice(i.price * i.quantity, currency)})`
    );
    const summaryText = `Assalam-o-Alaikum Karar Matab!\nOrder Summary:\n${lines.join('\n')}\nSubtotal: ${formatStorePrice(subtotal, currency)}${
      discount > 0 ? `\nPromo (${activeCouponLabel || 'Coupon'}): -${formatStorePrice(discount, currency)}` : ''
    }\nDelivery Charges: ${
      deliveryFee === 0 ? 'FREE' : formatStorePrice(deliveryFee, currency)
    }\nTotal Payable: ${formatStorePrice(total, currency)}`;

    if (onOpenOnlineSend) {
      onOpenOnlineSend({
        title: 'Order & Send on WhatsApp',
        defaultMessage: summaryText,
        items,
        total,
        clearCartOnPlace: true,
      });
    } else if (navigator.clipboard) {
      void navigator.clipboard.writeText(summaryText);
      onNotify('Order summary copied for WhatsApp!');
    }
  };

  return (
    <div className="min-h-[75vh] bg-[#f7faf7] dark:bg-[#08120d] py-6 sm:py-10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
        {/* Top Page Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-gray-200 dark:border-emerald-900/60 pb-5">
          <div>
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#074d1b] dark:text-[#dcb555] hover:underline cursor-pointer mb-2 whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Continue Shopping</span>
            </button>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#053519] dark:text-white tracking-tight">
              Your Shopping Cart
            </h1>
            <p className="text-xs sm:text-sm text-gray-600 dark:text-emerald-200/75 mt-1">
              Review your selected remedies, apply coupon codes, and proceed to secure checkout.
            </p>
          </div>

          {/* Interactive Tab Switcher */}
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-white dark:bg-[#0e1b14] border border-gray-200 dark:border-emerald-900/60 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setActiveTab('bag')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                activeTab === 'bag'
                  ? 'bg-[#054223] text-white'
                  : 'text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-[#13241b]'
              }`}
            >
              Cart ({bagCount})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('saved')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                activeTab === 'saved'
                  ? 'bg-[#054223] text-white'
                  : 'text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-[#13241b]'
              }`}
            >
              Saved ({savedItems.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('orders')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                activeTab === 'orders'
                  ? 'bg-[#054223] text-white'
                  : 'text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-[#13241b]'
              }`}
            >
              Orders ({orders.length})
            </button>
          </div>
        </div>

        {/* Instant Confirmation Strip when arriving via Add to Cart */}
        {justAddedProductName && items.length > 0 && activeTab === 'bag' && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3.5 rounded-xl bg-[#e9f8ee] dark:bg-[#0d2a19] border border-[#b6e4c7] dark:border-emerald-800/80"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <CheckCircle2 className="w-5 h-5 text-[#074d1b] dark:text-[#4ade80] shrink-0" />
              <p className="text-xs sm:text-sm text-[#053519] dark:text-emerald-100 truncate">
                Added to your cart: <strong className="font-bold">{justAddedProductName}</strong>
              </p>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={onBackHome}
                className="px-3.5 py-1.5 rounded-lg border border-[#074d1b]/30 dark:border-emerald-700 bg-white dark:bg-[#09150f] text-[#054223] dark:text-emerald-200 text-xs font-bold hover:bg-[#f2faf4] cursor-pointer whitespace-nowrap"
              >
                Add More Items
              </button>
              <button
                type="button"
                onClick={() => {
                  onDismissJustAdded?.();
                  onProceedToCheckout(appliedPromo);
                }}
                className="px-4 py-1.5 rounded-lg bg-[#054223] hover:bg-[#074d1b] text-white text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                Checkout Now
              </button>
            </div>
          </motion.div>
        )}

        {/* TAB 1: SHOPPING CART */}
        {activeTab === 'bag' && (
          <>
            {items.length === 0 ? (
              <div className="bg-white dark:bg-[#0e1b14] rounded-2xl border border-gray-200 dark:border-emerald-900/60 p-10 sm:p-14 text-center max-w-xl mx-auto">
                <div className="w-16 h-16 rounded-full bg-[#e8f5e3] dark:bg-emerald-950/70 text-[#074d1b] dark:text-[#4ade80] flex items-center justify-center mx-auto mb-4">
                  <ShoppingBag className="w-8 h-8" />
                </div>
                <h2 className="font-extrabold text-gray-900 dark:text-white text-lg mb-1.5">
                  Your herbal cart is empty
                </h2>
                <p className="text-sm text-gray-600 dark:text-gray-300 mb-6 leading-relaxed">
                  Explore pure Unani remedies, herbal oils, and immunity blends across our storefront.
                </p>
                <button
                  type="button"
                  onClick={onBackHome}
                  className="px-6 py-3 rounded-xl bg-[#054223] hover:bg-[#074d1b] text-white text-sm font-bold transition-colors cursor-pointer whitespace-nowrap"
                >
                  Browse Herbal Remedies
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-6 items-start">
                {/* Left Column: Delivery Progress, Item List, Promo Code */}
                <div className="space-y-4">
                  {/* Free Delivery Threshold Strip */}
                  <div className="bg-[#f8f1dc] dark:bg-[#19261b] px-5 py-3.5 rounded-xl border border-[#eadfc0] dark:border-emerald-900/60">
                    <div className="flex items-center gap-2 text-xs sm:text-sm font-medium text-[#1b3a22] dark:text-emerald-100">
                      <Truck className="w-4 h-4 text-[#074d1b] dark:text-[#dcb555] shrink-0" />
                      {subtotal >= freeDeliveryThreshold ? (
                        <span>
                          Congratulations! You unlocked <strong className="font-bold">FREE Delivery</strong> on orders over{' '}
                          {formatStorePrice(freeDeliveryThreshold, currency)}
                        </span>
                      ) : (
                        <span>
                          Add{' '}
                          <strong className="font-bold text-[#053519] dark:text-[#dcb555] tabular-nums">
                            {formatStorePrice(remainingForFree, currency)}
                          </strong>{' '}
                          more for Free Delivery over {formatStorePrice(freeDeliveryThreshold, currency)}
                        </span>
                      )}
                    </div>
                    <div className="mt-2.5 h-2 w-full rounded-full bg-[#e3d7b8] dark:bg-[#0c1811] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#074d1b] dark:bg-[#22c55e] transition-all duration-300"
                        style={{ width: `${progressPercent}%` }}
                      />
                    </div>
                  </div>

                  {/* Cart Line Items */}
                  <div className="space-y-3">
                    {items.map((item) => {
                      const baseId = item.id.split('::')[0];
                      const catalogMatch = catalog.find((p) => p.id === baseId);
                      const isSaved = savedItems.some((s) => s.id === baseId || s.id === item.id);
                      const atMaxStock = typeof item.maxStock === 'number' && item.maxStock > 0 && item.quantity >= item.maxStock;
                      return (
                        <div
                          key={item.id}
                          className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 sm:p-5 rounded-xl border border-gray-200 dark:border-emerald-900/60 bg-white dark:bg-[#0e1b14]"
                        >
                          <button
                            type="button"
                            onClick={() => catalogMatch && onOpenProduct(catalogMatch)}
                            className={`w-20 h-20 rounded-xl bg-[#fafafa] dark:bg-[#14251c] border border-gray-100 dark:border-emerald-900/40 p-2 flex items-center justify-center shrink-0 ${
                              catalogMatch ? 'cursor-pointer hover:border-[#074d1b]' : 'cursor-default'
                            }`}
                          >
                            <img
                              src={item.image}
                              alt={item.name}
                              referrerPolicy="no-referrer"
                              className="max-w-full max-h-full object-contain"
                            />
                          </button>

                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div className="min-w-0">
                                <h2 className="font-bold text-base text-gray-900 dark:text-white leading-snug">
                                  {item.name}
                                </h2>
                                {item.subtitle && (
                                  <p className="text-xs text-[#197254] dark:text-emerald-300 font-medium mt-0.5">
                                    {item.subtitle.startsWith('Pack:') ? item.subtitle : `Pack: ${item.subtitle}`}
                                  </p>
                                )}
                                {item.customItems && (
                                  <p className="text-xs text-[#197254] dark:text-emerald-300 font-medium mt-0.5">
                                    Includes: {item.customItems.join(' · ')}
                                  </p>
                                )}
                                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 tabular-nums">
                                  Unit price: {formatStorePrice(item.price, currency)}
                                  {item.originalPrice && item.originalPrice > item.price && (
                                    <span className="ml-2 line-through text-gray-400">
                                      {formatStorePrice(item.originalPrice, currency)}
                                    </span>
                                  )}
                                </p>
                              </div>

                              <span className="font-extrabold text-base text-[#054223] dark:text-[#dcb555] tabular-nums shrink-0">
                                {formatStorePrice(item.price * item.quantity, currency)}
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-3 mt-4 pt-3 border-t border-gray-100 dark:border-emerald-900/40">
                              {/* Quantity Stepper */}
                              <div className="inline-flex items-center border border-gray-200 dark:border-emerald-800 rounded-lg overflow-hidden bg-white dark:bg-[#09150f]">
                                <button
                                  type="button"
                                  onClick={() => onUpdateQty(item.id, -1)}
                                  aria-label="Decrease quantity"
                                  className="w-9 h-9 flex items-center justify-center text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-[#13241b] cursor-pointer"
                                >
                                  <Minus className="w-3.5 h-3.5" />
                                </button>
                                <span className="w-10 text-center text-sm font-bold text-gray-900 dark:text-white tabular-nums">
                                  {item.quantity}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (atMaxStock) {
                                      onNotify(`Maximum available stock reached for ${item.name}.`);
                                      return;
                                    }
                                    onUpdateQty(item.id, 1);
                                  }}
                                  aria-label="Increase quantity"
                                  className={`w-9 h-9 flex items-center justify-center text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-[#13241b] ${
                                    atMaxStock ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'
                                  }`}
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                </button>
                              </div>

                              <div className="flex items-center gap-3">
                                <button
                                  type="button"
                                  onClick={() => handleSaveFromCart(item)}
                                  className={`inline-flex items-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                                    isSaved
                                      ? 'text-[#dcb555]'
                                      : 'text-gray-600 dark:text-gray-300 hover:text-[#074d1b] dark:hover:text-[#dcb555]'
                                  }`}
                                >
                                  <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
                                  <span>{isSaved ? 'Saved' : 'Save for Later'}</span>
                                </button>
                                <span aria-hidden="true" className="text-gray-300 dark:text-emerald-800">|</span>
                                <button
                                  type="button"
                                  onClick={() => onRemove(item.id)}
                                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 dark:text-gray-400 hover:text-red-600 dark:hover:text-red-400 transition-colors cursor-pointer whitespace-nowrap"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>Remove</span>
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Promo Code Card */}
                  <div className="p-4 sm:p-5 rounded-xl border border-gray-200 dark:border-emerald-900/60 bg-white dark:bg-[#0e1b14] space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs font-bold text-[#054223] dark:text-emerald-200">
                        <Tag className="w-4 h-4 text-[#074d1b] dark:text-[#dcb555]" />
                        <span>Apply Promo Code</span>
                      </div>
                      {wcActive && wcAppliedCoupons.length > 0 ? (
                        <div className="flex flex-wrap items-center gap-2">
                          {wcAppliedCoupons.map((c) => (
                            <button
                              key={c.code}
                              type="button"
                              onClick={async () => {
                                if (!onRemoveWcCoupon) return;
                                const res = await onRemoveWcCoupon(c.code);
                                if (res.ok) {
                                  if (appliedPromo === c.code.toUpperCase()) {
                                    setAppliedPromo(null);
                                    setPromoInput('');
                                  }
                                  setPromoError('');
                                  onNotify(`Coupon ${c.code} removed.`);
                                } else {
                                  setPromoError(res.error || 'Could not remove coupon.');
                                }
                              }}
                              className="text-xs font-semibold text-red-600 hover:underline cursor-pointer"
                            >
                              Remove ({c.code})
                            </button>
                          ))}
                        </div>
                      ) : (
                        appliedPromo && (
                          <button
                            type="button"
                            onClick={() => {
                              setAppliedPromo(null);
                              setCustomDiscountAmount(null);
                              setPromoInput('');
                              setPromoError('');
                            }}
                            className="text-xs font-semibold text-red-600 hover:underline cursor-pointer"
                          >
                            Remove ({appliedPromo})
                          </button>
                        )
                      )}
                    </div>

                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={promoInput}
                        onChange={(e) => {
                          setPromoInput(e.target.value.toUpperCase());
                          if (promoError) setPromoError('');
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            void applyPromoCode(promoInput);
                          }
                        }}
                        placeholder={wcActive ? 'Enter WooCommerce coupon' : 'Enter code (e.g. HIKMAT10)'}
                        className="flex-1 min-w-0 px-3.5 py-2.5 text-xs border border-gray-300 dark:border-emerald-800 rounded-lg bg-white dark:bg-[#09150f] text-gray-900 dark:text-white tracking-wide placeholder:text-gray-400 focus:outline-none focus:border-[#074d1b]"
                      />
                      <button
                        type="button"
                        onClick={() => void applyPromoCode(promoInput)}
                        className="px-5 py-2.5 rounded-lg bg-[#054223] hover:bg-[#074d1b] text-white font-bold text-xs transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                      >
                        Apply
                      </button>
                    </div>

                    {promoError && <p className="text-xs text-red-600 dark:text-red-400 font-medium">{promoError}</p>}

                    {!wcActive && (
                      <div className="flex flex-wrap items-center gap-2">
                        {(['HIKMAT10', 'KARAR200', 'FREESHIP'] as const).map((code) => {
                          const isSelected = appliedPromo === code;
                          return (
                            <button
                              key={code}
                              type="button"
                              onClick={() => void applyPromoCode(code)}
                              className={`px-3 py-1 rounded-md border text-xs font-bold tracking-wide transition-colors cursor-pointer whitespace-nowrap ${
                                isSelected
                                  ? 'bg-[#e9f8e6] dark:bg-emerald-950 border-[#074d1b] text-[#054223] dark:text-[#dcb555]'
                                  : 'bg-white dark:bg-[#09150f] border-gray-200 dark:border-emerald-800 text-gray-700 dark:text-gray-200 hover:border-[#074d1b]'
                              }`}
                            >
                              {code}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                {/* Right Column: Sticky Order Summary */}
                <aside className="lg:sticky lg:top-24 rounded-2xl border border-gray-200 dark:border-emerald-900/60 bg-white dark:bg-[#0e1b14] p-5 sm:p-6 space-y-4">
                  <h2 className="font-extrabold text-base text-[#053519] dark:text-white tracking-tight">
                    Order Summary
                  </h2>

                  <div className="space-y-2.5 text-sm border-t border-gray-100 dark:border-emerald-900/40 pt-4">
                    <div className="flex justify-between text-gray-600 dark:text-gray-300">
                      <span>Subtotal ({bagCount} {bagCount === 1 ? 'item' : 'items'})</span>
                      <span className="font-semibold text-gray-900 dark:text-white tabular-nums">
                        {formatStorePrice(subtotal, currency)}
                      </span>
                    </div>
                    {discount > 0 && (
                      <div className="flex justify-between text-[#074d1b] dark:text-emerald-400">
                        <span>Discount ({activeCouponLabel || 'Coupon'})</span>
                        <span className="font-semibold tabular-nums">- {formatStorePrice(discount, currency)}</span>
                      </div>
                    )}
                    {taxAmount > 0 && (
                      <div className="flex justify-between text-gray-600 dark:text-gray-300">
                        <span>Estimated Tax ({taxRatePercent}%)</span>
                        <span className="font-semibold text-gray-900 dark:text-white tabular-nums">
                          {formatStorePrice(taxAmount, currency)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between text-gray-600 dark:text-gray-300">
                      <span>Delivery Charges</span>
                      <span className="font-semibold text-gray-900 dark:text-white tabular-nums">
                        {deliveryFee === 0 ? 'FREE' : formatStorePrice(deliveryFee, currency)}
                      </span>
                    </div>
                    <div className="flex justify-between items-baseline text-base font-extrabold text-gray-900 dark:text-white pt-3 border-t border-gray-200 dark:border-emerald-900">
                      <span>Total Payable</span>
                      <span className="text-xl text-[#054223] dark:text-[#dcb555] tabular-nums">
                        {formatStorePrice(total, currency)}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => onProceedToCheckout(appliedPromo)}
                      className="btn-sheen w-full py-3.5 px-4 rounded-xl bg-[#054223] hover:bg-[#074d1b] text-white font-bold text-sm transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Proceed to Checkout
                    </button>

                    <button
                      type="button"
                      onClick={handleWhatsAppSummary}
                      className="btn-sheen w-full py-3 px-4 rounded-xl bg-[#1ec856] hover:bg-[#19b34a] text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <MessageCircle className="w-4 h-4 shrink-0" />
                      <span>Order &amp; Send on WhatsApp</span>
                    </button>

                    <button
                      type="button"
                      onClick={onBackHome}
                      className="w-full py-2.5 px-4 rounded-xl border border-gray-200 dark:border-emerald-800 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-[#13241b] font-semibold text-xs transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Continue Shopping
                    </button>
                  </div>

                  <div className="pt-3 border-t border-gray-100 dark:border-emerald-900/40 flex items-center justify-between text-[11px] text-gray-500 dark:text-gray-400">
                    <span className="inline-flex items-center gap-1">
                      <Lock className="w-3.5 h-3.5 text-[#074d1b] dark:text-emerald-400" />
                      Secure Checkout
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#074d1b] dark:text-emerald-400" />
                      Pure Unani Remedies
                    </span>
                  </div>
                </aside>
              </div>
            )}

            {/* Quick Recommended Herbal Remedies */}
            {recommendedProducts.length > 0 && (
              <section className="pt-6 border-t border-gray-200 dark:border-emerald-900/60 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-extrabold text-[#053519] dark:text-white">
                    Frequently Paired Remedies
                  </h2>
                  <button
                    type="button"
                    onClick={onBackHome}
                    className="text-xs font-bold text-[#074d1b] dark:text-[#dcb555] hover:underline cursor-pointer whitespace-nowrap"
                  >
                    View Full Store
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  {recommendedProducts.map((prod) => (
                    <div
                      key={prod.id}
                      className="rounded-xl border border-gray-200 dark:border-emerald-900/60 bg-white dark:bg-[#0e1b14] p-3.5 flex flex-col justify-between gap-3"
                    >
                      <div>
                        <button
                          type="button"
                          onClick={() => onOpenProduct(prod)}
                          className="w-full h-32 rounded-lg bg-[#fafafa] dark:bg-[#14251c] p-2 flex items-center justify-center cursor-pointer mb-3"
                        >
                          <img
                            src={prod.image}
                            alt={prod.name}
                            referrerPolicy="no-referrer"
                            className="max-w-full max-h-full object-contain"
                          />
                        </button>
                        <p className="text-[11px] font-semibold text-gray-500 dark:text-emerald-300/75 truncate">
                          {prod.category}
                        </p>
                        <button
                          type="button"
                          onClick={() => onOpenProduct(prod)}
                          className="text-left font-bold text-sm text-gray-900 dark:text-white hover:text-[#074d1b] line-clamp-2 mt-0.5 cursor-pointer"
                        >
                          {prod.name}
                        </button>
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-gray-100 dark:border-emerald-900/40">
                        <span className="font-extrabold text-sm text-[#054223] dark:text-[#dcb555] tabular-nums">
                          {formatStorePrice(prod.price, currency)}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            const rect = e.currentTarget.getBoundingClientRect();
                            onAddToCart(prod, {
                              left: rect.left,
                              top: rect.top,
                              width: rect.width,
                              height: rect.height,
                            });
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[#054223] hover:bg-[#074d1b] text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                        >
                          + Add
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </>
        )}

        {/* TAB 2: SAVED ITEMS */}
        {activeTab === 'saved' && (
          <div className="bg-white dark:bg-[#0e1b14] rounded-2xl border border-gray-200 dark:border-emerald-900/60 p-6">
            {savedItems.length === 0 ? (
              <div className="text-center py-12">
                <Bookmark className="w-10 h-10 text-[#074d1b] dark:text-[#dcb555] mx-auto mb-3" />
                <p className="font-bold text-gray-900 dark:text-white text-base mb-1">
                  No saved remedies yet
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">
                  Save any item from your cart or product page to keep it ready for later.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('bag')}
                  className="px-5 py-2.5 rounded-lg bg-[#054223] text-white text-xs font-bold hover:bg-[#074d1b] cursor-pointer"
                >
                  Back to Cart
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {savedItems.map((product) => (
                  <div
                    key={product.id}
                    className="flex gap-4 p-4 rounded-xl border border-gray-200 dark:border-emerald-900/50 bg-white dark:bg-[#09150f]"
                  >
                    <div className="w-16 h-16 rounded-lg bg-[#fafafa] dark:bg-[#14251c] border border-gray-100 dark:border-emerald-900/40 p-1.5 flex items-center justify-center shrink-0">
                      <img
                        src={product.image}
                        alt={product.name}
                        referrerPolicy="no-referrer"
                        className="max-w-full max-h-full object-contain"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-sm text-gray-900 dark:text-white truncate">{product.name}</h3>
                      <p className="font-extrabold text-sm text-[#054223] dark:text-[#dcb555] mt-1 tabular-nums">
                        {formatStorePrice(product.price, currency)}
                      </p>
                      <div className="flex items-center gap-2 mt-3">
                        <button
                          type="button"
                          onClick={() => {
                            onMoveSavedToCart(product);
                            setActiveTab('bag');
                          }}
                          className="px-3.5 py-1.5 rounded-lg bg-[#054223] hover:bg-[#074d1b] text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                        >
                          Move to Cart
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleSaveProduct(product)}
                          className="px-3 py-1.5 rounded-lg border border-gray-200 dark:border-emerald-800 text-gray-600 dark:text-gray-300 hover:text-red-600 text-xs font-semibold cursor-pointer whitespace-nowrap"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: RECENT ORDERS */}
        {activeTab === 'orders' && (
          <div className="bg-white dark:bg-[#0e1b14] rounded-2xl border border-gray-200 dark:border-emerald-900/60 p-6">
            {orders.length === 0 ? (
              <div className="text-center py-12">
                <Package className="w-10 h-10 text-[#074d1b] dark:text-[#dcb555] mx-auto mb-3" />
                <p className="font-bold text-gray-900 dark:text-white text-base mb-1">
                  No orders placed yet
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">
                  Once you place an order, you can track its live status here.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('bag')}
                  className="px-5 py-2.5 rounded-lg bg-[#054223] text-white text-xs font-bold hover:bg-[#074d1b] cursor-pointer"
                >
                  Return to Cart
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {orders.map((ord) => (
                  <div
                    key={ord.orderId}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border border-gray-200 dark:border-emerald-900/50 bg-white dark:bg-[#09150f]"
                  >
                    <div>
                      <p className="font-bold text-sm text-gray-900 dark:text-white">
                        Order #{ord.orderId}
                        <span className="ml-2 text-xs font-semibold text-[#074d1b] dark:text-emerald-300">
                          · {ord.status}
                        </span>
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                        {ord.city} · {ord.items.reduce((s, it) => s + it.quantity, 0)} items ·{' '}
                        <span className="font-bold text-gray-800 dark:text-gray-200 tabular-nums">
                          {formatStorePrice(ord.total, currency)}
                        </span>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onTrackOrder(ord.orderId)}
                      className="px-4 py-2 rounded-lg border border-[#074d1b] text-[#074d1b] dark:text-[#dcb555] dark:border-[#dcb555]/50 hover:bg-[#f2faf4] dark:hover:bg-[#13241b] text-xs font-bold cursor-pointer whitespace-nowrap self-start sm:self-auto"
                    >
                      Track Order
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
