// "Kenapa Pesawat Tidak Pernah Bertabrakan Satu Sama Lain?" — a 16:9
// explainer in the LOCKED isometric style (true orthographic camera on the
// (1,1,1) axis, tone NEUTRAL + day grade only). Timed to the measured voice
// (production-planes/audio/starts.json; platform TTS MAI_03, no stretch).
// Line starts (s): L1 0.00, L2 7.11, L3 12.26, L4 18.37, L5 24.52, L6 31.15,
// L7 38.70, L8 46.89, L9 53.84, L10 63.11, L11 70.50, L12 77.41, L13 85.00,
// L14 92.15; voice ends 101.99, total 102.4 s.
export const FPS = 30;
export const TOTAL = 3072; // 102.4 s @ 30 fps
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;

// cruise levels (world units ≈ altitude bands)
export const LEVELS = [16, 22, 28];
export const TOWER_AT: V3 = [-20, 0, 10];

// ---------------- shots (one per line group) ----------------
export type ShotDef = { id: number; a: number; b: number };
export const SHOTS: ShotDef[] = [
  { id: 1,  a: 0,    b: 213  },  // L1      wide: 9 planes crossing on 3 levels
  { id: 2,  a: 213,  b: 368  },  // L2      pan across the lanes + flight-count badge
  { id: 3,  a: 368,  b: 736  },  // L3–L4   airways fade in; hero changes lane with permission
  { id: 4,  a: 736,  b: 1161 },  // L5–L6   altitude slabs; east odd / west even levels
  { id: 5,  a: 1161, b: 1407 },  // L7      down to the tower: radar sweep
  { id: 6,  a: 1407, b: 1615 },  // L8      ADS-B: every plane pulses + dotted trails
  { id: 7,  a: 1615, b: 1893 },  // L9      separation boxes that never touch
  { id: 8,  a: 1893, b: 2322 },  // L10–L11 TCAS: red alert, then one climbs, one descends
  { id: 9,  a: 2322, b: 2550 },  // L12     2002: the golden rule (sombre overlay)
  { id: 10, a: 2550, b: TOTAL }, // L13–L14 wide again + the little plane without the kit
];
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];

// line start frames (for the world: TCAS divergence begins at L11)
export const L11_FRAME = 2115;
export const LANE_CHANGE_A = 551, LANE_CHANGE_B = 736; // L4: hero plane arcs to a parallel lane

// ---------------- vertical (9:16) camera table ----------------
// PlanesVert720 renders the SAME world/story for portrait. The ortho
// half-width shrinks to hh * 9/16 (vs hh * 16/9), so every shot re-targets
// its subject and most shots open the frustum up; shot timing is unchanged.
// Notes per key live in scripts/project-planesvert.mjs (the analytic check).
export type CamKey = { f: number; t: V3; hh: number };
export const CAMKEYS_VERT: CamKey[] = [
  { f: 0,    t: [-4, 19, 4],    hh: 36 }, // S1 wide: 3 levels stacked, tower just inside
  { f: 213,  t: [0, 22, 10],    hh: 34 }, // S2: pan A3's column -> A5's column (the two planes on stage this beat)
  { f: 300,  t: [-24, 21, -14], hh: 34 },
  { f: 368,  t: [-26, 23, -5],  hh: 31 }, // S3: midpoint of tower <-> hero (near-vertical on screen)
  { f: 736,  t: [-13, 20, 2],   hh: 27 }, // S3 end / S4 begins
  { f: 1000, t: [-14, 20, -38], hh: 27 }, // S4: hold on the level-22 lane (A4 centred ~f950), then dive to the tower
  { f: 1161, t: [-16, 9, 8],    hh: 20 }, // S5 tower close-up
  { f: 1340, t: [-16, 9, 8],    hh: 20 },
  { f: 1407, t: [0, 21, 0],     hh: 36 }, // S6 ADS-B pulses
  { f: 1615, t: [5, 25, -1],    hh: 47 }, // S7: hh 47 + span-centred target so both 28-unit boxes fit at the crossing (f~1755)
  { f: 1800, t: [5, 24, -1],    hh: 47 },
  { f: 1893, t: [3, 22, -3],    hh: 24 }, // S8: the pair's convergence point
  { f: 2115, t: [3, 22, -3],    hh: 22 }, // S8 alert hold
  { f: 2260, t: [24, 22, -24],  hh: 22 }, // S8: tracked midpoint as the pair separates (vertical split)
  { f: 2322, t: [0, 21, 0],     hh: 28 }, // S9 sombre beat (badges carry it)
  { f: 2550, t: [-20, 16, 10],  hh: 38 }, // S10: airport corner + tower + prop lane
  { f: 3072, t: [-20, 16, 10],  hh: 44 }, // S10 slow zoom-out
];
export const camFromKeys = (keys: CamKey[], f: number): { t: V3; hh: number } => {
  let i = 0;
  while (i < keys.length - 2 && f >= keys[i + 1].f) i++;
  const a = keys[i], b = keys[i + 1];
  const u = smooth((f - a.f) / Math.max(1, b.f - a.f));
  return {
    t: [
      a.t[0] + (b.t[0] - a.t[0]) * u,
      a.t[1] + (b.t[1] - a.t[1]) * u,
      a.t[2] + (b.t[2] - a.t[2]) * u,
    ],
    hh: a.hh + (b.hh - a.hh) * u,
  };
};
