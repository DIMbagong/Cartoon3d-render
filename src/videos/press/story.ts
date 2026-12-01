// "Bagaimana Jika Mesin Cetak Tidak Pernah Ditemukan?" — a Gaya B
// (3D technical explainer, @ahsann.02 mould) WHAT-IF SEJARAH
// production, built to COLOUR STANDARD v2 with a 15th-century print
// palette: parchment amber, warm wood browns, brass/copper, ink black,
// candle-gold light, deep teal-green and burgundy accents — every shot
// graded differently, never blue-monotone. No characters — procedural
// presses, books, gears and dioramas, a designed camera move for EVERY
// shot, bold HTML chips in the top area only. 12 shots = 12 narration
// lines, hard cuts on the measured line starts (30 fps, 720x1280,
// silent — the narration is muxed after the GitHub render).
export const FPS = 30;
export const TOTAL = 3306; // 110.2 s at 30 fps

// measured line starts (frames)
export const LINE_FRAMES = [0, 297, 594, 870, 1160, 1435, 1673, 1947, 2189, 2480, 2751, 3080];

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

/** S4's colour drain: 0 while the workshop is warm, 1 once the light
 * has gone cold grey (~40% into the shot). Shared by the world (tools
 * stop, blocks topple, fog creeps) and the shell (grade desaturates). */
export const drainAt = (f: number): number => {
  if (shotAt(f).id !== 4) return 0;
  return smooth((shotProgress(f) - 0.38) / 0.3);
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

const CAMS: Record<number, CamFn> = {
  // S1 hook — low-angle slow dolly-in on the press + balance scale
  // (starts wide enough to hold BOTH: press left, scale right)
  1: move([0.3, 1.8, 9.6], [0.2, 1.6, 7.3], [0.3, 1.5, 0], [0.1, 1.45, 0]),
  // S2 scriptorium — slow lateral track along the rows of desks,
  // passing the big hourglass in the near foreground
  2: (_raw, p) => {
    const x = lerp(-3.1, 3.1, p);
    return { pos: [x, 1.7, 5.6], target: [x * 0.92, 0.95, -0.4] };
  },
  // S3 explosion — steady pull-back as the field of books grows
  3: move([0, 1.7, 4.4], [0, 3.6, 11.8], [0, 0.7, 0], [0, 0.6, -0.6]),
  // S4 turning point reversed — a slow orbit that DECELERATES to a
  // full stop as the light drains (eased on the raw progress)
  4: (raw) => {
    const q = 1 - Math.pow(1 - raw, 2.4);
    const az = lerp(-0.62, 0.5, q);
    const r = lerp(6.6, 6.1, q);
    return { pos: [r * Math.sin(az), lerp(1.95, 1.75, q), r * Math.cos(az)], target: [0, 1.15, 0] as V3 };
  },
  // S5 chained library — slow push-in down the aisle
  5: move([0, 1.55, 7.8], [0, 1.45, 3.6], [0, 1.35, -1.2], [0, 1.3, -1.2]),
  // S6 village square — gentle crane rise over the reading circle
  6: move([-1.7, 1.25, 6.9], [0.7, 3.5, 6.1], [0, 0.85, -0.3], [0, 0.7, -0.3]),
  // S7 road diorama — high tracking shot following the messenger;
  // the road is x = sin(z * 0.55) * 1.3 (world.ts uses the same curve)
  7: (_raw, p) => {
    const z = lerp(5.5, -3.5, p);
    const x = Math.sin(z * 0.55) * 1.3;
    return { pos: [x + 0.9, 4.9, z + 3.6], target: [x, 0.2, z - 0.9] };
  },
  // S8 rumor square — slow orbit around the empty square
  8: orbit([0, 0.9, -0.4], 7.3, 6.7, 2.3, 2.0, -0.72, 0.72),
  // S9 frozen gears — macro lateral track across the mechanism
  9: (_raw, p) => {
    const x = lerp(-1.9, 1.9, p);
    return { pos: [x, 1.4, 4.5], target: [x * 0.9, 1.12, 0] };
  },
  // S10 altered world — dusk crane sweep across the three vignettes
  10: move([-4.1, 2.7, 8.6], [4.1, 3.0, 8.2], [-2.1, 1.0, -0.5], [2.1, 1.0, -0.5]),
  // S11 the twist — fast dolly forward through the flying pages,
  // accelerating (eased on the raw progress) toward the phone
  11: (raw) => {
    const q = Math.pow(raw, 1.35);
    return { pos: lerpV([0, 1.6, 9.8], [0, 1.5, 3.1], q), target: [0, 1.45, 0.8] as V3 };
  },
  // S12 closing — gentle push-in on the book/screen, then hold
  12: (raw) => {
    const q = smooth(Math.min(1, raw * 1.7));
    return { pos: lerpV([0, 2.35, 5.6], [0, 2.0, 3.9], q), target: [0, 0.98, 0.1] as V3 };
  },
};

export const camAt = (f: number): { pos: V3; target: V3 } => {
  const s = shotAt(f);
  const raw = shotProgress(f);
  return CAMS[s.id](raw, smooth(raw), f);
};

// ---------------- colour grades (Colour Standard v2) ----------------
// One palette per shot, applied hard at the cut: background, fog,
// hemisphere and key/rim lights all follow the shot's world. The print
// world is warm — parchment amber, candle gold, wood browns — with
// teal-green and burgundy as the recurring accents.

export type Grade = {
  bg: number;
  fogNear: number;
  fogFar: number;
  hemiSky: number;
  hemiGround: number;
  hemi: number;
  keyColor: number;
  key: number;
  rimColor: number;
  rim: number;
};

export const GRADES: Record<number, Grade> = {
  // S1 warm workshop, candle gold
  1: {
    bg: 0x2e2118, fogNear: 12, fogFar: 32,
    hemiSky: 0xffe3b8, hemiGround: 0x4a3421, hemi: 0.55,
    keyColor: 0xffeeda, key: 1.8, rimColor: 0xd88f3a, rim: 0.6,
  },
  // S2 scriptorium — golden window shafts
  2: {
    bg: 0x33261a, fogNear: 13, fogFar: 34,
    hemiSky: 0xffe9c4, hemiGround: 0x503a24, hemi: 0.5,
    keyColor: 0xfff3da, key: 1.75, rimColor: 0xc9a24a, rim: 0.5,
  },
  // S3 dark stage — the books themselves glow warm
  3: {
    bg: 0x1c150f, fogNear: 14, fogFar: 40,
    hemiSky: 0xffd9a0, hemiGround: 0x2e2115, hemi: 0.42,
    keyColor: 0xffe9c9, key: 1.5, rimColor: 0xff9a3c, rim: 0.7,
  },
  // S4 the failed workshop — STARTS warm; Press.tsx drains this grade
  // to cold grey across the shot via drainAt()
  4: {
    bg: 0x2c2115, fogNear: 12, fogFar: 32,
    hemiSky: 0xffdfae, hemiGround: 0x453322, hemi: 0.52,
    keyColor: 0xffe9c9, key: 1.7, rimColor: 0xc98a3a, rim: 0.55,
  },
  // S5 monastery — dim amber, one teal-green rim accent
  5: {
    bg: 0x241c14, fogNear: 10, fogFar: 28,
    hemiSky: 0xd8c9a8, hemiGround: 0x332619, hemi: 0.38,
    keyColor: 0xffe6bb, key: 1.35, rimColor: 0x2e8a72, rim: 0.5,
  },
  // S6 village square at golden hour
  6: {
    bg: 0x3a2a1a, fogNear: 14, fogFar: 36,
    hemiSky: 0xffdca6, hemiGround: 0x54402a, hemi: 0.6,
    keyColor: 0xffc98a, key: 1.8, rimColor: 0xd86a4a, rim: 0.55,
  },
  // S7 landscape diorama — warm daylight over green fields
  7: {
    bg: 0x3f4a33, fogNear: 15, fogFar: 42,
    hemiSky: 0xfff0cc, hemiGround: 0x4c5a38, hemi: 0.65,
    keyColor: 0xfff2d8, key: 1.7, rimColor: 0x7ac74f, rim: 0.4,
  },
  // S8 dawn square — quiet parchment dawn, teal rim
  8: {
    bg: 0x2c2620, fogNear: 13, fogFar: 34,
    hemiSky: 0xe8d3ae, hemiGround: 0x40382c, hemi: 0.5,
    keyColor: 0xffe3b0, key: 1.5, rimColor: 0x5a8a7a, rim: 0.5,
  },
  // S9 frozen mechanism — dark macro, copper rim
  9: {
    bg: 0x201a14, fogNear: 9, fogFar: 26,
    hemiSky: 0xd9c4a0, hemiGround: 0x2c2115, hemi: 0.42,
    keyColor: 0xffe9c4, key: 1.45, rimColor: 0xb5762e, rim: 0.6,
  },
  // S10 altered world at dusk — burgundy rim
  10: {
    bg: 0x2a201e, fogNear: 13, fogFar: 34,
    hemiSky: 0xe8b98f, hemiGround: 0x3d2c26, hemi: 0.48,
    keyColor: 0xffb37a, key: 1.55, rimColor: 0xa84a5e, rim: 0.55,
  },
  // S11 rebirth — full warm bloom with a teal rim (1450 meets today)
  11: {
    bg: 0x2e241a, fogNear: 12, fogFar: 34,
    hemiSky: 0xffe6b8, hemiGround: 0x453322, hemi: 0.58,
    keyColor: 0xfff0d0, key: 1.85, rimColor: 0x2ec4b6, rim: 0.65,
  },
  // S12 closing — warm paper side, cool screen side
  12: {
    bg: 0x2b211b, fogNear: 11, fogFar: 30,
    hemiSky: 0xffe0b0, hemiGround: 0x3a2c20, hemi: 0.52,
    keyColor: 0xffe9c9, key: 1.7, rimColor: 0x59b7d7, rim: 0.55,
  },
};

export const gradeAt = (f: number): Grade => GRADES[shotAt(f).id];
