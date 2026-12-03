import React, { useEffect, useRef } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { Volume2, X } from 'lucide-react';
import { EASE_PREMIUM } from './MotionPrimitives';

interface SearchHologramGreetingProps {
  isOpen: boolean;
  onComplete: () => void;
}

export const HOLOGRAM_GREETING_TEXT = 'Hello sir, I can help you';

export function speakHologramGreeting(): { cancel: () => void } {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return { cancel: () => {} };
  }
  try {
    const synth = window.speechSynthesis;
    synth.cancel();

    const utterance = new SpeechSynthesisUtterance(HOLOGRAM_GREETING_TEXT);
    utterance.lang = 'en-US';
    utterance.rate = 0.96;
    utterance.pitch = 1.06;
    utterance.volume = 1;

    const voices = synth.getVoices();
    if (voices && voices.length > 0) {
      const preferred =
        voices.find((v) =>
          /samantha|google us english|aria|jenny|zira|victoria|karen|female/i.test(v.name)
        ) ||
        voices.find((v) => /^en(-|_)?(US|GB)/i.test(v.lang)) ||
        voices[0];
      if (preferred) {
        utterance.voice = preferred;
      }
    }

    synth.speak(utterance);
    return {
      cancel: () => {
        try {
          synth.cancel();
        } catch {
          // ignore
        }
      },
    };
  } catch {
    return { cancel: () => {} };
  }
}

export function SearchHologramGreeting({
  isOpen,
  onComplete,
}: SearchHologramGreetingProps) {
  const prefersReduced = useReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const completedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    if (!isOpen) {
      completedRef.current = false;
      return;
    }

    completedRef.current = false;

    const timer = window.setTimeout(() => {
      if (!completedRef.current) {
        completedRef.current = true;
        onCompleteRef.current();
      }
    }, 3400);

    return () => {
      window.clearTimeout(timer);
    };
  }, [isOpen]);

  // 60fps Blue Holographic Cone Emitter + Floating Particles Canvas (No girl / no video controls)
  useEffect(() => {
    if (!isOpen) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const motes = Array.from({ length: 26 }, (_, i) => ({
      offset: (i / 26) * Math.PI * 2,
      phase: (i % 9) / 9,
      speed: 0.35 + (i % 5) * 0.12,
      size: 1.1 + (i % 3) * 0.65,
      spread: 0.25 + ((i * 7) % 10) * 0.065,
    }));

    const start = performance.now();
    let rafId = 0;

    const draw = (now: number) => {
      const elapsed = (now - start) / 1000;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth || 348;
      const h = canvas.clientHeight || 220;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Deep dark navy-black stage background
      const bg = ctx.createRadialGradient(w * 0.5, h * 0.78, 8, w * 0.5, h * 0.5, w * 0.72);
      bg.addColorStop(0, '#072242');
      bg.addColorStop(0.55, '#030e1c');
      bg.addColorStop(1, '#01040a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      const cx = w * 0.5;
      const baseY = h * 0.85;
      const rx = Math.min(w * 0.32, 118);
      const ry = rx * 0.25;

      // Upward volumetric blue hologram projection cone
      ctx.save();
      const coneGrad = ctx.createLinearGradient(cx, baseY, cx, h * 0.04);
      coneGrad.addColorStop(0, 'rgba(186, 230, 253, 0.72)');
      coneGrad.addColorStop(0.28, 'rgba(56, 189, 248, 0.36)');
      coneGrad.addColorStop(0.75, 'rgba(14, 165, 233, 0.12)');
      coneGrad.addColorStop(1, 'rgba(2, 132, 199, 0)');
      ctx.fillStyle = coneGrad;
      ctx.beginPath();
      ctx.moveTo(cx - 10, baseY);
      ctx.lineTo(cx + 10, baseY);
      ctx.lineTo(cx + w * 0.34, h * 0.04);
      ctx.lineTo(cx - w * 0.34, h * 0.04);
      ctx.closePath();
      ctx.fill();

      // Inner bright laser light rays inside cone
      const innerCone = ctx.createLinearGradient(cx, baseY, cx, h * 0.12);
      innerCone.addColorStop(0, 'rgba(224, 242, 254, 0.88)');
      innerCone.addColorStop(0.35, 'rgba(56, 189, 248, 0.38)');
      innerCone.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = innerCone;
      ctx.beginPath();
      ctx.moveTo(cx - 4, baseY);
      ctx.lineTo(cx + 4, baseY);
      ctx.lineTo(cx + w * 0.18, h * 0.12);
      ctx.lineTo(cx - w * 0.18, h * 0.12);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Spinning concentric cyan/blue holographic base HUD disc
      ctx.save();
      ctx.translate(cx, baseY);
      ctx.scale(1, ry / rx);
      const rings = [rx, rx * 0.78, rx * 0.56, rx * 0.34];
      rings.forEach((r, idx) => {
        ctx.save();
        ctx.rotate((prefersReduced ? 0 : elapsed) * (idx % 2 === 0 ? 0.9 : -1.2));
        ctx.strokeStyle = idx === 1 ? 'rgba(125, 211, 252, 0.85)' : 'rgba(56, 189, 248, 0.65)';
        ctx.lineWidth = idx === 2 ? 2.8 : 1.6;
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 12;
        if (idx === 0) ctx.setLineDash([r * 0.45, r * 0.15, r * 0.25, r * 0.15]);
        if (idx === 2) ctx.setLineDash([r * 0.32, r * 0.18]);
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      });

      // Glowing white-cyan emitter lens core
      const core = ctx.createRadialGradient(0, 0, 1, 0, 0, rx * 0.32);
      core.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
      core.addColorStop(0.35, 'rgba(125, 211, 252, 0.75)');
      core.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(0, 0, rx * 0.32, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Subtle rising holographic motes inside cone
      if (!prefersReduced) {
        ctx.save();
        ctx.fillStyle = '#bae6fd';
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 8;
        motes.forEach((m) => {
          const p = (elapsed * m.speed + m.phase) % 1;
          const my = baseY - p * (baseY - h * 0.12);
          const halfConeAtY = 8 + p * (w * 0.26);
          const mx = cx + Math.sin(elapsed * 1.4 + m.offset) * halfConeAtY * m.spread;
          ctx.globalAlpha = Math.sin(p * Math.PI) * 0.75;
          ctx.beginPath();
          ctx.arc(mx, my, m.size, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.restore();
      }

      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    rafId = window.requestAnimationFrame(draw);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [isOpen, prefersReduced]);

  const handleSkip = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    try {
      window.speechSynthesis?.cancel();
    } catch {
      // ignore
    }
    onCompleteRef.current();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="hologram-greeting-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.24, ease: EASE_PREMIUM }}
          onClick={handleSkip}
          className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.88, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: -12 }}
            transition={{ duration: 0.34, ease: EASE_PREMIUM }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[380px] rounded-3xl bg-[#020813] border border-sky-400/40 shadow-[0_0_60px_rgba(56,189,248,0.35)] overflow-hidden p-4 text-center"
          >
            {/* Ambient Cyan Hologram Glow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-x-10 -bottom-12 h-40 bg-[radial-gradient(ellipse_at_center,rgba(56,189,248,0.35),transparent_70%)]"
            />

            <button
              type="button"
              onClick={handleSkip}
              aria-label="Continue to search"
              className="absolute top-3 right-3 z-20 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 text-[10.5px] font-bold text-sky-100 transition-colors cursor-pointer"
            >
              <span>Skip</span>
              <X className="w-3 h-3" />
            </button>

            {/* Blue Hologram Cone Projection Stage with Karar Matab Website Logo */}
            <div className="relative rounded-2xl overflow-hidden bg-[#01040a] border border-sky-500/25 shadow-inner h-[215px] flex items-center justify-center">
              <canvas
                ref={canvasRef}
                className="absolute inset-0 w-full h-full pointer-events-none"
              />

              {/* Holographic Website Logo Floating Inside the Blue Projection Cone */}
              <motion.div
                initial={
                  prefersReduced
                    ? { opacity: 1, scale: 1 }
                    : { opacity: 0, scale: 0.5, y: 28 }
                }
                animate={
                  prefersReduced
                    ? { opacity: 1, scale: 1, y: 0 }
                    : {
                        opacity: 1,
                        scale: 1,
                        y: [-6, -14, -6],
                      }
                }
                transition={
                  prefersReduced
                    ? { duration: 0.25 }
                    : {
                        opacity: { duration: 0.45, ease: EASE_PREMIUM },
                        scale: { duration: 0.55, ease: EASE_PREMIUM },
                        y: { duration: 2.6, repeat: Infinity, ease: 'easeInOut' },
                      }
                }
                className="relative z-10 flex flex-col items-center justify-center -mt-4 pointer-events-none"
              >
                <div className="relative w-24 h-24 rounded-full p-[2.5px] bg-gradient-to-b from-sky-300 via-cyan-400 to-sky-700 shadow-[0_0_32px_rgba(56,189,248,0.75)]">
                  <div className="relative w-full h-full rounded-full bg-white/95 flex items-center justify-center p-3 overflow-hidden">
                    <img
                      src="/images/logo-leaf.png"
                      alt="Karar Matab Logo"
                      className="w-full h-full object-contain drop-shadow-[0_3px_10px_rgba(7,77,27,0.35)]"
                    />
                    {!prefersReduced && (
                      <motion.div
                        initial={{ y: '-120%' }}
                        animate={{ y: '140%' }}
                        transition={{ duration: 1.4, repeat: Infinity, repeatDelay: 0.9, ease: 'easeInOut' }}
                        className="absolute inset-x-0 h-7 bg-gradient-to-b from-transparent via-sky-300/50 to-transparent -skew-y-6"
                      />
                    )}
                  </div>
                </div>

                <span className="mt-2 px-3 py-0.5 rounded-full bg-[#041426]/85 border border-sky-400/50 text-[11px] font-display font-extrabold tracking-[0.14em] uppercase text-sky-100 shadow-[0_0_16px_rgba(56,189,248,0.45)]">
                  Karar Matab
                </span>
              </motion.div>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15, duration: 0.28 }}
              className="relative z-10 mt-3.5 inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-sky-500/15 border border-sky-400/40 text-sky-100 shadow-[0_0_24px_rgba(56,189,248,0.22)]"
            >
              <Volume2 className="w-4 h-4 text-sky-300 shrink-0 animate-pulse" />
              <span className="text-sm font-bold tracking-wide">
                &ldquo;{HOLOGRAM_GREETING_TEXT}&rdquo;
              </span>
            </motion.div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
