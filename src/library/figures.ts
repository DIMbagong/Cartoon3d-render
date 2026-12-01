// Figures — proper low-poly HUMAN figures for Gaya B explainer scenes.
// The press video's set dressing was a capsule with a ball on top and
// deaji called it out: these are built as actual people — tapered torso,
// two-segment arms and legs with elbow/knee pivots, shoes, a head with a
// hair cap — posed by the `pose` option. They are SET DRESSING for
// explainer scenes (listeners, readers, passers-by); the hero character
// system remains char3d.ts (buildStylizedCharacter + CHAR3D_PRESETS).
//
// Local space: origin at the floor under the figure, facing +Z, built
// at 1.75 m and scaled by `height`. For pose "sit" the hips drop to a
// 0.46 m seat — place a chair/bench so its seat surface is at
// 0.46 × (height / 1.75) in the figure's parent space.
import * as THREE from "three";
import { lam } from "../videos/bridge/build";
import { hashRnd } from "./util";
import { makeBook } from "./machines";

export type FigurePose = "stand" | "listen" | "walk" | "sit" | "point" | "read";

export type FigureOpts = {
  /** total height in metres (default 1.75) */
  height?: number;
  shirt?: string;
  pants?: string;
  skin?: string;
  hair?: string;
  pose?: FigurePose;
  /** tiny seeded variation in limb lengths / stance (default 0) */
  seed?: number;
};

export type FigureRig = {
  group: THREE.Group;
  head: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  foreL: THREE.Group;
  foreR: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  shinL: THREE.Group;
  shinR: THREE.Group;
};

const mat = (kind: string, col: string) =>
  lam(`libFig|${kind}|${col}`, () => ({ color: col }));

const HIP_Y = 0.86;
const SEAT_Y = 0.46;

/** One stylised low-poly person. See the module header for the space
 * conventions; animate via the returned pivots if a static pose is not
 * enough (walk cycles, a turning head…). */
export const makeFigure = (opts: FigureOpts = {}): FigureRig => {
  const pose = opts.pose ?? "stand";
  const seed = opts.seed ?? 0;
  const shirtM = mat("shirt", opts.shirt ?? "#3f6fb5");
  const pantsM = mat("pants", opts.pants ?? "#33383f");
  const skinM = mat("skin", opts.skin ?? "#e8b48c");
  const hairM = mat("hair", opts.hair ?? "#23242a");
  const shoeM = mat("shoe", "#2a2320");

  const group = new THREE.Group();
  const j = (salt: number) => (hashRnd(seed * 31 + salt, 7) - 0.5) * 0.03; // ±1.5 cm jitter

  // ---------- legs (hip pivots in the hips group) ----------
  const hips = new THREE.Group();
  hips.position.y = HIP_Y;
  group.add(hips);
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.14, 0.16, 12), pantsM);
  pelvis.scale.z = 0.74;
  hips.add(pelvis);

  const mkLeg = (side: 1 | -1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.10, -0.04, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.05, 0.42, 10), pantsM);
    thigh.position.y = -0.21;
    pivot.add(thigh);
    const shin = new THREE.Group();
    shin.position.y = -0.42;
    pivot.add(shin);
    const shinMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.038, 0.40, 10), pantsM);
    shinMesh.position.y = -0.20;
    shin.add(shinMesh);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.055, 0.23), shoeM);
    shoe.position.set(0, -0.415, 0.045);
    shin.add(shoe);
    hips.add(pivot);
    return { pivot, shin };
  };
  const legL = mkLeg(-1);
  const legR = mkLeg(1);

  // ---------- torso + arms + head (upper group at hip height) ----------
  const upper = new THREE.Group();
  upper.position.y = HIP_Y;
  group.add(upper);
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.135, 0.54, 14), shirtM);
  torso.scale.z = 0.72;
  torso.position.y = 0.29;
  upper.add(torso);
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.07, 10), shirtM);
  collar.position.y = 0.575;
  upper.add(collar);

  const mkArm = (side: 1 | -1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.215, 0.50, 0);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 8), shirtM);
    pivot.add(ball);
    const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.045, 0.30, 10), shirtM);
    upperArm.position.y = -0.15;
    pivot.add(upperArm);
    const fore = new THREE.Group();
    fore.position.y = -0.30;
    pivot.add(fore);
    const foreMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.036, 0.27, 10), shirtM);
    foreMesh.position.y = -0.135;
    fore.add(foreMesh);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), skinM);
    hand.position.y = -0.30;
    fore.add(hand);
    upper.add(pivot);
    return { pivot, fore };
  };
  const armL = mkArm(-1);
  const armR = mkArm(1);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.09, 10), skinM);
  neck.position.y = 0.63;
  upper.add(neck);
  const head = new THREE.Group();
  head.position.y = 0.68;
  upper.add(head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.115, 18, 14), skinM);
  skull.position.y = 0.10;
  skull.scale.set(0.94, 1.05, 0.98);
  head.add(skull);
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.121, 18, 14), hairM);
  hairCap.position.set(0, 0.128, -0.02);
  hairCap.scale.set(0.97, 0.88, 1.0);
  head.add(hairCap);

  // ---------- poses ----------
  // (rotation.x negative swings a hanging limb FORWARD, toward +Z)
  const splay = 0.07 + j(1);
  armL.pivot.rotation.z = -splay;
  armR.pivot.rotation.z = splay;
  if (pose === "stand") {
    armL.pivot.rotation.x = -0.04 + j(2);
    armR.pivot.rotation.x = -0.04 + j(3);
    armL.fore.rotation.x = -0.12;
    armR.fore.rotation.x = -0.12;
  } else if (pose === "listen") {
    armL.pivot.rotation.x = -0.10;
    armR.pivot.rotation.x = -0.10;
    armL.fore.rotation.x = -0.38;
    armR.fore.rotation.x = -0.38;
    head.rotation.x = 0.07; // attentive tilt
  } else if (pose === "walk") {
    legL.pivot.rotation.x = -0.52; // left leg forward
    legL.shin.rotation.x = 0.14;
    legR.pivot.rotation.x = 0.44; // right leg back, knee bent
    legR.shin.rotation.x = 0.55;
    armL.pivot.rotation.x = 0.42; // arms swing opposite the legs
    armR.pivot.rotation.x = -0.46;
    armL.fore.rotation.x = -0.30;
    armR.fore.rotation.x = -0.30;
  } else if (pose === "sit") {
    hips.position.y = SEAT_Y;
    upper.position.y = SEAT_Y;
    legL.pivot.rotation.x = -1.52; // thighs horizontal
    legR.pivot.rotation.x = -1.52;
    legL.shin.rotation.x = 1.52; // shins hang vertical
    legR.shin.rotation.x = 1.52;
    armL.pivot.rotation.x = -0.48; // hands resting toward the knees
    armR.pivot.rotation.x = -0.48;
    armL.fore.rotation.x = -0.85;
    armR.fore.rotation.x = -0.85;
  } else if (pose === "point") {
    armR.pivot.rotation.x = -1.45; // right arm straight out, pointing +Z
    armR.fore.rotation.x = -0.05;
    armL.pivot.rotation.x = -0.04;
    armL.fore.rotation.x = -0.12;
  } else if (pose === "read") {
    armL.pivot.rotation.x = -0.55;
    armR.pivot.rotation.x = -0.55;
    armL.fore.rotation.x = -1.12;
    armR.fore.rotation.x = -1.12;
    head.rotation.x = 0.30; // eyes down on the page
    const book = makeBook({ w: 0.34, h: 0.05, d: 0.25, coverCol: 0x7a2230 });
    book.position.set(0, 0.15, 0.30);
    book.rotation.x = -0.55;
    upper.add(book);
  }

  group.scale.setScalar((opts.height ?? 1.75) / 1.75);
  group.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      (o as THREE.Mesh).castShadow = true;
      (o as THREE.Mesh).receiveShadow = true;
    }
  });
  return {
    group, head,
    armL: armL.pivot, armR: armR.pivot, foreL: armL.fore, foreR: armR.fore,
    legL: legL.pivot, legR: legR.pivot, shinL: legL.shin, shinR: legR.shin,
  };
};

// ---------------- crowd ----------------

export type CrowdPalette = {
  shirts?: string[];
  pants?: string[];
  skins?: string[];
  hairs?: string[];
};

const DEFAULT_SHIRTS = ["#b5443c", "#3f6fb5", "#4a7a52", "#c9a227", "#7a4a8c", "#3a7ca5", "#c96a2e", "#5a6e46"];
const DEFAULT_PANTS = ["#33383f", "#4a3b2c", "#2e3a52", "#5c5148", "#23242a"];
const DEFAULT_SKINS = ["#f0c09a", "#d9a066", "#c98a54", "#f3c39b", "#e8b48c"];
const DEFAULT_HAIRS = ["#23242a", "#3a2415", "#4a2c14", "#14151a", "#5a4632"];

/** A loose crowd of n figures in rows (facing +Z), colours / heights /
 * poses varied by seed. Poses are standing-family (stand / listen, one
 * pointer when n ≥ 5) — for listeners around a machine, readers in a
 * square, an audience. Position + rotate the returned group as one. */
export const makeCrowd = (n: number, seed = 0, palette: CrowdPalette = {}): THREE.Group => {
  const shirts = palette.shirts ?? DEFAULT_SHIRTS;
  const pants = palette.pants ?? DEFAULT_PANTS;
  const skins = palette.skins ?? DEFAULT_SKINS;
  const hairs = palette.hairs ?? DEFAULT_HAIRS;
  const pick = <T,>(arr: T[], i: number, salt: number) => arr[Math.floor(hashRnd(i, salt) * arr.length) % arr.length];
  const group = new THREE.Group();
  const cols = Math.max(1, Math.ceil(Math.sqrt(n * 1.7)));
  for (let i = 0; i < n; i++) {
    const row = Math.floor(i / cols);
    const colI = i % cols;
    const pose: FigurePose = n >= 5 && i === n - 1 ? "point" : hashRnd(i, 41) < 0.45 ? "listen" : "stand";
    const fig = makeFigure({
      pose,
      seed: seed * 100 + i,
      height: 1.6 + hashRnd(i, 43) * 0.25,
      shirt: pick(shirts, i, 51),
      pants: pick(pants, i, 53),
      skin: pick(skins, i, 57),
      hair: pick(hairs, i, 59),
    });
    fig.group.position.set(
      (colI - (cols - 1) / 2) * 0.78 + (hashRnd(i, 61) - 0.5) * 0.22,
      0,
      -row * 0.85 + (hashRnd(i, 67) - 0.5) * 0.18,
    );
    fig.group.rotation.y = (hashRnd(i, 71) - 0.5) * 0.3;
    group.add(fig.group);
  }
  return group;
};
