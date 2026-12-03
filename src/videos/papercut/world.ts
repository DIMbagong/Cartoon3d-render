// world.ts — "Sumur Tua" papercut: the locked night palette and
// the seeded scene layouts (house rows, tree lines, hill bands).
// Everything is authored on a 900x1480 stage; the visible frame
// is x[90..810], y[100..1380] (60–90 px of bleed on every side
// for the parallax drift). Ground lines sit per shot.
import { pcRng } from "../../library/papercut";

// ---------------- palette (locked) ----------------
// Deep navy/indigo night papers with layered tonal variety —
// never one flat blue. Moon pale cream, warm amber glows,
// ghost-white accents.
export const PAL = {
  skyTop: "#0a1330",
  skyMid: "#101f4b",
  skyLow: "#0a1128",
  hillFar: "#16295e",
  hillMid: "#13234e",
  groundFar: "#1a2c58",
  ground: "#14234a",
  groundNear: "#0d1836",
  silhouette: "#0a1128",
  treeFar: "#142c56",
  treeMid: "#102342",
  treeNear: "#0a1730",
  moonCream: "#f6ead2",
  amber: "#ffb84d",
  ghost: "#e8ecf7",
};

export type HouseSpec = { x: number; y: number; w: number; h: number; seed: number; wall: string; lit: number };
export type TreeSpec = { x: number; y: number; h: number; seed: number; pine?: boolean; tone: string };

// S1 — the village row (mid layer), ground y = 1052 (stage).
export const S1_HOUSES: HouseSpec[] = [
  { x: 96, y: 1052, w: 168, h: 190, seed: 101, wall: "#1d3468", lit: 2 },
  { x: 282, y: 1052, w: 142, h: 158, seed: 102, wall: "#24407a", lit: 1 },
  { x: 660, y: 1052, w: 150, h: 172, seed: 103, wall: "#1a2f63", lit: 2 },
];
// S1 — far silhouette houses on the hill band, ground y = 902.
export const S1_HOUSES_FAR: HouseSpec[] = [
  { x: 130, y: 902, w: 104, h: 108, seed: 111, wall: "#101f45", lit: 1 },
  { x: 560, y: 902, w: 118, h: 122, seed: 112, wall: "#0e1c3e", lit: 1 },
  { x: 700, y: 902, w: 92, h: 96, seed: 113, wall: "#101f45", lit: 1 },
];

// S3 — tree lines flanking the path. Ground (horizon) y = 1000,
// path foreground ground y = 1290.
export const S3_TREES_FAR: TreeSpec[] = [
  { x: 120, y: 1006, h: 210, seed: 201, tone: PAL.treeFar },
  { x: 238, y: 1006, h: 168, seed: 202, pine: true, tone: PAL.treeFar },
  { x: 668, y: 1006, h: 196, seed: 203, tone: PAL.treeFar },
  { x: 782, y: 1006, h: 158, seed: 204, pine: true, tone: PAL.treeFar },
];
export const S3_TREES_MID: TreeSpec[] = [
  { x: 168, y: 1120, h: 300, seed: 211, tone: PAL.treeMid },
  { x: 742, y: 1126, h: 322, seed: 212, tone: PAL.treeMid },
  { x: 66, y: 1150, h: 262, seed: 213, pine: true, tone: PAL.treeMid },
  { x: 842, y: 1156, h: 272, seed: 214, pine: true, tone: PAL.treeMid },
];
export const S3_TREES_NEAR: TreeSpec[] = [
  { x: 30, y: 1330, h: 470, seed: 221, tone: PAL.treeNear },
  { x: 884, y: 1340, h: 500, seed: 222, tone: PAL.treeNear },
];

// S5 — the empty path behind him: tree lines right + far.
export const S5_TREES_FAR: TreeSpec[] = [
  { x: 520, y: 1010, h: 190, seed: 301, tone: PAL.treeFar },
  { x: 640, y: 1010, h: 226, seed: 302, tone: PAL.treeFar },
  { x: 762, y: 1010, h: 176, seed: 303, pine: true, tone: PAL.treeFar },
  { x: 402, y: 1010, h: 150, seed: 304, pine: true, tone: PAL.treeFar },
];
export const S5_TREES_NEAR: TreeSpec[] = [
  { x: 872, y: 1330, h: 520, seed: 311, tone: PAL.treeNear },
  { x: 806, y: 1240, h: 330, seed: 312, tone: PAL.treeMid },
];

// A soft elliptical ground-contact shadow (paper layers sit ON
// the layer behind, they never float).
export const contactShadow = (cx: number, cy: number, rx: number, opacity = 0.4): { cx: number; cy: number; rx: number; ry: number; opacity: number } => ({
  cx, cy, rx, ry: rx * 0.16, opacity,
});

// Deterministic scatter helper for one-off dressing (stones,
// bushes) — returns n specs inside a band.
export const scatter = (seed: number, n: number, x0: number, x1: number, y0: number, y1: number) => {
  const rnd = pcRng(seed);
  return Array.from({ length: n }, () => ({
    x: x0 + rnd() * (x1 - x0), y: y0 + rnd() * (y1 - y0),
    r: 8 + rnd() * 20, seed: Math.floor(rnd() * 10000),
  }));
};
