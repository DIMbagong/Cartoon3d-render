// World for "Bagaimana Jika Menara Eiffel Jadi Dibongkar?" —
// the second METHOD v3 production: every place and prop comes
// from the reusable library (library/eiffel.ts — the lattice
// tower, Panthéon, spark transmitter, antenna wires, crane, iron
// piles, fair pavilions, rooftop blocks; glass.ts halos + the
// telescope; sets/props dressing; human.ts actors; figures.ts
// crowds). Hand-rolled here ONLY what the library lacks: the
// summit lab deck, the stamp desk, scaffolding, the hanging
// spire chunk, the radio hut, sparkle point clouds and the bird
// flock. Shots 8–10 are the hypothetical branch — the same Paris
// with the tower gone or going, graded cold in story.ts. All
// animation is a pure function of the frame (seeded rng only),
// and every shot carries a mid-shot pattern interrupt (rising
// glow, camera flash, pose swap, pulse race, stamp slam, swaying
// load, window light, bird flock, twinkle swap).
import * as THREE from "three";
import { ACTORS, clamp01, easeInOut, easeOutBack, easeOutCubic, easeOutExpo, shotAt, smooth } from "./story";
import {
  makeAntennaWires, makeCrane, makeEiffelTower, makeFairPavilion, makeIronPile,
  makePantheonDome, makeRooftopBlock, makeSparkTransmitter,
} from "../../library/eiffel";
import { buildHuman, poseHuman, HUMAN_PRESETS, type HumanChar, type HumanOpts } from "../../library/human";
import { makeCrowd, makeFigure } from "../../library/figures";
import { glassPrng, glowTexture, makeHalo, makeTelescope, PulseTrain } from "../../library/glass";
import { makeBook } from "../../library/machines";
import { flagPole, streetLamp, table } from "../../library/props";
import { pineTree } from "../../library/nature";

const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
const prng = glassPrng;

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
const beam = (a: THREE.Vector3, b: THREE.Vector3, w: number, mat: THREE.Material): THREE.Mesh => {
  const dir = b.clone().sub(a);
  const len = dir.length();
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, len, w), mat);
  m.position.copy(a).addScaledVector(dir, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
};

const makeHuman = (opts: HumanOpts): { wrap: THREE.Group; ch: HumanChar } => {
  const wrap = new THREE.Group();
  const ch = buildHuman(opts);
  wrap.add(ch.group);
  return { wrap, ch };
};

const groundDisc = (r: number, col: number, rough = 0.95): THREE.Mesh => {
  const m = new THREE.Mesh(new THREE.CircleGeometry(r, 48), std(col, rough, 0));
  m.rotation.x = -Math.PI / 2;
  m.receiveShadow = true;
  return m;
};

/** The tower's leg half-width profile at height y (H = 11 staging
 * tower) — mirrors library/eiffel.ts so sparkles and staging sit
 * exactly on the lattice. */
const towerHalfAt = (y: number): number => {
  const H = 11, y1 = H * 0.183, y2 = H * 0.37, yTop = H * 0.885;
  if (y <= y1) { const u = y / y1; return THREE.MathUtils.lerp(H * 0.2, H * 0.112, Math.pow(u, 0.72)); }
  if (y <= y2) { const u = (y - y1) / (y2 - y1); return THREE.MathUtils.lerp(H * 0.112, H * 0.06, Math.pow(u, 0.8)); }
  const u = Math.min(1, (y - y2) / (yTop - y2)); return THREE.MathUtils.lerp(H * 0.06, H * 0.011, Math.pow(u, 0.9));
};

// ---------------- S1: the cover — dawn hero ----------------
const buildCover = () => {
  const g = new THREE.Group();
  g.add(groundDisc(34, 0x8a7a64));
  const tower = makeEiffelTower({ height: 11 });
  tower.group.position.set(0, 0, -3);
  g.add(tower.group);
  // the dawn itself: a low sun halo + a high wash behind the spire
  const sun = makeHalo(0xffb060, 17, 0.5);
  sun.position.set(0, 3.4, -9);
  g.add(sun);
  const wash = makeHalo(0xf2a0b5, 13, 0.16);
  wash.position.set(0, 9.5, -8);
  g.add(wash);
  // the city asleep at its feet: two pavilion silhouettes + roofs
  const pavL = makeFairPavilion({ w: 6, h: 2.4 });
  pavL.position.set(-7.5, 0, -7);
  pavL.rotation.y = 0.4;
  g.add(pavL);
  const pavR = makeFairPavilion({ w: 6, h: 2.4 });
  pavR.position.set(7.5, 0, -7);
  pavR.rotation.y = -0.4;
  g.add(pavR);
  [-11, 11].forEach((x, i) => {
    const roof = makeRooftopBlock({ w: 5, seed: 21 + i * 7 });
    roof.position.set(x, 0, -11);
    g.add(roof);
  });
  // INTERRUPT: a ribbon of light climbs the tower mid-shot
  const climb = makeHalo(0xffd9a0, 1.6, 0);
  g.add(climb);
  const update = (f: number, from: number, len: number) => {
    const t = f / 30;
    const p = clamp01((f - from) / Math.max(1, len));
    (sun.material as THREE.SpriteMaterial).opacity = 0.46 + Math.sin(t * 0.6) * 0.05;
    const u = clamp01((p - 0.3) / 0.38);
    const y = lerp(0.4, 10.6, easeOutExpo(u));
    climb.position.set(0, y, -3 + towerHalfAt(Math.min(y, 9.7)) + 0.35);
    (climb.material as THREE.SpriteMaterial).opacity = u > 0 && u < 1 ? 0.55 : 0;
  };
  return { group: g, update };
};

// ---------------- S2: 1889 — the fair ----------------
const buildFair = () => {
  const g = new THREE.Group();
  g.add(groundDisc(34, 0x9a8a72));
  const tower = makeEiffelTower({ height: 11 });
  tower.group.position.set(0, 0, -6);
  g.add(tower.group);
  const pavL = makeFairPavilion({ w: 7.5, h: 3 });
  pavL.position.set(-5.2, 0, -2.2);
  pavL.rotation.y = 0.32;
  g.add(pavL);
  const pavR = makeFairPavilion({ w: 7.5, h: 3 });
  pavR.position.set(5.2, 0, -2.2);
  pavR.rotation.y = -0.32;
  g.add(pavR);
  const crowdA = makeCrowd(14, 3);
  crowdA.position.set(-0.4, 0, 2.4);
  g.add(crowdA);
  const crowdB = makeCrowd(8, 11);
  crowdB.position.set(-3.1, 0, 0.2);
  crowdB.rotation.y = 0.45;
  g.add(crowdB);
  const flags: THREE.Mesh[] = [];
  [-2.7, 2.7].forEach((x) => {
    const fp = flagPole({ h: 3.4 });
    fp.group.position.set(x, 0, -0.6);
    g.add(fp.group);
    flags.push(fp.flag);
  });
  // INTERRUPT: a photographer's flash pops in the crowd
  const flash = makeHalo(0xffffff, 2.2, 0);
  flash.position.set(1.4, 1.5, 1.6);
  g.add(flash);
  const update = (f: number, from: number, len: number) => {
    const t = f / 30;
    const p = clamp01((f - from) / Math.max(1, len));
    flags.forEach((fl, i) => { fl.rotation.y = Math.sin(t * 2.2 + i * 1.7) * 0.28; });
    const fl2 = Math.exp(-Math.pow((p - 0.55) * 26, 2)) + Math.exp(-Math.pow((p - 0.72) * 30, 2)) * 0.7;
    (flash.material as THREE.SpriteMaterial).opacity = Math.min(0.85, fl2);
  };
  return { group: g, update };
};

// ---------------- S3: the protest ----------------
const buildProtest = () => {
  const g = new THREE.Group();
  g.add(groundDisc(30, 0xa08e76));
  const tower = makeEiffelTower({ height: 10.5 });
  tower.group.position.set(-2.6, 0, -8);
  g.add(tower.group);
  [3.5, 8].forEach((x, i) => {
    const roof = makeRooftopBlock({ w: 4.6, seed: 31 + i * 5 });
    roof.position.set(x, 0, -9.5);
    g.add(roof);
  });
  // the two artists, staged exactly at ACTORS[3]
  const [aDef, bDef] = ACTORS[3];
  const placard = makeHuman({ ...HUMAN_PRESETS.bapak, shirtCol: 0x3a3f4a, pantsCol: 0x2c2c30, expr: "stern" });
  placard.wrap.position.set(aDef.pos[0], aDef.pos[1], aDef.pos[2]);
  placard.wrap.rotation.y = 0.15;
  g.add(placard.wrap);
  // the placard itself: pole + white board, held high in his right hand
  const board = new THREE.Group();
  const pole = cyl(0.018, 0.018, 1.15, std(0x5d4630, 0.8, 0), 8);
  pole.position.y = 0.55;
  board.add(pole);
  const panel = box(0.72, 0.46, 0.03, std(0xf2ede2, 0.9, 0), 0, 1.28, 0);
  panel.userData.noShadow = true;
  board.add(panel);
  const bar = box(0.56, 0.07, 0.035, std(0xb5443c, 0.8, 0), 0, 1.3, 0.005);
  bar.userData.noShadow = true;
  board.add(bar);
  board.position.set(aDef.pos[0] + 0.34, 1.06, aDef.pos[2] + 0.05);
  board.rotation.z = -0.06;
  g.add(board);
  const orator = makeHuman({ ...HUMAN_PRESETS.pria, shirtCol: 0x6e4a2e, pantsCol: 0x33383f, expr: "stern" });
  orator.wrap.position.set(bDef.pos[0], bDef.pos[1], bDef.pos[2]);
  orator.wrap.rotation.y = -0.2;
  g.add(orator.wrap);
  // a listener + scattered protest leaflets
  const listener = makeFigure({ pose: "listen", seed: 5, shirt: "#5a6e46" });
  listener.group.position.set(-1.45, 0, 0.35);
  listener.group.rotation.y = 0.55;
  g.add(listener.group);
  const leafM = std(0xe8e2d4, 0.95, 0);
  const rnd = prng(23);
  for (let i = 0; i < 9; i++) {
    const leaf = box(0.22, 0.008, 0.3, leafM, (rnd() - 0.5) * 3.4, 0.012, 0.4 + rnd() * 1.8);
    leaf.rotation.y = rnd() * 3;
    leaf.userData.noShadow = true;
    g.add(leaf);
  }
  const update = (f: number, from: number, len: number) => {
    const t = f / 30;
    const p = clamp01((f - from) / Math.max(1, len));
    poseHuman(placard.ch, t, "wave");
    // INTERRUPT: mid-shot the orator stops talking and POINTS at the tower
    poseHuman(orator.ch, t, p < 0.48 ? "talk" : "point");
    board.rotation.z = -0.06 + Math.sin(t * 1.9) * 0.03;
    board.position.y = 1.06 + Math.sin(t * 2.6) * 0.012;
  };
  return { group: g, update };
};

// ---------------- S4: the summit lab ----------------
const buildSummitLab = () => {
  const g = new THREE.Group();
  const tower = makeEiffelTower({ height: 11 });
  tower.group.position.set(0, 0, -1);
  g.add(tower.group);
  const deckY = 9.735;
  // the lab deck: a wooden disc terrace around the summit
  const deck = cyl(0.98, 0.98, 0.06, std(0x6e5232, 0.75, 0.05), 24);
  deck.position.set(0, deckY + 0.03, -1);
  g.add(deck);
  const rail = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.02, 6, 30), std(0x5d4430, 0.55, 0.4));
  rail.rotation.x = Math.PI / 2;
  rail.position.set(0, deckY + 0.55, -1);
  rail.castShadow = true;
  g.add(rail);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    g.add(box(0.03, 0.55, 0.03, std(0x5d4430, 0.55, 0.4), Math.cos(a) * 0.95, deckY + 0.3, -1 + Math.sin(a) * 0.95));
  }
  // Eiffel himself, staged exactly at ACTORS[4]
  const aDef = ACTORS[4][0];
  const eiffel = makeHuman({ ...HUMAN_PRESETS.bapak, shirtCol: 0x2e3440, pantsCol: 0x23242a, expr: "flat" });
  eiffel.wrap.position.set(aDef.pos[0], aDef.pos[1], aDef.pos[2]);
  eiffel.wrap.rotation.y = -0.5;
  g.add(eiffel.wrap);
  // instruments: a table with flask + books, a telescope, an anemometer
  const tbl = table({ w: 0.72, d: 0.45, col: "#5d4630" });
  tbl.position.set(-0.42, deckY + 0.06, -1.3);
  tbl.rotation.y = 0.4;
  g.add(tbl);
  const book = makeBook({ w: 0.24, h: 0.05, d: 0.18, coverCol: 0x7a3a2e });
  book.position.set(-0.5, deckY + 0.79, -1.32);
  book.rotation.y = 0.7;
  g.add(book);
  const scope = makeTelescope({ scale: 0.5 });
  scope.group.position.set(0.52, deckY + 0.06, -1.42);
  scope.group.rotation.y = -0.7;
  scope.tubePivot.rotation.x = -0.55;
  g.add(scope.group);
  const anem = new THREE.Group();
  anem.position.set(-0.72, deckY + 0.06, -0.62);
  const anemPole = cyl(0.02, 0.025, 0.95, std(0x3a3d42, 0.45, 0.8), 8);
  anemPole.position.y = 0.48;
  anem.add(anemPole);
  const spinner = new THREE.Group();
  spinner.position.y = 0.98;
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const arm = box(0.3, 0.02, 0.02, std(0x3a3d42, 0.45, 0.8), Math.cos(a) * 0.14, 0, Math.sin(a) * 0.14);
    arm.rotation.y = -a;
    spinner.add(arm);
    const cup = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), std(0xb08a3a, 0.35, 0.9));
    cup.position.set(Math.cos(a) * 0.28, 0, Math.sin(a) * 0.28);
    cup.castShadow = true;
    spinner.add(cup);
  }
  anem.add(spinner);
  g.add(anem);
  // the city far below + drifting cloud halos
  [-8, -3, 4, 9].forEach((x, i) => {
    const roof = makeRooftopBlock({ w: 4.5, seed: 41 + i * 3 });
    roof.position.set(x, 0, -15 - (i % 2) * 3);
    g.add(roof);
  });
  const pantheon = makePantheonDome({ scale: 1.25 });
  pantheon.position.set(8.5, 0, -16);
  g.add(pantheon);
  const clouds: THREE.Sprite[] = [];
  [[-7, 12.2, -14], [6, 13, -16], [0, 13.8, -19]].forEach(([x, y, z], i) => {
    const c = makeHalo(0xffffff, 7.5 + i * 1.5, 0.08);
    c.position.set(x, y, z);
    clouds.push(c);
    g.add(c);
  });
  const update = (f: number) => {
    const t = f / 30;
    poseHuman(eiffel.ch, t, "point");
    spinner.rotation.y = t * 2.6;
    clouds.forEach((c, i) => { c.position.x += Math.sin(t * 0.11 + i * 2.2) * 0.0012; });
  };
  return { group: g, update };
};

// ---------------- S5: 1898 — the first signal ----------------
const buildRadio = () => {
  const g = new THREE.Group();
  // foreground terrace (the summit station, staged low and near)
  const terrace = box(8, 0.5, 5.5, std(0x9a8a76, 0.9, 0), 0, 0.25, 1.6);
  g.add(terrace);
  g.add(box(8.4, 0.16, 5.9, std(0xbfb094, 0.9, 0), 0, 0.55, 1.6));
  const spark = makeSparkTransmitter({ scale: 1.15 });
  spark.group.position.set(-0.55, 0.63, 1.2);
  spark.group.rotation.y = 0.25;
  g.add(spark.group);
  const sparkWorld = new THREE.Vector3(0.05, 1.88, 1.32);
  // a receiving halo on the terrace edge — the operator's marker
  const opGlow = makeHalo(0x9fd4ff, 0.8, 0.3);
  opGlow.position.copy(sparkWorld);
  g.add(opGlow);
  // the city between: a row of rooftops, sunk low so the arc
  // flies clear above them
  [-5.2, 0.2, 5.4].forEach((x, i) => {
    const roof = makeRooftopBlock({ w: 4.6 + (i % 2), seed: 55 + i * 4 });
    roof.position.set(x, -1.15, -8);
    g.add(roof);
  });
  // tower (the transmitter) and Panthéon (the receiver)
  const tower = makeEiffelTower({ height: 12 });
  tower.group.position.set(-2.9, 0, -13.5);
  g.add(tower.group);
  const pantheon = makePantheonDome({ scale: 1.5 });
  pantheon.position.set(4.6, 0, -14.5);
  g.add(pantheon);
  const tipA = new THREE.Vector3(-2.9, 12, -13.5);
  const tipB = new THREE.Vector3(4.6, 5.9, -14.5);
  const arcCurve = new THREE.CatmullRomCurve3([
    tipA, new THREE.Vector3(-0.9, 12.8, -14), new THREE.Vector3(1.8, 11.2, -14.5), tipB,
  ]);
  const arcTube = new THREE.Mesh(new THREE.TubeGeometry(arcCurve, 40, 0.02, 5),
    new THREE.MeshBasicMaterial({ color: 0x59d7ff, transparent: true, opacity: 0.14 }));
  arcTube.userData.noShadow = true;
  g.add(arcTube);
  // the pulses: halos ridden along the arc by shot progress
  const pulses: THREE.Sprite[] = [];
  for (let i = 0; i < 4; i++) {
    const h = makeHalo(0x8fe8ff, 1.05, 0);
    pulses.push(h);
    g.add(h);
  }
  const recvFlash = makeHalo(0x8fe8ff, 3.2, 0);
  recvFlash.position.copy(tipB);
  g.add(recvFlash);
  const trains = new PulseTrain(arcCurve, 3, 0x59d7ff, 0.5, 0.05);
  trains.addTo(g);
  const update = (f: number, from: number, len: number) => {
    const t = f / 30;
    const p = clamp01((f - from) / Math.max(1, len));
    spark.update(t);
    trains.update(t, 0.35);
    // INTERRUPT: at p≈0.2 the signal LEAPS — four pulses cross in a row
    const u0 = clamp01((p - 0.2) / 0.62);
    pulses.forEach((h, i) => {
      const u = u0 - i * 0.055;
      if (u <= 0 || u >= 1) { (h.material as THREE.SpriteMaterial).opacity = 0; return; }
      h.position.copy(arcCurve.getPointAt(u));
      (h.material as THREE.SpriteMaterial).opacity = 0.9 * Math.sin(u * Math.PI);
    });
    const arrived = Math.exp(-Math.pow((u0 - 1) * 7, 2));
    (recvFlash.material as THREE.SpriteMaterial).opacity = arrived * 0.8;
    (opGlow.material as THREE.SpriteMaterial).opacity = 0.22 + Math.sin(t * 5.1) * 0.08;
  };
  return { group: g, update };
};

// ---------------- S6: 1903 — Ferrié's aerials ----------------
const buildAntenna = () => {
  const g = new THREE.Group();
  g.add(groundDisc(34, 0x5f7a44, 1));
  const path = box(3.2, 0.03, 16, std(0x9a8a72, 1, 0), 0, 0.015, 1);
  g.add(path);
  const tower = makeEiffelTower({ height: 11 });
  tower.group.position.set(0, 0, -6);
  g.add(tower.group);
  const wires = makeAntennaWires(new THREE.Vector3(0, 11, -6), [
    new THREE.Vector3(3.4, 0, 0.8), new THREE.Vector3(-3.4, 0, 0.8),
    new THREE.Vector3(1.9, 0, 3.4), new THREE.Vector3(-1.9, 0, 3.4),
  ], { sag: 0.85, pylonH: 1.25 });
  g.add(wires.group);
  // the officer, staged exactly at ACTORS[6]
  const oDef = ACTORS[6][0];
  const officer = makeHuman({ ...HUMAN_PRESETS.petugas, expr: "stern" });
  officer.wrap.position.set(oDef.pos[0], oDef.pos[1], oDef.pos[2]);
  officer.wrap.rotation.y = -0.25;
  g.add(officer.wrap);
  // his field kit: the spark set on a crate beside him
  const crate = box(0.9, 0.42, 0.7, std(0x6e5232, 0.8, 0), 1.75, 0.21, 2.7);
  g.add(crate);
  const spark = makeSparkTransmitter({ scale: 0.62 });
  spark.group.position.set(1.75, 0.42, 2.7);
  spark.group.rotation.y = -0.4;
  g.add(spark.group);
  const aide = makeFigure({ pose: "listen", seed: 9, shirt: "#4a5a74" });
  aide.group.position.set(-1.5, 0, 2.5);
  aide.group.rotation.y = 0.4;
  g.add(aide.group);
  // INTERRUPT: a pulse races DOWN the nearest wire to the pylon
  const runner = makeHalo(0x8fe8ff, 0.85, 0);
  g.add(runner);
  const wireCurve = wires.curves[0];
  const update = (f: number, from: number, len: number) => {
    const t = f / 30;
    const p = clamp01((f - from) / Math.max(1, len));
    poseHuman(officer.ch, t, "point");
    spark.update(t);
    const u = clamp01((p - 0.42) / 0.3);
    if (u > 0 && u < 1) {
      runner.position.copy(wireCurve.getPointAt(u));
      (runner.material as THREE.SpriteMaterial).opacity = 0.9 * Math.sin(u * Math.PI);
    } else {
      (runner.material as THREE.SpriteMaterial).opacity = 0;
    }
  };
  return { group: g, update };
};

// ---------------- S7: 1910 — saved by a stamp ----------------
const buildSaved = () => {
  const g = new THREE.Group();
  g.add(groundDisc(32, 0xa08e76));
  const tower = makeEiffelTower({ height: 10.5 });
  tower.group.position.set(-2.4, 0, -6.5);
  g.add(tower.group);
  // the neighbour that did NOT survive: pavilion under demolition —
  // scaffolding, rubble, a crane, its dome already gone to scrap
  const pav = makeFairPavilion({ w: 6.4, h: 2.7 });
  pav.position.set(4.1, -0.15, -4.6);
  pav.rotation.y = -0.3;
  pav.scale.y = 0.82;
  g.add(pav);
  const scafM = std(0x7a6248, 0.8, 0);
  [-1.6, 0, 1.6].forEach((dx) => {
    const pole = cyl(0.035, 0.035, 3.1, scafM, 8);
    pole.position.set(4.1 + dx, 1.55, -2.6);
    g.add(pole);
  });
  [1.5, 2.9].forEach((y) => {
    const plank = box(3.8, 0.06, 0.4, scafM, 4.1, y, -2.6);
    g.add(plank);
  });
  const rubbleM = std(0x8d8478, 1, 0);
  const rnd = prng(37);
  for (let i = 0; i < 8; i++) {
    const r = box(0.3 + rnd() * 0.4, 0.18 + rnd() * 0.22, 0.3 + rnd() * 0.3, rubbleM,
      2.6 + rnd() * 3.2, 0.12, -1.9 + rnd() * 0.9);
    r.rotation.y = rnd() * 2;
    g.add(r);
  }
  const crane = makeCrane({ h: 5.2, jibLen: 4.2 });
  crane.group.position.set(6.4, 0, -6.4);
  crane.group.rotation.y = 2.6;
  g.add(crane.group);
  const scrap = makeIronPile({ n: 6, len: 2, seed: 1910 });
  scrap.position.set(5.6, 0, -2.2);
  scrap.rotation.y = 0.6;
  g.add(scrap);
  // the stamp desk, foreground: the clerk of ACTORS[7] stands at it
  const cDef = ACTORS[7][0];
  const desk = new THREE.Group();
  desk.position.set(cDef.pos[0], 0, cDef.pos[2] + 0.52);
  desk.add(box(1.15, 0.05, 0.55, std(0x5d4630, 0.7, 0.05), 0, 0.74, 0));
  [-0.5, 0.5].forEach((x) => [-0.2, 0.2].forEach((z) => desk.add(box(0.05, 0.72, 0.05, std(0x4f3a22, 0.75, 0.05), x, 0.37, z))));
  const paper = box(0.44, 0.012, 0.6, std(0xf4efe4, 0.95, 0), -0.12, 0.775, 0);
  paper.rotation.y = 0.08;
  paper.userData.noShadow = true;
  desk.add(paper);
  const inkPad = box(0.16, 0.03, 0.16, std(0x8c2f26, 0.6, 0), 0.3, 0.78, 0.08);
  desk.add(inkPad);
  g.add(desk);
  // the stamp itself: handle + block, hovering over the paper
  const stamp = new THREE.Group();
  const handle = cyl(0.028, 0.04, 0.16, std(0x6e5232, 0.6, 0.05), 10);
  handle.position.y = 0.14;
  stamp.add(handle);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), std(0x6e5232, 0.6, 0.05));
  knob.position.y = 0.25;
  knob.castShadow = true;
  stamp.add(knob);
  stamp.add(box(0.2, 0.07, 0.2, std(0x3a3d42, 0.45, 0.7), 0, 0.035, 0));
  const stampBaseY = 0.78;
  stamp.position.set(cDef.pos[0] - 0.12, stampBaseY + 0.5, cDef.pos[2] + 0.52);
  g.add(stamp);
  // the red seal that appears when the stamp lands
  const seal = new THREE.Mesh(new THREE.CircleGeometry(0.085, 18),
    new THREE.MeshBasicMaterial({ color: 0xb03a2e, transparent: true, opacity: 0 }));
  seal.rotation.x = -Math.PI / 2;
  seal.rotation.z = 0.4;
  seal.position.set(cDef.pos[0] - 0.12, 0.783, cDef.pos[2] + 0.52);
  seal.userData.noShadow = true;
  g.add(seal);
  const clerk = makeHuman({ ...HUMAN_PRESETS.pria, shirtCol: 0x4a4f57, pantsCol: 0x2e3440, expr: "smile" });
  clerk.wrap.position.set(cDef.pos[0], cDef.pos[1], cDef.pos[2]);
  clerk.wrap.rotation.y = 0.1;
  g.add(clerk.wrap);
  const update = (f: number, from: number, len: number) => {
    const t = f / 30;
    const p = clamp01((f - from) / Math.max(1, len));
    // INTERRUPT: at p≈0.42 the stamp SLAMS down (overshoot ease),
    // the seal blooms, and the clerk turns to point at the tower
    const slam = easeOutBack(clamp01((p - 0.42) / 0.09));
    stamp.position.y = stampBaseY + 0.5 - 0.47 * Math.min(1, slam);
    stamp.position.x = (cDef.pos[0] - 0.12) + Math.sin(t * 1.8) * 0.008 * (p < 0.42 ? 1 : 0);
    (seal.material as THREE.MeshBasicMaterial).opacity = clamp01((p - 0.5) / 0.05) * 0.9;
    const sealS = 0.7 + 0.3 * easeOutBack(clamp01((p - 0.5) / 0.08));
    seal.scale.setScalar(Math.max(0.01, sealS));
    poseHuman(clerk.ch, t, p < 0.52 ? "talk" : "point");
    crane.hook.position.y = Math.sin(t * 0.7) * 0.03;
  };
  return { group: g, update };
};

// ---------------- S8: HYPOTHETICAL — the demolition ----------------
const buildDemolition = () => {
  const g = new THREE.Group();
  g.add(groundDisc(34, 0x6e6258, 1));
  // the tower, cut at 6.3 m — spire gone, stubs jagged
  const tower = makeEiffelTower({ height: 11, cut: 6.3, ironCol: 0x6b5138, braceCol: 0x52402c });
  tower.group.position.set(0, 0, -3);
  g.add(tower.group);
  // scaffolding against its front
  const scafM = std(0x77644c, 0.85, 0);
  [-1.6, 1.6].forEach((x) => {
    const pole = cyl(0.04, 0.04, 5.4, scafM, 8);
    pole.position.set(x, 2.7, -0.35);
    g.add(pole);
  });
  [2.2, 4.4].forEach((y) => g.add(box(3.6, 0.07, 0.45, scafM, 0, y, -0.35)));
  [-1.6, 1.6].forEach((x) => [2.2, 4.4].forEach((y) => {
    const diag = beam(new THREE.Vector3(x, y - 1.05, -0.35), new THREE.Vector3(-x, y + 1.05, -0.35), 0.03, scafM);
    g.add(diag);
  }));
  // the crane, jib reaching over the stump, the removed spire
  // section hanging from its hook
  const crane = makeCrane({ h: 6.6, jibLen: 5.4, ironCol: 0x403c36 });
  crane.group.position.set(4.6, 0, -0.4);
  crane.group.rotation.y = Math.PI + 0.18;
  g.add(crane.group);
  const chunk = new THREE.Group();
  {
    const ironC = std(0x6b5138, 0.6, 0.35);
    const braceC = std(0x52402c, 0.65, 0.3);
    const Hc = 2.2;
    const halfTop = 0.1, halfBot = 0.52;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      chunk.add(beam(
        new THREE.Vector3(sx * halfBot, -Hc, sz * halfBot),
        new THREE.Vector3(sx * halfTop, 0, sz * halfTop), 0.05, ironC));
    }
    [0.25, 0.55, 0.85].forEach((u) => {
      const y = -Hc * (1 - u);
      const h = lerp(halfBot, halfTop, u);
      const cs: THREE.Vector3[] = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz]) => new THREE.Vector3(sx * h, y, sz * h));
      for (let k = 0; k < 4; k++) chunk.add(beam(cs[k], cs[(k + 1) % 4], 0.03, braceC));
    });
    const rodC = cyl(0.015, 0.02, 0.5, ironC, 8);
    rodC.position.y = 0.25;
    chunk.add(rodC);
  }
  // hook world ≈ crane pos + rotated tip offset: tip local
  // (4.75, 5.55) → rotY π+0.18 → world (−0.22, ·, +0.47); the hook
  // hangs 2.9 below the tip → chunk top rides at y ≈ 2.6
  chunk.position.set(-0.22, 2.62, 0.47);
  g.add(chunk);
  // the chain from hook block to chunk top
  const chain = cyl(0.014, 0.014, 0.5, std(0x35322e, 0.55, 0.6), 6);
  chain.position.set(-0.22, 2.85, 0.47);
  g.add(chain);
  // scrap: two iron piles + a fallen girder row
  const pileA = makeIronPile({ n: 10, len: 2.6, seed: 41 });
  pileA.position.set(-2.7, 0, 0.9);
  pileA.rotation.y = 0.4;
  g.add(pileA);
  const pileB = makeIronPile({ n: 7, len: 2.1, seed: 97 });
  pileB.position.set(2.3, 0, 1.7);
  pileB.rotation.y = -0.7;
  g.add(pileB);
  // the crew: three figures at work
  const w1 = makeFigure({ pose: "point", seed: 21, shirt: "#6e6258" });
  w1.group.position.set(-1.3, 0, 1.5);
  w1.group.rotation.y = 0.35;
  g.add(w1.group);
  const w2 = makeFigure({ pose: "stand", seed: 22, shirt: "#5d5648" });
  w2.group.position.set(1.4, 0, 0.7);
  w2.group.rotation.y = -0.5;
  g.add(w2.group);
  const w3 = makeFigure({ pose: "walk", seed: 23, shirt: "#746a52" });
  w3.group.position.set(0.1, 0, 2.7);
  w3.group.rotation.y = 0.1;
  g.add(w3.group);
  const update = (f: number, from: number, len: number) => {
    const t = f / 30;
    const p = clamp01((f - from) / Math.max(1, len));
    // INTERRUPT: the hanging section sways — and sinks, slowly,
    // as the crew lowers it toward the scrap pile
    const sink = easeInOut(clamp01((p - 0.15) / 0.75));
    chunk.position.y = 2.62 - sink * 0.85;
    chunk.rotation.z = Math.sin(t * 0.9) * 0.045;
    chunk.rotation.x = Math.sin(t * 0.7 + 1.2) * 0.03;
    chain.position.y = 2.85 - sink * 0.85;
    chain.scale.y = 1 + sink * 1.6;
  };
  return { group: g, update };
};

// ---------------- S9: HYPOTHETICAL — the empty field ----------------
const buildEmptyField = () => {
  const g = new THREE.Group();
  g.add(groundDisc(36, 0x5c6e4e, 1));
  const path = box(2.6, 0.03, 18, std(0x8d8474, 1, 0), 0, 0.015, 1);
  g.add(path);
  // where the tower stood: a low struggling mast, wires sagging
  const mastM = std(0x5d4a34, 0.8, 0);
  const mast = cyl(0.06, 0.09, 3.1, mastM, 10);
  mast.position.set(0, 1.55, -3);
  g.add(mast);
  [2.2, 2.85].forEach((y) => {
    const cross = box(1.1 - (y - 2.2) * 0.3, 0.05, 0.05, mastM, 0, y, -3);
    g.add(cross);
  });
  const wires = makeAntennaWires(new THREE.Vector3(0, 3.1, -3), [
    new THREE.Vector3(2.9, 0, 1.4), new THREE.Vector3(-2.9, 0, 1.4),
  ], { sag: 0.95, pylonH: 0.9, wireCol: 0x3a3835 });
  g.add(wires.group);
  // the operator's hut + his little spark set outside the door
  const hut = new THREE.Group();
  hut.position.set(-2.1, 0, -1.1);
  hut.rotation.y = 0.35;
  hut.add(box(1.5, 1.15, 1.25, std(0x7d7264, 0.9, 0), 0, 0.58, 0));
  const roofH = box(1.7, 0.07, 1.45, std(0x4c4a44, 0.85, 0.1), 0, 1.22, 0);
  roofH.rotation.z = 0.06;
  hut.add(roofH);
  hut.add(box(0.5, 0.85, 0.04, std(0x3e3830, 0.9, 0), 0.3, 0.43, 0.64));
  g.add(hut);
  const crate = box(0.8, 0.36, 0.6, std(0x66503a, 0.85, 0), -1.15, 0.18, -0.25);
  g.add(crate);
  const spark = makeSparkTransmitter({ scale: 0.58 });
  spark.group.position.set(-1.15, 0.36, -0.25);
  spark.group.rotation.y = 0.5;
  g.add(spark.group);
  // one lone operator, listening for a signal that barely comes
  const op = makeFigure({ pose: "listen", seed: 31, shirt: "#5a6470" });
  op.group.position.set(-0.7, 0, 0.7);
  op.group.rotation.y = 0.3;
  g.add(op.group);
  // the horizon the tower used to own: rooftops + the dome, grey
  [-7, -2.5, 3, 7.5].forEach((x, i) => {
    const roof = makeRooftopBlock({ w: 4.4, seed: 63 + i * 6, stoneCol: 0xbdb09a, slateCol: 0x55626e });
    roof.position.set(x, -0.3, -13);
    g.add(roof);
  });
  const pantheon = makePantheonDome({ scale: 1.1, stoneCol: 0xa89a84, domeCol: 0x78828c });
  pantheon.position.set(6.8, 0, -14);
  g.add(pantheon);
  const pine1 = pineTree(3.6);
  pine1.position.set(-5.5, 0, -4);
  g.add(pine1);
  const pine2 = pineTree(3.1);
  pine2.position.set(5.8, 0, -5);
  g.add(pine2);
  // INTERRUPT: now and then a WEAK pulse crawls along one wire
  const runner = makeHalo(0x9fd4c9, 0.6, 0);
  g.add(runner);
  const wireCurve = wires.curves[0];
  const update = (f: number, from: number, len: number) => {
    const t = f / 30;
    spark.update(t);
    const cyc = (t % 6) / 6;
    const u = clamp01((cyc - 0.1) / 0.55);
    if (u > 0 && u < 1) {
      runner.position.copy(wireCurve.getPointAt(u));
      (runner.material as THREE.SpriteMaterial).opacity = 0.4 * Math.sin(u * Math.PI);
    } else {
      (runner.material as THREE.SpriteMaterial).opacity = 0;
    }
  };
  return { group: g, update };
};

// ---------------- S10: HYPOTHETICAL — Paris without its face ----------------
const buildSkyline = () => {
  const g = new THREE.Group();
  // the near rooftop we stand on: its slope fills the frame bottom
  const near = makeRooftopBlock({ w: 7, baseH: 1.6, seed: 71 });
  near.position.set(0, -2.35, 0.6);
  near.scale.setScalar(1.5);
  g.add(near);
  // the skyline row — with a GAP in the middle where the tower
  // should rise: portrait framing is narrow (half-width ≈ 2 m at
  // the skyline's depth), so the flanking blocks hug the gap at
  // ±2.9 and the dome peeks from behind the left one
  const row: [number, number, number][] = [[-2.9, 3.2, 81], [2.9, 3.2, 87]];
  row.forEach(([x, w, seed]) => {
    const b = makeRooftopBlock({ w, seed, stoneCol: 0xcabda6, slateCol: 0x5d6c7a });
    b.position.set(x, -0.1, -6.5);
    g.add(b);
  });
  const pantheon = makePantheonDome({ scale: 1.1, stoneCol: 0xbfb198, domeCol: 0x828e99 });
  pantheon.position.set(-2.7, 0, -9.5);
  g.add(pantheon);
  // INTERRUPT: a flock crosses the empty gap, left to right
  const birdM = std(0x2e3438, 0.8, 0);
  const birds: THREE.Mesh[] = [];
  const rnd = prng(101);
  for (let i = 0; i < 6; i++) {
    const bird = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.34, 5), birdM);
    bird.rotation.z = Math.PI / 2;
    bird.userData.noShadow = true;
    bird.userData.off = { x: (rnd() - 0.5) * 1.6, y: (rnd() - 0.5) * 0.7, z: (rnd() - 0.5) * 1.2, ph: rnd() * 6 };
    birds.push(bird);
    g.add(bird);
  }
  // one window in the gap-side block lights up, briefly, pointlessly
  const winGlow = makeHalo(0xffd9a0, 0.9, 0);
  winGlow.position.set(1.9, 1.35, -5.8);
  g.add(winGlow);
  const update = (f: number, from: number, len: number) => {
    const t = f / 30;
    const p = clamp01((f - from) / Math.max(1, len));
    const bx = lerp(-9, 9, clamp01((p - 0.12) / 0.72));
    birds.forEach((b) => {
      const o = b.userData.off as { x: number; y: number; z: number; ph: number };
      b.position.set(bx + o.x, 4.3 + o.y + Math.sin(t * 6 + o.ph) * 0.07, -8.5 + o.z);
      b.rotation.x = Math.sin(t * 9 + o.ph) * 0.35;
    });
    const glowU = Math.exp(-Math.pow((p - 0.58) * 9, 2));
    (winGlow.material as THREE.SpriteMaterial).opacity = glowU * 0.5;
  };
  return { group: g, update };
};

// ---------------- S11: TODAY — the payoff ----------------
const buildToday = () => {
  const g = new THREE.Group();
  g.add(groundDisc(34, 0x4a4038, 0.9));
  const tower = makeEiffelTower({ height: 11 });
  tower.group.position.set(0, 0, -4);
  g.add(tower.group);
  // THE SPARKLES: two point clouds riding the lattice profile,
  // twinkling in opposite phases (the famous scintillement)
  const mkSparkles = (seed: number, n: number) => {
    const rnd = prng(seed);
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const y = 0.3 + rnd() * 10.5;
      const half = towerHalfAt(Math.min(y, 9.7));
      const side = Math.floor(rnd() * 4);
      const along = (rnd() * 2 - 1) * half;
      let x = 0, z = 0;
      if (side === 0) { x = along; z = -half; } else if (side === 1) { x = along; z = half; }
      else if (side === 2) { x = -half; z = along; } else { x = half; z = along; }
      pos[i * 3] = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = z - 4;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xffd9a0, size: 0.16, map: glowTexture(), transparent: true, opacity: 0.6,
      depthWrite: false, blending: THREE.AdditiveBlending, alphaTest: 0.02,
    });
    const points = new THREE.Points(geo, mat);
    points.userData.noShadow = true;
    return { points, mat };
  };
  const spA = mkSparkles(201, 240);
  const spB = mkSparkles(307, 240);
  g.add(spA.points);
  g.add(spB.points);
  const summitHalo = makeHalo(0xffc06a, 3.4, 0.5);
  summitHalo.position.set(0, 10.4, -4);
  g.add(summitHalo);
  const baseHalo = makeHalo(0xffb060, 7, 0.22);
  baseHalo.position.set(0, 1.2, -3.4);
  g.add(baseHalo);
  // the happy crowd (figures only — see story.ts ACTORS note)
  const crowdA = makeCrowd(12, 21);
  crowdA.position.set(-1.5, 0, 2.7);
  g.add(crowdA);
  const crowdB = makeCrowd(8, 33);
  crowdB.position.set(2.6, 0, 1.4);
  crowdB.rotation.y = -0.5;
  g.add(crowdB);
  [-3.1, 3.1].forEach((x) => {
    const lamp = streetLamp({ on: true });
    lamp.group.position.set(x, 0, 0.4);
    g.add(lamp.group);
  });
  const update = (f: number) => {
    const t = f / 30;
    spA.mat.opacity = 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(t * 6.3));
    spB.mat.opacity = 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(t * 6.3 + Math.PI));
    (summitHalo.material as THREE.SpriteMaterial).opacity = 0.42 + Math.sin(t * 2.1) * 0.08;
  };
  return { group: g, update };
};

// ---------------- S12: the bookend ----------------
const buildBookend = () => {
  const g = new THREE.Group();
  g.add(groundDisc(34, 0x8a7a64));
  const tower = makeEiffelTower({ height: 11 });
  tower.group.position.set(0, 0, -3.5);
  g.add(tower.group);
  const sun = makeHalo(0xffc98a, 16, 0.45);
  sun.position.set(0, 3.8, -9.5);
  g.add(sun);
  const wash = makeHalo(0xf2a0b5, 12, 0.15);
  wash.position.set(0, 9.6, -8.5);
  g.add(wash);
  const pavL = makeFairPavilion({ w: 6, h: 2.4 });
  pavL.position.set(-7.5, 0, -7.5);
  pavL.rotation.y = 0.4;
  g.add(pavL);
  const pavR = makeFairPavilion({ w: 6, h: 2.4 });
  pavR.position.set(7.5, 0, -7.5);
  pavR.rotation.y = -0.4;
  g.add(pavR);
  const crowd = makeCrowd(7, 47);
  crowd.position.set(0.2, 0, 0.6);
  g.add(crowd);
  // the S1 echo: the ribbon of light climbs once more — and stays
  const climb = makeHalo(0xffd9a0, 1.7, 0);
  g.add(climb);
  const crown = makeHalo(0xffd9a0, 2.6, 0);
  crown.position.set(0, 11.1, -3.5);
  g.add(crown);
  const update = (f: number, from: number, len: number) => {
    const t = f / 30;
    const p = clamp01((f - from) / Math.max(1, len));
    (sun.material as THREE.SpriteMaterial).opacity = 0.42 + Math.sin(t * 0.55) * 0.05;
    const u = clamp01((p - 0.12) / 0.4);
    const y = lerp(0.4, 10.9, easeOutExpo(u));
    climb.position.set(0, y, -3.5 + towerHalfAt(Math.min(y, 9.7)) + 0.35);
    (climb.material as THREE.SpriteMaterial).opacity = u > 0 && u < 1 ? 0.55 : 0;
    (crown.material as THREE.SpriteMaterial).opacity = clamp01((p - 0.55) / 0.2) * (0.4 + Math.sin(t * 2.4) * 0.08);
  };
  return { group: g, update };
};

// ---------------- assembly ----------------
export const buildWorld = () => {
  const group = new THREE.Group();
  const shots = [
    buildCover(),
    buildFair(),
    buildProtest(),
    buildSummitLab(),
    buildRadio(),
    buildAntenna(),
    buildSaved(),
    buildDemolition(),
    buildEmptyField(),
    buildSkyline(),
    buildToday(),
    buildBookend(),
  ];
  shots.forEach((s) => group.add(s.group));
  const update = (f: number) => {
    const s = shotAt(f);
    shots.forEach((sh, i) => { sh.group.visible = i === s.id - 1; });
    shots[s.id - 1].update(f, s.from, s.to - s.from);
  };
  return { group, update };
};
