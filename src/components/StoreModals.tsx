import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import {
  X,
  Plus,
  Minus,
  Trash2,
  ShoppingBag,
  CheckCircle2,
  MessageCircle,
  Truck,
  PackageCheck,
  Sparkles,
  UserCheck,
  ShieldCheck,
  Tag,
  Bookmark,
  Heart,
  Package,
  ArrowLeft,
  ArrowRight,
  Check,
  Lock,
  Leaf,
  RotateCcw,
  CreditCard,
  Banknote,
  Smartphone,
  Loader2,
  ExternalLink,
} from 'lucide-react';
import {
  formatPaymentMethodLabel,
  sanitizeStreetAddress,
  type WcCartTotals,
  type WcShippingRate,
  type WcCartCoupon,
} from '../lib/woocommerceStoreApi';
import {
  BASKET_PICK_OPTIONS,
  BasketDeal,
  HEALTH_CATEGORIES,
  Product,
  formatStorePrice,
} from '../data/products';
import type { SavedCustomerAddress } from './CustomerDashboardPage';
import { EASE_PREMIUM } from './MotionPrimitives';
import { FlightSourceRect, useRollingPrice } from './FlyingProductOverlay';
import { LivePackageTrackerCard } from './LivePackageTrackerCard';
import { ThermalReceiptPrinter } from './ThermalReceiptPrinter';
import { SendAnimatedButton } from './SendAnimatedButton';
import { supabase } from '../lib/supabase';
import {
  validateCoupon,
  CategoryRecord,
  submitContactMessage,
  trackSupabaseOrder,
} from '../lib/supabaseService';

export interface CartItem {
  id: string;
  name: string;
  subtitle?: string;
  price: number;
  originalPrice?: number;
  image: string;
  quantity: number;
  customItems?: string[];
  wcProductId?: number;
  wcVariationId?: number;
  wcVariationLabel?: string;
  wcAttributes?: Array<{ attribute: string; value: string }>;
  wcCartItemKey?: string;
  maxStock?: number;
}

export interface PlacedOrder {
  orderId: string;
  wcOrderId?: number;
  wcOrderKey?: string;
  wcStatus?: string;
  source?: 'woocommerce' | 'supabase' | 'local';
  currency?: string;
  paymentMethodId?: string;
  paymentRedirectUrl?: string;
  customerName: string;
  phone: string;
  email?: string;
  country?: string;
  state?: string;
  postalCode?: string;
  address: string;
  addressLine2?: string;
  billingAddress?: string;
  city: string;
  shippingMethod?: string;
  paymentMethod?: string;
  subtotal?: number;
  discount?: number;
  tax?: number;
  shippingFee?: number;
  couponCode?: string;
  items: CartItem[];
  total: number;
  createdAt: string;
  updatedAt?: string;
  trackingNumber?: string;
  courierPartner?: string;
  notes?: string;
  awaitingConfirmation?: boolean;
  status:
    | 'Confirmed'
    | 'Preparing Herbal Pack'
    | 'Dispatched'
    | 'Delivered'
    | 'Cancelled'
    | 'Pending payment'
    | 'Processing'
    | 'On hold'
    | 'Completed'
    | 'Refunded'
    | 'Failed';
}

export interface OnlineOrderContext {
  title?: string;
  defaultMessage: string;
  items?: CartItem[];
  total?: number;
  clearCartOnPlace?: boolean;
}

export function normalizeWhatsAppDigits(raw: string, fallback = '923097668510') {
  const digits = raw.replace(/[^0-9]/g, '');
  if (!digits) return fallback;
  if (digits.startsWith('0') && digits.length === 11) {
    return `92${digits.slice(1)}`;
  }
  return digits;
}

export function buildWhatsAppOrderUrl(text: string, recipientPhone = '923097668510') {
  const phoneDigits = normalizeWhatsAppDigits(recipientPhone);
  return `https://wa.me/${phoneDigits}?text=${encodeURIComponent(text)}`;
}

export function launchWhatsAppLink(url: string) {
  try {
    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } catch {
    // Fallback handled by explicit clickable link inside modal
  }
}

/* -------------------------------------------------------------------------- */
/*                      ONLINE / WHATSAPP ORDER MODAL                         */
/* -------------------------------------------------------------------------- */
export function OnlineOrderModal({
  context,
  onClose,
  onPlaceOrder,
  onNotify,
  onOpenPaymentPage,
}: {
  context: OnlineOrderContext | null;
  onClose: () => void;
  onPlaceOrder: (
    order: Omit<PlacedOrder, 'orderId' | 'createdAt' | 'status'>,
    clearCart?: boolean
  ) => PlacedOrder | Promise<PlacedOrder | null>;
  onNotify: (msg: string) => void;
  onOpenPaymentPage?: (draft: {
    method: 'jazzcash' | 'easypaisa' | 'bank' | 'card';
    name: string;
    phone: string;
    city: string;
    address: string;
    total?: number;
    items?: CartItem[];
    clearCartOnPlace?: boolean;
  }) => void;
}) {
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [city, setCity] = useState('');
  const [recipientPhone, setRecipientPhone] = useState('+92 309 7668510');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [sentResult, setSentResult] = useState<{
    waUrl: string;
    orderId?: string;
    phone: string;
    recipient: string;
  } | null>(null);

  React.useEffect(() => {
    if (!context) return;
    setError('');
    setIsSending(false);
    setSentResult(null);
    setMessage(context.defaultMessage);
    setRecipientPhone('+92 309 7668510');
    try {
      const raw = localStorage.getItem('karar_matab_checkout_info');
      if (raw) {
        const parsed = JSON.parse(raw);
        setCustomerPhone(parsed.phone || '');
        setCustomerName(parsed.name || '');
        setCity(parsed.city || '');
      }
    } catch {
      // ignore storage errors
    }
  }, [context]);

  const handleSendNow = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSending) return;
    const digits = customerPhone.replace(/[^0-9]/g, '');
    if (digits.length < 7) {
      setError('Please enter a valid mobile / WhatsApp number (e.g. 03XX-XXXXXXX).');
      return;
    }
    setError('');
    setIsSending(true);

    const cleanPhone = customerPhone.trim();
    const cleanName = customerName.trim() || 'Online Customer';
    const cleanCity = city.trim() || 'Pakistan';

    try {
      const raw = localStorage.getItem('karar_matab_checkout_info');
      const existing = raw ? JSON.parse(raw) : {};
      localStorage.setItem(
        'karar_matab_checkout_info',
        JSON.stringify({
          ...existing,
          phone: cleanPhone,
          name: customerName.trim() || existing.name || '',
          city: city.trim() || existing.city || '',
        })
      );
    } catch {
      // ignore storage errors
    }

    let placedOrderId: string | undefined;
    if (context?.items && context.items.length > 0) {
      const computedTotal =
        typeof context.total === 'number'
          ? context.total
          : context.items.reduce((sum, i) => sum + i.price * i.quantity, 0);
      const created = await Promise.resolve(
        onPlaceOrder(
          {
            customerName: cleanName,
            phone: cleanPhone,
            city: cleanCity,
            address: `Online WhatsApp Order (${cleanCity})`,
            items: context.items,
            total: computedTotal,
          },
          context.clearCartOnPlace ?? true
        )
      );
      if (!created) {
        setIsSending(false);
        setError('Order could not be placed. Please check stock and try again.');
        return;
      }
      placedOrderId = created.orderId;
    }

    const detailsLines = [
      message.trim(),
      '',
      `Customer Mobile: ${cleanPhone}`,
      customerName.trim() ? `Name: ${customerName.trim()}` : '',
      city.trim() ? `City: ${city.trim()}` : '',
      placedOrderId ? `Order ID: #${placedOrderId}` : '',
    ].filter(Boolean);

    const finalMessage = detailsLines.join('\n');
    const waUrl = buildWhatsAppOrderUrl(finalMessage, recipientPhone);

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(finalMessage);
      }
    } catch {
      // ignore clipboard errors
    }

    await new Promise((resolve) => window.setTimeout(resolve, 920));
    launchWhatsAppLink(waUrl);
    setIsSending(false);
    setSentResult({
      waUrl,
      orderId: placedOrderId,
      phone: cleanPhone,
      recipient: recipientPhone.trim() || '+92 309 7668510',
    });
    onNotify(
      placedOrderId
        ? `Order #${placedOrderId} saved & sending to WhatsApp now!`
        : 'Number added & sending your message on WhatsApp now!'
    );
  };

  return (
    <AnimatePresence>
      {context && (
        <motion.div
          key="online-order-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-[2px]"
          onClick={onClose}
        >
          <motion.div
            key="online-order-dialog"
            initial={{ opacity: 0, scale: 0.94, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ duration: 0.26, ease: EASE_PREMIUM }}
            className="bg-white dark:bg-[#0e1b14] rounded-2xl max-w-md w-full overflow-hidden shadow-2xl border border-gray-200 dark:border-emerald-900 max-h-[94vh] max-h-[94dvh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#054223] text-white px-5 py-4 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-[#1db344] text-white flex items-center justify-center shrink-0">
                  <MessageCircle className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-sm sm:text-base leading-tight">
                    {context.title || 'Online Order & Instant Send'}
                  </h3>
                  <p className="text-[11px] text-green-200">
                    Add your number and send immediately on WhatsApp
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="p-1 rounded-full hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {sentResult ? (
              <div className="p-6 text-center space-y-4 overflow-y-auto">
                <div className="w-12 h-12 rounded-full bg-[#e6f3ea] text-[#1db344] flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <div>
                  <h4 className="font-extrabold text-lg text-[#054223]">
                    {sentResult.orderId
                      ? `Order #${sentResult.orderId} Sent!`
                      : 'Ready & Sending on WhatsApp!'}
                  </h4>
                  <p className="text-xs text-gray-600 mt-1 leading-relaxed">
                    Your number <strong className="text-gray-900">{sentResult.phone}</strong> has been added and your message was launched to{' '}
                    <strong className="text-gray-900">{sentResult.recipient}</strong>.
                  </p>
                </div>

                <div className="flex flex-col gap-2.5 pt-1">
                  <a
                    href={sentResult.waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-sheen w-full py-2.5 px-4 rounded-xl bg-[#1db344] hover:bg-[#189b39] text-white font-bold text-sm inline-flex items-center justify-center gap-2"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Open WhatsApp Now</span>
                  </a>
                  <button
                    type="button"
                    onClick={onClose}
                    className="w-full py-2.5 px-4 rounded-xl border border-gray-200 text-gray-700 hover:bg-gray-50 font-bold text-xs cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSendNow} className="p-5 space-y-3.5 overflow-y-auto">
                {context.items && context.items.length > 0 && (
                  <div className="p-3 rounded-xl bg-[#f4faf5] border border-[#cde6d1] text-xs space-y-1.5">
                    <div className="flex items-center justify-between font-bold text-[#054223]">
                      <span>Order Items ({context.items.reduce((s, i) => s + i.quantity, 0)})</span>
                      <span className="tabular-nums">
                        Rs.{' '}
                        {(
                          context.total ??
                          context.items.reduce((s, i) => s + i.price * i.quantity, 0)
                        ).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-600 line-clamp-2">
                      {context.items.map((i) => `${i.name} x${i.quantity}`).join(', ')}
                    </p>
                  </div>
                )}

                {error && (
                  <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                    {error}
                  </p>
                )}

                <div>
                  <label className="block text-xs font-bold text-gray-800 mb-1">
                    Your Mobile / WhatsApp Number *
                  </label>
                  <input
                    type="tel"
                    required
                    autoFocus
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="03XX-XXXXXXX"
                    className="w-full px-3.5 py-2.5 text-sm border border-[#074d1b]/40 rounded-xl focus:outline-none focus:border-[#074d1b] focus:ring-2 focus:ring-[#074d1b]/15 font-medium"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                      Your Name (Optional)
                    </label>
                    <input
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Full name"
                      className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg focus:outline-none focus:border-[#074d1b]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                      City (Optional)
                    </label>
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Lahore, Karachi..."
                      className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg focus:outline-none focus:border-[#074d1b]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                    Send To WhatsApp Number
                  </label>
                  <input
                    type="tel"
                    value={recipientPhone}
                    onChange={(e) => setRecipientPhone(e.target.value)}
                    placeholder="+92 309 7668510"
                    className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg bg-[#fafafa] focus:bg-white focus:outline-none focus:border-[#074d1b]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                    Order / Message Details
                  </label>
                  <textarea
                    rows={3}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg focus:outline-none focus:border-[#074d1b]"
                  />
                </div>

                <SendAnimatedButton
                  type="submit"
                  fullWidth
                  variant="whatsapp"
                  size="md"
                  label="Add Number & Send Right Now"
                  sentLabel="Sent!"
                  isSending={isSending}
                  hasError={Boolean(error)}
                  disabled={isSending}
                  className="btn-sheen"
                />

                {onOpenPaymentPage && context.items && context.items.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const cleanCity = city.trim() || 'Pakistan';
                      onClose();
                      onOpenPaymentPage({
                        method: 'jazzcash',
                        name: customerName.trim(),
                        phone: customerPhone.trim(),
                        city: cleanCity,
                        address: `Online Order (${cleanCity})`,
                        total: context.total,
                        items: context.items,
                        clearCartOnPlace: context.clearCartOnPlace,
                      });
                    }}
                    className="w-full py-2.5 px-3 rounded-xl border border-[#074d1b]/30 bg-[#f4faf5] hover:bg-[#e8f5eb] text-[#054223] font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Smartphone className="w-3.5 h-3.5 text-[#074d1b]" />
                    <span>Or Open Online Payment Page (JazzCash / Easypaisa / Card) →</span>
                  </button>
                )}
              </form>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* -------------------------------------------------------------------------- */
/*                                CART DRAWER                                 */
/* -------------------------------------------------------------------------- */
export function CartDrawer({
  isOpen,
  onClose,
  items,
  orders,
  savedItems,
  currency = 'PKR',
  taxRatePercent = 0,
  freeDeliveryThreshold = 2000,
  standardShippingFee = 200,
  expressShippingFee = 450,
  openToCheckoutSignal = 0,
  user = null,
  onUpdateQty,
  onRemove,
  onPlaceOrder,
  onToggleSaveProduct,
  onMoveSavedToCart,
  onTrackOrder,
  onNotify,
  onOpenOnlineSend,
  onOpenPaymentPage,
  wcActive = false,
  wcCartTotals = null,
  wcPaymentMethods = [],
  wcShippingRates = [],
  wcAppliedCoupons = [],
  onApplyWcCoupon,
  onRemoveWcCoupon,
  onSelectWcShippingRate,
  initialPromoCode = null,
  onReturnToCartPage,
}: {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  orders: PlacedOrder[];
  savedItems: Product[];
  currency?: 'PKR' | 'USD' | 'AED';
  taxRatePercent?: number;
  freeDeliveryThreshold?: number;
  standardShippingFee?: number;
  expressShippingFee?: number;
  openToCheckoutSignal?: number;
  user?: { name: string; email: string } | null;
  onUpdateQty: (id: string, delta: number) => void;
  onRemove: (id: string) => void;
  onPlaceOrder: (
    order: Omit<PlacedOrder, 'orderId' | 'createdAt' | 'status'>,
    clearCart?: boolean,
    onError?: (message: string) => void
  ) => PlacedOrder | Promise<PlacedOrder | null>;
  onToggleSaveProduct: (product: Product) => void;
  onMoveSavedToCart: (product: Product) => void;
  onTrackOrder: (orderId?: string) => void;
  onNotify: (msg: string) => void;
  onOpenOnlineSend?: (ctx: OnlineOrderContext) => void;
  onOpenPaymentPage?: (draft: {
    method: 'jazzcash' | 'easypaisa' | 'bank' | 'card';
    name: string;
    phone: string;
    email?: string;
    city: string;
    state?: string;
    postalCode?: string;
    country?: string;
    address: string;
    addressLine2?: string;
    appliedPromo?: string | null;
    discount?: number;
    deliveryFee?: number;
    total?: number;
    items?: CartItem[];
  }) => void;
  wcActive?: boolean;
  wcCartTotals?: WcCartTotals | null;
  wcPaymentMethods?: string[];
  wcShippingRates?: WcShippingRate[];
  wcAppliedCoupons?: WcCartCoupon[];
  onApplyWcCoupon?: (code: string) => Promise<{ ok: boolean; error?: string }>;
  onRemoveWcCoupon?: (code: string) => Promise<{ ok: boolean; error?: string }>;
  onSelectWcShippingRate?: (packageId: number, rateId: string) => Promise<void>;
  initialPromoCode?: string | null;
  onReturnToCartPage?: () => void;
}) {
  const [activeTab, setActiveTab] = useState<'bag' | 'saved' | 'orders'>('bag');
  const [step, setStep] = useState<'cart' | 'checkout' | 'success'>('cart');
  const [checkoutStep, setCheckoutStep] = useState<1 | 2 | 3>(1);
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<string | null>(null);
  const [promoError, setPromoError] = useState('');
  const [copiedWhatsApp, setCopiedWhatsApp] = useState(false);
  const [selectedWcGatewayId, setSelectedWcGatewayId] = useState<string>('cod');
  const [isSubmittingOrder, setIsSubmittingOrder] = useState(false);
  const submitLockRef = useRef(false);

  const savedCheckoutDefaults = (() => {
    try {
      const raw = localStorage.getItem('karar_matab_checkout_info');
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  })();

  const [savedAddresses, setSavedAddresses] = useState<SavedCustomerAddress[]>([]);
  const [email, setEmail] = useState<string>(savedCheckoutDefaults.email || '');
  const [name, setName] = useState<string>(savedCheckoutDefaults.name || '');
  const [phone, setPhone] = useState<string>(savedCheckoutDefaults.phone || '');
  const [addressLine2, setAddressLine2] = useState<string>(savedCheckoutDefaults.addressLine2 || '');
  const [city, setCity] = useState<string>(savedCheckoutDefaults.city || '');
  const [province, setProvince] = useState<string>(savedCheckoutDefaults.province || 'Punjab');
  const [postalCode, setPostalCode] = useState<string>(savedCheckoutDefaults.postalCode || '');
  const [country, setCountry] = useState<string>(savedCheckoutDefaults.country || 'Pakistan');
  const [addressLine1, setAddressLine1] = useState<string>(() =>
    sanitizeStreetAddress(savedCheckoutDefaults.addressLine1 || '', {
      addressLine2: savedCheckoutDefaults.addressLine2 || '',
      city: savedCheckoutDefaults.city || '',
      state: savedCheckoutDefaults.province || 'Punjab',
      postcode: savedCheckoutDefaults.postalCode || '',
      country: savedCheckoutDefaults.country || 'Pakistan',
    })
  );
  const [shippingMethod, setShippingMethod] = useState<'standard' | 'express'>('standard');
  const [sameBillingAddress, setSameBillingAddress] = useState<boolean>(true);
  const [billingAddress, setBillingAddress] = useState<string>('');
  const [saveInfo, setSaveInfo] = useState<boolean>(true);
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'wallet' | 'bank'>('cod');
  const [onlineAccountNumber, setOnlineAccountNumber] = useState<string>(savedCheckoutDefaults.phone || '');
  const [onlineTxnRef, setOnlineTxnRef] = useState<string>('');
  const [submittedPaymentLabel, setSubmittedPaymentLabel] = useState<string>('Cash on Delivery');
  const [error, setError] = useState('');
  const [completedOrder, setCompletedOrder] = useState<PlacedOrder | null>(null);

  React.useEffect(() => {
    if (!isOpen) return;
    try {
      const raw = localStorage.getItem('karar_matab_saved_addresses');
      setSavedAddresses(raw ? JSON.parse(raw) : []);
    } catch {
      setSavedAddresses([]);
    }
    if (user) {
      if (!name.trim()) setName(user.name);
      if (!email.trim()) setEmail(user.email);
    }
  }, [isOpen, user]);

  React.useEffect(() => {
    if (openToCheckoutSignal > 0 && items.length > 0) {
      setActiveTab('bag');
      setStep('checkout');
      setCheckoutStep(1);
      if (initialPromoCode) {
        setAppliedPromo(initialPromoCode);
        setPromoInput(initialPromoCode);
      }
    }
  }, [openToCheckoutSignal, initialPromoCode]);

  const bagCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const localSubtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const [customDiscountAmount, setCustomDiscountAmount] = useState<number | null>(null);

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
    : shippingMethod === 'express'
    ? expressShippingFee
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

  // Keep selected WooCommerce gateway valid when WooCommerce returns enabled gateways
  React.useEffect(() => {
    if (!wcActive || wcPaymentMethods.length === 0) return;
    if (!wcPaymentMethods.includes(selectedWcGatewayId)) {
      const preferred = wcPaymentMethods.includes('cod') ? 'cod' : wcPaymentMethods[0];
      setSelectedWcGatewayId(preferred);
    }
  }, [wcActive, wcPaymentMethods, selectedWcGatewayId]);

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
      setPromoError(result.message || 'Invalid code. Try HIKMAT10, KARAR200, or FREESHIP.');
    }
  };

  const handleCopyWhatsApp = async () => {
    const lines = items.map(
      (i) => `- ${i.name} x${i.quantity} (Rs. ${(i.price * i.quantity).toLocaleString()})`
    );
    const summaryText =
      items.length > 0
        ? `Assalam-o-Alaikum Karar Matab!\nOrder Summary:\n${lines.join('\n')}\nSubtotal: Rs. ${subtotal.toLocaleString()}${
            discount > 0 ? `\nPromo (${appliedPromo}): -Rs. ${discount.toLocaleString()}` : ''
          }\nDelivery Charges: ${
            deliveryFee === 0 ? 'FREE' : `Rs. ${deliveryFee.toLocaleString()}`
          }\nTotal Payable (COD): Rs. ${total.toLocaleString()}`
        : 'Assalam-o-Alaikum Karar Matab! I would like to inquire about your Unani herbal remedies.';

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(summaryText);
      } else {
        const ta = document.createElement('textarea');
        ta.value = summaryText;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopiedWhatsApp(true);
      onNotify('Order copied for WhatsApp!');
      window.setTimeout(() => setCopiedWhatsApp(false), 2200);
    } catch {
      onNotify('Could not copy automatically.');
    }
  };

  const handleContinueToPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim() || !addressLine1.trim() || !city.trim()) {
      setError('Please enter your Full Name, Phone Number, Address Line 1, and City.');
      return;
    }
    setError('');
    if (!onlineAccountNumber.trim()) {
      setOnlineAccountNumber(phone.trim());
    }
    const cleanStreet = sanitizeStreetAddress(addressLine1, {
      addressLine2: addressLine2.trim(),
      city: city.trim(),
      state: province,
      postcode: postalCode.trim(),
      country,
    });
    if (cleanStreet !== addressLine1) {
      setAddressLine1(cleanStreet);
    }
    if (saveInfo) {
      try {
        localStorage.setItem(
          'karar_matab_checkout_info',
          JSON.stringify({
            email: email.trim(),
            name: name.trim(),
            phone: phone.trim(),
            addressLine1: cleanStreet,
            addressLine2: addressLine2.trim(),
            city: city.trim(),
            province,
            postalCode: postalCode.trim(),
            country,
          })
        );
      } catch {
        // ignore storage errors
      }
    }
    setCheckoutStep(2);
  };

  const effectiveWcPaymentMode = wcActive && wcPaymentMethods.length > 0;
  const paymentLabel = effectiveWcPaymentMode
    ? formatPaymentMethodLabel(selectedWcGatewayId)
    : paymentMethod === 'cod'
    ? 'Cash on Delivery'
    : paymentMethod === 'wallet'
    ? `JazzCash / Easypaisa${onlineAccountNumber.trim() ? ` (${onlineAccountNumber.trim()})` : ''}`
    : `Bank Transfer (IBFT)${onlineAccountNumber.trim() ? ` (${onlineAccountNumber.trim()})` : ''}`;

  const handleCheckoutSubmit = async (sendViaWhatsAppNow = false) => {
    if (submitLockRef.current) return;
    if (!name.trim() || !phone.trim() || !city.trim() || !addressLine1.trim()) {
      setError('Please complete your shipping information.');
      setCheckoutStep(1);
      return;
    }
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      setCheckoutStep(1);
      return;
    }
    if (!effectiveWcPaymentMode && paymentMethod !== 'cod' && onlineAccountNumber.replace(/[^0-9]/g, '').length < 7) {
      setError('Please enter your mobile / account number for online payment.');
      setCheckoutStep(2);
      return;
    }
    if (items.length === 0) {
      setError('Your cart is empty.');
      return;
    }

    setError('');
    submitLockRef.current = true;
    setIsSubmittingOrder(true);

    const cleanStreet1 = sanitizeStreetAddress(addressLine1, {
      addressLine2: addressLine2.trim(),
      city: city.trim(),
      state: province,
      postcode: postalCode.trim(),
      country,
    });
    const cleanStreet2 = addressLine2.trim();
    const cleanCity = city.trim();
    const cleanPostal = postalCode.trim();
    const formattedAddress = Array.from(
      new Set(
        [cleanStreet1, cleanStreet2, cleanCity, province, cleanPostal, country]
          .map((s) => s.trim())
          .filter(Boolean)
      )
    ).join(', ');

    const effectivePhone =
      !effectiveWcPaymentMode && paymentMethod !== 'cod' && onlineAccountNumber.trim()
        ? onlineAccountNumber.trim()
        : phone.trim();

    const selectedShippingRate = wcShippingRates.find((r) => r.selected);

    try {
      let realOrderError = '';
      const orderResult = await Promise.resolve(
        onPlaceOrder(
          {
            customerName: name.trim(),
            phone: effectivePhone,
            email: email.trim() || undefined,
            country,
            state: province,
            postalCode: cleanPostal || undefined,
            city: cleanCity,
            address: cleanStreet1,
            addressLine2: cleanStreet2 || undefined,
            billingAddress: sameBillingAddress
              ? cleanStreet1
              : billingAddress.trim() || cleanStreet1,
            shippingMethod:
              effectiveWcPaymentMode && selectedShippingRate
                ? selectedShippingRate.name
                : shippingMethod === 'express'
                ? 'Express Courier'
                : 'Standard Courier',
            paymentMethod: paymentLabel,
            paymentMethodId: effectiveWcPaymentMode ? selectedWcGatewayId : paymentMethod,
            subtotal,
            discount,
            tax: taxAmount,
            shippingFee: deliveryFee,
            couponCode: activeCouponLabel || undefined,
            items,
            total,
          },
          true,
          (msg) => {
            realOrderError = msg;
          }
        )
      );

      if (!orderResult) {
        setError(
          realOrderError || 'Order could not be completed. Please review your details and try again.'
        );
        return;
      }

      if (sendViaWhatsAppNow && !effectiveWcPaymentMode) {
        const lines = items.map(
          (i) => `- ${i.name} x${i.quantity} (${formatStorePrice(i.price * i.quantity, currency)})`
        );
        const waText = [
          `Assalam-o-Alaikum Karar Matab!`,
          `Order #${orderResult.orderId} Confirmed (${paymentLabel})`,
          `Name: ${name.trim()}`,
          `Mobile / Account No: ${effectivePhone}`,
          onlineTxnRef.trim() ? `Transaction / Ref ID: ${onlineTxnRef.trim()}` : '',
          `City: ${city.trim()}`,
          `Address: ${formattedAddress}`,
          `Items:\n${lines.join('\n')}`,
          `Total Payable: ${formatStorePrice(total, currency)}`,
        ]
          .filter(Boolean)
          .join('\n');
        launchWhatsAppLink(buildWhatsAppOrderUrl(waText));
      }

      setSubmittedPaymentLabel(orderResult.paymentMethod || paymentLabel);
      setCompletedOrder(orderResult);
      setAppliedPromo(null);
      setPromoInput('');
      setCheckoutStep(1);
      setStep('success');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not place your order right now. Please try again.'
      );
    } finally {
      submitLockRef.current = false;
      setIsSubmittingOrder(false);
    }
  };

  const resetAndClose = () => {
    setActiveTab('bag');
    setStep('cart');
    setCheckoutStep(1);
    setCompletedOrder(null);
    setError('');
    onClose();
  };

  const handleSaveFromCart = (item: CartItem) => {
    const product: Product = {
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

  return (
    <AnimatePresence>
      {isOpen && activeTab === 'bag' && (step === 'checkout' || step === 'success') && (
        <motion.div
          key="checkout-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/55 backdrop-blur-[2px]"
          onClick={resetAndClose}
        >
          <motion.div
            key="checkout-modal"
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.28, ease: EASE_PREMIUM }}
            className="bg-white dark:bg-[#0e1b14] dark:text-gray-100 rounded-2xl shadow-2xl max-w-4xl w-full max-h-[92vh] overflow-y-auto border border-gray-200 dark:border-emerald-900"
            onClick={(e) => e.stopPropagation()}
          >
          {/* Top Brand & Navigation Header */}
          <div className="px-6 sm:px-8 pt-5 pb-4 border-b border-gray-100 dark:border-emerald-900/60 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-[#054223] text-[#dcb555] flex items-center justify-center">
                  <Leaf className="w-4 h-4" />
                </div>
                <span className="font-extrabold text-sm sm:text-base tracking-wider text-gray-900 dark:text-white uppercase">
                  Karar Matab
                </span>
              </div>
              <button
                type="button"
                onClick={resetAndClose}
                aria-label="Close checkout"
                className="p-1.5 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {step === 'checkout' ? (
              <div className="flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() => {
                    if (onReturnToCartPage) {
                      resetAndClose();
                      onReturnToCartPage();
                      return;
                    }
                    setStep('cart');
                    setCheckoutStep(1);
                    setError('');
                  }}
                  className="inline-flex items-center gap-1.5 font-semibold text-[#074d1b] dark:text-[#facc15] hover:underline cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to Cart</span>
                </button>
                <span className="inline-flex items-center gap-1.5 text-gray-500 dark:text-emerald-200/70 font-medium">
                  <Lock className="w-3.5 h-3.5 text-[#074d1b] dark:text-emerald-400" />
                  <span>Secure Checkout</span>
                </span>
              </div>
            ) : null}
          </div>

          {step === 'success' && completedOrder ? (() => {
            const liveCompletedOrder =
              orders.find((o) => o.orderId === completedOrder.orderId) || completedOrder;
            const isLocked = Boolean(liveCompletedOrder.awaitingConfirmation);
            const liveStage =
              liveCompletedOrder.status === 'Delivered'
                ? 3
                : liveCompletedOrder.status === 'Dispatched'
                ? 2
                : liveCompletedOrder.status === 'Preparing Herbal Pack'
                ? 1
                : 0;
            return (
              <div className="px-6 sm:px-8 py-6 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-bold mb-2 border bg-[#eef8eb] dark:bg-emerald-950/70 border-[#cde6d1] dark:border-emerald-800 text-[#054223] dark:text-[#facc15]">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>
                        {isLocked ? 'Order Submitted · Pending Admin Confirmation' : 'Order Confirmed'}
                      </span>
                    </div>
                    <h2 className="font-display text-2xl font-extrabold text-gray-900 dark:text-white tracking-tight">
                      Order #{liveCompletedOrder.orderId}
                    </h2>
                    <p className="text-xs sm:text-sm text-gray-600 dark:text-emerald-100/75 mt-1">
                      JazakAllah Khair, <strong className="text-gray-900 dark:text-white">{liveCompletedOrder.customerName}</strong> ({submittedPaymentLabel}).{' '}
                      {isLocked
                        ? 'Your live parcel tracking and thermal receipt will advance once Admin confirms.'
                        : 'Your order is confirmed and your receipt is ready! Admin will update packing, courier dispatch, and delivery steps next.'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    {liveCompletedOrder.paymentRedirectUrl && (
                      <a
                        href={liveCompletedOrder.paymentRedirectUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-4 py-2.5 rounded-full bg-[#dcb555] hover:bg-[#e5bf60] text-[#142611] font-extrabold text-xs inline-flex items-center gap-1.5 transition-colors"
                      >
                        <span>Complete Payment</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        const id = liveCompletedOrder.orderId;
                        resetAndClose();
                        onTrackOrder(id);
                      }}
                      className="px-4 py-2.5 rounded-full border border-[#074d1b] dark:border-emerald-700 text-[#074d1b] dark:text-[#facc15] hover:bg-[#f2faf4] dark:hover:bg-emerald-950/60 font-bold text-xs cursor-pointer transition-colors"
                    >
                      Open Track Page →
                    </button>
                    <button
                      type="button"
                      onClick={resetAndClose}
                      className="px-4 py-2.5 rounded-full bg-[#074d1b] hover:bg-[#053b14] text-white font-bold text-xs cursor-pointer transition-colors"
                    >
                      Continue Shopping
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-end">
                  <LivePackageTrackerCard
                    orderId={liveCompletedOrder.orderId}
                    brandLabel="Karar Matab"
                    productTitle={
                      liveCompletedOrder.items?.[0]?.name
                        ? `${liveCompletedOrder.items[0].name}${liveCompletedOrder.items.length > 1 ? ` + ${liveCompletedOrder.items.length - 1} more` : ''}`
                        : `Order #${liveCompletedOrder.orderId}`
                    }
                    productImage={liveCompletedOrder.items?.[0]?.image || '/assets/aistudio/6e2ae29e-fa1a-4cb9-b228-ae8edc3fa0e3_f3d29f58.png'}
                    liveStage={liveStage}
                    isAwaitingAdmin={isLocked}
                    isCancelled={liveCompletedOrder.status === 'Cancelled'}
                    courierName={liveCompletedOrder.courierPartner || 'TCS / Leopards Courier'}
                    trackingNumber={liveCompletedOrder.trackingNumber}
                    city={liveCompletedOrder.city}
                    recipientName={liveCompletedOrder.customerName}
                    onRefresh={() => {
                      const id = liveCompletedOrder.orderId;
                      resetAndClose();
                      onTrackOrder(id);
                    }}
                  />

                  <ThermalReceiptPrinter
                    order={liveCompletedOrder}
                    locked={isLocked}
                    autoPrint={!isLocked}
                    autoPrintOnUnlock={true}
                  />
                </div>
              </div>
            );
          })() : (
          <div className="px-6 sm:px-8 py-6 grid grid-cols-1 lg:grid-cols-[1.2fr_0.95fr] gap-8 items-start">
            {/* Left Column: Multi-step Checkout Form */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
                <h2 className="text-2xl font-extrabold text-gray-900 dark:text-white tracking-tight">Checkout</h2>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#eef8eb] dark:bg-emerald-950/70 text-[#054223] dark:text-emerald-300 border border-[#cde6d1] dark:border-emerald-800">
                  <UserCheck className="w-3.5 h-3.5" />
                  {user ? `Member: ${user.name}` : 'Guest Checkout (No Account Needed)'}
                </span>
              </div>

              {/* 3-Step Indicator: Shipping -> Payment -> Review */}
              <div className="flex items-center gap-2 sm:gap-3 mb-7">
                {[
                  { num: 1 as const, label: 'Shipping' },
                  { num: 2 as const, label: 'Payment' },
                  { num: 3 as const, label: 'Review' },
                ].map((s, idx) => {
                  const isActive = checkoutStep === s.num;
                  const isCompleted = checkoutStep > s.num;
                  return (
                    <React.Fragment key={s.num}>
                      <button
                        type="button"
                        disabled={s.num > checkoutStep}
                        onClick={() => {
                          if (s.num < checkoutStep) setCheckoutStep(s.num);
                        }}
                        className={`inline-flex items-center gap-2 text-xs font-semibold transition-colors ${
                          s.num < checkoutStep ? 'cursor-pointer' : 'cursor-default'
                        }`}
                      >
                        <span
                          className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold border transition-colors ${
                            isActive || isCompleted
                              ? 'bg-[#074d1b] border-[#074d1b] text-white'
                              : 'bg-white border-gray-300 text-gray-400'
                          }`}
                        >
                          {isCompleted ? <Check className="w-3.5 h-3.5" /> : s.num}
                        </span>
                        <span
                          className={
                            isActive
                              ? 'text-[#074d1b] font-bold'
                              : isCompleted
                              ? 'text-gray-800'
                              : 'text-gray-400'
                          }
                        >
                          {s.label}
                        </span>
                      </button>
                      {idx < 2 && <div className="flex-1 h-px bg-gray-200 min-w-[16px]" />}
                    </React.Fragment>
                  );
                })}
              </div>

              {error && (
                <p className="mb-4 text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
                  {error}
                </p>
              )}

              {/* STEP 1: SHIPPING */}
              {checkoutStep === 1 && (
                <form onSubmit={handleContinueToPayment} className="space-y-5">
                  {savedAddresses.length > 0 && (
                    <div className="p-3 rounded-xl bg-[#f4faf5] dark:bg-[#13241b] border border-[#cde6d1] dark:border-emerald-800 space-y-2">
                      <p className="text-[11px] font-bold text-[#054223] dark:text-emerald-300">
                        Quick-Fill from Saved Addresses:
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {savedAddresses.map((addr) => (
                          <button
                            key={addr.id}
                            type="button"
                            onClick={() => {
                              setName(addr.fullName);
                              setPhone(addr.phone);
                              if (addr.email) setEmail(addr.email);
                              setCountry(addr.country || 'Pakistan');
                              setCity(addr.city);
                              setAddressLine1(
                                sanitizeStreetAddress(addr.addressLine1, {
                                  city: addr.city,
                                  state: province,
                                  postcode: addr.postalCode,
                                  country: addr.country || 'Pakistan',
                                })
                              );
                              if (addr.postalCode) setPostalCode(addr.postalCode);
                              onNotify(`Loaded saved "${addr.label}" address`);
                            }}
                            className="text-[11px] font-bold px-2.5 py-1 rounded-md bg-white dark:bg-[#0b1610] border border-[#a8d69c] dark:border-emerald-800 text-[#054223] dark:text-emerald-200 hover:bg-[#074d1b] hover:text-white transition-colors cursor-pointer"
                          >
                            {addr.label}: {addr.city}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  <div className="space-y-2.5">
                    <h3 className="text-xs font-bold text-gray-900 dark:text-white">Contact Information</h3>
                    <div className="grid sm:grid-cols-2 gap-3">
                      <div className="rounded-xl border border-gray-200 px-3.5 py-2 focus-within:border-[#074d1b] transition-colors">
                        <label className="block text-[11px] font-medium text-gray-500">
                          Email address (optional)
                        </label>
                        <input
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="youremail@example.com"
                          className="w-full text-xs text-gray-900 placeholder:text-gray-400 focus:outline-none mt-0.5 bg-transparent"
                        />
                      </div>
                      <div className="rounded-xl border border-gray-200 px-3.5 py-2 focus-within:border-[#074d1b] transition-colors">
                        <label className="block text-[11px] font-medium text-gray-500">
                          Mobile / WhatsApp *
                        </label>
                        <input
                          type="tel"
                          required
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="03XX-XXXXXXX"
                          className="w-full text-xs text-gray-900 placeholder:text-gray-400 focus:outline-none mt-0.5 bg-transparent"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <h3 className="text-xs font-bold text-gray-900">Shipping Address</h3>

                    <div className="rounded-xl border border-gray-200 px-3.5 py-2 focus-within:border-[#074d1b] transition-colors">
                      <label className="block text-[11px] font-medium text-gray-500">Full Name *</label>
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Muhammad Ahmed"
                        className="w-full text-xs text-gray-900 placeholder:text-gray-400 focus:outline-none mt-0.5 bg-transparent"
                      />
                    </div>

                    <div className="rounded-xl border border-gray-200 px-3.5 py-2 focus-within:border-[#074d1b] transition-colors">
                      <label className="block text-[11px] font-medium text-gray-500">Address Line 1 *</label>
                      <input
                        type="text"
                        required
                        value={addressLine1}
                        onChange={(e) => setAddressLine1(e.target.value)}
                        placeholder="House number and street name"
                        className="w-full text-xs text-gray-900 placeholder:text-gray-400 focus:outline-none mt-0.5 bg-transparent"
                      />
                    </div>

                    <div className="rounded-xl border border-gray-200 px-3.5 py-2 focus-within:border-[#074d1b] transition-colors">
                      <label className="block text-[11px] font-medium text-gray-500">
                        Address Line 2 (Optional)
                      </label>
                      <input
                        type="text"
                        value={addressLine2}
                        onChange={(e) => setAddressLine2(e.target.value)}
                        placeholder="Apartment, sector, landmark, etc."
                        className="w-full text-xs text-gray-900 placeholder:text-gray-400 focus:outline-none mt-0.5 bg-transparent"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="rounded-xl border border-gray-200 px-3.5 py-2 focus-within:border-[#074d1b] transition-colors">
                        <label className="block text-[11px] font-medium text-gray-500">City *</label>
                        <input
                          type="text"
                          required
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          placeholder="Islamabad, Lahore..."
                          className="w-full text-xs text-gray-900 placeholder:text-gray-400 focus:outline-none mt-0.5 bg-transparent"
                        />
                      </div>
                      <div className="rounded-xl border border-gray-200 px-3.5 py-2 focus-within:border-[#074d1b] transition-colors">
                        <label className="block text-[11px] font-medium text-gray-500">
                          State / Province
                        </label>
                        <select
                          value={province}
                          onChange={(e) => setProvince(e.target.value)}
                          className="w-full text-xs font-medium text-gray-900 focus:outline-none mt-0.5 bg-transparent cursor-pointer"
                        >
                          <option value="Punjab">Punjab</option>
                          <option value="Sindh">Sindh</option>
                          <option value="Islamabad (ICT)">Islamabad (ICT)</option>
                          <option value="Khyber Pakhtunkhwa">Khyber Pakhtunkhwa</option>
                          <option value="Balochistan">Balochistan</option>
                          <option value="Gilgit-Baltistan">Gilgit-Baltistan</option>
                          <option value="Azad Kashmir">Azad Kashmir</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="rounded-xl border border-gray-200 px-3.5 py-2 focus-within:border-[#074d1b] transition-colors">
                        <label className="block text-[11px] font-medium text-gray-500">
                          ZIP / Postal Code
                        </label>
                        <input
                          type="text"
                          value={postalCode}
                          onChange={(e) => setPostalCode(e.target.value)}
                          placeholder="e.g. 44000"
                          className="w-full text-xs text-gray-900 placeholder:text-gray-400 focus:outline-none mt-0.5 bg-transparent"
                        />
                      </div>
                      <div className="rounded-xl border border-gray-200 px-3.5 py-2 focus-within:border-[#074d1b] transition-colors">
                        <label className="block text-[11px] font-medium text-gray-500">Country</label>
                        <select
                          value={country}
                          onChange={(e) => setCountry(e.target.value)}
                          className="w-full text-xs font-semibold text-gray-900 focus:outline-none mt-0.5 bg-transparent cursor-pointer"
                        >
                          <option value="Pakistan">Pakistan</option>
                          <option value="UAE">UAE</option>
                          <option value="Saudi Arabia">Saudi Arabia</option>
                          <option value="United Kingdom">United Kingdom</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <h3 className="text-xs font-bold text-gray-900 dark:text-white">Shipping Method</h3>
                    {wcActive && wcShippingRates.length > 0 ? (
                      <div className="grid sm:grid-cols-2 gap-2.5">
                        {wcShippingRates.map((rate) => (
                          <button
                            key={`${rate.packageId}-${rate.rateId}`}
                            type="button"
                            onClick={() => void onSelectWcShippingRate?.(rate.packageId, rate.rateId)}
                            className={`p-3 rounded-xl border text-left flex items-center justify-between text-xs cursor-pointer transition-colors ${
                              rate.selected
                                ? 'border-[#074d1b] bg-[#f4faf5] dark:bg-emerald-950/60 font-bold text-[#054223] dark:text-emerald-200'
                                : 'border-gray-200 dark:border-emerald-900 text-gray-700 dark:text-gray-300'
                            }`}
                          >
                            <span>{rate.name}</span>
                            <span className="tabular-nums font-extrabold">
                              {rate.price === 0 ? 'FREE' : formatStorePrice(rate.price, currency)}
                            </span>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div className="grid sm:grid-cols-2 gap-2.5">
                        {[
                          {
                            id: 'standard' as const,
                            title: 'Standard Courier (2–4 Days)',
                            feeText:
                              subtotal >= freeDeliveryThreshold || appliedPromo === 'FREESHIP'
                                ? 'FREE'
                                : formatStorePrice(standardShippingFee, currency),
                          },
                          {
                            id: 'express' as const,
                            title: 'Express Next-Day Dispatch',
                            feeText: formatStorePrice(expressShippingFee, currency),
                          },
                        ].map((sm) => (
                          <button
                            key={sm.id}
                            type="button"
                            onClick={() => setShippingMethod(sm.id)}
                            className={`p-3 rounded-xl border text-left flex items-center justify-between text-xs cursor-pointer transition-colors ${
                              shippingMethod === sm.id
                                ? 'border-[#074d1b] bg-[#f4faf5] dark:bg-emerald-950/60 font-bold text-[#054223] dark:text-emerald-200'
                                : 'border-gray-200 dark:border-emerald-900 text-gray-700 dark:text-gray-300'
                            }`}
                          >
                            <span>{sm.title}</span>
                            <span className="tabular-nums font-extrabold">{sm.feeText}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="space-y-2">
                    <label className="flex items-center gap-2.5 text-xs text-gray-700 dark:text-gray-300 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={sameBillingAddress}
                        onChange={(e) => setSameBillingAddress(e.target.checked)}
                        className="w-4 h-4 rounded accent-[#074d1b] cursor-pointer"
                      />
                      <span>Billing address is the same as shipping address</span>
                    </label>
                    {!sameBillingAddress && (
                      <div className="rounded-xl border border-gray-200 dark:border-emerald-900 px-3.5 py-2">
                        <label className="block text-[11px] font-medium text-gray-500">Billing Address</label>
                        <input
                          type="text"
                          value={billingAddress}
                          onChange={(e) => setBillingAddress(e.target.value)}
                          placeholder="Full billing street, city & postal code"
                          className="w-full text-xs text-gray-900 dark:text-white focus:outline-none mt-0.5 bg-transparent"
                        />
                      </div>
                    )}
                  </div>

                  <label className="flex items-center gap-2.5 text-xs text-gray-700 dark:text-gray-300 cursor-pointer select-none pt-1">
                    <input
                      type="checkbox"
                      checked={saveInfo}
                      onChange={(e) => setSaveInfo(e.target.checked)}
                      className="w-4 h-4 rounded accent-[#074d1b] cursor-pointer"
                    />
                    <span>Save this information for next time</span>
                  </label>

                  <motion.button
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.98 }}
                    type="submit"
                    className="btn-sheen w-full py-3.5 rounded-xl bg-[#074d1b] hover:bg-[#053b14] text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <span>Continue to Payment</span>
                    <ArrowRight className="w-4 h-4" />
                  </motion.button>
                </form>
              )}

              {/* STEP 2: PAYMENT */}
              {checkoutStep === 2 && (
                <div className="space-y-4">
                  <h3 className="text-xs font-bold text-gray-900 dark:text-white">Select Payment Method</h3>

                  {effectiveWcPaymentMode ? (
                    <div className="space-y-2.5">
                      {wcPaymentMethods.map((gwId) => {
                        const active = selectedWcGatewayId === gwId;
                        const isCod = gwId === 'cod';
                        const isBank = gwId === 'bacs' || gwId === 'cheque';
                        return (
                          <button
                            key={gwId}
                            type="button"
                            onClick={() => {
                              setSelectedWcGatewayId(gwId);
                              setError('');
                            }}
                            className={`w-full text-left p-4 rounded-xl border transition-all flex items-start gap-3 cursor-pointer ${
                              active
                                ? 'border-[#074d1b] bg-[#f4faf5] ring-1 ring-[#074d1b]/30'
                                : 'border-gray-200 bg-white hover:border-gray-300'
                            }`}
                          >
                            <div
                              className={`mt-0.5 w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                                active ? 'border-[#074d1b]' : 'border-gray-300'
                              }`}
                            >
                              {active && <span className="w-2 h-2 rounded-full bg-[#074d1b]" />}
                            </div>
                            <div className="flex-1">
                              <div className="flex items-center gap-2">
                                {isCod ? (
                                  <Banknote className="w-4 h-4 text-[#074d1b]" />
                                ) : isBank ? (
                                  <CreditCard className="w-4 h-4 text-[#074d1b]" />
                                ) : (
                                  <Smartphone className="w-4 h-4 text-[#074d1b]" />
                                )}
                                <span className="text-xs font-bold text-gray-900">
                                  {formatPaymentMethodLabel(gwId)}
                                </span>
                              </div>
                              <p className="text-[11px] text-gray-500 mt-1">
                                {isCod
                                  ? 'Pay in cash when your parcel arrives.'
                                  : gwId === 'bacs'
                                  ? 'Order will be placed on hold until bank transfer is confirmed in WooCommerce.'
                                  : gwId === 'cheque'
                                  ? 'Order will be placed on hold until check payment is cleared in WooCommerce.'
                                  : gwId === 'woocommerce_payments'
                                  ? 'Complete card payment securely via WooPayments checkout redirect.'
                                  : 'Processed securely via WooCommerce checkout gateway.'}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  ) : wcActive ? (
                    <div className="p-4 rounded-xl border border-amber-200 bg-amber-50 text-xs text-amber-800 space-y-1">
                      <p className="font-bold">Loading WooCommerce payment methods...</p>
                      <p>
                        If payment methods do not appear, refresh the page and ensure Cash on Delivery (COD) or Direct Bank Transfer (BACS) is enabled in WordPress → WooCommerce → Settings → Payments.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {[
                        {
                          id: 'cod' as const,
                          title: 'Cash on Delivery (COD)',
                          desc: 'Pay in cash upon parcel arrival anywhere in Pakistan',
                          icon: <Banknote className="w-4 h-4 text-[#074d1b]" />,
                        },
                        {
                          id: 'wallet' as const,
                          title: 'JazzCash / Easypaisa (Manual Payment)',
                          desc: 'No live payment gateway connected — submit transfer details for manual verification →',
                          icon: <Smartphone className="w-4 h-4 text-[#074d1b]" />,
                        },
                        {
                          id: 'bank' as const,
                          title: 'Direct Bank Transfer (Manual IBFT)',
                          desc: 'Order saved as Pending Verification until our team confirms your transfer →',
                          icon: <CreditCard className="w-4 h-4 text-[#074d1b]" />,
                        },
                      ].map((opt) => {
                      const active = paymentMethod === opt.id;
                      const openDedicatedNextPage = (method: 'jazzcash' | 'bank') => {
                        if (!onOpenPaymentPage) return false;
                        onClose();
                        onOpenPaymentPage({
                          method,
                          name: name.trim(),
                          phone: (onlineAccountNumber || phone).trim(),
                          email: email.trim(),
                          city: city.trim(),
                          address: sanitizeStreetAddress(addressLine1, {
                            addressLine2: addressLine2.trim(),
                            city: city.trim(),
                            state: province,
                            postcode: postalCode.trim(),
                            country,
                          }),
                          appliedPromo,
                          discount,
                          deliveryFee,
                          total,
                          items,
                        });
                        return true;
                      };

                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            setPaymentMethod(opt.id);
                            setError('');
                            if (opt.id !== 'cod') {
                              if (
                                openDedicatedNextPage(
                                  opt.id === 'wallet' ? 'jazzcash' : 'bank'
                                )
                              ) {
                                return;
                              }
                              if (!onlineAccountNumber.trim() && phone.trim()) {
                                setOnlineAccountNumber(phone.trim());
                              }
                            }
                          }}
                          className={`w-full text-left p-4 rounded-xl border transition-all flex items-start gap-3 cursor-pointer ${
                            active
                              ? 'border-[#074d1b] bg-[#f4faf5] ring-1 ring-[#074d1b]/30'
                              : 'border-gray-200 bg-white hover:border-gray-300'
                          }`}
                        >
                          <div
                            className={`mt-0.5 w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                              active ? 'border-[#074d1b]' : 'border-gray-300'
                            }`}
                          >
                            {active && <span className="w-2 h-2 rounded-full bg-[#074d1b]" />}
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                {opt.icon}
                                <span className="text-xs font-bold text-gray-900">{opt.title}</span>
                              </div>
                              {opt.id !== 'cod' && (
                                <span className="text-[10px] font-bold text-[#074d1b] bg-[#e6f4ea] px-2 py-0.5 rounded-full">
                                  Next Page →
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-gray-500 mt-1">{opt.desc}</p>
                          </div>
                        </button>
                      );
                    })}
                    </div>
                  )}

                  {!effectiveWcPaymentMode && paymentMethod !== 'cod' && (
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.22, ease: EASE_PREMIUM }}
                      className="p-4 rounded-xl border border-[#1db344]/40 bg-[#f4fbf5] space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold text-[#054223]">
                          {paymentMethod === 'wallet'
                            ? 'Add Your JazzCash / Easypaisa Number'
                            : 'Add Your Mobile / Bank Account Number'}
                        </p>
                        <span className="text-[10px] font-bold text-[#1db344] uppercase">
                          Next Page
                        </span>
                      </div>
                      <motion.button
                        whileHover={{ scale: 1.01 }}
                        whileTap={{ scale: 0.98 }}
                        type="button"
                        onClick={() => {
                          if (onOpenPaymentPage) {
                            onClose();
                            onOpenPaymentPage({
                              method: paymentMethod === 'wallet' ? 'jazzcash' : 'bank',
                              name: name.trim(),
                              phone: (onlineAccountNumber || phone).trim(),
                              email: email.trim(),
                              city: city.trim(),
                              address: sanitizeStreetAddress(addressLine1, {
                                addressLine2: addressLine2.trim(),
                                city: city.trim(),
                                state: province,
                                postcode: postalCode.trim(),
                                country,
                              }),
                              appliedPromo,
                              discount,
                              deliveryFee,
                              total,
                              items,
                            });
                          } else {
                            handleCheckoutSubmit(true);
                          }
                        }}
                        className="btn-sheen w-full py-2.5 px-4 rounded-xl bg-[#1db344] hover:bg-[#189b39] text-white font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
                      >
                        <MessageCircle className="w-4 h-4" />
                        <span>Open Online Payment Page →</span>
                      </motion.button>
                    </motion.div>
                  )}

                  <div className="grid grid-cols-[auto_1fr] gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setCheckoutStep(1)}
                      className="px-4 py-3 rounded-xl border border-gray-200 text-gray-700 font-bold text-xs hover:bg-gray-50 cursor-pointer"
                    >
                      ← Back
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (!effectiveWcPaymentMode && paymentMethod !== 'cod' && onOpenPaymentPage) {
                          onClose();
                          onOpenPaymentPage({
                            method: paymentMethod === 'wallet' ? 'jazzcash' : 'bank',
                            name: name.trim(),
                            phone: (onlineAccountNumber || phone).trim(),
                            email: email.trim(),
                            city: city.trim(),
                            address: sanitizeStreetAddress(addressLine1, {
                              addressLine2: addressLine2.trim(),
                              city: city.trim(),
                              state: province,
                              postcode: postalCode.trim(),
                              country,
                            }),
                            appliedPromo,
                            discount,
                            deliveryFee,
                            total,
                            items,
                          });
                          return;
                        }
                        setError('');
                        setCheckoutStep(3);
                      }}
                      className="py-3 rounded-xl bg-[#074d1b] hover:bg-[#053b14] text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <span>
                        {effectiveWcPaymentMode || paymentMethod === 'cod'
                          ? 'Continue to Review'
                          : 'Continue to Online Payment'}
                      </span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 3: REVIEW */}
              {checkoutStep === 3 && (
                <div className="space-y-4">
                  <div className="p-4 rounded-xl border border-gray-200 bg-[#fafafa] space-y-3 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-gray-900">Shipping To</span>
                      <button
                        type="button"
                        onClick={() => setCheckoutStep(1)}
                        className="text-[#074d1b] font-bold hover:underline cursor-pointer"
                      >
                        Edit
                      </button>
                    </div>
                    <div className="text-gray-600 space-y-0.5">
                      <p className="font-semibold text-gray-900">
                        {name} · {phone}
                      </p>
                      <p>
                        {[
                          sanitizeStreetAddress(addressLine1, {
                            addressLine2: addressLine2.trim(),
                            city: city.trim(),
                            state: province,
                            postcode: postalCode.trim(),
                            country,
                          }),
                          addressLine2.trim(),
                          city.trim(),
                          province,
                          postalCode.trim(),
                          country,
                        ]
                          .filter(Boolean)
                          .join(', ')}
                      </p>
                    </div>
                  </div>

                  <div className="p-4 rounded-xl border border-gray-200 bg-[#fafafa] space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-gray-900">Payment Method</span>
                      <button
                        type="button"
                        onClick={() => setCheckoutStep(2)}
                        className="text-[#074d1b] font-bold hover:underline cursor-pointer"
                      >
                        Edit
                      </button>
                    </div>
                    <p className="text-gray-700 font-medium">{paymentLabel}</p>
                  </div>

                  {error && (
                    <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
                      {error}
                    </div>
                  )}

                  <div className="grid grid-cols-[auto_1fr] gap-3 pt-2">
                    <button
                      type="button"
                      disabled={isSubmittingOrder}
                      onClick={() => setCheckoutStep(2)}
                      className="px-4 py-3 rounded-xl border border-gray-200 text-gray-700 font-bold text-xs hover:bg-gray-50 disabled:opacity-50 cursor-pointer"
                    >
                      ← Back
                    </button>
                    <button
                      type="button"
                      disabled={isSubmittingOrder}
                      onClick={() => void handleCheckoutSubmit(!effectiveWcPaymentMode && paymentMethod !== 'cod')}
                      className="btn-sheen py-3 px-4 rounded-xl bg-[#074d1b] hover:bg-[#053b14] disabled:opacity-60 text-white font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors"
                    >
                      {isSubmittingOrder ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Placing Order...</span>
                        </>
                      ) : (
                        <span>Confirm Order ({formatStorePrice(total, currency)})</span>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Right Column: Order Summary Card */}
            <div className="rounded-2xl border border-gray-200 dark:border-emerald-900 p-6 bg-white dark:bg-[#13241b] space-y-5">
              <h3 className="text-base font-extrabold text-gray-900 dark:text-white">Order Summary</h3>

              <div className="space-y-4 max-h-60 overflow-y-auto pr-1">
                {items.map((item) => (
                  <div key={item.id} className="flex items-center gap-3.5">
                    <div className="w-14 h-14 rounded-xl bg-[#fafafa] dark:bg-[#0b1610] border border-gray-100 dark:border-emerald-950 p-1.5 flex items-center justify-center shrink-0">
                      <img
                        src={item.image}
                        alt={item.name}
                        className="max-w-full max-h-full object-contain"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-gray-900 dark:text-white truncate">{item.name}</p>
                      {item.subtitle && (
                        <p className="text-[11px] text-gray-500 dark:text-gray-400 truncate">{item.subtitle}</p>
                      )}
                      <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">Qty: {item.quantity}</p>
                    </div>
                    <span className="text-xs font-bold text-gray-900 dark:text-emerald-300 tabular-nums shrink-0">
                      {formatStorePrice(item.price * item.quantity, currency)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="border-t border-gray-100 dark:border-emerald-900 pt-4 space-y-2.5 text-xs">
                <div className="flex justify-between text-gray-600 dark:text-gray-300">
                  <span>Subtotal</span>
                  <span className="font-semibold text-gray-900 dark:text-white tabular-nums">
                    {formatStorePrice(subtotal, currency)}
                  </span>
                </div>
                <div className="flex justify-between text-gray-600 dark:text-gray-300">
                  <span>Shipping ({shippingMethod === 'express' ? 'Express' : 'Standard'})</span>
                  <span className="font-semibold text-gray-900 dark:text-white tabular-nums">
                    {deliveryFee === 0 ? 'FREE' : formatStorePrice(deliveryFee, currency)}
                  </span>
                </div>
                {taxAmount > 0 && (
                  <div className="flex justify-between text-gray-600 dark:text-gray-300">
                    <span>Tax ({taxRatePercent}%)</span>
                    <span className="font-semibold text-gray-900 dark:text-white tabular-nums">
                      {formatStorePrice(taxAmount, currency)}
                    </span>
                  </div>
                )}
                {discount > 0 && (
                  <div className="flex justify-between text-[#074d1b] dark:text-emerald-400 font-semibold">
                    <span>Discount ({activeCouponLabel || 'Coupon'})</span>
                    <span className="tabular-nums">-{formatStorePrice(discount, currency)}</span>
                  </div>
                )}
              </div>

              <div className="border-t border-gray-100 dark:border-emerald-900 pt-4 flex items-center justify-between">
                <span className="text-sm font-bold text-gray-900 dark:text-white">Total</span>
                <span className="text-xl font-extrabold text-[#074d1b] dark:text-[#facc15] tabular-nums">
                  {formatStorePrice(total, currency)}
                </span>
              </div>

              <div className="border-t border-gray-100 pt-4 grid grid-cols-3 gap-2 text-center">
                <div className="flex flex-col items-center gap-1.5">
                  <ShieldCheck className="w-5 h-5 text-[#074d1b]" />
                  <span className="text-[11px] text-gray-600 leading-tight">
                    Secure
                    <br />
                    Checkout
                  </span>
                </div>
                <div className="flex flex-col items-center gap-1.5">
                  <Truck className="w-5 h-5 text-[#074d1b]" />
                  <span className="text-[11px] text-gray-600 leading-tight">
                    Free
                    <br />
                    Shipping
                  </span>
                </div>
                <div className="flex flex-col items-center gap-1.5">
                  <RotateCcw className="w-5 h-5 text-[#074d1b]" />
                  <span className="text-[11px] text-gray-600 leading-tight">
                    Easy
                    <br />
                    Returns
                  </span>
                </div>
              </div>
            </div>
          </div>
          )}
        </motion.div>
      </motion.div>
      )}

      {isOpen && !(activeTab === 'bag' && (step === 'checkout' || step === 'success')) && (
        <motion.div
          key="drawer-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-[1px]"
          onClick={resetAndClose}
        >
          <motion.div
            key="drawer-panel"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.32, ease: EASE_PREMIUM }}
            className="w-full max-w-[420px] bg-white dark:bg-[#0e1b14] dark:text-gray-100 h-full shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
        {/* Header + 3-Tab Switcher */}
        <div className="bg-[#054223] text-white px-5 pt-4 pb-3.5 space-y-3.5 shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <ShoppingBag className="w-5 h-5 text-[#dcb555]" />
              <h2 className="font-bold text-base tracking-tight">Karar Matab Store</h2>
            </div>
            <button
              onClick={resetAndClose}
              aria-label="Close cart"
              className="p-1.5 rounded-full text-white/85 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#032d18]">
            <button
              type="button"
              onClick={() => {
                setActiveTab('bag');
                if (step === 'success') setStep('cart');
              }}
              className={`py-2 px-2 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'bag'
                  ? 'bg-[#dcb555] text-[#142611] shadow-xs'
                  : 'text-white/90 hover:text-white'
              }`}
            >
              Bag ({bagCount})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('saved')}
              className={`py-2 px-2 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'saved'
                  ? 'bg-[#dcb555] text-[#142611] shadow-xs'
                  : 'text-white/90 hover:text-white'
              }`}
            >
              Saved ({savedItems.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('orders')}
              className={`py-2 px-2 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'orders'
                  ? 'bg-[#dcb555] text-[#142611] shadow-xs'
                  : 'text-white/90 hover:text-white'
              }`}
            >
              Orders ({orders.length})
            </button>
          </div>
        </div>

        {/* TAB 1: BAG */}
        {activeTab === 'bag' && (
          <>
            {step === 'cart' && (
              <>
                {/* Free Delivery Progress Strip */}
                <div className="bg-[#f8f1dc] px-5 py-3 border-b border-[#eadfc0] shrink-0">
                  <div className="flex items-center gap-2 text-xs font-medium text-[#1b3a22]">
                    <Truck className="w-4 h-4 text-[#074d1b] shrink-0" />
                    {subtotal >= freeDeliveryThreshold ? (
                      <span>
                        Congratulations! You unlocked <strong className="font-bold">FREE Delivery</strong> over {formatStorePrice(freeDeliveryThreshold, currency)}
                      </span>
                    ) : (
                      <span>
                        Add <strong className="font-bold text-[#053519]">{formatStorePrice(remainingForFree, currency)}</strong> more for Free Delivery over {formatStorePrice(freeDeliveryThreshold, currency)}
                      </span>
                    )}
                  </div>
                  <div className="mt-2 h-1.5 w-full rounded-full bg-[#e3d7b8] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#074d1b] transition-all duration-300"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                </div>

                {/* Items + Promo Area */}
                <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-white dark:bg-[#0e1b14]">
                  {items.length === 0 ? (
                    <div className="text-center py-14 px-4">
                      <div className="w-16 h-16 rounded-full bg-[#e8f5e3] text-[#074d1b] flex items-center justify-center mx-auto mb-4">
                        <ShoppingBag className="w-8 h-8" />
                      </div>
                      <p className="font-bold text-gray-900 text-base mb-1">Your herbal bag is empty</p>
                      <p className="text-xs text-gray-500 mb-5 leading-relaxed">
                        Explore pure Unani remedies, combo deals, or build a custom 3-piece basket to save 30%.
                      </p>
                      <button
                        onClick={resetAndClose}
                        className="px-5 py-2.5 rounded-lg bg-[#074d1b] text-white text-xs font-bold hover:bg-[#053b14] transition-colors cursor-pointer"
                      >
                        Browse Herbal Remedies
                      </button>
                    </div>
                  ) : (
                    <>
                      {items.map((item) => {
                        const isSaved = savedItems.some((s) => s.id === item.id);
                        return (
                          <div
                            key={item.id}
                            className="flex gap-3.5 p-3.5 rounded-xl border border-gray-200 bg-white"
                          >
                            <div className="w-16 h-16 rounded-lg bg-[#fafafa] border border-gray-100 p-1.5 flex items-center justify-center shrink-0">
                              <img
                                src={item.image}
                                alt={item.name}
                                className="max-w-full max-h-full object-contain"
                              />
                            </div>
                            <div className="flex-1 min-w-0">
                              <h3 className="font-bold text-sm text-gray-900 leading-snug truncate">
                                {item.name}
                              </h3>
                              {item.subtitle && (
                                <p className="text-xs text-[#197254] font-medium mt-0.5 truncate">
                                  {item.subtitle.startsWith('Pack:') ? item.subtitle : `Pack: ${item.subtitle}`}
                                </p>
                              )}
                              {item.customItems && (
                                <p className="text-[11px] text-[#197254] font-medium mt-0.5 line-clamp-2">
                                  Includes: {item.customItems.join(', ')}
                                </p>
                              )}
                              <div className="flex items-center justify-between mt-3">
                                <span className="font-extrabold text-sm text-[#054223] tabular-nums">
                                  {formatStorePrice(item.price * item.quantity, currency)}
                                </span>
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => onUpdateQty(item.id, -1)}
                                    aria-label="Decrease quantity"
                                    className="w-7 h-7 rounded-md border border-gray-200 flex items-center justify-center text-gray-600 hover:bg-gray-50 cursor-pointer"
                                  >
                                    <Minus className="w-3 h-3" />
                                  </button>
                                  <span className="w-6 text-center text-xs font-bold text-gray-900 tabular-nums">
                                    {item.quantity}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => onUpdateQty(item.id, 1)}
                                    aria-label="Increase quantity"
                                    className="w-7 h-7 rounded-md border border-gray-200 flex items-center justify-center text-gray-600 hover:bg-gray-50 cursor-pointer"
                                  >
                                    <Plus className="w-3 h-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleSaveFromCart(item)}
                                    aria-label={isSaved ? 'Remove from saved' : 'Save for later'}
                                    title={isSaved ? 'Saved' : 'Save for later'}
                                    className={`ml-1 p-1 rounded transition-colors cursor-pointer ${
                                      isSaved ? 'text-[#dcb555]' : 'text-gray-400 hover:text-[#074d1b]'
                                    }`}
                                  >
                                    <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onRemove(item.id)}
                                    aria-label="Remove item"
                                    className="p-1 text-gray-400 hover:text-red-600 transition-colors cursor-pointer"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}

                      {/* Apply Promo Code Card */}
                      <div className="p-4 rounded-xl border border-gray-200 bg-white space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2 text-xs font-bold text-[#054223]">
                            <Tag className="w-3.5 h-3.5 text-[#074d1b]" />
                            <span>Apply Promo Code</span>
                          </div>
                          {wcActive && wcAppliedCoupons.length > 0 ? (
                            <div className="flex flex-wrap items-center gap-1.5">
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
                                  className="text-[11px] font-semibold text-red-600 hover:underline cursor-pointer"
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
                                  setPromoInput('');
                                  setPromoError('');
                                }}
                                className="text-[11px] font-semibold text-red-600 hover:underline cursor-pointer"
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
                                applyPromoCode(promoInput);
                              }
                            }}
                            placeholder={wcActive ? 'ENTER WOOCOMMERCE COUPON' : 'ENTER CODE (E.G. HIKMAT10)'}
                            className="flex-1 min-w-0 px-3 py-2 text-xs border border-gray-300 rounded-lg uppercase tracking-wide placeholder:text-gray-400 focus:outline-none focus:border-[#074d1b]"
                          />
                          <button
                            type="button"
                            onClick={() => applyPromoCode(promoInput)}
                            className="px-4 py-2 rounded-lg bg-[#054223] hover:bg-[#074d1b] text-white font-bold text-xs transition-colors cursor-pointer shrink-0"
                          >
                            Apply
                          </button>
                        </div>

                        {promoError && <p className="text-[11px] text-red-600 font-medium">{promoError}</p>}

                        {!wcActive && (
                          <div className="flex flex-wrap gap-2">
                            {(['HIKMAT10', 'KARAR200', 'FREESHIP'] as const).map((code) => {
                              const isSelected = appliedPromo === code;
                              return (
                                <button
                                  key={code}
                                  type="button"
                                  onClick={() => applyPromoCode(code)}
                                  className={`px-2.5 py-1 rounded-md border text-[11px] font-bold tracking-wide transition-colors cursor-pointer ${
                                    isSelected
                                      ? 'bg-[#e9f8e6] border-[#074d1b] text-[#054223]'
                                      : 'bg-white border-gray-200 text-gray-600 hover:border-[#074d1b] hover:text-[#054223]'
                                  }`}
                                >
                                  {code}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </div>

                {/* Drawer Footer Totals + CTAs */}
                {items.length > 0 && (
                  <div className="p-5 border-t border-gray-200 dark:border-emerald-900 bg-white dark:bg-[#0b1610] space-y-3 shrink-0">
                    <div className="space-y-1.5 text-sm">
                      <div className="flex justify-between text-gray-600 dark:text-gray-300 text-xs">
                        <span>Subtotal</span>
                        <span className="font-semibold text-gray-900 dark:text-white tabular-nums">
                          {formatStorePrice(subtotal, currency)}
                        </span>
                      </div>
                      {discount > 0 && (
                        <div className="flex justify-between text-[#074d1b] dark:text-emerald-400 text-xs">
                          <span>Discount ({activeCouponLabel || 'Coupon'})</span>
                          <span className="font-semibold tabular-nums">- {formatStorePrice(discount, currency)}</span>
                        </div>
                      )}
                      {taxAmount > 0 && (
                        <div className="flex justify-between text-gray-600 dark:text-gray-300 text-xs">
                          <span>Estimated Tax ({taxRatePercent}%)</span>
                          <span className="font-semibold text-gray-900 dark:text-white tabular-nums">
                            {formatStorePrice(taxAmount, currency)}
                          </span>
                        </div>
                      )}
                      <div className="flex justify-between text-gray-600 dark:text-gray-300 text-xs">
                        <span>Delivery Charges</span>
                        <span className="font-semibold text-gray-900 dark:text-white tabular-nums">
                          {deliveryFee === 0 ? 'FREE' : formatStorePrice(deliveryFee, currency)}
                        </span>
                      </div>
                      <div className="flex justify-between text-sm font-extrabold text-gray-900 dark:text-white pt-2 border-t border-gray-100 dark:border-emerald-900">
                        <span>Total Payable</span>
                        <span className="text-[#054223] dark:text-[#facc15] tabular-nums">{formatStorePrice(total, currency)}</span>
                      </div>
                    </div>

                    <motion.button
                      whileHover={{ scale: 1.015 }}
                      whileTap={{ scale: 0.98 }}
                      type="button"
                      onClick={() => setStep('checkout')}
                      className="btn-sheen w-full py-3 rounded-lg bg-[#054223] hover:bg-[#074d1b] text-white font-bold text-sm transition-colors cursor-pointer"
                    >
                      Proceed to Checkout
                    </motion.button>
                    <motion.button
                      whileHover={{ scale: 1.015 }}
                      whileTap={{ scale: 0.98 }}
                      type="button"
                      onClick={() => {
                        if (onOpenOnlineSend) {
                          const lines = items.map(
                            (i) =>
                              `- ${i.name} x${i.quantity} (Rs. ${(i.price * i.quantity).toLocaleString()})`
                          );
                          const summaryText = `Assalam-o-Alaikum Karar Matab!\nOrder Summary:\n${lines.join('\n')}\nSubtotal: Rs. ${subtotal.toLocaleString()}${
                            discount > 0 ? `\nPromo (${appliedPromo}): -Rs. ${discount.toLocaleString()}` : ''
                          }\nDelivery Charges: ${
                            deliveryFee === 0 ? 'FREE' : `Rs. ${deliveryFee.toLocaleString()}`
                          }\nTotal Payable: Rs. ${total.toLocaleString()}`;
                          onOpenOnlineSend({
                            title: 'Order & Send on WhatsApp',
                            defaultMessage: summaryText,
                            items,
                            total,
                            clearCartOnPlace: true,
                          });
                        } else {
                          handleCopyWhatsApp();
                        }
                      }}
                      className="btn-sheen w-full py-2.5 rounded-lg bg-[#1ec856] hover:bg-[#19b34a] text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      {copiedWhatsApp ? (
                        <>
                          <Check className="w-4 h-4" />
                          <span>Order Copied for WhatsApp!</span>
                        </>
                      ) : (
                        <>
                          <MessageCircle className="w-4 h-4" />
                          <span>Order &amp; Send on WhatsApp</span>
                        </>
                      )}
                    </motion.button>
                  </div>
                )}
              </>
            )}

            {step === 'success' && completedOrder && (() => {
              const liveCompletedOrder =
                orders.find((o) => o.orderId === completedOrder.orderId) || completedOrder;
              const isLocked = Boolean(liveCompletedOrder.awaitingConfirmation);
              return (
              <div className="flex-1 p-5 flex flex-col items-center text-center bg-white overflow-y-auto">
                <div className="w-12 h-12 rounded-full bg-[#e6f3ea] text-[#115e30] flex items-center justify-center mb-3 shrink-0">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-extrabold text-[#053519] tracking-tight">
                  Order #{liveCompletedOrder.orderId} {isLocked ? 'Submitted' : 'Confirmed'}
                </h3>
                <p className="text-xs text-gray-600 mt-1 max-w-[300px] leading-relaxed">
                  JazakAllah Khair, <strong className="text-gray-900">{liveCompletedOrder.customerName}</strong>! ({submittedPaymentLabel}) Once Admin confirms your order for{' '}
                  <strong className="text-gray-900">{liveCompletedOrder.city}</strong>, your receipt &amp; tracking will advance automatically.
                </p>

                <div className="w-full mt-4">
                  <ThermalReceiptPrinter
                    order={liveCompletedOrder}
                    locked={isLocked}
                    autoPrint={!isLocked}
                    autoPrintOnUnlock={true}
                    compact={true}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3 w-full mt-4 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      const id = liveCompletedOrder.orderId;
                      resetAndClose();
                      onTrackOrder(id);
                    }}
                    className="py-2.5 px-3 rounded-lg border border-[#074d1b] text-[#074d1b] hover:bg-[#f2faf4] font-bold text-xs transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Track Order
                  </button>
                  <button
                    type="button"
                    onClick={resetAndClose}
                    className="py-2.5 px-3 rounded-lg bg-[#074d1b] hover:bg-[#053b14] text-white font-bold text-xs transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Continue Shopping
                  </button>
                </div>
              </div>
              );
            })()}
          </>
        )}

        {/* TAB 2: SAVED ITEMS */}
        {activeTab === 'saved' && (
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-white">
            {savedItems.length === 0 ? (
              <div className="text-center py-16 px-4">
                <div className="w-14 h-14 rounded-full bg-[#f8f1dc] text-[#054223] flex items-center justify-center mx-auto mb-4">
                  <Bookmark className="w-7 h-7" />
                </div>
                <p className="font-bold text-gray-900 text-base mb-1">No saved remedies yet</p>
                <p className="text-xs text-gray-500 mb-5 leading-relaxed">
                  Bookmark any product from your bag or product view to keep it ready for your next order.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('bag')}
                  className="px-5 py-2.5 rounded-lg bg-[#054223] text-white text-xs font-bold hover:bg-[#074d1b] cursor-pointer"
                >
                  Back to Bag
                </button>
              </div>
            ) : (
              savedItems.map((product) => (
                <div
                  key={product.id}
                  className="flex gap-3.5 p-3.5 rounded-xl border border-gray-200 bg-white"
                >
                  <div className="w-16 h-16 rounded-lg bg-[#fafafa] border border-gray-100 p-1.5 flex items-center justify-center shrink-0">
                    <img
                      src={product.image}
                      alt={product.name}
                      className="max-w-full max-h-full object-contain"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-sm text-gray-900 truncate">{product.name}</h3>
                    {product.subtitle && (
                      <p className="text-xs text-[#197254] font-medium mt-0.5 truncate">{product.subtitle}</p>
                    )}
                    <p className="font-extrabold text-sm text-[#054223] mt-1 tabular-nums">
                      {formatStorePrice(product.price, currency)}
                    </p>
                    <div className="flex items-center gap-2 mt-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          onMoveSavedToCart(product);
                          setActiveTab('bag');
                          setStep('cart');
                        }}
                        className="px-3 py-1.5 rounded-md bg-[#054223] hover:bg-[#074d1b] text-white text-xs font-bold cursor-pointer"
                      >
                        Move to Bag
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleSaveProduct(product)}
                        className="px-2.5 py-1.5 rounded-md border border-gray-200 text-gray-600 hover:text-red-600 text-xs font-semibold cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB 3: ORDERS */}
        {activeTab === 'orders' && (
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-white">
            {orders.length === 0 ? (
              <div className="text-center py-16 px-4">
                <div className="w-14 h-14 rounded-full bg-[#e8f5e3] text-[#074d1b] flex items-center justify-center mx-auto mb-4">
                  <Package className="w-7 h-7" />
                </div>
                <p className="font-bold text-gray-900 text-base mb-1">No orders placed yet</p>
                <p className="text-xs text-gray-500 mb-5 leading-relaxed">
                  Complete checkout in your Bag to receive a live tracking ID and Cash on Delivery dispatch updates.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('bag')}
                  className="px-5 py-2.5 rounded-lg bg-[#054223] text-white text-xs font-bold hover:bg-[#074d1b] cursor-pointer"
                >
                  View Bag
                </button>
              </div>
            ) : (
              orders.map((order) => (
                <div
                  key={order.orderId}
                  className="p-4 rounded-xl border border-gray-200 bg-white space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-extrabold text-sm text-[#054223] tabular-nums">
                      #{order.orderId}
                    </span>
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-md bg-[#e6f3ea] text-[#074d1b]">
                      {order.status}
                    </span>
                  </div>
                  <div className="text-xs text-gray-600 space-y-0.5">
                    <p>
                      <strong className="text-gray-800">{order.customerName}</strong> · {order.city}
                    </p>
                    <p>
                      {order.items.reduce((s, i) => s + i.quantity, 0)} item(s) ·{' '}
                      <strong className="text-[#054223] tabular-nums">
                        {formatStorePrice(order.total, currency)}
                      </strong>{' '}
                      ({order.paymentMethod || 'Cash on Delivery'})
                    </p>
                  </div>
                  <div className="pt-1 flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        resetAndClose();
                        onTrackOrder(order.orderId);
                      }}
                      className="px-3 py-1.5 rounded-lg border border-[#074d1b] text-[#074d1b] hover:bg-[#f2faf4] text-xs font-bold cursor-pointer"
                    >
                      Track Order
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </motion.div>
    </motion.div>
      )}
    </AnimatePresence>
  );
}

/* -------------------------------------------------------------------------- */
/*               PRODUCT OPTIONS / FINISHES SLIDE-OVER DRAWER                 */
/* -------------------------------------------------------------------------- */
const PACK_OPTIONS = [
  { id: '100g', label: 'Standard', weight: '100g / 1 Jar', multiplier: 1 },
  { id: '250g', label: 'Family', weight: '250g / 2 Jars', multiplier: 1.85 },
  { id: '500g', label: 'Course', weight: '500g / 3 Jars', multiplier: 2.6 },
] as const;

const FINISH_OPTIONS = [
  { id: 'glass', name: 'Amber Glass', swatch: 'linear-gradient(135deg, #c99a62, #70452a 60%, #e3bf8c)', add: 0 },
  { id: 'reserve', name: 'Gold Seal', swatch: 'linear-gradient(135deg, #facc15, #a16207 60%, #fef08a)', add: 150 },
  { id: 'raw', name: 'Herbal Tin', swatch: 'linear-gradient(135deg, #074d1b, #032412 65%, #34d399)', add: 90 },
] as const;

export function ProductQuickViewModal({
  product,
  onClose,
  onAddToCart,
  isSaved = false,
  onToggleSave,
  onViewFullPage,
}: {
  product: Product | null;
  onClose: () => void;
  onAddToCart: (
    product: Product,
    qty: number,
    variantNote?: string,
    sourceRect?: FlightSourceRect
  ) => void;
  isSaved?: boolean;
  onToggleSave?: (product: Product, sourceRect?: FlightSourceRect) => void;
  onViewFullPage?: (product: Product) => void;
}) {
  const prefersReduced = useReducedMotion();
  const [qty, setQty] = useState(1);
  const [packId, setPackId] = useState<(typeof PACK_OPTIONS)[number]['id']>('100g');
  const [finishId, setFinishId] = useState<(typeof FINISH_OPTIONS)[number]['id']>('glass');
  const [sweepKey, setSweepKey] = useState(0);
  const [imagePulse, setImagePulse] = useState(false);
  const previewBoxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (product) {
      setQty(1);
      setPackId('100g');
      setFinishId('glass');
      setSweepKey((k) => k + 1);
    }
  }, [product?.id]);

  const activePack = PACK_OPTIONS.find((p) => p.id === packId) || PACK_OPTIONS[0];
  const activeFinish = FINISH_OPTIONS.find((f) => f.id === finishId) || FINISH_OPTIONS[0];
  const computedUnitPrice = product
    ? Math.round(product.price * activePack.multiplier) + activeFinish.add
    : 0;
  const rollingTotal = useRollingPrice(computedUnitPrice * qty, 480);

  const triggerOptionChange = (fn: () => void) => {
    fn();
    setSweepKey((k) => k + 1);
    if (!prefersReduced) {
      setImagePulse(true);
      window.setTimeout(() => setImagePulse(false), 320);
    }
  };

  const captureRect = (): FlightSourceRect | undefined => {
    const r = previewBoxRef.current?.getBoundingClientRect();
    if (!r) return undefined;
    return { left: r.left, top: r.top, width: r.width, height: r.height };
  };

  const chosenVariantLabel = `${activePack.label} (${activePack.weight}), ${activeFinish.name}`;
  const pricedProduct = product ? { ...product, price: computedUnitPrice } : null;

  return (
    <AnimatePresence>
      {product && pricedProduct && (
        <div className="fixed inset-0 z-50 overflow-hidden">
          {/* Scrim Backdrop darkening smoothly */}
          <motion.div
            key={`qv-backdrop-${product.id}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReduced ? 0.2 : 0.55, ease: [0.87, 0, 0.13, 1] }}
            className="fixed inset-0 bg-black/50 backdrop-blur-[2px]"
            onClick={onClose}
          />

          {/* Right Slide-Over Finishes & Options Drawer */}
          <motion.div
            key={`qv-drawer-${product.id}`}
            initial={prefersReduced ? { opacity: 0 } : { x: '110%', opacity: 0.5 }}
            animate={{ x: '0%', opacity: 1 }}
            exit={prefersReduced ? { opacity: 0 } : { x: '110%', opacity: 0.5 }}
            transition={{
              duration: prefersReduced ? 0.22 : 0.65,
              delay: prefersReduced ? 0 : 0.1,
              ease: [0.87, 0, 0.13, 1],
            }}
            onClick={(e) => e.stopPropagation()}
            className="fixed right-0 top-0 bottom-0 w-full max-w-[440px] bg-white dark:bg-[#0e1b14] shadow-2xl border-l border-gray-200 dark:border-emerald-900 flex flex-col justify-between overflow-y-auto"
          >
            <div>
              {/* Drawer Header */}
              <div className="flex items-center justify-between px-5 py-4 bg-[#054223] text-white sticky top-0 z-20">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#facc15] block">
                    {product.category}
                  </span>
                  <h3 className="text-base font-extrabold leading-tight truncate max-w-[310px]">
                    {product.name}
                  </h3>
                </div>
                <motion.button
                  whileHover={{ scale: 1.08 }}
                  whileTap={{ scale: 0.92 }}
                  onClick={onClose}
                  aria-label="Close options drawer"
                  className="p-1.5 rounded-full hover:bg-white/15 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </motion.button>
              </div>

              <div className="p-5 space-y-5">
                {/* Preview Box with Diagonal Light Sweep on Option Change */}
                <motion.div
                  ref={previewBoxRef}
                  animate={{ scale: imagePulse ? 1.02 : 1 }}
                  transition={{ duration: 0.24, ease: 'easeOut' }}
                  className="relative bg-[#f8faf7] dark:bg-[#13241b] border border-gray-200 dark:border-emerald-900/80 rounded-2xl p-5 flex items-center justify-center h-48 overflow-hidden"
                >
                  {product.badge && (
                    <span className="absolute top-3 left-3 bg-[#e61610] text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full z-10">
                      {product.badge}
                    </span>
                  )}

                  {/* Light Sweep Overlay */}
                  {!prefersReduced && (
                    <motion.div
                      key={sweepKey}
                      aria-hidden="true"
                      initial={{ x: '-140%' }}
                      animate={{ x: '260%' }}
                      transition={{ duration: 0.95, ease: 'easeInOut' }}
                      className="pointer-events-none absolute inset-y-0 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/55 to-transparent z-20"
                    />
                  )}

                  <img
                    src={product.image}
                    alt={product.name}
                    className="max-h-36 object-contain relative z-10 drop-shadow-sm"
                  />

                  <span className="absolute bottom-2.5 right-3 text-[10.5px] font-bold text-[#074d1b] dark:text-[#facc15] bg-white/90 dark:bg-black/40 px-2.5 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800">
                    {activePack.label} · {activeFinish.name}
                  </span>
                </motion.div>

                {/* Packaging / Finish Chips with Springy Ring */}
                <motion.div
                  initial={prefersReduced ? false : { y: 14, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ duration: 0.45, delay: 0.18, ease: EASE_PREMIUM }}
                  className="space-y-2"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-gray-800 dark:text-gray-200">Packaging</span>
                    <span className="font-semibold text-[#074d1b] dark:text-[#facc15]">
                      {activeFinish.name}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2.5">
                    {FINISH_OPTIONS.map((f) => {
                      const active = finishId === f.id;
                      return (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => triggerOptionChange(() => setFinishId(f.id))}
                          className="relative rounded-xl border border-gray-200 dark:border-emerald-900 p-2.5 flex flex-col items-center gap-1.5 bg-white dark:bg-[#13241b] cursor-pointer hover:border-emerald-400 transition-colors"
                        >
                          <span className="relative w-9 h-9 rounded-full flex items-center justify-center">
                            {active && (
                              <motion.span
                                layoutId={`qv-prep-ring-${product.id}`}
                                transition={{ type: 'spring', stiffness: 360, damping: 20 }}
                                className="absolute -inset-1 rounded-full border-2 border-[#074d1b] dark:border-[#facc15]"
                              />
                            )}
                            <span
                              className="w-7 h-7 rounded-full shadow-inner border border-black/15"
                              style={{ background: f.swatch }}
                            />
                          </span>
                          <span className="text-[11px] font-bold text-gray-800 dark:text-gray-200">
                            {f.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </motion.div>

                {/* Pack Size Segmented Thumb Selector */}
                <motion.div
                  initial={prefersReduced ? false : { y: 14, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ duration: 0.45, delay: 0.24, ease: EASE_PREMIUM }}
                  className="space-y-2"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-gray-800 dark:text-gray-200">Pack Size</span>
                    <span className="font-semibold text-[#074d1b] dark:text-[#facc15]">
                      {activePack.weight}
                    </span>
                  </div>
                  <div className="relative grid grid-cols-3 p-1 rounded-xl bg-gray-100 dark:bg-[#13241b] border border-gray-200 dark:border-emerald-900">
                    {PACK_OPTIONS.map((opt) => {
                      const active = packId === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => triggerOptionChange(() => setPackId(opt.id))}
                          className={`relative z-10 py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                            active
                              ? 'text-[#054223] dark:text-[#142611]'
                              : 'text-gray-600 dark:text-gray-300 hover:text-gray-900'
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId={`qv-size-thumb-${product.id}`}
                              transition={{ type: 'spring', stiffness: 360, damping: 22 }}
                              className="absolute inset-0 bg-white dark:bg-[#facc15] rounded-lg shadow-sm -z-10"
                            />
                          )}
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </motion.div>

                {/* Description & Benefits */}
                <motion.div
                  initial={prefersReduced ? false : { y: 14, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ duration: 0.45, delay: 0.3, ease: EASE_PREMIUM }}
                  className="space-y-2.5 pt-1"
                >
                  <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
                    {product.description}
                  </p>
                  <ul className="space-y-1">
                    {product.benefits.slice(0, 3).map((b) => (
                      <li key={b} className="text-xs text-gray-700 dark:text-gray-200 flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#19b34a] shrink-0" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </motion.div>
              </div>
            </div>

            {/* Sticky Drawer Footer with Rolling Price & Flying Launch Actions */}
            <div className="sticky bottom-0 bg-white dark:bg-[#0e1b14] border-t border-gray-200 dark:border-emerald-900 p-4 space-y-3 z-20">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[11px] text-gray-500 dark:text-gray-400 block">
                    Total ({qty} × Rs. {computedUnitPrice.toLocaleString()})
                  </span>
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-extrabold text-[#054223] dark:text-[#facc15] tabular-nums">
                      Rs. {rollingTotal.toLocaleString()}
                    </span>
                    {product.originalPrice && (
                      <span className="text-xs text-gray-400 line-through tabular-nums">
                        Rs. {Math.round(product.originalPrice * activePack.multiplier * qty).toLocaleString()}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center border border-gray-300 dark:border-emerald-800 rounded-xl bg-gray-50 dark:bg-[#13241b]">
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="px-2.5 py-2 text-gray-700 dark:text-gray-200 hover:bg-gray-200/70 dark:hover:bg-emerald-900 rounded-l-xl cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="px-3 text-sm font-bold tabular-nums">{qty}</span>
                  <button
                    type="button"
                    onClick={() => setQty((q) => q + 1)}
                    aria-label="Increase quantity"
                    className="px-2.5 py-2 text-gray-700 dark:text-gray-200 hover:bg-gray-200/70 dark:hover:bg-emerald-900 rounded-r-xl cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {onToggleSave && (
                  <motion.button
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.94 }}
                    type="button"
                    onClick={() => {
                      const rect = captureRect();
                      onToggleSave(pricedProduct, rect);
                      onClose();
                    }}
                    aria-label={isSaved ? 'Remove from favourites' : 'Save to favourites'}
                    className={`py-2.5 px-3.5 rounded-xl border font-bold text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                      isSaved
                        ? 'border-rose-300 bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-300'
                        : 'border-gray-300 dark:border-emerald-800 text-gray-800 dark:text-gray-100 hover:bg-gray-50 dark:hover:bg-[#13241b]'
                    }`}
                  >
                    <Heart className={`w-4 h-4 ${isSaved ? 'fill-current text-rose-500' : ''}`} />
                    <span>{isSaved ? 'Saved' : 'Favourite'}</span>
                  </motion.button>
                )}

                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => {
                    const rect = captureRect();
                    onAddToCart(pricedProduct, qty, chosenVariantLabel, rect);
                    onClose();
                  }}
                  className="btn-sheen flex-1 py-2.5 px-4 rounded-xl bg-[#074d1b] hover:bg-[#053b14] text-white font-bold text-sm transition-colors cursor-pointer inline-flex items-center justify-center gap-2 shadow-md"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>Add to Bag</span>
                </motion.button>
              </div>

              {onViewFullPage && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onViewFullPage(product);
                  }}
                  className="w-full text-center text-xs font-bold text-[#074d1b] dark:text-[#facc15] hover:underline cursor-pointer"
                >
                  Open Full Product Page →
                </button>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

/* -------------------------------------------------------------------------- */
/*                           CUSTOMIZE BASKET MODAL                           */
/* -------------------------------------------------------------------------- */
export function CustomizeBasketModal({
  basket,
  onClose,
  onAddCustomBasket,
}: {
  basket: BasketDeal | null;
  onClose: () => void;
  onAddCustomBasket: (basket: BasketDeal, selectedNames: string[], discountedPrice: number) => void;
}) {
  const [selected, setSelected] = useState<string[]>(basket ? basket.defaultItems : []);

  React.useEffect(() => {
    if (basket) setSelected(basket.defaultItems);
  }, [basket]);

  const toggleItem = (name: string) => {
    if (selected.includes(name)) {
      setSelected(selected.filter((x) => x !== name));
    } else if (selected.length < 3) {
      setSelected([...selected, name]);
    } else {
      setSelected([...selected.slice(1), name]);
    }
  };

  const sumOriginal = selected.reduce((acc, name) => {
    const found = BASKET_PICK_OPTIONS.find((o) => o.name === name);
    return acc + (found ? found.price : 1499);
  }, 0);
  const discountedTotal = selected.length === 3 ? Math.round(sumOriginal * 0.7) : (basket?.price ?? 0);

  return (
    <AnimatePresence>
      {basket && (
        <motion.div
          key="basket-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-[1px]"
          onClick={onClose}
        >
          <motion.div
            key="basket-modal-dialog"
            initial={{ opacity: 0, scale: 0.94, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ duration: 0.26, ease: EASE_PREMIUM }}
            className="bg-white rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl border border-gray-200 max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
        <div className="bg-[#054223] text-white px-5 py-4 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-base">{basket.name}</h3>
            <p className="text-xs text-green-200">Pick any 3 pure Unani items & save 30% automatically</p>
          </div>
          <button onClick={onClose} className="p-1 rounded-full hover:bg-white/10 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 gap-3">
          {BASKET_PICK_OPTIONS.map((opt) => {
            const isPicked = selected.includes(opt.name);
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => toggleItem(opt.name)}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col items-center text-center ${
                  isPicked
                    ? 'border-[#074d1b] bg-[#e9f8e6] ring-2 ring-[#074d1b]/30'
                    : 'border-gray-200 bg-white hover:border-green-300'
                }`}
              >
                <img src={opt.image} alt={opt.name} className="h-14 object-contain mb-2" />
                <span className="text-xs font-bold text-gray-900">{opt.name}</span>
                <span className="text-[11px] text-gray-500 tabular-nums">PKR {opt.price.toLocaleString()}</span>
                <span
                  className={`mt-1.5 text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    isPicked ? 'bg-[#074d1b] text-white' : 'bg-gray-100 text-gray-600'
                  }`}
                >
                  {isPicked ? 'Selected' : 'Select'}
                </span>
              </button>
            );
          })}
        </div>

        <div className="px-5 py-4 bg-[#fef4d0] border-t border-amber-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs text-gray-700 font-medium">
              Selected ({selected.length}/3):{' '}
              <span className="font-bold text-[#054223]">{selected.join(' + ') || 'Choose 3 items'}</span>
            </p>
            <p className="text-sm font-extrabold text-[#054223] tabular-nums">
              Basket Price: PKR {discountedTotal.toLocaleString()}{' '}
              <span className="text-xs font-normal text-gray-500 line-through">PKR {sumOriginal.toLocaleString()}</span>
              <span className="ml-2 text-xs text-red-600 font-bold">30% OFF</span>
            </p>
          </div>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.96 }}
            disabled={selected.length !== 3}
            onClick={() => {
              onAddCustomBasket(basket, selected, discountedTotal);
              onClose();
            }}
            className="btn-sheen px-5 py-2.5 rounded-lg bg-[#074d1b] hover:bg-[#053b14] disabled:opacity-40 text-white font-bold text-sm transition-colors cursor-pointer"
          >
            Add Custom Basket to Cart
          </motion.button>
        </div>
      </motion.div>
    </motion.div>
      )}
    </AnimatePresence>
  );
}

/* -------------------------------------------------------------------------- */
/*                           BOOK YOUR REMEDY MODAL                           */
/* -------------------------------------------------------------------------- */
export function BookRemedyModal({
  isOpen,
  onClose,
  categories = HEALTH_CATEGORIES,
}: {
  isOpen: boolean;
  onClose: () => void;
  categories?: CategoryRecord[];
}) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [concern, setConcern] = useState(categories[0]?.name || HEALTH_CATEGORIES[0].name);
  const [notes, setNotes] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await submitContactMessage({
        name: name.trim(),
        email: `${phone.replace(/[^0-9a-zA-Z]/g, '') || 'guest'}@consultation.kararmatab.com`,
        phone: phone.trim(),
        subject: `Hakeem Consultation: ${concern}`,
        message: notes.trim() || `Consultation request regarding ${concern}`,
      });
      if (!res.ok) {
        setSubmitError(res.error || 'Could not submit consultation request. Please try again.');
        return;
      }
      await new Promise((resolve) => window.setTimeout(resolve, 860));
      setSubmitted(true);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="remedy-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-[1px]"
          onClick={onClose}
        >
          <motion.div
            key="remedy-dialog"
            initial={{ opacity: 0, scale: 0.94, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ duration: 0.26, ease: EASE_PREMIUM }}
            className="bg-white rounded-2xl max-w-md w-full overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
        <div className="bg-[#054223] text-white px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-yellow-400" />
            <h3 className="font-bold text-base">Book Your Unani Remedy Consultation</h3>
          </div>
          <button onClick={onClose} className="p-1 rounded-full hover:bg-white/10 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {submitted ? (
          <div className="p-6 text-center space-y-3">
            <CheckCircle2 className="w-12 h-12 text-[#19b34a] mx-auto" />
            <h4 className="font-bold text-lg text-gray-900">Consultation Request Booked!</h4>
            <p className="text-sm text-gray-600">
              Our senior Hakeem at Karar Matab will contact <strong>{name}</strong> on <strong>{phone}</strong> regarding{' '}
              <strong>{concern}</strong> within 2 hours.
            </p>
            <button
              onClick={() => {
                setSubmitted(false);
                onClose();
              }}
              className="mt-2 px-6 py-2 rounded-lg bg-[#074d1b] text-white font-bold text-sm cursor-pointer"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-5 space-y-3.5">
            <p className="text-xs text-gray-600">
              Share your wellness goals and receive a personalized 100% pure Unani herbal prescription.
            </p>
            {submitError && (
              <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
                {submitError}
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Your Name</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter full name"
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:border-[#074d1b]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">WhatsApp / Phone Number</label>
              <input
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="03XX-XXXXXXX"
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:border-[#074d1b]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Health Category</label>
              <select
                value={concern}
                onChange={(e) => setConcern(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:border-[#074d1b]"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
                <option value="Women Care 2026">Women Care 2026</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Symptoms or Notes (Optional)</label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Briefly describe how we can help..."
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:border-[#074d1b]"
              />
            </div>
            <SendAnimatedButton
              type="submit"
              fullWidth
              variant="emerald"
              size="md"
              label="Book Remedy Consultation"
              sentLabel="Sent!"
              isSending={submitting}
              hasError={Boolean(submitError)}
              disabled={submitting}
              className="btn-sheen"
            />
          </form>
        )}
      </motion.div>
    </motion.div>
      )}
    </AnimatePresence>
  );
}

/* -------------------------------------------------------------------------- */
/*                     UTILITY MODAL (TRACK / LOGIN / INFO)                   */
/* -------------------------------------------------------------------------- */
export type UtilityModalType =
  | null
  | 'track'
  | 'help'
  | 'auth'
  | 'blog'
  | 'about'
  | 'contact'
  | 'faq'
  | 'privacy'
  | 'terms';

export function UtilityModal({
  type,
  onClose,
  orders,
  user,
  onLogin,
  onLogout,
}: {
  type: UtilityModalType;
  onClose: () => void;
  orders: PlacedOrder[];
  user: { name: string; email: string } | null;
  onLogin: (user: { name: string; email: string }) => void;
  onLogout: () => void;
}) {
  const [orderQuery, setOrderQuery] = useState('');
  const [remoteModalOrder, setRemoteModalOrder] = useState<PlacedOrder | null>(null);
  const [modalTrackBusy, setModalTrackBusy] = useState(false);
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authModalError, setAuthModalError] = useState<string | null>(null);
  const [authModalBusy, setAuthModalBusy] = useState(false);
  const [isRegister, setIsRegister] = useState(false);

  const normalizedModalQ = orderQuery.trim().replace(/^#/, '').toLowerCase();
  const localModalOrder = normalizedModalQ
    ? orders.find((o) => o.orderId.replace(/^#/, '').toLowerCase() === normalizedModalQ) || null
    : orders.length > 0
    ? orders[0]
    : null;
  const matchedOrder =
    remoteModalOrder &&
    (!normalizedModalQ ||
      remoteModalOrder.orderId.replace(/^#/, '').toLowerCase() === normalizedModalQ)
      ? remoteModalOrder
      : remoteModalOrder || localModalOrder;

  const handleModalTrack = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleaned = orderQuery.trim().replace(/^#/, '').trim();
    if (!cleaned) return;
    setModalTrackBusy(true);
    try {
      const supaOrd = await trackSupabaseOrder(cleaned);
      if (supaOrd) {
        setRemoteModalOrder(supaOrd);
        return;
      }
      const res = await fetch(`/api/orders/${encodeURIComponent(cleaned)}`);
      if (res.ok) {
        const data = (await res.json()) as { order?: PlacedOrder };
        setRemoteModalOrder(data.order || null);
      } else {
        setRemoteModalOrder(null);
      }
    } catch {
      setRemoteModalOrder(null);
    } finally {
      setModalTrackBusy(false);
    }
  };

  return (
    <AnimatePresence>
      {type && (
        <motion.div
          key="utility-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-[1px]"
          onClick={onClose}
        >
          <motion.div
            key={`utility-dialog-${type}`}
            initial={{ opacity: 0, scale: 0.94, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ duration: 0.26, ease: EASE_PREMIUM }}
            className="bg-white rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl border border-gray-200"
            onClick={(e) => e.stopPropagation()}
          >
        <div className="bg-[#054223] text-white px-5 py-3.5 flex items-center justify-between">
          <h3 className="font-bold text-base">
            {type === 'track' && 'Track Your Order'}
            {type === 'help' && 'Karar Matab Customer Help'}
            {type === 'auth' && (user ? 'Your Account' : isRegister ? 'Create Account' : 'Login to Karar Matab')}
            {type === 'blog' && 'Unani Hikmat Wellness Journal'}
            {type === 'about' && 'About Karar Matab'}
            {type === 'contact' && 'Contact Karar Matab'}
            {type === 'faq' && 'Frequently Asked Questions'}
            {type === 'privacy' && 'Privacy Policy'}
            {type === 'terms' && 'Terms & Conditions'}
          </h3>
          <button onClick={onClose} className="p-1 rounded-full hover:bg-white/10 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 max-h-[75vh] overflow-y-auto space-y-4 text-sm text-gray-700">
          {type === 'track' && (
            <>
              <form onSubmit={handleModalTrack} className="flex gap-2">
                <input
                  value={orderQuery}
                  onChange={(e) => setOrderQuery(e.target.value)}
                  placeholder="Enter Order ID (e.g. KM-3497)"
                  className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:border-[#074d1b]"
                />
                <button
                  type="submit"
                  disabled={modalTrackBusy || !orderQuery.trim()}
                  className="bg-[#074d1b] hover:bg-[#053b14] disabled:opacity-50 text-white text-xs font-bold px-4 py-2 rounded-lg cursor-pointer"
                >
                  {modalTrackBusy ? 'Checking...' : 'Track'}
                </button>
              </form>
              {matchedOrder ? (
                <LivePackageTrackerCard
                  orderId={matchedOrder.orderId}
                  brandLabel="Karar Matab"
                  productTitle={matchedOrder.items?.[0]?.name || `Order #${matchedOrder.orderId}`}
                  productImage={matchedOrder.items?.[0]?.image || '/assets/aistudio/6e2ae29e-fa1a-4cb9-b228-ae8edc3fa0e3_f3d29f58.png'}
                  liveStage={
                    matchedOrder.status === 'Delivered'
                      ? 3
                      : matchedOrder.status === 'Dispatched'
                      ? 2
                      : matchedOrder.status === 'Preparing Herbal Pack'
                      ? 1
                      : 0
                  }
                  isAwaitingAdmin={Boolean(matchedOrder.awaitingConfirmation)}
                  isCancelled={matchedOrder.status === 'Cancelled'}
                  courierName={matchedOrder.courierPartner || 'TCS / Leopards Courier'}
                  trackingNumber={matchedOrder.trackingNumber}
                  city={matchedOrder.city}
                  recipientName={matchedOrder.customerName}
                  busy={modalTrackBusy}
                  onRefresh={() => void handleModalTrack()}
                />
              ) : (
                <p className="text-xs text-gray-500">
                  Place an order through the cart to receive your live tracking ID, or enter your order ID above.
                </p>
              )}
            </>
          )}

          {type === 'auth' && (
            <>
              {user ? (
                <div className="space-y-4 text-center py-3">
                  <div className="w-12 h-12 rounded-full bg-[#e3f7df] text-[#074d1b] flex items-center justify-center mx-auto">
                    <UserCheck className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="font-bold text-gray-900">{user.name}</p>
                    <p className="text-xs text-gray-500">{user.email}</p>
                  </div>
                  <button
                    onClick={() => {
                      onLogout();
                      onClose();
                    }}
                    className="px-5 py-2 rounded-lg border border-red-300 text-red-600 font-semibold text-xs hover:bg-red-50 cursor-pointer"
                  >
                    Sign Out
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setAuthModalError(null);
                    const emailNorm = authEmail.trim().toLowerCase();
                    if (!emailNorm || !authPassword) {
                      setAuthModalError('Please enter your email and password.');
                      return;
                    }
                    if (isRegister && authPassword.length < 6) {
                      setAuthModalError('Password must be at least 6 characters long.');
                      return;
                    }
                    setAuthModalBusy(true);
                    try {
                      const displayName = authName.trim() || emailNorm.split('@')[0];
                      if (supabase) {
                        if (isRegister) {
                          const { data: signUpData, error: signUpErr } = await supabase.auth.signUp({
                            email: emailNorm,
                            password: authPassword,
                            options: { data: { full_name: displayName } },
                          });
                          if (signUpErr) {
                            setAuthModalError(signUpErr.message);
                            return;
                          }
                          if (signUpData.user && signUpData.session) {
                            try {
                              await supabase.from('profiles').upsert({
                                id: signUpData.user.id,
                                full_name: displayName,
                                email: emailNorm,
                                role: 'customer',
                              });
                            } catch {}
                            setAuthPassword('');
                            onLogin({ name: displayName, email: emailNorm });
                            onClose();
                            return;
                          }
                          setAuthPassword('');
                          setAuthModalError(
                            'Account created! Please check your email inbox to confirm, then sign in.'
                          );
                          setIsRegister(false);
                          return;
                        }

                        const { data: signInData, error: signInErr } = await supabase.auth.signInWithPassword({
                          email: emailNorm,
                          password: authPassword,
                        });
                        if (!signInErr && signInData.user) {
                          const meta = signInData.user.user_metadata || {};
                          setAuthPassword('');
                          onLogin({
                            name: (meta.full_name as string) || emailNorm.split('@')[0],
                            email: emailNorm,
                          });
                          onClose();
                          return;
                        }
                        if (signInErr) {
                          setAuthModalError(signInErr.message);
                          return;
                        }
                      }

                      const endpoint = isRegister ? '/api/auth/register' : '/api/auth/login';
                      const res = await fetch(endpoint, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                          name: displayName,
                          email: emailNorm,
                          password: authPassword,
                        }),
                      });
                      const data = (await res.json().catch(() => ({}))) as {
                        user?: { name: string; email: string };
                        error?: string;
                      };
                      if (!res.ok || !data.user) {
                        setAuthModalError(data.error || 'Authentication failed.');
                        return;
                      }
                      setAuthPassword('');
                      onLogin(data.user);
                      onClose();
                    } catch {
                      setAuthModalError('Unable to reach authentication server. Please try again.');
                    } finally {
                      setAuthModalBusy(false);
                    }
                  }}
                  className="space-y-3"
                >
                  {authModalError && (
                    <p role="alert" className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                      {authModalError}
                    </p>
                  )}
                  {isRegister && (
                    <div>
                      <label className="block text-xs font-semibold mb-1">Full Name</label>
                      <input
                        required
                        value={authName}
                        onChange={(e) => setAuthName(e.target.value)}
                        placeholder="Your name"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                      />
                    </div>
                  )}
                  <div>
                    <label className="block text-xs font-semibold mb-1">Email Address</label>
                    <input
                      type="email"
                      required
                      value={authEmail}
                      onChange={(e) => setAuthEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Password</label>
                    <input
                      type="password"
                      required
                      value={authPassword}
                      onChange={(e) => setAuthPassword(e.target.value)}
                      placeholder="At least 6 characters"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={authModalBusy}
                    className="w-full py-2.5 rounded-lg bg-[#074d1b] text-white font-bold text-sm disabled:opacity-60 cursor-pointer"
                  >
                    {authModalBusy ? 'Please wait...' : isRegister ? 'Create Account' : 'Sign In'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsRegister((v) => !v);
                      setAuthModalError(null);
                    }}
                    className="w-full text-xs text-[#074d1b] font-semibold hover:underline cursor-pointer"
                  >
                    {isRegister ? 'Already have an account? Login' : 'New to Karar Matab? Register here'}
                  </button>
                </form>
              )}
            </>
          )}

          {type === 'help' && (
            <div className="space-y-3">
              <p><strong>Free Nationwide Delivery:</strong> Free shipping on all orders above PKR 2,000.</p>
              <p><strong>24/7 Herbal Support:</strong> Message us directly via the green WhatsApp button for dosage guidance or custom prescriptions.</p>
              <p><strong>Cash on Delivery:</strong> Pay in cash right at your doorstep after inspecting your sealed parcel.</p>
            </div>
          )}

          {type === 'blog' && (
            <div className="space-y-3">
              <div className="p-3 rounded-xl bg-[#fef4d0]/60 border border-amber-200">
                <h4 className="font-bold text-[#054223]">Benefits of Pure Himalayan Shilajit in Daily Vitality</h4>
                <p className="text-xs text-gray-600 mt-1">
                  Rich in fulvic acid and 84 trace minerals, authentic Unani Shilajit supports cellular stamina, joint resilience, and natural recovery.
                </p>
              </div>
              <div className="p-3 rounded-xl bg-[#eef8eb] border border-[#c7e8bd]">
                <h4 className="font-bold text-[#054223]">Triphala & Majoon e Ajeeb for Seasonal Gut Balance</h4>
                <p className="text-xs text-gray-600 mt-1">
                  Classical Unani formulations balance Mizaj (temperament) gently without synthetic laxatives or harsh stimulants.
                </p>
              </div>
            </div>
          )}

          {type === 'about' && (
            <p className="leading-relaxed">
              <strong>Karar Matab</strong> is dedicated to 100% pure Unani herbal care, uniting centuries-old classical Hikmat formulations with hygienic small-batch preparation and transparent botanical sourcing across Pakistan.
            </p>
          )}

          {type === 'contact' && (
            <div className="space-y-2">
              <p><strong>WhatsApp & Order Desk:</strong> +92 309 7668510 (24/7 Support)</p>
              <p><strong>Email:</strong> care@kararmatab.pk</p>
              <p><strong>Matab Dispensary:</strong> Lahore, Pakistan — Nationwide Cash on Delivery</p>
            </div>
          )}

          {type === 'faq' && (
            <div className="space-y-2.5 text-xs">
              <p><strong>Q: Are Karar Matab remedies 100% herbal?</strong><br />Yes, every formulation is prepared using pure botanicals, roots, seeds, and oils with zero artificial steroids.</p>
              <p><strong>Q: How long does delivery take?</strong><br />2–4 working days nationwide via Cash on Delivery. Orders over Rs. 2,000 ship free.</p>
            </div>
          )}

          {type === 'privacy' && (
            <p className="text-xs leading-relaxed">
              Your name, phone number, and delivery address are used strictly to process Cash on Delivery orders and Hakeem consultation requests. We never sell or share customer details with third parties.
            </p>
          )}

          {type === 'terms' && (
            <p className="text-xs leading-relaxed">
              All Karar Matab herbal products are traditional Unani wellness formulations. Sealed packs may be exchanged within 7 days of delivery if damaged in transit.
            </p>
          )}
        </div>
      </motion.div>
    </motion.div>
      )}
    </AnimatePresence>
  );
}
