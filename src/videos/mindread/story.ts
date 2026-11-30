// "Semua Orang Bisa Membaca Pikiranmu Selama 7 Hari" — Cerita Hipotetis, 9:16,
// timed to the measured voice (production-mindread/audio/starts.json; platform
// TTS, narration in 2 big calls + MAI_01 thought-voice quotes, no time-stretch).
// Line starts (s): L1 0.00, L2 9.70, L3 21.11, L4 30.63, L5 40.86, L6 49.70,
// L7 58.04, L8 67.66, L9 75.47, L10 83.38, L11 93.19, L12 101.13; voice ends 111.51.
// The story's clock = the DAY counter (HARI 1..7) as overlay badges in Mindread.tsx.
// The four thought quotes (the visual pop moments) start at 14.96 / 28.48 /
// 36.89 / 65.35 s -> frames 449 / 854 / 1107 / 1961.
export const FPS = 30;
export const TOTAL = 3358; // 111.93 s @ 30 fps (voice 111.51 + tail)
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
/** easeOutBack: 0 -> 1 with an overshoot bump (thought-bubble pop) */
export const easeOutBack = (u: number) => { const v = clamp01(u) - 1; return 1 + 2.70158 * v ** 3 + 1.70158 * v ** 2; };

// ---------------- layout (metres) ----------------
// One world, many small sets spread along x (all face +z, actors near z -5..-8,
// set backs near z -9). Cameras live near z -1..+3. In this engine the DRAWN
// figure is 1.68 m tall standing (head top = placeY + 1.68*scale) and 1.10 m
// above the seat when sitting; medium-shot cameras sit ~5 m from the lead.
export const BED_X = -52, STREET_X = -26, WARUNG_X = 0, OFFICE_X = 26, DOOR_X = 52,
  LOKET_X = 78, CROWD_X = 104, TAMU_X = 130, TERRACE_X = 156, WINDOW_X = 182;

// Actor spots per shot. headH = drawn head-top height above the placement y
// (stand 1.68*scale, sit 1.10*scale). f0/f1 = active frame range when a shot
// has beats (S1 bedroom->street cut, S4 kurir backing away).
export type ActorSpot = { x: number; y: number; z: number; scale?: number; headH: number; f0?: number; f1?: number };
export const POS: Record<number, Record<string, ActorSpot>> = {
  1: {
    mascotBed: { x: BED_X - 1.35, y: 0.55, z: -6.15, scale: 1.05, headH: 1.16, f1: 132 },
    mascot: { x: STREET_X, y: 0, z: -5.0, scale: 1.05, headH: 1.76, f0: 132 },
    w1: { x: STREET_X - 0.7, y: 0, z: -6.1, headH: 1.68, f0: 132 },
    w2: { x: STREET_X + 0.5, y: 0, z: -6.6, headH: 1.68, f0: 132 },
    w3: { x: STREET_X - 1.35, y: 0, z: -7.6, scale: 0.95, headH: 1.60, f0: 132 },
  },
  2: {
    mascot: { x: WARUNG_X - 0.6, y: 0, z: -5.5, scale: 1.1, headH: 1.85 },
    barista: { x: WARUNG_X + 1.0, y: 0, z: -7.9, headH: 1.68 },
  },
  3: {
    mascot: { x: OFFICE_X - 0.5, y: 0, z: -6.0, scale: 1.1, headH: 1.85 },
    bos: { x: OFFICE_X + 1.05, y: 0, z: -8.25, headH: 1.68 },
  },
  4: {
    mascot: { x: DOOR_X, y: 0, z: -5.7, scale: 1.1, headH: 1.85 },
    kurir: { x: DOOR_X + 0.5, y: 0, z: -4.3, headH: 1.68, f1: 1110 },
    kurirEnd: { x: DOOR_X + 0.5, y: 0, z: -3.6, headH: 1.68, f0: 1180 },
  },
  5: {
    mascot: { x: LOKET_X - 0.75, y: 0.45, z: -6.45, scale: 1.05, headH: 1.16 },
    q1: { x: LOKET_X + 0.15, y: 0, z: -7.3, headH: 1.68 },
    q2: { x: LOKET_X - 0.4, y: 0, z: -7.95, headH: 1.68 },
    q3: { x: LOKET_X + 0.6, y: 0, z: -8.5, scale: 0.95, headH: 1.60 },
  },
  6: {
    mascot: { x: CROWD_X, y: 0, z: -5.3, scale: 1.08, headH: 1.81 },
    a: { x: CROWD_X - 0.75, y: 0, z: -6.25, headH: 1.68 },
    b: { x: CROWD_X + 0.85, y: 0, z: -6.35, headH: 1.68 },
    c: { x: CROWD_X - 0.45, y: 0, z: -7.25, scale: 0.95, headH: 1.60 },
    d: { x: CROWD_X + 0.55, y: 0, z: -7.35, scale: 0.95, headH: 1.60 },
  },
  7: {
    mascot: { x: CROWD_X + 0.5, y: 0, z: -5.15, scale: 1.05, headH: 1.76 },
    a: { x: CROWD_X - 0.5, y: 0, z: -5.95, headH: 1.68 },
    b: { x: CROWD_X + 1.3, y: 0, z: -6.3, headH: 1.68 },
    c: { x: CROWD_X - 0.15, y: 0, z: -7.2, scale: 0.95, headH: 1.60 },
    d: { x: CROWD_X + 0.95, y: 0, z: -7.3, scale: 0.95, headH: 1.60 },
  },
  8: {
    bude: { x: TAMU_X - 0.48, y: 0.52, z: -6.35, headH: 1.10 },
    mascot: { x: TAMU_X + 0.5, y: 0.52, z: -6.35, headH: 1.10 },
    r1: { x: TAMU_X + 0.02, y: 0, z: -7.45, scale: 1.08, headH: 1.81 },
  },
  9: {
    mascot: { x: TERRACE_X, y: 0, z: -5.9, scale: 1.08, headH: 1.81 },
    teman: { x: TERRACE_X - 0.9, y: 0, z: -6.25, headH: 1.68 },
    barista: { x: TERRACE_X + 1.0, y: 0, z: -6.35, headH: 1.68 },
  },
  10: {
    mascot: { x: TERRACE_X, y: 0, z: -6.05, headH: 1.68 },
    teman: { x: TERRACE_X - 1.05, y: 0.45, z: -5.5, headH: 1.10 },
    barista: { x: TERRACE_X + 1.38, y: 0, z: -6.55, headH: 1.68 },
    bude: { x: TERRACE_X + 0.82, y: 0.45, z: -5.42, headH: 1.10 },
  },
  11: { mascot: { x: WINDOW_X + 0.7, y: 0, z: -6.3, scale: 1.05, headH: 1.76 } },
  12: {
    mascot: { x: STREET_X, y: 0, z: -5.2, headH: 1.68 },
    w1: { x: STREET_X - 1.2, y: 0, z: -6.05, headH: 1.68 },
    w2: { x: STREET_X + 1.15, y: 0, z: -6.25, headH: 1.68 },
    w3: { x: STREET_X - 1.85, y: 0, z: -7.25, scale: 0.95, headH: 1.60 },
    w4: { x: STREET_X + 1.85, y: 0, z: -7.35, scale: 0.95, headH: 1.60 },
  },
};

// ---------------- thought bubbles ----------------
// The key device: a white bubble that POPS above the thinker's head exactly at
// the quote frame and stays while the thought-voice plays. x/y = bubble CENTRE
// (y = thinker head top + ~0.40; the drawn tail tip lands just above the head).
export const BUBBLE_H_RATIO = 420 / 920;
export type BubbleSpot = { shot: number; f0: number; f1: number; x: number; y: number; z: number; w: number; text: string };
export const QUOTE_BUBBLES: BubbleSpot[] = [
  { shot: 2, f0: 449, f1: 549, x: WARUNG_X - 0.32, y: 2.18, z: -5.45, w: 1.50, text: "Kopinya kemanisan." },
  { shot: 3, f0: 854, f1: 959, x: OFFICE_X - 0.22, y: 2.25, z: -5.95, w: 1.50, text: "Ide ini bakal gagal total." },
  { shot: 4, f0: 1107, f1: 1207, x: DOOR_X + 0.18, y: 2.25, z: -5.65, w: 1.45, text: "Paketnya kok lama banget sih." },
  { shot: 7, f0: 1961, f1: 2071, x: CROWD_X - 0.05, y: 2.08, z: -5.90, w: 1.50, text: "Dia pasti menyembunyikan sesuatu." },
];
// small non-quote bubbles: "…" flickers that establish the premise (S1), the
// "…?" of thinking-in-English (S6) and the fading "…" of the last shot (S12).
export const DOTS_BUBBLES: (BubbleSpot & { flicker?: number })[] = [
  { shot: 1, f0: 46, f1: 130, x: BED_X - 1.15, y: 1.99, z: -6.10, w: 0.90, text: "…?" },
  { shot: 1, f0: 140, f1: 288, x: STREET_X - 0.45, y: 1.92, z: -6.05, w: 0.80, text: "…", flicker: 0 },
  { shot: 1, f0: 140, f1: 288, x: STREET_X + 0.75, y: 1.92, z: -6.55, w: 0.80, text: "…", flicker: 17 },
  { shot: 1, f0: 140, f1: 288, x: STREET_X - 1.1, y: 1.84, z: -7.55, w: 0.72, text: "…", flicker: 31 },
  { shot: 6, f0: 1560, f1: 1700, x: CROWD_X + 0.28, y: 2.09, z: -5.25, w: 1.00, text: "…?" },
  { shot: 12, f0: 3034, f1: 3210, x: STREET_X - 0.95, y: 1.92, z: -6.00, w: 0.80, text: "…", flicker: 9 },
  { shot: 12, f0: 3034, f1: 3210, x: STREET_X + 1.40, y: 1.92, z: -6.20, w: 0.80, text: "…", flicker: 23 },
];

// ---------------- shots ----------------
export type Light = "day" | "golden" | "night";
export type ShotDef = { id: number; a: number; b: number; light: Light };
export const SHOTS: ShotDef[] = [
  { id: 1,  a: 0,    b: 291,  light: "day" },    // L1  bedroom wake (cut @132) -> street, bubbles everywhere
  { id: 2,  a: 291,  b: 633,  light: "day" },    // L2  warung kopi: Q1 bubble, barista re-pours
  { id: 3,  a: 633,  b: 919,  light: "day" },    // L3  office: Q2 bubble before he speaks, bos shocked
  { id: 4,  a: 919,  b: 1226, light: "day" },    // L4  home door: Q3 bubble, kurir apologizes + backs away
  { id: 5,  a: 1226, b: 1491, light: "day" },    // L5  loket desk: writing, the queue reads over his shoulder
  { id: 6,  a: 1491, b: 1741, light: "day" },    // L6  thinking in English: "…?" bubble, crowd nods anyway
  { id: 7,  a: 1741, b: 2030, light: "day" },    // L7  disguise (topi+kacamata+masker): Q4 bubble from a warga
  { id: 8,  a: 2030, b: 2264, light: "day" },    // L8  ruang tamu: Bude asks, mascot sweats, relatives lean in
  { id: 9,  a: 2264, b: 2501, light: "golden" }, // L9  terrace: he speaks openly now, everyone smiles
  { id: 10, a: 2501, b: 2796, light: "golden" }, // L10 terrace group: teman, barista, Bude laughing together
  { id: 11, a: 2796, b: 3034, light: "golden" }, // L11 by the window, golden hour, a wall clock: the last hour
  { id: 12, a: 3034, b: TOTAL, light: "golden" },// L12 street wide: the bubbles fade out, he smiles to camera
];
export const XFADE: Record<number, number> = {}; // hard cuts everywhere
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};
// the mid-shot cut inside S1 (bedroom -> street)
export const S1_CUT = 132;

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const mixC = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    const nxt = full(k.s(f));
    if (k.cut || !k.dur) { cur = nxt; continue; }
    cur = mixC(cur, nxt, glide((f - k.f) / k.dur));
  }
  return cur;
};

const KEYS: Record<number, Key[]> = {
  // S1a: bedroom, slow push toward the bed; S1b (cut @132): the street outside
  1: [
    { f: 0, s: (f) => ({ pos: [BED_X - 0.5 + f * 0.001, 1.55, -1.6], look: [BED_X - 1.2, 0.9, -6.15], fov: 40 }) },
    { f: S1_CUT, cut: true, s: (f) => ({ pos: [STREET_X + 0.15 + (f - S1_CUT) * 0.0012, 1.7, 0.3], look: [STREET_X - 0.05, 1.08, -5.4], fov: 40 }) },
  ],
  // S2: warung two-shot, gentle push
  2: [{ f: 291, s: (f) => ({ pos: [WARUNG_X + 0.2 - (f - 291) * 0.0008, 1.62, -0.35], look: [WARUNG_X - 0.18, 1.1, -6.0], fov: 40 }) }],
  // S3: office, slow dolly in on the mascot + bos behind the desk
  3: [{ f: 633, s: (f) => ({ pos: [OFFICE_X - 0.25, 1.68, -0.5 - (f - 633) * 0.0006], look: [OFFICE_X - 0.05, 1.12, -6.6], fov: 40 }) }],
  // S4: the doorway two-shot, slight push as the kurir backs away
  4: [{ f: 919, s: (f) => ({ pos: [DOOR_X + 0.08, 1.58, -0.3 - (f - 919) * 0.0005], look: [DOOR_X + 0.04, 1.1, -5.5], fov: 40 }) }],
  // S5: loket writing desk + queue receding behind him
  5: [{ f: 1226, s: () => ({ pos: [LOKET_X - 0.35, 1.66, -1.5], look: [LOKET_X - 0.1, 0.98, -6.5], fov: 40 }) }],
  // S6: crowd, slow drift right
  6: [{ f: 1491, s: (f) => ({ pos: [CROWD_X - 0.15 + (f - 1491) * 0.001, 1.75, 0.2], look: [CROWD_X, 1.08, -5.7], fov: 40 }) }],
  // S7: disguise, tighter on mascot + the suspicious warga
  7: [{ f: 1741, s: () => ({ pos: [CROWD_X + 0.25, 1.68, 0.5], look: [CROWD_X + 0.3, 1.15, -5.5], fov: 40 }) }],
  // S8: ruang tamu — camera INSIDE the library set (rotated PI in world.ts),
  // gentle push toward the sofa
  8: [{ f: 2030, s: (f) => ({ pos: [TAMU_X + 0.04, 1.5, -2.45 - (f - 2030) * 0.0004], look: [TAMU_X + 0.02, 0.95, -6.35], fov: 40 }) }],
  // S9: terrace, mascot centre speaking openly
  9: [{ f: 2264, s: () => ({ pos: [TERRACE_X - 0.25, 1.68, -0.6], look: [TERRACE_X, 1.12, -5.95], fov: 40 }) }],
  // S10: terrace group, wider
  10: [{ f: 2501, s: () => ({ pos: [TERRACE_X, 1.9, 2.2], look: [TERRACE_X, 1.02, -6.05], fov: 40 }) }],
  // S11: by the window, slow drift right
  11: [{ f: 2796, s: (f) => ({ pos: [WINDOW_X + 0.3 + (f - 2796) * 0.0008, 1.62, -1.1], look: [WINDOW_X + 0.6, 1.2, -6.45], fov: 40 }) }],
  // S12: street wide, slow pull-back as the bubbles fade
  12: [{ f: 3034, s: (f) => ({ pos: [STREET_X, 2.3 + (f - 3034) * 0.002, 3.2 + (f - 3034) * 0.004], look: [STREET_X, 1.05, -5.8], fov: 44 }) }],
};
export const camAt = (id: number, f: number): Cam => run(KEYS[id] ?? KEYS[1], f);

// depth of field: focus follows the shot's subject; cInf high = everything sharp
export const dofAt = (id: number, f: number): { focus: V3; cInf: number } => {
  switch (id) {
    case 1: return f < S1_CUT ? { focus: [BED_X - 1.3, 1.1, -6.2], cInf: 22 } : { focus: [STREET_X, 1.1, -5.3], cInf: 26 };
    case 2: return { focus: [WARUNG_X - 0.4, 1.1, -5.8], cInf: 22 };
    case 3: return { focus: [OFFICE_X - 0.2, 1.1, -6.6], cInf: 22 };
    case 4: return { focus: [DOOR_X + 0.1, 1.1, -5.6], cInf: 22 };
    case 5: return { focus: [LOKET_X - 0.6, 1.0, -6.4], cInf: 22 };
    case 6: return { focus: [CROWD_X, 1.1, -5.6], cInf: 24 };
    case 7: return { focus: [CROWD_X + 0.2, 1.1, -5.5], cInf: 22 };
    case 8: return { focus: [TAMU_X, 1.0, -6.4], cInf: 22 };
    case 9: return { focus: [TERRACE_X, 1.1, -6.0], cInf: 22 };
    case 10: return { focus: [TERRACE_X, 1.0, -6.0], cInf: 26 };
    case 11: return { focus: [WINDOW_X + 0.7, 1.2, -6.3], cInf: 22 };
    default: return { focus: [STREET_X, 1.1, -5.8], cInf: 30 };
  }
};
