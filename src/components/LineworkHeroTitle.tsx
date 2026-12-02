import React, { useEffect, useRef, useState, useCallback } from 'react';
import { motion, useReducedMotion } from 'motion/react';

/* -------------------------------------------------------------------------- */
/*  "The line that ties itself" — Curvature Wave + Sine Heat-Flow + Twang     */
/*  Adapted for Karar Matab Hero Heading ("Pure Hikmat, Proven Relief")       */
/* -------------------------------------------------------------------------- */

const LINE = 1.6;
const SLANT = 0.22;
const BEND = 1.4;
const SPRING = 1;
const INK = 2.1;
const TWANG = 1;

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => t * t * (3 - 2 * t);
const fase = (f: number, a: number, b: number) => clamp((f - a) / (b - a), 0, 1);

const inOut3 = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const inOut2 = (t: number) =>
  t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
const in2 = (t: number) => t * t;

type CursiveWordDef = {
  points: [number, number][];
  endX: number;
};

const CURSIVE_WORDS: Record<string, CursiveWordDef> = {
  hikmat: {
    endX: 6.85,
    points: [
      // H
      [0, 0], [0.25, -0.5], [0.45, -1.5], [0.52, -2.35], [0.42, -2.42], [0.32, -2.1], [0.35, -1.1], [0.38, 0],
      [0.52, -0.8], [0.82, -1.12], [1.05, -0.95], [1.08, -2.1], [1.1, -2.4], [0.96, -2.3], [0.96, -1.2], [1.0, -0.15], [1.25, 0],
      // i
      [1.45, -0.35], [1.62, -1.0], [1.58, -0.45], [1.65, -0.05], [1.88, 0],
      // k
      [2.1, -0.4], [2.35, -1.35], [2.48, -2.25], [2.32, -2.45], [2.15, -2.2], [2.12, -1.3], [2.12, 0],
      [2.25, -0.65], [2.5, -1.0], [2.68, -0.88], [2.55, -0.58], [2.3, -0.48], [2.52, -0.22], [2.72, 0], [2.95, 0],
      // m
      [3.1, -0.7], [3.28, -1.0], [3.42, -0.75], [3.42, -0.15],
      [3.52, -0.65], [3.72, -1.0], [3.88, -0.75], [3.88, -0.15],
      [3.98, -0.65], [4.18, -1.0], [4.32, -0.75], [4.32, -0.15], [4.52, 0],
      // a
      [4.75, -0.35], [4.95, -0.85], [5.12, -0.98], [4.92, -1.02], [4.72, -0.78], [4.68, -0.32], [4.85, 0], [5.08, -0.25], [5.18, -0.85], [5.16, -0.35], [5.25, -0.04], [5.48, 0],
      // t
      [5.68, -0.4], [5.88, -1.45], [5.95, -2.3], [5.8, -2.38], [5.72, -2.1], [5.74, -1.2], [5.78, -0.2], [5.95, 0],
      [6.22, -0.35], [6.3, -0.95], [6.05, -1.38], [5.55, -1.4], [6.15, -1.35], [6.55, -0.65], [6.85, 0],
    ],
  },
  unani: {
    endX: 5.8,
    points: [
      // U
      [0, 0], [0.25, -0.7], [0.45, -1.75], [0.55, -2.25], [0.45, -1.3], [0.48, -0.3], [0.75, 0], [1.05, -0.35], [1.2, -1.4], [1.28, -2.15], [1.18, -1.2], [1.18, -0.15], [1.4, 0],
      // n
      [1.55, -0.65], [1.78, -1.0], [1.95, -0.7], [1.95, -0.12], [2.1, -0.65], [2.32, -1.0], [2.48, -0.7], [2.48, -0.12], [2.7, 0],
      // a
      [2.92, -0.35], [3.15, -0.85], [3.3, -0.98], [3.1, -1.02], [2.9, -0.75], [2.88, -0.3], [3.05, 0], [3.28, -0.28], [3.35, -0.85], [3.34, -0.3], [3.45, -0.02], [3.65, 0],
      // n
      [3.8, -0.65], [4.02, -1.0], [4.18, -0.7], [4.18, -0.12], [4.32, -0.65], [4.54, -1.0], [4.7, -0.7], [4.7, -0.12], [4.92, 0],
      // i
      [5.12, -0.4], [5.28, -1.0], [5.25, -0.4], [5.35, -0.05], [5.6, 0], [5.8, 0],
    ],
  },
  herbs: {
    endX: 5.9,
    points: [
      // H
      [0, 0], [0.25, -0.5], [0.45, -1.5], [0.52, -2.35], [0.42, -2.42], [0.32, -2.1], [0.35, -1.1], [0.38, 0],
      [0.52, -0.8], [0.82, -1.12], [1.05, -0.95], [1.08, -2.1], [1.1, -2.4], [0.96, -2.3], [0.96, -1.2], [1.0, -0.15], [1.25, 0],
      // e
      [1.52, -0.28], [1.8, -0.62], [1.85, -0.9], [1.7, -1.0], [1.52, -0.82], [1.5, -0.4], [1.68, -0.04], [1.92, 0],
      // r
      [2.12, -0.4], [2.28, -0.98], [2.45, -0.92], [2.62, -0.98], [2.68, -0.5], [2.72, -0.08], [2.92, 0],
      // b
      [3.15, -0.38], [3.42, -1.25], [3.6, -2.15], [3.52, -2.45], [3.35, -2.25], [3.32, -1.35], [3.36, -0.35], [3.58, 0],
      [3.85, -0.18], [3.92, -0.65], [3.78, -0.95], [3.65, -0.85], [3.85, -0.78], [4.1, -0.78],
      // s
      [4.35, -0.6], [4.62, -0.98], [4.85, -0.75], [4.92, -0.32], [4.72, 0], [4.48, -0.1], [4.52, -0.25], [4.95, -0.1], [5.4, 0], [5.9, 0],
    ],
  },
};

function getCursiveWord(titleTop: string): CursiveWordDef {
  const lower = titleTop.toLowerCase();
  if (lower.includes('unani')) return CURSIVE_WORDS.unani;
  if (lower.includes('herb')) return CURSIVE_WORDS.herbs;
  return CURSIVE_WORDS.hikmat;
}

function spline(pts: [number, number][], passi: number): [number, number][] {
  const out: [number, number][] = [];
  const p: [number, number][] = [pts[0], ...pts, pts[pts.length - 1]];
  const dist = (a: [number, number], b: [number, number]) =>
    Math.max(1e-4, Math.sqrt(Math.hypot(b[0] - a[0], b[1] - a[1])));
  for (let i = 1; i < p.length - 2; i++) {
    const p0 = p[i - 1], p1 = p[i], p2 = p[i + 1], p3 = p[i + 2];
    const t0 = 0;
    const t1 = t0 + dist(p0, p1);
    const t2 = t1 + dist(p1, p2);
    const t3 = t2 + dist(p2, p3);
    for (let k = 0; k < passi; k++) {
      const t = t1 + ((t2 - t1) * k) / passi;
      const L = (
        a: [number, number],
        b: [number, number],
        ta: number,
        tb: number
      ): [number, number] => {
        const w = (t - ta) / (tb - ta);
        return [a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w];
      };
      const A1 = L(p0, p1, t0, t1);
      const A2 = L(p1, p2, t1, t2);
      const A3 = L(p2, p3, t2, t3);
      out.push(L(L(A1, A2, t0, t2), L(A2, A3, t1, t3), t1, t2));
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

interface GeomCache {
  P: [number, number][];
  a: Float64Array;
  lung: Float64Array;
  n: number;
  K: number;
  w: number;
  F0: number;
  iA: number;
  iB: number;
  idx: number[];
  M: number;
  bx: Float64Array;
  by: Float64Array;
  lam: Float64Array;
  tauMax: number;
  A: [number, number];
  B: [number, number];
  cos: Float64Array;
  sin: Float64Array;
  uL: number;
  uR: number;
  uy: number;
  W: number;
  H: number;
}

interface LineworkHeroTitleProps {
  titleTop: string;
  titleHighlight: string;
  slideKey: string;
  initialDelayMs?: number;
}

export function LineworkHeroTitle({
  titleTop,
  titleHighlight,
  slideKey,
  initialDelayMs = 0,
}: LineworkHeroTitleProps) {
  const prefersReduced = useReducedMotion();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const highlightRef = useRef<HTMLSpanElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const pathRef = useRef<SVGPathElement | null>(null);

  const [revealLetters, setRevealLetters] = useState(Boolean(prefersReduced));
  const [landed, setLanded] = useState(Boolean(prefersReduced));
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const [bounceAll, setBounceAll] = useState(false);

  const geomRef = useRef<GeomCache | null>(null);
  const stateRef = useRef({
    f: 0,
    u: prefersReduced ? 1 : 0,
    disegno: prefersReduced ? 1 : 0,
    onda: 0,
    pizzico: 0,
    forza: 0,
  });
  const twangRafRef = useRef<number | null>(null);

  const measureGeometry = useCallback(() => {
    const box = containerRef.current;
    const hl = highlightRef.current;
    const svg = svgRef.current;
    if (!box || !hl || !svg) return;

    const rBox = box.getBoundingClientRect();
    const rHl = hl.getBoundingClientRect();
    const W = Math.max(180, rBox.width);
    const H = Math.max(70, rBox.height);

    // Give extra vertical room below baseline so underline twang never clips
    svg.setAttribute('viewBox', `0 0 ${W.toFixed(1)} ${(H + 22).toFixed(1)}`);

    const cursive = getCursiveWord(titleTop);
    const WORD = cursive.points;
    const WORD_END = cursive.endX;

    const sl = clamp(SLANT, -0.3, 0.6);
    let minX = Infinity;
    let maxX = -Infinity;
    WORD.forEach(([x, y]) => {
      minX = Math.min(minX, x - y * sl);
      maxX = Math.max(maxX, x - y * sl);
    });
    const largo = maxX - minX;
    const K = Math.min((0.9 * W) / largo, (0.78 * H) / 2.45);
    const ox = (W - largo * K) / 2 - minX * K;
    const yb = H * 0.56 + 1.08 * K;
    const x0 = -24;
    const x1 = W + 24;
    const ds = W < 420 ? 1.8 : 2.2;

    const pts: [number, number][] = [
      [x0, yb],
      [ox - 1.2 * K, yb],
      [ox - 0.5 * K, yb],
      ...WORD.map(([x, y]): [number, number] => [ox + (x - y * sl) * K, yb + y * K]),
      [ox + (WORD_END + 0.6) * K, yb],
      [ox + (WORD_END + 1.3) * K, yb],
      [x1, yb],
    ];

    const denso = spline(pts, 18);
    const P: [number, number][] = [denso[0].slice() as [number, number]];
    let prima = denso[0];
    let resto = 0;
    for (let i = 1; i < denso.length; i++) {
      const q = denso[i];
      let tratto = Math.hypot(q[0] - prima[0], q[1] - prima[1]);
      while (resto + tratto >= ds) {
        const t = (ds - resto) / tratto;
        const np: [number, number] = [
          prima[0] + (q[0] - prima[0]) * t,
          prima[1] + (q[1] - prima[1]) * t,
        ];
        P.push(np);
        prima = np;
        tratto = Math.hypot(q[0] - prima[0], q[1] - prima[1]);
        resto = 0;
      }
      resto += tratto;
      prima = q;
    }
    P.push(denso[denso.length - 1].slice() as [number, number]);
    const n = P.length - 1;

    const a = new Float64Array(n);
    let ultimo = 0;
    for (let i = 0; i < n; i++) {
      let ang = Math.atan2(P[i + 1][1] - P[i][1], P[i + 1][0] - P[i][0]);
      while (ang - ultimo > Math.PI) ang -= Math.PI * 2;
      while (ang - ultimo < -Math.PI) ang += Math.PI * 2;
      a[i] = ang;
      ultimo = ang;
    }

    const lung = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      lung[i] = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]);
    }

    let iA = 0;
    while (iA < n && P[iA][0] < ox) iA++;
    let iB = n;
    const fine = ox + WORD_END * K;
    while (iB > iA + 2 && P[iB][0] > fine) iB--;

    const w = Math.max(4, (clamp(BEND, 0.2, 6) * K) / ds);
    let iC = 1;
    while (iC < iA && Math.abs(a[iC] - a[iC - 1]) < 1e-5 && Math.abs(a[iC]) < 1e-5) {
      iC++;
    }
    const F0 = iC - w - 2;

    const passo = Math.max(1, Math.round(4 / ds));
    const idx: number[] = [];
    for (let i = iA; i <= iB; i += passo) idx.push(i);
    if (idx[idx.length - 1] !== iB) idx.push(iB);
    const M = idx.length - 1;
    const A = P[iA];
    const B = P[iB];
    const Dx = new Float64Array(M + 1);
    const Dy = new Float64Array(M + 1);
    for (let i = 0; i <= M; i++) {
      const p = P[idx[i]];
      Dx[i] = p[0] - lerp(A[0], B[0], i / M);
      Dy[i] = p[1] - lerp(A[1], B[1], i / M);
    }

    const bx = new Float64Array(M);
    const by = new Float64Array(M);
    const lam = new Float64Array(M);
    for (let k = 1; k < M; k++) {
      const c2 = 2 * Math.cos((k * Math.PI) / M);
      let s0 = 0;
      let s1 = Math.sin((k * Math.PI) / M);
      let sx = 0;
      let sy = 0;
      for (let i = 1; i < M; i++) {
        sx += Dx[i] * s1;
        sy += Dy[i] * s1;
        const s2 = c2 * s1 - s0;
        s0 = s1;
        s1 = s2;
      }
      bx[k] = (sx * 2) / M;
      by[k] = (sy * 2) / M;
      lam[k] = 4 * Math.pow(Math.sin((k * Math.PI) / (2 * M)), 2);
    }

    const cos = new Float64Array(M + 1);
    const sin = new Float64Array(M + 1);
    for (let i = 0; i <= M; i++) {
      cos[i] = Math.cos((i * Math.PI) / M);
      sin[i] = Math.sin((i * Math.PI) / M);
    }

    // Underline sits neatly beneath the highlight line ("Proven Relief")
    const uL = Math.max(0, rHl.left - rBox.left + 2);
    const uR = Math.min(W, Math.max(uL + 80, rHl.right - rBox.left - 2));
    const uy = Math.max(H * 0.75, rHl.bottom - rBox.top + 4);

    geomRef.current = {
      P,
      a,
      lung,
      n,
      K,
      w,
      F0,
      iA,
      iB,
      idx,
      M,
      bx,
      by,
      lam,
      tauMax: 9 / Math.max(1e-5, lam[1]),
      A: A.slice() as [number, number],
      B: B.slice() as [number, number],
      cos,
      sin,
      uL,
      uR,
      uy,
      W,
      H,
    };
  }, [titleTop]);

  const drawPath = useCallback(() => {
    const geom = geomRef.current;
    const filo = pathRef.current;
    if (!geom || !filo) return;

    const st = stateRef.current;
    const punti: number[] = [];

    if (st.u > 0) {
      const { P, iA, iB, idx, M, bx, by, lam, tauMax, A, B, uL, uR, uy, n, cos, sin } = geom;
      const v = fase(st.u, 0, 0.72);
      const tau = 0.6 * (Math.pow(tauMax / 0.6 + 1, v) - 1);
      const e = inOut3(fase(st.u, 0.12, 0.7));
      const Ax = lerp(A[0], uL, e);
      const Ay = lerp(A[1], uy, e);
      const Bx = lerp(B[0], uR, e);
      const By = lerp(B[1], uy, e);

      const ritiro = in2(fase(st.u, 0, 0.32));
      const i0 = Math.round(lerp(0, iA, ritiro));
      const i1 = Math.round(lerp(n, iB, ritiro));
      for (let i = i0; i < iA; i++) punti.push(P[i][0], P[i][1]);

      let kMax = M - 1;
      while (kMax > 1 && lam[kMax] * tau > 11) kMax--;
      const pesoX = new Float64Array(kMax + 1);
      const pesoY = new Float64Array(kMax + 1);
      for (let k = 1; k <= kMax; k++) {
        const p = Math.exp(-lam[k] * tau);
        pesoX[k] = bx[k] * p;
        pesoY[k] = by[k] * p;
      }
      const corda = st.pizzico * (uR - uL) * 0.045 * clamp(TWANG, 0, 3);
      for (let i = 0; i <= M; i++) {
        let x = lerp(Ax, Bx, i / M);
        let y = lerp(Ay, By, i / M);
        if (tau < 1e-6) {
          x = P[idx[i]][0];
          y = P[idx[i]][1];
        } else if (i > 0 && i < M) {
          const c2 = 2 * cos[i];
          let s0 = 0;
          let s1 = sin[i];
          for (let k = 1; k <= kMax; k++) {
            x += pesoX[k] * s1;
            y += pesoY[k] * s1;
            const s2 = c2 * s1 - s0;
            s0 = s1;
            s1 = s2;
          }
        }
        if (corda) y += corda * sin[i];
        punti.push(x, y);
      }
      for (let i = iB + 1; i <= i1; i++) punti.push(P[i][0], P[i][1]);
    } else {
      const { P, a, lung, n, K, w, F0 } = geom;
      const F = lerp(F0, n, st.f);
      let x = P[0][0];
      let y = P[0][1];
      let th = 0;
      punti.push(x, y);
      const molla = clamp(SPRING, 0, 3) * 0.7;
      for (let i = 0; i < n; i++) {
        const z = (i - F) / w;
        if (z >= 1) break;
        let k = 1;
        if (z > 0) {
          const q = 1 - z;
          const s = Math.sin(Math.PI * q);
          k = smooth(q) + molla * s * s * q * q;
        }
        th += k * (a[i] - (i ? a[i - 1] : 0));
        x += Math.cos(th) * lung[i];
        y += Math.sin(th) * lung[i];
        punti.push(x, y);
      }
      const R = P[n];
      const d = Math.hypot(R[0] - x, R[1] - y);
      if (d > 1) {
        const h = Math.min(0.4 * d, 2.2 * K);
        const c1x = x + Math.cos(th) * h;
        const c1y = y + Math.sin(th) * h;
        const c2x = R[0] - h;
        const c2y = R[1];
        const m = Math.max(2, Math.ceil(d / 6));
        for (let j = 1; j <= m; j++) {
          const t = j / m;
          const v = 1 - t;
          punti.push(
            v * v * v * x + 3 * v * v * t * c1x + 3 * v * t * t * c2x + t * t * t * R[0],
            v * v * v * y + 3 * v * v * t * c1y + 3 * v * t * t * c2y + t * t * t * R[1]
          );
        }
      }
    }

    if (st.onda) {
      const amp = st.onda * geom.K * 0.14;
      for (let j = 0; j < punti.length; j += 2) {
        const x = punti[j];
        punti[j + 1] +=
          amp *
          Math.sin((x / geom.W) * Math.PI * 3.2 + 0.6) *
          Math.sin(clamp(x / geom.W, 0, 1) * Math.PI);
      }
    }

    if (punti.length < 2) return;
    let d = `M${punti[0].toFixed(1)} ${punti[1].toFixed(1)}`;
    for (let j = 2; j < punti.length; j += 2) {
      d += `L${punti[j].toFixed(1)} ${punti[j + 1].toFixed(1)}`;
    }
    filo.setAttribute('d', d);

    const spesso = LINE * lerp(1, clamp(INK, 0.5, 4), inOut2(fase(st.u, 0.45, 0.85)));
    filo.style.strokeWidth = spesso.toFixed(2);
    if (st.disegno < 1) {
      filo.setAttribute('pathLength', '1');
      filo.style.strokeDasharray = `${st.disegno.toFixed(4)} 2`;
    } else if (filo.hasAttribute('pathLength')) {
      filo.removeAttribute('pathLength');
      filo.style.strokeDasharray = '';
    }
  }, []);

  const triggerTwang = useCallback(
    (strength: number) => {
      if (prefersReduced || !TWANG) return;
      if (twangRafRef.current) cancelAnimationFrame(twangRafRef.current);
      const start = performance.now();
      const duration = 1400;
      const step = (now: number) => {
        const t = Math.min(1, (now - start) / duration);
        stateRef.current.pizzico =
          strength * Math.sin(t * Math.PI * 10) * Math.pow(1 - t, 2.4);
        drawPath();
        if (t < 1) {
          twangRafRef.current = requestAnimationFrame(step);
        } else {
          stateRef.current.pizzico = 0;
          drawPath();
        }
      };
      twangRafRef.current = requestAnimationFrame(step);
    },
    [drawPath, prefersReduced]
  );

  useEffect(() => {
    measureGeometry();
    const onResize = () => {
      measureGeometry();
      drawPath();
    };
    window.addEventListener('resize', onResize);
    if (document.fonts?.ready) {
      document.fonts.ready.then(onResize);
    }
    return () => window.removeEventListener('resize', onResize);
  }, [measureGeometry, drawPath, slideKey]);

  useEffect(() => {
    if (prefersReduced) {
      stateRef.current = {
        f: 1,
        u: 1,
        disegno: 1,
        onda: 0,
        pizzico: 0,
        forza: 0,
      };
      setRevealLetters(true);
      setLanded(true);
      measureGeometry();
      drawPath();
      return;
    }

    setRevealLetters(false);
    setLanded(false);
    setBounceAll(false);
    stateRef.current = {
      f: 0,
      u: 0,
      disegno: 0,
      onda: 1,
      pizzico: 0,
      forza: 0,
    };
    measureGeometry();
    drawPath();

    let animId = 0;
    let delayTimer = 0;
    let hasRevealed = false;
    let hasLanded = false;

    const startTimeline = () => {
      const startTime = performance.now();
      const loop = (now: number) => {
        const sec = (now - startTime) / 1000;

        // 0.00 - 0.35s: horizontal line sweeps in with elastic ripple
        const drawT = clamp(sec / 0.35, 0, 1);
        stateRef.current.disegno = inOut3(drawT);
        stateRef.current.onda = drawT < 1 ? (1 - drawT) * Math.cos(drawT * Math.PI * 2.5) * 0.45 : 0;

        // 0.25 - 1.20s: curvature wave ties line into cursive "Hikmat" / "Unani" / "Herbs"
        const writeT = clamp((sec - 0.25) / 0.95, 0, 1);
        stateRef.current.f = writeT;

        // 1.42 - 2.17s: brief readable pause, then sine heat flow melts loops into underline
        const meltT = clamp((sec - 1.42) / 0.75, 0, 1);
        stateRef.current.u = meltT;

        if (meltT >= 0.72 && !hasRevealed) {
          hasRevealed = true;
          setRevealLetters(true);
        }

        if (meltT >= 1 && !hasLanded) {
          hasLanded = true;
          setLanded(true);
          setBounceAll(true);
          triggerTwang(1);
          window.setTimeout(() => setBounceAll(false), 750);
        }

        drawPath();

        if (sec < 2.22) {
          animId = requestAnimationFrame(loop);
        }
      };
      animId = requestAnimationFrame(loop);
    };

    if (initialDelayMs > 0) {
      delayTimer = window.setTimeout(startTimeline, initialDelayMs);
    } else {
      startTimeline();
    }

    return () => {
      if (delayTimer) clearTimeout(delayTimer);
      if (animId) cancelAnimationFrame(animId);
      if (twangRafRef.current) cancelAnimationFrame(twangRafRef.current);
    };
  }, [slideKey, prefersReduced, initialDelayMs, measureGeometry, drawPath, triggerTwang]);

  const renderAnimatedWord = (
    text: string,
    linePrefix: string,
    baseDelay: number,
    className: string
  ) => {
    const chars = Array.from(text);
    return (
      <span className={`block overflow-hidden pb-0.5 ${className}`}>
        {chars.map((char, idx) => {
          const key = `${linePrefix}-${idx}`;
          const isHovered = hoveredKey === key;
          return (
            <motion.span
              key={key}
              aria-hidden="true"
              onPointerEnter={() => {
                if (!landed || prefersReduced) return;
                setHoveredKey(key);
                triggerTwang(0.45);
              }}
              onPointerLeave={() => {
                if (hoveredKey === key) setHoveredKey(null);
              }}
              initial={
                prefersReduced
                  ? { y: '0%', rotate: 0, opacity: 1 }
                  : { y: '125%', rotate: 7, opacity: 0 }
              }
              animate={
                revealLetters
                  ? {
                      y: isHovered ? -5 : bounceAll ? -3 : 0,
                      rotate: 0,
                      opacity: 1,
                    }
                  : { y: '125%', rotate: 7, opacity: 0 }
              }
              transition={{
                y: isHovered
                  ? { type: 'spring', stiffness: 460, damping: 14 }
                  : bounceAll
                  ? { type: 'spring', stiffness: 360, damping: 12, delay: idx * 0.015 }
                  : {
                      type: 'spring',
                      stiffness: 260,
                      damping: 18,
                      mass: 0.75,
                      delay: baseDelay + idx * 0.028,
                    },
                rotate: { duration: 0.42, delay: baseDelay + idx * 0.028, ease: [0.22, 1, 0.36, 1] },
                opacity: { duration: 0.28, delay: baseDelay + idx * 0.025 },
              }}
              className="inline-block origin-bottom-left cursor-pointer select-none"
            >
              {char === ' ' ? '\u00A0' : char}
            </motion.span>
          );
        })}
      </span>
    );
  };

  return (
    <div
      ref={containerRef}
      onClick={() => {
        if (landed && !prefersReduced) {
          triggerTwang(0.85);
          setBounceAll(true);
          window.setTimeout(() => setBounceAll(false), 600);
        }
      }}
      title={landed ? 'Click or hover letters to pluck the line' : undefined}
      className="relative inline-block cursor-pointer"
    >
      {/* Animated Curvature & Heat-Flow SVG Stage */}
      <svg
        ref={svgRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 w-full h-[calc(100%+22px)] overflow-visible z-20"
      >
        <path
          ref={pathRef}
          fill="none"
          stroke="#facc15"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{
            filter: 'drop-shadow(0 0 6px rgba(250, 204, 21, 0.45))',
          }}
        />
      </svg>

      <h1
        aria-label={`${titleTop} ${titleHighlight}`}
        className="font-display font-extrabold text-[30px] sm:text-[38px] leading-[1.1] tracking-tight relative z-10 pb-1.5"
      >
        {renderAnimatedWord(titleTop, 'top', 0, 'text-white')}
        <span ref={highlightRef} className="inline-block">
          {renderAnimatedWord(titleHighlight, 'bot', 0.14, 'text-[#facc15]')}
        </span>
      </h1>
    </div>
  );
}
