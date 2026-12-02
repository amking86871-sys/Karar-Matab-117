import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { Sparkles, X } from 'lucide-react';

export interface FlightSourceRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface FlightRequest {
  id: string;
  image: string;
  name: string;
  target: 'cart' | 'fav';
  sourceRect: FlightSourceRect;
}

export interface ToastNoticeState {
  id: string;
  title: string;
  subtitle?: string;
  image?: string;
  actionLabel?: string;
  onAction?: () => void;
}

const FLIGHT_SEC = 0.85;
const ARC_RATIO = 0.32;
const EASE_IN_OUT_QUAD = (t: number) =>
  t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

/* -------------------------------------------------------------------------- */
/*                       1. PARABOLIC FLYING PRODUCT LAYER                    */
/* -------------------------------------------------------------------------- */
function SingleFlight({
  flight,
  targetEl,
  onDone,
}: {
  flight: FlightRequest;
  targetEl: HTMLElement | null;
  onDone: (id: string) => void;
}) {
  const prefersReduced = useReducedMotion();
  const flyerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (prefersReduced || !targetEl) {
      onDone(flight.id);
      return;
    }

    const src = flight.sourceRect;
    const dst = targetEl.getBoundingClientRect();
    if (!dst.width || !dst.height) {
      onDone(flight.id);
      return;
    }

    const dx = dst.left + dst.width / 2 - (src.left + src.width / 2);
    const dy = dst.top + dst.height / 2 - (src.top + src.height / 2);
    const lift = ARC_RATIO * Math.hypot(dx, dy);
    const endScale = Math.max(dst.width * 1.15, 22) / Math.max(40, src.width);
    const startRadius = 12;
    const roundRadius = Math.min(src.width, src.height) / 2;

    const el = flyerRef.current;
    if (!el) return;

    let rafId = 0;
    const pickupMs = 130;
    const flightMs = FLIGHT_SEC * 1000;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      if (elapsed < pickupMs) {
        // Gentle card lift off the page
        const p = elapsed / pickupMs;
        const sc = 1 + 0.05 * p;
        el.style.transform = `translate3d(0px, 0px, 0) scale(${sc.toFixed(4)}) rotate(0deg)`;
        el.style.borderRadius = `${startRadius}px`;
        el.style.opacity = '1';
      } else {
        const rawT = Math.min(1, (elapsed - pickupMs) / flightMs);
        const t = EASE_IN_OUT_QUAD(rawT);
        const k = Math.sin(Math.PI * t);
        const x = dx * t;
        const y = dy * t - lift * k;
        const sc = 1.05 + (endScale - 1.05) * Math.pow(t, 1.35);
        const rot = -7 * k;
        const rad = startRadius + (roundRadius - startRadius) * t * t;
        const op = t > 0.85 ? Math.max(0, 1 - (t - 0.85) / 0.15) : 1;

        el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${sc.toFixed(4)}) rotate(${rot.toFixed(2)}deg)`;
        el.style.borderRadius = `${rad.toFixed(1)}px`;
        el.style.opacity = op.toFixed(3);

        if (rawT >= 1) {
          onDone(flight.id);
          return;
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [flight, targetEl, onDone, prefersReduced]);

  if (prefersReduced) return null;

  return (
    <div
      ref={flyerRef}
      aria-hidden="true"
      style={{
        position: 'fixed',
        left: flight.sourceRect.left,
        top: flight.sourceRect.top,
        width: flight.sourceRect.width,
        height: flight.sourceRect.height,
        transformOrigin: '50% 50%',
        willChange: 'transform, opacity, border-radius',
      }}
      className="pointer-events-none z-[95] bg-white dark:bg-[#13241b] border border-emerald-200 dark:border-emerald-700 shadow-2xl overflow-hidden flex items-center justify-center p-1.5"
    >
      <img
        src={flight.image}
        alt=""
        className="w-full h-full object-contain"
      />
    </div>
  );
}

export function FlyingProductLayer({
  flights,
  cartTargetRef,
  favTargetRef,
  onLanded,
}: {
  flights: FlightRequest[];
  cartTargetRef: React.RefObject<HTMLElement | null>;
  favTargetRef: React.RefObject<HTMLElement | null>;
  onLanded: (flight: FlightRequest) => void;
}) {
  return (
    <>
      {flights.map((f) => (
        <SingleFlight
          key={f.id}
          flight={f}
          targetEl={f.target === 'cart' ? cartTargetRef.current : favTargetRef.current}
          onDone={() => onLanded(f)}
        />
      ))}
    </>
  );
}

/* -------------------------------------------------------------------------- */
/*                       2. ROLLING NUMBER & PRICE TICKER                     */
/* -------------------------------------------------------------------------- */
export function RollingBadgeCount({ value }: { value: number }) {
  const prefersReduced = useReducedMotion();
  if (prefersReduced) {
    return <span className="tabular-nums">{value}</span>;
  }
  return (
    <span className="relative inline-flex overflow-hidden h-[1.15em] leading-[1.15em] items-center justify-center tabular-nums">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={value}
          initial={{ y: '100%', opacity: 0 }}
          animate={{ y: '0%', opacity: 1 }}
          exit={{ y: '-100%', opacity: 0 }}
          transition={{ type: 'spring', stiffness: 420, damping: 24 }}
          className="inline-block"
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

export function useRollingPrice(targetPrice: number, durationMs = 520) {
  const prefersReduced = useReducedMotion();
  const [display, setDisplay] = useState(targetPrice);
  const currentRef = useRef(targetPrice);

  useEffect(() => {
    if (prefersReduced) {
      currentRef.current = targetPrice;
      setDisplay(targetPrice);
      return;
    }
    const from = currentRef.current;
    if (from === targetPrice) return;
    const start = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - p, 3);
      const next = Math.round(from + (targetPrice - from) * eased);
      currentRef.current = next;
      setDisplay(next);
      if (p < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [targetPrice, durationMs, prefersReduced]);

  return display;
}

/* -------------------------------------------------------------------------- */
/*                   3. ANIMORIO 5-SECOND TIMER TOAST NOTICE                  */
/* -------------------------------------------------------------------------- */
const TOAST_DURATION_MS = 5000;

export function AnimorioToastNotice({
  notice,
  onDismiss,
}: {
  notice: ToastNoticeState | null;
  onDismiss: () => void;
}) {
  const prefersReduced = useReducedMotion();
  const [isPaused, setIsPaused] = useState(false);
  const [progress, setProgress] = useState(1);
  const elapsedRef = useRef(0);
  const lastTickRef = useRef<number | null>(null);

  useEffect(() => {
    elapsedRef.current = 0;
    lastTickRef.current = null;
    setProgress(1);
    setIsPaused(false);
  }, [notice?.id]);

  useEffect(() => {
    if (!notice) return;
    if (isPaused) {
      lastTickRef.current = null;
      return;
    }

    let rafId = 0;
    const step = (now: number) => {
      if (lastTickRef.current !== null) {
        elapsedRef.current += now - lastTickRef.current;
      }
      lastTickRef.current = now;
      const ratio = Math.max(0, 1 - elapsedRef.current / TOAST_DURATION_MS);
      setProgress(ratio);
      if (ratio <= 0) {
        onDismiss();
        return;
      }
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [notice, isPaused, onDismiss]);

  return (
    <AnimatePresence>
      {notice && (
        <motion.div
          key={notice.id}
          initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.96 }}
          transition={{ duration: 0.55, ease: [0.19, 1, 0.22, 1] }}
          onPointerEnter={() => setIsPaused(true)}
          onPointerLeave={() => setIsPaused(false)}
          className="fixed bottom-5 right-5 z-[85] max-w-[360px] w-[calc(100vw-2.5rem)] sm:w-auto bg-[#054223] text-white rounded-xl shadow-2xl border border-emerald-700/80 overflow-hidden"
        >
          <motion.div
            key={`row-${notice.id}`}
            initial={prefersReduced ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.19, 1, 0.22, 1] }}
            className="px-3.5 py-2.5 flex items-center gap-3"
          >
            {notice.image ? (
              <div className="w-10 h-10 rounded-lg bg-white p-1 shrink-0 flex items-center justify-center shadow-xs">
                <img
                  src={notice.image}
                  alt=""
                  className="w-full h-full object-contain"
                />
              </div>
            ) : (
              <Sparkles className="w-4 h-4 text-[#facc15] shrink-0" />
            )}

            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold leading-snug truncate">{notice.title}</p>
              {notice.subtitle && (
                <p className="text-[11px] text-emerald-100/90 leading-snug truncate mt-0.5">
                  {notice.subtitle}
                </p>
              )}
            </div>

            {notice.actionLabel && notice.onAction && (
              <button
                type="button"
                onClick={() => {
                  notice.onAction?.();
                  onDismiss();
                }}
                className="px-2.5 py-1 rounded-md bg-[#facc15] hover:bg-[#eab308] text-[#142611] text-[11px] font-extrabold shrink-0 cursor-pointer transition-colors"
              >
                {notice.actionLabel}
              </button>
            )}

            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss notification"
              className="p-1 text-white/70 hover:text-white cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.div>

          {/* 5-second emptying progress timer bar */}
          <div className="h-[3px] w-full bg-black/25">
            <div
              className="h-full bg-gradient-to-r from-[#facc15] to-[#86efac] origin-left"
              style={{
                transform: `scaleX(${prefersReduced ? 1 : progress})`,
              }}
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
