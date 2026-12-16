import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import {
  BookOpen,
  Film,
  LayoutGrid,
  Leaf,
  ShoppingBag,
  Sparkles,
  Stethoscope,
  Tag,
  Volume2,
} from 'lucide-react';
import { CategoryIcon } from './CategoryIcons';
import { CategoryRecord, inferCategoryIconType } from '../lib/supabaseService';
import { EASE_PREMIUM } from './MotionPrimitives';

interface PrismShard {
  startX: number;
  startY: number;
  angle: number;
  width: number;
  height: number;
  speed: number;
  hue: 'emerald' | 'teal' | 'violet';
  delay: number;
}

export interface CategoryLogoSplashProps {
  category: CategoryRecord | null;
  onSkip?: () => void;
}

/**
 * Full-screen 3D glass light-sweep, horizontal emerald lens flare, and metallic-glass
 * category emblem reveal played before entering the clicked Health Category page.
 */
export function CategoryLogoSplash({ category, onSkip }: CategoryLogoSplashProps) {
  const prefersReduced = useReducedMotion();
  const [phase, setPhase] = useState<'sweep' | 'flare' | 'lockup'>('sweep');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const resolvedIconType = category
    ? category.iconType || inferCategoryIconType(category)
    : 'leaf';

  useEffect(() => {
    if (!category) return;
    if (prefersReduced) {
      setPhase('lockup');
      return;
    }
    setPhase('sweep');
    const tFlare = window.setTimeout(() => setPhase('flare'), 620);
    const tLockup = window.setTimeout(() => setPhase('lockup'), 920);
    return () => {
      window.clearTimeout(tFlare);
      window.clearTimeout(tLockup);
    };
  }, [category, prefersReduced]);

  useEffect(() => {
    if (!category || prefersReduced) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const shards: PrismShard[] = Array.from({ length: 14 }, (_, i) => ({
      startX: -0.28 + (i % 5) * 0.13,
      startY: 0.14 + ((i * 0.17) % 0.72),
      angle: -0.3 + (i % 4) * 0.11,
      width: 150 + (i % 4) * 90,
      height: 20 + (i % 3) * 16,
      speed: 1.45 + (i % 4) * 0.24,
      hue: i % 5 === 0 ? 'violet' : i % 2 === 0 ? 'emerald' : 'teal',
      delay: (i % 5) * 0.055,
    }));

    const flares = [
      { xOff: -115, yOff: -38, r: 34, peakTime: 1.35 },
      { xOff: 126, yOff: -16, r: 26, peakTime: 1.52 },
      { xOff: -48, yOff: 52, r: 22, peakTime: 1.65 },
      { xOff: 88, yOff: 44, r: 30, peakTime: 1.44 },
    ];

    const startTime = performance.now();
    let rafId = 0;

    const render = (now: number) => {
      const elapsed = (now - startTime) / 1000;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth || window.innerWidth;
      const h = canvas.clientHeight || window.innerHeight;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Deep studio stage transitioning indigo -> deep emerald obsidian
      const stageBlend = Math.min(1, Math.max(0, (elapsed - 0.4) / 0.7));
      const bgGrad = ctx.createRadialGradient(w * 0.5, h * 0.48, 12, w * 0.5, h * 0.5, Math.max(w, h) * 0.78);
      bgGrad.addColorStop(0, stageBlend > 0.45 ? '#062818' : '#0c1230');
      bgGrad.addColorStop(0.55, '#050814');
      bgGrad.addColorStop(1, '#020308');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      const cx = w * 0.5;
      const cy = h * 0.47;

      // Ambient volumetric emerald aura behind emblem
      const auraPulse = 0.7 + 0.3 * Math.sin(elapsed * 3.1);
      const auraGrad = ctx.createRadialGradient(cx, cy, 8, cx, cy, Math.min(w, h) * 0.45);
      auraGrad.addColorStop(0, `rgba(16, 185, 129, ${0.26 * auraPulse})`);
      auraGrad.addColorStop(0.45, `rgba(6, 95, 70, ${0.15 * stageBlend})`);
      auraGrad.addColorStop(0.75, `rgba(79, 70, 229, ${0.13 * (1 - stageBlend)})`);
      auraGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = auraGrad;
      ctx.fillRect(0, 0, w, h);

      // Sweeping 3D refraction glass ribbons (0.0s -> 1.25s)
      if (elapsed < 1.35) {
        const globalAlpha =
          elapsed < 0.14
            ? elapsed / 0.14
            : elapsed > 0.9
            ? Math.max(0, 1 - (elapsed - 0.9) / 0.45)
            : 1;

        shards.forEach((s) => {
          const localT = Math.max(0, elapsed - s.delay);
          const progress = Math.min(1.4, localT * s.speed * 0.85);
          if (progress <= 0 || progress >= 1.35) return;

          const x = (s.startX + progress * 1.45) * w;
          const y = s.startY * h + Math.sin(progress * Math.PI) * -40;
          const fade = Math.sin(Math.min(1, progress / 1.2) * Math.PI);

          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(s.angle);
          ctx.globalAlpha = globalAlpha * fade * 0.76;

          const grad = ctx.createLinearGradient(-s.width * 0.5, 0, s.width * 0.5, 0);
          if (s.hue === 'emerald') {
            grad.addColorStop(0, 'rgba(34, 197, 94, 0)');
            grad.addColorStop(0.45, 'rgba(134, 239, 172, 0.78)');
            grad.addColorStop(0.55, 'rgba(255, 255, 255, 0.94)');
            grad.addColorStop(1, 'rgba(16, 185, 129, 0)');
          } else if (s.hue === 'teal') {
            grad.addColorStop(0, 'rgba(45, 212, 191, 0)');
            grad.addColorStop(0.5, 'rgba(94, 234, 212, 0.74)');
            grad.addColorStop(1, 'rgba(16, 185, 129, 0)');
          } else {
            grad.addColorStop(0, 'rgba(139, 92, 246, 0)');
            grad.addColorStop(0.5, 'rgba(167, 139, 250, 0.7)');
            grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
          }

          ctx.fillStyle = grad;
          ctx.shadowColor = s.hue === 'violet' ? '#818cf8' : '#22c55e';
          ctx.shadowBlur = 22;
          const rx = -s.width * 0.5;
          const ry = -s.height * 0.5;
          const rw = s.width;
          const rh = s.height;
          const rad = Math.min(s.height * 0.5, rw * 0.5, rh * 0.5);
          ctx.beginPath();
          ctx.moveTo(rx + rad, ry);
          ctx.lineTo(rx + rw - rad, ry);
          ctx.quadraticCurveTo(rx + rw, ry, rx + rw, ry + rad);
          ctx.lineTo(rx + rw, ry + rh - rad);
          ctx.quadraticCurveTo(rx + rw, ry + rh, rx + rw - rad, ry + rh);
          ctx.lineTo(rx + rad, ry + rh);
          ctx.quadraticCurveTo(rx, ry + rh, rx, ry + rh - rad);
          ctx.lineTo(rx, ry + rad);
          ctx.quadraticCurveTo(rx, ry, rx + rad, ry);
          ctx.closePath();
          ctx.fill();

          ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.restore();
        });
      }

      // Signature horizontal anamorphic green lens flare (0.55s -> 1.7s)
      if (elapsed > 0.5 && elapsed < 1.9) {
        const peak = Math.exp(-Math.pow((elapsed - 0.94) / 0.28, 2));
        if (peak > 0.01) {
          ctx.save();
          ctx.globalAlpha = peak * 0.95;

          const flareW = Math.min(w * 0.9, 720);
          const streakGrad = ctx.createLinearGradient(cx - flareW * 0.5, cy, cx + flareW * 0.5, cy);
          streakGrad.addColorStop(0, 'rgba(16, 185, 129, 0)');
          streakGrad.addColorStop(0.25, 'rgba(74, 222, 128, 0.55)');
          streakGrad.addColorStop(0.5, 'rgba(236, 253, 245, 0.98)');
          streakGrad.addColorStop(0.75, 'rgba(74, 222, 128, 0.55)');
          streakGrad.addColorStop(1, 'rgba(16, 185, 129, 0)');

          ctx.fillStyle = streakGrad;
          ctx.fillRect(cx - flareW * 0.5, cy - 3.5, flareW, 7);

          const haloGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, 165 * peak + 42);
          haloGrad.addColorStop(0, 'rgba(255, 255, 255, 0.88)');
          haloGrad.addColorStop(0.3, 'rgba(74, 222, 128, 0.5)');
          haloGrad.addColorStop(1, 'rgba(16, 185, 129, 0)');
          ctx.fillStyle = haloGrad;
          ctx.beginPath();
          ctx.arc(cx, cy, 165 * peak + 42, 0, Math.PI * 2);
          ctx.fill();

          ctx.restore();
        }
      }

      // Crisp 4-point star-flare glints around locked category emblem
      flares.forEach((f) => {
        const glint = Math.exp(-Math.pow((elapsed - f.peakTime) / 0.36, 2));
        if (glint <= 0.03) return;
        const fx = cx + f.xOff;
        const fy = cy + f.yOff;
        ctx.save();
        ctx.globalAlpha = glint * 0.85;
        const rg = ctx.createRadialGradient(fx, fy, 1, fx, fy, f.r);
        rg.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
        rg.addColorStop(0.32, 'rgba(167, 243, 208, 0.55)');
        rg.addColorStop(1, 'rgba(16, 185, 129, 0)');
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(fx, fy, f.r, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(fx - f.r * 0.55, fy);
        ctx.lineTo(fx + f.r * 0.55, fy);
        ctx.moveTo(fx, fy - f.r * 0.55);
        ctx.lineTo(fx, fy + f.r * 0.55);
        ctx.stroke();
        ctx.restore();
      });

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [category, prefersReduced]);

  return (
    <AnimatePresence>
      {category && (
        <motion.div
          key={`cat-logo-splash-${category.id}-${category.name}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReduced ? 0.14 : 0.28, ease: EASE_PREMIUM }}
          onClick={onSkip}
          role="dialog"
          aria-modal="true"
          aria-label={category.name}
          className="fixed inset-0 z-[98] flex items-center justify-center bg-[#040711] overflow-hidden cursor-pointer select-none"
        >
          {/* Dynamic 3D Glass Refraction & Anamorphic Light-Sweep Canvas */}
          <canvas
            ref={canvasRef}
            className="absolute inset-0 w-full h-full pointer-events-none"
          />

          {/* Phase 1: Dramatic 3D Perspective Sweeping Chrome Category Typography */}
          <AnimatePresence>
            {!prefersReduced && phase === 'sweep' && (
              <motion.div
                key={`cat-sweep-${category.name}`}
                initial={{
                  opacity: 0,
                  scale: 1.75,
                  x: -85,
                  rotateY: -32,
                  rotateX: 14,
                  skewX: -12,
                  filter: 'blur(6px)',
                }}
                animate={{
                  opacity: [0, 0.92, 0.65, 0],
                  scale: [1.75, 1.2, 1.02, 0.92],
                  x: [-85, 0, 32, 85],
                  rotateY: [-32, -10, 8, 20],
                  rotateX: [14, 5, 0, -5],
                  skewX: [-12, -3, 0, 5],
                  filter: ['blur(6px)', 'blur(0px)', 'blur(1px)', 'blur(7px)'],
                }}
                transition={{ duration: 0.7, ease: EASE_PREMIUM }}
                style={{ perspective: 900 }}
                className="relative z-10 pointer-events-none text-center px-6"
              >
                <p className="font-display font-black text-3xl sm:text-5xl tracking-[0.14em] uppercase text-transparent bg-clip-text bg-gradient-to-r from-white via-[#6ee7b7] to-[#818cf8] drop-shadow-[0_0_28px_rgba(74,222,128,0.55)]">
                  {category.name}
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Phase 2 & 3: Sculpted Glass Rounded-Square Emblem cradling Category Logo */}
          <AnimatePresence>
            {(phase === 'flare' || phase === 'lockup') && (
              <motion.div
                key={`cat-emblem-${category.name}`}
                initial={
                  prefersReduced
                    ? { opacity: 1, scale: 1 }
                    : {
                        opacity: 0,
                        scale: 1.42,
                        rotateY: -20,
                        filter: 'blur(8px) brightness(1.75)',
                      }
                }
                animate={{
                  opacity: 1,
                  scale: 1,
                  rotateY: 0,
                  filter: 'blur(0px) brightness(1)',
                }}
                exit={{ opacity: 0, scale: 1.05 }}
                transition={{ duration: prefersReduced ? 0.16 : 0.56, ease: EASE_PREMIUM }}
                style={{ perspective: 1000 }}
                className="relative z-20 flex flex-col items-center justify-center pointer-events-none px-4 text-center"
              >
                {/* Rounded-Square 3D Bevelled Metallic-Glass Category Badge */}
                <div className="relative flex items-center justify-center mb-5">
                  <div className="absolute -inset-6 rounded-[40px] bg-[radial-gradient(circle,rgba(52,211,153,0.44),rgba(16,185,129,0.1)_55%,transparent_75%)] blur-xl pointer-events-none" />

                  <div className="relative w-36 h-36 sm:w-44 sm:h-44 rounded-[34px] p-[2.5px] bg-gradient-to-br from-[#a7f3d0] via-[#10b981] to-[#312e81] shadow-[0_20px_60px_rgba(16,185,129,0.45),inset_0_1px_1px_rgba(255,255,255,0.65)] overflow-hidden">
                    <div className="relative w-full h-full rounded-[31.5px] bg-gradient-to-b from-[#0a2f1d] via-[#061c12] to-[#040d18] flex items-center justify-center p-4 overflow-hidden">
                      <div className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/20 to-transparent pointer-events-none" />

                      {/* Crisp Sage-Circle Cradle matching Homepage Category Badge */}
                      <div className="relative w-28 h-28 sm:w-32 sm:h-32 rounded-full bg-[#dde7df] flex items-center justify-center shadow-[0_8px_24px_rgba(0,0,0,0.45)] overflow-hidden">
                        {resolvedIconType === 'herbs-img' && category.image ? (
                          <img
                            src={category.image}
                            alt={category.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover scale-115"
                          />
                        ) : resolvedIconType === 'nav-categories' ? (
                          <LayoutGrid className="w-[70px] h-[70px] sm:w-[80px] sm:h-[80px] text-[#234d36]" strokeWidth={1.7} />
                        ) : resolvedIconType === 'nav-remedies' ? (
                          <Leaf className="w-[70px] h-[70px] sm:w-[80px] sm:h-[80px] text-[#234d36]" strokeWidth={1.7} />
                        ) : resolvedIconType === 'nav-baskets' ? (
                          <ShoppingBag className="w-[70px] h-[70px] sm:w-[80px] sm:h-[80px] text-[#234d36]" strokeWidth={1.7} />
                        ) : resolvedIconType === 'nav-deals' ? (
                          <Tag className="w-[70px] h-[70px] sm:w-[80px] sm:h-[80px] text-[#234d36]" strokeWidth={1.7} />
                        ) : resolvedIconType === 'nav-videos' ? (
                          <Film className="w-[70px] h-[70px] sm:w-[80px] sm:h-[80px] text-[#234d36]" strokeWidth={1.7} />
                        ) : resolvedIconType === 'nav-consult' ? (
                          <Stethoscope className="w-[70px] h-[70px] sm:w-[80px] sm:h-[80px] text-[#234d36]" strokeWidth={1.7} />
                        ) : resolvedIconType === 'nav-blog' ? (
                          <BookOpen className="w-[70px] h-[70px] sm:w-[80px] sm:h-[80px] text-[#234d36]" strokeWidth={1.7} />
                        ) : resolvedIconType === 'nav-custom' ? (
                          <Sparkles className="w-[70px] h-[70px] sm:w-[80px] sm:h-[80px] text-[#234d36]" strokeWidth={1.7} />
                        ) : (
                          <CategoryIcon
                            type={resolvedIconType}
                            className="w-20 h-20 sm:w-22 sm:h-22 text-[#234d36]"
                          />
                        )}
                      </div>

                      {/* Diagonal specular glass sweep across the emblem */}
                      {!prefersReduced && (
                        <motion.div
                          initial={{ x: '-140%', skewX: -24 }}
                          animate={{ x: '220%', skewX: -24 }}
                          transition={{ duration: 0.85, delay: 0.14, ease: 'easeInOut' }}
                          className="absolute inset-y-0 w-14 bg-gradient-to-r from-transparent via-white/45 to-transparent pointer-events-none"
                        />
                      )}
                    </div>
                  </div>
                </div>

                {/* Engraved Metallic Category Title Lockup */}
                <motion.div
                  initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 10, letterSpacing: '0.28em' }}
                  animate={{ opacity: 1, y: 0, letterSpacing: '0.14em' }}
                  transition={{ delay: 0.12, duration: 0.5, ease: EASE_PREMIUM }}
                  className="space-y-1"
                >
                  <p className="font-display font-black text-xl sm:text-3xl uppercase tracking-[0.14em] text-transparent bg-clip-text bg-gradient-to-b from-white via-[#e2e8f0] to-[#94a3b8] drop-shadow-[0_4px_20px_rgba(74,222,128,0.35)]">
                    {category.name}
                  </p>
                  <p className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.36em] text-emerald-200/80">
                    KARAR MATAB · PURE UNANI HERBS
                  </p>
                  <div className="pt-2 inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-300/90">
                    <Volume2 className="w-3.5 h-3.5 text-[#4ade80] animate-pulse" />
                    <span>&ldquo;Opening {category.name}, Sir&rdquo;</span>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          <span className="absolute bottom-5 right-5 z-30 text-[11px] font-semibold tracking-wider uppercase text-white/50 hover:text-white/90 transition-colors">
            Tap anywhere to open →
          </span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
