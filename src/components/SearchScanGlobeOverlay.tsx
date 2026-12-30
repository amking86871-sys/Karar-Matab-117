import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { EASE_PREMIUM } from './MotionPrimitives';

interface SearchScanGlobeOverlayProps {
  isOpen: boolean;
  queryLabel?: string;
}

interface GlobePoint {
  lat: number;
  lon: number;
}

const FEMALE_VOICE_HINT_RE =
  /\b(female|woman|girl|aria|jenny|ava|emma|michelle|ana|zira|hazel|susan|libby|sonia|natasha|clara|neerja|swara|heera|kalpana|samantha|victoria|karen|tessa|moira|fiona|serena|kate|allison|veena|nicky|kathy|shelley|sandy|flo|grandma)\b|google uk english female|(^|[-_])(sfg|iob|tpf|gba|gbc|ena|enc|aua|auc)([-_]|$)/i;

const GOOGLE_US_FEMALE_RE = /^google us english$/i;

const MALE_VOICE_EXCLUDE_RE =
  /\b(male|man|boy|david|mark|george|daniel|james|alex|fred|paul|richard|ryan|guy|christopher|eric|steffan|roger|thomas|oliver|rishi|aaron|arthur|bruce|lee|prabhat|hemant|ravi|brian|andrew|amit|william|liam|noah|benjamin|lucas|mason|ethan|jacob|michael|matthew|joshua|edward|albert|junior|ralph|reed|eddy|rocko|grandpa)\b|google uk english male|(^|[-_])(iom|iol|tpd|gbb|gbd|end|ene|aub|aud)([-_]|$)/i;

let cachedVoices: SpeechSynthesisVoice[] = [];

function refreshCachedVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return [];
  }
  try {
    const list = window.speechSynthesis.getVoices();
    if (list && list.length > 0) {
      cachedVoices = list;
    }
    return cachedVoices.length > 0 ? cachedVoices : list || [];
  } catch {
    return cachedVoices;
  }
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  refreshCachedVoices();
  try {
    window.speechSynthesis.addEventListener?.('voiceschanged', refreshCachedVoices);
  } catch {
    // ignore
  }
}

function pickBestFemaleEnglishVoice(voices: SpeechSynthesisVoice[]): {
  voice: SpeechSynthesisVoice | null;
  isVerifiedFemale: boolean;
  isMaleFallback: boolean;
} {
  if (!voices || voices.length === 0) {
    return { voice: null, isVerifiedFemale: false, isMaleFallback: false };
  }

  let bestVoice: SpeechSynthesisVoice | null = null;
  let bestScore = -Infinity;
  let bestIsFemale = false;
  let bestIsMale = false;

  for (const voice of voices) {
    const name = `${voice.name || ''} ${voice.voiceURI || ''}`;
    const lang = voice.lang || '';
    const isEnglish = /^en([-_]|$)/i.test(lang);
    const isMale = MALE_VOICE_EXCLUDE_RE.test(name);
    const isExplicitFemale = !isMale && FEMALE_VOICE_HINT_RE.test(name);
    const isGoogleUsFemale = !isMale && GOOGLE_US_FEMALE_RE.test((voice.name || '').trim());

    let score = 0;
    if (isEnglish) score += 500;
    if (isExplicitFemale) score += 300;
    else if (isGoogleUsFemale) score += 240;

    if (isMale) score -= 250;

    if (/^en[-_](US|GB|AU|CA|IN)/i.test(lang)) score += 20;
    if (/natural|neural|online|enhanced|premium/i.test(name)) score += 25;
    if (/google/i.test(voice.name || '')) score += 12;

    if (score > bestScore) {
      bestScore = score;
      bestVoice = voice;
      bestIsFemale = isExplicitFemale || isGoogleUsFemale;
      bestIsMale = isMale;
    }
  }

  return { voice: bestVoice, isVerifiedFemale: bestIsFemale, isMaleFallback: bestIsMale };
}

function speakSearchQuery(queryText: string) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  const cleanQ = queryText.trim();
  if (!cleanQ) return;

  try {
    const synth = window.speechSynthesis;
    if (synth.speaking || synth.pending) {
      synth.cancel();
    }

    const textToSpeak = `Searching for ${cleanQ}`;
    const utterance = new SpeechSynthesisUtterance(textToSpeak);
    utterance.lang = 'en-US';
    utterance.rate = 0.95;
    utterance.volume = 1;

    const voices = refreshCachedVoices();
    const { voice, isVerifiedFemale, isMaleFallback } = pickBestFemaleEnglishVoice(voices);
    if (voice) {
      utterance.voice = voice;
      if (voice.lang) utterance.lang = voice.lang;
      utterance.pitch = isVerifiedFemale ? 1.18 : isMaleFallback ? 1.65 : 1.5;
    } else {
      utterance.pitch = 1.52;
    }

    synth.speak(utterance);
    if (synth.paused) {
      synth.resume();
    }
  } catch {
    // ignore
  }
}

/**
 * Full-screen 3-second glowing cyan/blue 3D holographic globe scan overlay:
 * - Floating top halo ring + bright pole star
 * - 3D rotating sphere covered with sweeping luminous cyan filaments
 * - Karar Matab website logo hovering inside the holographic sphere core
 * - Bright horizontal laser scanner ring sweeping through the globe
 * - Searched item name + animated "Search ....." bar below the globe with Girl Voice speech synthesis
 */
export function SearchScanGlobeOverlay({
  isOpen,
  queryLabel = '',
}: SearchScanGlobeOverlayProps) {
  const prefersReduced = useReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [dotCount, setDotCount] = useState(1);
  const lastSpokenQueryRef = useRef<string>('');

  useEffect(() => {
    if (!isOpen) {
      setDotCount(1);
      lastSpokenQueryRef.current = '';
      return;
    }
    const q = queryLabel.trim();
    if (q && lastSpokenQueryRef.current !== q) {
      lastSpokenQueryRef.current = q;
      speakSearchQuery(q);
    }

    const id = window.setInterval(() => {
      setDotCount((d) => (d >= 5 ? 1 : d + 1));
    }, 260);
    return () => window.clearInterval(id);
  }, [isOpen, queryLabel]);

  useEffect(() => {
    if (!isOpen) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const filaments: GlobePoint[][] = [];
    for (let f = 0; f < 16; f++) {
      const chain: GlobePoint[] = [];
      const baseLat = ((f % 7) - 3) * 0.34;
      const startLon = (f / 16) * Math.PI * 2;
      const steps = 28;
      for (let s = 0; s < steps; s++) {
        const t = s / (steps - 1);
        const lon = startLon + t * 2.2 + Math.sin(t * 6 + f) * 0.24;
        const lat = Math.max(
          -1.42,
          Math.min(1.42, baseLat + Math.sin(t * 4.5 + f * 1.3) * 0.48 + Math.cos(t * 9 + f) * 0.14)
        );
        chain.push({ lat, lon });
      }
      filaments.push(chain);
    }

    for (let b = 0; b < 12; b++) {
      const chain: GlobePoint[] = [];
      const baseLon = (b / 12) * Math.PI * 2 + 0.25;
      const steps = 18;
      for (let s = 0; s < steps; s++) {
        const t = s / (steps - 1);
        const lat = -1.25 + t * 2.5;
        const lon = baseLon + Math.sin(t * 5 + b * 1.7) * 0.38;
        chain.push({ lat, lon });
      }
      filaments.push(chain);
    }

    const sparkles = Array.from({ length: 52 }, (_, i) => ({
      angle: (i / 52) * Math.PI * 2,
      radFactor: 0.32 + ((i * 13) % 10) * 0.072,
      speed: 0.7 + (i % 5) * 0.25,
      size: 1.1 + (i % 3) * 0.7,
      offset: (i % 11) / 11,
    }));

    const start = performance.now();
    let rafId = 0;

    const render = (now: number) => {
      const elapsed = (now - start) / 1000;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth || window.innerWidth;
      const h = canvas.clientHeight || window.innerHeight;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      ctx.fillStyle = '#020408';
      ctx.fillRect(0, 0, w, h);

      const cx = w * 0.5;
      const cy = h * 0.49;
      const radius = Math.max(106, Math.min(w, h) * 0.235);

      const atmoGrad = ctx.createRadialGradient(cx, cy - radius * 0.72, 10, cx, cy, radius * 2.15);
      atmoGrad.addColorStop(0, 'rgba(125, 211, 252, 0.38)');
      atmoGrad.addColorStop(0.35, 'rgba(14, 165, 233, 0.16)');
      atmoGrad.addColorStop(0.75, 'rgba(2, 132, 199, 0.04)');
      atmoGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = atmoGrad;
      ctx.fillRect(0, 0, w, h);

      const groundY = cy + radius * 1.48;
      ctx.save();
      ctx.translate(cx, groundY);
      ctx.scale(1, 0.28);
      const groundGlow = ctx.createRadialGradient(0, 0, 12, 0, 0, radius * 1.45);
      groundGlow.addColorStop(0, 'rgba(56, 189, 248, 0.24)');
      groundGlow.addColorStop(0.55, 'rgba(14, 165, 233, 0.08)');
      groundGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = groundGlow;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 1.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const scanProgress = prefersReduced
        ? 0.25
        : (1 - Math.cos(elapsed * Math.PI * 1.35)) * 0.5;
      const scanY = cy - radius * 1.05 + scanProgress * (radius * 2.1);

      ctx.save();
      const sphereGrad = ctx.createRadialGradient(
        cx,
        cy - radius * 0.35,
        radius * 0.1,
        cx,
        cy,
        radius
      );
      sphereGrad.addColorStop(0, 'rgba(14, 116, 144, 0.18)');
      sphereGrad.addColorStop(0.75, 'rgba(2, 16, 32, 0.74)');
      sphereGrad.addColorStop(1, 'rgba(56, 189, 248, 0.28)');
      ctx.fillStyle = sphereGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(125, 211, 252, 0.4)';
      ctx.lineWidth = 1.6;
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 14;
      ctx.stroke();
      ctx.restore();

      const rotLon = prefersReduced ? 0.3 : elapsed * 0.72;
      const tilt = 0.22;
      const cosTilt = Math.cos(tilt);
      const sinTilt = Math.sin(tilt);

      const project = (lat: number, lon: number) => {
        const l = lon + rotLon;
        const x0 = Math.cos(lat) * Math.sin(l);
        const y0 = Math.sin(lat);
        const z0 = Math.cos(lat) * Math.cos(l);

        const y1 = y0 * cosTilt - z0 * sinTilt;
        const z1 = y0 * sinTilt + z0 * cosTilt;

        return {
          x: cx + x0 * radius,
          y: cy - y1 * radius,
          z: z1,
        };
      };

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, radius - 1, 0, Math.PI * 2);
      ctx.clip();

      filaments.forEach((chain) => {
        for (let i = 0; i < chain.length - 1; i++) {
          const p1 = project(chain[i].lat, chain[i].lon);
          const p2 = project(chain[i + 1].lat, chain[i + 1].lon);
          if (p1.z < -0.18 && p2.z < -0.18) continue;

          const frontDepth = Math.max(0, (p1.z + p2.z) * 0.5 + 0.35);
          const distToScan = Math.abs((p1.y + p2.y) * 0.5 - scanY);
          const scanBoost = Math.exp(-Math.pow(distToScan / (radius * 0.34), 2));

          ctx.strokeStyle =
            scanBoost > 0.42
              ? `rgba(224, 242, 254, ${Math.min(1, 0.45 + scanBoost * 0.55)})`
              : `rgba(56, 189, 248, ${Math.min(0.92, frontDepth * 0.55 + 0.16)})`;
          ctx.lineWidth = 1.0 + scanBoost * 1.9;
          ctx.shadowColor = scanBoost > 0.42 ? '#e0f2fe' : '#38bdf8';
          ctx.shadowBlur = 7 + scanBoost * 12;

          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.stroke();
        }
      });

      ctx.shadowBlur = 6;
      for (let latDeg = -60; latDeg <= 60; latDeg += 30) {
        const lat = (latDeg * Math.PI) / 180;
        const pyCenter = cy - Math.sin(lat) * radius * cosTilt;
        const scanNear = Math.exp(-Math.pow((pyCenter - scanY) / (radius * 0.4), 2));
        ctx.strokeStyle = `rgba(125, 211, 252, ${0.1 + scanNear * 0.34})`;
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        for (let step = 0; step <= 36; step++) {
          const lon = (step / 36) * Math.PI * 2;
          const pt = project(lat, lon);
          if (step === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        }
        ctx.stroke();
      }

      const sliceBand = ctx.createLinearGradient(0, scanY - 26, 0, scanY + 26);
      sliceBand.addColorStop(0, 'rgba(56, 189, 248, 0)');
      sliceBand.addColorStop(0.5, 'rgba(186, 230, 253, 0.65)');
      sliceBand.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = sliceBand;
      ctx.fillRect(cx - radius, scanY - 26, radius * 2, 52);

      ctx.restore();

      const dyNorm = Math.max(-1, Math.min(1, (scanY - cy) / (radius * 1.05)));
      const sliceWidthFactor = Math.sqrt(Math.max(0.24, 1 - dyNorm * dyNorm * 0.7));
      const ringRx = radius * 1.24 * sliceWidthFactor;
      const ringRy = ringRx * 0.21;

      ctx.save();
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.96)';
      ctx.lineWidth = 3.2;
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 22;
      ctx.beginPath();
      ctx.ellipse(cx, scanY, ringRx, ringRy, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
      ctx.lineWidth = 8;
      ctx.shadowBlur = 28;
      ctx.beginPath();
      ctx.ellipse(cx, scanY, ringRx, ringRy, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      if (!prefersReduced) {
        ctx.save();
        ctx.fillStyle = '#e0f2fe';
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 10;
        sparkles.forEach((sp, i) => {
          const sx = cx + Math.cos(sp.angle + elapsed * sp.speed) * radius * sp.radFactor;
          const sy =
            scanY + Math.sin(elapsed * 2.5 + sp.offset * 6) * 26 + (i % 2 === 0 ? -12 : 12);
          ctx.globalAlpha = 0.25 + 0.6 * Math.abs(Math.sin(elapsed * 3 + i));
          ctx.beginPath();
          ctx.arc(sx, sy, sp.size, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.restore();
      }

      const haloY = cy - radius * 1.24;
      const haloRx = radius * 0.56;
      const haloRy = haloRx * 0.24;

      ctx.save();
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.92)';
      ctx.lineWidth = 2.4;
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.ellipse(cx, haloY, haloRx, haloRy, 0, 0, Math.PI * 2);
      ctx.stroke();

      const starGrad = ctx.createRadialGradient(cx, haloY, 1, cx, haloY, 22);
      starGrad.addColorStop(0, 'rgba(255, 255, 255, 1)');
      starGrad.addColorStop(0.28, 'rgba(186, 230, 253, 0.95)');
      starGrad.addColorStop(0.65, 'rgba(56, 189, 248, 0.42)');
      starGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = starGrad;
      ctx.beginPath();
      ctx.arc(cx, haloY, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(render);
      }
    };

    rafId = window.requestAnimationFrame(render);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [isOpen, prefersReduced]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="search-scan-globe-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.28, ease: EASE_PREMIUM }}
          aria-live="polite"
          className="fixed inset-0 z-[110] bg-[#020408] flex flex-col items-center justify-end pb-10 overflow-hidden select-none"
        >
          <canvas
            ref={canvasRef}
            className="absolute inset-0 w-full h-full pointer-events-none"
          />

          {/* Website Logo Floating at Center of the 3D Hologram Globe */}
          <motion.div
            initial={prefersReduced ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.65 }}
            animate={
              prefersReduced
                ? { opacity: 1, scale: 1 }
                : { opacity: 1, scale: [0.96, 1.03, 0.98] }
            }
            transition={
              prefersReduced
                ? { duration: 0.25 }
                : {
                    opacity: { duration: 0.4, ease: EASE_PREMIUM },
                    scale: { duration: 2.2, repeat: Infinity, ease: 'easeInOut' },
                  }
            }
            style={{ top: '49%' }}
            className="pointer-events-none absolute left-1/2 -translate-x-1/2 -translate-y-1/2 z-10 flex flex-col items-center justify-center"
          >
            <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-full p-[2.5px] bg-gradient-to-b from-sky-300 via-cyan-400 to-emerald-500 shadow-[0_0_34px_rgba(56,189,248,0.65)]">
              <div className="relative w-full h-full rounded-full bg-white flex items-center justify-center p-3 overflow-hidden">
                <img
                  src="/assets/aistudio/6e2ae29e-fa1a-4cb9-b228-ae8edc3fa0e3_f3d29f58.png"
                  alt="Karar Matab Logo"
                  className="w-full h-full object-contain mix-blend-multiply drop-shadow-[0_3px_10px_rgba(7,77,27,0.35)]"
                />
                {!prefersReduced && (
                  <motion.div
                    initial={{ y: '-120%' }}
                    animate={{ y: '140%' }}
                    transition={{ duration: 1.35, repeat: Infinity, ease: 'easeInOut' }}
                    className="absolute inset-x-0 h-6 bg-gradient-to-b from-transparent via-sky-300/55 to-transparent -skew-y-6"
                  />
                )}
              </div>
            </div>
            <span className="mt-2 px-2.5 py-0.5 rounded-full bg-[#031326]/85 border border-sky-400/50 text-[10px] font-display font-extrabold tracking-[0.16em] uppercase text-sky-100 shadow-[0_0_16px_rgba(56,189,248,0.45)]">
              Karar Matab
            </span>
          </motion.div>

          {/* Searched Product / Query Name + Animated "Search ....." Inside Glowing Cyan Bar Below Globe */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="relative z-10 w-full max-w-[460px] px-4"
          >
            <div className="relative flex items-center justify-center gap-2.5 px-6 py-2.5 rounded-full bg-gradient-to-r from-[#020c18]/80 via-[#072642]/90 to-[#020c18]/80 border border-sky-400/40 shadow-[0_0_32px_rgba(56,189,248,0.28)] backdrop-blur-xs">
              <span className="text-sm sm:text-base font-display font-extrabold text-white tracking-wide truncate max-w-[260px] drop-shadow-[0_0_10px_rgba(125,211,252,0.75)]">
                {queryLabel.trim() || 'Karar Matab'}
              </span>
              <span aria-hidden="true" className="text-sky-400/70 font-bold">
                ·
              </span>
              <span className="text-xs sm:text-sm font-bold tracking-wider uppercase text-sky-300 whitespace-nowrap tabular-nums min-w-[92px] text-left">
                Search{'.'.repeat(dotCount)}
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
