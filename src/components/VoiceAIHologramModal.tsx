import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import {
  Eye,
  Loader2,
  Mic,
  MicOff,
  Send,
  ShoppingCart,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { Product, formatStorePrice } from '../data/products';
import type { StoreLanguage } from '../i18n/translations';
import { useVoiceSearch } from '../hooks/useVoiceSearch';
import { speakVoicePhrase } from './SearchHologramGreeting';
import { EASE_PREMIUM } from './MotionPrimitives';

export type VoiceAIStagePhase = 'listening' | 'thinking' | 'speaking' | 'idle';

export interface VoiceAIExchange {
  userText: string;
  assistantText: string;
  suggestedProductIds: string[];
}

interface VoiceAIHologramModalProps {
  isOpen: boolean;
  mode?: 'assistant' | 'search';
  catalog: Product[];
  currency: 'PKR' | 'USD' | 'AED';
  language: StoreLanguage;
  cartIds?: string[];
  onClose: () => void;
  onSearchSubmit?: (query: string) => void;
  onOpenProduct?: (product: Product) => void;
  onAddToCart?: (product: Product) => void;
  onExchangeComplete?: (exchange: VoiceAIExchange) => void;
}

function buildLocalCatalogFallback(
  query: string,
  catalog: Product[],
  language: StoreLanguage
): VoiceAIExchange {
  const tokens = query
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 3);

  const scored = catalog
    .map((p) => {
      const hay = `${p.name} ${p.category} ${p.subtitle || ''} ${p.description} ${(p.benefits || []).join(' ')}`.toLowerCase();
      let score = 0;
      for (const tok of tokens) {
        if (hay.includes(tok)) score += 1;
      }
      return { product: p, score };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((item) => item.product);

  const picks = scored.length > 0 ? scored : catalog.slice(0, 2);
  const names = picks.map((p) => p.name).join(', ');
  const reply =
    language === 'ur'
      ? `Karar Matab ke mutabiq aap ke liye behtareen Unani remedies yeh hain: ${names}. Mazeed maloomat ke liye kisi bhi product par click karen.`
      : `Based on your voice request, I found these pure Unani remedies at Karar Matab: ${names}. You can view details or add them directly to your cart.`;

  return {
    userText: query,
    assistantText: reply,
    suggestedProductIds: picks.map((p) => p.id),
  };
}

function unlockSpeechSynthesis(): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.getVoices();
    if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
    }
  } catch {
    // ignore browser audio unlock errors
  }
}

const VOICE_QUICK_PROMPTS_EN = [
  'Best joint pain oil',
  'Pure Himalayan Shilajit',
  'Piles & gut relief',
  'Immunity booster',
];

const VOICE_QUICK_PROMPTS_UR = [
  'Jodon ke dard ka oil',
  'Pure Shilajit dikhayein',
  'Piles aur pait ka ilaj',
  'Taqat aur immunity',
];

export const VoiceAIHologramModal: React.FC<VoiceAIHologramModalProps> = ({
  isOpen,
  mode = 'assistant',
  catalog,
  currency,
  language,
  cartIds = [],
  onClose,
  onSearchSubmit,
  onOpenProduct,
  onAddToCart,
  onExchangeComplete,
}) => {
  const prefersReduced = useReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [phase, setPhase] = useState<VoiceAIStagePhase>('listening');
  const [manualInput, setManualInput] = useState('');
  const [spokenQuery, setSpokenQuery] = useState('');
  const [replyText, setReplyText] = useState('');
  const [suggestedIds, setSuggestedIds] = useState<string[]>([]);
  const [isMuted, setIsMuted] = useState(false);

  const phaseRef = useRef<VoiceAIStagePhase>('listening');
  phaseRef.current = phase;

  const speechHandleRef = useRef<{ cancel: () => void } | null>(null);
  const submittedTranscriptRef = useRef(false);
  const queryLockRef = useRef(false);
  const thinkingTimerRef = useRef<number | null>(null);

  const productMap = useMemo(() => {
    const map = new Map<string, Product>();
    for (const p of catalog) map.set(p.id, p);
    return map;
  }, [catalog]);

  const suggestedProducts = useMemo(
    () => suggestedIds.map((id) => productMap.get(id)).filter((p): p is Product => Boolean(p)),
    [suggestedIds, productMap]
  );

  const speakText = useCallback(
    (text: string) => {
      speechHandleRef.current?.cancel();
      if (isMuted || !text.trim()) return;
      speechHandleRef.current = speakVoicePhrase(text, {
        onStart: () => {
          if (phaseRef.current === 'speaking') return;
          setPhase('speaking');
        },
      });
    },
    [isMuted]
  );

  const runVoiceQueryRef = useRef<(rawQuery: string) => void>(() => {});

  const {
    isRecording,
    interimTranscript,
    voiceNote,
    analyser,
    startRecording,
    stopRecording,
  } = useVoiceSearch({
    lang: language,
    onTranscript: (transcript, isFinal) => {
      setSpokenQuery(transcript);
      if (isFinal && transcript.trim() && !submittedTranscriptRef.current) {
        submittedTranscriptRef.current = true;
        stopRecording();
        runVoiceQueryRef.current(transcript.trim());
      }
    },
  });

  const runVoiceQuery = useCallback(
    async (rawQuery: string) => {
      const q = rawQuery.trim();
      if (!q || queryLockRef.current) return;
      queryLockRef.current = true;
      submittedTranscriptRef.current = true;
      stopRecording();

      setSpokenQuery(q);
      setReplyText('');
      setSuggestedIds([]);
      setPhase('thinking');

      if (mode === 'search' && onSearchSubmit) {
        speakText(`Searching Karar Matab for ${q}`);
        thinkingTimerRef.current = window.setTimeout(() => {
          queryLockRef.current = false;
          onClose();
          onSearchSubmit(q);
        }, 1650);
        return;
      }

      try {
        const lightweightCatalog = catalog.slice(0, 55).map((p) => ({
          id: p.id,
          name: p.name,
          category: p.category,
          price: p.price,
          stock: p.stock ?? 25,
          benefits: (p.benefits || []).slice(0, 3),
          description: (p.shortDescription || p.description || '').slice(0, 90),
        }));

        const res = await fetch('/api/ai/assistant', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: [{ role: 'user', text: q }],
            language,
            cartIds,
            catalog: lightweightCatalog,
          }),
        });

        const data = (await res.json().catch(() => ({}))) as {
          reply?: string;
          suggestedProductIds?: string[];
        };

        let exchange: VoiceAIExchange;
        if (res.ok && data.reply) {
          exchange = {
            userText: q,
            assistantText: data.reply,
            suggestedProductIds: Array.isArray(data.suggestedProductIds)
              ? data.suggestedProductIds
              : [],
          };
        } else {
          exchange = buildLocalCatalogFallback(q, catalog, language);
        }

        // Let the 3D Globe / Optical Iris phase shine briefly for smooth visual pacing
        thinkingTimerRef.current = window.setTimeout(() => {
          setReplyText(exchange.assistantText);
          setSuggestedIds(exchange.suggestedProductIds);
          setPhase('speaking');
          speakText(exchange.assistantText);
          onExchangeComplete?.(exchange);
          queryLockRef.current = false;
        }, 950);
      } catch {
        const fallback = buildLocalCatalogFallback(q, catalog, language);
        thinkingTimerRef.current = window.setTimeout(() => {
          setReplyText(fallback.assistantText);
          setSuggestedIds(fallback.suggestedProductIds);
          setPhase('speaking');
          speakText(fallback.assistantText);
          onExchangeComplete?.(fallback);
          queryLockRef.current = false;
        }, 850);
      }
    },
    [
      cartIds,
      catalog,
      language,
      mode,
      onClose,
      onExchangeComplete,
      onSearchSubmit,
      speakText,
      stopRecording,
    ]
  );

  runVoiceQueryRef.current = runVoiceQuery;

  // Start voice recording automatically when modal opens
  useEffect(() => {
    if (!isOpen) {
      if (thinkingTimerRef.current !== null) {
        window.clearTimeout(thinkingTimerRef.current);
        thinkingTimerRef.current = null;
      }
      speechHandleRef.current?.cancel();
      stopRecording();
      queryLockRef.current = false;
      submittedTranscriptRef.current = false;
      return;
    }

    submittedTranscriptRef.current = false;
    queryLockRef.current = false;
    setSpokenQuery('');
    setReplyText('');
    setSuggestedIds([]);
    setManualInput('');
    setPhase('listening');
    void startRecording();

    return () => {
      if (thinkingTimerRef.current !== null) {
        window.clearTimeout(thinkingTimerRef.current);
        thinkingTimerRef.current = null;
      }
      speechHandleRef.current?.cancel();
      stopRecording();
    };
  }, [isOpen, startRecording, stopRecording]);

  // Close with Escape / Android TV back key
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const handleRestartListening = () => {
    unlockSpeechSynthesis();
    if (thinkingTimerRef.current !== null) {
      window.clearTimeout(thinkingTimerRef.current);
      thinkingTimerRef.current = null;
    }
    speechHandleRef.current?.cancel();
    queryLockRef.current = false;
    submittedTranscriptRef.current = false;
    setSpokenQuery('');
    setReplyText('');
    setSuggestedIds([]);
    setPhase('listening');
    void startRecording();
  };

  // High-DPI 3D Holographic AI Head + Globe + Optical Iris Canvas Engine
  useEffect(() => {
    if (!isOpen) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const freqData = analyser ? new Uint8Array(analyser.frequencyBinCount) : null;
    const sparks = Array.from({ length: 44 }, (_, i) => ({
      angle: (i / 44) * Math.PI * 2,
      rad: 0.25 + ((i * 19) % 10) * 0.085,
      speed: 0.45 + (i % 6) * 0.18,
      yBias: ((i % 9) - 4) * 0.14,
      size: 1.1 + (i % 3) * 0.75,
    }));

    const startTime = performance.now();
    let rafId = 0;

    const render = (now: number) => {
      const elapsed = (now - startTime) / 1000;
      const currentPhase = phaseRef.current;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth || 640;
      const h = canvas.clientHeight || 380;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Measure real-time mic / synthetic speaking energy (0 -> 1)
      let audioEnergy = 0;
      if (currentPhase === 'listening') {
        if (analyser && freqData) {
          analyser.getByteFrequencyData(freqData);
          let sum = 0;
          const sampleCount = Math.min(freqData.length, 32);
          for (let i = 0; i < sampleCount; i++) {
            sum += freqData[i];
          }
          audioEnergy = Math.min(1, (sum / (sampleCount * 255)) * 2.4);
        } else {
          // Android LCDs & kiosk browsers use native SpeechRecognition without dual mic lock
          audioEnergy = 0.2 + 0.14 * Math.abs(Math.sin(elapsed * 4.2));
        }
      } else if (currentPhase === 'speaking') {
        audioEnergy =
          0.35 +
          0.32 * Math.abs(Math.sin(elapsed * 7.2)) +
          0.2 * Math.abs(Math.sin(elapsed * 13.4));
      } else if (currentPhase === 'thinking') {
        audioEnergy = 0.45 + 0.2 * Math.sin(elapsed * 5.0);
      } else {
        audioEnergy = 0.12 + 0.06 * Math.sin(elapsed * 2.2);
      }

      // 1. Deep dark obsidian-cyan sci-fi chamber backdrop
      const bg = ctx.createRadialGradient(w * 0.5, h * 0.48, 16, w * 0.5, h * 0.5, Math.max(w, h) * 0.76);
      bg.addColorStop(0, '#072a4f');
      bg.addColorStop(0.45, '#031326');
      bg.addColorStop(1, '#01050d');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      const cx = w * 0.5;
      const baseY = h * 0.85;
      const baseRx = Math.min(w * 0.34, 195);
      const baseRy = baseRx * 0.24;

      // Subtle holographic chamber grid lines on left & right wings
      ctx.save();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.12)';
      ctx.lineWidth = 1;
      for (let side = -1; side <= 1; side += 2) {
        const px = cx + side * Math.min(w * 0.36, 250);
        const py = h * 0.24;
        ctx.strokeRect(px - 42, py, 84, 118);
        for (let row = 0; row < 5; row++) {
          const lineW = 24 + ((row * 17) % 44);
          ctx.fillStyle =
            row % 2 === 0
              ? `rgba(56, 189, 248, ${0.18 + audioEnergy * 0.25})`
              : 'rgba(125, 211, 252, 0.12)';
          ctx.fillRect(px - 32, py + 16 + row * 19, lineW, 4);
        }
      }
      ctx.restore();

      // 2. Spinning Concentric Cyan Laser Projector Base Disc (matching 00:03–00:07)
      ctx.save();
      ctx.translate(cx, baseY);
      ctx.scale(1, baseRy / baseRx);

      const emitterGlow = ctx.createRadialGradient(0, 0, 4, 0, 0, baseRx * 1.15);
      emitterGlow.addColorStop(0, `rgba(224, 242, 254, ${0.7 + audioEnergy * 0.28})`);
      emitterGlow.addColorStop(0.32, 'rgba(56, 189, 248, 0.42)');
      emitterGlow.addColorStop(0.75, 'rgba(14, 165, 233, 0.12)');
      emitterGlow.addColorStop(1, 'rgba(2, 132, 199, 0)');
      ctx.fillStyle = emitterGlow;
      ctx.beginPath();
      ctx.arc(0, 0, baseRx * 1.15, 0, Math.PI * 2);
      ctx.fill();

      [1, 0.82, 0.62, 0.42, 0.24].forEach((factor, idx) => {
        const r = baseRx * factor;
        ctx.save();
        ctx.rotate((prefersReduced ? 0 : elapsed) * (idx % 2 === 0 ? 0.85 : -1.15));
        ctx.strokeStyle =
          idx === 1
            ? 'rgba(186, 230, 253, 0.88)'
            : `rgba(56, 189, 248, ${0.42 + (idx === 3 ? 0.35 : 0.18)})`;
        ctx.lineWidth = idx === 1 || idx === 3 ? 2.4 : 1.3;
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 14;
        if (idx === 0) ctx.setLineDash([r * 0.4, r * 0.14, r * 0.2, r * 0.14]);
        if (idx === 2) ctx.setLineDash([r * 0.26, r * 0.16]);
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      });
      ctx.restore();

      // Upward Volumetric Hologram Cone Beam
      ctx.save();
      const cone = ctx.createLinearGradient(cx, baseY, cx, h * 0.08);
      cone.addColorStop(0, `rgba(186, 230, 253, ${0.46 + audioEnergy * 0.25})`);
      cone.addColorStop(0.38, 'rgba(56, 189, 248, 0.18)');
      cone.addColorStop(1, 'rgba(14, 165, 233, 0)');
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.moveTo(cx - 24, baseY);
      ctx.lineTo(cx + 24, baseY);
      ctx.lineTo(cx + baseRx * 1.12, h * 0.08);
      ctx.lineTo(cx - baseRx * 1.12, h * 0.08);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Audio-reactive holographic equalizer pillars rising from the disc
      ctx.save();
      const pillarCount = 26;
      for (let i = 0; i < pillarCount; i++) {
        const norm = (i / (pillarCount - 1)) * 2 - 1;
        const px = cx + norm * baseRx * 0.82;
        const wave = Math.sin(elapsed * 6.5 + i * 0.65) * 0.5 + 0.5;
        const barH = (8 + (1 - Math.abs(norm) * 0.55) * (18 + audioEnergy * 42) * wave);
        const grad = ctx.createLinearGradient(px, baseY, px, baseY - barH);
        grad.addColorStop(0, 'rgba(186, 230, 253, 0.88)');
        grad.addColorStop(1, 'rgba(56, 189, 248, 0.08)');
        ctx.fillStyle = grad;
        ctx.fillRect(px - 2, baseY - barH, 4, barH);
      }
      ctx.restore();

      // 3. CENTERPIECE HOLOGRAM BY PHASE
      if (currentPhase === 'thinking') {
        // PHASE 2: 3D Rotating Holographic Globe + Optical HUD Eye Reticle (matching 00:02–00:05)
        const globeCy = h * 0.42;
        const globeR = Math.min(w, h) * 0.23;

        // Rising holographic cityscape/data bars from base to globe
        ctx.save();
        for (let b = -6; b <= 6; b++) {
          const bx = cx + b * (globeR * 0.17);
          const bh = 18 + Math.abs(Math.sin(elapsed * 3.4 + b * 0.9)) * 42;
          ctx.fillStyle = 'rgba(125, 211, 252, 0.34)';
          ctx.strokeStyle = 'rgba(186, 230, 253, 0.65)';
          ctx.lineWidth = 1;
          ctx.fillRect(bx - 5, baseY - bh - 12, 10, bh);
          ctx.strokeRect(bx - 5, baseY - bh - 12, 10, bh);
        }
        ctx.restore();

        // 3D Wireframe Globe
        ctx.save();
        const rot = prefersReduced ? 0.3 : elapsed * 1.15;
        const sGrad = ctx.createRadialGradient(cx, globeCy - globeR * 0.3, 6, cx, globeCy, globeR);
        sGrad.addColorStop(0, 'rgba(125, 211, 252, 0.28)');
        sGrad.addColorStop(0.7, 'rgba(14, 116, 144, 0.22)');
        sGrad.addColorStop(1, 'rgba(56, 189, 248, 0.42)');
        ctx.fillStyle = sGrad;
        ctx.beginPath();
        ctx.arc(cx, globeCy, globeR, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.72)';
        ctx.lineWidth = 1.8;
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 18;
        ctx.stroke();

        // Globe latitudes & rotating longitudes
        ctx.clip();
        for (let lat = -60; lat <= 60; lat += 25) {
          const ly = globeCy + Math.sin((lat * Math.PI) / 180) * globeR;
          const lrx = Math.cos((lat * Math.PI) / 180) * globeR;
          ctx.strokeStyle = 'rgba(125, 211, 252, 0.45)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.ellipse(cx, ly, lrx, lrx * 0.24, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        for (let lon = 0; lon < 8; lon++) {
          const angle = (lon / 8) * Math.PI + rot;
          const rx = Math.abs(Math.cos(angle)) * globeR;
          ctx.strokeStyle = 'rgba(186, 230, 253, 0.5)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.ellipse(cx, globeCy, Math.max(2, rx), globeR, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();

        // Central Optical Iris / HUD Eye Scanner Ring inside the Globe (00:05 look)
        ctx.save();
        ctx.translate(cx, globeCy);
        [globeR * 0.62, globeR * 0.42, globeR * 0.22].forEach((ir, idx) => {
          ctx.save();
          ctx.rotate((prefersReduced ? 0 : elapsed) * (idx % 2 === 0 ? 1.8 : -2.2));
          ctx.strokeStyle = idx === 1 ? '#e0f2fe' : '#38bdf8';
          ctx.lineWidth = idx === 1 ? 2.6 : 1.5;
          ctx.shadowColor = '#38bdf8';
          ctx.shadowBlur = 16;
          ctx.setLineDash(idx === 0 ? [12, 8] : idx === 1 ? [20, 6] : [6, 4]);
          ctx.beginPath();
          ctx.arc(0, 0, ir, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        });
        const eyeCore = ctx.createRadialGradient(0, 0, 1, 0, 0, globeR * 0.2);
        eyeCore.addColorStop(0, 'rgba(255,255,255,0.98)');
        eyeCore.addColorStop(0.5, 'rgba(125,211,252,0.8)');
        eyeCore.addColorStop(1, 'rgba(56,189,248,0)');
        ctx.fillStyle = eyeCore;
        ctx.beginPath();
        ctx.arc(0, 0, globeR * 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        // PHASE 1 & 3: 3D Wireframe Holographic AI Head & Shoulders (matching SIMON 00:00–00:01 & 00:06–00:07)
        const headCx = cx;
        const floatY = prefersReduced ? 0 : Math.sin(elapsed * 2.1) * 5;
        const headCy = h * 0.39 + floatY;
        const headRx = Math.min(w * 0.145, 76);
        const headRy = headRx * 1.28;
        const yaw = prefersReduced ? 0 : Math.sin(elapsed * 0.9) * 0.16;

        // Holographic shoulders & neck wireframe
        ctx.save();
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 12;
        ctx.lineWidth = 1.3;
        for (let s = 0; s < 5; s++) {
          const yOff = headCy + headRy * 0.92 + s * 14;
          const sw = headRx * (0.72 + s * 0.46);
          ctx.globalAlpha = Math.max(0.12, 0.72 - s * 0.13);
          ctx.beginPath();
          ctx.ellipse(headCx, yOff, sw, 14 + s * 3, 0, Math.PI, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();

        // Ambient head aura
        const headAura = ctx.createRadialGradient(headCx, headCy, 12, headCx, headCy, headRy * 1.45);
        headAura.addColorStop(0, `rgba(125, 211, 252, ${0.26 + audioEnergy * 0.22})`);
        headAura.addColorStop(0.55, 'rgba(14, 165, 233, 0.12)');
        headAura.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = headAura;
        ctx.beginPath();
        ctx.arc(headCx, headCy, headRy * 1.45, 0, Math.PI * 2);
        ctx.fill();

        // 3D Sculpted Wireframe Mesh Head (horizontal facial contour rings + vertical meridians)
        ctx.save();
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 10;

        // Outer head silhouette
        ctx.strokeStyle = `rgba(186, 230, 253, ${0.65 + audioEnergy * 0.25})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(headCx, headCy - headRy);
        ctx.bezierCurveTo(
          headCx + headRx * 1.05,
          headCy - headRy,
          headCx + headRx * 1.02,
          headCy + headRy * 0.18,
          headCx + headRx * 0.56,
          headCy + headRy * 0.72
        );
        ctx.quadraticCurveTo(headCx, headCy + headRy * 1.05, headCx - headRx * 0.56, headCy + headRy * 0.72);
        ctx.bezierCurveTo(
          headCx - headRx * 1.02,
          headCy + headRy * 0.18,
          headCx - headRx * 1.05,
          headCy - headRy,
          headCx,
          headCy - headRy
        );
        ctx.stroke();

        // Horizontal wireframe latitude mesh lines across face
        for (let r = -6; r <= 6; r++) {
          const t = r / 6;
          const ryPos = headCy + t * headRy * 0.88;
          const taper = r > 1 ? 1 - (r - 1) * 0.08 : 1;
          const halfW = Math.sqrt(Math.max(0.08, 1 - t * t * 0.82)) * headRx * taper;
          ctx.strokeStyle = `rgba(56, 189, 248, ${0.32 + (1 - Math.abs(t)) * 0.3})`;
          ctx.lineWidth = 0.95;
          ctx.beginPath();
          ctx.ellipse(headCx, ryPos, halfW, halfW * 0.16, 0, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Vertical wireframe meridians curving down from crown to chin
        for (let m = -4; m <= 4; m++) {
          const mNorm = m / 4;
          const curveX = (mNorm + yaw * 0.6) * headRx * 0.85;
          ctx.strokeStyle = `rgba(125, 211, 252, ${0.24 + (1 - Math.abs(mNorm)) * 0.34})`;
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.moveTo(headCx + curveX * 0.25, headCy - headRy * 0.96);
          ctx.quadraticCurveTo(
            headCx + curveX * 1.12,
            headCy - headRy * 0.05,
            headCx + curveX * 0.38,
            headCy + headRy * 0.9
          );
          ctx.stroke();
        }

        // Glowing Cyan Eyes (with natural blink + audio brightness)
        const blinkCycle = elapsed % 4.2;
        const blinkFactor = blinkCycle > 4.02 ? 0.18 : 1;
        const eyeY = headCy - headRy * 0.12;
        const eyeSpacing = headRx * 0.38;
        const eyeOffsetX = yaw * headRx * 0.24;

        [-1, 1].forEach((side) => {
          const ex = headCx + side * eyeSpacing + eyeOffsetX;
          const eyeR = headRx * 0.18;
          const eyeGlow = ctx.createRadialGradient(ex, eyeY, 1, ex, eyeY, eyeR * 2.2);
          eyeGlow.addColorStop(0, 'rgba(255, 255, 255, 1)');
          eyeGlow.addColorStop(0.28, `rgba(186, 230, 253, ${0.88 + audioEnergy * 0.12})`);
          eyeGlow.addColorStop(0.65, 'rgba(56, 189, 248, 0.45)');
          eyeGlow.addColorStop(1, 'rgba(56, 189, 248, 0)');
          ctx.fillStyle = eyeGlow;
          ctx.beginPath();
          ctx.ellipse(ex, eyeY, eyeR * 1.8, eyeR * 1.3 * blinkFactor, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.ellipse(ex, eyeY, eyeR * 0.56, eyeR * 0.42 * blinkFactor, 0, 0, Math.PI * 2);
          ctx.fill();
        });

        // Subtle Nose Bridge & Audio-Reactive Speaking/Listening Mouth Wave
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.72)';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(headCx + eyeOffsetX * 0.8, headCy - headRy * 0.05);
        ctx.lineTo(headCx + eyeOffsetX * 0.9, headCy + headRy * 0.26);
        ctx.stroke();

        const mouthY = headCy + headRy * 0.46;
        const mouthW = headRx * 0.34;
        const mouthOpen = 1.5 + audioEnergy * 7.5;
        ctx.strokeStyle = '#e0f2fe';
        ctx.lineWidth = 1.8;
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.moveTo(headCx - mouthW, mouthY);
        ctx.quadraticCurveTo(headCx, mouthY - mouthOpen * 0.45, headCx + mouthW, mouthY);
        ctx.quadraticCurveTo(headCx, mouthY + mouthOpen, headCx - mouthW, mouthY);
        ctx.stroke();
        ctx.restore();
      }

      // 4. Orbiting Cyan Sparkle Dust around the Hologram
      if (!prefersReduced) {
        ctx.save();
        ctx.fillStyle = '#bae6fd';
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 9;
        sparks.forEach((sp, i) => {
          const sx = cx + Math.cos(sp.angle + elapsed * sp.speed) * baseRx * sp.rad;
          const sy =
            h * 0.45 + sp.yBias * h + Math.sin(elapsed * 2.1 + i) * 14;
          ctx.globalAlpha = 0.2 + 0.55 * Math.abs(Math.sin(elapsed * 2.8 + i));
          ctx.beginPath();
          ctx.arc(sx, sy, sp.size, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.restore();
      }

      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(render);
      }
    };

    rafId = window.requestAnimationFrame(render);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [isOpen, analyser, prefersReduced]);

  const activeTranscript = (interimTranscript || spokenQuery).trim();

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="voice-ai-hologram-modal"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.24, ease: EASE_PREMIUM }}
          className="fixed inset-0 z-[115] bg-[#01050d]/92 backdrop-blur-md flex items-center justify-center p-2 sm:p-5 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Karar Matab Holographic Voice AI"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ duration: 0.3, ease: EASE_PREMIUM }}
            className="relative w-full max-w-[720px] max-h-[94vh] max-h-[94dvh] rounded-3xl bg-[#020816] border border-sky-400/45 shadow-[0_0_80px_rgba(14,165,233,0.35)] overflow-y-auto overscroll-contain flex flex-col"
          >
            {/* Top HUD Header */}
            <div className="relative z-10 flex items-center justify-between gap-2 px-3.5 sm:px-5 py-2.5 sm:py-3 bg-[#031024]/95 border-b border-sky-400/25 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-9 h-9 rounded-xl bg-sky-500/20 border border-sky-400/45 text-sky-300 flex items-center justify-center shrink-0">
                  <Sparkles className="w-4 h-4" />
                </span>
                <div className="min-w-0 leading-tight">
                  <h2 className="font-display font-extrabold text-sm sm:text-base text-white tracking-wide truncate">
                    KARAR HIKMAT VOICE AI
                  </h2>
                  <p className="text-[11px] font-semibold text-sky-300/80 truncate">
                    {phase === 'listening'
                      ? isRecording
                        ? 'Listening to your voice… speak or tap a prompt'
                        : 'Ready — tap Mic, Quick Prompt, or type below'
                      : phase === 'thinking'
                      ? 'Scanning Herbal Knowledge Base…'
                      : 'Voice Response Ready'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    unlockSpeechSynthesis();
                    const nextMuted = !isMuted;
                    setIsMuted(nextMuted);
                    if (nextMuted) {
                      speechHandleRef.current?.cancel();
                    } else if (replyText) {
                      speechHandleRef.current = speakVoicePhrase(replyText);
                    }
                  }}
                  title={isMuted ? 'Unmute AI voice' : 'Mute AI voice'}
                  aria-label={isMuted ? 'Unmute AI voice' : 'Mute AI voice'}
                  className="min-w-[44px] min-h-[44px] rounded-xl bg-sky-500/15 hover:bg-sky-500/30 border border-sky-400/30 text-sky-200 flex items-center justify-center cursor-pointer transition-colors"
                >
                  {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close Voice AI"
                  className="min-w-[44px] min-h-[44px] rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Center 3D Holographic Canvas Stage */}
            <div className="relative h-[clamp(175px,35vh,300px)] w-full bg-[#01050d] overflow-hidden shrink-0">
              <canvas
                ref={canvasRef}
                className="absolute inset-0 w-full h-full pointer-events-none"
              />

              {/* Subtle HUD Telemetry Readout Corners */}
              <div className="pointer-events-none absolute top-3 left-3 text-[10px] font-mono text-sky-300/75 tracking-wider">
                <div>MODE: {mode === 'search' ? 'VOICE SEARCH' : 'HIKMAT AI'}</div>
                <div>STATE: {phase.toUpperCase()}</div>
              </div>
              <div className="pointer-events-none absolute top-3 right-3 text-[10px] font-mono text-sky-300/75 text-right tracking-wider">
                <div>VOICE: {language === 'ur' ? 'URDU / EN' : 'EN / URDU'}</div>
                <div>AUDIO: {isRecording ? 'LIVE MIC' : 'ACTIVE'}</div>
              </div>

              {/* Floating Live Transcript / Status Readout Above Base */}
              <div className="absolute bottom-3 left-4 right-4 z-10 flex justify-center">
                <div className="px-4 py-1.5 rounded-full bg-[#021226]/85 border border-sky-400/40 shadow-[0_0_24px_rgba(56,189,248,0.28)] backdrop-blur-xs max-w-full">
                  <p className="text-xs font-bold text-sky-100 truncate text-center">
                    {phase === 'thinking' ? (
                      <span className="inline-flex items-center gap-2">
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-300" />
                        <span>
                          {mode === 'search'
                            ? `Scanning remedies for “${spokenQuery}”…`
                            : `Analyzing “${spokenQuery}”…`}
                        </span>
                      </span>
                    ) : activeTranscript ? (
                      `“${activeTranscript}”`
                    ) : voiceNote ? (
                      voiceNote
                    ) : (
                      'Speak clearly — e.g. “Best remedy for joint pain” or “Pure Shilajit”'
                    )}
                  </p>
                </div>
              </div>
            </div>

            {/* AI Response + Product Matches (when Speaking) */}
            {(replyText || suggestedProducts.length > 0) && (
              <div className="px-3.5 sm:px-5 py-3 bg-[#041226] border-t border-sky-400/25 overflow-y-auto max-h-[195px] space-y-2.5 shrink-0">
                {replyText && (
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-xs sm:text-[13px] text-sky-50 leading-relaxed">
                      {replyText}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        unlockSpeechSynthesis();
                        speakText(replyText);
                      }}
                      className="shrink-0 inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/40 text-xs font-bold text-sky-200 cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>Replay</span>
                    </button>
                  </div>
                )}

                {suggestedProducts.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {suggestedProducts.map((prod) => (
                      <div
                        key={`voice-ai-prod-${prod.id}`}
                        className="flex items-center gap-2 p-2 rounded-xl bg-[#071c36] border border-sky-400/30"
                      >
                        <img
                          src={prod.image}
                          alt={prod.name}
                          className="w-10 h-10 rounded-lg object-contain bg-white p-1 shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-[11px] font-bold text-white truncate">{prod.name}</p>
                          <p className="text-[10px] font-extrabold text-[#4ade80]">
                            {formatStorePrice(prod.price, currency)}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          {onOpenProduct && (
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onOpenProduct(prod);
                              }}
                              title="View product"
                              aria-label={`View ${prod.name}`}
                              className="min-w-[38px] min-h-[38px] rounded-lg bg-sky-500/20 hover:bg-sky-500/35 text-sky-200 flex items-center justify-center cursor-pointer"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                          )}
                          {onAddToCart && (
                            <button
                              type="button"
                              onClick={() => onAddToCart(prod)}
                              title="Add to cart"
                              aria-label={`Add ${prod.name} to cart`}
                              className="min-w-[38px] min-h-[38px] rounded-lg bg-[#16a34a] hover:bg-[#15803d] text-white flex items-center justify-center cursor-pointer"
                            >
                              <ShoppingCart className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Quick Tap Prompts for Android TVs / Touch LCD Kiosks Without Microphone */}
            <div className="px-3.5 sm:px-5 py-2 bg-[#020c1c] border-t border-sky-400/20 flex items-center gap-1.5 overflow-x-auto shrink-0">
              {(language === 'ur' ? VOICE_QUICK_PROMPTS_UR : VOICE_QUICK_PROMPTS_EN).map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={phase === 'thinking'}
                  onClick={() => {
                    unlockSpeechSynthesis();
                    void runVoiceQuery(prompt);
                  }}
                  className="shrink-0 min-h-[38px] px-3 py-1.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/30 active:scale-[0.97] border border-sky-400/30 text-[11px] font-bold text-sky-100 cursor-pointer transition-all disabled:opacity-45"
                >
                  {prompt}
                </button>
              ))}
            </div>

            {/* Bottom Controls: Live Mic Toggle + Quick Ask Input */}
            <div className="p-3 sm:px-5 sm:py-3.5 bg-[#030e20] border-t border-sky-400/25 flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  unlockSpeechSynthesis();
                  if (isRecording) {
                    if (activeTranscript) {
                      void runVoiceQuery(activeTranscript);
                    } else {
                      stopRecording();
                    }
                  } else {
                    handleRestartListening();
                  }
                }}
                className={`inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer transition-all shrink-0 ${
                  isRecording
                    ? 'bg-sky-500 hover:bg-sky-400 text-[#020816] shadow-[0_0_24px_rgba(56,189,248,0.6)]'
                    : 'bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/45 text-sky-100'
                }`}
              >
                {isRecording ? (
                  <>
                    <MicOff className="w-4 h-4" />
                    <span>{activeTranscript ? 'Ask Now' : 'Stop Mic'}</span>
                  </>
                ) : (
                  <>
                    <Mic className="w-4 h-4" />
                    <span>Speak Again</span>
                  </>
                )}
              </button>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  unlockSpeechSynthesis();
                  if (manualInput.trim()) {
                    const q = manualInput.trim();
                    setManualInput('');
                    void runVoiceQuery(q);
                  }
                }}
                className="flex-1 min-w-[180px] flex items-center gap-1.5"
              >
                <input
                  type="text"
                  value={manualInput}
                  onChange={(e) => setManualInput(e.target.value)}
                  placeholder={
                    mode === 'search'
                      ? 'Or type remedy to scan with AI…'
                      : 'Or type question to hear AI answer…'
                  }
                  className="flex-1 min-w-0 min-h-[44px] bg-[#07172e] border border-sky-400/30 rounded-xl px-3 py-2 text-xs sm:text-sm text-white placeholder-sky-300/50 focus:outline-none focus:border-sky-300"
                />
                <button
                  type="submit"
                  disabled={!manualInput.trim() || phase === 'thinking'}
                  aria-label="Send to Voice AI"
                  className="min-w-[44px] min-h-[44px] rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-45 text-[#020816] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
