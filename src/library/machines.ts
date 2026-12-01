// Machines — the hero OBJECTS of the Gaya B explainer videos, promoted
// out of the per-video worlds (tech / dcac / robot / press) where they
// were built once and stranded. Every builder is self-contained (own
// materials + geometries), parameterised, and returns its animation rig
// (pivots, emissive materials) so a world's update() can pose it per
// frame. New explainer videos import these FIRST — do not re-hand-roll
// a rice cooker / dynamo / robot arm / printing press in a world.ts.
import * as THREE from "three";

const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** Deterministic PRNG so the build is identical on every renderer. */
const prng = (seed: number) => {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
};

const std = (color: number, roughness: number, metalness = 0, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

const box = (w: number, h: number, d: number, mat: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  return m;
};
const cyl = (rt: number, rb: number, h: number, mat: THREE.Material, seg = 24): THREE.Mesh =>
  new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);

/** cast+receive shadows on every mesh (meshes tagged userData.noShadow
 * and sprites are left alone) */
const shadowed = <T extends THREE.Object3D>(root: T): T => {
  root.traverse((o) => {
    if ((o as THREE.Mesh).isMesh && !o.userData.noShadow) {
      (o as THREE.Mesh).castShadow = true;
      (o as THREE.Mesh).receiveShadow = true;
    }
  });
  return root;
};

// ================= rice cooker + thermostat (from tech) =================

class HelixCurve extends THREE.Curve<THREE.Vector3> {
  constructor() { super(); }
  getPoint(t: number): THREE.Vector3 {
    const turns = 6, r = 0.075;
    const a = t * Math.PI * 2 * turns;
    return new THREE.Vector3(Math.cos(a) * r, t, Math.sin(a) * r);
  }
}

export type ThermostatRig = {
  group: THREE.Group;
  /** rotate .rotation.z: held ≈ -0.07, snapped ≈ 0.24 */
  leverPivot: THREE.Group;
  /** ferrite disc material — raise emissiveIntensity as it "heats" */
  ferriteMat: THREE.MeshStandardMaterial;
  /** status lamp material — flip emissive red (COOK) / amber (WARM) */
  lampMat: THREE.MeshStandardMaterial;
  /** snap the lever 0 (held by the magnet) → 1 (spring wins) */
  setSnap: (p: number) => void;
};

/** The magnetic thermostat assembly from the rice-cooker explainer:
 * ferrite magnet + permanent magnet + brass lever + coil spring +
 * contact block, on a 1.9 × 1.2 base plate. ~1.1 tall. */
export const makeThermostat = (): ThermostatRig => {
  const group = new THREE.Group();
  const steel = std(0xb9bdc4, 0.34, 0.9);
  const darkPlastic = std(0x2c3138, 0.55, 0.2);
  const darkSteel = std(0x3a4149, 0.45, 0.7);
  const tBase = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.08, 1.2), darkSteel);
  tBase.position.y = 0.04;
  group.add(tBase);
  // ferrite magnet (left, on a post) — heats and lets go
  const ferriteMat = std(0x878d94, 0.42, 0.55, { emissive: 0xe63e00, emissiveIntensity: 0 });
  const fPost = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.2, 0.36), darkPlastic);
  fPost.position.set(-0.48, 0.18, 0.05);
  group.add(fPost);
  const ferrite = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.3, 24), ferriteMat);
  ferrite.position.set(-0.48, 0.43, 0.05);
  group.add(ferrite);
  // permanent magnet above it, held by a back arm
  const backPost = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.85, 0.09), darkSteel);
  backPost.position.set(-0.48, 0.5, -0.38);
  group.add(backPost);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.08, 0.5), darkSteel);
  arm.position.set(-0.48, 0.9, -0.15);
  group.add(arm);
  const permMag = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.16, 20), std(0xc7d2e0, 0.25, 0.9));
  permMag.position.set(-0.48, 0.79, 0.05);
  group.add(permMag);
  // pivot + brass lever (left end carries the iron plate under the magnets)
  const pivotPost = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 0.52, 12), darkSteel);
  pivotPost.position.set(0.02, 0.34, 0.05);
  group.add(pivotPost);
  const leverPivot = new THREE.Group();
  leverPivot.position.set(0.02, 0.6, 0.05);
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.34, 10), steel);
  pin.rotation.x = Math.PI / 2;
  leverPivot.add(pin);
  const lever = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.05, 0.13), std(0xc9a227, 0.3, 0.85));
  lever.position.x = -0.05;
  leverPivot.add(lever);
  const ironPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.04, 16), std(0x9aa0a8, 0.35, 0.9));
  ironPlate.position.set(-0.5, 0.045, 0);
  leverPivot.add(ironPlate);
  group.add(leverPivot);
  // coil spring pulling the lever's left segment down
  const spring = new THREE.Mesh(new THREE.TubeGeometry(new HelixCurve(), 140, 0.016, 6), steel);
  spring.position.set(-0.26, 0.08, 0.05);
  group.add(spring);
  // contact block (right) with an overhead contact plate + status lamp
  const block = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.86, 0.36), darkPlastic);
  block.position.set(0.68, 0.51, 0.05);
  group.add(block);
  const plateContact = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.045, 0.22), steel);
  plateContact.position.set(0.52, 0.76, 0.05);
  group.add(plateContact);
  const lampMat = std(0x331512, 0.4, 0, { emissive: 0xff2d20, emissiveIntensity: 1.8 });
  const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.07, 8), darkSteel);
  stalk.position.set(0.68, 0.97, 0.05);
  group.add(stalk);
  const tLamp = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 12), lampMat);
  tLamp.position.set(0.68, 1.04, 0.05);
  tLamp.userData.noShadow = true;
  group.add(tLamp);

  const LEVER_HELD = -0.07, LEVER_SNAPPED = 0.24;
  const setSnap = (p: number) => {
    const ang = lerp(LEVER_HELD, LEVER_SNAPPED, clamp01(p));
    leverPivot.rotation.z = ang;
    const springTopY = 0.6 + -0.28 * Math.sin(ang);
    spring.scale.y = Math.max(0.1, springTopY - 0.08);
    lampMat.emissive.setHex(p >= 0.5 ? 0xff9d2e : 0xff2d20);
  };
  setSnap(0);
  shadowed(group);
  return { group, leverPivot, ferriteMat, lampMat, setSnap };
};

export type CookerState = {
  /** 0..1 — water level in the pot (1 = full, 0 = boiled away) */
  water?: number;
  /** 0..1 — bubble activity */
  boil?: number;
  /** 0..1 — how much the rice has swollen */
  swell?: number;
  /** 0..1 — ferrite heat (emissive glow + lever tremble) */
  heat?: number;
  /** thermostat snapped: lever flipped, lamps go amber (WARM) */
  snapped?: boolean;
  /** 0..1 — lid opening on its rear hinge */
  lidOpen?: number;
  /** steam sprites rising from the pot */
  steam?: boolean;
  /** heating-coil emissive intensity (default 2.2) */
  coilGlow?: number;
};

export type RiceCookerRig = {
  group: THREE.Group;
  update: (t: number, s?: CookerState) => void;
  lidHinge: THREE.Group;
  coilMat: THREE.MeshStandardMaterial;
  /** the thermostat assembly, staged in front of the cooker */
  thermo: ThermostatRig;
  lampMat: THREE.MeshStandardMaterial;
};

const steamTexture = (): THREE.CanvasTexture => {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0, "rgba(255,255,255,0.85)");
  grad.addColorStop(0.55, "rgba(255,255,255,0.35)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
};

/** The cutaway rice cooker from the Tech720 explainer: 270° body shell
 * (opening toward +Z), inner pot with animated water level, swelling
 * rice grains, glowing coil, hinged lid, COOK/WARM lamp — plus the
 * thermostat assembly staged in front at local (0, 0, 2.75).
 * Drive it with update(tSeconds, state) — every field of CookerState
 * is optional and defaults to a mid-cooking look. ~1.5 tall, pot
 * radius ~1.1. */
export const makeRiceCooker = (opts: { bodyCol?: number; seed?: number } = {}): RiceCookerRig => {
  const group = new THREE.Group();
  const rnd = prng(opts.seed ?? 20261201);
  const enamel = std(opts.bodyCol ?? 0xf2f0ea, 0.32, 0.05);
  const steel = std(0xb9bdc4, 0.34, 0.9);
  const darkPlastic = std(0x2c3138, 0.55, 0.2);
  const darkSteel = std(0x3a4149, 0.45, 0.7);

  // ---------- body: 270° shell, opening centred on +Z ----------
  const THETA0 = Math.PI / 4, THETA_LEN = Math.PI * 1.5;
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.04, 1.1, 0.14, 48), darkPlastic);
  base.position.y = 0.07;
  group.add(base);
  const shell = new THREE.Mesh(
    new THREE.CylinderGeometry(1.06, 1.02, 1.3, 48, 1, true, THETA0, THETA_LEN),
    std(opts.bodyCol ?? 0xf2f0ea, 0.32, 0.05, { side: THREE.DoubleSide })
  );
  shell.position.y = 0.79;
  group.add(shell);
  const rimBand = new THREE.Mesh(
    new THREE.CylinderGeometry(1.09, 1.09, 0.09, 48, 1, true, THETA0, THETA_LEN),
    std(0xdcd8d0, 0.4, 0.3, { side: THREE.DoubleSide })
  );
  rimBand.position.y = 1.44;
  group.add(rimBand);
  const floorDisc = new THREE.Mesh(new THREE.CircleGeometry(1.01, 40), std(0x14181c, 0.9));
  floorDisc.rotation.x = -Math.PI / 2;
  floorDisc.position.y = 0.19;
  group.add(floorDisc);

  // COOK/WARM indicator lamp on the plinth (flips at the snap)
  const lampMat = std(0x331512, 0.4, 0, { emissive: 0xff2d20, emissiveIntensity: 1.6 });
  const bodyLamp = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 12), lampMat);
  bodyLamp.position.set(0, 0.09, 1.07);
  bodyLamp.userData.noShadow = true;
  group.add(bodyLamp);
  const button = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.07, 0.1), darkPlastic);
  button.position.set(0.38, 0.1, 1.0);
  button.rotation.y = 0.36;
  group.add(button);

  // ---------- heating plate + coil ----------
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.08, 40), darkSteel);
  plate.position.y = 0.23;
  group.add(plate);
  const coilMat = std(0x3a3a3a, 0.5, 0.6, { emissive: 0xff5a00, emissiveIntensity: 1.2 });
  const coilDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.78, 0.03, 40), coilMat);
  coilDisc.position.y = 0.28;
  group.add(coilDisc);
  const coilRing = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.045, 10, 40), coilMat);
  coilRing.rotation.x = Math.PI / 2;
  coilRing.position.y = 0.3;
  group.add(coilRing);

  // ---------- inner pot ----------
  const pot = new THREE.Group();
  const potWall = new THREE.Mesh(
    new THREE.CylinderGeometry(0.86, 0.82, 0.78, 44, 1, true),
    std(0xb9bdc4, 0.34, 0.9, { side: THREE.DoubleSide })
  );
  potWall.position.y = 0.71;
  pot.add(potWall);
  const potBottom = new THREE.Mesh(new THREE.CircleGeometry(0.84, 40), steel);
  potBottom.rotation.x = -Math.PI / 2;
  potBottom.position.y = 0.33;
  pot.add(potBottom);
  const potRim = new THREE.Mesh(new THREE.TorusGeometry(0.865, 0.028, 10, 44), steel);
  potRim.rotation.x = Math.PI / 2;
  potRim.position.y = 1.1;
  pot.add(potRim);
  group.add(pot);

  // ---------- water (translucent cylinder, base-anchored) ----------
  const WATER_BOTTOM = 0.35;
  const waterGeo = new THREE.CylinderGeometry(0.8, 0.8, 1, 40, 1, true);
  waterGeo.translate(0, 0.5, 0);
  const water = new THREE.Mesh(waterGeo, std(0x2f6f96, 0.12, 0.1, { transparent: true, opacity: 0.5, side: THREE.DoubleSide }));
  water.position.y = WATER_BOTTOM;
  group.add(water);
  const waterTop = new THREE.Mesh(
    new THREE.CircleGeometry(0.8, 40),
    std(0x7fb8d8, 0.1, 0.1, { transparent: true, opacity: 0.65 })
  );
  waterTop.rotation.x = -Math.PI / 2;
  group.add(waterTop);

  // bubbles inside the water
  const bubbleMat = std(0xcfe8f5, 0.1, 0, { transparent: true, opacity: 0.75 });
  const bubbleGeo = new THREE.SphereGeometry(0.032, 8, 8);
  const bubbles = Array.from({ length: 36 }, () => {
    const m = new THREE.Mesh(bubbleGeo, bubbleMat);
    const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * 0.68;
    m.userData = { ...m.userData, x: Math.cos(a) * r, z: Math.sin(a) * r, seed: rnd(), speed: 0.25 + rnd() * 0.5, s: 0.6 + rnd() * 0.9 };
    group.add(m);
    return m;
  });

  // ---------- rice: surface disc + instanced grains that swell ----------
  const riceDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.05, 40), std(0xf3ecd9, 0.95));
  group.add(riceDisc);
  const GRAIN_N = 64;
  const grains = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.032, 0.085, 3, 8), std(0xf7f1e2, 0.9), GRAIN_N);
  grains.frustumCulled = false;
  const grainData = Array.from({ length: GRAIN_N }, () => {
    const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * 0.7;
    return { x: Math.cos(a) * r, z: Math.sin(a) * r, e: new THREE.Euler(rnd() * Math.PI, rnd() * Math.PI, rnd() * Math.PI) };
  });
  group.add(grains);
  const dummy = new THREE.Object3D();

  // ---------- lid on a rear hinge ----------
  const lidHinge = new THREE.Group();
  lidHinge.position.set(0, 1.47, -1.0);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1.08, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.42), enamel);
  dome.scale.set(1, 0.52, 1);
  dome.position.set(0, -0.15, 1.0);
  lidHinge.add(dome);
  const lidInner = new THREE.Mesh(new THREE.CircleGeometry(1.0, 40), steel);
  lidInner.rotation.x = Math.PI / 2;
  lidInner.position.set(0, -0.01, 1.0);
  lidHinge.add(lidInner);
  const lidRim = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.035, 10, 48), std(0xdcd8d0, 0.4, 0.3));
  lidRim.rotation.x = Math.PI / 2;
  lidRim.position.set(0, -0.01, 1.0);
  lidHinge.add(lidRim);
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.09, 20), darkPlastic);
  knob.position.set(0, 0.4, 1.0);
  lidHinge.add(knob);
  const knobTop = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), darkPlastic);
  knobTop.position.set(0, 0.47, 1.0);
  lidHinge.add(knobTop);
  group.add(lidHinge);

  // ---------- steam sprites ----------
  const steamTex = steamTexture();
  const steam = Array.from({ length: 24 }, (_, i) => {
    const mat = new THREE.SpriteMaterial({ map: steamTex, transparent: true, opacity: 0, depthWrite: false, color: 0xe8f4fa });
    const sp = new THREE.Sprite(mat);
    const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * 0.55;
    sp.userData = { x: Math.cos(a) * r, z: Math.sin(a) * r, seed: i / 24 + rnd() * 0.05, speed: 0.14 + rnd() * 0.1, drift: (rnd() - 0.5) * 0.5 };
    sp.visible = false;
    group.add(sp);
    return sp;
  });

  // ---------- thermostat assembly in front ----------
  const thermo = makeThermostat();
  thermo.group.position.set(0, 0, 2.75);
  thermo.group.rotation.y = -0.12;
  group.add(thermo.group);

  shadowed(group);
  water.castShadow = waterTop.castShadow = false;
  bubbles.forEach((b) => { b.castShadow = false; b.receiveShadow = false; });
  grains.castShadow = false;

  const update = (t: number, s: CookerState = {}) => {
    const waterLevel = s.water ?? 1;
    const boil = s.boil ?? 1;
    const swell = clamp01(s.swell ?? 0.3);
    const heat = clamp01(s.heat ?? 0);
    const snapped = s.snapped ?? false;
    const lidOpen = clamp01(s.lidOpen ?? 0);

    // water level: state 1 → surface 0.92, state 0 → boiled away
    const wTop = lerp(0.55, 0.92, waterLevel);
    const waterVisible = waterLevel > 0.02;
    water.visible = waterTop.visible = waterVisible;
    if (waterVisible) {
      water.scale.y = Math.max(0.01, wTop - WATER_BOTTOM);
      waterTop.position.y = wTop + 0.002;
    }

    // bubbles rise while the water boils
    const bubbling = waterVisible && boil > 0.02;
    for (const b of bubbles) {
      b.visible = bubbling;
      if (!bubbling) continue;
      const u = b.userData as { x: number; z: number; seed: number; speed: number; s: number };
      const cyc = (u.seed * 7 + t * u.speed * (0.4 + boil)) % 1;
      b.position.set(u.x, WATER_BOTTOM + 0.04 + cyc * Math.max(0.05, wTop - WATER_BOTTOM - 0.08), u.z);
      const sc = u.s * (0.5 + cyc * 0.9);
      b.scale.setScalar(sc);
    }

    // rice swells and its surface rises
    const riceY = 0.6 + 0.28 * swell + (lidOpen > 0.9 ? 0.03 : 0);
    riceDisc.position.y = riceY;
    const gs = 0.72 + 0.55 * swell;
    grainData.forEach((gd, i) => {
      dummy.position.set(gd.x, riceY + 0.045, gd.z);
      dummy.rotation.copy(gd.e);
      dummy.scale.setScalar(gs);
      dummy.updateMatrix();
      grains.setMatrixAt(i, dummy.matrix);
    });
    grains.instanceMatrix.needsUpdate = true;

    // coil glow
    coilMat.emissiveIntensity = s.coilGlow ?? (snapped ? 0.55 : 2.2);

    // thermostat: ferrite heats, lever trembles, then snaps
    thermo.ferriteMat.emissiveIntensity = 1.5 * heat;
    if (snapped) {
      thermo.setSnap(1);
    } else {
      thermo.setSnap(0);
      thermo.leverPivot.rotation.z += heat * 0.008 * Math.sin(t * 45);
    }
    lampMat.emissive.setHex(snapped ? 0xff9d2e : 0xff2d20);

    // lid on its hinge
    lidHinge.rotation.x = -1.85 * lidOpen;

    // steam once requested (usually with the lid open)
    const steaming = s.steam ?? false;
    for (const sp of steam) {
      sp.visible = steaming;
      if (!steaming) continue;
      const u = sp.userData as { x: number; z: number; seed: number; speed: number; drift: number };
      const cyc = (u.seed + t * u.speed) % 1;
      sp.position.set(u.x + u.drift * cyc, 1.5 + cyc * 1.9, u.z + u.drift * cyc * 0.4);
      const sc = 0.55 + cyc * 1.35;
      sp.scale.set(sc, sc, 1);
      (sp.material as THREE.SpriteMaterial).opacity = 0.32 * Math.sin(cyc * Math.PI);
    }
  };

  update(0);
  return { group, update, lidHinge, coilMat, thermo, lampMat };
};

// ================= Edison / Tesla machinery (from dcac) =================

export const DC_HEX = 0xffb340; // amber — Edison's direct current
export const AC_HEX = 0x59d7ff; // cyan — Tesla's alternating current

export type DynamoRig = {
  group: THREE.Group;
  /** commutator material — raise emissiveIntensity to make it glow */
  glowMat: THREE.MeshStandardMaterial;
  /** shaft + commutator group — spin .rotation.x to run the machine */
  rotor: THREE.Group;
};

/** Edison's DC dynamo: copper barrel body, brass end rings, glowing
 * commutator on a plinth. ~1.4 tall, axis along local X. */
export const makeDynamo = (opts: { glowCol?: number } = {}): DynamoRig => {
  const g = new THREE.Group();
  const STEEL = std(0xb9bdc4, 0.34, 0.9);
  const DARK_STEEL = std(0x3a4149, 0.45, 0.7);
  const DARK_PLASTIC = std(0x2c3138, 0.55, 0.2);
  const BRASS = std(0xc9a227, 0.3, 0.85);
  const COPPER = std(0xb5762e, 0.35, 0.9);
  const COPPER_DARK = std(0x8a5423, 0.45, 0.85);
  const glowMat = std(0x8a5423, 0.4, 0.8, { emissive: opts.glowCol ?? DC_HEX, emissiveIntensity: 0.25 });
  g.add(box(1.5, 0.24, 1.0, DARK_PLASTIC, 0, 0.12, 0));
  const bodyM = cyl(0.52, 0.52, 1.05, COPPER, 28);
  bodyM.rotation.z = Math.PI / 2;
  bodyM.position.y = 0.86;
  g.add(bodyM);
  [-0.54, 0.54].forEach((x) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.05, 10, 28), BRASS);
    ring.rotation.y = Math.PI / 2;
    ring.position.set(x, 0.86, 0);
    g.add(ring);
  });
  // rotating assembly: shaft + commutator + its banding rings
  const rotor = new THREE.Group();
  rotor.position.y = 0.86;
  const comm = cyl(0.3, 0.3, 0.34, glowMat, 20);
  comm.rotation.z = Math.PI / 2;
  comm.position.x = 0.72;
  rotor.add(comm);
  [-0.1, 0, 0.1].forEach((dx) => {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.016, 8, 20), COPPER_DARK);
    band.rotation.y = Math.PI / 2;
    band.position.x = 0.72 + dx;
    rotor.add(band);
  });
  const shaft = cyl(0.07, 0.07, 1.7, STEEL, 12);
  shaft.rotation.z = Math.PI / 2;
  rotor.add(shaft);
  g.add(rotor);
  g.add(box(0.18, 0.62, 0.7, DARK_STEEL, -0.42, 0.55, 0));
  g.add(box(0.18, 0.62, 0.7, DARK_STEEL, 0.42, 0.55, 0));
  shadowed(g);
  return { group: g, glowMat, rotor };
};

export type AlternatorRig = {
  group: THREE.Group;
  /** stator coil material — raise emissiveIntensity to energise */
  glowMat: THREE.MeshStandardMaterial;
  /** the spoked rotor — spin .rotation.z */
  rotor: THREE.Group;
};

/** Tesla's AC alternator: ring stator with 8 visible coils around a
 * 4-spoke rotor, on a plinth. ~1.8 tall, ring facing local +Z. */
export const makeAlternator = (opts: { glowCol?: number } = {}): AlternatorRig => {
  const g = new THREE.Group();
  const DARK_STEEL = std(0x3a4149, 0.45, 0.7);
  const DARK_PLASTIC = std(0x2c3138, 0.55, 0.2);
  const BRASS = std(0xc9a227, 0.3, 0.85);
  const COPPER = std(0xb5762e, 0.35, 0.9);
  const glowMat = std(0x274b5c, 0.4, 0.7, { emissive: opts.glowCol ?? AC_HEX, emissiveIntensity: 0.25 });
  g.add(box(1.5, 0.24, 1.0, DARK_PLASTIC, 0, 0.12, 0));
  const stator = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.17, 14, 36), DARK_STEEL);
  stator.position.y = 1.0;
  g.add(stator);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const coil = box(0.16, 0.3, 0.2, glowMat, Math.cos(a) * 0.62, 1.0 + Math.sin(a) * 0.62, 0);
    coil.rotation.z = a + Math.PI / 2;
    g.add(coil);
  }
  const rotor = new THREE.Group();
  rotor.position.y = 1.0;
  const hub = cyl(0.16, 0.16, 0.3, BRASS, 16);
  hub.rotation.x = Math.PI / 2;
  rotor.add(hub);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const spoke = box(0.11, 0.95, 0.1, COPPER, 0, 0, 0);
    spoke.rotation.z = a;
    rotor.add(spoke);
  }
  g.add(rotor);
  g.add(box(0.16, 0.76, 0.6, DARK_STEEL, -0.72, 0.5, 0));
  g.add(box(0.16, 0.76, 0.6, DARK_STEEL, 0.72, 0.5, 0));
  shadowed(g);
  return { group: g, glowMat, rotor };
};

export type KnifeSwitchRig = {
  group: THREE.Group;
  lever: THREE.Group;
  capMatAC: THREE.MeshStandardMaterial;
  capMatDC: THREE.MeshStandardMaterial;
  /** 0 = thrown to AC (left), 1 = thrown to DC (right); also fades the
   * two contact caps' glow to match */
  setThrow: (p: number) => void;
};

/** The giant knife switch from the current-war video: slate base, two
 * contact posts (AC cyan left, DC amber right) and a long brass blade
 * on a central pivot. ~3 wide, lever throw driven by setThrow(p). */
export const makeKnifeSwitch = (): KnifeSwitchRig => {
  const g = new THREE.Group();
  const DARK_STEEL = std(0x3a4149, 0.45, 0.7);
  const DARK_PLASTIC = std(0x2c3138, 0.55, 0.2);
  const BRASS = std(0xc9a227, 0.3, 0.85);
  const STEEL = std(0xb9bdc4, 0.34, 0.9);
  g.add(box(3.0, 0.16, 1.5, DARK_STEEL, 0, 0.08, 0));
  const capMatAC = std(0x9fd8e8, 0.3, 0.9, { emissive: AC_HEX, emissiveIntensity: 0.35 });
  const capMatDC = std(0xe8b06a, 0.3, 0.9, { emissive: DC_HEX, emissiveIntensity: 0.1 });
  ([[-1.0, capMatAC], [1.0, capMatDC]] as const).forEach(([px, mat]) => {
    const post = cyl(0.09, 0.12, 1.3, DARK_PLASTIC, 14);
    post.position.set(px, 0.65, 0);
    g.add(post);
    g.add(box(0.32, 0.09, 0.32, mat, px, 1.32, 0));
  });
  const pivotPost = cyl(0.08, 0.11, 0.82, DARK_STEEL, 12);
  pivotPost.position.set(0, 0.41, 0);
  g.add(pivotPost);
  const lever = new THREE.Group();
  lever.position.set(0, 0.86, 0);
  const blade = box(1.3, 0.07, 0.16, BRASS, 0.55, 0, 0);
  lever.add(blade);
  const handle = cyl(0.05, 0.05, 0.34, DARK_PLASTIC, 10);
  handle.position.set(1.18, 0.14, 0);
  lever.add(handle);
  const pin = cyl(0.05, 0.05, 0.4, STEEL, 10);
  pin.rotation.x = Math.PI / 2;
  lever.add(pin);
  g.add(lever);
  const TH_AC = Math.PI - 0.45, TH_DC = 0.45;
  const setThrow = (p: number) => {
    const q = clamp01(p);
    lever.rotation.z = lerp(TH_AC, TH_DC, q);
    capMatAC.emissiveIntensity = lerp(0.35, 0.03, q);
    capMatDC.emissiveIntensity = lerp(0.1, 1.4, q);
  };
  setThrow(0);
  shadowed(g);
  return { group: g, lever, capMatAC, capMatDC, setThrow };
};

/** A pole transformer: plinth + steel tank + two copper coils with
 * winding rings + three ceramic bushings on top. ~1.8 tall. From the
 * AC-grid shot of the current-war video. */
export const makeTransformer = (): { group: THREE.Group } => {
  const g = new THREE.Group();
  const DARK_STEEL = std(0x3a4149, 0.45, 0.7);
  const DARK_PLASTIC = std(0x2c3138, 0.55, 0.2);
  const COPPER = std(0xb5762e, 0.35, 0.9);
  const COPPER_DARK = std(0x8a5423, 0.45, 0.85);
  g.add(box(1.3, 0.3, 0.95, DARK_PLASTIC, 0, 0.15, 0));
  g.add(box(0.95, 1.05, 0.5, DARK_STEEL, 0, 0.85, 0));
  [-0.27, 0.27].forEach((cx) => {
    const coil = cyl(0.24, 0.24, 0.8, COPPER, 20);
    coil.position.set(cx, 0.9, 0);
    g.add(coil);
    [0.65, 0.9, 1.15].forEach((ry) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.02, 8, 20), COPPER_DARK);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(cx, ry, 0);
      g.add(ring);
    });
  });
  g.add(box(1.1, 0.1, 0.62, DARK_STEEL, 0, 1.45, 0));
  [-0.3, 0, 0.3].forEach((bx) => {
    const bush = cyl(0.035, 0.05, 0.3, std(0xd8d2c4, 0.5), 10);
    bush.position.set(bx, 1.65, 0);
    g.add(bush);
  });
  shadowed(g);
  return { group: g };
};

export type PylonRig = { group: THREE.Group; topY: number; armHalf: number };

/** A transmission pylon: tapered lattice-look column + two crossarms.
 * topY = height of the top crossarm (where wires attach), armHalf =
 * half the top crossarm's width. */
export const makePylon = (opts: { height?: number } = {}): PylonRig => {
  const height = opts.height ?? 5.2;
  const g = new THREE.Group();
  const legMat = std(0x3a4149, 0.45, 0.7);
  const legGeo = new THREE.BoxGeometry(0.09, height, 0.09);
  [[-0.42, -0.42], [0.42, -0.42], [-0.42, 0.42], [0.42, 0.42]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeo, legMat);
    leg.position.set(lx * 0.55, height / 2, lz * 0.55);
    leg.rotation.z = -lx * 0.1;
    leg.rotation.x = lz * 0.1;
    g.add(leg);
  });
  for (let i = 1; i <= 3; i++) {
    const y = (height * i) / 3.4;
    const w = 1.05 - i * 0.18;
    g.add(box(w, 0.07, w, legMat, 0, y, 0));
  }
  g.add(box(2.0, 0.1, 0.12, legMat, 0, height - 0.25, 0));
  g.add(box(1.6, 0.1, 0.12, legMat, 0, height - 0.85, 0));
  shadowed(g);
  return { group: g, topY: height - 0.25, armHalf: 1.0 };
};

// ================= robots (from robot) =================

export type RobotArmRig = {
  group: THREE.Group;
  slew: THREE.Group;
  shoulder: THREE.Group;
  elbow: THREE.Group;
  wrist: THREE.Group;
};

/** An articulated industrial robot arm (FANUC-style). Pitches bend the
 * arm toward local +Z; the slew group yaws the whole arm. Total reach
 * ≈ 2.3 units. Pose it with poseRobotArm() or the pivots directly. */
export const makeRobotArm = (opts: { mainCol?: number; jointCol?: number } = {}): RobotArmRig => {
  const main = std(opts.mainCol ?? 0xff8f1f, 0.42, 0.35);
  const joint = std(opts.jointCol ?? 0x2e3138, 0.5, 0.6);
  const STEEL = std(0xb9bdc4, 0.34, 0.9);
  const group = new THREE.Group();
  const base = cyl(0.34, 0.42, 0.24, joint, 20);
  base.position.y = 0.12;
  group.add(base);
  const slew = new THREE.Group();
  slew.position.y = 0.24;
  group.add(slew);
  const turret = cyl(0.23, 0.29, 0.34, main, 18);
  turret.position.y = 0.17;
  slew.add(turret);
  const shoulder = new THREE.Group();
  shoulder.position.y = 0.36;
  slew.add(shoulder);
  const sJoint = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), joint);
  shoulder.add(sJoint);
  const upper = box(0.27, 1.05, 0.31, main, 0, 0.5, 0);
  shoulder.add(upper);
  const elbow = new THREE.Group();
  elbow.position.y = 1.04;
  shoulder.add(elbow);
  const eJoint = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), joint);
  elbow.add(eJoint);
  const fore = box(0.2, 0.92, 0.23, main, 0, 0.44, 0);
  elbow.add(fore);
  const wrist = new THREE.Group();
  wrist.position.y = 0.9;
  elbow.add(wrist);
  const wJoint = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), joint);
  wrist.add(wJoint);
  const palm = box(0.17, 0.13, 0.17, joint, 0, 0.1, 0);
  wrist.add(palm);
  [-0.07, 0.07].forEach((fx) => {
    const finger = box(0.045, 0.24, 0.05, STEEL, fx, 0.26, 0);
    finger.rotation.z = -fx * 1.6;
    wrist.add(finger);
  });
  shadowed(group);
  return { group, slew, shoulder, elbow, wrist };
};

/** Pose an industrial arm in one call (angles in radians). */
export const poseRobotArm = (a: RobotArmRig, slew: number, shoulder: number, elbow: number, wrist: number) => {
  a.slew.rotation.y = slew;
  a.shoulder.rotation.x = shoulder;
  a.elbow.rotation.x = elbow;
  a.wrist.rotation.x = wrist;
};

export type TableRobotRig = {
  group: THREE.Group;
  head: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  foreL: THREE.Group;
  foreR: THREE.Group;
  eyeMatL: THREE.MeshStandardMaterial;
  eyeMatR: THREE.MeshStandardMaterial;
  chestMat: THREE.MeshStandardMaterial;
};

/** A friendly humanoid tabletop robot, ~1.8 units tall before scaling
 * (scale the group to sit it on a table). Emissive eyes + chest core
 * are returned as materials so a set can light them over time. Arms
 * hang from shoulder pivots with elbow pivots on the forearms. */
export const makeTableRobot = (opts: {
  bodyCol?: number;
  accentCol?: number;
  eyeCol?: number;
  bulk?: number;
  darkCol?: number;
} = {}): TableRobotRig => {
  const body = opts.bodyCol ?? 0xdfe3e8;
  const accent = opts.accentCol ?? 0xff8f1f;
  const eye = opts.eyeCol ?? 0x59d7ff;
  const bulk = opts.bulk ?? 1;
  const bodyMat = std(body, 0.38, 0.45);
  const darkMat = std(opts.darkCol ?? 0x2c3138, 0.5, 0.5);
  const accentMat = std(accent, 0.35, 0.3);
  const group = new THREE.Group();
  // legs + feet
  [-0.14, 0.14].forEach((lx) => {
    group.add(box(0.15 * bulk, 0.52, 0.17, darkMat, lx * bulk, 0.3, 0));
    group.add(box(0.17 * bulk, 0.09, 0.3, darkMat, lx * bulk, 0.045, 0.05));
  });
  group.add(box(0.46 * bulk, 0.2, 0.28, bodyMat, 0, 0.65, 0));
  // torso + chest plate + glowing core
  group.add(box(0.58 * bulk, 0.62, 0.34, bodyMat, 0, 1.06, 0));
  group.add(box(0.42 * bulk, 0.44, 0.03, darkMat, 0, 1.08, 0.18));
  const chestMat = std(accent, 0.4, 0.2, { emissive: accent, emissiveIntensity: 0.7 });
  const core = cyl(0.075, 0.075, 0.03, chestMat, 20);
  core.rotation.x = Math.PI / 2;
  core.position.set(0, 1.12, 0.2);
  core.userData.noShadow = true;
  group.add(core);
  group.add(box(0.58 * bulk, 0.07, 0.34, accentMat, 0, 1.4, 0));
  // arms: shoulder pivots, upper arm hangs down, elbow pivot, forearm
  const mkArm = (side: 1 | -1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.36 * bulk, 1.3, 0);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 10), accentMat);
    pivot.add(ball);
    const upper = box(0.13, 0.48, 0.13, bodyMat, 0, -0.26, 0);
    pivot.add(upper);
    const fore = new THREE.Group();
    fore.position.y = -0.5;
    pivot.add(fore);
    const fMesh = box(0.11, 0.42, 0.11, bodyMat, 0, -0.2, 0);
    fore.add(fMesh);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), darkMat);
    hand.position.y = -0.46;
    fore.add(hand);
    group.add(pivot);
    return { pivot, fore };
  };
  const aL = mkArm(-1);
  const aR = mkArm(1);
  // neck + head with a dark face plate and two emissive eyes
  const neck = cyl(0.07, 0.07, 0.12, darkMat, 12);
  neck.position.y = 1.44;
  group.add(neck);
  const head = new THREE.Group();
  head.position.y = 1.68;
  group.add(head);
  head.add(box(0.42, 0.44, 0.38, bodyMat, 0, 0, 0));
  head.add(box(0.35, 0.3, 0.02, darkMat, 0, 0.01, 0.19));
  const eyeMatL = std(0x111111, 0.4, 0, { emissive: eye, emissiveIntensity: 0.4 });
  const eyeMatR = std(0x111111, 0.4, 0, { emissive: eye, emissiveIntensity: 0.4 });
  const eyeGeo = new THREE.SphereGeometry(0.037, 10, 10);
  const eL = new THREE.Mesh(eyeGeo, eyeMatL);
  eL.position.set(-0.09, 0.05, 0.2);
  eL.userData.noShadow = true;
  const eR = new THREE.Mesh(eyeGeo, eyeMatR);
  eR.position.set(0.09, 0.05, 0.2);
  eR.userData.noShadow = true;
  head.add(eL, eR);
  const antenna = cyl(0.012, 0.012, 0.16, accentMat, 6);
  antenna.position.set(0.14, 0.3, 0);
  head.add(antenna);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), chestMat);
  tip.position.set(0.14, 0.39, 0);
  tip.userData.noShadow = true;
  head.add(tip);
  shadowed(group);
  return { group, head, armL: aL.pivot, armR: aR.pivot, foreL: aL.fore, foreR: aR.fore, eyeMatL, eyeMatR, chestMat };
};

// ================= printing press + scale (from press) =================

export type PrintingPressRig = {
  group: THREE.Group;
  /** the moving screw assembly — worked by workPrintingPress() */
  screw: THREE.Group;
};

/** The wooden screw press from the printing-press video: two posts,
 * cross beams, a helical screw driving a platen over an inked type
 * forme, and a long handle bar. ~3.4 tall. */
export const makePrintingPress = (opts: { woodCol?: number; darkWoodCol?: number } = {}): PrintingPressRig => {
  const WOOD_DARK = std(opts.darkWoodCol ?? 0x5a3d22, 0.75, 0.05);
  const WOOD = std(opts.woodCol ?? 0x8a5f33, 0.7, 0.05);
  const WOOD_LIGHT = std(0xb0824e, 0.7, 0.05);
  const IRON = std(0x3a3a40, 0.5, 0.7);
  const INK = std(0x14120f, 0.6, 0.1);
  const g = new THREE.Group();
  [-1.05, 1.05].forEach((px) => g.add(box(0.34, 3.0, 0.9, WOOD_DARK, px, 1.5, 0)));
  g.add(box(2.6, 0.42, 1.0, WOOD_DARK, 0, 3.15, 0));
  g.add(box(2.6, 0.3, 0.95, WOOD, 0, 1.92, 0));
  g.add(box(2.2, 0.16, 1.2, WOOD, 0, 0.32, 0));
  // bed + inked forme with a grid of tiny type blocks
  g.add(box(1.8, 0.14, 1.35, WOOD_LIGHT, 0, 0.95, 0.12));
  g.add(box(1.35, 0.07, 1.0, INK, 0, 1.05, 0.12));
  for (let ix = 0; ix < 8; ix++) {
    for (let iz = 0; iz < 5; iz++) {
      g.add(box(0.11, 0.05, 0.12, IRON, -0.55 + ix * 0.155, 1.11, -0.26 + iz * 0.19));
    }
  }
  // the moving screw assembly: shaft + helix thread + platen + handle
  const screw = new THREE.Group();
  g.add(screw);
  const shaft = cyl(0.15, 0.15, 1.9, WOOD_DARK, 14);
  shaft.position.y = 2.35;
  screw.add(shaft);
  const helixPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 120; i++) {
    const tt = i / 120;
    const a = tt * Math.PI * 11;
    helixPts.push(new THREE.Vector3(Math.cos(a) * 0.185, 3.15 - tt * 1.6, Math.sin(a) * 0.185));
  }
  const helix = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(helixPts), 160, 0.04, 6), WOOD);
  screw.add(helix);
  const platen = box(1.5, 0.13, 1.1, WOOD_DARK, 0, 1.6, 0.05);
  screw.add(platen);
  const handle = new THREE.Group();
  handle.position.y = 3.0;
  screw.add(handle);
  const bar = cyl(0.05, 0.05, 2.7, WOOD_LIGHT, 8);
  bar.rotation.z = Math.PI / 2;
  handle.add(bar);
  [-1.35, 1.35].forEach((kx) => {
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), WOOD_DARK);
    knob.position.x = kx;
    handle.add(knob);
  });
  shadowed(g);
  return { group: g, screw };
};

/** Work a printing press: the screw oscillates and the platen dips. */
export const workPrintingPress = (press: PrintingPressRig, t: number, speed = 1.5, amp = 0.5) => {
  const ph = Math.sin(t * speed);
  press.screw.rotation.y = ph * amp;
  press.screw.position.y = -0.09 * Math.max(0, ph);
};

/** A bound book: coloured cover with a pale page block showing.
 * Origin at the book's centre. */
export const makeBook = (opts: { w?: number; h?: number; d?: number; coverCol?: number } = {}): THREE.Group => {
  const w = opts.w ?? 0.44, h = opts.h ?? 0.17, d = opts.d ?? 0.32;
  const PAPER = std(0xf2e6c4, 0.9, 0);
  const g = new THREE.Group();
  g.add(box(w, h, d, std(opts.coverCol ?? 0x7a2230, 0.65, 0.05)));
  g.add(box(w * 0.9, h * 0.76, d * 0.96, PAPER, w * 0.04, 0, 0));
  shadowed(g);
  return g;
};

export type BalanceScaleRig = {
  group: THREE.Group;
  beam: THREE.Group;
  /** the two hanging pans — add your loads (a makeBook, a model…) */
  pans: [THREE.Group, THREE.Group];
  /** the gentle balanced breathing motion from the original shot */
  balance: (t: number) => void;
};

/** A brass balance scale: fluted base, central post, beam with two
 * chain-hung pans. ~1.75 tall before scaling. Loads NOT included —
 * parent them to rig.pans[0] / rig.pans[1] at local y ≈ -0.45. */
export const makeBalanceScale = (): BalanceScaleRig => {
  const BRASS = std(0xc9a227, 0.3, 0.85);
  const IRON = std(0x3a3a40, 0.5, 0.7);
  const g = new THREE.Group();
  const base = cyl(0.3, 0.38, 0.1, BRASS, 16);
  base.position.y = 0.05;
  g.add(base);
  const post = cyl(0.035, 0.035, 1.5, BRASS, 8);
  post.position.y = 0.85;
  g.add(post);
  const beam = new THREE.Group();
  beam.position.y = 1.62;
  g.add(beam);
  beam.add(box(1.75, 0.06, 0.06, BRASS, 0, 0, 0));
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), BRASS);
  beam.add(tip);
  const pans: THREE.Group[] = [];
  [-0.82, 0.82].forEach((px) => {
    const pan = new THREE.Group();
    pan.position.set(px, 0, 0);
    [-0.16, 0.16].forEach((cx) => {
      const chain = cyl(0.008, 0.008, 0.52, IRON, 5);
      chain.position.set(cx * 0.6, -0.26, 0);
      chain.rotation.z = cx > 0 ? 0.3 : -0.3;
      chain.userData.noShadow = true;
      pan.add(chain);
    });
    const dish = cyl(0.34, 0.26, 0.05, BRASS, 18);
    dish.position.y = -0.54;
    pan.add(dish);
    beam.add(pan);
    pans.push(pan);
  });
  const balance = (t: number) => {
    beam.rotation.z = Math.sin(t * 0.8) * 0.028;
    pans[0].position.y = Math.sin(t * 0.8) * 0.045;
    pans[1].position.y = -Math.sin(t * 0.8) * 0.045;
  };
  shadowed(g);
  return { group: g, beam, pans: pans as [THREE.Group, THREE.Group], balance };
};
