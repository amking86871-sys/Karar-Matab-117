import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { Check, CheckCircle2, Gift, History, Loader2, ShieldCheck, Sparkles, X } from 'lucide-react';
import type { StoreLanguage } from '../i18n/translations';
import { EASE_PREMIUM } from './MotionPrimitives';

export interface CoinTransaction {
  id: string;
  amount: number;
  reason: string;
  streakDay: number;
  createdAt: string;
}

export interface CoinWalletState {
  walletKey: string;
  ownerName: string;
  coins: number;
  streakDay: number;
  lastClaimedDate: string;
  claimedToday: boolean;
  nextStreakDay: number;
  nextRewardAmount: number;
  updatedAt?: string;
  transactions: CoinTransaction[];
}

export function getLocalDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function playCoinCollectChime(): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    const now = ctx.currentTime;
    const notes = [880, 1174.66, 1567.98];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.065);
      gain.gain.setValueAtTime(0.001, now + idx * 0.065);
      gain.gain.exponentialRampToValueAtTime(0.11, now + idx * 0.065 + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.065 + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.065);
      osc.stop(now + idx * 0.065 + 0.3);
    });
    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 650);
  } catch {
    // ignore browser audio restrictions
  }
}

export function GoldCoinEmblem({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 36" fill="none" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id="kararCoinOuter" x1="4" y1="3" x2="32" y2="33" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="48%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
        <linearGradient id="kararCoinInner" x1="8" y1="7" x2="28" y2="29" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fde047" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
      </defs>
      <circle cx="18" cy="18" r="16.5" fill="url(#kararCoinOuter)" stroke="#fef9c3" strokeWidth="1.4" />
      <circle cx="18" cy="18" r="12.2" fill="url(#kararCoinInner)" stroke="#fef08a" strokeWidth="1" />
      <path
        d="M18 9.8l2.15 4.65 5.1.62-3.75 3.49.98 5.04L18 21.15l-4.48 2.45.98-5.04-3.75-3.49 5.1-.62L18 9.8z"
        fill="#fffbeb"
        stroke="#92400e"
        strokeWidth="0.7"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/*                     CONFETTI CELEBRATION BURST OVERLAY                     */
/* -------------------------------------------------------------------------- */
interface ConfettiPiece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  rot: number;
  vRot: number;
  color: string;
}

export function ConfettiBurstOverlay({ triggerKey }: { triggerKey: number }) {
  const prefersReduced = useReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [active, setActive] = useState(false);

  useEffect(() => {
    if (triggerKey <= 0 || prefersReduced) return;
    setActive(true);
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const colors = ['#074d1b', '#16a34a', '#facc15', '#dcb555', '#22c55e', '#054223', '#fef08a'];
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const pieces: ConfettiPiece[] = Array.from({ length: 110 }, (_, idx) => {
      const fromLeft = idx % 2 === 0;
      const startX = fromLeft ? w * (0.18 + Math.random() * 0.28) : w * (0.54 + Math.random() * 0.28);
      return {
        x: startX,
        y: h * (0.1 + Math.random() * 0.14),
        vx: (Math.random() - 0.5) * 9.5 + (fromLeft ? 1.2 : -1.2),
        vy: -4.5 - Math.random() * 6.5,
        w: 6 + Math.random() * 6,
        h: 4 + Math.random() * 5,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.24,
        color: colors[idx % colors.length],
      };
    });

    let rafId = 0;
    const start = performance.now();
    const duration = 2700;

    const render = (now: number) => {
      const elapsed = now - start;
      ctx.clearRect(0, 0, w, h);

      const fade = elapsed > duration - 550 ? Math.max(0, (duration - elapsed) / 550) : 1;
      for (const p of pieces) {
        p.vy += 0.22;
        p.vx *= 0.992;
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vRot;

        ctx.save();
        ctx.globalAlpha = fade;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }

      if (elapsed < duration) {
        rafId = window.requestAnimationFrame(render);
      } else {
        setActive(false);
      }
    };

    rafId = window.requestAnimationFrame(render);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [triggerKey, prefersReduced]);

  if (triggerKey <= 0 || prefersReduced) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`fixed inset-0 z-[130] w-full h-full pointer-events-none transition-opacity duration-300 ${
        active ? 'opacity-100' : 'opacity-0'
      }`}
    />
  );
}

/* -------------------------------------------------------------------------- */
/*                          DAILY REWARD COINS MODAL                          */
/* -------------------------------------------------------------------------- */
interface DailyRewardCoinsModalProps {
  isOpen: boolean;
  wallet: CoinWalletState;
  ownerCoins: number;
  language: StoreLanguage;
  onClaimReward: () => Promise<{ awardedCoins: number; streakDay: number }>;
  onCelebrateComplete: (awardedCoins: number) => void;
  onClose: () => void;
}

export function DailyRewardCoinsModal({
  isOpen,
  wallet,
  ownerCoins,
  language,
  onClaimReward,
  onCelebrateComplete,
  onClose,
}: DailyRewardCoinsModalProps) {
  const [step, setStep] = useState<'ready' | 'claiming' | 'success' | 'vault'>('ready');
  const [earnedThisClaim, setEarnedThisClaim] = useState<number>(wallet.nextRewardAmount || 10);
  const [claimedStreakDay, setClaimedStreakDay] = useState<number>(wallet.nextStreakDay || 1);
  const pendingCelebrateRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    pendingCelebrateRef.current = null;
    if (wallet.claimedToday) {
      setStep('vault');
    } else {
      setStep('ready');
    }
  }, [isOpen, wallet.claimedToday]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleDismiss();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const handleDismiss = () => {
    const awarded = pendingCelebrateRef.current;
    pendingCelebrateRef.current = null;
    onClose();
    if (awarded && awarded > 0) {
      onCelebrateComplete(awarded);
    }
  };

  const handleClaimClick = async () => {
    if (step !== 'ready') return;
    setStep('claiming');
    try {
      const [res] = await Promise.all([
        onClaimReward(),
        new Promise((resolve) => window.setTimeout(resolve, 560)),
      ]);
      setEarnedThisClaim(res.awardedCoins);
      setClaimedStreakDay(res.streakDay);
      pendingCelebrateRef.current = res.awardedCoins;
      playCoinCollectChime();
      setStep('success');
    } catch {
      setStep('ready');
    }
  };

  const currentDisplayDay =
    step === 'success'
      ? claimedStreakDay
      : wallet.claimedToday
      ? Math.max(1, wallet.streakDay)
      : Math.max(1, wallet.nextStreakDay);

  const rewardPreview = wallet.nextRewardAmount || 10;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="daily-reward-coins-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22, ease: EASE_PREMIUM }}
          onClick={handleDismiss}
          role="dialog"
          aria-modal="true"
          aria-label="Daily Reward Karar Coins"
          className="fixed inset-0 z-[120] bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
        >
          <motion.div
            key="daily-reward-coins-card"
            initial={{ opacity: 0, scale: 0.92, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 10 }}
            transition={{ duration: 0.28, ease: EASE_PREMIUM }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[420px] max-h-[94vh] max-h-[94dvh] overflow-y-auto overscroll-contain bg-white dark:bg-[#0e1b14] rounded-3xl shadow-[0_24px_70px_rgba(15,23,42,0.4)] border border-gray-100 dark:border-emerald-800/80 pt-10 pb-6 px-5 sm:px-7 text-center"
          >
            {/* Top-right Close Button */}
            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Close Daily Reward"
              className="absolute top-3.5 right-3.5 min-w-[44px] min-h-[44px] rounded-full text-gray-400 hover:text-gray-700 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-emerald-900/50 flex items-center justify-center cursor-pointer transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            {/* STEP 2: +10 KARAR COINS EARNED! (Exact Video Confirmation Screen) */}
            {step === 'success' ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.26, ease: EASE_PREMIUM }}
                className="py-3 space-y-4"
              >
                <motion.div
                  initial={{ scale: 0.5, rotate: -12 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 18 }}
                  className="w-16 h-16 mx-auto rounded-full bg-emerald-100 dark:bg-emerald-900/60 border border-emerald-200 dark:border-emerald-700 flex items-center justify-center shadow-sm"
                >
                  <CheckCircle2 className="w-9 h-9 text-[#16a34a] dark:text-[#4ade80]" />
                </motion.div>

                <div className="space-y-1">
                  <motion.p
                    initial={{ scale: 0.8, y: 6 }}
                    animate={{ scale: 1, y: 0 }}
                    className="font-display font-black text-4xl sm:text-[42px] text-gray-900 dark:text-white tracking-tight tabular-nums"
                  >
                    +{earnedThisClaim}
                  </motion.p>
                  <p className="text-sm font-extrabold uppercase tracking-[0.08em] text-[#16a34a] dark:text-[#4ade80]">
                    KARAR COINS EARNED!
                  </p>
                </div>

                <p className="text-xs sm:text-[13px] text-gray-500 dark:text-emerald-200/80 leading-relaxed max-w-[310px] mx-auto">
                  {language === 'ur'
                    ? 'Shabash! Aap ke aur Owner Coin Vault ke balance mein coins jama ho gaye hain. Kal phir mazeed inaam ke liye aayein!'
                    : 'Great job! Your balance has been updated. See you tomorrow for more rewards!'}
                </p>

                <div className="rounded-2xl bg-[#f4fbf4] dark:bg-emerald-950/60 border border-emerald-200/80 dark:border-emerald-800 px-4 py-3 flex items-center justify-between text-left">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <GoldCoinEmblem className="w-8 h-8 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold text-gray-500 dark:text-emerald-300/75 uppercase tracking-wide">
                        Accumulated Balance
                      </p>
                      <p className="text-sm font-extrabold text-[#054223] dark:text-white truncate tabular-nums">
                        {wallet.coins.toLocaleString()} Karar Coins
                      </p>
                    </div>
                  </div>
                  <span className="text-[11px] font-extrabold px-2.5 py-1 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 shrink-0">
                    Day {claimedStreakDay}/7
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleDismiss}
                  className="w-full min-h-[46px] py-3 px-5 rounded-xl bg-gradient-to-r from-[#054223] via-[#074d1b] to-[#16a34a] hover:brightness-110 text-white font-extrabold text-sm shadow-lg shadow-emerald-900/25 flex items-center justify-center gap-2 cursor-pointer transition-all"
                >
                  <Sparkles className="w-4 h-4 text-[#facc15]" />
                  <span>{language === 'ur' ? 'Collect Karein & Jashn Manayein' : 'Collect & Celebrate'}</span>
                </button>
              </motion.div>
            ) : (
              /* STEP 1 (READY / CLAIMING) OR STEP 3 (ALREADY CLAIMED VAULT) */
              <div className="space-y-5">
                {/* Floating Top Gift / Coin Emblem */}
                <div className="flex justify-center">
                  <motion.div
                    animate={{ y: [0, -4, 0] }}
                    transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
                    className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#16a34a] via-[#074d1b] to-[#054223] text-[#facc15] flex items-center justify-center shadow-[0_12px_28px_rgba(7,77,27,0.34)] ring-4 ring-emerald-100 dark:ring-emerald-900/70"
                  >
                    <Gift className="w-8 h-8" />
                  </motion.div>
                </div>

                <div className="space-y-1.5">
                  <h2 className="font-display font-extrabold text-2xl text-gray-900 dark:text-white tracking-tight">
                    {step === 'vault'
                      ? language === 'ur'
                        ? 'Karar Coins Vault'
                        : 'Karar Coins Vault'
                      : 'Daily Reward!'}
                  </h2>
                  <p className="text-xs sm:text-[13px] text-gray-500 dark:text-emerald-200/80 leading-relaxed max-w-[310px] mx-auto">
                    {step === 'vault' ? (
                      <>
                        {language === 'ur'
                          ? 'Aaj ke coins jama ho chuke hain! Rozana check-in karke Owner & Account balance barhayein.'
                          : 'Today’s reward is safely collected in your wallet. Return tomorrow to grow your streak!'}
                      </>
                    ) : (
                      <>
                        Welcome back! Claim your daily{' '}
                        <span className="font-extrabold text-[#074d1b] dark:text-[#facc15]">KararCoins</span>{' '}
                        and keep your streak alive.
                      </>
                    )}
                  </p>
                </div>

                {/* Live Accumulated Coin Balance Box */}
                <div className="rounded-2xl bg-gradient-to-r from-[#fefce8] via-[#fffbeb] to-[#f4fbf4] dark:from-emerald-950/80 dark:to-amber-950/40 border border-amber-300/70 dark:border-amber-700/60 px-4 py-3 flex items-center justify-between gap-3 text-left">
                  <div className="flex items-center gap-3 min-w-0">
                    <GoldCoinEmblem className="w-10 h-10 shrink-0 drop-shadow-xs" />
                    <div className="min-w-0">
                      <p className="text-[10.5px] font-extrabold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                        {wallet.walletKey === 'owner' ? 'Main Owner Coin Balance' : `${wallet.ownerName} Coins`}
                      </p>
                      <p className="font-display font-black text-xl text-gray-900 dark:text-white tabular-nums">
                        {wallet.coins.toLocaleString()}{' '}
                        <span className="text-xs font-bold text-amber-700 dark:text-amber-300">Coins</span>
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#074d1b] dark:text-emerald-300">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      Owner Vault
                    </span>
                    <p className="text-[11px] font-extrabold text-[#054223] dark:text-[#facc15] tabular-nums">
                      {ownerCoins.toLocaleString()} total
                    </p>
                  </div>
                </div>

                {/* 7-Day Streak Progress Tracker (Matching Website Emerald & Gold Theme) */}
                <div className="rounded-2xl bg-[#f5faf5] dark:bg-[#13241b] border border-emerald-200/75 dark:border-emerald-800/80 p-3.5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#054223]/75 dark:text-emerald-300/80">
                      CURRENT STREAK
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/70 text-[#074d1b] dark:text-[#facc15] text-[11px] font-extrabold tracking-wide">
                      DAY {currentDisplayDay}
                    </span>
                  </div>

                  <div className="grid grid-cols-7 gap-1.5">
                    {[1, 2, 3, 4, 5, 6, 7].map((dayNum) => {
                      const isCompleted = wallet.claimedToday
                        ? dayNum <= wallet.streakDay
                        : dayNum < currentDisplayDay;
                      const isCurrent = !wallet.claimedToday && dayNum === currentDisplayDay;
                      return (
                        <div
                          key={dayNum}
                          className={`aspect-square rounded-full flex items-center justify-center text-xs font-extrabold transition-all ${
                            isCompleted
                              ? 'bg-[#074d1b] text-[#facc15] shadow-sm'
                              : isCurrent
                              ? 'bg-white dark:bg-[#0e1b14] text-[#074d1b] dark:text-[#facc15] border-2 border-[#16a34a] dark:border-[#facc15] shadow-[0_0_12px_rgba(22,163,74,0.28)]'
                              : 'bg-white dark:bg-emerald-950/60 border border-emerald-100 dark:border-emerald-900/50 text-gray-400 dark:text-emerald-600'
                          }`}
                        >
                          {isCompleted ? <Check className="w-4 h-4 stroke-[3]" /> : dayNum}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Action Button or Recent Transactions */}
                {step === 'vault' ? (
                  <div className="space-y-3 text-left">
                    {wallet.transactions.length > 0 && (
                      <div className="rounded-2xl border border-gray-100 dark:border-emerald-900 bg-gray-50/70 dark:bg-[#13241b]/70 p-3 space-y-2 max-h-[145px] overflow-y-auto">
                        <p className="text-[10.5px] font-extrabold uppercase tracking-wider text-gray-500 dark:text-emerald-300/75 flex items-center gap-1.5">
                          <History className="w-3.5 h-3.5" />
                          <span>Recent Coin Earnings</span>
                        </p>
                        {wallet.transactions.slice(0, 5).map((tx) => (
                          <div
                            key={tx.id}
                            className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-emerald-900/50 last:border-b-0"
                          >
                            <span className="font-semibold text-gray-700 dark:text-gray-200 truncate pr-2">
                              {tx.reason}
                            </span>
                            <span className="font-extrabold text-[#16a34a] dark:text-[#4ade80] shrink-0 tabular-nums">
                              +{tx.amount}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={handleDismiss}
                      className="w-full min-h-[46px] py-3 px-5 rounded-xl bg-[#074d1b] hover:bg-[#053b14] text-white font-extrabold text-sm cursor-pointer transition-colors"
                    >
                      Continue Shopping
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={step === 'claiming'}
                    onClick={handleClaimClick}
                    className="w-full min-h-[50px] py-3.5 px-5 rounded-xl bg-gradient-to-r from-[#054223] via-[#074d1b] to-[#16a34a] hover:brightness-110 active:scale-[0.98] disabled:opacity-90 text-white font-extrabold text-sm shadow-[0_12px_28px_rgba(7,77,27,0.34)] flex items-center justify-center gap-2.5 cursor-pointer transition-all"
                  >
                    {step === 'claiming' ? (
                      <Loader2 className="w-5 h-5 animate-spin text-white" />
                    ) : (
                      <>
                        <GoldCoinEmblem className="w-5 h-5 shrink-0" />
                        <span>
                          {language === 'ur'
                            ? `Claim My Reward (+${rewardPreview} Coins)`
                            : `Claim My Reward`}
                        </span>
                      </>
                    )}
                  </button>
                )}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
