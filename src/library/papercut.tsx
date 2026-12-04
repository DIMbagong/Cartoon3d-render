// papercut.tsx — layered paper-cutout builders (STYLE TEST,
// 2026-12-03, deaji's order after studying the @fathulfarhani
// Threads reference: "Pake Muse AI emang mantep" — a ~35 s
// layered papercut horror micro-story). Pure Remotion/React+SVG,
// no three.js. The craft rules that make it read as CUT PAPER
// and not flat vector:
//  1. GRAIN — every paper shape passes an feTurbulence filter:
//     a low-frequency displacement wobbles the silhouette edge
//     (hand-cut, never geometrically perfect) and a fractal-noise
//     alpha speckle darkens the fill unevenly (paper mottle).
//  2. IRREGULAR PATHS — shapes are generated from jittered,
//     smoothed point rings (seeded PRNG, fully deterministic),
//     never from perfect rects/circles.
//  3. DEPTH — every layer/shape carries a soft drop shadow onto
//     whatever is behind it; scenes stack 4–5 parallax layers.
//  4. LIGHT EDGE — a faint warm-white stroke on shapes catches
//     the "cut edge" of the paper sheet.
// All animation values are pure functions of the frame — no
// Math.random at render time (seeded rng only).
import React from "react";

// ---------------- deterministic rng + path helpers ----------------
export const pcRng = (seed: number) => {
  let a = seed >>> 0 || 1;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

type Pt = [number, number];

// Catmull-Rom → cubic bezier smoothing through pts.
const smoothPath = (pts: Pt[], close = true): string => {
  if (pts.length < 3) return "";
  const n = pts.length;
  const get = (i: number): Pt => pts[((i % n) + n) % n];
  let d = `M${get(0)[0].toFixed(1)},${get(0)[1].toFixed(1)}`;
  for (let i = 0; i < n; i++) {
    const p0 = get(i - 1), p1 = get(i), p2 = get(i + 1), p3 = get(i + 2);
    const c1: Pt = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2: Pt = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return close ? d + " Z" : d;
};

// Organic blob (tree canopy, bush, cloud) — radius varies by a
// seeded amount around the ring.
export const blobPath = (cx: number, cy: number, r: number, seed: number, irr = 0.18, n = 11): string => {
  const rnd = pcRng(seed);
  const pts: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const rr = r * (1 + (rnd() * 2 - 1) * irr);
    pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.86]);
  }
  return smoothPath(pts);
};

// Near-circle with a hand-cut wobble (moon disc, rings, pulley).
export const roughCirclePath = (cx: number, cy: number, r: number, seed: number, amp = 0.022, n = 16): string => {
  const rnd = pcRng(seed);
  const pts: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const rr = r * (1 + (rnd() * 2 - 1) * amp);
    pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
  }
  return smoothPath(pts);
};

// Open ring (stroke only) — same wobble, no fill.
export const roughRingPath = roughCirclePath;

// Rolling hill silhouette spanning [x0,x1], top edge undulating
// around yTop, closed down to yBase.
export const hillPath = (x0: number, x1: number, yTop: number, yBase: number, seed: number, amp = 26, step = 110): string => {
  const rnd = pcRng(seed);
  const pts: Pt[] = [[x0, yBase]];
  const top: Pt[] = [];
  for (let x = x0; x <= x1; x += step) top.push([x, yTop + (rnd() * 2 - 1) * amp]);
  top.push([x1, yTop + (rnd() * 2 - 1) * amp]);
  const topD = smoothPath(top, false).replace(/^M[^C]+/, (m) => m);
  // build manually: start at first top point, smooth through, then close
  const n = top.length;
  let d = `M${top[0][0]},${top[0][1].toFixed(1)}`;
  for (let i = 0; i < n - 1; i++) {
    const p0 = top[Math.max(0, i - 1)], p1 = top[i], p2 = top[i + 1], p3 = top[Math.min(n - 1, i + 2)];
    const c1: Pt = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2: Pt = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  void topD;
  return d + ` L${x1},${yBase} L${x0},${yBase} Z`;
};

// Slightly irregular quad/rect as a closed path (walls, planks,
// posts, doors) — corners nudged by the seeded rng.
export const roughRectPath = (x: number, y: number, w: number, h: number, seed: number, amp = 2.2): string => {
  const rnd = pcRng(seed);
  const j = () => (rnd() * 2 - 1) * amp;
  const pts: Pt[] = [
    [x + j(), y + j()], [x + w + j(), y + j()],
    [x + w + j(), y + h + j()], [x + j(), y + h + j()],
  ];
  // straight-ish edges with one midpoint nudge each — paper, not jelly
  const mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2 + j(), (a[1] + b[1]) / 2 + j()];
  const ring: Pt[] = [pts[0], mid(pts[0], pts[1]), pts[1], mid(pts[1], pts[2]), pts[2], mid(pts[2], pts[3]), pts[3], mid(pts[3], pts[0])];
  return smoothPath(ring);
};

// Sharp-cornered jittered rect as a straight polyline (NO
// smoothing) — for shapes that must stay architectural
// (window frames/glass): the smoothed variant bows the edges
// and reads as a cushion at large sizes.
export const roughPolyPath = (x: number, y: number, w: number, h: number, seed: number, amp = 1.6): string => {
  const rnd = pcRng(seed);
  const j = () => (rnd() * 2 - 1) * amp;
  const pts: Pt[] = [
    [x + j(), y + j()], [x + w / 2 + j(), y + j()], [x + w + j(), y + j()],
    [x + w + j(), y + h / 2 + j()], [x + w + j(), y + h + j()],
    [x + w / 2 + j(), y + h + j()], [x + j(), y + h + j()],
    [x + j(), y + h / 2 + j()],
  ];
  return pts.map((p, i) => `${i === 0 ? "M" : "L"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ") + " Z";
};

// ---------------- shared defs: grain filters + gradients ----------------
// Render ONCE inside every scene SVG.
export const PaperDefs: React.FC = () => (
  <defs>
    {/* strong paper: edge displacement + dark mottle */}
    <filter id="pcPaper" x="-6%" y="-6%" width="112%" height="112%">
      <feTurbulence type="fractalNoise" baseFrequency="0.011 0.017" numOctaves="2" seed="7" result="dn" />
      <feDisplacementMap in="SourceGraphic" in2="dn" scale="6" result="disp" />
      <feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="2" seed="11" result="gn" />
      <feColorMatrix in="gn" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0.75 0.75 0.75 0 -0.85" result="ga" />
      <feComposite in="ga" in2="disp" operator="in" result="grain" />
      <feMerge>
        <feMergeNode in="disp" />
        <feMergeNode in="grain" />
      </feMerge>
    </filter>
    {/* soft paper: mottle only (small pieces, faces, windows) */}
    <filter id="pcPaperSoft" x="-6%" y="-6%" width="112%" height="112%">
      <feTurbulence type="fractalNoise" baseFrequency="0.6" numOctaves="2" seed="23" result="gn" />
      <feColorMatrix in="gn" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0.7 0.7 0.7 0 -0.95" result="ga" />
      <feComposite in="ga" in2="SourceAlpha" operator="in" result="grain" />
      <feMerge>
        <feMergeNode in="SourceGraphic" />
        <feMergeNode in="grain" />
      </feMerge>
    </filter>
    <radialGradient id="pcMoonGrad" cx="42%" cy="38%" r="75%">
      <stop offset="0%" stopColor="#fdf6e0" />
      <stop offset="62%" stopColor="#f3e3bc" />
      <stop offset="100%" stopColor="#e2cd96" />
    </radialGradient>
    <radialGradient id="pcGlowAmber" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#ffcf7d" stopOpacity="0.95" />
      <stop offset="45%" stopColor="#ffb84d" stopOpacity="0.45" />
      <stop offset="100%" stopColor="#ffb84d" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="pcGlowMoon" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#f6ead2" stopOpacity="0.5" />
      <stop offset="55%" stopColor="#f6ead2" stopOpacity="0.16" />
      <stop offset="100%" stopColor="#f6ead2" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="pcMouth" cx="50%" cy="42%" r="65%">
      <stop offset="0%" stopColor="#01020a" />
      <stop offset="70%" stopColor="#02040d" />
      <stop offset="100%" stopColor="#0a1128" />
    </radialGradient>
    <linearGradient id="pcStone" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#33477a" />
      <stop offset="55%" stopColor="#24355e" />
      <stop offset="100%" stopColor="#182747" />
    </linearGradient>
    <linearGradient id="pcWood" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#5d4430" />
      <stop offset="50%" stopColor="#6e5138" />
      <stop offset="100%" stopColor="#4a3524" />
    </linearGradient>
    <linearGradient id="pcPath" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#2a3a68" />
      <stop offset="100%" stopColor="#1a2749" />
    </linearGradient>
    {/* ---- DIORAMA EXTENSION (2026-12-03, produksi "Kertas") ----
        Palet hangat terang kategori Sejarah + glow dalam adegan. */}
    <linearGradient id="pcKraftGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#e8cf9f" />
      <stop offset="55%" stopColor="#d9b98a" />
      <stop offset="100%" stopColor="#bd9264" />
    </linearGradient>
    <linearGradient id="pcWarmSky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#fbeecb" />
      <stop offset="60%" stopColor="#f3ddb0" />
      <stop offset="100%" stopColor="#e8c88f" />
    </linearGradient>
    <radialGradient id="pcLanternGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#ffe9b0" stopOpacity="0.95" />
      <stop offset="35%" stopColor="#ffc95e" stopOpacity="0.6" />
      <stop offset="70%" stopColor="#f5b942" stopOpacity="0.18" />
      <stop offset="100%" stopColor="#f5b942" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="pcCandleGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#ffe6a8" stopOpacity="0.95" />
      <stop offset="40%" stopColor="#ffbf5e" stopOpacity="0.5" />
      <stop offset="100%" stopColor="#ffbf5e" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="pcWarmWash" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#ffcf7d" stopOpacity="0.35" />
      <stop offset="100%" stopColor="#ffcf7d" stopOpacity="0" />
    </radialGradient>
    {/* ---- KOMPAS EXTENSION (2026-12-04, produksi "Kompas") ----
        Laut dalam + emas jarum di atas palet kraft Kertas. */}
    <linearGradient id="pcSeaGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#274b73" />
      <stop offset="55%" stopColor="#1d3a5c" />
      <stop offset="100%" stopColor="#16324e" />
    </linearGradient>
    <radialGradient id="pcGoldGrad" cx="42%" cy="38%" r="75%">
      <stop offset="0%" stopColor="#ffe9b0" />
      <stop offset="55%" stopColor="#f5b942" />
      <stop offset="100%" stopColor="#c98f1e" />
    </radialGradient>
    {/* serat kraft kasar: displacement anisotropik (serat memanjang)
        + mottle kasar yang lebih terlihat dari pcPaper */}
    <filter id="pcKraft" x="-6%" y="-6%" width="112%" height="112%">
      <feTurbulence type="fractalNoise" baseFrequency="0.012 0.09" numOctaves="3" seed="5" result="fiber" />
      <feDisplacementMap in="SourceGraphic" in2="fiber" scale="9" result="disp" />
      <feTurbulence type="fractalNoise" baseFrequency="0.09" numOctaves="2" seed="17" result="gn" />
      <feColorMatrix in="gn" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0.8 0.8 0.8 0 -0.75" result="ga" />
      <feComposite in="ga" in2="disp" operator="in" result="grain" />
      <feMerge>
        <feMergeNode in="disp" />
        <feMergeNode in="grain" />
      </feMerge>
    </filter>
    {/* sobekan kasar: displacement lebih besar untuk tepi robek */}
    <filter id="pcTorn" x="-8%" y="-8%" width="116%" height="116%">
      <feTurbulence type="fractalNoise" baseFrequency="0.02 0.05" numOctaves="2" seed="9" result="dn" />
      <feDisplacementMap in="SourceGraphic" in2="dn" scale="14" result="disp" />
      <feTurbulence type="fractalNoise" baseFrequency="0.5" numOctaves="2" seed="13" result="gn" />
      <feColorMatrix in="gn" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0.7 0.7 0.7 0 -0.9" result="ga" />
      <feComposite in="ga" in2="disp" operator="in" result="grain" />
      <feMerge>
        <feMergeNode in="disp" />
        <feMergeNode in="grain" />
      </feMerge>
    </filter>
    {/* ubin kertas bermotif (lantai ref 2): wajik slate + bunga terakota */}
    <pattern id="pcTiles" width="76" height="76" patternUnits="userSpaceOnUse">
      <rect width="76" height="76" fill="#e9d6ae" />
      <rect x="2" y="2" width="72" height="72" fill="none" stroke="#b98d5e" strokeWidth="1.6" opacity="0.55" />
      <path d="M38,16 L54,38 L38,60 L22,38 Z" fill="#8b9bb0" opacity="0.5" />
      <circle cx="38" cy="38" r="7" fill="#b4552d" opacity="0.55" />
      <circle cx="38" cy="16" r="3.4" fill="#b4552d" opacity="0.45" />
      <circle cx="38" cy="60" r="3.4" fill="#b4552d" opacity="0.45" />
      <circle cx="16" cy="38" r="3.4" fill="#b4552d" opacity="0.45" />
      <circle cx="60" cy="38" r="3.4" fill="#b4552d" opacity="0.45" />
    </pattern>
  </defs>
);

// ---------------- the paper shape primitive ----------------
export const PaperShape: React.FC<{
  d: string;
  fill: string;
  grain?: "paper" | "soft" | "none";
  shadow?: number; // px of drop shadow onto the layer behind (the depth cue)
  opacity?: number;
  stroke?: string;
  strokeWidth?: number;
}> = ({ d, fill, grain = "paper", shadow, opacity, stroke, strokeWidth }) => (
  <g
    opacity={opacity}
    style={shadow ? { filter: `drop-shadow(0 ${shadow}px ${Math.max(2, shadow * 0.75)}px rgba(2,6,22,0.6))` } : undefined}
  >
    <path
      d={d}
      fill={fill}
      filter={grain === "none" ? undefined : `url(#${grain === "paper" ? "pcPaper" : "pcPaperSoft"})`}
      stroke={stroke ?? "rgba(246,234,210,0.10)"}
      strokeWidth={strokeWidth ?? 1.4}
    />
  </g>
);

// ---------------- sky dressing ----------------
export const Stars: React.FC<{ f: number; seed: number; count?: number; w?: number; h?: number }> = ({
  f, seed, count = 46, w = 900, h = 620,
}) => {
  const rnd = pcRng(seed);
  const stars = Array.from({ length: count }, () => ({
    x: rnd() * w, y: rnd() * h, r: 0.9 + rnd() * 1.7,
    sp: 0.02 + rnd() * 0.05, ph: rnd() * Math.PI * 2,
  }));
  return (
    <g>
      {stars.map((s, i) => (
        <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#dfe7ff"
          opacity={0.35 + 0.4 * (0.5 + 0.5 * Math.sin(f * s.sp * 6 + s.ph))} />
      ))}
    </g>
  );
};

export const Fireflies: React.FC<{
  f: number; seed: number; count?: number;
  x: number; y: number; w: number; h: number; dim?: number;
}> = ({ f, seed, count = 12, x, y, w, h, dim = 1 }) => {
  const rnd = pcRng(seed);
  const flies = Array.from({ length: count }, () => ({
    bx: rnd(), by: rnd(), ax: 14 + rnd() * 30, ay: 10 + rnd() * 22,
    fx: 0.008 + rnd() * 0.014, fy: 0.006 + rnd() * 0.012,
    px: rnd() * Math.PI * 2, py: rnd() * Math.PI * 2,
    ps: 0.03 + rnd() * 0.05, pp: rnd() * Math.PI * 2,
  }));
  return (
    <g>
      {flies.map((fl, i) => {
        const cx = x + fl.bx * w + Math.sin(f * fl.fx * 6 + fl.px) * fl.ax;
        const cy = y + fl.by * h + Math.cos(f * fl.fy * 6 + fl.py) * fl.ay;
        const pulse = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(f * fl.ps * 6 + fl.pp));
        return (
          <g key={i} opacity={dim}>
            <circle cx={cx} cy={cy} r={8.5} fill="#ffe9a3" opacity={0.16 * pulse} />
            <circle cx={cx} cy={cy} r={2.4} fill="#ffefa8" opacity={0.95 * pulse} />
          </g>
        );
      })}
    </g>
  );
};

// ---------------- the ringed moon ----------------
export const RingMoon: React.FC<{ cx: number; cy: number; r: number; f: number; seed?: number }> = ({
  cx, cy, r, f, seed = 41,
}) => {
  const pulse = 0.85 + 0.15 * Math.sin(f * 0.021);
  return (
    <g>
      <circle cx={cx} cy={cy} r={r * 2.05} fill="url(#pcGlowMoon)" opacity={pulse} />
      {[1.55, 1.33, 1.16].map((k, i) => (
        <path key={i} d={roughRingPath(cx, cy, r * k, seed + i * 7, 0.012)}
          fill="none" stroke="#f6ead2" strokeWidth={i === 2 ? 3 : 2.2}
          opacity={[0.16, 0.26, 0.42][i]} />
      ))}
      <g style={{ filter: "drop-shadow(0 10px 22px rgba(2,6,22,0.45))" }}>
        <path d={roughCirclePath(cx, cy, r, seed + 31)} fill="url(#pcMoonGrad)" filter="url(#pcPaperSoft)" />
      </g>
      {/* crater speckles */}
      {[[0.3, 0.25, 0.16], [-0.35, 0.4, 0.12], [0.05, -0.42, 0.1], [-0.15, -0.1, 0.08]].map(([dx, dy, rr], i) => (
        <circle key={i} cx={cx + dx * r} cy={cy + dy * r} r={rr * r} fill="#cbb27a" opacity={0.18} />
      ))}
    </g>
  );
};

// ---------------- vegetation ----------------
export const PaperTree: React.FC<{ x: number; y: number; h: number; seed: number; tone?: string; shadow?: number }> = ({
  x, y, h, seed, tone = "#12264a", shadow = 7,
}) => {
  const trunkW = h * 0.055;
  const trunk = `M${x - trunkW},${y} C${x - trunkW * 0.6},${y - h * 0.3} ${x - trunkW * 0.4},${y - h * 0.45} ${x - trunkW * 0.2},${y - h * 0.62} L${x + trunkW * 0.2},${y - h * 0.62} C${x + trunkW * 0.4},${y - h * 0.45} ${x + trunkW * 0.6},${y - h * 0.3} ${x + trunkW},${y} Z`;
  return (
    <g>
      <PaperShape d={trunk} fill="#1a1430" shadow={shadow} />
      <PaperShape d={blobPath(x, y - h * 0.78, h * 0.30, seed)} fill={tone} shadow={shadow} />
      <PaperShape d={blobPath(x - h * 0.17, y - h * 0.62, h * 0.20, seed + 3)} fill={tone} />
      <PaperShape d={blobPath(x + h * 0.18, y - h * 0.64, h * 0.21, seed + 5)} fill={tone} />
    </g>
  );
};

export const PaperPine: React.FC<{ x: number; y: number; h: number; seed: number; tone?: string }> = ({
  x, y, h, seed, tone = "#0e2142",
}) => {
  const rnd = pcRng(seed);
  const tier = (cy: number, w: number, hh: number) => {
    const j = () => (rnd() * 2 - 1) * 4;
    return `M${x + j()},${cy - hh} L${x + w / 2 + j()},${cy} L${x + w * 0.18},${cy - hh * 0.18} L${x - w * 0.18},${cy - hh * 0.18} L${x - w / 2 + j()},${cy} Z`;
  };
  return (
    <g>
      <rect x={x - h * 0.03} y={y - h * 0.16} width={h * 0.06} height={h * 0.16} fill="#1a1430" />
      <PaperShape d={tier(y - h * 0.08, h * 0.62, h * 0.42)} fill={tone} shadow={6} />
      <PaperShape d={tier(y - h * 0.38, h * 0.5, h * 0.4)} fill={tone} />
      <PaperShape d={tier(y - h * 0.66, h * 0.36, h * 0.38)} fill={tone} />
    </g>
  );
};

// Grass strip: seeded blades along [x0,x1] at baseY, swaying.
export const GrassStrip: React.FC<{
  f: number; x0: number; x1: number; y: number; seed: number; count?: number; tone?: string; hMax?: number;
}> = ({ f, x0, x1, y, seed, count = 42, tone = "#1b3260", hMax = 54 }) => {
  const rnd = pcRng(seed);
  const blades = Array.from({ length: count }, (_, i) => ({
    x: x0 + ((x1 - x0) * (i + rnd() * 0.7)) / count,
    h: 20 + rnd() * hMax, lean: (rnd() * 2 - 1) * 13,
    ph: rnd() * Math.PI * 2, w: 3.4 + rnd() * 2.4,
    tone: rnd() > 0.5 ? tone : "#16294f",
  }));
  return (
    <g>
      {blades.map((b, i) => {
        const sway = Math.sin(f * 0.045 + b.ph) * 3.2;
        return (
          <path key={i}
            d={`M${b.x - b.w / 2},${y} Q${b.x + b.lean * 0.4},${y - b.h * 0.6} ${b.x + b.lean + sway},${y - b.h} Q${b.x + b.lean * 0.3},${y - b.h * 0.55} ${b.x + b.w / 2},${y} Z`}
            fill={b.tone} opacity={0.95} />
        );
      })}
    </g>
  );
};

// ---------------- houses ----------------
export const PaperHouse: React.FC<{
  x: number; y: number; w: number; h: number; seed: number;
  wall?: string; roof?: string; lit?: number; shadow?: number;
}> = ({ x, y, w, h, seed, wall = "#1d3468", roof = "#0d1a38", lit = 1, shadow = 8 }) => {
  const rnd = pcRng(seed);
  const roofH = h * 0.34;
  const body = roughRectPath(x, y - h + roofH * 0.5, w, h - roofH * 0.5, seed);
  const roofD = `M${x - w * 0.09},${y - h + roofH * 0.62} L${x + w / 2},${y - h - roofH * 0.28} L${x + w * 1.09},${y - h + roofH * 0.62} L${x + w * 0.94},${y - h + roofH * 0.62} L${x + w / 2},${y - h + roofH * 0.05} L${x + w * 0.06},${y - h + roofH * 0.62} Z`;
  const wins: { cx: number; cy: number; s: number }[] = [];
  const n = Math.max(0, lit);
  for (let i = 0; i < n; i++) {
    wins.push({
      cx: x + w * (0.28 + 0.44 * (n === 1 ? rnd() * 0.5 : i / (n - 1))),
      cy: y - h * (0.34 + rnd() * 0.2), s: 15 + rnd() * 7,
    });
  }
  return (
    <g>
      <PaperShape d={body} fill={wall} shadow={shadow} />
      <PaperShape d={roofD} fill={roof} shadow={5} />
      {/* door */}
      <path d={roughRectPath(x + w * 0.42, y - h * 0.36, w * 0.17, h * 0.36, seed + 9, 1.4)} fill="#0a1226" opacity={0.9} />
      {wins.map((wn, i) => (
        <g key={i}>
          <circle cx={wn.cx} cy={wn.cy} r={wn.s * 2.3} fill="url(#pcGlowAmber)" opacity={0.75} />
          <path d={roughRectPath(wn.cx - wn.s / 2, wn.cy - wn.s / 2, wn.s, wn.s * 1.2, seed + 20 + i, 1.1)}
            fill="#ffb84d" filter="url(#pcPaperSoft)" />
          <rect x={wn.cx - 1.1} y={wn.cy - wn.s * 0.6} width={2.2} height={wn.s * 1.2} fill="#7a4416" opacity={0.8} />
        </g>
      ))}
    </g>
  );
};

// ---------------- the well (hero prop) ----------------
// Local coords: origin at the rim centre; body hangs DOWN to
// +160, posts rise to -218, roof apex -308. Rig props:
// pulleyAngle (deg), ropeLen (px from pulley to bucket top),
// sway (deg, bucket pendulum), boards (S1: planked shut),
// creak (deg, board shudder), bucketFade (0..1 into the dark).
export const PaperWell: React.FC<{
  x: number; y: number; scale?: number; seed?: number;
  pulleyAngle?: number; ropeLen?: number; sway?: number;
  boards?: boolean; creak?: number; bucketFade?: number; dark?: number;
}> = ({ x, y, scale = 1, seed = 77, pulleyAngle = 0, ropeLen = 60, sway = 0, boards = false, creak = 0, bucketFade = 0, dark = 0 }) => {
  const bodyD = `M-152,2 C-160,58 -154,112 -140,158 L140,158 C154,112 160,58 152,2 C100,26 -100,26 -152,2 Z`;
  const plank = (py: number, rot: number, wdt: number, sd: number) => (
    <g transform={`rotate(${rot} 0 ${py})`}>
      <PaperShape d={roughRectPath(-wdt / 2, py - 10, wdt, 20, sd, 1.6)} fill="url(#pcWood)" grain="paper" shadow={4} />
      <circle cx={-wdt / 2 + 16} cy={py} r={2.6} fill="#2c1c10" />
      <circle cx={wdt / 2 - 16} cy={py} r={2.6} fill="#2c1c10" />
    </g>
  );
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      {/* posts + roof + crossbar (behind the body) */}
      <PaperShape d={roughRectPath(-172, -218, 24, 232, seed + 1)} fill="url(#pcWood)" shadow={7} />
      <PaperShape d={roughRectPath(148, -218, 24, 232, seed + 2)} fill="url(#pcWood)" shadow={7} />
      <PaperShape d={`M-228,-212 L0,-308 L228,-212 L186,-212 L0,-272 L-186,-212 Z`} fill="#31456e" shadow={8} />
      <rect x={-196} y={-216} width={392} height={7} rx={3} fill="#22335a" opacity={0.85} />
      <PaperShape d={roughRectPath(-152, -200, 304, 15, seed + 3, 1.4)} fill="#3c2a1e" shadow={4} />
      {/* rope + bucket (behind the front body, over the mouth) */}
      {!boards && (
        <g>
          <path d={`M0,-192 Q${sway * 1.6},${-192 + ropeLen / 2} ${sway * 3.1},${-192 + ropeLen}`}
            fill="none" stroke="#c9b18a" strokeWidth={4.5} strokeLinecap="round" opacity={0.95} />
          <g transform={`translate(${sway * 3.1} ${-192 + ropeLen}) rotate(${sway})`} opacity={1 - bucketFade}>
            <path d="M-21,4 A21,21 0 0 1 21,4" fill="none" stroke="#8a6f4d" strokeWidth={4} />
            <PaperShape d={`M-19,4 L19,4 L14,40 L-14,40 Z`} fill="url(#pcWood)" grain="soft" shadow={3} />
            <rect x={-17.5} y={13} width={35} height={4} fill="#2e2015" opacity={0.7} />
            <rect x={-15.5} y={29} width={31} height={4} fill="#2e2015" opacity={0.7} />
            <ellipse cx={0} cy={5} rx={18} ry={4.5} fill="#0a1128" opacity={0.85} />
          </g>
        </g>
      )}
      {/* pulley (turns by itself in S6) */}
      <g transform={`rotate(${pulleyAngle} 0 -192)`}>
        <circle cx={0} cy={-192} r={17} fill="#6e5138" stroke="#2e2015" strokeWidth={3} />
        {[0, 60, 120].map((a) => (
          <line key={a} x1={-13} y1={-192} x2={13} y2={-192} stroke="#2e2015" strokeWidth={3.4}
            transform={`rotate(${a} 0 -192)`} />
        ))}
        <circle cx={0} cy={-192} r={4} fill="#2e2015" />
      </g>
      {/* body + rim + mouth */}
      <PaperShape d={bodyD} fill="url(#pcStone)" shadow={10} />
      {/* stone courses */}
      {[42, 82, 120].map((yy, i) => (
        <path key={i} d={`M${-146 + i * 6},${yy} C-60,${yy + 13} 60,${yy + 13} ${146 - i * 6},${yy}`}
          fill="none" stroke="rgba(246,234,210,0.10)" strokeWidth={3} />
      ))}
      {[-70, 0, 74].map((xx, i) => (
        <path key={i} d={`M${xx},${52 + (i % 2) * 34} l0,22`} stroke="rgba(246,234,210,0.08)" strokeWidth={3} />
      ))}
      <ellipse cx={0} cy={0} rx={152} ry={35} fill="#3a4f7e" filter="url(#pcPaperSoft)" />
      <ellipse cx={0} cy={0} rx={126} ry={26} fill="url(#pcMouth)" />
      <path d="M-152,0 A152,35 0 0 0 152,0" fill="none" stroke="rgba(246,234,210,0.20)" strokeWidth={3} />
      {dark > 0 && <ellipse cx={0} cy={0} rx={126} ry={26} fill="#000" opacity={dark * 0.55} />}
      {/* boards across the mouth (S1) — shudder on the creak beat */}
      {boards && (
        <g transform={`rotate(${creak} 0 0)`}>
          {plank(-14, -3.2, 292, seed + 11)}
          {plank(4, 2.4, 284, seed + 12)}
          {plank(21, -1.6, 274, seed + 13)}
        </g>
      )}
    </g>
  );
};

// Water ripple rings inside the mouth (S4 plip beat).
export const RippleRings: React.FC<{ cx: number; cy: number; t: number }> = ({ cx, cy, t }) => (
  <g>
    {[0, 0.22].map((off, i) => {
      const u = t - off;
      if (u <= 0 || u >= 1) return null;
      return (
        <ellipse key={i} cx={cx} cy={cy} rx={16 + u * 88} ry={4 + u * 19}
          fill="none" stroke="#f6ead2" strokeWidth={2.4} opacity={(1 - u) * 0.75} />
      );
    })}
  </g>
);

// ---------------- characters (paper silhouettes) ----------------
const SKIN = "#cf9459";
const HAIR = "#171126";
const PANTS = "#131c3f";
const SHIRT = "#eadfc6";

// Boy, origin at his feet, ~300 tall. walkPhase: radians of the
// leg swing (0 = standing). bucketSway in degrees. headTurn:
// 0 = three-quarter front, 1 = turned back in profile (S5).
export const PaperBoy: React.FC<{
  x: number; y: number; scale?: number; f: number;
  walkPhase?: number; bucketSway?: number; headTurn?: number; shadow?: number;
}> = ({ x, y, scale = 1, f, walkPhase = 0, bucketSway = 0, headTurn = 0, shadow = 8 }) => {
  const walking = Math.abs(walkPhase) > 0.001;
  const swing = walking ? Math.sin(walkPhase) * 13 : 0;
  const bob = walking ? Math.abs(Math.sin(walkPhase)) * -5 : Math.sin(f * 0.05) * 1.6;
  return (
    <g transform={`translate(${x} ${y + bob}) scale(${scale})`}>
      {/* legs */}
      <g transform={`rotate(${swing} -9 -152)`}>
        <rect x={-17} y={-152} width={16} height={146} rx={7} fill={PANTS} filter="url(#pcPaperSoft)" />
        <ellipse cx={-11} cy={-3} rx={13} ry={5.5} fill="#0c0f22" />
      </g>
      <g transform={`rotate(${-swing} 10 -152)`}>
        <rect x={2} y={-152} width={16} height={146} rx={7} fill="#182450" filter="url(#pcPaperSoft)" />
        <ellipse cx={9} cy={-3} rx={13} ry={5.5} fill="#0c0f22" />
      </g>
      {/* torso — the light shirt */}
      <PaperShape
        d={`M-35,-272 C-39,-214 -37,-182 -31,-150 L31,-150 C37,-182 39,-214 35,-272 C20,-284 -20,-284 -35,-272 Z`}
        fill={SHIRT} shadow={shadow} />
      <path d="M-31,-186 L31,-186" stroke="rgba(20,16,40,0.18)" strokeWidth={3} />
      {/* left arm, resting — deeper cream than the torso so the
          arm separates from the body, hand overlapping the cuff */}
      <g transform={`rotate(${walking ? -swing * 0.7 : 9} -33 -260)`}>
        <rect x={-43} y={-262} width={18} height={108} rx={8} fill="#dfcb9f" filter="url(#pcPaperSoft)" />
        <circle cx={-34} cy={-147} r={10} fill={SKIN} />
      </g>
      {/* right arm + the bucket he carries */}
      <g transform={`rotate(${bucketSway * 0.35} 33 -262)`}>
        <rect x={25} y={-262} width={18} height={108} rx={8} fill="#dfcb9f" filter="url(#pcPaperSoft)" />
        <circle cx={34} cy={-147} r={10} fill={SKIN} />
        <g transform={`translate(36 -146) rotate(${bucketSway})`}>
          <path d="M-17,2 A17,17 0 0 1 17,2" fill="none" stroke="#8a6f4d" strokeWidth={3.6} />
          <PaperShape d={`M-16,2 L16,2 L12,32 L-12,32 Z`} fill="url(#pcWood)" grain="soft" shadow={3} />
          <rect x={-14.5} y={11} width={29} height={3.6} fill="#2e2015" opacity={0.7} />
          <ellipse cx={0} cy={3} rx={15} ry={4} fill="#0a1128" opacity={0.8} />
        </g>
      </g>
      {/* head */}
      <g transform={`translate(0 -296)`}>
        {headTurn < 0.5 ? (
          <>
            <circle cx={0} cy={0} r={27} fill={SKIN} filter="url(#pcPaperSoft)" />
            <path d="M-27,-4 A27,27 0 0 1 27,-4 L27,-10 C14,-24 -14,-24 -27,-10 Z" fill={HAIR} />
            <circle cx={-9} cy={3} r={2.6} fill="#241a20" />
            <circle cx={10} cy={3} r={2.6} fill="#241a20" />
            <path d="M-3,14 q5,4 10,1" stroke="#8a5a30" strokeWidth={2.4} fill="none" strokeLinecap="round" />
          </>
        ) : (
          <>
            {/* turned back: profile looking viewer-right — a hair
                mass behind, the face in front, a rounded nose
                bump (a spike reads as a beak; keep it round) */}
            <circle cx={-5} cy={-3} r={27.5} fill={HAIR} />
            <circle cx={3} cy={1} r={24.5} fill={SKIN} filter="url(#pcPaperSoft)" />
            <circle cx={25} cy={6} r={5.5} fill={SKIN} />
            <path d="M-27,-8 A27.5,27.5 0 0 1 16,-24 L13,-13 C0,-20 -15,-17 -23,-5 Z" fill={HAIR} />
            <circle cx={12} cy={1} r={2.4} fill="#241a20" />
            <path d="M8,15 q6,3 10,0" stroke="#8a5a30" strokeWidth={2.2} fill="none" strokeLinecap="round" />
          </>
        )}
      </g>
    </g>
  );
};

// Grandmother, origin at her feet, ~292 tall, headscarf + long
// dress. raise: 0 = arm down, 1 = warning finger raised.
export const PaperGrandmother: React.FC<{
  x: number; y: number; scale?: number; f: number; raise?: number; shadow?: number;
}> = ({ x, y, scale = 1, f, raise = 0, shadow = 8 }) => {
  const breathe = Math.sin(f * 0.045) * 1.4;
  const armAngle = 6 + raise * -148 + (raise > 0.9 ? Math.sin(f * 0.08) * 2.4 : 0);
  return (
    <g transform={`translate(${x} ${y + breathe}) scale(${scale})`}>
      {/* long dress */}
      <PaperShape
        d={`M-41,-196 C-49,-118 -55,-56 -59,0 L59,0 C55,-56 49,-118 41,-196 C22,-208 -22,-208 -41,-196 Z`}
        fill="#43305c" shadow={shadow} />
      <path d="M-52,-64 C-20,-54 20,-54 52,-64" stroke="rgba(246,234,210,0.14)" strokeWidth={3} fill="none" />
      {/* left arm resting */}
      <g transform="rotate(5 -38 -188)">
        <rect x={-47} y={-188} width={17} height={96} rx={8} fill="#3a2950" filter="url(#pcPaperSoft)" />
        <circle cx={-38} cy={-84} r={9} fill={SKIN} />
      </g>
      {/* right arm — the warning finger */}
      <g transform={`rotate(${armAngle} 38 -188)`}>
        <rect x={30} y={-188} width={17} height={98} rx={8} fill="#3a2950" filter="url(#pcPaperSoft)" />
        <circle cx={39} cy={-82} r={9.5} fill={SKIN} />
        <rect x={36} y={-112} width={6.5} height={32} rx={3} fill={SKIN} />
      </g>
      {/* head + headscarf drape */}
      <g transform="translate(0 -224)">
        <PaperShape
          d={`M-31,-26 C-36,4 -33,26 -40,44 L40,44 C33,26 36,4 31,-26 C17,-40 -17,-40 -31,-26 Z`}
          fill="#cfc4ae" shadow={4} />
        <circle cx={0} cy={-2} r={21} fill={SKIN} filter="url(#pcPaperSoft)" />
        <path d="M-21,-12 A21,21 0 0 1 21,-12 L21,-17 C10,-27 -10,-27 -21,-17 Z" fill="#bfb198" />
        <circle cx={-7.5} cy={0} r={2.3} fill="#241a20" />
        <circle cx={8} cy={0} r={2.3} fill="#241a20" />
        <path d="M-4,11 q5,3 9,0" stroke="#8a5a30" strokeWidth={2.2} fill="none" strokeLinecap="round" />
        <path d="M-13,-7 q5,-3 10,-1 M4,-8 q5,-2 10,1" stroke="#5d4a3a" strokeWidth={2} fill="none" strokeLinecap="round" />
      </g>
    </g>
  );
};

// A pair of arms + gripping hands reaching in from the LEFT
// and RIGHT frame edges (S4 close-up: the boy leans over the
// well, off-frame; only his arms reach in to the rope). Each
// arm has TWO segments with a visible elbow bend: an upper arm
// in the boy's shirt cream (PaperBoy's SHIRT) running nearly
// horizontal from just off-frame, then a skin forearm angling
// down-in to a mitten hand whose fingers curl over the rope.
// The two hands sit at staggered heights on the rope.
// Failure modes proven by stillgate rounds: arms entering
// from the top corners as long straight symmetric wedges read
// as paper light-beams/chopsticks, and long thin parallel
// quads taper into pale "needles" — keep the reach horizontal,
// bent at the elbow, thick, and two-toned (sleeve ≠ forearm).
export const RopeHands: React.FC<{ cx: number; gripY: number; sway: number }> = ({ cx, gripY, sway }) => {
  const hx = cx + sway * 2.0;
  const Arm: React.FC<{ side: number; gy: number }> = ({ side, gy }) => {
    // reach-in geometry (stage coords): shoulder just off the
    // side edge, elbow mid-frame, wrist at the rope. The upper
    // arm slopes gently down (~4°), the forearm drops steeply
    // (~29°) — the direction change IS the elbow read.
    const S: [number, number] = [cx + side * 402, gy - 118];
    const E: [number, number] = [cx + side * 214 + sway, gy - 102];
    const W: [number, number] = [hx + side * 24, gy + 2];
    const handX = hx + side * 13;
    // tapered quad between two points
    const seg = (a: [number, number], b: [number, number], w0: number, w1: number) => {
      const dx = b[0] - a[0], dy = b[1] - a[1];
      const len = Math.hypot(dx, dy) || 1;
      const px = -dy / len, py = dx / len; // perpendicular unit
      const c = (p: [number, number], w: number, s: number): string =>
        `${(p[0] + (px * w * s) / 2).toFixed(1)},${(p[1] + (py * w * s) / 2).toFixed(1)}`;
      return `M${c(a, w0, 1)} L${c(b, w1, 1)} L${c(b, w1, -1)} L${c(a, w0, -1)} Z`;
    };
    const along = (t: number): [number, number] => [S[0] + (E[0] - S[0]) * t, S[1] + (E[1] - S[1]) * t];
    return (
      <g style={{ filter: "drop-shadow(0 6px 7px rgba(2,6,22,0.5))" }}>
        {/* upper arm — shirt cream, paper-textured */}
        <path d={seg(S, E, 68, 57)} fill={SHIRT} filter="url(#pcPaperSoft)" />
        {/* sleeve cuff band at the elbow end of the upper arm */}
        <path d={seg(along(0.8), E, 58.5, 57)} fill="#dfcb9f" />
        {/* elbow round (shirt) — sells the joint */}
        <circle cx={E[0]} cy={E[1]} r={27} fill={SHIRT} filter="url(#pcPaperSoft)" />
        {/* forearm — skin, angling down to the rope */}
        <path d={seg(E, W, 50, 38)} fill={SKIN} filter="url(#pcPaperSoft)" />
        {/* mitten hand */}
        <ellipse cx={handX} cy={gy} rx={21} ry={16} fill={SKIN} filter="url(#pcPaperSoft)" />
        {/* fingers curled over the rope */}
        {[-1, 0, 1].map((i) => (
          <ellipse key={i} cx={hx + i * 10} cy={gy - 7 + Math.abs(i) * 2} rx={5.6} ry={10}
            fill={SKIN} stroke="#a06c38" strokeWidth={1.6} />
        ))}
        {/* thumb on the outer side */}
        <ellipse cx={handX + side * 17} cy={gy + 5} rx={7} ry={11} fill={SKIN}
          transform={`rotate(${side * 24} ${handX + side * 17} ${gy + 5})`} />
      </g>
    );
  };
  return (
    <g>
      <Arm side={-1} gy={gripY} />
      <Arm side={1} gy={gripY - 46} />
    </g>
  );
};

// ====================================================================
// DIORAMA EXTENSION — 2026-12-03 (produksi "Kertas", era PAPER
// MOTION GRAPHIC DIORAMA, keputusan deaji 21:56). Semua di bawah ini
// ADDITIVE: tidak ada komponen lama yang diubah atau dihapus —
// produksi Sumur Tua tetap memakai API lama apa adanya.
// Target visual: diorama kertas FISIK — lapisan tebal bertumpuk,
// bayangan antar-lapisan KUAT, serat kraft kasar, tepi sobek
// tangan, cahaya hangat dari sumber DALAM adegan (lampion/lilin/
// api), palet tanah hangat TERANG untuk kategori Sejarah.
// Aturan yang sama berlaku: semua animasi fungsi murni frame
// (seeded rng saja, tanpa Math.random saat render).
// ====================================================================

// ---------------- palet hangat terang (kategori Sejarah) ----------------
export const PAPER_PALETTE = {
  kraft: "#d9b98a",
  kraftLight: "#e8cf9f",
  kraftDark: "#b98d5e",
  kraftDeep: "#8a6a45",
  cream: "#f2e6c9",
  creamWarm: "#f7ead0",
  paperWhite: "#fbf3df",
  wall: "#e6d3a8",
  brown: "#6b4a2f",
  brownDark: "#4a3524",
  ink: "#2e2015",
  slate: "#5b6b7f",
  slateDark: "#3d4a5c",
  slateLight: "#8b9bb0",
  accentYellow: "#f5b942",
  accentAmber: "#e8963c",
  accentRed: "#b4552d",
  leaf: "#7d8b5a",
  leafLight: "#a8b878",
  skin: "#e8b98a",
  skinDeep: "#cf9459",
} as const;

// Jarak vertikal antar chip info yang bertumpuk (aturan
// chip-overlap: chip ~34px di kanvas 720, tinggi ~70px → +96).
export const CHIP_STACK_GAP = 96;

// ---------------- tepi sobek tangan ----------------
// Persegi dengan tepi robek: titik-titik rapat di sepanjang
// keliling, jitter besar (amp ~7) + serat lewat filter pcTorn.
// Dipakai untuk lembaran, pita judul, dan foto sobek.
export const tornRectPath = (x: number, y: number, w: number, h: number, seed: number, amp = 7, step = 22): string => {
  const rnd = pcRng(seed);
  const pts: Pt[] = [];
  const jx = () => (rnd() * 2 - 1) * amp;
  const jy = () => (rnd() * 2 - 1) * amp;
  for (let px = x; px <= x + w; px += step) pts.push([px + jx() * 0.4, y + jy()]);
  for (let py = y; py <= y + h; py += step) pts.push([x + w + jx(), py + jy() * 0.4]);
  for (let px = x + w; px >= x; px -= step) pts.push([px + jx() * 0.4, y + h + jy()]);
  for (let py = y + h; py >= y; py -= step) pts.push([x + jx(), py + jy() * 0.4]);
  return smoothPath(pts);
};

// Pita sobek horizontal — pemisah adegan / alas judul pendek.
export const TornStrip: React.FC<{
  x: number; y: number; w: number; h?: number; seed?: number; fill?: string; shadow?: number;
}> = ({ x, y, w, h = 46, seed = 61, fill = PAPER_PALETTE.slateDark, shadow = 10 }) => (
  <PaperShape d={tornRectPath(x, y, w, h, seed, 8)} fill={fill} shadow={shadow} />
);

// Smoother untuk path TERBUKA (uap, tali) — smoothPath lama
// membungkus ujung ke awal (path tertutup), jadi tidak cocok.
const smoothOpenPath = (pts: Pt[]): string => {
  if (pts.length < 2) return "";
  let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    const c1: Pt = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2: Pt = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return d;
};

// ---------------- lapis diorama ----------------
// Satu lapis diorama: seluruh isi lapis melempar SATU bayangan
// lembut ke lapis di belakangnya. Bayangan MEMBESAR dan
// MENGGELAP seiring depth (0 = paling belakang … 4 = depan) —
// jauh lebih kuat dari PaperShape lama (shadow 4–10px, alpha
// 0.6): ini yang membuat tumpukan terbaca sebagai KERTAS TEBAL,
// bukan vektor datar.
export const DioramaLayer: React.FC<{
  depth: number; // 0..4
  f?: number;
  speed?: number; // px parallax per frame (0 = diam)
  children: React.ReactNode;
}> = ({ depth, f = 0, speed = 0, children }) => {
  const dy = depth * 6;
  const blur = 6 + depth * 5;
  const alpha = Math.min(0.85, 0.34 + depth * 0.11);
  return (
    <g
      transform={`translate(${(f * speed).toFixed(1)} 0)`}
      style={{ filter: `drop-shadow(0 ${dy}px ${blur}px rgba(26,16,6,${alpha.toFixed(2)}))` }}
    >
      {children}
    </g>
  );
};

// Latar berlapis 4–5 lapis: tiap lapis bergerak dengan speed
// berbeda (parallax) — lapis depan lebih cepat dari belakang.
export const LayeredBackdrop: React.FC<{
  f: number;
  layers: { speed: number; content: React.ReactNode }[];
}> = ({ f, layers }) => (
  <g>
    {layers.map((l, i) => (
      <DioramaLayer key={i} depth={i} f={f} speed={l.speed}>{l.content}</DioramaLayer>
    ))}
  </g>
);

// Bingkai diorama: bingkai kraft tebal + clip isi ke dalam
// rect. clipId WAJIB unik per pemakaian di satu SVG.
export const DioramaFrame: React.FC<{
  x: number; y: number; w: number; h: number; seed?: number;
  frame?: number; fill?: string; clipId: string; children?: React.ReactNode;
}> = ({ x, y, w, h, seed = 51, frame = 26, fill = PAPER_PALETTE.kraftDark, clipId, children }) => (
  <g>
    <defs>
      <clipPath id={clipId}>
        <rect x={x} y={y} width={w} height={h} />
      </clipPath>
    </defs>
    <g clipPath={`url(#${clipId})`}>{children}</g>
    <path
      d={`${roughRectPath(x - frame, y - frame, w + frame * 2, h + frame * 2, seed, 2.5)} ${roughRectPath(x, y, w, h, seed + 1, 2.5)}`}
      fillRule="evenodd" fill={fill}
      style={{ filter: "drop-shadow(0 10px 16px rgba(26,16,6,0.5))" }}
    />
    {/* bayangan dalam di tepi bingkai */}
    <rect x={x} y={y} width={w} height={h} fill="none" stroke="rgba(26,16,6,0.35)" strokeWidth={10} />
  </g>
);

// ---------------- tekstur kertas ----------------
// Lembar kraft bergradasi + filter serat kasar (pcKraft).
export const KraftTexture: React.FC<{
  x: number; y: number; w: number; h: number; fill?: string; seed?: number;
}> = ({ x, y, w, h, fill = "url(#pcKraftGrad)", seed = 5 }) => (
  <path d={roughRectPath(x, y, w, h, seed, 3)} fill={fill} filter="url(#pcKraft)" />
);

// Lantai/dinding ubin kertas bermotif (pola pcTiles di PaperDefs).
export const PaperTiles: React.FC<{
  x: number; y: number; w: number; h: number; seed?: number; opacity?: number;
}> = ({ x, y, w, h, seed = 9, opacity = 1 }) => (
  <g opacity={opacity}>
    <path d={roughRectPath(x, y, w, h, seed, 2.5)} fill="url(#pcTiles)" filter="url(#pcPaperSoft)" />
  </g>
);

// ---------------- cahaya dalam adegan ----------------
// Pantulan hangat lembut di permukaan dekat sumber cahaya.
export const WarmWash: React.FC<{
  cx: number; cy: number; rx: number; ry: number; opacity?: number;
}> = ({ cx, cy, rx, ry, opacity = 1 }) => (
  <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="url(#pcWarmWash)" opacity={opacity} />
);

// Sumber cahaya DALAM adegan: lampion kertas / lilin / api.
// Selalu merender: halo radial berpendar (flicker fungsi frame)
// + bendanya sendiri, supaya cahaya terasa berasal dari objek.
export type GlowKind = "lantern" | "candle" | "fire";
export const GlowSource: React.FC<{
  cx: number; cy: number; r: number; f: number;
  kind?: GlowKind; seed?: number; hang?: number; // lantern: panjang tali gantung
}> = ({ cx, cy, r, f, kind = "lantern", seed = 21, hang = 0 }) => {
  const flick = 0.86 + 0.14 * Math.sin(f * 0.11 + seed) * Math.sin(f * 0.043 + seed * 2);
  const glowR = kind === "lantern" ? r * 3.4 : kind === "candle" ? r * 2.8 : r * 3.0;
  const glowUrl = kind === "lantern" ? "url(#pcLanternGlow)" : "url(#pcCandleGlow)";
  return (
    <g>
      <circle cx={cx} cy={cy} r={glowR} fill={glowUrl} opacity={flick} />
      {kind === "lantern" && (
        <g>
          {hang > 0 && <line x1={cx} y1={cy - r - hang} x2={cx} y2={cy - r * 0.82} stroke={PAPER_PALETTE.brownDark} strokeWidth={3} />}
          <g style={{ filter: `drop-shadow(0 ${Math.max(4, r * 0.12).toFixed(1)}px ${(r * 0.2).toFixed(1)}px rgba(26,16,6,0.5))` }}>
            <path d={roughCirclePath(cx, cy, r, seed, 0.02)} fill={PAPER_PALETTE.creamWarm} filter="url(#pcPaperSoft)" />
            {/* rusuk lampion: oval-oval vertikal konsentris */}
            {[-0.55, -0.28, 0, 0.28, 0.55].map((k, i) => (
              <ellipse key={i} cx={cx} cy={cy} rx={Math.abs(k) * r * 1.35 + r * 0.12} ry={r * 0.96}
                fill="none" stroke="#b98d5e" strokeWidth={1.8} opacity={0.55} />
            ))}
            <rect x={cx - r * 0.3} y={cy - r - 7} width={r * 0.6} height={12} rx={3} fill={PAPER_PALETTE.brownDark} />
            <rect x={cx - r * 0.3} y={cy + r - 5} width={r * 0.6} height={12} rx={3} fill={PAPER_PALETTE.brownDark} />
          </g>
        </g>
      )}
      {kind === "candle" && (
        <g>
          {/* api menyala (flicker skala) */}
          <g transform={`translate(${cx} ${cy - r * 0.28}) scale(${(1 + 0.09 * Math.sin(f * 0.22 + seed)).toFixed(3)})`}>
            <path d="M0,-16 C7,-7 8,3 0,8 C-8,3 -7,-7 0,-16 Z" fill="#ffdf8a" />
            <path d="M0,-9 C4,-3 4.5,3 0,5.5 C-4.5,3 -4,-3 0,-9 Z" fill="#ff9d2e" />
          </g>
          {/* badan lilin + lelehan */}
          <PaperShape d={roughRectPath(cx - r * 0.42, cy - r * 0.2, r * 0.84, r * 1.7, seed + 2, 1.6)} fill="#f3ddb0" shadow={6} />
          <circle cx={cx - r * 0.2} cy={cy - r * 0.2} r={r * 0.12} fill="#e8cf9f" />
          <circle cx={cx + r * 0.22} cy={cy - r * 0.1} r={r * 0.09} fill="#e8cf9f" />
          <ellipse cx={cx} cy={cy + r * 1.55} rx={r * 0.85} ry={r * 0.22} fill={PAPER_PALETTE.brownDark} opacity={0.85} />
        </g>
      )}
      {kind === "fire" && (
        <g>
          {/* kayu bakar bersilang */}
          <rect x={cx - r * 0.9} y={cy + r * 0.45} width={r * 1.8} height={r * 0.22} rx={r * 0.1} fill="url(#pcWood)" transform={`rotate(-8 ${cx} ${cy + r * 0.5})`} />
          <rect x={cx - r * 0.9} y={cy + r * 0.45} width={r * 1.8} height={r * 0.22} rx={r * 0.1} fill="#4a3524" transform={`rotate(8 ${cx} ${cy + r * 0.5})`} />
          {/* lidah api 3 lapis */}
          <g transform={`translate(${cx} ${cy + r * 0.4}) scale(${(1 + 0.07 * Math.sin(f * 0.18 + seed)).toFixed(3)})`}>
            <path d="M0,-52 C16,-30 18,-8 0,0 C-18,-8 -16,-30 0,-52 Z" fill="#e8963c" />
            <path d="M0,-40 C11,-22 12,-6 0,0 C-12,-6 -11,-22 0,-40 Z" fill="#f5b942" />
            <path d="M0,-26 C7,-14 7,-4 0,0 C-7,-4 -7,-14 0,-26 Z" fill="#ffe9b0" />
          </g>
        </g>
      )}
    </g>
  );
};

// ---------------- uap berpilin ----------------
// Jalur uap: meliuk naik + pusaran kecil di ujung (seperti
// uap panci/cangkir di ref 2). Tiap pilin naik (u 0→1) sambil
// memudar — semua fungsi murni frame.
const steamPath = (h: number, seed: number): string => {
  const rnd = pcRng(seed);
  const pts: Pt[] = [];
  const n = 14;
  for (let i = 0; i <= n; i++) {
    const t = i / n; // 0 bawah → 1 atas
    const sway = Math.sin(t * Math.PI * 2.2 + seed) * (6 + t * 10);
    pts.push([sway + (rnd() * 2 - 1) * 1.5, -t * h]);
  }
  // pusaran kecil di ujung atas
  const top = pts[pts.length - 1];
  for (let k = 1; k <= 4; k++) {
    const a = (k / 4) * Math.PI * 1.5;
    const rr = 10 - k * 2;
    pts.push([top[0] + Math.cos(a) * rr, top[1] - 4 - Math.sin(a) * rr * 0.7]);
  }
  return smoothOpenPath(pts);
};

export const SteamCurl: React.FC<{
  x: number; y: number; f: number; scale?: number; seed?: number;
  tone?: string; count?: number; rise?: number;
}> = ({ x, y, f, scale = 1, seed = 3, tone = "#f7ead0", count = 2, rise = 90 }) => {
  const curls = Array.from({ length: count }, (_, i) => {
    const ph = i / count;
    const u = (((f * 0.006 + ph) % 1) + 1) % 1; // 0..1 naik
    return { u, dx: (i - (count - 1) / 2) * 26, s: 0.75 + u * 0.45, op: Math.sin(u * Math.PI) * 0.75 };
  });
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      {curls.map((c, i) => (
        <path key={i} d={steamPath(70, seed + i * 13)}
          transform={`translate(${c.dx.toFixed(1)} ${(-c.u * rise).toFixed(1)}) scale(${c.s.toFixed(2)})`}
          fill="none" stroke={tone} strokeWidth={7} strokeLinecap="round" opacity={c.op.toFixed(2)} />
      ))}
    </g>
  );
};

// ---------------- origami bangau ----------------
// Bangau origami kertas: badan layang-layang berlipat, sayap
// terangkat, leher + paruh, ekor. Bob + tilt halus fungsi frame.
export const OrigamiCrane: React.FC<{
  x: number; y: number; scale?: number; f: number; seed?: number;
  tone?: string; shadow?: number;
}> = ({ x, y, scale = 1, f, seed = 8, tone = PAPER_PALETTE.paperWhite, shadow = 5 }) => {
  const bob = Math.sin(f * 0.05 + seed) * 2;
  const tilt = Math.sin(f * 0.04 + seed) * 2.5;
  return (
    <g transform={`translate(${x} ${(y + bob).toFixed(1)}) scale(${scale}) rotate(${tilt.toFixed(1)})`}>
      <g style={{ filter: `drop-shadow(0 ${shadow}px ${shadow}px rgba(26,16,6,0.45))` }}>
        {/* badan: layang-layang lipat */}
        <path d="M-34,6 L0,-14 L34,6 L0,26 Z" fill={tone} filter="url(#pcPaperSoft)" stroke="rgba(46,32,21,0.25)" strokeWidth={1.5} />
        <path d="M0,-14 L0,26" stroke="rgba(46,32,21,0.28)" strokeWidth={1.6} />
        {/* sayap terangkat */}
        <path d="M-6,-8 L-30,-52 L-2,-18 Z" fill={tone} filter="url(#pcPaperSoft)" stroke="rgba(46,32,21,0.2)" strokeWidth={1.2} />
        <path d="M6,-8 L30,-52 L2,-18 Z" fill={tone} filter="url(#pcPaperSoft)" stroke="rgba(46,32,21,0.2)" strokeWidth={1.2} />
        {/* leher + kepala + paruh */}
        <path d="M22,-4 L44,-34 L50,-30 L34,2 Z" fill={tone} filter="url(#pcPaperSoft)" />
        <path d="M44,-34 L56,-38 L50,-30 Z" fill={tone} />
        {/* ekor */}
        <path d="M-30,2 L-58,-8 L-34,12 Z" fill={tone} filter="url(#pcPaperSoft)" />
      </g>
    </g>
  );
};

// ---------------- foto sobek berselotip ----------------
// Lembar miring (tepi sobek) + isi foto (children, di-clip ke
// dalam bingkai sobek) + dua strip selotip semi-transparan di
// sudut atas — seperti foto keluarga di ref 1. clipId WAJIB
// unik per pemakaian di satu SVG.
export const TornPhoto: React.FC<{
  x: number; y: number; w: number; h: number; rotate?: number; seed?: number;
  photo?: string; clipId: string; children?: React.ReactNode;
}> = ({ x, y, w, h, rotate = -4, seed = 17, photo = "#cbb287", clipId, children }) => (
  <g transform={`translate(${x} ${y}) rotate(${rotate})`}>
    <defs>
      <clipPath id={clipId}>
        <path d={tornRectPath(6, 6, w - 12, h - 12, seed + 1, 5)} />
      </clipPath>
    </defs>
    {/* lembar belakang (lebih besar, alas krem) */}
    <PaperShape d={tornRectPath(-8, -6, w + 16, h + 12, seed, 7)} fill={PAPER_PALETTE.cream} shadow={10} />
    <g clipPath={`url(#${clipId})`}>
      <rect x={0} y={0} width={w} height={h} fill={photo} />
      {children}
    </g>
    {/* selotip: dua strip semi-transparan di sudut atas */}
    <path d={roughRectPath(w * 0.08, -12, w * 0.34, 26, seed + 5, 2)} fill="#efe6c8" opacity={0.6} transform={`rotate(-8 ${w * 0.25} 0)`} />
    <path d={roughRectPath(w * 0.58, -12, w * 0.34, 26, seed + 6, 2)} fill="#efe6c8" opacity={0.6} transform={`rotate(7 ${w * 0.75} 0)`} />
  </g>
);

// ---------------- gulungan kertas + bilah bambu ----------------
// Gulungan kertas horizontal: badan sobek + garis "tulisan" +
// dua rol kayu di ujung. rotate untuk posisi miring/vertikal.
export const PaperScroll: React.FC<{
  x: number; y: number; w?: number; h?: number; seed?: number; rotate?: number; lines?: number;
}> = ({ x, y, w = 260, h = 120, seed = 27, rotate = 0, lines = 4 }) => {
  const rnd = pcRng(seed);
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate})`}>
      <PaperShape d={tornRectPath(-w / 2, -h / 2, w, h, seed, 5)} fill={PAPER_PALETTE.paperWhite} shadow={8} />
      {Array.from({ length: lines }, (_, i) => {
        const yy = -h / 2 + 24 + i * ((h - 44) / Math.max(1, lines - 1));
        const lw = w * (0.62 + rnd() * 0.22);
        return <rect key={i} x={-lw / 2} y={yy} width={lw} height={4.5} rx={2.2} fill="#8a6a45" opacity={0.6} />;
      })}
      {[-1, 1].map((s) => (
        <g key={s}>
          <rect x={s * (w / 2) - 9} y={-h / 2 - 8} width={18} height={h + 16} rx={8} fill="url(#pcWood)" filter="url(#pcPaperSoft)" />
          <circle cx={s * (w / 2)} cy={-h / 2 - 8} r={9} fill="#3c2a1e" />
          <circle cx={s * (w / 2)} cy={h / 2 + 8} r={9} fill="#3c2a1e" />
        </g>
      ))}
    </g>
  );
};

// Bilah bambu bertumpuk, diikat dua tali melintang — media
// tulis sebelum kertas. rows > 1 menumpuk ikatan kedua di bawah.
export const BambooSlips: React.FC<{
  x: number; y: number; w?: number; h?: number; count?: number; rows?: number; seed?: number; rotate?: number;
}> = ({ x, y, w = 200, h = 150, count = 8, rows = 1, seed = 33, rotate = 0 }) => {
  const rnd = pcRng(seed);
  const sw = w / count;
  const tones = ["#d9b98a", "#cfa878", "#e2c69a"];
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate})`}>
      {Array.from({ length: rows }, (_, r) => (
        <g key={r} transform={`translate(${r * 7} ${r * (h + 10)})`}>
          {Array.from({ length: count }, (_, i) => {
            const tilt = (rnd() * 2 - 1) * 2.2;
            const tone = tones[i % tones.length];
            return (
              <g key={i} transform={`rotate(${tilt.toFixed(1)} ${(i * sw + sw / 2).toFixed(1)} ${(h / 2).toFixed(1)})`}>
                <path d={roughRectPath(i * sw + 1.5, 0, sw - 3, h, seed + i * 3, 1.2)} fill={tone} filter="url(#pcPaperSoft)" />
                <rect x={i * sw + sw / 2 - 1} y={h * 0.18} width={2} height={h * 0.64} fill="#8a6a45" opacity={0.5} />
              </g>
            );
          })}
          {/* tali pengikat melintang */}
          <rect x={-4} y={h * 0.16} width={w + 8} height={6} rx={3} fill={PAPER_PALETTE.brownDark} opacity={0.85} />
          <rect x={-4} y={h * 0.78} width={w + 8} height={6} rx={3} fill={PAPER_PALETTE.brownDark} opacity={0.85} />
        </g>
      ))}
    </g>
  );
};

// ---------------- figur kertas terang ----------------
export type PaperPose = "stand" | "point" | "read" | "walk";
export type PaperExpression = "smile" | "serious" | "surprised" | "think";

// Figur kertas generik VERSI TERANG (bukan siluet malam):
// tunik krem/kraft, kulit hangat, wajah sederhana berekspresi.
// Origin di kaki, ~300 tinggi. prop "slips" diselipkan di
// lengan kiri; "scroll" dipegang dua tangan saat pose read;
// "brush" di tangan kanan.
export const PaperFigure: React.FC<{
  x: number; y: number; scale?: number; f: number; seed?: number;
  tunic?: string; pants?: string; skin?: string; hair?: string;
  pose?: PaperPose; expression?: PaperExpression;
  prop?: "none" | "scroll" | "brush" | "slips";
  shadow?: number;
}> = ({ x, y, scale = 1, f, seed = 12, tunic = PAPER_PALETTE.cream, pants = PAPER_PALETTE.brown, skin = PAPER_PALETTE.skin, hair = "#2e2015", pose = "stand", expression = "smile", prop = "none", shadow = 8 }) => {
  const walking = pose === "walk";
  const swing = walking ? Math.sin(f * 0.09) * 12 : 0;
  const bob = walking ? Math.abs(Math.sin(f * 0.09)) * -4 : Math.sin(f * 0.05) * 1.4;
  const pointing = pose === "point";
  const reading = pose === "read";
  return (
    <g transform={`translate(${x} ${(y + bob).toFixed(1)}) scale(${scale})`}>
      {/* kaki */}
      <g transform={`rotate(${swing.toFixed(1)} -9 -150)`}>
        <rect x={-17} y={-150} width={16} height={144} rx={7} fill={pants} filter="url(#pcPaperSoft)" />
        <ellipse cx={-10} cy={-3} rx={12} ry={5} fill="#241a12" />
      </g>
      <g transform={`rotate(${(-swing).toFixed(1)} 10 -150)`}>
        <rect x={2} y={-150} width={16} height={144} rx={7} fill={pants} filter="url(#pcPaperSoft)" />
        <ellipse cx={10} cy={-3} rx={12} ry={5} fill="#241a12" />
      </g>
      {/* tunik + ikat pinggang */}
      <PaperShape
        d={`M-34,-268 C-38,-212 -36,-182 -30,-148 L30,-148 C36,-182 38,-212 34,-268 C18,-280 -18,-280 -34,-268 Z`}
        fill={tunic} shadow={shadow} />
      <path d="M-31,-184 L31,-184" stroke="rgba(46,32,21,0.25)" strokeWidth={5} />
      {/* lengan kiri */}
      <g transform={`rotate(${reading ? -38 : 8} -32 -256)`}>
        <rect x={-42} y={-258} width={17} height={100} rx={8} fill={tunic} filter="url(#pcPaperSoft)" />
        <circle cx={-33} cy={-150} r={9.5} fill={skin} />
      </g>
      {/* lengan kanan (+ kuas bila prop brush) */}
      <g transform={`rotate(${pointing ? -84 : reading ? -52 : walking ? -swing * 0.7 : 6} 32 -256)`}>
        <rect x={24} y={-258} width={17} height={100} rx={8} fill={tunic} filter="url(#pcPaperSoft)" />
        <circle cx={33} cy={-150} r={9.5} fill={skin} />
        {prop === "brush" && (
          <g transform="translate(33 -150)">
            <rect x={-2} y={-52} width={4.5} height={52} rx={2} fill="#4a3524" />
            <path d="M-4,-52 L4,-52 L2,-66 L-2,-66 Z" fill="#2e2015" />
          </g>
        )}
      </g>
      {/* gulungan dipegang dua tangan saat membaca */}
      {reading && prop === "scroll" && (
        <g transform="translate(0 -176)">
          <PaperShape d={roughRectPath(-52, -26, 104, 52, seed + 3, 1.6)} fill={PAPER_PALETTE.paperWhite} shadow={4} />
          {[-12, 0, 12].map((yy, i) => (
            <rect key={i} x={-42} y={yy - 2} width={84} height={4} rx={2} fill="#8a6a45" opacity={0.55} />
          ))}
        </g>
      )}
      {/* kepala + wajah berekspresi */}
      <g transform="translate(0 -292)">
        <circle cx={0} cy={0} r={26} fill={skin} filter="url(#pcPaperSoft)" />
        <path d="M-26,-3 A26,26 0 0 1 26,-3 L26,-9 C13,-23 -13,-23 -26,-9 Z" fill={hair} />
        {expression === "smile" && (
          <>
            <circle cx={-9} cy={2} r={2.5} fill="#241a20" />
            <circle cx={9} cy={2} r={2.5} fill="#241a20" />
            <path d="M-4,13 q5,5 11,0" stroke="#8a5a30" strokeWidth={2.4} fill="none" strokeLinecap="round" />
          </>
        )}
        {expression === "serious" && (
          <>
            <path d="M-14,-6 L-4,-4 M4,-4 L14,-6" stroke="#241a20" strokeWidth={2.2} strokeLinecap="round" />
            <circle cx={-9} cy={3} r={2.3} fill="#241a20" />
            <circle cx={9} cy={3} r={2.3} fill="#241a20" />
            <path d="M-5,14 L6,14" stroke="#8a5a30" strokeWidth={2.4} strokeLinecap="round" />
          </>
        )}
        {expression === "surprised" && (
          <>
            <circle cx={-9} cy={2} r={3.4} fill="#241a20" />
            <circle cx={9} cy={2} r={3.4} fill="#241a20" />
            <ellipse cx={2} cy={14} rx={4.5} ry={5.5} fill="#7a3b22" />
          </>
        )}
        {expression === "think" && (
          <>
            <path d="M-14,-7 q5,-3 10,0" stroke="#241a20" strokeWidth={2.2} fill="none" strokeLinecap="round" />
            <circle cx={-9} cy={3} r={2.3} fill="#241a20" />
            <circle cx={9} cy={3} r={2.3} fill="#241a20" />
            <path d="M-2,14 q4,2 8,-1" stroke="#8a5a30" strokeWidth={2.2} fill="none" strokeLinecap="round" />
          </>
        )}
      </g>
      {/* bilah bambu diselipkan di lengan kiri */}
      {prop === "slips" && (
        <g transform="translate(-46 -196) rotate(-8)">
          <BambooSlips x={0} y={0} w={46} h={64} count={5} seed={seed + 9} />
        </g>
      )}
    </g>
  );
};

// Cai Lun (105 M): pejabat Dinasti Han — topi futou bersayap
// hitam, jubah merah bata berlengan lebar, ikat pinggang kuning,
// gulungan kertas di tangan kanan. Origin di kaki, ~300 tinggi.
export const PaperCaiLun: React.FC<{
  x: number; y: number; scale?: number; f: number; seed?: number;
  robe?: string; shadow?: number;
}> = ({ x, y, scale = 1, f, seed = 105, robe = "#7a3b2e", shadow = 9 }) => {
  const breathe = Math.sin(f * 0.045) * 1.4;
  return (
    <g transform={`translate(${x} ${(y + breathe).toFixed(1)}) scale(${scale})`}>
      {/* jubah lebar */}
      <PaperShape
        d={`M-46,-252 C-56,-170 -62,-84 -66,0 L66,0 C62,-84 56,-170 46,-252 C24,-266 -24,-266 -46,-252 Z`}
        fill={robe} shadow={shadow} />
      {/* kerah silang + ikat pinggang */}
      <path d="M-20,-252 L0,-196 L20,-252" fill="none" stroke={PAPER_PALETTE.cream} strokeWidth={4} opacity={0.8} />
      <path d="M-58,-96 L58,-96" stroke={PAPER_PALETTE.accentYellow} strokeWidth={7} />
      <rect x={-12} y={-106} width={24} height={20} rx={3} fill={PAPER_PALETTE.accentYellow} />
      {/* lengan lebar kiri */}
      <g transform="rotate(10 -44 -240)">
        <PaperShape d={roughRectPath(-72, -246, 34, 110, seed + 2, 1.8)} fill={robe} shadow={4} />
        <circle cx={-55} cy={-128} r={10} fill={PAPER_PALETTE.skin} />
      </g>
      {/* lengan lebar kanan + gulungan di tangan */}
      <g transform="rotate(-14 44 -240)">
        <PaperShape d={roughRectPath(38, -246, 34, 110, seed + 3, 1.8)} fill={robe} shadow={4} />
        <circle cx={55} cy={-128} r={10} fill={PAPER_PALETTE.skin} />
        <g transform="translate(55 -118) rotate(24)">
          <PaperShape d={roughRectPath(-8, -34, 16, 68, seed + 4, 1.2)} fill={PAPER_PALETTE.paperWhite} shadow={3} />
        </g>
      </g>
      {/* kepala + topi futou bersayap */}
      <g transform="translate(0 -286)">
        <circle cx={0} cy={0} r={26} fill={PAPER_PALETTE.skin} filter="url(#pcPaperSoft)" />
        <path d="M-24,-14 L-64,-26 L-62,-12 L-24,-4 Z" fill="#1c1410" />
        <path d="M24,-14 L64,-26 L62,-12 L24,-4 Z" fill="#1c1410" />
        <path d="M-26,-6 A26,26 0 0 1 26,-6 L26,-12 C13,-26 -13,-26 -26,-12 Z" fill="#1c1410" />
        <rect x={-26} y={-12} width={52} height={7} rx={3} fill="#1c1410" />
        {/* wajah serius + kumis tipis */}
        <path d="M-14,-7 L-4,-5 M4,-5 L14,-7" stroke="#241a20" strokeWidth={2.2} strokeLinecap="round" />
        <circle cx={-9} cy={2} r={2.3} fill="#241a20" />
        <circle cx={9} cy={2} r={2.3} fill="#241a20" />
        <path d="M-5,13 L6,13" stroke="#8a5a30" strokeWidth={2.4} strokeLinecap="round" />
        <path d="M-8,17 q8,4 16,0" stroke="#241a20" strokeWidth={2} fill="none" opacity={0.7} />
      </g>
    </g>
  );
};

// ---------------- judul kertas sobek (frame 1) ----------------
// Huruf BESAR per huruf di atas pita kertas sobek gelap —
// seperti "KAMU HILANG?" di ref 1. Tiap huruf sedikit miring +
// naik-turun (seeded), bayangan tebal di bawah huruf. reveal:
// bila true, huruf muncul berurutan (stagger per huruf/baris);
// default false = semua huruf langsung terlihat (aman untuk
// stillgate frame 0). Lebar huruf diestimasi 0.62em — pita dan
// huruf memakai metrik yang sama sehingga selalu sejajar.
export const TornTitle: React.FC<{
  text: string; x: number; y: number; size?: number; f?: number;
  color?: string; band?: string; seed?: number; maxWidth?: number; reveal?: boolean;
}> = ({ text, x, y, size = 120, f = 0, color = PAPER_PALETTE.accentYellow, band = PAPER_PALETTE.slateDark, seed = 31, maxWidth = 660, reveal = false }) => {
  const cw = size * 0.62;
  const words = text.split(" ");
  const lines: string[][] = [[]];
  let cur = 0;
  words.forEach((w) => {
    const wl = w.length * cw + size * 0.3;
    if (cur + wl > maxWidth && lines[lines.length - 1].length > 0) { lines.push([w]); cur = wl; }
    else { lines[lines.length - 1].push(w); cur += wl; }
  });
  const lineH = size * 1.12;
  const rnd = pcRng(seed);
  return (
    <g>
      {lines.map((line, li) => {
        const lineText = line.join(" ");
        const lw = lineText.length * cw;
        const bx = x + (maxWidth - lw) / 2;
        const by = y + li * lineH;
        return (
          <g key={li}>
            <PaperShape d={tornRectPath(bx - size * 0.18, by - size * 0.28, lw + size * 0.36, size * 1.05, seed + li * 7, 8)} fill={band} shadow={14} />
            {lineText.split("").map((ch, ci) => {
              const cxp = bx + ci * cw + cw / 2;
              const rot = (rnd() * 2 - 1) * 3;
              const dy = (rnd() * 2 - 1) * 4;
              const appear = f - ci * 1.5 - li * 6;
              const pop = !reveal ? 1 : appear <= 0 ? 0 : Math.min(1, appear / 4);
              const ty = (1 - pop) * 26;
              return (
                <text key={ci} x={cxp} y={by + size * 0.62 + dy + ty} textAnchor="middle"
                  fontFamily="'Baloo 2','Arial Black',sans-serif" fontWeight={800} fontSize={size}
                  fill={color} opacity={pop}
                  transform={`rotate(${rot.toFixed(1)} ${cxp.toFixed(1)} ${(by + size * 0.5).toFixed(1)})`}
                  style={{ filter: "drop-shadow(0 4px 0 rgba(20,12,4,0.55))" }}>
                  {ch === " " ? "\u00A0" : ch}
                </text>
              );
            })}
          </g>
        );
      })}
    </g>
  );
};

// ---------------- chip info kertas ----------------
// Chip angka/fakta: lembar krem + bilah aksen kiri + angka besar
// + label kecil. ATURAN CHIP-OVERLAP: chip yang bertumpuk WAJIB
// berjarak vertikal CHIP_STACK_GAP (96px di kanvas 720) — jangan
// menumpuk chip dengan offset lebih kecil, chip bawah akan
// tertutup bayangan chip atas.
export const PaperChip: React.FC<{
  x: number; y: number; w?: number; h?: number;
  value: string; label: string; seed?: number;
  accent?: string; fill?: string;
}> = ({ x, y, w = 300, h = 76, value, label, seed = 41, accent = PAPER_PALETTE.accentRed, fill = PAPER_PALETTE.paperWhite }) => (
  <g>
    <PaperShape d={roughRectPath(x, y, w, h, seed, 2)} fill={fill} shadow={10} />
    <rect x={x + 10} y={y + 12} width={7} height={h - 24} rx={3.5} fill={accent} />
    <text x={x + 30} y={y + 34} fontFamily="'Baloo 2',sans-serif" fontWeight={800} fontSize={30} fill={PAPER_PALETTE.ink}>{value}</text>
    <text x={x + 30} y={y + 60} fontFamily="'Baloo 2',sans-serif" fontWeight={600} fontSize={19} fill={PAPER_PALETTE.brown}>{label}</text>
  </g>
);

// ====================================================================
// KOMPAS EXTENSION — 2026-12-04 (produksi "Kompas", What If Sejarah,
// era PAPER MOTION GRAPHIC DIORAMA). Semua di bawah ini ADDITIVE:
// tidak ada komponen Kertas/Sumur Tua yang diubah atau dihapus.
// Palet: biru laut dalam + emas jarum + merah bata layar di atas
// kraft/krem Kertas. Aturan yang sama: semua animasi fungsi murni
// frame (pcRng seeded saja, tanpa Math.random saat render).
// ====================================================================

export const KOMPAS_PALETTE = {
  seaDeep: "#1d3a5c",
  sea: "#274b73",
  seaLight: "#3d6b8e",
  foam: "#dce9f2",
  gold: "#e8b23a",
  goldLight: "#f5b942",
  brick: "#a03d24",
  brickLight: "#b4552d",
} as const;

// ---------------- mawar kompas kertas ----------------
// Cincin + bintang 8 penjuru + huruf arah U/T/S/B (Indonesia).
// Penjuru panjang: Utara emas, Selatan merah bata, Timur/Barat slate;
// penjuru pendek krem. Jarum emas (ujung utara merah bata) berputar
// dengan needleAngle (derajat, fungsi frame di pemanggil) + goyangan
// halus. showLetters=false untuk pemakaian mini di meja/geladak.
export const CompassRose: React.FC<{
  x: number; y: number; r?: number; f?: number; seed?: number;
  needleAngle?: number; showLetters?: boolean; shadow?: number;
}> = ({ x, y, r = 200, f = 0, seed = 201, needleAngle = 0, showLetters = true, shadow = 12 }) => {
  const wobble = Math.sin(f * 0.05 + seed) * 1.5;
  // Satu penjuru bintang: segitiga panjang dari pusat ke (0,-len),
  // diputar per arah. Dua lapis (gelap di kiri, terang di kanan)
  // memberi kesan lipatan kertas.
  const point = (angle: number, len: number, wdt: number, fill: string, fill2: string) => (
    <g transform={`rotate(${angle} ${x} ${y})`}>
      <path d={`M${x},${y} L${x - wdt},${y - len * 0.18} L${x},${y - len} Z`} fill={fill} filter="url(#pcPaperSoft)" />
      <path d={`M${x},${y} L${x + wdt},${y - len * 0.18} L${x},${y - len} Z`} fill={fill2} filter="url(#pcPaperSoft)" />
    </g>
  );
  const letters: { ch: string; angle: number; big: boolean }[] = [
    { ch: "U", angle: 0, big: true },
    { ch: "T", angle: 90, big: false },
    { ch: "S", angle: 180, big: false },
    { ch: "B", angle: 270, big: false },
  ];
  return (
    <g>
      {/* halo emas di belakang mawar */}
      <circle cx={x} cy={y} r={r * 1.45} fill="url(#pcLanternGlow)" opacity={0.55} />
      <g style={{ filter: `drop-shadow(0 ${shadow}px ${shadow}px rgba(10,16,30,0.55))` }}>
        <path d={roughCirclePath(x, y, r * 1.08, seed, 0.015)} fill={PAPER_PALETTE.paperWhite} filter="url(#pcPaperSoft)" />
        <path d={roughCirclePath(x, y, r * 0.92, seed + 1, 0.015)} fill={PAPER_PALETTE.cream} filter="url(#pcPaperSoft)" />
        <path d={roughCirclePath(x, y, r * 0.92, seed + 2, 0.012)} fill="none" stroke={KOMPAS_PALETTE.gold} strokeWidth={5} />
      </g>
      {/* 4 penjuru panjang + 4 penjuru pendek */}
      {point(0, r * 0.86, r * 0.13, KOMPAS_PALETTE.gold, "#f5d97a")}
      {point(180, r * 0.86, r * 0.13, KOMPAS_PALETTE.brick, "#c05a3a")}
      {point(90, r * 0.86, r * 0.13, PAPER_PALETTE.slate, PAPER_PALETTE.slateLight)}
      {point(270, r * 0.86, r * 0.13, PAPER_PALETTE.slate, PAPER_PALETTE.slateLight)}
      {[45, 135, 225, 315].map((a) => point(a, r * 0.52, r * 0.09, PAPER_PALETTE.kraftDark, PAPER_PALETTE.kraftLight))}
      {/* jarum emas: batang panjang Utara–Selatan, berputar */}
      <g transform={`rotate(${(needleAngle + wobble).toFixed(1)} ${x} ${y})`}>
        <path d={`M${x},${y} L${x - r * 0.09},${y - r * 0.12} L${x},${y - r * 0.78} Z`} fill={KOMPAS_PALETTE.brick} filter="url(#pcPaperSoft)" />
        <path d={`M${x},${y} L${x + r * 0.09},${y - r * 0.12} L${x},${y - r * 0.78} Z`} fill={KOMPAS_PALETTE.gold} filter="url(#pcPaperSoft)" />
        <path d={`M${x},${y} L${x - r * 0.07},${y + r * 0.1} L${x},${y + r * 0.6} Z`} fill={PAPER_PALETTE.slate} filter="url(#pcPaperSoft)" />
        <path d={`M${x},${y} L${x + r * 0.07},${y + r * 0.1} L${x},${y + r * 0.6} Z`} fill={PAPER_PALETTE.creamWarm} filter="url(#pcPaperSoft)" />
      </g>
      <circle cx={x} cy={y} r={r * 0.14} fill="url(#pcGoldGrad)" filter="url(#pcPaperSoft)" stroke={PAPER_PALETTE.brownDark} strokeWidth={2} />
      <circle cx={x} cy={y} r={r * 0.05} fill={PAPER_PALETTE.ink} />
      {/* huruf arah di luar cincin */}
      {showLetters && letters.map((L) => {
        const rad = (L.angle * Math.PI) / 180;
        const lx = x + Math.sin(rad) * r * 1.26;
        const ly = y - Math.cos(rad) * r * 1.26;
        return (
          <text key={L.ch} x={lx} y={ly + (L.big ? 22 : 16)} textAnchor="middle"
            fontFamily="'Baloo 2','Arial Black',sans-serif" fontWeight={800}
            fontSize={L.big ? 56 : 42}
            fill={L.big ? KOMPAS_PALETTE.gold : PAPER_PALETTE.creamWarm}
            style={{ filter: "drop-shadow(0 3px 0 rgba(10,16,30,0.5))" }}>
            {L.ch}
          </text>
        );
      })}
    </g>
  );
};

// ---------------- ombak kertas ----------------
// 2–3 lapis ombak bergerigi halus (punggung ombak + buih putih di
// puncak). Lapisan depan lebih gelap + lebih cepat (parallax di
// pemanggil). f menggerakkan puncak ombak naik-turun.
export const PaperWaves: React.FC<{
  x: number; y: number; w: number; h?: number; f: number; seed?: number;
  tone?: string; foam?: boolean; amp?: number;
}> = ({ x, y, w, h = 90, f, seed = 211, tone = KOMPAS_PALETTE.sea, foam = true, amp = 10 }) => {
  const rnd = pcRng(seed);
  const crest: Pt[] = [];
  const n = 9;
  for (let i = 0; i <= n; i++) {
    const px = x + (w * i) / n;
    const bob = Math.sin(f * 0.06 + i * 1.1 + seed) * amp;
    crest.push([px, y + bob + (rnd() * 2 - 1) * 3]);
  }
  const d = smoothOpenPath(crest) + ` L${x + w},${y + h} L${x},${y + h} Z`;
  return (
    <g>
      <path d={d} fill={tone} filter="url(#pcPaperSoft)" />
      {foam && crest.filter((_, i) => i % 2 === 0).map((p, i) => (
        <ellipse key={i} cx={p[0]} cy={p[1] - 4} rx={16 + (i % 3) * 5} ry={6}
          fill={KOMPAS_PALETTE.foam} opacity={0.85} filter="url(#pcPaperSoft)" />
      ))}
    </g>
  );
};

// ---------------- bintang kertas ----------------
// Bintang 4-sisi potongan kertas (bukan titik): terbaca sebagai
// benda di langit malam. Kilau fungsi frame (opacity berdenyut).
export const PaperStars: React.FC<{
  f: number; seed: number; count?: number;
  x: number; y: number; w: number; h: number;
  tone?: string;
}> = ({ f, seed, count = 18, x, y, w, h, tone = "#f6ead2" }) => {
  const rnd = pcRng(seed);
  const stars = Array.from({ length: count }, (_, i) => ({
    cx: x + rnd() * w, cy: y + rnd() * h,
    r: 5 + rnd() * 9, rot: rnd() * 45,
    sp: 0.02 + rnd() * 0.04, ph: rnd() * Math.PI * 2,
  }));
  return (
    <g>
      {stars.map((s, i) => {
        const tw = 0.45 + 0.4 * (0.5 + 0.5 * Math.sin(f * s.sp * 6 + s.ph));
        const rr = s.r;
        return (
          <path key={i}
            d={`M${s.cx},${s.cy - rr} Q${s.cx + rr * 0.22},${s.cy - rr * 0.22} ${s.cx + rr},${s.cy} Q${s.cx + rr * 0.22},${s.cy + rr * 0.22} ${s.cx},${s.cy + rr} Q${s.cx - rr * 0.22},${s.cy + rr * 0.22} ${s.cx - rr},${s.cy} Q${s.cx - rr * 0.22},${s.cy - rr * 0.22} ${s.cx},${s.cy - rr} Z`}
            fill={tone} opacity={tw} transform={`rotate(${s.rot.toFixed(1)} ${s.cx.toFixed(1)} ${s.cy.toFixed(1)})`} />
        );
      })}
    </g>
  );
};

// ---------------- kapal kertas ----------------
// Jong Tiongkok (lambung melengkung ke atas di kedua ujung, layar
// merah bata) atau karavel Eropa (lambung lurus, layar putih +
// aksen merah bata). Origin di garis air (dasar lambung). heel:
// kemiringan badan (derajat, fungsi frame di pemanggil untuk
// goyangan ombak). sail: 0..1 — 1 layar penuh, 0 layar tergulung
// (fase "kapal menempel pantai" S11).
export const PaperShip: React.FC<{
  x: number; y: number; scale?: number; f: number; seed?: number;
  kind?: "jong" | "caravel"; heel?: number; sail?: number;
  sailTone?: string; shadow?: number;
}> = ({ x, y, scale = 1, f, seed = 221, kind = "jong", heel = 0, sail = 1, sailTone, shadow = 8 }) => {
  const flutter = Math.sin(f * 0.06 + seed) * 2;
  const mastH = kind === "jong" ? 210 : 230;
  const sailFill = sailTone ?? (kind === "jong" ? KOMPAS_PALETTE.brick : PAPER_PALETTE.paperWhite);
  const sailAccent = kind === "jong" ? KOMPAS_PALETTE.brickLight : KOMPAS_PALETTE.brick;
  return (
    <g transform={`translate(${x} ${y}) scale(${scale}) rotate(${heel.toFixed(1)})`}>
      <ellipse cx={0} cy={4} rx={150} ry={10} fill="#10233d" opacity={0.35} />
      {/* lambung */}
      {kind === "jong" ? (
        <PaperShape
          d={`M-150,-18 C-158,22 -120,52 -60,58 L60,58 C120,52 158,22 150,-18 C110,2 60,10 -10,10 L-60,6 C-110,2 -130,-6 -150,-18 Z`}
          fill="url(#pcWood)" shadow={shadow} />
      ) : (
        <PaperShape
          d={`M-140,-24 C-146,18 -110,52 -56,58 L70,58 C120,52 150,20 142,-30 C100,-6 40,4 -20,4 L-80,0 C-110,-6 -128,-14 -140,-24 Z`}
          fill="url(#pcWood)" shadow={shadow} />
      )}
      {/* garis hias lambung + jendela buritan */}
      <path d="M-120,18 Q0,34 120,18" fill="none" stroke={KOMPAS_PALETTE.gold} strokeWidth={4} opacity={0.7} />
      {kind === "caravel" && (
        <rect x={96} y={-22} width={34} height={30} rx={4} fill={PAPER_PALETTE.brownDark} filter="url(#pcPaperSoft)" />
      )}
      {/* tiang + layar (skala vertikal = sail: 1 penuh, 0 tergulung) */}
      <g opacity={sail < 0.05 ? 0 : 1}>
        <rect x={-4} y={-mastH} width={8} height={mastH} fill={PAPER_PALETTE.brownDark} filter="url(#pcPaperSoft)" />
        <g transform={`translate(0 ${-mastH * (1 - sail) * 0.5}) scale(1 ${Math.max(0.06, sail)})`}>
          <g transform={`rotate(${flutter.toFixed(1)} 0 ${-mastH * 0.6})`}>
            <PaperShape
              d={kind === "jong"
                ? `M-6,${-mastH + 14} L-118,${-mastH + 130} Q-60,${-mastH + 108} -6,${-mastH + 126} L106,${-mastH + 118} Q60,${-mastH + 100} -6,${-mastH + 14} Z`
                : `M-6,${-mastH + 14} L-104,${-mastH + 150} Q-40,${-mastH + 132} -6,${-mastH + 148} L96,${-mastH + 140} Q50,${-mastH + 124} -6,${-mastH + 14} Z`}
              fill={sailFill} shadow={6} />
            {/* lipatan layar: garis horizontal + bilah bambu (jong) */}
            {[0.35, 0.6, 0.85].map((t, i) => (
              <line key={i} x1={-100 + i * 8} y1={-mastH + 14 + (mastH - 40) * t} x2={96 - i * 6} y2={-mastH + 14 + (mastH - 40) * t + 4}
                stroke={sailAccent} strokeWidth={3} opacity={0.55} />
            ))}
          </g>
        </g>
        {/* bendera emas di puncak tiang */}
        <path d={`M4,${-mastH} L52,${-mastH + 8 + flutter * 0.4} L4,${-mastH + 18} Z`} fill={KOMPAS_PALETTE.gold} filter="url(#pcPaperSoft)" />
      </g>
      {/* layar tergulung: gulungan di kaki tiang, menempel di
          lambung (bukan melayang di atasnya) */}
      {sail < 0.05 && (
        <g>
          <rect x={-64} y={-16} width={128} height={18} rx={9} fill={sailFill} filter="url(#pcPaperSoft)" />
          <line x1={-64} y1={-7} x2={64} y2={-7} stroke={sailAccent} strokeWidth={3} opacity={0.6} />
        </g>
      )}
    </g>
  );
};

// ---------------- peta kertas ----------------
// Lembar peta dunia: perkamen sobek + garis pantai samar + daratan
// (blob seeded) + rute bertitik emas. fill 0..1 mengontrol berapa
// banyak peta yang "terisi": daratan + rute muncul bertahap
// (opacity = clamp(fill*2 - i*0.2)). fill=0 → peta hampir kosong
// (hanya garis pantai samar + tanda "?"); fill=1 → peta lengkap.
export const PetaKertas: React.FC<{
  x: number; y: number; w?: number; h?: number; seed?: number;
  fill?: number; showQuestion?: boolean; shadow?: number;
}> = ({ x, y, w = 560, h = 380, seed = 231, fill = 1, showQuestion = false, shadow = 12 }) => {
  const rnd = pcRng(seed);
  const lands = [
    { cx: 0.2, cy: 0.3, r: 0.16 }, { cx: 0.45, cy: 0.24, r: 0.11 },
    { cx: 0.68, cy: 0.42, r: 0.18 }, { cx: 0.3, cy: 0.66, r: 0.13 },
    { cx: 0.72, cy: 0.7, r: 0.1 },
  ];
  const route = (pts: [number, number][]): string => {
    const abs = pts.map(([px, py]) => [x + px * w, y + py * h] as Pt);
    return smoothOpenPath(abs);
  };
  const routes: [number, number][][] = [
    [[0.18, 0.34], [0.38, 0.3], [0.55, 0.42], [0.7, 0.4]],
    [[0.7, 0.4], [0.6, 0.62], [0.4, 0.68]],
    [[0.2, 0.32], [0.26, 0.55], [0.34, 0.66]],
  ];
  const landOp = (i: number) => Math.max(0, Math.min(1, fill * 1.6 - i * 0.18));
  const routeOp = (i: number) => Math.max(0, Math.min(1, (fill - 0.35) * 2 - i * 0.25));
  return (
    <g>
      <PaperShape d={tornRectPath(x, y, w, h, seed, 7)} fill={PAPER_PALETTE.paperWhite} shadow={shadow} />
      {/* garis pantai samar (selalu ada, walau peta "kosong") */}
      <path d={blobPath(x + w * 0.5, y + h * 0.5, w * 0.42, seed + 3, 0.22)} fill="none"
        stroke={KOMPAS_PALETTE.seaLight} strokeWidth={3} opacity={0.35} strokeDasharray="10 8" />
      {lands.map((L, i) => (
        <path key={i} d={blobPath(x + L.cx * w, y + L.cy * h, L.r * w, seed + 10 + i, 0.24)}
          fill={PAPER_PALETTE.kraft} opacity={landOp(i)} filter="url(#pcPaperSoft)" />
      ))}
      {routes.map((r, i) => (
        <path key={i} d={route(r)} fill="none" stroke={KOMPAS_PALETTE.gold}
          strokeWidth={5} strokeLinecap="round" strokeDasharray="2 12"
          opacity={routeOp(i)} />
      ))}
      {/* titik kota di ujung rute */}
      {[[0.18, 0.34], [0.7, 0.4], [0.4, 0.68]].map(([px, py], i) => (
        <circle key={i} cx={x + px * w} cy={y + py * h} r={8} fill={KOMPAS_PALETTE.brick}
          opacity={routeOp(i)} stroke={PAPER_PALETTE.paperWhite} strokeWidth={2} />
      ))}
      {/* mawar kompas mini di sudut peta */}
      <g opacity={Math.max(0, Math.min(1, fill * 2 - 0.4))} transform={`translate(${x + w - 66} ${y + 62}) scale(0.32)`}>
        <CompassRose x={0} y={0} r={100} f={0} seed={seed + 40} showLetters={false} shadow={0} />
      </g>
      {showQuestion && fill < 0.3 && (
        <text x={x + w * 0.52} y={y + h * 0.55} textAnchor="middle"
          fontFamily="'Baloo 2','Arial Black',sans-serif" fontWeight={800} fontSize={110}
          fill={PAPER_PALETTE.slate} opacity={0.5}>?</text>
      )}
    </g>
  );
};

// ---------------- sendok sinan ----------------
// Sendok lodestone di atas piring perunggu bertanda arah (kotak
// + lingkaran + huruf S di selatan). rotate: sudut sendok (derajat,
// fungsi frame di pemanggil — berputar lalu berhenti ke selatan).
// Origin di tengah piring.
export const SinanSpoon: React.FC<{
  x: number; y: number; scale?: number; rotate?: number; seed?: number; shadow?: number;
}> = ({ x, y, scale = 1, rotate = 0, seed = 241, shadow = 8 }) => (
  <g transform={`translate(${x} ${y}) scale(${scale})`}>
    <g style={{ filter: `drop-shadow(0 ${shadow}px ${shadow}px rgba(10,16,30,0.5))` }}>
      <path d={roughCirclePath(0, 0, 118, seed, 0.015)} fill="#8a6a45" filter="url(#pcPaperSoft)" />
      <path d={roughCirclePath(0, 0, 100, seed + 1, 0.015)} fill="#a8845a" filter="url(#pcPaperSoft)" />
      <rect x={-78} y={-78} width={156} height={156} fill="none" stroke={PAPER_PALETTE.brownDark} strokeWidth={4} opacity={0.7} />
      <path d={roughCirclePath(0, 0, 62, seed + 2, 0.02)} fill="none" stroke={PAPER_PALETTE.brownDark} strokeWidth={3} opacity={0.7} />
      {/* tanda arah: S di selatan (bawah), U di utara */}
      <text x={0} y={96} textAnchor="middle" fontFamily="'Baloo 2',sans-serif" fontWeight={800} fontSize={26} fill={KOMPAS_PALETTE.brick}>S</text>
      <text x={0} y={-72} textAnchor="middle" fontFamily="'Baloo 2',sans-serif" fontWeight={800} fontSize={22} fill={PAPER_PALETTE.brownDark}>U</text>
    </g>
    {/* sendok: mangkuk bundar + gagang panjang, berputar */}
    <g transform={`rotate(${rotate.toFixed(1)})`}>
      <ellipse cx={0} cy={-18} rx={34} ry={26} fill="#4a4a52" filter="url(#pcPaperSoft)" stroke="#2e2e36" strokeWidth={2} />
      <ellipse cx={-6} cy={-22} rx={20} ry={13} fill="#6a6a74" opacity={0.8} />
      <path d="M-10,4 L-16,84 Q0,96 16,84 L10,4 Z" fill="#4a4a52" filter="url(#pcPaperSoft)" stroke="#2e2e36" strokeWidth={2} />
      <circle cx={0} cy={88} r={7} fill={KOMPAS_PALETTE.brick} />
    </g>
  </g>
);

// ---------------- ikan besi di mangkuk air ----------------
// Ikan besi (bentuk ikan pipih) mengapung di mangkuk air biru.
// rotate: sudut ikan (derajat, fungsi frame — berputar lalu
// menetap menghadap selatan = 180). Origin di tengah mangkuk.
export const IronFish: React.FC<{
  x: number; y: number; scale?: number; f?: number; rotate?: number; seed?: number; shadow?: number;
}> = ({ x, y, scale = 1, f = 0, rotate = 0, seed = 251, shadow = 8 }) => {
  const bob = Math.sin(f * 0.05 + seed) * 2;
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <ellipse cx={0} cy={34} rx={120} ry={14} fill="#10233d" opacity={0.3} />
      {/* mangkuk: badan + air */}
      <PaperShape d={`M-118,-6 C-122,42 -92,78 -40,84 L40,84 C92,78 122,42 118,-6 C70,14 -70,14 -118,-6 Z`}
        fill={KOMPAS_PALETTE.sea} shadow={shadow} />
      <ellipse cx={0} cy={-6} rx={118} ry={24} fill={KOMPAS_PALETTE.seaLight} filter="url(#pcPaperSoft)" />
      <ellipse cx={0} cy={-6} rx={96} ry={17} fill="#5b8db0" opacity={0.8} />
      {/* riak di sekitar ikan */}
      <ellipse cx={0} cy={-6} rx={52 + Math.sin(f * 0.08) * 4} ry={9} fill="none" stroke={KOMPAS_PALETTE.foam} strokeWidth={2.5} opacity={0.6} />
      {/* ikan besi, mengapung di permukaan air */}
      <g transform={`translate(0 ${(-6 + bob).toFixed(1)}) rotate(${rotate.toFixed(1)})`}>
        <path d="M-52,0 Q-20,-22 22,-8 L48,0 L22,8 Q-20,22 -52,0 Z" fill="#3c3c46" filter="url(#pcPaperSoft)" stroke="#23232c" strokeWidth={2} />
        <path d="M-52,0 L-70,-16 L-66,0 L-70,16 Z" fill="#3c3c46" filter="url(#pcPaperSoft)" />
        <circle cx={28} cy={-4} r={4} fill={KOMPAS_PALETTE.gold} />
        <path d="M-8,-14 Q0,-26 10,-12" fill="none" stroke="#23232c" strokeWidth={2.5} />
      </g>
    </g>
  );
};

// ---------------- jarum di sehelai sutra ----------------
// Jarum emas digantung sehelai benang sutra vertikal dari atas
// frame bagian; tilt: kemiringan jarum dari selatan (derajat,
// fungsi frame — Shen Kuo: miring sedikit ke timur).
// Origin di titik gantung (ujung atas benang).
export const SilkNeedle: React.FC<{
  x: number; y: number; threadLen?: number; f?: number; tilt?: number; seed?: number;
}> = ({ x, y, threadLen = 190, f = 0, tilt = 0, seed = 261 }) => {
  const sway = Math.sin(f * 0.05 + seed) * 2;
  return (
    <g>
      <line x1={x} y1={y} x2={x + sway} y2={y + threadLen} stroke={PAPER_PALETTE.creamWarm} strokeWidth={3} opacity={0.9} />
      <g transform={`translate(${(x + sway).toFixed(1)} ${y + threadLen}) rotate(${(tilt + Math.sin(f * 0.04) * 1.2).toFixed(1)})`}>
        <path d="M-72,0 L72,0" stroke={KOMPAS_PALETTE.gold} strokeWidth={9} strokeLinecap="round" filter="url(#pcPaperSoft)" />
        <path d="M-72,0 L-30,0" stroke={KOMPAS_PALETTE.brick} strokeWidth={9} strokeLinecap="round" />
        <circle cx={0} cy={0} r={7} fill={PAPER_PALETTE.ink} />
        <path d="M72,0 L84,0" stroke={KOMPAS_PALETTE.gold} strokeWidth={4} strokeLinecap="round" />
      </g>
      {/* bayangan jarum di meja di bawah */}
      <ellipse cx={x + sway} cy={y + threadLen + 150} rx={72} ry={8} fill="#2e2015" opacity={0.25} />
    </g>
  );
};
