// "Bagaimana Jika Edison Menang Perang Arus Melawan Tesla?" — a Gaya B
// (3D technical explainer, @ahsann.02 mould) WHAT-IF production with a
// deliberately detailed brief: rich effects and a designed camera move
// for EVERY shot. No characters: period electrical machinery on a dark
// blueprint grid — cutaways, macro tracking, crane moves, a knife-switch
// slam that rewrites history. 12 shots = 12 narration lines, hard cuts
// on the measured line starts (shared timing grid, 30 fps, 720x1280,
// silent — the narration is muxed after the GitHub render).
export const FPS = 30;
export const TOTAL = 3461; // 115.4 s at 30 fps

// measured line starts (frames)
export const LINE_FRAMES = [0, 265, 664, 859, 1210, 1468, 1739, 2052, 2306, 2562, 2854, 3169];

/** The knife-switch slam inside S3: shot start + 25, 6 frames long. */
export const SLAM_FRAME = LINE_FRAMES[2] + 25; // 689
export const SLAM_LEN = 6;

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

export type V3 = [number, number, number];
const lerpV = (a: V3, b: V3, p: number): V3 => [lerp(a[0], b[0], p), lerp(a[1], b[1], p), lerp(a[2], b[2], p)];

export type ShotDef = { id: number; from: number; to: number };

export const SHOTS: ShotDef[] = LINE_FRAMES.map((from, i) => ({
  id: i + 1,
  from,
  to: i + 1 < LINE_FRAMES.length ? LINE_FRAMES[i + 1] : TOTAL,
}));

export const shotAt = (f: number): ShotDef =>
  SHOTS.find((s) => f >= s.from && f < s.to) ?? SHOTS[SHOTS.length - 1];

/** Shot-local progress 0..1 (raw, uneased). */
export const shotProgress = (f: number): number => {
  const s = shotAt(f);
  return clamp01((f - s.from) / Math.max(1, s.to - s.from));
};

// ---------------- camera language ----------------
// Every shot MOVES. Each entry receives the raw shot progress, the
// smoothstep-eased progress and the absolute frame, and returns the
// camera position + look target. Portrait framing is narrow (half-width
// ≈ 0.194 × distance), so stages are composed tight around the axis.

type CamFn = (raw: number, p: number, f: number) => { pos: V3; target: V3 };

/** Orbit around a centre: radius / height / azimuth all ease together. */
const orbit = (c: V3, r0: number, r1: number, h0: number, h1: number, az0: number, az1: number): CamFn =>
  (_raw, p) => {
    const az = lerp(az0, az1, p);
    const r = lerp(r0, r1, p);
    return { pos: [c[0] + r * Math.sin(az), lerp(h0, h1, p), c[2] + r * Math.cos(az)], target: c };
  };

/** Straight eased move from pos0->pos1 while the target eases tgt0->tgt1. */
const move = (pos0: V3, pos1: V3, tgt0: V3, tgt1: V3): CamFn =>
  (_raw, p) => ({ pos: lerpV(pos0, pos1, p), target: lerpV(tgt0, tgt1, p) });

const WAR_TARGET: V3 = [0, 0.95, 0.1];
const VIGNETTE_X = [-3.4, 0, 3.4];

const CAMS: Record<number, CamFn> = {
  // S1 "Perang Arus" — low-angle slow orbit + gentle push-in on the two
  // facing machines (radius 9.0 -> 8.2, height 0.7 -> 1.5, sweep ~54°)
  1: orbit(WAR_TARGET, 9.0, 8.2, 0.7, 1.5, -0.5, 0.45),
  // S2 "Chicago/Niagara" — crane rising 1.5 -> 5.6 with a push-in toward
  // the pavilion facade of glowing bulbs (kept wide enough that the
  // stepped facade, wings and pediment stay in frame)
  2: move([0, 1.5, 10.5], [0.4, 5.6, 6.0], [0, 2.3, -2], [0, 2.3, -2]),
  // S3 "Tuas sejarah" — dolly-in medium -> close on the knife switch
  // (the 2-frame shake at the slam is added in camAt below)
  3: move([2.8, 2.3, 6.8], [0.9, 1.6, 3.4], [0, 1.1, 0], [0.25, 1.15, 0]),
  // S4 "Jangkauan DC" — rising crane, street level -> 3/4 top view
  4: move([4.2, 1.6, 7.6], [7, 13, 8.5], [0, 0.3, 0], [0, 0, 0]),
  // S5 "Kota pembangkit" — near-top-down, slow rotation (~20°) + zoom-out
  5: (raw, p) => {
    const H = lerp(13.5, 16.5, p);
    const rot = lerp(-0.18, 0.17, p); // ≈20° of rotation
    const tilt = 0.32; // radians off vertical — near-top-down, not flat
    const c: V3 = [0, 0, -0.5];
    return {
      pos: [c[0] + H * Math.sin(tilt) * Math.sin(rot), H * Math.cos(tilt), c[2] + H * Math.sin(tilt) * Math.cos(rot)],
      target: c,
    };
  },
  // S6 "Tembaga" — macro lateral tracking across the three cable discs
  6: (_raw, p) => {
    const x = lerp(-2.55, 2.55, p);
    return { pos: [x, 0.75, 3.6], target: [lerp(-2.3, 2.3, p), 1.15, 0] };
  },
  // S7 "Motor hantu" — push-in on the dissolving motor, then a lateral
  // shift mid-shot to the factory line shaft behind it
  7: (raw) => {
    if (raw < 0.5) {
      const q = smooth(raw * 2);
      return { pos: lerpV([-1.8, 1.7, 5.8], [-0.6, 1.4, 3.6], q), target: lerpV([0, 1.0, 0.9], [0, 1.0, 0.9], q) };
    }
    const q = smooth((raw - 0.5) * 2);
    return { pos: lerpV([-0.6, 1.4, 3.6], [1.5, 1.9, 1.4], q), target: lerpV([0, 1.0, 0.9], [0.3, 1.6, -2.2], q) };
  },
  // S8 "Kota melebar" — low crane sweeping sideways across the sprawl
  8: move([-7.5, 2.2, 8.5], [7.5, 3.2, 8.0], [-1, 1.2, -1], [1, 1.3, -1]),
  // S9 "Hari ini versi DC" — rooftop-height slow orbit drifting through
  // the overhead web of sagging wires (sweep ~40°)
  9: orbit([0, 1.0, 0], 8.4, 7.6, 3.4, 4.2, -0.35, 0.35),
  // S10 "Kontras nyata" — MACRO on the transformer, then a fast pull-back
  // that follows the pulses along the pylon line to the lit city; the
  // path climbs above the pylon tops so the line passes below the camera
  10: (_raw, p) => {
    const q = 1 - Math.pow(1 - p, 2); // fast pull-back: quick early travel, settles into the wide
    return {
      pos: lerpV([1.4, 1.35, 8.8], [7.5, 8.5, -12], q),
      target: lerpV([0, 0.9, 5.5], [0, 1.2, -30], q),
    };
  },
  // S11 "DC kembali" — slow pan across the three desk vignettes; the
  // camera pushes in gently each time the pan centres a vignette
  11: (raw) => {
    const cx = lerp(VIGNETTE_X[0], VIGNETTE_X[2], smooth(raw));
    const d = Math.min(...VIGNETTE_X.map((x) => Math.abs(cx - x)));
    const prox = smooth(clamp01(1 - d / 1.7));
    return { pos: [cx, 2.5 - 0.55 * prox, 5.4 - 1.0 * prox], target: [cx, 0.8, 0] };
  },
  // S12 "Penutup" — back on the S1 stage, slow pull-back to wide
  12: orbit(WAR_TARGET, 7.0, 9.4, 1.6, 2.8, -0.3, 0.28),
};

export const camAt = (f: number): { pos: V3; target: V3 } => {
  const s = shotAt(f);
  const raw = shotProgress(f);
  const out = CAMS[s.id](raw, smooth(raw), f);
  // S3: 2-frame camera shake (±0.03) right at the slam
  if (s.id === 3 && f >= SLAM_FRAME && f <= SLAM_FRAME + 1) {
    const sgn = f === SLAM_FRAME ? 1 : -1;
    out.pos = [out.pos[0] + 0.03 * sgn, out.pos[1] - 0.02 * sgn, out.pos[2]];
  }
  return out;
};

/** Dusk grade amount for S9 (0 = standard tech grade, 1 = full dusk):
 * ramps in over the first 24 frames of the shot and out over the last. */
export const duskAt = (f: number): number => {
  const s = shotAt(f);
  if (s.id !== 9) return 0;
  return Math.min(clamp01((f - s.from) / 24), clamp01((s.to - f) / 24));
};
