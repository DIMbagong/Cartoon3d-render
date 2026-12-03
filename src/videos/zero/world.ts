// World for "Bagaimana Jika Angka Nol Tidak Pernah Ditemukan?" —
// a METHOD v3 production: every place and prop comes from the
// reusable library (library/zero.ts — abacus, tally bundle, Roman
// tablet, dust board + bindu, the Zero Ring, manuscripts, axes,
// binary wall; machines.ts balance scale + book; glass.ts phone
// + halos; human.ts actors; figures.ts crowds). Hand-rolled here
// ONLY what the library lacks: tables of stone, Baghdad arches,
// the market stall, coin piles, the dark room's walls. Shots 8–10
// are the hypothetical branch — the same counting world gone
// cold, graded slate in story.ts. All animation is a pure
// function of the frame (seeded rng only), and every shot carries
// a mid-shot pattern interrupt (climbing light, falling chip, the
// dot's pulse, the 628 transformation, the debt pile landing, the
// arch glow, the coin pop, the dying ring-flicker, the graph that
// cannot start, the phone's last flicker, the zero pulse).
import * as THREE from "three";
import { ACTORS, clamp01, easeInOut, easeOutBack, easeOutCubic, easeOutExpo, shotAt } from "./story";
import {
  makeAbacus, makeAxesGrid, makeBinaryWall, makeDustBoard, makeManuscript,
  makeStoneTablet, makeTallyBundle, makeZeroRing,
} from "../../library/zero";
import { buildHuman, poseHuman, HUMAN_PRESETS, type HumanChar, type HumanOpts } from "../../library/human";
import { makeCrowd, makeFigure } from "../../library/figures";
import { glassPrng, makeHalo, makePhone } from "../../library/glass";
import { makeBalanceScale, makeBook } from "../../library/machines";
import { streetLamp, table } from "../../library/props";
import { pickClip, type PersonRig } from "../../library/models";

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

/** A pile of gold coins: a seeded stack of squat cylinders. */
const coinPile = (n: number, seed: number, r = 0.1): THREE.Group => {
  const g = new THREE.Group();
  const gold = std(0xd9a441, 0.3, 0.85);
  const goldD = std(0xb8892e, 0.35, 0.85);
  const rnd = prng(seed);
  for (let i = 0; i < n; i++) {
    const c = cyl(r * (0.92 + rnd() * 0.16), r * (0.92 + rnd() * 0.16), 0.028, i % 2 ? gold : goldD, 14);
    c.position.set((rnd() - 0.5) * 0.03, 0.014 + i * 0.029, (rnd() - 0.5) * 0.03);
    c.rotation.y = rnd() * 3;
    g.add(c);
  }
  return g;
};

// ---------------- S1: the cover — the ring over the counting world ----------------
const buildCover = () => {
  const g = new THREE.Group();
  g.add(groundDisc(34, 0x6b5a44));
  // the counting-board world under the ring: scored rings + marks
  const grooveM = std(0x4a3a28, 1, 0);
  [1.9, 2.9, 3.9].forEach((r) => {
    const ringLine = new THREE.Mesh(new THREE.TorusGeometry(r, 0.02, 5, 48), grooveM);
    ringLine.rotation.x = Math.PI / 2;
    ringLine.position.set(0, 0.012, -3.5);
    ringLine.userData.noShadow = true;
    g.add(ringLine);
  });
  const hero = makeZeroRing({ radius: 2.2, glow: 0.6 });
  hero.group.position.set(0, 0, -3.5);
  g.add(hero.group);
  const sun = makeHalo(0xffb060, 16, 0.45);
  sun.position.set(0, 3.4, -9);
  g.add(sun);
  const wash = makeHalo(0xf2a0b5, 12, 0.15);
  wash.position.set(0, 8.6, -8);
  g.add(wash);
  // the old tools at its feet
  const abacus = makeAbacus({ seed: 11 });
  abacus.group.position.set(-2.1, 0, -0.6);
  abacus.group.rotation.y = 0.5;
  g.add(abacus.group);
  const tally = makeTallyBundle({ seed: 12 });
  tally.position.set(2.05, 0, -0.4);
  tally.scale.setScalar(1.25);
  g.add(tally);
  const tablet = makeStoneTablet({ text: "MMXXVI", seed: 13 });
  tablet.position.set(2.75, 0, -2.6);
  tablet.rotation.y = -0.45;
  tablet.scale.setScalar(0.9);
  g.add(tablet);
  const board = makeDustBoard({ seed: 14 });
  board.group.position.set(-2.6, 0, 0.5);
  board.group.rotation.y = 0.4;
  g.add(board.group);
  // INTERRUPT: a ribbon of light travels AROUND the ring
  const spark = makeHalo(0xffd9a0, 1.5, 0);
  g.add(spark);
  const cy = 2.2 * 1.052;
  const update = (f: number, from: number, len: number) => {
    const t = f / 30;
    const p = clamp01((f - from) / Math.max(1, len));
    hero.ringMat.emissiveIntensity = 0.6 + Math.sin(t * 1.8) * 0.13;
    (sun.material as THREE.SpriteMaterial).opacity = 0.42 + Math.sin(t * 0.6) * 0.05;
    const u = clamp01((p - 0.3) / 0.38);
    if (u > 0 && u < 1) {
      const a = lerp(-Math.PI * 0.5, Math.PI * 1.5, easeOutExpo(u));
      spark.position.set(Math.cos(a) * 2.2, cy + Math.sin(a) * 2.2, -3.5 + 0.5);
      (spark.material as THREE.SpriteMaterial).opacity = 0.6 * Math.sin(u * Math.PI);
    } else {
      (spark.material as THREE.SpriteMaterial).opacity = 0;
    }
  };
  return { group: g, update };
};

// ---------------- S2: the Roman world ----------------
const buildRoman = () => {
  const g = new THREE.Group();
  g.add(groundDisc(30, 0x9c9078));
  // backdrop: two great inscribed tablets
  const tA = makeStoneTablet({ text: "MMXXVI", seed: 21 });
  tA.position.set(-2.0, 0, -2.7);
  tA.rotation.y = 0.3;
  tA.scale.setScalar(1.35);
  g.add(tA);
  const tB = makeStoneTablet({ text: "MDCLXVI", seed: 22 });
  tB.position.set(2.2, 0, -2.9);
  tB.rotation.y = -0.3;
  tB.scale.setScalar(1.2);
  g.add(tB);
  // the stone counting table in front of the counter
  const stoneM = std(0xa89a80, 0.95, 0);
  const slab = box(1.7, 0.08, 0.85, stoneM, 0.1, 0.78, 0.3);
  g.add(slab);
  [-0.65, 0.85].forEach((x) => g.add(box(0.14, 0.74, 0.7, stoneM, x, 0.37, 0.3)));
  const miniTablet = makeStoneTablet({ text: "XIV", seed: 23 });
  miniTablet.position.set(-0.25, 0.82, 0.22);
  miniTablet.rotation.y = 0.2;
  miniTablet.scale.setScalar(0.5);
  g.add(miniTablet);
  const tally = makeTallyBundle({ seed: 24 });
  tally.position.set(0.62, 0.82, 0.38);
  tally.scale.setScalar(0.72);
  g.add(tally);
  const abacus = makeAbacus({ seed: 25 });
  abacus.group.position.set(-1.45, 0, -0.5);
  abacus.group.rotation.y = 0.6;
  g.add(abacus.group);
  // the frustrated counter, staged exactly at ACTORS[2]
  const aDef = ACTORS[2][0];
  const counter = makeHuman({ ...HUMAN_PRESETS.bapak, shirtCol: 0xe8dcc0, pantsCol: 0x6e5a44, hairCol: 0x3a3230, expr: "stern" });
  counter.wrap.position.set(aDef.pos[0], aDef.pos[1], aDef.pos[2]);
  counter.wrap.rotation.y = -0.15;
  g.add(counter.wrap);
  // INTERRUPT: a chip of stone breaks off the great tablet and falls
  const chip = box(0.16, 0.12, 0.06, stoneM, -1.35, 1.95, -2.45);
  g.add(chip);
  const puff = makeHalo(0xd8ccb0, 0.9, 0);
  puff.position.set(-1.35, 0.25, -2.3);
  g.add(puff);
  const update = (f: number, from: number, len: number) => {
    const t = f / 30;
    const p = clamp01((f - from) / Math.max(1, len));
    poseHuman(counter.ch, t, p < 0.5 ? "talk" : "point");
    const drop = clamp01((p - 0.55) / 0.16);
    chip.position.y = 1.95 - drop * drop * 1.82;
    chip.rotation.z = drop * 1.4;
    (puff.material as THREE.SpriteMaterial).opacity = Math.exp(-Math.pow((p - 0.73) * 16, 2)) * 0.55;
  };
  return { group: g, update };
};

// ---------------- S3 + S4: India — the bindu, then 628 ----------------
// ONE stage built twice (the world does not change between the
// dot and the ring — only the dot does). `turning` selects the
// shot's animation: S3 the dot merely pulses; S4 it transforms.
const buildIndia = (turning: boolean) => {
  const g = new THREE.Group();
  g.add(groundDisc(30, 0xb59a68));
  // sandstone backdrop: blocks + a carved pillar pair
  const sandM = std(0xc4a878, 0.9, 0);
  const sandD = std(0xa8895c, 0.9, 0);
  [-3.1, 3.3].forEach((x, i) => {
    const pillar = cyl(0.22, 0.28, 3.1, i ? sandM : sandD, 12);
    pillar.position.set(x, 1.55, -3.1);
    g.add(pillar);
    g.add(box(0.7, 0.18, 0.7, sandD, x, 3.2, -3.1));
    g.add(box(0.66, 0.22, 0.66, sandD, x, 0.11, -3.1));
  });
  g.add(box(7.6, 0.5, 1.6, sandD, 0, 0.25, -3.6));
  // the dust board, front and centre
  const board = makeDustBoard({ seed: 628 });
  board.group.position.set(0.35, 0, 0.55);
  board.group.rotation.y = -0.14;
  g.add(board.group);
  // his manuscripts on a low stool beside the board
  const stool = box(0.55, 0.3, 0.45, std(0x6e5232, 0.8, 0), 1.35, 0.15, 0.15);
  g.add(stool);
  const ms = makeManuscript({ seed: 31 });
  ms.position.set(1.35, 0.3, 0.15);
  ms.rotation.y = -0.3;
  g.add(ms);
  const tally = makeTallyBundle({ seed: 32, potCol: 0x8a6a42 });
  tally.position.set(-1.5, 0, -0.3);
  g.add(tally);
  // the scholar, staged exactly at ACTORS[3]/ACTORS[4]
  const aDef = ACTORS[turning ? 4 : 3][0];
  const scholar = makeHuman({ ...HUMAN_PRESETS.pria, shirtCol: 0xd97c2e, pantsCol: 0x7a4a2a, hairCol: 0x1d1a17, expr: turning ? "smile" : "flat" });
  scholar.wrap.position.set(aDef.pos[0], aDef.pos[1], aDef.pos[2]);
  scholar.wrap.rotation.y = 0.55;
  g.add(scholar.wrap);
  // a halo that lives over the bindu's cell (board space → world:
  // the board sits at (0.35,0,0.55) rotY -0.14; the dot cell is at
  // board-local (0.32, sand, -0.2) ≈ world (0.64, 0.5, 0.39))
  const dotGlow = makeHalo(0xffc23e, turning ? 1.0 : 0.8, 0);
  dotGlow.position.set(0.64, 0.62, 0.39);
  g.add(dotGlow);
  const update = (f: number, from: number, len: number) => {
    const t = f / 30;
    const p = clamp01((f - from) / Math.max(1, len));
    if (!turning) {
      // S3: the dot is only a placeholder — it pulses, hopefully,
      // at mid-shot, and the scholar explains (talk, then point)
      poseHuman(scholar.ch, t, p < 0.55 ? "talk" : "point");
      const pulse = Math.exp(-Math.pow((p - 0.52) * 9, 2));
      board.dotMat.emissive.setHex(0xffa018);
      board.dotMat.emissiveIntensity = pulse * 0.85;
      board.dot.scale.setScalar(1 + pulse * 0.25);
      (dotGlow.material as THREE.SpriteMaterial).opacity = pulse * 0.5;
    } else {
      // S4 — 628: on the beat (p≈0.42) the dot SHRINKS away and
      // the RING blooms out of its cell with an overshoot, lit
      // from inside; the scholar throws his hands up (cheer)
      const beat = clamp01((p - 0.42) / 0.13);
      const grow = easeOutBack(beat);
      board.dot.scale.setScalar(Math.max(0.05, 1 - beat));
      // the ring blooms to ~3.1x its cell size — a dot becoming a
      // monument in miniature, impossible to miss at portrait scale
      board.ring.scale.setScalar(Math.max(0.001, grow * 3.1));
      board.ringMat.emissiveIntensity = 2.3 * beat - 0.9 * clamp01((p - 0.62) / 0.3) * beat;
      board.ring.position.y = board.sandY + 0.085 + (beat >= 1 ? Math.sin(t * 2.2) * 0.012 + 0.02 : 0);
      const burst = Math.exp(-Math.pow((p - 0.5) * 11, 2));
      (dotGlow.material as THREE.SpriteMaterial).opacity = burst * 0.6 + beat * 0.18;
      poseHuman(scholar.ch, t, p < 0.42 ? "point" : "cheer");
    }
  };
  return { group: g, update };
};

// ---------------- S5: debts & fortunes ----------------
const buildDebts = () => {
  const g = new THREE.Group();
  g.add(groundDisc(28, 0x8a6f4e));
  // a warm counting-house wall + columns behind
  const wallM = std(0xb59a72, 0.9, 0);
  g.add(box(10, 3.4, 0.3, wallM, 0, 1.7, -2.3));
  [-2.6, 2.6].forEach((x) => {
    const col = cyl(0.16, 0.2, 3.2, std(0xc4a878, 0.9, 0), 12);
    col.position.set(x, 1.6, -2.0);
    g.add(col);
  });
  // the table + the great balance
  const tbl = table({ w: 2.1, d: 0.8, col: "#5d4630" });
  tbl.position.set(0, 0, 0.5);
  g.add(tbl);
  const scale = makeBalanceScale();
  scale.group.scale.setScalar(0.82);
  scale.group.position.set(0, 0.74, 0.45);
  g.add(scale.group);
  // fortune rides the left pan from the start
  const fortune = coinPile(8, 51, 0.13);
  fortune.position.set(0, -0.42, 0);
  scale.pans[0].add(fortune);
  // the debt pile: ABSENT until mid-shot — the interrupt
  const debt = coinPile(8, 52, 0.13);
  debt.position.set(0, -0.42, 0);
  debt.scale.setScalar(0.001);
  scale.pans[1].add(debt);
  const flash = makeHalo(0xffd9a0, 1.6, 0);
  flash.position.set(0.55, 1.9, 0.5);
  g.add(flash);
  // the two men, staged exactly at ACTORS[5]
  const [dDef, cDef] = ACTORS[5];
  const debtor = makeHuman({ ...HUMAN_PRESETS.bapak, shirtCol: 0x7a6a52, pantsCol: 0x3a3630, expr: "flat" });
  debtor.wrap.position.set(dDef.pos[0], dDef.pos[1], dDef.pos[2]);
  debtor.wrap.rotation.y = 0.35;
  g.add(debtor.wrap);
  const creditor = makeHuman({ ...HUMAN_PRESETS.pria, shirtCol: 0x8c2f26, pantsCol: 0x2e2a26, expr: "grin" });
  creditor.wrap.position.set(cDef.pos[0], cDef.pos[1], cDef.pos[2]);
  creditor.wrap.rotation.y = -0.35;
  g.add(creditor.wrap);
  // ledgers + loose coins on the table
  const ledger = makeBook({ w: 0.34, h: 0.06, d: 0.26, coverCol: 0x4a3a5a });
  ledger.position.set(-0.7, 0.76, 0.62);
  ledger.rotation.y = 0.4;
  g.add(ledger);
  const loose = coinPile(3, 53, 0.09);
  loose.position.set(0.72, 0.74, 0.66);
  g.add(loose);
  const update = (f: number, from: number, len: number) => {
    const t = f / 30;
    const p = clamp01((f - from) / Math.max(1, len));
    scale.balance(t);
    // INTERRUPT: at p≈0.5 the debt lands on the empty pan —
    // pop with overshoot, a gold flash, and the talk turns
    const land = easeOutBack(clamp01((p - 0.5) / 0.12));
    debt.scale.setScalar(Math.max(0.001, land));
    (flash.material as THREE.SpriteMaterial).opacity = Math.exp(-Math.pow((p - 0.56) * 13, 2)) * 0.7;
    poseHuman(debtor.ch, t, p < 0.5 ? "talk" : "idle");
    poseHuman(creditor.ch, t, p < 0.56 ? "idle" : "point");
  };
  return { group: g, update };
};

// ---------------- S6: Baghdad, ±825 ----------------
const buildBaghdad = () => {
  const g = new THREE.Group();
  g.add(groundDisc(30, 0xbfae8e));
  // the arch colonnade: three sandstone arches across the back
  const sandM = std(0xd0bc96, 0.9, 0);
  const sandD = std(0xb09a72, 0.9, 0);
  const archAt = (x: number, z: number, s: number) => {
    const ag = new THREE.Group();
    [-0.55, 0.55].forEach((dx) => {
      const p = cyl(0.09, 0.11, 2.1, sandM, 10);
      p.position.set(dx, 1.05, 0);
      ag.add(p);
    });
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.09, 8, 20, Math.PI), sandD);
    arc.position.y = 2.1;
    arc.castShadow = true;
    ag.add(arc);
    ag.position.set(x, 0, z);
    ag.scale.setScalar(s);
    g.add(ag);
  };
  archAt(-2.3, -2.0, 1.05);
  archAt(0, -2.3, 1.2);
  archAt(2.3, -2.0, 1.05);
  g.add(box(9.5, 0.35, 1.4, sandD, 0, 0.17, -2.9));
  // teal shade cloth over the scholar's corner
  const cloth = box(2.6, 0.05, 1.8, std(0x2e8f86, 0.85, 0), 0.7, 2.6, 0.4);
  cloth.rotation.z = 0.05;
  g.add(cloth);
  [-1, 1].forEach((s) => {
    const pole = cyl(0.03, 0.03, 2.6, std(0x6e5232, 0.8, 0), 8);
    pole.position.set(0.7 + s * 1.3, 1.3, 1.25);
    g.add(pole);
  });
  // the lectern + the great manuscript, and a second stack
  const lectern = new THREE.Group();
  lectern.position.set(0.02, 0, 0.72);
  lectern.rotation.y = 0.3;
  const stand = box(0.5, 0.75, 0.4, std(0x6e5232, 0.75, 0.05), 0, 0.37, 0);
  lectern.add(stand);
  const msTop = box(0.62, 0.04, 0.46, std(0x5d4630, 0.75, 0.05), 0, 0.78, 0);
  msTop.rotation.x = -0.18;
  lectern.add(msTop);
  g.add(lectern);
  const ms = makeManuscript({ w: 0.8, seed: 61 });
  ms.position.set(0.02, 0.82, 0.72);
  ms.rotation.y = 0.3;
  ms.rotation.x = -0.1;
  g.add(ms);
  const ms2 = makeManuscript({ w: 0.7, leaves: 6, seed: 62 });
  ms2.position.set(-1.15, 0, 0.5);
  ms2.rotation.y = 0.9;
  g.add(ms2);
  // al-Khwarizmi, staged exactly at ACTORS[6]
  const aDef = ACTORS[6][0];
  const scholar = makeHuman({ ...HUMAN_PRESETS.dokter, shirtCol: 0x2e6e6a, pantsCol: 0x2e3a3a, expr: "smile" });
  scholar.wrap.position.set(aDef.pos[0], aDef.pos[1], aDef.pos[2]);
  scholar.wrap.rotation.y = -0.4;
  g.add(scholar.wrap);
  // INTERRUPT: a glow travels along the arch row — the idea spreads
  const traveller = makeHalo(0x7fe0d4, 1.3, 0);
  traveller.position.y = 2.6;
  g.add(traveller);
  const update = (f: number, from: number, len: number) => {
    const t = f / 30;
    const p = clamp01((f - from) / Math.max(1, len));
    poseHuman(scholar.ch, t, p < 0.5 ? "talk" : "point");
    const u = clamp01((p - 0.45) / 0.3);
    if (u > 0 && u < 1) {
      traveller.position.x = lerp(-2.3, 2.3, easeInOut(u));
      traveller.position.z = -1.9 + Math.sin(u * Math.PI) * 0.3;
      (traveller.material as THREE.SpriteMaterial).opacity = 0.65 * Math.sin(u * Math.PI);
    } else {
      (traveller.material as THREE.SpriteMaterial).opacity = 0;
    }
  };
  return { group: g, update };
};

// ---------------- S7: 1202 — the market ----------------
const buildMarket = (cast: PersonRig | null) => {
  const g = new THREE.Group();
  g.add(groundDisc(32, 0xa89468));
  // backdrop stalls + a tower silhouette of Pisa manners
  const stallBack = box(4.6, 1.9, 1.2, std(0xc4a878, 0.9, 0), -3.4, 0.95, -3.4);
  g.add(stallBack);
  const towerM = std(0xd8ccb0, 0.9, 0);
  const pisa = cyl(0.55, 0.65, 3.6, towerM, 14);
  pisa.position.set(3.6, 1.8, -4.2);
  pisa.rotation.z = 0.045;
  g.add(pisa);
  // THE stall: posts, striped awning, counter
  const woodM = std(0x6e5232, 0.8, 0);
  [[-1.15, 1.15], [1.35, 1.15], [-1.15, 2.15], [1.35, 2.15]].forEach(([x, z]) => {
    const post = cyl(0.035, 0.045, 2.3, woodM, 8);
    post.position.set(x + 0.1, 1.15, z);
    g.add(post);
  });
  const awnA = box(3.0, 0.05, 1.5, std(0xb5443c, 0.85, 0), 0.2, 2.38, 1.65);
  awnA.rotation.x = 0.16;
  g.add(awnA);
  const awnB = box(3.0, 0.05, 0.5, std(0xe8dcc0, 0.85, 0), 0.2, 2.28, 2.32);
  awnB.rotation.x = 0.16;
  g.add(awnB);
  const counter = table({ w: 2.3, d: 0.65, col: "#5d4630" });
  counter.position.set(0.25, 0, 1.5);
  g.add(counter);
  // the Liber Abaci on the counter (in front of the merchant) +
  // coins + the new abacus at the counter's far end
  const book = makeBook({ w: 0.46, h: 0.09, d: 0.34, coverCol: 0x7a3a2e });
  book.position.set(0.52, 0.78, 1.52);
  book.rotation.y = 0.25;
  g.add(book);
  const coins = coinPile(5, 71, 0.09);
  coins.position.set(1.05, 0.74, 1.6);
  g.add(coins);
  const abacus = makeAbacus({ seed: 72 });
  abacus.group.scale.setScalar(0.72);
  abacus.group.position.set(-0.62, 0.74, 1.45);
  abacus.group.rotation.y = -0.3;
  g.add(abacus.group);
  // the discarded Roman tablet, leaning dead at the stall's side
  const dead = makeStoneTablet({ text: "MMXXVI", seed: 73 });
  dead.position.set(-1.7, 0, 0.7);
  dead.rotation.set(-0.22, 0.5, 0.12);
  dead.scale.setScalar(0.95);
  g.add(dead);
  // Fibonacci, staged exactly at ACTORS[7]
  const aDef = ACTORS[7][0];
  const merchant = makeHuman({ ...HUMAN_PRESETS.pria, shirtCol: 0x3e7d4e, pantsCol: 0x3a3630, expr: "grin" });
  merchant.wrap.position.set(aDef.pos[0], aDef.pos[1], aDef.pos[2]);
  merchant.wrap.rotation.y = -0.2;
  g.add(merchant.wrap);
  // the Blender-workshop guest (optional cast): the merchant's
  // partner at the counter's right end — only when a repaired
  // rig was supplied. (Two earlier spots failed verification: one
  // behind the abacus read as a faceted blob; one in the near
  // foreground fell outside the narrow portrait frustum.)
  if (cast) {
    cast.group.position.set(1.05, 0, 1.0);
    cast.group.rotation.y = 0.25;
    g.add(cast.group);
  }
  // bustle (figures) — kept to the sides and the back so the
  // merchant owns the centre of the frame
  const crowd = makeCrowd(7, 75);
  crowd.position.set(2.9, 0, -2.4);
  g.add(crowd);
  // INTERRUPT: the coin pile GROWS — trade explodes
  const flash = makeHalo(0xffd9a0, 1.3, 0);
  flash.position.set(1.05, 1.15, 1.6);
  g.add(flash);
  const update = (f: number, from: number, len: number) => {
    const t = f / 30;
    const p = clamp01((f - from) / Math.max(1, len));
    const grow = easeOutBack(clamp01((p - 0.5) / 0.14));
    coins.scale.setScalar(Math.max(0.55, 0.55 + 0.75 * grow));
    (flash.material as THREE.SpriteMaterial).opacity = Math.exp(-Math.pow((p - 0.58) * 13, 2)) * 0.65;
    poseHuman(merchant.ch, t, p < 0.55 ? "talk" : "cheer");
    if (cast) cast.update(t);
  };
  return { group: g, update };
};

// ---------------- S8: HYPOTHETICAL — the abacus forever ----------------
const buildHypoCounter = () => {
  const g = new THREE.Group();
  g.add(groundDisc(30, 0x6e6258, 1));
  // the great grey tablet behind
  const tA = makeStoneTablet({ text: "MMXXVI", stoneCol: 0x8d9296, seed: 81 });
  tA.position.set(-1.9, 0, -2.6);
  tA.rotation.y = 0.3;
  tA.scale.setScalar(1.3);
  g.add(tA);
  // the abacus, huge and endless, centre-front
  const abacus = makeAbacus({ seed: 82, woodCol: 0x5d4a38, beadCol: 0x707880 });
  abacus.group.scale.setScalar(1.55);
  abacus.group.position.set(-0.55, 0, 0.1);
  abacus.group.rotation.y = 0.22;
  g.add(abacus.group);
  const tallyA = makeTallyBundle({ seed: 83, potCol: 0x6e6258 });
  tallyA.position.set(1.7, 0, 0.5);
  g.add(tallyA);
  const tallyB = makeTallyBundle({ seed: 84, potCol: 0x5d5648 });
  tallyB.position.set(-1.8, 0, 1.1);
  tallyB.scale.setScalar(0.85);
  g.add(tallyB);
  // the ring that NEVER forms: a dull arc with a gap at the top
  const arcM = std(0x767c82, 0.55, 0.5);
  const arc = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.15, 12, 44, 3.9), arcM);
  arc.position.set(0.4, 1.85, -3.4);
  arc.rotation.z = Math.PI * 0.78;
  arc.castShadow = true;
  g.add(arc);
  const arcBase = box(1.7, 0.16, 0.45, std(0x6e6258, 0.95, 0), 0.4, 0.08, -3.4);
  g.add(arcBase);
  // the lone counter, staged exactly at ACTORS[8]
  const aDef = ACTORS[8][0];
  const counter = makeHuman({ ...HUMAN_PRESETS.bapak, shirtCol: 0x6e6a62, pantsCol: 0x33383f, hairCol: 0x6a6a66, expr: "flat" });
  counter.wrap.position.set(aDef.pos[0], aDef.pos[1], aDef.pos[2]);
  counter.wrap.rotation.y = -0.3;
  g.add(counter.wrap);
  // INTERRUPT: at the gap, a weak flicker tries to close the ring
  // — and dies. The beads, meanwhile, shuttle forever.
  const flicker = makeHalo(0x9fd4c9, 0.85, 0);
  flicker.position.set(0.4, 3.32, -3.3);
  g.add(flicker);
  const shuttle = abacus.beads[1];
  const baseY = shuttle.map((b) => b.position.y);
  const update = (f: number, from: number, len: number) => {
    const t = f / 30;
    const p = clamp01((f - from) / Math.max(1, len));
    poseHuman(counter.ch, t, "talk");
    shuttle.forEach((b, i) => { b.position.y = baseY[i] + Math.sin(t * 1.6 + i * 0.9) * 0.035; });
    const tryU = Math.exp(-Math.pow((p - 0.52) * 14, 2)) + Math.exp(-Math.pow((p - 0.66) * 18, 2)) * 0.6;
    (flicker.material as THREE.SpriteMaterial).opacity = tryU * 0.4;
  };
  return { group: g, update };
};

// ---------------- S9: HYPOTHETICAL — the graph with no beginning ----------------
const buildNoOrigin = () => {
  const g = new THREE.Group();
  g.add(groundDisc(36, 0x4c565e, 1));
  const axes = makeAxesGrid({ size: 7, lineCol: 0x7e94a4 });
  axes.group.position.set(-1.7, 0, 1.5);
  g.add(axes.group);
  // THE POINT: no origin. The marker is simply not there.
  axes.origin.visible = false;
  // and the line cannot start AT anything: it floats, displaced,
  // dim — beginning mid-air where no point anchors it
  axes.line.position.set(1.1, 0.35, -0.5);
  axes.lineMat.emissiveIntensity = 0.12;
  // a second, fainter attempt that flickers and dies mid-shot
  const attemptMat = std(0x7e94a4, 0.5, 0.1, { emissive: 0x7e94a4, emissiveIntensity: 0, transparent: true, opacity: 0.6 });
  const attemptCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.2, 0.06, 0.1),
    new THREE.Vector3(1.4, 0.12, -0.6),
    new THREE.Vector3(2.6, 0.5, -1.3),
  ]);
  const attempt = new THREE.Mesh(new THREE.TubeGeometry(attemptCurve, 24, 0.028, 7), attemptMat);
  attempt.position.copy(axes.group.position);
  attempt.userData.noShadow = true;
  g.add(attempt);
  // cold slabs of a world that stalled
  const slabM = std(0x707880, 0.9, 0);
  [[-3.4, -2.4, 0.4], [3.8, -3.4, -0.3], [2.9, 1.9, 0.9]].forEach(([x, z, ry]) => {
    const s = box(1.3, 0.7, 0.9, slabM, x, 0.35, z);
    s.rotation.y = ry;
    g.add(s);
  });
  const update = (f: number, from: number, len: number) => {
    const p = clamp01((f - from) / Math.max(1, len));
    // INTERRUPT: the attempt line sparks alive at p≈0.45 — then dies
    const tryU = Math.exp(-Math.pow((p - 0.5) * 12, 2));
    attemptMat.emissiveIntensity = tryU * 0.7;
    axes.lineMat.emissiveIntensity = 0.12 + tryU * 0.1;
    void f;
  };
  return { group: g, update };
};

// ---------------- S10: HYPOTHETICAL — the dark room ----------------
const buildDarkRoom = () => {
  const g = new THREE.Group();
  // the room: floor, back wall, one side wall — all cold and dim
  const floor = box(11, 0.1, 9, std(0x3e444a, 0.95, 0), 0, -0.05, -0.5);
  g.add(floor);
  g.add(box(11, 4.6, 0.25, std(0x454c54, 0.95, 0), 0, 2.3, -3.4));
  const side = box(0.25, 4.6, 9, std(0x3c434b, 0.95, 0), -3.6, 2.3, -0.5);
  g.add(side);
  // the binary wall, dead: zeros dark, ones barely lit
  const wall = makeBinaryWall({ cols: 7, rows: 8, seed: 101, zeroCol: 0x8a6a2e, oneCol: 0x2e8f86 });
  wall.group.position.set(0.4, 0.1, -3.2);
  wall.group.scale.setScalar(0.92);
  g.add(wall.group);
  wall.zeroMats.forEach((m) => { m.emissiveIntensity = 0.02; m.color.setHex(0x4a4238); });
  wall.oneMats.forEach((m) => { m.emissiveIntensity = 0.13; });
  // the table + the dead phone, propped upright against a stack
  // of ledgers so its black screen faces the camera unmistakably
  const tbl = table({ w: 1.6, d: 0.8, col: "#33302c" });
  tbl.position.set(0, 0, 0.4);
  g.add(tbl);
  const lean1 = makeBook({ w: 0.42, h: 0.07, d: 0.3, coverCol: 0x2e2a30 });
  lean1.position.set(0.1, 0.77, 0.18);
  lean1.rotation.y = 0.15;
  g.add(lean1);
  const lean2 = makeBook({ w: 0.4, h: 0.06, d: 0.28, coverCol: 0x3a3438 });
  lean2.position.set(0.1, 0.84, 0.18);
  lean2.rotation.y = -0.1;
  g.add(lean2);
  const phone = makePhone({ w: 0.5, h: 1.0 });
  // a DEAD screen must be matte: the stock screen (roughness
  // 0.12) mirrors the key light into a bright silver slab
  phone.screenMat.roughness = 0.9;
  phone.screenMat.metalness = 0.0;
  phone.group.scale.setScalar(1.5);
  phone.group.rotation.x = -0.24;
  phone.group.rotation.y = 0.08;
  phone.group.position.set(0.1, 1.44, 0.38);
  g.add(phone.group);
  phone.screenMat.emissive.setHex(0x16232b);
  phone.screenMat.emissiveIntensity = 0;
  // a chair tipped against the table, a notebook of tallies
  const chair = new THREE.Group();
  chair.position.set(-1.15, 0, 0.9);
  chair.rotation.z = 0.1;
  chair.add(box(0.46, 0.05, 0.44, std(0x4a423a, 0.9, 0), 0, 0.46, 0));
  chair.add(box(0.46, 0.6, 0.05, std(0x4a423a, 0.9, 0), 0, 0.85, -0.2));
  [[-0.19, -0.19], [0.19, -0.19], [-0.19, 0.19], [0.19, 0.19]].forEach(([x, z]) => chair.add(box(0.045, 0.46, 0.045, std(0x3c362f, 0.9, 0), x, 0.23, z)));
  g.add(chair);
  const tally = makeTallyBundle({ seed: 102, potCol: 0x55483e });
  tally.position.set(1.05, 0, 0.1);
  tally.scale.setScalar(0.9);
  g.add(tally);
  const update = (f: number, from: number, len: number) => {
    const t = f / 30;
    const p = clamp01((f - from) / Math.max(1, len));
    // INTERRUPT 1: at p≈0.35 the phone screen flickers — weakly,
    // twice — and dies for good
    const fl = (Math.exp(-Math.pow((p - 0.35) * 30, 2)) + Math.exp(-Math.pow((p - 0.41) * 34, 2)) * 0.7)
      * (0.5 + 0.5 * Math.abs(Math.sin(t * 47)));
    phone.screenMat.emissiveIntensity = p < 0.5 ? fl * 0.5 : 0;
    // INTERRUPT 2: at p≈0.62 ONE zero on the wall tries to light
    const tryU = Math.exp(-Math.pow((p - 0.62) * 13, 2));
    if (wall.zeroMats[9]) {
      wall.zeroMats[9].emissiveIntensity = 0.02 + tryU * 0.55;
      wall.zeroMats[9].color.setHex(tryU > 0.4 ? 0x8a6a2e : 0x4a4238);
    }
  };
  return { group: g, update };
};

// ---------------- S11: TODAY — the payoff ----------------
const buildToday = () => {
  const g = new THREE.Group();
  g.add(groundDisc(34, 0x2e4a4a, 0.9));
  // the binary wall, ALIVE this time, bright behind everything
  const wall = makeBinaryWall({ cols: 8, rows: 9, seed: 111 });
  wall.group.position.set(0, 0, -3.6);
  wall.group.scale.setScalar(1.05);
  g.add(wall.group);
  // the phone, monumental on its pedestal, screen lit teal
  const pedestal = cyl(0.55, 0.7, 0.85, std(0x3a5a5e, 0.6, 0.3), 20);
  pedestal.position.set(0, 0.43, -0.7);
  g.add(pedestal);
  const phone = makePhone({ w: 0.5, h: 1.0 });
  phone.group.scale.setScalar(1.55);
  phone.group.position.set(0, 1.65, -0.7);
  g.add(phone.group);
  phone.screenMat.emissive.setHex(0x2fd8c8);
  phone.screenMat.emissiveIntensity = 0.85;
  const phoneGlow = makeHalo(0x2fd8c8, 2.6, 0.3);
  phoneGlow.position.set(0, 1.65, -0.45);
  g.add(phoneGlow);
  // floating zeros, bobbing over the crowd
  const rings = [
    { r: makeZeroRing({ radius: 0.52, glow: 0.8, plinth: false }), pos: [-1.55, 1.9, -1.9] as const, ph: 0 },
    { r: makeZeroRing({ radius: 0.4, glow: 0.8, plinth: false }), pos: [1.5, 2.3, -2.2] as const, ph: 2.1 },
    { r: makeZeroRing({ radius: 0.64, glow: 0.8, plinth: false }), pos: [0.25, 2.9, -2.9] as const, ph: 4.2 },
  ];
  rings.forEach(({ r, pos }) => {
    r.group.position.set(pos[0], pos[1], pos[2]);
    g.add(r.group);
  });
  // the crowd + lamps (figures only, like the Eiffel payoff)
  const crowdA = makeCrowd(11, 21);
  crowdA.position.set(-1.7, 0, 2.4);
  g.add(crowdA);
  const crowdB = makeCrowd(8, 33);
  crowdB.position.set(2.5, 0, 1.5);
  crowdB.rotation.y = -0.5;
  g.add(crowdB);
  [-3.1, 3.1].forEach((x) => {
    const lamp = streetLamp({ on: true });
    lamp.group.position.set(x, 0, 0.2);
    g.add(lamp.group);
  });
  const update = (f: number, from: number, len: number) => {
    const t = f / 30;
    const p = clamp01((f - from) / Math.max(1, len));
    rings.forEach(({ r, pos, ph }) => {
      r.group.position.y = pos[1] + Math.sin(t * 1.6 + ph) * 0.09;
      r.group.rotation.y = Math.sin(t * 0.7 + ph) * 0.16;
      r.ringMat.emissiveIntensity = 0.8 + Math.sin(t * 2.4 + ph) * 0.2;
    });
    // INTERRUPT: at p≈0.5 all zeros PULSE together + screen flash
    const pulse = Math.exp(-Math.pow((p - 0.5) * 10, 2));
    rings.forEach(({ r }) => { r.ringMat.emissiveIntensity += pulse * 1.1; });
    phone.screenMat.emissiveIntensity = 0.85 + pulse * 0.9 + Math.sin(t * 2.0) * 0.06;
    (phoneGlow.material as THREE.SpriteMaterial).opacity = 0.28 + pulse * 0.3;
  };
  return { group: g, update };
};

// ---------------- S12: the bookend ----------------
const buildBookend = () => {
  const g = new THREE.Group();
  g.add(groundDisc(34, 0x6b5a44));
  const hero = makeZeroRing({ radius: 1.9, glow: 0.6 });
  hero.group.position.set(0, 0, -3.2);
  g.add(hero.group);
  const sun = makeHalo(0xffc98a, 16, 0.45);
  sun.position.set(0, 3.6, -9.5);
  g.add(sun);
  const wash = makeHalo(0xf2a0b5, 12, 0.15);
  wash.position.set(0, 8.8, -8.5);
  g.add(wash);
  // the old tools, honoured at its feet — where the cover began
  const abacus = makeAbacus({ seed: 121 });
  abacus.group.position.set(-2.1, 0, -0.4);
  abacus.group.rotation.y = 0.5;
  g.add(abacus.group);
  const tally = makeTallyBundle({ seed: 122 });
  tally.position.set(2.05, 0, -0.2);
  tally.scale.setScalar(1.25);
  g.add(tally);
  const crowd = makeCrowd(7, 47);
  crowd.position.set(-2.4, 0, 0.1);
  g.add(crowd);
  // the S1 echo: light travels the ring once more — and STAYS
  const spark = makeHalo(0xffd9a0, 1.5, 0);
  g.add(spark);
  const crown = makeHalo(0xffd9a0, 2.8, 0);
  crown.position.set(0, 4.3, -3.2);
  g.add(crown);
  const cy = 1.9 * 1.052;
  const update = (f: number, from: number, len: number) => {
    const t = f / 30;
    const p = clamp01((f - from) / Math.max(1, len));
    hero.ringMat.emissiveIntensity = 0.6 + Math.sin(t * 1.8) * 0.13;
    (sun.material as THREE.SpriteMaterial).opacity = 0.42 + Math.sin(t * 0.55) * 0.05;
    const u = clamp01((p - 0.1) / 0.38);
    if (u > 0 && u < 1) {
      const a = lerp(-Math.PI * 0.5, Math.PI * 1.5, easeOutExpo(u));
      spark.position.set(Math.cos(a) * 1.9, cy + Math.sin(a) * 1.9, -3.2 + 0.5);
      (spark.material as THREE.SpriteMaterial).opacity = 0.6 * Math.sin(u * Math.PI);
    } else {
      (spark.material as THREE.SpriteMaterial).opacity = 0;
    }
    (crown.material as THREE.SpriteMaterial).opacity = clamp01((p - 0.55) / 0.2) * (0.4 + Math.sin(t * 2.4) * 0.08);
  };
  return { group: g, update };
};

// ---------------- assembly ----------------
export const buildWorld = (cast: PersonRig | null = null) => {
  const group = new THREE.Group();
  const shots = [
    buildCover(),
    buildRoman(),
    buildIndia(false),
    buildIndia(true),
    buildDebts(),
    buildBaghdad(),
    buildMarket(cast),
    buildHypoCounter(),
    buildNoOrigin(),
    buildDarkRoom(),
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

// Single-stage export for the style-test compositions
// (ZeroStat720 reuses the S4 India stage — buildIndia(true) —
// verbatim: same scholar, same dust-board rig, same beats).
export { buildIndia };
