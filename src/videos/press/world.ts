// World for the printing-press What If: twelve per-shot sets toggled
// by visibility from update(f), built to COLOUR STANDARD v2 in a
// 15th-century print palette — parchment amber, warm wood, brass and
// copper, ink black, candle gold, deep teal-green, burgundy. Effects
// reuse the dcac/robot toolkit ideas: energy pulses along curves,
// seeded jitter arcs, additive halos, smoke sprites, sagging chains.
// All animation is a pure function of the frame number (seeded rng
// only, never Math.random).
import * as THREE from "three";
import { clamp01, drainAt, shotAt, shotProgress, smooth } from "./story";

const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

/** Deterministic PRNG so the build is identical on every renderer. */
const prng = (seed: number) => {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
};

const std = (color: number, roughness: number, metalness = 0, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

// palette materials
const WOOD_DARK = std(0x5a3d22, 0.75, 0.05);
const WOOD = std(0x8a5f33, 0.7, 0.05);
const WOOD_LIGHT = std(0xb0824e, 0.7, 0.05);
const PARCHMENT = std(0xe8d3a0, 0.9, 0);
const PAPER = std(0xf2e6c4, 0.9, 0);
const BRASS = std(0xc9a227, 0.3, 0.85);
const COPPER = std(0xb5762e, 0.35, 0.9);
const IRON = std(0x3a3a40, 0.5, 0.7);
const INK = std(0x14120f, 0.6, 0.1);
const WAX_RED = std(0x7a2230, 0.5, 0.1);
const TEAL = std(0x1f6e5e, 0.6, 0.2);
const STONE = std(0x9a8d7c, 0.9, 0);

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

/** A page of text as a canvas texture: rows of word-bars. With
 * `glow`, cyan light-lines on near-black (a screen); without, dark
 * ink-bars on parchment (a printed page). */
const textPageTexture = (glow: boolean, seed = 3): THREE.CanvasTexture => {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 340;
  const x = c.getContext("2d")!;
  x.fillStyle = glow ? "#0d2233" : "#efe3c2";
  x.fillRect(0, 0, 256, 340);
  x.fillStyle = glow ? "#7ae0ff" : "#3a2c1c";
  const rnd = prng(seed);
  for (let row = 0; row < 12; row++) {
    let lx = 24;
    const y = 30 + row * 24;
    while (lx < 185) {
      const w = 18 + rnd() * 42;
      x.globalAlpha = glow ? 0.9 : 0.72;
      x.fillRect(lx, y, Math.min(w, 232 - lx), glow ? 5 : 4);
      lx += w + 10;
    }
  }
  x.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
};

/** A star chart: pale stars + constellation lines on deep blue. */
const starChartTexture = (): THREE.CanvasTexture => {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 320;
  const x = c.getContext("2d")!;
  x.fillStyle = "#1c2f52";
  x.fillRect(0, 0, 256, 320);
  const rnd = prng(1234);
  const stars: [number, number][] = [];
  for (let i = 0; i < 70; i++) {
    const sx = 14 + rnd() * 228, sy = 14 + rnd() * 292;
    stars.push([sx, sy]);
    x.fillStyle = `rgba(240,244,255,${0.35 + rnd() * 0.6})`;
    const r = rnd() < 0.12 ? 2.6 : 1.3;
    x.beginPath(); x.arc(sx, sy, r, 0, Math.PI * 2); x.fill();
  }
  x.strokeStyle = "rgba(201,162,39,0.85)";
  x.lineWidth = 1.6;
  x.beginPath();
  [4, 11, 19, 27, 38, 47].forEach((si, k) => {
    const [sx, sy] = stars[si % stars.length];
    if (k === 0) x.moveTo(sx, sy); else x.lineTo(sx, sy);
  });
  x.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
};

// ---------------- effects toolkit ----------------

/** Additive radial-gradient halo sprite (lamps, flames, glows). */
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

/** A dark tube mesh following a curve (a chain or cable you can see). */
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

/** A crackling arc: a line through 5 jittered midpoints, regenerated
 * every 3rd frame from a rng seeded by the frame index. */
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

/** Soft smoke / dust: sprites rising, expanding and fading, looping. */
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
  update(t: number, opacityScale = 1) {
    for (const s of this.parts) {
      const u = s.userData as { phase: number; drift: number; speed: number; scale: number; base: THREE.Vector3 };
      const cyc = (u.phase + t * u.speed) % 1;
      s.position.set(u.base.x + u.drift * cyc, u.base.y + cyc * 1.6 * u.scale, u.base.z + u.drift * cyc * 0.3);
      const sc = (0.5 + cyc * 1.5) * u.scale;
      s.scale.set(sc, sc, 1);
      (s.material as THREE.SpriteMaterial).opacity = this.maxOpacity * Math.sin(cyc * Math.PI) * opacityScale;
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
    g.globalAlpha = heavy ? 0.3 : 0.11;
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

/** A bound book: coloured cover with a pale page block showing. */
const buildBook = (w: number, h: number, d: number, cover: number): THREE.Group => {
  const g = new THREE.Group();
  g.add(box(w, h, d, std(cover, 0.65, 0.05)));
  g.add(box(w * 0.9, h * 0.76, d * 0.96, PAPER, w * 0.04, 0, 0));
  return g;
};

/** A simple low-poly person (set dressing, ~1.78 tall): capsule body
 * + round head. NOT a character — no face, no rig, just a silhouette. */
const buildFigure = (color: number, scale = 1): THREE.Group => {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.21, 0.78, 4, 10), std(color, 0.85, 0));
  body.position.y = 0.86;
  g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), std(0xd9a877, 0.7, 0));
  head.position.y = 1.64;
  g.add(head);
  g.scale.setScalar(scale);
  return g;
};

/** A candle: wax cylinder + emissive flame + warm halo. */
const buildCandle = (x: number, y: number, z: number, h = 0.3) => {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const stick = cyl(0.045, 0.055, h, std(0xf0e2c0, 0.6, 0), 10);
  stick.position.y = h / 2;
  g.add(stick);
  const flameMat = std(0x552f00, 0.4, 0, { emissive: 0xffa63e, emissiveIntensity: 2.2 });
  const flame = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), flameMat);
  flame.position.y = h + 0.06;
  flame.scale.y = 1.7;
  flame.userData.noShadow = true;
  g.add(flame);
  const halo = makeHalo(0xffbe78, 0.55, 0.5);
  halo.position.y = h + 0.08;
  g.add(halo);
  return { group: g, flameMat, halo };
};

/** The wooden screw press (shared by S1 and S11): two posts, beams, a
 * helical screw driving a platen over an inked type forme, and a long
 * handle bar that works the screw. */
const buildPress = () => {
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
  return { group: g, screw };
};

/** Work one press: the screw oscillates and the platen dips with it. */
const workPress = (press: { screw: THREE.Group }, t: number, speed: number, amp = 0.5) => {
  const ph = Math.sin(t * speed);
  press.screw.rotation.y = ph * amp;
  press.screw.position.y = -0.09 * Math.max(0, ph);
};

// ---------------- S1: hook — the press and the scale ----------------
const buildPressStage = () => {
  const g = new THREE.Group();
  g.add(makeGround("#4a3826", "#ffb37a"));
  const press = buildPress();
  press.group.position.set(-0.55, 0, -0.6);
  press.group.scale.setScalar(0.92);
  g.add(press.group);
  // a stack of fresh paper + a printed sheet leaning on the bed
  for (let i = 0; i < 5; i++) {
    const sheet = box(0.85, 0.015, 1.15, PAPER, -1.95, 0.55 + i * 0.02, 0.6);
    sheet.rotation.y = (i - 2) * 0.07;
    g.add(sheet);
  }
  g.add(box(1.0, 0.1, 0.7, WOOD, -1.95, 0.48, 0.6));
  // THE BALANCE SCALE: one pan a single thick book, the other a house
  const scaleG = new THREE.Group();
  scaleG.position.set(1.02, 0, 1.35);
  scaleG.scale.setScalar(0.85);
  scaleG.rotation.y = 1.05; // beam runs diagonally in depth — both pans stay in the narrow portrait frame
  g.add(scaleG);
  const base = cyl(0.3, 0.38, 0.1, BRASS, 16);
  base.position.y = 0.05;
  scaleG.add(base);
  const post = cyl(0.035, 0.035, 1.5, BRASS, 8);
  post.position.y = 0.85;
  scaleG.add(post);
  const beamG = new THREE.Group();
  beamG.position.y = 1.62;
  scaleG.add(beamG);
  beamG.add(box(1.75, 0.06, 0.06, BRASS, 0, 0, 0));
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), BRASS);
  beamG.add(tip);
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
    beamG.add(pan);
    pans.push(pan);
  });
  // left pan: ONE thick book
  const theBook = buildBook(0.44, 0.17, 0.32, 0x7a2230);
  theBook.position.set(0, -0.42, 0); // seated IN the hanging dish (dish top ≈ -0.515)
  pans[0].add(theBook);
  // right pan: a small model house
  const house = new THREE.Group();
  house.add(box(0.46, 0.3, 0.4, std(0xd8bfa5, 0.85, 0), 0, 0.15, 0));
  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.28, 4), WAX_RED);
  roof.position.y = 0.44;
  roof.rotation.y = Math.PI / 4;
  roof.scale.z = 0.82;
  house.add(roof);
  house.add(box(0.12, 0.18, 0.03, WOOD_DARK, 0, 0.09, 0.21));
  house.position.y = -0.5;
  pans[1].add(house);
  // workshop dressing: hanging lamp, candles on a side bench, barrels
  const lampCord = cyl(0.015, 0.015, 1.0, IRON, 6);
  lampCord.position.set(-0.4, 4.9, 0.4);
  g.add(lampCord);
  const lampShade = cyl(0.07, 0.32, 0.26, COPPER, 14);
  lampShade.position.set(-0.4, 4.3, 0.4);
  g.add(lampShade);
  const lampGlow = makeHalo(0xffc37a, 1.5, 0.55);
  lampGlow.position.set(-0.4, 4.12, 0.4);
  g.add(lampGlow);
  g.add(box(1.3, 0.08, 0.6, WOOD, 1.9, 0.75, -1.3));
  [1.65, 1.95].forEach((px) => g.add(box(0.08, 0.75, 0.5, WOOD_DARK, px, 0.37, -1.3)));
  const candleA = buildCandle(1.7, 0.79, -1.35, 0.26);
  const candleB = buildCandle(2.1, 0.79, -1.2, 0.36);
  g.add(candleA.group, candleB.group);
  [-2.6, -3.15].forEach((bx) => {
    const barrel = cyl(0.34, 0.34, 0.85, WOOD, 14);
    barrel.position.set(bx, 0.43, -1.6);
    g.add(barrel);
    const band = cyl(0.35, 0.35, 0.05, IRON, 14);
    band.position.set(bx, 0.62, -1.6);
    g.add(band);
  });
  const update = (f: number) => {
    const t = f / 30;
    workPress(press, t, 1.5, 0.45);
    // the scale stays balanced, breathing almost imperceptibly
    beamG.rotation.z = Math.sin(t * 0.8) * 0.028;
    pans[0].position.y = Math.sin(t * 0.8) * 0.045;
    pans[1].position.y = -Math.sin(t * 0.8) * 0.045;
    candleA.flameMat.emissiveIntensity = 2 + Math.sin(t * 11) * 0.4;
    candleB.flameMat.emissiveIntensity = 2 + Math.sin(t * 13 + 2) * 0.4;
    (lampGlow.material as THREE.SpriteMaterial).opacity = 0.5 + Math.sin(t * 2.1) * 0.06;
  };
  return { group: g, update };
};

// ---------------- S2: scriptorium — a year for one book ----------------
const buildScriptorium = () => {
  const g = new THREE.Group();
  g.add(makeGround("#4f3d28", "#e8c98a"));
  // back wall with three tall windows pouring warm light
  g.add(box(11, 4.4, 0.25, std(0x6b4e30, 0.9, 0), 0, 2.2, -3.4));
  const winMat = std(0x3a2a10, 0.5, 0, { emissive: 0xffd9a0, emissiveIntensity: 1.5 });
  [-3.2, 0, 3.2].forEach((wx) => {
    g.add(box(1.3, 2.9, 0.08, WOOD_DARK, wx, 2.5, -3.24));
    const w = box(1.05, 2.65, 0.04, winMat, wx, 2.5, -3.22);
    w.userData.noShadow = true;
    g.add(w);
  });
  // light shafts: big additive planes leaning from the windows
  const shaftMat = new THREE.MeshBasicMaterial({ color: 0xffdf9e, transparent: true, opacity: 0.055, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  [-3.2, 0, 3.2].forEach((wx) => {
    const shaft = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 6.4), shaftMat);
    shaft.position.set(wx + 0.7, 1.9, -1.2);
    shaft.rotation.set(0.5, 0, -0.35);
    shaft.userData.noShadow = true;
    g.add(shaft);
  });
  // two rows of slanted writing desks with parchment + scratching quills
  const quills: THREE.Group[] = [];
  const mkDesk = (x: number, z: number, flip: boolean) => {
    const d = new THREE.Group();
    d.position.set(x, 0, z);
    if (flip) d.rotation.y = Math.PI;
    const top = box(0.95, 0.06, 0.62, WOOD, 0, 0.78, 0);
    top.rotation.x = -0.42;
    d.add(top);
    [-0.4, 0.4].forEach((lx) => d.add(box(0.07, 0.72, 0.5, WOOD_DARK, lx, 0.36, 0)));
    const sheet = box(0.68, 0.015, 0.44, PARCHMENT, 0, 0.86, 0.02);
    sheet.rotation.x = -0.42;
    d.add(sheet);
    const pot = cyl(0.05, 0.04, 0.09, INK, 8);
    pot.position.set(0.36, 0.86, -0.12);
    d.add(pot);
    // the quill: a white feather cone on a pivot at the writing point
    const quill = new THREE.Group();
    quill.position.set(-0.05, 0.92, 0.08);
    const feather = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.46, 8), std(0xf5f0e6, 0.7, 0));
    feather.position.y = 0.2;
    feather.rotation.z = 0.5;
    feather.userData.noShadow = true;
    quill.add(feather);
    d.add(quill);
    quills.push(quill);
    g.add(d);
  };
  for (let i = 0; i < 6; i++) mkDesk(-3.6 + i * 1.45, 1.15, false);
  for (let i = 0; i < 5; i++) mkDesk(-2.9 + i * 1.45, -1.5, true);
  // THE HOURGLASS in the near foreground — time itself, crawling
  const hg = new THREE.Group();
  hg.position.set(-2.7, 0, 2.7);
  hg.scale.setScalar(1.5);
  g.add(hg);
  const stool = cyl(0.3, 0.36, 0.5, WOOD_DARK, 12);
  stool.position.y = 0.25;
  hg.add(stool);
  const hgTop = 0.55;
  [hgTop, hgTop + 0.78].forEach((yy) => {
    const disc = cyl(0.21, 0.21, 0.045, WOOD_DARK, 14);
    disc.position.y = yy;
    hg.add(disc);
  });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xd8ecf2, metalness: 0.1, roughness: 0.08, transparent: true, opacity: 0.3 });
  const bulbGeo = new THREE.SphereGeometry(0.155, 14, 10);
  const bulbTop = new THREE.Mesh(bulbGeo, glassMat);
  bulbTop.position.y = hgTop + 0.6;
  bulbTop.scale.y = 1.25;
  bulbTop.userData.noShadow = true;
  const bulbBot = new THREE.Mesh(bulbGeo, glassMat);
  bulbBot.position.y = hgTop + 0.18;
  bulbBot.scale.y = 1.25;
  bulbBot.userData.noShadow = true;
  hg.add(bulbTop, bulbBot);
  // sand: a shrinking cone above, a growing cone below, a thin stream
  const sandMat = std(0xe8c98a, 0.9, 0);
  const sandTop = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.16, 12), sandMat);
  sandTop.rotation.x = Math.PI;
  const sandBot = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.05, 12), sandMat);
  const stream = cyl(0.006, 0.006, 0.3, sandMat, 5);
  stream.position.y = hgTop + 0.39;
  stream.userData.noShadow = true;
  hg.add(sandTop, sandBot, stream);
  const candle = buildCandle(2.9, 0, 2.2, 0.42);
  g.add(candle.group);
  const update = (f: number, shotFrom: number, shotLen: number) => {
    const t = f / 30;
    const p = clamp01((f - shotFrom) / Math.max(1, shotLen));
    quills.forEach((q, i) => {
      q.rotation.z = Math.sin(t * 6.5 + i * 1.7) * 0.13;
      q.rotation.x = Math.sin(t * 4.2 + i * 2.3) * 0.08;
      q.position.y = 0.92 + Math.abs(Math.sin(t * 6.5 + i * 1.7)) * 0.02;
    });
    // across ONE shot, the hourglass barely empties — that is the point
    const topH = lerp(0.16, 0.1, p);
    sandTop.scale.set(1, topH / 0.16, 1);
    sandTop.position.y = hgTop + 0.62 - (0.16 - topH) / 2;
    const botH = lerp(0.05, 0.11, p);
    sandBot.scale.set(1, botH / 0.05, 1);
    sandBot.position.y = hgTop + 0.045 + botH / 2;
    candle.flameMat.emissiveIntensity = 2 + Math.sin(t * 12) * 0.4;
  };
  return { group: g, update };
};

// ---------------- S3: the explosion of numbers ----------------
const BOOK_COLS = [0x7a2230, 0x1f6e5e, 0x8a5f33, 0xc9a227, 0x44586e, 0x5a3d6e, 0x9a4a2a, 0x2e5e4e];
const buildBookField = () => {
  const g = new THREE.Group();
  g.add(makeGround("#2e2115", "#ffb37a"));
  const COUNT = 900;
  const inst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.34, 0.1, 0.26),
    std(0xffffff, 0.8, 0),
    COUNT
  );
  inst.frustumCulled = false;
  const rnd = prng(2026);
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  type Item = { x: number; y: number; z: number; rot: number; wave: number; jit: number; s: number };
  const items: Item[] = [];
  // the first 48: one neat stack — all the books of the old world
  for (let i = 0; i < 48; i++) {
    const layer = Math.floor(i / 12);
    items.push({
      x: -0.55 + (i % 4) * 0.37, y: 0.06 + layer * 0.11, z: -0.3 + Math.floor((i % 12) / 4) * 0.3,
      rot: (rnd() - 0.5) * 0.14, wave: 0, jit: rnd() * 0.05, s: 1,
    });
  }
  // the rest: an ever-widening field in three growth waves
  for (let i = 48; i < COUNT; i++) {
    const r = 0.7 + Math.sqrt(rnd()) * 6.1;
    const a = rnd() * Math.PI * 2;
    items.push({
      x: Math.cos(a) * r, y: 0.05 + rnd() * 0.4 * Math.max(0, 1 - r / 7.5), z: Math.sin(a) * r * 0.8 - 0.4,
      rot: rnd() * Math.PI, wave: r < 2.2 ? 0 : r < 4.2 ? 1 : 2, jit: rnd() * 0.09, s: 0.8 + rnd() * 0.5,
    });
  }
  items.forEach((it, i) => {
    col.setHex(BOOK_COLS[Math.floor(rnd() * BOOK_COLS.length)]);
    col.offsetHSL(0, 0, (rnd() - 0.5) * 0.06);
    inst.setColorAt(i, col);
    dummy.position.set(it.x, it.y, it.z);
    dummy.rotation.set(0, it.rot, 0);
    dummy.scale.setScalar(0.001);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
  });
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  g.add(inst);
  // warm motes of light drifting over the field
  const motes: THREE.Sprite[] = [];
  for (let i = 0; i < 7; i++) {
    const m = makeHalo(i % 2 ? 0xffc37a : 0xffe9b0, 0.5 + rnd() * 0.5, 0.3);
    m.position.set((rnd() - 0.5) * 7, 0.8 + rnd() * 1.6, (rnd() - 0.5) * 5);
    motes.push(m);
    g.add(m);
  }
  const update = (f: number, shotFrom: number, shotLen: number) => {
    const p = clamp01((f - shotFrom) / Math.max(1, shotLen));
    const t = f / 30;
    items.forEach((it, i) => {
      const start = it.wave * 0.27 + it.jit;
      const s = smooth((p - start) / 0.17);
      dummy.position.set(it.x, it.y, it.z);
      dummy.rotation.set(0, it.rot, 0);
      dummy.scale.setScalar(Math.max(0.001, s * it.s));
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    });
    inst.instanceMatrix.needsUpdate = true;
    motes.forEach((m, i) => {
      m.position.y += Math.sin(t * 0.7 + i * 2.1) * 0.0012;
      (m.material as THREE.SpriteMaterial).opacity = 0.2 + 0.14 * Math.sin(t * 1.3 + i * 1.9);
    });
  };
  return { group: g, update };
};

// ---------------- S4: the turning point, reversed ----------------
const buildFailedWorkshop = () => {
  const g = new THREE.Group();
  g.add(makeGround("#3d2f22", "#c9a24a"));
  // the work table with the type case
  g.add(box(2.6, 0.12, 1.7, WOOD, 0, 0.82, 0.3));
  [-1.15, 1.15].forEach((lx) => g.add(box(0.12, 0.82, 1.4, WOOD_DARK, lx, 0.41, 0.3)));
  const caseG = new THREE.Group();
  caseG.position.set(-0.25, 0.92, 0.3);
  caseG.rotation.x = -0.1;
  g.add(caseG);
  caseG.add(box(2.1, 0.07, 1.4, WOOD_DARK, 0, 0, 0));
  for (let i = 0; i <= 6; i++) caseG.add(box(0.03, 0.06, 1.4, WOOD_LIGHT, -1.05 + i * 0.35, 0.05, 0));
  for (let i = 0; i <= 4; i++) caseG.add(box(2.1, 0.06, 0.03, WOOD_LIGHT, 0, 0.05, -0.7 + i * 0.35));
  // the metal letter blocks — some will topple as the light drains
  const BLOCKS = 42;
  const blocks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.17, 0.11, 0.17), std(0x8a8f96, 0.35, 0.85), BLOCKS);
  blocks.frustumCulled = false;
  const dummy = new THREE.Object3D();
  const blockPos: { x: number; z: number; topples: boolean; phase: number }[] = [];
  {
    const rnd = prng(555);
    for (let i = 0; i < BLOCKS; i++) {
      const cx = -0.88 + (i % 6) * 0.35 + (rnd() - 0.5) * 0.05;
      const cz = -0.53 + Math.floor(i / 6) * 0.35 * 0.66 + (rnd() - 0.5) * 0.05;
      blockPos.push({ x: cx, z: Math.min(0.55, cz), topples: i % 3 === 0, phase: rnd() });
    }
  }
  caseG.add(blocks);
  // the press, half-assembled: posts and screw, top beam on the floor
  const half = new THREE.Group();
  half.position.set(0.4, 0, -2.2);
  g.add(half);
  [-1.05, 1.05].forEach((px) => half.add(box(0.34, 3.0, 0.9, WOOD_DARK, px, 1.5, 0)));
  half.add(box(2.6, 0.3, 0.95, WOOD, 0, 1.92, 0));
  const leanScrew = cyl(0.15, 0.15, 1.9, WOOD_DARK, 12);
  leanScrew.position.set(0, 2.3, 0);
  leanScrew.rotation.z = 0.07;
  half.add(leanScrew);
  const fallenBeam = box(2.6, 0.42, 1.0, WOOD_DARK, -0.9, 0.21, -0.9);
  fallenBeam.rotation.y = 0.5;
  half.add(fallenBeam);
  // tools on the table: a mallet and a hammer, mid-work
  const mallet = new THREE.Group();
  mallet.position.set(0.95, 0.92, 0.55);
  mallet.rotation.z = 0.4;
  const mHead = cyl(0.09, 0.09, 0.3, WOOD_LIGHT, 10);
  mHead.rotation.z = Math.PI / 2;
  mallet.add(mHead);
  const mGrip = cyl(0.03, 0.03, 0.42, WOOD_DARK, 8);
  mGrip.position.y = -0.22;
  mallet.add(mGrip);
  g.add(mallet);
  // a candle that will go OUT as the drain completes + its smoke wisp
  const candle = buildCandle(1.35, 0.88, -0.35, 0.34);
  g.add(candle.group);
  const wisp = new Smoke(new THREE.Vector3(1.35, 1.35, -0.35), 3, 0.5, 0x777777, 0.3);
  wisp.addTo(g);
  // the grey fog that creeps in: big soft sprites, opacity = drain
  const fogs: THREE.Sprite[] = [];
  {
    const rnd = prng(88);
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTexture(), color: 0x8f8f8f, transparent: true, opacity: 0, depthWrite: false }));
      m.position.set((rnd() - 0.5) * 6, 0.7 + rnd() * 1.6, -1 + (rnd() - 0.5) * 3);
      const sc = 2.6 + rnd() * 2.2;
      m.scale.set(sc, sc * 0.7, 1);
      fogs.push(m);
      g.add(m);
    }
  }
  const update = (f: number) => {
    const t = f / 30;
    const drain = drainAt(f);
    blockPos.forEach((bp, i) => {
      const fall = bp.topples ? smooth((drain - bp.phase * 0.35) / 0.4) : 0;
      dummy.position.set(bp.x, 0.1 - fall * 0.045, bp.z + fall * 0.05);
      dummy.rotation.set(fall * (0.85 + bp.phase * 0.3), bp.phase * 0.6, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      blocks.setMatrixAt(i, dummy.matrix);
    });
    blocks.instanceMatrix.needsUpdate = true;
    fogs.forEach((m) => { (m.material as THREE.SpriteMaterial).opacity = drain * 0.34; });
    // the candle dies with the light; afterwards only a wisp remains
    candle.flameMat.emissiveIntensity = 2.1 * (1 - drain);
    (candle.halo.material as THREE.SpriteMaterial).opacity = 0.5 * (1 - drain);
    wisp.update(t, drain);
    mallet.rotation.z = 0.4 + Math.sin(t * 2.2) * 0.05 * (1 - drain);
  };
  return { group: g, update };
};

// ---------------- S5: knowledge, chained ----------------
const buildChainedLibrary = () => {
  const g = new THREE.Group();
  g.add(makeGround("#332619", "#7a6a4a"));
  // two long shelf rows forming the aisle
  const shelfLevels = [0.55, 1.35, 2.15, 2.95];
  [-1.6, 1.6].forEach((sx) => {
    [-3.4, 3.4].forEach((uz) => g.add(box(0.55, 3.3, 0.14, WOOD_DARK, sx, 1.65, uz)));
    shelfLevels.forEach((ly) => g.add(box(0.55, 0.07, 7, WOOD, sx, ly, 0)));
    g.add(box(0.6, 0.14, 7.2, WOOD_DARK, sx, 3.32, 0));
  });
  // the books: instanced, muted colours, standing along both shelves
  const COUNT = 168;
  const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.26, 0.38, 0.075), std(0xffffff, 0.8, 0), COUNT);
  inst.frustumCulled = false;
  {
    const rnd = prng(909);
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    const cols = [0x6e4a3a, 0x51606e, 0x77683a, 0x5d3a4a, 0x3f5a4a, 0x8a6a42];
    for (let i = 0; i < COUNT; i++) {
      const side = i % 2 === 0 ? -1.6 : 1.6;
      const level = shelfLevels[Math.floor(rnd() * 4)];
      dummy.position.set(side + (rnd() - 0.5) * 0.06, level + 0.23, -3.3 + rnd() * 6.4);
      dummy.rotation.set(0, 0, (rnd() - 0.5) * 0.05);
      dummy.scale.setScalar(0.9 + rnd() * 0.25);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
      col.setHex(cols[Math.floor(rnd() * cols.length)]);
      inst.setColorAt(i, col);
    }
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  }
  g.add(inst);
  // the CHAINS: from prized books on the aisle side, sagging to the posts
  const chainMat = std(0x2a2a2e, 0.45, 0.8);
  const chained: [number, number, number][] = [
    [-1.28, 1.6, -2.2], [-1.28, 2.4, -0.6], [-1.28, 0.8, 1.1], [-1.28, 1.6, 2.6],
    [1.28, 2.4, -1.7], [1.28, 0.8, -0.2], [1.28, 1.6, 1.9], [1.28, 2.4, 3.0],
  ];
  chained.forEach(([bx, by, bz], i) => {
    const book = buildBook(0.3, 0.4, 0.1, i % 2 ? 0x7a2230 : 0x1f6e5e);
    book.position.set(bx, by, bz);
    book.rotation.y = bx < 0 ? 0.25 : -0.25;
    g.add(book);
    const postTop = new THREE.Vector3(bx < 0 ? -1.85 : 1.85, by + 0.55, bz + 0.35);
    g.add(wireMesh(sagCurve(new THREE.Vector3(bx, by + 0.12, bz), postTop, 0.16), 0.011, chainMat));
  });
  // one shaft of light down the aisle + drifting dust
  const shaftMat = new THREE.MeshBasicMaterial({ color: 0xffe2ae, transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const shaft = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 8.5), shaftMat);
  shaft.position.set(0, 2.2, -2.2);
  shaft.rotation.set(0.42, 0, 0.12);
  shaft.userData.noShadow = true;
  g.add(shaft);
  // the glowing window at the aisle's end
  const endWin = box(1.5, 2.4, 0.06, std(0x33270f, 0.5, 0, { emissive: 0xffd9a0, emissiveIntensity: 1.3 }), 0, 1.9, -6.6);
  endWin.userData.noShadow = true;
  g.add(endWin);
  const endGlow = makeHalo(0xffd9a0, 3.4, 0.35);
  endGlow.position.set(0, 1.9, -6.2);
  g.add(endGlow);
  const dust = new Smoke(new THREE.Vector3(0, 0.6, -1.5), 6, 1.6, 0xd8c9a8, 0.13);
  dust.addTo(g);
  const update = (f: number) => {
    const t = f / 30;
    dust.update(t * 0.5);
    (endGlow.material as THREE.SpriteMaterial).opacity = 0.3 + Math.sin(t * 1.1) * 0.05;
  };
  return { group: g, update };
};

// ---------------- S6: literacy as luxury ----------------
const buildVillageSquare = () => {
  const g = new THREE.Group();
  g.add(makeGround("#5a4630", "#ffd9a0"));
  // backdrop houses
  [[-3.6, -4.6, 0xc9a582], [0, -5.2, 0xb59a78], [3.6, -4.6, 0xd0ae87]].forEach(([hx, hz, hc]) => {
    const h = new THREE.Group();
    h.position.set(hx as number, 0, hz as number);
    h.add(box(2.2, 1.6, 1.6, std(hc as number, 0.9, 0), 0, 0.8, 0));
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.9, 1.0, 4), WAX_RED);
    roof.position.y = 2.1;
    roof.rotation.y = Math.PI / 4;
    roof.scale.z = 0.78;
    h.add(roof);
    g.add(h);
  });
  const sun = makeHalo(0xffb066, 6.5, 0.7);
  sun.position.set(-4.5, 3.4, -9);
  g.add(sun);
  // the crate + the ONE reader, in full colour, reading aloud
  g.add(box(0.75, 0.5, 0.75, WOOD, 0, 0.25, 0));
  const reader = buildFigure(0x8a2432);
  reader.position.set(0, 0.5, 0);
  g.add(reader);
  const openBook = new THREE.Group();
  openBook.position.set(0, 1.62, 0.3);
  [-1, 1].forEach((s) => {
    const page = box(0.3, 0.02, 0.4, PAPER, s * 0.15, 0, 0);
    page.rotation.z = -s * 0.16;
    openBook.add(page);
  });
  g.add(openBook);
  // the listening ring — muted figures turned toward the reader
  const listeners: THREE.Group[] = [];
  const muteCols = [0x8a7a68, 0x77808a, 0x96826a, 0x6e7268, 0x8d8378, 0x7a6e60, 0x84766b];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 1.5 + 0.6;
    const fig = buildFigure(muteCols[i], 0.96);
    fig.position.set(Math.sin(a) * 1.95, 0, Math.cos(a) * 1.95 - 0.2);
    fig.rotation.y = Math.atan2(0 - fig.position.x, 0 - fig.position.z);
    listeners.push(fig);
    g.add(fig);
  }
  // the back row: TEN standing figures — nine grey, one in colour
  for (let i = 0; i < 10; i++) {
    const coloured = i === 7;
    const fig = buildFigure(coloured ? 0x1f8a72 : 0x5c5c60, 0.94);
    fig.position.set(-2.7 + i * 0.6, 0, -2.7);
    g.add(fig);
  }
  // market clutter: sacks, a cart, barrels
  [[-2.4, 1.4], [2.5, 1.2]].forEach(([sx, sz]) => {
    const sack = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), std(0xb59a6a, 0.95, 0));
    sack.position.set(sx, 0.22, sz);
    sack.scale.y = 0.78;
    g.add(sack);
  });
  const cart = new THREE.Group();
  cart.position.set(2.9, 0, -1.2);
  cart.rotation.y = -0.5;
  cart.add(box(1.3, 0.12, 0.8, WOOD, 0, 0.62, 0));
  [-0.5, 0.5].forEach((wx) => {
    const wheel = cyl(0.3, 0.3, 0.06, WOOD_DARK, 14);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(wx, 0.3, 0.42);
    cart.add(wheel);
  });
  g.add(cart);
  const update = (f: number) => {
    const t = f / 30;
    openBook.rotation.x = Math.sin(t * 0.9) * 0.05;
    openBook.position.y = 1.62 + Math.sin(t * 0.9) * 0.02;
    reader.rotation.y = Math.sin(t * 0.45) * 0.14;
    listeners.forEach((fig, i) => { fig.rotation.z = Math.sin(t * 0.8 + i * 1.3) * 0.02; });
  };
  return { group: g, update };
};

// ---------------- S7: knowledge at walking speed ----------------
const roadX = (z: number) => Math.sin(z * 0.55) * 1.3;
const buildRoadDiorama = () => {
  const g = new THREE.Group();
  g.add(makeGround("#4c4a2e", "#a8b87a"));
  // the raised diorama disc
  const disc = cyl(8.2, 8.6, 0.3, std(0x6b5a36, 0.95, 0), 36);
  disc.position.y = -0.15;
  g.add(disc);
  const field = cyl(7.9, 7.9, 0.06, std(0x77894e, 0.95, 0), 36);
  field.position.y = 0.03;
  g.add(field);
  // the winding road: flat stepping slabs along x = sin(z*0.55)*1.3
  // smooth ribbon road following the winding curve (discrete slabs read as stairs)
  {
    const rows = 90;
    const hw = 0.3;
    const pos: number[] = [];
    const idx: number[] = [];
    for (let i = 0; i <= rows; i++) {
      const z = 6.6 - (i / rows) * 13.4;
      const cx = roadX(z);
      const dxdz = Math.cos(z * 0.55) * 0.715;
      const inv = 1 / Math.hypot(dxdz, 1);
      const px = inv; // perpendicular (x,z) to path direction (dxdz, 1)
      const pz = -dxdz * inv;
      pos.push(cx - px * hw, 0.09, z - pz * hw, cx + px * hw, 0.09, z + pz * hw);
      if (i < rows) {
        const a = i * 2;
        idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const road = new THREE.Mesh(geo, std(0xc9b083, 0.95, 0));
    road.receiveShadow = true;
    g.add(road);
  }
  // two small towns at the road's ends
  const mkTown = (cx: number, cz: number, seed: number) => {
    const rnd = prng(seed);
    const cols = [0xd8bfa5, 0xc9a582, 0xe0cdb2, 0xb59a78, 0xcbb28e];
    for (let i = 0; i < 5; i++) {
      const hx = cx + (rnd() - 0.5) * 1.7;
      const hz = cz + (rnd() - 0.5) * 1.3;
      const hs = 0.5 + rnd() * 0.2;
      const hBody = box(0.55 * hs * 2, 0.5 * hs * 2, 0.5 * hs * 2, std(cols[i % cols.length], 0.9, 0), hx, 0.5 * hs, hz);
      g.add(hBody);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.62 * hs * 1.4, 0.4 * hs * 1.4, 4), WAX_RED);
      roof.position.set(hx, 1.15 * hs * 1.35, hz);
      roof.rotation.y = Math.PI / 4;
      g.add(roof);
    }
  };
  mkTown(-0.6, 6.2, 31);
  mkTown(0.7, -5.6, 97);
  // scattered low-poly trees
  {
    const rnd = prng(64);
    for (let i = 0; i < 12; i++) {
      const tx = (rnd() - 0.5) * 11;
      const tz = (rnd() - 0.5) * 12;
      if (Math.abs(tx - roadX(tz)) < 1.1) continue;
      const trunk = cyl(0.05, 0.07, 0.4, WOOD_DARK, 6);
      trunk.position.set(tx, 0.26, tz);
      g.add(trunk);
      const crown = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.8, 8), std(0x4a7038, 0.9, 0));
      crown.position.set(tx, 0.85, tz);
      g.add(crown);
    }
  }
  // the messenger: a lone figure with a scroll tube on his back
  const messenger = buildFigure(0x9a4a2a, 0.85);
  const scroll = cyl(0.055, 0.055, 0.55, PAPER, 8);
  scroll.rotation.z = Math.PI / 2.4;
  scroll.position.set(0, 1.15, -0.22);
  messenger.add(scroll);
  g.add(messenger);
  // FOREGROUND TABLE: the star chart being copied — with errors
  const table = new THREE.Group();
  table.position.set(1.85, 0, 3.9);
  table.rotation.y = -0.5;
  g.add(table);
  table.add(box(1.7, 0.08, 1.1, WOOD, 0, 0.72, 0));
  [-0.75, 0.75].forEach((lx) => table.add(box(0.09, 0.72, 0.9, WOOD_DARK, lx, 0.36, 0)));
  const chart = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.9),
    new THREE.MeshStandardMaterial({ map: starChartTexture(), roughness: 0.85 }));
  chart.rotation.x = -Math.PI / 2 + 0.06;
  chart.position.set(-0.42, 0.77, 0);
  chart.userData.noShadow = true;
  table.add(chart);
  const copy = box(0.66, 0.015, 0.84, PARCHMENT, 0.44, 0.765, 0);
  table.add(copy);
  const copyQuill = new THREE.Group();
  copyQuill.position.set(0.35, 0.86, -0.1);
  const feather = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.42, 8), std(0xf5f0e6, 0.7, 0));
  feather.position.y = 0.19;
  feather.rotation.z = 0.5;
  feather.userData.noShadow = true;
  copyQuill.add(feather);
  table.add(copyQuill);
  // the copying ERRORS: red X marks that appear one by one
  const errMat = new THREE.MeshBasicMaterial({ color: 0xd8342c });
  const errors: THREE.Group[] = [];
  [[0.3, -0.2], [0.52, 0.05], [0.38, 0.28], [0.6, -0.3], [0.25, 0.12]].forEach(([ex, ez]) => {
    const x = new THREE.Group();
    x.position.set(ex, 0.78, ez);
    [0.7, -0.7].forEach((rz) => {
      const barM = box(0.16, 0.012, 0.035, errMat, 0, 0, 0);
      barM.rotation.y = rz;
      barM.userData.noShadow = true;
      x.add(barM);
    });
    x.visible = false;
    table.add(x);
    errors.push(x);
  });
  const update = (f: number, shotFrom: number, shotLen: number) => {
    const p = clamp01((f - shotFrom) / Math.max(1, shotLen));
    const t = f / 30;
    const z = lerp(5.5, -3.5, p);
    const x = roadX(z);
    messenger.position.set(x, 0.06 + Math.abs(Math.sin(t * 5.2)) * 0.05, z);
    messenger.rotation.y = Math.PI + Math.atan(Math.cos(z * 0.55) * 0.55 * 1.3) * 0.7;
    copyQuill.rotation.z = Math.sin(t * 6.8) * 0.13;
    copyQuill.rotation.x = Math.sin(t * 4.6) * 0.09;
    errors.forEach((e, i) => { e.visible = p > 0.3 + i * 0.13; });
  };
  return { group: g, update };
};

// ---------------- S8: no newspapers — the rumor ripple ----------------
const buildRumorSquare = () => {
  const g = new THREE.Group();
  g.add(makeGround("#4a4034", "#cbb27a"));
  // the EMPTY notice board
  const board = new THREE.Group();
  board.position.set(0, 0, -1.6);
  g.add(board);
  [-0.8, 0.8].forEach((px) => board.add(box(0.12, 2.1, 0.12, WOOD_DARK, px, 1.05, 0)));
  board.add(box(2.0, 1.25, 0.07, WOOD_LIGHT, 0, 1.55, 0));
  board.add(box(2.2, 0.1, 0.3, WOOD_DARK, 0, 2.28, 0.05));
  const nail = cyl(0.02, 0.02, 0.05, IRON, 6);
  nail.rotation.x = Math.PI / 2;
  nail.position.set(0.3, 1.8, 0.06);
  board.add(nail);
  // empty market stalls: frames and striped awnings, bare tables
  const mkStall = (x: number, z: number, awnA: number, awnB: number) => {
    const s = new THREE.Group();
    s.position.set(x, 0, z);
    [-0.85, 0.85].forEach((px) => s.add(box(0.09, 1.5, 0.09, WOOD_DARK, px, 0.75, 0.4)));
    [-0.85, 0.85].forEach((px) => s.add(box(0.09, 1.05, 0.09, WOOD_DARK, px, 0.52, -0.45)));
    s.add(box(1.9, 0.08, 1.0, WOOD, 0, 0.82, 0));
    [-0.45, 0, 0.45].forEach((off, i) => {
      const stripe = box(0.32, 0.04, 1.15, std(i % 2 ? awnA : awnB, 0.85, 0), off * 1.35, 1.62, 0);
      stripe.rotation.x = 0.28;
      s.add(stripe);
    });
    g.add(s);
  };
  mkStall(-2.7, -2.6, 0x7a2230, 0xe8d3a0);
  mkStall(2.7, -2.6, 0x1f6e5e, 0xe8d3a0);
  mkStall(0, -3.6, 0xc9a227, 0x7a4a26);
  // houses around the square's edge
  [[-4.4, -0.5], [4.4, -0.5], [-4.2, 2.8], [4.2, 2.8]].forEach(([hx, hz], i) => {
    const h = new THREE.Group();
    h.position.set(hx, 0, hz);
    h.rotation.y = hx < 0 ? 0.5 : -0.5;
    h.add(box(1.9, 1.5, 1.5, std(i % 2 ? 0xc9a582 : 0xd8bfa5, 0.9, 0), 0, 0.75, 0));
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.65, 0.9, 4), i % 2 ? TEAL : WAX_RED);
    roof.position.y = 1.95;
    roof.rotation.y = Math.PI / 4;
    roof.scale.z = 0.8;
    h.add(roof);
    g.add(h);
  });
  // two figures whispering at the ripple's source
  const w1 = buildFigure(0x8a6a4a, 0.95);
  w1.position.set(-0.35, 0, -0.5);
  w1.rotation.y = 1.1;
  const w2 = buildFigure(0x5e6e5a, 0.95);
  w2.position.set(0.35, 0, -0.75);
  w2.rotation.y = -1.2;
  g.add(w1, w2);
  // THE RUMOR RIPPLE: rings spreading from the whisper, warping and
  // turning murky as they travel — the story changes on its way out
  const rings: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial }[] = [];
  const GOLD = new THREE.Color(0xffc95e);
  const MURK = new THREE.Color(0x7a5a8c);
  for (let i = 0; i < 5; i++) {
    const mat = new THREE.MeshBasicMaterial({ color: GOLD.clone(), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.93, 1.0, 48), mat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(0, 0.07, -0.6);
    ring.userData.noShadow = true;
    g.add(ring);
    rings.push({ mesh: ring, mat });
  }
  const update = (f: number) => {
    const t = f / 30;
    rings.forEach(({ mesh, mat }, i) => {
      const u = (t * 0.16 + i / 5) % 1;
      const r = 0.4 + u * 4.6;
      mesh.scale.set(r * (1 + 0.3 * u), r * (1 - 0.18 * u), 1);
      mesh.rotation.z = u * 0.7;
      mat.opacity = 0.55 * (1 - u) * Math.min(1, u * 6);
      mat.color.lerpColors(GOLD, MURK, u);
    });
    w1.rotation.z = Math.sin(t * 1.4) * 0.03;
    w2.rotation.z = Math.sin(t * 1.4 + 1) * 0.03;
  };
  return { group: g, update };
};

// ---------------- S9: the mother of ideas, frozen ----------------
const buildGear = (r: number, teeth: number, mat: THREE.Material): THREE.Group => {
  const g = new THREE.Group();
  const disc = cyl(r, r, 0.16, mat, 28);
  disc.rotation.x = Math.PI / 2;
  g.add(disc);
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2;
    const tooth = box(0.15, 0.24, 0.16, mat, Math.cos(a) * (r + 0.09), Math.sin(a) * (r + 0.09), 0);
    tooth.rotation.z = a - Math.PI / 2;
    g.add(tooth);
  }
  const hub = cyl(0.11, 0.11, 0.34, BRASS, 12);
  hub.rotation.x = Math.PI / 2;
  g.add(hub);
  return g;
};
const buildFrozenGears = () => {
  const g = new THREE.Group();
  g.add(makeGround("#332619", "#8a6f45"));
  // the mounting frame: posts + a back board
  g.add(box(3.6, 0.14, 0.5, WOOD_DARK, 0, 0.3, -0.25));
  [-1.6, 1.6].forEach((px) => g.add(box(0.14, 2.4, 0.14, WOOD_DARK, px, 1.2, -0.25)));
  g.add(box(3.6, 0.12, 0.4, WOOD_DARK, 0, 2.42, -0.25));
  // three meshing wooden gears + the screw, all FROZEN still
  const gearA = buildGear(0.82, 12, WOOD);
  gearA.position.set(-0.88, 1.02, 0);
  const gearB = buildGear(0.58, 9, WOOD_LIGHT);
  gearB.position.set(0.55, 1.5, 0); // centre distance ≈ rim+rim+0.1 — teeth interleave, never pierce the other disc
  gearB.rotation.z = 0.18;
  const gearC = buildGear(0.46, 8, WOOD);
  gearC.position.set(1.62, 0.95, 0.05);
  gearC.rotation.z = 0.4;
  g.add(gearA, gearB, gearC);
  // the great screw standing beside them, also still
  const screwG = new THREE.Group();
  screwG.position.set(2.0, 0, -0.15);
  const shaft = cyl(0.11, 0.11, 2.0, WOOD_DARK, 12);
  shaft.position.y = 1.15;
  screwG.add(shaft);
  const helixPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 90; i++) {
    const tt = i / 90;
    const a = tt * Math.PI * 9;
    helixPts.push(new THREE.Vector3(Math.cos(a) * 0.14, 0.3 + tt * 1.7, Math.sin(a) * 0.14));
  }
  screwG.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(helixPts), 120, 0.032, 6), WOOD));
  g.add(screwG);
  // cobwebs: thin pale strands across the gears and frame corners
  const webPts: number[] = [];
  const webStrand = (a: [number, number, number], b: [number, number, number], sag: number) => {
    for (let i = 0; i < 5; i++) {
      const t0 = i / 5, t1 = (i + 1) / 5;
      const p0 = [lerp(a[0], b[0], t0), lerp(a[1], b[1], t0) - sag * Math.sin(t0 * Math.PI), lerp(a[2], b[2], t0)];
      const p1 = [lerp(a[0], b[0], t1), lerp(a[1], b[1], t1) - sag * Math.sin(t1 * Math.PI), lerp(a[2], b[2], t1)];
      webPts.push(...p0, ...p1);
    }
  };
  webStrand([-1.6, 2.42, -0.1], [-0.88, 1.85, 0.1], 0.12);
  webStrand([1.6, 2.42, -0.1], [0.9, 1.7, 0.1], 0.1);
  webStrand([-0.2, 1.9, 0.1], [0.32, 1.38, 0.12], 0.06);
  webStrand([1.12, 1.3, 0.1], [2.0, 2.0, -0.1], 0.14);
  const webGeo = new THREE.BufferGeometry();
  webGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(webPts), 3));
  const webs = new THREE.LineSegments(webGeo, new THREE.LineBasicMaterial({ color: 0xe8e2d2, transparent: true, opacity: 0.4 }));
  webs.frustumCulled = false;
  webs.userData.noShadow = true;
  g.add(webs);
  // unopened scrolls gathering dust in a crate
  const crate = new THREE.Group();
  crate.position.set(-1.9, 0, 0.9);
  g.add(crate);
  crate.add(box(1.0, 0.3, 0.7, WOOD_DARK, 0, 0.15, 0));
  {
    const rnd = prng(414);
    for (let i = 0; i < 6; i++) {
      const sc = cyl(0.07, 0.07, 0.85, PARCHMENT, 10);
      sc.rotation.z = Math.PI / 2;
      sc.rotation.y = (rnd() - 0.5) * 0.3;
      sc.position.set((rnd() - 0.5) * 0.2, 0.38 + Math.floor(i / 3) * 0.15, -0.18 + (i % 3) * 0.18);
      crate.add(sc);
      const band = cyl(0.075, 0.075, 0.06, WAX_RED, 10);
      band.rotation.z = Math.PI / 2;
      band.position.copy(sc.position);
      crate.add(band);
    }
  }
  const dust = new Smoke(new THREE.Vector3(-1.9, 0.6, 0.9), 3, 0.8, 0xb8a888, 0.16);
  dust.addTo(g);
  // one deep bell-like gold pulse at the shot's start — then stillness
  const pulse = new THREE.Mesh(
    new THREE.TorusGeometry(1, 0.03, 8, 48),
    new THREE.MeshBasicMaterial({ color: 0xffc95e, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  pulse.position.set(-0.2, 1.25, 0.45);
  pulse.userData.noShadow = true;
  g.add(pulse);
  const update = (f: number, shotFrom: number) => {
    const local = f - shotFrom;
    const t = f / 30;
    const u = clamp01(local / 55);
    const s = 0.4 + u * 3.4;
    pulse.scale.set(s, s, 1);
    (pulse.material as THREE.MeshBasicMaterial).opacity = 0.75 * (1 - u);
    dust.update(t * 0.4);
  };
  return { group: g, update };
};

// ---------------- S10: the world today, altered ----------------
const buildAlteredWorld = () => {
  const g = new THREE.Group();
  g.add(makeGround("#3d2f28", "#a87a5a"));
  // a dusky backdrop fence + silhouetted rooftops
  g.add(box(13, 0.12, 0.12, WOOD_DARK, 0, 1.05, -3.4));
  for (let i = 0; i < 9; i++) g.add(box(0.1, 1.05, 0.1, WOOD_DARK, -5.6 + i * 1.4, 0.52, -3.4));
  [[-4.6, 0x4a3630], [4.8, 0x443228]].forEach(([hx, hc]) => {
    g.add(box(2.4, 1.7, 1.4, std(hc as number, 0.95, 0), hx as number, 0.85, -4.6));
  });
  // VIGNETTE A (left): the grand library — gate LOCKED, chained
  const lib = new THREE.Group();
  lib.position.set(-2.7, 0, -0.9);
  g.add(lib);
  lib.add(box(2.5, 2.3, 1.1, std(0xa89a84, 0.85, 0), 0, 1.15, -0.4));
  const ped = new THREE.Mesh(new THREE.ConeGeometry(1.9, 0.7, 4), std(0x8a7a64, 0.85, 0));
  ped.position.y = 2.65;
  ped.rotation.y = Math.PI / 4;
  ped.scale.z = 0.5;
  lib.add(ped);
  [-0.75, 0.75].forEach((cx) => {
    const colM = cyl(0.09, 0.09, 2.0, STONE, 10);
    colM.position.set(cx, 1.0, 0.28);
    lib.add(colM);
  });
  // the locked double gate + chain + padlock
  [-0.46, 0.46].forEach((gx) => lib.add(box(0.88, 1.7, 0.07, WOOD_DARK, gx, 0.85, 0.35)));
  lib.add(wireMesh(sagCurve(new THREE.Vector3(-0.85, 1.35, 0.42), new THREE.Vector3(0.85, 1.35, 0.42), 0.22), 0.02, IRON));
  const lock = new THREE.Group();
  lock.position.set(0, 1.12, 0.48);
  lock.add(box(0.3, 0.34, 0.1, BRASS, 0, 0, 0));
  const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.03, 8, 16, Math.PI), IRON);
  shackle.position.y = 0.17;
  lock.add(shackle);
  lib.add(lock);
  // VIGNETTE B (centre): school desks in a courtyard — NO books on them
  const school = new THREE.Group();
  school.position.set(0, 0, -0.3);
  g.add(school);
  [[-0.8, 0.3], [0.8, 0.3], [-0.8, 1.4], [0.8, 1.4], [-0.8, 2.3], [0.8, 2.3]].forEach(([dx, dz]) => {
    school.add(box(0.95, 0.07, 0.6, WOOD, dx, 0.62, dz));
    [-0.4, 0.4].forEach((lx) => school.add(box(0.07, 0.62, 0.5, WOOD_DARK, dx + lx, 0.31, dz)));
    school.add(box(0.9, 0.06, 0.3, WOOD_DARK, dx, 0.3, dz + 0.55));
  });
  const treeTrunk = cyl(0.07, 0.1, 0.9, WOOD_DARK, 8);
  treeTrunk.position.set(0, 0.45, -0.9);
  school.add(treeTrunk);
  const treeTop = new THREE.Mesh(new THREE.SphereGeometry(0.65, 12, 10), std(0x4a6038, 0.95, 0));
  treeTop.position.set(0, 1.35, -0.9);
  school.add(treeTop);
  // VIGNETTE C (right): by firelight, an elder tells a story
  const fire = new THREE.Group();
  fire.position.set(2.7, 0, 0.2);
  g.add(fire);
  const elder = buildFigure(0x6e4a7a, 1.0);
  elder.position.set(0, 0.18, -0.85);
  elder.rotation.y = 0;
  fire.add(elder);
  fire.add(box(0.55, 0.36, 0.55, WOOD_DARK, 0, 0.18, -0.85));
  const kidCols = [0x9a5a3a, 0x5a7a8c, 0x7a8a4a];
  kidCols.forEach((kc, i) => {
    const kid = buildFigure(kc, 0.62);
    const a = -0.7 + i * 0.7;
    kid.position.set(Math.sin(a) * 1.15, 0, Math.cos(a) * 0.6 + 0.35);
    kid.rotation.y = Math.atan2(0 - kid.position.x, -0.2 - kid.position.z);
    fire.add(kid);
  });
  // the fire itself: logs, emissive cone, halo, real light, smoke
  [-0.2, 0.2].forEach((lx) => {
    const log = cyl(0.05, 0.05, 0.55, WOOD_DARK, 8);
    log.rotation.z = Math.PI / 2;
    log.rotation.y = lx * 2;
    log.position.set(0, 0.06, 0);
    fire.add(log);
  });
  const flameMat = std(0x4a1e00, 0.5, 0, { emissive: 0xff7a26, emissiveIntensity: 2.6 });
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.55, 10), flameMat);
  flame.position.y = 0.32;
  flame.userData.noShadow = true;
  fire.add(flame);
  const fireGlow = makeHalo(0xff9a4a, 1.6, 0.55);
  fireGlow.position.set(0, 0.4, 0);
  fire.add(fireGlow);
  const fireLight = new THREE.PointLight(0xff8a3a, 13, 7);
  fireLight.position.set(0, 0.7, 0.3);
  fire.add(fireLight);
  const fireSmoke = new Smoke(new THREE.Vector3(2.7, 0.8, 0.2), 4, 0.9, 0x8a7a72, 0.25);
  fireSmoke.addTo(g);
  const update = (f: number) => {
    const t = f / 30;
    const flick = 0.85 + Math.sin(t * 9.3) * 0.1 + Math.sin(t * 23.7) * 0.06;
    fireLight.intensity = 13 * flick;
    flameMat.emissiveIntensity = 2.6 * flick;
    flame.scale.set(flick, 0.9 + Math.sin(t * 11) * 0.12, flick);
    (fireGlow.material as THREE.SpriteMaterial).opacity = 0.45 + 0.14 * flick;
    fireSmoke.update(t);
    elder.rotation.z = Math.sin(t * 0.7) * 0.03;
  };
  return { group: g, update };
};

// ---------------- S11: the twist — it DID happen ----------------
const buildRebirth = () => {
  const g = new THREE.Group();
  g.add(makeGround("#453322", "#ffc98a"));
  // the press, back to life at the back of the stage
  const press = buildPress();
  press.group.position.set(0, 0, -2.4);
  press.group.scale.setScalar(0.9);
  g.add(press.group);
  // candles + a brass lamp for the warm bloom
  const candleL = buildCandle(-1.9, 0, -1.2, 0.5);
  const candleR = buildCandle(1.9, 0, -1.2, 0.5);
  g.add(candleL.group, candleR.group);
  // THE PHONE: a glowing monolith the page-stream pours into
  const phone = new THREE.Group();
  phone.position.set(0, 0, 2.1);
  g.add(phone);
  phone.add(box(1.15, 2.3, 0.12, std(0x14181e, 0.3, 0.6), 0, 1.15, 0));
  const screenMat = new THREE.MeshBasicMaterial({ map: textPageTexture(true, 21) });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 2.12), screenMat);
  screen.position.set(0, 1.15, 0.07);
  screen.userData.noShadow = true;
  phone.add(screen);
  const phoneGlow = makeHalo(0x7ae0ff, 2.6, 0.4);
  phoneGlow.position.set(0, 1.2, 0.3);
  phone.add(phoneGlow);
  const phoneLight = new THREE.PointLight(0x59b7d7, 9, 6);
  phoneLight.position.set(0, 1.3, 0.8);
  phone.add(phoneLight);
  // light-text particles rising from the phone's top
  const risers: THREE.Sprite[] = [];
  {
    const rnd = prng(2027);
    for (let i = 0; i < 16; i++) {
      const s = makeHalo(i % 3 === 0 ? 0xffc95e : 0x7ae0ff, 0.16 + rnd() * 0.14, 0.8);
      s.userData = { phase: rnd(), x: (rnd() - 0.5) * 0.8, drift: (rnd() - 0.5) * 0.5 };
      risers.push(s);
      g.add(s);
    }
  }
  // arcs crackling between the press and the phone
  const arcA = new Arc(new THREE.Vector3(-0.5, 2.6, -2.2), new THREE.Vector3(-0.3, 2.2, 1.9), 0x7ae0ff, 71, 0.16);
  const arcB = new Arc(new THREE.Vector3(0.55, 2.4, -2.2), new THREE.Vector3(0.35, 2.3, 1.9), 0xffc95e, 97, 0.16);
  arcA.addTo(g);
  arcB.addTo(g);
  // THE FLYING PAGES: instanced sheets streaming from press to phone
  const PAGES = 84;
  const pages = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.46, 0.64),
    new THREE.MeshStandardMaterial({ color: 0xf5ecd2, roughness: 0.9, side: THREE.DoubleSide }), PAGES);
  pages.frustumCulled = false;
  pages.userData.noShadow = true;
  const dummy = new THREE.Object3D();
  const pageSeeds: { phase: number; sway: number; spin: number; lane: number }[] = [];
  {
    const rnd = prng(777);
    for (let i = 0; i < PAGES; i++) {
      pageSeeds.push({ phase: rnd(), sway: 0.5 + rnd() * 0.9, spin: 0.6 + rnd() * 1.6, lane: (rnd() - 0.5) * 1.1 });
    }
  }
  const update = (f: number) => {
    const t = f / 30;
    workPress(press, t, 3.4, 0.7);
    pageSeeds.forEach((ps, i) => {
      const u = (ps.phase + t * 0.14) % 1;
      const z = lerp(-1.9, 2.0, u);
      const x = ps.lane * (1 - u * 0.75) + Math.sin(u * 9 + ps.phase * 20) * 0.22 * ps.sway;
      const y = 1.5 + Math.sin(u * Math.PI) * 0.62 + Math.sin(t * 2.2 + i) * 0.05;
      dummy.position.set(x, y, z);
      dummy.rotation.set(t * ps.spin + i, ps.phase * 6 + t * ps.spin * 0.6, i * 0.7);
      dummy.scale.setScalar(lerp(1, 0.12, smooth((u - 0.82) / 0.18)));
      dummy.updateMatrix();
      pages.setMatrixAt(i, dummy.matrix);
    });
    pages.instanceMatrix.needsUpdate = true;
    risers.forEach((s) => {
      const u = s.userData as { phase: number; x: number; drift: number };
      const cyc = (u.phase + t * 0.09) % 1;
      s.position.set(u.x + u.drift * cyc, 2.35 + cyc * 2.3, 2.1);
      (s.material as THREE.SpriteMaterial).opacity = 0.8 * Math.sin(cyc * Math.PI);
    });
    arcA.update(f, f % 90 < 26);
    arcB.update(f, f % 110 < 22);
    (phoneGlow.material as THREE.SpriteMaterial).opacity = 0.34 + Math.sin(t * 2.6) * 0.07;
    candleL.flameMat.emissiveIntensity = 2 + Math.sin(t * 11) * 0.4;
    candleR.flameMat.emissiveIntensity = 2 + Math.sin(t * 12 + 1) * 0.4;
  };
  return { group: g, update };
};

// ---------------- S12: closing — page or screen ----------------
const buildClosingTable = () => {
  const g = new THREE.Group();
  g.add(makeGround("#33261c", "#a87a4a"));
  // a big wooden table filling the lower frame
  g.add(box(4.6, 0.18, 3.2, WOOD, 0, 0.92, 0.3));
  [-2.0, 2.0].forEach((lx) => g.add(box(0.16, 0.92, 2.6, WOOD_DARK, lx, 0.46, 0.3)));
  // THE OPEN BOOK: paper on the left, a glowing screen on the right
  const book = new THREE.Group();
  book.position.set(0, 1.03, 0.15);
  book.scale.setScalar(1.12);
  g.add(book);
  book.add(box(1.96, 0.05, 1.34, WAX_RED, 0, 0, 0));
  const pageMat = new THREE.MeshStandardMaterial({ map: textPageTexture(false, 5), roughness: 0.9 });
  const leftPage = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.025, 1.24),
    [PARCHMENT, PARCHMENT, pageMat, PARCHMENT, PARCHMENT, PARCHMENT]);
  leftPage.position.set(-0.47, 0.045, 0);
  leftPage.rotation.z = 0.055;
  book.add(leftPage);
  const screenMat = new THREE.MeshStandardMaterial({
    map: textPageTexture(true, 9), roughness: 0.35, metalness: 0.2,
    emissive: 0xffffff, emissiveMap: textPageTexture(true, 9), emissiveIntensity: 0.55,
  });
  const rightScreen = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.03, 1.24),
    [INK, INK, screenMat, INK, INK, INK]);
  rightScreen.position.set(0.47, 0.045, 0);
  rightScreen.rotation.z = -0.055;
  book.add(rightScreen);
  // dressing: candle + stacked books on the warm side, a cool glass
  // of water and a brass bookmark on the screen side
  const candle = buildCandle(-1.2, 1.01, -0.4, 0.4);
  g.add(candle.group);
  const stackA = buildBook(0.55, 0.13, 0.4, 0x1f6e5e);
  stackA.position.set(-1.15, 1.08, 0.7);
  stackA.rotation.y = 0.3;
  g.add(stackA);
  const stackB = buildBook(0.5, 0.11, 0.36, 0x7a2230);
  stackB.position.set(-1.13, 1.2, 0.69);
  stackB.rotation.y = 0.12;
  g.add(stackB);
  const glass = cyl(0.09, 0.07, 0.24, new THREE.MeshStandardMaterial({ color: 0xbfe0ee, roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.45 }), 14);
  glass.position.set(1.2, 1.13, 0.55);
  glass.userData.noShadow = true;
  g.add(glass);
  g.add(box(0.05, 0.012, 0.5, BRASS, 0.9, 1.02, 0.8));
  // split light: warm from the left, cool from the right
  const warmLight = new THREE.PointLight(0xffa860, 10, 6.5);
  warmLight.position.set(-1.7, 2.3, 1.4);
  g.add(warmLight);
  const coolLight = new THREE.PointLight(0x59b7d7, 7, 6.5);
  coolLight.position.set(1.7, 2.3, 1.4);
  g.add(coolLight);
  const update = (f: number) => {
    const t = f / 30;
    candle.flameMat.emissiveIntensity = 2 + Math.sin(t * 11) * 0.45;
    (candle.halo.material as THREE.SpriteMaterial).opacity = 0.45 + Math.sin(t * 9) * 0.07;
    screenMat.emissiveIntensity = 0.5 + Math.sin(t * 1.8) * 0.1;
    warmLight.intensity = 9.5 + Math.sin(t * 7.3) * 0.7;
  };
  return { group: g, update };
};

// ---------------- assembly ----------------
export type PressRig = { group: THREE.Group; update: (f: number) => void };

export const buildWorld = (): PressRig => {
  const group = new THREE.Group();
  const pressStage = buildPressStage();
  const scriptorium = buildScriptorium();
  const bookField = buildBookField();
  const failed = buildFailedWorkshop();
  const library = buildChainedLibrary();
  const village = buildVillageSquare();
  const road = buildRoadDiorama();
  const rumor = buildRumorSquare();
  const gears = buildFrozenGears();
  const altered = buildAlteredWorld();
  const rebirth = buildRebirth();
  const closing = buildClosingTable();
  const sets = [pressStage, scriptorium, bookField, failed, library, village, road, rumor, gears, altered, rebirth, closing];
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
    if (shot.id === 1) pressStage.update(f);
    else if (shot.id === 2) scriptorium.update(f, shot.from, len);
    else if (shot.id === 3) bookField.update(f, shot.from, len);
    else if (shot.id === 4) failed.update(f);
    else if (shot.id === 5) library.update(f);
    else if (shot.id === 6) village.update(f);
    else if (shot.id === 7) road.update(f, shot.from, len);
    else if (shot.id === 8) rumor.update(f);
    else if (shot.id === 9) gears.update(f, shot.from);
    else if (shot.id === 10) altered.update(f);
    else if (shot.id === 11) rebirth.update(f);
    else if (shot.id === 12) closing.update(f);
  };
  update(0);
  return { group, update };
};
