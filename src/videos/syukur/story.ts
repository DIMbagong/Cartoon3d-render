// "Bagaimana Jika Kamu Selalu Makan Siang Sendirian?" — What If Syukur,
// RHYTHMop Shorts 9:16. Paper Motion Graphic Diorama (STYLE-DNA.md),
// pola aset Takraw Metode v5: lempeng latar JPG + sprite PNG transparan
// (public/syukur/) dianimasikan dari kode — pola src/videos/api/Api.tsx.
// Komposisi SILENT — tanpa <Audio>; narasi + karaoke di-mux/dibakar
// saat perakitan dari production-syukur (audio TERKUNCI, jangan diubah).
// 12 shot = 16 baris narasi, hard cut di LINE_FRAMES terukur.
// NO linear easing anywhere.
export const FPS = 30;
export const TOTAL = 2854; // 95,13 dtk @30fps (terkunci Tahap 1)

// measured line starts (frames) — production-syukur/script_data.py
export const LINE_FRAMES = [0, 96, 316, 442, 617, 764, 978, 1140, 1373, 1527, 1760, 1895, 2061, 2243, 2541, 2666];

// Mid-line interrupt cuts (hard sub-scene switches inside a shot,
// one every 4-6 s of narration — Method v3):
// S2 kamera merapat f200; S3 langkah makin berat f380; S4 bubble
// bisik pop-in f530; S5 kamera merapat f690; S6 uap menebal f860;
// S7 burung melayang f1060; S8 chip kedua pop-in f1250, L9 f1373,
// kamera merapat f1450; S9 chip kedua f1600, hati pop-in f1650;
// S10 kepala sad->smile f1830; S11 tanda tawa f2000, L13 f2061,
// kamera merapat f2150; S12 langkah bersama f2400, tiba di gerbang
// f2541 (L15), judul penutup + matahari f2666 (L16), hold f2750.
export const INTERRUPTS: Record<number, number[]> = {
  2: [200],
  3: [380],
  4: [530],
  5: [690],
  6: [860],
  7: [1060],
  8: [1250, 1373, 1450],
  9: [1600, 1650],
  10: [1830],
  11: [2000, 2061, 2150],
  12: [2400, 2541, 2666, 2750],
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
  { id: 1, from: 0, to: 96 },       // L1 hook — sampul: makan siang sendirian?
  { id: 2, from: 96, to: 316 },     // L2 loop — tidak ada yang mau duduk di sisimu
  { id: 3, from: 316, to: 442 },    // L3 pagi — langkah berat, tas berat
  { id: 4, from: 442, to: 617 },    // L4 koridor — bisik-bisik, tawa kecil
  { id: 5, from: 617, to: 764 },    // L5 kelas — kelompok terbentuk, nama tak dipanggil
  { id: 6, from: 764, to: 978 },    // L6 kantin — makan menghadap dinding
  { id: 7, from: 978, to: 1140 },   // L7 pulang — jalan sendiri, terasa panjang
  { id: 8, from: 1140, to: 1527 },  // L8+L9 fakta UNESCO — 1 dari 3 siswa, di sekolah
  { id: 9, from: 1527, to: 1760 },  // L10 riset Kendrick — 1 teman mengubah
  { id: 10, from: 1760, to: 1895 }, // L11 titik balik — "Boleh aku duduk di sini?"
  { id: 11, from: 1895, to: 2243 }, // L12+L13 kursi tak kosong; tawa bersama
  { id: 12, from: 2243, to: 2854 }, // L14+L15+L16 pulang ke hari ini — gerbang + syukur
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
  // S12: the push-in completes 90 frames into the closing phase
  // (L16 = phase 3, f2666+) and the frame then holds perfectly
  // still to the end (the CTA "end still"). RONDE 1: kondisi lama
  // phase>=2 menahan kamera sejak L15 (f2541) — salah fase.
  let span: number;
  if (s.id === 12 && shotPhase(f) >= 3) span = Math.min(1, (f - phaseStart(f)) / 90);
  else span = phaseProgress(f);
  const p = easeInOut(span);
  return { zoom: 1 + (def.zoomEnd - 1) * p, x: def.dx * p, y: def.dy * p };
};
