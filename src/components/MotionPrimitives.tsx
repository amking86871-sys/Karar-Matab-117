import React, { useEffect, useRef, useState } from 'react';
import {
  motion,
  AnimatePresence,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import { Leaf } from 'lucide-react';

export const EASE_PREMIUM = [0.22, 1, 0.36, 1] as const;

/* -------------------------------------------------------------------------- */
/*                     1. ELEGANT INITIAL PAGE LOAD REVEAL                    */
/* -------------------------------------------------------------------------- */
const STARTUP_CONFETTI = [
  { id: 'c1', angle: -90, dist: 56, type: 'circle', color: '#16a34a', size: 7, rot: 0 },
  { id: 'c2', angle: -56, dist: 62, type: 'plus', color: '#074d1b', size: 8, rot: 15 },
  { id: 'c3', angle: -22, dist: 54, type: 'triangle', color: '#22c55e', size: 8, rot: 40 },
  { id: 'c4', angle: 16, dist: 60, type: 'square', color: '#15803d', size: 6.5, rot: 25 },
  { id: 'c5', angle: 50, dist: 58, type: 'cross', color: '#111827', size: 7, rot: 10 },
  { id: 'c6', angle: 86, dist: 54, type: 'circle', color: '#16a34a', size: 6.5, rot: 0 },
  { id: 'c7', angle: 122, dist: 62, type: 'triangle', color: '#074d1b', size: 8, rot: -35 },
  { id: 'c8', angle: 156, dist: 56, type: 'plus', color: '#22c55e', size: 7.5, rot: 20 },
  { id: 'c9', angle: 192, dist: 60, type: 'square', color: '#111827', size: 6, rot: 45 },
  { id: 'c10', angle: 226, dist: 54, type: 'cross', color: '#16a34a', size: 7.5, rot: 0 },
  { id: 'c11', angle: 256, dist: 60, type: 'circle', color: '#15803d', size: 5.5, rot: 0 },
  { id: 'c12', angle: 312, dist: 52, type: 'triangle', color: '#074d1b', size: 7, rot: 18 },
] as const;

export function PageLoadCurtain() {
  const prefersReduced = useReducedMotion();
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = window.setTimeout(() => setVisible(false), prefersReduced ? 650 : 2950);
    return () => window.clearTimeout(timer);
  }, [prefersReduced]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="karar-loader"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: prefersReduced ? 1 : 1.02 }}
          transition={{ duration: 0.42, ease: EASE_PREMIUM }}
          aria-hidden="true"
          className="fixed inset-0 z-[100] pointer-events-none flex flex-col items-center justify-center bg-white overflow-hidden"
        >
          {/* Central Motion Stage */}
          <div className="relative w-[260px] h-[260px] flex items-center justify-center">
            {!prefersReduced && (
              <>
                {/* 1. Initial Center Black Dot: Bounce Up & Squash Land */}
                <motion.div
                  initial={{ scaleX: 0, scaleY: 0, y: 0, opacity: 1 }}
                  animate={{
                    scaleX: [0, 1.05, 0.88, 1.24, 1, 1.12, 0],
                    scaleY: [0, 1.05, 1.16, 0.78, 1, 0.92, 0],
                    y: [0, 0, -88, 2, 0, 0, 0],
                    opacity: [1, 1, 1, 1, 1, 1, 0],
                  }}
                  transition={{
                    duration: 0.96,
                    times: [0, 0.14, 0.42, 0.68, 0.8, 0.92, 1],
                    ease: 'easeInOut',
                  }}
                  className="absolute w-4 h-4 rounded-full bg-[#141716]"
                />

                {/* 2. Tiny Center White Spark Before Split */}
                <motion.div
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{
                    scale: [0, 0, 1.35, 0],
                    opacity: [0, 0, 1, 0],
                  }}
                  transition={{
                    duration: 1.02,
                    times: [0, 0.82, 0.92, 1],
                    ease: 'easeOut',
                  }}
                  className="absolute w-2.5 h-2.5 rounded-full bg-white ring-2 ring-[#141716]"
                />

                {/* 3A. Left Split Dot -> Circular Arc to Top-Center */}
                <motion.div
                  initial={{ x: 0, y: 0, scale: 0, opacity: 0 }}
                  animate={{
                    opacity: [0, 1, 1, 1, 1, 1, 0],
                    scale: [0, 0.95, 1, 0.95, 0.9, 0.85, 0],
                    x: [0, -76, -70, -54, -29, 0, 0],
                    y: [0, 0, -29, -54, -70, -76, -76],
                  }}
                  transition={{
                    delay: 0.94,
                    duration: 0.7,
                    times: [0, 0.28, 0.46, 0.64, 0.82, 0.97, 1],
                    ease: 'easeInOut',
                  }}
                  className="absolute w-3 h-3 rounded-full bg-[#141716]"
                />

                {/* 3B. Right Split Dot -> Circular Arc to Top-Center */}
                <motion.div
                  initial={{ x: 0, y: 0, scale: 0, opacity: 0 }}
                  animate={{
                    opacity: [0, 1, 1, 1, 1, 1, 0],
                    scale: [0, 0.95, 1, 0.95, 0.9, 0.85, 0],
                    x: [0, 76, 70, 54, 29, 0, 0],
                    y: [0, 0, -29, -54, -70, -76, -76],
                  }}
                  transition={{
                    delay: 0.94,
                    duration: 0.7,
                    times: [0, 0.28, 0.46, 0.64, 0.82, 0.97, 1],
                    ease: 'easeInOut',
                  }}
                  className="absolute w-3 h-3 rounded-full bg-[#141716]"
                />

                {/* 4. Geometric Confetti Burst When Logo Drops */}
                {STARTUP_CONFETTI.map((item) => {
                  const rad = (item.angle * Math.PI) / 180;
                  const tx = Math.cos(rad) * item.dist;
                  const ty = Math.sin(rad) * item.dist;
                  return (
                    <motion.div
                      key={item.id}
                      initial={{ x: tx * 0.25, y: ty * 0.25, scale: 0, opacity: 0, rotate: 0 }}
                      animate={{
                        x: [tx * 0.25, tx, tx * 1.18],
                        y: [ty * 0.25, ty, ty * 1.18],
                        scale: [0, 1.15, 0.4],
                        opacity: [0, 1, 0],
                        rotate: [0, item.rot, item.rot * 2],
                      }}
                      transition={{
                        delay: 1.62,
                        duration: 0.58,
                        times: [0, 0.45, 1],
                        ease: EASE_PREMIUM,
                      }}
                      className="absolute flex items-center justify-center"
                    >
                      {item.type === 'circle' && (
                        <span
                          className="block rounded-full border-[1.75px]"
                          style={{
                            width: item.size,
                            height: item.size,
                            borderColor: item.color,
                          }}
                        />
                      )}
                      {item.type === 'square' && (
                        <span
                          className="block rounded-[1px] border-[1.75px]"
                          style={{
                            width: item.size,
                            height: item.size,
                            borderColor: item.color,
                          }}
                        />
                      )}
                      {item.type === 'triangle' && (
                        <svg width={item.size + 2} height={item.size + 2} viewBox="0 0 10 10">
                          <polygon
                            points="5,1.5 9,8.5 1,8.5"
                            fill="none"
                            stroke={item.color}
                            strokeWidth="1.6"
                            strokeLinejoin="round"
                          />
                        </svg>
                      )}
                      {item.type === 'plus' && (
                        <svg width={item.size + 2} height={item.size + 2} viewBox="0 0 10 10">
                          <path
                            d="M5 1.5 V8.5 M1.5 5 H8.5"
                            stroke={item.color}
                            strokeWidth="1.7"
                            strokeLinecap="round"
                          />
                        </svg>
                      )}
                      {item.type === 'cross' && (
                        <svg width={item.size + 2} height={item.size + 2} viewBox="0 0 10 10">
                          <path
                            d="M2 2 L8 8 M8 2 L2 8"
                            stroke={item.color}
                            strokeWidth="1.7"
                            strokeLinecap="round"
                          />
                        </svg>
                      )}
                    </motion.div>
                  );
                })}
              </>
            )}

            {/* 5. Karar Matab Website Logo Drop & Bounce Settle (Replaces YouTube Icon) */}
            <motion.div
              initial={
                prefersReduced
                  ? { opacity: 1, y: 0, scaleX: 1, scaleY: 1 }
                  : { opacity: 0, y: -88, scaleX: 0.72, scaleY: 0.72 }
              }
              animate={
                prefersReduced
                  ? { opacity: 1, y: 0, scaleX: 1, scaleY: 1 }
                  : {
                      opacity: [0, 1, 1, 1, 1],
                      y: [-88, -22, 10, -4, 0],
                      scaleX: [0.72, 0.94, 1.12, 0.96, 1],
                      scaleY: [0.72, 1.08, 0.88, 1.04, 1],
                    }
              }
              transition={
                prefersReduced
                  ? { duration: 0.25 }
                  : {
                      delay: 1.6,
                      duration: 0.68,
                      times: [0, 0.28, 0.58, 0.8, 1],
                      ease: EASE_PREMIUM,
                    }
              }
              className="relative z-10 flex flex-col items-center justify-center"
            >
              <div className="w-[88px] h-[88px] rounded-[24px] bg-white border border-emerald-100 shadow-[0_14px_34px_rgba(7,77,27,0.14)] flex items-center justify-center p-3">
                <img
                  src="/images/logo-leaf.png"
                  alt="Karar Matab Logo"
                  className="w-full h-full object-contain"
                />
              </div>

              <motion.div
                initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  delay: prefersReduced ? 0 : 2.08,
                  duration: 0.34,
                  ease: EASE_PREMIUM,
                }}
                className="mt-3 text-center"
              >
                <p className="font-display font-extrabold text-[20px] tracking-tight text-[#074d1b] leading-none">
                  Karar Matab
                </p>
                <p className="text-[9px] font-bold tracking-[0.22em] uppercase text-emerald-700/75 mt-1">
                  PURE UNANI HERBAL CARE
                </p>
              </motion.div>
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* -------------------------------------------------------------------------- */
/*                  1B. SLOW SCROLL-DRIVEN GLOWING PROGRESS LINE              */
/* -------------------------------------------------------------------------- */
const GLOBAL_SWEEP_EVENT = 'karar:global-sweep-line';
let lastActionDispatchAt = 0;

export function triggerGlobalSweepLine(_source: 'action' | 'scroll' = 'action') {
  if (typeof window === 'undefined') return;
  const now = Date.now();
  if (now - lastActionDispatchAt < 160) return;
  lastActionDispatchAt = now;
  window.dispatchEvent(new CustomEvent(GLOBAL_SWEEP_EVENT));
}

export function GlobalSweepLine({ triggerKey }: { triggerKey?: string }) {
  const prefersReduced = useReducedMotion();
  const { scrollYProgress } = useScroll();

  // Smooth, slow, damped spring so the line glides softly along with page scroll
  const scaleX = useSpring(scrollYProgress, {
    stiffness: prefersReduced ? 200 : 42,
    damping: prefersReduced ? 28 : 22,
    mass: prefersReduced ? 0.4 : 0.85,
    restDelta: 0.0005,
  });

  const tipX = useTransform(scaleX, (v) => `${Math.min(100, Math.max(0, v * 100))}%`);
  const tipOpacity = useTransform(scaleX, [0, 0.012, 1], [0, 1, 1]);

  const [actionPulse, setActionPulse] = useState(false);
  const [pulseId, setPulseId] = useState(0);
  const hideTimerRef = useRef<number | null>(null);
  const prevTriggerKeyRef = useRef<string | undefined>(triggerKey);

  const fireActionPulse = () => {
    setPulseId((id) => id + 1);
    setActionPulse(true);
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
    }
    hideTimerRef.current = window.setTimeout(
      () => setActionPulse(false),
      prefersReduced ? 300 : 920
    );
  };

  useEffect(() => {
    const onSweepEvent = () => fireActionPulse();
    window.addEventListener(GLOBAL_SWEEP_EVENT, onSweepEvent);

    const onGlobalInteraction = (e: Event) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      const interactive = target.closest(
        'button, a, [role="button"], select, summary, input[type="submit"], input[type="checkbox"], .cursor-pointer'
      );
      if (interactive) {
        triggerGlobalSweepLine('action');
      }
    };

    const onGlobalSubmit = () => {
      triggerGlobalSweepLine('action');
    };

    document.addEventListener('click', onGlobalInteraction, { capture: true, passive: true });
    document.addEventListener('submit', onGlobalSubmit, { capture: true, passive: true });

    return () => {
      window.removeEventListener(GLOBAL_SWEEP_EVENT, onSweepEvent);
      document.removeEventListener('click', onGlobalInteraction, { capture: true });
      document.removeEventListener('submit', onGlobalSubmit, { capture: true });
      if (hideTimerRef.current !== null) {
        window.clearTimeout(hideTimerRef.current);
      }
    };
  }, [prefersReduced]);

  useEffect(() => {
    if (prevTriggerKeyRef.current !== triggerKey) {
      prevTriggerKeyRef.current = triggerKey;
      triggerGlobalSweepLine('action');
    }
  }, [triggerKey]);

  return (
    <div
      aria-hidden="true"
      className="fixed top-0 left-0 right-0 h-[3.5px] z-[200] pointer-events-none overflow-visible"
    >
      {/* Subtle track groove */}
      <div className="absolute inset-0 bg-emerald-950/10 dark:bg-white/5 backdrop-blur-[1px]" />

      {/* Smooth scroll-driven line that runs slowly and tracks scroll position */}
      <motion.div
        style={{
          scaleX,
          transformOrigin: 'left center',
          background:
            'linear-gradient(90deg, #d946ef 0%, #ec4899 26%, #16a34a 64%, #22c55e 84%, #a3e635 100%)',
          boxShadow:
            '0 0 12px rgba(163, 230, 53, 0.75), 0 0 8px rgba(217, 70, 239, 0.5)',
        }}
        className="h-full w-full relative"
      >
        {/* Soft Action Shimmer Wave */}
        {actionPulse && !prefersReduced && (
          <motion.div
            key={pulseId}
            initial={{ x: '-100%', opacity: 0.85 }}
            animate={{ x: '100%', opacity: 0 }}
            transition={{ duration: 0.9, ease: 'easeOut' }}
            className="absolute inset-0 bg-gradient-to-r from-transparent via-white/80 to-transparent pointer-events-none"
          />
        )}
      </motion.div>

      {/* Glowing Star/Orb Tip at the leading edge of the scroll progress */}
      {!prefersReduced && (
        <motion.div
          style={{
            left: tipX,
            opacity: tipOpacity,
          }}
          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-4 h-4 rounded-full pointer-events-none flex items-center justify-center"
        >
          {/* Subtle pulse aura */}
          <span
            className="absolute w-4 h-4 rounded-full animate-ping opacity-30"
            style={{
              background: 'radial-gradient(circle, #a3e635 0%, transparent 70%)',
            }}
          />
          {/* Core bright light */}
          <span
            className="w-2.5 h-2.5 rounded-full bg-white shadow-[0_0_10px_#a3e635,0_0_6px_#facc15]"
          />
        </motion.div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                    2. AMBIENT ANIMATED BOTANICAL BACKDROP                  */
/* -------------------------------------------------------------------------- */
export function AmbientBotanicalBackdrop({ variant = 'hero' }: { variant?: 'hero' | 'soft' }) {
  if (variant === 'soft') {
    return (
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <motion.div
          animate={{ x: [0, 14, 0], y: [0, -10, 0], opacity: [0.22, 0.34, 0.22] }}
          transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -top-12 -right-10 w-56 h-56 rounded-full"
          style={{
            background: 'radial-gradient(circle, rgba(7, 77, 27, 0.14), transparent 70%)',
          }}
        />
        <motion.div
          animate={{ x: [0, -12, 0], y: [0, 10, 0], opacity: [0.18, 0.3, 0.18] }}
          transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -bottom-12 -left-10 w-48 h-48 rounded-full"
          style={{
            background: 'radial-gradient(circle, rgba(220, 181, 85, 0.22), transparent 70%)',
          }}
        />
      </div>
    );
  }

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <motion.div
        animate={{ x: [0, 18, 0], y: [0, -14, 0], scale: [1, 1.06, 1] }}
        transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -top-10 left-8 w-64 h-64 rounded-full"
        style={{
          background: 'radial-gradient(circle, rgba(163, 230, 53, 0.2), transparent 68%)',
        }}
      />
      <motion.div
        animate={{ x: [0, -16, 0], y: [0, 12, 0], scale: [1, 1.08, 1] }}
        transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -bottom-12 left-1/3 w-72 h-72 rounded-full"
        style={{
          background: 'radial-gradient(circle, rgba(250, 204, 21, 0.14), transparent 68%)',
        }}
      />
      <motion.div
        animate={{ y: [0, -8, 0], rotate: [-4, 4, -4], opacity: [0.12, 0.22, 0.12] }}
        transition={{ duration: 7.5, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute top-5 left-4 text-[#a3e635]"
      >
        <Leaf className="w-10 h-10" />
      </motion.div>
      <motion.div
        animate={{ y: [0, 8, 0], rotate: [8, -2, 8], opacity: [0.1, 0.18, 0.1] }}
        transition={{ duration: 8.5, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute bottom-4 left-[42%] text-[#dcb555] hidden sm:block"
      >
        <Leaf className="w-8 h-8" />
      </motion.div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*               3. SCROLL-TRIGGERED FADE & SLIDE-UP CONTAINERS               */
/* -------------------------------------------------------------------------- */
export function ScrollRevealSection({
  children,
  className = '',
  delay = 0,
  id,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  id?: string;
}) {
  return (
    <motion.section
      id={id}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.52, delay, ease: EASE_PREMIUM }}
      className={className}
    >
      {children}
    </motion.section>
  );
}

export function MaskedTextReveal({
  children,
  className = '',
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  return (
    <span className={`block overflow-hidden ${className}`}>
      <motion.span
        initial={{ y: '105%', opacity: 0 }}
        whileInView={{ y: '0%', opacity: 1 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.56, delay, ease: EASE_PREMIUM }}
        className="block"
      >
        {children}
      </motion.span>
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/*                    4. STAGGERED GRIDS & PRODUCT CARDS                      */
/* -------------------------------------------------------------------------- */
export function StaggerGrid({
  children,
  className = '',
  stagger = 0.055,
}: {
  children: React.ReactNode;
  className?: string;
  stagger?: number;
}) {
  return (
    <motion.div
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount: 0.08 }}
      variants={{
        hidden: {},
        show: {
          transition: {
            staggerChildren: stagger,
            delayChildren: 0.04,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 18, scale: 0.98 },
        show: {
          opacity: 1,
          y: 0,
          scale: 1,
          transition: { duration: 0.45, ease: EASE_PREMIUM },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function AnimatedImageReveal({
  src,
  alt,
  className = '',
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  return (
    <motion.img
      src={src}
      alt={alt}
      initial={{ opacity: 0, scale: 0.92 }}
      whileInView={{ opacity: 1, scale: 1 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.45, ease: EASE_PREMIUM }}
      className={className}
    />
  );
}
