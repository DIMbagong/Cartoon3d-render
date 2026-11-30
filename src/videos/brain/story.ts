// Story data for "Bagaimana Jika Mitos Otak 10% Itu Benar?" — the FIRST
// production on the upgraded standard: char3d cast acting (expr + gesture
// per beat) inside the locked isometric world. 12 lines = 12 shots, hard
// cuts on line starts (measured audio grid, production-brain/audio).
// Shot = line; cast specs are pure data so scripts/project-brain.mjs can
// verify HEAD + FEET framing analytically before any render.
import type { CharAccessory, CharExpr, PoseMode } from "../../library/char3d";

export const FPS = 30;
export const TOTAL = 2682; // 89.4 s at 30 fps (mix 88.98 s + tail)
// measured line starts (seconds) x 30, from production-brain/audio/starts.json
export const LINE_FRAMES = [0, 171, 389, 550, 758, 940, 1250, 1455, 1692, 1931, 2160, 2440];

export type ActorSpec = {
  preset: string;
  expr: CharExpr;
  accessory: CharAccessory;
  mode: PoseMode;
  x: number;
  z: number;
  scale?: number;
  ry?: number;
};

export type Shot = {
  from: number;
  to: number;
  /** camera target [x, y, z] and ortho half-height */
  t: [number, number, number];
  hh: number;
  hhEnd?: number;
  badge: string;
  cast: ActorSpec[];
};

const A = (
  preset: string, expr: CharExpr, mode: PoseMode, x: number, z: number,
  accessory: CharAccessory = "none", scale = 1
): ActorSpec => ({ preset, expr, accessory, mode, x, z, scale });

export const SHOTS: Shot[] = [
  { from: 0, to: 170, t: [0.9, 1.15, 0.4], hh: 3.0, badge: "MITOS: OTAK CUMA DIPAKAI 10%?",
    cast: [A("mascot", "wow", "talk", 1.35, 1.3)] },
  { from: 171, to: 388, t: [0.9, 1.15, 0.4], hh: 3.0, badge: "FAKTA: HAMPIR 100% AKTIF BERGANTIAN",
    cast: [A("dokter", "grin", "talk", 0.1, 0.8, "glasses"), A("mascot", "smile", "idle", 2.6, 0.8)] },
  { from: 389, to: 549, t: [0.9, 1.15, 0.4], hh: 3.0, hhEnd: 2.65, badge: "90% SISANYA MENYALA SEKALIGUS!",
    cast: [A("mascot", "wow", "cheer", 0.9, 1.1)] },
  { from: 550, to: 757, t: [0.9, 1.15, 0.4], hh: 3.0, badge: "SEMUA NAMA & WAJAH DIINGAT",
    cast: [A("mascot", "grin", "talk", 1.35, 1.3), A("warga", "smile", "idle", -0.35, 0.75),
           A("ibu", "smile", "idle", 2.9, 0.5)] },
  { from: 758, to: 939, t: [0.9, 1.15, 0.4], hh: 3.0, badge: "BAHASA BARU: CUKUP DENGAR SEKALI",
    cast: [A("mascot", "smile", "point", 1.0, 1.2), A("pemuda", "wow", "idle", 2.7, 0.7)] },
  { from: 940, to: 1249, t: [0.9, 1.15, 0.4], hh: 3.0, badge: "OTAK: 2% BERAT — 20% ENERGI",
    cast: [A("mascot", "grin", "cheer", 1.35, 1.3)] },
  { from: 1250, to: 1454, t: [0.9, 1.15, 0.4], hh: 3.0, badge: "TIDAK ADA TOMBOL DIAM",
    cast: [A("mascot", "flat", "idle", 1.35, 1.3), A("warga", "grin", "talk", -0.5, 0.6),
           A("tetangga", "laugh", "talk", 2.9, 0.5), A("anak", "wow", "cheer", 0.05, 1.35, "cap", 0.78)] },
  { from: 1455, to: 1691, t: [0.9, 1.15, 0.4], hh: 3.0, badge: "UJIAN BUKAN LAGI SOAL HAFALAN",
    cast: [A("anak", "grin", "cheer", 1.6, 1.5, "cap", 0.78), A("ibu", "smile", "talk", 0.2, 0.7),
           A("bapak", "smile", "idle", 2.9, 0.6)] },
  { from: 1692, to: 1930, t: [0.9, 1.15, 0.4], hh: 3.0, badge: "100 LAGU + 10 MESIN BARU / MINGGU",
    cast: [A("pemuda", "wow", "point", 0.3, 0.9), A("petugas", "grin", "talk", 2.8, 0.8),
           A("mascot", "grin", "cheer", 1.5, 0.25)] },
  { from: 1931, to: 2159, t: [0.4, 1.15, 0.4], hh: 3.0, badge: "LUPA = FITUR, BUKAN CACAT",
    cast: [A("mascot", "flat", "idle", 1.35, 1.3)] },
  { from: 2160, to: 2439, t: [0.9, 1.15, 0.4], hh: 3.0, badge: "MITOS DARI 1907 — WILLIAM JAMES",
    cast: [A("dokter", "smile", "talk", 0.1, 0.8, "glasses"), A("mascot", "smile", "idle", 2.6, 0.8)] },
  { from: 2440, to: 2681, t: [0, 0.92, 0], hh: 4.05, badge: "KAMU PILIH MEMBUKANYA?",
    cast: [
      A("bapak", "flat", "idle", -3.71, -1.8), A("dokter", "grin", "idle", -1.8, -1.8, "glasses"), A("petugas", "smile", "idle", 0.11, -1.8),
      A("ibu", "laugh", "idle", -1.91, 0), A("warga", "grin", "idle", 0, 0), A("pemuda", "smile", "idle", 1.91, 0),
      A("tetangga", "smile", "idle", -0.11, 1.8), A("mascot", "smile", "wave", 1.8, 1.8), A("anak", "wow", "cheer", 3.71, 1.8, "cap", 0.78),
    ] },
];

export const shotAt = (f: number): number => {
  for (let i = SHOTS.length - 1; i >= 0; i--) if (f >= SHOTS[i].from) return i;
  return 0;
};

/** Camera for frame f: shot target + flat slide along the screen-right
 * world axis (1,0,-1)/sqrt(2); hh may ease (push-in) when hhEnd is set. */
export const camAt = (f: number): { t: [number, number, number]; hh: number } => {
  const s = SHOTS[shotAt(f)];
  const p = Math.min(1, Math.max(0, (f - s.from) / Math.max(1, s.to - s.from)));
  const slide = -0.22 + 0.44 * p;
  const t: [number, number, number] = [
    s.t[0] + slide / Math.SQRT2,
    s.t[1],
    s.t[2] - slide / Math.SQRT2,
  ];
  const hh = s.hhEnd !== undefined ? s.hh + (s.hhEnd - s.hh) * p : s.hh;
  return { t, hh };
};

/** Ground height under a stage position: sidewalk top vs grass. */
export const groundY = (z: number): number => (z >= 0.15 && z <= 2.55 ? 0.12 : 0);

/** Approx full height of a char3d character at scale 1, hair included
 * (the head sphere top is ~2.42; the hair stack reaches ~2.62 — the
 * framing gate must clear the hair, not just the head). */
export const CHAR_H = 2.62;
