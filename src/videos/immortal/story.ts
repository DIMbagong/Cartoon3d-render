// "Bagaimana Jika Kamu Hidup Abadi — dan Satu-Satunya di Dunia?"
// A Cerita Hipotetis production and the FIRST under deaji's NEW
// METHOD: the worlds are assembled from the reusable library
// (sets.ts rooms/street corner, human.ts hero, models.ts wanita-b,
// figures.ts crowds) instead of hand-rolled stages, shot with the
// Gaya B grammar (a designed camera move per shot, bold HTML chips
// in the top area only) and graded to COLOUR STANDARD v2 — the eras
// shift colour temperature (morning cream → party gold → sage-grey
// year-100 → modern bright → dusk rain blue → sunrise pastel) but
// the world stays colourful, never monotone blue. 12 shots = 12
// narration lines, hard cuts on the measured line starts (30 fps,
// 720x1280, silent — narration is muxed after the GitHub render).
export const FPS = 30;
export const TOTAL = 3566; // 118.9 s at 30 fps

// measured line starts (frames)
export const LINE_FRAMES = [0, 284, 560, 779, 1034, 1331, 1661, 2045, 2338, 2673, 3012, 3289];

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

// The hero's walking paths, shared by the camera table below and
// world.ts (single source of truth so the tracking cameras and the
// actor can never drift apart).
export const heroWalkX = (shotId: number, p: number): number => {
  if (shotId === 6) return lerp(-2.4, 2.4, p);   // modern street stroll
  if (shotId === 8) return lerp(-2.6, 2.6, p);   // through the whispering crowd
  if (shotId === 12) return lerp(-2.3, 1.9, p);  // sunrise walk
  return 0;
};

// ---------------- camera language ----------------
// Every shot MOVES. Portrait framing is narrow (half-width ≈ 0.194 ×
// distance at fov 38), so stages are composed tight around the axis.

type CamFn = (raw: number, p: number, f: number) => { pos: V3; target: V3 };

/** Orbit/arc around a centre: radius / height / azimuth ease together. */
const orbit = (c: V3, r0: number, r1: number, h0: number, h1: number, az0: number, az1: number): CamFn =>
  (_raw, p) => {
    const az = lerp(az0, az1, p);
    const r = lerp(r0, r1, p);
    return { pos: [c[0] + r * Math.sin(az), lerp(h0, h1, p), c[2] + r * Math.cos(az)], target: c };
  };

/** Straight eased move from pos0->pos1 while the target eases tgt0->tgt1. */
const move = (pos0: V3, pos1: V3, tgt0: V3, tgt1: V3): CamFn =>
  (_raw, p) => ({ pos: lerpV(pos0, pos1, p), target: lerpV(tgt0, tgt1, p) });

/** Lateral track: the camera slides along x, the target follows at
 * `follow` strength so the group stays centred. */
const lateral = (y: number, z: number, x0: number, x1: number, ty: number, tz: number, follow = 0.88): CamFn =>
  (_raw, p) => {
    const x = lerp(x0, x1, p);
    return { pos: [x, y, z], target: [x * follow, ty, tz] };
  };

const CAMS: Record<number, CamFn> = {
  // S1 the gift — slow push-in on the hero before the tall mirror,
  // high enough to see over the living-room sofa back
  1: move([0.55, 1.9, 3.7], [0.35, 1.75, 2.85], [-1.2, 1.22, -1.8], [-1.22, 1.24, -1.85]),
  // S2 the prize years — gentle high arc over the sofa: the party
  // stands beyond it, and a low camera loses them behind its back
  2: orbit([0, 0.95, -0.2], 5.6, 5.3, 2.75, 2.55, -0.35, 0.35),
  // S3 year 30 — lateral track along the street corner group
  3: lateral(1.7, 5.6, -2.6, 2.2, 1.0, 0.8),
  // S4 year 100 — a slow DIAGONAL dolly-in: head-on, the sofa back
  // eats the lower half of the frame no matter the height; from the
  // side it becomes foreground and the companions stay visible
  4: move([2.7, 2.3, 4.8], [2.45, 2.1, 3.9], [-0.15, 1.0, -0.85], [-0.1, 1.02, -0.85]),
  // S5 the record — a slow arc in the library: portrait → hero → mirror
  5: (_raw, p) => ({
    pos: [lerp(-1.3, 0.7, p), 1.92, lerp(5.6, 5.2, p)],
    target: [0.15, 1.0, -0.8],
  }),
  // S6 the city changes — crane rise, target glued to the walking hero
  6: (_raw, p) => ({
    pos: [lerp(0.2, 0.4, p), lerp(1.5, 4.2, p), lerp(7.5, 8.6, p)],
    target: [heroWalkX(6, p) * 0.85, 0.95, 1.0],
  }),
  // S7 he learns everything — lateral track along the reading table,
  // biased toward the hero's end so he stays in frame while she passes
  7: (_raw, p) => {
    const x = lerp(-1.9, 2.5, p);
    return { pos: [x, 1.7, 5.1], target: [x * 0.82 + 0.25, 1.0, -0.2] };
  },
  // S8 the legend — tracking shot following the hero through the crowd
  8: (_raw, p) => {
    const hx = heroWalkX(8, p);
    return { pos: [hx * 0.92 + 0.3, 1.7, 6.4], target: [hx, 1.05, 1.1] };
  },
  // S9 the punishment — a very slow push-in on the still, seated
  // hero, from a HIGH diagonal: at seated eye level the sofa back
  // cuts him at the shoulders; from above, his whole still figure
  // reads past it, right of the TV, under the photo wall
  9: move([1.9, 2.6, 4.3], [1.7, 2.4, 3.4], [0.45, 0.9, -1.25], [0.45, 0.92, -1.25]),
  // S10 the button — macro dolly-in on the glowing red button
  10: move([0.95, 1.4, 3.2], [0.4, 1.18, 1.75], [0, 0.95, 0], [0, 0.98, 0]),
  // S11 frozen time — slow orbit around the hourglass
  11: orbit([0, 1.45, 0], 2.3, 2.0, 1.75, 1.6, -0.6, 0.6),
  // S12 the choice — gentle crane up over the sunrise street
  12: (_raw, p) => ({
    pos: [lerp(0.2, 0.3, p), lerp(1.6, 3.6, p), lerp(7.2, 8.4, p)],
    target: [heroWalkX(12, p) * 0.7, 1.0, 0.9],
  }),
};

export const camAt = (f: number): { pos: V3; target: V3 } => {
  const s = shotAt(f);
  const raw = shotProgress(f);
  return CAMS[s.id](raw, smooth(raw), f);
};

// ---------------- colour grades (Colour Standard v2) ----------------
// One palette per shot, applied hard at the cut. The eras shift the
// temperature — morning cream, party gold, year-30 daylight, year-100
// sage grey, library amber, modern bright, dusk rain, sunrise pastel —
// but every world stays coloured.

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
  // S1 living room, fresh morning cream
  1: {
    bg: 0xd8d3c2, fogNear: 11, fogFar: 30,
    hemiSky: 0xfff2d8, hemiGround: 0x6b5a41, hemi: 0.6,
    keyColor: 0xffe9c0, key: 1.8, rimColor: 0xd8b98a, rim: 0.45,
  },
  // S2 the party — warm gold everywhere
  2: {
    bg: 0x3a2a18, fogNear: 11, fogFar: 30,
    hemiSky: 0xffd9a0, hemiGround: 0x54381e, hemi: 0.55,
    keyColor: 0xffc37a, key: 1.9, rimColor: 0xe88a3a, rim: 0.6,
  },
  // S3 year 30 — soft blue-sky daylight over the green street corner
  3: {
    bg: 0x9fc3e0, fogNear: 16, fogFar: 48,
    hemiSky: 0xcfe5ff, hemiGround: 0x66713f, hemi: 0.8,
    keyColor: 0xfff4e0, key: 1.9, rimColor: 0xbcd7ff, rim: 0.4,
  },
  // S4 year 100 — sage grey-green, quieter light (NOT blue monotone)
  4: {
    bg: 0x6b6f66, fogNear: 11, fogFar: 30,
    hemiSky: 0xe8e0cc, hemiGround: 0x4a4a3e, hemi: 0.5,
    keyColor: 0xffe2b0, key: 1.4, rimColor: 0x7a9a8a, rim: 0.45,
  },
  // S5 the library — deep amber, brass rim
  5: {
    bg: 0x2e2115, fogNear: 11, fogFar: 30,
    hemiSky: 0xffe0b0, hemiGround: 0x453322, hemi: 0.5,
    keyColor: 0xffe6bb, key: 1.6, rimColor: 0xc9a24a, rim: 0.55,
  },
  // S6 the modern city — bright clean daylight, glassy rim
  6: {
    bg: 0xa8c4d4, fogNear: 17, fogFar: 52,
    hemiSky: 0xd8ecff, hemiGround: 0x5a6b52, hemi: 0.85,
    keyColor: 0xfff6e6, key: 2.0, rimColor: 0x9fd4e8, rim: 0.45,
  },
  // S7 the library again — golden afternoon
  7: {
    bg: 0x33261a, fogNear: 11, fogFar: 30,
    hemiSky: 0xffdf9e, hemiGround: 0x4c3a22, hemi: 0.52,
    keyColor: 0xffe9c4, key: 1.7, rimColor: 0xd8a24a, rim: 0.5,
  },
  // S8 the legend — warm overcast street
  8: {
    bg: 0xb0bcc0, fogNear: 16, fogFar: 48,
    hemiSky: 0xe8e4d8, hemiGround: 0x5f6b4a, hemi: 0.75,
    keyColor: 0xfff0d8, key: 1.7, rimColor: 0xc9b98a, rim: 0.4,
  },
  // S9 dusk rain — cold window blue against the one warm lamp
  9: {
    bg: 0x2c3644, fogNear: 10, fogFar: 28,
    hemiSky: 0x8fa8c8, hemiGround: 0x2e2a24, hemi: 0.32,
    keyColor: 0x9db4d4, key: 0.7, rimColor: 0xff9a4a, rim: 0.7,
  },
  // S10 the button — near-black void, red rim
  10: {
    bg: 0x14100e, fogNear: 8, fogFar: 24,
    hemiSky: 0xd8c9b8, hemiGround: 0x1c1512, hemi: 0.25,
    keyColor: 0xffe0c0, key: 0.8, rimColor: 0xd83a2c, rim: 0.9,
  },
  // S11 the hourglass — warm dark macro, copper rim
  11: {
    bg: 0x241a12, fogNear: 7, fogFar: 20,
    hemiSky: 0xe8d3ae, hemiGround: 0x2c2115, hemi: 0.4,
    keyColor: 0xffd9a0, key: 1.5, rimColor: 0xb5762e, rim: 0.6,
  },
  // S12 sunrise — peachy pastel sky, pink rim
  12: {
    bg: 0xf2c99a, fogNear: 16, fogFar: 50,
    hemiSky: 0xffe8c8, hemiGround: 0x6b6b4a, hemi: 0.8,
    keyColor: 0xffd9a8, key: 2.0, rimColor: 0xf2a0b5, rim: 0.5,
  },
};

export const gradeAt = (f: number): Grade => GRADES[shotAt(f).id];
