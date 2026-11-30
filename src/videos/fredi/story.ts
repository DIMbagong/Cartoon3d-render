// Story data for Fredi720 — style A of the rice-cooker comparison test:
// a 2.5D flat-illustration story cartoon in the @wayan_fredi manner.
// Painterly plates (720x1440) sit under flat SVG characters; the CAMERA
// (per-shot scale + focus + drift, eased across the shot) tells the story
// while the characters mostly hold poses. 12 shots = 12 narration lines,
// hard cuts on the measured line starts. No audio in the composition —
// GitHub renders are silent, the mix is muxed locally.
export const FPS = 30;
export const TOTAL = 2269; // 75.6 s at 30 fps
export const LINE_FRAMES = [0, 235, 389, 589, 734, 940, 1149, 1319, 1497, 1667, 1842, 2079];

export type PlateKey = "kitchen" | "cutaway" | "mechanism" | "dining";

/** Camera: zoom scale around a focus point (fx, fy as plate fractions)
 * plus a small pixel drift (tx, ty). */
export type Cam = { scale: number; fx: number; fy: number; tx: number; ty: number };

export type Shot = {
  from: number;
  to: number;
  plate: PlateKey;
  camFrom: Cam;
  camTo: Cam;
};

const C = (scale: number, fx: number, fy: number, tx = 0, ty = 0): Cam => ({ scale, fx, fy, tx, ty });

export const SHOTS: Shot[] = [
  // S1 kitchen — slow push-in toward the cooker (centre ≈ 0.52, 0.58)
  { from: 0, to: 234, plate: "kitchen", camFrom: C(1.15, 0.52, 0.58), camTo: C(1.48, 0.52, 0.58) },
  // S2 cutaway — slow zoom in, presenter in the corner
  { from: 235, to: 388, plate: "cutaway", camFrom: C(1.08, 0.5, 0.55), camTo: C(1.32, 0.5, 0.55) },
  // S3 cutaway — bubbles + gauge pinned at 100°, gentle pan
  { from: 389, to: 588, plate: "cutaway", camFrom: C(1.3, 0.5, 0.6, 0), camTo: C(1.34, 0.5, 0.6, -14) },
  // S4 cutaway — rice grains swell
  { from: 589, to: 733, plate: "cutaway", camFrom: C(1.3, 0.5, 0.58), camTo: C(1.4, 0.5, 0.58) },
  // S5 cutaway — heat waves, gauge climbs past 100
  { from: 734, to: 939, plate: "cutaway", camFrom: C(1.34, 0.5, 0.64), camTo: C(1.52, 0.5, 0.64) },
  // S6 mechanism — slow push-in, part labels
  { from: 940, to: 1148, plate: "mechanism", camFrom: C(1.12, 0.47, 0.46), camTo: C(1.38, 0.47, 0.46) },
  // S7 mechanism — magnet glow dies at the Curie point
  { from: 1149, to: 1318, plate: "mechanism", camFrom: C(1.38, 0.48, 0.42), camTo: C(1.5, 0.48, 0.42) },
  // S8 mechanism — the lever snaps: KLIK!
  { from: 1319, to: 1496, plate: "mechanism", camFrom: C(1.5, 0.47, 0.5), camTo: C(1.52, 0.47, 0.5) },
  // S9 kitchen — WARM light, Ibu walks off
  { from: 1497, to: 1666, plate: "kitchen", camFrom: C(1.3, 0.5, 0.58), camTo: C(1.34, 0.5, 0.58) },
  // S10 cutaway — big steam, fluffy rice
  { from: 1667, to: 1841, plate: "cutaway", camFrom: C(1.32, 0.5, 0.55), camTo: C(1.4, 0.5, 0.55) },
  // S11 kitchen — slow pull-back, just physics
  { from: 1842, to: 2078, plate: "kitchen", camFrom: C(1.52, 0.5, 0.55), camTo: C(1.1, 0.5, 0.55) },
  // S12 dining — push-in on the rice bowl
  { from: 2079, to: 2268, plate: "dining", camFrom: C(1.14, 0.47, 0.6), camTo: C(1.46, 0.47, 0.6) },
];

export const shotAt = (f: number): number => {
  for (let i = SHOTS.length - 1; i >= 0; i--) if (f >= SHOTS[i].from) return i;
  return 0;
};

const smooth = (p: number) => p * p * (3 - 2 * p);
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

/** Eased camera for frame f (smoothstep across the shot). */
export const camAt = (f: number): Cam => {
  const s = SHOTS[shotAt(f)];
  const p = smooth(Math.min(1, Math.max(0, (f - s.from) / Math.max(1, s.to - s.from))));
  return {
    scale: lerp(s.camFrom.scale, s.camTo.scale, p),
    fx: lerp(s.camFrom.fx, s.camTo.fx, p),
    fy: lerp(s.camFrom.fy, s.camTo.fy, p),
    tx: lerp(s.camFrom.tx, s.camTo.tx, p),
    ty: lerp(s.camFrom.ty, s.camTo.ty, p),
  };
};

/** 0..1 linear progress inside the current shot (for overlay animation). */
export const shotProgress = (f: number): number => {
  const s = SHOTS[shotAt(f)];
  return Math.min(1, Math.max(0, (f - s.from) / Math.max(1, s.to - s.from)));
};
