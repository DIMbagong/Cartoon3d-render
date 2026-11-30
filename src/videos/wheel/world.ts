// The wheel what-if diorama: ONE continuous isometric world holding every
// beat of the divergence — a modern city crossroads (with traffic, then
// without), a Mesopotamian riverbank with the potter's wheel that never
// was, two Mesoamerican pyramids (one finished, one forever under
// construction), a river city of porters/sledges/boats, a water-clock
// plaza, a mill whose wheel-mount stands empty, and the long road between
// two villages. Camera is a TRUE orthographic on the (1,1,1) axis; shots
// differ only by target slide + frustum height (story.ts CAMKEYS).
import * as THREE from "three";
import { Kit, lam, V } from "../bridge/build";
import { LIGHTS, LOOK } from "../bridge/lights";
import { TONE, CHAR, untone } from "../bridge/shade";
import { NOINK } from "../bridge/ink";
import { Pool, Actor, Fx } from "../bridge/cast";
import { makeHouse } from "../../library/houses";
import { makeCar, CarRig } from "../../library/vehicles";
import { motor, perahu, WheelRig } from "../../library/vehicles2";
import { stepPyramid } from "../../library/buildings";
import { table, bench, streetLamp } from "../../library/props";
import { makeGround, underlay } from "../../library/ground";
import { leafyTree, pineTree } from "../../library/nature";
import { rocks } from "../../library/nature2";
import { sunSprites } from "../../library/sky";
import { haloTex } from "../../library/util";
import {
  shotAt, camAt, CITY_C, POTTER_AT, PYR_BIG_AT, PYR_SMALL_AT, TOY_AT, CLOCK_AT, MILL_AT,
  carPos, motorPos, boatPos, sledgePos, plazaPorterPos, blockPos, millWorkerPos, cityPorterPos, journeyPorterPos,
} from "./story";
import { stageWheel } from "./cast";

const ISO_DIR = new THREE.Vector3(1, 1, 1).normalize();
const ASPECT = 9 / 16;
const FPS = 30;

const box = (parent: THREE.Object3D, w: number, h: number, d: number, col: string, x: number, y: number, z: number, key?: string) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), lam(key ?? `wheelBox|${col}|${w}x${d}`, () => ({ color: col })));
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
};
const cyl = (parent: THREE.Object3D, rt: number, rb: number, h: number, col: string, x: number, y: number, z: number, seg = 14) => {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), lam(`wheelCyl|${col}|${rt}|${h}`, () => ({ color: col })));
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
};

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight; private fill: THREE.DirectionalLight;
  private skyMat: THREE.ShaderMaterial; private sky: THREE.Mesh;
  private fog = new THREE.Fog("#a8cdf0", 600, 1600);
  private sunSpr: { disc: THREE.Sprite; halo: THREE.Sprite };
  private city: THREE.Group;
  private vehicles = new THREE.Group();
  private carRigs: CarRig[] = [];
  private motorRigs: WheelRig[] = [];
  private boats: THREE.Group[] = [];
  private sledges: THREE.Group[] = [];
  private discGroup = new THREE.Group();   // the potter's wheel (S2 only)
  private heroDisc = new THREE.Group();    // the closing disc + axle (S12+)
  private heroGlow: THREE.Sprite;
  private block!: THREE.Mesh;
  private ropes: THREE.Mesh[] = [];
  private crates: THREE.Mesh[] = [];       // porter loads (plaza / city / journey)
  private sacks: THREE.Mesh[] = [];        // mill loads
  private target = new THREE.Vector3();

  constructor(kit: Kit) {
    const R = this.root;
    // ---------- sky dome (Showcase pattern) ----------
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
    this.sunSpr = sunSprites({});
    R.add(this.sunSpr.disc, this.sunSpr.halo);
    // ---------- lights ----------
    this.hemi = new THREE.HemisphereLight("#bcd6f5", "#5d7050", 0.5);
    this.sun = new THREE.DirectionalLight("#fff2d8", 1.6);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.fill = new THREE.DirectionalLight("#9fb8ff", 0.2);
    R.add(this.hemi, this.sun, this.sun.target, this.fill, this.fill.target);
    // ---------- ground & river ----------
    R.add(underlay({ col: "#6f9a52", size: 900 }));
    const slab = new THREE.Mesh(new THREE.BoxGeometry(300, 1, 220), lam("wheelGrass", () => ({ color: "#79a45a" })));
    slab.position.y = -0.52; slab.receiveShadow = true; R.add(slab);
    box(R, 96, 0.06, 118, "#cbb489", -2, 0.03, 38, "wheelSand");            // ancient quarter sand
    box(R, 11, 0.05, 84, "#c2a878", 21, 0.025, -18, "wheelBankPath");       // riverbank path
    const river = new THREE.Mesh(new THREE.BoxGeometry(14, 0.12, 220),
      lam("wheelRiver", () => ({ color: "#4a90c4" })));
    river.position.set(34, 0.04, 0); river.receiveShadow = true; R.add(river);
    box(R, 2.2, 0.14, 220, "#d8c491", 26, 0.05, 0, "wheelBankW");
    box(R, 2.2, 0.14, 220, "#d8c491", 42, 0.05, 0, "wheelBankE");

    // ---------- the modern city (S1 with traffic / S10 without) ----------
    this.city = new THREE.Group(); R.add(this.city);
    const [cx, , cz] = CITY_C;
    box(this.city, 9, 0.07, 66, "#3c4148", cx, 0.035, cz, "wheelRoadZ");
    box(this.city, 66, 0.07, 9, "#3c4148", cx, 0.035, cz, "wheelRoadX");
    const houseSpots: [number, number, number, number][] = [
      [cx - 14, cz - 11, 0, 1], [cx + 14, cz - 11, 0, 2], [cx - 14, cz + 11, Math.PI, 3], [cx + 14, cz + 11, Math.PI, 4],
      [cx - 11, cz - 15, Math.PI / 2, 5], [cx - 11, cz + 15, Math.PI / 2, 6], [cx + 11, cz - 15, -Math.PI / 2, 7], [cx + 11, cz + 15, -Math.PI / 2, 8],
    ];
    for (const [hx, hz, ry, seed] of houseSpots) {
      const h = makeHouse({ seed, windows: "mixed" });
      h.position.set(hx, 0, hz); h.rotation.y = ry; this.city.add(h);
    }
    for (const [lx, lz] of [[cx - 6, cz - 6], [cx + 6, cz - 6], [cx - 6, cz + 6], [cx + 6, cz + 6]]) {
      const l = streetLamp({ on: true }); l.group.position.set(lx, 0, lz); this.city.add(l.group);
    }
    for (let i = 0; i < 3; i++) {
      const rig = makeCar({ bodyCol: ["#d94f30", "#3f6fb5", "#57a639"][i] });
      this.carRigs.push(rig); this.vehicles.add(rig.group);
    }
    for (let i = 0; i < 2; i++) {
      const rig = motor({ col: ["#e2453c", "#f2a03c"][i] });
      this.motorRigs.push(rig); this.vehicles.add(rig.group);
    }
    this.city.add(this.vehicles);
    for (let i = 0; i < 4; i++) {
      const tr = leafyTree(kit, 5.5, 20 + i); tr?.position.set(cx - 20 + i * 13, 0, cz + 18); if (tr) this.city.add(tr);
    }

    // ---------- the potter's riverbank (S2 / S3 / S12 / S13) ----------
    const [px, , pz] = POTTER_AT;
    const tbl = table({ w: 2.2, d: 1.2 }); tbl.position.set(px, 0, pz); R.add(tbl);
    // spinning wheel: post + horizontal disc + clay lump (visible in S2 only)
    cyl(this.discGroup, 0.07, 0.09, 0.34, "#8a5a2c", 0, 0.92, 0);
    cyl(this.discGroup, 0.55, 0.55, 0.09, "#a8793f", 0, 1.13, 0, 22);
    const clay = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 9), lam("wheelClay", () => ({ color: "#b06a44" })));
    clay.scale.set(1, 0.75, 1); clay.position.set(0, 1.26, 0); clay.castShadow = true; this.discGroup.add(clay);
    this.discGroup.position.set(px, 0, pz); R.add(this.discGroup);
    // finished pots drying around the table
    const potCols = ["#b06a44", "#c98d5a", "#9c5a38"];
    [[-1.5, 0.6], [1.4, 0.9], [-1.2, -0.9], [1.6, -0.7], [0.4, 1.5]].forEach(([ox, oz], i) => {
      cyl(R, 0.16, 0.11, 0.42, potCols[i % 3], px + ox, 0.21, pz + oz, 10);
    });
    // the hero disc + axle on the same table (S12+): civilisation's play button
    this.heroDisc.rotation.y = -Math.PI / 4;
    cyl(this.heroDisc, 0.06, 0.06, 0.55, "#8a5a2c", 0, 1.0, 0);
    const axle = cyl(this.heroDisc, 0.055, 0.055, 1.7, "#7a4a26", 0, 1.62, 0);
    axle.rotation.z = Math.PI / 2;
    const disc = cyl(this.heroDisc, 0.74, 0.74, 0.13, "#c98d3f", 0, 1.62, 0, 30);
    disc.rotation.z = Math.PI / 2;
    cyl(this.heroDisc, 0.16, 0.16, 0.2, "#8a5a2c", 0, 1.62, 0).rotation.z = Math.PI / 2;
    this.heroGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: "#ffd93b", transparent: true, opacity: 0.5, depthWrite: false }));
    this.heroGlow.scale.set(4.6, 4.6, 1); this.heroGlow.position.set(0, 1.62, 0);
    this.heroDisc.add(this.heroGlow);
    this.heroDisc.position.set(px, 0, pz); R.add(this.heroDisc);

    // ---------- Mesoamerica: two pyramids + the toy (S4 / S5 / S7) -------
    const pyrB = stepPyramid({ base: 18, steps: 5, seed: 3 });
    pyrB.position.set(PYR_BIG_AT[0], 0, PYR_BIG_AT[2]); R.add(pyrB);
    const pyrS = stepPyramid({ base: 11, steps: 3, seed: 5, temple: false });
    pyrS.position.set(PYR_SMALL_AT[0], 0, PYR_SMALL_AT[2]); R.add(pyrS);
    // construction ramp up the small pyramid's +z face + the hauled block
    const ramp = box(R, 3.4, 0.35, 7.4, "#b28c58", PYR_SMALL_AT[0], 1.5, 63.0, "wheelRamp");
    ramp.rotation.x = 0.451;
    this.block = box(R, 1.7, 1.7, 1.7, "#bfae94", PYR_SMALL_AT[0], 1, 66, "wheelBlock");
    box(R, 1.4, 1.4, 1.4, "#bfae94", PYR_SMALL_AT[0] + 3.4, 0.7, 66.5, "wheelBlock2");
    box(R, 1.2, 1.2, 1.2, "#c4b498", PYR_SMALL_AT[0] - 3.6, 0.6, 64.5, "wheelBlock3");
    const ropeM = lam("wheelRope", () => ({ color: "#6b4a2a" }));
    for (let i = 0; i < 2; i++) {
      const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1, 6), ropeM);
      rope.castShadow = true; R.add(rope); this.ropes.push(rope);
    }
    // the children's toy: the wheel that never grew up
    box(R, 2.4, 0.12, 2.4, "#d8c491", TOY_AT[0], 0.06, TOY_AT[2], "wheelToySlab");
    const toy = new THREE.Group();
    box(toy, 0.55, 0.26, 0.4, "#c2452e", 0, 0.32, 0, "wheelToyBody");
    const taxle = cyl(toy, 0.045, 0.045, 0.62, "#7a4a26", 0, 0.17, 0); taxle.rotation.x = Math.PI / 2;
    for (const s of [-1, 1]) {
      const w = cyl(toy, 0.17, 0.17, 0.06, "#8a5a2c", 0, 0.17, s * 0.3, 16); w.rotation.x = Math.PI / 2;
    }
    toy.position.set(TOY_AT[0], 0.12, TOY_AT[2]); toy.rotation.y = 0.5; R.add(toy);

    // ---------- river city: houses, boats, sledges (S6) ----------
    for (let i = 0; i < 5; i++) {
      const h = makeHouse({ seed: 11 + i, windows: "mixed" });
      h.position.set(20.5, 0, -34 + i * 8); h.rotation.y = Math.PI / 2; R.add(h);
    }
    for (let i = 0; i < 3; i++) {
      const b = perahu({ col: ["#a85f32", "#7a9a4a", "#3f6fb5"][i] });
      R.add(b); this.boats.push(b);
    }
    for (let i = 0; i < 2; i++) {
      const s = new THREE.Group();
      box(s, 1.1, 0.14, 2.4, "#8a5a2c", 0, 0.12, 0, "wheelSledge");
      box(s, 0.85, 0.6, 0.9, "#c9a877", 0, 0.5, -0.5, "wheelSledgeLoad");
      box(s, 0.7, 0.45, 0.7, "#a8793f", 0, 0.42, 0.55, "wheelSledgeLoad2");
      s.position.set(24.5, 0, 0); R.add(s); this.sledges.push(s);
    }
    // porter crates (shared positions with cast.ts via story helpers)
    const crateM = lam("wheelCrate", () => ({ color: "#b5854a" }));
    for (let i = 0; i < 12; i++) {
      const c = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.58, 0.58), crateM);
      c.castShadow = true; R.add(c); this.crates.push(c);
    }
    // ---------- water-clock plaza (S8) ----------
    const plaza = makeGround({ kind: "plaza", w: 15 });
    plaza.position.set(CLOCK_AT[0], 0.05, CLOCK_AT[2]); R.add(plaza);
    const [wx, , wz] = CLOCK_AT;
    cyl(R, 0.09, 0.09, 2.3, "#8a5a2c", wx - 0.8, 1.15, wz);
    cyl(R, 0.09, 0.09, 2.3, "#8a5a2c", wx + 0.8, 1.15, wz);
    box(R, 2.0, 0.12, 0.3, "#8a5a2c", wx, 2.32, wz, "wheelClockBeam");
    cyl(R, 0.42, 0.34, 0.5, "#b06a44", wx, 1.95, wz, 14);
    cyl(R, 0.52, 0.4, 0.62, "#9c5a38", wx, 0.31, wz, 14);
    const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.05, 6),
      new THREE.MeshBasicMaterial({ color: "#a8d8ff", transparent: true, opacity: 0.65, depthWrite: false }));
    stream.position.set(wx, 1.32, wz); R.add(stream);
    const bn = bench({}); bn.position.set(wx - 2.6, 0, wz + 1.8); R.add(bn);
    const bn2 = bench({}); bn2.position.set(wx + 2.8, 0, wz - 1.6); bn2.rotation.y = Math.PI / 2; R.add(bn2);

    // ---------- the mill with the empty mount (S9) ----------
    const mill = makeHouse({ w: 9, wallH: 4.2, peakH: 6.6, depth: 7, door: false, seed: 9, windows: "dark" });
    mill.position.set(MILL_AT[0], 0, MILL_AT[2]); mill.rotation.y = Math.PI / 2; R.add(mill);
    box(R, 4.5, 0.07, 2.2, "#4a90c4", 25.6, 0.045, MILL_AT[2], "wheelMillChannel");
    cyl(R, 0.11, 0.13, 2.3, "#7a4a26", 25.2, 1.15, MILL_AT[2] - 1.1);
    cyl(R, 0.11, 0.13, 2.3, "#7a4a26", 25.2, 1.15, MILL_AT[2] + 1.1);
    const stub = cyl(R, 0.09, 0.09, 2.6, "#8a5a2c", 25.2, 2.0, MILL_AT[2]);
    stub.rotation.x = Math.PI / 2;
    for (let i = 0; i < 4; i++) {
      box(R, 0.62, 0.5, 0.62, "#d8c491", 17.5 + (i % 2) * 0.75, 0.25 + Math.floor(i / 2) * 0.5, -51.5, "wheelSackPile");
    }
    const sackM = lam("wheelSack", () => ({ color: "#d8c491" }));
    for (let i = 0; i < 2; i++) {
      const s = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.48, 0.55), sackM);
      s.castShadow = true; R.add(s); this.sacks.push(s);
    }

    // ---------- the long road between villages (S11) ----------
    box(R, 150, 0.05, 4.5, "#b99a67", -5, 0.025, -2, "wheelPath");
    const bridge = box(R, 16.5, 0.35, 4.2, "#8a5a2c", 34, 0.3, -2, "wheelBridge");
    bridge.castShadow = true;
    for (const [vx, vz, ry, seed] of [[52, 6, -Math.PI / 2, 21], [56, -9, Math.PI, 22], [47, -13, 0.4, 23],
                                      [-55, 5, Math.PI / 2, 24], [-59, -10, 0, 25], [-51, -14, -0.4, 26]] as [number, number, number, number][]) {
      const h = makeHouse({ seed, windows: "mixed" });
      h.position.set(vx, 0, vz); h.rotation.y = ry; R.add(h);
    }
    const rk = rocks({ n: 6, seed: 4 }); rk.position.set(-2, 0, 9); R.add(rk);
    const rk2 = rocks({ n: 4, seed: 9 }); rk2.position.set(14, 0, -11); R.add(rk2);
    for (let i = 0; i < 9; i++) {
      const tr = i % 2 ? pineTree(6, {}) : leafyTree(kit, 5.5, 30 + i);
      tr?.position.set(-58 + i * 13, 0, i % 2 ? 7.5 : -12.5); if (tr) R.add(tr);
    }
    for (let i = 0; i < 5; i++) {
      const tr = leafyTree(kit, 6, 50 + i); tr?.position.set(-44 + i * 17, 0, 52 + (i % 2) * 9); if (tr) R.add(tr);
    }
  }

  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  private linkRope(rope: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3) {
    const d = new THREE.Vector3().subVectors(b, a);
    const len = d.length();
    rope.position.copy(a).addScaledVector(d, 0.5);
    rope.scale.set(1, len, 1);
    rope.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  }

  update(f: number, cam: THREE.OrthographicCamera, scene: THREE.Scene) {
    const t = f / FPS, L = LIGHTS.day, K = LOOK.day;
    const shot = shotAt(f).id;
    // ---- iso camera: target + frustum height only ----
    const { t: ct, hh } = camAt(f);
    this.target.set(ct[0], ct[1], ct[2]);
    cam.position.copy(this.target).addScaledVector(ISO_DIR, 300);
    cam.up.set(0, 1, 0);
    cam.lookAt(this.target);
    cam.left = -hh * ASPECT; cam.right = hh * ASPECT; cam.top = hh; cam.bottom = -hh;
    cam.near = 50; cam.far = 1600;
    cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    cam.layers.enable(NOINK);
    // ---- day light rig (Showcase pattern, centred on the target) ----
    const fwd = new THREE.Vector3(); cam.getWorldDirection(fwd);
    const az = THREE.MathUtils.degToRad(L.az), el = THREE.MathUtils.degToRad(L.el);
    const hx = fwd.x * Math.cos(az) - fwd.z * Math.sin(az), hz = fwd.z * Math.cos(az) + fwd.x * Math.sin(az);
    const sunDir = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    const Rr = 26;
    this.sun.position.copy(this.target).addScaledVector(sunDir, 160); this.sun.target.position.copy(this.target);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 380; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    this.fill.intensity = 0;
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((hex, i) => { untone(hex, su["c" + i].value); });
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    scene.fog = this.fog; scene.background = null;
    // sun sprite: parked high in most shots; in S8 it arcs across the sky
    const sunDirSpr = shot === 8
      ? new THREE.Vector3(Math.sin(-0.85 + 1.7 * ((f - 1893) / 323)) * 0.85, 0.62, -0.5).normalize()
      : new THREE.Vector3(0.55, 0.72, -0.42).normalize();
    const sp = new THREE.Vector3().copy(cam.position).addScaledVector(sunDirSpr, 880);
    this.sunSpr.disc.position.copy(sp); this.sunSpr.halo.position.copy(sp);
    // ortho: sprite scale is in world units — a ~5-unit sun against a
    // 14-38-unit frustum, not a perspective-sized disc
    this.sunSpr.disc.scale.set(5, 5, 1); this.sunSpr.halo.scale.set(13, 13, 1);
    // ---- traffic (S1 only — in S10 the same streets stand empty) ----
    this.vehicles.visible = f < 250;
    if (this.vehicles.visible) {
      this.carRigs.forEach((rig, i) => {
        const { p, rotY } = carPos(i, f);
        rig.group.position.set(p[0], 0.06, p[2]); rig.group.rotation.y = rotY;
        rig.wheels.forEach((w) => { w.rotation.z -= [0.34, 0.30, 0.27][i] / 0.36; });
      });
      this.motorRigs.forEach((rig, i) => {
        const { p, rotY } = motorPos(i, f);
        rig.group.position.set(p[0], 0.06, p[2]); rig.group.rotation.y = rotY;
        rig.wheels.forEach((w) => { w.rotation.z -= [0.38, 0.42][i] / 0.3; });
      });
    }
    // ---- the potter's wheel spins in S2; in S3 the table stands bare ----
    this.discGroup.visible = f >= 250 && f < 550;
    if (this.discGroup.visible) this.discGroup.rotation.y = f * 0.12;
    // ---- the hero disc appears for the closing beats ----
    this.heroDisc.visible = f >= 3144;
    if (this.heroDisc.visible) {
      (this.heroGlow.material as THREE.SpriteMaterial).opacity = 0.45 + 0.16 * Math.sin(f * 0.09);
    }
    // ---- boats drift the river ----
    this.boats.forEach((b, i) => {
      const { p, dir } = boatPos(i, f);
      b.position.set(p[0], p[1], p[2]);
      b.rotation.y = dir === 1 ? Math.PI / 2 : -Math.PI / 2;
      b.rotation.z = Math.sin(f * 0.05 + i * 2) * 0.02;
    });
    // ---- sledges + their loads ----
    this.sledges.forEach((s, i) => {
      const { z, dir } = sledgePos(i, f);
      s.position.set(24.5, 0, z); s.rotation.y = dir === 1 ? 0 : Math.PI;
    });
    // ---- construction: block rides the ramp, ropes follow ----
    const bp = blockPos(f);
    this.block.position.set(bp[0], bp[1], bp[2]);
    const handL = new THREE.Vector3(-5.5, 1.6 + 1.25, 58.7);
    const handR = new THREE.Vector3(-2.5, 1.6 + 1.25, 58.7);
    this.linkRope(this.ropes[0], new THREE.Vector3(bp[0] - 0.5, bp[1] + 0.85, bp[2]), handL);
    this.linkRope(this.ropes[1], new THREE.Vector3(bp[0] + 0.5, bp[1] + 0.85, bp[2]), handR);
    // ---- porter crates ride on backs (plaza S4/S5, city S10, journey S11) ----
    const crateFor = (idx: number, p: [number, number, number], on: boolean) => {
      const c = this.crates[idx];
      c.visible = on;
      if (on) c.position.set(p[0] - 0.2, p[1] + 1.14, p[2] - 0.2);
    };
    for (let i = 0; i < 5; i++) crateFor(i, plazaPorterPos(i, f), shot === 4 || (shot === 5 && i >= 1 && i <= 3));
    for (let i = 0; i < 6; i++) crateFor(5 + i, cityPorterPos(i, f), shot === 10);
    crateFor(11, journeyPorterPos(f), shot === 11);
    // ---- mill sacks ----
    this.sacks.forEach((s, k) => {
      const p = millWorkerPos(k, f);
      s.visible = shot === 9;
      s.position.set(p[0], p[1] + 1.02, p[2]);
    });
    // ---- cast ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = stageWheel(t, { pos: cam.position, right }, f);
    let ai = 0;
    const used: Actor[] = [];
    for (const p of st.places) {
      const sc2 = p.scale ?? 1;
      const a = this.actor(ai++);
      const [w, h, k] = p.size ?? [300, 500, 0.5];
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      a.mesh.scale.set(p.mirror ? -sc2 : sc2, sc2, sc2);
      if (a.mat.emissiveMap) a.mat.emissive.set("#fff0eb");
      a.mesh.castShadow = L.actorShadow;
      used.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    let fi = 0;
    const fused: Fx[] = [];
    for (const p of st.fx) {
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
    return this.target;
  }
}
