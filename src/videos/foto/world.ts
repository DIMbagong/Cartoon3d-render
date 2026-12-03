// World for "Bagaimana Jika Foto Tidak Pernah Ditemukan?" —
// a METHOD v4 production directed in the SETAU KITA formula:
// every place and prop comes from the reusable library
// (library/foto.ts — camera obscura, pewter plate, window
// view, portrait + easel, film strip, projector, X-ray plate,
// dead screen, photo wall; glass.ts telescope + phone;
// zero.ts manuscripts + tallies; machines.ts books; props.ts
// tables + lamps; human.ts actors; figures.ts crowds).
// Hand-rolled here ONLY what the library lacks: the study's
// window wall, the throne, the cinema seats, the lab's star
// panel. Shots 6–10 are the hypothetical branch — the same
// world with the pictures gone, graded cooler in story.ts.
// All animation is a pure function of the frame (seeded rng
// only), and every shot carries a mid-shot pattern interrupt
// (flash pops, the sun arc, the cracking plate, the dying
// projector beam, the turning viewer).
import * as THREE from "three";
import { ACTORS, clamp01, easeInOut, easeOutBack, easeOutCubic, shotAt } from "./story";
import {
  makeBlankScreen, makeCameraObscura, makeEasel, makeFilmStrip,
  makePewterPlate, makePhotoWall, makePortraitFrame, makeProjector,
  makeWindowView, makeXrayPlate, type PewterPlateRig, type WindowViewRig,
} from "../../library/foto";
import { buildHuman, poseHuman, HUMAN_PRESETS, type HumanChar, type HumanOpts } from "../../library/human";
import { makeCrowd, makeFigure } from "../../library/figures";
import { glassPrng, makeHalo, makePhone, makeTelescope, makeTestTubeRack, type PhoneRig } from "../../library/glass";
import { makeManuscript, makeTallyBundle } from "../../library/zero";
import { makeBook } from "../../library/machines";
import { oilLamp, table } from "../../library/props";
import { setStreetCorner } from "../../library/sets";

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

/** gaussian bump centred at c, width w — the flash/flicker envelope */
const bump = (p: number, c: number, w: number) => Math.exp(-Math.pow((p - c) * w, 2));

const NIEPCE: HumanOpts = { ...HUMAN_PRESETS.bapak, shirtCol: 0x6e5232, pantsCol: 0x2e2a26, hairCol: 0x8f8f8c };

// ---------------- the study (S1/S3/S4/S5/S12 share the room) ----------------
// Hand-rolled walls around a REAL window opening (makeRoom's
// window carries a fixed light panel that would block the
// diorama), with library/foto.ts's window view behind it.
const buildStudyBase = () => {
  const g = new THREE.Group();
  const wallM = std(0xd8c096, 0.95, 0);
  const wallD = std(0xc2a878, 0.95, 0);
  const floor = box(9.5, 0.1, 7.5, std(0x7a5c38, 0.9, 0), 0, -0.05, 0);
  g.add(floor);
  // back wall (z=-3.5) in segments around the window opening
  // (window: centre x 0.55, w 2.0, sill 0.95, top 2.3; wall h 3.4)
  g.add(box(4.05, 3.4, 0.18, wallM, -2.475, 1.7, -3.5));
  g.add(box(2.95, 3.4, 0.18, wallD, 3.025, 1.7, -3.5));
  g.add(box(2.0, 0.95, 0.18, wallM, 0.55, 0.475, -3.5));
  g.add(box(2.0, 1.1, 0.18, wallD, 0.55, 2.85, -3.5));
  // left wall
  g.add(box(0.18, 3.4, 7.5, wallD, -4.5, 1.7, 0));
  // the view through the window: Le Gras rooftops
  const view: WindowViewRig = makeWindowView({ w: 2.0, h: 1.35 });
  view.group.position.set(0.55, 1.625, -3.56);
  g.add(view.group);
  // the desk + his things
  const desk = table({ w: 1.7, d: 0.8, col: "#5d4630" });
  desk.position.set(-0.25, 0, 0.55);
  g.add(desk);
  const ms = makeManuscript({ seed: 41 });
  ms.position.set(-0.72, 0.74, 0.42);
  ms.rotation.y = 0.4;
  g.add(ms);
  const book = makeBook({ w: 0.3, h: 0.055, d: 0.24, coverCol: 0x4a3a5a });
  book.position.set(0.28, 0.76, 0.68);
  book.rotation.y = -0.3;
  g.add(book);
  const tally = makeTallyBundle({ seed: 42, potCol: 0x8a6a42 });
  tally.position.set(-1.35, 0, 0.1);
  g.add(tally);
  const lamp = oilLamp({ on: true });
  lamp.position.set(0.62, 0.74, 0.38);
  lamp.scale.setScalar(0.9);
  g.add(lamp);
  return { group: g, view };
};

/** A pewter plate propped on the desk, leaning back toward the
 * window light — the S3/S5 hero placement. */
const deskPlate = (): PewterPlateRig => {
  const plate = makePewterPlate({});
  plate.group.position.set(-0.28, 0.98, 0.5);
  plate.group.rotation.x = -0.3;
  plate.group.rotation.y = 0.12;
  return plate;
};

// ---------------- S1: the cover — the study, the box, the window ----------------
const buildCover = () => {
  const base = buildStudyBase();
  const g = base.group;
  const obscura = makeCameraObscura({});
  obscura.group.position.set(0.5, 0, -0.9);
  obscura.group.rotation.y = Math.PI - 0.35;
  g.add(obscura.group);
  const plate = deskPlate();
  g.add(plate.group);
  const aDef = ACTORS[1][0];
  const niepce = makeHuman({ ...NIEPCE, expr: "flat" });
  niepce.wrap.position.set(aDef.pos[0], aDef.pos[1], aDef.pos[2]);
  niepce.wrap.rotation.y = 0.5;
  g.add(niepce.wrap);
  const update = (f: number, from: number, len: number) => {
    const t = f / 30;
    const p = clamp01((f - from) / Math.max(1, len));
    poseHuman(niepce.ch, t, p < 0.5 ? "point" : "talk");
    base.view.skyMat.color.setScalar(0.97 + Math.sin(t * 0.7) * 0.03);
    void len;
  };
  return { group: g, update };
};

// ---------------- S3: 1826 — the plate, hero on the desk ----------------
const buildPlate = () => {
  const base = buildStudyBase();
  const g = base.group;
  const plate = deskPlate();
  g.add(plate.group);
  // a second, still-blank plate leaning at the desk's side
  const blank = makePewterPlate({});
  blank.group.position.set(0.42, 0.86, 0.72);
  blank.group.rotation.set(-0.5, -0.4, 0);
  blank.group.scale.setScalar(0.8);
  g.add(blank.group);
  const glow = makeHalo(0xffc23e, 1.15, 0);
  glow.position.set(-0.28, 1.0, 0.32);
  g.add(glow);
  const aDef = ACTORS[3][0];
  const niepce = makeHuman({ ...NIEPCE, expr: "smile" });
  niepce.wrap.position.set(aDef.pos[0], aDef.pos[1], aDef.pos[2]);
  niepce.wrap.rotation.y = 0.55;
  g.add(niepce.wrap);
  const update = (f: number, from: number, len: number) => {
    const t = f / 30;
    const p = clamp01((f - from) / Math.max(1, len));
    // the photograph SURFACES: opacity climbs, then holds
    plate.imageMat.opacity = 0.25 + 0.7 * easeOutCubic(clamp01(p / 0.4));
    (glow.material as THREE.SpriteMaterial).opacity = 0.3 * bump(p, 0.42, 5) + 0.08;
    poseHuman(niepce.ch, t, p < 0.5 ? "talk" : "point");
    void len;
  };
  return { group: g, update };
};

// ---------------- S4: the exposure — eight hours of sun ----------------
const buildExposure = () => {
  const base = buildStudyBase();
  const g = base.group;
  const obscura = makeCameraObscura({});
  obscura.group.position.set(0.5, 0, -0.9);
  obscura.group.rotation.y = Math.PI - 0.2;
  g.add(obscura.group);
  // the plate he coats, on the desk
  const deskP = deskPlate();
  g.add(deskP.group);
  // the plate MOUNTED at the camera's back, waiting out the sun
  const mounted = makePewterPlate({});
  mounted.group.position.set(0.52, 1.06, -1.38);
  mounted.group.rotation.y = Math.PI - 0.2;
  mounted.group.scale.setScalar(0.9);
  g.add(mounted.group);
  const mountGlow = makeHalo(0xffc23e, 1.0, 0);
  mountGlow.position.set(0.52, 1.06, -1.2);
  g.add(mountGlow);
  // THE SUN: a bright disc + halo travelling its 8-hour arc
  // outside the window, and the warm light it throws in
  const sunDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.34, 24),
    new THREE.MeshBasicMaterial({ color: 0xfff2c0, fog: false }),
  );
  sunDisc.userData.noShadow = true;
  g.add(sunDisc);
  const sunHalo = makeHalo(0xffd9a0, 3.2, 0.55);
  g.add(sunHalo);
  const sunLight = new THREE.PointLight(0xffc98a, 0.6, 12, 1.2);
  g.add(sunLight);
  const aDef = ACTORS[4][0];
  const niepce = makeHuman({ ...NIEPCE, expr: "flat" });
  niepce.wrap.position.set(aDef.pos[0], aDef.pos[1], aDef.pos[2]);
  niepce.wrap.rotation.y = 0.5;
  g.add(niepce.wrap);
  const update = (f: number, from: number, len: number) => {
    const t = f / 30;
    const p = clamp01((f - from) / Math.max(1, len));
    // coating first (talk, hands busy), then he turns to wait
    poseHuman(niepce.ch, t, p < 0.41 ? "talk" : "idle");
    niepce.wrap.rotation.y = lerp(0.5, 2.35, easeInOut(clamp01((p - 0.38) / 0.14)));
    // THE SUN ARC (sync: swell f665→754 — the shot runs
    // f580–787, so p 0.41→0.84): the disc crosses the window
    // sky left→right over the rooftops, the room light travels
    // with it, and the mounted plate gathers its image-glow
    const arc = clamp01((p - 0.41) / 0.43);
    const a = lerp(Math.PI * 0.88, Math.PI * 0.12, easeInOut(arc));
    const sx = 0.55 + Math.cos(a) * 1.9;
    const sy = 0.35 + Math.sin(a) * 1.95;
    sunDisc.position.set(sx, sy, -5.15);
    sunHalo.position.set(sx, sy, -5.1);
    (sunHalo.material as THREE.SpriteMaterial).opacity = 0.35 + Math.sin(arc * Math.PI) * 0.3;
    sunLight.position.set(lerp(0.55, sx * 0.5, 0.6), 1.8, -2.6);
    sunLight.intensity = 0.35 + Math.sin(arc * Math.PI) * 0.85;
    const warm = Math.sin(arc * Math.PI);
    base.view.skyMat.color.setRGB(0.92 + warm * 0.14, 0.88 + warm * 0.1, 0.82 + warm * 0.05);
    (mountGlow.material as THREE.SpriteMaterial).opacity = arc * 0.4;
    mounted.imageMat.opacity = arc * 0.3; // the image is gathering
    void len;
  };
  return { group: g, update };
};

// ---------------- S5: the failure — the image cracks and dies ----------------
const buildFailure = () => {
  const base = buildStudyBase();
  const g = base.group;
  base.view.skyMat.color.setHex(0x9aa0a4); // the light outside greys too
  const plate = deskPlate();
  g.add(plate.group);
  const glow = makeHalo(0xffc23e, 1.15, 0);
  glow.position.set(-0.28, 1.0, 0.32);
  g.add(glow);
  const aDef = ACTORS[5][0];
  const niepce = makeHuman({ ...NIEPCE, expr: "flat" });
  niepce.wrap.position.set(aDef.pos[0], aDef.pos[1], aDef.pos[2]);
  niepce.wrap.rotation.y = 0.55;
  g.add(niepce.wrap);
  const update = (f: number, from: number, len: number) => {
    const t = f / 30;
    const p = clamp01((f - from) / Math.max(1, len));
    // it ALMOST forms (p<0.3) — then cracks spread (0.35–0.55)
    // and the image drains to blank grey (by 0.8)
    const form = easeOutCubic(clamp01(p / 0.3));
    const die = easeInOut(clamp01((p - 0.5) / 0.3));
    plate.imageMat.opacity = form * 0.8 * (1 - die) + 0.04;
    plate.crackMat.opacity = easeInOut(clamp01((p - 0.35) / 0.2)) * 0.95;
    (glow.material as THREE.SpriteMaterial).opacity = 0.25 * bump(p, 0.3, 5) * (1 - die);
    // and the inventor's head goes down with it
    poseHuman(niepce.ch, t, p < 0.45 ? "talk" : "idle");
    const droop = easeInOut(clamp01((p - 0.5) / 0.25));
    niepce.ch.headGroup.rotation.x += droop * 0.38;
    niepce.wrap.rotation.y = lerp(0.55, 0.15, droop);
    void len;
  };
  return { group: g, update };
};

// ---------------- the street (S2 today / S11 today again) ----------------
const buildStreet = (flashes: number[], seed: number, withRiser: boolean) => {
  const set = setStreetCorner();
  const g = new THREE.Group();
  g.add(set.group);
  // phone rigs parented to the actors' wraps — they ride the
  // breathing bob of the body that holds them
  const heldPhone = (parent: THREE.Group, x: number): PhoneRig => {
    const phone = makePhone({ w: 0.17, h: 0.34 });
    phone.group.position.set(x, 1.44, 0.3);
    phone.group.rotation.x = -0.25;
    phone.screenMat.emissive.setHex(0xbfe8ff);
    phone.screenMat.emissiveIntensity = 0.7;
    parent.add(phone.group);
    return phone;
  };
  const heroDef = ACTORS[2][0];
  const hero = makeHuman({ ...HUMAN_PRESETS.pria, shirtCol: 0x2e7dc2, pantsCol: 0x2e3440, expr: "grin" });
  hero.wrap.position.set(heroDef.pos[0], heroDef.pos[1], heroDef.pos[2]);
  hero.wrap.rotation.y = 0.1;
  g.add(hero.wrap);
  const heroPhone = heldPhone(hero.wrap, 0.27);
  const nbDef = ACTORS[2][1];
  const neighbour = makeHuman({ ...HUMAN_PRESETS.wanita, shirtCol: 0xe86a8a, pantsCol: 0x3a3630, expr: "smile" });
  neighbour.wrap.position.set(nbDef.pos[0], nbDef.pos[1], nbDef.pos[2]);
  neighbour.wrap.rotation.y = 0.35;
  g.add(neighbour.wrap);
  const nbPhone = heldPhone(neighbour.wrap, 0.26);
  // bystanders (figures.ts) with their own phones, sides + back
  const by1 = makeFigure({ height: 1.78, shirt: "#3f6fb5", pose: "point", seed: 61 });
  by1.group.position.set(-1.95, 0, 0.15);
  by1.group.rotation.y = 0.5;
  g.add(by1.group);
  const by2 = makeFigure({ height: 1.68, shirt: "#37a978", pose: "point", seed: 62 });
  by2.group.position.set(1.95, 0, 0.05);
  by2.group.rotation.y = -0.5;
  g.add(by2.group);
  const crowd = makeCrowd(7, seed);
  crowd.position.set(2.7, 0, -1.6);
  g.add(crowd);
  // flash halos riding at the two hero phones (world space)
  const flashAt = (parentPos: THREE.Vector3, localX: number): THREE.Sprite => {
    const h = makeHalo(0xffffff, 0.85, 0);
    h.position.set(parentPos.x + localX, 1.46, parentPos.z + 0.34);
    g.add(h);
    return h;
  };
  const heroFlash = flashAt(hero.wrap.position, 0.27);
  const nbFlash = flashAt(neighbour.wrap.position, 0.26);
  // S11's riser: a giant phone that climbs toward the camera
  // late in the shot, its screen a bright grid of photographs
  let riser: PhoneRig | null = null;
  if (withRiser) {
    riser = makePhone({ w: 0.44, h: 0.9 });
    const cv = document.createElement("canvas");
    cv.width = 128; cv.height = 256;
    const c2 = cv.getContext("2d")!;
    c2.fillStyle = "#0a0e14";
    c2.fillRect(0, 0, 128, 256);
    const cols = ["#e86a8a", "#f2b13c", "#37a978", "#3a9ae8", "#9a5ae8", "#e84a6e"];
    const rnd = prng(94);
    for (let r = 0; r < 4; r++) for (let cc = 0; cc < 3; cc++) {
      c2.fillStyle = cols[Math.floor(rnd() * cols.length)];
      c2.fillRect(8 + cc * 38, 10 + r * 60, 32, 48);
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    riser.screenMat.map = tex;
    riser.screenMat.emissive.setHex(0xffffff);
    riser.screenMat.emissiveMap = tex;
    riser.screenMat.emissiveIntensity = 0.95;
    riser.group.scale.setScalar(1.15);
    riser.group.position.set(0.55, 0.55, 2.2);
    riser.group.rotation.y = -0.15;
    g.add(riser.group);
  }
  const update = (f: number, from: number, len: number) => {
    const t = f / 30;
    const p = clamp01((f - from) / Math.max(1, len));
    poseHuman(hero.ch, t, "point");
    poseHuman(neighbour.ch, t, "point");
    // shutter flashes on the locked sync frames (absolute f)
    let fl = 0;
    flashes.forEach((ff) => { fl = Math.max(fl, bump(f, ff, 0.14)); });
    (heroFlash.material as THREE.SpriteMaterial).opacity = fl * 0.85;
    (nbFlash.material as THREE.SpriteMaterial).opacity = Math.max(0, fl - 0.25) * 0.7;
    heroPhone.screenMat.emissiveIntensity = 0.7 + fl * 1.6;
    nbPhone.screenMat.emissiveIntensity = 0.7 + fl * 1.1;
    if (riser) {
      // the rise (sync: phone shutter f2159; shot 1955–2218,
      // rise runs f2130–2190) — up toward the camera, glowing
      const rise = easeOutBack(clamp01((f - 2130) / 60));
      riser.group.position.x = lerp(0.55, 0.25, rise);
      riser.group.position.y = lerp(0.55, 1.5, rise);
      riser.group.position.z = lerp(2.2, 2.75, rise);
      riser.group.scale.setScalar(lerp(1.15, 1.9, rise));
      riser.group.rotation.y = -0.15 + Math.sin(t * 1.4) * 0.05;
      riser.screenMat.emissiveIntensity = 0.95 + bump(f, 2159, 0.12) * 1.2;
    }
    void p;
  };
  return { group: g, update };
};

// ---------------- S6: no photos I — the king and his painter ----------------
const buildThrone = () => {
  const g = new THREE.Group();
  g.add(groundDisc(30, 0x7d7264));
  // the court wall + columns
  const wallM = std(0xa89a80, 0.95, 0);
  g.add(box(11, 4.2, 0.3, wallM, 0, 2.1, -2.9));
  [-2.7, 2.9].forEach((x) => {
    const col = cyl(0.17, 0.21, 3.6, std(0xbfae8e, 0.9, 0), 12);
    col.position.set(x, 1.8, -2.55);
    g.add(col);
  });
  // carpet + dais
  g.add(box(3.6, 0.04, 4.6, std(0x8c2f26, 0.95, 0), 0.1, 0.02, -0.5));
  g.add(box(2.3, 0.32, 1.7, std(0x8f8672, 0.9, 0), 0.35, 0.16, -1.55));
  // THE THRONE: high back, gold trim, armrests (hand-rolled —
  // the library has no throne; the king stands stiffly on the
  // dais before it, posing for the only record there is)
  const throneM = std(0x5d2e2e, 0.7, 0.1);
  const goldM = std(0xc9a227, 0.35, 0.8);
  const throne = new THREE.Group();
  throne.position.set(0.35, 0.32, -1.78);
  throne.add(box(0.95, 0.14, 0.62, throneM, 0, 0.5, 0));
  throne.add(box(0.95, 1.65, 0.13, throneM, 0, 1.28, -0.26));
  throne.add(box(1.03, 0.09, 0.16, goldM, 0, 2.12, -0.26));
  throne.add(box(0.09, 0.5, 0.55, throneM, -0.48, 0.78, 0));
  throne.add(box(0.09, 0.5, 0.55, throneM, 0.48, 0.78, 0));
  throne.add(box(0.13, 0.06, 0.6, goldM, -0.48, 1.05, 0));
  throne.add(box(0.13, 0.06, 0.6, goldM, 0.48, 1.05, 0));
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 12), goldM);
  orb.position.set(0, 2.26, -0.26);
  orb.castShadow = true;
  throne.add(orb);
  g.add(throne);
  // the king, stiff as a statue, staged exactly at ACTORS[6]
  const kingDef = ACTORS[6][1];
  const king = makeHuman({ ...HUMAN_PRESETS.petugas, shirtCol: 0x7a2e2e, pantsCol: 0x3a2c1e, accessory: "none", expr: "stern", hairCol: 0x2c2118 });
  king.wrap.position.set(kingDef.pos[0], kingDef.pos[1], kingDef.pos[2]);
  king.wrap.rotation.y = 0.12;
  g.add(king.wrap);
  // the painter + easel + the portrait in progress
  const easel = makeEasel({ h: 1.6 });
  easel.group.position.set(-0.88, 0, -0.3);
  easel.group.rotation.y = -0.5;
  g.add(easel.group);
  const portrait = makePortraitFrame({ w: 0.62, h: 0.8, robeCol: 0x7a2e2e });
  portrait.group.position.set(-0.88, 1.0, -0.26);
  portrait.group.rotation.y = -0.5;
  portrait.group.rotation.x = -0.1;
  g.add(portrait.group);
  const painterDef = ACTORS[6][0];
  const painter = makeHuman({ ...HUMAN_PRESETS.pria, shirtCol: 0x4a5a74, pantsCol: 0x2e2a26, expr: "flat" });
  painter.wrap.position.set(painterDef.pos[0], painterDef.pos[1], painterDef.pos[2]);
  painter.wrap.rotation.y = -0.55;
  g.add(painter.wrap);
  // finished portraits lean against the wall — yesterday's kings
  const old1 = makePortraitFrame({ w: 0.55, h: 0.72, robeCol: 0x2e4a6e });
  old1.group.position.set(1.95, 0.5, -2.6);
  old1.group.rotation.x = -0.16;
  g.add(old1.group);
  const update = (f: number, from: number, len: number) => {
    const t = f / 30;
    const p = clamp01((f - from) / Math.max(1, len));
    poseHuman(painter.ch, t, p < 0.55 ? "point" : "talk");
    poseHuman(king.ch, t, "idle"); // the king does not move. that is the point.
    void len;
  };
  return { group: g, update };
};

// ---------------- S7: no photos II — the argument nobody can settle ----------------
const buildSquare = () => {
  const g = new THREE.Group();
  g.add(groundDisc(32, 0x8a8578));
  // house fronts across the back (hand-rolled silhouettes)
  const houseAt = (x: number, z: number, w: number, hgt: number, wallCol: number, roofCol: number) => {
    const hg = new THREE.Group();
    hg.add(box(w, hgt, 0.8, std(wallCol, 0.95, 0), 0, hgt / 2, 0));
    const r1 = box(w * 0.6, 0.06, 0.95, std(roofCol, 0.9, 0), -w * 0.22, hgt + w * 0.12, 0);
    r1.rotation.z = 0.7;
    hg.add(r1);
    const r2 = box(w * 0.6, 0.06, 0.95, std(roofCol, 0.9, 0), w * 0.22, hgt + w * 0.12, 0);
    r2.rotation.z = -0.7;
    hg.add(r2);
    hg.position.set(x, 0, z);
    g.add(hg);
  };
  houseAt(-3.4, -3.6, 2.6, 2.2, 0xbfae8e, 0x7a4a3a);
  houseAt(0.2, -4.1, 3.0, 2.6, 0xa89a80, 0x5d4630);
  houseAt(3.6, -3.6, 2.4, 2.0, 0xc4b494, 0x8c3b32);
  // the well at the square's heart
  const well = cyl(0.52, 0.58, 0.55, std(0x9a958a, 0.95, 0), 14);
  well.position.set(0.1, 0.27, -1.6);
  g.add(well);
  // the arguers, staged exactly at ACTORS[7]
  const [lDef, rDef, hDef] = ACTORS[7];
  const argL = makeHuman({ ...HUMAN_PRESETS.pria, shirtCol: 0xb5443c, pantsCol: 0x2e2a26, expr: "stern" });
  argL.wrap.position.set(lDef.pos[0], lDef.pos[1], lDef.pos[2]);
  argL.wrap.rotation.y = 1.15;
  g.add(argL.wrap);
  const argR = makeHuman({ ...HUMAN_PRESETS.bapak, shirtCol: 0x3f6fb5, pantsCol: 0x33383f, expr: "stern" });
  argR.wrap.position.set(rDef.pos[0], rDef.pos[1], rDef.pos[2]);
  argR.wrap.rotation.y = -1.15;
  g.add(argR.wrap);
  // the "proof": a painting held up on a pole between them
  const holder = makeHuman({ ...HUMAN_PRESETS.wanita, shirtCol: 0xd9c9a8, pantsCol: 0x4a4458, expr: "flat" });
  holder.wrap.position.set(hDef.pos[0], hDef.pos[1], hDef.pos[2]);
  holder.wrap.rotation.y = 0.05;
  g.add(holder.wrap);
  const pole = cyl(0.03, 0.03, 1.5, std(0x6e5232, 0.8, 0), 8);
  pole.position.set(0.32, 0.75, -0.1);
  g.add(pole);
  const proof = makePortraitFrame({ w: 0.58, h: 0.74, robeCol: 0x2e5e3a });
  proof.group.position.set(0.32, 1.62, -0.08);
  proof.group.rotation.y = 0.06;
  g.add(proof.group);
  // bystanders who cannot verify anything either
  const by1 = makeFigure({ height: 1.74, shirt: "#6e6258", pose: "listen", seed: 71 });
  by1.group.position.set(-1.85, 0, -0.5);
  by1.group.rotation.y = 0.8;
  g.add(by1.group);
  const by2 = makeFigure({ height: 1.7, shirt: "#7a6a8a", pose: "listen", seed: 72 });
  by2.group.position.set(1.95, 0, -0.45);
  by2.group.rotation.y = -0.8;
  g.add(by2.group);
  const update = (f: number, from: number, len: number) => {
    const t = f / 30;
    const p = clamp01((f - from) / Math.max(1, len));
    poseHuman(argL.ch, t, "talk");
    poseHuman(argR.ch, t, p < 0.5 ? "talk" : "point");
    poseHuman(holder.ch, t, "point");
    // INTERRUPT: the "proof" wobbles — evidence that convinces no one
    proof.group.rotation.z = Math.sin(t * 2.1) * 0.03;
    proof.group.rotation.y = 0.06 + Math.sin(t * 0.9) * 0.05;
    void len;
  };
  return { group: g, update };
};

// ---------------- S8: no film — the cinema with a dead beam ----------------
const buildCinema = () => {
  const g = new THREE.Group();
  const floor = box(10, 0.1, 11, std(0x1c1a20, 0.98, 0), 0, -0.05, 0);
  g.add(floor);
  g.add(box(10, 5, 0.25, std(0x232028, 0.98, 0), 0, 2.5, -4.45));
  // THE SCREEN: broad, pale — and after the beam dies, just a
  // grey rectangle in the dark
  const screenMat = std(0xdfe6ea, 0.6, 0, { emissive: 0xdfe6ea, emissiveIntensity: 0.5 });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 2.3), screenMat);
  screen.position.set(0, 1.85, -4.3);
  screen.userData.noShadow = true;
  g.add(screen);
  g.add(box(4.7, 2.6, 0.08, std(0x0e0c12, 0.9, 0), 0, 1.85, -4.36));
  // rows of empty seats, raked toward the back
  const seatM = std(0x6e2430, 0.85, 0);
  const seatD = std(0x571c26, 0.85, 0);
  for (let row = 0; row < 4; row++) {
    const z = -2.0 + row * 1.05;
    const y = 0.12 + row * 0.14;
    for (let i = -2; i <= 2; i++) {
      if (i === 0) continue; // the aisle
      const seat = new THREE.Group();
      seat.add(box(0.56, 0.1, 0.5, seatM, 0, 0.42, 0));
      const back = box(0.56, 0.62, 0.09, seatD, 0, 0.72, 0.26);
      back.rotation.x = 0.12;
      seat.add(back);
      seat.position.set(i * 0.78, y, z);
      g.add(seat);
    }
  }
  // the projector at the back, aimed down the aisle (−Z)
  const proj = makeProjector({ beamLen: 7.2 });
  proj.group.position.set(0, 0, 3.35);
  proj.group.rotation.y = Math.PI;
  g.add(proj.group);
  // a film strip draped dead beside it + a spare reel
  const strip = makeFilmStrip({ len: 1.8 });
  strip.group.position.set(0.85, 0.95, 3.3);
  strip.group.rotation.set(0.2, 0.5, 1.25);
  g.add(strip.group);
  const reel = cyl(0.24, 0.24, 0.06, std(0x2c2f36, 0.45, 0.7), 24);
  reel.rotation.x = Math.PI / 2;
  reel.position.set(-0.8, 0.24, 3.1);
  g.add(reel);
  const update = (f: number, from: number, len: number) => {
    const t = f / 30;
    const p = clamp01((f - from) / Math.max(1, len));
    // the ghost of a film: the beam sputters at the shot's head
    // (sync: projector-rattle ghost at f1380) and DIES by p≈0.3;
    // the reels wind down with it and the screen greys out
    const alive = 1 - easeInOut(clamp01((p - 0.16) / 0.14));
    const sputter = alive * (0.55 + 0.45 * Math.abs(Math.sin(t * 31) * Math.sin(t * 7.3)));
    proj.beamMat.opacity = sputter * 0.34;
    proj.reelPivots.forEach((rp, i) => { rp.rotation.x = Math.min(t, 1.6 + i * 0.2) * (5 + i * 1.7) * (0.3 + 0.7 * alive); });
    screenMat.emissiveIntensity = 0.06 + alive * 0.4 * (0.7 + 0.3 * Math.abs(Math.sin(t * 23)));
    screenMat.color.setHex(alive > 0.4 ? 0xdfe6ea : 0x8a9096);
    void len;
  };
  return { group: g, update };
};

// ---------------- S9: the meta beat — a viewer and a dead rectangle ----------------
const buildLivingRoom = () => {
  const g = new THREE.Group();
  const floor = box(9, 0.1, 7.5, std(0x5d5648, 0.95, 0), 0, -0.05, 0);
  g.add(floor);
  g.add(box(9, 3.2, 0.2, std(0x8a8378, 0.95, 0), 0, 1.6, -2.5));
  const side = box(0.2, 3.2, 7.5, std(0x7d766a, 0.95, 0), -3.4, 1.6, 0);
  g.add(side);
  // rug + sofa facing the wall
  g.add(box(3.0, 0.03, 2.2, std(0x6e4a3a, 1, 0), 0.2, 0.015, 0.4));
  const sofaM = std(0x5d6a72, 0.95, 0);
  const sofa = new THREE.Group();
  sofa.position.set(0.2, 0, 0.75);
  sofa.add(box(1.9, 0.42, 0.8, sofaM, 0, 0.3, 0));
  sofa.add(box(1.9, 0.62, 0.2, sofaM, 0, 0.72, 0.32));
  sofa.add(box(0.22, 0.3, 0.8, sofaM, -0.98, 0.6, 0));
  sofa.add(box(0.22, 0.3, 0.8, sofaM, 0.98, 0.6, 0));
  g.add(sofa);
  // THE DEAD TV on the wall
  const tv = makeBlankScreen({ w: 1.8, h: 1.05 });
  tv.group.position.set(0.2, 1.62, -2.36);
  g.add(tv.group);
  // the photo wall beside it — every print drained to grey
  const wall = makePhotoWall({ cols: 3, rows: 2, w: 1.25, seed: 9 });
  wall.group.position.set(-2.2, 1.62, -2.42);
  g.add(wall.group);
  wall.printMats.forEach((m) => m.color.setHex(0x6f6f6f));
  // a floor lamp, unlit
  const lampPole = cyl(0.025, 0.035, 1.5, std(0x3c3a38, 0.6, 0.4), 8);
  lampPole.position.set(1.75, 0.75, -1.7);
  g.add(lampPole);
  const shade = cyl(0.16, 0.24, 0.3, std(0x9a8f7c, 0.9, 0), 14);
  shade.position.set(1.75, 1.6, -1.7);
  g.add(shade);
  // the viewer, staged exactly at ACTORS[9]
  const vDef = ACTORS[9][0];
  const viewer = makeHuman({ ...HUMAN_PRESETS.pria, shirtCol: 0x7a7d80, pantsCol: 0x33383f, expr: "flat" });
  viewer.wrap.position.set(vDef.pos[0], vDef.pos[1], vDef.pos[2]);
  viewer.wrap.rotation.y = Math.PI;
  g.add(viewer.wrap);
  const update = (f: number, from: number, len: number) => {
    const t = f / 30;
    const p = clamp01((f - from) / Math.max(1, len));
    poseHuman(viewer.ch, t, "idle");
    // the meta beat: at p≈0.62 he gives up on the rectangle
    // and turns to look at US instead
    viewer.wrap.rotation.y = lerp(Math.PI, 0, easeInOut(clamp01((p - 0.6) / 0.16)));
    void len;
  };
  return { group: g, update };
};

// ---------------- S10: science blind — the lab ----------------
const buildLab = () => {
  const g = new THREE.Group();
  const floor = box(9.5, 0.1, 8, std(0x2c3138, 0.95, 0), 0, -0.05, 0);
  g.add(floor);
  g.add(box(9.5, 4.4, 0.22, std(0x39424e, 0.95, 0), 0, 2.2, -3.1));
  // the star panel high on the wall: what the telescope sees
  // and no plate will ever keep
  const starTex = (() => {
    const cv = document.createElement("canvas");
    cv.width = 256; cv.height = 176;
    const c2 = cv.getContext("2d")!;
    c2.fillStyle = "#0c1424";
    c2.fillRect(0, 0, 256, 176);
    const rnd = prng(1010);
    for (let i = 0; i < 90; i++) {
      c2.fillStyle = `rgba(255,255,255,${0.35 + rnd() * 0.6})`;
      const s = rnd() < 0.12 ? 3 : 2;
      c2.fillRect(rnd() * 252, rnd() * 172, s, s);
    }
    c2.fillStyle = "rgba(190,220,255,0.85)";
    c2.beginPath();
    c2.ellipse(196, 42, 16, 13, 0, 0, Math.PI * 2);
    c2.fill();
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  })();
  const stars = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.15), new THREE.MeshBasicMaterial({ map: starTex, fog: false }));
  stars.position.set(0.95, 2.8, -2.97);
  stars.userData.noShadow = true;
  g.add(stars);
  // the telescope, aimed at the panel (glass.ts, reused)
  const scope = makeTelescope({ scale: 1.15 });
  scope.group.position.set(0.95, 0, -0.5);
  scope.group.rotation.y = Math.PI;
  scope.tubePivot.rotation.x = -0.62;
  g.add(scope.group);
  // the desk + lightbox + the X-ray plate that stays blank
  const desk = table({ w: 1.9, d: 0.85, col: "#2e3138" });
  desk.position.set(-0.85, 0, 0.3);
  g.add(desk);
  const lightbox = box(0.72, 0.07, 0.56, std(0x9fb6c2, 0.4, 0.2, { emissive: 0xbfd8e2, emissiveIntensity: 0.55 }), -0.5, 0.78, 0.12);
  g.add(lightbox);
  const xray = makeXrayPlate({});
  xray.group.position.set(-0.5, 1.12, 0.06);
  xray.group.rotation.x = -0.32;
  g.add(xray.group);
  xray.sketchMat.opacity = 0.05; // nothing was captured. nothing.
  // the sketcher at the desk, drawing stars by hand
  const skDef = ACTORS[10][0];
  const sketcher = makeHuman({ ...HUMAN_PRESETS.dokter, shirtCol: 0xb9bcbe, pantsCol: 0x3a3f47, expr: "flat" });
  sketcher.wrap.position.set(skDef.pos[0], skDef.pos[1], skDef.pos[2]);
  sketcher.wrap.rotation.y = 0.5;
  g.add(sketcher.wrap);
  const paper = box(0.42, 0.015, 0.3, std(0xe8e2d4, 0.9, 0), -1.08, 0.75, 0.42);
  paper.rotation.y = 0.3;
  g.add(paper);
  // lab glassware on a side shelf, dim and useless
  const rack = makeTestTubeRack({});
  rack.group.position.set(-2.2, 0.74, -0.7);
  rack.group.scale.setScalar(0.9);
  g.add(rack.group);
  g.add(box(1.1, 0.05, 0.4, std(0x3a3f47, 0.8, 0), -2.2, 0.72, -0.7));
  const update = (f: number, from: number, len: number) => {
    const t = f / 30;
    const p = clamp01((f - from) / Math.max(1, len));
    poseHuman(sketcher.ch, t, "talk"); // his hands move — he is sketching
    // INTERRUPT: once, the plate almost remembers something —
    // a ghost at p≈0.5, gone before it can be believed
    xray.sketchMat.opacity = 0.05 + bump(p, 0.5, 9) * 0.09;
    rack.update(t);
    void len;
  };
  return { group: g, update };
};

// ---------------- S12: the closing — the plate, glowing ----------------
const buildClosing = () => {
  const base = buildStudyBase();
  const g = base.group;
  const obscura = makeCameraObscura({});
  obscura.group.position.set(1.15, 0, 0.55);
  obscura.group.rotation.y = Math.PI - 0.7;
  obscura.group.scale.setScalar(0.85);
  g.add(obscura.group);
  // the plate on its stand before the window, the rooftops
  // alive on its face at last
  const stand = table({ w: 0.8, d: 0.5, col: "#5d4630" });
  stand.position.set(0.35, 0, -2.2);
  g.add(stand);
  const plate = makePewterPlate({ w: 0.66, h: 0.52 });
  plate.group.position.set(0.35, 1.14, -2.2);
  plate.group.rotation.x = -0.14;
  g.add(plate.group);
  plate.imageMat.opacity = 1;
  const halo = makeHalo(0xffc98a, 2.4, 0.35);
  halo.position.set(0.35, 1.2, -2.45);
  g.add(halo);
  const aDef = ACTORS[12][0];
  const niepce = makeHuman({ ...NIEPCE, expr: "smile" });
  niepce.wrap.position.set(aDef.pos[0], aDef.pos[1], aDef.pos[2]);
  niepce.wrap.rotation.y = 0.85;
  g.add(niepce.wrap);
  const update = (f: number, from: number, len: number) => {
    const t = f / 30;
    const p = clamp01((f - from) / Math.max(1, len));
    plate.imageMat.opacity = 0.94 + Math.sin(t * 1.6) * 0.06;
    (halo.material as THREE.SpriteMaterial).opacity = 0.32 + Math.sin(t * 1.8) * 0.07;
    base.view.skyMat.color.setScalar(0.98 + Math.sin(t * 0.5) * 0.02);
    poseHuman(niepce.ch, t, p < 0.45 ? "idle" : "point");
    void len;
  };
  return { group: g, update };
};

// ---------------- assembly ----------------
export const buildWorld = () => {
  const group = new THREE.Group();
  const shots = [
    buildCover(), // S1
    buildStreet([236, 268, 296, 330, 358, 384], 21, false), // S2
    buildPlate(), // S3
    buildExposure(), // S4
    buildFailure(), // S5
    buildThrone(), // S6
    buildSquare(), // S7
    buildCinema(), // S8
    buildLivingRoom(), // S9
    buildLab(), // S10
    buildStreet([1980, 2010, 2045, 2094, 2120], 33, true), // S11
    buildClosing(), // S12
  ];
  shots.forEach((s) => group.add(s.group));
  const update = (f: number) => {
    const s = shotAt(f);
    shots.forEach((sh, i) => { sh.group.visible = i === s.id - 1; });
    shots[s.id - 1].update(f, s.from, s.to - s.from);
  };
  return { group, update };
};
