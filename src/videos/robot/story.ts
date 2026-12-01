// "Bagaimana Jika Robot Bisa Membuat Robot — dan Sadar Seperti
// Manusia?" — a Gaya B (3D technical explainer, @ahsann.02 mould)
// WHAT-IF production, built to COLOUR STANDARD v2: every shot gets its
// own palette (warm industrial orange, bright lab white/teal, violet
// consciousness, dawn city, red switch) instead of one monochrome
// blueprint world. No characters in the toon sense — procedural robot
// arms and humanoid robots, a designed camera move for EVERY shot, bold
// HTML chips in the top area only. 12 shots = 12 narration lines, hard
// cuts on the measured line starts (30 fps, 720x1280, silent — the
// narration is muxed after the GitHub render).
export const FPS = 30;
export const TOTAL = 3578; // 119.3 s at 30 fps

// measured line starts (frames)
export const LINE_FRAMES = [0, 258, 653, 1049, 1307, 1623, 1939, 2207, 2543, 2820, 3071, 3338];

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

const CAMS: Record<number, CamFn> = {
  // S1 hook — slow low orbit around the conveyor where two arms build
  // a small robot between them
  1: orbit([0, 0.95, 0], 6.6, 5.9, 1.0, 1.7, -0.5, 0.45),
  // S2 FANUC hall — gentle crane rise (1.5 -> 3.6) while dollying
  // along the line; kept low so the arms and belt bodies stay readable
  2: move([-5.6, 1.5, 7.0], [3.4, 3.6, 6.2], [-2.2, 0.95, 0], [2.0, 0.95, 0]),
  // S3 Cambridge lab — lateral tracking shot following the bench as the
  // mother arm works down the row of children (starts wide enough to
  // hold the mother at x -2.35, ends on the fastest child)
  3: (_raw, p) => {
    const x = lerp(-2.05, 1.75, p);
    return { pos: [x, 1.95, 5.7], target: [x * 0.94, 1.2, 0] };
  },
  // S4 turning point — dolly-in on the handover of the glowing core
  4: move([3.4, 2.3, 7.4], [1.55, 1.7, 5.6], [-0.35, 1.25, 0], [-0.15, 1.3, 0.1]),
  // S5 explosion — fast pull-back (quick early travel) as the eight
  // generations pop in left to right
  5: (_raw, p) => {
    const q = 1 - Math.pow(1 - p, 2);
    return {
      pos: lerpV([-1.75, 1.5, 3.9], [0, 3.3, 10.8], q),
      target: lerpV([-1.75, 1.0, 0], [0, 1.15, 0], q),
    };
  },
  // S6 unreadable — slow push-in into the opened head's neural web
  6: move([1.15, 1.8, 6.3], [0.4, 1.45, 3.3], [0, 1.35, 0], [0, 1.35, 0]),
  // S7 mirror — slow arc BEHIND the robot (azimuth around PI): we see
  // its back and, through the glass ahead of it, the twin's face
  7: orbit([0, 1.15, 0.9], 5.7, 5.3, 1.55, 1.85, Math.PI - 0.5, Math.PI + 0.5),
  // S8 2015 test — gentle orbit around the table of three small robots
  8: orbit([0, 0.8, 0], 4.5, 4.2, 1.55, 1.85, -0.42, 0.42),
  // S9 future world — crane sweep across the dawn factory-city
  9: move([-6.6, 3.1, 8.6], [6.6, 4.5, 7.6], [-1, 1.3, -1.5], [1, 1.35, -1.5]),
  // S10 the switch — low, tense dolly-in on the giant red switch,
  // ending wide enough to keep the hovering arm in frame right
  10: move([2.0, 1.1, 6.2], [1.0, 1.0, 3.9], [0, 1.1, 0], [0.1, 1.15, 0]),
  // S11 the question — slow pan along the calm row of robots
  11: (_raw, p) => {
    const x = lerp(-1.9, 1.9, p);
    return { pos: [x, 1.55, 5.3], target: [x * 0.6, 1.15, 0] };
  },
  // S12 closing — gentle push-in on the doorstep at dawn
  12: move([0.7, 1.55, 6.4], [0.3, 1.4, 4.5], [0, 1.2, -0.2], [0, 1.2, -0.2]),
};

export const camAt = (f: number): { pos: V3; target: V3 } => {
  const s = shotAt(f);
  const raw = shotProgress(f);
  return CAMS[s.id](raw, smooth(raw), f);
};

// ---------------- colour grades (Colour Standard v2) ----------------
// One palette per shot, applied hard at the cut like DcAc's dusk grade
// but across the whole rig: background, fog, hemisphere and key/rim
// lights all follow the shot's world. Warm key + coloured rim per shot.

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

const WARM_FACTORY: Grade = {
  bg: 0x2a2019, fogNear: 13, fogFar: 34,
  hemiSky: 0xffe0b8, hemiGround: 0x4a3423, hemi: 0.55,
  keyColor: 0xfff1dd, key: 1.75, rimColor: 0xff8c3a, rim: 0.6,
};

export const GRADES: Record<number, Grade> = {
  1: WARM_FACTORY,
  2: { ...WARM_FACTORY, bg: 0x241b12, fogNear: 15, fogFar: 42 },
  // bright clean lab — near-white world, teal rim
  3: {
    bg: 0xcfe0dd, fogNear: 16, fogFar: 40,
    hemiSky: 0xffffff, hemiGround: 0x9db8b2, hemi: 0.95,
    keyColor: 0xffffff, key: 1.55, rimColor: 0x2ec4b6, rim: 0.5,
  },
  // handover — warm charcoal with a violet rim for the next-gen robot
  4: {
    bg: 0x251a22, fogNear: 12, fogFar: 32,
    hemiSky: 0xffd9c2, hemiGround: 0x3d2a38, hemi: 0.5,
    keyColor: 0xffe8d6, key: 1.7, rimColor: 0xb46bff, rim: 0.75,
  },
  // generations stage — deep violet-charcoal, magenta rim
  5: {
    bg: 0x1f1a28, fogNear: 14, fogFar: 38,
    hemiSky: 0xd9c8ff, hemiGround: 0x322a44, hemi: 0.5,
    keyColor: 0xfff2e2, key: 1.65, rimColor: 0xff4fd8, rim: 0.6,
  },
  // neural macro — deepest violet, magenta key-side rim
  6: {
    bg: 0x160f1e, fogNear: 10, fogFar: 30,
    hemiSky: 0xc9a8ff, hemiGround: 0x241631, hemi: 0.42,
    keyColor: 0xf3e6ff, key: 1.5, rimColor: 0xff3df0, rim: 0.8,
  },
  // mirror room — warm violet-grey, soft cyan rim
  7: {
    bg: 0x2b2135, fogNear: 12, fogFar: 32,
    hemiSky: 0xe8d8ff, hemiGround: 0x3a2f45, hemi: 0.52,
    keyColor: 0xfff0dd, key: 1.6, rimColor: 0x59d7ff, rim: 0.55,
  },
  // 2015 test — calm bright slate-teal lab
  8: {
    bg: 0x33484c, fogNear: 13, fogFar: 34,
    hemiSky: 0xd8f2ee, hemiGround: 0x40565a, hemi: 0.7,
    keyColor: 0xffffff, key: 1.6, rimColor: 0x7fe0d4, rim: 0.5,
  },
  // dawn city — warm plum sky, golden key, pink rim
  9: {
    bg: 0x3d2b33, fogNear: 16, fogFar: 48,
    hemiSky: 0xffd9b0, hemiGround: 0x54383e, hemi: 0.6,
    keyColor: 0xffc98a, key: 1.7, rimColor: 0xff7ab0, rim: 0.55,
  },
  // the switch — dark warm red-charcoal, red rim
  10: {
    bg: 0x201416, fogNear: 11, fogFar: 30,
    hemiSky: 0xffc9b8, hemiGround: 0x38262a, hemi: 0.45,
    keyColor: 0xffe2d0, key: 1.6, rimColor: 0xff3b30, rim: 0.7,
  },
  // the question — calm neutral slate, soft warm rim
  11: {
    bg: 0x272e38, fogNear: 13, fogFar: 34,
    hemiSky: 0xd8e4ee, hemiGround: 0x39434e, hemi: 0.6,
    keyColor: 0xfff4e0, key: 1.6, rimColor: 0xffb37a, rim: 0.45,
  },
  // doorstep at dawn — warm plum-brown, amber rim
  12: {
    bg: 0x33262b, fogNear: 12, fogFar: 32,
    hemiSky: 0xffdcb5, hemiGround: 0x453038, hemi: 0.58,
    keyColor: 0xffdfae, key: 1.65, rimColor: 0xff9a5c, rim: 0.55,
  },
};

export const gradeAt = (f: number): Grade => GRADES[shotAt(f).id];
