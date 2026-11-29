// Hand-built vegetation that nature.ts's kit wrappers don't cover: the
// curved palm, the banana tree, a bamboo clump, low-poly rocks, a flower bed
// and grass tufts. All kit-free (plain lam() geometry), base at y=0.
import * as THREE from "three";
import { lam } from "../videos/bridge/build";
import { hashRnd } from "./util";

const shadowed = (g: THREE.Group) => { g.traverse((o) => { o.castShadow = true; o.receiveShadow = true; }); return g; };

/** a drooping frond: a long plane bent by two segments, hung from (x,y,z)
 *  pointing along `ang` (radians around y) and drooping `droop` radians */
const frond = (len: number, wid: number, m: THREE.Material): THREE.Group => {
  const g = new THREE.Group();
  const a = new THREE.Mesh(new THREE.PlaneGeometry(wid, len * 0.55), m);
  a.position.y = len * 0.27; a.rotation.x = -0.5;
  const pivot = new THREE.Group(); pivot.position.y = len * 0.5; pivot.rotation.x = -0.55;
  const b = new THREE.Mesh(new THREE.PlaneGeometry(wid * 0.8, len * 0.5), m);
  b.position.y = len * 0.24; b.rotation.x = -0.35;
  pivot.add(b);
  const inner = new THREE.Group(); inner.rotation.x = Math.PI / 2 - 0.45; // lay the frond outward
  inner.add(a, pivot);
  g.add(inner);
  return g;
};

// ---------------- palm tree ----------------
/** a coconut palm: five trunk segments leaning into a curve, a crown of
 *  drooping fronds and a cluster of coconuts. `lean` bends the crown in +x. */
export const palmTree = (h = 6, opts: { lean?: number; trunkCol?: string; folCol?: string } = {}): THREE.Group => {
  const group = new THREE.Group();
  const lean = opts.lean ?? 0.55;
  const trunkM = lam(`libPalmTrunk|${opts.trunkCol ?? ""}`, () => ({ color: opts.trunkCol ?? "#7a6248" }));
  const segs = 5, segH = h / segs;
  let x = 0, y = 0;
  for (let i = 0; i < segs; i++) {
    const t = i / (segs - 1);
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.13 - t * 0.04, 0.16 - t * 0.04, segH + 0.06, 7), trunkM);
    const nx = lean * (Math.pow((i + 1) / segs, 2) - Math.pow(i / segs, 2)) * 1.6;
    seg.position.set(x + nx / 2, y + segH / 2, 0);
    seg.rotation.z = -Math.atan2(nx, segH);
    x += nx; y += segH;
    group.add(seg);
  }
  const folM = lam(`libPalmFol|${opts.folCol ?? ""}`, () => ({ color: opts.folCol ?? "#2e7d43", side: THREE.DoubleSide }));
  const crown = new THREE.Group(); crown.position.set(x, y, 0);
  for (let i = 0; i < 7; i++) {
    const f = frond(h * 0.34, 0.34, folM);
    f.rotation.y = (i / 7) * Math.PI * 2 + hashRnd(i, 61) * 0.4;
    crown.add(f);
  }
  const nutM = lam("libPalmNut", () => ({ color: "#6e5232" }));
  for (let i = 0; i < 3; i++) {
    const nut = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 7), nutM);
    nut.position.set(Math.cos(i * 2.2) * 0.16, -0.14, Math.sin(i * 2.2) * 0.16);
    crown.add(nut);
  }
  group.add(crown);
  return shadowed(group);
};

// ---------------- banana tree ----------------
/** a banana plant: soft green pseudostem and 5-6 huge drooping leaves */
export const bananaTree = (h = 3.2, opts: { folCol?: string } = {}): THREE.Group => {
  const group = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, h * 0.72, 8),
    lam("libBananaTrunk", () => ({ color: "#7fae56" })));
  trunk.position.y = h * 0.36; group.add(trunk);
  const folM = lam(`libBananaFol|${opts.folCol ?? ""}`, () => ({ color: opts.folCol ?? "#3d9e4d", side: THREE.DoubleSide }));
  for (let i = 0; i < 6; i++) {
    const leaf = frond(h * 0.55, 0.55, folM);
    leaf.position.y = h * 0.72;
    leaf.rotation.y = (i / 6) * Math.PI * 2 + hashRnd(i, 63) * 0.5;
    leaf.rotation.z = (hashRnd(i, 64) - 0.5) * 0.3;
    group.add(leaf);
  }
  return shadowed(group);
};

// ---------------- bamboo clump ----------------
/** a bamboo clump: green poles of varied height with ring bands and little
 *  leaf tufts near the tops */
export const bambooClump = (opts: { n?: number; h?: number; seed?: number } = {}): THREE.Group => {
  const group = new THREE.Group();
  const n = opts.n ?? 7, h = opts.h ?? 5, seed = opts.seed ?? 0;
  const poleM = lam("libBamboo", () => ({ color: "#5da24a" }));
  const bandM = lam("libBambooBand", () => ({ color: "#47853a" }));
  const leafM = lam("libBambooLeaf", () => ({ color: "#3d8e41", side: THREE.DoubleSide }));
  for (let i = 0; i < n; i++) {
    const px = (hashRnd(seed + i, 71) - 0.5) * 0.9, pz = (hashRnd(seed + i, 72) - 0.5) * 0.9;
    const ph = h * (0.7 + hashRnd(seed + i, 73) * 0.45);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, ph, 6), poleM);
    pole.position.set(px, ph / 2, pz);
    pole.rotation.z = (hashRnd(seed + i, 74) - 0.5) * 0.07;
    group.add(pole);
    for (let b = 1; b <= 3; b++) {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.05, 6), bandM);
      band.position.set(px, (ph * b) / 3.4, pz); group.add(band);
    }
    for (let l = 0; l < 3; l++) {
      const tuft = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.2), leafM);
      tuft.position.set(px + (hashRnd(seed + i * 3 + l, 75) - 0.5) * 0.5, ph - 0.15 - l * 0.3, pz + (hashRnd(seed + i * 3 + l, 76) - 0.5) * 0.5);
      tuft.rotation.set(hashRnd(seed + l, 77), hashRnd(seed + i + l, 78) * Math.PI, 0.4);
      group.add(tuft);
    }
  }
  return shadowed(group);
};

// ---------------- rocks ----------------
/** one low-poly rock: a squashed dodecahedron, seeded rotation */
export const rock = (opts: { s?: number; col?: string; seed?: number } = {}): THREE.Group => {
  const group = new THREE.Group();
  const s = opts.s ?? 0.6, seed = opts.seed ?? 0;
  const m = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0),
    lam(`libRock|${opts.col ?? ""}`, () => ({ color: opts.col ?? "#8d8d94" })));
  m.scale.y = 0.68;
  m.position.y = s * 0.34;
  m.rotation.set(hashRnd(seed, 81) * 0.4, hashRnd(seed, 82) * Math.PI, hashRnd(seed, 83) * 0.3);
  group.add(m);
  return shadowed(group);
};

/** a cluster of rocks of falling size, spread over ~2 m */
export const rocks = (opts: { n?: number; seed?: number; col?: string } = {}): THREE.Group => {
  const group = new THREE.Group();
  const n = opts.n ?? 4, seed = opts.seed ?? 0;
  for (let i = 0; i < n; i++) {
    const r = rock({ s: 0.65 - i * 0.11 + hashRnd(seed + i, 84) * 0.15, seed: seed + i, col: opts.col });
    r.position.set((hashRnd(seed + i, 85) - 0.5) * 1.9, 0, (hashRnd(seed + i, 86) - 0.5) * 1.4);
    group.add(r);
  }
  return group;
};

// ---------------- flower bed ----------------
const FLOWER_COLS = ["#e2453c", "#f2a03c", "#e8ddc4", "#c95d9b", "#f2d13c"];
/** a soil patch with seeded flower dots on little stems */
export const flowerBed = (opts: { cols?: string[]; w?: number; d?: number; seed?: number; n?: number } = {}): THREE.Group => {
  const group = new THREE.Group();
  const w = opts.w ?? 2.4, d = opts.d ?? 0.9, seed = opts.seed ?? 0, n = opts.n ?? 14;
  const cols = opts.cols ?? FLOWER_COLS;
  const soil = new THREE.Mesh(new THREE.BoxGeometry(w, 0.14, d), lam("libFlowerSoil", () => ({ color: "#4c3a26" })));
  soil.position.y = 0.07; group.add(soil);
  const stemM = lam("libFlowerStem", () => ({ color: "#3d8e41" }));
  for (let i = 0; i < n; i++) {
    const fx = (hashRnd(seed + i, 91) - 0.5) * (w - 0.3), fz = (hashRnd(seed + i, 92) - 0.5) * (d - 0.25);
    const fh = 0.3 + hashRnd(seed + i, 93) * 0.25;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, fh, 5), stemM);
    stem.position.set(fx, 0.14 + fh / 2, fz); group.add(stem);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 7),
      lam(`libFlower|${cols[i % cols.length]}`, () => ({ color: cols[i % cols.length] })));
    head.position.set(fx, 0.16 + fh, fz); group.add(head);
  }
  return shadowed(group);
};

// ---------------- grass tufts ----------------
/** a patch of grass: crossed green planes in seeded tufts over ~2.4 m */
export const grassTufts = (opts: { n?: number; seed?: number; col?: string; spread?: number } = {}): THREE.Group => {
  const group = new THREE.Group();
  const n = opts.n ?? 12, seed = opts.seed ?? 0, spread = opts.spread ?? 2.4;
  const m = lam(`libGrass|${opts.col ?? ""}`, () => ({ color: opts.col ?? "#4a8e3d", side: THREE.DoubleSide }));
  for (let i = 0; i < n; i++) {
    const tx = (hashRnd(seed + i, 95) - 0.5) * spread, tz = (hashRnd(seed + i, 96) - 0.5) * spread;
    const th = 0.32 + hashRnd(seed + i, 97) * 0.25;
    for (const ry of [0, Math.PI / 2]) {
      const blade = new THREE.Mesh(new THREE.PlaneGeometry(0.34, th), m);
      blade.position.set(tx, th / 2, tz);
      blade.rotation.y = ry + hashRnd(seed + i, 98) * 0.6;
      group.add(blade);
    }
  }
  return group;
};
