// Library showcase: ONE night street scene built purely from src/library
// assets (nightBlackoutSet + makeCar + characters.ts cast) with a slow camera
// push-in. 90 frames @30fps, silent. Proves the library end-to-end in the
// standard composition contract (ThreeCanvas via useVideoConfig, InkPass /
// LensBlur / Bloom / NEUTRAL grade post chain, lights preset "night").
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, continueRender, delayRender, getInputProps, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { loadKit } from "../videos/bridge/world";
import { InkPass, noInkFallback } from "../videos/bridge/ink";
import { LensBlur, GrainEffect } from "../videos/bridge/lensblur";
import { GradeEffect, GRADES, GRADE_STRENGTH } from "../videos/bridge/grade";
import { Kit, V } from "../videos/bridge/build";
import { LIGHTS, LOOK } from "../videos/bridge/lights";
import { TONE, CHAR, untone } from "../videos/bridge/shade";
import { NOINK } from "../videos/bridge/ink";
import { Pool, Actor, Fx, Place, Stage, CamInfo } from "../videos/bridge/cast";
import { bodyFront, fxContact, FrontOpts, Pen } from "../videos/bridge/toon";
import { buildCity, WorldBuild, CityAnchors } from "./worlds";
import { QUALITY } from "./quality";
import { MASCOT_WHO, PETUGAS_PLN_WHO, SISWA_SD_WHO, Who } from "./characters";

export const SHOWCASE_FRAMES = 30;
const FPS = 30;

// ---- mini cast staging (the per-video cast.ts pattern, standing poses only) ----
const q = (v: number, n = 120) => Math.round(v * n) / n;
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));
const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const tier = (d: number): [number, number, number] =>
  d < 3.2 ? [1800, 3000, 3.0] : d < 6.5 ? [1080, 1800, 1.8] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4];
const SUN2 = new THREE.Vector3(0.5, 0.75, -0.4).normalize();
const light2D = (cam: CamInfo, mirror: boolean) => {
  const sx = SUN2.dot(cam.right) * (mirror ? -1 : 1), sy = -SUN2.y;
  return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
};
const LID = [0.5, 1, 1, 0.5];
const lidAt = (t: number, i: number) => {
  const f = Math.round(t * FPS);
  let s = Math.round(-60 * hh(i, 9));
  for (let n = 0; s <= f && n < 400; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    s += Math.round(15 + 54 * hh(i * 31 + n, 13));
  }
  return 0;
};
const tmpV = new THREE.Vector3();
const personP = (cam: CamInfo, who: Who, x: number, y: number, z: number, fo: FrontOpts, scale = 1): Place => {
  const d = cam.pos.distanceTo(tmpV.set(x, y + 1.2, z)) / scale;
  const [w, h, k] = tier(d);
  const f2: FrontOpts = { ...fo, light: light2D(cam, false), seed: who.seed };
  return { key: `F|${who.okey}|${fkey(f2)}`, x, y, z, scale, draw: (p: Pen) => bodyFront(p, who.o, f2), size: [w, h, k] };
};
const stand = (out: Stage, cam: CamInfo, who: Who, x: number, y: number, z: number, fo: FrontOpts, scale = 1) => {
  out.places.push(personP(cam, who, x, y, z, { mode: "stand", ...fo }, scale));
  out.fx.push({ key: "blob|contact|#20242e", cw: 128, ch: 128, draw: (p) => fxContact(p, "#20242e"), x, y: y + 0.02, z, w: 0.55 * scale, h: 0.42 * scale, flat: true, rot: 0.4 });
};
const stageShowcase = (t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  stand(out, cam, MASCOT_WHO, -13, 0, 11.2, { expr: "smile", blink: lidAt(t, 3), look: 0 });
  stand(out, cam, PETUGAS_PLN_WHO, 1.6, 0, 13.2, { expr: "stern", blink: lidAt(t, 21), look: 1 });
  stand(out, cam, SISWA_SD_WHO, 8, 0, 16.2, { expr: "grin", blink: lidAt(t, 7), look: -1, wave: q(Math.sin(t * 7), 30) });
  return out;
};

// ---- the world: library set + parked car + moon/stars + night rig ----
const CAM_A = new THREE.Vector3(67, 75.5, 78), CAM_B = new THREE.Vector3(67, 75.5, 78);
const LOOK_AT = new THREE.Vector3(-8, 0.5, 3);

class ShowcaseWorld {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight; private fill: THREE.DirectionalLight;
  private skyMat: THREE.ShaderMaterial; private sky: THREE.Mesh;
  private fog = new THREE.Fog("#b8d0ec", 30, 300);
  private city: WorldBuild<CityAnchors>;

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
    this.city = buildCity({ kit, seed: 7 });
    R.add(this.city.group);
    this.hemi = new THREE.HemisphereLight("#aebfdf", "#1a2030", 0.34);
    this.sun = new THREE.DirectionalLight("#cfe0ff", 1.15);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(QUALITY.shadowMapSize, QUALITY.shadowMapSize);
    this.fill = new THREE.DirectionalLight("#9fb8ff", 0.2);
    R.add(this.hemi, this.sun, this.sun.target, this.fill, this.fill.target);
  }

  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, L = LIGHTS.day, K = LOOK.day;
    const u = Math.min(1, f / (SHOWCASE_FRAMES - 1)), s = u * u * (3 - 2 * u);
    cam.position.lerpVectors(CAM_A, CAM_B, s);
    cam.up.set(0, 1, 0); cam.lookAt(LOOK_AT);
    cam.fov = 40; cam.near = 0.2; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    cam.layers.enable(NOINK);
    // night light rig (camera-relative sun, frozen az/el from the preset)
    const fwd = new THREE.Vector3(); cam.getWorldDirection(fwd);
    const az = THREE.MathUtils.degToRad(L.az), el = THREE.MathUtils.degToRad(L.el);
    const hx = fwd.x * Math.cos(az) - fwd.z * Math.sin(az), hz = fwd.z * Math.cos(az) + fwd.x * Math.sin(az);
    const sunDir = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    const Rr = 24;
    this.sun.position.copy(LOOK_AT).addScaledVector(sunDir, 160); this.sun.target.position.copy(LOOK_AT);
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
    untone(L.fog, this.fog.color);
    this.fog.near = L.fogNear; this.fog.far = L.fogFar;
    scene.fog = this.fog; scene.background = null;
    this.city.update?.(f);
    // cast
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = stageShowcase(t, { pos: cam.position, right });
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
    return LOOK_AT;
  }
}

// ---- composition shell (Blackout.tsx's post chain) ----
type PostToggles = { ink: boolean; lens: boolean; pre: boolean; bloom: boolean; grade: boolean; grain: boolean };
const toggles = (): PostToggles => ({ ink: true, lens: true, pre: true, bloom: true, grade: true, grain: false, ...((getInputProps() as { post?: Partial<PostToggles> }).post ?? {}) });

const makeBloom = () => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.5, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6 });
  const mip = b.mipmapBlurPass;
  const setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};

const fwd = new THREE.Vector3(), fpt = new THREE.Vector3();

const useKit = () => {
  const [kit, setKit] = useState<Kit | null>(null);
  const [handle] = useState(() => delayRender("showcase kit"));
  useEffect(() => { loadKit().then((k) => { setKit(k); continueRender(handle); }); }, [handle]);
  return kit;
};

const Inner: React.FC<{ kit: Kit }> = ({ kit }) => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();
  const set = useThree((s) => s.set);
  // ISOMETRIC LOCK: true orthographic camera on the (1,1,1) axis — parallel
  // lines, no vanishing point. Frustum: 34 world units tall, aspect-wide.
  const ortho = useMemo(() => {
    const o = new THREE.OrthographicCamera(-30.2, 30.2, 17, -17, 0.1, 1500);
    o.position.copy(CAM_A);
    o.lookAt(LOOK_AT);
    o.updateProjectionMatrix();
    return o;
  }, []);
  useEffect(() => { set({ camera: ortho }); }, [ortho, set]);
  const world = useMemo(() => new ShowcaseWorld(kit), [kit]);
  const on = useMemo(() => ({ ...toggles(), ink: false, lens: false, pre: false, bloom: false }), []);
  const fx = useMemo(() => ({
    ink: new InkPass(scene, camera as THREE.PerspectiveCamera),
    lens: new LensBlur({ maxCoC: 24, nearScale: 1.2 }),
    bloom: makeBloom(),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
    grade: new GradeEffect(GRADES.day, GRADE_STRENGTH.day),
    grain: new GrainEffect({ amount: 0.025, cellPx: 1.5 }),
  }), [camera, scene]);
  useEffect(() => () => { try { fx.ink.dispose?.(); } catch { /* unmount */ } }, [fx]);
  const post = useMemo(() => (
    <EffectComposer multisampling={QUALITY.msaa}>
      {on.ink ? <primitive object={fx.ink} dispose={null} /> : null}
      {on.lens && on.pre ? <primitive object={fx.lens.pre} dispose={null} /> : null}
      {on.lens ? <primitive object={fx.lens.main} dispose={null} /> : null}
      {on.bloom ? <primitive object={fx.bloom} dispose={null} /> : null}
      <primitive object={fx.tone} dispose={null} />
      {on.grade ? <primitive object={fx.grade} dispose={null} /> : null}
      {on.grain ? <primitive object={fx.grain} dispose={null} /> : null}
    </EffectComposer>
  ), [fx, on]);
  const cam = camera as THREE.PerspectiveCamera;
  world.update(f, cam, scene);
  // the iso camera sits ±130 units out — push the day fog far beyond the city
  // or the whole frame veils over (fog near/far are tuned for close cameras)
  if (scene.fog instanceof THREE.Fog) { scene.fog.near = 600; scene.fog.far = 1600; }
  noInkFallback(world.root);
  cam.getWorldDirection(fwd);
  fpt.copy(LOOK_AT);
  fx.lens.focus = Math.max(0.3, fpt.sub(cam.position).dot(fwd));
  fx.lens.cInf = 24;
  fx.grain.seed = f;
  return (
    <>
      <primitive object={world.root} dispose={null} />
      {post}
    </>
  );
};

const dprOverride = () => (getInputProps() as { post?: { dpr?: number } }).post?.dpr;

export const IsoView: React.FC = () => {
  const kit = useKit();
  const { width, height } = useVideoConfig();
  if (!kit) return null;
  return (
    <AbsoluteFill style={{ background: "#b8d0ec" }}>
      <ThreeCanvas width={width} height={height} {...(dprOverride() ? { dpr: dprOverride() } : {})} shadows="soft" gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
        camera={{ fov: 40, near: 0.2, far: 1500 }}>
        <Inner kit={kit} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
