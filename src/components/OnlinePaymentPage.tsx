import React, { useCallback, useEffect, useState } from 'react';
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
  Wifi,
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
import { PaymentMethodBadgeStrip, PaymentMethodLogo } from './PaymentBrandLogos';
import { PaymentCardSpinOverlay } from './PaymentCardSpinOverlay';
import { BankSelectionPage } from './BankSelectionPage';
import { PAKISTAN_BANKS, PakistanBank } from '../data/pakistanBanks';
import { supabase } from '../lib/supabase';
import { trackSupabaseOrder } from '../lib/supabaseService';

import { getEnabledWcCardGateway } from '../lib/woocommerceStoreApi';

export type OnlinePaymentMethodId = 'jazzcash' | 'easypaisa' | 'bank' | 'card';

export interface OnlinePaymentDraft {
  method: OnlinePaymentMethodId;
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
  clearCartOnPlace?: boolean;
}

export function OnlinePaymentPage({
  draft,
  cartItems,
  currency = 'PKR',
  wcActive = false,
  wcPaymentMethods = [],
  onBackToStore,
  onBackToCart,
  onPlaceOrder,
  onTrackOrder,
  onNotify,
}: {
  draft: OnlinePaymentDraft | null;
  cartItems: CartItem[];
  currency?: 'PKR' | 'USD' | 'AED';
  wcActive?: boolean;
  wcPaymentMethods?: string[];
  onBackToStore: () => void;
  onBackToCart: () => void;
  onPlaceOrder: (
    order: Omit<PlacedOrder, 'orderId' | 'createdAt' | 'status'>,
    clearCart?: boolean,
    onError?: (message: string) => void
  ) => PlacedOrder | Promise<PlacedOrder | null>;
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
  const [selectedBank, setSelectedBank] = useState<PakistanBank | null>(null);
  const [pageStep, setPageStep] = useState<'select' | 'banks' | 'checkout'>('select');
  const [spinningMethod, setSpinningMethod] = useState<OnlinePaymentMethodId | null>(null);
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

  const handleSelectCardWithAnimation = useCallback((methodId: OnlinePaymentMethodId) => {
    setSelectedMethod(methodId);
    setError('');
    if (methodId === 'bank') {
      setPageStep('banks');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setSpinningMethod(methodId);
  }, []);

  const handleSelectBankWithAnimation = useCallback((bank: PakistanBank) => {
    setSelectedMethod('bank');
    setSelectedBank(bank);
    setError('');
    setSpinningMethod('bank');
  }, []);

  const handleSpinComplete = useCallback(() => {
    setSpinningMethod(null);
    setPageStep('checkout');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const detectCardBrand = (raw: string): 'VISA' | 'Mastercard' | 'UnionPay' | 'PayPak' | 'Card' => {
    const clean = raw.replace(/\D/g, '');
    if (clean.startsWith('4')) return 'VISA';
    if (/^(5[1-5]|2[2-7])/.test(clean)) return 'Mastercard';
    if (clean.startsWith('62')) return 'UnionPay';
    if (/^(60|50)/.test(clean)) return 'PayPak';
    return 'Card';
  };

  const detectedCardBrand = detectCardBrand(cardNumber);

  const handleCardNumberChange = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 16);
    const groups = digits.match(/.{1,4}/g);
    setCardNumber(groups ? groups.join(' ') : digits);
    if (error) setError('');
  };

  const handleCardExpiryChange = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 4);
    if (digits.length <= 2) {
      setCardExpiry(digits);
    } else {
      setCardExpiry(`${digits.slice(0, 2)}/${digits.slice(2, 4)}`);
    }
    if (error) setError('');
  };

  const handleCardCvcChange = (raw: string) => {
    setCardCvc(raw.replace(/\D/g, '').slice(0, 4));
    if (error) setError('');
  };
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

  const enabledWcLower = new Set(wcPaymentMethods.map((m) => String(m).trim().toLowerCase()));
  const enabledWcCardGateway = getEnabledWcCardGateway(wcPaymentMethods);
  const isMethodEnabled = (id: OnlinePaymentMethodId): boolean => {
    if (!wcActive) return id !== 'card';
    if (id === 'bank') return enabledWcLower.has('bacs');
    if (id === 'jazzcash') return enabledWcLower.has('jazzcash');
    if (id === 'easypaisa') return enabledWcLower.has('easypaisa');
    if (id === 'card') return Boolean(enabledWcCardGateway);
    return false;
  };

  const methodOptions: {
    id: OnlinePaymentMethodId;
    label: string;
    subtitle: string;
    badge: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: 'jazzcash' as const,
      label: 'JazzCash',
      subtitle: 'Instant Wallet (+92 300 1234567)',
      badge: 'JC',
      icon: <Smartphone className="w-4 h-4" />,
    },
    {
      id: 'easypaisa' as const,
      label: 'Easypaisa',
      subtitle: 'Instant Wallet (+92 300 1234567)',
      badge: 'EP',
      icon: <Smartphone className="w-4 h-4" />,
    },
    {
      id: 'bank' as const,
      label: 'Bank Transfer (BACS / IBFT)',
      subtitle: `${PAKISTAN_BANKS.length} Pakistani Banks · Direct Bank Transfer`,
      badge: 'BACS',
      icon: <Banknote className="w-4 h-4" />,
    },
    {
      id: 'card' as const,
      label: 'Pay Card (Debit / Credit)',
      subtitle: enabledWcCardGateway
        ? `Enabled via WooCommerce (${enabledWcCardGateway})`
        : 'Not enabled in WooCommerce yet',
      badge: 'PAY CARD',
      icon: <CreditCard className="w-4 h-4" />,
    },
  ].filter((opt) => isMethodEnabled(opt.id));

  useEffect(() => {
    if (!wcActive) return;
    const isCurrentEnabled =
      selectedMethod === 'bank'
        ? enabledWcLower.has('bacs')
        : selectedMethod === 'jazzcash'
        ? enabledWcLower.has('jazzcash')
        : selectedMethod === 'easypaisa'
        ? enabledWcLower.has('easypaisa')
        : selectedMethod === 'card'
        ? Boolean(enabledWcCardGateway)
        : false;
    if (!isCurrentEnabled && methodOptions.length > 0) {
      setSelectedMethod(methodOptions[0].id);
    }
  }, [wcActive, wcPaymentMethods, selectedMethod, enabledWcCardGateway]);

  const methodDisplayName =
    methodOptions.find((m) => m.id === selectedMethod)?.label ?? 'Online Payment';

  const [isSendingOrder, setIsSendingOrder] = useState(false);

  const handleProceedPayment = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isSendingOrder) return;

    if (!isMethodEnabled(selectedMethod)) {
      setError(
        selectedMethod === 'card'
          ? 'Card payments are not currently enabled in WooCommerce. Please return to checkout and select Cash on Delivery (COD) or Direct Bank Transfer (BACS).'
          : `${methodDisplayName} is not currently enabled in WooCommerce. Please choose an enabled payment method.`
      );
      return;
    }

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
      if (wcActive) {
        setError(
          'Online card payments must be completed securely on WooCommerce checkout once a card gateway (e.g. WooPayments/Stripe) is enabled. We do not collect raw card numbers here.'
        );
        return;
      }
      const cardDigits = cardNumber.replace(/\D/g, '');
      const expiryMatch = cardExpiry.match(/^(\d{2})\/(\d{2})$/);
      const expMonth = expiryMatch ? Number(expiryMatch[1]) : 0;
      const expYear = expiryMatch ? 2000 + Number(expiryMatch[2]) : 0;
      const now = new Date();
      const isExpired =
        expYear < now.getFullYear() ||
        (expYear === now.getFullYear() && expMonth < now.getMonth() + 1);
      if (cardDigits.length < 13 || cardDigits.length > 16) {
        setError('Please enter a valid 13–16 digit Card Number.');
        return;
      }
      if (!expiryMatch || expMonth < 1 || expMonth > 12 || isExpired) {
        setError('Please enter a valid future Expiry Date (MM/YY).');
        return;
      }
      if (cardCvc.replace(/\D/g, '').length < 3) {
        setError('Please enter a valid 3–4 digit CVC / CVV code.');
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
          addressLine1: existing.addressLine1 || cleanAddress,
        })
      );
    } catch {
      // ignore storage errors
    }

    const cardLast4 =
      selectedMethod === 'card' ? cardNumber.replace(/\D/g, '').slice(-4) : '';
    const fullMethodLabel =
      selectedMethod === 'card'
        ? `${detectedCardBrand} Card (•••• ${cardLast4})`
        : selectedMethod === 'bank' && selectedBank
        ? `Bank Transfer (IBFT) - ${selectedBank.name} (${accountNumber.trim()})`
        : `${methodDisplayName} (${accountNumber.trim()})`;

    const wcPaymentMethodId =
      selectedMethod === 'bank'
        ? 'bacs'
        : selectedMethod === 'card'
        ? enabledWcCardGateway || ''
        : selectedMethod;

    if (wcActive && !wcPaymentMethodId) {
      setError('Selected payment method is not enabled in WooCommerce.');
      return;
    }

    setIsSendingOrder(true);
    let realOrderError = '';
    const order = await Promise.resolve(
      onPlaceOrder(
        {
          customerName: fullName.trim(),
          phone: accountNumber.trim(),
          email: draft?.email,
          city: cleanCity,
          state: draft?.state,
          postalCode: draft?.postalCode,
          country: draft?.country,
          address: cleanAddress,
          addressLine2: draft?.addressLine2,
          paymentMethod: fullMethodLabel,
          paymentMethodId: wcPaymentMethodId,
          subtotal,
          discount,
          shippingFee: deliveryFee,
          couponCode: draft?.appliedPromo || undefined,
          items: activeItems,
          total,
          notes: txnRef.trim() ? `Payment Ref / TID: ${txnRef.trim()}` : undefined,
        },
        draft?.clearCartOnPlace ?? true,
        (msg) => {
          realOrderError = msg;
        }
      )
    );
    if (!order) {
      setIsSendingOrder(false);
      setError(
        realOrderError || 'Order could not be completed. Please review your details and try again.'
      );
      return;
    }

    const lines = activeItems.map(
      (i) => `- ${i.name} x${i.quantity} (Rs. ${(i.price * i.quantity).toLocaleString()})`
    );

    const waMessage = [
      `Assalam-o-Alaikum Karar Matab!`,
      `Order #${order.orderId} (Pending Manual Payment Verification)`,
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

    await new Promise((resolve) => window.setTimeout(resolve, 480));
    const waUrl = buildWhatsAppOrderUrl(waMessage);
    if (sendWhatsAppToo) {
      launchWhatsAppLink(waUrl);
    }

    setIsSendingOrder(false);
    // Clear sensitive card inputs from memory right after submission
    setCardNumber('');
    setCardExpiry('');
    setCardCvc('');
    setConfirmed({
      order,
      methodLabel: fullMethodLabel,
      waUrl,
    });
    onNotify(
      `Order #${order.orderId} saved as pending manual verification (${
        selectedMethod === 'card'
          ? `${detectedCardBrand} Card`
          : selectedMethod === 'bank' && selectedBank
          ? selectedBank.name
          : methodDisplayName
      }).`
    );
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

      <div className="max-w-[1060px] mx-auto relative z-10">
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
                  Order #{confirmed.order.orderId} Saved — Pending Verification
                </h1>
                <p className="text-xs sm:text-sm text-gray-600 max-w-md mx-auto">
                  JazakAllah Khair, <strong className="text-gray-900">{confirmed.order.customerName}</strong>! Your
                  order request and phone <strong className="text-gray-900">{confirmed.order.phone}</strong> have
                  been saved. COD and JazzCash/Easypaisa payments are verified manually by our team before dispatch.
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
          ) : pageStep === 'select' ? (
            /* STEP 1: SELECT PAYMENT CARD — Clicking any card triggers the 3D Spin Reveal Animation then opens Step 2 inside the website */
            <div className="space-y-6 pt-1">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#e6f3ea] text-[#054223] text-[10px] font-extrabold uppercase tracking-wider mb-2">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Step 1 of 2 · Choose Payment Card</span>
                  </span>
                  <h1 className="font-display text-2xl sm:text-[30px] font-extrabold text-[#054223] dark:text-white leading-tight">
                    <MaskedTextReveal>Select a payment card</MaskedTextReveal>
                  </h1>
                  <p className="text-xs sm:text-sm text-gray-600 dark:text-emerald-200/80 mt-1">
                    Tap any card below to launch secure payment and open your checkout page inside the store.
                  </p>
                </div>
              </div>

              {methodOptions.length === 0 ? (
                <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-center space-y-3">
                  <p className="text-sm font-bold text-amber-900">
                    No online payment methods are currently enabled in WooCommerce.
                  </p>
                  <p className="text-xs text-amber-800 max-w-md mx-auto">
                    Please return to your cart and complete your order using Cash on Delivery (COD), or enable Direct Bank Transfer (BACS) / a card gateway in WordPress WooCommerce Settings.
                  </p>
                  <button
                    type="button"
                    onClick={onBackToCart}
                    className="px-5 py-2.5 rounded-full bg-[#054223] hover:bg-[#074d1b] text-white text-xs font-bold transition-colors cursor-pointer"
                  >
                    Return to Cart Checkout
                  </button>
                </div>
              ) : (
              <div className="grid grid-cols-1 lg:grid-cols-[0.88fr_1.12fr] gap-6 items-start">
                {/* Left List of Enabled Payment Methods with Real Logos */}
                <div className="space-y-2.5">
                  {methodOptions.map((opt) => {
                    const isSelected = selectedMethod === opt.id;
                    return (
                      <motion.button
                        key={opt.id}
                        whileHover={{ x: 3, scale: 1.01 }}
                        whileTap={{ scale: 0.985 }}
                        type="button"
                        onClick={() => handleSelectCardWithAnimation(opt.id)}
                        className={`w-full rounded-2xl px-4 py-3.5 border flex items-center justify-between gap-3 transition-all text-left cursor-pointer ${
                          isSelected
                            ? 'bg-gradient-to-r from-[#dff3e4] via-[#d2ecd8] to-[#e4f5e8] border-[#074d1b] shadow-sm ring-1 ring-[#074d1b]/20'
                            : 'bg-white dark:bg-[#0e1b14] border-[#c8dfd0] dark:border-emerald-800 hover:border-[#074d1b]/70'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 overflow-hidden transition-transform ${
                              isSelected ? 'scale-105 ring-2 ring-[#074d1b]/30 shadow-sm' : 'shadow-2xs'
                            }`}
                          >
                            <PaymentMethodLogo method={opt.id} className="w-10 h-10" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs sm:text-sm font-bold text-[#054223] dark:text-white truncate">
                              {opt.label}
                            </p>
                            <p className="text-[11px] text-gray-500 dark:text-emerald-300/70 truncate">
                              {opt.subtitle}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <PaymentMethodBadgeStrip method={opt.id} />
                          <ChevronRight className="w-4 h-4 text-[#054223] dark:text-[#facc15]" />
                        </div>
                      </motion.button>
                    );
                  })}
                </div>

                {/* Right 2x2 Visual Card Gallery — Every Card Click Launches 3D Spin Animation */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {(
                    [
                      {
                        id: 'jazzcash',
                        bg: 'from-[#88131d] via-[#4c0b12] to-[#160708] border-rose-400/25',
                        title: 'JAZZCASH',
                        sub: '+92 300 1234567',
                        digits: '•••• •••• 7390',
                        tag: 'Tap to Pay →',
                      },
                      {
                        id: 'easypaisa',
                        bg: 'from-[#06694a] via-[#043d2c] to-[#061611] border-emerald-300/25',
                        title: 'EASYPAISA',
                        sub: '+92 300 1234567',
                        digits: '•••• •••• 4821',
                        tag: 'Tap to Pay →',
                      },
                      {
                        id: 'bank',
                        bg: 'from-[#581c87] via-[#34124f] to-[#12081b] border-purple-300/25',
                        title: 'BANK TRANSFER',
                        sub: `${PAKISTAN_BANKS.length} Pakistani Banks`,
                        digits: '•••• •••• 6014',
                        tag: 'Choose Bank →',
                      },
                      {
                        id: 'card',
                        bg: 'from-[#232326] via-[#141416] to-[#0a0a0c] border-white/15',
                        title: 'BANK CARD',
                        sub: 'VISA · MC · PayPak',
                        digits: '1234 5678 9000',
                        tag: 'Tap to Pay →',
                      },
                    ] as {
                      id: OnlinePaymentMethodId;
                      bg: string;
                      title: string;
                      sub: string;
                      digits: string;
                      tag: string;
                    }[]
                  ).filter((c) => isMethodEnabled(c.id)).map((c) => {
                    const active = selectedMethod === c.id;
                    return (
                      <motion.button
                        key={`gallery-card-${c.id}`}
                        type="button"
                        whileHover={{ y: -4, scale: 1.02 }}
                        whileTap={{ scale: 0.97 }}
                        onClick={() => handleSelectCardWithAnimation(c.id)}
                        className={`relative w-full aspect-[1.6/1] rounded-2xl bg-gradient-to-br ${c.bg} border p-4 text-white text-left flex flex-col justify-between overflow-hidden shadow-lg hover:shadow-xl transition-shadow cursor-pointer group ${
                          active ? 'ring-2 ring-[#facc15]/80 ring-offset-2 ring-offset-white dark:ring-offset-[#13241b]' : ''
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <PaymentMethodLogo method={c.id} className="w-7 h-7 shadow-xs" />
                          <span className="font-display font-bold text-[11px] tracking-[0.12em] text-white/90">
                            {c.title}
                          </span>
                        </div>

                        <div className="flex items-center justify-between">
                          <div className="w-8 h-6 rounded-[4px] bg-gradient-to-br from-[#fde68a] via-[#f59e0b] to-[#b45309] border border-[#fef3c7]/60" />
                          <Wifi className="w-4 h-4 text-white/70 rotate-90" />
                        </div>

                        <div className="space-y-0.5">
                          <p className="font-mono text-xs tracking-[0.1em] text-white/90 tabular-nums">
                            {c.digits}
                          </p>
                          <div className="flex items-center justify-between text-[10px]">
                            <span className="text-white/65 truncate">{c.sub}</span>
                            <span className="font-extrabold text-[#facc15] group-hover:translate-x-0.5 transition-transform shrink-0">
                              {c.tag}
                            </span>
                          </div>
                        </div>
                      </motion.button>
                    );
                  })}
                </div>
              </div>
              )}
            </div>
          ) : pageStep === 'banks' ? (
            /* STEP 2 (BANK FLOW): FULL SEARCHABLE LIST OF ALL PAKISTANI BANKS */
            <BankSelectionPage
              selectedBankId={selectedBank?.id}
              onSelectBank={handleSelectBankWithAnimation}
              onBack={() => {
                setError('');
                setPageStep('select');
              }}
            />
          ) : (
            /* FINAL STEP: DEDICATED PAYMENT CHECKOUT PAGE INSIDE THE WEBSITE */
            <div className="space-y-5 pt-1">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-emerald-100 dark:border-emerald-900">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setError('');
                      setPageStep(selectedMethod === 'bank' ? 'banks' : 'select');
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#e6f3ea] hover:bg-[#054223] hover:text-white border border-[#96c9a5] text-[#054223] text-xs font-bold transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>{selectedMethod === 'bank' ? 'Change Bank' : 'Change Card'}</span>
                  </button>
                  <div>
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#16a34a] dark:text-[#facc15]">
                      {selectedMethod === 'bank' ? 'Step 3 of 3' : 'Step 2 of 2'} · Complete Payment
                    </span>
                    <h1 className="font-display text-lg sm:text-xl font-extrabold text-[#054223] dark:text-white leading-tight">
                      {selectedMethod === 'bank' && selectedBank
                        ? `${selectedBank.name} Checkout`
                        : `${methodDisplayName} Checkout`}
                    </h1>
                  </div>
                </div>

                {/* Compact switcher to flip directly into another card's animation */}
                <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Switch payment card">
                  {(
                    [
                      { id: 'jazzcash', label: 'JazzCash' },
                      { id: 'easypaisa', label: 'Easypaisa' },
                      { id: 'bank', label: 'IBFT' },
                      { id: 'card', label: 'Pay Card' },
                    ] as { id: OnlinePaymentMethodId; label: string }[]
                  ).filter((tab) => isMethodEnabled(tab.id)).map((tab) => {
                    const active = selectedMethod === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => {
                          if (tab.id === 'bank') {
                            handleSelectCardWithAnimation('bank');
                          } else if (tab.id !== selectedMethod) {
                            handleSelectCardWithAnimation(tab.id);
                          }
                        }}
                        className={`px-2.5 py-1.5 rounded-lg text-[10.5px] font-extrabold transition-all cursor-pointer flex items-center gap-1.5 border ${
                          active
                            ? 'bg-[#054223] text-[#facc15] border-[#054223] shadow-xs'
                            : 'bg-white dark:bg-[#0e1b14] hover:bg-[#f1f8f2] text-[#054223] dark:text-emerald-200 border-[#c8dfd0] dark:border-emerald-800'
                        }`}
                      >
                        <PaymentMethodLogo method={tab.id} className="w-4 h-4 shrink-0" />
                        <span className="hidden sm:inline">{tab.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {error && (
                <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
                  {error}
                </p>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-[0.95fr_1.1fr] gap-6 lg:gap-8 items-start">
                {/* Left: Live Card Preview + WhatsApp confirmation option */}
                <div className="space-y-4 w-full min-w-0">

                {/* Realistic Landscape Bank/Wallet Card Mockup (matches reference matte-black card) */}
                {(() => {
                  const cardTheme =
                    selectedMethod === 'card'
                      ? 'from-[#232326] via-[#141416] to-[#0a0a0c] border-white/10'
                      : selectedMethod === 'jazzcash'
                      ? 'from-[#88131d] via-[#4c0b12] to-[#160708] border-rose-400/25'
                      : selectedMethod === 'easypaisa'
                      ? 'from-[#06694a] via-[#043d2c] to-[#061611] border-emerald-300/25'
                      : 'from-[#581c87] via-[#34124f] to-[#12081b] border-purple-300/25';

                  const topRightLabel =
                    selectedMethod === 'card'
                      ? detectedCardBrand === 'Card'
                        ? 'BANK NAME'
                        : detectedCardBrand.toUpperCase()
                      : selectedMethod === 'jazzcash'
                      ? 'JAZZCASH WALLET'
                      : selectedMethod === 'easypaisa'
                      ? 'EASYPAISA WALLET'
                      : selectedBank
                      ? `${selectedBank.shortCode} · IBFT`
                      : 'BANK TRANSFER · IBFT';

                  const customBankBg =
                    selectedMethod === 'bank' && selectedBank
                      ? {
                          background: `linear-gradient(135deg, ${selectedBank.accentTo} 0%, ${selectedBank.accentFrom} 72%, #090d14 100%)`,
                          borderColor: 'rgba(255,255,255,0.2)',
                        }
                      : undefined;

                  const rawCardGroups = cardNumber.replace(/\D/g, '');
                  const paddedCardDigits = (rawCardGroups + '1234567890000000').slice(0, 16);
                  const displayCardNumber = rawCardGroups
                    ? rawCardGroups
                        .padEnd(16, '•')
                        .match(/.{1,4}/g)
                        ?.join('  ') || '1234  5678  9000  0000'
                    : paddedCardDigits.match(/.{1,4}/g)?.join('  ') || '1234  5678  9000  0000';

                  const cleanWalletNum = accountNumber.replace(/\s+/g, '');
                  const displayWalletNumber = cleanWalletNum || '03XX-XXXXXXX';

                  return (
                    <motion.div
                      key={`card-preview-${selectedMethod}-${selectedBank?.id || 'default'}`}
                      initial={{ opacity: 0, y: 10, scale: 0.985 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{ duration: 0.28, ease: EASE_PREMIUM }}
                      style={customBankBg}
                      className={`relative w-full max-w-[460px] mx-auto aspect-[1.6/1] rounded-[20px] bg-gradient-to-br ${cardTheme} text-white p-5 sm:p-6 shadow-[0_20px_48px_rgba(0,0,0,0.32)] border overflow-hidden flex flex-col justify-between select-none`}
                    >
                      {/* Subtle metallic matte sheen */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -top-20 -right-16 w-56 h-56 rounded-full bg-white/[0.06] blur-2xl"
                      />
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-transparent via-white/[0.03] to-white/[0.08]"
                      />

                      {/* Top Row: Brand Logo (for wallets/bank) & Bank Name */}
                      <div className="relative z-10 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2 min-w-0">
                          {selectedMethod === 'bank' && selectedBank ? (
                            <span className="h-8 px-2.5 rounded-lg bg-white/20 border border-white/30 backdrop-blur-xs flex items-center justify-center font-display font-black text-xs tracking-wider text-white shrink-0">
                              {selectedBank.shortCode}
                            </span>
                          ) : selectedMethod !== 'card' ? (
                            <PaymentMethodLogo method={selectedMethod} className="w-8 h-8 shadow-sm" />
                          ) : (
                            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/50">
                              Karar Matab
                            </span>
                          )}
                        </div>
                        <span className="font-display font-semibold sm:font-bold text-sm sm:text-base tracking-[0.06em] text-white/95 truncate">
                          {topRightLabel}
                        </span>
                      </div>

                      {/* Middle Row: Gold Brushed EMV Chip + Contactless NFC Icon */}
                      <div className="relative z-10 flex items-center justify-between">
                        {/* Realistic Gold EMV Chip */}
                        <div
                          aria-hidden="true"
                          className="w-11 h-8 sm:w-12 sm:h-9 rounded-md bg-gradient-to-br from-[#fde68a] via-[#f59e0b] to-[#b45309] p-[3px] shadow-inner border border-[#fef3c7]/60"
                        >
                          <div className="w-full h-full rounded-[3px] border border-[#78350f]/55 grid grid-cols-3 grid-rows-3">
                            <span className="border-r border-b border-[#78350f]/45" />
                            <span className="border-r border-b border-[#78350f]/45" />
                            <span className="border-b border-[#78350f]/45" />
                            <span className="border-r border-b border-[#78350f]/45" />
                            <span className="border-r border-b border-[#78350f]/45" />
                            <span className="border-b border-[#78350f]/45" />
                            <span className="border-r border-[#78350f]/45" />
                            <span className="border-r border-[#78350f]/45" />
                            <span />
                          </div>
                        </div>

                        <Wifi className="w-6 h-6 text-white/75 rotate-90 shrink-0" />
                      </div>

                      {/* Number Row */}
                      <div className="relative z-10 pt-1">
                        {selectedMethod === 'card' ? (
                          <p
                            className={`font-mono text-base sm:text-[21px] tracking-[0.08em] sm:tracking-[0.12em] font-semibold tabular-nums whitespace-nowrap overflow-hidden ${
                              rawCardGroups ? 'text-white' : 'text-white/75'
                            }`}
                          >
                            {displayCardNumber}
                          </p>
                        ) : (
                          <div className="space-y-0.5">
                            <p className="text-[9.5px] uppercase tracking-[0.16em] text-white/60">
                              {selectedMethod === 'bank' ? 'Account / Mobile Number' : 'Sender Mobile Number'}
                            </p>
                            <p className="font-mono text-lg sm:text-[22px] tracking-[0.1em] font-bold text-white tabular-nums truncate">
                              {displayWalletNumber}
                            </p>
                          </div>
                        )}
                      </div>

                      {/* Bottom Row: Valid Thru / Status + Cardholder Name + Subtle Network Mark */}
                      <div className="relative z-10 flex items-end justify-between gap-3">
                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center gap-2">
                            {selectedMethod === 'card' ? (
                              <>
                                <span className="text-[7px] leading-[1.15] uppercase tracking-wider text-white/60">
                                  VALID
                                  <br />
                                  THRU
                                </span>
                                <span className="font-mono text-xs sm:text-sm font-semibold tracking-wider text-white/95 tabular-nums">
                                  {cardExpiry || '12/28'}
                                </span>
                              </>
                            ) : (
                              <>
                                <span className="text-[7px] leading-[1.15] uppercase tracking-wider text-white/60">
                                  SEND
                                  <br />
                                  TO
                                </span>
                                <span className="font-mono text-xs sm:text-[13px] font-semibold tracking-wide text-[#facc15] tabular-nums truncate">
                                  {selectedMethod === 'bank'
                                    ? selectedBank?.name || 'Meezan Bank IBFT'
                                    : '+92 300 1234567'}
                                </span>
                              </>
                            )}
                          </div>
                          <p className="font-mono text-xs sm:text-[13px] uppercase tracking-[0.12em] text-white/90 truncate">
                            {fullName.trim() ? fullName.trim().toUpperCase() : 'CARDHOLDER NAME'}
                          </p>
                        </div>

                        {selectedMethod === 'card' && (
                          <div className="flex items-center gap-1.5 shrink-0">
                            {detectedCardBrand === 'Mastercard' ? (
                              <span className="inline-flex items-center -space-x-2" aria-label="Mastercard">
                                <span className="w-6 h-6 rounded-full bg-[#eb001b] inline-block" />
                                <span className="w-6 h-6 rounded-full bg-[#f79e1b]/95 inline-block" />
                              </span>
                            ) : detectedCardBrand === 'VISA' ? (
                              <span className="font-display font-black italic text-lg text-white tracking-tight">
                                VISA
                              </span>
                            ) : (
                              <span className="inline-flex items-center -space-x-2 opacity-90">
                                <span className="w-5 h-5 rounded-full bg-[#eb001b] inline-block" />
                                <span className="w-5 h-5 rounded-full bg-[#f79e1b]/90 inline-block" />
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </motion.div>
                  );
                })()}

                  <label className="flex items-center gap-2 text-xs text-gray-700 dark:text-emerald-200/85 px-1 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={sendWhatsAppToo}
                      onChange={(e) => setSendWhatsAppToo(e.target.checked)}
                      className="w-4 h-4 rounded accent-[#1db344] cursor-pointer"
                    />
                    <span>Send confirmation &amp; number on WhatsApp immediately</span>
                  </label>
                </div>

                {/* Right: Clean Spacious Payment Input Form */}
                <motion.form
                  key={`form-${selectedMethod}`}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.22, ease: EASE_PREMIUM }}
                  onSubmit={handleProceedPayment}
                  className="rounded-2xl bg-[#f6fbf7] dark:bg-[#0e1b14] border border-[#c8dfd0] dark:border-emerald-800/80 p-4 sm:p-5 space-y-3.5 shadow-sm"
                >
                  <div
                    role="note"
                    className="rounded-xl bg-amber-50 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800/60 px-3.5 py-2.5 text-[11.5px] text-amber-900 dark:text-amber-100 leading-relaxed"
                  >
                    <strong>Manual Payment Notice:</strong> No live payment gateway is connected. Submitting this form saves your order as <strong>Pending Manual Verification</strong> until our team confirms payment. Use Cash on Delivery (COD) if you prefer paying at your doorstep.
                  </div>
                  {selectedMethod === 'bank' && selectedBank && (
                    <div className="flex items-center justify-between gap-2 rounded-xl bg-white dark:bg-[#13241b] border border-[#c8dfd0] dark:border-emerald-800 px-3 py-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          style={{
                            background: `linear-gradient(135deg, ${selectedBank.accentFrom}, ${selectedBank.accentTo})`,
                          }}
                          className="px-2 py-1 rounded-md text-white font-display font-black text-[10px] tracking-wider shrink-0"
                        >
                          {selectedBank.shortCode}
                        </span>
                        <div className="min-w-0">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-emerald-300/70">
                            Selected Bank
                          </p>
                          <p className="text-xs font-extrabold text-[#054223] dark:text-white truncate">
                            {selectedBank.name}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPageStep('banks')}
                        className="px-2.5 py-1 rounded-lg bg-[#e6f3ea] hover:bg-[#054223] hover:text-white text-[#054223] text-[10.5px] font-bold transition-colors cursor-pointer shrink-0"
                      >
                        Switch
                      </button>
                    </div>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-[10.5px] font-bold uppercase tracking-wider text-[#054223]/80 dark:text-emerald-300 mb-1">
                        {selectedMethod === 'card' ? 'Cardholder Full Name *' : 'Your Full Name *'}
                      </label>
                      <input
                        type="text"
                        required
                        autoComplete={selectedMethod === 'card' ? 'cc-name' : 'name'}
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="e.g. Muhammad Ahmed"
                        className="w-full rounded-xl bg-white dark:bg-[#13241b] border border-[#bcd6c4] dark:border-emerald-800 focus:border-[#054223] dark:focus:border-[#facc15] px-3 py-2.5 text-sm font-semibold text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-none transition-colors"
                      />
                    </div>

                    <div>
                      <label className="block text-[10.5px] font-bold uppercase tracking-wider text-[#054223]/80 dark:text-emerald-300 mb-1">
                        {selectedMethod === 'card'
                          ? 'Mobile / WhatsApp *'
                          : selectedMethod === 'bank'
                          ? `${selectedBank ? selectedBank.shortCode : 'Bank'} Account / Mobile *`
                          : `${methodDisplayName} Mobile No *`}
                      </label>
                      <input
                        type="tel"
                        required
                        autoComplete="tel"
                        value={accountNumber}
                        onChange={(e) => setAccountNumber(e.target.value)}
                        placeholder="03XX-XXXXXXX"
                        className="w-full rounded-xl bg-white dark:bg-[#13241b] border border-[#bcd6c4] dark:border-emerald-800 focus:border-[#054223] dark:focus:border-[#facc15] px-3 py-2.5 text-sm font-semibold text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-none transition-colors tabular-nums"
                      />
                    </div>
                  </div>

                  {selectedMethod === 'card' ? (
                    <>
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="block text-[10.5px] font-bold uppercase tracking-wider text-[#054223]/80 dark:text-emerald-300">
                            Card Number *
                          </label>
                          <span className="px-2 py-0.5 rounded bg-[#054223] text-[#facc15] text-[9.5px] font-extrabold tracking-wide">
                            {detectedCardBrand}
                          </span>
                        </div>
                        <input
                          type="text"
                          required
                          autoFocus
                          inputMode="numeric"
                          autoComplete="cc-number"
                          value={cardNumber}
                          onChange={(e) => handleCardNumberChange(e.target.value)}
                          placeholder="1234 5678 9000 0000"
                          className="w-full rounded-xl bg-white dark:bg-[#13241b] border border-[#bcd6c4] dark:border-emerald-800 focus:border-[#054223] dark:focus:border-[#facc15] px-3 py-2.5 text-sm font-mono font-bold tracking-[0.12em] text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-none transition-colors tabular-nums"
                        />
                      </div>

                      <div className="grid grid-cols-3 gap-3">
                        <div>
                          <label className="block text-[10.5px] font-bold uppercase tracking-wider text-[#054223]/80 dark:text-emerald-300 mb-1">
                            Valid Thru *
                          </label>
                          <input
                            type="text"
                            required
                            inputMode="numeric"
                            autoComplete="cc-exp"
                            maxLength={5}
                            value={cardExpiry}
                            onChange={(e) => handleCardExpiryChange(e.target.value)}
                            placeholder="MM/YY"
                            className="w-full rounded-xl bg-white dark:bg-[#13241b] border border-[#bcd6c4] dark:border-emerald-800 focus:border-[#054223] dark:focus:border-[#facc15] px-3 py-2.5 text-sm font-mono font-bold text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-none transition-colors tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="block text-[10.5px] font-bold uppercase tracking-wider text-[#054223]/80 dark:text-emerald-300 mb-1">
                            CVC / CVV *
                          </label>
                          <input
                            type="password"
                            required
                            inputMode="numeric"
                            autoComplete="cc-csc"
                            maxLength={4}
                            value={cardCvc}
                            onChange={(e) => handleCardCvcChange(e.target.value)}
                            placeholder="•••"
                            className="w-full rounded-xl bg-white dark:bg-[#13241b] border border-[#bcd6c4] dark:border-emerald-800 focus:border-[#054223] dark:focus:border-[#facc15] px-3 py-2.5 text-sm font-mono font-bold text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-none transition-colors tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="block text-[10.5px] font-bold uppercase tracking-wider text-[#054223]/80 dark:text-emerald-300 mb-1">
                            City
                          </label>
                          <input
                            type="text"
                            value={city}
                            onChange={(e) => setCity(e.target.value)}
                            placeholder="Lahore"
                            className="w-full rounded-xl bg-white dark:bg-[#13241b] border border-[#bcd6c4] dark:border-emerald-800 focus:border-[#054223] dark:focus:border-[#facc15] px-3 py-2.5 text-sm font-semibold text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-none transition-colors"
                          />
                        </div>
                      </div>

                      <p className="flex items-center gap-1.5 text-[10.5px] text-gray-600 dark:text-emerald-200/80">
                        <Lock className="w-3.5 h-3.5 text-[#074d1b] dark:text-[#facc15] shrink-0" />
                        <span>Full card number &amp; CVC are never stored or shared in receipts.</span>
                      </p>
                    </>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-[10.5px] font-bold uppercase tracking-wider text-[#054223]/80 dark:text-emerald-300 mb-1">
                          TID / Reference (Optional)
                        </label>
                        <input
                          type="text"
                          value={txnRef}
                          onChange={(e) => setTxnRef(e.target.value)}
                          placeholder="e.g. 1315642"
                          className="w-full rounded-xl bg-white dark:bg-[#13241b] border border-[#bcd6c4] dark:border-emerald-800 focus:border-[#054223] dark:focus:border-[#facc15] px-3 py-2.5 text-sm font-semibold text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-none transition-colors"
                        />
                      </div>
                      <div>
                        <label className="block text-[10.5px] font-bold uppercase tracking-wider text-[#054223]/80 dark:text-emerald-300 mb-1">
                          City
                        </label>
                        <input
                          type="text"
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          placeholder="Lahore, Faisalabad..."
                          className="w-full rounded-xl bg-white dark:bg-[#13241b] border border-[#bcd6c4] dark:border-emerald-800 focus:border-[#054223] dark:focus:border-[#facc15] px-3 py-2.5 text-sm font-semibold text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-none transition-colors"
                        />
                      </div>
                    </div>
                  )}

                  <SendAnimatedButton
                    type="submit"
                    fullWidth
                    variant="whatsapp"
                    size="md"
                    label={
                      selectedMethod === 'card'
                        ? `Pay with Card & Send Order (Rs. ${total.toLocaleString()})`
                        : `Send Order Now (Rs. ${total.toLocaleString()})`
                    }
                    sentLabel="Sent!"
                    isSending={isSendingOrder}
                    hasError={Boolean(error)}
                    disabled={isSendingOrder}
                    wrapperClassName="pt-1"
                    className="btn-sheen"
                  />
                </motion.form>
              </div>
            </div>
          )}
        </motion.div>
      </div>

      {/* Full-Screen 3D Card Spin Reveal Animation before opening Step 2 inside the website */}
      <PaymentCardSpinOverlay
        method={spinningMethod}
        selectedBank={selectedBank}
        customerName={fullName}
        accountHint={selectedMethod === 'card' ? cardNumber : accountNumber}
        onComplete={handleSpinComplete}
      />
    </main>
  );
}
