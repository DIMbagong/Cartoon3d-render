// "Bagaimana Jika Menara Eiffel Jadi Dibongkar?" — Sejarah,
// the SECOND production under METHOD v3 and the FIRST with the
// locked signature voice "Narator Dalam" (V2). Gaya B detailed
// explainer built from the reusable library (library/eiffel.ts —
// the lattice tower, Panthéon dome, spark transmitter, antenna
// wires, crane, iron piles, fair pavilion, rooftop blocks; sets +
// human.ts + figures.ts crowds around it), COLOUR STANDARD v2
// (Paris palette: warm stone beige, slate blue-grey, bronze iron,
// gold dusk — and shots 8–10, the hypothetical branch, drop to a
// cooler desaturated grade as the visual cue), and the v3 rules:
// FRAME 1 IS THE COVER, NO LINEAR MOTION, a mid-shot pattern
// interrupt in every shot. 12 shots = 12 narration lines, hard
// cuts on the measured line starts (30 fps, 720x1280, silent).
export const FPS = 30;
export const TOTAL = 4152; // 138.39 s at 30 fps (trimmed mix, locked)

// measured line starts (frames) — production-eiffel/audio/starts.json
// (trimmed revision, regenerated + locked 2026-12-02)
export const LINE_FRAMES = [0, 355, 768, 1081, 1471, 1862, 2258, 2573, 2913, 3172, 3432, 3837];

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
  3: [
    { pos: [-0.62, 0, 0.95], h: 1.75, label: "artist with placard" },
    { pos: [0.58, 0, 1.1], h: 1.72, label: "artist orator" },
  ],
  // S4's stage is the summit lab deck: tower at (0,0,-1), H = 11,
  // summitY = 9.735, deck floor ≈ 9.79
  4: [{ pos: [0.32, 9.79, -0.72], h: 1.75, label: "Eiffel at summit lab" }],
  6: [{ pos: [0.7, 0, 1.8], h: 1.75, label: "officer Ferrié" }],
  7: [{ pos: [0.65, 0, 0.95], h: 1.72, label: "clerk at the stamp desk" }],
  // S11 stages figures.ts crowds only — a crane-up to the tower
  // cannot keep a ground-level human's head AND feet in a portrait
  // frame (proven by the gate), so no human.ts actor is staged.
};

/** S5: the radio pulse's position along its arc (0..1), shared by
 * world.ts (the PulseTrain speed is tuned to it) and nothing else —
 * kept here so the arc timing lives with the story. */
export const radioU = (f: number): number => clamp01((shotProgress(f) - 0.18) / 0.7);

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
  // slow expo crane-up along the tower's face
  1: (_raw, _p, f) => {
    const s = shotAt(f);
    const q = easeOutExpo((f - s.from - 24) / Math.max(1, s.to - s.from - 24));
    return { pos: lerpV([0, 1.0, 10.6], [0, 2.4, 8.8], q), target: lerpV([0, 5.3, -3], [0, 5.9, -3], q) };
  },
  // S2 1889 — a high crane arc over the fair, tower centre-back
  2: (raw, _p, f) => move([3.6, 2.4, 7.6], [-1.6, 3.6, 6.2], [0, 3.2, -6], [0, 3.8, -6])(raw, easeInOut(raw), f),
  // S3 the protest — a close arc around the two artists, the tower
  // looming behind them
  3: (raw, _p, f) => orbit([0, 1.02, 1.02], 4.5, 4.05, 1.6, 1.45, -0.3, 0.3)(raw, easeOutCubic(raw), f),
  // S4 the summit lab — a tight orbit ON the deck, 9.7 m up: the
  // camera stays within ~2.6 m of Eiffel so he never leaves frame
  4: (raw, _p, f) => orbit([0.1, 10.62, -0.85], 4.3, 3.9, 10.68, 10.62, -0.42, 0.42)(raw, easeOutCubic(raw), f),
  // S5 1898 — dolly OUT: from the sparking transmitter close-up to
  // the wide city arc, tower → Panthéon
  5: (raw, _p, f) => move([0.85, 1.62, 3.4], [0.2, 3.9, 9.5], [0.05, 1.5, 1.2], [0.6, 5.6, -14])(raw, easeInOut(raw), f),
  // S6 1903 — low arc on the lawn, officer in the near ground, the
  // wires crossing overhead
  6: (raw, _p, f) => orbit([0.3, 1.35, 0.9], 6.2, 5.8, 1.45, 1.6, -0.3, 0.34)(raw, easeOutCubic(raw), f),
  // S7 1910 — a slow dolly toward the stamp desk, tower saved in
  // the background, the pavilion coming down beside it
  7: (raw, _p, f) => move([0.5, 1.7, 5.9], [0.42, 1.5, 4.5], [0.3, 1.0, 0.9], [0.35, 0.95, 0.9])(raw, easeOutCubic(raw), f),
  // S8 the demolition that never was — a long cold arc across the
  // scaffolded, decapitated tower and its scrap
  8: (raw, _p, f) => orbit([0, 2.6, -2.2], 8.6, 7.6, 1.7, 2.5, -0.3, 0.3)(raw, easeInOut(raw), f),
  // S9 the empty field — a slow expo push toward the little mast
  9: (raw, _p, f) => move([0.6, 1.5, 7.6], [0.3, 1.3, 5.0], [0, 1.9, -3], [0, 1.8, -3])(raw, easeOutExpo(raw), f),
  // S10 Paris without its face — a slow push over the rooftops,
  // into the gap where the tower should be
  10: (raw, _p, f) => move([0.4, 3.0, 4.6], [0.1, 2.6, 2.0], [0, 2.0, -7], [0, 2.2, -7])(raw, easeInOut(raw), f),
  // S11 today — crane up through the crowd toward the sparkling
  // tower at dusk
  11: (raw, _p, f) => move([2.9, 1.25, 6.9], [-1.3, 3.3, 5.7], [0, 4.0, -4], [0, 4.4, -4])(raw, easeInOut(raw), f),
  // S12 the bookend — gentle crane up with a slight arc, closing warm
  12: (raw, _p, f) => orbit([0, 4.6, -3.5], 6.4, 5.6, 1.6, 2.8, -0.28, 0.28)(raw, easeInOut(raw), f),
};

export const camAt = (f: number): { pos: V3; target: V3 } => {
  const s = shotAt(f);
  const raw = shotProgress(f);
  return CAMS[s.id](raw, smooth(raw), f);
};

// ---------------- colour grades (Colour Standard v2) ----------------
// Paris palette per shot: dawn gold, fair-morning warmth, stone
// beige, summit gold, radio dusk-blue, lawn green-gold, noon
// warmth — then shots 8–10 (the hypothetical branch) drop cooler
// and greyer, the visual cue that this world is wrong; S11 returns
// in full dusk colour and S12 closes warm.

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
  // S1 dawn — violet sky, gold key, rose rim
  1: {
    bg: 0x39324e, fogNear: 16, fogFar: 60,
    hemiSky: 0xc8b4d8, hemiGround: 0x3a2f26, hemi: 0.42,
    keyColor: 0xffb060, key: 1.7, rimColor: 0xf2a0b5, rim: 0.55,
  },
  // S2 1889 morning — bright warm stone, blue-sky hemi
  2: {
    bg: 0x87a8c4, fogNear: 18, fogFar: 70,
    hemiSky: 0xcfe2f2, hemiGround: 0x5a5040, hemi: 0.55,
    keyColor: 0xffe0b0, key: 1.8, rimColor: 0x8ab8e8, rim: 0.4,
  },
  // S3 the protest — warm beige noon
  3: {
    bg: 0x9db3c2, fogNear: 14, fogFar: 55,
    hemiSky: 0xd8e4ee, hemiGround: 0x5d5344, hemi: 0.5,
    keyColor: 0xffd9a0, key: 1.7, rimColor: 0xa8c4de, rim: 0.35,
  },
  // S4 the summit — high gold, thin air
  4: {
    bg: 0x8fb0cc, fogNear: 20, fogFar: 90,
    hemiSky: 0xdcecf8, hemiGround: 0x4a4238, hemi: 0.5,
    keyColor: 0xffe2b0, key: 1.9, rimColor: 0x9fd4ff, rim: 0.5,
  },
  // S5 radio dusk — deep blue, amber key, cyan rim (the signal)
  5: {
    bg: 0x27334f, fogNear: 16, fogFar: 75,
    hemiSky: 0x8fa4cc, hemiGround: 0x2e2a30, hemi: 0.4,
    keyColor: 0xffb060, key: 1.2, rimColor: 0x59d7ff, rim: 0.7,
  },
  // S6 1903 — lawn green-gold morning
  6: {
    bg: 0x8fb4c9, fogNear: 16, fogFar: 65,
    hemiSky: 0xd2e8f0, hemiGround: 0x44543a, hemi: 0.55,
    keyColor: 0xffe0b0, key: 1.8, rimColor: 0x7ac9a8, rim: 0.4,
  },
  // S7 1910 — warm noon, gold of a won bet
  7: {
    bg: 0x9db8cc, fogNear: 15, fogFar: 60,
    hemiSky: 0xdce8f2, hemiGround: 0x5d5344, hemi: 0.52,
    keyColor: 0xffd9a0, key: 1.85, rimColor: 0xa8c4de, rim: 0.4,
  },
  // S8 HYPOTHETICAL demolition — cold grey-blue, flat light
  8: {
    bg: 0x5d6a76, fogNear: 13, fogFar: 50,
    hemiSky: 0xaebac2, hemiGround: 0x3c3f3c, hemi: 0.42,
    keyColor: 0xd8dee2, key: 1.15, rimColor: 0x8a9aa8, rim: 0.3,
  },
  // S9 HYPOTHETICAL empty field — colder, emptier
  9: {
    bg: 0x55626e, fogNear: 14, fogFar: 55,
    hemiSky: 0xa4b2bc, hemiGround: 0x39413c, hemi: 0.4,
    keyColor: 0xd2dae0, key: 1.05, rimColor: 0x7e94a4, rim: 0.3,
  },
  // S10 HYPOTHETICAL skyline — slate grey, no warmth at all
  10: {
    bg: 0x606c78, fogNear: 15, fogFar: 60,
    hemiSky: 0xb2bec8, hemiGround: 0x3e4245, hemi: 0.42,
    keyColor: 0xdde4e8, key: 1.1, rimColor: 0x8a9aa8, rim: 0.3,
  },
  // S11 TODAY — dusk payoff: deep blue, warm gold, sparkling rim
  11: {
    bg: 0x232c4c, fogNear: 16, fogFar: 65,
    hemiSky: 0x8fa0cc, hemiGround: 0x33291f, hemi: 0.42,
    keyColor: 0xffc06a, key: 1.5, rimColor: 0xffd9a0, rim: 0.65,
  },
  // S12 the bookend — warm closing dawn, peach key, rose rim
  12: {
    bg: 0x2e2a44, fogNear: 16, fogFar: 60,
    hemiSky: 0xd8c2e0, hemiGround: 0x3a2f24, hemi: 0.45,
    keyColor: 0xffc98a, key: 1.8, rimColor: 0xf2a0b5, rim: 0.55,
  },
};

export const gradeAt = (f: number): Grade => GRADES[shotAt(f).id];
