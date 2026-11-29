// "Seluruh Kota Mati Listrik 7 Hari, Tapi Rumahmu Satu-Satunya yang Tetap Menyala"
// Cerita Hipotetis, 9:16, timed to the measured voice (production-blackout/audio/starts.json;
// platform TTS MAI_03 narration + MAI_01 dialogue, no time-stretch).
// Line starts (s): L1 0.00, L2 7.49, L3 16.34, L4 22.91, L5 32.92, L6 41.73,
// L7 46.58, L8 56.23, L9 66.36, L10 72.33, L11 82.54, L12 97.11; voice ends 106.99.
// The story's clock = the DAY counter (HARI 1..7) as overlay badges in Blackout.tsx.
export const FPS = 30;
export const TOTAL = 3240; // 108.0 s @ 30 fps (voice 106.99 + tail)
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;

// ---------------- layout (metres) ----------------
export const HERO_AT: V3 = [0, 0, -9];            // the one lit house, centre-back
export const PORCH_AT: V3 = [0, 0, -6.2];         // its front porch / terrace
export const MASCOT_AT: V3 = [0, 0, -4.6];        // the homeowner, in front of his house
export const TETANGGA_AT: V3 = [1.6, 0, -4.3];    // the neighbour who comes to charge
export const IBU_AT: V3 = [-1.5, 0, -4.3];        // the mother with the baby's milk
export const FRIDGE_AT: V3 = [-2.3, 0, -6.0];     // the hero fridge, porch side
export const DOOR_AT: V3 = [0, 0, -6.9];          // the front door (night knock, S9-S10)
export const TOWER_AT: V3 = [-15, 0, -30];        // the cell tower silhouette
export const CABLE_AT: V3 = [3.4, 0, -8.6];       // the cut power cable (S11 reveal)

// ---------------- shots ----------------
export type Light = "day" | "golden" | "night";
export type ShotDef = { id: number; a: number; b: number; light: Light };
export const SHOTS: ShotDef[] = [
  { id: 1,  a: 0,    b: 225,  light: "night" },  // L1      aerial: a whole dark street, ONE house lit
  { id: 2,  a: 225,  b: 490,  light: "night" },  // L2      street level: phones die with the tower
  { id: 3,  a: 490,  b: 687,  light: "night" },  // L3      dialogue: the neighbour begs to charge
  { id: 4,  a: 687,  b: 988,  light: "night" },  // L4      the porch becomes a charging station
  { id: 5,  a: 988,  b: 1252, light: "night" },  // L5      dark kitchens vs the one cold fridge
  { id: 6,  a: 1252, b: 1397, light: "night" },  // L6      dialogue: the mother and the baby's milk
  { id: 7,  a: 1397, b: 1687, light: "night" },  // L7      the fridge queue: a kampung's last hope
  { id: 8,  a: 1687, b: 1991, light: "night" },  // L8      the lighthouse shot: one light in a black city
  { id: 9,  a: 1991, b: 2170, light: "night" },  // L9      dialogue: strangers knock in the dark
  { id: 10, a: 2170, b: 2476, light: "night" },  // L10     the sleepless night behind the door
  { id: 11, a: 2476, b: 2913, light: "day" },    // L11     day 7: power returns + the cut cable reveal
  { id: 12, a: 2913, b: TOTAL, light: "golden" },// L12     closing: the lit house among lit houses + question
];
export const XFADE: Record<number, number> = { 8: 12, 11: 10, 12: 12 };
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// day-7 relight: city windows/lamps come back between these frames (S11)
export const RELIGHT_A = 2560, RELIGHT_B = 2760;
export const relight = (f: number) => smooth((f - RELIGHT_A) / (RELIGHT_B - RELIGHT_A));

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

// One key list per shot; camAt picks the list for the shot that owns frame f.
const KEYS: Record<number, Key[]> = {
  // S1: high aerial push-in toward the single lit house
  1: [{ f: 0, s: (f) => ({ pos: [7.5 - f * 0.012, 10.5 - f * 0.02, 7.5 - f * 0.014], look: [0, 0.8, -8.5], fov: 44 }) }],
  // S2: street level, slow dolly past warga with dead phones, tower behind
  2: [{ f: 225, s: (f) => ({ pos: [-0.4 + (f - 225) * 0.001, 1.75, 0.9], look: [0, 1.25, -5.4], fov: 42 }) }],
  // S3: porch two-shot (mascot left, tetangga right), gentle push
  3: [{ f: 490, s: (f) => ({ pos: [0.1, 1.55, -0.3 - (f - 490) * 0.001], look: [0.1, 1.25, -5.1], fov: 40 }) }],
  // S4: porch wide — the charging queue along the terrace
  4: [{ f: 687, s: (f) => ({ pos: [2.2 - (f - 687) * 0.002, 2.0, 0.9], look: [-0.3, 1.1, -5.9], fov: 44 }) }],
  // S5: dark neighbour house, then CUT at 1120 to the hero fridge close-up
  5: [
    { f: 988, s: () => ({ pos: [-5.4, 1.8, -1.2], look: [-6.4, 1.3, -8.6], fov: 42 }) },
    { f: 1120, cut: true, s: (f) => ({ pos: [-1.4, 1.6, -1.2], look: [-2.4, 1.2, -6.0], fov: 44 }) },
  ],
  // S6: door two-shot, ibu left with the bottle, mascot right
  6: [{ f: 1252, s: (f) => ({ pos: [0, 1.55, -0.3], look: [0, 1.25, -5.1], fov: 40 }) }],
  // S7: fridge queue — slow pan across warga carrying precious things
  7: [{ f: 1397, s: (f) => ({ pos: [0.4, 1.9, 1.7], look: [-0.8, 1.2, -5.8], fov: 43 }) }],
  // S8: the lighthouse — very wide, slow push over the black rooftops
  8: [{ f: 1687, s: (f) => ({ pos: [4.6 - (f - 1687) * 0.004, 5.4 - (f - 1687) * 0.004, 6.4], look: [0, 1.2, -9], fov: 46 }) }],
  // S9: inside the door — mascot in warm light, dark figures beyond the glass
  9: [{ f: 1991, s: (f) => ({ pos: [0, 1.6, -1.2], look: [0, 1.35, -6.9], fov: 40 }) }],
  // S10: mascot slumped by the door, static with a breath of push
  10: [{ f: 2170, s: (f) => ({ pos: [1.45, 1.3, -3.9 - (f - 2170) * 0.0008], look: [0.1, 0.85, -6.2], fov: 40 }) }],
  // S11: morning — street relights; CUT at 2720 to the officer + cut cable close-up
  11: [
    { f: 2476, s: (f) => ({ pos: [3.2, 2.2, 1.4], look: [0, 1.4, -8], fov: 44 }) },
    { f: 2720, cut: true, s: (f) => ({ pos: [1.4, 1.9, 4.4], look: [1.55, 1.8, -7.0], fov: 40 }) },
  ],
  // S12: golden pull-back, the whole street lit again, hero house warm at centre
  12: [{ f: 2913, s: (f) => ({ pos: [1.8 + (f - 2913) * 0.004, 2.4 + (f - 2913) * 0.003, 1.2 + (f - 2913) * 0.006], look: [0, 1.3, -8.5], fov: 44 }) }],
};
export const camAt = (id: number, f: number): Cam => run(KEYS[id] ?? KEYS[1], f);

// depth of field: focus follows the shot's subject; cInf high = everything sharp
export const dofAt = (id: number, f: number): { focus: V3; cInf: number } => {
  switch (id) {
    case 1: return { focus: [0, 1, -9], cInf: 30 };
    case 2: return { focus: [0.4, 1.3, -6], cInf: 26 };
    case 3: return { focus: [0.2, 1.25, -4.4], cInf: 22 };
    case 4: return { focus: [-0.4, 1.1, -6], cInf: 26 };
    case 5: return f < 1120 ? { focus: [-6.4, 1.3, -8.6], cInf: 24 } : { focus: [-2.3, 1.25, -6.0], cInf: 18 };
    case 6: return { focus: [-0.2, 1.25, -4.4], cInf: 22 };
    case 7: return { focus: [-0.6, 1.2, -6], cInf: 26 };
    case 8: return { focus: [0, 1.2, -9], cInf: 34 };
    case 9: return { focus: [0, 1.3, -6.0], cInf: 20 };
    case 10: return { focus: [0.25, 0.9, -5.85], cInf: 20 };
    case 11: return f < 2720 ? { focus: [0, 1.4, -8], cInf: 30 } : { focus: [1.2, 1.8, -6.6], cInf: 24 };
    default: return { focus: [0, 1.3, -8.5], cInf: 30 };
  }
};
