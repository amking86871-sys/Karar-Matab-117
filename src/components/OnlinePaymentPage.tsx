import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  Banknote,
  CheckCircle2,
  ChevronRight,
  CreditCard,
  Leaf,
  Lock,
  MessageCircle,
  PackageCheck,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import {
  CartItem,
  PlacedOrder,
  buildWhatsAppOrderUrl,
  launchWhatsAppLink,
} from './StoreModals';
import { formatStorePrice } from '../data/products';
import { AmbientBotanicalBackdrop, EASE_PREMIUM, MaskedTextReveal } from './MotionPrimitives';
import { ThermalReceiptPrinter } from './ThermalReceiptPrinter';
import { SendAnimatedButton } from './SendAnimatedButton';
import { supabase } from '../lib/supabase';
import { trackSupabaseOrder } from '../lib/supabaseService';

export type OnlinePaymentMethodId = 'jazzcash' | 'easypaisa' | 'bank' | 'card';

export interface OnlinePaymentDraft {
  method: OnlinePaymentMethodId;
  name: string;
  phone: string;
  email?: string;
  city: string;
  address: string;
  appliedPromo?: string | null;
  discount?: number;
  deliveryFee?: number;
  total?: number;
  items?: CartItem[];
  clearCartOnPlace?: boolean;
}

export function OnlinePaymentPage({
  draft,
  cartItems,
  currency = 'PKR',
  onBackToStore,
  onBackToCart,
  onPlaceOrder,
  onTrackOrder,
  onNotify,
}: {
  draft: OnlinePaymentDraft | null;
  cartItems: CartItem[];
  currency?: 'PKR' | 'USD' | 'AED';
  onBackToStore: () => void;
  onBackToCart: () => void;
  onPlaceOrder: (
    order: Omit<PlacedOrder, 'orderId' | 'createdAt' | 'status'>,
    clearCart?: boolean
  ) => PlacedOrder;
  onTrackOrder: (orderId?: string) => void;
  onNotify: (msg: string) => void;
}) {
  const activeItems = draft?.items && draft.items.length > 0 ? draft.items : cartItems;
  const subtotal = activeItems.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const discount = draft?.discount ?? 0;
  const deliveryFee = draft?.deliveryFee ?? (subtotal === 0 || subtotal >= 2000 ? 0 : 200);
  const total = draft?.total ?? Math.max(0, subtotal - discount) + deliveryFee;

  const savedDefaults = (() => {
    try {
      const raw = localStorage.getItem('karar_matab_checkout_info');
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  })();

  const [selectedMethod, setSelectedMethod] = useState<OnlinePaymentMethodId>(
    draft?.method ?? 'jazzcash'
  );
  const [fullName, setFullName] = useState<string>(draft?.name || savedDefaults.name || '');
  const [accountNumber, setAccountNumber] = useState<string>(
    draft?.phone || savedDefaults.phone || ''
  );
  const [txnRef, setTxnRef] = useState<string>('');
  const [city, setCity] = useState<string>(draft?.city || savedDefaults.city || '');
  const [address, setAddress] = useState<string>(
    draft?.address || savedDefaults.addressLine1 || ''
  );
  const [cardNumber, setCardNumber] = useState<string>('');
  const [cardExpiry, setCardExpiry] = useState<string>('');
  const [cardCvc, setCardCvc] = useState<string>('');
  const [sendWhatsAppToo, setSendWhatsAppToo] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [confirmed, setConfirmed] = useState<{
    order: PlacedOrder;
    methodLabel: string;
    waUrl: string;
  } | null>(null);

  useEffect(() => {
    if (draft?.method) setSelectedMethod(draft.method);
    if (draft?.name) setFullName(draft.name);
    if (draft?.phone) setAccountNumber(draft.phone);
    if (draft?.city) setCity(draft.city);
    if (draft?.address) setAddress(draft.address);
  }, [draft]);

  useEffect(() => {
    const orderId = confirmed?.order.orderId;
    if (!orderId || !supabase) return;
    const channel = supabase
      .channel(`payment-confirm-${orderId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders' },
        () => {
          void trackSupabaseOrder(orderId).then((updated) => {
            if (updated) {
              setConfirmed((prev) => (prev ? { ...prev, order: updated } : prev));
            }
          });
        }
      )
      .subscribe();
    return () => {
      supabase?.removeChannel(channel);
    };
  }, [confirmed?.order.orderId]);

  const methodOptions: {
    id: OnlinePaymentMethodId;
    label: string;
    subtitle: string;
    badge: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: 'jazzcash',
      label: 'JazzCash',
      subtitle: 'Instant Wallet (+92 300 1234567)',
      badge: 'JC',
      icon: <Smartphone className="w-4 h-4" />,
    },
    {
      id: 'easypaisa',
      label: 'Easypaisa',
      subtitle: 'Instant Wallet (+92 300 1234567)',
      badge: 'EP',
      icon: <Smartphone className="w-4 h-4" />,
    },
    {
      id: 'bank',
      label: 'Bank Transfer (IBFT)',
      subtitle: 'Meezan Bank · Karar Matab',
      badge: 'IBFT',
      icon: <Banknote className="w-4 h-4" />,
    },
    {
      id: 'card',
      label: 'Debit / Credit Card',
      subtitle: 'Visa · Mastercard · PayPak',
      badge: 'CARD',
      icon: <CreditCard className="w-4 h-4" />,
    },
  ];

  const methodDisplayName =
    methodOptions.find((m) => m.id === selectedMethod)?.label ?? 'Online Payment';

  const [isSendingOrder, setIsSendingOrder] = useState(false);

  const handleProceedPayment = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isSendingOrder) return;

    if (activeItems.length === 0) {
      setError('Your herbal bag is empty. Please add a remedy before completing payment.');
      return;
    }

    if (!fullName.trim()) {
      setError('Please enter your Full Name.');
      return;
    }

    const phoneDigits = accountNumber.replace(/[^0-9]/g, '');
    if (phoneDigits.length < 7) {
      setError('Please enter your valid Mobile / Account Number (e.g. 03XX-XXXXXXX).');
      return;
    }

    if (selectedMethod === 'card') {
      const cardDigits = cardNumber.replace(/[^0-9]/g, '');
      if (cardDigits.length < 12 || !cardExpiry.trim() || cardCvc.trim().length < 3) {
        setError('Please enter valid Card Number, Expiry Date, and CVC.');
        return;
      }
    }

    setError('');
    const cleanCity = city.trim() || 'Pakistan';
    const cleanAddress = address.trim() || `Online Order (${cleanCity})`;

    try {
      const raw = localStorage.getItem('karar_matab_checkout_info');
      const existing = raw ? JSON.parse(raw) : {};
      localStorage.setItem(
        'karar_matab_checkout_info',
        JSON.stringify({
          ...existing,
          name: fullName.trim(),
          phone: accountNumber.trim(),
          city: cleanCity,
          addressLine1: cleanAddress,
        })
      );
    } catch {
      // ignore storage errors
    }

    const cardLast4 =
      selectedMethod === 'card' ? cardNumber.replace(/[^0-9]/g, '').slice(-4) : '';
    const fullMethodLabel =
      selectedMethod === 'card'
        ? `${methodDisplayName} (•••• ${cardLast4})`
        : `${methodDisplayName} (${accountNumber.trim()})`;

    const order = onPlaceOrder(
      {
        customerName: fullName.trim(),
        phone: accountNumber.trim(),
        email: draft?.email,
        city: cleanCity,
        address: cleanAddress,
        paymentMethod: fullMethodLabel,
        subtotal,
        discount,
        shippingFee: deliveryFee,
        couponCode: draft?.appliedPromo || undefined,
        items: activeItems,
        total,
      },
      draft?.clearCartOnPlace ?? true
    );

    const lines = activeItems.map(
      (i) => `- ${i.name} x${i.quantity} (Rs. ${(i.price * i.quantity).toLocaleString()})`
    );

    const waMessage = [
      `Assalam-o-Alaikum Karar Matab!`,
      `Online Order #${order.orderId} Confirmed`,
      `Payment Method: ${fullMethodLabel}`,
      `Customer Name: ${fullName.trim()}`,
      `Mobile / Account No: ${accountNumber.trim()}`,
      txnRef.trim() ? `TID / Reference: ${txnRef.trim()}` : '',
      `City: ${cleanCity}`,
      `Address: ${cleanAddress}`,
      `Items:\n${lines.join('\n')}`,
      `Total Payable: Rs. ${total.toLocaleString()}`,
    ]
      .filter(Boolean)
      .join('\n');

    setIsSendingOrder(true);
    await new Promise((resolve) => window.setTimeout(resolve, 880));
    const waUrl = buildWhatsAppOrderUrl(waMessage);
    if (sendWhatsAppToo) {
      launchWhatsAppLink(waUrl);
    }

    setIsSendingOrder(false);
    setConfirmed({
      order,
      methodLabel: fullMethodLabel,
      waUrl,
    });
    onNotify(`Order #${order.orderId} confirmed via ${methodDisplayName}!`);
  };

  const billSummaryText =
    activeItems.length === 0
      ? 'No items in bag'
      : activeItems.length === 1
      ? `${activeItems[0].name} × ${activeItems[0].quantity}`
      : `${activeItems[0].name} × ${activeItems[0].quantity} + ${activeItems.length - 1} more item(s)`;

  return (
    <main className="flex-1 bg-[#eef5ef] dark:bg-[#0b1610] py-7 sm:py-10 px-3 sm:px-6 relative overflow-hidden">
      <AmbientBotanicalBackdrop variant="soft" />

      <div className="max-w-[960px] mx-auto relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.38, ease: EASE_PREMIUM }}
          className="bg-white/95 dark:bg-[#13241b] backdrop-blur-sm rounded-[28px] border border-[#cde3d1] dark:border-emerald-900 shadow-xl p-5 sm:p-8 lg:p-10 space-y-6"
        >
          {/* Top Brand & Back Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#054223] text-[#dcb555] flex items-center justify-center shadow-xs">
                <Leaf className="w-5 h-5" />
              </div>
              <div>
                <p className="font-display font-extrabold text-base text-[#054223] dark:text-white leading-none">
                  Karar Matab Pay
                </p>
                <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5 flex items-center gap-1">
                  <Lock className="w-3 h-3 text-[#074d1b] dark:text-[#facc15]" />
                  <span>Encrypted Online Order &amp; Instant Send</span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <motion.button
                whileHover={{ x: -2 }}
                whileTap={{ scale: 0.96 }}
                type="button"
                onClick={onBackToCart}
                className="px-4 py-2 rounded-full border border-[#b8d8be] dark:border-emerald-800 bg-[#f4faf5] dark:bg-[#0e1b14] hover:bg-[#e7f5ea] text-[#054223] dark:text-emerald-200 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Cart</span>
              </motion.button>
              <button
                type="button"
                onClick={onBackToStore}
                className="px-4 py-2 rounded-full bg-[#054223] hover:bg-[#074d1b] text-white text-xs font-bold transition-colors cursor-pointer"
              >
                Browse Store
              </button>
            </div>
          </div>

          {/* Your Bill Bar (Inspired by Reference Layout) */}
          <div className="rounded-2xl border border-[#bad8bf] dark:border-emerald-800 bg-[#f4faf5] dark:bg-[#0e1b14] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
            <span className="font-display font-extrabold text-base sm:text-lg text-[#054223] dark:text-white">
              Your bill
            </span>
            <span className="text-xs sm:text-sm font-medium text-[#1b4d2b] dark:text-emerald-300">
              {billSummaryText}
            </span>
            <div className="text-right tabular-nums">
              <span className="text-xs text-gray-500 dark:text-gray-400 mr-1.5">
                {deliveryFee === 0 ? 'Free Delivery =' : `Incl. ${formatStorePrice(deliveryFee, currency)} Delivery =`}
              </span>
              <span className="text-sm sm:text-base font-extrabold text-[#054223] dark:text-[#facc15]">
                {formatStorePrice(total, currency)}
              </span>
            </div>
          </div>

          {confirmed ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3, ease: EASE_PREMIUM }}
              className="rounded-2xl border border-[#b9dec0] bg-[#f7fcf8] p-6 sm:p-8 text-center space-y-5"
            >
              <div className="w-16 h-16 rounded-full bg-[#e3f7e8] text-[#1db344] flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <div className="space-y-1.5">
                <h1 className="font-display text-2xl font-extrabold text-[#054223]">
                  Order #{confirmed.order.orderId} Confirmed &amp; Sent!
                </h1>
                <p className="text-xs sm:text-sm text-gray-600 max-w-md mx-auto">
                  JazakAllah Khair, <strong className="text-gray-900">{confirmed.order.customerName}</strong>! Your
                  online order and number <strong className="text-gray-900">{confirmed.order.phone}</strong> have
                  been submitted.
                </p>
              </div>

              <div className="max-w-sm mx-auto">
                <ThermalReceiptPrinter
                  order={confirmed.order}
                  locked={Boolean(confirmed.order.awaitingConfirmation)}
                  autoPrint={!confirmed.order.awaitingConfirmation}
                  autoPrintOnUnlock={true}
                  compact={true}
                />
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                <a
                  href={confirmed.waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-sheen px-5 py-2.5 rounded-full bg-[#1db344] hover:bg-[#189b39] text-white font-bold text-xs inline-flex items-center gap-2"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Open WhatsApp Receipt</span>
                </a>
                <button
                  type="button"
                  onClick={() => onTrackOrder(confirmed.order.orderId)}
                  className="px-5 py-2.5 rounded-full border border-[#074d1b] text-[#074d1b] hover:bg-[#f2faf4] font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <PackageCheck className="w-4 h-4" />
                  <span>Track Order</span>
                </button>
                <button
                  type="button"
                  onClick={onBackToStore}
                  className="px-5 py-2.5 rounded-full bg-[#054223] hover:bg-[#074d1b] text-white font-bold text-xs cursor-pointer"
                >
                  Continue Shopping
                </button>
              </div>
            </motion.div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-[0.95fr_1.15fr] gap-7 lg:gap-9 items-start pt-1">
              {/* Left Column: Select a Payment Method */}
              <div className="space-y-4">
                <div>
                  <h1 className="font-display text-2xl sm:text-[28px] font-extrabold text-[#054223] leading-tight">
                    <MaskedTextReveal>Select a payment method</MaskedTextReveal>
                  </h1>
                  <p className="text-xs text-gray-600 mt-1.5 leading-relaxed">
                    Choose how you want to pay online, add your number on the card, and send your
                    order immediately.
                  </p>
                </div>

                {error && (
                  <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
                    {error}
                  </p>
                )}

                <div className="space-y-2.5">
                  {methodOptions.map((opt) => {
                    const isSelected = selectedMethod === opt.id;
                    return (
                      <motion.button
                        key={opt.id}
                        whileHover={{ x: 2 }}
                        whileTap={{ scale: 0.99 }}
                        type="button"
                        onClick={() => {
                          setSelectedMethod(opt.id);
                          setError('');
                        }}
                        className={`w-full rounded-2xl px-4 py-3 border flex items-center justify-between gap-3 transition-all text-left cursor-pointer ${
                          isSelected
                            ? 'bg-gradient-to-r from-[#dff3e4] via-[#d2ecd8] to-[#e4f5e8] border-[#074d1b] shadow-xs ring-1 ring-[#074d1b]/20'
                            : 'bg-white border-[#c8dfd0] hover:border-[#074d1b]/60'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                              isSelected
                                ? 'bg-[#054223] text-[#dcb555]'
                                : 'bg-[#eef6ef] text-[#074d1b]'
                            }`}
                          >
                            {opt.icon}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs sm:text-sm font-bold text-[#054223] truncate">
                              {opt.label}
                            </p>
                            <p className="text-[11px] text-gray-500 truncate">{opt.subtitle}</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className="px-2 py-0.5 rounded-md bg-white border border-gray-200 text-[10px] font-extrabold text-[#054223]">
                            {opt.badge}
                          </span>
                          <ChevronRight
                            className={`w-4 h-4 transition-transform ${
                              isSelected ? 'text-[#054223] translate-x-0.5' : 'text-gray-400'
                            }`}
                          />
                        </div>
                      </motion.button>
                    );
                  })}
                </div>

                <label className="flex items-center gap-2 text-xs text-gray-700 pt-1 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={sendWhatsAppToo}
                    onChange={(e) => setSendWhatsAppToo(e.target.checked)}
                    className="w-4 h-4 rounded accent-[#1db344] cursor-pointer"
                  />
                  <span>Send confirmation &amp; number on WhatsApp immediately</span>
                </label>

                <div className="pt-1 flex flex-wrap items-center gap-3">
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.97 }}
                    type="button"
                    onClick={() => handleProceedPayment()}
                    className="btn-sheen px-6 py-2.5 rounded-full bg-[#e6f3ea] hover:bg-[#054223] hover:text-white border border-[#96c9a5] text-[#054223] font-bold text-xs transition-colors cursor-pointer"
                  >
                    Proceed Payment
                  </motion.button>
                  <span className="inline-flex items-center gap-1 text-[11px] text-gray-500">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#074d1b]" />
                    <span>100% Secure Unani Checkout</span>
                  </span>
                </div>
              </div>

              {/* Right Column: Interactive Emerald Payment Card (Mirrors Reference Card Layout) */}
              <motion.form
                key={selectedMethod}
                initial={{ opacity: 0, y: 8, scale: 0.99 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.25, ease: EASE_PREMIUM }}
                onSubmit={handleProceedPayment}
                className="relative overflow-hidden rounded-[22px] bg-gradient-to-br from-[#06522a] via-[#074d1b] to-[#03361c] text-white p-6 sm:p-7 shadow-xl border border-[#197240]"
              >
                {/* Decorative Card Side Band + EMV Chip Accent */}
                <div className="pointer-events-none absolute inset-y-0 right-0 w-16 sm:w-20 bg-white/[0.06] border-l border-white/10 hidden sm:flex items-center justify-center">
                  <div className="w-9 h-7 rounded-md border border-[#dcb555]/60 bg-[#dcb555]/15 grid grid-cols-2 gap-0.5 p-1">
                    <span className="border border-[#dcb555]/40 rounded-[2px]" />
                    <span className="border border-[#dcb555]/40 rounded-[2px]" />
                  </div>
                </div>

                <div className="relative z-10 sm:pr-16 space-y-5">
                  {/* Top Payment Brand Badges */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${
                          selectedMethod === 'jazzcash'
                            ? 'bg-[#dcb555] text-[#142611]'
                            : 'bg-white/90 text-[#054223]'
                        }`}
                      >
                        JazzCash
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${
                          selectedMethod === 'easypaisa'
                            ? 'bg-[#dcb555] text-[#142611]'
                            : 'bg-white/90 text-[#054223]'
                        }`}
                      >
                        Easypaisa
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${
                          selectedMethod === 'bank'
                            ? 'bg-[#dcb555] text-[#142611]'
                            : 'bg-white/90 text-[#054223]'
                        }`}
                      >
                        IBFT
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${
                          selectedMethod === 'card'
                            ? 'bg-[#dcb555] text-[#142611]'
                            : 'bg-white/90 text-[#054223]'
                        }`}
                      >
                        VISA
                      </span>
                    </div>
                    <span className="text-[11px] font-semibold text-[#dcb555]">
                      {selectedMethod === 'bank'
                        ? 'Meezan Bank Ltd'
                        : 'Send to: +92 300 1234567'}
                    </span>
                  </div>

                  {/* Underlined Card Inputs */}
                  <div className="space-y-4 pt-1">
                    <div>
                      <label className="block text-[10px] uppercase tracking-wider text-green-200/80 mb-1">
                        Your Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="e.g. Muhammad Ahmed"
                        className="w-full bg-transparent border-b border-white/40 focus:border-[#dcb555] pb-1.5 text-sm font-semibold text-white placeholder:text-white/55 focus:outline-none transition-colors"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] uppercase tracking-wider text-green-200/80 mb-1">
                        {selectedMethod === 'card'
                          ? 'Your Mobile / WhatsApp Number *'
                          : selectedMethod === 'bank'
                          ? 'Your Mobile / Bank Account Number *'
                          : `Your ${methodDisplayName} Mobile Number *`}
                      </label>
                      <input
                        type="tel"
                        required
                        autoFocus
                        value={accountNumber}
                        onChange={(e) => setAccountNumber(e.target.value)}
                        placeholder="03XX-XXXXXXX"
                        className="w-full bg-transparent border-b border-white/40 focus:border-[#dcb555] pb-1.5 text-sm font-semibold text-white placeholder:text-white/55 focus:outline-none transition-colors"
                      />
                    </div>

                    {selectedMethod === 'card' ? (
                      <>
                        <div>
                          <label className="block text-[10px] uppercase tracking-wider text-green-200/80 mb-1">
                            Card Number *
                          </label>
                          <input
                            type="text"
                            required
                            value={cardNumber}
                            onChange={(e) => setCardNumber(e.target.value)}
                            placeholder="4532 •••• •••• 1234"
                            className="w-full bg-transparent border-b border-white/40 focus:border-[#dcb555] pb-1.5 text-sm font-semibold text-white placeholder:text-white/55 focus:outline-none transition-colors"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-[10px] uppercase tracking-wider text-green-200/80 mb-1">
                              Expire Date *
                            </label>
                            <input
                              type="text"
                              required
                              value={cardExpiry}
                              onChange={(e) => setCardExpiry(e.target.value)}
                              placeholder="MM/YY"
                              className="w-full bg-transparent border-b border-white/40 focus:border-[#dcb555] pb-1.5 text-sm font-semibold text-white placeholder:text-white/55 focus:outline-none transition-colors"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] uppercase tracking-wider text-green-200/80 mb-1">
                              CVC *
                            </label>
                            <input
                              type="password"
                              required
                              maxLength={4}
                              value={cardCvc}
                              onChange={(e) => setCardCvc(e.target.value)}
                              placeholder="•••"
                              className="w-full bg-transparent border-b border-white/40 focus:border-[#dcb555] pb-1.5 text-sm font-semibold text-white placeholder:text-white/55 focus:outline-none transition-colors"
                            />
                          </div>
                        </div>
                      </>
                    ) : (
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[10px] uppercase tracking-wider text-green-200/80 mb-1">
                            TID / Reference (Optional)
                          </label>
                          <input
                            type="text"
                            value={txnRef}
                            onChange={(e) => setTxnRef(e.target.value)}
                            placeholder="e.g. 1315642"
                            className="w-full bg-transparent border-b border-white/40 focus:border-[#dcb555] pb-1.5 text-sm font-semibold text-white placeholder:text-white/55 focus:outline-none transition-colors"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] uppercase tracking-wider text-green-200/80 mb-1">
                            City
                          </label>
                          <input
                            type="text"
                            value={city}
                            onChange={(e) => setCity(e.target.value)}
                            placeholder="Lahore, Islamabad..."
                            className="w-full bg-transparent border-b border-white/40 focus:border-[#dcb555] pb-1.5 text-sm font-semibold text-white placeholder:text-white/55 focus:outline-none transition-colors"
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  <SendAnimatedButton
                    type="submit"
                    fullWidth
                    variant="whatsapp"
                    size="md"
                    label={`Add Number & Send Order Now (Rs. ${total.toLocaleString()})`}
                    sentLabel="Sent!"
                    isSending={isSendingOrder}
                    hasError={Boolean(error)}
                    disabled={isSendingOrder}
                    wrapperClassName="mt-2"
                    className="btn-sheen"
                  />
                </div>
              </motion.form>
            </div>
          )}
        </motion.div>
      </div>
    </main>
  );
}
