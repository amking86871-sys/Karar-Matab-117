import React, { useEffect, useRef } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { Volume2 } from 'lucide-react';
import { EASE_PREMIUM } from './MotionPrimitives';

interface SearchHologramGreetingProps {
  isOpen: boolean;
  onComplete: () => void;
}

export const HOLOGRAM_GREETING_TEXT = 'Hello sir, I can help you';

const FEMALE_VOICE_HINT_RE =
  /\b(female|woman|girl|aria|jenny|ava|emma|michelle|ana|zira|hazel|susan|libby|sonia|natasha|clara|neerja|swara|heera|kalpana|samantha|victoria|karen|tessa|moira|fiona|serena|kate|allison|veena|nicky|kathy|shelley|sandy|flo|grandma)\b|google uk english female|(^|[-_])(sfg|iob|tpf|gba|gbc|ena|enc|aua|auc)([-_]|$)/i;

const GOOGLE_US_FEMALE_RE = /^google us english$/i;

const MALE_VOICE_EXCLUDE_RE =
  /\b(male|man|boy|david|mark|george|daniel|james|alex|fred|paul|richard|ryan|guy|christopher|eric|steffan|roger|thomas|oliver|rishi|aaron|arthur|bruce|lee|prabhat|hemant|ravi|brian|andrew|amit|william|liam|noah|benjamin|lucas|mason|ethan|jacob|michael|matthew|joshua|edward|albert|junior|ralph|reed|eddy|rocko|grandpa)\b|google uk english male|(^|[-_])(iom|iol|tpd|gbb|gbd|end|ene|aub|aud)([-_]|$)/i;

let cachedVoices: SpeechSynthesisVoice[] = [];
let activeSpeechToken = 0;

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

// Pre-warm speechSynthesis voice list immediately so browsers (Chrome/Edge) finish loading voices before Search is clicked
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

export const WEBSITE_WELCOME_VOICE_TEXT = 'Welcome to Karar Matab Website, Sir';

export function speakVoicePhrase(
  text: string,
  options?: {
    onStart?: () => void;
    onBlocked?: () => void;
  }
): { cancel: () => void } {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return { cancel: () => {} };
  }

  const token = ++activeSpeechToken;
  let cancelled = false;
  let started = false;
  let waitTimer: number | null = null;
  let blockCheckTimer: number | null = null;
  let onVoicesChanged: (() => void) | null = null;

  const cleanupListeners = () => {
    if (waitTimer !== null) {
      window.clearTimeout(waitTimer);
      waitTimer = null;
    }
    if (onVoicesChanged) {
      try {
        window.speechSynthesis.removeEventListener?.('voiceschanged', onVoicesChanged);
      } catch {
        // ignore
      }
      onVoicesChanged = null;
    }
  };

  const clearBlockTimer = () => {
    if (blockCheckTimer !== null) {
      window.clearTimeout(blockCheckTimer);
      blockCheckTimer = null;
    }
  };

  const speakNow = (voices: SpeechSynthesisVoice[]) => {
    if (cancelled || token !== activeSpeechToken) return;
    cleanupListeners();
    try {
      const synth = window.speechSynthesis;
      if (synth.speaking || synth.pending) {
        synth.cancel();
      }

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'en-US';
      utterance.rate = 0.95;
      utterance.volume = 1;

      const { voice, isVerifiedFemale, isMaleFallback } = pickBestFemaleEnglishVoice(voices);
      if (voice) {
        utterance.voice = voice;
        if (voice.lang) utterance.lang = voice.lang;
        // Clear bright feminine pitch; lift pitch higher if OS lacks an explicitly tagged female voice
        utterance.pitch = isVerifiedFemale ? 1.14 : isMaleFallback ? 1.6 : 1.45;
      } else {
        utterance.pitch = 1.48;
      }

      utterance.onstart = () => {
        started = true;
        clearBlockTimer();
        options?.onStart?.();
      };

      utterance.onerror = () => {
        if (!started && !cancelled) {
          clearBlockTimer();
          options?.onBlocked?.();
        }
      };

      synth.speak(utterance);
      if (synth.paused) {
        synth.resume();
      }

      if (options?.onBlocked) {
        blockCheckTimer = window.setTimeout(() => {
          if (!started && !cancelled && !synth.speaking) {
            try {
              synth.cancel();
            } catch {
              // ignore
            }
            options.onBlocked?.();
          }
        }, 550);
      }
    } catch {
      options?.onBlocked?.();
    }
  };

  try {
    const synth = window.speechSynthesis;
    const voices = refreshCachedVoices();

    if (voices.length > 0) {
      speakNow(voices);
    } else {
      // Wait briefly for Chromium/Edge to populate voices so it doesn't fall back to OS default male voice
      onVoicesChanged = () => {
        const loaded = refreshCachedVoices();
        if (loaded.length > 0) {
          speakNow(loaded);
        }
      };
      synth.addEventListener?.('voiceschanged', onVoicesChanged);
      waitTimer = window.setTimeout(() => {
        speakNow(refreshCachedVoices());
      }, 220);
    }

    return {
      cancel: () => {
        cancelled = true;
        cleanupListeners();
        clearBlockTimer();
        try {
          synth.cancel();
        } catch {
          // ignore
        }
      },
    };
  } catch {
    cleanupListeners();
    clearBlockTimer();
    return { cancel: () => {} };
  }
}

export function speakHologramGreeting(): { cancel: () => void } {
  return speakVoicePhrase(HOLOGRAM_GREETING_TEXT);
}

export function speakWebsiteWelcomeGreeting(options?: {
  onStart?: () => void;
  onBlocked?: () => void;
}): { cancel: () => void } {
  return speakVoicePhrase(WEBSITE_WELCOME_VOICE_TEXT, options);
}

export function playCategoryOpenChime() {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const tones = [
      { freq: 587.33, start: 0, dur: 0.16, peak: 0.08 },
      { freq: 880, start: 0.09, dur: 0.24, peak: 0.09 },
    ];

    for (const t of tones) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(t.freq, now + t.start);
      gain.gain.setValueAtTime(0.001, now + t.start);
      gain.gain.exponentialRampToValueAtTime(t.peak, now + t.start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + t.start + t.dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + t.start);
      osc.stop(now + t.start + t.dur + 0.02);
    }

    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 500);
  } catch {
    // Ignore audio context restrictions
  }
}

export function speakCategoryOpeningVoice(
  categoryName: string,
  options?: {
    onStart?: () => void;
    onBlocked?: () => void;
  }
): { cancel: () => void } {
  const spokenName = categoryName.replace(/\s*&\s*/g, ' and ').trim();
  return speakVoicePhrase(`Opening ${spokenName}, Sir`, options);
}

export function SearchHologramGreeting({
  isOpen,
  onComplete,
}: SearchHologramGreetingProps) {
  useEffect(() => {
    refreshCachedVoices();
  }, []);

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
