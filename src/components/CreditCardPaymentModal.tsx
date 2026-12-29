import React, { useState, useId } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  CreditCard,
  Lock,
  ShieldCheck,
  Check,
  X,
  CheckCircle2,
  AlertCircle,
  Truck,
  Sparkles,
  ShoppingBag,
  Leaf,
  RotateCcw,
} from 'lucide-react';
import { CartItem, PlacedOrder } from './StoreModals';
import { ThermalReceiptPrinter } from './ThermalReceiptPrinter';
import { LivePackageTrackerCard } from './LivePackageTrackerCard';
import { EASE_PREMIUM } from './MotionPrimitives';

export interface CreditCardPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  sourceBadge?: string;
  cartItems: CartItem[];
  currency?: 'PKR' | 'USD' | 'AED';
  onPlaceOrder: (
    order: Omit<PlacedOrder, 'orderId' | 'createdAt' | 'status'>,
    clearCart?: boolean
  ) => PlacedOrder | Promise<PlacedOrder | null>;
  onNotify: (msg: string) => void;
  onTrackOrder?: (orderId?: string) => void;
}

/** Detect card network from starting digits */
function detectCardBrand(num: string): 'visa' | 'mastercard' | 'unionpay' | 'paypak' | 'card' {
  const clean = num.replace(/\D/g, '');
  if (clean.startsWith('4')) return 'visa';
  if (/^(5[1-5]|2[2-7])/.test(clean)) return 'mastercard';
  if (clean.startsWith('62')) return 'unionpay';
  if (/^(60|50)/.test(clean)) return 'paypak';
  return 'card';
}

export function CreditCardPaymentModal({
  isOpen,
  onClose,
  sourceBadge = 'Pure & Natural Guarantee',
  cartItems,
  currency = 'PKR',
  onPlaceOrder,
  onNotify,
  onTrackOrder,
}: CreditCardPaymentModalProps) {
  const cardGradientId = useId();

  // Calculate cart total or default order amount
  const cartSubtotal = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const cartDeliveryFee = cartSubtotal > 0 && cartSubtotal < 2000 ? 250 : 0;
  const cartTotal = cartSubtotal > 0 ? cartSubtotal + cartDeliveryFee : 0;

  // Amount configuration
  const [selectedPresetAmount, setSelectedPresetAmount] = useState<number>(
    cartTotal > 0 ? cartTotal : 1999
  );
  const [customAmountText, setCustomAmountText] = useState<string>('');
  const [useCustomAmount, setUseCustomAmount] = useState(false);

  const finalAmount =
    cartTotal > 0
      ? cartTotal
      : useCustomAmount
      ? Math.max(100, parseInt(customAmountText || '0', 10))
      : selectedPresetAmount;

  // Card Form State
  const [cardHolder, setCardHolder] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [customerPhone, setCustomerPhone] = useState('03001234567');
  const [customerCity, setCustomerCity] = useState('Lahore');
  const [customerAddress, setCustomerAddress] = useState('House #12, Herbal Street');
  const [saveCard, setSaveCard] = useState(true);

  // Status & Confirmation State
  const [phase, setPhase] = useState<'form' | 'processing' | 'success'>('form');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<PlacedOrder | null>(null);

  const cardBrand = detectCardBrand(cardNumber);

  // Auto-format card number into groups of 4
  const handleCardNumberChange = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 16);
    const groups = digits.match(/.{1,4}/g);
    setCardNumber(groups ? groups.join(' ') : digits);
    if (errorMsg) setErrorMsg(null);
  };

  // Auto-format expiry MM/YY
  const handleExpiryChange = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 4);
    if (digits.length <= 2) {
      setCardExpiry(digits);
    } else {
      setCardExpiry(`${digits.slice(0, 2)}/${digits.slice(2, 4)}`);
    }
    if (errorMsg) setErrorMsg(null);
  };

  // Submit payment
  const handlePaySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanDigits = cardNumber.replace(/\D/g, '');

    if (cleanDigits.length < 14) {
      setErrorMsg('Please enter a valid 14-16 digit card number');
      return;
    }
    if (!cardExpiry || cardExpiry.length < 5) {
      setErrorMsg('Please enter a valid expiry date (MM/YY)');
      return;
    }
    if (!cardCvv || cardCvv.length < 3) {
      setErrorMsg('Please enter a valid 3-4 digit CVV/CVC code');
      return;
    }
    if (!cardHolder.trim()) {
      setErrorMsg('Please enter the cardholder name');
      return;
    }

    setErrorMsg(null);
    setPhase('processing');

    // Simulate 256-Bit SSL Payment Gateway Verification
    await new Promise((resolve) => setTimeout(resolve, 1400));

    // Construct Order items: use active cart or a dedicated herbal package
    const effectiveItems: CartItem[] =
      cartItems.length > 0
        ? cartItems
        : [
            {
              id: 'card-pay-herbal-pack',
              name: 'Karar Pure Unani Care Pack',
              price: finalAmount,
              quantity: 1,
              image: '/src/assets/images/hero_herbs_clean_1798270209169.jpg',
            },
          ];

    const newOrder = await Promise.resolve(
      onPlaceOrder(
        {
          customerName: cardHolder.trim(),
          phone: customerPhone.trim() || '03001234567',
          city: customerCity.trim() || 'Lahore',
          address: `${customerAddress.trim()}, ${customerCity.trim()}`,
          paymentMethod: `Credit / Debit Card (${cardBrand.toUpperCase()} · Verified Online)`,
          items: effectiveItems,
          total: finalAmount,
          notes: `Card ending in •••• ${cleanDigits.slice(-4)} · 256-Bit Encrypted Online Auth`,
          awaitingConfirmation: false,
        },
        cartItems.length > 0
      )
    );

    if (!newOrder) {
      setPhase('form');
      setErrorMsg('Order could not be placed. Please review your details and stock availability.');
      return;
    }

    setConfirmedOrder(newOrder);
    setPhase('success');
    onNotify(`Payment approved! Rs. ${finalAmount.toLocaleString()} paid via Credit Card.`);
  };

  const handleReset = () => {
    setPhase('form');
    setConfirmedOrder(null);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={phase === 'processing' ? undefined : handleReset}
          className="fixed inset-0 bg-black/75 backdrop-blur-sm"
        />

        {/* Modal Window */}
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: 14 }}
          transition={{ duration: 0.35, ease: EASE_PREMIUM }}
          className="relative w-full max-w-3xl bg-white dark:bg-[#0c1811] rounded-3xl border border-emerald-900/20 dark:border-emerald-700/40 shadow-[0_25px_65px_rgba(4,60,34,0.45)] overflow-hidden z-10 my-auto text-gray-900 dark:text-gray-100"
        >
          {/* Header Bar */}
          <div className="bg-gradient-to-r from-[#074d1b] via-[#0b6326] to-[#043413] px-6 py-4 text-white flex items-center justify-between border-b border-emerald-400/20">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center text-[#a3e635]">
                <CreditCard className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-display font-extrabold text-base tracking-tight text-white">
                    Credit / Debit Card Secure Checkout
                  </h3>
                  <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#a3e635]/20 text-[#a3e635] border border-[#a3e635]/40">
                    <ShieldCheck className="w-3 h-3" />
                    256-Bit SSL
                  </span>
                </div>
                <p className="text-[11px] text-emerald-100/80">
                  Triggered from:{' '}
                  <span className="text-[#facc15] font-semibold">{sourceBadge}</span> · Instant
                  Approval
                </p>
              </div>
            </div>

            {phase !== 'processing' && (
              <button
                type="button"
                onClick={handleReset}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Modal Body */}
          <div className="p-5 sm:p-7 max-h-[85vh] overflow-y-auto">
            {phase === 'success' && confirmedOrder ? (
              /* Success & Receipt Screen */
              <div className="space-y-6">
                <div className="text-center py-2">
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: [0, 1.2, 1] }}
                    transition={{ duration: 0.5, ease: 'easeOut' }}
                    className="w-16 h-16 rounded-full bg-gradient-to-br from-[#16a34a] to-[#074d1b] text-white flex items-center justify-center mx-auto shadow-[0_0_24px_rgba(22,163,74,0.5)]"
                  >
                    <Check className="w-8 h-8 stroke-[3]" />
                  </motion.div>
                  <h4 className="font-display font-extrabold text-2xl text-[#074d1b] dark:text-[#a3e635] mt-3">
                    Payment Successful!
                  </h4>
                  <p className="text-xs text-gray-600 dark:text-gray-300 mt-1 max-w-md mx-auto">
                    Your card transaction for{' '}
                    <span className="font-bold text-gray-900 dark:text-white">
                      Rs. {confirmedOrder.total.toLocaleString()}
                    </span>{' '}
                    was approved and verified. Your order is officially confirmed!
                  </p>
                </div>

                {/* 2-Column Receipt & Tracker */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
                  <LivePackageTrackerCard
                    orderId={confirmedOrder.orderId}
                    productTitle={confirmedOrder.items[0]?.name || 'Karar Herbal Care Pack'}
                    productImage={confirmedOrder.items[0]?.image || '/src/assets/images/logo_leaf_hd_1798270171724.jpg'}
                    liveStage={1}
                    recipientName={confirmedOrder.customerName}
                    city={confirmedOrder.address}
                    trackingNumber={`KM-TRK-${confirmedOrder.orderId.slice(-4)}`}
                  />
                  <ThermalReceiptPrinter
                    order={confirmedOrder}
                    autoPrint={true}
                    currency={currency}
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-gray-100 dark:border-emerald-950">
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Order ID: <span className="font-mono font-bold text-[#074d1b] dark:text-[#a3e635]">{confirmedOrder.orderId}</span>
                  </p>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="btn-sheen px-5 py-2.5 rounded-xl bg-[#074d1b] text-white text-xs font-bold cursor-pointer"
                  >
                    Continue Shopping
                  </button>
                </div>
              </div>
            ) : (
              /* Payment Form with Live 3D Card Visual */
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left Column: Interactive Credit Card Visual & Summary */}
                <div className="lg:col-span-5 space-y-4">
                  {/* Holographic 3D Card */}
                  <motion.div
                    whileHover={{ scale: 1.02, rotateY: 3 }}
                    transition={{ duration: 0.3 }}
                    className="relative w-full aspect-[1.586/1] rounded-2xl p-5 text-white shadow-[0_18px_38px_rgba(4,60,34,0.35)] border border-emerald-400/40 overflow-hidden flex flex-col justify-between"
                    style={{
                      background:
                        'linear-gradient(135deg, #052e16 0%, #064e3b 45%, #047857 75%, #0f766e 100%)',
                    }}
                  >
                    {/* SVG Radial Botanical Watermark */}
                    <svg
                      className="absolute -right-8 -bottom-10 w-48 h-48 opacity-15 pointer-events-none"
                      viewBox="0 0 100 100"
                    >
                      <circle cx="50" cy="50" r="45" fill="none" stroke="currentColor" strokeWidth="2" />
                      <circle cx="50" cy="50" r="32" fill="none" stroke="currentColor" strokeWidth="1.5" />
                      <path d="M50 5 L50 95 M5 50 L95 50" stroke="currentColor" strokeWidth="1" />
                    </svg>

                    {/* Top Row: Brand & Contactless */}
                    <div className="flex items-center justify-between relative z-10">
                      <div className="flex items-center gap-1.5">
                        <img
                          src="/src/assets/images/logo_leaf_hd_1798270171724.jpg"
                          alt="Karar Matab"
                          className="w-5 h-5 object-contain brightness-200"
                        />
                        <span className="font-display font-black text-sm tracking-tight text-emerald-200">
                          KARAR MATAB
                        </span>
                      </div>

                      {/* Contactless symbol */}
                      <svg
                        className="w-5 h-5 text-emerald-200/80"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                      >
                        <path d="M8.5 16.5a5 5 0 0 1 0-7" strokeLinecap="round" />
                        <path d="M12 19a8.5 8.5 0 0 0 0-12" strokeLinecap="round" />
                        <path d="M15.5 21.5a12 12 0 0 0 0-17" strokeLinecap="round" />
                      </svg>
                    </div>

                    {/* Middle Row: Gold Chip */}
                    <div className="my-auto relative z-10">
                      <div className="w-10 h-7 rounded-md bg-gradient-to-tr from-[#ca8a04] via-[#facc15] to-[#fef08a] border border-yellow-200 shadow-xs flex items-center justify-center p-1">
                        <svg className="w-full h-full text-yellow-900/60" viewBox="0 0 32 24">
                          <rect x="2" y="2" width="28" height="20" rx="2" fill="none" stroke="currentColor" strokeWidth="1.5" />
                          <line x1="2" y1="12" x2="30" y2="12" stroke="currentColor" strokeWidth="1.2" />
                          <line x1="12" y1="2" x2="12" y2="22" stroke="currentColor" strokeWidth="1.2" />
                          <line x1="20" y1="2" x2="20" y2="22" stroke="currentColor" strokeWidth="1.2" />
                        </svg>
                      </div>

                      {/* Live Card Number */}
                      <p className="mt-2.5 font-mono text-[16px] sm:text-[18px] tracking-[0.16em] font-bold text-white drop-shadow">
                        {cardNumber || '•••• •••• •••• ••••'}
                      </p>
                    </div>

                    {/* Bottom Row: Name, Expiry & Network */}
                    <div className="flex items-end justify-between relative z-10 pt-1 border-t border-emerald-400/20 text-xs">
                      <div>
                        <p className="text-[8.5px] uppercase tracking-wider text-emerald-200/80 font-bold">
                          CARDHOLDER
                        </p>
                        <p className="font-semibold text-white tracking-wide uppercase truncate max-w-[140px] text-[11px]">
                          {cardHolder || 'HERBAL PATIENT'}
                        </p>
                      </div>

                      <div className="text-center">
                        <p className="text-[8.5px] uppercase tracking-wider text-emerald-200/80 font-bold">
                          EXPIRES
                        </p>
                        <p className="font-mono font-bold text-white text-[11px]">
                          {cardExpiry || '12/28'}
                        </p>
                      </div>

                      {/* Card Network Logo */}
                      <div className="text-right">
                        {cardBrand === 'visa' && (
                          <span className="font-display font-black italic text-base tracking-tighter text-white">
                            VISA
                          </span>
                        )}
                        {cardBrand === 'mastercard' && (
                          <div className="flex -space-x-2">
                            <span className="w-4 h-4 rounded-full bg-red-500 inline-block opacity-90" />
                            <span className="w-4 h-4 rounded-full bg-yellow-400 inline-block opacity-90" />
                          </div>
                        )}
                        {cardBrand === 'unionpay' && (
                          <span className="font-bold text-[10px] bg-red-600 px-1.5 py-0.5 rounded text-white tracking-tighter">
                            UnionPay
                          </span>
                        )}
                        {cardBrand === 'paypak' && (
                          <span className="font-bold text-[10px] bg-emerald-800 border border-white/40 px-1.5 py-0.5 rounded text-white tracking-tighter">
                            PayPak
                          </span>
                        )}
                        {cardBrand === 'card' && (
                          <CreditCard className="w-5 h-5 text-emerald-200" />
                        )}
                      </div>
                    </div>
                  </motion.div>

                  {/* Payment Summary Box */}
                  <div className="p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200/70 dark:border-emerald-800/60 space-y-2">
                    <div className="flex items-center justify-between text-xs text-gray-600 dark:text-gray-300">
                      <span>Total Payable:</span>
                      <span className="font-extrabold text-base text-[#074d1b] dark:text-[#a3e635] tabular-nums">
                        Rs. {finalAmount.toLocaleString()}
                      </span>
                    </div>

                    {cartItems.length > 0 ? (
                      <div className="text-[11px] text-gray-500 dark:text-gray-400 flex items-center justify-between">
                        <span>Cart Items ({cartItems.length}):</span>
                        <span className="font-medium text-gray-700 dark:text-gray-200 truncate max-w-[150px]">
                          {cartItems.map((i) => i.name).join(', ')}
                        </span>
                      </div>
                    ) : (
                      <div className="pt-2 border-t border-emerald-200/50 dark:border-emerald-900/50 space-y-1.5">
                        <p className="text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                          Select Order Preset:
                        </p>
                        <div className="grid grid-cols-3 gap-1.5 text-xs">
                          {[
                            { label: 'Care Pack', amount: 1999 },
                            { label: 'Consult', amount: 999 },
                            { label: 'Full Course', amount: 3499 },
                          ].map((preset) => (
                            <button
                              key={preset.amount}
                              type="button"
                              onClick={() => {
                                setUseCustomAmount(false);
                                setSelectedPresetAmount(preset.amount);
                              }}
                              className={`py-1.5 px-2 rounded-lg text-center font-bold text-[11px] transition-colors cursor-pointer ${
                                !useCustomAmount && selectedPresetAmount === preset.amount
                                  ? 'bg-[#074d1b] text-white shadow-xs'
                                  : 'bg-white dark:bg-[#13241b] text-gray-700 dark:text-gray-200 border border-gray-200 dark:border-emerald-800'
                              }`}
                            >
                              Rs. {preset.amount}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="pt-2 text-[10.5px] text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                      <Lock className="w-3 h-3 text-[#16a34a] shrink-0" />
                      <span>Encrypted SSL payment with instant digital receipt</span>
                    </div>
                  </div>
                </div>

                {/* Right Column: Form Inputs */}
                <form onSubmit={handlePaySubmit} className="lg:col-span-7 space-y-4">
                  {errorMsg && (
                    <motion.div
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="p-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs flex items-center gap-2"
                    >
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{errorMsg}</span>
                    </motion.div>
                  )}

                  {/* Card Number */}
                  <div>
                    <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                      Card Number *
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        inputMode="numeric"
                        placeholder="4123 4567 8901 2345"
                        value={cardNumber}
                        onChange={(e) => handleCardNumberChange(e.target.value)}
                        className="w-full pl-9 pr-12 py-2.5 rounded-xl border border-gray-200 dark:border-emerald-800 bg-white dark:bg-[#112217] text-gray-900 dark:text-white text-sm font-mono tracking-wider focus:outline-none focus:ring-2 focus:ring-[#16a34a]"
                        required
                      />
                      <CreditCard className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <div className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-gray-400 uppercase">
                        {cardBrand !== 'card' ? cardBrand : ''}
                      </div>
                    </div>
                  </div>

                  {/* Cardholder Name */}
                  <div>
                    <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                      Cardholder Name *
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. AM KING"
                      value={cardHolder}
                      onChange={(e) => {
                        setCardHolder(e.target.value);
                        if (errorMsg) setErrorMsg(null);
                      }}
                      className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-emerald-800 bg-white dark:bg-[#112217] text-gray-900 dark:text-white text-sm uppercase focus:outline-none focus:ring-2 focus:ring-[#16a34a]"
                      required
                    />
                  </div>

                  {/* Expiry & CVV */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                        Expiry Date *
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        placeholder="MM/YY"
                        value={cardExpiry}
                        onChange={(e) => handleExpiryChange(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-emerald-800 bg-white dark:bg-[#112217] text-gray-900 dark:text-white text-sm font-mono text-center focus:outline-none focus:ring-2 focus:ring-[#16a34a]"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1 flex items-center justify-between">
                        <span>CVV / CVC *</span>
                        <span className="text-[10px] text-gray-400">3-4 digits</span>
                      </label>
                      <input
                        type="password"
                        inputMode="numeric"
                        placeholder="•••"
                        maxLength={4}
                        value={cardCvv}
                        onChange={(e) => {
                          setCardCvv(e.target.value.replace(/\D/g, '').slice(0, 4));
                          if (errorMsg) setErrorMsg(null);
                        }}
                        className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-emerald-800 bg-white dark:bg-[#112217] text-gray-900 dark:text-white text-sm font-mono text-center tracking-widest focus:outline-none focus:ring-2 focus:ring-[#16a34a]"
                        required
                      />
                    </div>
                  </div>

                  {/* Customer Contact & Address for Receipt */}
                  <div className="pt-2 border-t border-gray-100 dark:border-emerald-950 space-y-3">
                    <p className="text-[11px] font-bold text-gray-500 dark:text-emerald-300/80 uppercase tracking-wide">
                      Receipt & Delivery Details
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-gray-600 dark:text-gray-300 mb-1">
                          Phone (WhatsApp Receipt)
                        </label>
                        <input
                          type="text"
                          value={customerPhone}
                          onChange={(e) => setCustomerPhone(e.target.value)}
                          placeholder="03001234567"
                          className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-emerald-800 bg-white dark:bg-[#112217] text-xs text-gray-800 dark:text-white focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-gray-600 dark:text-gray-300 mb-1">
                          City
                        </label>
                        <input
                          type="text"
                          value={customerCity}
                          onChange={(e) => setCustomerCity(e.target.value)}
                          placeholder="Lahore"
                          className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-emerald-800 bg-white dark:bg-[#112217] text-xs text-gray-800 dark:text-white focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-gray-600 dark:text-gray-300 mb-1">
                        Shipping / Delivery Address
                      </label>
                      <input
                        type="text"
                        value={customerAddress}
                        onChange={(e) => setCustomerAddress(e.target.value)}
                        placeholder="House #, Street, Area"
                        className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-emerald-800 bg-white dark:bg-[#112217] text-xs text-gray-800 dark:text-white focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Save card checkbox */}
                  <label className="flex items-center gap-2 cursor-pointer pt-1 text-xs text-gray-600 dark:text-gray-300">
                    <input
                      type="checkbox"
                      checked={saveCard}
                      onChange={(e) => setSaveCard(e.target.checked)}
                      className="rounded border-gray-300 text-[#16a34a] focus:ring-[#16a34a]"
                    />
                    <span>Save card securely for 1-click herbal refills (PCI-DSS compliant)</span>
                  </label>

                  {/* Submit Button */}
                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={phase === 'processing'}
                      className="btn-sheen w-full py-3.5 rounded-xl bg-[#074d1b] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg hover:shadow-xl cursor-pointer disabled:opacity-75 transition-all"
                    >
                      {phase === 'processing' ? (
                        <>
                          <motion.span
                            animate={{ rotate: 360 }}
                            transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
                            className="w-4 h-4 rounded-full border-2 border-white border-t-transparent"
                          />
                          <span>Authorizing Card with Bank...</span>
                        </>
                      ) : (
                        <>
                          <Lock className="w-4 h-4 text-[#a3e635]" />
                          <span>Pay Rs. {finalAmount.toLocaleString()} with Card</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
