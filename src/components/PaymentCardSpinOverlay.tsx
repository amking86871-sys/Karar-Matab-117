import React, { useEffect, useMemo } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { ArrowRight, Wifi } from 'lucide-react';
import type { OnlinePaymentMethodId } from './OnlinePaymentPage';
import { EASYPAISA_LOGO_URL, JAZZCASH_LOGO_URL, BankIBFTLogo } from './PaymentBrandLogos';
import { EASE_PREMIUM } from './MotionPrimitives';
import type { PakistanBank } from '../data/pakistanBanks';

interface PaymentCardSpinOverlayProps {
  method: OnlinePaymentMethodId | null;
  selectedBank?: PakistanBank | null;
  customerName?: string;
  accountHint?: string;
  onComplete: () => void;
}

interface CardThemeConfig {
  title: string;
  subtitle: string;
  bgRadial: string;
  cardFront: string;
  cardBack: string;
  glowColor: string;
  sparkColors: string[];
  accentText: string;
  networkRight: string;
  maskedDigits: string;
  isDarkText?: boolean;
}

const CARD_THEMES: Record<OnlinePaymentMethodId, CardThemeConfig> = {
  easypaisa: {
    title: 'easypaisa',
    subtitle: 'Instant Wallet Payment',
    bgRadial: 'radial-gradient(circle at 50% 48%, #074429 0%, #021d11 52%, #010b06 100%)',
    cardFront: 'linear-gradient(135deg, #d7ffe4 0%, #6ee7a8 38%, #10b96e 76%, #059669 100%)',
    cardBack: 'linear-gradient(135deg, #065f46 0%, #047857 48%, #064e3b 100%)',
    glowColor: 'rgba(52, 211, 153, 0.65)',
    sparkColors: ['#ffffff', '#a7f3d0', '#34d399', '#d9f99d'],
    accentText: '#6ee7b7',
    networkRight: 'Debit · VISA',
    maskedDigits: '••••  ••••  ••••  4821',
  },
  jazzcash: {
    title: 'JazzCash',
    subtitle: 'Instant Mobile Wallet',
    bgRadial: 'radial-gradient(circle at 50% 48%, #591117 0%, #240609 52%, #0c0203 100%)',
    cardFront: 'linear-gradient(135deg, #fef08a 0%, #f59e0b 24%, #dc2626 68%, #7f1d1d 100%)',
    cardBack: 'linear-gradient(135deg, #7f1d1d 0%, #991b1b 50%, #450a0a 100%)',
    glowColor: 'rgba(250, 204, 21, 0.58)',
    sparkColors: ['#ffffff', '#fef08a', '#fca5a5', '#f59e0b'],
    accentText: '#facc15',
    networkRight: 'Wallet · JC',
    maskedDigits: '••••  ••••  ••••  7390',
  },
  bank: {
    title: 'Meezan Bank',
    subtitle: 'Direct IBFT Transfer',
    bgRadial: 'radial-gradient(circle at 50% 48%, #3c1752 0%, #1c0829 52%, #09020f 100%)',
    cardFront: 'linear-gradient(135deg, #f3e8ff 0%, #a855f7 32%, #6d2878 72%, #3b0764 100%)',
    cardBack: 'linear-gradient(135deg, #4c1d95 0%, #581c87 52%, #2e1065 100%)',
    glowColor: 'rgba(192, 132, 252, 0.6)',
    sparkColors: ['#ffffff', '#e9d5ff', '#facc15', '#c084fc'],
    accentText: '#e9d5ff',
    networkRight: '1LINK · IBFT',
    maskedDigits: '••••  ••••  ••••  6014',
  },
  card: {
    title: 'Pay Card',
    subtitle: 'VISA · Mastercard · PayPak',
    bgRadial: 'radial-gradient(circle at 50% 48%, #1f242c 0%, #0e1116 54%, #050608 100%)',
    cardFront: 'linear-gradient(135deg, #3f3f46 0%, #18181b 42%, #09090b 100%)',
    cardBack: 'linear-gradient(135deg, #27272a 0%, #18181b 55%, #09090b 100%)',
    glowColor: 'rgba(250, 204, 21, 0.45)',
    sparkColors: ['#ffffff', '#fde68a', '#e4e4e7', '#facc15'],
    accentText: '#facc15',
    networkRight: 'VISA · MC',
    maskedDigits: '1234  5678  9000  0000',
  },
};

export const PaymentCardSpinOverlay: React.FC<PaymentCardSpinOverlayProps> = ({
  method,
  selectedBank,
  customerName,
  accountHint,
  onComplete,
}) => {
  const prefersReduced = useReducedMotion();

  const sparks = useMemo(
    () =>
      Array.from({ length: 42 }, (_, idx) => ({
        id: idx,
        left: `${(idx * 23.7 + 7) % 96}%`,
        top: `${(idx * 17.3 + 5) % 92}%`,
        size: 2 + (idx % 4) * 1.15,
        delay: (idx % 10) * 0.14,
        duration: 1.6 + (idx % 5) * 0.45,
        driftY: -14 - (idx % 4) * 8,
      })),
    []
  );

  useEffect(() => {
    if (!method) return;
    const totalMs = prefersReduced ? 450 : 2850;
    const timer = window.setTimeout(onComplete, totalMs);
    return () => window.clearTimeout(timer);
  }, [method, onComplete, prefersReduced]);

  useEffect(() => {
    if (!method) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter') {
        onComplete();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [method, onComplete]);

  const theme = useMemo<CardThemeConfig | null>(() => {
    if (!method) return null;
    if (method === 'bank' && selectedBank) {
      return {
        title: selectedBank.name,
        subtitle: `${selectedBank.shortCode} · Direct IBFT Transfer`,
        bgRadial: `radial-gradient(circle at 50% 48%, ${selectedBank.accentFrom} 0%, #091118 58%, #030608 100%)`,
        cardFront: `linear-gradient(135deg, ${selectedBank.accentTo} 0%, ${selectedBank.accentFrom} 72%, #090d14 100%)`,
        cardBack: `linear-gradient(135deg, ${selectedBank.accentFrom} 0%, #0f172a 100%)`,
        glowColor: selectedBank.glowRgba,
        sparkColors: ['#ffffff', '#fef08a', '#e2e8f0', selectedBank.accentTo],
        accentText: '#fde68a',
        networkRight: `${selectedBank.shortCode} · IBFT`,
        maskedDigits: '••••  ••••  ••••  6014',
      };
    }
    return CARD_THEMES[method];
  }, [method, selectedBank]);
  const last4 = accountHint ? accountHint.replace(/\D/g, '').slice(-4) : '';
  const displayDigits =
    method === 'card'
      ? '1234  5678  9000  0000'
      : last4.length === 4
      ? `••••  ••••  ••••  ${last4}`
      : theme?.maskedDigits || '••••  ••••  ••••  4821';

  return (
    <AnimatePresence>
      {method && theme && (
        <motion.div
          key={`spin-overlay-${method}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.28, ease: EASE_PREMIUM }}
          onClick={onComplete}
          role="dialog"
          aria-modal="true"
          aria-label={`Opening ${theme.title} payment page`}
          style={{ background: theme.bgRadial }}
          className="fixed inset-0 z-[140] flex flex-col items-center justify-center p-5 overflow-hidden cursor-pointer select-none"
        >
          {/* Floating Sparkle Starfield */}
          {!prefersReduced && (
            <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
              {sparks.map((s) => (
                <motion.span
                  key={s.id}
                  initial={{ opacity: 0.15, scale: 0.7, y: 0 }}
                  animate={{
                    opacity: [0.15, 0.95, 0.25],
                    scale: [0.7, 1.25, 0.7],
                    y: [0, s.driftY, 0],
                  }}
                  transition={{
                    duration: s.duration,
                    delay: s.delay,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                  style={{
                    left: s.left,
                    top: s.top,
                    width: s.size,
                    height: s.size,
                    backgroundColor: theme.sparkColors[s.id % theme.sparkColors.length],
                    boxShadow: `0 0 8px ${theme.sparkColors[s.id % theme.sparkColors.length]}`,
                  }}
                  className="absolute rounded-full"
                />
              ))}
            </div>
          )}

          {/* Top-right Skip button */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onComplete();
            }}
            className="absolute top-5 right-5 z-20 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 border border-white/30 text-white text-xs font-bold backdrop-blur-xs transition-colors cursor-pointer"
          >
            <span>Open Page</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>

          {/* 3D Perspective Card Stage */}
          <div
            className="relative z-10 w-full max-w-[390px] sm:max-w-[440px]"
            style={{ perspective: '1250px' }}
          >
            <motion.div
              initial={
                prefersReduced
                  ? { opacity: 0, scale: 0.94 }
                  : { opacity: 0, scale: 0.78, rotateY: 0, y: 18 }
              }
              animate={
                prefersReduced
                  ? { opacity: 1, scale: 1 }
                  : {
                      opacity: [0, 1, 1, 1, 1],
                      scale: [0.78, 0.98, 1.03, 1.0, 1.07],
                      rotateY: [0, 0, 360, 360, 360],
                      y: [18, 0, -10, -4, -6],
                    }
              }
              transition={
                prefersReduced
                  ? { duration: 0.3 }
                  : {
                      duration: 2.35,
                      times: [0, 0.2, 0.56, 0.78, 1],
                      ease: [0.22, 1, 0.36, 1],
                    }
              }
              style={{
                transformStyle: 'preserve-3d',
              }}
              className="relative w-full aspect-[1.586/1]"
            >
              {/* FRONT FACE */}
              <div
                style={{
                  background: theme.cardFront,
                  backfaceVisibility: 'hidden',
                  WebkitBackfaceVisibility: 'hidden',
                  boxShadow: `0 24px 60px ${theme.glowColor}, 0 0 0 1px rgba(255,255,255,0.28) inset`,
                }}
                className="absolute inset-0 rounded-[22px] p-5 sm:p-6 flex flex-col justify-between text-white overflow-hidden"
              >
                {/* Concentric subtle watermark arcs on right side (matching video!) */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-14 top-1/2 -translate-y-1/2 w-56 h-56 rounded-full border border-white/20"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-6 top-1/2 -translate-y-1/2 w-40 h-40 rounded-full border border-white/20"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 w-24 h-24 rounded-full border border-white/20"
                />

                {/* Bright Diagonal Sheen Glint Flash Sweep (at ~00:05–00:07 of video!) */}
                {!prefersReduced && (
                  <motion.div
                    aria-hidden="true"
                    initial={{ x: '-140%', opacity: 0 }}
                    animate={{ x: ['-140%', '220%'], opacity: [0, 0.95, 0] }}
                    transition={{ duration: 0.72, delay: 1.48, ease: 'easeInOut' }}
                    className="pointer-events-none absolute inset-y-[-25%] w-[45%] rotate-[22deg] bg-gradient-to-r from-transparent via-white/95 to-transparent blur-md"
                  />
                )}

                {/* Subtle Edge Pulse Glow */}
                {!prefersReduced && (
                  <motion.div
                    aria-hidden="true"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: [0, 0.75, 0] }}
                    transition={{ duration: 0.9, delay: 1.45, ease: 'easeInOut' }}
                    className="pointer-events-none absolute inset-0 rounded-[22px] ring-4 ring-white/80"
                  />
                )}

                {/* Top Row: Authentic Logo / Brand Wordmark */}
                <div className="relative z-10 flex items-center justify-between gap-2">
                  {method === 'easypaisa' ? (
                    <div className="flex items-center gap-2">
                      <span className="h-8 px-2 rounded-lg bg-white/95 shadow-xs flex items-center justify-center">
                        <img
                          src={EASYPAISA_LOGO_URL}
                          alt="easypaisa"
                          className="h-6 w-auto object-contain"
                        />
                      </span>
                      <span className="font-display font-black text-lg tracking-tight text-white drop-shadow-xs">
                        easypaisa
                      </span>
                    </div>
                  ) : method === 'jazzcash' ? (
                    <div className="flex items-center gap-2">
                      <span className="h-8 px-1.5 rounded-lg bg-white/95 shadow-xs flex items-center justify-center">
                        <img
                          src={JAZZCASH_LOGO_URL}
                          alt="JazzCash"
                          className="h-6 w-auto object-contain"
                        />
                      </span>
                      <span className="font-display font-black text-lg tracking-tight text-white drop-shadow-xs">
                        JazzCash
                      </span>
                    </div>
                  ) : method === 'bank' ? (
                    <div className="flex items-center gap-2 min-w-0">
                      {selectedBank ? (
                        <span className="h-8 px-2.5 rounded-lg bg-white/20 border border-white/30 backdrop-blur-xs flex items-center justify-center font-display font-black text-xs tracking-wider text-white shrink-0">
                          {selectedBank.shortCode}
                        </span>
                      ) : (
                        <BankIBFTLogo className="w-8 h-8 shadow-sm shrink-0" />
                      )}
                      <span className="font-display font-extrabold text-sm sm:text-base tracking-tight text-white drop-shadow-xs truncate">
                        {selectedBank?.name || 'Meezan Bank'}
                      </span>
                    </div>
                  ) : (
                    <span className="font-display font-bold text-xs uppercase tracking-[0.22em] text-white/75">
                      Karar Matab
                    </span>
                  )}
                  <span className="text-[11px] font-bold uppercase tracking-widest text-white/85">
                    {method === 'card' ? 'BANK NAME' : 'SECURE PAY'}
                  </span>
                </div>

                {/* Middle Row: Gold Metallic EMV Chip + NFC Contactless Icon */}
                <div className="relative z-10 flex items-center gap-3.5">
                  <div className="w-11 h-8 sm:w-12 sm:h-9 rounded-md bg-gradient-to-br from-[#fef08a] via-[#f59e0b] to-[#b45309] p-[3px] shadow-md border border-white/65">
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
                  <Wifi className="w-6 h-6 text-white/85 rotate-90" />
                </div>

                {/* Bottom Row: Masked Digits + Name + Network Brand */}
                <div className="relative z-10 space-y-2">
                  <p className="font-mono text-base sm:text-[21px] font-bold tracking-[0.1em] text-white drop-shadow-xs tabular-nums whitespace-nowrap">
                    {displayDigits}
                  </p>
                  <div className="flex items-end justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[8px] uppercase tracking-[0.2em] text-white/75">
                        Cardholder
                      </p>
                      <p className="font-mono text-xs sm:text-[13px] font-bold uppercase tracking-wider text-white truncate">
                        {customerName?.trim() || 'KARAR MATAB MEMBER'}
                      </p>
                    </div>
                    <span className="font-display font-black italic text-base sm:text-xl text-white drop-shadow-xs shrink-0">
                      {theme.networkRight}
                    </span>
                  </div>
                </div>
              </div>

              {/* BACK FACE (Visible during the 3D 360° spin — exact video detail!) */}
              <div
                style={{
                  background: theme.cardBack,
                  transform: 'rotateY(180deg)',
                  backfaceVisibility: 'hidden',
                  WebkitBackfaceVisibility: 'hidden',
                  boxShadow: `0 24px 60px ${theme.glowColor}, 0 0 0 1px rgba(255,255,255,0.22) inset`,
                }}
                className="absolute inset-0 rounded-[22px] py-6 flex flex-col justify-between text-white overflow-hidden"
              >
                {/* Magnetic Black Stripe */}
                <div className="w-full h-11 bg-[#09090b] shadow-inner mt-1" />

                {/* Signature Strip + CVV box */}
                <div className="px-6 space-y-2">
                  <p className="text-[9px] uppercase tracking-widest text-white/70">
                    Authorized Signature · Security Code
                  </p>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-9 rounded bg-white/90 flex items-center px-3">
                      <span className="font-mono text-[11px] italic text-gray-500">
                        Karar Matab Encrypted
                      </span>
                    </div>
                    <div className="w-14 h-9 rounded bg-white text-gray-900 font-mono font-black text-sm flex items-center justify-center">
                      •••
                    </div>
                  </div>
                </div>

                <div className="px-6 flex items-center justify-between text-[10px] text-white/70 font-semibold">
                  <span>256-Bit SSL Protected</span>
                  <span className="uppercase tracking-wider">{theme.title}</span>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Ground Contact Shadow Ellipse (matching video floor glow!) */}
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0, scaleX: 0.6 }}
            animate={
              prefersReduced
                ? { opacity: 0.6, scaleX: 1 }
                : { opacity: [0, 0.85, 0.45, 0.8], scaleX: [0.6, 1, 0.55, 1.05] }
            }
            transition={{ duration: 2.2, ease: 'easeInOut' }}
            className="w-52 sm:w-64 h-4 rounded-full bg-black/75 blur-md mt-7"
          />

          {/* Glowing Brand Name Reveal Underneath (matching 00:08–00:10 "easypaisa"!) */}
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.45, delay: prefersReduced ? 0 : 1.75, ease: EASE_PREMIUM }}
            className="relative z-10 mt-4 text-center space-y-1"
          >
            <p
              style={{
                textShadow: `0 0 24px ${theme.glowColor}, 0 0 42px ${theme.glowColor}`,
              }}
              className="font-display font-black text-2xl sm:text-4xl tracking-tight text-white px-4 max-w-lg mx-auto leading-tight"
            >
              <span style={{ color: theme.accentText }}>{theme.title.slice(0, 1)}</span>
              {theme.title.slice(1)}
            </p>
            <p className="text-xs font-semibold text-white/80 tracking-wide">
              {theme.subtitle} · Opening Checkout…
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
