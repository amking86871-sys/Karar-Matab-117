import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { Volume2 } from 'lucide-react';
import { speakWebsiteWelcomeGreeting } from './SearchHologramGreeting';

const EASE_OUT_EXPO = [0.22, 1, 0.36, 1] as const;

interface PlexusNode {
  baseAngle: number;
  baseRadius: number;
  heightOffset: number;
  speed: number;
  size: number;
  drift: number;
}

/**
 * Full-screen startup holographic intro matching the emerald HUD radar ->
 * rising green plexus wireframe particles -> top & bottom portal rings ->
 * bright center flash -> Karar Matab website logo holographic reveal.
 */
export function StartupHologramCurtain() {
  const prefersReduced = useReducedMotion();
  const [visible, setVisible] = useState(true);
  const [phase, setPhase] = useState<'hud' | 'beam' | 'flash' | 'logo'>('hud');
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
    if (prefersReduced) {
      setPhase('logo');
      const t = window.setTimeout(() => setVisible(false), 800);
      return () => window.clearTimeout(t);
    }

    const tBeam = window.setTimeout(() => setPhase('beam'), 1250);
    const tFlash = window.setTimeout(() => setPhase('flash'), 2150);
    const tLogo = window.setTimeout(() => setPhase('logo'), 2480);
    const tDone = window.setTimeout(() => setVisible(false), 4550);

    return () => {
      window.clearTimeout(tBeam);
      window.clearTimeout(tFlash);
      window.clearTimeout(tLogo);
      window.clearTimeout(tDone);
    };
  }, [prefersReduced]);

  useEffect(() => {
    if (!visible || prefersReduced) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const nodes: PlexusNode[] = Array.from({ length: 34 }, (_, i) => ({
      baseAngle: (i / 34) * Math.PI * 2 + (i % 3) * 0.4,
      baseRadius: 30 + (i % 6) * 28,
      heightOffset: (i % 7) / 7,
      speed: 0.45 + (i % 5) * 0.16,
      size: 1.8 + (i % 3) * 0.9,
      drift: (i % 2 === 0 ? 1 : -1) * (0.4 + (i % 4) * 0.2),
    }));

    const shards = Array.from({ length: 22 }, (_, i) => {
      const a = (i / 22) * Math.PI * 2;
      return {
        angle: a,
        dist: 90 + (i % 5) * 34,
        len: 14 + (i % 4) * 9,
      };
    });

    const startTime = performance.now();
    let rafId = 0;

    const drawHudDisc = (
      cx: number,
      cy: number,
      rx: number,
      ry: number,
      rot: number,
      alpha: number
    ) => {
      if (alpha <= 0.01) return;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(cx, cy);
      ctx.scale(1, ry / rx);

      // Outer concentric glow rings
      const ringRadii = [rx, rx * 0.82, rx * 0.64, rx * 0.44, rx * 0.24];
      ringRadii.forEach((r, idx) => {
        ctx.save();
        ctx.rotate(rot * (idx % 2 === 0 ? 1 : -1.25));
        ctx.strokeStyle = idx === 0 ? 'rgba(74, 222, 128, 0.55)' : 'rgba(34, 197, 94, 0.85)';
        ctx.lineWidth = idx === 1 ? 2.5 : idx === 3 ? 3 : 1.5;
        ctx.shadowColor = '#22c55e';
        ctx.shadowBlur = 14;
        if (idx % 2 === 1) {
          ctx.setLineDash([r * 0.38, r * 0.14, r * 0.22, r * 0.16]);
        } else if (idx === 2) {
          ctx.setLineDash([8, 10]);
        }
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      });

      // Radial HUD ticks
      ctx.save();
      ctx.rotate(-rot * 0.5);
      ctx.strokeStyle = 'rgba(134, 239, 172, 0.45)';
      ctx.lineWidth = 1.4;
      for (let t = 0; t < 24; t++) {
        const a = (t / 24) * Math.PI * 2;
        const r1 = rx * 0.5;
        const r2 = rx * (t % 3 === 0 ? 0.6 : 0.54);
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
        ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
        ctx.stroke();
      }
      ctx.restore();

      // Luminous central core
      const coreGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, rx * 0.35);
      coreGrad.addColorStop(0, 'rgba(187, 247, 208, 0.95)');
      coreGrad.addColorStop(0.4, 'rgba(34, 197, 94, 0.5)');
      coreGrad.addColorStop(1, 'rgba(34, 197, 94, 0)');
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(0, 0, rx * 0.35, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    };

    const render = (now: number) => {
      const elapsed = (now - startTime) / 1000; // seconds 0..4.5
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth || window.innerWidth;
      const h = canvas.clientHeight || window.innerHeight;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Deep dark navy-space backdrop matching the video
      const bgGrad = ctx.createRadialGradient(w * 0.5, h * 0.52, 20, w * 0.5, h * 0.52, Math.max(w, h) * 0.72);
      bgGrad.addColorStop(0, '#041a33');
      bgGrad.addColorStop(0.5, '#020b1b');
      bgGrad.addColorStop(1, '#010308');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      const cx = w * 0.5;
      const cy = h * 0.5;
      const baseRx = Math.min(w * 0.38, 280);
      const baseRy = baseRx * 0.24;
      const bottomY = cy + Math.min(h * 0.27, 175);
      const topY = cy - Math.min(h * 0.29, 185);

      // Bottom HUD fade-in and fade-out at the end
      const bottomAppear = Math.min(1, elapsed / 0.55);
      const endFade = elapsed > 3.55 ? Math.max(0, 1 - (elapsed - 3.55) / 0.75) : 1;
      const bottomAlpha = bottomAppear * endFade;

      // Subtle floor emerald aura
      if (bottomAlpha > 0.01) {
        ctx.save();
        ctx.globalAlpha = bottomAlpha * 0.55;
        const floorGlow = ctx.createRadialGradient(cx, bottomY, 8, cx, bottomY, baseRx * 1.15);
        floorGlow.addColorStop(0, 'rgba(34, 197, 94, 0.45)');
        floorGlow.addColorStop(0.6, 'rgba(16, 185, 129, 0.14)');
        floorGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = floorGlow;
        ctx.fillRect(0, bottomY - baseRx * 0.5, w, baseRx);
        ctx.restore();
      }

      drawHudDisc(cx, bottomY, baseRx, baseRy, elapsed * 0.9, bottomAlpha);

      // Top HUD ring (appears during beam convergence 1.35s -> 3.6s)
      const topAppear = elapsed > 1.3 ? Math.min(1, (elapsed - 1.3) / 0.55) : 0;
      const topAlpha = topAppear * endFade * 0.85;
      if (topAlpha > 0.01) {
        drawHudDisc(cx, topY, baseRx * 0.72, baseRy * 0.72, -elapsed * 1.1, topAlpha);
      }

      // Rising green particles + plexus wireframe constellations (0.35s -> 2.7s)
      if (elapsed > 0.3 && elapsed < 3.1) {
        const plexusAppear = Math.min(1, (elapsed - 0.3) / 0.5);
        const plexusFade = elapsed > 2.35 ? Math.max(0, 1 - (elapsed - 2.35) / 0.65) : 1;
        const pAlpha = plexusAppear * plexusFade;

        // Converging factor as it approaches center flash (~2.15s)
        const converge = elapsed > 1.35 ? Math.min(1, (elapsed - 1.35) / 0.85) : 0;

        const pts = nodes.map((n, i) => {
          const riseProgress = ((elapsed * n.speed * 0.45 + n.heightOffset) % 1);
          const angle = n.baseAngle + elapsed * n.drift;
          const rSpread = n.baseRadius * (1 - converge * 0.65) * (0.55 + Math.sin(riseProgress * Math.PI) * 0.55);
          const px = cx + Math.cos(angle) * rSpread;
          const yLow = bottomY - 10;
          const yHigh = cy - 60;
          const pyRaw = yLow - riseProgress * (yLow - yHigh);
          const py = pyRaw + (cy - pyRaw) * converge * 0.72;
          return { x: px, y: py, size: n.size, idx: i };
        });

        // Vertical light streaks
        ctx.save();
        ctx.globalAlpha = pAlpha * 0.42;
        pts.slice(0, 14).forEach((p, idx) => {
          const streakGrad = ctx.createLinearGradient(p.x, p.y - 44, p.x, p.y + 44);
          streakGrad.addColorStop(0, 'rgba(74, 222, 128, 0)');
          streakGrad.addColorStop(0.5, idx % 2 === 0 ? 'rgba(74, 222, 128, 0.75)' : 'rgba(52, 211, 153, 0.6)');
          streakGrad.addColorStop(1, 'rgba(74, 222, 128, 0)');
          ctx.strokeStyle = streakGrad;
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y - 44);
          ctx.lineTo(p.x, p.y + 44);
          ctx.stroke();
        });
        ctx.restore();

        // Plexus wireframe connecting lines
        ctx.save();
        ctx.strokeStyle = 'rgba(74, 222, 128, 0.55)';
        ctx.lineWidth = 1;
        ctx.shadowColor = '#22c55e';
        ctx.shadowBlur = 8;
        for (let i = 0; i < pts.length; i++) {
          for (let j = i + 1; j < pts.length; j++) {
            const dx = pts[i].x - pts[j].x;
            const dy = pts[i].y - pts[j].y;
            const d = Math.hypot(dx, dy);
            if (d < 85) {
              ctx.globalAlpha = pAlpha * (1 - d / 85) * 0.68;
              ctx.beginPath();
              ctx.moveTo(pts[i].x, pts[i].y);
              ctx.lineTo(pts[j].x, pts[j].y);
              ctx.stroke();
            }
          }
        }
        ctx.restore();

        // Glowing green particle dots
        ctx.save();
        ctx.globalAlpha = pAlpha;
        ctx.fillStyle = '#bbf7d0';
        ctx.shadowColor = '#22c55e';
        ctx.shadowBlur = 12;
        pts.forEach((p) => {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.restore();
      }

      // Vertical holographic portal beam & bright center energy flash (2.0s -> 2.85s)
      if (elapsed > 1.85 && elapsed < 3.1) {
        const flashPeak = Math.exp(-Math.pow((elapsed - 2.32) / 0.24, 2));
        if (flashPeak > 0.02) {
          ctx.save();
          ctx.globalAlpha = flashPeak;

          // Tall central vertical light pillar
          const pillarGrad = ctx.createLinearGradient(cx, topY, cx, bottomY);
          pillarGrad.addColorStop(0, 'rgba(74, 222, 128, 0)');
          pillarGrad.addColorStop(0.3, 'rgba(134, 239, 172, 0.75)');
          pillarGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.98)');
          pillarGrad.addColorStop(0.7, 'rgba(134, 239, 172, 0.75)');
          pillarGrad.addColorStop(1, 'rgba(74, 222, 128, 0)');
          ctx.fillStyle = pillarGrad;
          ctx.fillRect(cx - 18, topY, 36, bottomY - topY);

          // Intense radial white-emerald burst
          const burstR = 140 + flashPeak * 90;
          const burstGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, burstR);
          burstGrad.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
          burstGrad.addColorStop(0.22, 'rgba(167, 243, 208, 0.92)');
          burstGrad.addColorStop(0.55, 'rgba(34, 197, 94, 0.48)');
          burstGrad.addColorStop(1, 'rgba(34, 197, 94, 0)');
          ctx.fillStyle = burstGrad;
          ctx.beginPath();
          ctx.arc(cx, cy, burstR, 0, Math.PI * 2);
          ctx.fill();

          // Dispersing emerald wireframe shards
          ctx.strokeStyle = 'rgba(134, 239, 172, 0.85)';
          ctx.lineWidth = 1.5;
          const shardSpread = Math.max(0, (elapsed - 2.18) * 1.9);
          shards.forEach((s) => {
            const rStart = 20 + shardSpread * 40;
            const rEnd = rStart + s.len;
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(s.angle) * rStart, cy + Math.sin(s.angle) * rStart);
            ctx.lineTo(cx + Math.cos(s.angle) * rEnd, cy + Math.sin(s.angle) * rEnd);
            ctx.stroke();
          });

          ctx.restore();
        }
      }

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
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
          transition={{ duration: 0.48, ease: EASE_OUT_EXPO }}
          aria-hidden="true"
          className="fixed inset-0 z-[100] pointer-events-none flex items-center justify-center bg-[#01050d] overflow-hidden select-none"
        >
          {/* Animated 3D HUD Radar + Rising Green Plexus + Center Energy Flash Canvas */}
          <canvas
            ref={canvasRef}
            className="absolute inset-0 w-full h-full pointer-events-none"
          />

          {/* Holographic Karar Matab Website Logo Reveal (Replacing Character/Girl) */}
          <AnimatePresence>
            {(phase === 'logo' || phase === 'flash') && (
              <motion.div
                key="hologram-website-logo"
                initial={
                  prefersReduced
                    ? { opacity: 1, scale: 1 }
                    : { opacity: 0, scale: 0.45, y: 12, filter: 'brightness(2.2)' }
                }
                animate={{
                  opacity: 1,
                  scale: 1,
                  y: 0,
                  filter: 'brightness(1)',
                }}
                exit={{ opacity: 0, scale: 1.05 }}
                transition={{ duration: 0.55, ease: EASE_OUT_EXPO }}
                className="relative z-20 flex flex-col items-center justify-center pointer-events-none px-4"
              >
                {/* Emerald Holographic Aura Ring behind Logo */}
                <div className="relative flex items-center justify-center">
                  <motion.div
                    animate={
                      prefersReduced
                        ? undefined
                        : {
                            scale: [0.96, 1.04, 1],
                            opacity: [0.55, 0.85, 0.7],
                          }
                    }
                    transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
                    className="absolute -inset-6 rounded-full bg-[radial-gradient(circle,rgba(34,197,94,0.45),rgba(16,185,129,0.12)_55%,transparent_75%)] blur-md"
                  />

                  {/* Glowing Emerald Holographic Crest */}
                  <div className="relative w-32 h-32 sm:w-36 sm:h-36 rounded-full p-[3px] bg-gradient-to-b from-[#4ade80] via-[#22c55e] to-[#054223] shadow-[0_0_45px_rgba(34,197,94,0.65)] overflow-hidden">
                    <div className="relative w-full h-full rounded-full bg-white flex items-center justify-center p-4 overflow-hidden">
                      <img
                        src="/images/logo-leaf.png"
                        alt="Karar Matab Logo"
                        className="w-full h-full object-contain drop-shadow-[0_4px_12px_rgba(7,77,27,0.35)]"
                      />

                      {/* Holographic Scanline Shimmer Sweep across Logo */}
                      {!prefersReduced && (
                        <motion.div
                          initial={{ y: '-120%' }}
                          animate={{ y: '140%' }}
                          transition={{ duration: 0.85, delay: 0.15, ease: 'easeInOut' }}
                          className="absolute inset-x-0 h-10 bg-gradient-to-b from-transparent via-emerald-300/55 to-transparent -skew-y-6 pointer-events-none"
                        />
                      )}
                    </div>
                  </div>
                </div>

                {/* Stylized Neon-Emerald Banner Ribbon Matching the Video's Emblem Banner */}
                <motion.div
                  initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 14, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ delay: 0.18, duration: 0.45, ease: EASE_OUT_EXPO }}
                  className="-mt-3 relative z-10 px-6 py-2 -skew-x-6 rounded-lg bg-[#041d11]/95 border-2 border-[#4ade80] shadow-[0_0_28px_rgba(34,197,94,0.65)]"
                >
                  <p className="skew-x-6 font-display font-black text-xl sm:text-2xl tracking-[0.14em] uppercase text-white drop-shadow-[0_0_10px_rgba(74,222,128,0.85)] leading-none">
                    KARAR <span className="text-[#4ade80]">MATAB</span>
                  </p>
                  <p className="skew-x-6 text-[9.5px] font-bold tracking-[0.26em] uppercase text-emerald-200/90 mt-1 text-center">
                    PURE UNANI HERBAL CARE
                  </p>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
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
