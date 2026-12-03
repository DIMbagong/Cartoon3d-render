// "Bagaimana Jika Foto Tidak Pernah Ditemukan?" — Sejarah,
// a METHOD v4 production with the locked signature voice
// "Narator Dalam" (V2) and the SETAU KITA directing formula:
// one hero set per beat, HARD CUTS between camera angles every
// 2–4 s with a slow push-in inside each angle, and a heavy
// graphics layer (hook title card, game stat card, giant number
// punches, numbered fact labels — all in Foto.tsx). Built from
// the reusable library (library/foto.ts — camera obscura,
// pewter plate, window view, portrait + easel, film strip,
// projector, X-ray plate, dead screen, photo wall; glass.ts
// telescope + phone; human.ts actors; figures.ts crowds),
// COLOUR STANDARD v2 (warm real timeline; shots 5–10, the
// hypothetical branch, grade cooler and greyer; S11–S12 warm
// again). 12 shots = 12 narration lines, hard cuts on the
// measured line starts (30 fps, 720x1280, silent).
export const FPS = 30;
export const TOTAL = 2672; // 89.08 s at 30 fps (locked)

// measured line starts (frames) — production-foto/audio/starts.json
export const LINE_FRAMES = [0, 218, 421, 580, 788, 988, 1169, 1380, 1564, 1735, 1955, 2219];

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
// Every human.ts actor's floor position + head height, per shot,
// in WORLD coordinates. world.ts stages exactly these; the
// preflight projection check reads them. `h` is the height of
// the HEAD point above the actor's base position (the king's
// base is the dais top — he stands on it, stiff as a statue).
// S2 note: the shot carries TWO angles (cut at f320) — both
// actors are gated on angle A (wide); on angle B (the close
// push on the hero phone) only the hero is in frame by design,
// and only he is gated there.
export type ActorDef = { pos: V3; h: number; label: string };
export const ACTORS: Record<number, ActorDef[]> = {
  1: [{ pos: [-0.56, 0, 0.95], h: 1.75, label: "Niépce (cover)" }],
  2: [
    { pos: [0.5, 0, 1.15], h: 1.75, label: "hero phone holder" },
    { pos: [-0.85, 0, 0.8], h: 1.72, label: "neighbour with phone" },
  ],
  3: [{ pos: [-0.56, 0, 0.95], h: 1.75, label: "Niépce (plate)" }],
  4: [{ pos: [-0.56, 0, 0.95], h: 1.75, label: "Niépce (exposure)" }],
  5: [{ pos: [-0.56, 0, 0.95], h: 1.75, label: "Niépce (failure)" }],
  6: [
    { pos: [-1.02, 0, 0.35], h: 1.75, label: "painter" },
    { pos: [0.35, 0.32, -1.55], h: 1.72, label: "king (standing stiff on the dais)" },
  ],
  7: [
    { pos: [-0.72, 0, 0.95], h: 1.75, label: "arguer L" },
    { pos: [0.78, 0, 1.0], h: 1.72, label: "arguer R" },
    { pos: [0.05, 0, -0.15], h: 1.73, label: "painting holder" },
  ],
  9: [{ pos: [0.2, 0, 1.35], h: 1.74, label: "viewer at the dead TV" }],
  10: [{ pos: [-1.15, 0, 0.35], h: 1.74, label: "star sketcher" }],
  11: [
    { pos: [0.5, 0, 1.15], h: 1.75, label: "hero phone holder" },
    { pos: [-0.85, 0, 0.8], h: 1.72, label: "neighbour with phone" },
  ],
  12: [{ pos: [-0.85, 0, -1.2], h: 1.75, label: "Niépce (closing)" }],
};

// S2's mid-shot angle change (absolute frame): wide → hero close
export const S2_CUT = 320;

// ---------------- camera language ----------------
// Setau Kita grammar: every shot is an eased push-in / drift /
// arc; S2 adds a second angle mid-shot (hard cut at S2_CUT).
// Portrait framing is narrow (half-width ≈ 0.194 × distance at
// fov 38), so stages hug the axis.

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
  // S1 COVER — hold the designed frame ~0.8 s (24 frames), then
  // a slow expo push toward the window and its rooftops
  1: (_raw, _p, f) => {
    const s = shotAt(f);
    const q = easeOutExpo((f - s.from - 24) / Math.max(1, s.to - s.from - 24));
    return { pos: lerpV([0.15, 1.72, 6.6], [0.05, 1.6, 5.5], q), target: lerpV([0.05, 1.3, -1.4], [0.05, 1.25, -1.2], q) };
  },
  // S2 TODAY — angle A wide street (f218–319), hard cut at f320
  // to angle B: a close push on the hero phone
  2: (_raw, _p, f) => {
    if (f < S2_CUT) {
      const q = easeOutCubic(clamp01((f - 218) / (S2_CUT - 218)));
      return { pos: lerpV([-0.4, 1.85, 7.4], [0.1, 1.75, 6.9], q), target: lerpV([0.1, 1.15, 0.9], [0.1, 1.15, 0.9], q) };
    }
    const q = easeOutCubic(clamp01((f - S2_CUT) / (421 - S2_CUT)));
    return { pos: lerpV([1.6, 1.7, 5.0], [1.4, 1.6, 4.6], q), target: lerpV([0.5, 1.15, 1.1], [0.5, 1.15, 1.1], q) };
  },
  // S3 1826 — a push onto the plate, hero on the desk
  3: (raw, _p, f) => move([0.55, 1.55, 4.7], [0.4, 1.45, 4.0], [-0.25, 0.95, 0.5], [-0.25, 0.92, 0.5])(raw, easeOutCubic(raw), f),
  // S4 THE EXPOSURE — the slowest push of the video, all shot
  4: (raw, _p, f) => move([0.75, 1.7, 5.8], [0.4, 1.55, 4.6], [-0.3, 1.0, 0.45], [-0.32, 0.98, 0.45])(raw, easeOutCubic(raw), f),
  // S5 THE FAILURE — a push that slows as the image dies
  5: (raw, _p, f) => move([0.5, 1.55, 5.0], [0.35, 1.45, 4.3], [-0.25, 0.95, 0.5], [-0.25, 0.93, 0.5])(raw, easeOutExpo(raw), f),
  // S6 THE THRONE — a courtly arc over painter and king
  6: (raw, _p, f) => orbit([-0.45, 1.0, -0.7], 6.4, 6.0, 1.75, 1.6, -0.22, 0.22)(raw, easeOutCubic(raw), f),
  // S7 THE SQUARE — a slow track across the argument
  7: (raw, _p, f) => move([-1.6, 1.8, 5.9], [1.2, 1.7, 5.3], [0, 1.05, 0.5], [0, 1.05, 0.5])(raw, easeInOut(raw), f),
  // S8 THE CINEMA — a push down the aisle toward the blank screen
  8: (raw, _p, f) => move([0, 2.35, 6.1], [0, 2.2, 5.1], [0, 1.25, -3.5], [0, 1.25, -3.5])(raw, easeOutCubic(raw), f),
  // S9 THE DEAD TV — a short push in the dull room
  9: (raw, _p, f) => move([0.4, 1.6, 5.7], [0.3, 1.55, 5.1], [0.1, 0.9, -1.2], [0.1, 0.9, -1.2])(raw, easeOutCubic(raw), f),
  // S10 THE BLIND LAB — a push past the telescope to the sketcher
  10: (raw, _p, f) => move([0.4, 1.85, 7.6], [0.15, 1.7, 6.6], [-0.2, 1.05, -0.6], [-0.2, 1.03, -0.6])(raw, easeOutCubic(raw), f),
  // S11 TODAY AGAIN — a bright crane in toward the rising phone
  11: (raw, _p, f) => move([-2.0, 1.75, 6.8], [0.7, 1.9, 5.7], [0.05, 1.25, 1.0], [-0.05, 1.3, 1.0])(raw, easeInOut(raw), f),
  // S12 THE CLOSING — a gentle arc over the glowing plate
  12: (raw, _p, f) => orbit([0, 1.5, -2.2], 8.6, 7.9, 1.5, 2.2, -0.24, 0.24)(raw, easeInOut(raw), f),
};

export const camAt = (f: number): { pos: V3; target: V3 } => {
  const s = shotAt(f);
  const raw = shotProgress(f);
  return CAMS[s.id](raw, smooth(raw), f);
};

// ---------------- colour grades (Colour Standard v2) ----------------
// The real timeline runs warm (study dawn, bright modern street,
// 1826 gold); S5 cools as the plate fails and shots 6–10 (the
// hypothetical branch) sit greyer and dimmer; S11–S12 return
// to warmth for the payoff and the bookend.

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
  // S1 the cover — warm study dawn, gold window light
  1: {
    bg: 0x7a5c3e, fogNear: 15, fogFar: 60,
    hemiSky: 0xf0dcb2, hemiGround: 0x5d4630, hemi: 0.52,
    keyColor: 0xffd9a0, key: 1.8, rimColor: 0xe8a878, rim: 0.4,
  },
  // S2 today — bright modern daylight, blue sky
  2: {
    bg: 0x87a8c4, fogNear: 16, fogFar: 65,
    hemiSky: 0xd8ecf4, hemiGround: 0x5a5040, hemi: 0.55,
    keyColor: 0xffe2b0, key: 1.85, rimColor: 0x8ab8e8, rim: 0.4,
  },
  // S3 1826 — deeper study gold
  3: {
    bg: 0x84643f, fogNear: 15, fogFar: 60,
    hemiSky: 0xf2e0b8, hemiGround: 0x5d4630, hemi: 0.52,
    keyColor: 0xffe0a8, key: 1.85, rimColor: 0xffb060, rim: 0.45,
  },
  // S4 the exposure — the richest amber of the video
  4: {
    bg: 0x8a683f, fogNear: 15, fogFar: 60,
    hemiSky: 0xf2e0b8, hemiGround: 0x5d4630, hemi: 0.52,
    keyColor: 0xffe0a8, key: 1.95, rimColor: 0xffb060, rim: 0.5,
  },
  // S5 the failure — the warmth drains out
  5: {
    bg: 0x6e6258, fogNear: 14, fogFar: 55,
    hemiSky: 0xcfc4b2, hemiGround: 0x4a423a, hemi: 0.46,
    keyColor: 0xe8d8bc, key: 1.35, rimColor: 0x9aa4ac, rim: 0.32,
  },
  // S6 the throne — muted court grey-gold (hypothetical)
  6: {
    bg: 0x6a6058, fogNear: 14, fogFar: 55,
    hemiSky: 0xd8ccb8, hemiGround: 0x453c34, hemi: 0.46,
    keyColor: 0xe6d2ac, key: 1.3, rimColor: 0xa89880, rim: 0.3,
  },
  // S7 the square — flat hypothetical grey
  7: {
    bg: 0x5f6a72, fogNear: 14, fogFar: 55,
    hemiSky: 0xb4bec6, hemiGround: 0x3e4442, hemi: 0.42,
    keyColor: 0xd6dde2, key: 1.1, rimColor: 0x8a9aa8, rim: 0.3,
  },
  // S8 the cinema — near-dark, one cold wash
  8: {
    bg: 0x14161c, fogNear: 8, fogFar: 30,
    hemiSky: 0x8a94a4, hemiGround: 0x1c1e24, hemi: 0.3,
    keyColor: 0xcfd8e2, key: 0.7, rimColor: 0x5e7488, rim: 0.35,
  },
  // S9 the dead TV — dull domestic grey
  9: {
    bg: 0x4c4a48, fogNear: 13, fogFar: 50,
    hemiSky: 0xb8b2a8, hemiGround: 0x33302c, hemi: 0.4,
    keyColor: 0xd8d2c4, key: 1.0, rimColor: 0x8a8d90, rim: 0.28,
  },
  // S10 the blind lab — dark blue-grey, starlight rim
  10: {
    bg: 0x232a33, fogNear: 10, fogFar: 40,
    hemiSky: 0x8fa2b4, hemiGround: 0x22262c, hemi: 0.34,
    keyColor: 0xc4d4e2, key: 0.9, rimColor: 0x6e94ac, rim: 0.35,
  },
  // S11 today again — bright teal + gold payoff
  11: {
    bg: 0x1f4a56, fogNear: 16, fogFar: 65,
    hemiSky: 0xa8dce8, hemiGround: 0x2e3a30, hemi: 0.5,
    keyColor: 0xffc06a, key: 1.6, rimColor: 0x7fe0d4, rim: 0.65,
  },
  // S12 the closing — warm dusk over the study
  12: {
    bg: 0x3a2c30, fogNear: 15, fogFar: 60,
    hemiSky: 0xe0c8b0, hemiGround: 0x3a2c20, hemi: 0.46,
    keyColor: 0xffc98a, key: 1.85, rimColor: 0xf2a0b5, rim: 0.5,
  },
};

export const gradeAt = (f: number): Grade => GRADES[shotAt(f).id];
