// One kampung street at night during a total blackout: every house dark except
// ONE — the hero's — glowing warm at the centre. A cell tower whose beacon dies,
// street lamps that stay dead until day 7, a fridge on the porch, and the cut
// power cable that explains nothing. update(id, f, camera) poses everything.
import * as THREE from "three";
import { lam, V, Kit } from "../bridge/build";
import { grassHD, cloudHD, ctex } from "../bridge/paint";
import { Pen } from "../bridge/toon";
import { LIGHTS, LOOK, LightPreset } from "../bridge/lights";
import { TONE, CHAR, untone } from "../bridge/shade";
import { NOINK } from "../bridge/ink";
import { Pool, Actor, Fx } from "../bridge/cast";
import { FPS, SHOTS, HERO_AT, PORCH_AT, FRIDGE_AT, TOWER_AT, CABLE_AT, camAt, relight, ShotDef } from "./story";
import { stageBlackout } from "./cast";

const discTex = () => ctex("sunDiscBO", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 58, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});
const haloTex = () => ctex("sunHaloBO", 256, 256, (g) => {
  const im = g.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const u = Math.hypot(x - 127.5, y - 127.5) / 128;
    const a = (0.55 * Math.exp(-((u / 0.25) ** 2)) + 0.35 * Math.exp(-((u / 0.6) ** 2))) * (1 - Math.min(1, Math.max(0, (u - 0.8) / 0.2)));
    const i = (y * 256 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = Math.round(255 * Math.min(1, a));
  }
  g.putImageData(im, 0, 0);
});
const streetTex = () => ctex("streetBO", 512, 512, (g) => {
  const p = new Pen(g);
  p.poly([[0, 0], [512, 0], [512, 512], [0, 512]], "#23242c");
  for (let i = 0; i < 2400; i++) {
    const x = (Math.sin(i * 39.7) * 0.5 + 0.5) * 512, y = (Math.sin(i * 17.3 + 2) * 0.5 + 0.5) * 512;
    p.ell(x, y, 2.0, 1.3, i % 3 ? "#1d1e24" : "#2c2d36", 0);
  }
  p.poly([[238, 0], [274, 0], [274, 512], [238, 512]], "#2e2f38");
});
function quadUpP(x0: number, x1: number, z0: number, z1: number, u: number, v: number, y: number) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z1, x1, y, z0, x0, y, z0], 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, u, 0, u, v, 0, 0, u, v, 0, v], 2));
  return g;
}
const rnd = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const houseProfile = (w: number, wall: number, peak: number, depth: number) => {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, wall); s.lineTo(0, peak); s.lineTo(-w / 2, wall); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false });
  g.translate(0, 0, -depth / 2);
  return g;
};
const roofProfile = (w: number, wall: number, peak: number, depth: number) => {
  const s = new THREE.Shape();
  s.moveTo(-w / 2 - 0.45, wall - 0.12); s.lineTo(w / 2 + 0.45, wall - 0.12); s.lineTo(0, peak + 0.42); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: depth + 0.7, bevelEnabled: false });
  g.translate(0, 0, -(depth + 0.7) / 2);
  return g;
};
/** a house whose windows can be lit (hero) or dark (everyone else) */
const makeHouseBO = (w: number, wall: number, peak: number, dep: number, bodyCol: string, roofCol: string, seed: number,
  winMat: THREE.Material, withDoor = true) => {
  const house = new THREE.Group();
  const body = new THREE.Mesh(houseProfile(w, wall, peak, dep), lam(`hBOb${seed % 4}`, () => ({ color: bodyCol })));
  const roof = new THREE.Mesh(roofProfile(w, wall, peak, dep), lam(`hBOr${seed % 3}`, () => ({ color: roofCol })));
  house.add(body, roof);
  for (const [wx, wy] of [[-w / 4, 1.7], [w / 4, 1.7]] as const) {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 1.15), winMat);
    win.position.set(wx, wy, dep / 2 + 0.02); house.add(win);
  }
  if (withDoor) {
    const door = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 2.0), lam("doorBO", () => ({ color: "#4a3826" })));
    door.position.set(0, 1.0, dep / 2 + 0.02); house.add(door);
  }
  house.traverse((o) => { o.castShadow = true; o.receiveShadow = true; });
  return house;
};

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight; private fill: THREE.DirectionalLight;
  private skyMat: THREE.ShaderMaterial; private sky: THREE.Mesh;
  private fog = new THREE.Fog("#1c2c4e", 30, 260);
  private sunDisc: THREE.Sprite; private sunHalo: THREE.Sprite;
  private moon: THREE.Sprite;
  private stars: THREE.Points; private starMat: THREE.PointsMaterial;
  private sunCache = new Map<number, THREE.Vector3>();
  private cloudMaps: Record<"day" | "golden" | "night", THREE.Texture[]>;
  private clouds: THREE.Mesh[] = [];
  private cityWinMats: THREE.MeshBasicMaterial[] = [];
  private lampHeads: THREE.Mesh[] = [];
  private beacon: THREE.Mesh;
  private porchLight: THREE.PointLight;
  private heroGlowMat: THREE.MeshBasicMaterial;
  private fridgeDoor: THREE.Group; private fridgeGlow: THREE.Mesh;
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor(kit: Kit) {
    const R = this.root;
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
          c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el));
          c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);
    this.sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(6.0, 4.4, 2.4), fog: false, depthWrite: false }));
    this.sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1, 1, 1), fog: false, depthWrite: false, depthTest: true,
      transparent: true, blending: THREE.AdditiveBlending }));
    this.sunDisc.renderOrder = -0.5; this.sunHalo.renderOrder = 5;
    for (const m of [this.sunDisc, this.sunHalo]) { m.frustumCulled = false; m.layers.set(NOINK); R.add(m); }
    // the moon: a pale disc fixed high over the rooftops, night only
    this.moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(1.5, 1.7, 2.1), fog: false, depthWrite: false, transparent: true }));
    this.moon.position.set(-38, 46, -120); this.moon.scale.setScalar(16);
    this.moon.renderOrder = -0.4; this.moon.frustumCulled = false; this.moon.layers.set(NOINK); R.add(this.moon);
    // stars: a static dome (cameras stay near the street, so no pinning needed)
    {
      const n = 420, pos = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        const a = rnd(i, 1) * Math.PI * 2, e = 0.12 + rnd(i, 2) * 1.25, d = 700;
        pos[i * 3] = Math.cos(a) * Math.cos(e) * d; pos[i * 3 + 1] = Math.sin(e) * d; pos[i * 3 + 2] = Math.sin(a) * Math.cos(e) * d;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      this.starMat = new THREE.PointsMaterial({ color: new THREE.Color(1.4, 1.5, 1.8), size: 2.2, sizeAttenuation: false, fog: false, transparent: true, opacity: 1 });
      this.stars = new THREE.Points(g, this.starMat);
      this.stars.frustumCulled = false; this.stars.layers.set(NOINK); R.add(this.stars);
    }
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.fill = new THREE.DirectionalLight("#9fb8ff", 0.35);
    R.add(this.hemi, this.sun, this.sun.target, this.fill, this.fill.target);
    this.cloudMaps = {
      day: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud)),
      golden: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.golden.cloud)),
      night: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.night.cloud)),
    };
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.4, d = 620 + (i % 3) * 60;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      const w = 140 + (i % 4) * 32;
      m.position.set(Math.cos(a) * d, 130 + (i % 4) * 36, Math.sin(a) * d); m.scale.set(w, w / 2, 1);
      m.layers.set(NOINK);
      this.clouds.push(m); R.add(m);
    }

    // ---- ground: dark yards + the street running past the hero house ----
    const ground = new THREE.Mesh(quadUpP(-170, 170, -170, 170, 60, 60, -0.02), lam("groundBO", () => ({ color: "#191b21" })));
    ground.receiveShadow = true; R.add(ground);
    const street = new THREE.Mesh(quadUpP(-4.6, 4.6, -60, 40, 1, 12, 0), lam("streetBO", () => ({ map: streetTex() })));
    street.receiveShadow = true; R.add(street);

    // ---- the hero house: the ONLY lit windows in the kampung ----
    this.heroGlowMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.3, 1.45, 0.55), fog: false });
    const hero = makeHouseBO(8.6, 3.6, 5.6, 5.6, "#8a7a5e", "#4c3626", 5, this.heroGlowMat, false);
    hero.position.set(HERO_AT[0], 0, HERO_AT[2]);
    R.add(hero);
    // its front door stands open with warm light spilling out
    const doorGlow = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 2.15), this.heroGlowMat);
    doorGlow.position.set(0, 1.32, -6.15); doorGlow.layers.set(NOINK); R.add(doorGlow);
    const spill = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.2),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(1.1, 0.66, 0.24), transparent: true, opacity: 0.30, fog: false, depthWrite: false }));
    spill.rotation.x = -Math.PI / 2; spill.position.set(0, 0.36, -5.2); spill.layers.set(NOINK); R.add(spill);
    // the porch: deck, posts, roof, one warm lamp + a real point light
    const woodM = lam("woodBO", () => ({ color: "#6e5232" }));
    const deck = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.32, 2.8), woodM);
    deck.position.set(0, 0.16, PORCH_AT[2]); deck.castShadow = true; deck.receiveShadow = true; R.add(deck);
    for (const px of [-3.4, 3.4]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.7, 0.18), woodM);
      post.position.set(px, 1.65, -5.0); post.castShadow = true; R.add(post);
    }
    const proof = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.14, 3.2), lam("proofBO", () => ({ color: "#54382a" })));
    proof.position.set(0, 3.05, PORCH_AT[2]); proof.castShadow = true; R.add(proof);
    const lampBall = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), this.heroGlowMat);
    lampBall.position.set(2.9, 2.6, -5.1); lampBall.layers.set(NOINK); R.add(lampBall);
    this.porchLight = new THREE.PointLight("#ffb45e", 30, 16, 1.8);
    this.porchLight.position.set(0, 2.3, -5.4); R.add(this.porchLight);

    // ---- every other house: dark windows that only relight on day 7 ----
    const bodyCols = ["#5e5648", "#66584a", "#59503f", "#6b5a44", "#524a3e", "#5f5344"];
    const roofCols = ["#3c2e24", "#443228", "#38291f", "#403026"];
    let hi = 0;
    for (const sideX of [-10.5, 10.5]) {
      for (let j = 0; j < 4; j++) {
        const z = 9 - j * 8.6 + rnd(hi, 3) * 1.2;
        const wm = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.03, 0.045, 0.08), fog: false });
        this.cityWinMats.push(wm);
        const w = 6.6 + rnd(hi, 4) * 1.4, wall = 3.2 + rnd(hi, 5) * 0.9, peak = wall + 2.0;
        const house = makeHouseBO(w, wall, peak, 5.4, bodyCols[hi % 6], roofCols[hi % 4], hi, wm);
        house.position.set(sideX, 0, z);
        house.rotation.y = sideX < 0 ? Math.PI / 2 : -Math.PI / 2;
        R.add(house); hi++;
      }
    }
    // rooftops behind the hero house (the black city of shot 8)
    for (let j = 0; j < 5; j++) {
      const wm = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.03, 0.045, 0.08), fog: false });
      this.cityWinMats.push(wm);
      const house = makeHouseBO(7 + rnd(j, 8) * 2, 3.4, 5.4, 5.4, bodyCols[j % 6], roofCols[j % 4], j + 3, wm);
      house.position.set(-16 + j * 8, 0, -22 - (j % 2) * 5);
      R.add(house);
    }

    // ---- street lamps: dead all week, alive again on day 7 ----
    const poleM = lam("poleBO", () => ({ color: "#2c2e33" }));
    for (const [lx, lz] of [[-4.4, 2], [4.4, -4], [-4.4, -10], [4.4, -16]] as const) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 4.6, 8), poleM);
      pole.position.set(lx, 2.3, lz); pole.castShadow = true; R.add(pole);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(0.05, 0.06, 0.09), fog: false }));
      head.position.set(lx, 4.65, lz); head.layers.set(NOINK); R.add(head);
      this.lampHeads.push(head);
    }

    // ---- the cell tower: lattice silhouette + a beacon that dies on day 1 ----
    {
      const g = new THREE.Group();
      const m = lam("towerBO", () => ({ color: "#14151a" }));
      for (const [ox, oz] of [[-1.1, -1.1], [1.1, -1.1], [-1.1, 1.1], [1.1, 1.1]] as const) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 15, 6), m);
        leg.position.set(ox * 0.55, 7.5, oz * 0.55); leg.rotation.z = -ox * 0.036; leg.rotation.x = oz * 0.036; g.add(leg);
      }
      for (const y of [3.5, 7, 10.5, 13.5]) {
        const ring = new THREE.Mesh(new THREE.BoxGeometry(1.7 - y * 0.05, 0.14, 1.7 - y * 0.05), m);
        ring.position.y = y; g.add(ring);
      }
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 3.4, 6), m);
      ant.position.y = 16.4; g.add(ant);
      this.beacon = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 0.3, 0.25), fog: false }));
      this.beacon.position.y = 15.2; this.beacon.layers.set(NOINK); g.add(this.beacon);
      g.position.set(TOWER_AT[0], 0, TOWER_AT[2]);
      R.add(g);
    }

    // ---- the hero fridge on the porch: door opens for shots 5b and 7 ----
    {
      const g = new THREE.Group();
      const bodyM = lam("fridgeBO", () => ({ color: "#b9c0c4" }));
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.85, 0.8), bodyM);
      body.position.y = 0.925; body.castShadow = true; g.add(body);
      this.fridgeGlow = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.66),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.9, 2.1), fog: false }));
      this.fridgeGlow.position.set(0, 0.95, 0.415); this.fridgeGlow.layers.set(NOINK); g.add(this.fridgeGlow);
      // shelves of precious things inside
      const shelfM = lam("shelfBO", () => ({ color: "#7e8894" }));
      for (const sy of [0.55, 1.05, 1.5]) {
        const sh = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.04, 0.6), shelfM);
        sh.position.set(0, sy, 0.1); g.add(sh);
      }
      this.fridgeDoor = new THREE.Group();
      this.fridgeDoor.position.set(-0.475, 0, 0.4);
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.85, 0.07), bodyM);
      door.position.set(0.475, 0.925, 0.035); door.castShadow = true; this.fridgeDoor.add(door);
      g.add(this.fridgeDoor);
      g.position.set(FRIDGE_AT[0], 0.32, FRIDGE_AT[2]);
      g.rotation.y = 0.5;
      R.add(g);
    }

    // ---- the power pole + the CUT cable to the hero house ----
    {
      const poleM = lam("ppoleBO", () => ({ color: "#4c3a26" }));
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 6.2, 8), poleM);
      pole.position.set(CABLE_AT[0], 3.1, CABLE_AT[2]); pole.castShadow = true; R.add(pole);
      const cross = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.1, 0.1), poleM);
      cross.position.set(CABLE_AT[0], 5.7, CABLE_AT[2]); R.add(cross);
      const cableM = lam("cableBO", () => ({ color: "#0c0c0e" }));
      const seg = (a: [number, number, number], b: [number, number, number], sag: number) => {
        const mid: [number, number, number] = [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - sag, (a[2] + b[2]) / 2];
        const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(...a), new THREE.Vector3(...mid), new THREE.Vector3(...b));
        const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.022, 5), cableM);
        R.add(tube);
      };
      seg([CABLE_AT[0] - 0.6, 5.7, CABLE_AT[2]], [1.85, 4.62, -8.9], 0.3);   // pole side, ends mid-air
      seg([1.15, 4.35, -9.0], [0.55, 4.15, -9.3], 0.12);                      // house side stub
      seg([1.85, 4.62, -8.9], [1.95, 3.6, -8.85], 0.02);                      // the dangling cut end
    }
  }

  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }
  private shotSun(id: number, s: ShotDef, L: LightPreset) {
    let v = this.sunCache.get(id);
    if (v) return v;
    let fx = 0, fz = 0;
    for (let f = s.a; f < s.b; f += 3) {
      const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1;
      fx += x / n; fz += z / n;
    }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const az = THREE.MathUtils.degToRad(L.az), el = THREE.MathUtils.degToRad(L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(id, v);
    return v;
  }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = SHOTS[id - 1], L = LIGHTS[s.light];
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.2; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    // ---- light rig ----
    const K = LOOK[s.light], sunDir = this.shotSun(id, s, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    const Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 12, 60);
    this.sun.position.copy(focus).addScaledVector(sunDir, 160); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 380; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    this.fill.intensity = 0;
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    // ---- sky, fog, sun/moon, stars, clouds ----
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => { untone(h, su["c" + i].value); });
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color);
    this.fog.near = L.fogNear; this.fog.far = L.fogFar;
    scene.fog = this.fog; scene.background = null;
    const showSun = s.light === "golden";
    this.sunDisc.visible = this.sunHalo.visible = showSun;
    if (showSun) {
      this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 900);
      this.sunDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(1.7)));
      this.sunHalo.position.copy(this.sunDisc.position); this.sunHalo.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(24)));
      (this.sunHalo.material as THREE.SpriteMaterial).color.set(L.sunDisc).multiplyScalar(1.3);
    }
    this.moon.visible = s.light === "night";
    this.starMat.opacity = s.light === "night" ? 1 : s.light === "golden" ? 0.35 : 0;
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i], mat = m.material as THREE.MeshBasicMaterial;
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
      mat.map = this.cloudMaps[s.light][i % 4];
    }
    // ---- blackout set pieces ----
    const rl = relight(f);
    for (const wm of this.cityWinMats) {
      wm.color.setRGB(0.03 + rl * 1.9, 0.045 + rl * 1.25, 0.08 + rl * 0.42);
    }
    for (const h of this.lampHeads) {
      (h.material as THREE.MeshBasicMaterial).color.setRGB(0.05 + rl * 2.2, 0.06 + rl * 1.5, 0.09 + rl * 0.6);
    }
    // the tower beacon blinks... until the backup battery dies during L2 (~f340)
    this.beacon.visible = f < 340 && (f % 40) < 26;
    // the hero light breathes almost imperceptibly — it is not PLN power, after all
    const flick = 1 + 0.03 * Math.sin(t * 12.7) + 0.02 * Math.sin(t * 31.3);
    this.porchLight.intensity = 30 * flick;
    this.heroGlowMat.color.setRGB(2.3 * flick, 1.45 * flick, 0.55 * flick);
    // fridge door: open for the S5 close-up and the S7 queue, shut otherwise
    const doorOpen = (id === 5 && f >= 1120) || id === 7;
    const target = doorOpen ? -1.85 : 0;
    this.fridgeDoor.rotation.y += (target - this.fridgeDoor.rotation.y) * 0.2;
    this.fridgeGlow.visible = Math.abs(this.fridgeDoor.rotation.y) > 0.25;
    // ---- cast + effects ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = stageBlackout(id, t, { pos: cam.position, right });
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const tint = s.light === "golden" ? "#ffcf9e" : s.light === "night" ? "#aebfdf" : "#ffffff";
    let ai = 0;
    const used: Actor[] = [];
    for (const p of st.places) {
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 3.5))) continue;
      const a = this.actor(ai++);
      const [w, h, k] = p.size ?? [300, 500, 0.5];
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      a.mesh.scale.set(p.mirror ? -sc2 : sc2, sc2, sc2);
      if (a.mat.emissiveMap) a.mat.emissive.set(tint);
      a.mesh.castShadow = L.actorShadow;
      used.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    let fi = 0;
    const fused: Fx[] = [];
    for (const p of st.fx) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h)))) continue;
      const e2 = this.fx(fi++);
      e2.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      e2.use(!!p.soft);
      e2.mesh.visible = true;
      e2.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) e2.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else { e2.mesh.quaternion.copy(cam.quaternion); e2.mesh.rotateZ(p.rot ?? 0); }
      e2.mesh.scale.set(p.w, p.h, 1);
      fused.push(e2);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const e2 of fused) e2.bind();
    return focus;
  }
}
