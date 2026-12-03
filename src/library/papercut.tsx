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
