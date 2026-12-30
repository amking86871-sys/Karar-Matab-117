import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { Volume2 } from 'lucide-react';
import { speakWebsiteWelcomeGreeting } from './SearchHologramGreeting';

const EASE_OUT_EXPO = [0.22, 1, 0.36, 1] as const;

interface BeamMote {
  offset: number;
  speed: number;
  size: number;
  spread: number;
  phase: number;
}

/**
 * Full-screen Karar Matab holographic curtain played on initial page load (~1.65s),
 * projecting the brand crest in a cyan-emerald holographic beam before revealing
 * the storefront and triggering the welcome voice greeting.
 */
export function StartupHologramCurtain() {
  const prefersReduced = useReducedMotion();
  const [visible, setVisible] = useState(true);
  const [showVoiceTapPrompt, setShowVoiceTapPrompt] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const welcomeTriggeredRef = useRef(false);
  const voiceHandleRef = useRef<{ cancel: () => void } | null>(null);

  const triggerWelcomeVoice = () => {
    if (welcomeTriggeredRef.current) return;
    welcomeTriggeredRef.current = true;

    const cleanupGesture = () => {
      window.removeEventListener('pointerdown', onFirstGesture, true);
      window.removeEventListener('keydown', onFirstGesture, true);
      window.removeEventListener('touchstart', onFirstGesture, true);
    };

    const onFirstGesture = () => {
      cleanupGesture();
      setShowVoiceTapPrompt(false);
      voiceHandleRef.current = speakWebsiteWelcomeGreeting();
    };

    voiceHandleRef.current = speakWebsiteWelcomeGreeting({
      onStart: () => {
        cleanupGesture();
        setShowVoiceTapPrompt(false);
      },
      onBlocked: () => {
        setShowVoiceTapPrompt(true);
        window.addEventListener('pointerdown', onFirstGesture, { once: true, capture: true });
        window.addEventListener('keydown', onFirstGesture, { once: true, capture: true });
        window.addEventListener('touchstart', onFirstGesture, { once: true, capture: true });
      },
    });
  };

  useEffect(() => {
    if (!showVoiceTapPrompt) return;
    const hideTimer = window.setTimeout(() => setShowVoiceTapPrompt(false), 7000);
    return () => window.clearTimeout(hideTimer);
  }, [showVoiceTapPrompt]);

  useEffect(() => {
    return () => {
      voiceHandleRef.current?.cancel();
    };
  }, []);

  useEffect(() => {
    const duration = prefersReduced ? 450 : 1650;
    const timer = window.setTimeout(() => setVisible(false), duration);
    return () => window.clearTimeout(timer);
  }, [prefersReduced]);

  useEffect(() => {
    if (!visible) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const motes: BeamMote[] = Array.from({ length: 24 }, (_, i) => ({
      offset: (i / 24) * Math.PI * 2,
      speed: 0.42 + (i % 5) * 0.12,
      size: 1.4 + (i % 3) * 0.9,
      spread: 0.3 + ((i * 0.23) % 0.65),
      phase: (i * 0.17) % 1,
    }));

    const startTime = performance.now();
    let rafId = 0;

    const draw = (now: number) => {
      const elapsed = (now - startTime) / 1000;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth || window.innerWidth;
      const h = canvas.clientHeight || window.innerHeight;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Deep navy-emerald holographic studio stage
      const bg = ctx.createRadialGradient(w * 0.5, h * 0.72, 16, w * 0.5, h * 0.48, Math.max(w, h) * 0.78);
      bg.addColorStop(0, '#062c22');
      bg.addColorStop(0.45, '#031526');
      bg.addColorStop(1, '#01040a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      const cx = w * 0.5;
      const baseY = h * 0.8;
      const rx = Math.min(w * 0.28, 190);
      const ry = rx * 0.24;

      // Upward volumetric cyan-emerald hologram projection cone
      ctx.save();
      const coneGrad = ctx.createLinearGradient(cx, baseY, cx, h * 0.08);
      coneGrad.addColorStop(0, 'rgba(167, 243, 208, 0.58)');
      coneGrad.addColorStop(0.32, 'rgba(56, 189, 248, 0.26)');
      coneGrad.addColorStop(0.75, 'rgba(16, 185, 129, 0.09)');
      coneGrad.addColorStop(1, 'rgba(2, 132, 199, 0)');
      ctx.fillStyle = coneGrad;
      ctx.beginPath();
      ctx.moveTo(cx - 16, baseY);
      ctx.lineTo(cx + 16, baseY);
      ctx.lineTo(cx + Math.min(w * 0.34, 340), h * 0.08);
      ctx.lineTo(cx - Math.min(w * 0.34, 340), h * 0.08);
      ctx.closePath();
      ctx.fill();

      const innerCone = ctx.createLinearGradient(cx, baseY, cx, h * 0.16);
      innerCone.addColorStop(0, 'rgba(224, 242, 254, 0.78)');
      innerCone.addColorStop(0.38, 'rgba(56, 189, 248, 0.28)');
      innerCone.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = innerCone;
      ctx.beginPath();
      ctx.moveTo(cx - 6, baseY);
      ctx.lineTo(cx + 6, baseY);
      ctx.lineTo(cx + Math.min(w * 0.18, 175), h * 0.16);
      ctx.lineTo(cx - Math.min(w * 0.18, 175), h * 0.16);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Spinning concentric cyan/emerald holographic emitter rings at base
      ctx.save();
      ctx.translate(cx, baseY);
      ctx.scale(1, ry / rx);
      const rings = [rx, rx * 0.78, rx * 0.56, rx * 0.34];
      rings.forEach((r, idx) => {
        ctx.save();
        ctx.rotate((prefersReduced ? 0 : elapsed) * (idx % 2 === 0 ? 0.95 : -1.25));
        ctx.strokeStyle =
          idx % 2 === 0 ? 'rgba(74, 222, 128, 0.72)' : 'rgba(125, 211, 252, 0.82)';
        ctx.lineWidth = idx === 2 ? 2.6 : 1.6;
        ctx.shadowColor = idx % 2 === 0 ? '#22c55e' : '#38bdf8';
        ctx.shadowBlur = 14;
        if (idx === 0) ctx.setLineDash([r * 0.45, r * 0.15, r * 0.25, r * 0.15]);
        if (idx === 2) ctx.setLineDash([r * 0.32, r * 0.18]);
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      });

      const core = ctx.createRadialGradient(0, 0, 2, 0, 0, rx * 0.34);
      core.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
      core.addColorStop(0.35, 'rgba(125, 211, 252, 0.72)');
      core.addColorStop(1, 'rgba(16, 185, 129, 0)');
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(0, 0, rx * 0.34, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Rising holographic particles inside beam
      if (!prefersReduced) {
        ctx.save();
        ctx.fillStyle = '#bae6fd';
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 8;
        motes.forEach((m) => {
          const p = (elapsed * m.speed + m.phase) % 1;
          const my = baseY - p * (baseY - h * 0.14);
          const halfConeAtY = 12 + p * Math.min(w * 0.24, 220);
          const mx = cx + Math.sin(elapsed * 1.5 + m.offset) * halfConeAtY * m.spread;
          ctx.globalAlpha = Math.sin(p * Math.PI) * 0.72;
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
  }, [visible, prefersReduced]);

  return (
    <>
      <AnimatePresence onExitComplete={triggerWelcomeVoice}>
        {visible && (
          <motion.div
            key="startup-hologram-curtain"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, scale: prefersReduced ? 1 : 1.03 }}
            transition={{ duration: 0.45, ease: EASE_OUT_EXPO }}
            aria-hidden="true"
            className="fixed inset-0 z-[100] flex items-center justify-center bg-[#01040a] overflow-hidden select-none"
          >
            <canvas
              ref={canvasRef}
              className="absolute inset-0 w-full h-full pointer-events-none"
            />

            {/* Floating Karar Matab Hologram Crest */}
            <motion.div
              initial={
                prefersReduced
                  ? { opacity: 1, scale: 1, y: 0 }
                  : { opacity: 0, scale: 0.7, y: 26, filter: 'brightness(1.6)' }
              }
              animate={
                prefersReduced
                  ? { opacity: 1, scale: 1, y: 0 }
                  : {
                      opacity: 1,
                      scale: 1,
                      y: [-6, -13, -6],
                      filter: 'brightness(1)',
                    }
              }
              transition={
                prefersReduced
                  ? { duration: 0.25 }
                  : {
                      opacity: { duration: 0.45, ease: EASE_OUT_EXPO },
                      scale: { duration: 0.55, ease: EASE_OUT_EXPO },
                      filter: { duration: 0.55, ease: EASE_OUT_EXPO },
                      y: { duration: 2.4, repeat: Infinity, ease: 'easeInOut' },
                    }
              }
              className="relative z-10 flex flex-col items-center justify-center -mt-10 pointer-events-none px-4"
            >
              <div className="relative flex items-center justify-center">
                <div className="absolute -inset-6 rounded-full bg-[radial-gradient(circle,rgba(56,189,248,0.34),rgba(16,185,129,0.22)_55%,transparent_75%)] blur-lg" />
                <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-full p-[2.5px] bg-gradient-to-b from-[#7dd3fc] via-[#22c55e] to-[#054223] shadow-[0_0_40px_rgba(56,189,248,0.55)] overflow-hidden">
                  <div className="relative w-full h-full rounded-full bg-white flex items-center justify-center p-3 overflow-hidden">
                    <img
                      src="/assets/aistudio/6e2ae29e-fa1a-4cb9-b228-ae8edc3fa0e3_f3d29f58.png"
                      alt="Karar Matab Logo"
                      className="w-full h-full object-contain drop-shadow-[0_3px_10px_rgba(7,77,27,0.3)]"
                    />
                    {!prefersReduced && (
                      <motion.div
                        initial={{ y: '-120%' }}
                        animate={{ y: '140%' }}
                        transition={{ duration: 0.9, delay: 0.15, ease: 'easeInOut' }}
                        className="absolute inset-x-0 h-8 bg-gradient-to-b from-transparent via-sky-200/65 to-transparent -skew-y-6 pointer-events-none"
                      />
                    )}
                  </div>
                </div>
              </div>

              <motion.div
                initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.18, duration: 0.38, ease: EASE_OUT_EXPO }}
                className="mt-4 text-center"
              >
                <p className="font-display font-black text-xl sm:text-2xl tracking-[0.18em] uppercase text-white leading-none drop-shadow-[0_2px_14px_rgba(56,189,248,0.55)]">
                  KARAR <span className="text-[#4ade80]">MATAB</span>
                </p>
                <p className="text-[10px] font-semibold tracking-[0.28em] uppercase text-sky-200/85 mt-1.5">
                  Pure Unani Herbal Care
                </p>
              </motion.div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showVoiceTapPrompt && (
          <motion.button
            type="button"
            initial={{ opacity: 0, y: -12, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.94 }}
            transition={{ duration: 0.25, ease: EASE_OUT_EXPO }}
            onClick={() => {
              setShowVoiceTapPrompt(false);
              voiceHandleRef.current = speakWebsiteWelcomeGreeting();
            }}
            className="fixed top-14 left-1/2 -translate-x-1/2 z-[90] inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#054223] hover:bg-[#074d1b] text-white border border-[#facc15]/70 shadow-xl text-xs font-bold cursor-pointer"
          >
            <Volume2 className="w-3.5 h-3.5 text-[#facc15] animate-pulse" />
            <span>Tap for Welcome Voice: &ldquo;Welcome to Karar Matab Website, Sir&rdquo;</span>
          </motion.button>
        )}
      </AnimatePresence>
    </>
  );
}
