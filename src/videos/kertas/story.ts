// "Bagaimana Jika Kertas Tidak Pernah Ditemukan?" — What If Sejarah,
// RHYTHMop Shorts 9:16. Paper Motion Graphic Diorama (STYLE-DNA.md),
// pure 2D Remotion (SVG paper layers from library/papercut.tsx),
// silent composition — narration + karaoke are muxed/burned at
// assembly from production-kertas (audio is LOCKED, do not touch).
// 12 shots = 14 narration lines (shots 2/7/11 span two lines with
// a hard mid-line visual interrupt), hard cuts on the measured
// line starts. NO linear easing anywhere.
export const FPS = 30;
export const TOTAL = 2826; // 94.19 s at 30 fps (locked)

// measured line starts (frames) — production-kertas/script_data.py
export const LINE_FRAMES = [0, 78, 226, 421, 586, 778, 972, 1187, 1469, 1692, 1898, 2126, 2424, 2680];

// Mid-line interrupt cuts (hard sub-scene switches inside a shot):
// S2 L2->L3 at 226 (books vanish -> bamboo), S7 at 1327 (saring ->
// tekan+kering), S11 L12->L13 at 2424 (empty room -> irony desk).
export const INTERRUPTS: Record<number, number> = { 2: 226, 7: 1327, 11: 2424 };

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
  { id: 1, from: 0, to: 78 },       // L1 hook
  { id: 2, from: 78, to: 421 },     // L2+L3 books vanish -> bamboo
  { id: 3, from: 421, to: 586 },    // L4 cart of bamboo
  { id: 4, from: 586, to: 778 },    // L5 silk, elite only
  { id: 5, from: 778, to: 972 },    // L6 Cai Lun 105 M
  { id: 6, from: 972, to: 1187 },   // L7 soak + pound
  { id: 7, from: 1187, to: 1469 },  // L8 strain -> press -> dry
  { id: 8, from: 1469, to: 1692 },  // L9 Samarkand 751
  { id: 9, from: 1692, to: 1898 },  // L10 Bagdad, Bayt al-Hikmah
  { id: 10, from: 1898, to: 2126 }, // L11 Europe + Gutenberg
  { id: 11, from: 2126, to: 2680 }, // L12+L13 world without paper -> irony
  { id: 12, from: 2680, to: 2826 }, // L14 closing, pick a side
];

export const shotAt = (f: number): ShotDef =>
  SHOTS.find((s) => f >= s.from && f < s.to) ?? SHOTS[SHOTS.length - 1];

export const shotProgress = (f: number): number => {
  const s = shotAt(f);
  return clamp01((f - s.from) / Math.max(1, s.to - s.from));
};

// Sub-phase inside interrupt shots: 0 = before the cut, 1 = after.
export const shotPhase = (f: number): number => {
  const s = shotAt(f);
  const cut = INTERRUPTS[s.id];
  return cut === undefined ? 0 : f < cut ? 0 : 1;
};

// Per-shot virtual camera: a very slow push-in (zoom 1.00 ->
// zoomEnd) with a gentle drift, eased in-out over the whole
// shot. Layers multiply the drift by their parallax factor.
export type CamDef = { zoomEnd: number; dx: number; dy: number; ox: number; oy: number };
export const CAMS: Record<number, CamDef> = {
  1: { zoomEnd: 1.06, dx: 8, dy: 4, ox: 450, oy: 900 },
  2: { zoomEnd: 1.06, dx: -10, dy: 4, ox: 450, oy: 920 },
  3: { zoomEnd: 1.06, dx: 10, dy: 5, ox: 450, oy: 920 },
  4: { zoomEnd: 1.05, dx: -8, dy: 4, ox: 450, oy: 920 },
  5: { zoomEnd: 1.06, dx: 6, dy: 6, ox: 450, oy: 900 },
  6: { zoomEnd: 1.05, dx: -8, dy: 5, ox: 450, oy: 920 },
  7: { zoomEnd: 1.06, dx: 10, dy: 4, ox: 450, oy: 920 },
  8: { zoomEnd: 1.07, dx: 12, dy: 3, ox: 450, oy: 900 },
  9: { zoomEnd: 1.06, dx: -8, dy: 5, ox: 450, oy: 900 },
  10: { zoomEnd: 1.06, dx: 8, dy: 6, ox: 450, oy: 900 },
  11: { zoomEnd: 1.06, dx: -12, dy: 4, ox: 450, oy: 920 },
  12: { zoomEnd: 1.05, dx: 4, dy: 4, ox: 450, oy: 900 },
};
export type Cam = { zoom: number; x: number; y: number; ox: number; oy: number };
export const camAt = (f: number): Cam => {
  const s = shotAt(f);
  const def = CAMS[s.id];
  // S12: the push-in completes by local f90 and the frame then
  // holds perfectly still to the end (the CTA "end still").
  // Interrupt shots restart the push at the mid-line cut so the
  // second half reads as a fresh angle, not a drift.
  const cut = INTERRUPTS[s.id];
  let span: number;
  if (s.id === 12) span = Math.min(1, (f - s.from) / 90);
  else if (cut !== undefined && f >= cut) span = clamp01((f - cut) / Math.max(1, s.to - cut));
  else if (cut !== undefined) span = clamp01((f - s.from) / Math.max(1, cut - s.from));
  else span = shotProgress(f);
  const p = easeInOut(span);
  return { zoom: 1 + (def.zoomEnd - 1) * p, x: def.dx * p, y: def.dy * p, ox: def.ox, oy: def.oy };
};

// SVG layer transform: zoom about the shot focus, drift scaled
// by the layer's parallax factor d (and zoom response dz).
export const layerT = (cam: Cam, d: number, dz = d): string => {
  const z = 1 + (cam.zoom - 1) * dz;
  return `translate(${cam.ox} ${cam.oy}) scale(${z.toFixed(4)}) translate(${-cam.ox} ${-cam.oy}) translate(${(-cam.x * d).toFixed(2)} ${(-cam.y * d).toFixed(2)})`;
};
