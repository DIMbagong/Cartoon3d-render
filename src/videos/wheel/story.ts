// "Bagaimana Jika Roda Tidak Pernah Ditemukan?" — a What If Sejarah short
// in the LOCKED isometric style (true orthographic camera on the (1,1,1)
// axis, tone NEUTRAL + day grade only), 9:16 Shorts. Timed to the measured
// voice (production-wheel/audio/starts.json; platform TTS MAI_03, two big
// calls, no stretch). Structure: titik belok -> rantai dampak -> hari ini
// -> putaran penutup.
// Line starts (s): L1 0.00, L2 8.34, L3 18.35, L4 26.14, L5 34.46, L6 41.89,
// L7 52.41, L8 63.10, L9 73.86, L10 84.53, L11 94.79, L12 104.80, L13 113.75;
// voice ends 120.60, total 121.0 s.
export const FPS = 30;
export const TOTAL = 3630; // 121.0 s @ 30 fps
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const wrap = (v: number, lo: number, hi: number) => { const m = (v - lo) % (hi - lo); return lo + (m < 0 ? m + (hi - lo) : m); };
const bob = (f: number, ph: number) => Math.abs(Math.sin(f * 0.32 + ph)) * 0.055;

// ---------------- shots (one per narration line) ----------------
export type ShotDef = { id: number; a: number; b: number };
export const SHOTS: ShotDef[] = [
  { id: 1,  a: 0,    b: 250  },  // L1  hook: the modern city, everything on wheels
  { id: 2,  a: 250,  b: 550  },  // L2  titik belok: Mesopotamia, the potter's wheel spins
  { id: 3,  a: 550,  b: 784  },  // L3  divergensi: the wheel is never made — bare table
  { id: 4,  a: 784,  b: 1034 },  // L4  jangkar nyata: Maya/Aztec/Inca cities, no carts
  { id: 5,  a: 1034, b: 1257 },  // L5  the wheel stays a children's toy
  { id: 6,  a: 1257, b: 1572 },  // L6  rantai angkutan: porters, sledges, boats, river cities
  { id: 7,  a: 1572, b: 1893 },  // L7  rantai turunan: no pulley/gear — rope crews haul stone
  { id: 8,  a: 1893, b: 2216 },  // L8  rantai waktu: sun + water clock, no mechanical clock
  { id: 9,  a: 2216, b: 2536 },  // L9  rantai mesin: the mill mount stands empty, nothing turns
  { id: 10, a: 2536, b: 2844 },  // L10 hari ini: the same city, but no vehicles at all
  { id: 11, a: 2844, b: 3144 },  // L11 jarak: one porter walks the long road between villages
  { id: 12, a: 3144, b: 3413 },  // L12 putaran: a disc + an axle = civilisation's play button
  { id: 13, a: 3413, b: TOTAL }, // L13 penutup: mascot + the hero disc, closing question
];
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];

// ---------------- world layout (shared by world.ts, cast.ts, projector) --
export const CITY_C: V3 = [-38, 0, -28];
export const POTTER_AT: V3 = [16, 0, 16];
export const PYR_BIG_AT: V3 = [-34, 0, 40];
export const PYR_SMALL_AT: V3 = [-4, 0, 54];
export const TOY_AT: V3 = [-24, 0, 28];
export const CLOCK_AT: V3 = [14, 0, -40];
export const MILL_AT: V3 = [20, 0, -60];
export const RIVER_X = 34; // river strip centre (x 27..41)

// ---------------- camera keys (target + ortho half-height) ----------------
export type CamKey = { f: number; t: V3; hh: number };
export const CAMKEYS: CamKey[] = [
  { f: 0,    t: [-38, 1, -28], hh: 17 },   // S1 city wide, slide east
  { f: 250,  t: [-31, 1, -23], hh: 15 },
  { f: 250,  t: [16, 1, 16],   hh: 8 },    // S2 potter (hard cut re-targets)
  { f: 550,  t: [16.5, 1, 15], hh: 7.5 },
  { f: 550,  t: [16, 1, 16],   hh: 7 },    // S3 bare table, slow push
  { f: 784,  t: [16, 1, 16],   hh: 6.5 },
  { f: 784,  t: [-26, 3, 37],  hh: 18 },   // S4 pyramids panorama
  { f: 1034, t: [-27, 3, 38],  hh: 17 },
  { f: 1034, t: [-24, 1, 28],  hh: 8 },    // S5 the toy
  { f: 1257, t: [-22, 1, 29],  hh: 7.5 },
  { f: 1257, t: [26, 1, -18],  hh: 15 },   // S6 river city, slide along the bank
  { f: 1572, t: [26, 1, -25],  hh: 14 },
  { f: 1572, t: [-5, 2, 57.5], hh: 13.5 }, // S7 construction ramp
  { f: 1893, t: [-5, 2, 57],   hh: 12.5 },
  { f: 1893, t: [14, 1, -40],  hh: 8.5 },  // S8 water-clock plaza
  { f: 2216, t: [14, 1, -40],  hh: 8 },
  { f: 2216, t: [19, 1.5, -59], hh: 11 },  // S9 the empty mill mount
  { f: 2536, t: [19, 1.5, -59], hh: 10.5 },
  { f: 2536, t: [-38, 1, -28], hh: 17 },   // S10 city again — no wheels
  { f: 2844, t: [-31, 1, -23], hh: 15 },
  { f: 2844, t: [26, 1, -2],   hh: 13 },   // S11 journey (target tracks the porter)
  { f: 3144, t: [-30, 1, -2],  hh: 13 },
  { f: 3144, t: [16, 1, 16],   hh: 7 },    // S12 hero disc
  { f: 3413, t: [16, 1, 16],   hh: 6 },
  { f: 3413, t: [16, 1, 16],   hh: 7.5 },  // S13 mascot + disc
  { f: 3630, t: [16, 1, 16],   hh: 7.5 },
];
export const camFromKeys = (keys: CamKey[], f: number): { t: V3; hh: number } => {
  let i = 0;
  while (i < keys.length - 2 && f >= keys[i + 1].f) i++;
  const a = keys[i], b = keys[i + 1];
  const u = smooth((f - a.f) / Math.max(1, b.f - a.f));
  return {
    t: [lerp(a.t[0], b.t[0], u), lerp(a.t[1], b.t[1], u), lerp(a.t[2], b.t[2], u)],
    hh: lerp(a.hh, b.hh, u),
  };
};
export const camAt = (f: number) => camFromKeys(CAMKEYS, f);

// ---------------- motion helpers (frame-exact, shared everywhere) --------
// city traffic (S1 only): three cars + two motors on the cross roads
export const carPos = (i: number, f: number): { p: V3; rotY: number } => {
  const [cx, , cz] = CITY_C;
  if (i === 0) { const x = wrap(-70 + f * 0.34, -70, -6); return { p: [x, 0, cz - 1.8], rotY: 0 }; }
  if (i === 1) { const z = wrap(-58 + f * 0.30, -58, 2); return { p: [cx - 1.8, 0, z], rotY: -Math.PI / 2 }; }
  const x = wrap(-8 - f * 0.27, -70, -6); return { p: [x, 0, cz + 1.8], rotY: Math.PI };
};
export const motorPos = (i: number, f: number): { p: V3; rotY: number } => {
  const [cx, , cz] = CITY_C;
  if (i === 0) { const z = wrap(0 - f * 0.38, -58, 2); return { p: [cx + 1.8, 0, z], rotY: Math.PI / 2 }; }
  const x = wrap(-68 + f * 0.42, -68, -8); return { p: [x, 0, cz + 3.4], rotY: 0 };
};
// river boats: [x, y, z] + heading sign; boat 2 carries the boatman
export const boatPos = (i: number, f: number): { p: V3; dir: 1 | -1 } => {
  if (i === 0) { const z = wrap(-75 + f * 0.055, -78, 78); return { p: [31, -0.1 + Math.sin(f * 0.05) * 0.05, z], dir: 1 }; }
  if (i === 1) { const z = wrap(60 - f * 0.048, -78, 78); return { p: [37.5, -0.1 + Math.sin(f * 0.04 + 2) * 0.05, z], dir: -1 }; }
  // retimed so the loaded boat crosses the S6 camera window (z -30..-17)
  const z = wrap(-30 + (f - 1257) * 0.042, -78, 78); return { p: [34, -0.08 + Math.sin(f * 0.045 + 4) * 0.05, z], dir: 1 };
};
// bank sledges (S6): sledge i runs the west-bank path (x 24.5) along z
export const sledgePos = (i: number, f: number): { z: number; dir: 1 | -1 } => {
  if (i === 0) { const z = wrap(-38 + f * 0.075, -38, -8); return { z, dir: 1 }; }
  const z = wrap(-16 - f * 0.065, -38, -8); return { z, dir: -1 };
};
export const sledgeCrewPos = (i: number, k: number, f: number): V3 => {
  const { z, dir } = sledgePos(i, f);
  const zz = z + dir * (2.1 + k * 0.95);
  return [24.5 + (k === 0 ? -0.35 : 0.35), bob(f, i * 3 + k * 1.7), zz];
};
// pyramid plaza porters (S4/S5): a file carrying crates across the plaza
export const plazaPorterPos = (i: number, f: number): V3 => {
  const x = wrap(-42 + f * 0.085 + i * 6.4, -42, -10);
  return [x, bob(f, i * 2.1), 30.5 + (i % 2) * 1.6];
};
// construction block on the ramp (S7): two hauls per shot, u in [0,1]
export const blockU = (f: number) => ((f - 1572) % 160) / 160;
export const blockPos = (f: number): V3 => {
  const u = blockU(f);
  // ramp surface runs (z 66.2, y 0) -> (z 59.8, y 3.1); the block rides it
  // up to z 61 and is then reset for the next haul
  return [PYR_SMALL_AT[0], 0.9 + 2.5 * u, PYR_SMALL_AT[2] + 12.2 - 5.2 * u];
};
// mill workers (S9): door <-> sack pile ping-pong
export const millWorkerPos = (k: number, f: number): V3 => {
  const ph = (f * 0.006 + k * 0.5) % 1;
  const u = ph < 0.5 ? ph * 2 : 2 - ph * 2;
  const x = lerp(24.5, 17.5, u), z = lerp(-56.5, -51.5, u);
  return [x, bob(f, k * 2.4), z];
};
// city porters (S10): six carriers on the cross roads
export const cityPorterPos = (i: number, f: number): V3 => {
  const [cx, , cz] = CITY_C;
  const sp = 0.085 + (i % 3) * 0.012;
  if (i < 3) { const x = wrap(-60 + f * sp + i * 13, -60, -16); return [x, bob(f, i * 1.9), cz - 3.2 + (i % 2) * 6.4]; }
  const z = wrap(-52 + f * sp + (i - 3) * 13, -52, -8);
  return [cx - 3.4 + (i % 2) * 6.8, bob(f, i * 2.6), z];
};
// the lone journey porter (S11): bridge -> open country -> far village
export const journeyPorterPos = (f: number): V3 => {
  const u = clamp01((f - 2844) / 300);
  const x = lerp(30, -34, u);
  return [x, bob(f, 0.7), -2 + Math.sin(u * 9) * 0.8];
};
