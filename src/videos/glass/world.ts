// World for "Bagaimana Jika Kaca Tidak Pernah Ditemukan?" — the
// first METHOD v3 production: every place and prop comes from the
// reusable library (library/glass.ts — furnace, blowpipe,
// spectacles, microscope, telescope, flasks, Edison bulb, fiber
// strands, sea cable, phone; sets.ts rooms + street corner;
// human.ts artisans/scientists; figures.ts bystanders; machines.ts
// books). Hand-rolled here ONLY what the library lacks: particle
// swirls, the S3 sliding-pane reveal rig, the observatory sky, the
// ocean floor. The bookend is literal: S1's glass world returns in
// S12 with the phone risen at its centre. All animation is a pure
// function of the frame (seeded rng only, never Math.random), and
// every shot carries a mid-shot pattern interrupt (bubble growth,
// pane slide, microbe bloom, shooting star, filament death, lamp
// flicker, pulse race, bundle reveal).
import * as THREE from "three";
import { ACTORS, clamp01, easeInOut, easeOutBack, easeOutCubic, easeOutExpo, fiberU, shotAt, smooth } from "./story";
import { makeRoom, setStreetCorner, setWorkshop } from "../../library/sets";
import { buildHuman, poseHuman, HUMAN_PRESETS, type HumanChar, type HumanOpts } from "../../library/human";
import { makeFigure, type FigureRig } from "../../library/figures";
import {
  glassMaterial, glassPrng, glowTexture, makeBlowpipe, makeEdisonBulb, makeFiberStrand, makeFlask,
  makeGlassFurnace, makeGlassPane, makeHalo, makeMicrobe, makeMicroscope, makePhone,
  makeSeaCable, makeSpectacles, makeTelescope, makeTestTubeRack,
} from "../../library/glass";
import { makeBook } from "../../library/machines";
import { oilLamp, table } from "../../library/props";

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
const cyl = (rt: number, rb: number, h: number, mat: THREE.Material, seg = 20): THREE.Mesh => {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
};

/** A library human staged in a wrapper (poseHuman writes
 * group.position.y for breathing/bob). */
const makeHuman = (opts: HumanOpts): { wrap: THREE.Group; ch: HumanChar } => {
  const wrap = new THREE.Group();
  const ch = buildHuman(opts);
  wrap.add(ch.group);
  return { wrap, ch };
};

const floorDisc = (r: number, col: number, rough = 0.9): THREE.Mesh => {
  const m = new THREE.Mesh(new THREE.CircleGeometry(r, 44), std(col, rough, 0));
  m.rotation.x = -Math.PI / 2;
  m.receiveShadow = true;
  return m;
};

/** A spiral of sand grains around a centre — the raw material of
 * glass, forever mid-formation. Returns the points + an update
 * that rotates the spiral and breathes its radius. */
const makeSwirl = (cx: number, cy: number, cz: number, n = 240, seed = 5) => {
  const rnd = prng(seed);
  const pos = new Float32Array(n * 3);
  const base: { a: number; r: number; y: number; sp: number }[] = [];
  for (let i = 0; i < n; i++) {
    base.push({ a: rnd() * Math.PI * 2, r: 0.5 + rnd() * 1.9, y: (rnd() - 0.5) * 2.6, sp: 0.2 + rnd() * 0.5 });
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ color: 0xffc98a, size: 0.09, map: glowTexture(), transparent: true, opacity: 0.8, depthWrite: false, alphaTest: 0.02 });
  const points = new THREE.Points(geo, mat);
  points.userData.noShadow = true;
  const update = (t: number) => {
    for (let i = 0; i < n; i++) {
      const b = base[i];
      const a = b.a + t * b.sp * 0.35;
      const r = b.r * (1 + Math.sin(t * 0.7 + b.a * 3) * 0.06);
      pos[i * 3] = cx + Math.cos(a) * r;
      pos[i * 3 + 1] = cy + b.y + Math.sin(t * 0.9 + b.a * 5) * 0.08;
      pos[i * 3 + 2] = cz + Math.sin(a) * r * 0.55;
    }
    (geo.getAttribute("position") as THREE.BufferAttribute).needsUpdate = true;
  };
  return { points, update };
};

// ---------------- S1: the glass world — HOOK / COVER ----------------
const buildGlassWorld = () => {
  const g = new THREE.Group();
  g.add(floorDisc(26, 0x18242e, 0.55));
  const fireGlow = makeHalo(0xff8a30, 5, 0.24);
  fireGlow.position.set(0, 0.7, -3.6);
  g.add(fireGlow);
  const skyGlow = makeHalo(0x3a9ac9, 6.5, 0.09);
  skyGlow.position.set(0, 4.6, -4);
  g.add(skyGlow);
  const fire = new THREE.PointLight(0xff8a3a, 16, 10, 2);
  fire.position.set(0, 0.5, -0.4);
  g.add(fire);
  // THE PANE — hero object, centre-frame, formed by the time the
  // cover hold ends
  const pane = makeGlassPane({ w: 2.0, h: 2.7, opacity: 0.4 });
  pane.group.position.set(0, 1.5, -1.2);
  g.add(pane.group);
  const paneHalo = makeHalo(0x9fe8ff, 3.4, 0.3);
  paneHalo.position.set(0, 1.5, -1.35);
  g.add(paneHalo);
  // floating shards at the sides
  const shardMat = glassMaterial(0xbfe4ea, 0.4);
  const shards: THREE.Mesh[] = [];
  [[-1.85, 1.15, -0.7, 0.5], [1.9, 2.1, -0.9, 0.38], [-1.6, 2.45, -1.5, 0.3], [1.65, 0.95, -0.4, 0.26]].forEach(([x, y, z, s], i) => {
    const sh = new THREE.Mesh(new THREE.TetrahedronGeometry(s), shardMat);
    sh.position.set(x, y, z);
    sh.rotation.set(i * 1.1, i * 2.3, i * 0.7);
    sh.userData.noShadow = true;
    shards.push(sh);
    g.add(sh);
  });
  const swirl = makeSwirl(0, 1.55, -1.1, 240, 5);
  g.add(swirl.points);
  const update = (f: number, from: number, len: number) => {
    const t = f / 30;
    const p = clamp01((f - from) / Math.max(1, len));
    swirl.update(t);
    // the pane FORMS during the cover hold: opacity + scale settle
    const form = easeOutCubic(p / 0.11);
    pane.paneMat.opacity = 0.14 + 0.3 * form;
    pane.group.scale.setScalar(0.93 + 0.07 * form);
    pane.group.rotation.y = Math.sin(t * 0.4) * 0.03;
    shards.forEach((sh, i) => {
      sh.position.y += Math.sin(t * 0.8 + i * 2.1) * 0.0006;
      sh.rotation.y += 0.0016 * (i % 2 === 0 ? 1 : -1);
    });
    fire.intensity = 15 + Math.sin(t * 9.1) * 2.2 + Math.sin(t * 23.7) * 1.4;
    (fireGlow.material as THREE.SpriteMaterial).opacity = 0.21 + Math.sin(t * 7.3) * 0.03;
  };
  return { group: g, update };
};

// ---------------- S2: the furnace — glass is born ----------------
const buildFurnace = () => {
  const g = new THREE.Group();
  g.add(floorDisc(24, 0x33241a, 0.95));
  const furnace = makeGlassFurnace({ scale: 1.15 });
  furnace.group.position.set(-0.85, 0, -0.9);
  g.add(furnace.group);
  // sand pile + bucket beside the furnace
  const sand = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 10), std(0xe8c98a, 0.95, 0));
  sand.scale.set(1, 0.42, 1);
  sand.position.set(-1.9, 0.02, 0.6);
  sand.castShadow = true;
  g.add(sand);
  const bucket = cyl(0.16, 0.13, 0.3, std(0x4a4d52, 0.5, 0.7), 14);
  bucket.position.set(1.5, 0.15, -0.7);
  g.add(bucket);
  // the artisan, blowing through the pipe toward the mouth
  const [ax, ay, az] = ACTORS[2][0].pos;
  const artisan = makeHuman({ ...HUMAN_PRESETS.pria, shirtCol: 0xb0562f, pantsCol: 0x3a3230, expr: "flat" });
  artisan.wrap.position.set(ax, ay, az);
  artisan.wrap.rotation.y = -Math.PI / 2;
  g.add(artisan.wrap);
  const pipeOuter = new THREE.Group();
  pipeOuter.position.set(0.55, 1.38, 0.33);
  pipeOuter.rotation.y = -Math.PI / 2;
  const pipeInner = new THREE.Group();
  pipeInner.rotation.x = 0.35;
  pipeOuter.add(pipeInner);
  const pipe = makeBlowpipe({ len: 1.5 });
  pipeInner.add(pipe.group);
  g.add(pipeOuter);
  // sparks around the furnace mouth
  const mouth = new THREE.Vector3(-0.85, 0.71, 0.27);
  const N = 46;
  const sparkPos = new Float32Array(N * 3);
  const sparkBase: { a: number; sp: number; ph: number; r: number }[] = [];
  const srnd = prng(17);
  for (let i = 0; i < N; i++) sparkBase.push({ a: srnd() * Math.PI * 2, sp: 0.5 + srnd() * 0.9, ph: srnd(), r: 0.1 + srnd() * 0.3 });
  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute("position", new THREE.BufferAttribute(sparkPos, 3));
  const sparks = new THREE.Points(sparkGeo, new THREE.PointsMaterial({ color: 0xffb060, size: 0.045, transparent: true, opacity: 0.9, depthWrite: false }));
  sparks.userData.noShadow = true;
  g.add(sparks);
  const update = (f: number, from: number, len: number) => {
    const t = f / 30;
    const p = clamp01((f - from) / Math.max(1, len));
    furnace.update(t);
    poseHuman(artisan.ch, t, "idle");
    // both hands up on the pipe, head down toward the bubble
    artisan.ch.leftArmPivot.rotation.set(-1.02, 0, 0.3);
    artisan.ch.rightArmPivot.rotation.set(-1.02, 0, -0.3);
    artisan.ch.leftForePivot.rotation.set(-0.32, 0, 0);
    artisan.ch.rightForePivot.rotation.set(-0.32, 0, 0);
    artisan.ch.headGroup.rotation.set(0.16, 0, 0);
    // INTERRUPT: the gather GROWS as he blows (easeOut), with a
    // pop-bump when it catches at p≈0.55
    const grow = easeOutCubic(clamp01((p - 0.05) / 0.5));
    const bump = p > 0.55 ? easeOutBack(clamp01((p - 0.55) / 0.12)) * 0.12 : 0;
    const s = (0.45 + 1.05 * grow) * (1 + bump) * (1 + Math.sin(t * 2.2) * 0.02);
    pipe.bubble.scale.set(s, s * 1.12, s);
    pipe.bubbleMat.emissiveIntensity = 1.0 + Math.sin(t * 3.1) * 0.15;
    // sparks cycle out of the mouth; a burst rides the bump
    const burst = p > 0.55 && p < 0.75 ? 1.7 : 1;
    for (let i = 0; i < N; i++) {
      const b = sparkBase[i];
      const u = (b.ph + t * b.sp * 0.32) % 1;
      sparkPos[i * 3] = mouth.x + Math.cos(b.a) * b.r * u * burst;
      sparkPos[i * 3 + 1] = mouth.y + u * 0.75 * burst - u * u * 0.3;
      sparkPos[i * 3 + 2] = mouth.z + Math.sin(b.a) * b.r * u + u * 0.25;
    }
    (sparkGeo.getAttribute("position") as THREE.BufferAttribute).needsUpdate = true;
  };
  return { group: g, update };
};

// ---------------- S3: the medieval room — a hole, then glass ----------------
const buildDarkRoom = () => {
  const g = new THREE.Group();
  const room = makeRoom({ w: 8, d: 6.5, h: 3.2, wallCol: "#7a6a52", floorKind: "wood", walls: "back-left", window: true, windowX: -1.2 });
  g.add(room.group);
  // the HOLE state: a near-black plane sealing the window opening
  const darkMat = new THREE.MeshBasicMaterial({ color: 0x0a0908, transparent: true, opacity: 0.92 });
  const dark = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.35), darkMat);
  dark.position.set(-1.2, 1.62, -3.06);
  dark.userData.noShadow = true;
  g.add(dark);
  // the GLASS state: a pane that slides in from the right
  const pane = makeGlassPane({ w: 1.92, h: 1.3, opacity: 0.42, frameCol: 0x6e5232 });
  pane.group.position.set(0.85, 1.62, -3.12);
  g.add(pane.group);
  // light shaft + sun patch + the warm light that follows the pane
  const shaftMat = new THREE.MeshBasicMaterial({ color: 0xffe9b0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const shaft = new THREE.Mesh(new THREE.PlaneGeometry(1.95, 3.6), shaftMat);
  shaft.position.set(-1.2, 1.25, -2.1);
  shaft.rotation.x = -1.02;
  shaft.userData.noShadow = true;
  g.add(shaft);
  const patchMat = new THREE.MeshBasicMaterial({ color: 0xffdf9e, transparent: true, opacity: 0, depthWrite: false });
  const patch = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.5), patchMat);
  patch.rotation.x = -Math.PI / 2;
  patch.position.set(-1.2, 0.012, -2.0);
  patch.userData.noShadow = true;
  g.add(patch);
  const sun = new THREE.PointLight(0xffd9a0, 0.4, 9, 2);
  sun.position.set(-1.2, 1.7, -2.3);
  g.add(sun);
  // the reader, seated in the gloom with his book and a candle lamp
  const [rx, ry, rz] = ACTORS[3][0].pos;
  const reader = makeFigure({ pose: "read", shirt: "#5a4632", pants: "#33302a", seed: 4, height: 1.75 });
  reader.group.position.set(rx, ry, rz);
  reader.group.rotation.y = 0.55;
  g.add(reader.group);
  const sideTable = box(0.5, 0.55, 0.5, std(0x5a3d22, 0.8, 0), 0.95, 0.275, -2.25);
  g.add(sideTable);
  const lamp = oilLamp({ on: true, scale: 1.1 });
  lamp.position.set(0.95, 0.55, -2.25);
  g.add(lamp);
  const lampGlow = makeHalo(0xffb060, 1.3, 0.5);
  lampGlow.position.set(0.95, 0.92, -2.25);
  g.add(lampGlow);
  const update = (f: number, from: number, len: number) => {
    const t = f / 30;
    const p = clamp01((f - from) / Math.max(1, len));
    // INTERRUPT: the pane slides in mid-shot and the room turns
    const sub = easeInOut(clamp01((p - 0.35) / 0.3));
    pane.group.position.x = lerp(0.85, -1.2, sub);
    darkMat.opacity = 0.92 * (1 - sub) + 0.04;
    shaftMat.opacity = 0.3 * sub;
    patchMat.opacity = 0.34 * sub;
    sun.intensity = 0.4 + 9.5 * sub;
    reader.head.rotation.y = Math.sin(t * 0.5) * 0.08 + sub * 0.3; // he looks up into the light
    (lampGlow.material as THREE.SpriteMaterial).opacity = 0.46 + Math.sin(t * 8.7) * 0.05;
  };
  return { group: g, update };
};

// ---------------- S4: Venice — the first spectacles ----------------
const buildVeniceWorkshop = () => {
  const g = new THREE.Group();
  g.add(setWorkshop().group);
  const tbl = table({ w: 1.7, d: 1.0 });
  tbl.position.set(0, 0, -0.85);
  g.add(tbl);
  // THE SPECTACLES on the bench, macro-scaled, lying lenses-up
  const specs = makeSpectacles({ scale: 2.4 });
  specs.position.set(0.1, 0.8, -0.78);
  specs.rotation.set(-1.25, 0, 0.2);
  g.add(specs);
  const specGlow = makeHalo(0xffe2b0, 0.9, 0);
  specGlow.position.set(0.1, 0.86, -0.72);
  g.add(specGlow);
  // books + lens blanks + a finished ring on the bench
  const b1 = makeBook({ coverCol: 0x7a2230 });
  b1.position.set(-0.58, 0.78, -0.98);
  b1.rotation.y = 0.35;
  g.add(b1);
  const b2 = makeBook({ coverCol: 0x1f4a5e });
  b2.position.set(-0.56, 0.78, -0.62);
  b2.rotation.y = -0.15;
  g.add(b2);
  const blankMat = glassMaterial(0xd6eef2, 0.4);
  [[0.52, -0.62], [0.62, -0.88], [0.44, -1.0]].forEach(([x, z]) => {
    const disc = cyl(0.055, 0.055, 0.012, blankMat, 18);
    disc.position.set(x, 0.79, z);
    disc.userData.noShadow = true;
    g.add(disc);
  });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 8, 22), std(0xc9a227, 0.3, 0.9));
  ring.rotation.x = Math.PI / 2;
  ring.position.set(0.58, 0.79, -0.76);
  g.add(ring);
  const lamp = oilLamp({ on: true, scale: 1.05 });
  lamp.position.set(-0.72, 0.78, -1.05);
  g.add(lamp);
  // the craftsman behind the bench, wearing his own invention
  const [cx, cy, cz] = ACTORS[4][0].pos;
  const craftsman = makeHuman({ ...HUMAN_PRESETS.pria, shirtCol: 0x2e6e6a, pantsCol: 0x33302a, accessory: "glasses", expr: "flat" });
  craftsman.wrap.position.set(cx, cy, cz);
  craftsman.wrap.rotation.y = 0.08;
  g.add(craftsman.wrap);
  const update = (f: number, from: number, len: number) => {
    const t = f / 30;
    const p = clamp01((f - from) / Math.max(1, len));
    // INTERRUPT: the spectacles POP onto the bench early…
    const pop = 0.55 + 0.45 * easeOutBack(clamp01((p - 0.08) / 0.14));
    specs.scale.setScalar(2.4 * pop);
    (specGlow.material as THREE.SpriteMaterial).opacity = 0.34 * easeOutCubic(clamp01((p - 0.45) / 0.15)) * (1 - clamp01((p - 0.7) / 0.2));
    poseHuman(craftsman.ch, t, "idle");
    craftsman.ch.leftArmPivot.rotation.set(-0.55, 0, 0.14);
    craftsman.ch.rightArmPivot.rotation.set(-0.55, 0, -0.14);
    craftsman.ch.leftForePivot.rotation.set(-0.5, 0, 0);
    craftsman.ch.rightForePivot.rotation.set(-0.5, 0, 0);
    // …and he lifts his head to meet the camera at the end
    craftsman.ch.headGroup.rotation.set(lerp(0.3, 0.04, easeInOut(clamp01((p - 0.6) / 0.25))), 0, 0);
  };
  return { group: g, update };
};

// ---------------- S5: the microscope — the invisible world ----------------
const buildMicroscopeLab = () => {
  const g = new THREE.Group();
  const room = makeRoom({ w: 8, d: 6.5, h: 3.2, wallCol: "#a8bfa8", floorKind: "tile", walls: "back-left", window: true, windowX: 1.6 });
  g.add(room.group);
  const tbl = table({ w: 1.9, d: 1.0 });
  tbl.position.set(0.15, 0, -0.5);
  g.add(tbl);
  const scope = makeMicroscope({ scale: 1.3 });
  scope.group.position.set(0.15, 0.78, -0.5);
  g.add(scope.group);
  // a petri dish of green culture beside it
  const dish = cyl(0.14, 0.14, 0.025, glassMaterial(0xe4f2f4, 0.3), 22);
  dish.position.set(0.66, 0.79, -0.32);
  dish.userData.noShadow = true;
  g.add(dish);
  const culture = cyl(0.12, 0.12, 0.012, std(0x39d98a, 0.4, 0, { emissive: 0x1e9e5e, emissiveIntensity: 0.5 }), 20);
  culture.position.set(0.66, 0.79, -0.32);
  culture.userData.noShadow = true;
  g.add(culture);
  const [sx, sy, sz] = ACTORS[5][0].pos;
  const scientist = makeHuman({ ...HUMAN_PRESETS.dokter });
  scientist.wrap.position.set(sx, sy, sz);
  scientist.wrap.rotation.y = 0.35;
  g.add(scientist.wrap);
  // THE MICROBE WORLD, waiting inside the lens
  const cluster = new THREE.Group();
  cluster.position.set(0.15, 1.42, -0.08);
  g.add(cluster);
  const microbes: { m: THREE.Group; off: THREE.Vector3; ph: number; sp: number }[] = [];
  const mrnd = prng(23);
  const cols = [0x39d98a, 0x37c9b8, 0x7fe84a, 0x2ed4a8, 0x9ae83a, 0x37b88a, 0x5ae88a];
  for (let i = 0; i < 7; i++) {
    const m = makeMicrobe({ seed: 11 + i * 7, col: cols[i], r: 0.1 + mrnd() * 0.11 });
    const off = new THREE.Vector3((mrnd() - 0.5) * 0.95, (mrnd() - 0.5) * 0.6, (mrnd() - 0.5) * 0.5);
    m.position.copy(off);
    cluster.add(m);
    microbes.push({ m, off, ph: mrnd() * 6.28, sp: 0.5 + mrnd() * 0.8 });
  }
  const clusterGlow = makeHalo(0x39d98a, 2.2, 0);
  clusterGlow.position.copy(cluster.position);
  g.add(clusterGlow);
  const greenLight = new THREE.PointLight(0x39d98a, 0, 5, 2);
  greenLight.position.copy(cluster.position);
  g.add(greenLight);
  cluster.scale.setScalar(0.02);
  const update = (f: number, from: number, len: number) => {
    const t = f / 30;
    const p = clamp01((f - from) / Math.max(1, len));
    poseHuman(scientist.ch, t, "idle");
    scientist.ch.leftArmPivot.rotation.set(-0.78, 0, 0.22);
    scientist.ch.leftForePivot.rotation.set(-0.3, 0, 0);
    scientist.ch.headGroup.rotation.set(0.3, 0.1, 0);
    // INTERRUPT: past the dive's midpoint the lens world BLOOMS
    const bloom = easeOutCubic(clamp01((p - 0.5) / 0.3));
    cluster.scale.setScalar(0.02 + 0.98 * bloom);
    (clusterGlow.material as THREE.SpriteMaterial).opacity = 0.4 * bloom;
    greenLight.intensity = 6 * bloom;
    microbes.forEach(({ m, off, ph, sp }) => {
      m.position.set(off.x + Math.sin(t * sp + ph) * 0.05, off.y + Math.cos(t * sp * 0.8 + ph) * 0.045, off.z);
      m.rotation.y = t * 0.3 * sp + ph;
      m.rotation.z = Math.sin(t * 0.4 + ph) * 0.2;
    });
  };
  return { group: g, update };
};

// ---------------- S6: the observatory — the same lens, to the sky ----------------
const buildObservatory = () => {
  const g = new THREE.Group();
  const ground = floorDisc(34, 0x141a2a, 1);
  ground.position.y = -0.26;
  g.add(ground);
  const terrace = cyl(3.6, 3.8, 0.25, std(0x6a6f78, 0.85, 0), 30);
  terrace.position.y = -0.125;
  g.add(terrace);
  // a low broken ring wall
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + 0.35;
    if (i === 4) continue; // the gap she walked through
    const seg = box(1.9, 0.5, 0.22, std(0x595e66, 0.9, 0), Math.cos(a) * 3.3, 0.25, Math.sin(a) * 3.3);
    seg.rotation.y = -a + Math.PI / 2;
    g.add(seg);
  }
  const scope = makeTelescope({ scale: 1.35 });
  scope.group.position.set(0.35, 0, -0.7);
  scope.group.rotation.y = -0.3;
  g.add(scope.group);
  const [ox, oy, oz] = ACTORS[6][0].pos;
  const observer = makeHuman({ ...HUMAN_PRESETS.wanita, shirtCol: 0x7a4a8a, pantsCol: 0x2e2a3a });
  observer.wrap.position.set(ox, oy, oz);
  observer.wrap.rotation.y = 0.5;
  g.add(observer.wrap);
  // the sky: stars, two planets, the moon
  const N = 380;
  const starPos = new Float32Array(N * 3);
  const srnd = prng(53);
  for (let i = 0; i < N; i++) {
    const a = srnd() * Math.PI * 2, e = 0.12 + srnd() * 1.35, r = 46;
    starPos[i * 3] = Math.cos(a) * Math.cos(e) * r;
    starPos[i * 3 + 1] = Math.sin(e) * r;
    starPos[i * 3 + 2] = Math.sin(a) * Math.cos(e) * r - 6;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({ color: 0xd8e8ff, size: 0.55, transparent: true, opacity: 0.9, fog: false, depthWrite: false });
  const stars = new THREE.Points(starGeo, starMat);
  stars.userData.noShadow = true;
  g.add(stars);
  const saturn = new THREE.Group();
  const satBody = new THREE.Mesh(new THREE.SphereGeometry(0.9, 22, 16), std(0xd8b878, 0.6, 0, { emissive: 0x6e5226, emissiveIntensity: 0.35 }));
  satBody.userData.noShadow = true;
  saturn.add(satBody);
  const satRing = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.09, 8, 36), std(0xc9b088, 0.6, 0, { emissive: 0x5e4c2a, emissiveIntensity: 0.3 }));
  satRing.rotation.x = Math.PI / 2.4;
  satRing.userData.noShadow = true;
  saturn.add(satRing);
  saturn.position.set(-8.5, 8.0, -21);
  g.add(saturn);
  const jupiter = new THREE.Mesh(new THREE.SphereGeometry(1.35, 24, 18), std(0xd8a878, 0.6, 0, { emissive: 0x6e4526, emissiveIntensity: 0.35 }));
  jupiter.position.set(7.0, 9.5, -25);
  jupiter.userData.noShadow = true;
  g.add(jupiter);
  const moon = new THREE.Mesh(new THREE.SphereGeometry(0.7, 20, 14), std(0xe8e4da, 0.7, 0, { emissive: 0x8a8a80, emissiveIntensity: 0.5 }));
  moon.position.set(-3.2, 10.5, -27);
  moon.userData.noShadow = true;
  g.add(moon);
  const moonGlow = makeHalo(0xd8e4f2, 3.4, 0.3);
  moonGlow.position.copy(moon.position);
  g.add(moonGlow);
  // the shooting star (the interrupt), parked invisible
  const shoot = makeHalo(0xffffff, 0.8, 0);
  g.add(shoot);
  const update = (f: number, from: number, len: number) => {
    const t = f / 30;
    const p = clamp01((f - from) / Math.max(1, len));
    // the tube rises to the sky through the middle of the shot
    scope.tubePivot.rotation.x = lerp(-0.12, -0.62, easeInOut(clamp01((p - 0.15) / 0.6)));
    poseHuman(observer.ch, t, "idle");
    observer.ch.headGroup.rotation.set(-0.3, 0.05, 0);
    // she raises her arm to point as the planets come into view
    const raise = easeOutCubic(clamp01((p - 0.5) / 0.2));
    observer.ch.rightArmPivot.rotation.set(lerp(-0.1, -1.85, raise), 0, lerp(-0.07, -0.35, raise));
    observer.ch.rightForePivot.rotation.set(lerp(-0.09, -0.05, raise), 0, 0);
    starMat.opacity = 0.75 + Math.sin(t * 1.7) * 0.15;
    // INTERRUPT: one shooting star at p≈0.55
    const su = clamp01((p - 0.55) / 0.16);
    if (su > 0 && su < 1) {
      shoot.position.set(lerp(-9, 5, su), lerp(11, 7.5, su), -24);
      (shoot.material as THREE.SpriteMaterial).opacity = Math.sin(su * Math.PI) * 0.95;
    } else {
      (shoot.material as THREE.SpriteMaterial).opacity = 0;
    }
  };
  return { group: g, update };
};

// ---------------- S7: chemistry — born inside glass ----------------
const buildChemLab = () => {
  const g = new THREE.Group();
  const room = makeRoom({ w: 9, d: 6.5, h: 3.2, wallCol: "#b9cfb9", floorKind: "tile", walls: "back-left", window: true, windowX: -2.2 });
  g.add(room.group);
  const bench = table({ w: 3.6, d: 1.05 });
  bench.position.set(0, 0, -0.55);
  g.add(bench);
  // the glassware row: flasks of many colours + the tube rack
  const flaskDefs: { col: number; s: number; x: number; z: number }[] = [
    { col: 0x37c978, s: 1.0, x: -1.35, z: -0.5 },
    { col: 0xe84a6e, s: 1.3, x: -0.15, z: -0.48 },
    { col: 0x3a9ae8, s: 0.85, x: 0.75, z: -0.6 },
    { col: 0xf2b13c, s: 1.1, x: 1.5, z: -0.5 },
  ];
  const flasks = flaskDefs.map((d) => {
    const fl = makeFlask({ col: d.col, scale: d.s });
    fl.group.position.set(d.x, 0.78, d.z);
    g.add(fl.group);
    return { ...fl, ...d };
  });
  const rack = makeTestTubeRack({});
  rack.group.position.set(-0.82, 0.78, -0.68);
  g.add(rack.group);
  // medicine bottles along the back of the bench
  [-1.7, -1.55, 1.15].forEach((x, i) => {
    const bot = cyl(0.05, 0.05, 0.2, std([0x8a5a2a, 0x2a6e4a, 0x5a2a6e][i], 0.3, 0, { emissive: [0x8a5a2a, 0x2a6e4a, 0x5a2a6e][i], emissiveIntensity: 0.25 }), 12);
    bot.position.set(x, 0.88, -0.92);
    bot.userData.noShadow = true;
    g.add(bot);
    const cork = cyl(0.02, 0.025, 0.05, std(0xc9a878, 0.9, 0), 8);
    cork.position.set(x, 1.0, -0.92);
    g.add(cork);
  });
  // a wall shelf of bottles behind
  g.add(box(2.2, 0.05, 0.3, std(0x6e5232, 0.7, 0.05), -0.6, 2.15, -3.0));
  [-1.4, -1.05, -0.7, -0.35, 0.0, 0.3].forEach((x, i) => {
    const bot = cyl(0.06, 0.06, 0.26 + (i % 3) * 0.05, std([0x37c978, 0xe8a83a, 0x3a9ae8, 0xe84a6e, 0x9a5ae8, 0x37c9b8][i], 0.3, 0), 10);
    bot.position.set(x, 2.3, -3.0);
    g.add(bot);
  });
  // bubbles inside the big pink flask
  const pink = flasks[1];
  const bubbles: THREE.Mesh[] = [];
  const brnd = prng(31);
  for (let i = 0; i < 6; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.013, 6, 5),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 }));
    b.userData.noShadow = true;
    b.userData.jx = (brnd() - 0.5) * 0.09;
    b.userData.jz = (brnd() - 0.5) * 0.09;
    b.userData.ph = brnd();
    b.userData.sp = 0.14 + brnd() * 0.2;
    bubbles.push(b);
    g.add(b);
  }
  const [kx, ky, kz] = ACTORS[7][0].pos;
  const chemist = makeHuman({ ...HUMAN_PRESETS.ibu, shirtCol: 0xf2f0ea, pantsCol: 0x3a4a42 });
  chemist.wrap.position.set(kx, ky, kz);
  chemist.wrap.rotation.y = 0.3;
  g.add(chemist.wrap);
  const update = (f: number, from: number, len: number) => {
    const t = f / 30;
    const p = clamp01((f - from) / Math.max(1, len));
    rack.update(t);
    poseHuman(chemist.ch, t, "talk");
    // INTERRUPT: mid-shot the pink flask comes alive — its glow
    // pulses and its bubbles race
    const alive = 1 + easeOutCubic(clamp01((p - 0.5) / 0.2)) * 1.6;
    pink.liquidMat.emissiveIntensity = 0.35 + (0.25 + Math.sin(t * 5.2) * 0.15) * alive;
    bubbles.forEach((b) => {
      const u = ((b.userData.ph as number) + t * (b.userData.sp as number) * alive) % 1;
      b.position.set(pink.x + (b.userData.jx as number), 0.84 + u * 0.16, pink.z + (b.userData.jz as number));
      (b.material as THREE.MeshBasicMaterial).opacity = 0.7 * Math.sin(u * Math.PI);
    });
    flasks.forEach((fl, i) => {
      if (i !== 1) fl.liquidMat.emissiveIntensity = 0.32 + Math.sin(t * 2.4 + i * 1.7) * 0.06;
    });
  };
  return { group: g, update };
};

// ---------------- S8: the Edison bulb — light needs glass ----------------
const buildBulbStage = () => {
  const g = new THREE.Group();
  g.add(floorDisc(18, 0x241a12, 0.95));
  const benchTop = box(2.6, 0.09, 1.5, std(0x4a3826, 0.8, 0), 0, 0.42, 0);
  g.add(benchTop);
  [-0.9, 0.9].forEach((x) => g.add(box(0.09, 0.42, 1.3, std(0x3a2c1e, 0.85, 0), x, 0.21, 0)));
  const backGlow = makeHalo(0xff9a4a, 5.5, 0.2);
  backGlow.position.set(0, 1.7, -3);
  g.add(backGlow);
  // the pedestal + THE BULB
  const ped = cyl(0.07, 0.1, 0.3, std(0x6e5232, 0.6, 0.3), 14);
  ped.position.y = 0.62;
  g.add(ped);
  const bulb = makeEdisonBulb({ r: 0.55 });
  bulb.group.position.set(0, 0.77, 0);
  g.add(bulb.group);
  // a second, unlit bulb lying on the bench — the control sample
  const spare = makeEdisonBulb({ r: 0.34 });
  spare.group.position.set(0.82, 0.55, 0.3);
  spare.group.rotation.z = 1.35;
  g.add(spare.group);
  // a coil of wire + notes on the bench
  const coil = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.03, 8, 24), std(0x8a5a2a, 0.45, 0.8));
  coil.rotation.x = Math.PI / 2;
  coil.position.set(-0.8, 0.48, 0.35);
  coil.castShadow = true;
  g.add(coil);
  g.add(box(0.5, 0.015, 0.35, std(0xf2e6c4, 0.9, 0), -0.72, 0.47, -0.3));
  // the smoke wisps, parked invisible above the bulb
  const smokes: THREE.Sprite[] = [];
  for (let i = 0; i < 4; i++) {
    const s = makeHalo(0x9a958c, 0.5, 0);
    (s.material as THREE.SpriteMaterial).blending = THREE.NormalBlending;
    s.position.set(0, 2.1, 0);
    smokes.push(s);
    g.add(s);
  }
  const update = (f: number, from: number, len: number) => {
    const p = clamp01((f - from) / Math.max(1, len));
    // PHASE A: with its glass, the filament lights and HOLDS
    const lightUp = easeOutCubic(p / 0.35);
    // PHASE B: the glass is taken away (fade), the bare filament
    // flares — and dies in open air
    const glassOff = easeInOut(clamp01((p - 0.5) / 0.18));
    bulb.glassMat.opacity = 0.22 * (1 - glassOff) + 0.03;
    const flare = p > 0.62 ? Math.exp(-(p - 0.62) * 13) : 0;
    const die = 1 - smooth(clamp01((p - 0.68) / 0.2));
    const glow = 3.4 * lightUp * die + flare * 3.5;
    bulb.filamentMat.emissiveIntensity = glow;
    (bulb.halo.material as THREE.SpriteMaterial).opacity = Math.min(0.8, glow * 0.24);
    bulb.light.intensity = glow * 8;
    (backGlow.material as THREE.SpriteMaterial).opacity = 0.14 + glow * 0.05;
    // smoke rises only once the filament is dead
    smokes.forEach((s, i) => {
      if (p < 0.7) { (s.material as THREE.SpriteMaterial).opacity = 0; return; }
      const u = ((p - 0.7) / 0.3 + i * 0.27) % 1;
      s.position.set(Math.sin(u * 5 + i * 2) * 0.09, 2.0 + u * 0.85, 0);
      s.scale.setScalar(0.35 + u * 0.85);
      (s.material as THREE.SpriteMaterial).opacity = 0.34 * Math.sin(u * Math.PI);
    });
  };
  return { group: g, update };
};

// ---------------- S9: the re-hook — the dark phone ----------------
const buildNightStreet = () => {
  const g = new THREE.Group();
  const street = setStreetCorner().group;
  // NIGHT grade for the set itself: the shared rig's IBL keeps
  // light-coloured set materials reading as daylight, so darken
  // this set's own materials (cloned — never shared-state edits)
  street.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    const m = mesh.material as THREE.MeshStandardMaterial;
    // sets.ts builds with Lambert materials (cache-shared via
    // lam()) — clone before darkening, and darken ANY coloured
    // material, not just Standard ones
    if (m && m.color) {
      mesh.material = m.clone();
      (mesh.material as THREE.MeshStandardMaterial).color.multiplyScalar(0.45);
      if ("envMapIntensity" in mesh.material) (mesh.material as THREE.MeshStandardMaterial).envMapIntensity = 0.3;
    }
  });
  g.add(street);
  // a street screen / billboard, OFF
  const pole = cyl(0.05, 0.06, 2.6, std(0x2c3038, 0.5, 0.6), 10);
  pole.position.set(-2.3, 1.3, 0.1);
  g.add(pole);
  const screen = box(1.7, 1.05, 0.06, std(0x0a0d12, 0.25, 0.4), -2.3, 2.15, 0.1);
  screen.rotation.y = 0.35;
  g.add(screen);
  // the figure, head bowed over a phone that stays BLACK
  const [fx, fy, fz] = ACTORS[9][0].pos;
  const fig = makeFigure({ pose: "stand", shirt: "#4a5a75", pants: "#22262e", skin: "#d9a066", seed: 9, height: 1.75 });
  fig.group.position.set(fx, fy, fz);
  g.add(fig.group);
  fig.head.rotation.x = 0.38;
  fig.armR.rotation.x = -0.55;
  fig.foreR.rotation.x = -0.95;
  fig.armL.rotation.x = -0.55;
  fig.foreL.rotation.x = -0.95;
  const phone = makePhone({ w: 0.24, h: 0.5 });
  // the screen stays BLACK — just a faint sheen so its outline
  // reads against the dark clothes
  phone.screenMat.emissive = new THREE.Color(0x0a1018);
  phone.screenMat.emissiveIntensity = 0.6;
  phone.group.position.set(0.25, 0.98, 1.38);
  phone.group.rotation.x = -0.5;
  g.add(phone.group);
  // a cool moonlight key so the figure is a shaped silhouette,
  // not a black slab
  const moon = new THREE.PointLight(0x8fb8e8, 3, 9, 2);
  moon.position.set(0.4, 1.9, 3.6);
  g.add(moon);
  // one warm street light (my own, so it can flicker) by the set lamp
  const lampLight = new THREE.PointLight(0xffb060, 6, 8, 2);
  lampLight.position.set(3.1, 2.7, 1.55);
  g.add(lampLight);
  const update = (f: number, from: number, len: number) => {
    const t = f / 30;
    const p = clamp01((f - from) / Math.max(1, len));
    fig.group.rotation.z = Math.sin(t * 1.1) * 0.008;
    fig.head.rotation.y = Math.sin(t * 0.4) * 0.05;
    // INTERRUPT: the street light stutters once, mid-shot — even
    // the old light is not safe in this world
    let flick = 1;
    if (p > 0.46 && p < 0.6) flick = (Math.sin(t * 47) > -0.2 ? 0.25 : 1) * (0.6 + 0.4 * Math.sin(t * 31));
    lampLight.intensity = 6 * flick;
  };
  return { group: g, update };
};

// ---------------- S10: 1966 — light learns to carry data ----------------
const buildFiberLab = () => {
  const g = new THREE.Group();
  const room = makeRoom({ w: 9, d: 6, h: 3.2, wallCol: "#9fb2c0", floorKind: "tile", walls: "back-left", window: false });
  g.add(room.group);
  // a glowing wall chart (three emissive bars, rising)
  [0.5, 0.85, 1.3].forEach((hh, i) => {
    const bar = box(0.28, hh, 0.04, std(0x59d7ff, 0.4, 0, { emissive: 0x2a9ac9, emissiveIntensity: 1.1 }), -2.1 + i * 0.45, 1.35 + hh / 2, -2.82);
    bar.userData.noShadow = true;
    g.add(bar);
  });
  const bench = table({ w: 2.6, d: 0.95 });
  bench.position.set(0, 0, -0.5);
  g.add(bench);
  // strand stands
  [-1.15, 1.15].forEach((x) => {
    const st = cyl(0.012, 0.02, 0.12, std(0x8a8d90, 0.4, 0.7), 8);
    st.position.set(x, 0.84, -0.5);
    g.add(st);
  });
  const strandPts = [
    new THREE.Vector3(-1.15, 0.92, -0.5),
    new THREE.Vector3(-0.4, 0.86, -0.42),
    new THREE.Vector3(0.4, 0.86, -0.58),
    new THREE.Vector3(1.15, 0.92, -0.5),
  ];
  const strand = makeFiberStrand(strandPts, { r: 0.014, pulseCount: 4, pulseSize: 0.15, speed: 0.05, pulseCol: 0x6ae8ff });
  g.add(strand.group);
  // the HERO pulse — one bright packet the camera follows
  const heroPulse = makeHalo(0x9fefff, 0.46, 0.95);
  g.add(heroPulse);
  const heroTrail = makeHalo(0x59d7ff, 0.3, 0.6);
  g.add(heroTrail);
  // the spool of fiber + two gauges whose needles sweep
  const spool = cyl(0.17, 0.17, 0.13, std(0x8a5f33, 0.6, 0.2), 20);
  spool.rotation.x = Math.PI / 2;
  spool.position.set(-1.02, 0.87, -0.8);
  g.add(spool);
  const coil = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.018, 8, 26), glassMaterial(0xbfe8f2, 0.5));
  coil.position.set(-1.02, 0.87, -0.72);
  coil.userData.noShadow = true;
  g.add(coil);
  const needles: THREE.Mesh[] = [];
  [0.92, 1.22].forEach((x) => {
    g.add(box(0.24, 0.32, 0.12, std(0x3a4048, 0.45, 0.6), x, 0.94, -0.74));
    const dial = new THREE.Mesh(new THREE.CircleGeometry(0.085, 20), std(0xf2eedd, 0.6, 0));
    dial.position.set(x, 0.97, -0.675);
    dial.userData.noShadow = true;
    g.add(dial);
    const needle = box(0.012, 0.07, 0.006, std(0xc92a2a, 0.5, 0), x, 0.97, -0.67);
    needle.geometry.translate(0, 0.03, 0);
    needle.userData.noShadow = true;
    needles.push(needle);
    g.add(needle);
  });
  const [rx, ry, rz] = ACTORS[10][0].pos;
  const researcher = makeHuman({ ...HUMAN_PRESETS.dokter, expr: "wow" });
  researcher.wrap.position.set(rx, ry, rz);
  researcher.wrap.rotation.y = 0.15;
  g.add(researcher.wrap);
  const update = (f: number, from: number, len: number) => {
    const t = f / 30;
    const u = fiberU(f);
    // background pulses idle dim, then brighten behind the hero
    strand.pulses.update(t, 0.18 + 0.6 * u);
    // INTERRUPT (the shot's engine): the hero pulse RACES the strand
    const hp = strand.curve.getPointAt(u);
    heroPulse.position.copy(hp);
    (heroPulse.material as THREE.SpriteMaterial).opacity = u > 0 && u < 1 ? 0.95 : 0.25;
    const tp = strand.curve.getPointAt(Math.max(0, u - 0.045));
    heroTrail.position.copy(tp);
    (heroTrail.material as THREE.SpriteMaterial).opacity = u > 0 && u < 1 ? 0.55 : 0;
    needles[0].rotation.z = lerp(0.7, -0.7, u);
    needles[1].rotation.z = lerp(0.7, -0.55, easeOutCubic(clamp01((u - 0.4) / 0.6)));
    poseHuman(researcher.ch, t, "point");
    researcher.ch.headGroup.rotation.set(0.08, lerp(-0.25, 0.3, u), 0); // his eyes follow the pulse
  };
  return { group: g, update };
};

// ---------------- S11: 1988 — the ocean of glass ----------------
const buildOceanFloor = () => {
  const g = new THREE.Group();
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(70, 44), std(0x0e3542, 1, 0));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  g.add(floor);
  const seaLight = new THREE.PointLight(0x2e7d96, 7, 14, 2);
  seaLight.position.set(0, 2.6, -2.2);
  g.add(seaLight);
  const rockMat = std(0x123a46, 0.95, 0);
  const rrnd = prng(67);
  for (let i = 0; i < 12; i++) {
    const rock = new THREE.Mesh(new THREE.SphereGeometry(0.4 + rrnd() * 0.9, 10, 8), rockMat);
    rock.scale.y = 0.45;
    rock.position.set((rrnd() - 0.5) * 16, 0.02, -1 - rrnd() * 7);
    rock.castShadow = true;
    g.add(rock);
  }
  // the ridge the bundle hides behind until the pull-back
  for (let i = 0; i < 6; i++) {
    const rock = new THREE.Mesh(new THREE.SphereGeometry(1.1 + rrnd() * 0.7, 10, 8), rockMat);
    rock.scale.y = 0.55;
    rock.position.set(-6 + i * 2.4, 0.05, -5.4 - (i % 2) * 0.5);
    g.add(rock);
  }
  // god rays from the surface
  const rayMat = new THREE.MeshBasicMaterial({ color: 0x9fd4e8, transparent: true, opacity: 0.055, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  [-3.2, 0.4, 3.6].forEach((x) => {
    const ray = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 15), rayMat);
    ray.position.set(x, 6.5, -4.5);
    ray.rotation.z = 0.28;
    ray.userData.noShadow = true;
    g.add(ray);
  });
  // THE CABLE
  const cable = makeSeaCable([
    new THREE.Vector3(-7.5, 0.42, -1.5),
    new THREE.Vector3(-3, 0.28, -2.8),
    new THREE.Vector3(1.5, 0.32, -3.6),
    new THREE.Vector3(7.5, 0.58, -4.5),
  ], { r: 0.3 });
  g.add(cable.group);
  // THE BUNDLE — five more strands fanning out behind the ridge;
  // their pulses wake only at the payoff
  const bundle = new THREE.Group();
  g.add(bundle);
  const bundleStrands: ReturnType<typeof makeFiberStrand>[] = [];
  const fanEnds: [number, number, number][] = [[-4.6, 0.7, -7.5], [-2.4, 1.0, -8.2], [0, 1.25, -8.6], [2.4, 1.0, -8.2], [4.6, 0.7, -7.5]];
  fanEnds.forEach(([ex, ey, ez], i) => {
    const s = makeFiberStrand([
      new THREE.Vector3(0, 0.38, -3.3),
      new THREE.Vector3(ex * 0.45, ey * 0.8, -5.6),
      new THREE.Vector3(ex, ey, ez),
    ], { r: 0.045, pulseCount: 6, pulseSize: 0.55, speed: 0.16 + i * 0.02, pulseCol: i % 2 ? 0x6ae8ff : 0x8affd4 });
    bundle.add(s.group);
    bundleStrands.push(s);
  });
  const bloom = makeHalo(0x6ae8ff, 5.2, 0);
  bloom.position.set(0, 0.9, -3.6);
  g.add(bloom);
  const bloomLight = new THREE.PointLight(0x59d7ff, 0, 14, 2);
  bloomLight.position.set(0, 1.2, -3.2);
  g.add(bloomLight);
  // rising bubbles
  const NB = 26;
  const bubPos = new Float32Array(NB * 3);
  const bubBase: { x: number; z: number; sp: number; ph: number }[] = [];
  const brnd = prng(71);
  for (let i = 0; i < NB; i++) bubBase.push({ x: (brnd() - 0.5) * 9, z: -1 - brnd() * 4, sp: 0.05 + brnd() * 0.08, ph: brnd() });
  const bubGeo = new THREE.BufferGeometry();
  bubGeo.setAttribute("position", new THREE.BufferAttribute(bubPos, 3));
  const bubbles = new THREE.Points(bubGeo, new THREE.PointsMaterial({ color: 0xbfe8f2, size: 0.07, transparent: true, opacity: 0.55, depthWrite: false }));
  bubbles.userData.noShadow = true;
  g.add(bubbles);
  const update = (f: number, from: number, len: number) => {
    const t = f / 30;
    const p = clamp01((f - from) / Math.max(1, len));
    cable.update(t);
    // INTERRUPT / PAYOFF: the bundle wakes as the camera pulls back
    const wake = easeOutCubic(clamp01((p - 0.5) / 0.35));
    bundleStrands.forEach((s) => s.pulses.update(t, wake));
    (bloom.material as THREE.SpriteMaterial).opacity = 0.5 * wake;
    bloomLight.intensity = 16 * wake;
    for (let i = 0; i < NB; i++) {
      const b = bubBase[i];
      bubPos[i * 3] = b.x + Math.sin(t * 0.8 + b.ph * 9) * 0.15;
      bubPos[i * 3 + 1] = ((b.ph + t * b.sp) % 1) * 5.5;
      bubPos[i * 3 + 2] = b.z;
    }
    (bubGeo.getAttribute("position") as THREE.BufferAttribute).needsUpdate = true;
  };
  return { group: g, update };
};

// ---------------- S12: the bookend — the glass in your hand ----------------
const buildBookend = () => {
  const g = new THREE.Group();
  g.add(floorDisc(26, 0x2a2019, 0.6));
  const warmGlow = makeHalo(0xffb060, 9, 0.3);
  warmGlow.position.set(0, 1.2, -3.8);
  g.add(warmGlow);
  // three pane motifs behind — the S1 world, grown orderly
  const panes: THREE.Group[] = [];
  const centrePane = makeGlassPane({ w: 2.0, h: 2.6, opacity: 0.3 });
  centrePane.group.position.set(0, 1.78, -2.3);
  g.add(centrePane.group);
  panes.push(centrePane.group);
  [-1, 1].forEach((side) => {
    const p = makeGlassPane({ w: 1.3, h: 1.9, opacity: 0.26 });
    p.group.position.set(side * 1.75, 1.6, -1.95);
    p.group.rotation.y = -side * 0.42;
    g.add(p.group);
    panes.push(p.group);
  });
  const swirl = makeSwirl(0, 1.5, -1.2, 170, 9);
  g.add(swirl.points);
  // THE PHONE, risen at the centre, screen ALIGHT — the answer to S9
  const phone = makePhone({ w: 0.62, h: 1.26 });
  phone.screenMat.color.setHex(0x18222e);
  phone.screenMat.emissive.setHex(0x8fc8ff);
  phone.screenMat.emissiveIntensity = 1.35;
  phone.group.position.set(0, 0.1, -0.85);
  g.add(phone.group);
  const phoneGlow = makeHalo(0xffc98a, 3.4, 0.5);
  phoneGlow.position.set(0, 1.35, -1.05);
  g.add(phoneGlow);
  const phoneLight = new THREE.PointLight(0xaad4ff, 5, 6, 2);
  phoneLight.position.set(0, 1.4, -0.4);
  g.add(phoneLight);
  const update = (f: number, from: number, len: number) => {
    const t = f / 30;
    const p = clamp01((f - from) / Math.max(1, len));
    swirl.update(t);
    // INTERRUPT: the phone RISES into the centre and lights up
    const rise = easeOutExpo(clamp01((p - 0.08) / 0.45));
    phone.group.position.y = lerp(0.1, 1.34, rise);
    phone.group.rotation.y = Math.sin(t * 0.5) * 0.07;
    phone.screenMat.emissiveIntensity = 1.35 * rise + Math.sin(t * 2.3) * 0.05;
    (phoneGlow.material as THREE.SpriteMaterial).opacity = 0.5 * rise;
    phoneLight.intensity = 5 * rise;
    panes.forEach((pg, i) => { pg.rotation.y += Math.sin(t * 0.35 + i * 1.7) * 0.0004; });
  };
  return { group: g, update };
};

// ---------------- assembly ----------------
export const buildWorld = () => {
  const group = new THREE.Group();
  const shots = [
    buildGlassWorld(),
    buildFurnace(),
    buildDarkRoom(),
    buildVeniceWorkshop(),
    buildMicroscopeLab(),
    buildObservatory(),
    buildChemLab(),
    buildBulbStage(),
    buildNightStreet(),
    buildFiberLab(),
    buildOceanFloor(),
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
