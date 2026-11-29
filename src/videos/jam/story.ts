// "Kenapa Jalan Bisa Macet Padahal Tidak Ada Apa-Apa?" — a 16:9 explainer
// in the LOCKED isometric style (true orthographic camera on the (1,1,1)
// axis, tone NEUTRAL + day grade only). Timed to the measured voice
// (production-jam/audio/starts.json; platform TTS MAI_03 in two big acts,
// no stretch). Line starts (s): L1 0.00, L2 7.22, L3 13.21, L4 23.93,
// L5 29.90, L6 39.52, L7 46.61, L8 55.73, L9 61.95, L10 69.42, L11 74.77,
// L12 83.40, L13 90.83, L14 100.03; voice ends 106.65, total 107.05 s.
export const FPS = 30;
export const TOTAL = 3213; // 107.1 s @ 30 fps
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;

// ---------------- shots (one per line group) ----------------
// Camera language of the locked iso style: slides + frustum zooms only.
// mode picks what the camera target follows (resolved in world.ts from the
// precomputed sim): "straight" = the close-up platoon (target x = leader x +
// leadOff), "ring" = the ring centre, "wave" = the jam-wave centre blended
// toward the centre by `follow`, "hero" = the hero car blended likewise,
// "wide" = centre with a pull-back (hh0 → hh1 across the shot).
export type ShotMode = "straight" | "ring" | "wave" | "hero" | "wide";
export type ShotDef = {
  id: number; a: number; b: number; mode: ShotMode;
  hh: number; hh1?: number; follow?: number; leadOff?: number;
  angOff?: number; // wave-mode only: aim this many radians from the wave centre (+ = escape side, − = queue side)
};
export const SHOTS: ShotDef[] = [
  { id: 1,  a: 0,    b: 217,  mode: "straight", hh: 12,   leadOff: -16 }, // L1      straight highway: flow → bunch
  { id: 2,  a: 217,  b: 396,  mode: "ring",     hh: 30 },                 // L2      ring wide, wave zone glowing red
  { id: 3,  a: 396,  b: 718,  mode: "ring",     hh: 26.5 },               // L3      the experiment: clean, even, no wave
  { id: 4,  a: 718,  b: 897,  mode: "wave",     hh: 25,   follow: 0.35, angOff: -0.6 }, // L4      a wobble grows into a cluster
  { id: 5,  a: 897,  b: 1186, mode: "straight", hh: 9.5,  leadOff: -12 }, // L5      close: the first brake cascade
  { id: 6,  a: 1186, b: 1398, mode: "straight", hh: 9,    leadOff: -20 }, // L6      amplification: rear cars stopped
  { id: 7,  a: 1398, b: 1672, mode: "wave",     hh: 28,   follow: 0.6 },  // L7      wide ring + the backward arrow
  { id: 8,  a: 1672, b: 1859, mode: "wave",     hh: 19,   follow: 0.85, angOff: 0.45 },  // L8      one car escapes the cluster front
  { id: 9,  a: 1859, b: 2083, mode: "wave",     hh: 16.5, follow: 0.92, angOff: -1.15 }, // L9      dense: tight gaps, red distance bars
  { id: 10, a: 2083, b: 2502, mode: "hero",     hh: 18.5, follow: 0.8 },  // L10–L11 hero keeps a wide gap; the wave dissolves
  { id: 11, a: 2502, b: 2725, mode: "hero",     hh: 15.5, follow: 0.85 }, // L12     adaptive cruise: radar cone
  { id: 12, a: 2725, b: TOTAL, mode: "wide",    hh: 23,   hh1: 40 },      // L13–L14 calm everywhere, pull-back
];
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];

// shot windows the world animates against
export const S7_A = 1398, S7_B = 1672;   // backward chevron arrow
export const S9_A = 1859, S9_B = 2083;   // red distance bars
export const S10_A = 2083, S10_B = 2502; // green hero gap zone
export const S11_A = 2502, S11_B = 2725; // radar cone
