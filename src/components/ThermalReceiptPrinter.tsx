import React, { useEffect, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Clock, Lock, Printer, RotateCcw } from 'lucide-react';
import type { PlacedOrder } from './StoreModals';

interface ThermalReceiptPrinterProps {
  order: PlacedOrder;
  /** When true, receipt is held until Admin confirms the order */
  locked?: boolean;
  /** Automatically feed/print the receipt on mount if unlocked */
  autoPrint?: boolean;
  /** Automatically feed/print when transitioning from locked -> unlocked */
  autoPrintOnUnlock?: boolean;
  compact?: boolean;
  currency?: 'PKR' | 'USD' | 'AED';
}

/** Deterministic SVG barcode bars derived from orderId */
function generateBarcodeBars(code: string): { x: number; w: number }[] {
  const bars: { x: number; w: number }[] = [];
  let cursor = 4;
  const seedStr = code || 'KM-3497';
  for (let i = 0; i < 34; i++) {
    const ch = seedStr.charCodeAt(i % seedStr.length);
    const val = (ch * (i + 3) + i * 17) % 10;
    const width = val > 6 ? 3.2 : val > 3 ? 2 : 1.1;
    const gap = val % 2 === 0 ? 2 : 3;
    if (cursor + width < 176) {
      bars.push({ x: cursor, w: width });
      cursor += width + gap;
    }
  }
  return bars;
}

export function ThermalReceiptPrinter({
  order,
  locked = false,
  autoPrint = false,
  autoPrintOnUnlock = true,
  compact = false,
}: ThermalReceiptPrinterProps) {
  const prefersReduced = useReducedMotion();
  const [printState, setPrintState] = useState<'idle' | 'printing' | 'printed'>('idle');
  const [wasLocked, setWasLocked] = useState<boolean>(locked);
  const [printRunKey, setPrintRunKey] = useState(0);

  const barcodeBars = useMemo(() => generateBarcodeBars(order.orderId), [order.orderId]);

  const startPrintAnimation = () => {
    if (locked) return;
    setPrintRunKey((k) => k + 1);
    if (prefersReduced) {
      setPrintState('printed');
      return;
    }
    setPrintState('printing');
  };

  // Auto-print on mount if requested & unlocked
  useEffect(() => {
    if (!locked && autoPrint && printState === 'idle') {
      const t = window.setTimeout(() => {
        startPrintAnimation();
      }, 280);
      return () => window.clearTimeout(t);
    }
  }, [locked, autoPrint]);

  // Detect live Admin confirmation unlock (locked: true -> false)
  useEffect(() => {
    if (wasLocked && !locked && autoPrintOnUnlock) {
      startPrintAnimation();
    }
    if (locked) {
      setPrintState('idle');
    }
    setWasLocked(locked);
  }, [locked, autoPrintOnUnlock, wasLocked]);

  // Complete printing state after extrusion duration
  useEffect(() => {
    if (printState !== 'printing') return;
    const timer = window.setTimeout(() => {
      setPrintState('printed');
    }, 2000);
    return () => window.clearTimeout(timer);
  }, [printState, printRunKey]);

  const items = order.items && order.items.length > 0
    ? order.items
    : [{ id: 'pack', name: 'Karar Matab Herbal Pack', price: order.total, quantity: 1, image: '' }];

  const handleBrowserPrint = (e: React.MouseEvent) => {
    e.stopPropagation();
    window.print();
  };

  const paperVisible = !locked && (printState === 'printing' || printState === 'printed');

  return (
    <div
      className={`rounded-2xl bg-[#07110b] dark:bg-[#050b08] border border-emerald-900/60 shadow-[0_20px_50px_-14px_rgba(0,0,0,0.55)] relative overflow-hidden flex flex-col items-center justify-end ${
        compact ? 'px-4 pt-5 pb-5 min-h-[300px]' : 'px-5 sm:px-8 pt-6 pb-7 min-h-[370px]'
      }`}
    >
      {/* Staggered Dark Forest-Green Block Shutter Reveal */}
      {!prefersReduced && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-30 grid grid-cols-5"
        >
          {[0.04, 0.14, 0.08, 0.19, 0.11].map((delaySec, colIdx) => (
            <motion.div
              key={`shutter-${order.orderId}-${colIdx}`}
              initial={{ y: '0%' }}
              animate={{ y: '-108%' }}
              transition={{
                duration: 0.72,
                delay: delaySec,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="w-full h-full bg-[#0d2418] border-r border-[#081910]/40 last:border-r-0"
            />
          ))}
        </div>
      )}

      {/* Drifting Studio Specks */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {[
          { left: '10%', size: 4, dur: 7.5, delay: 0.2, op: 0.6 },
          { left: '22%', size: 3, dur: 9.2, delay: 1.1, op: 0.45 },
          { left: '34%', size: 5, dur: 8.1, delay: 0.6, op: 0.55 },
          { left: '48%', size: 3, dur: 10.4, delay: 1.8, op: 0.4 },
          { left: '63%', size: 4, dur: 7.9, delay: 0.4, op: 0.6 },
          { left: '76%', size: 3, dur: 9.6, delay: 1.5, op: 0.5 },
          { left: '88%', size: 4, dur: 8.5, delay: 0.9, op: 0.55 },
          { left: '16%', size: 2.5, dur: 11, delay: 2.1, op: 0.35 },
          { left: '55%', size: 2.5, dur: 9.8, delay: 0.1, op: 0.4 },
          { left: '81%', size: 3.5, dur: 8.8, delay: 2.4, op: 0.48 },
        ].map((dot, idx) => (
          <motion.span
            key={`speck-${idx}`}
            initial={prefersReduced ? { y: 40, opacity: dot.op } : { y: -16, opacity: 0 }}
            animate={
              prefersReduced
                ? { y: 40, opacity: dot.op }
                : { y: 390, opacity: [0, dot.op, dot.op, 0] }
            }
            transition={{
              repeat: prefersReduced ? 0 : Infinity,
              duration: dot.dur,
              delay: dot.delay,
              ease: 'linear',
            }}
            style={{
              left: dot.left,
              width: dot.size,
              height: dot.size,
            }}
            className="absolute top-0 rounded-full bg-white"
          />
        ))}
      </div>

      {/* Receipt Feed Stage (masks receipt cleanly at the printer slit) */}
      <div
        className={`relative z-10 w-full flex justify-center overflow-hidden ${
          compact ? 'max-w-[238px] -mb-3.5' : 'max-w-[264px] -mb-4'
        }`}
      >
        {paperVisible && (
          <motion.div
            key={`paper-${order.orderId}-${printRunKey}`}
            initial={prefersReduced ? { y: 0, opacity: 1 } : { y: '102%', opacity: 0.96 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{
              duration: prefersReduced ? 0.15 : 2.0,
              ease: [0.19, 0.88, 0.34, 1],
            }}
            className="w-full bg-[#fdfdfb] text-[#111827] shadow-[0_12px_32px_rgba(0,0,0,0.45)] relative"
          >
            {/* Top Subtle Paper Roll Shadow */}
            <div className="h-1.5 bg-gradient-to-b from-gray-200/70 to-transparent" />

            <div className={`${compact ? 'px-4 pt-3 pb-4' : 'px-5 pt-4 pb-5'} font-mono text-left`}>
              {/* Store & Order Header */}
              <div className="text-center pb-2.5 border-b border-dashed border-gray-300">
                <p className="font-extrabold text-[13px] tracking-[0.14em] text-[#054223]">
                  KARAR MATAB
                </p>
                <p className="text-[10px] text-gray-500 mt-0.5">
                  Order #{order.orderId} · {order.customerName}
                </p>
                <p className="text-[9.5px] text-gray-400">
                  {order.createdAt
                    ? new Date(order.createdAt).toLocaleDateString()
                    : 'Confirmed Order'}
                </p>
              </div>

              {/* Line Items */}
              <div className="py-2.5 space-y-1.5 border-b border-dashed border-gray-300 text-[10.5px]">
                {items.slice(0, 5).map((item, idx) => (
                  <div key={`${item.id}-${idx}`} className="flex items-start justify-between gap-2">
                    <span className="text-gray-700 leading-tight truncate flex-1">
                      {item.quantity} {item.name}
                    </span>
                    <span className="font-semibold text-gray-900 tabular-nums shrink-0">
                      Rs.{(item.price * item.quantity).toLocaleString()}
                    </span>
                  </div>
                ))}
                {items.length > 5 && (
                  <p className="text-[9.5px] text-gray-400">
                    + {items.length - 5} more herbal item(s)
                  </p>
                )}
                {order.discount && order.discount > 0 ? (
                  <div className="flex items-center justify-between text-emerald-700 text-[10px] pt-0.5">
                    <span>Discount</span>
                    <span className="tabular-nums">-Rs.{order.discount.toLocaleString()}</span>
                  </div>
                ) : null}
              </div>

              {/* Total & Payment Method */}
              <div className="pt-2.5 pb-2 space-y-1">
                <div className="flex items-center justify-between text-[12px] font-extrabold text-gray-900">
                  <span>Total</span>
                  <span className="tabular-nums">Rs. {order.total.toLocaleString()}</span>
                </div>
                <p className="text-center text-[9.5px] text-gray-500 pt-1">
                  {order.paymentMethod || 'Cash on Delivery'}
                </p>
              </div>

              {/* Crisp SVG Barcode */}
              <div className="pt-1.5 flex flex-col items-center">
                <svg
                  viewBox="0 0 180 28"
                  className="w-[155px] h-6 text-[#111827]"
                  aria-hidden="true"
                >
                  {barcodeBars.map((bar, i) => (
                    <rect
                      key={i}
                      x={bar.x}
                      y={2}
                      width={bar.w}
                      height={24}
                      fill="currentColor"
                    />
                  ))}
                </svg>
                <p className="text-[9.5px] text-gray-500 mt-1.5 tracking-tight">
                  Thank you, JazakAllah Khair
                </p>
              </div>
            </div>

            {/* Serrated Zig-Zag Thermal Cut Bottom Edge */}
            <svg
              viewBox="0 0 260 10"
              preserveAspectRatio="none"
              className="w-full h-2.5 block text-[#fdfdfb] -mb-2.5"
              aria-hidden="true"
            >
              <polygon
                fill="currentColor"
                points="0,0 10,10 20,0 30,10 40,0 50,10 60,0 70,10 80,0 90,10 100,0 110,10 120,0 130,10 140,0 150,10 160,0 170,10 180,0 190,10 200,0 210,10 220,0 230,10 240,0 250,10 260,0"
              />
            </svg>
          </motion.div>
        )}
      </div>

      {/* Thermal Printer Hardware Slot Base */}
      <div
        className={`relative z-20 w-full rounded-2xl bg-gradient-to-b from-[#212b26] via-[#171f1b] to-[#0f1512] border border-white/15 shadow-[0_18px_40px_rgba(0,0,0,0.6)] ${
          compact ? 'max-w-[260px] px-4 pt-3 pb-3.5' : 'max-w-[290px] px-5 pt-3.5 pb-4'
        }`}
      >
        {/* Recessed Paper Exit Slit */}
        <div
          aria-hidden="true"
          className="h-1.5 w-full rounded-full bg-[#050806] border-b border-white/10 shadow-inner mb-3 relative overflow-hidden"
        >
          {printState === 'printing' && (
            <motion.div
              animate={{ x: ['-100%', '200%'] }}
              transition={{ repeat: Infinity, duration: 0.9, ease: 'linear' }}
              className="w-1/2 h-full bg-gradient-to-r from-transparent via-emerald-400/70 to-transparent"
            />
          )}
        </div>

        {/* Printer Action / Status Control */}
        {locked ? (
          <div className="flex flex-col items-center text-center gap-1 py-0.5">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-amber-300">
              <Lock className="w-3.5 h-3.5 shrink-0" />
              <span>Awaiting Admin Confirmation</span>
            </div>
            <p className="text-[10.5px] text-emerald-100/60 leading-snug flex items-center gap-1">
              <Clock className="w-3 h-3 text-amber-400 shrink-0" />
              <span>Order &amp; receipt advance once Admin confirms</span>
            </p>
          </div>
        ) : (
          <div className="flex items-center justify-center gap-2.5">
            <motion.button
              type="button"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.96 }}
              onClick={startPrintAnimation}
              disabled={printState === 'printing'}
              className="inline-flex items-center justify-center gap-2 text-xs font-bold text-white hover:text-[#facc15] transition-colors cursor-pointer disabled:cursor-default py-1 px-2"
            >
              {printState === 'printing' ? (
                <>
                  <Printer className="w-4 h-4 text-[#facc15] animate-pulse" />
                  <span>Printing...</span>
                </>
              ) : printState === 'printed' ? (
                <>
                  <RotateCcw className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Print again</span>
                </>
              ) : (
                <>
                  <Printer className="w-4 h-4 text-emerald-400" />
                  <span>Print receipt</span>
                </>
              )}
            </motion.button>

            {printState === 'printed' && (
              <button
                type="button"
                onClick={handleBrowserPrint}
                className="text-[10.5px] font-bold px-2.5 py-1 rounded-full bg-emerald-500/20 hover:bg-emerald-500/35 text-emerald-200 border border-emerald-400/30 cursor-pointer transition-colors"
              >
                Save / Print
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
