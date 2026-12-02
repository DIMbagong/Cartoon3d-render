// Paris 1889 — reusable builders for the Eiffel universe: the
// puddled-iron lattice tower itself (parametric, with its two
// platforms and antenna spire), the Panthéon dome silhouette, a
// brass-and-wood spark-gap radio transmitter, catenary antenna
// wires with their ground pylons, a period demolition crane,
// piles of salvaged girders, an 1889 exposition pavilion, and a
// Haussmann rooftop block (stone facade + slate mansard + chimneys)
// for Paris skylines. Built for "Bagaimana Jika Menara Eiffel Jadi
// Dibongkar?" (Eiffel720, 2026-12-02) and kept here so every future
// production reuses them instead of hand-rolling Paris per video.
//
// Conventions (same as the rest of the library): groups are staged
// with their origin at floor level unless noted; animation is a
// pure function of time (seeded rng only, never Math.random);
// lattice work is built from repeated beam boxes between computed
// points, so poly counts stay sane.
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
const cyl = (rt: number, rb: number, h: number, mat: THREE.Material, seg = 16): THREE.Mesh => {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
};

const UP = new THREE.Vector3(0, 1, 0);
/** A beam box stretched between two points (the lattice atom). */
const beam = (a: THREE.Vector3, b: THREE.Vector3, w: number, mat: THREE.Material, d = w): THREE.Mesh => {
  const dir = b.clone().sub(a);
  const len = dir.length();
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, len, d), mat);
  m.position.copy(a).addScaledVector(dir, 0.5);
  m.quaternion.setFromUnitVectors(UP, dir.normalize());
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
};

// ---------------- the tower ----------------
export type EiffelTowerRig = {
  group: THREE.Group;
  /** total height incl. the antenna tip */
  height: number;
  /** y of the first / second platform decks */
  platform1Y: number;
  platform2Y: number;
  /** y of the summit terrace floor (the lab deck) */
  summitY: number;
  /** world-space-ready local position of the antenna tip */
  tipPos: THREE.Vector3;
  /** half-width of the leg spread at the ground */
  baseHalf: number;
};

/** Gustave Eiffel's lattice tower, stylised but true to its
 * proportions: four arched legs sweeping inward to the first
 * platform (0.183 H), continuing slimmer to the second (0.37 H),
 * then one tapering lattice spire to the summit terrace (0.885 H)
 * and the antenna rod. `height` is the TOTAL height including the
 * rod (real: 330 m today, 312 m in 1889). Lattice = seeded beam
 * boxes between curve points — a few hundred meshes, no more. */
export const makeEiffelTower = (opts: { height?: number; ironCol?: number; braceCol?: number; seed?: number; cut?: number } = {}): EiffelTowerRig => {
  const H = opts.height ?? 11;
  const iron = std(opts.ironCol ?? 0x7a5a36, 0.55, 0.35);
  const brace = std(opts.braceCol ?? 0x5d4430, 0.6, 0.3);
  const deckM = std(0x8a6a44, 0.7, 0.2);
  const g = new THREE.Group();
  const rnd = glassPrng(opts.seed ?? 1889);

  const y1 = H * 0.183, y2 = H * 0.37, yTop = H * 0.885;
  const baseHalf = H * 0.2;
  /** Demolition / construction cut: when set (a y height), all
   * lattice above it is omitted and jagged stub beams mark the
   * cut line — the tower mid-demolition, or mid-assembly. */
  const cutY = opts.cut;
  /** Leg centreline half-width at height y (two-tier curve). */
  const halfAt = (y: number): number => {
    if (y <= y1) { const u = y / y1; return THREE.MathUtils.lerp(baseHalf, H * 0.112, Math.pow(u, 0.72)); }
    if (y <= y2) { const u = (y - y1) / (y2 - y1); return THREE.MathUtils.lerp(H * 0.112, H * 0.06, Math.pow(u, 0.8)); }
    const u = (y - y2) / (yTop - y2); return THREE.MathUtils.lerp(H * 0.06, H * 0.011, Math.pow(u, 0.9));
  };
  const legW = (y: number) => THREE.MathUtils.lerp(H * 0.028, H * 0.008, y / yTop);
  const corner = (sx: number, sz: number, y: number) =>
    new THREE.Vector3(sx * halfAt(y), y, sz * halfAt(y));

  // --- legs + spire rails: stacked segments along the curve ---
  const levels: number[] = [];
  const NLEG = 15;
  for (let i = 0; i <= NLEG; i++) levels.push((i / NLEG) * yTop);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    for (let i = 0; i < NLEG; i++) {
      if (cutY !== undefined && (levels[i] + levels[i + 1]) / 2 > cutY) continue;
      const a = corner(sx, sz, levels[i]), b = corner(sx, sz, levels[i + 1]);
      const w = legW((levels[i] + levels[i + 1]) / 2);
      g.add(beam(a, b, w, iron, w * 1.25));
    }
  }
  // jagged stubs at the cut line
  if (cutY !== undefined) {
    const rndC = glassPrng((opts.seed ?? 1889) + 7);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const base = corner(sx, sz, Math.min(cutY, yTop));
      for (let k = 0; k < 2; k++) {
        const tip = base.clone().add(new THREE.Vector3(
          (rndC() - 0.5) * 0.22 - sx * 0.05, 0.28 + rndC() * 0.3, (rndC() - 0.5) * 0.22 - sz * 0.05));
        g.add(beam(base, tip, legW(cutY) * 0.8, brace));
      }
    }
  }
  // --- face lattice: horizontal rings + X braces per band ---
  const ringW = H * 0.0075;
  for (let i = 1; i < NLEG; i++) {
    const y = levels[i];
    if (cutY !== undefined && y > cutY) continue;
    if (Math.abs(y - y1) < 0.01 || Math.abs(y - y2) < 0.01) continue;
    const c: THREE.Vector3[] = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz]) => corner(sx, sz, y));
    for (let k = 0; k < 4; k++) g.add(beam(c[k], c[(k + 1) % 4], ringW, brace));
  }
  for (let i = 0; i < NLEG; i++) {
    const ya = levels[i], yb = levels[i + 1];
    if (cutY !== undefined && yb > cutY + H * 0.02) continue;
    if (yb - ya > H * 0.09) continue; // X only on the shorter bands
    const A: THREE.Vector3[] = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz]) => corner(sx, sz, ya));
    const B: THREE.Vector3[] = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz]) => corner(sx, sz, yb));
    for (let k = 0; k < 4; k++) {
      const n = (k + 1) % 4;
      g.add(beam(A[k], B[n], ringW * 0.8, brace));
      g.add(beam(A[n], B[k], ringW * 0.8, brace));
    }
  }
  // --- the four decorative arches between the legs (each face) ---
  const archR = baseHalf * 0.94;
  const archMat = iron;
  for (let k = 0; k < 4; k++) {
    const arch = new THREE.Mesh(new THREE.TorusGeometry(archR, H * 0.011, 8, 28, Math.PI), archMat);
    const y = H * 0.012;
    if (k === 0) { arch.position.set(0, y, -baseHalf * 0.94); }
    if (k === 1) { arch.position.set(baseHalf * 0.94, y, 0); arch.rotation.y = Math.PI / 2; }
    if (k === 2) { arch.position.set(0, y, baseHalf * 0.94); }
    if (k === 3) { arch.position.set(-baseHalf * 0.94, y, 0); arch.rotation.y = Math.PI / 2; }
    arch.castShadow = true;
    g.add(arch);
  }
  // --- platforms: slab + railing at y1 and y2 ---
  const platform = (y: number, half: number) => {
    const pg = new THREE.Group();
    pg.add(box(half * 2 + H * 0.03, H * 0.012, half * 2 + H * 0.03, deckM, 0, y, 0));
    const railH = H * 0.032, post = H * 0.006;
    for (const s of [-1, 1]) {
      pg.add(box(half * 2, post, post, iron, 0, y + railH, s * half));
      pg.add(box(post, post, half * 2, iron, s * half, y + railH, 0));
      for (let i = -1; i <= 1; i++) {
        pg.add(box(post, railH, post, iron, i * half, y + railH / 2, s * half));
        pg.add(box(post, railH, post, iron, s * half, y + railH / 2, i * half));
      }
    }
    return pg;
  };
  if (cutY === undefined || y1 < cutY) g.add(platform(y1, halfAt(y1) + H * 0.012));
  if (cutY === undefined || y2 < cutY) g.add(platform(y2, halfAt(y2) + H * 0.012));
  // --- summit terrace + cap + antenna rod (whole tower only) ---
  if (cutY === undefined) {
    const sHalf = halfAt(yTop) + H * 0.014;
    g.add(box(sHalf * 2, H * 0.012, sHalf * 2, deckM, 0, yTop, 0));
    const cap = cyl(H * 0.012, H * 0.03, H * 0.035, iron, 10);
    cap.position.y = yTop + H * 0.02;
    g.add(cap);
    const rod = cyl(H * 0.0022, H * 0.0035, H - yTop - H * 0.03, std(0x3a3630, 0.45, 0.7), 8);
    rod.position.y = yTop + (H - yTop) / 2;
    g.add(rod);
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(H * 0.006, 8, 8),
      std(0xffd9a0, 0.3, 0, { emissive: 0xffb060, emissiveIntensity: 1.4 }));
    beacon.position.y = H;
    beacon.userData.noShadow = true;
    g.add(beacon);
  }
  void rnd;
  return {
    group: g, height: H, platform1Y: y1, platform2Y: y2, summitY: yTop,
    tipPos: new THREE.Vector3(0, H, 0), baseHalf,
  };
};

// ---------------- the Panthéon dome ----------------
/** The Panthéon's silhouette: a stepped stone drum, a ribbed dome
 * and its lantern. A distant landmark — keep it simple, keep it
 * grey. Origin at floor centre. */
export const makePantheonDome = (opts: { scale?: number; stoneCol?: number; domeCol?: number } = {}): THREE.Group => {
  const g = new THREE.Group();
  const stone = std(opts.stoneCol ?? 0xb8ab90, 0.85, 0);
  const domeM = std(opts.domeCol ?? 0x8a94a0, 0.6, 0.25);
  const base = box(3.4, 1.1, 3.4, stone, 0, 0.55, 0);
  g.add(base);
  const drum = cyl(1.35, 1.45, 0.9, stone, 22);
  drum.position.y = 1.55;
  g.add(drum);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.38, 0.07, 8, 26), stone);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 2.02;
  ring.castShadow = true;
  g.add(ring);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1.32, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), domeM);
  dome.position.y = 2.02;
  dome.castShadow = true;
  g.add(dome);
  const lantern = cyl(0.16, 0.22, 0.42, stone, 10);
  lantern.position.y = 3.5;
  g.add(lantern);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), domeM);
  tip.position.y = 3.78;
  tip.castShadow = true;
  g.add(tip);
  g.scale.setScalar(opts.scale ?? 1);
  return g;
};

// ---------------- the spark transmitter ----------------
export type SparkTransmitterRig = {
  group: THREE.Group;
  /** the spark-gap point in group space — arcs start here */
  sparkPos: THREE.Vector3;
  sparkMat: THREE.MeshStandardMaterial;
  update: (t: number) => void;
};

/** A 1898 spark-gap wireless kit (Ducretet pattern): wooden bench
 * box, a brass induction coil with wound rings, two Leyden-jar
 * cylinders, and the spark gap itself — two brass balls whose gap
 * FLASHES in bursts (seeded sin-hash flicker, pure function of t).
 * Origin at the bench base centre; the kit faces +Z. */
export const makeSparkTransmitter = (opts: { scale?: number } = {}): SparkTransmitterRig => {
  const g = new THREE.Group();
  const wood = std(0x6e5232, 0.7, 0.05);
  const woodDark = std(0x4f3a22, 0.75, 0.05);
  const brass = std(0xb08a3a, 0.3, 0.9);
  const benchTop = 0.78;
  g.add(box(1.5, 0.06, 0.6, wood, 0, benchTop - 0.03, 0));
  [-0.66, 0.66].forEach((x) => [-0.24, 0.24].forEach((z) => g.add(box(0.06, benchTop - 0.06, 0.06, woodDark, x, (benchTop - 0.06) / 2, z))));
  // induction coil: horizontal core + wound torus rings
  const coil = new THREE.Group();
  coil.position.set(-0.38, benchTop + 0.13, 0);
  const core = cyl(0.075, 0.075, 0.52, woodDark, 14);
  core.rotation.z = Math.PI / 2;
  coil.add(core);
  for (let i = 0; i < 7; i++) {
    const ringM = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.016, 6, 18), std(0x9a6a2e, 0.45, 0.8));
    ringM.rotation.y = Math.PI / 2;
    ringM.position.x = -0.21 + i * 0.07;
    ringM.castShadow = true;
    coil.add(ringM);
  }
  g.add(coil);
  // two Leyden jars (glass cylinders with brass caps)
  [-0.02, 0.18].forEach((x) => {
    const jar = cyl(0.055, 0.055, 0.3, std(0xcfe0e2, 0.15, 0.1, { transparent: true, opacity: 0.55 }), 12);
    jar.position.set(x, benchTop + 0.15, -0.14);
    jar.userData.noShadow = true;
    g.add(jar);
    const capJ = cyl(0.02, 0.02, 0.08, brass, 8);
    capJ.position.set(x, benchTop + 0.34, -0.14);
    g.add(capJ);
  });
  // spark gap: two posts + balls + the flash sprite between them
  const postL = cyl(0.014, 0.02, 0.3, brass, 8); postL.position.set(0.42, benchTop + 0.15, 0.1); g.add(postL);
  const postR = cyl(0.014, 0.02, 0.3, brass, 8); postR.position.set(0.62, benchTop + 0.15, 0.1); g.add(postR);
  const ballL = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 10), brass); ballL.position.set(0.47, benchTop + 0.31, 0.1); ballL.castShadow = true; g.add(ballL);
  const ballR = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 10), brass); ballR.position.set(0.57, benchTop + 0.31, 0.1); ballR.castShadow = true; g.add(ballR);
  const sparkPos = new THREE.Vector3(0.52, benchTop + 0.31, 0.1);
  const sparkMat = std(0xcfe8ff, 0.2, 0, { emissive: 0x9fd4ff, emissiveIntensity: 0 });
  const spark = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), sparkMat);
  spark.position.copy(sparkPos);
  spark.userData.noShadow = true;
  g.add(spark);
  const sparkHalo = makeHalo(0x9fd4ff, 0.55, 0);
  sparkHalo.position.copy(sparkPos);
  g.add(sparkHalo);
  const sparkLight = new THREE.PointLight(0x9fd4ff, 0, 5, 2);
  sparkLight.position.copy(sparkPos);
  g.add(sparkLight);
  // a key switch + wire coil dressing
  g.add(box(0.16, 0.03, 0.1, woodDark, 0.42, benchTop + 0.015, -0.16));
  const keyArm = box(0.13, 0.012, 0.02, brass, 0.42, benchTop + 0.05, -0.16);
  keyArm.rotation.z = 0.12;
  g.add(keyArm);
  const update = (t: number) => {
    // bursty spark: hash flicker gated by a slow burst envelope
    const burst = Math.sin(t * 1.7) > 0.15 ? 1 : 0.06;
    const hash = Math.abs(Math.sin(t * 61.7) * Math.sin(t * 27.3 + 1.7));
    const on = burst * (hash > 0.55 ? 1 : 0.08);
    sparkMat.emissiveIntensity = 3.2 * on;
    (sparkHalo.material as THREE.SpriteMaterial).opacity = 0.75 * on;
    sparkLight.intensity = 6 * on;
  };
  const s = opts.scale ?? 1;
  g.scale.setScalar(s);
  return { group: g, sparkPos: sparkPos.clone().multiplyScalar(s), sparkMat, update };
};

// ---------------- antenna wires + pylons ----------------
export type AntennaWiresRig = {
  group: THREE.Group;
  /** the catenary curves, summit → each anchor */
  curves: THREE.QuadraticBezierCurve3[];
};

/** Long wireless aerials strung from a summit point down to ground
 * pylons (Ferrié 1903 pattern, and the dcac catenary habit): each
 * wire is a sagging quadratic-bezier tube; each anchor gets a
 * wooden pylon with a crossarm and a ceramic-white insulator dot. */
export const makeAntennaWires = (
  summit: THREE.Vector3,
  anchors: THREE.Vector3[],
  opts: { sag?: number; wireCol?: number; pylonH?: number } = {},
): AntennaWiresRig => {
  const g = new THREE.Group();
  const wireMat = std(opts.wireCol ?? 0x2e2a26, 0.5, 0.6);
  const wood = std(0x5d4630, 0.75, 0.05);
  const pylonH = opts.pylonH ?? 1.1;
  const curves: THREE.QuadraticBezierCurve3[] = [];
  anchors.forEach((a, i) => {
    const top = new THREE.Vector3(a.x, pylonH, a.z);
    const mid = summit.clone().add(top).multiplyScalar(0.5);
    mid.y -= (opts.sag ?? 0.55) + i * 0.06;
    const curve = new THREE.QuadraticBezierCurve3(summit.clone(), mid, top);
    curves.push(curve);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 32, 0.012, 5), wireMat);
    tube.userData.noShadow = true;
    g.add(tube);
    // the pylon at this anchor
    const pg = new THREE.Group();
    pg.position.set(a.x, 0, a.z);
    const post = cyl(0.045, 0.06, pylonH, wood, 8);
    post.position.y = pylonH / 2;
    pg.add(post);
    const cross = box(0.5, 0.05, 0.05, wood, 0, pylonH - 0.08, 0);
    cross.rotation.y = Math.atan2(summit.x - a.x, summit.z - a.z);
    pg.add(cross);
    const ins = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), std(0xf2efe8, 0.35, 0.1));
    ins.position.y = pylonH + 0.02;
    ins.userData.noShadow = true;
    pg.add(ins);
    g.add(pg);
  });
  return { group: g, curves };
};

// ---------------- the period crane ----------------
export type CraneRig = {
  group: THREE.Group;
  /** where the hook hangs, in group space (before any load drops) */
  hookTop: THREE.Vector3;
  hook: THREE.Group;
  jibTip: THREE.Vector3;
};

/** A turn-of-the-century demolition crane: a riveted mast on a
 * timber base, a long lattice jib angled up, a short counter-jib
 * with a counterweight block, tie bars, and a hook on a long line
 * (the hook group is yours to lower). Origin at the base centre;
 * the jib reaches toward +X. */
export const makeCrane = (opts: { h?: number; jibLen?: number; ironCol?: number } = {}): CraneRig => {
  const H = opts.h ?? 6.4;
  const jibLen = opts.jibLen ?? 5.2;
  const iron = std(opts.ironCol ?? 0x4a4640, 0.55, 0.55);
  const ironD = std(0x35322e, 0.6, 0.5);
  const wood = std(0x5d4630, 0.8, 0);
  const g = new THREE.Group();
  // timber base raft
  g.add(box(1.9, 0.22, 1.5, wood, 0, 0.11, 0));
  g.add(box(1.5, 0.18, 1.9, wood, 0, 0.3, 0));
  // mast: two rails + cross ties, slight taper via segment steps
  const mastTop = new THREE.Vector3(0, H, 0);
  [-0.16, 0.16].forEach((dx) => {
    const rail = box(0.09, H - 0.35, 0.09, iron, dx, (H - 0.35) / 2 + 0.35, 0);
    g.add(rail);
  });
  for (let i = 0; i < 6; i++) {
    const y = 0.7 + i * (H - 1.1) / 5;
    g.add(box(0.4, 0.05, 0.05, ironD, 0, y, 0));
  }
  // jib: angled lattice arm toward +X, built as two chords + ties
  const jibDir = new THREE.Vector3(1, 0.62, 0).normalize();
  const jibBase = new THREE.Vector3(0, H * 0.32, 0);
  const jibTip = jibBase.clone().addScaledVector(jibDir, jibLen);
  const perp = new THREE.Vector3(0, 0, 1);
  [-0.09, 0.09].forEach((off) => {
    const a = jibBase.clone().addScaledVector(perp, off);
    const b = jibTip.clone().addScaledVector(perp, off * 0.3);
    g.add(beam(a, b, 0.055, iron));
  });
  for (let i = 1; i < 6; i++) {
    const u = i / 6;
    const c = jibBase.clone().addScaledVector(jibDir, jibLen * u);
    g.add(box(0.04, 0.04, 0.2 * (1 - u * 0.6), ironD, c.x, c.y, c.z));
  }
  // counter-jib + weight
  const cjTip = new THREE.Vector3(-1.5, H * 0.98, 0);
  g.add(beam(new THREE.Vector3(0, H * 0.9, 0), cjTip, 0.06, iron));
  g.add(box(0.55, 0.8, 0.55, ironD, cjTip.x, cjTip.y - 0.55, 0));
  // tie bars: mast top → jib tip, mast top → counter-jib tip
  g.add(beam(mastTop, jibTip, 0.022, ironD));
  g.add(beam(mastTop, cjTip, 0.022, ironD));
  g.add(beam(new THREE.Vector3(0, H * 0.32, 0), mastTop, 0.022, ironD));
  // hook: line from the jib tip down + block + hook curve hint
  const hookTop = jibTip.clone();
  const hook = new THREE.Group();
  const lineLen = jibTip.y * 0.52;
  const line = cyl(0.012, 0.012, lineLen, ironD, 6);
  line.position.set(jibTip.x, jibTip.y - lineLen / 2, jibTip.z);
  line.userData.noShadow = true;
  g.add(line);
  hook.position.set(jibTip.x, jibTip.y - lineLen, jibTip.z);
  const block = box(0.16, 0.24, 0.1, iron, 0, -0.1, 0);
  hook.add(block);
  const hookCurve = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.022, 6, 14, Math.PI * 1.35), iron);
  hookCurve.position.y = -0.3;
  hookCurve.rotation.z = Math.PI * 0.8;
  hookCurve.castShadow = true;
  hook.add(hookCurve);
  g.add(hook);
  return { group: g, hookTop, hook, jibTip };
};

// ---------------- iron piles (the scrap that never was) ----------------
/** Stacked salvaged girders: crisscross layers of long I-beam-ish
 * boxes with seeded jitter, plus two loose beams leaning on the
 * pile. The demolition that, in our story, never happened. */
export const makeIronPile = (opts: { n?: number; len?: number; seed?: number; ironCol?: number } = {}): THREE.Group => {
  const n = opts.n ?? 9;
  const len = opts.len ?? 2.4;
  const rnd = glassPrng(opts.seed ?? 1909);
  const iron = std(opts.ironCol ?? 0x5d4a34, 0.6, 0.4);
  const ironD = std(0x453723, 0.65, 0.35);
  const g = new THREE.Group();
  let y = 0.09;
  let layer = 0;
  let placed = 0;
  while (placed < n) {
    const per = Math.max(2, 4 - Math.floor(layer / 2));
    for (let i = 0; i < per && placed < n; i++, placed++) {
      const along = layer % 2 === 0;
      const b = box(along ? len : 0.16, 0.15, along ? 0.16 : len, placed % 2 ? iron : ironD,
        (rnd() - 0.5) * 0.24, y, (i - (per - 1) / 2) * 0.3 + (rnd() - 0.5) * 0.08);
      b.rotation.y = (rnd() - 0.5) * 0.09;
      g.add(b);
    }
    y += 0.17;
    layer++;
  }
  // two loose beams leaning against the pile
  [-0.5, 0.42].forEach((rz, i) => {
    const lean = box(0.15, len * 0.8, 0.15, i ? ironD : iron, 0.9 + i * 0.35, len * 0.31, 0.5 - i * 0.7);
    lean.rotation.z = rz;
    lean.rotation.y = i * 0.5;
    g.add(lean);
  });
  return g;
};

// ---------------- the 1889 fair pavilion ----------------
/** An exposition pavilion block (Gallery-of-Machines manners):
 * cream stone walls, a row of tall arched windows, a cornice, and
 * a low glass-and-iron dome on top. Origin at floor centre, the
 * window row faces +Z. */
export const makeFairPavilion = (opts: { w?: number; h?: number; d?: number; stoneCol?: number; domeCol?: number } = {}): THREE.Group => {
  const w = opts.w ?? 7, h = opts.h ?? 2.9, d = opts.d ?? 3.4;
  const stone = std(opts.stoneCol ?? 0xd9c9a8, 0.85, 0);
  const stoneD = std(0xbfb094, 0.9, 0);
  const g = new THREE.Group();
  g.add(box(w, h, d, stone, 0, h / 2, 0));
  g.add(box(w + 0.3, 0.22, d + 0.3, stoneD, 0, h + 0.08, 0));
  g.add(box(w + 0.2, 0.18, d + 0.2, stoneD, 0, 0.09, 0));
  // arched windows: dark insets with a half-round top, along +Z
  const winM = std(0x2e3a44, 0.25, 0.4, { emissive: 0xffc98a, emissiveIntensity: 0.25 });
  const nWin = Math.max(3, Math.floor(w / 1.3));
  for (let i = 0; i < nWin; i++) {
    const x = -w / 2 + (i + 0.5) * (w / nWin);
    const win = box(0.62, 1.7, 0.06, winM, x, 1.35, d / 2 + 0.01);
    win.userData.noShadow = true;
    g.add(win);
    const archTop = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.06, 14, 1, false, 0, Math.PI), winM);
    archTop.rotation.x = Math.PI / 2;
    archTop.rotation.z = Math.PI / 2;
    archTop.position.set(x, 2.2, d / 2 + 0.01);
    archTop.userData.noShadow = true;
    g.add(archTop);
    g.add(box(0.74, 0.08, 0.09, stoneD, x, 0.48, d / 2 + 0.02));
  }
  // the low iron-and-glass dome
  const dome = new THREE.Mesh(new THREE.SphereGeometry(Math.min(w, d) * 0.34, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2),
    std(opts.domeCol ?? 0x7fa8b8, 0.3, 0.5, { transparent: true, opacity: 0.75 }));
  dome.position.y = h + 0.18;
  dome.castShadow = true;
  g.add(dome);
  const finial = cyl(0.02, 0.03, 0.4, std(0x8a6a3a, 0.4, 0.8), 8);
  finial.position.y = h + 0.18 + Math.min(w, d) * 0.34 + 0.16;
  g.add(finial);
  return g;
};

// ---------------- Haussmann rooftop block ----------------
/** One Paris rooftop block for skylines: stone facade band with
 * dormer hints, a steep slate mansard roof, and a cluster of
 * chimney pots. Origin at floor centre (the facade runs DOWN from
 * y=0 if you sink it, or stage `baseH` of wall below the roof). */
export const makeRooftopBlock = (opts: { w?: number; baseH?: number; stoneCol?: number; slateCol?: number; seed?: number } = {}): THREE.Group => {
  const w = opts.w ?? 4.2;
  const baseH = opts.baseH ?? 2.6;
  const rnd = glassPrng(opts.seed ?? 77);
  const stone = std(opts.stoneCol ?? 0xd9c9a8, 0.85, 0);
  const slate = std(opts.slateCol ?? 0x5a6a7a, 0.7, 0.15);
  const g = new THREE.Group();
  g.add(box(w, baseH, 2.2, stone, 0, baseH / 2, 0));
  g.add(box(w + 0.16, 0.14, 2.36, std(0xbfb094, 0.9, 0), 0, baseH + 0.04, 0));
  // mansard: a steep truncated pyramid (4-sided cone, squashed)
  const roofH = 1.15;
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 1, roofH, 4, 1), slate);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(w / 1.42, 1, 2.2 / 1.42);
  roof.position.y = baseH + 0.1 + roofH / 2;
  roof.castShadow = true;
  roof.receiveShadow = true;
  g.add(roof);
  const cap = box(w * 0.34, 0.09, 0.7, slate, 0, baseH + 0.12 + roofH, 0);
  g.add(cap);
  // dormer windows on the front slope
  const nD = Math.max(2, Math.floor(w / 1.1));
  const dormM = std(0x2e3a44, 0.3, 0.3, { emissive: 0xffc98a, emissiveIntensity: 0.35 });
  for (let i = 0; i < nD; i++) {
    const x = -w / 2 + (i + 0.5) * (w / nD);
    const dorm = box(0.3, 0.42, 0.1, dormM, x, baseH + 0.42, 1.02);
    dorm.rotation.x = -0.5;
    dorm.userData.noShadow = true;
    g.add(dorm);
  }
  // chimney pots along the ridge
  const chimM = std(0xa8795a, 0.85, 0);
  const nC = 2 + Math.floor(rnd() * 3);
  for (let i = 0; i < nC; i++) {
    const x = -w / 2 + 0.5 + rnd() * (w - 1);
    const chim = box(0.3, 0.62, 0.3, chimM, x, baseH + roofH + 0.2, (rnd() - 0.5) * 0.3);
    g.add(chim);
    g.add(box(0.36, 0.07, 0.36, chimM, x, baseH + roofH + 0.53, chim.position.z));
  }
  // window rows on the facade
  const winM2 = std(0x33404c, 0.3, 0.3, { emissive: 0xffd9a0, emissiveIntensity: 0.18 });
  const rows = Math.max(1, Math.floor(baseH / 0.9));
  for (let r = 0; r < rows; r++) {
    for (let i = 0; i < nD + 1; i++) {
      const x = -w / 2 + (i + 0.5) * (w / (nD + 1));
      const win = box(0.34, 0.55, 0.05, winM2, x, 0.55 + r * 0.9, 1.11);
      win.userData.noShadow = true;
      g.add(win);
    }
  }
  return g;
};
