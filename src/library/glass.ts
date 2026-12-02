// Glass — reusable builders for the glass universe: panes, the
// ancient furnace + blowpipe, spectacles, microscope + microbes,
// telescope, lab glassware, the Edison bulb, fiber strands with
// light pulses, the transatlantic sea cable, and a modern phone
// (whose screen is, after all, glass). Built for "Bagaimana Jika
// Kaca Tidak Pernah Ditemukan?" (Glass720, 2026-12-02) — the first
// Method v3 production — and kept here so every future production
// reuses them instead of hand-rolling glass props per video.
//
// Conventions (same as the rest of the library): groups are staged
// with their origin at floor level unless noted; animation is a
// pure function of time (seeded rng only, never Math.random);
// glass surfaces are MeshStandardMaterial with transparency and
// low roughness, catching the PMREM room environment.
import * as THREE from "three";

const std = (color: number, roughness: number, metalness = 0, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

/** Deterministic PRNG so builds are identical on every renderer. */
export const glassPrng = (seed: number) => {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
};

export const glassMaterial = (tint = 0xcfe8ee, opacity = 0.3): THREE.MeshStandardMaterial =>
  new THREE.MeshStandardMaterial({
    color: tint, transparent: true, opacity, roughness: 0.06, metalness: 0.15,
    side: THREE.DoubleSide, depthWrite: false,
  });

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

// ---------------- shared glow (halo sprites + pulse trains) ----------------
let _glowTex: THREE.CanvasTexture | null = null;
export const glowTexture = (): THREE.CanvasTexture => {
  if (_glowTex) return _glowTex;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(64, 64, 2, 64, 64, 62);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.35, "rgba(255,255,255,0.45)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  _glowTex = new THREE.CanvasTexture(c);
  return _glowTex;
};

export const makeHalo = (color: number, size: number, opacity = 0.8): THREE.Sprite => {
  const m = new THREE.SpriteMaterial({ map: glowTexture(), color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false });
  const s = new THREE.Sprite(m);
  s.scale.setScalar(size);
  s.userData.noShadow = true;
  return s;
};

/** Glowing pulses travelling along a curve (the dcac PulseTrain
 * pattern): each sprite loops curve.getPointAt with its own phase. */
export class PulseTrain {
  private sprites: THREE.Sprite[] = [];
  constructor(
    private curve: THREE.Curve<THREE.Vector3>,
    count: number,
    color: number,
    size: number,
    private speed = 0.14,
    private baseOpacity = 0.95,
  ) {
    for (let i = 0; i < count; i++) {
      const s = makeHalo(color, size, baseOpacity);
      s.userData.phase = i / count;
      this.sprites.push(s);
    }
  }
  addTo(g: THREE.Group) { this.sprites.forEach((s) => g.add(s)); }
  update(t: number, opacityScale = 1) {
    for (const s of this.sprites) {
      const u = (((s.userData.phase as number) + t * this.speed) % 1 + 1) % 1;
      s.position.copy(this.curve.getPointAt(u));
      (s.material as THREE.SpriteMaterial).opacity = this.baseOpacity * opacityScale;
    }
  }
  /** Position of the leading pulse (phase 0) — for camera targets. */
  headAt(t: number): THREE.Vector3 {
    const u = (((t * this.speed) % 1) + 1) % 1;
    return this.curve.getPointAt(u);
  }
}

// ---------------- the pane ----------------
export type GlassPaneRig = { group: THREE.Group; paneMat: THREE.MeshStandardMaterial };

/** A framed glass pane, origin at its centre. */
export const makeGlassPane = (opts: { w?: number; h?: number; tint?: number; opacity?: number; frameCol?: number } = {}): GlassPaneRig => {
  const w = opts.w ?? 2.2, h = opts.h ?? 2.8;
  const g = new THREE.Group();
  const paneMat = glassMaterial(opts.tint ?? 0xbfe4ea, opts.opacity ?? 0.3);
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), paneMat);
  pane.userData.noShadow = true;
  g.add(pane);
  const frame = std(opts.frameCol ?? 0x8a6a3a, 0.5, 0.6);
  const t = 0.07;
  g.add(box(w + t * 2, t, 0.06, frame, 0, h / 2 + t / 2, 0));
  g.add(box(w + t * 2, t, 0.06, frame, 0, -h / 2 - t / 2, 0));
  g.add(box(t, h, 0.06, frame, -w / 2 - t / 2, 0, 0));
  g.add(box(t, h, 0.06, frame, w / 2 + t / 2, 0, 0));
  // a diagonal sheen stripe, always faintly visible
  const sheen = new THREE.Mesh(
    new THREE.PlaneGeometry(w * 0.22, h * 1.06),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.1, depthWrite: false }),
  );
  sheen.rotation.z = 0.5;
  sheen.position.z = 0.005;
  sheen.userData.noShadow = true;
  g.add(sheen);
  return { group: g, paneMat };
};

// ---------------- furnace + blowpipe ----------------
export type GlassFurnaceRig = {
  group: THREE.Group;
  /** centre of the furnace mouth, in group space */
  mouthPos: THREE.Vector3;
  glowMat: THREE.MeshStandardMaterial;
  update: (t: number) => void;
};

/** A domed brick glass furnace with a glowing arched mouth and a
 * chimney. Origin at floor centre; the mouth faces +Z. */
export const makeGlassFurnace = (opts: { scale?: number } = {}): GlassFurnaceRig => {
  const g = new THREE.Group();
  const s = opts.scale ?? 1;
  const brick = std(0x8a4a30, 0.9, 0);
  const brickDark = std(0x6e3823, 0.95, 0);
  const body = cyl(0.95, 1.15, 1.5, brick, 22);
  body.position.y = 0.75;
  g.add(body);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.95, 22, 14, 0, Math.PI * 2, 0, Math.PI / 2), brickDark);
  dome.position.y = 1.5;
  dome.castShadow = true;
  g.add(dome);
  const chimney = cyl(0.16, 0.22, 1.1, brickDark, 12);
  chimney.position.y = 2.85;
  g.add(chimney);
  // brick banding
  [0.35, 0.85, 1.3].forEach((y) => {
    const band = new THREE.Mesh(new THREE.TorusGeometry(1.06 - y * 0.09, 0.035, 8, 28), brickDark);
    band.rotation.x = Math.PI / 2;
    band.position.y = y;
    band.castShadow = true;
    g.add(band);
  });
  // the mouth: dark arch inset + emissive fire disc + halo + light
  const mouthPos = new THREE.Vector3(0, 0.62, 1.02);
  const arch = box(0.62, 0.78, 0.14, std(0x1c0f08, 1, 0), 0, 0.55, 0.98);
  g.add(arch);
  const glowMat = std(0xff7a1e, 0.6, 0, { emissive: 0xff6a00, emissiveIntensity: 2.6 });
  const fire = new THREE.Mesh(new THREE.CircleGeometry(0.26, 20), glowMat);
  fire.position.set(0, 0.55, 1.06);
  fire.userData.noShadow = true;
  g.add(fire);
  const halo = makeHalo(0xff8a30, 1.5, 0.55);
  halo.position.set(0, 0.6, 1.15);
  g.add(halo);
  const light = new THREE.PointLight(0xff8a3a, 14, 7, 2);
  light.position.set(0, 0.7, 1.3);
  g.add(light);
  g.scale.setScalar(s);
  const update = (t: number) => {
    const flick = 0.82 + Math.sin(t * 11.3) * 0.1 + Math.sin(t * 23.7 + 1.3) * 0.08;
    glowMat.emissiveIntensity = 2.6 * flick;
    light.intensity = 14 * flick;
    (halo.material as THREE.SpriteMaterial).opacity = 0.5 * flick;
  };
  return { group: g, mouthPos: mouthPos.clone().multiplyScalar(s), glowMat, update };
};

export type BlowpipeRig = { group: THREE.Group; bubble: THREE.Mesh; bubbleMat: THREE.MeshStandardMaterial };

/** A glassblower's iron pipe: origin at the mouthpiece end, the
 * pipe runs along +Z and ends in a molten glass bubble the caller
 * scales (the gather grows as the artisan blows). */
export const makeBlowpipe = (opts: { len?: number } = {}): BlowpipeRig => {
  const len = opts.len ?? 1.5;
  const g = new THREE.Group();
  const iron = std(0x3a3d42, 0.45, 0.8);
  const pipe = cyl(0.022, 0.022, len, iron, 10);
  pipe.rotation.x = Math.PI / 2;
  pipe.position.z = len / 2;
  g.add(pipe);
  const bubbleMat = std(0xffa03c, 0.25, 0, { emissive: 0xff7a1e, emissiveIntensity: 1.1, transparent: true, opacity: 0.92 });
  const bubble = new THREE.Mesh(new THREE.SphereGeometry(0.14, 18, 14), bubbleMat);
  bubble.position.z = len + 0.08;
  bubble.userData.noShadow = true;
  g.add(bubble);
  const halo = makeHalo(0xff9040, 0.55, 0.5);
  halo.position.copy(bubble.position);
  g.add(halo);
  return { group: g, bubble, bubbleMat };
};

// ---------------- spectacles ----------------
/** The first spectacles (Italy, 1286): two lens discs in riveted
 * rings with a bridge and folding temple arms. Origin at the
 * bridge, lenses face +Z. Scale it up for macro staging. */
export const makeSpectacles = (opts: { scale?: number; frameCol?: number } = {}): THREE.Group => {
  const g = new THREE.Group();
  const frame = std(opts.frameCol ?? 0x5a3d22, 0.55, 0.25);
  const lensMat = glassMaterial(0xd6eef2, 0.35);
  [-0.16, 0.16].forEach((x) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.018, 10, 28), frame);
    ring.position.x = x;
    ring.castShadow = true;
    g.add(ring);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.125, 24), lensMat);
    lens.position.x = x;
    lens.userData.noShadow = true;
    g.add(lens);
    const arm = box(0.025, 0.025, 0.42, frame, x + (x < 0 ? -0.13 : 0.13), 0.02, -0.2);
    g.add(arm);
  });
  g.add(box(0.12, 0.025, 0.025, frame, 0, 0.03, 0));
  const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), std(0xc9a227, 0.3, 0.9));
  rivet.position.set(0, 0.03, 0.015);
  g.add(rivet);
  g.scale.setScalar(opts.scale ?? 1);
  return g;
};

// ---------------- microscope + microbes ----------------
export type MicroscopeRig = { group: THREE.Group; lensPos: THREE.Vector3; stageTopY: number };

/** A brass compound microscope (Janssen pattern, stylised): base,
 * pillar, inclined tube, objective over a specimen stage. Origin
 * at the base centre; stage top at stageTopY; lensPos is the
 * objective tip in group space. */
export const makeMicroscope = (opts: { scale?: number } = {}): MicroscopeRig => {
  const g = new THREE.Group();
  const brass = std(0xb08a3a, 0.32, 0.9);
  const dark = std(0x2c2c30, 0.5, 0.6);
  const base = box(0.42, 0.05, 0.3, dark, 0, 0.025, 0);
  g.add(base);
  const stageTopY = 0.34;
  const stage = box(0.34, 0.03, 0.28, brass, 0, stageTopY - 0.015, 0.02);
  g.add(stage);
  // specimen slide + a glowing sample drop
  const slide = box(0.2, 0.008, 0.07, glassMaterial(0xe8f4f6, 0.4), 0, stageTopY + 0.004, 0.02);
  slide.userData.noShadow = true;
  g.add(slide);
  const dropMat = std(0x7fe8a8, 0.3, 0, { emissive: 0x2ed47e, emissiveIntensity: 0.9 });
  const drop = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 8), dropMat);
  drop.position.set(0, stageTopY + 0.012, 0.02);
  drop.userData.noShadow = true;
  g.add(drop);
  const pillar = cyl(0.03, 0.04, 0.62, brass, 12);
  pillar.position.set(0, 0.36, -0.13);
  g.add(pillar);
  // inclined tube assembly, leaning over the stage
  const tubeG = new THREE.Group();
  tubeG.position.set(0, 0.62, -0.1);
  tubeG.rotation.x = 0.5;
  g.add(tubeG);
  const tube = cyl(0.045, 0.05, 0.52, dark, 16);
  tube.position.y = 0.1;
  tubeG.add(tube);
  const eyepiece = cyl(0.055, 0.055, 0.07, brass, 14);
  eyepiece.position.y = 0.4;
  tubeG.add(eyepiece);
  const objective = cyl(0.018, 0.032, 0.09, brass, 12);
  objective.position.y = -0.19;
  tubeG.add(objective);
  // mirror under the stage
  const mirror = new THREE.Mesh(new THREE.CircleGeometry(0.034, 16),
    new THREE.MeshStandardMaterial({ color: 0xdfe8ee, metalness: 0.9, roughness: 0.25 }));
  mirror.position.set(0, 0.14, -0.01);
  mirror.rotation.x = -0.5;
  mirror.userData.noShadow = true;
  g.add(mirror);
  const lensPos = new THREE.Vector3(0, 0.42, 0.045);
  const s = opts.scale ?? 1;
  g.scale.setScalar(s);
  return { group: g, lensPos: lensPos.multiplyScalar(s), stageTopY: stageTopY * s };
};

/** A glowing microbe: spiked sphere with a bright nucleus and a
 * few whip flagella. Origin at its centre. */
export const makeMicrobe = (opts: { seed?: number; col?: number; r?: number } = {}): THREE.Group => {
  const rnd = glassPrng(opts.seed ?? 7);
  const r = opts.r ?? 0.3;
  const col = opts.col ?? 0x39d98a;
  const g = new THREE.Group();
  const bodyMat = std(col, 0.35, 0, { emissive: col, emissiveIntensity: 0.35, transparent: true, opacity: 0.92 });
  const body = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), bodyMat);
  body.userData.noShadow = true;
  g.add(body);
  const nucleus = new THREE.Mesh(new THREE.SphereGeometry(r * 0.42, 12, 10),
    std(0xeafff2, 0.3, 0, { emissive: 0xbfffd9, emissiveIntensity: 1.2 }));
  nucleus.userData.noShadow = true;
  g.add(nucleus);
  const spikeMat = std(col, 0.5, 0);
  for (let i = 0; i < 14; i++) {
    const th = rnd() * Math.PI * 2, ph = Math.acos(2 * rnd() - 1);
    const dir = new THREE.Vector3(Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th));
    const spike = new THREE.Mesh(new THREE.ConeGeometry(r * 0.09, r * 0.5, 6), spikeMat);
    spike.position.copy(dir.clone().multiplyScalar(r * 1.15));
    spike.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    spike.userData.noShadow = true;
    g.add(spike);
  }
  for (let i = 0; i < 3; i++) {
    const th = rnd() * Math.PI * 2;
    const whip = cyl(0.012, 0.004, r * 1.5, spikeMat, 5);
    whip.position.set(Math.cos(th) * r * 1.4, (rnd() - 0.5) * r, Math.sin(th) * r * 1.4);
    whip.rotation.set(rnd() * 1.2, 0, Math.PI / 2 + (rnd() - 0.5) * 0.8);
    whip.userData.noShadow = true;
    g.add(whip);
  }
  return g;
};

// ---------------- telescope ----------------
export type TelescopeRig = { group: THREE.Group; tubePivot: THREE.Group };

/** A refractor telescope on a fork mount + tripod (Lipperhey
 * pattern, stylised). Origin at floor centre; rotate tubePivot
 * .rotation.x (negative = tube rises toward the sky). */
export const makeTelescope = (opts: { scale?: number } = {}): TelescopeRig => {
  const g = new THREE.Group();
  const brass = std(0xb08a3a, 0.3, 0.9);
  const wood = std(0x5a3d22, 0.7, 0.05);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.5;
    const leg = cyl(0.03, 0.04, 1.15, wood, 8);
    leg.position.set(Math.cos(a) * 0.3, 0.52, Math.sin(a) * 0.3);
    leg.rotation.z = Math.cos(a) * 0.32;
    leg.rotation.x = -Math.sin(a) * 0.32;
    g.add(leg);
  }
  const hub = cyl(0.09, 0.11, 0.16, brass, 12);
  hub.position.y = 1.05;
  g.add(hub);
  const tubePivot = new THREE.Group();
  tubePivot.position.y = 1.18;
  g.add(tubePivot);
  const tube = cyl(0.055, 0.075, 1.35, brass, 16);
  tube.rotation.x = Math.PI / 2;
  tube.position.z = 0.12;
  tubePivot.add(tube);
  const lensMat = glassMaterial(0xbfe0f2, 0.4);
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.052, 18), lensMat);
  lens.position.z = 0.8;
  lens.userData.noShadow = true;
  tubePivot.add(lens);
  const eye = cyl(0.02, 0.028, 0.12, std(0x2c2c30, 0.4, 0.6), 10);
  eye.rotation.x = Math.PI / 2;
  eye.position.z = -0.6;
  tubePivot.add(eye);
  const halo = makeHalo(0x9fd4ff, 0.5, 0.35);
  halo.position.z = 0.85;
  tubePivot.add(halo);
  g.scale.setScalar(opts.scale ?? 1);
  return { group: g, tubePivot };
};

// ---------------- lab glassware ----------------
export type FlaskRig = { group: THREE.Group; liquidMat: THREE.MeshStandardMaterial };

/** An Erlenmeyer flask with coloured liquid. Origin at its base. */
export const makeFlask = (opts: { col?: number; scale?: number } = {}): FlaskRig => {
  const col = opts.col ?? 0x37c978;
  const g = new THREE.Group();
  const glass = glassMaterial(0xe4f2f4, 0.22);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.16, 0.3, 18, 1, true), glass);
  body.position.y = 0.15;
  body.userData.noShadow = true;
  g.add(body);
  const bottom = new THREE.Mesh(new THREE.CircleGeometry(0.16, 18), glass);
  bottom.rotation.x = -Math.PI / 2;
  bottom.position.y = 0.002;
  bottom.userData.noShadow = true;
  g.add(bottom);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.14, 14, 1, true), glass);
  neck.position.y = 0.37;
  neck.userData.noShadow = true;
  g.add(neck);
  const liquidMat = std(col, 0.25, 0, { emissive: col, emissiveIntensity: 0.35, transparent: true, opacity: 0.9 });
  const liquid = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.145, 0.17, 16), liquidMat);
  liquid.position.y = 0.088;
  liquid.userData.noShadow = true;
  g.add(liquid);
  g.scale.setScalar(opts.scale ?? 1);
  return { group: g, liquidMat };
};

export type TestTubeRackRig = { group: THREE.Group; update: (t: number) => void };

/** A rack of five test tubes with colourful liquids and rising
 * bubbles (internal update animates the bubbles). */
export const makeTestTubeRack = (opts: { cols?: number[] } = {}): TestTubeRackRig => {
  const cols = opts.cols ?? [0xe84a6e, 0x37c978, 0x3a9ae8, 0xf2b13c, 0x9a5ae8];
  const g = new THREE.Group();
  const wood = std(0x6e5232, 0.7, 0.05);
  g.add(box(0.78, 0.04, 0.16, wood, 0, 0.3, 0));
  g.add(box(0.78, 0.04, 0.16, wood, 0, 0.02, 0));
  [-0.36, 0.36].forEach((x) => g.add(box(0.04, 0.32, 0.16, wood, x, 0.16, 0)));
  const glass = glassMaterial(0xe4f2f4, 0.2);
  const bubbles: { m: THREE.Mesh; x: number; z: number; sp: number; ph: number }[] = [];
  const rnd = glassPrng(41);
  cols.forEach((col, i) => {
    const x = -0.3 + i * 0.15;
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.34, 12, 1, true), glass);
    tube.position.set(x, 0.2, 0);
    tube.userData.noShadow = true;
    g.add(tube);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), glass);
    bulb.position.set(x, 0.03, 0);
    bulb.userData.noShadow = true;
    g.add(bulb);
    const liq = new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.027, 0.16, 10),
      std(col, 0.25, 0, { emissive: col, emissiveIntensity: 0.3, transparent: true, opacity: 0.9 }));
    liq.position.set(x, 0.11, 0);
    liq.userData.noShadow = true;
    g.add(liq);
    for (let b = 0; b < 3; b++) {
      const bm = new THREE.Mesh(new THREE.SphereGeometry(0.006, 6, 5),
        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75 }));
      bm.userData.noShadow = true;
      g.add(bm);
      bubbles.push({ m: bm, x: x + (rnd() - 0.5) * 0.03, z: (rnd() - 0.5) * 0.03, sp: 0.25 + rnd() * 0.4, ph: rnd() });
    }
  });
  const update = (t: number) => {
    bubbles.forEach((b) => {
      const y = 0.045 + ((b.ph + t * b.sp) % 1) * 0.15;
      b.m.position.set(b.x, y, b.z);
    });
  };
  return { group: g, update };
};

// ---------------- the Edison bulb ----------------
export type EdisonBulbRig = {
  group: THREE.Group;
  glassMat: THREE.MeshStandardMaterial;
  filamentMat: THREE.MeshStandardMaterial;
  halo: THREE.Sprite;
  light: THREE.PointLight;
};

/** Edison's bulb: a glass sphere on a brass screw base, with a
 * carbon filament helix inside. Animate filamentMat emissive,
 * halo opacity and light intensity to light it — and glassMat
 * opacity to take the glass away. Origin at the base bottom. */
export const makeEdisonBulb = (opts: { r?: number } = {}): EdisonBulbRig => {
  const r = opts.r ?? 0.5;
  const g = new THREE.Group();
  const brass = std(0xa88a4a, 0.35, 0.9);
  const base = cyl(r * 0.32, r * 0.36, r * 0.34, brass, 18);
  base.position.y = r * 0.17;
  g.add(base);
  [0.1, 0.2, 0.3].forEach((yy) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 0.335, r * 0.02, 6, 20), brass);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = r * yy;
    g.add(ring);
  });
  const glassMat = glassMaterial(0xf2e8d8, 0.22);
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 20), glassMat);
  sphere.position.y = r * 0.34 + r * 0.92;
  sphere.scale.y = 1.12;
  sphere.userData.noShadow = true;
  g.add(sphere);
  const cy = sphere.position.y;
  // stem + filament helix
  const stem = cyl(0.012, 0.02, r * 0.8, glassMaterial(0xe8f0f2, 0.3), 8);
  stem.position.y = r * 0.34 + r * 0.4;
  stem.userData.noShadow = true;
  g.add(stem);
  const helixPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 40; i++) {
    const u = i / 40;
    helixPts.push(new THREE.Vector3(Math.cos(u * Math.PI * 6) * r * 0.16, cy - r * 0.22 + u * r * 0.44, Math.sin(u * Math.PI * 6) * r * 0.16));
  }
  const filamentMat = std(0x8a8078, 0.5, 0.4, { emissive: 0xffa030, emissiveIntensity: 0 });
  const filament = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(helixPts), 60, r * 0.022, 6), filamentMat);
  filament.userData.noShadow = true;
  g.add(filament);
  const halo = makeHalo(0xffc06a, r * 3.2, 0);
  halo.position.y = cy;
  g.add(halo);
  const light = new THREE.PointLight(0xffb45e, 0, 9, 2);
  light.position.y = cy;
  g.add(light);
  return { group: g, glassMat, filamentMat, halo, light };
};

// ---------------- fiber strands + sea cable ----------------
export type FiberStrandRig = { group: THREE.Group; curve: THREE.CatmullRomCurve3; pulses: PulseTrain };

/** A hair-thin glass fiber along a curve, with light pulses racing
 * through it. The strand tube is translucent; the pulses are the
 * visible data. */
export const makeFiberStrand = (
  points: THREE.Vector3[],
  opts: { r?: number; pulseCol?: number; pulseCount?: number; pulseSize?: number; speed?: number; tint?: number } = {},
): FiberStrandRig => {
  const curve = new THREE.CatmullRomCurve3(points);
  const g = new THREE.Group();
  const tube = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 48, opts.r ?? 0.016, 6),
    glassMaterial(opts.tint ?? 0xbfe8f2, 0.45),
  );
  tube.userData.noShadow = true;
  g.add(tube);
  const pulses = new PulseTrain(curve, opts.pulseCount ?? 5, opts.pulseCol ?? 0x6ae8ff, opts.pulseSize ?? 0.3, opts.speed ?? 0.25);
  pulses.addTo(g);
  return { group: g, curve, pulses };
};

export type SeaCableRig = { group: THREE.Group; update: (t: number) => void };

/** The transatlantic cable: a thick armoured tube along a curve,
 * its cut of light carried by bright pulse trains running just
 * under the surface, with glowing ring bands. */
export const makeSeaCable = (
  points: THREE.Vector3[],
  opts: { r?: number; pulseCol?: number } = {},
): SeaCableRig => {
  const curve = new THREE.CatmullRomCurve3(points);
  const g = new THREE.Group();
  const r = opts.r ?? 0.32;
  const armour = new THREE.Mesh(new THREE.TubeGeometry(curve, 64, r, 14),
    std(0x27313a, 0.6, 0.5));
  armour.castShadow = true;
  armour.receiveShadow = true;
  g.add(armour);
  const bandMat = std(0x59d7ff, 0.4, 0.2, { emissive: 0x2a9ac9, emissiveIntensity: 0.8 });
  for (let i = 1; i < 8; i++) {
    const u = i / 8;
    const p = curve.getPointAt(u);
    const tan = curve.getTangentAt(u);
    const band = new THREE.Mesh(new THREE.TorusGeometry(r * 1.02, 0.02, 6, 22), bandMat);
    band.position.copy(p);
    band.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tan);
    band.userData.noShadow = true;
    g.add(band);
  }
  const col = opts.pulseCol ?? 0x6ae8ff;
  const trains: PulseTrain[] = [];
  [0, 2.1, 4.2].forEach((ph) => {
    const off = new THREE.Vector3(Math.cos(ph) * r * 0.55, Math.sin(ph) * r * 0.55, 0);
    const innerPts = points.map((p) => p.clone().add(off));
    const inner = new THREE.CatmullRomCurve3(innerPts);
    const tr = new PulseTrain(inner, 7, col, 0.5, 0.3);
    tr.addTo(g);
    trains.push(tr);
  });
  const update = (t: number) => trains.forEach((tr) => tr.update(t));
  return { group: g, update };
};

// ---------------- the phone ----------------
export type PhoneRig = { group: THREE.Group; screenMat: THREE.MeshStandardMaterial };

/** A modern slab phone: dark body, glass screen facing +Z. Drive
 * screenMat emissive to light the screen (or leave it black).
 * Origin at the phone's centre, standing upright. */
export const makePhone = (opts: { w?: number; h?: number } = {}): PhoneRig => {
  const w = opts.w ?? 0.44, h = opts.h ?? 0.9;
  const g = new THREE.Group();
  const body = box(w, h, 0.045, std(0x14161c, 0.35, 0.7), 0, 0, 0);
  g.add(body);
  const screenMat = std(0x05070a, 0.12, 0.3, { emissive: 0x000000, emissiveIntensity: 1 });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.92, h * 0.94), screenMat);
  screen.position.z = 0.024;
  screen.userData.noShadow = true;
  g.add(screen);
  const camDot = new THREE.Mesh(new THREE.CircleGeometry(0.012, 8), std(0x2a2e38, 0.3, 0.6));
  camDot.position.set(0, h * 0.44, 0.0245);
  camDot.userData.noShadow = true;
  g.add(camDot);
  return { group: g, screenMat };
};
