// "Bagaimana Jika Api Tidak Pernah Ditemukan?" — What If Sejarah,
// RHYTHMop Shorts 9:16. Paper Motion Graphic Diorama (STYLE-DNA.md),
// pola aset Takraw Metode v5: lempeng latar JPG + sprite PNG transparan
// (public/api/) dianimasikan dari kode — pola MingTest.tsx.
// Komposisi SILENT — tanpa <Audio>; narasi + karaoke di-mux/dibakar
// saat perakitan dari production-api (audio TERKUNCI, jangan diubah).
// 12 shot = 14 baris narasi, hard cut di LINE_FRAMES terukur.
// NO linear easing anywhere.
export const FPS = 30;
export const TOTAL = 2712; // 90,40 dtk @30fps (terkunci Tahap 1)

// measured line starts (frames) — production-api/script_data.py
export const LINE_FRAMES = [0, 93, 290, 530, 712, 990, 1178, 1395, 1560, 1751, 1976, 2215, 2417, 2575];

// Mid-line interrupt cuts (hard sub-scene switches inside a shot,
// one every 4-6 s of narration — Method v3):
// S2 L2->L3 di 290 + tengah L2 (190) + tengah L3 (410); S3 mata
// menyala penuh di 620; S4 lengan meniup aktif di 850; S5 otak
// pop-in di 1050; S6 aduk cepat + uap tebal di 1290; S7 garis energi
// menyala di 1480; S8 kunyah cepat di 1650; S9 api membesar di 1860;
// S10 api kecil menyala di 2100; S11 crossfade kota menyala di 2417
// (awal L13) + korek menyala di 2500. S1 & S12 pendek, tanpa interrupt.
export const INTERRUPTS: Record<number, number[]> = {
  2: [190, 290, 410],
  3: [620],
  4: [850],
  5: [1050],
  6: [1290],
  7: [1480],
  8: [1650],
  9: [1860],
  10: [2100],
  11: [2417, 2500],
};

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

// ---------------- easing (NO linear motion) ----------------
export const easeOutCubic = (x: number) => 1 - Math.pow(1 - clamp01(x), 3);
export const easeInOut = (x: number) => { const u = clamp01(x); return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };
export const easeOutBack = (x: number) => {
  const c1 = 1.2, c3 = c1 + 1, u = clamp01(x);
  return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2);
};

export type ShotDef = { id: number; from: number; to: number };
export const SHOTS: ShotDef[] = [
  { id: 1, from: 0, to: 93 },       // L1 hook — sampul: api unggun + "TANPA API?"
  { id: 2, from: 93, to: 530 },     // L2+L3 dunia tanpa cahaya — meringkuk dingin
  { id: 3, from: 530, to: 712 },    // L4 malam datang — mata predator
  { id: 4, from: 712, to: 990 },    // L5 Gua Wonderwerk — api pertama ditiup
  { id: 5, from: 990, to: 1178 },   // L6 Homo erectus — otak besar
  { id: 6, from: 1178, to: 1395 },  // L7 memasak — mengaduk panci
  { id: 7, from: 1395, to: 1560 },  // L8 otak besar — otak kertas berpendar
  { id: 8, from: 1560, to: 1751 },  // L9 waktu bebas — kera mengunyah
  { id: 9, from: 1751, to: 1976 },  // L10 api unggun — berkumpul bercerita
  { id: 10, from: 1976, to: 2215 }, // L11 membuat api — gesek, batu, korek 1826
  { id: 11, from: 2215, to: 2575 }, // L12+L13 kota gelap -> menyala + korek saku
  { id: 12, from: 2575, to: 2712 }, // L14 penutup — pilih sisi: Tim Mentah / Tim Api
];

export const shotAt = (f: number): ShotDef =>
  SHOTS.find((s) => f >= s.from && f < s.to) ?? SHOTS[SHOTS.length - 1];

export const shotProgress = (f: number): number => {
  const s = shotAt(f);
  return clamp01((f - s.from) / Math.max(1, s.to - s.from));
};

// Sub-phase inside interrupt shots: the index of the current
// segment (0 = before the first cut, 1 = after it, ...).
export const shotPhase = (f: number): number => {
  const s = shotAt(f);
  const cuts = INTERRUPTS[s.id];
  if (!cuts) return 0;
  let phase = 0;
  for (const c of cuts) if (f >= c) phase++;
  return phase;
};

// Start frame of the current phase (for local animation clocks).
export const phaseStart = (f: number): number => {
  const s = shotAt(f);
  const cuts = INTERRUPTS[s.id];
  if (!cuts) return s.from;
  let start = s.from;
  for (const c of cuts) if (f >= c) start = c;
  return start;
};

export const phaseProgress = (f: number): number => {
  const s = shotAt(f);
  const start = phaseStart(f);
  const cuts = INTERRUPTS[s.id] ?? [];
  const next = cuts.find((c) => c > start) ?? s.to;
  return clamp01((f - start) / Math.max(1, next - start));
};

// Per-shot virtual camera: a very slow push-in (zoom 1.00 ->
// zoomEnd) with a gentle drift, eased in-out over the current
// phase. Interrupt shots restart the push at each mid-line cut
// so the next half reads as a fresh angle, not a drift.
// Applied as a CSS transform on the sprite layer wrapper
// (transform-origin = frame centre, so content near the centre
// barely moves — titles/chips live OUTSIDE the wrapper, fixed).
export type CamDef = { zoomEnd: number; dx: number; dy: number };
export const CAMS: Record<number, CamDef> = {
  1: { zoomEnd: 1.06, dx: 4, dy: 2 },
  2: { zoomEnd: 1.08, dx: -8, dy: 4 },
  3: { zoomEnd: 1.07, dx: 6, dy: 3 },
  4: { zoomEnd: 1.06, dx: -6, dy: 4 },
  5: { zoomEnd: 1.06, dx: 4, dy: 4 },
  6: { zoomEnd: 1.05, dx: -6, dy: 3 },
  7: { zoomEnd: 1.06, dx: 6, dy: 2 },
  8: { zoomEnd: 1.06, dx: -8, dy: 3 },
  9: { zoomEnd: 1.07, dx: 8, dy: 3 },
  10: { zoomEnd: 1.06, dx: -6, dy: 4 },
  11: { zoomEnd: 1.05, dx: 4, dy: 3 },
  12: { zoomEnd: 1.05, dx: 2, dy: 2 },
};
export type Cam = { zoom: number; x: number; y: number };
export const camAt = (f: number): Cam => {
  const s = shotAt(f);
  const def = CAMS[s.id];
  // S12: the push-in completes by local f90 and the frame then
  // holds perfectly still to the end (the CTA "end still").
  let span: number;
  if (s.id === 12) span = Math.min(1, (f - s.from) / 90);
  else span = phaseProgress(f);
  const p = easeInOut(span);
  return { zoom: 1 + (def.zoomEnd - 1) * p, x: def.dx * p, y: def.dy * p };
};
