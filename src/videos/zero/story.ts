// "Bagaimana Jika Angka Nol Tidak Pernah Ditemukan?" — Sejarah,
// a METHOD v3 production with the locked signature voice
// "Narator Dalam" (V2). Gaya B detailed explainer built from the
// reusable library (library/zero.ts — the abacus, tally bundle,
// Roman tablet, dust board + bindu, the Zero Ring hero, palm-leaf
// manuscripts, coordinate axes, the binary wall; machines.ts
// scales, glass.ts phone, human.ts actors, figures.ts crowds),
// COLOUR STANDARD v2 (warm sandstone/terracotta for the
// India→Baghdad→Italy arc, bright teal+gold for today — and shots
// 8–10, the hypothetical branch, drop to a cooler desaturated
// slate), and the v3 rules: FRAME 1 IS THE COVER, NO LINEAR
// MOTION, a mid-shot pattern interrupt in every shot. 12 shots =
// 12 narration lines, hard cuts on the measured line starts
// (30 fps, 720x1280, silent).
export const FPS = 30;
export const TOTAL = 3431; // 114.36 s at 30 fps (locked)

// measured line starts (frames) — production-zero/audio/starts.json
export const LINE_FRAMES = [0, 377, 674, 945, 1283, 1526, 1829, 2126, 2323, 2596, 2889, 3153];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

// ---------------- Method v3 easing (NO linear motion) ----------------
export const easeOutCubic = (x: number) => 1 - Math.pow(1 - clamp01(x), 3);
export const easeOutExpo = (x: number) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * clamp01(x)));
export const easeOutBack = (x: number) => {
  const c1 = 1.2, c3 = c1 + 1, u = clamp01(x);
  return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2);
};
export const easeInOut = (x: number) => { const u = clamp01(x); return u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2; };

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

export const shotProgress = (f: number): number => {
  const s = shotAt(f);
  return clamp01((f - s.from) / Math.max(1, s.to - s.from));
};

// ---------------- actor staging (framing-gate source of truth) ----------------
// Every human.ts actor's floor position + full height, per shot, in
// WORLD coordinates. world.ts stages exactly these; the preflight
// projection check reads them.
export type ActorDef = { pos: V3; h: number; label: string };
export const ACTORS: Record<number, ActorDef[]> = {
  2: [{ pos: [0.5, 0, 1.05], h: 1.75, label: "Roman counter" }],
  3: [{ pos: [-0.58, 0, 1.1], h: 1.75, label: "Indian scholar (bindu)" }],
  4: [{ pos: [-0.58, 0, 1.1], h: 1.75, label: "Brahmagupta" }],
  5: [
    { pos: [-0.78, 0, 1.2], h: 1.75, label: "debtor" },
    { pos: [0.78, 0, 1.2], h: 1.72, label: "creditor" },
  ],
  6: [{ pos: [0.52, 0, 1.15], h: 1.72, label: "al-Khwarizmi" }],
  7: [{ pos: [0.58, 0, 1.2], h: 1.75, label: "Fibonacci merchant" }],
  8: [{ pos: [0.52, 0, 1.25], h: 1.75, label: "lone counter (hypothetical)" }],
};

// ---------------- camera language ----------------
// Every shot MOVES (after S1's deliberate ~0.8 s cover hold), and
// every move is eased. Portrait framing is narrow (half-width ≈
// 0.194 × distance at fov 38), so stages hug the axis.

type CamFn = (raw: number, p: number, f: number) => { pos: V3; target: V3 };

const orbit = (c: V3, r0: number, r1: number, h0: number, h1: number, az0: number, az1: number): CamFn =>
  (_raw, p) => {
    const az = lerp(az0, az1, p);
    const r = lerp(r0, r1, p);
    return { pos: [c[0] + r * Math.sin(az), lerp(h0, h1, p), c[2] + r * Math.cos(az)], target: c };
  };

const move = (pos0: V3, pos1: V3, tgt0: V3, tgt1: V3): CamFn =>
  (_raw, p) => ({ pos: lerpV(pos0, pos1, p), target: lerpV(tgt0, tgt1, p) });

const CAMS: Record<number, CamFn> = {
  // S1 COVER — hold the designed frame ~0.8 s (24 frames), THEN a
  // slow expo crane up the ring's face
  1: (_raw, _p, f) => {
    const s = shotAt(f);
    const q = easeOutExpo((f - s.from - 24) / Math.max(1, s.to - s.from - 24));
    return { pos: lerpV([0, 0.95, 9.8], [0, 1.8, 8.6], q), target: lerpV([0, 2.45, -3.5], [0, 2.7, -3.5], q) };
  },
  // S2 the Roman world — a close arc around the frustrated counter
  2: (raw, _p, f) => orbit([0.15, 1.0, 0.95], 4.4, 3.9, 1.6, 1.45, -0.3, 0.3)(raw, easeOutCubic(raw), f),
  // S3 India, the bindu — a low arc over the dust board
  3: (raw, _p, f) => orbit([-0.1, 0.95, 1.0], 4.3, 3.85, 1.55, 1.4, -0.3, 0.3)(raw, easeOutCubic(raw), f),
  // S4 628 — the SAME stage as S3, but now a slow dolly IN toward
  // the board as the dot becomes a ring
  4: (raw, _p, f) => move([0.7, 1.65, 5.3], [0.3, 1.45, 4.35], [-0.15, 0.9, 0.9], [-0.1, 0.88, 0.9])(raw, easeOutCubic(raw), f),
  // S5 debts & fortunes — an arc over the balance and its two men
  5: (raw, _p, f) => orbit([0, 1.05, 1.05], 5.7, 5.2, 1.7, 1.55, -0.3, 0.3)(raw, easeOutCubic(raw), f),
  // S6 Baghdad — an arc under the arches, scholar near
  6: (raw, _p, f) => orbit([0.15, 1.05, 1.05], 4.5, 4.05, 1.6, 1.5, -0.3, 0.3)(raw, easeOutCubic(raw), f),
  // S7 1202 the market — a lively dolly along the stall
  7: (raw, _p, f) => move([1.5, 1.9, 5.7], [-0.9, 1.7, 4.8], [0.2, 1.12, 1.0], [0.3, 1.15, 1.0])(raw, easeInOut(raw), f),
  // S8 HYPOTHETICAL — a slow cold push on the lone counter
  8: (raw, _p, f) => move([0.5, 1.6, 6.1], [0.35, 1.45, 4.9], [0.2, 1.0, 1.1], [0.25, 1.0, 1.1])(raw, easeOutExpo(raw), f),
  // S9 HYPOTHETICAL — a push over the grid toward the missing origin
  9: (raw, _p, f) => move([2.6, 2.6, 5.6], [1.7, 2.0, 4.2], [0.4, 0.3, -1.2], [0.3, 0.25, -1.0])(raw, easeInOut(raw), f),
  // S10 HYPOTHETICAL — a slow dolly through the dark room
  10: (raw, _p, f) => move([0.9, 1.7, 5.4], [0.3, 1.5, 4.3], [0, 1.1, -0.6], [0, 1.05, -0.6])(raw, easeOutCubic(raw), f),
  // S11 TODAY — a bright crane up past the phone to the floating zeros
  11: (raw, _p, f) => move([2.4, 1.2, 6.4], [-1.1, 2.9, 5.4], [0, 1.9, -2.5], [0, 2.4, -2.5])(raw, easeInOut(raw), f),
  // S12 the bookend — gentle crane up with a slight arc, closing warm
  12: (raw, _p, f) => orbit([0, 2.0, -3.2], 11.5, 10.6, 1.5, 2.6, -0.26, 0.26)(raw, easeInOut(raw), f),
};

export const camAt = (f: number): { pos: V3; target: V3 } => {
  const s = shotAt(f);
  const raw = shotProgress(f);
  return CAMS[s.id](raw, smooth(raw), f);
};

// ---------------- colour grades (Colour Standard v2) ----------------
// The counting arc: Roman dust, Indian sandstone gold, the 628
// glow, amber debts, Baghdad sandstone-teal, bright Italian
// market — then shots 8–10 (the hypothetical branch) drop cooler
// and greyer; S11 returns in bright teal+gold and S12 closes warm.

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
  // S1 the cover — deep indigo, gold ring light, rose rim
  1: {
    bg: 0x2c2742, fogNear: 15, fogFar: 55,
    hemiSky: 0xb8a8d8, hemiGround: 0x33291f, hemi: 0.42,
    keyColor: 0xffb060, key: 1.7, rimColor: 0xf2a0b5, rim: 0.55,
  },
  // S2 the Roman world — dusty warm stone
  2: {
    bg: 0x9a8f7c, fogNear: 15, fogFar: 60,
    hemiSky: 0xe8dcc2, hemiGround: 0x554a38, hemi: 0.52,
    keyColor: 0xffd9a0, key: 1.7, rimColor: 0xa8b8c4, rim: 0.35,
  },
  // S3 India — sandstone gold
  3: {
    bg: 0xa8895c, fogNear: 15, fogFar: 60,
    hemiSky: 0xf0dcb2, hemiGround: 0x5d4a30, hemi: 0.52,
    keyColor: 0xffd9a0, key: 1.8, rimColor: 0xe8a878, rim: 0.4,
  },
  // S4 628 — richer terracotta, the glow's amber
  4: {
    bg: 0x9c7443, fogNear: 15, fogFar: 60,
    hemiSky: 0xf2e0b8, hemiGround: 0x5d4630, hemi: 0.52,
    keyColor: 0xffe0a8, key: 1.9, rimColor: 0xffb060, rim: 0.5,
  },
  // S5 debts & fortunes — amber interior warmth
  5: {
    bg: 0x8a6a4a, fogNear: 14, fogFar: 55,
    hemiSky: 0xe8d4ae, hemiGround: 0x4a3a28, hemi: 0.5,
    keyColor: 0xffd9a0, key: 1.65, rimColor: 0xd8a878, rim: 0.38,
  },
  // S6 Baghdad — sandstone with teal shade
  6: {
    bg: 0x8fa396, fogNear: 15, fogFar: 60,
    hemiSky: 0xdce8da, hemiGround: 0x4a5040, hemi: 0.52,
    keyColor: 0xffe0b0, key: 1.75, rimColor: 0x7ac9b8, rim: 0.45,
  },
  // S7 1202 — bright Italian market noon
  7: {
    bg: 0x87a8c4, fogNear: 16, fogFar: 65,
    hemiSky: 0xd8ecf4, hemiGround: 0x5a5040, hemi: 0.55,
    keyColor: 0xffe2b0, key: 1.85, rimColor: 0x8ab8e8, rim: 0.4,
  },
  // S8 HYPOTHETICAL — cold grey-blue, flat light
  8: {
    bg: 0x5d6a76, fogNear: 13, fogFar: 50,
    hemiSky: 0xaebac2, hemiGround: 0x3c3f3c, hemi: 0.42,
    keyColor: 0xd8dee2, key: 1.15, rimColor: 0x8a9aa8, rim: 0.3,
  },
  // S9 HYPOTHETICAL — colder slate over the grid
  9: {
    bg: 0x55626e, fogNear: 14, fogFar: 55,
    hemiSky: 0xa4b2bc, hemiGround: 0x39413c, hemi: 0.4,
    keyColor: 0xd2dae0, key: 1.05, rimColor: 0x7e94a4, rim: 0.3,
  },
  // S10 HYPOTHETICAL — the dark room, dimmest of all
  10: {
    bg: 0x363d45, fogNear: 12, fogFar: 48,
    hemiSky: 0x8a98a4, hemiGround: 0x2c3034, hemi: 0.34,
    keyColor: 0xc8d2da, key: 0.95, rimColor: 0x6e8494, rim: 0.3,
  },
  // S11 TODAY — bright teal + gold payoff
  11: {
    bg: 0x1f4a56, fogNear: 16, fogFar: 65,
    hemiSky: 0xa8dce8, hemiGround: 0x2e3a30, hemi: 0.5,
    keyColor: 0xffc06a, key: 1.6, rimColor: 0x7fe0d4, rim: 0.65,
  },
  // S12 the bookend — warm closing dawn
  12: {
    bg: 0x2e2a44, fogNear: 16, fogFar: 60,
    hemiSky: 0xd8c2e0, hemiGround: 0x3a2f24, hemi: 0.45,
    keyColor: 0xffc98a, key: 1.8, rimColor: 0xf2a0b5, rim: 0.55,
  },
};

export const gradeAt = (f: number): Grade => GRADES[shotAt(f).id];
