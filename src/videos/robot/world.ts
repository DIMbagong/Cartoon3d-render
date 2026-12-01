// World for the robot What If: twelve per-shot sets toggled by
// visibility from update(f), built to COLOUR STANDARD v2 — every set
// carries its own palette (saturated painted metals, brass/copper,
// coloured plastics, emissive accents in several hues) and its own
// tinted grid floor; the shared rig in Robot.tsx re-grades the lights
// per shot to match. Effects reuse the dcac toolkit ideas: energy
// pulses along curves, seeded jitter arcs, additive halos, smoke.
// All animation is a pure function of the frame number (seeded rng
// only, never Math.random).
import * as THREE from "three";
import { clamp01, shotAt, shotProgress, smooth } from "./story";

const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

/** Deterministic PRNG so the build is identical on every renderer. */
const prng = (seed: number) => {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
};

const std = (color: number, roughness: number, metalness = 0, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

// shared materials
const STEEL = std(0xb9bdc4, 0.34, 0.9);
const DARK_STEEL = std(0x3a4149, 0.45, 0.7);
const BRASS = std(0xc9a227, 0.3, 0.85);
const COPPER = std(0xb5762e, 0.35, 0.9);
const FANUC_ORANGE = std(0xff8f1f, 0.42, 0.35);
const FANUC_YELLOW = std(0xffb300, 0.42, 0.35);
const JOINT_DARK = std(0x2e3138, 0.5, 0.6);

// ---------------- textures ----------------
let _glowTex: THREE.CanvasTexture | null = null;
const glowTexture = (): THREE.CanvasTexture => {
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

let _smokeTex: THREE.CanvasTexture | null = null;
const smokeTexture = (): THREE.CanvasTexture => {
  if (_smokeTex) return _smokeTex;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(64, 64, 6, 64, 64, 62);
  grad.addColorStop(0, "rgba(255,255,255,0.55)");
  grad.addColorStop(0.6, "rgba(255,255,255,0.28)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  _smokeTex = new THREE.CanvasTexture(c);
  return _smokeTex;
};

// ---------------- effects toolkit ----------------

/** Additive radial-gradient halo sprite (lamps, cores, weld flashes). */
const makeHalo = (color: number, size: number, opacity = 0.8): THREE.Sprite => {
  const m = new THREE.SpriteMaterial({ map: glowTexture(), color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false });
  const s = new THREE.Sprite(m);
  s.scale.setScalar(size);
  return s;
};

/** A curve sagging between two points (quadratic dip — catenary approx). */
const sagCurve = (a: THREE.Vector3, b: THREE.Vector3, sag: number): THREE.CatmullRomCurve3 => {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    const p = a.clone().lerp(b, t);
    p.y -= sag * (1 - Math.pow(2 * t - 1, 2));
    pts.push(p);
  }
  return new THREE.CatmullRomCurve3(pts);
};

/** A dark tube mesh following a curve (a cable you can see). */
const wireMesh = (curve: THREE.Curve<THREE.Vector3>, r = 0.016, mat: THREE.Material = std(0x1c1a18, 0.6, 0.3)): THREE.Mesh => {
  const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, r, 6), mat);
  m.userData.noShadow = true;
  return m;
};

/** Glowing energy pulses travelling along a curve (getPointAt). */
class PulseTrain {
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
      const u = ((s.userData.phase as number) + t * this.speed) % 1;
      s.position.copy(this.curve.getPointAt(u));
      (s.material as THREE.SpriteMaterial).opacity = this.baseOpacity * opacityScale;
    }
  }
}

/** A crackling arc / weld spark: a line through 5 jittered midpoints,
 * regenerated every 3rd frame from a rng seeded by the frame index. */
class Arc {
  private line: THREE.Line;
  private posAttr: THREE.BufferAttribute;
  constructor(
    private a: THREE.Vector3,
    private b: THREE.Vector3,
    color: number,
    private seed: number,
    private jitter = 0.09,
  ) {
    const geo = new THREE.BufferGeometry();
    this.posAttr = new THREE.BufferAttribute(new Float32Array(7 * 3), 3);
    geo.setAttribute("position", this.posAttr);
    this.line = new THREE.Line(geo, new THREE.LineBasicMaterial({
      color, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    this.line.frustumCulled = false;
    this.update(0, true);
  }
  addTo(g: THREE.Group) { g.add(this.line); }
  update(f: number, active: boolean) {
    this.line.visible = active;
    if (!active) return;
    const sf = f - (f % 3);
    const rnd = prng(this.seed * 100003 + sf * 131);
    const arr = this.posAttr.array as Float32Array;
    for (let i = 0; i < 7; i++) {
      const t = i / 6;
      const p = this.a.clone().lerp(this.b, t);
      if (i > 0 && i < 6) {
        const j = this.jitter * Math.sin(Math.PI * t);
        p.x += (rnd() - 0.5) * 2 * j;
        p.y += (rnd() - 0.5) * 2 * j;
        p.z += (rnd() - 0.5) * 2 * j;
      }
      arr[i * 3] = p.x; arr[i * 3 + 1] = p.y; arr[i * 3 + 2] = p.z;
    }
    this.posAttr.needsUpdate = true;
    (this.line.material as THREE.LineBasicMaterial).opacity = 0.5 + rnd() * 0.5;
  }
}

/** Soft smoke: sprites rising, expanding and fading, looping. */
class Smoke {
  private parts: THREE.Sprite[] = [];
  constructor(origin: THREE.Vector3, n = 4, scale = 1, tint = 0x9a8f85, private maxOpacity = 0.3) {
    const rnd = prng(7000 + Math.floor(origin.x * 100) + Math.floor(origin.z * 37));
    for (let i = 0; i < n; i++) {
      const m = new THREE.SpriteMaterial({ map: smokeTexture(), color: tint, transparent: true, opacity: 0, depthWrite: false });
      const s = new THREE.Sprite(m);
      s.position.copy(origin);
      s.userData = { phase: i / n + rnd() * 0.08, drift: (rnd() - 0.5) * 0.7 * scale, speed: 0.05 + rnd() * 0.035, scale, base: origin.clone() };
      this.parts.push(s);
    }
  }
  addTo(g: THREE.Group) { this.parts.forEach((s) => g.add(s)); }
  update(t: number) {
    for (const s of this.parts) {
      const u = s.userData as { phase: number; drift: number; speed: number; scale: number; base: THREE.Vector3 };
      const cyc = (u.phase + t * u.speed) % 1;
      s.position.set(u.base.x + u.drift * cyc, u.base.y + cyc * 1.6 * u.scale, u.base.z + u.drift * cyc * 0.3);
      const sc = (0.5 + cyc * 1.5) * u.scale;
      s.scale.set(sc, sc, 1);
      (s.material as THREE.SpriteMaterial).opacity = this.maxOpacity * Math.sin(cyc * Math.PI);
    }
  }
}

// ---------------- ground (tinted per shot — Colour Standard v2) ----------------
const _groundTex = new Map<string, THREE.CanvasTexture>();
const groundTexture = (base: string, grid: string): THREE.CanvasTexture => {
  const key = base + "|" + grid;
  const hit = _groundTex.get(key);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d")!;
  g.fillStyle = base;
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i <= 512; i += 32) {
    const heavy = i % 160 === 0;
    g.strokeStyle = grid;
    g.globalAlpha = heavy ? 0.34 : 0.13;
    g.lineWidth = heavy ? 2 : 1;
    g.beginPath(); g.moveTo(i + 0.5, 0); g.lineTo(i + 0.5, 512); g.stroke();
    g.beginPath(); g.moveTo(0, i + 0.5); g.lineTo(512, i + 0.5); g.stroke();
  }
  g.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(11, 11);
  tex.anisotropy = 8;
  _groundTex.set(key, tex);
  return tex;
};

/** One set's floor: a big disc in the set's own palette. */
const makeGround = (base: string, grid: string): THREE.Mesh => {
  const m = new THREE.Mesh(
    new THREE.CircleGeometry(46, 48),
    new THREE.MeshStandardMaterial({ map: groundTexture(base, grid), roughness: 0.95, metalness: 0 })
  );
  m.rotation.x = -Math.PI / 2;
  m.receiveShadow = true;
  return m;
};

// ---------------- shared builders ----------------
const box = (w: number, h: number, d: number, mat: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  return m;
};
const cyl = (rt: number, rb: number, h: number, mat: THREE.Material, seg = 24): THREE.Mesh =>
  new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);

/** An articulated industrial robot arm (FANUC-style). Pitches bend the
 * arm toward local +Z; the slew group yaws the whole arm. Returns the
 * pivots so each set can pose it per frame. Total reach ≈ 2.3 units. */
export type ArmRig = {
  group: THREE.Group;
  slew: THREE.Group;
  shoulder: THREE.Group;
  elbow: THREE.Group;
  wrist: THREE.Group;
};
const buildArm = (main: THREE.Material = FANUC_ORANGE, joint: THREE.Material = JOINT_DARK): ArmRig => {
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
  return { group, slew, shoulder, elbow, wrist };
};

const poseArm = (a: ArmRig, slew: number, shoulder: number, elbow: number, wrist: number) => {
  a.slew.rotation.y = slew;
  a.shoulder.rotation.x = shoulder;
  a.elbow.rotation.x = elbow;
  a.wrist.rotation.x = wrist;
};

/** A friendly humanoid robot, ~1.8 units tall before scaling. Eyes are
 * emissive materials the set drives (intensity / colour over time). */
export type HumanoidRig = {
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
const buildHumanoid = (opts: {
  body: number;
  accent: number;
  eye: number;
  bulk?: number;
  dark?: number;
}): HumanoidRig => {
  const bulk = opts.bulk ?? 1;
  const bodyMat = std(opts.body, 0.38, 0.45);
  const darkMat = std(opts.dark ?? 0x2c3138, 0.5, 0.5);
  const accentMat = std(opts.accent, 0.35, 0.3);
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
  const chestMat = std(opts.accent, 0.4, 0.2, { emissive: opts.accent, emissiveIntensity: 0.7 });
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
  const eyeMatL = std(0x111111, 0.4, 0, { emissive: opts.eye, emissiveIntensity: 0.4 });
  const eyeMatR = std(0x111111, 0.4, 0, { emissive: opts.eye, emissiveIntensity: 0.4 });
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
  return { group, head, armL: aL.pivot, armR: aR.pivot, foreL: aL.fore, foreR: aR.fore, eyeMatL, eyeMatR, chestMat };
};

/** A conveyor belt along local X: dark belt, steel rails, rollers. */
const buildConveyor = (len: number, beltY = 0.55) => {
  const g = new THREE.Group();
  g.add(box(len, 0.14, 1.05, DARK_STEEL, 0, beltY - 0.07, 0));
  const belt = box(len, 0.04, 0.9, std(0x23272c, 0.85, 0.1), 0, beltY + 0.02, 0);
  g.add(belt);
  [-0.55, 0.55].forEach((rz) => {
    g.add(box(len, 0.09, 0.06, STEEL, 0, beltY + 0.06, rz));
    for (let x = -len / 2 + 0.5; x < len / 2; x += 1.6) {
      g.add(box(0.12, beltY - 0.1, 0.12, DARK_STEEL, x, (beltY - 0.1) / 2, rz * 0.85));
    }
  });
  const rollers: THREE.Mesh[] = [];
  for (let x = -len / 2 + 0.4; x < len / 2; x += 0.8) {
    const r = cyl(0.045, 0.045, 0.92, STEEL, 10);
    r.rotation.x = Math.PI / 2;
    r.position.set(x, beltY - 0.015, 0);
    r.userData.noShadow = true;
    rollers.push(r);
    g.add(r);
  }
  return { group: g, rollers, beltTop: beltY + 0.04 };
};

/** A tiny robot built from 1-5 coloured plastic cubes (Cambridge
 * children): a stack with two dark eyes on the front cube. */
const buildCubeBot = (color: number, cubes: number) => {
  const g = new THREE.Group();
  const mat = std(color, 0.5, 0.05);
  const dark = std(0x22242a, 0.5, 0.1);
  let y = 0;
  for (let i = 0; i < cubes; i++) {
    const s = 0.34 - i * 0.035;
    g.add(box(s, s * 0.82, s, mat, 0, y + s * 0.41, 0));
    y += s * 0.82;
  }
  const eyeY = y - 0.1;
  [-0.06, 0.06].forEach((ex) => {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), dark);
    e.position.set(ex, eyeY, 0.14);
    e.userData.noShadow = true;
    g.add(e);
  });
  // little caster feet
  [-0.1, 0.1].forEach((fx) => {
    const w = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), dark);
    w.position.set(fx, 0.03, 0);
    g.add(w);
  });
  return { group: g, topY: y };
};

// ---------------- S1: hook — two arms build a small robot ----------------
const buildHookStage = () => {
  const g = new THREE.Group();
  g.add(makeGround("#4a423a", "#ffb37a"));
  const conv = buildConveyor(5.2);
  g.add(conv.group);
  // the small robot being assembled, standing on the belt
  const kid = buildHumanoid({ body: 0xf2f0ea, accent: 0xff7a1a, eye: 0x38e1ff });
  kid.group.scale.setScalar(0.55);
  kid.group.position.set(0, conv.beltTop, 0);
  kid.eyeMatL.emissiveIntensity = 0.12;
  kid.eyeMatR.emissiveIntensity = 0.12;
  g.add(kid.group);
  const eyeHalo = makeHalo(0x38e1ff, 0.55, 0);
  eyeHalo.position.set(0, conv.beltTop + 0.95, 0.25);
  g.add(eyeHalo);
  // two orange arms flanking the belt, facing each other across it
  const armA = buildArm(FANUC_ORANGE);
  armA.group.position.set(-0.75, 0, -1.5);
  const armB = buildArm(FANUC_YELLOW);
  armB.group.position.set(0.85, 0, 1.5);
  armB.group.rotation.y = Math.PI;
  g.add(armA.group, armB.group);
  // back panel with a row of coloured indicator lamps — factory colour
  const panel = box(4.6, 1.7, 0.12, DARK_STEEL, 0, 2.6, -2.6);
  g.add(panel);
  const lampCols = [0xff4444, 0x51e07a, 0xffb300, 0x38e1ff, 0xff7ad9, 0x51e07a, 0xffb300, 0xff4444];
  const lampMats = lampCols.map((c) => std(0x181818, 0.4, 0, { emissive: c, emissiveIntensity: 1.2 }));
  lampMats.forEach((m, i) => {
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 10), m);
    lamp.position.set(-1.75 + i * 0.5, 2.85, -2.52);
    lamp.userData.noShadow = true;
    g.add(lamp);
    const bar = box(0.2, 0.55, 0.03, m, -1.75 + i * 0.5, 2.3, -2.52);
    bar.userData.noShadow = true;
    g.add(bar);
  });
  // hanging warm work lamps
  [-1.8, 0, 1.8].forEach((lx) => {
    const cord = cyl(0.015, 0.015, 1.1, JOINT_DARK, 6);
    cord.position.set(lx, 4.6, 0);
    g.add(cord);
    const shade = cyl(0.06, 0.3, 0.24, FANUC_YELLOW, 14);
    shade.position.set(lx, 4.0, 0);
    g.add(shade);
    const glow = makeHalo(0xffc37a, 1.15, 0.5);
    glow.position.set(lx, 3.85, 0);
    g.add(glow);
  });
  const update = (f: number, shotFrom: number) => {
    const t = f / 30;
    const local = f - shotFrom;
    // assembly dance: the arms bob and reach over the small robot
    poseArm(armA, Math.sin(t * 0.7) * 0.18, 0.78 + Math.sin(t * 1.7) * 0.13, -1.15 + Math.sin(t * 2.3) * 0.16, 0.55);
    poseArm(armB, Math.sin(t * 0.6 + 2) * 0.18, 0.82 + Math.sin(t * 1.5 + 1) * 0.13, -1.2 + Math.sin(t * 2.0 + 0.7) * 0.16, 0.6);
    conv.rollers.forEach((r) => { r.rotation.z = t * 2.2; });
    kid.head.rotation.y = Math.sin(t * 0.5) * 0.08;
    // near the end of the shot the finished robot's eyes light up cyan
    const on = smooth((local - 192) / 26);
    kid.eyeMatL.emissiveIntensity = 0.12 + on * 2.4;
    kid.eyeMatR.emissiveIntensity = 0.12 + on * 2.4;
    kid.chestMat.emissiveIntensity = 0.7 + on * 1.6;
    (eyeHalo.material as THREE.SpriteMaterial).opacity = on * 0.75;
    lampMats.forEach((m, i) => { m.emissiveIntensity = 0.7 + 0.8 * (0.5 + 0.5 * Math.sin(t * 2.4 + i * 1.3)); });
  };
  return { group: g, update };
};

// ---------------- S2: FANUC factory — robots building robots ----------------
const buildFactory = () => {
  const g = new THREE.Group();
  g.add(makeGround("#453b31", "#ff9a5c"));
  const conv = buildConveyor(13);
  g.add(conv.group);
  // robot bodies riding the belt, cycling through the hall
  const bodies: THREE.Group[] = [];
  const bodyCols = [0xf2f0ea, 0xdfe6ea, 0xf2f0ea, 0xe8e2d4, 0xdfe6ea];
  for (let i = 0; i < 5; i++) {
    const b = buildHumanoid({ body: bodyCols[i], accent: 0xff7a1a, eye: 0x222222 });
    b.group.scale.setScalar(0.85);
    b.eyeMatL.emissiveIntensity = 0.05;
    b.eyeMatR.emissiveIntensity = 0.05;
    bodies.push(b.group);
    g.add(b.group);
  }
  // rows of orange arms on both sides + their weld arcs
  const arms: ArmRig[] = [];
  const arcs: { arc: Arc; phase: number }[] = [];
  const flashes: THREE.Sprite[] = [];
  [-4.5, -1.5, 1.5, 4.5].forEach((ax, i) => {
    [-1, 1].forEach((side) => {
      const arm = buildArm(i % 2 ? FANUC_YELLOW : FANUC_ORANGE);
      arm.group.position.set(ax, 0, side * 1.55);
      arm.group.rotation.y = side > 0 ? Math.PI : 0;
      arms.push(arm);
      g.add(arm.group);
      const tip = new THREE.Vector3(ax + (i % 2 ? 0.25 : -0.25), 1.05, side * 0.42);
      const arc = new Arc(tip.clone().add(new THREE.Vector3(0, 0.22, 0)), tip, 0xbfe8ff, 300 + i * 7 + (side > 0 ? 3 : 0), 0.07);
      arc.addTo(g);
      arcs.push({ arc, phase: i * 11 + (side > 0 ? 23 : 0) });
      const flash = makeHalo(0xd8f4ff, 0.65, 0);
      flash.position.copy(tip);
      flashes.push(flash);
      g.add(flash);
    });
  });
  // ceiling beams with warm strip lights + coloured wall panels
  for (let x = -6; x <= 6; x += 3) {
    g.add(box(0.25, 0.3, 7.5, DARK_STEEL, x, 4.6, 0));
    const strip = box(0.14, 0.05, 5.6, std(0x554411, 0.5, 0, { emissive: 0xffc37a, emissiveIntensity: 1.6 }), x, 4.42, 0);
    strip.userData.noShadow = true;
    g.add(strip);
  }
  const wallCols = [0x2e6e6a, 0xb3541e, 0x51606e, 0x7a4a8c, 0x2e6e6a, 0xb3541e];
  wallCols.forEach((c, i) => {
    g.add(box(1.9, 2.6, 0.1, std(c, 0.8, 0.05), -5.4 + i * 2.15, 1.7, -3.9));
  });
  const update = (f: number) => {
    const t = f / 30;
    arms.forEach((arm, i) => {
      const ph = i * 1.7;
      poseArm(arm, Math.sin(t * 0.8 + ph) * 0.22, 0.85 + Math.sin(t * 1.9 + ph) * 0.14, -1.25 + Math.sin(t * 2.6 + ph) * 0.18, 0.6);
    });
    arcs.forEach(({ arc, phase }, i) => {
      const active = (f + phase) % 47 < 10;
      arc.update(f, active);
      (flashes[i].material as THREE.SpriteMaterial).opacity = active ? 0.55 + 0.3 * Math.sin(f * 2.7 + i) : 0;
    });
    bodies.forEach((b, i) => {
      const x = ((i * 2.7 + t * 0.6) % 13.5) - 6.75;
      b.position.set(x, conv.beltTop, 0);
      b.rotation.y = Math.PI / 2;
    });
    conv.rollers.forEach((r) => { r.rotation.z = t * 2.6; });
  };
  return { group: g, update };
};

// ---------------- S3: Cambridge — the mother robot and her children ----------------
const CHILD_COLS = [0xe63946, 0x2f7fe0, 0x37c978, 0xffc61a, 0x9b4dca];
const CHILD_CUBES = [2, 3, 4, 3, 5];
const CHILD_SPEED = [0.45, 0.75, 1.05, 1.45, 2.1];
const buildLab = () => {
  const g = new THREE.Group();
  g.add(makeGround("#dfe7e3", "#2ec4b6"));
  const BENCH_Y = 1.02;
  // bright bench
  g.add(box(5.6, 0.12, 1.7, std(0xf4f7f6, 0.5, 0.05), 0, BENCH_Y - 0.06, 0));
  [-2.5, 2.5].forEach((lx) => g.add(box(0.14, BENCH_Y - 0.12, 1.4, std(0xb9c6c2, 0.5, 0.4), lx, (BENCH_Y - 0.12) / 2, 0)));
  // mother arm in white + teal, mounted on the bench
  const mother = buildArm(std(0xf4f7f6, 0.35, 0.2), std(0x1f8a80, 0.4, 0.4));
  mother.group.scale.setScalar(0.82);
  mother.group.position.set(-2.35, BENCH_Y, -0.3);
  g.add(mother.group);
  // children: five cube-robots in a row on the bench
  const kids: { rig: { group: THREE.Group; topY: number }; x0: number }[] = [];
  CHILD_COLS.forEach((c, i) => {
    const k = buildCubeBot(c, CHILD_CUBES[i]);
    const x0 = -1.15 + i * 0.72;
    k.group.position.set(x0, BENCH_Y, 0.12);
    k.group.scale.setScalar(0.001);
    kids.push({ rig: k, x0 });
    g.add(k.group);
  });
  const fastHalo = makeHalo(0xffd94a, 0.85, 0);
  fastHalo.position.set(kids[4].x0, BENCH_Y + 0.75, 0.12);
  g.add(fastHalo);
  // shelf of colourful storage cubes behind the bench
  g.add(box(5.2, 0.09, 0.5, std(0xc3d2cd, 0.6, 0.2), 0, 2.18, -1.55));
  const shelfCols = [0xe63946, 0xffc61a, 0x37c978, 0x2f7fe0, 0x9b4dca, 0xff7a1a, 0x2ec4b6, 0xe63946];
  shelfCols.forEach((c, i) => {
    g.add(box(0.42, 0.42, 0.42, std(c, 0.55, 0.05), -2.25 + i * 0.64, 2.45, -1.55));
  });
  // teal wall panels + a whiteboard slab (blank, colour only)
  g.add(box(6.4, 2.6, 0.1, std(0xbfe0da, 0.8, 0), 0, 1.9, -2.2));
  g.add(box(2.2, 1.3, 0.06, std(0xffffff, 0.4, 0), 1.6, 2.2, -2.12));
  const update = (f: number, shotFrom: number, shotLen: number) => {
    const local = f - shotFrom;
    const t = f / 30;
    const total = Math.max(1, shotLen);
    // mother works down the row: aim eases from child to child
    const buildIdx = Math.min(4.99, (local / total) * 5.6);
    const aimX = -1.15 + buildIdx * 0.72;
    const dx = aimX - (-2.35);
    mother.slew.rotation.y = Math.atan2(dx, 1.1) * 0.8;
    mother.shoulder.rotation.x = 0.72 + Math.sin(t * 2.2) * 0.1;
    mother.elbow.rotation.x = -1.05 + Math.sin(t * 3.1) * 0.14;
    mother.wrist.rotation.x = 0.5;
    kids.forEach((k, i) => {
      const born = (i * total) / 5.6;
      const pop = smooth((local - born) / 14);
      const scootT = Math.max(0, local - born - 20) / 30;
      const dist = CHILD_SPEED[i] * scootT * 0.34;
      k.rig.group.scale.setScalar(Math.max(0.001, pop));
      k.rig.group.position.set(k.x0 + dist * 0.35, BENCH_Y, 0.12 + Math.min(0.5, dist));
      k.rig.group.rotation.y = -0.15 * Math.min(1, dist);
    });
    // the fastest child earns its halo late in the shot
    const fastest = kids[4].rig.group;
    fastHalo.position.set(fastest.position.x, BENCH_Y + 0.78, fastest.position.z);
    (fastHalo.material as THREE.SpriteMaterial).opacity = smooth((local - total * 0.62) / 30) * 0.85;
  };
  return { group: g, update };
};

// ---------------- S4: the turning point — core handover ----------------
const buildHandover = () => {
  const g = new THREE.Group();
  g.add(makeGround("#3d3238", "#b46bff"));
  const deck = cyl(2.6, 2.9, 0.18, std(0x4c3f47, 0.6, 0.3), 36);
  deck.position.y = 0.09;
  g.add(deck);
  // the big mother arm, still orange, reaching in from the left
  const arm = buildArm(FANUC_ORANGE);
  arm.group.scale.setScalar(1.3);
  arm.group.position.set(-1.5, 0.18, -0.3);
  arm.group.rotation.y = 1.05;
  poseArm(arm, 0, 0.92, -0.55, 0.3);
  g.add(arm.group);
  // the next generation: taller, sleeker, white + violet
  const next = buildHumanoid({ body: 0xeef0f4, accent: 0x8b3dff, eye: 0xff3df0 });
  next.group.scale.setScalar(1.12);
  next.group.position.set(0.95, 0.18, 0.25);
  next.group.rotation.y = -0.5;
  next.eyeMatL.emissive.set(0xff3df0);
  next.eyeMatR.emissive.set(0x38e1ff);
  next.eyeMatL.emissiveIntensity = 0.06;
  next.eyeMatR.emissiveIntensity = 0.06;
  g.add(next.group);
  // the glowing core / blueprint orb that changes hands
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.17, 20, 16),
    std(0xbfefff, 0.2, 0.1, { emissive: 0x59d7ff, emissiveIntensity: 2.2 }));
  orb.userData.noShadow = true;
  const orbHalo = makeHalo(0x7ae0ff, 1.0, 0.8);
  g.add(orb, orbHalo);
  const orbFrom = new THREE.Vector3(-0.42, 1.55, 0.3);
  const orbTo = new THREE.Vector3(0.74, 1.38, 0.47);
  // a violet portal ring behind the new robot + rising smoke of change
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.05, 10, 48),
    std(0x3a2358, 0.4, 0.3, { emissive: 0x8b3dff, emissiveIntensity: 1.1 }));
  ring.position.set(0.95, 1.5, -0.8);
  g.add(ring);
  const smoke = new Smoke(new THREE.Vector3(-1.6, 2.6, -0.6), 4, 0.9, 0xcbb8d8, 0.22);
  smoke.addTo(g);
  const update = (f: number, shotFrom: number) => {
    const local = f - shotFrom;
    const t = f / 30;
    const pass = smooth((local - 78) / 55);
    orb.position.lerpVectors(orbFrom, orbTo, pass);
    orb.position.y += Math.sin(pass * Math.PI) * 0.22;
    orbHalo.position.copy(orb.position);
    (orbHalo.material as THREE.SpriteMaterial).opacity = 0.55 + 0.3 * Math.sin(t * 3.2);
    // the arm lets go and straightens as the orb leaves
    poseArm(arm, 0, 0.92 - pass * 0.25, -0.55 + pass * 0.3, 0.3);
    // once the core arrives, the new eyes wake: magenta + cyan
    const wake = smooth((local - 140) / 30);
    next.eyeMatL.emissiveIntensity = 0.06 + wake * 2.6;
    next.eyeMatR.emissiveIntensity = 0.06 + wake * 2.6;
    next.chestMat.emissiveIntensity = 0.7 + wake * 1.8 + Math.sin(t * 2.4) * 0.15 * wake;
    next.head.rotation.y = Math.sin(t * 0.6) * 0.06 - pass * 0.15;
    smoke.update(t);
  };
  return { group: g, update };
};

// ---------------- S5: explosion — eight generations in a row ----------------
const GEN_COLS = [0x8a8f96, 0xb5762e, 0xff8f1f, 0x37c978, 0x2ec4b6, 0x2f7fe0, 0x8b3dff, 0xff3df0];
const BAR_COLS = [0xe63946, 0xff7a1a, 0xffc61a, 0x7ac74f, 0x2ec4b6, 0x2f7fe0, 0x8b3dff, 0xff3df0];
const buildGenerations = () => {
  const g = new THREE.Group();
  g.add(makeGround("#322a3d", "#8b7ab8"));
  const gens: { rig: HumanoidRig; x: number }[] = [];
  for (let i = 0; i < 8; i++) {
    const rig = buildHumanoid({ body: GEN_COLS[i], accent: i < 3 ? 0x555c66 : GEN_COLS[i], eye: 0x9fe8ff, bulk: 1.08 - i * 0.035 });
    const x = -1.96 + i * 0.56;
    rig.group.position.set(x, 0, 0.35);
    rig.group.scale.setScalar(0.001);
    gens.push({ rig, x });
    g.add(rig.group);
    // rising coloured graph bar behind each generation
    const h = 0.55 + i * 0.42;
    const bar = box(0.4, h, 0.3, std(BAR_COLS[i], 0.45, 0.15, { emissive: BAR_COLS[i], emissiveIntensity: 0.4 }), x, h / 2, -1.15);
    bar.name = `bar${i}`;
    bar.scale.y = 0.001;
    g.add(bar);
    // a floor pad in the same colour
    const pad = box(0.5, 0.03, 0.9, std(BAR_COLS[i], 0.7, 0.05), x, 0.015, 0.35);
    pad.userData.noShadow = true;
    g.add(pad);
  }
  const update = (f: number, shotFrom: number) => {
    const local = f - shotFrom;
    const t = f / 30;
    gens.forEach(({ rig }, i) => {
      const pop = smooth((local - 12 - i * 24) / 13);
      const target = 0.52 + i * 0.075;
      const bounce = 1 + 0.1 * Math.sin(pop * Math.PI) * (1 - pop);
      rig.group.scale.setScalar(Math.max(0.001, target * pop * bounce));
      rig.eyeMatL.emissiveIntensity = 0.3 + pop * 1.4;
      rig.eyeMatR.emissiveIntensity = 0.3 + pop * 1.4;
      rig.head.rotation.y = Math.sin(t * 0.8 + i) * 0.07 * pop;
      const bar = g.getObjectByName(`bar${i}`) as THREE.Mesh;
      if (bar) bar.scale.y = Math.max(0.001, pop);
    });
  };
  return { group: g, update };
};

// ---------------- S6: unreadable — inside the opened head ----------------
const buildNeuralHead = () => {
  const g = new THREE.Group();
  g.add(makeGround("#241a30", "#8b3dff"));
  const CENTRE = new THREE.Vector3(0, 1.35, 0);
  // skull shell with a wedge opening toward the camera (+Z)
  const shellMat = std(0x9aa7b4, 0.3, 0.85, { side: THREE.DoubleSide });
  const shell = new THREE.Mesh(
    new THREE.SphereGeometry(1.02, 36, 24, Math.PI / 2 + 0.55, Math.PI * 2 - 1.1),
    shellMat
  );
  shell.position.copy(CENTRE);
  g.add(shell);
  // the lifted skull cap, hinged open above
  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(1.04, 36, 12, Math.PI / 2 + 0.55, Math.PI * 2 - 1.1, 0, 0.62),
    shellMat
  );
  cap.position.set(-0.5, 2.62, -0.25);
  cap.rotation.z = 0.5;
  g.add(cap);
  // neck stump + shoulders below the head
  const stump = cyl(0.3, 0.42, 0.5, DARK_STEEL, 18);
  stump.position.set(0, 0.18, 0);
  g.add(stump);
  g.add(box(1.5, 0.35, 0.6, DARK_STEEL, 0, 0.48, 0));
  // neural web: seeded nodes + near-neighbour links inside the skull
  const rnd = prng(4242);
  const nodes: THREE.Vector3[] = [];
  for (let i = 0; i < 90; i++) {
    const v = new THREE.Vector3(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1);
    if (v.length() > 1) v.normalize().multiplyScalar(0.4 + rnd() * 0.4);
    else v.multiplyScalar(0.78);
    nodes.push(CENTRE.clone().add(v));
  }
  const nodeMesh = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.032, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xff7af2 }),
    nodes.length
  );
  nodeMesh.userData.noShadow = true;
  nodeMesh.frustumCulled = false;
  const dummy = new THREE.Object3D();
  nodes.forEach((n, i) => { dummy.position.copy(n); dummy.updateMatrix(); nodeMesh.setMatrixAt(i, dummy.matrix); });
  g.add(nodeMesh);
  const linkPts: number[] = [];
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      if (nodes[i].distanceTo(nodes[j]) < 0.46) linkPts.push(nodes[i].x, nodes[i].y, nodes[i].z, nodes[j].x, nodes[j].y, nodes[j].z);
    }
  }
  const linkGeo = new THREE.BufferGeometry();
  linkGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(linkPts), 3));
  const linkMat = new THREE.LineBasicMaterial({ color: 0xb46bff, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false });
  const links = new THREE.LineSegments(linkGeo, linkMat);
  links.frustumCulled = false;
  g.add(links);
  // pulses racing along random node-to-node hops
  const pulses: { s: THREE.Sprite; a: number; b: number; ph: number; sp: number }[] = [];
  for (let i = 0; i < 14; i++) {
    const s = makeHalo(i % 2 ? 0x59d7ff : 0xff3df0, 0.17, 0.9);
    pulses.push({ s, a: Math.floor(rnd() * nodes.length), b: Math.floor(rnd() * nodes.length), ph: rnd(), sp: 0.25 + rnd() * 0.5 });
    g.add(s);
  }
  const brainLight = new THREE.PointLight(0xff3df0, 10, 7);
  brainLight.position.copy(CENTRE);
  g.add(brainLight);
  // side holo panels: left stays a clean schematic, right dissolves
  const panelTex = (noise: boolean) => {
    const c = document.createElement("canvas");
    c.width = 256; c.height = 320;
    const x = c.getContext("2d")!;
    x.fillStyle = noise ? "#1c1030" : "#101c2e";
    x.fillRect(0, 0, 256, 320);
    if (!noise) {
      x.strokeStyle = "#59d7ff"; x.lineWidth = 3;
      x.strokeRect(48, 60, 160, 120);
      x.beginPath(); x.arc(128, 120, 34, 0, Math.PI * 2); x.stroke();
      x.beginPath(); x.moveTo(48, 230); x.lineTo(208, 230); x.stroke();
      x.beginPath(); x.moveTo(48, 262); x.lineTo(168, 262); x.stroke();
      x.fillStyle = "#59d7ff";
      x.fillRect(48, 26, 90, 12);
    } else {
      const r2 = prng(99);
      for (let i = 0; i < 2600; i++) {
        x.fillStyle = `rgba(${140 + r2() * 115},${80 + r2() * 120},255,${0.25 + r2() * 0.6})`;
        x.fillRect(r2() * 256, r2() * 320, 2.4, 2.4);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };
  const mkPanel = (x: number, ry: number, noise: boolean) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(1.15, 1.44),
      new THREE.MeshBasicMaterial({ map: panelTex(noise), transparent: true, opacity: noise ? 0 : 0.92, side: THREE.DoubleSide })
    );
    m.position.set(x, 1.5, -0.4);
    m.rotation.y = ry;
    m.userData.noShadow = true;
    g.add(m);
    return m;
  };
  mkPanel(-2.05, 0.5, false);
  mkPanel(2.05, -0.5, false);
  const noiseR = mkPanel(2.05, -0.5, true);
  const update = (f: number, shotFrom: number, shotLen: number) => {
    const local = f - shotFrom;
    const t = f / 30;
    linkMat.opacity = 0.38 + 0.2 * Math.sin(t * 2.6);
    brainLight.intensity = 9 + 4 * Math.sin(t * 3.4);
    pulses.forEach((p) => {
      const u = (p.ph + t * p.sp) % 1;
      p.s.position.lerpVectors(nodes[p.a], nodes[p.b], u);
      (p.s.material as THREE.SpriteMaterial).opacity = 0.9 * Math.sin(u * Math.PI);
    });
    // the right panel rots from schematic into static across the shot
    (noiseR.material as THREE.MeshBasicMaterial).opacity = smooth(local / Math.max(1, shotLen)) * 0.95;
  };
  return { group: g, update };
};

// ---------------- S7: mirror — consciousness, or acting? ----------------
const buildMirror = () => {
  const g = new THREE.Group();
  g.add(makeGround("#3a2f45", "#9a86b8"));
  g.add(box(7, 3.6, 0.15, std(0x5d496b, 0.85, 0.05), 0, 1.8, 3.45));
  // the mirror: brass frame + a glossy glass plane at z = 1.1
  const frameMat = BRASS;
  g.add(box(1.5, 0.09, 0.1, frameMat, 0, 2.62, 1.1));
  g.add(box(1.5, 0.09, 0.1, frameMat, 0, 0.28, 1.1));
  g.add(box(0.09, 2.43, 0.1, frameMat, -0.72, 1.45, 1.1));
  g.add(box(0.09, 2.43, 0.1, frameMat, 0.72, 1.45, 1.1));
  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(1.36, 2.26),
    new THREE.MeshStandardMaterial({ color: 0xbfe0ee, metalness: 1, roughness: 0.06, transparent: true, opacity: 0.45 })
  );
  glass.position.set(0, 1.45, 1.1);
  glass.userData.noShadow = true;
  g.add(glass);
  // the robot and its mirrored twin (twin stands behind the glass)
  const bot = buildHumanoid({ body: 0xe8ecf2, accent: 0x2ec4b6, eye: 0x59d7ff });
  bot.group.position.set(-0.45, 0, -0.35);
  g.add(bot.group);
  const twin = buildHumanoid({ body: 0xb9c2cc, accent: 0x249e92, eye: 0x59d7ff });
  // mirrored across the glass (z = 1.1), nudged +x so its face is not
  // hidden directly behind the robot's head from the arc camera
  twin.group.position.set(0.12, 0, 2.55);
  twin.group.rotation.y = Math.PI;
  g.add(twin.group);
  // the coloured dot on the forehead, waiting to be recognised
  const dotMat = std(0x331f00, 0.4, 0, { emissive: 0xffb300, emissiveIntensity: 0.25 });
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 10), dotMat);
  dot.position.set(0.1, 0.14, 0.2);
  dot.userData.noShadow = true;
  bot.head.add(dot);
  const dot2 = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 10), dotMat);
  dot2.position.set(-0.1, 0.14, 0.2);
  dot2.userData.noShadow = true;
  twin.head.add(dot2);
  // soft rug + two small side lamps for warmth
  const rug = cyl(1.7, 1.7, 0.03, std(0x6e4a7a, 0.95, 0), 28);
  rug.position.set(0, 0.015, 0.1);
  g.add(rug);
  [-2.2, 2.2].forEach((lx) => {
    const pole = cyl(0.03, 0.05, 1.5, BRASS, 8);
    pole.position.set(lx, 0.75, 0.6);
    g.add(pole);
    const glow = makeHalo(0xffd9a0, 0.8, 0.5);
    glow.position.set(lx, 1.6, 0.6);
    g.add(glow);
  });
  const update = (f: number, shotFrom: number, shotLen: number) => {
    const local = f - shotFrom;
    const t = f / 30;
    // the hand rises slowly, then touches the dot and holds
    const raise = smooth((local - shotLen * 0.14) / (shotLen * 0.34));
    bot.armR.rotation.x = -2.42 * raise;
    bot.foreR.rotation.x = -0.35 * raise;
    twin.armL.rotation.x = -2.42 * raise;
    twin.foreL.rotation.x = -0.35 * raise;
    const touch = smooth((local - shotLen * 0.5) / 24);
    dotMat.emissiveIntensity = 0.25 + touch * 2.6;
    bot.head.rotation.x = 0.06 * raise + Math.sin(t * 0.7) * 0.02;
    twin.head.rotation.x = bot.head.rotation.x;
    bot.eyeMatL.emissiveIntensity = 1.1 + touch * 0.9;
    bot.eyeMatR.emissiveIntensity = 1.1 + touch * 0.9;
    twin.eyeMatL.emissiveIntensity = bot.eyeMatL.emissiveIntensity;
    twin.eyeMatR.emissiveIntensity = bot.eyeMatR.emissiveIntensity;
  };
  return { group: g, update };
};

// ---------------- S8: the 2015 self-awareness test ----------------
const buildTest2015 = () => {
  const g = new THREE.Group();
  g.add(makeGround("#46545a", "#7fe0d4"));
  // round table with the classic test props: two boxes and a marble
  const tableTop = cyl(1.15, 1.15, 0.07, std(0xd8cfc0, 0.5, 0.1), 28);
  tableTop.position.y = 0.74;
  g.add(tableTop);
  const tableLeg = cyl(0.09, 0.13, 0.72, DARK_STEEL, 12);
  tableLeg.position.y = 0.36;
  g.add(tableLeg);
  g.add(box(0.34, 0.22, 0.34, std(0xe63946, 0.55, 0.05), -0.4, 0.89, 0.15));
  g.add(box(0.3, 0.18, 0.3, std(0x2f7fe0, 0.55, 0.05), 0.42, 0.87, -0.2));
  const marble = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), std(0xffc61a, 0.3, 0.2));
  marble.position.set(0.05, 0.85, 0.42);
  g.add(marble);
  // three small robots around the table
  const mkSmall = (body: number, accent: number) => {
    const r = buildHumanoid({ body, accent, eye: 0xbfe8ff, bulk: 1.3 });
    r.group.scale.setScalar(0.58);
    return r;
  };
  // clustered on the camera side of the table — portrait framing
  // cannot hold robots spread ±1.5 around it
  const speaker = mkSmall(0xf2f0ea, 0xff7a1a);
  speaker.group.position.set(-0.58, 0, 1.12);
  speaker.group.rotation.y = 0.55;
  const quiet1 = mkSmall(0xcfd8dc, 0x2ec4b6);
  quiet1.group.position.set(0.62, 0, 1.25);
  quiet1.group.rotation.y = -0.55;
  const quiet2 = mkSmall(0xd8cfc0, 0x8b3dff);
  quiet2.group.position.set(0.12, 0, -1.3);
  quiet2.group.rotation.y = 0;
  [speaker, quiet1, quiet2].forEach((r) => g.add(r.group));
  const halo = makeHalo(0xffe9a0, 0.8, 0);
  halo.position.set(-0.58, 1.3, 1.12);
  g.add(halo);
  const update = (f: number, shotFrom: number, shotLen: number) => {
    const local = f - shotFrom;
    const t = f / 30;
    // two sit dim and still; the third wakes, raises its arm, speaks
    quiet1.eyeMatL.emissiveIntensity = 0.22;
    quiet1.eyeMatR.emissiveIntensity = 0.22;
    quiet2.eyeMatL.emissiveIntensity = 0.22;
    quiet2.eyeMatR.emissiveIntensity = 0.22;
    const wake = smooth((local - shotLen * 0.3) / 26);
    speaker.eyeMatL.emissiveIntensity = 0.25 + wake * 2.5;
    speaker.eyeMatR.emissiveIntensity = 0.25 + wake * 2.5;
    speaker.armR.rotation.x = -1.15 * wake;
    speaker.foreR.rotation.x = -0.5 * wake;
    speaker.head.rotation.z = 0.1 * wake;
    speaker.head.rotation.y = Math.sin(t * 0.8) * 0.05;
    (halo.material as THREE.SpriteMaterial).opacity = wake * 0.55;
    marble.rotation.y = t * 0.4;
  };
  return { group: g, update };
};

// ---------------- S9: future world — dawn factory-city ----------------
const buildFutureCity = () => {
  const g = new THREE.Group();
  g.add(makeGround("#4a3630", "#ffb37a"));
  // colourful dawn buildings with warm windows
  const rnd = prng(777);
  const bCols = [0xc97b5a, 0x8fa8a0, 0xb59a6a, 0x7a86b8, 0xc98aa6, 0x9ab87a, 0xb87a5a, 0x86a8b8];
  const winMat = std(0x2a1c10, 0.5, 0, { emissive: 0xffc37a, emissiveIntensity: 1.5 });
  for (let i = 0; i < 9; i++) {
    const bx = -8.5 + i * 2.1 + (rnd() - 0.5) * 0.6;
    const bh = 2.2 + rnd() * 3.4;
    const bz = -6.5 - rnd() * 3;
    g.add(box(1.6, bh, 1.4, std(bCols[i % bCols.length], 0.8, 0.05), bx, bh / 2, bz));
    for (let wy = 0.5; wy < bh - 0.3; wy += 0.55) {
      for (let wx = -0.5; wx <= 0.5; wx += 0.5) {
        if (rnd() < 0.42) continue;
        const w = box(0.2, 0.26, 0.03, winMat, bx + wx, wy, bz + 0.72);
        w.userData.noShadow = true;
        g.add(w);
      }
    }
  }
  // the rising sun on the horizon
  const sun = makeHalo(0xffb066, 7.5, 0.85);
  sun.position.set(-5.5, 3.6, -13);
  g.add(sun);
  const sunCore = makeHalo(0xffe9c4, 2.6, 1);
  sunCore.position.copy(sun.position);
  g.add(sunCore);
  // factory floor in front: arms still building
  const arms: ArmRig[] = [];
  [-3.4, 0, 3.4].forEach((ax, i) => {
    const arm = buildArm(i === 1 ? FANUC_YELLOW : FANUC_ORANGE);
    arm.group.position.set(ax, 0, -1.6);
    arms.push(arm);
    g.add(arm.group);
    g.add(box(1.7, 0.5, 1.1, DARK_STEEL, ax, 0.25, -0.6));
  });
  // drones ferrying parts between the buildings
  const drones: { grp: THREE.Group; cx: number; cz: number; r: number; h: number; ph: number; sp: number }[] = [];
  const droneCols = [0xe63946, 0x2ec4b6, 0xffc61a, 0x9b4dca];
  for (let i = 0; i < 4; i++) {
    const grp = new THREE.Group();
    grp.add(box(0.34, 0.14, 0.34, std(droneCols[i], 0.45, 0.3), 0, 0, 0));
    [[-0.24, -0.24], [0.24, -0.24], [-0.24, 0.24], [0.24, 0.24]].forEach(([rx, rz]) => {
      const rotor = cyl(0.13, 0.13, 0.02, DARK_STEEL, 12);
      rotor.position.set(rx, 0.1, rz);
      rotor.userData.noShadow = true;
      grp.add(rotor);
    });
    const part = box(0.2, 0.18, 0.2, std(0xd8b25a, 0.5, 0.4), 0, -0.24, 0);
    grp.add(part);
    const beacon = makeHalo(droneCols[i], 0.4, 0.7);
    beacon.position.y = 0.16;
    grp.add(beacon);
    drones.push({ grp, cx: -3 + i * 2, cz: -3.4 - (i % 2), r: 1.5 + (i % 3) * 0.5, h: 2.5 + (i % 3) * 0.45, ph: i * 1.7, sp: 0.25 + (i % 3) * 0.07 });
    g.add(grp);
  }
  // energy pulses flowing along two sky cables
  const cable1 = sagCurve(new THREE.Vector3(-6, 4.4, -5), new THREE.Vector3(5.5, 4.8, -4.2), 0.7);
  g.add(wireMesh(cable1, 0.02));
  const train1 = new PulseTrain(cable1, 4, 0xffc37a, 0.4, 0.12);
  train1.addTo(g);
  const cable2 = sagCurve(new THREE.Vector3(-4, 3.4, -2), new THREE.Vector3(4.5, 3.8, -2.6), 0.5);
  g.add(wireMesh(cable2, 0.018));
  const train2 = new PulseTrain(cable2, 3, 0x7ae0ff, 0.36, 0.16);
  train2.addTo(g);
  const update = (f: number) => {
    const t = f / 30;
    arms.forEach((arm, i) => {
      const ph = i * 2.1;
      poseArm(arm, Math.sin(t * 0.7 + ph) * 0.3, 0.8 + Math.sin(t * 1.6 + ph) * 0.13, -1.15 + Math.sin(t * 2.2 + ph) * 0.17, 0.55);
    });
    drones.forEach((d) => {
      const a = d.ph + t * d.sp;
      d.grp.position.set(d.cx + Math.cos(a) * d.r, d.h + Math.sin(t * 1.3 + d.ph) * 0.18, d.cz + Math.sin(a) * d.r * 0.6);
      d.grp.rotation.y = -a;
    });
    train1.update(t);
    train2.update(t);
  };
  return { group: g, update };
};

// ---------------- S10: the switch ----------------
const buildSwitch = () => {
  const g = new THREE.Group();
  g.add(makeGround("#38262a", "#ff6b5e"));
  // pedestal + giant red switch
  const ped = cyl(1.05, 1.3, 0.5, std(0x4c3438, 0.6, 0.3), 24);
  ped.position.y = 0.25;
  g.add(ped);
  g.add(box(1.0, 0.42, 1.0, std(0x5a1f1f, 0.45, 0.4), 0, 0.71, 0));
  const lever = new THREE.Group();
  lever.position.set(0, 0.92, 0);
  lever.rotation.x = 0.52; // thrown ON, toward the city
  const handle = box(0.17, 1.15, 0.17, DARK_STEEL, 0, 0.55, 0);
  lever.add(handle);
  const knobMat = std(0x5a0f0f, 0.35, 0.2, { emissive: 0xff2d20, emissiveIntensity: 1.6 });
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), knobMat);
  knob.position.y = 1.16;
  lever.add(knob);
  g.add(lever);
  const switchLight = new THREE.PointLight(0xff4030, 16, 9);
  switchLight.position.set(0, 1.6, 0.4);
  g.add(switchLight);
  // thick cables converge from every direction into the pedestal
  const cableMat = std(0x241a1c, 0.65, 0.3);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.35;
    const from = new THREE.Vector3(Math.cos(a) * 4.4, 0.06, Math.sin(a) * 4.4);
    const to = new THREE.Vector3(Math.cos(a) * 0.75, 0.42, Math.sin(a) * 0.75);
    g.add(wireMesh(sagCurve(from, to, -0.02), 0.05, cableMat));
  }
  // red pulse rings breathing out of the switch
  const rings: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1, 0.022, 8, 48),
      new THREE.MeshBasicMaterial({ color: 0xff5040, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.35;
    ring.userData.noShadow = true;
    g.add(ring);
    rings.push(ring);
  }
  // a robot arm hovers near the knob — and does not touch it
  const arm = buildArm(std(0xc75b21, 0.45, 0.4));
  arm.group.scale.setScalar(1.25);
  arm.group.position.set(1.8, 0, 0.6);
  arm.group.rotation.y = -1.2;
  g.add(arm.group);
  const update = (f: number) => {
    const t = f / 30;
    rings.forEach((ring, i) => {
      const u = (t * 0.45 + i / 3) % 1;
      const s = 0.6 + u * 3.1;
      ring.scale.set(s, s, 1);
      (ring.material as THREE.MeshBasicMaterial).opacity = 0.65 * (1 - u);
    });
    knobMat.emissiveIntensity = 1.3 + 0.7 * Math.sin(t * 2.8);
    switchLight.intensity = 13 + 6 * Math.sin(t * 2.8);
    // the hover trembles, forever undecided
    poseArm(arm, Math.sin(t * 0.9) * 0.03, 1.02 + Math.sin(t * 7.3) * 0.012, -0.62 + Math.sin(t * 6.1) * 0.014, 0.35);
  };
  return { group: g, update };
};

// ---------------- S11: the question ----------------
const ROW_COLS = [0x7a93a8, 0x9ab87a, 0xd8cfc0, 0xc97b5a, 0x8a8f96];
const buildQuestion = () => {
  const g = new THREE.Group();
  g.add(makeGround("#333c46", "#8aa2b8"));
  // soft coloured backdrop panels
  const panelCols = [0x51606e, 0x6a7a68, 0x77685a, 0x5e5a78];
  panelCols.forEach((c, i) => {
    g.add(box(2.6, 3.4, 0.1, std(c, 0.9, 0), -3.9 + i * 2.6, 1.7, -2.6));
  });
  const bots: HumanoidRig[] = [];
  ROW_COLS.forEach((c, i) => {
    const r = buildHumanoid({ body: c, accent: 0xd8b25a, eye: 0xffe9b0 });
    r.group.position.set(-1.7 + i * 0.85, 0, 0);
    r.eyeMatL.emissiveIntensity = 0.9;
    r.eyeMatR.emissiveIntensity = 0.9;
    bots.push(r);
    g.add(r.group);
  });
  const update = (f: number, shotFrom: number, shotLen: number) => {
    const local = f - shotFrom;
    const t = f / 30;
    const step = smooth((local - shotLen * 0.22) / (shotLen * 0.2));
    const tilt = smooth((local - shotLen * 0.45) / (shotLen * 0.18));
    bots.forEach((r, i) => {
      if (i === 2) {
        r.group.position.z = step * 0.6;
        r.head.rotation.z = 0.17 * tilt;
        r.head.rotation.x = 0.1 * tilt;
        r.eyeMatL.emissiveIntensity = 0.9 + tilt * 0.8;
        r.eyeMatR.emissiveIntensity = 0.9 + tilt * 0.8;
      } else {
        r.group.position.y = Math.sin(t * 1.1 + i * 1.4) * 0.012;
        r.head.rotation.y = Math.sin(t * 0.5 + i * 2.0) * 0.05;
      }
    });
  };
  return { group: g, update };
};

// ---------------- S12: closing — a knock at the door ----------------
const buildDoorstep = () => {
  const g = new THREE.Group();
  g.add(makeGround("#4c3830", "#ffb37a"));
  // house front: cream wall, wooden door, warm porch
  g.add(box(5.6, 3.5, 0.3, std(0xd8bfa5, 0.85, 0), 0, 1.75, -0.85));
  g.add(box(1.06, 2.2, 0.08, std(0xffffff, 0.6, 0), 0, 1.1, -0.68));
  const door = box(0.92, 2.06, 0.09, std(0x7a4a26, 0.6, 0.1), 0, 1.03, -0.66);
  g.add(door);
  const knobB = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 10), BRASS);
  knobB.position.set(0.34, 1.03, -0.58);
  g.add(knobB);
  // a window with warm light + a second window, curtains of colour
  const winMat = std(0x2a1c10, 0.5, 0, { emissive: 0xffc37a, emissiveIntensity: 1.7 });
  [[-1.7, 0xd86a5a], [1.7, 0x5a8cd8]].forEach(([wx, cc]) => {
    g.add(box(0.95, 1.1, 0.06, std(0xffffff, 0.6, 0), wx as number, 1.8, -0.68));
    const w = box(0.8, 0.95, 0.03, winMat, wx as number, 1.8, -0.66);
    w.userData.noShadow = true;
    g.add(w);
    g.add(box(0.3, 0.95, 0.02, std(cc as number, 0.8, 0), (wx as number) - 0.22, 1.8, -0.64));
  });
  // porch roof + posts
  g.add(box(2.6, 0.1, 1.5, std(0x8a5a3a, 0.7, 0.1), 0, 2.62, -0.1));
  [-1.15, 1.15].forEach((px) => g.add(box(0.11, 2.62, 0.11, std(0x7a4a26, 0.6, 0.1), px, 1.31, 0.55)));
  // the porch lamp: warm halo + real point light
  const lampBall = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10),
    std(0x442a08, 0.4, 0, { emissive: 0xffb066, emissiveIntensity: 1.6 }));
  lampBall.position.set(-0.75, 2.2, -0.6);
  lampBall.userData.noShadow = true;
  g.add(lampBall);
  const lampGlow = makeHalo(0xffb066, 0.8, 0.32);
  lampGlow.position.copy(lampBall.position);
  g.add(lampGlow);
  const porchLight = new THREE.PointLight(0xffa860, 12, 6.5);
  porchLight.position.set(-0.75, 2.2, -0.2);
  g.add(porchLight);
  // doormat, path stones, potted plants in coloured pots
  g.add(box(1.1, 0.03, 0.55, std(0xb3541e, 0.9, 0), 0, 0.015, 0.05));
  [-0.3, 0.35].forEach((pz, i) => {
    const stone = cyl(0.3, 0.34, 0.04, std(0x9a8a7a, 0.9, 0), 10);
    stone.position.set(i % 2 ? 0.14 : -0.14, 0.02, 0.75 + pz);
    g.add(stone);
  });
  [[-1.5, 0xe63946], [1.5, 0x2f7fe0]].forEach(([px, pc]) => {
    const pot = cyl(0.16, 0.12, 0.3, std(pc as number, 0.6, 0.05), 12);
    pot.position.set(px as number, 0.15, 0.1);
    g.add(pot);
    const bush = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), std(0x3f7a3a, 0.9, 0));
    bush.position.set(px as number, 0.48, 0.1);
    g.add(bush);
  });
  // the friendly visitor, about to knock
  const bot = buildHumanoid({ body: 0xf2f0ea, accent: 0x2ec4b6, eye: 0x59d7ff });
  bot.group.scale.setScalar(0.94);
  bot.group.position.set(0, 0, 0.95);
  bot.group.rotation.y = Math.PI;
  bot.eyeMatL.emissiveIntensity = 1.5;
  bot.eyeMatR.emissiveIntensity = 1.5;
  g.add(bot.group);
  const update = (f: number, shotFrom: number, shotLen: number) => {
    const local = f - shotFrom;
    const t = f / 30;
    // raises its hand, then knocks twice near the end
    const raise = smooth((local - shotLen * 0.4) / (shotLen * 0.2));
    let knock = 0;
    const k1 = (local - shotLen * 0.68) / 9;
    const k2 = (local - shotLen * 0.82) / 9;
    if (k1 > 0 && k1 < 1) knock = Math.sin(k1 * Math.PI) * 0.22;
    if (k2 > 0 && k2 < 1) knock = Math.sin(k2 * Math.PI) * 0.22;
    bot.armR.rotation.x = -2.05 * raise + knock;
    bot.foreR.rotation.x = -0.4 * raise;
    bot.head.rotation.z = Math.sin(t * 0.6) * 0.03;
    porchLight.intensity = 11.5 + Math.sin(t * 2.2) * 1.2;
  };
  return { group: g, update };
};

// ---------------- assembly ----------------
export type RobotRig = { group: THREE.Group; update: (f: number) => void };

export const buildWorld = (): RobotRig => {
  const group = new THREE.Group();
  const hook = buildHookStage();
  const factory = buildFactory();
  const lab = buildLab();
  const handover = buildHandover();
  const generations = buildGenerations();
  const neural = buildNeuralHead();
  const mirror = buildMirror();
  const test = buildTest2015();
  const future = buildFutureCity();
  const sw = buildSwitch();
  const question = buildQuestion();
  const doorstep = buildDoorstep();
  const sets = [hook, factory, lab, handover, generations, neural, mirror, test, future, sw, question, doorstep];
  sets.forEach((s) => group.add(s.group));
  // shadows: solid meshes cast + receive; helpers flagged noShadow skip
  group.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      const m = o as THREE.Mesh;
      if (!m.userData.noShadow) {
        m.castShadow = true;
        m.receiveShadow = true;
      }
    }
  });

  const update = (f: number) => {
    const shot = shotAt(f);
    const len = shot.to - shot.from;
    sets.forEach((s, i) => { s.group.visible = shot.id === i + 1; });
    if (shot.id === 1) hook.update(f, shot.from);
    else if (shot.id === 2) factory.update(f);
    else if (shot.id === 3) lab.update(f, shot.from, len);
    else if (shot.id === 4) handover.update(f, shot.from);
    else if (shot.id === 5) generations.update(f, shot.from);
    else if (shot.id === 6) neural.update(f, shot.from, len);
    else if (shot.id === 7) mirror.update(f, shot.from, len);
    else if (shot.id === 8) test.update(f, shot.from, len);
    else if (shot.id === 9) future.update(f);
    else if (shot.id === 10) sw.update(f);
    else if (shot.id === 11) question.update(f, shot.from, len);
    else if (shot.id === 12) doorstep.update(f, shot.from, len);
  };
  update(0);
  return { group, update };
};
