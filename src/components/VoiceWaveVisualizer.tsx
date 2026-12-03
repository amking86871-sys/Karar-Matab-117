import React, { useEffect, useRef } from 'react';

interface VoiceWaveVisualizerProps {
  isRecording: boolean;
  analyser?: AnalyserNode | null;
  height?: number;
  barCount?: number;
  className?: string;
}

/**
 * High-FPS symmetrical mirrored audio waveform visualizer matching the glowing
 * cyan/blue center-axis wave aesthetic. Reacts to live Web Audio AnalyserNode
 * data when available, with organic harmonic synthesis so the wave animates
 * fluidly even before mic permissions or audio spikes arrive.
 */
export function VoiceWaveVisualizer({
  isRecording,
  analyser = null,
  height = 112,
  barCount = 96,
  className = '',
}: VoiceWaveVisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let phase = 0;
    const smoothed = new Float32Array(barCount);
    const freqData = analyser ? new Uint8Array(analyser.frequencyBinCount) : null;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(rect.width, 200);
      const h = height;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { w, h };
    };

    const drawFrame = () => {
      const { w, h } = resize();
      const midY = h / 2;

      // Deep dark navy/midnight backdrop matching the video's luminous wave look
      const bgGrad = ctx.createRadialGradient(w * 0.5, midY, 8, w * 0.5, midY, w * 0.65);
      bgGrad.addColorStop(0, '#071d36');
      bgGrad.addColorStop(0.55, '#041020');
      bgGrad.addColorStop(1, '#020710');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // Compute live microphone energy if AnalyserNode is active
      let micEnergy = 0;
      if (isRecording && analyser && freqData) {
        analyser.getByteFrequencyData(freqData);
        let sum = 0;
        const limit = Math.min(freqData.length, 48);
        for (let k = 0; k < limit; k++) {
          sum += freqData[k];
        }
        micEnergy = sum / (limit * 255);
      }

      if (!prefersReducedMotion) {
        phase += isRecording ? 0.075 + micEnergy * 0.08 : 0.02;
      }

      // Soft ambient blue horizontal glow behind the center line
      const centerGlow = ctx.createLinearGradient(0, midY - 14, 0, midY + 14);
      centerGlow.addColorStop(0, 'rgba(56, 189, 248, 0)');
      centerGlow.addColorStop(0.5, isRecording ? 'rgba(56, 189, 248, 0.28)' : 'rgba(56, 189, 248, 0.12)');
      centerGlow.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = centerGlow;
      ctx.fillRect(0, midY - 14, w, 28);

      // Crisp horizontal center axis beam
      ctx.save();
      ctx.strokeStyle = isRecording ? 'rgba(186, 230, 253, 0.9)' : 'rgba(125, 211, 252, 0.45)';
      ctx.lineWidth = 1.2;
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = isRecording ? 10 : 4;
      ctx.beginPath();
      ctx.moveTo(0, midY);
      ctx.lineTo(w, midY);
      ctx.stroke();
      ctx.restore();

      const step = w / barCount;
      const barWidth = Math.max(1.4, Math.min(2.6, step * 0.48));
      const maxHalfAmp = midY - 8;

      ctx.save();
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = isRecording ? 10 : 4;

      for (let i = 0; i < barCount; i++) {
        const u = i / (barCount - 1); // 0..1 across canvas width
        const centered = u * 2 - 1; // -1..1

        // Tapering Gaussian envelope so edges calm down near left/right borders
        const edgeFade = Math.exp(-Math.pow(centered * 1.45, 2));

        // Multi-packet harmonic traveling waves matching the video's organic wave packets
        const packet1 = Math.pow(Math.abs(Math.sin(u * Math.PI * 2.5 - phase * 1.15)), 1.6);
        const packet2 = Math.pow(Math.abs(Math.cos(u * Math.PI * 4.2 + phase * 0.85)), 2.0);
        const packet3 = Math.pow(Math.abs(Math.sin(u * Math.PI * 6.5 - phase * 1.7)), 2.2);
        const centerBurst = Math.exp(-Math.pow(centered * 4.2, 2)) * (0.45 + 0.55 * Math.abs(Math.sin(phase * 1.4)));

        let sampleBoost = 0;
        if (isRecording && analyser && freqData) {
          // Symmetrically mirror frequency bins around center
          const distFromCenter = Math.abs(centered);
          const binIdx = Math.min(
            freqData.length - 1,
            Math.floor(distFromCenter * Math.min(freqData.length * 0.6, 40))
          );
          sampleBoost = (freqData[binIdx] / 255) * 0.85 + micEnergy * 0.35;
        }

        const harmonicEnvelope =
          0.18 +
          packet1 * 0.48 +
          packet2 * 0.3 +
          packet3 * 0.2 +
          centerBurst * 0.35;

        const targetNorm = isRecording
          ? Math.min(1, edgeFade * (harmonicEnvelope * (0.55 + micEnergy * 0.9) + sampleBoost * 0.7))
          : edgeFade * 0.06;

        smoothed[i] = smoothed[i] + (targetNorm - smoothed[i]) * (isRecording ? 0.32 : 0.15);
        const amp = Math.max(1.5, smoothed[i] * maxHalfAmp);

        const x = i * step + (step - barWidth) * 0.5;
        const grad = ctx.createLinearGradient(x, midY - amp, x, midY + amp);
        grad.addColorStop(0, 'rgba(14, 165, 233, 0.25)');
        grad.addColorStop(0.25, 'rgba(56, 189, 248, 0.88)');
        grad.addColorStop(0.5, '#f0f9ff');
        grad.addColorStop(0.75, 'rgba(56, 189, 248, 0.88)');
        grad.addColorStop(1, 'rgba(14, 165, 233, 0.25)');

        ctx.fillStyle = grad;
        ctx.fillRect(x, midY - amp, barWidth, amp * 2);
      }
      ctx.restore();

      if (!prefersReducedMotion) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    drawFrame();
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [isRecording, analyser, height, barCount]);

  return (
    <canvas
      ref={canvasRef}
      style={{ height }}
      className={`w-full block rounded-xl overflow-hidden ${className}`}
      aria-hidden="true"
    />
  );
}
