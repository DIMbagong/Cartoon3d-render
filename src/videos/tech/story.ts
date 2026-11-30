// "Siapa yang Memberi Tahu Rice Cooker?" — style B of the comparison
// test: a polished 3D TECHNICAL EXPLAINER in the @ahsann.02 mould.
// No characters: a rice cooker on a dark-teal blueprint grid, cutaway
// and close-up views, bold white labels with leader lines, smooth
// orbiting camera. 12 shots = 12 narration lines, hard cuts on the
// measured line starts (shared timing grid, 30 fps, 720x1280, silent —
// the narration is muxed after the GitHub render).
export const FPS = 30;
export const TOTAL = 2269; // 75.6 s at 30 fps

// measured line starts (frames): L1 0, L2 235, L3 389, L4 589, L5 734,
// L6 940, L7 1149, L8 1319, L9 1497, L10 1667, L11 1842, L12 2079
export const LINE_FRAMES = [0, 235, 389, 589, 734, 940, 1149, 1319, 1497, 1667, 1842, 2079];

/** The lever snap inside S8: shot start (1319) + 30 frames, 4 frames long. */
export const SNAP_FRAME = 1349;
export const SNAP_LEN = 4;

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };

export type V3 = [number, number, number];

/** Spherical orbit camera for one shot: azimuth eases az0 -> az1 across
 * the shot (smoothstep), polar and radius may ease likewise when the
 * *End field is set. Azimuth 0 = front (+Z), polar from +Y axis. */
export type ShotDef = {
  id: number;
  from: number;
  to: number;
  radius: number;
  radiusEnd?: number;
  az0: number;
  az1: number;
  polar: number;
  polarEnd?: number;
  target: V3;
};

const COOKER: V3 = [0, 0.95, 0];
const POT: V3 = [0, 1.05, 0];

export const SHOTS: ShotDef[] = [
  // L1 hook — the whole cooker, slow establishing orbit
  { id: 1, from: 0, to: 235, radius: 6.4, az0: -0.55, az1: 0.35, polar: 1.12, target: COOKER },
  // L2 inside: pot of rice + water on the heating plate
  { id: 2, from: 235, to: 389, radius: 4.6, az0: 0.2, az1: 0.52, polar: 0.85, target: POT },
  // L3 boiling, temperature locked at 100°C
  { id: 3, from: 389, to: 589, radius: 3.5, az0: -0.32, az1: 0.08, polar: 0.62, target: POT },
  // L4 rice absorbs water, starch swells
  { id: 4, from: 589, to: 734, radius: 3.45, az0: 0.3, az1: 0.58, polar: 0.55, target: [0, 1.1, 0] },
  // L5 water gone, temperature climbs past 100
  { id: 5, from: 734, to: 940, radius: 3.9, az0: -0.42, az1: -0.12, polar: 0.85, target: POT },
  // L6 under the pot: the magnetic thermostat assembly
  { id: 6, from: 940, to: 1149, radius: 2.9, az0: -0.34, az1: 0.14, polar: 1.02, target: [-0.15, 0.42, 2.75] },
  // L7 ~103°C: the ferrite loses its magnetism (Curie point)
  { id: 7, from: 1149, to: 1319, radius: 1.85, az0: 0.08, az1: 0.3, polar: 0.95, target: [-0.42, 0.5, 2.8] },
  // L8 the spring wins, the lever snaps — CLICK — COOK -> WARM
  { id: 8, from: 1319, to: 1497, radius: 2.05, az0: -0.22, az1: 0.04, polar: 1.0, target: [0.28, 0.42, 2.78] },
  // L9 main heater off, small heater keeps the rice warm (~70°C)
  { id: 9, from: 1497, to: 1667, radius: 5.4, az0: 0.42, az1: 0.72, polar: 1.08, target: COOKER },
  // L10 the lid opens, final steam finishes the rice
  { id: 10, from: 1667, to: 1842, radius: 4.7, az0: -0.52, az1: -0.18, polar: 0.84, target: [0, 1.1, 0] },
  // L11 no timer, no smart sensor — just physics (pull-back)
  { id: 11, from: 1842, to: 2079, radius: 5.6, radiusEnd: 7.0, az0: 0.18, az1: 0.55, polar: 1.14, target: COOKER },
  // L12 closing — slow orbit, end line
  { id: 12, from: 2079, to: TOTAL, radius: 5.8, az0: -0.32, az1: 0.3, polar: 1.04, target: COOKER },
];

export const shotAt = (f: number): ShotDef =>
  SHOTS.find((s) => f >= s.from && f < s.to) ?? SHOTS[SHOTS.length - 1];

/** Shot-local progress 0..1 (raw, uneased). */
export const shotProgress = (f: number): number => {
  const s = shotAt(f);
  return clamp01((f - s.from) / Math.max(1, s.to - s.from));
};

/** Camera position + target for frame f, easing inside the shot. */
export const camAt = (f: number): { pos: V3; target: V3 } => {
  const s = shotAt(f);
  const p = smooth(shotProgress(f));
  const az = s.az0 + (s.az1 - s.az0) * p;
  const polar = s.polarEnd !== undefined ? s.polar + (s.polarEnd - s.polar) * p : s.polar;
  const radius = s.radiusEnd !== undefined ? s.radius + (s.radiusEnd - s.radius) * p : s.radius;
  const sp = Math.sin(polar);
  const pos: V3 = [
    s.target[0] + radius * sp * Math.sin(az),
    s.target[1] + radius * Math.cos(polar),
    s.target[2] + radius * sp * Math.cos(az),
  ];
  return { pos, target: s.target };
};
