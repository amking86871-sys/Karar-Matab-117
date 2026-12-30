import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import {
  Check,
  CheckCircle2,
  ClipboardCheck,
  MapPin,
  Package,
  RefreshCw,
  Truck,
  UserCheck,
} from 'lucide-react';

export interface LiveTrackerStepInfo {
  headline: string;
  subline: string;
  courierLine: string;
}

export interface LivePackageTrackerCardProps {
  orderId: string;
  brandLabel?: string;
  productTitle: string;
  productImage?: string;
  updatedLabel?: string;
  /** 0 = Ordered, 1 = Shipped, 2 = Out for delivery, 3 = Delivered */
  liveStage: number;
  isAwaitingAdmin?: boolean;
  isCancelled?: boolean;
  courierName?: string;
  trackingNumber?: string;
  city?: string;
  recipientName?: string;
  /** When true (no real order matched yet), cycles smoothly through stages like a live preview */
  autoDemo?: boolean;
  busy?: boolean;
  onRefresh?: () => void;
  onSelectStage?: (stageIdx: number) => void;
}

const STAGE_NODE_CENTERS = [12.5, 37.5, 62.5, 87.5] as const;

export function LivePackageTrackerCard({
  orderId,
  brandLabel = 'Karar Matab',
  productTitle,
  productImage = '/assets/aistudio/6e2ae29e-fa1a-4cb9-b228-ae8edc3fa0e3_f3d29f58.png',
  updatedLabel = 'Updated just now',
  liveStage,
  isAwaitingAdmin = false,
  isCancelled = false,
  courierName = 'TCS / Leopards Courier',
  trackingNumber,
  city,
  recipientName,
  autoDemo = false,
  busy = false,
  onRefresh,
  onSelectStage,
}: LivePackageTrackerCardProps) {
  const prefersReduced = useReducedMotion();
  const [displayStage, setDisplayStage] = useState<number>(
    Math.max(0, Math.min(3, liveStage))
  );
  const [stopsAway, setStopsAway] = useState<number>(3);
  const [demoPaused, setDemoPaused] = useState<boolean>(false);

  // Sync when live order changes (non-demo mode)
  useEffect(() => {
    if (!autoDemo) {
      setDisplayStage(Math.max(0, Math.min(3, liveStage)));
    }
  }, [liveStage, autoDemo]);

  // Smooth stage cycling in preview/demo mode
  useEffect(() => {
    if (!autoDemo || demoPaused || prefersReduced) return;

    const timer = window.setInterval(() => {
      setDisplayStage((prev) => (prev >= 3 ? 0 : prev + 1));
    }, 3200);

    return () => window.clearInterval(timer);
  }, [autoDemo, demoPaused, prefersReduced]);

  // Animate "3 stops away -> 2 stops away -> 1 stop away" when at Out for delivery stage
  useEffect(() => {
    if (displayStage !== 2) {
      setStopsAway(3);
      return;
    }
    if (prefersReduced) {
      setStopsAway(1);
      return;
    }
    setStopsAway(3);
    const t1 = window.setTimeout(() => setStopsAway(2), 900);
    const t2 = window.setTimeout(() => setStopsAway(1), 1850);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [displayStage, prefersReduced]);

  const clampedStage = Math.max(0, Math.min(3, displayStage));
  const truckLeftPct = STAGE_NODE_CENTERS[clampedStage];
  const progressRailPct = (clampedStage / 3) * 100;

  const stepsMeta = [
    { label: 'Ordered', icon: ClipboardCheck },
    { label: 'Shipped', icon: Package },
    { label: 'Out for delivery', icon: MapPin },
    { label: 'Delivered', icon: Check },
  ] as const;

  const getStageCopy = (stage: number): LiveTrackerStepInfo => {
    if (isCancelled) {
      return {
        headline: 'Order cancelled',
        subline: 'Contact Karar Matab support for assistance',
        courierLine: 'Order was cancelled before courier handoff',
      };
    }

    if (stage === 0) {
      return {
        headline: isAwaitingAdmin ? 'Order received' : 'Order placed',
        subline: isAwaitingAdmin
          ? 'Pending dispensary verification'
          : `Ships via ${courierName}`,
        courierLine: isAwaitingAdmin
          ? 'Awaiting confirmation from Karar Matab Dispensary'
          : "We'll let you know as soon as your herbal pack ships",
      };
    }
    if (stage === 1) {
      return {
        headline: 'Shipped',
        subline: 'Arriving soon · Quality sealed',
        courierLine: trackingNumber
          ? `${courierName} · AWB: ${trackingNumber}`
          : `${courierName} · Herbal pack dispatched`,
      };
    }
    if (stage === 2) {
      return {
        headline: 'Out for delivery',
        subline: `${stopsAway} stop${stopsAway === 1 ? '' : 's'} away · arriving today`,
        courierLine: city
          ? `Courier rider is on the way (${city})`
          : 'Courier rider is on the way · Cash on Delivery',
      };
    }
    return {
      headline: 'Delivered',
      subline: 'Delivered safely today',
      courierLine: recipientName
        ? `Delivered to address · Signed by ${recipientName}`
        : 'Delivered safely · Verified by customer',
    };
  };

  const copy = getStageCopy(clampedStage);

  const handleNodeClick = (idx: number) => {
    if (autoDemo) setDemoPaused(true);
    setDisplayStage(idx);
    onSelectStage?.(idx);
  };

  const handlePrimaryButton = () => {
    if (autoDemo) {
      setDemoPaused(true);
      const next = clampedStage >= 3 ? 0 : clampedStage + 1;
      setDisplayStage(next);
      onSelectStage?.(next);
      return;
    }
    onRefresh?.();
  };

  return (
    <div className="bg-white dark:bg-[#13241b] rounded-[24px] border border-gray-200/80 dark:border-emerald-900 shadow-[0_20px_50px_-16px_rgba(7,77,27,0.16)] p-5 sm:p-6 max-w-[440px] w-full mx-auto">
      {/* Top Product & Order Identity Header */}
      <div className="flex items-center gap-3.5 mb-5">
        <div className="w-11 h-11 rounded-xl bg-[#f4f6f3] dark:bg-[#0b1610] border border-gray-100 dark:border-emerald-900/70 flex items-center justify-center p-1 shrink-0 overflow-hidden">
          <img
            src={productImage}
            alt={productTitle}
            className="w-full h-full object-contain"
          />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-medium text-gray-400 dark:text-emerald-300/60 leading-tight truncate">
            {brandLabel} · #{orderId}
          </p>
          <h3 className="text-[14px] font-bold text-gray-900 dark:text-white leading-snug truncate">
            {productTitle}
          </h3>
          <p className="text-[11px] text-gray-400 dark:text-emerald-300/60 leading-tight">
            {updatedLabel}
          </p>
        </div>
      </div>

      {/* Animated Status Headline */}
      <div className="min-h-[54px] mb-4">
        <AnimatePresence mode="wait">
          <motion.div
            key={`headline-${clampedStage}-${isCancelled ? 'c' : 'a'}-${isAwaitingAdmin ? 'w' : 'r'}`}
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -6 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
            <h2 className="font-display font-extrabold text-[23px] sm:text-[25px] text-gray-900 dark:text-white tracking-tight leading-tight">
              {copy.headline}
            </h2>
            <p className="text-[12.5px] text-gray-500 dark:text-emerald-200/80 mt-0.5 tabular-nums">
              {clampedStage === 2 && !isCancelled ? (
                <>
                  <span className="font-bold text-gray-800 dark:text-[#facc15]">
                    {stopsAway} stop{stopsAway === 1 ? '' : 's'} away
                  </span>
                  {' · arriving today'}
                </>
              ) : (
                copy.subline
              )}
            </p>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* 4-Stage Stepper + Driving Truck */}
      {!isCancelled && (
        <div className="relative pt-7 pb-1 select-none">
          {/* Animated Delivery Truck floating above active checkpoint */}
          <motion.div
            aria-hidden="true"
            initial={false}
            animate={{
              left: `${truckLeftPct}%`,
              y: prefersReduced ? 0 : [0, -2, 0],
            }}
            transition={{
              left: { duration: prefersReduced ? 0.15 : 0.65, ease: [0.22, 1, 0.36, 1] },
              y: { duration: 0.45, ease: 'easeInOut' },
            }}
            className="absolute top-0 -translate-x-1/2 z-20 pointer-events-none"
          >
            <Truck className="w-[18px] h-[18px] text-[#1f2937] dark:text-[#facc15] stroke-[2.1]" />
          </motion.div>

          {/* Connecting Rail Background + Emerald Fill */}
          <div
            aria-hidden="true"
            className="absolute top-[43px] left-[12.5%] right-[12.5%] h-[2.5px] bg-gray-200 dark:bg-emerald-950 rounded-full overflow-hidden"
          >
            <motion.div
              initial={false}
              animate={{ width: `${progressRailPct}%` }}
              transition={{ duration: prefersReduced ? 0.15 : 0.65, ease: [0.22, 1, 0.36, 1] }}
              className="h-full bg-[#0b6e3a] dark:bg-emerald-400 rounded-full"
            />
          </div>

          {/* 4 Circular Stepper Checkpoints */}
          <div className="grid grid-cols-4 relative z-10">
            {stepsMeta.map((step, idx) => {
              const IconComp = step.icon;
              const isCompleted = idx < clampedStage;
              const isActive = idx === clampedStage;
              const filled = isCompleted || isActive;

              return (
                <button
                  key={step.label}
                  type="button"
                  onClick={() => handleNodeClick(idx)}
                  className="flex flex-col items-center group cursor-pointer focus:outline-none"
                >
                  <motion.div
                    animate={
                      isActive && !prefersReduced
                        ? { scale: [1, 1.08, 1] }
                        : { scale: 1 }
                    }
                    transition={{ duration: 0.38 }}
                    className={`w-8 h-8 rounded-full flex items-center justify-center relative transition-colors duration-300 ${
                      filled
                        ? 'bg-[#0b6e3a] dark:bg-emerald-500 text-white shadow-xs'
                        : 'bg-[#f1f3f1] dark:bg-[#0b1610] text-gray-400 dark:text-emerald-700 border border-gray-200 dark:border-emerald-900 group-hover:border-[#0b6e3a]/50'
                    }`}
                  >
                    {isActive && !prefersReduced && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-0 rounded-full border-2 border-[#0b6e3a]/35 dark:border-emerald-400/40 animate-ping"
                      />
                    )}
                    {isCompleted ? (
                      <Check className="w-3.5 h-3.5 stroke-[2.6]" />
                    ) : (
                      <IconComp className="w-3.5 h-3.5 stroke-[2.2]" />
                    )}
                  </motion.div>
                  <span
                    className={`mt-1.5 text-[10.5px] leading-tight text-center font-semibold transition-colors ${
                      filled
                        ? 'text-gray-900 dark:text-white'
                        : 'text-gray-400 dark:text-emerald-400/50'
                    }`}
                  >
                    {step.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Courier / Dispatch Status Strip */}
      <div className="mt-4 rounded-xl border border-gray-200/90 dark:border-emerald-900/70 bg-[#fafafa] dark:bg-[#0b1610] px-3.5 py-2.5 min-h-[42px] flex items-center">
        <AnimatePresence mode="wait">
          <motion.div
            key={`courier-${clampedStage}-${isCancelled ? 'c' : 'a'}`}
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
            transition={{ duration: 0.2 }}
            className="flex items-center gap-2.5 text-[12px] font-medium text-gray-700 dark:text-emerald-100 w-full"
          >
            {clampedStage === 0 && (
              <Package className="w-4 h-4 text-gray-400 dark:text-emerald-400 shrink-0" />
            )}
            {clampedStage === 1 && (
              <Truck className="w-4 h-4 text-[#0b6e3a] dark:text-emerald-400 shrink-0" />
            )}
            {clampedStage === 2 && (
              <UserCheck className="w-4 h-4 text-[#0b6e3a] dark:text-emerald-400 shrink-0" />
            )}
            {clampedStage === 3 && (
              <CheckCircle2 className="w-4 h-4 text-[#0b6e3a] dark:text-emerald-400 shrink-0" />
            )}
            <span className="truncate">{copy.courierLine}</span>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Primary Dark Pill CTA */}
      <motion.button
        type="button"
        whileHover={{ scale: 1.015 }}
        whileTap={{ scale: 0.97 }}
        disabled={busy}
        onClick={handlePrimaryButton}
        className="mt-4 w-full py-3 rounded-full bg-[#111827] hover:bg-[#054223] dark:bg-[#074d1b] dark:hover:bg-[#0b6e3a] text-white text-[13.5px] font-bold tracking-wide shadow-md inline-flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-60"
      >
        {busy && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
        <span>{autoDemo ? 'Track package' : busy ? 'Refreshing status...' : 'Track package'}</span>
      </motion.button>
    </div>
  );
}
