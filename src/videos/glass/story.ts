// "Bagaimana Jika Kaca Tidak Pernah Ditemukan?" — Sejarah × Sains,
// the FIRST production under METHOD v3 (deaji's order 2026-12-02):
// Gaya B detailed explainer built from the reusable library
// (library/glass.ts furnace/spectacles/microscope/telescope/bulb/
// fiber, sets.ts rooms + street corner, human.ts artisans and
// scientists), COLOUR STANDARD v2 (furnace amber → Venetian teal →
// lab greens → dusk blue with warm accents — never monotone), and
// the v3 visual rules: FRAME 1 IS THE COVER (S1 holds its designed
// composition ~0.8 s before the camera moves), NO LINEAR MOTION
// (every camera/object animation runs through the easing helpers
// below), and a mid-shot pattern interrupt in every shot. 12 shots
// = 12 narration lines, hard cuts on the measured line starts
// (30 fps, 720x1280, silent — narration muxed after the render).
export const FPS = 30;
export const TOTAL = 3669; // 122.3 s at 30 fps

// measured line starts (frames) — production-glass/audio/starts.json
export const LINE_FRAMES = [0, 231, 623, 882, 1242, 1569, 1886, 2188, 2431, 2631, 2968, 3324];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

// ---------------- Method v3 easing (NO linear motion) ----------------
/** cubic-bezier(0,0,0.2,1)-style deceleration — the default entrance
 * and camera easing: fast arrival, gentle settle. */
export const easeOutCubic = (x: number) => 1 - Math.pow(1 - clamp01(x), 3);
/** cubic-bezier(0.16,1,0.3,1)-style expo-out — long soft landing,
 * for slow push-ins and rises. */
export const easeOutExpo = (x: number) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * clamp01(x)));
/** Playful overshoot (~1.02–1.05 working range) — pop-in chips and
 * objects ONLY, never cameras. */
export const easeOutBack = (x: number) => {
  const c1 = 1.2, c3 = c1 + 1, u = clamp01(x);
  return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2);
};
/** Ease-in-out for slides and reveals. */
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

/** Shot-local progress 0..1 (raw, uneased). */
export const shotProgress = (f: number): number => {
  const s = shotAt(f);
  return clamp01((f - s.from) / Math.max(1, s.to - s.from));
};

// ---------------- actor staging (framing-gate source of truth) ----------------
// Every human actor's floor position + full height, per shot. world.ts
// stages exactly these; the preflight projection check reads them.
export type ActorDef = { pos: V3; h: number; label: string };
export const ACTORS: Record<number, ActorDef[]> = {
  2: [{ pos: [0.62, 0, 0.35], h: 1.72, label: "glass artisan" }],
  3: [{ pos: [-1.15, 0, -1.9], h: 1.75, label: "standing reader (figure)" }],
  4: [{ pos: [0, 0, -1.55], h: 1.72, label: "Venetian craftsman" }],
  5: [{ pos: [-0.3, 0, -1.25], h: 1.72, label: "scientist at microscope" }],
  6: [{ pos: [-0.5, 0, -0.5], h: 1.72, label: "observer at telescope" }],
  7: [{ pos: [-0.5, 0, -1.2], h: 1.72, label: "chemist" }],
  9: [{ pos: [0.25, 0.04, 1.15], h: 1.7, label: "figure with dark phone" }],
  10: [{ pos: [0.1, 0, -1.3], h: 1.72, label: "fiber researcher" }],
};

/** S10: the hero light pulse's position along the strand (0..1),
 * shared by world.ts (the pulse sprite) and the camera target. */
export const fiberU = (f: number): number => clamp01((shotProgress(f) - 0.1) / 0.75);

// ---------------- camera language ----------------
// Every shot MOVES (after S1's deliberate 0.8 s cover hold), and
// every move is eased. Portrait framing is narrow (half-width ≈
// 0.194 × distance at fov 38), so stages hug the axis.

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
 * `follow` strength so the subject stays centred. */
const lateral = (y: number, z: number, x0: number, x1: number, ty: number, tz: number, follow = 0.88): CamFn =>
  (_raw, p) => {
    const x = lerp(x0, x1, p);
    return { pos: [x, y, z], target: [x * follow, ty, tz] };
  };

const CAMS: Record<number, CamFn> = {
  // S1 COVER — hold the designed frame ~0.8 s (24 frames), THEN a
  // slow expo push-in toward the forming pane
  1: (_raw, _p, f) => {
    const s = shotAt(f);
    const q = easeOutExpo((f - s.from - 24) / Math.max(1, s.to - s.from - 24));
    return { pos: lerpV([0, 1.62, 5.1], [0, 1.52, 4.35], q), target: [0, 1.45, -1.2] };
  },
  // S2 the furnace — an easeOut arc around furnace + artisan
  2: (raw, _p, f) => orbit([0.1, 0.9, -0.3], 4.9, 4.3, 1.8, 2.05, -0.34, 0.45)(raw, easeOutCubic(raw), f),
  // S3 the dark room — a track anchored on the reader: the axis
  // stays near her while the window wall parallaxes behind
  3: (_raw, _p, f) => {
    const x = lerp(-2.4, 0.6, easeInOut(shotProgress(f)));
    const rx = ACTORS[3][0].pos[0];
    return { pos: [x, 1.7, 2.7], target: [rx + (x - rx) * 0.35, 1.3, -2.2] };
  },
  // S4 spectacles — dolly-in from the workshop toward the bench,
  // ending wide enough to hold craftsman AND macro spectacles
  4: (raw, _p, f) => move([1.0, 1.85, 3.7], [0.38, 1.42, 2.0], [0.05, 0.95, -0.9], [0.02, 1.02, -1.15])(raw, easeOutCubic(raw), f),
  // S5 the microscope dive — push from the lab wide toward the
  // lens; the scientist stands behind the scope, in frame all dive
  5: (raw, _p, f) => move([0.75, 1.95, 2.9], [0.24, 1.85, 1.3], [0.1, 1.05, -0.55], [0.13, 1.24, -0.45])(raw, easeOutCubic(raw), f),
  // S6 the observatory — crane rise, target tilting up to the sky
  // but never so far that the observer drops out of the frame
  6: (raw, _p, f) => move([1.7, 1.15, 4.5], [1.25, 2.85, 5.4], [0.1, 1.05, -0.6], [0.15, 1.8, -2.4])(raw, easeInOut(raw), f),
  // S7 the chemistry bench — a track that keeps the chemist as its
  // subject (the axis stays near her; the glassware parallaxes by)
  7: (_raw, _p, f) => {
    const x = lerp(-1.7, 1.7, easeInOut(shotProgress(f)));
    const hx = ACTORS[7][0].pos[0];
    return { pos: [x, 1.65, 2.75], target: [hx + (x - hx) * 0.25, 0.98, -0.6] };
  },
  // S8 the bulb — slow macro orbit, easing in closer
  8: (raw, _p, f) => orbit([0, 1.3, 0], 2.6, 2.15, 1.55, 1.35, -0.42, 0.42)(raw, easeOutCubic(raw), f),
  // S9 the dark phone — a very slow expo push-in (the moody beat)
  9: (raw, _p, f) => move([0.75, 1.8, 5.6], [0.42, 1.58, 3.95], [0.25, 1.1, 1.35], [0.25, 1.08, 1.4])(raw, easeOutExpo(raw), f),
  // S10 the fiber — a track that follows the racing pulse while
  // the researcher watches from behind the bench, near the axis
  10: (_raw, _p, f) => {
    const u = fiberU(f);
    return { pos: [lerp(-1.1, 1.1, easeInOut(shotProgress(f))), 1.42, 2.3], target: [lerp(-1.15, 1.15, u) * 0.55, 0.95, -0.6] };
  },
  // S11 the cable — pull-back + rise: from a close pass on the cable
  // to the wide reveal of the glowing bundle
  11: (raw, _p, f) => move([0.4, 1.15, 2.6], [0, 4.6, 9.2], [0, 0.4, -3.2], [0, 0.6, -3.4])(raw, easeInOut(raw), f),
  // S12 the bookend — gentle crane up with a slight arc, closing warm
  12: (raw, _p, f) => orbit([0, 1.3, -1.4], 5.2, 4.6, 1.5, 2.6, -0.3, 0.3)(raw, easeInOut(raw), f),
};

export const camAt = (f: number): { pos: V3; target: V3 } => {
  const s = shotAt(f);
  const raw = shotProgress(f);
  return CAMS[s.id](raw, smooth(raw), f);
};

// ---------------- colour grades (Colour Standard v2) ----------------
// One palette per shot, applied hard at the cut: furnace amber,
// medieval ember, Venetian teal, lab greens, dusk blue warmed by
// lamplight, ocean teal — the world stays colourful throughout.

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
  // S1 the glass world — deep teal night, fire-amber key, cyan rim
  1: {
    bg: 0x101c26, fogNear: 9, fogFar: 26,
    hemiSky: 0x9fc4d4, hemiGround: 0x2c2018, hemi: 0.35,
    keyColor: 0xffb060, key: 1.6, rimColor: 0x6ae8ff, rim: 0.7,
  },
  // S2 the furnace — full amber
  2: {
    bg: 0x2a180e, fogNear: 10, fogFar: 28,
    hemiSky: 0xffd9a0, hemiGround: 0x54381e, hemi: 0.5,
    keyColor: 0xffc37a, key: 1.7, rimColor: 0xe88a3a, rim: 0.6,
  },
  // S3 the medieval room — ember grey, weak light
  3: {
    bg: 0x3e382e, fogNear: 9, fogFar: 24,
    hemiSky: 0xd8cdb2, hemiGround: 0x4a4034, hemi: 0.38,
    keyColor: 0xffe2b0, key: 1.1, rimColor: 0x8a97a8, rim: 0.3,
  },
  // S4 Venice — teal walls, gold key
  4: {
    bg: 0x1d3436, fogNear: 10, fogFar: 28,
    hemiSky: 0xbfe4dc, hemiGround: 0x3d3222, hemi: 0.5,
    keyColor: 0xffd9a0, key: 1.7, rimColor: 0x37b8a8, rim: 0.55,
  },
  // S5 the microscope — lab green
  5: {
    bg: 0x14231a, fogNear: 9, fogFar: 24,
    hemiSky: 0xcfe8d2, hemiGround: 0x2c3626, hemi: 0.45,
    keyColor: 0xeaffea, key: 1.5, rimColor: 0x39d98a, rim: 0.6,
  },
  // S6 the observatory — dusk blue, warm horizon key, violet rim
  6: {
    bg: 0x1b2547, fogNear: 18, fogFar: 70,
    hemiSky: 0x8fa8d8, hemiGround: 0x2e2a33, hemi: 0.4,
    keyColor: 0xff9a5a, key: 0.9, rimColor: 0x7a6ae8, rim: 0.5,
  },
  // S7 chemistry — bright green lab
  7: {
    bg: 0x2e4a3e, fogNear: 10, fogFar: 28,
    hemiSky: 0xd8f0dc, hemiGround: 0x3a4a3a, hemi: 0.55,
    keyColor: 0xfff2d8, key: 1.8, rimColor: 0x37c978, rim: 0.4,
  },
  // S8 the bulb — near-black warm void
  8: {
    bg: 0x17100b, fogNear: 8, fogFar: 22,
    hemiSky: 0xd8c9b8, hemiGround: 0x1c1512, hemi: 0.25,
    keyColor: 0xffd9a0, key: 0.9, rimColor: 0xff8a3a, rim: 0.5,
  },
  // S9 the dark street — cold night, teal rim
  9: {
    bg: 0x0e141f, fogNear: 12, fogFar: 34,
    hemiSky: 0x5a74a0, hemiGround: 0x1e2226, hemi: 0.3,
    keyColor: 0x8fa8c8, key: 0.6, rimColor: 0x37b8a8, rim: 0.5,
  },
  // S10 the fiber lab — steel blue, cyan rim
  10: {
    bg: 0x161d26, fogNear: 10, fogFar: 26,
    hemiSky: 0xb8d4e8, hemiGround: 0x232a30, hemi: 0.45,
    keyColor: 0xe8f2ff, key: 1.5, rimColor: 0x59d7ff, rim: 0.7,
  },
  // S11 the ocean floor — deep teal, brightest accents
  11: {
    bg: 0x052530, fogNear: 10, fogFar: 38,
    hemiSky: 0x3a7a94, hemiGround: 0x0a1a20, hemi: 0.5,
    keyColor: 0x9fd4e8, key: 1.2, rimColor: 0x59d7ff, rim: 0.6,
  },
  // S12 the return — warm closing dark, peach key, pink rim
  12: {
    bg: 0x241a12, fogNear: 10, fogFar: 28,
    hemiSky: 0xffe0bc, hemiGround: 0x3a2c1e, hemi: 0.5,
    keyColor: 0xffc98a, key: 1.9, rimColor: 0xf2a0b5, rim: 0.5,
  },
};

export const gradeAt = (f: number): Grade => GRADES[shotAt(f).id];
