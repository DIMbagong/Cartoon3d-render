// World for the DC/AC explainer: period electrical machinery staged as
// twelve per-shot sets on the shared blueprint ground, toggled by
// visibility from update(f). The upgrade over Tech720 is the EFFECTS
// TOOLKIT below — energy pulses travelling along wire curves, seeded
// jitter arcs, glow halos, looping smoke and sagging catenary wires —
// every set is built from those helpers. All animation is a pure
// function of the frame number (seeded rng only, never Math.random).
import * as THREE from "three";
import { SLAM_FRAME, SLAM_LEN, clamp01, shotAt, shotProgress, smooth } from "./story";
import { createBlueprintGround } from "../tech/world";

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
const DARK_PLASTIC = std(0x2c3138, 0.55, 0.2);
const BRASS = std(0xc9a227, 0.3, 0.85);
const COPPER = std(0xb5762e, 0.35, 0.9);
const COPPER_DARK = std(0x8a5423, 0.45, 0.85);
const WIRE_MAT = std(0x14181d, 0.6, 0.4);

export const DC_HEX = 0xffb340; // amber — Edison's direct current
export const AC_HEX = 0x59d7ff; // cyan — Tesla's alternating current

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

/** Additive radial-gradient halo sprite (bulbs, filaments, terminals). */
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

/** A dark tube mesh following a curve (a wire you can see). */
const wireMesh = (curve: THREE.Curve<THREE.Vector3>, r = 0.016): THREE.Mesh => {
  const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, r, 5), WIRE_MAT);
  m.userData.noShadow = true;
  return m;
};

/** Glowing energy pulses travelling along a curve (getPointAt), each
 * with its own phase offset. Brightness is set per system by colour. */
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

/** A crackling electric arc: a line through 5 jittered midpoints,
 * regenerated every 3rd frame from a rng seeded by the frame index —
 * deterministic per frame, so every renderer draws the same bolt. */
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
    const sf = f - (f % 3); // hold each bolt for 3 frames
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

/** Soft smoke: sprites rising, expanding and fading above a chimney,
 * looping with per-particle phase (seeded at build time). */
class Smoke {
  private parts: THREE.Sprite[] = [];
  constructor(origin: THREE.Vector3, n = 4, scale = 1, tint = 0x77808a, private maxOpacity = 0.34) {
    const rnd = prng(9000 + Math.floor(origin.x * 100) + Math.floor(origin.z * 37));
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

// ---------------- shared builders ----------------

const box = (w: number, h: number, d: number, mat: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  return m;
};
const cyl = (rt: number, rb: number, h: number, mat: THREE.Material, seg = 24): THREE.Mesh =>
  new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);

/** A small house: body + prism roof + front windows on one shared
 * emissive material, so a whole house lights (or stays dark) together. */
const buildHouse = (w = 0.95, h = 0.85, d = 0.9, bodyColor = 0x51606c) => {
  const g = new THREE.Group();
  const body = box(w, h, d, std(bodyColor, 0.85), 0, h / 2, 0);
  g.add(body);
  const roof = cyl(0.001, w * 0.78, h * 0.5, std(0x2e343c, 0.8), 4);
  roof.rotation.y = Math.PI / 4;
  roof.scale.z = d / (w * 1.1);
  roof.position.y = h + h * 0.24;
  g.add(roof);
  const winMat = std(0x1c1a14, 0.6, 0, { emissive: 0xffb340, emissiveIntensity: 0 });
  const wgeo = new THREE.PlaneGeometry(0.17, 0.22);
  [[-w * 0.25, 0.52], [w * 0.25, 0.52], [0, 0.24]].forEach(([wx, wy]) => {
    const p = new THREE.Mesh(wgeo, winMat);
    p.position.set(wx, wy, d / 2 + 0.006);
    p.userData.noShadow = true;
    g.add(p);
  });
  return { group: g, winMat, topY: h + h * 0.45 };
};

/** A transmission pylon: tapered lattice-look column + two crossarms. */
const buildPylon = (height = 5.2) => {
  const g = new THREE.Group();
  const legMat = DARK_STEEL;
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
  const arm1 = box(2.0, 0.1, 0.12, legMat, 0, height - 0.25, 0);
  const arm2 = box(1.6, 0.1, 0.12, legMat, 0, height - 0.85, 0);
  g.add(arm1, arm2);
  return { group: g, topY: height - 0.25, armHalf: 1.0 };
};

/** Edison's DC dynamo: brass/copper commutator machine on a plinth.
 * Returns the amber emissive material so shots can raise its glow. */
const buildDynamo = () => {
  const g = new THREE.Group();
  const glowMat = std(0x8a5423, 0.4, 0.8, { emissive: DC_HEX, emissiveIntensity: 0.25 });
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
  const comm = cyl(0.3, 0.3, 0.34, glowMat, 20);
  comm.rotation.z = Math.PI / 2;
  comm.position.set(0.72, 0.86, 0);
  g.add(comm);
  [-0.1, 0, 0.1].forEach((dx) => {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.016, 8, 20), COPPER_DARK);
    band.rotation.y = Math.PI / 2;
    band.position.set(0.72 + dx, 0.86, 0);
    g.add(band);
  });
  const shaft = cyl(0.07, 0.07, 1.7, STEEL, 12);
  shaft.rotation.z = Math.PI / 2;
  shaft.position.y = 0.86;
  g.add(shaft);
  g.add(box(0.18, 0.62, 0.7, DARK_STEEL, -0.42, 0.55, 0));
  g.add(box(0.18, 0.62, 0.7, DARK_STEEL, 0.42, 0.55, 0));
  return { group: g, glowMat };
};

/** Tesla's AC alternator: ring stator with visible coils + a rotor that
 * spins as a pure function of the frame. Cyan emissive coils. */
const buildAlternator = () => {
  const g = new THREE.Group();
  const glowMat = std(0x274b5c, 0.4, 0.7, { emissive: AC_HEX, emissiveIntensity: 0.25 });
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
  return { group: g, glowMat, rotor };
};

// ---------------- S1 + S12: the war stage ----------------
const buildWarStage = () => {
  const g = new THREE.Group();
  const dynamo = buildDynamo();
  dynamo.group.position.set(-0.92, 0, 0.5);
  dynamo.group.rotation.y = 1.05; // axis angled to the lens — foreshortened, stays in frame
  const alternator = buildAlternator();
  alternator.group.position.set(0.95, 0, -0.5);
  alternator.group.rotation.y = -0.6;
  g.add(dynamo.group, alternator.group);
  // central terminal stand: two posts whose tops crackle with arcs
  g.add(box(0.95, 0.42, 0.5, DARK_PLASTIC, 0, 0.21, 0.1));
  const topL = new THREE.Vector3(-0.3, 1.52, 0.1);
  const topR = new THREE.Vector3(0.3, 1.52, 0.1);
  [topL, topR].forEach((tp) => {
    const post = cyl(0.045, 0.06, 1.1, BRASS, 12);
    post.position.set(tp.x, 0.97, tp.z);
    g.add(post);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 12), STEEL);
    ball.position.copy(tp);
    g.add(ball);
    const halo = makeHalo(0xdff2ff, 0.5, 0.55);
    halo.position.copy(tp);
    g.add(halo);
  });
  const arc1 = new Arc(topL.clone().add(new THREE.Vector3(0, 0, -0.03)), topR.clone().add(new THREE.Vector3(0, 0, -0.03)), 0xbfe8ff, 11, 0.085);
  const arc2 = new Arc(topL.clone().add(new THREE.Vector3(0, -0.04, 0.05)), topR.clone().add(new THREE.Vector3(0, -0.04, 0.05)), 0x8fd8ff, 47, 0.11);
  arc1.addTo(g); arc2.addTo(g);
  // S12: a calm bridge of light between the terminals (no jitter)
  const bridgeCurve = new THREE.CatmullRomCurve3([
    topL.clone(), new THREE.Vector3(0, 1.8, 0.1), topR.clone(),
  ]);
  const bridge = new THREE.Mesh(
    new THREE.TubeGeometry(bridgeCurve, 20, 0.032, 8),
    new THREE.MeshBasicMaterial({ color: 0xd8f4ff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }),
  );
  bridge.userData.noShadow = true;
  g.add(bridge);
  const update = (f: number, shotId: number) => {
    alternator.rotor.rotation.z = f * 0.03;
    const closing = shotId === 12;
    dynamo.glowMat.emissiveIntensity = closing ? 1.15 : 0.95;
    alternator.glowMat.emissiveIntensity = closing ? 1.15 : 0.95;
    arc1.update(f, !closing);
    arc2.update(f, !closing && f % 5 !== 4); // second arc rests a beat
    bridge.visible = closing;
  };
  return { group: g, update };
};

// ---------------- S2: Chicago pavilion of light ----------------
const buildPavilion = () => {
  const g = new THREE.Group();
  const facadeMat = std(0x5f6d78, 0.7, 0.1);
  const trimMat = std(0x9a917e, 0.6, 0.1);
  g.add(box(4.4, 4.6, 0.9, facadeMat, 0, 2.3, -2.5));
  g.add(box(4.9, 0.35, 1.15, trimMat, 0, 4.78, -2.5));
  g.add(box(4.9, 0.3, 1.15, trimMat, 0, 0.15, -2.5));
  g.add(box(1.3, 2.6, 0.8, facadeMat, -2.75, 1.3, -2.45));
  g.add(box(1.3, 2.6, 0.8, facadeMat, 2.75, 1.3, -2.45));
  // instanced bulb grid 12 x 6 on the facade front (z = -2.0)
  const COLS = 12, ROWS = 6;
  const bulbs = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.075, 10, 10),
    new THREE.MeshBasicMaterial({ color: 0xffffff }),
    COLS * ROWS,
  );
  bulbs.userData.noShadow = true;
  bulbs.frustumCulled = false;
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  let bi = 0;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      dummy.position.set(-1.65 + c * 0.3, 1.0 + r * 0.58, -2.0);
      dummy.updateMatrix();
      bulbs.setMatrixAt(bi, dummy.matrix);
      bulbs.setColorAt(bi, col.setRGB(0.04, 0.03, 0.02));
      bi++;
    }
  }
  g.add(bulbs);
  // soft halos washing the facade corners once lit
  const halos = [[-1.9, 3.9], [1.9, 3.9], [-1.9, 0.9], [1.9, 0.9]].map(([hx, hy]) => {
    const h = makeHalo(DC_HEX, 2.6, 0);
    h.position.set(hx, hy, -1.85);
    g.add(h);
    return h;
  });
  // a pylon to the side + the Niagara feed wire with cyan pulses
  const pylon = buildPylon(4.2);
  pylon.group.position.set(3.4, 0, -0.5);
  g.add(pylon.group);
  const feedCurve = sagCurve(new THREE.Vector3(2.45, 3.95, -0.5), new THREE.Vector3(1.7, 4.35, -2.0), 0.28);
  g.add(wireMesh(feedCurve, 0.018));
  const feed = new PulseTrain(feedCurve, 2, AC_HEX, 0.34, 0.1);
  feed.addTo(g);
  const update = (f: number, shotFrom: number) => {
    const local = f - shotFrom;
    let bi2 = 0;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const ignite = c * 6 + r * 2;
        let b = smooth((local - ignite) / 10);
        if (b > 0 && local < ignite + 26) b *= 0.72 + 0.28 * Math.sin(f * 3.1 + c * 1.7 + r); // fresh-bulb flicker
        bulbs.setColorAt(bi2, col.setRGB(2.6 * b + 0.04, 1.45 * b + 0.03, 0.42 * b + 0.02));
        bi2++;
      }
    }
    if (bulbs.instanceColor) bulbs.instanceColor.needsUpdate = true;
    const lit = smooth(local / 90);
    halos.forEach((h) => { (h.material as THREE.SpriteMaterial).opacity = 0.34 * lit; });
    feed.update(f / 30);
  };
  return { group: g, update };
};

// ---------------- S3: the knife switch that rewrites history ----------------
const buildKnifeSwitch = () => {
  const g = new THREE.Group();
  g.add(box(3.0, 0.16, 1.5, DARK_STEEL, 0, 0.08, 0));
  // contact posts: AC (cyan) left, DC (amber) right
  const capMatAC = std(0x9fd8e8, 0.3, 0.9, { emissive: AC_HEX, emissiveIntensity: 0.35 });
  const capMatDC = std(0xe8b06a, 0.3, 0.9, { emissive: DC_HEX, emissiveIntensity: 0.1 });
  [[-1.0, capMatAC], [1.0, capMatDC]].forEach(([px, mat]) => {
    const post = cyl(0.09, 0.12, 1.3, DARK_PLASTIC, 14);
    post.position.set(px as number, 0.65, 0);
    g.add(post);
    g.add(box(0.32, 0.09, 0.32, mat as THREE.Material, px as number, 1.32, 0));
  });
  // pivot + long lever blade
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
  // the machines behind: AC fades to dark, DC glows up after the slam
  const miniAC = buildAlternator();
  miniAC.group.position.set(-3.3, 0, -2.4);
  miniAC.group.rotation.y = 0.5;
  miniAC.group.scale.setScalar(0.8);
  const miniDC = buildDynamo();
  miniDC.group.position.set(3.3, 0, -2.4);
  miniDC.group.rotation.y = -0.5;
  miniDC.group.scale.setScalar(0.8);
  g.add(miniAC.group, miniDC.group);
  // spark burst at the DC contact
  const burstPos = new THREE.Vector3(1.0, 1.4, 0);
  const burstHalo = makeHalo(0xffffff, 0.6, 0);
  burstHalo.position.copy(burstPos);
  g.add(burstHalo);
  const spark1 = new Arc(burstPos, new THREE.Vector3(1.45, 1.85, 0.25), 0xffe2b0, 23, 0.05);
  const spark2 = new Arc(burstPos, new THREE.Vector3(0.6, 1.9, -0.2), 0xfff3d0, 59, 0.05);
  spark1.addTo(g); spark2.addTo(g);
  const TH_AC = Math.PI - 0.45, TH_DC = 0.45;
  const update = (f: number) => {
    let th: number;
    if (f < SLAM_FRAME) th = TH_AC;
    else if (f < SLAM_FRAME + SLAM_LEN) {
      const p = (f - SLAM_FRAME + 1) / SLAM_LEN;
      th = lerp(TH_AC, TH_DC, p * p); // accelerating throw
    } else th = TH_DC;
    lever.rotation.z = th;
    const after = smooth((f - SLAM_FRAME) / 18);
    miniAC.glowMat.emissiveIntensity = lerp(1.1, 0.04, after);
    miniDC.glowMat.emissiveIntensity = lerp(0.15, 1.55, after);
    capMatDC.emissiveIntensity = lerp(0.1, 1.4, after);
    capMatAC.emissiveIntensity = lerp(0.35, 0.03, after);
    miniAC.rotor.rotation.z = f * 0.03 * (1 - after);
    const burst = f >= SLAM_FRAME && f < SLAM_FRAME + 10 ? (f - SLAM_FRAME) / 10 : -1;
    if (burst >= 0) {
      burstHalo.scale.setScalar(0.6 + burst * 1.5);
      (burstHalo.material as THREE.SpriteMaterial).opacity = 0.95 * (1 - burst);
    } else {
      (burstHalo.material as THREE.SpriteMaterial).opacity = 0;
    }
    spark1.update(f, burst >= 0);
    spark2.update(f, burst >= 0);
  };
  return { group: g, update };
};

// ---------------- S4: the short reach of DC ----------------
const buildDcReach = () => {
  const g = new THREE.Group();
  // the Pearl Street station at the centre
  const station = new THREE.Group();
  station.add(box(1.7, 1.25, 1.5, std(0x6b5a48, 0.8), 0, 0.62, 0));
  const sRoof = cyl(0.001, 1.35, 0.5, std(0x2e343c, 0.8), 4);
  sRoof.rotation.y = Math.PI / 4;
  sRoof.position.y = 1.5;
  station.add(sRoof);
  const chimney = cyl(0.13, 0.17, 0.95, std(0x4a4038, 0.85), 12);
  chimney.position.set(0.5, 1.85, -0.3);
  station.add(chimney);
  const doorMat = std(0x201409, 0.6, 0, { emissive: DC_HEX, emissiveIntensity: 1.3 });
  const door = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.8), doorMat);
  door.position.set(-0.3, 0.42, 0.756);
  door.userData.noShadow = true;
  station.add(door);
  const doorHalo = makeHalo(DC_HEX, 1.1, 0.4);
  doorHalo.position.set(-0.3, 0.5, 0.95);
  station.add(doorHalo);
  g.add(station);
  const stSmoke = new Smoke(new THREE.Vector3(0.5, 2.4, -0.3), 4, 0.9);
  stSmoke.addTo(g);
  // houses on two radii + wires + pulses
  type HouseRec = { winMat: THREE.Material & { emissiveIntensity: number }; inner: boolean; train: PulseTrain };
  const houses: HouseRec[] = [];
  const mkRing = (radius: number, angles: number[], inner: boolean) => {
    angles.forEach((a, i) => {
      const hx = Math.sin(a) * radius, hz = Math.cos(a) * radius;
      const h = buildHouse(0.95, 0.85, 0.9, inner ? 0x5a6a76 : 0x47525c);
      h.group.position.set(hx, 0, hz);
      h.group.rotation.y = a + Math.PI;
      g.add(h.group);
      const curve = sagCurve(new THREE.Vector3(0, 1.62, 0), new THREE.Vector3(hx, h.topY + 0.1, hz), 0.3);
      g.add(wireMesh(curve, 0.012));
      const train = new PulseTrain(curve, 2, DC_HEX, 0.3, 0.16);
      train.addTo(g);
      houses.push({ winMat: h.winMat, inner, train });
      void i;
    });
  };
  mkRing(3.2, [0.35, 1.9, 3.5, 5.1], true);
  mkRing(5.6, [0.9, 1.75, 2.9, 4.1, 5.0, 5.9], false);
  // the expanding reach ring on the ground
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.93, 1.0, 72),
    new THREE.MeshBasicMaterial({ color: DC_HEX, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.02;
  ring.userData.noShadow = true;
  g.add(ring);
  const SHOT_LEN = 351;
  const update = (f: number, shotFrom: number) => {
    const local = f - shotFrom;
    const t = f / 30;
    const easeOut = 1 - Math.pow(1 - clamp01(local / (0.45 * SHOT_LEN)), 3);
    const r = Math.max(0.05, 3.2 * easeOut);
    ring.scale.setScalar(r);
    (ring.material as THREE.MeshBasicMaterial).opacity =
      0.5 + (easeOut >= 1 ? 0.13 * Math.sin(t * 9) : 0); // faint flicker once stalled
    houses.forEach((h, i) => {
      if (h.inner) {
        h.winMat.emissiveIntensity = 1.6 * smooth((local - (118 + i * 9)) / 12);
        h.train.update(t, 0.9);
      } else {
        h.train.update(t, 0.13); // pulses fade with distance — and die
      }
    });
    stSmoke.update(t);
  };
  return { group: g, update };
};

// ---------------- S5: a city of power stations ----------------
const buildCityGrid = () => {
  const g = new THREE.Group();
  const STATIONS: Array<[number, number]> = [
    [-2.6, -3.1], [0, -3.1], [2.6, -3.1],
    [-2.6, -0.5], [0, -0.5], [2.6, -0.5],
    [-2.6, 2.1], [0, 2.1], [2.6, 2.1],
    [-1.3, -1.8], [1.3, -1.8], [-1.3, 0.8], [1.3, 0.8], [0, 3.4],
  ];
  const nearStation = (x: number, z: number) => STATIONS.some(([sx, sz]) => Math.abs(sx - x) < 1.4 && Math.abs(sz - z) < 1.4);
  // instanced filler blocks (streets are the gaps between them)
  const blockPos: Array<[number, number]> = [];
  for (let gx = -4; gx <= 4; gx++) {
    for (let gz = -3; gz <= 3; gz++) {
      const x = gx * 2.6, z = gz * 2.6 - 0.5;
      if (!nearStation(x, z)) blockPos.push([x, z]);
    }
  }
  const blocks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), std(0x44525e, 0.9), blockPos.length);
  blocks.frustumCulled = false;
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  const rndB = prng(5150);
  blockPos.forEach(([x, z], i) => {
    const h = 0.5 + rndB() * 1.0;
    dummy.position.set(x, h / 2, z);
    dummy.scale.set(1.9, h, 1.9);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    blocks.setMatrixAt(i, dummy.matrix);
    const v = 0.85 + rndB() * 0.35;
    blocks.setColorAt(i, col.setRGB(0.27 * v, 0.32 * v, 0.37 * v));
  });
  g.add(blocks);
  // the stations themselves: pop in one by one, each with a chimney,
  // smoke and an emissive pulse ring at its base
  type StRec = { group: THREE.Group; ring: THREE.Mesh; smoke: Smoke };
  const stations: StRec[] = STATIONS.map(([sx, sz], i) => {
    const grp = new THREE.Group();
    grp.position.set(sx, 0, sz);
    grp.add(box(1.7, 0.95, 1.7, std(0x6e4a3a, 0.8), 0, 0.47, 0));
    const ch = cyl(0.14, 0.18, 0.85, std(0x4a4038, 0.85), 12);
    ch.position.set(0.5, 1.35, -0.4);
    grp.add(ch);
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.16),
      std(0x201409, 0.6, 0, { emissive: DC_HEX, emissiveIntensity: 1.2 }));
    strip.position.set(0, 0.62, 0.856);
    strip.userData.noShadow = true;
    grp.add(strip);
    const ringM = new THREE.Mesh(
      new THREE.RingGeometry(1.12, 1.24, 40),
      new THREE.MeshBasicMaterial({ color: DC_HEX, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }),
    );
    ringM.rotation.x = -Math.PI / 2;
    ringM.position.y = 0.03;
    ringM.userData.noShadow = true;
    grp.add(ringM);
    const smoke = new Smoke(new THREE.Vector3(sx + 0.5, 1.85, sz - 0.4), 4, 0.85);
    smoke.addTo(g);
    grp.scale.setScalar(0.001);
    g.add(grp);
    void i;
    return { group: grp, ring: ringM, smoke };
  });
  const update = (f: number, shotFrom: number) => {
    const local = f - shotFrom;
    const t = f / 30;
    stations.forEach((st, i) => {
      const p = smooth((local - i * 13) / 26);
      const s = Math.max(0.001, p * (1 + 0.12 * Math.sin(p * Math.PI) * (1 - p)));
      st.group.scale.setScalar(s);
      const cyc = (t * 0.5 + i * 0.13) % 1;
      st.ring.scale.setScalar(1 + cyc * 0.9);
      (st.ring.material as THREE.MeshBasicMaterial).opacity = p > 0.9 ? 0.5 * (1 - cyc) : 0;
      if (p > 0.5) st.smoke.update(t);
    });
  };
  return { group: g, update };
};

// ---------------- S6: copper, and lots of it ----------------
const buildCopper = () => {
  const g = new THREE.Group();
  const mkDisc = (r: number) => {
    const grp = new THREE.Group();
    const disc = cyl(r, r, 0.22, COPPER, 36);
    disc.rotation.x = Math.PI / 2;
    grp.add(disc);
    [0.35, 0.6, 0.85].forEach((k) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r * k, 0.02, 8, 36), COPPER_DARK);
      ring.position.z = 0.115;
      grp.add(ring);
    });
    return grp;
  };
  const small = mkDisc(0.34);
  small.position.set(-2.3, 1.02, 0);
  g.add(box(0.7, 0.62, 0.45, DARK_STEEL, -2.3, 0.31, 0), small);
  const medium = mkDisc(0.75);
  medium.position.set(0, 1.06, 0);
  g.add(box(0.95, 0.3, 0.55, DARK_STEEL, 0, 0.15, 0), medium);
  const huge = mkDisc(1.7);
  huge.position.set(2.3, 1.78, 0);
  g.add(huge);
  [-0.95, 0.95].forEach((dx) => {
    const cradle = box(0.22, 0.75, 0.6, DARK_STEEL, 2.3 + dx, 0.3, 0);
    cradle.rotation.z = dx > 0 ? -0.35 : 0.35;
    g.add(cradle);
  });
  // a pyramid stack of copper ingots in front of the huge disc
  const ingotGeo = new THREE.BoxGeometry(0.52, 0.16, 0.3);
  [[0, 0.08, 0], [0.55, 0.08, 0.05], [-0.5, 0.08, -0.04], [0.28, 0.24, 0.02], [-0.22, 0.24, 0], [0.05, 0.4, 0.03]].forEach(([ix, iy, iz], i) => {
    const ing = new THREE.Mesh(ingotGeo, i % 2 ? COPPER : COPPER_DARK);
    ing.position.set(3.35 + ix, iy, 1.5 + iz);
    ing.rotation.y = (i % 3 - 1) * 0.14;
    g.add(ing);
  });
  const update = (f: number) => {
    huge.scale.setScalar(1 + 0.15 * smooth(shotProgress(f))); // still growing
  };
  return { group: g, update };
};

// ---------------- S7: the ghost motor ----------------
const buildGhostMotor = () => {
  const g = new THREE.Group();
  const ghostMat = std(0x7fd4e8, 0.3, 0.6, {
    transparent: true, opacity: 0.35, emissive: AC_HEX, emissiveIntensity: 0.4, depthWrite: false,
  });
  const motor = new THREE.Group();
  motor.position.set(0, 0, 0.9);
  motor.add(box(1.25, 0.35, 0.85, ghostMat, 0, 0.17, 0));
  const stator = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.17, 14, 32), ghostMat);
  stator.position.y = 1.05;
  motor.add(stator);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const fin = box(0.05, 0.22, 0.52, ghostMat, Math.cos(a) * 0.7, 1.05 + Math.sin(a) * 0.7, 0);
    fin.rotation.z = a + Math.PI / 2;
    motor.add(fin);
  }
  const rotor = new THREE.Group();
  rotor.position.y = 1.05;
  const rBody = cyl(0.3, 0.3, 0.44, ghostMat, 20);
  rBody.rotation.x = Math.PI / 2;
  rotor.add(rBody);
  for (let i = 0; i < 3; i++) {
    const spoke = box(0.09, 0.56, 0.47, ghostMat);
    spoke.rotation.z = (i / 3) * Math.PI;
    rotor.add(spoke);
  }
  motor.add(rotor);
  motor.traverse((o) => { o.userData.noShadow = true; });
  g.add(motor);
  // the factory that stays: a line shaft with pulleys and belts
  const factory = new THREE.Group();
  const shaftGroup = new THREE.Group();
  shaftGroup.position.set(0, 2.25, -2.2);
  const shaft = cyl(0.09, 0.09, 7.4, STEEL, 14);
  shaft.rotation.z = Math.PI / 2;
  shaftGroup.add(shaft);
  const coupling = box(0.3, 0.3, 0.3, BRASS, 1.1, 0, 0);
  shaftGroup.add(coupling);
  factory.add(shaftGroup);
  [-3.4, 3.4].forEach((x) => {
    factory.add(box(0.16, 2.25, 0.16, DARK_STEEL, x, 1.12, -2.2));
  });
  const pulleys: THREE.Group[] = [];
  [-2.2, 0, 2.2].forEach((x) => {
    const pg = new THREE.Group();
    pg.position.set(x, 2.25, -2.2);
    const wheel = cyl(0.42, 0.42, 0.24, DARK_STEEL, 24);
    wheel.rotation.z = Math.PI / 2;
    pg.add(wheel);
    pg.add(box(0.27, 0.8, 0.1, COPPER_DARK));
    factory.add(pg);
    pulleys.push(pg);
    // belt runs down to a floor machine
    factory.add(box(0.15, 1.62, 0.03, std(0x201a14, 0.9), x, 1.0, -2.34));
    factory.add(box(0.15, 1.62, 0.03, std(0x201a14, 0.9), x, 1.0, -2.06));
    factory.add(box(0.72, 0.52, 0.62, DARK_STEEL, x, 0.26, -2.2));
  });
  g.add(factory);
  const steam1 = new Smoke(new THREE.Vector3(-2.2, 0.62, -2.2), 3, 0.7, 0xa8bcc6, 0.2);
  const steam2 = new Smoke(new THREE.Vector3(2.2, 0.62, -2.2), 3, 0.7, 0xa8bcc6, 0.2);
  steam1.addTo(g); steam2.addTo(g);
  const update = (f: number) => {
    const raw = shotProgress(f);
    const dissolve = 1 - smooth((raw - 0.35) / 0.3); // gone by 65% of the shot
    const flicker = 0.62 + 0.38 * Math.sin(f * 1.7) * Math.sin(f * 0.43 + 1.3);
    ghostMat.opacity = 0.5 * Math.max(0, flicker) * dissolve;
    motor.visible = raw < 0.72;
    rotor.rotation.z = f * 0.05;
    shaftGroup.rotation.x = f * 0.06;
    pulleys.forEach((p) => { p.rotation.x = f * 0.06; });
    const t = f / 30;
    steam1.update(t); steam2.update(t);
  };
  return { group: g, update };
};

// ---------------- S8: the city spreads, never rises ----------------
const buildSprawl = () => {
  const g = new THREE.Group();
  const rnd = prng(808);
  type B = { x: number; z: number; w: number; h: number; d: number; v: number };
  const list: B[] = [];
  for (let i = 0; i < 130 && list.length < 110; i++) {
    const x = -17 + rnd() * 34;
    const z = -11 + rnd() * 12.5;
    if (Math.abs(x) < 1.8 && z > -3.8 && z < -0.2) continue; // keep the tower plot clear
    list.push({ x, z, w: 1.4 + rnd() * 1.0, h: 0.7 + rnd() * 1.1, d: 1.4 + rnd() * 0.9, v: 0.8 + rnd() * 0.45 });
  }
  const blocks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), std(0x46545f, 0.9), list.length);
  blocks.frustumCulled = false;
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  list.forEach((b, i) => {
    dummy.position.set(b.x, b.h / 2, b.z);
    dummy.scale.set(b.w, b.h, b.d);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    blocks.setMatrixAt(i, dummy.matrix);
    blocks.setColorAt(i, col.setRGB(0.34 * b.v, 0.39 * b.v, 0.44 * b.v));
  });
  g.add(blocks);
  // the elevator shaft that never got its lift: a hollow dark frame
  const tower = new THREE.Group();
  tower.position.set(0, 0, -2);
  const frameMat = DARK_STEEL;
  [[-0.55, -0.55], [0.55, -0.55], [-0.55, 0.55], [0.55, 0.55]].forEach(([cx, cz]) => {
    tower.add(box(0.14, 4.6, 0.14, frameMat, cx, 2.3, cz));
  });
  [0.7, 1.85, 3.0, 4.15, 4.58].forEach((y) => {
    tower.add(box(1.24, 0.1, 0.1, frameMat, 0, y, -0.55));
    tower.add(box(1.24, 0.1, 0.1, frameMat, 0, y, 0.55));
    tower.add(box(0.1, 0.1, 1.24, frameMat, -0.55, y, 0));
    tower.add(box(0.1, 0.1, 1.24, frameMat, 0.55, y, 0));
  });
  const core = box(0.85, 4.3, 0.85, std(0x121519, 1), 0, 2.15, 0);
  tower.add(core);
  g.add(tower);
  return { group: g, update: (_f: number) => { /* static set */ } };
};

// ---------------- S9: today, the DC version (dusk) ----------------
const buildDuskCity = () => {
  const g = new THREE.Group();
  const houseDefs: Array<[number, number, number]> = [
    [-4.2, -2.5, 0.4], [-1.8, -3.4, -0.2], [0.8, -2.8, 0.15], [3.4, -3.2, -0.35], [5.2, -1.2, 0.5],
    [-5.0, 0.8, -0.5], [-2.6, 0.6, 0.3], [0.2, 0.9, -0.15], [2.8, 0.4, 0.45], [4.9, 2.2, -0.3],
  ];
  const flickerIdx = new Set([2, 5, 7]);
  const winMats: Array<{ emissiveIntensity: number }> = [];
  houseDefs.forEach(([hx, hz, ry]) => {
    const h = buildHouse(0.95, 0.85, 0.9, 0x3d454e);
    h.group.position.set(hx, 0, hz);
    h.group.rotation.y = ry;
    g.add(h.group);
    winMats.push(h.winMat);
  });
  // small power plants among the houses, smoking
  const smokes: Smoke[] = [];
  [[-3.6, -0.9], [3.9, -1.4]].forEach(([px, pz]) => {
    const plant = new THREE.Group();
    plant.position.set(px, 0, pz);
    plant.add(box(1.5, 1.05, 1.3, std(0x4c4238, 0.85), 0, 0.52, 0));
    const ch = cyl(0.12, 0.16, 1.15, std(0x3a332c, 0.85), 12);
    ch.position.set(0.42, 1.55, -0.25);
    plant.add(ch);
    const doorM = std(0x201409, 0.6, 0, { emissive: DC_HEX, emissiveIntensity: 0.9 });
    const door = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.66), doorM);
    door.position.set(-0.25, 0.34, 0.656);
    door.userData.noShadow = true;
    plant.add(door);
    g.add(plant);
    const sm = new Smoke(new THREE.Vector3(px + 0.42, 2.2, pz - 0.25), 4, 1.0);
    sm.addTo(g);
    smokes.push(sm);
  });
  // poles + a dense web of sagging wires overhead
  const poleTops: THREE.Vector3[] = [];
  [[-4.5, -3], [-1.5, -3.5], [1.5, -3], [4.5, -3.5], [-4.5, 0.5], [-1.5, 0], [1.5, 0.5], [4.5, 0]].forEach(([px, pz]) => {
    const pole = cyl(0.05, 0.07, 3.1, std(0x33302c, 0.9), 10);
    pole.position.set(px, 1.55, pz);
    g.add(pole);
    g.add(box(1.15, 0.07, 0.07, std(0x33302c, 0.9), px, 2.92, pz));
    poleTops.push(new THREE.Vector3(px, 3.02, pz));
  });
  const PAIRS: Array<[number, number]> = [
    [0, 1], [1, 2], [2, 3], [4, 5], [5, 6], [6, 7],
    [0, 4], [1, 5], [2, 6], [3, 7], [0, 5], [2, 7], [1, 4], [3, 6],
  ];
  PAIRS.forEach(([a, b]) => {
    g.add(wireMesh(sagCurve(poleTops[a], poleTops[b], 0.38), 0.013));
  });
  const update = (f: number) => {
    const t = f / 30;
    winMats.forEach((m, i) => {
      if (flickerIdx.has(i)) {
        m.emissiveIntensity = prng(f * 7 + i * 131)() > 0.3 ? 0.85 : 0.15;
      } else {
        m.emissiveIntensity = 0.85;
      }
    });
    smokes.forEach((s) => s.update(t));
  };
  return { group: g, update };
};

// ---------------- S10: the real AC grid ----------------
const cityTexture = (): THREE.CanvasTexture => {
  const c = document.createElement("canvas");
  c.width = 128; c.height = 256;
  const g2 = c.getContext("2d")!;
  g2.fillStyle = "#1d242e";
  g2.fillRect(0, 0, 128, 256);
  const rnd = prng(1010);
  const lit = ["#ffd9a0", "#fff3d0", "#cfe8ff", "#ffb340"];
  for (let r = 0; r < 14; r++) {
    for (let colI = 0; colI < 6; colI++) {
      g2.fillStyle = rnd() < 0.55 ? lit[Math.floor(rnd() * lit.length)] : "#12161c";
      g2.fillRect(8 + colI * 20, 10 + r * 17, 11, 9);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
};

const buildAcLine = () => {
  const g = new THREE.Group();
  const trains: PulseTrain[] = [];
  // transformer at the near end: core + two copper coils
  const tr = new THREE.Group();
  tr.position.set(0, 0, 5.5);
  tr.add(box(1.3, 0.3, 0.95, DARK_PLASTIC, 0, 0.15, 0));
  tr.add(box(0.95, 1.05, 0.5, DARK_STEEL, 0, 0.85, 0));
  [-0.27, 0.27].forEach((cx) => {
    const coil = cyl(0.24, 0.24, 0.8, COPPER, 20);
    coil.position.set(cx, 0.9, 0);
    tr.add(coil);
    [0.65, 0.9, 1.15].forEach((ry) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.02, 8, 20), COPPER_DARK);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(cx, ry, 0);
      tr.add(ring);
    });
  });
  tr.add(box(1.1, 0.1, 0.62, DARK_STEEL, 0, 1.45, 0));
  [-0.3, 0, 0.3].forEach((bx) => {
    const bush = cyl(0.035, 0.05, 0.3, std(0xd8d2c4, 0.5), 10);
    bush.position.set(bx, 1.65, 0);
    tr.add(bush);
  });
  g.add(tr);
  // cyan pulses circulating the transformer on an elliptical ring
  const ringPts: THREE.Vector3[] = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ringPts.push(new THREE.Vector3(Math.cos(a) * 0.8, 1.0, 5.5 + Math.sin(a) * 0.55));
  }
  const ringTrain = new PulseTrain(new THREE.CatmullRomCurve3(ringPts, true), 5, AC_HEX, 0.3, 0.25);
  ringTrain.addTo(g);
  trains.push(ringTrain);
  // pylon line receding to the city
  const PZ = [0, -6.5, -13, -19.5, -26];
  PZ.forEach((pz) => {
    const p = buildPylon(5.2);
    p.group.position.set(0, 0, pz);
    g.add(p.group);
  });
  const spans: Array<[THREE.Vector3, THREE.Vector3]> = [
    [new THREE.Vector3(0, 1.6, 5.5), new THREE.Vector3(0, 4.9, 0)],
    ...PZ.slice(0, -1).map((pz, i) => [new THREE.Vector3(0, 4.9, pz), new THREE.Vector3(0, 4.9, PZ[i + 1])] as [THREE.Vector3, THREE.Vector3]),
  ];
  spans.forEach(([a, b], si) => {
    const curve = sagCurve(a, b, si === 0 ? 0.35 : 0.55);
    const train = new PulseTrain(curve, si === 0 ? 2 : 3, AC_HEX, 0.34, 0.22);
    train.addTo(g);
    trains.push(train);
    if (si > 0) {
      [-0.8, 0.8].forEach((ox) => {
        g.add(wireMesh(sagCurve(
          new THREE.Vector3(a.x + ox, a.y, a.z), new THREE.Vector3(b.x + ox, b.y, b.z), 0.55,
        ), 0.015));
      });
    } else {
      g.add(wireMesh(curve, 0.015));
    }
  });
  // the brightly lit city at the end of the line
  const cityTex = cityTexture();
  const cityMat = new THREE.MeshStandardMaterial({
    map: cityTex, emissive: 0xffffff, emissiveMap: cityTex, emissiveIntensity: 0.8, roughness: 0.9,
  });
  const rndC = prng(3030);
  for (let i = 0; i < 24; i++) {
    const w = 1.3 + rndC() * 1.0, h = 1.2 + rndC() * 3.2, d = 1.3 + rndC() * 0.8;
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), cityMat);
    b.position.set(-6.5 + rndC() * 13, h / 2, -34.5 + rndC() * 5);
    g.add(b);
  }
  const update = (f: number) => {
    const t = f / 30;
    trains.forEach((tr2) => tr2.update(t));
  };
  return { group: g, update };
};

// ---------------- S11: DC returns, quietly ----------------
const solarTexture = (): THREE.CanvasTexture => {
  const c = document.createElement("canvas");
  c.width = 128; c.height = 96;
  const g2 = c.getContext("2d")!;
  g2.fillStyle = "#16283f";
  g2.fillRect(0, 0, 128, 96);
  g2.strokeStyle = "#3f6ea6";
  g2.lineWidth = 2;
  for (let x = 0; x <= 128; x += 16) { g2.beginPath(); g2.moveTo(x, 0); g2.lineTo(x, 96); g2.stroke(); }
  for (let y = 0; y <= 96; y += 16) { g2.beginPath(); g2.moveTo(0, y); g2.lineTo(128, y); g2.stroke(); }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
};

const buildVignettes = () => {
  const g = new THREE.Group();
  g.add(box(11.5, 0.3, 5.5, std(0x2b2320, 0.9), 0, -0.15, 0.3));
  // (a) USB -> phone
  const phone = new THREE.Group();
  phone.position.set(-3.15, 0, 0.35);
  phone.rotation.y = 0.35;
  phone.add(box(0.62, 0.07, 1.15, DARK_PLASTIC, 0, 0.045, 0));
  const screenMat = std(0x0a1418, 0.25, 0.1, { emissive: 0xbfe8ff, emissiveIntensity: 0.4 });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.53, 1.04), screenMat);
  screen.rotation.x = -Math.PI / 2;
  screen.position.y = 0.085;
  screen.userData.noShadow = true;
  phone.add(screen);
  g.add(phone);
  g.add(box(0.22, 0.1, 0.34, DARK_PLASTIC, -4.35, 0.06, 0.75));
  g.add(box(0.12, 0.05, 0.16, STEEL, -4.18, 0.06, 0.68));
  const cableCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-4.12, 0.1, 0.66),
    new THREE.Vector3(-3.85, 0.04, 1.12),
    new THREE.Vector3(-3.4, 0.04, 0.98),
    new THREE.Vector3(-3.18, 0.07, 0.82),
  ]);
  g.add(wireMesh(cableCurve, 0.02));
  const usbTrain = new PulseTrain(cableCurve, 3, DC_HEX, 0.22, 0.3);
  usbTrain.addTo(g);
  // (b) solar panel
  const solar = new THREE.Group();
  const pole = cyl(0.05, 0.06, 0.9, DARK_STEEL, 10);
  pole.position.set(0, 0.45, 0.2);
  solar.add(pole);
  const panel = new THREE.Group();
  panel.position.set(0, 1.08, 0.2);
  panel.rotation.x = 0.5; // face tipped TOWARD the camera, not away
  panel.add(box(1.6, 0.06, 1.15, DARK_PLASTIC));
  const panelFace = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.05),
    new THREE.MeshStandardMaterial({ map: solarTexture(), roughness: 0.35, metalness: 0.4 }));
  panelFace.rotation.x = -Math.PI / 2;
  panelFace.position.y = 0.036;
  panelFace.userData.noShadow = true;
  panel.add(panelFace);
  solar.add(panel);
  solar.add(box(0.5, 0.3, 0.35, DARK_STEEL, 0.45, 0.15, 0.55));
  const sunHalo = makeHalo(0xffe2a0, 1.8, 0.8);
  sunHalo.position.set(0, 3.2, -1.4);
  solar.add(sunHalo);
  const sunCore = makeHalo(0xfff6da, 0.75, 1);
  sunCore.position.copy(sunHalo.position);
  solar.add(sunCore);
  const solarCurve = sagCurve(new THREE.Vector3(0, 0.98, 0.38), new THREE.Vector3(0.45, 0.32, 0.55), 0.05);
  solar.add(wireMesh(solarCurve, 0.014));
  const solarTrain = new PulseTrain(solarCurve, 2, DC_HEX, 0.2, 0.25);
  solarTrain.addTo(solar);
  g.add(solar);
  // (c) EV + battery bar
  const ev = new THREE.Group();
  ev.position.set(3.4, 0, -0.25);
  ev.add(box(1.8, 0.52, 0.85, std(0x4a6b8a, 0.35, 0.6), 0, 0.48, 0));
  ev.add(box(0.95, 0.42, 0.78, std(0x2c3e50, 0.3, 0.5), -0.08, 0.93, 0));
  [[-0.62, -0.44], [0.62, -0.44], [-0.62, 0.44], [0.62, 0.44]].forEach(([wx, wz]) => {
    const wheel = cyl(0.21, 0.21, 0.12, DARK_PLASTIC, 16);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(wx, 0.21, wz);
    ev.add(wheel);
  });
  g.add(ev);
  const bar = new THREE.Group();
  bar.position.set(3.4, 0, 1.05);
  bar.add(box(1.0, 0.05, 0.3, DARK_STEEL, 0, 0.025, 0));
  bar.add(box(1.2, 0.32, 0.05, std(0x11151a, 0.7), 0, 0.62, 0));
  const fillGeo = new THREE.PlaneGeometry(1.06, 0.21);
  fillGeo.translate(0.53, 0, 0);
  const fill = new THREE.Mesh(fillGeo, new THREE.MeshBasicMaterial({ color: 0x51e07a }));
  fill.position.set(-0.53, 0.62, 0.03);
  fill.userData.noShadow = true;
  bar.add(fill);
  g.add(bar);
  const update = (f: number) => {
    const t = f / 30;
    usbTrain.update(t);
    solarTrain.update(t);
    screenMat.emissiveIntensity = 0.4 + 0.85 * Math.pow(0.5 + 0.5 * Math.sin(2 * Math.PI * t * 0.9), 3);
    fill.scale.x = Math.max(0.001, smooth((shotProgress(f) - 0.5) / 0.45));
  };
  return { group: g, update };
};

// ---------------- assembly ----------------
export type DcAcRig = { group: THREE.Group; update: (f: number) => void };

export const buildWorld = (): DcAcRig => {
  const group = new THREE.Group();
  const ground = createBlueprintGround();
  group.add(ground);
  const war = buildWarStage();
  const pavilion = buildPavilion();
  const knife = buildKnifeSwitch();
  const reach = buildDcReach();
  const grid = buildCityGrid();
  const copper = buildCopper();
  const motor = buildGhostMotor();
  const sprawl = buildSprawl();
  const dusk = buildDuskCity();
  const acLine = buildAcLine();
  const vig = buildVignettes();
  [war, pavilion, knife, reach, grid, copper, motor, sprawl, dusk, acLine, vig]
    .forEach((s) => group.add(s.group));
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
  ground.castShadow = false;

  const update = (f: number) => {
    const shot = shotAt(f);
    war.group.visible = shot.id === 1 || shot.id === 12;
    pavilion.group.visible = shot.id === 2;
    knife.group.visible = shot.id === 3;
    reach.group.visible = shot.id === 4;
    grid.group.visible = shot.id === 5;
    copper.group.visible = shot.id === 6;
    motor.group.visible = shot.id === 7;
    sprawl.group.visible = shot.id === 8;
    dusk.group.visible = shot.id === 9;
    acLine.group.visible = shot.id === 10;
    vig.group.visible = shot.id === 11;
    if (war.group.visible) war.update(f, shot.id);
    if (pavilion.group.visible) pavilion.update(f, shot.from);
    if (knife.group.visible) knife.update(f);
    if (reach.group.visible) reach.update(f, shot.from);
    if (grid.group.visible) grid.update(f, shot.from);
    if (copper.group.visible) copper.update(f);
    if (motor.group.visible) motor.update(f);
    if (dusk.group.visible) dusk.update(f);
    if (acLine.group.visible) acLine.update(f);
    if (vig.group.visible) vig.update(f);
  };
  update(0);
  return { group, update };
};
