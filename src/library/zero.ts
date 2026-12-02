// The long road to zero — reusable builders for the counting
// universe: the tools humans used BEFORE zero was a number (tally
// sticks, Roman stone tablets, the abacus, the Indian dust board
// with its bindu dot), the hero prop itself (a glowing ring 0),
// and the modern descendants (coordinate axes that need an origin,
// the binary wall of 0s and 1s, palm-leaf manuscripts). Built for
// "Bagaimana Jika Angka Nol Tidak Pernah Ditemukan?" (Zero720,
// 2026-12-02) and kept here so future productions reuse them.
//
// Conventions (same as the rest of the library): groups are staged
// with their origin at floor level unless noted; animation is a
// pure function of time (seeded rng only, never Math.random);
// rigs expose the parts a world needs to animate (beads, the dot,
// the origin marker, the zero cells) instead of hiding them.
import * as THREE from "three";
import { glassPrng, makeHalo } from "./glass";

const std = (color: number, roughness: number, metalness = 0, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

const box = (w: number, h: number, d: number, mat: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
};
const cyl = (rt: number, rb: number, h: number, mat: THREE.Material, seg = 14): THREE.Mesh => {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
};

// ---------------- the abacus ----------------
export type AbacusRig = {
  group: THREE.Group;
  /** every bead mesh, row by row (top row first) — slide them
   * along x in group space to animate the counting */
  beads: THREE.Mesh[][];
  /** the inner width a bead can travel (group units) */
  travel: number;
};

/** A wooden counting frame: two posts, top/bottom rails, a divider
 * beam, and rows of sliding beads (5 below the beam, 2 above —
 * soroban manners). Origin at the floor centre; the frame faces
 * +Z. Beads start in seeded positions; the world slides them. */
export const makeAbacus = (opts: { w?: number; h?: number; rows?: number; seed?: number; woodCol?: number; beadCol?: number } = {}): AbacusRig => {
  const W = opts.w ?? 1.5, H = opts.h ?? 1.05, rows = opts.rows ?? 5;
  const wood = std(opts.woodCol ?? 0x6e5232, 0.7, 0.05);
  const woodD = std(0x4f3a22, 0.75, 0.05);
  const beadM = std(opts.beadCol ?? 0xa03a2a, 0.4, 0.15);
  const beadM2 = std(0xc9852e, 0.4, 0.15);
  const g = new THREE.Group();
  const postW = 0.07;
  [-1, 1].forEach((s) => g.add(box(postW, H, 0.07, wood, s * (W / 2 - postW / 2), H / 2, 0)));
  g.add(box(W, 0.07, 0.07, wood, 0, H - 0.035, 0));
  g.add(box(W, 0.07, 0.07, wood, 0, 0.035, 0));
  const beamY = H * 0.68;
  g.add(box(W - postW, 0.055, 0.06, woodD, 0, beamY, 0));
  const rodM = std(0x8a8d90, 0.35, 0.8);
  const rnd = glassPrng(opts.seed ?? 628);
  const beads: THREE.Mesh[][] = [];
  const travel = W - postW * 2 - 0.3;
  const colX = (i: number) => -travel / 2 + (i / Math.max(1, rows - 1)) * travel;
  // rods run vertically in a real abacus; here the classic school
  // frame: horizontal rods, beads slide along x per column pair.
  // We build VERTICAL rods (columns), beads slide along y — the
  // recognisable soroban silhouette.
  for (let c = 0; c < rows; c++) {
    const x = colX(c);
    const rod = cyl(0.012, 0.012, H - 0.14, rodM, 8);
    rod.rotation.x = 0;
    rod.position.set(x, H / 2, 0);
    rod.userData.noShadow = true;
    g.add(rod);
    const col: THREE.Mesh[] = [];
    // 5 beads below the beam, 2 above
    for (let i = 0; i < 5; i++) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 9), i % 2 ? beadM : beadM2);
      b.scale.y = 0.72;
      b.castShadow = true;
      b.position.set(x, 0.14 + i * 0.105 + rnd() * 0.012, 0);
      col.push(b);
      g.add(b);
    }
    for (let i = 0; i < 2; i++) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 9), i % 2 ? beadM2 : beadM);
      b.scale.y = 0.72;
      b.castShadow = true;
      b.position.set(x, beamY + 0.1 + i * 0.105, 0);
      col.push(b);
      g.add(b);
    }
    beads.push(col);
  }
  return { group: g, beads, travel };
};

// ---------------- tally sticks ----------------
/** A bundle of notched tally sticks leaning in a clay pot / tied
 * with cord: the oldest counting record there is. Notches are
 * dark grooves suggested by thin dark bands across each stick.
 * Origin at floor centre. */
export const makeTallyBundle = (opts: { n?: number; h?: number; seed?: number; potCol?: number } = {}): THREE.Group => {
  const n = opts.n ?? 7, H = opts.h ?? 0.95;
  const rnd = glassPrng(opts.seed ?? 41);
  const g = new THREE.Group();
  const stickM = std(0xb08d5a, 0.8, 0);
  const stickD = std(0x8a6a42, 0.85, 0);
  const notchM = std(0x4a3826, 0.9, 0);
  const pot = cyl(0.16, 0.12, 0.3, std(opts.potCol ?? 0x9a5a3a, 0.85, 0), 14);
  pot.position.y = 0.15;
  g.add(pot);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.02, 6, 18), std(0x7a4630, 0.85, 0));
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.3;
  rim.castShadow = true;
  g.add(rim);
  for (let i = 0; i < n; i++) {
    const stick = new THREE.Group();
    const len = H * (0.85 + rnd() * 0.3);
    const body = cyl(0.02, 0.024, len, i % 2 ? stickM : stickD, 8);
    body.position.y = len / 2;
    stick.add(body);
    const notches = 2 + Math.floor(rnd() * 4);
    for (let k = 0; k < notches; k++) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.0215, 0.004, 4, 10), notchM);
      band.rotation.x = Math.PI / 2;
      band.position.y = len * (0.45 + k * 0.12);
      band.userData.noShadow = true;
      stick.add(band);
    }
    const a = (i / n) * Math.PI * 2 + rnd() * 0.5;
    stick.position.set(Math.cos(a) * 0.06, 0.24, Math.sin(a) * 0.06);
    stick.rotation.set((rnd() - 0.5) * 0.34, 0, (rnd() - 0.5) * 0.34);
    g.add(stick);
  }
  return g;
};

// ---------------- the Roman stone tablet ----------------
/** A carved stone slab bearing Roman numerals: the glyphs are
 * thin dark bars (I, V, X, M shapes) standing just proud of the
 * face — readable as "MMXXVI" at a glance, abstract up close.
 * Origin at floor centre; the inscribed face looks +Z. `text`
 * picks the glyph rows from a tiny built-in stroke font. */
export const makeStoneTablet = (opts: { w?: number; h?: number; text?: string; stoneCol?: number; seed?: number } = {}): THREE.Group => {
  const W = opts.w ?? 1.1, H = opts.h ?? 1.5;
  const stone = std(opts.stoneCol ?? 0xb0a58e, 0.95, 0);
  const stoneD = std(0x8f8672, 0.95, 0);
  const glyphM = std(0x5d5648, 0.9, 0);
  const g = new THREE.Group();
  const slab = box(W, H, 0.12, stone, 0, H / 2, 0);
  g.add(slab);
  g.add(box(W + 0.1, 0.09, 0.18, stoneD, 0, H + 0.03, 0));
  g.add(box(W + 0.14, 0.1, 0.22, stoneD, 0, 0.05, 0));
  // stroke font: each glyph = list of [x0,y0,x1,y1] strokes in a
  // 0.6 x 1 cell; strokes become thin boxes on the face.
  const FONT: Record<string, [number, number, number, number][]> = {
    I: [[0.3, 0, 0.3, 1]],
    V: [[0.05, 1, 0.3, 0], [0.3, 0, 0.55, 1]],
    X: [[0.05, 0, 0.55, 1], [0.05, 1, 0.55, 0]],
    M: [[0.02, 0, 0.02, 1], [0.02, 1, 0.3, 0.35], [0.3, 0.35, 0.58, 1], [0.58, 1, 0.58, 0]],
    L: [[0.1, 0, 0.1, 1], [0.1, 0, 0.5, 0]],
    C: [[0.55, 0.85, 0.2, 1], [0.2, 1, 0.08, 0.5], [0.08, 0.5, 0.2, 0], [0.2, 0, 0.55, 0.15]],
    D: [[0.08, 0, 0.08, 1], [0.08, 1, 0.45, 0.8], [0.45, 0.8, 0.45, 0.2], [0.45, 0.2, 0.08, 0]],
  };
  const text = (opts.text ?? "MMXXVI").toUpperCase();
  const cellW = Math.min(0.17, (W - 0.2) / Math.max(1, text.length));
  const cellH = cellW * 1.55;
  const yBase = H * 0.56;
  const stroke = (x0: number, y0: number, x1: number, y1: number, ox: number) => {
    const dx = x1 - x0, dy = y1 - y0;
    const len = Math.sqrt(dx * dx + dy * dy) * cellH;
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.028, len, 0.02), glyphM);
    m.position.set(ox + (x0 + x1) / 2 * cellW * (cellH / cellW) * 0.62, yBase + (y0 + y1) / 2 * cellH, 0.065);
    m.rotation.z = Math.atan2(dy, dx) - Math.PI / 2;
    m.userData.noShadow = true;
    g.add(m);
  };
  [...text].forEach((ch, i) => {
    const strokes = FONT[ch];
    if (!strokes) return;
    const ox = -((text.length - 1) * cellW) / 2 + i * cellW - cellW * 0.19;
    strokes.forEach(([x0, y0, x1, y1]) => stroke(x0, y0, x1, y1, ox));
  });
  // a second, fainter row of tallies carved below
  const rnd = glassPrng(opts.seed ?? 7);
  for (let i = 0; i < 9; i++) {
    const bar = box(0.025, 0.16, 0.02, glyphM, -0.36 + i * 0.09, H * 0.3, 0.065);
    bar.userData.noShadow = true;
    if (rnd() > 0.4) g.add(bar);
  }
  return g;
};

// ---------------- the dust board + bindu dot ----------------
export type DustBoardRig = {
  group: THREE.Group;
  /** the bindu dot (a small dark disc lying on the sand) */
  dot: THREE.Mesh;
  dotMat: THREE.MeshStandardMaterial;
  /** the ring the dot becomes in 628 — starts invisible
   * (scale ~0), the world grows it on the turning-point beat */
  ring: THREE.Mesh;
  ringMat: THREE.MeshStandardMaterial;
  /** y of the sand surface in group space */
  sandY: number;
};

/** An Indian dust board (patī): a low wooden tray of pale sand on
 * short legs, counting figures scratched in as faint groove lines,
 * and the BINDU — a small dot marking the empty place. The rig
 * carries both the dot and its future ring form so the world can
 * run the 628 transformation. Origin at floor centre; the board
 * top faces up, its long side faces +Z. */
export const makeDustBoard = (opts: { w?: number; d?: number; seed?: number } = {}): DustBoardRig => {
  const W = opts.w ?? 1.7, D = opts.d ?? 1.05;
  const wood = std(0x6e5232, 0.75, 0.05);
  const woodD = std(0x4f3a22, 0.8, 0.05);
  const sandM = std(0xdcc49a, 1, 0);
  const g = new THREE.Group();
  const trayY = 0.42;
  [-1, 1].forEach((sx) => [-1, 1].forEach((sz) =>
    g.add(box(0.07, trayY, 0.07, woodD, sx * (W / 2 - 0.08), trayY / 2, sz * (D / 2 - 0.08)))));
  g.add(box(W, 0.06, D, wood, 0, trayY, 0));
  const sand = box(W - 0.14, 0.03, D - 0.14, sandM, 0, trayY + 0.035, 0);
  sand.castShadow = false;
  g.add(sand);
  const sandY = trayY + 0.05;
  // tray lips
  g.add(box(W, 0.07, 0.05, wood, 0, trayY + 0.05, D / 2 - 0.025));
  g.add(box(W, 0.07, 0.05, wood, 0, trayY + 0.05, -D / 2 + 0.025));
  // scratched counting grooves: faint dark strokes in the sand —
  // two rows of digit-ish marks, the last cell EMPTY but for the dot
  const grooveM = std(0xa8895c, 1, 0);
  const rnd = glassPrng(opts.seed ?? 99);
  for (let r = 0; r < 2; r++) {
    for (let i = 0; i < 4; i++) {
      if (r === 0 && i === 3) continue; // the empty place
      const gx = -W / 2 + 0.32 + i * 0.36;
      const gz = -0.2 + r * 0.4;
      const strokes = 1 + Math.floor(rnd() * 3);
      for (let s = 0; s < strokes; s++) {
        const seg = box(0.02, 0.006, 0.13 + rnd() * 0.06, grooveM, gx + (rnd() - 0.5) * 0.08, sandY + 0.004, gz + (rnd() - 0.5) * 0.08);
        seg.rotation.y = rnd() * 1.2 - 0.6;
        seg.castShadow = false;
        seg.userData.noShadow = true;
        g.add(seg);
      }
    }
  }
  // THE BINDU: a small dark dot in the empty cell
  const dotMat = std(0x3a2c1c, 0.9, 0);
  const dot = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.016, 14), dotMat);
  dot.position.set(-W / 2 + 0.32 + 3 * 0.36, sandY + 0.008, -0.2);
  dot.userData.noShadow = true;
  g.add(dot);
  // its 628 form: a ring standing in the same cell
  const ringMat = std(0xffc23e, 0.3, 0.4, { emissive: 0xffa018, emissiveIntensity: 0 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.02, 10, 26), ringMat);
  ring.position.set(dot.position.x, sandY + 0.085, -0.2);
  ring.scale.setScalar(0.001);
  ring.userData.noShadow = true;
  g.add(ring);
  return { group: g, dot, dotMat, ring, ringMat, sandY };
};

// ---------------- the hero: the Zero Ring ----------------
export type ZeroRingRig = {
  group: THREE.Group;
  ring: THREE.Mesh;
  ringMat: THREE.MeshStandardMaterial;
  halo: THREE.Sprite;
  /** outer radius of the ring in group units */
  radius: number;
};

/** THE zero: a great ring standing upright, gold-lit, with a soft
 * halo breathing behind it. The hero prop of the whole format —
 * covers, turning points, payoffs, bookends. Origin at floor
 * centre; the ring's face looks +Z; its centre rides at `radius`
 * height so the ring rests on the ground like a monument. */
export const makeZeroRing = (opts: { radius?: number; tube?: number; color?: number; glow?: number; emissive?: number; plinth?: boolean } = {}): ZeroRingRig => {
  const R = opts.radius ?? 1.6;
  const tube = opts.tube ?? R * 0.13;
  const col = opts.color ?? 0xd9a441;
  const ringMat = std(col, 0.32, 0.55, { emissive: opts.emissive ?? 0xff9d1e, emissiveIntensity: opts.glow ?? 0.55 });
  const g = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(R, tube, 18, 64), ringMat);
  ring.position.y = R + tube * 0.4;
  ring.castShadow = true;
  g.add(ring);
  // a plinth it stands on: two feet + a low step (skip it for
  // floating rings — a hovering plinth reads as a defect)
  if (opts.plinth !== false) {
    const stone = std(0x8f8672, 0.9, 0);
    g.add(box(R * 0.9, 0.14, 0.5, stone, 0, 0.07, 0));
    [-1, 1].forEach((s) => {
      const foot = box(0.22, tube * 1.5, 0.34, std(0x6e6252, 0.85, 0), s * R * 0.32, tube * 0.6, 0);
      g.add(foot);
    });
  }
  const halo = makeHalo(opts.emissive ?? 0xffb84e, R * 3.1, 0.34);
  halo.position.set(0, R + tube * 0.4, -0.4);
  g.add(halo);
  return { group: g, ring, ringMat, halo, radius: R };
};

// ---------------- the palm-leaf manuscript ----------------
/** A palm-leaf manuscript (pothi): a stack of long inscribed
 * leaves between two wooden covers, bound by a cord through the
 * middle — Brahmagupta's and al-Khwarizmi's medium. A few leaves
 * fan out of the top, their lines suggested by faint grooves.
 * Origin at the bottom centre; leaves run along X. */
export const makeManuscript = (opts: { w?: number; leaves?: number; seed?: number; coverCol?: number } = {}): THREE.Group => {
  const W = opts.w ?? 0.95, n = opts.leaves ?? 9;
  const rnd = glassPrng(opts.seed ?? 825);
  const g = new THREE.Group();
  const coverM = std(opts.coverCol ?? 0x7a4a2a, 0.7, 0.05);
  const leafM = std(0xd9bd8a, 0.95, 0);
  const leafD = std(0xc4a878, 0.95, 0);
  const grooveM = std(0x9a7c50, 1, 0);
  const leafH = 0.016;
  g.add(box(W + 0.06, 0.03, 0.34, coverM, 0, 0.015, 0));
  for (let i = 0; i < n; i++) {
    const leaf = box(W, leafH, 0.3, i % 2 ? leafM : leafD, (rnd() - 0.5) * 0.02, 0.03 + leafH / 2 + i * leafH, (rnd() - 0.5) * 0.015);
    leaf.rotation.y = (rnd() - 0.5) * 0.03;
    g.add(leaf);
    // groove lines on the topmost leaves
    if (i >= n - 2) {
      for (let s = 0; s < 3; s++) {
        const seg = box(0.1 + rnd() * 0.16, 0.004, 0.018, grooveM, -W / 2 + 0.14 + s * 0.28 + rnd() * 0.05, 0.032 + i * leafH + leafH / 2, (rnd() - 0.5) * 0.14);
        seg.castShadow = false;
        seg.userData.noShadow = true;
        g.add(seg);
      }
    }
  }
  const topY = 0.03 + n * leafH;
  g.add(box(W + 0.06, 0.03, 0.34, coverM, 0, topY + 0.015, 0));
  // two fanned leaves escaping the top
  [-0.14, 0.1].forEach((rz, i) => {
    const fan = box(W * 0.92, 0.012, 0.29, leafM, 0.02 * (i ? -1 : 1), topY + 0.05 + i * 0.012, 0);
    fan.rotation.z = rz;
    fan.rotation.y = (i ? -1 : 1) * 0.08;
    g.add(fan);
  });
  // the binding cord through the middle
  const cord = cyl(0.012, 0.012, topY + 0.09, std(0x8c2f26, 0.8, 0), 8);
  cord.position.set(-W * 0.28, (topY + 0.06) / 2, 0);
  g.add(cord);
  const cord2 = cyl(0.012, 0.012, topY + 0.09, std(0x8c2f26, 0.8, 0), 8);
  cord2.position.set(W * 0.28, (topY + 0.06) / 2, 0);
  g.add(cord2);
  return g;
};

// ---------------- coordinate axes + origin ----------------
export type AxesGridRig = {
  group: THREE.Group;
  /** the origin marker (sphere + ring) — hide it and the graph
   * has no beginning: the hypothetical shot's whole point */
  origin: THREE.Group;
  originMat: THREE.MeshStandardMaterial;
  /** a graph line that starts at the origin and climbs — a tube
   * along a seeded curve; the world can scale/trim it */
  line: THREE.Mesh;
  lineMat: THREE.MeshStandardMaterial;
};

/** A coordinate world on the floor: a pale grid, two bold axes
 * (terracotta X, teal Y standing at the back), tick marks, the
 * glowing ORIGIN point where everything begins, and one climbing
 * graph line. Origin at the grid's own origin corner... centre:
 * the origin point sits at group (0,0,0) on the floor; the grid
 * extends +X and -Z from it. */
export const makeAxesGrid = (opts: { size?: number; lineCol?: number } = {}): AxesGridRig => {
  const S = opts.size ?? 6;
  const g = new THREE.Group();
  const gridM = std(0x9aa4ac, 0.9, 0, { transparent: true, opacity: 0.5 });
  const step = S / 6;
  for (let i = 0; i <= 6; i++) {
    const lx = box(0.02, 0.012, S, gridM, i * step, 0.006, -S / 2);
    lx.castShadow = false; lx.userData.noShadow = true;
    g.add(lx);
    const lz = box(S, 0.012, 0.02, gridM, S / 2, 0.006, -i * step);
    lz.castShadow = false; lz.userData.noShadow = true;
    g.add(lz);
  }
  // the axes: X along the floor to the right, Y up the back post
  const axisX = box(S, 0.045, 0.045, std(0xc25e3a, 0.55, 0.2), S / 2, 0.023, 0);
  g.add(axisX);
  const axisPost = box(0.045, S * 0.72, 0.045, std(0x2e8f86, 0.55, 0.2), 0, S * 0.36, 0);
  g.add(axisPost);
  // ticks on both axes
  for (let i = 1; i <= 6; i++) {
    g.add(box(0.03, 0.1, 0.03, std(0xe8e2d4, 0.7, 0), i * step, 0.05, 0));
    g.add(box(0.1, 0.03, 0.03, std(0xe8e2d4, 0.7, 0), 0, i * step * 0.72, 0));
  }
  // THE ORIGIN — the point everything starts from
  const originMat = std(0xffc23e, 0.3, 0.3, { emissive: 0xffa018, emissiveIntensity: 1.2 });
  const origin = new THREE.Group();
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), originMat);
  ball.position.y = 0.11;
  ball.castShadow = true;
  origin.add(ball);
  const oring = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.022, 8, 24), originMat);
  oring.rotation.x = Math.PI / 2;
  oring.position.y = 0.03;
  oring.userData.noShadow = true;
  origin.add(oring);
  const ohalo = makeHalo(0xffb84e, 1.15, 0.5);
  ohalo.position.y = 0.16;
  origin.add(ohalo);
  g.add(origin);
  // the graph line: rises from the origin in a smooth S-climb
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.05, 0),
    new THREE.Vector3(S * 0.22, 0.1, -S * 0.1),
    new THREE.Vector3(S * 0.45, 0.55, -S * 0.22),
    new THREE.Vector3(S * 0.68, 1.5, -S * 0.34),
    new THREE.Vector3(S * 0.9, 2.9, -S * 0.44),
  ]);
  const lineMat = std(opts.lineCol ?? 0xffb84e, 0.4, 0.2, { emissive: opts.lineCol ?? 0xff9d1e, emissiveIntensity: 0.5 });
  const line = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.035, 8), lineMat);
  line.userData.noShadow = true;
  g.add(line);
  return { group: g, origin, originMat, line, lineMat };
};

// ---------------- the binary wall ----------------
export type BinaryWallRig = {
  group: THREE.Group;
  /** materials of every "0" cell (torus glyphs), row-major —
   * dim them and the binary world loses its zeros */
  zeroMats: THREE.MeshStandardMaterial[];
  /** materials of every "1" cell (bar glyphs), row-major */
  oneMats: THREE.MeshStandardMaterial[];
  /** the cell panel meshes, row-major (0/1 alternating seeded) */
  cells: THREE.Mesh[];
};

/** A wall of glowing binary cells: dark panels in a grid, each
 * bearing a torus "0" or a bar "1" in emissive teal/gold. The
 * modern world written in two symbols — and the hypothetical
 * shot kills the zeros by name through `zeroMats`. Origin at
 * floor centre; the wall faces +Z. */
export const makeBinaryWall = (opts: { cols?: number; rows?: number; cell?: number; seed?: number; zeroCol?: number; oneCol?: number } = {}): BinaryWallRig => {
  const cols = opts.cols ?? 7, rows = opts.rows ?? 9, cell = opts.cell ?? 0.52;
  const rnd = glassPrng(opts.seed ?? 101);
  const g = new THREE.Group();
  const panelM = std(0x232830, 0.6, 0.4);
  const zeroMats: THREE.MeshStandardMaterial[] = [];
  const oneMats: THREE.MeshStandardMaterial[] = [];
  const cells: THREE.Mesh[] = [];
  const zeroCol = opts.zeroCol ?? 0xffc23e;
  const oneCol = opts.oneCol ?? 0x2fd8c8;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = (c - (cols - 1) / 2) * (cell + 0.06);
      const y = 0.35 + r * (cell + 0.06);
      const panel = box(cell, cell, 0.07, panelM, x, y, 0);
      cells.push(panel);
      g.add(panel);
      const isZero = rnd() > 0.48;
      if (isZero) {
        const m = std(zeroCol, 0.4, 0.2, { emissive: zeroCol, emissiveIntensity: 0.85 });
        const glyph = new THREE.Mesh(new THREE.TorusGeometry(cell * 0.26, cell * 0.075, 8, 20), m);
        glyph.position.set(x, y, 0.055);
        glyph.userData.noShadow = true;
        g.add(glyph);
        zeroMats.push(m);
      } else {
        const m = std(oneCol, 0.4, 0.2, { emissive: oneCol, emissiveIntensity: 0.85 });
        const glyph = box(cell * 0.16, cell * 0.55, 0.03, m, x, y, 0.055);
        glyph.userData.noShadow = true;
        g.add(glyph);
        oneMats.push(m);
      }
    }
  }
  return { group: g, zeroMats, oneMats, cells };
};
