// "Bagaimana Jika Kompas Tidak Pernah Ditemukan?" — What If Sejarah,
// RHYTHMop Shorts 9:16. Paper Motion Graphic Diorama (STYLE-DNA.md),
// pure 2D Remotion (SVG paper layers from library/papercut.tsx,
// KOMPAS EXTENSION), silent composition — narration + karaoke are
// muxed/burned at assembly from production-kompas (audio is LOCKED,
// do not touch). 12 shots = 14 narration lines, hard cuts on the
// measured line starts. NO linear easing anywhere.
export const FPS = 30;
export const TOTAL = 3209; // 106.98 s at 30 fps (locked)

// measured line starts (frames) — production-kompas/script_data.py
export const LINE_FRAMES = [0, 92, 300, 504, 690, 902, 1118, 1358, 1608, 1912, 2121, 2553, 2826, 3072];

// Mid-line interrupt cuts (hard sub-scene switches inside a shot,
// one every 4-6 s of narration — Method v3):
// S2 L2->L3 at 300, S3 storm breaks at 597, S4 needle settles at 796,
// S5 spoon settles at 1010, S6 fish floats at 1238, S7 needle hangs
// at 1483, S8 needle close-up at 1760, S9 Mao Kun map at 2016,
// S10 da Gama at 2261 + Magellan at 2401, S11 empty map at 2700,
// trade gone at 2826 (L13) + phone at 2950.
export const INTERRUPTS: Record<number, number[]> = {
  2: [300],
  3: [597],
  4: [796],
  5: [1010],
  6: [1238],
  7: [1483],
  8: [1760],
  9: [2016],
  10: [2261, 2401],
  11: [2700, 2826, 2950],
};

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

// ---------------- easing (NO linear motion) ----------------
export const easeOutCubic = (x: number) => 1 - Math.pow(1 - clamp01(x), 3);
export const easeInOut = (x: number) => { const u = clamp01(x); return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };
export const easeOutBack = (x: number) => {
  const c1 = 1.2, c3 = c1 + 1, u = clamp01(x);
  return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2);
};

export type ShotDef = { id: number; from: number; to: number };
export const SHOTS: ShotDef[] = [
  { id: 1, from: 0, to: 92 },       // L1 hook — giant compass rose
  { id: 2, from: 92, to: 504 },     // L2+L3 coast-hugging -> sun/stars
  { id: 3, from: 504, to: 690 },    // L4 storm gathers -> breaks
  { id: 4, from: 690, to: 902 },    // L5 lodestone -> needle settles
  { id: 5, from: 902, to: 1118 },   // L6 sinan spoon -> feng shui layout
  { id: 6, from: 1118, to: 1358 },  // L7 iron fish heated -> floats
  { id: 7, from: 1358, to: 1608 },  // L8 Shen Kuo rubs -> silk needle
  { id: 8, from: 1608, to: 1912 },  // L9 dark sea -> glowing needle
  { id: 9, from: 1912, to: 2121 },  // L10 Zheng He fleet -> Mao Kun map
  { id: 10, from: 2121, to: 2553 }, // L11 Columbus -> da Gama -> Magellan
  { id: 11, from: 2553, to: 3072 }, // L12+L13 coast -> empty map -> market -> phone
  { id: 12, from: 3072, to: 3209 }, // L14 closing, pick a side
];

export const shotAt = (f: number): ShotDef =>
  SHOTS.find((s) => f >= s.from && f < s.to) ?? SHOTS[SHOTS.length - 1];

export const shotProgress = (f: number): number => {
  const s = shotAt(f);
  return clamp01((f - s.from) / Math.max(1, s.to - s.from));
};

// Sub-phase inside interrupt shots: the index of the current
// segment (0 = before the first cut, 1 = after it, ...).
export const shotPhase = (f: number): number => {
  const s = shotAt(f);
  const cuts = INTERRUPTS[s.id];
  if (!cuts) return 0;
  let phase = 0;
  for (const c of cuts) if (f >= c) phase++;
  return phase;
};

// Start frame of the current phase (for local animation clocks).
export const phaseStart = (f: number): number => {
  const s = shotAt(f);
  const cuts = INTERRUPTS[s.id];
  if (!cuts) return s.from;
  let start = s.from;
  for (const c of cuts) if (f >= c) start = c;
  return start;
};

export const phaseProgress = (f: number): number => {
  const s = shotAt(f);
  const start = phaseStart(f);
  const cuts = INTERRUPTS[s.id] ?? [];
  const next = cuts.find((c) => c > start) ?? s.to;
  return clamp01((f - start) / Math.max(1, next - start));
};

// Per-shot virtual camera: a very slow push-in (zoom 1.00 ->
// zoomEnd) with a gentle drift, eased in-out over the current
// phase. Interrupt shots restart the push at each mid-line cut
// so the next half reads as a fresh angle, not a drift.
export type CamDef = { zoomEnd: number; dx: number; dy: number; ox: number; oy: number };
export const CAMS: Record<number, CamDef> = {
  1: { zoomEnd: 1.06, dx: 6, dy: 4, ox: 450, oy: 900 },
  2: { zoomEnd: 1.06, dx: -10, dy: 4, ox: 450, oy: 920 },
  3: { zoomEnd: 1.07, dx: 10, dy: 5, ox: 450, oy: 920 },
  4: { zoomEnd: 1.05, dx: -8, dy: 4, ox: 450, oy: 920 },
  5: { zoomEnd: 1.06, dx: 6, dy: 6, ox: 450, oy: 900 },
  6: { zoomEnd: 1.05, dx: -8, dy: 5, ox: 450, oy: 920 },
  7: { zoomEnd: 1.06, dx: 10, dy: 4, ox: 450, oy: 920 },
  8: { zoomEnd: 1.06, dx: -10, dy: 4, ox: 450, oy: 900 },
  9: { zoomEnd: 1.07, dx: 12, dy: 3, ox: 450, oy: 900 },
  10: { zoomEnd: 1.06, dx: 8, dy: 5, ox: 450, oy: 900 },
  11: { zoomEnd: 1.06, dx: -12, dy: 4, ox: 450, oy: 920 },
  12: { zoomEnd: 1.05, dx: 4, dy: 4, ox: 450, oy: 900 },
};
export type Cam = { zoom: number; x: number; y: number; ox: number; oy: number };
export const camAt = (f: number): Cam => {
  const s = shotAt(f);
  const def = CAMS[s.id];
  // S12: the push-in completes by local f90 and the frame then
  // holds perfectly still to the end (the CTA "end still").
  let span: number;
  if (s.id === 12) span = Math.min(1, (f - s.from) / 90);
  else span = phaseProgress(f);
  const p = easeInOut(span);
  return { zoom: 1 + (def.zoomEnd - 1) * p, x: def.dx * p, y: def.dy * p, ox: def.ox, oy: def.oy };
};

// SVG layer transform: zoom about the shot focus, drift scaled
// by the layer's parallax factor d (and zoom response dz).
export const layerT = (cam: Cam, d: number, dz = d): string => {
  const z = 1 + (cam.zoom - 1) * dz;
  return `translate(${cam.ox} ${cam.oy}) scale(${z.toFixed(4)}) translate(${-cam.ox} ${-cam.oy}) translate(${(-cam.x * d).toFixed(2)} ${(-cam.y * d).toFixed(2)})`;
};
