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
import { StartupHologramCurtain } from './StartupHologramCurtain';

export const EASE_PREMIUM = [0.22, 1, 0.36, 1] as const;

/* -------------------------------------------------------------------------- */
/*                     1. ELEGANT INITIAL PAGE LOAD REVEAL                    */
/* -------------------------------------------------------------------------- */
export function PageLoadCurtain() {
  return <StartupHologramCurtain />;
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
/*               3. SCROLL-TRIGGERED ZOOM-FORWARD REVEAL CONTAINERS           */
/* -------------------------------------------------------------------------- */
export const ZOOM_FORWARD_DURATION = 1.2;
export const EASE_ZOOM_OUT = [0.16, 1, 0.3, 1] as const;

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
  const prefersReduced = useReducedMotion();
  return (
    <motion.section
      id={id}
      initial={prefersReduced ? false : { opacity: 0, scale: 0.85 }}
      whileInView={{ opacity: 1, scale: 1 }}
      viewport={{ once: true, amount: 'some' }}
      transition={{
        duration: prefersReduced ? 0 : ZOOM_FORWARD_DURATION,
        delay: prefersReduced ? 0 : delay,
        ease: EASE_ZOOM_OUT,
      }}
      className={`overflow-x-clip ${className}`}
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
  const prefersReduced = useReducedMotion();
  return (
    <motion.span
      initial={prefersReduced ? 'visible' : 'hidden'}
      whileInView="visible"
      viewport={{ once: true, amount: 'some' }}
      className={`inline-block overflow-hidden align-bottom px-1 ${className}`}
    >
      <motion.span
        variants={{
          hidden: { y: '100%', opacity: 0 },
          visible: {
            y: '0%',
            opacity: 1,
            transition: {
              duration: prefersReduced ? 0 : 0.65,
              delay: prefersReduced ? 0 : delay,
              ease: EASE_ZOOM_OUT,
            },
          },
        }}
        className="block"
      >
        {children}
      </motion.span>
    </motion.span>
  );
}

/* -------------------------------------------------------------------------- */
/*                    4. STAGGERED GRIDS & PRODUCT CARDS                      */
/* -------------------------------------------------------------------------- */
export function StaggerGrid({
  children,
  className = '',
  stagger = 0.085,
}: {
  children: React.ReactNode;
  className?: string;
  stagger?: number;
}) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.div
      initial={prefersReduced ? 'show' : 'hidden'}
      whileInView="show"
      viewport={{ once: true, amount: 'some' }}
      variants={{
        hidden: {},
        show: {
          transition: {
            staggerChildren: prefersReduced ? 0 : stagger,
            delayChildren: prefersReduced ? 0 : 0.08,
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
  const prefersReduced = useReducedMotion();
  return (
    <motion.div
      variants={{
        hidden: prefersReduced ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.85 },
        show: {
          opacity: 1,
          scale: 1,
          transition: {
            duration: prefersReduced ? 0 : ZOOM_FORWARD_DURATION,
            ease: EASE_ZOOM_OUT,
          },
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
  const prefersReduced = useReducedMotion();
  return (
    <motion.img
      src={src}
      alt={alt}
      initial={prefersReduced ? false : { opacity: 0, scale: 0.85 }}
      whileInView={{ opacity: 1, scale: 1 }}
      viewport={{ once: true, amount: 'some' }}
      transition={{
        duration: prefersReduced ? 0 : ZOOM_FORWARD_DURATION,
        ease: EASE_ZOOM_OUT,
      }}
      className={className}
    />
  );
}

/* -------------------------------------------------------------------------- */
/*          5. SCROLL-TRIGGERED PRODUCT ZOOM-OUT SPOTLIGHT REVEAL             */
/* -------------------------------------------------------------------------- */
export const PRODUCT_ZOOM_OUT_DURATION = 1.0;

export function ProductZoomOutBlock({
  children,
  className = '',
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.div
      initial={prefersReduced ? false : { opacity: 0, scale: 1.15 }}
      whileInView={{ opacity: 1, scale: 1 }}
      viewport={{ once: true, amount: 'some' }}
      transition={{
        duration: prefersReduced ? 0 : PRODUCT_ZOOM_OUT_DURATION,
        delay: prefersReduced ? 0 : delay,
        ease: EASE_ZOOM_OUT,
      }}
      style={{ willChange: prefersReduced ? 'auto' : 'transform, opacity' }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

