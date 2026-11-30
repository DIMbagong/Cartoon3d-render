// World for the tech explainer: ONE rice cooker built as a cutaway
// (270° body shell, opening toward +Z) plus a separate thermostat
// assembly staged in front-below it for the close-up shots. All motion
// is driven from update(f) against the shared timing grid in story.ts:
// bubbles rise while the water boils, rice grains swell, the water
// level falls, the ferrite heats and lets go, the lever snaps at
// SNAP_FRAME, the lid opens and steam rises for the finish.
import * as THREE from "three";
import { SNAP_FRAME, SNAP_LEN, clamp01, shotAt, shotProgress, smooth } from "./story";

/** World position of the thermostat assembly (story.ts camera targets
 * are tuned to this spot — keep them in sync). */
export const THERMO_POS = new THREE.Vector3(0, 0, 2.75);

const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

/** Deterministic PRNG so the build is identical on every renderer. */
const prng = (seed: number) => {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
};

const std = (color: number, roughness: number, metalness = 0, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

/** Blueprint ground: dark teal disc with a fine grid + heavier lines
 * every 5 cells, drawn once into a canvas texture. */
export const createBlueprintGround = (): THREE.Mesh => {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d")!;
  g.fillStyle = "#0c2a33";
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i <= 512; i += 32) {
    const heavy = i % 160 === 0;
    g.strokeStyle = heavy ? "rgba(150,215,240,0.5)" : "rgba(110,190,215,0.18)";
    g.lineWidth = heavy ? 2 : 1;
    g.beginPath(); g.moveTo(i + 0.5, 0); g.lineTo(i + 0.5, 512); g.stroke();
    g.beginPath(); g.moveTo(0, i + 0.5); g.lineTo(512, i + 0.5); g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; // without this the dark teal washes out to bright cyan
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(12, 12);
  tex.anisotropy = 8;
  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(46, 64),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, metalness: 0 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  return ground;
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

class HelixCurve extends THREE.Curve<THREE.Vector3> {
  constructor() { super(); }
  getPoint(t: number): THREE.Vector3 {
    const turns = 6, r = 0.075;
    const a = t * Math.PI * 2 * turns;
    return new THREE.Vector3(Math.cos(a) * r, t, Math.sin(a) * r);
  }
}

export type CookerRig = {
  group: THREE.Group;
  update: (f: number) => void;
};

export const buildCooker = (): CookerRig => {
  const group = new THREE.Group();
  const rnd = prng(20261201);

  const enamel = std(0xf2f0ea, 0.32, 0.05);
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
    std(0xf2f0ea, 0.32, 0.05, { side: THREE.DoubleSide })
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
    m.userData = { x: Math.cos(a) * r, z: Math.sin(a) * r, seed: rnd(), speed: 0.25 + rnd() * 0.5, s: 0.6 + rnd() * 0.9 };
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

  // ---------- steam sprites (rise in S10+) ----------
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

  // ---------- thermostat assembly (front-below, for close-ups) ----------
  const thermo = new THREE.Group();
  thermo.position.copy(THERMO_POS);
  thermo.rotation.y = -0.12;
  const tBase = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.08, 1.2), darkSteel);
  tBase.position.y = 0.04;
  thermo.add(tBase);
  // ferrite magnet (left, on a post) — heats and lets go in S7
  const ferriteMat = std(0x878d94, 0.42, 0.55, { emissive: 0xe63e00, emissiveIntensity: 0 });
  const fPost = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.2, 0.36), darkPlastic);
  fPost.position.set(-0.48, 0.18, 0.05);
  thermo.add(fPost);
  const ferrite = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.3, 24), ferriteMat);
  ferrite.position.set(-0.48, 0.43, 0.05);
  thermo.add(ferrite);
  // permanent magnet above it, held by a back arm
  const backPost = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.85, 0.09), darkSteel);
  backPost.position.set(-0.48, 0.5, -0.38);
  thermo.add(backPost);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.08, 0.5), darkSteel);
  arm.position.set(-0.48, 0.9, -0.15);
  thermo.add(arm);
  const permMag = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.16, 20), std(0xc7d2e0, 0.25, 0.9));
  permMag.position.set(-0.48, 0.79, 0.05);
  thermo.add(permMag);
  // pivot + brass lever (left end carries the iron plate under the magnets)
  const pivotPost = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 0.52, 12), darkSteel);
  pivotPost.position.set(0.02, 0.34, 0.05);
  thermo.add(pivotPost);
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
  thermo.add(leverPivot);
  // coil spring pulling the lever's left segment down
  const spring = new THREE.Mesh(new THREE.TubeGeometry(new HelixCurve(), 140, 0.016, 6), steel);
  spring.position.set(-0.26, 0.08, 0.05);
  thermo.add(spring);
  // contact block (right) with an overhead contact plate + status lamp
  const block = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.86, 0.36), darkPlastic);
  block.position.set(0.68, 0.51, 0.05);
  thermo.add(block);
  const plateContact = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.045, 0.22), steel);
  plateContact.position.set(0.52, 0.76, 0.05);
  thermo.add(plateContact);
  const lampMat2 = std(0x331512, 0.4, 0, { emissive: 0xff2d20, emissiveIntensity: 1.8 });
  const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.07, 8), darkSteel);
  stalk.position.set(0.68, 0.97, 0.05);
  thermo.add(stalk);
  const tLamp = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 12), lampMat2);
  tLamp.position.set(0.68, 1.04, 0.05);
  thermo.add(tLamp);
  group.add(thermo);

  // shadows: everything solid casts + receives; fluids/steam don't
  group.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      const m = o as THREE.Mesh;
      m.castShadow = true;
      m.receiveShadow = true;
    }
  });
  water.castShadow = waterTop.castShadow = false;
  bubbles.forEach((b) => { b.castShadow = false; b.receiveShadow = false; });
  grains.castShadow = false;

  const LEVER_HELD = -0.07, LEVER_SNAPPED = 0.24;

  const update = (f: number) => {
    const shot = shotAt(f);
    const t = f / 30;

    // --- water level: full while boiling, falls away in S5, gone by S6
    let wTop = 0.9;
    if (shot.id === 4) wTop = 0.9 - 0.05 * smooth(shotProgress(f));
    if (shot.id === 5) wTop = lerp(0.85, 0.6, smooth(shotProgress(f)));
    const waterVisible = f < 940;
    water.visible = waterTop.visible = waterVisible;
    if (waterVisible) {
      water.scale.y = Math.max(0.01, wTop - WATER_BOTTOM);
      waterTop.position.y = wTop + 0.002;
    }

    // --- bubbles rise while there is water to boil (S2..S5)
    const bubbling = f >= 235 && f < 940;
    for (const b of bubbles) {
      b.visible = bubbling;
      if (!bubbling) continue;
      const u = b.userData as { x: number; z: number; seed: number; speed: number; s: number };
      const cyc = (u.seed * 7 + t * u.speed * (shot.id === 3 ? 1.5 : 0.8)) % 1;
      b.position.set(u.x, WATER_BOTTOM + 0.04 + cyc * Math.max(0.05, wTop - WATER_BOTTOM - 0.08), u.z);
      const sc = u.s * (0.5 + cyc * 0.9);
      b.scale.setScalar(sc);
    }

    // --- rice swells in S4, surface rises through S5, fluffs in S10
    const swell = smooth(clamp01((f - 589) / (734 - 589)));
    let riceY = 0.6 + 0.26 * smooth(clamp01((f - 589) / (940 - 589)));
    if (f >= 1667) riceY += 0.03;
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

    // --- coil glow: full while cooking, low ember in keep-warm
    let glow: number;
    if (shot.id === 1) glow = 1.2;
    else if (shot.id <= 5) glow = 2.4 + 0.3 * Math.sin(t * 7);
    else if (shot.id <= 8) glow = 2.0;
    else if (shot.id === 9) glow = 0.55;
    else glow = 0.5;
    coilMat.emissiveIntensity = glow;

    // --- ferrite heats through S7 and lets go
    let heat = 0;
    if (shot.id === 7) heat = smooth(shotProgress(f));
    else if (shot.id > 7) heat = 0.12;
    ferriteMat.emissiveIntensity = 1.5 * heat;

    // --- lever: held by the magnet, trembles late in S7, snaps at SNAP
    let ang: number;
    if (f < SNAP_FRAME) {
      ang = LEVER_HELD + (shot.id === 7 ? heat * 0.008 * Math.sin(t * 45) : 0);
    } else if (f < SNAP_FRAME + SNAP_LEN) {
      const p = (f - SNAP_FRAME + 1) / SNAP_LEN;
      ang = lerp(LEVER_HELD, LEVER_SNAPPED, p * p);
    } else {
      ang = LEVER_SNAPPED;
    }
    leverPivot.rotation.z = ang;
    // spring follows the lever's left segment (stretched while held)
    const springTopY = 0.6 + -0.28 * Math.sin(ang);
    spring.scale.y = Math.max(0.1, springTopY - 0.08);

    // --- status lamps flip COOK (red) -> WARM (amber) at the snap
    const lampHex = f >= SNAP_FRAME ? 0xff9d2e : 0xff2d20;
    lampMat.emissive.setHex(lampHex);
    lampMat2.emissive.setHex(lampHex);

    // --- lid: hidden during the interior close-ups S2..S5 (explainer
    // cutaway convention — those lines are ABOUT the water/rice/coil,
    // which a closed dome would hide completely); closed for the wide
    // shots, opens across the first ~90 frames of S10 and stays open
    lidHinge.visible = !(shot.id >= 2 && shot.id <= 5);
    const openP = smooth(clamp01((f - 1667) / 90));
    lidHinge.rotation.x = -1.85 * openP;

    // --- steam rises once the lid is open
    const steaming = f >= 1667;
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
  return { group, update };
};
