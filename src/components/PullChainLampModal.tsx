import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { X } from 'lucide-react';

interface PullChainLampModalProps {
  isOpen: boolean;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onClose: () => void;
}

interface AmbientMote {
  id: number;
  x: number;
  y: number;
  size: number;
  duration: number;
  delay: number;
  driftX: number;
}

const AMBIENT_MOTES: AmbientMote[] = Array.from({ length: 24 }, (_, idx) => ({
  id: idx,
  x: (idx * 37 + 11) % 94 + 3,
  y: (idx * 53 + 17) % 88 + 6,
  size: 2 + (idx % 3) * 1.4,
  duration: 4.5 + (idx % 5) * 1.1,
  delay: (idx % 6) * 0.45,
  driftX: (idx % 2 === 0 ? 1 : -1) * (4 + (idx % 4) * 3),
}));

function playPullChainClickSound(nextLightsOn: boolean) {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    // Crisp brass pull-switch snap click
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(nextLightsOn ? 1150 : 760, now);
    osc.frequency.exponentialRampToValueAtTime(nextLightsOn ? 1680 : 420, now + 0.045);

    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.06);

    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 120);
  } catch {
    // Audio playback is strictly optional
  }
}

export function PullChainLampModal({
  isOpen,
  darkMode,
  onToggleDarkMode,
  onClose,
}: PullChainLampModalProps) {
  const prefersReduced = useReducedMotion();
  const isLightsOn = !darkMode;

  const [pullY, setPullY] = useState(0);
  const [swayX, setSwayX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const startYRef = useRef(0);
  const startXRef = useRef(0);
  const maxMovedRef = useRef(0);
  const triggeredInDragRef = useRef(false);
  const clickPullTimerRef = useRef<number | null>(null);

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

  useEffect(() => {
    return () => {
      if (clickPullTimerRef.current) {
        window.clearTimeout(clickPullTimerRef.current);
      }
    };
  }, []);

  const triggerLightSwitch = (animateClickPull: boolean) => {
    const nextLightsOn = darkMode; // flipping dark -> light
    playPullChainClickSound(nextLightsOn);
    onToggleDarkMode();

    if (animateClickPull && !prefersReduced) {
      if (clickPullTimerRef.current) {
        window.clearTimeout(clickPullTimerRef.current);
      }
      setPullY(36);
      clickPullTimerRef.current = window.setTimeout(() => {
        setPullY(0);
      }, 150);
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    startYRef.current = e.clientY;
    startXRef.current = e.clientX;
    maxMovedRef.current = 0;
    triggeredInDragRef.current = false;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    const dy = e.clientY - startYRef.current;
    const dx = e.clientX - startXRef.current;
    maxMovedRef.current = Math.max(maxMovedRef.current, Math.hypot(dx, dy));

    const clampedPull = Math.max(0, Math.min(72, dy));
    const clampedSway = Math.max(-14, Math.min(14, dx * 0.25));
    setPullY(clampedPull);
    setSwayX(clampedSway);

    // Snap-trigger as soon as user pulls chain past threshold
    if (clampedPull >= 36 && !triggeredInDragRef.current) {
      triggeredInDragRef.current = true;
      triggerLightSwitch(false);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore if capture already released
    }
    setIsDragging(false);
    setPullY(0);
    setSwayX(0);

    // Quick click/tap also pulls the chain smoothly & toggles
    if (!triggeredInDragRef.current && maxMovedRef.current < 8) {
      triggerLightSwitch(true);
    }
  };

  // Dynamic chain geometry reacting to pullY
  const chainTopY = 122;
  const beadCount = 13;
  const baseChainLen = 110;
  const totalChainLen = baseChainLen + pullY;
  const beadStep = totalChainLen / beadCount;
  const pullProgress = Math.min(1, pullY / 36);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="pull-chain-lamp-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          onClick={onClose}
          className="fixed inset-0 z-[85] flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="Room light dimmer control"
        >
          {/* Floating Room Card Matching Video Design */}
          <motion.div
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.92, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: 10 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className={`relative w-[308px] sm:w-[336px] h-[476px] rounded-[28px] overflow-hidden select-none shadow-[0_28px_70px_-14px_rgba(0,0,0,0.55)] border transition-colors duration-500 flex flex-col items-center justify-between pb-9 ${
              isLightsOn
                ? 'bg-gradient-to-b from-[#f6f1e7] via-[#f1eadc] to-[#e5dbc8] border-[#dfd4c0] text-[#1c1917]'
                : 'bg-gradient-to-b from-[#17181b] via-[#111215] to-[#0b0c0e] border-white/10 text-[#f5f5f4]'
            }`}
          >
            {/* Subtle Close Button */}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close room lamp control"
              className={`absolute top-3.5 right-3.5 z-30 w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                isLightsOn
                  ? 'text-stone-500 hover:text-stone-900 hover:bg-black/8'
                  : 'text-zinc-400 hover:text-white hover:bg-white/10'
              }`}
            >
              <X className="w-4 h-4" />
            </button>

            {/* Ambient Dust / Starlight Motes matching the Video */}
            <div className="pointer-events-none absolute inset-0 overflow-hidden z-0" aria-hidden="true">
              {AMBIENT_MOTES.map((mote) => (
                <motion.span
                  key={mote.id}
                  animate={
                    prefersReduced
                      ? undefined
                      : {
                          y: [0, -14, 0],
                          x: [0, mote.driftX, 0],
                          opacity: isLightsOn ? [0.18, 0.5, 0.18] : [0.22, 0.65, 0.22],
                        }
                  }
                  transition={{
                    duration: mote.duration,
                    delay: mote.delay,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                  style={{
                    left: `${mote.x}%`,
                    top: `${mote.y}%`,
                    width: mote.size,
                    height: mote.size,
                  }}
                  className={`absolute rounded-full ${
                    isLightsOn ? 'bg-[#d6c29b]' : 'bg-white/60'
                  }`}
                />
              ))}
            </div>

            {/* Volumetric Conical Warm Light Beam when Lights On */}
            <motion.div
              aria-hidden="true"
              initial={false}
              animate={{
                opacity: isLightsOn ? 1 : 0,
                scaleY: isLightsOn ? 1 : 0.85,
              }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              style={{ originY: 0 }}
              className="pointer-events-none absolute top-[118px] inset-x-0 h-[310px] z-0"
            >
              <div
                className="w-full h-full mx-auto"
                style={{
                  background:
                    'radial-gradient(ellipse 68% 92% at 50% 6%, rgba(255, 250, 232, 0.94) 0%, rgba(254, 240, 200, 0.48) 44%, rgba(243, 232, 210, 0) 84%)',
                }}
              />
            </motion.div>

            {/* Hanging Green Vintage Pendant Lamp + Interactive Pull Chain */}
            <div className="relative z-10 w-full flex-1 flex items-start justify-center">
              <svg
                viewBox="0 0 260 325"
                className="w-[260px] h-[325px] overflow-visible"
                aria-hidden="true"
              >
                <defs>
                  {/* Brushed Brass Gradient */}
                  <linearGradient id="km-brass-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor={isLightsOn ? '#b98f2c' : '#6c5725'} />
                    <stop offset="35%" stopColor={isLightsOn ? '#f5dc8c' : '#9b7e38'} />
                    <stop offset="70%" stopColor={isLightsOn ? '#cfa53e' : '#735c26'} />
                    <stop offset="100%" stopColor={isLightsOn ? '#8c6718' : '#4d3d17'} />
                  </linearGradient>

                  {/* Deep Botanical Emerald Metal Shade */}
                  <linearGradient id="km-shade-grad" x1="12%" y1="0%" x2="90%" y2="100%">
                    <stop offset="0%" stopColor={isLightsOn ? '#246c49' : '#143c29'} />
                    <stop offset="48%" stopColor={isLightsOn ? '#124a30' : '#0b2a1c'} />
                    <stop offset="100%" stopColor={isLightsOn ? '#092b1b' : '#05150e'} />
                  </linearGradient>

                  {/* Specular highlight on shade */}
                  <linearGradient id="km-shade-sheen" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="rgba(255,255,255,0.22)" />
                    <stop offset="45%" stopColor="rgba(255,255,255,0.03)" />
                    <stop offset="100%" stopColor="rgba(0,0,0,0.2)" />
                  </linearGradient>

                  {/* Warm Bulb Glow */}
                  <radialGradient id="km-bulb-glow" cx="50%" cy="45%" r="55%">
                    <stop offset="0%" stopColor="#ffffff" />
                    <stop offset="50%" stopColor="#fef08a" />
                    <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
                  </radialGradient>

                  {/* Dimmed Glass Bulb */}
                  <radialGradient id="km-bulb-off" cx="40%" cy="35%" r="65%">
                    <stop offset="0%" stopColor="#656a73" />
                    <stop offset="65%" stopColor="#35383f" />
                    <stop offset="100%" stopColor="#1e2025" />
                  </radialGradient>

                  {/* Gold Bead Gradient */}
                  <radialGradient id="km-bead-grad" cx="35%" cy="30%" r="70%">
                    <stop offset="0%" stopColor={isLightsOn ? '#fff3c4' : '#b7974d'} />
                    <stop offset="55%" stopColor={isLightsOn ? '#dfb54b' : '#836729'} />
                    <stop offset="100%" stopColor={isLightsOn ? '#8b6516' : '#4a3a14'} />
                  </radialGradient>

                  {/* Faceted Crystal Charm */}
                  <linearGradient id="km-crystal-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor={isLightsOn ? '#ffffff' : '#9ca3af'} />
                    <stop offset="50%" stopColor={isLightsOn ? '#fef3c7' : '#52525b'} />
                    <stop offset="100%" stopColor={isLightsOn ? '#fde68a' : '#27272a'} />
                  </linearGradient>
                </defs>

                {/* Ceiling Suspension Rod from top edge */}
                <rect
                  x="128"
                  y="0"
                  width="4"
                  height="52"
                  fill={isLightsOn ? '#5f5b52' : '#2c2f36'}
                />

                {/* Top Brass Cord Collar */}
                <rect x="123" y="42" width="14" height="12" rx="3" fill="url(#km-brass-grad)" />
                <ellipse cx="130" cy="54" rx="12" ry="4" fill="url(#km-brass-grad)" />

                {/* Light Bulb Halo (Lights On) */}
                {isLightsOn && (
                  <circle cx="130" cy="134" r="42" fill="url(#km-bulb-glow)" opacity="0.72" />
                )}

                {/* Underside of Lamp Shade */}
                <ellipse
                  cx="130"
                  cy="121"
                  rx="67"
                  ry="13"
                  fill={isLightsOn ? '#fde68a' : '#081710'}
                  opacity={isLightsOn ? 0.92 : 1}
                />

                {/* Glass Light Bulb Peeking Beneath Shade */}
                <path
                  d="M115 119 C115 135, 121 143, 130 143 C139 143, 145 135, 145 119 Z"
                  fill={isLightsOn ? '#fffbeb' : 'url(#km-bulb-off)'}
                />
                {isLightsOn && (
                  <ellipse cx="130" cy="129" rx="10" ry="7" fill="#ffffff" opacity="0.9" />
                )}

                {/* Main Flared Dark Green Lampshade */}
                <path
                  d="M116 55 C110 74, 82 96, 61 119 C92 126, 168 126, 199 119 C178 96, 150 74, 144 55 Z"
                  fill="url(#km-shade-grad)"
                />
                <path
                  d="M116 55 C110 74, 82 96, 61 119 C92 126, 168 126, 199 119 C178 96, 150 74, 144 55 Z"
                  fill="url(#km-shade-sheen)"
                />
                {/* Crisp Bottom Shade Rim */}
                <path
                  d="M61 119 C92 126, 168 126, 199 119"
                  fill="none"
                  stroke={isLightsOn ? '#2d7a54' : '#18422d'}
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />

                {/* Golden Beaded Pull Chain + Sway Physics */}
                <motion.g
                  animate={{
                    rotate: swayX * 0.45,
                  }}
                  transition={
                    isDragging
                      ? { type: 'tween', duration: 0.04 }
                      : { type: 'spring', stiffness: 320, damping: 14 }
                  }
                  style={{ originX: '164px', originY: `${chainTopY}px` }}
                >
                  {/* Brass socket stud under shade */}
                  <circle cx="164" cy={chainTopY} r="2.8" fill="url(#km-brass-grad)" />

                  {/* Thin inner brass wire connecting beads */}
                  <line
                    x1="164"
                    y1={chainTopY}
                    x2="164"
                    y2={chainTopY + totalChainLen}
                    stroke={isLightsOn ? '#b98f2c' : '#6c5725'}
                    strokeWidth="1.4"
                  />

                  {/* Individual Gold Chain Beads */}
                  {Array.from({ length: beadCount }).map((_, idx) => {
                    const cy = chainTopY + 5 + idx * beadStep;
                    return (
                      <circle
                        key={idx}
                        cx="164"
                        cy={cy}
                        r={idx % 2 === 0 ? 2.6 : 2.2}
                        fill="url(#km-bead-grad)"
                      />
                    );
                  })}

                  {/* Faceted Crystal Charm Drop at End of Chain */}
                  <g transform={`translate(164, ${chainTopY + totalChainLen + 2})`}>
                    {/* Gold jump ring */}
                    <circle
                      cx="0"
                      cy="0"
                      r="3.2"
                      fill="none"
                      stroke="url(#km-brass-grad)"
                      strokeWidth="1.8"
                    />
                    {/* Crystal Halo when Lights On or pulled */}
                    {(isLightsOn || pullProgress > 0.35) && (
                      <circle
                        cx="0"
                        cy="12"
                        r={12 + pullProgress * 5}
                        fill={isLightsOn ? 'rgba(255,255,255,0.75)' : 'rgba(250,204,21,0.3)'}
                      />
                    )}
                    {/* Ornate Crystal Tear/Diamond */}
                    <polygon
                      points="0,3 7.5,11 4.5,22 -4.5,22 -7.5,11"
                      fill="url(#km-crystal-grad)"
                      stroke="url(#km-brass-grad)"
                      strokeWidth="1.3"
                    />
                    {/* Crystal Inner Facets */}
                    <polyline
                      points="-7,11 0,13 7,11"
                      fill="none"
                      stroke="rgba(255,255,255,0.85)"
                      strokeWidth="0.9"
                    />
                    <line
                      x1="0"
                      y1="3"
                      x2="0"
                      y2="22"
                      stroke="rgba(255,255,255,0.75)"
                      strokeWidth="0.8"
                    />
                  </g>
                </motion.g>
              </svg>

              {/* Generous Accessible Interactive Grab/Click Hitbox Over the Chain & Charm */}
              <div
                role="button"
                tabIndex={0}
                aria-label={
                  isLightsOn
                    ? 'Lights on. Pull or click the chain to dim the room.'
                    : 'Lights off. Pull or click the chain to light the room.'
                }
                aria-pressed={darkMode}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    triggerLightSwitch(true);
                  }
                }}
                style={{
                  touchAction: 'none',
                }}
                className="absolute top-[112px] left-1/2 translate-x-[6px] w-[66px] h-[196px] cursor-grab active:cursor-grabbing focus:outline-none focus-visible:ring-2 focus-visible:ring-[#dcb555] rounded-full z-20"
              />
            </div>

            {/* Title & Prompt Matching the Video */}
            <div className="relative z-10 text-center px-6 pointer-events-none">
              <AnimatePresence mode="wait">
                <motion.div
                  key={isLightsOn ? 'lights-on-copy' : 'lights-off-copy'}
                  initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -6 }}
                  transition={{ duration: 0.2 }}
                >
                  <h2
                    className={`font-display font-semibold text-[30px] leading-tight tracking-tight ${
                      isLightsOn ? 'text-[#1c1917]' : 'text-[#f5f5f4]'
                    }`}
                  >
                    {isLightsOn ? 'Lights on' : 'Lights off'}
                  </h2>
                  <p
                    className={`mt-1.5 text-[12.5px] font-medium ${
                      isLightsOn ? 'text-[#78716c]' : 'text-[#a1a1aa]'
                    }`}
                  >
                    {isLightsOn
                      ? 'Pull the chain to dim the room'
                      : 'Pull the chain to light the room'}
                  </p>
                </motion.div>
              </AnimatePresence>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/**
 * Compact Hanging Vintage Green Lamp Trigger mounted cleanly at top-right on desktop
 * so visitors can spot and pull/open the interactive room lamp dimmer anytime.
 */
export function HangingLampTrigger({
  darkMode,
  onOpen,
}: {
  darkMode: boolean;
  onOpen: () => void;
}) {
  const prefersReduced = useReducedMotion();
  const isLightsOn = !darkMode;

  return (
    <motion.button
      type="button"
      onClick={onOpen}
      initial={prefersReduced ? false : { y: -12, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      whileHover={prefersReduced ? undefined : { y: 3 }}
      whileTap={prefersReduced ? undefined : { y: 6, scale: 0.97 }}
      transition={{ duration: 0.25 }}
      aria-label={isLightsOn ? 'Lights on — open lamp pull chain' : 'Lights off — open lamp pull chain'}
      title={isLightsOn ? 'Lights on · Pull chain to dim room' : 'Lights off · Pull chain to light room'}
      className="fixed right-5 top-[88px] z-30 hidden lg:flex flex-col items-center group cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#facc15] rounded-b-xl"
    >
      {/* Brass suspension wire */}
      <span className="w-[2px] h-4 bg-[#8f722b] dark:bg-[#cba242]" />

      {/* Mini dark-green pendant shade + glowing bulb + golden chain */}
      <div className="relative flex flex-col items-center">
        <svg viewBox="0 0 48 56" className="w-11 h-13 drop-shadow-md overflow-visible" aria-hidden="true">
          <rect x="20" y="0" width="8" height="4" rx="1.5" fill="#d4af37" />
          {/* Warm cone glow when lit */}
          {isLightsOn && (
            <polygon
              points="10,22 38,22 46,44 2,44"
              fill="rgba(250, 204, 21, 0.22)"
              className="group-hover:opacity-100 opacity-80 transition-opacity"
            />
          )}
          {/* Bulb */}
          <circle
            cx="24"
            cy="24"
            r="5"
            fill={isLightsOn ? '#fef08a' : '#3f3f46'}
          />
          {/* Green Pendant Shade */}
          <path
            d="M19 4 C16 11, 9 16, 4 22 C13 25, 35 25, 44 22 C39 16, 32 11, 29 4 Z"
            fill={isLightsOn ? '#124a30' : '#0b2b1c'}
            stroke={isLightsOn ? '#2d7a54' : '#1b4731'}
            strokeWidth="1.2"
          />
          {/* Mini golden pull chain on right */}
          <line
            x1="33"
            y1="23"
            x2="33"
            y2="46"
            stroke="#d4af37"
            strokeWidth="1.5"
            strokeDasharray="2.2 1.8"
          />
          <polygon
            points="33,44 36,49 33,54 30,49"
            fill={isLightsOn ? '#fffbeb' : '#71717a'}
            stroke="#d4af37"
            strokeWidth="1"
          />
        </svg>
      </div>
    </motion.button>
  );
}
