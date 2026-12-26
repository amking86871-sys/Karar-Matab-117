import React, { useEffect, useMemo } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import type { OnlinePaymentMethodId } from './OnlinePaymentPage';
import {
  EASYPAISA_LOGO_URL,
  JAZZCASH_LOGO_URL,
  BankIBFTLogo,
  PayCardLogo,
} from './PaymentBrandLogos';
import { EASE_PREMIUM } from './MotionPrimitives';
import type { PakistanBank } from '../data/pakistanBanks';

interface PaymentCardSpinOverlayProps {
  method: OnlinePaymentMethodId | null;
  selectedBank?: PakistanBank | null;
  customerName?: string;
  accountHint?: string;
  onComplete: () => void;
}

interface LogoThemeConfig {
  label: string;
  bgRadial: string;
  badgeBg: string;
  glowColor: string;
  sparkColors: string[];
}

const LOGO_THEMES: Record<OnlinePaymentMethodId, LogoThemeConfig> = {
  easypaisa: {
    label: 'easypaisa',
    bgRadial: 'radial-gradient(circle at 50% 48%, #074429 0%, #021d11 52%, #010b06 100%)',
    badgeBg: 'linear-gradient(145deg, #ffffff 0%, #ecfdf5 100%)',
    glowColor: 'rgba(52, 211, 153, 0.72)',
    sparkColors: ['#ffffff', '#a7f3d0', '#34d399', '#d9f99d'],
  },
  jazzcash: {
    label: 'JazzCash',
    bgRadial: 'radial-gradient(circle at 50% 48%, #591117 0%, #240609 52%, #0c0203 100%)',
    badgeBg: 'linear-gradient(145deg, #ffffff 0%, #fffbeb 100%)',
    glowColor: 'rgba(250, 204, 21, 0.65)',
    sparkColors: ['#ffffff', '#fef08a', '#fca5a5', '#f59e0b'],
  },
  bank: {
    label: 'Bank IBFT',
    bgRadial: 'radial-gradient(circle at 50% 48%, #3c1752 0%, #1c0829 52%, #09020f 100%)',
    badgeBg: 'linear-gradient(145deg, #6d2878 0%, #3b0764 100%)',
    glowColor: 'rgba(192, 132, 252, 0.68)',
    sparkColors: ['#ffffff', '#e9d5ff', '#facc15', '#c084fc'],
  },
  card: {
    label: 'Card Payment',
    bgRadial: 'radial-gradient(circle at 50% 48%, #1f242c 0%, #0e1116 54%, #050608 100%)',
    badgeBg: 'linear-gradient(145deg, #1e3a8a 0%, #0f172a 100%)',
    glowColor: 'rgba(250, 204, 21, 0.5)',
    sparkColors: ['#ffffff', '#fde68a', '#e4e4e7', '#facc15'],
  },
};

export const PaymentCardSpinOverlay: React.FC<PaymentCardSpinOverlayProps> = ({
  method,
  selectedBank,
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
    const totalMs = prefersReduced ? 450 : 2400;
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

  const theme = useMemo<LogoThemeConfig | null>(() => {
    if (!method) return null;
    if (method === 'bank' && selectedBank) {
      return {
        label: selectedBank.name,
        bgRadial: `radial-gradient(circle at 50% 48%, ${selectedBank.accentFrom} 0%, #091118 58%, #030608 100%)`,
        badgeBg: `linear-gradient(145deg, ${selectedBank.accentTo} 0%, ${selectedBank.accentFrom} 100%)`,
        glowColor: selectedBank.glowRgba,
        sparkColors: ['#ffffff', '#fef08a', '#e2e8f0', selectedBank.accentTo],
      };
    }
    return LOGO_THEMES[method];
  }, [method, selectedBank]);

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
          aria-label={`Opening ${theme.label} payment page`}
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

          {/* Logo-Only Centered Stage */}
          <div className="relative z-10 flex items-center justify-center" style={{ perspective: '1000px' }}>
            <motion.div
              initial={
                prefersReduced
                  ? { opacity: 0, scale: 0.92 }
                  : { opacity: 0, scale: 0.72, rotateY: 0, y: 12 }
              }
              animate={
                prefersReduced
                  ? { opacity: 1, scale: 1 }
                  : {
                      opacity: [0, 1, 1, 1],
                      scale: [0.72, 1.04, 1.0, 1.06],
                      rotateY: [0, 360, 360, 360],
                      y: [12, -8, -2, -4],
                    }
              }
              transition={
                prefersReduced
                  ? { duration: 0.3 }
                  : {
                      duration: 1.9,
                      times: [0, 0.55, 0.8, 1],
                      ease: [0.22, 1, 0.36, 1],
                    }
              }
              style={{
                background: theme.badgeBg,
                boxShadow: `0 20px 64px ${theme.glowColor}, 0 0 0 2px rgba(255,255,255,0.4) inset`,
              }}
              className="relative w-36 h-36 sm:w-44 sm:h-44 rounded-[32px] p-5 flex items-center justify-center overflow-hidden"
            >
              {/* Soft Sheen Sweep */}
              {!prefersReduced && (
                <motion.div
                  aria-hidden="true"
                  initial={{ x: '-160%', opacity: 0 }}
                  animate={{ x: ['-160%', '220%'], opacity: [0, 0.85, 0] }}
                  transition={{ duration: 0.65, delay: 1.05, ease: 'easeInOut' }}
                  className="pointer-events-none absolute inset-y-[-25%] w-[55%] rotate-[22deg] bg-gradient-to-r from-transparent via-white/90 to-transparent blur-md"
                />
              )}

              {method === 'easypaisa' ? (
                <img
                  src={EASYPAISA_LOGO_URL}
                  alt="easypaisa"
                  className="relative z-10 w-full h-full object-contain"
                />
              ) : method === 'jazzcash' ? (
                <img
                  src={JAZZCASH_LOGO_URL}
                  alt="JazzCash"
                  className="relative z-10 w-full h-full object-contain"
                />
              ) : method === 'bank' ? (
                selectedBank ? (
                  <span className="relative z-10 font-display font-black text-3xl sm:text-4xl tracking-wider text-white drop-shadow-sm">
                    {selectedBank.shortCode}
                  </span>
                ) : (
                  <BankIBFTLogo className="relative z-10 w-24 h-24 sm:w-28 sm:h-28" />
                )
              ) : (
                <PayCardLogo className="relative z-10 w-24 h-24 sm:w-28 sm:h-28" />
              )}
            </motion.div>
          </div>

          {/* Ground Contact Shadow */}
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0, scaleX: 0.6 }}
            animate={
              prefersReduced
                ? { opacity: 0.55, scaleX: 1 }
                : { opacity: [0, 0.75, 0.5, 0.7], scaleX: [0.6, 1.05, 0.85, 1] }
            }
            transition={{ duration: 1.85, ease: 'easeInOut' }}
            className="w-28 sm:w-36 h-3.5 rounded-full bg-black/75 blur-md mt-7"
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
};
