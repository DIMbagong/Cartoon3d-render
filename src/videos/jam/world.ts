// The isometric phantom-jam diorama: a ring road (the Sugiyama experiment)
// with 22 library cars driven by the precomputed traffic sim (sim.ts), a
// straight highway slab for the close-up brake-cascade shots, and a corner
// of the library city pushed to the far side as backdrop. Diagram layers
// the narration names: the red wave-zone sector, backward chevron arrow,
// red distance bars, the hero's green gap zone and its radar cone. Camera
// is a TRUE orthographic on the (1,1,1) axis; shots differ only by where
// the lookAt target slides and how tall the frustum is.
import * as THREE from "three";
import { Kit, lam } from "../bridge/build";
import { LIGHTS, LOOK } from "../bridge/lights";
import { TONE, CHAR, untone } from "../bridge/shade";
import { NOINK } from "../bridge/ink";
import { makeCar, CarRig } from "../../library/vehicles";
import { makeHouse } from "../../library/houses";
import { pineTree, leafyTree } from "../../library/nature";
import { hashRnd, radialTex } from "../../library/util";
import { TOTAL, SHOTS, shotAt, smooth, S7_A, S7_B, S9_A, S9_B, S11_A, S11_B } from "./story";
import { simulateJam, JamSim, RING_R, RING_N, CAR_LEN, HERO, STR_N, STR_Z, heroKAt } from "./sim";

const ISO_DIR = new THREE.Vector3(1, 1, 1).normalize();
const yawForHeading = (hx: number, hz: number) => Math.atan2(-hz, hx);
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

const RING_COLS = ["#d94f30", "#1668d6", "#f2a03c", "#57a639", "#7a4fd0", "#1a9aaa", "#e86a92", "#3f6fb5",
  "#e2453c", "#2e9e6b", "#c94f7c", "#4a6fa5", "#d97c2b", "#5b8c5a", "#8856c9", "#27918f",
  "#b03a5b", "#6a994e", "#4361ee", "#e07a3f", "#3a86a8", "#946846"];
const HERO_COL = "#ffcf1f";
const STR_COLS = ["#1668d6", "#d94f30", "#57a639", "#f2a03c", "#7a4fd0", "#1a9aaa", "#e86a92", "#3f6fb5", "#e2453c", "#2e9e6b"];

type CarUnit = { rig: CarRig; brake: THREE.Sprite; brakeMat: THREE.SpriteMaterial };

export class World {
  root = new THREE.Group();
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight; private fill: THREE.DirectionalLight;
  private fog = new THREE.Fog("#a8cdf0", 600, 1600);
  private bg = new THREE.Color();
  private sim: JamSim;
  private ringCars: CarUnit[] = [];
  private strCars: CarUnit[] = [];
  private ringWheel: Float32Array;
  private strWheel: Float32Array;
  private camTX: Float32Array; private camTZ: Float32Array; private camHH: Float32Array;
  private waveSector: THREE.Mesh; private waveSectorMat: THREE.MeshBasicMaterial;
  private chevrons: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial }[] = [];
  private bars: { grp: THREE.Group; bar: THREE.Mesh; tickA: THREE.Mesh; tickB: THREE.Mesh; mat: THREE.MeshBasicMaterial }[] = [];
  private gapZone: THREE.Mesh; private gapZoneMat: THREE.MeshBasicMaterial;
  private heroRing: THREE.Mesh; private heroRingMat: THREE.MeshBasicMaterial;
  private radarGrp: THREE.Group; private radarMat: THREE.MeshBasicMaterial;
  private target = new THREE.Vector3();

  constructor(kit: Kit) {
    const R = this.root;
    this.sim = simulateJam();
    // ---------- ground ----------
    const grass = new THREE.Mesh(new THREE.BoxGeometry(360, 1, 280), lam("jamGrass", () => ({ color: "#79a45a" })));
    grass.position.set(0, -0.5, -10); grass.receiveShadow = true; R.add(grass);
    const fieldMats = [lam("jamFieldA", () => ({ color: "#6d9a4e" })), lam("jamFieldB", () => ({ color: "#86b364" }))];
    const fieldSpots: [number, number, number, number][] = [
      [105, -75, 60, 40], [-110, -70, 55, 38], [115, 30, 50, 30], [-118, 55, 46, 30], [30, -95, 70, 26], [-40, 100, 80, 24],
    ];
    fieldSpots.forEach(([x, z, w, d], i) => {
      const fld = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, d), fieldMats[i % 2]);
      fld.position.set(x, 0.025, z); fld.receiveShadow = true;
      R.add(fld);
    });
    // ---------- ring road ----------
    const shoulder = new THREE.Mesh(new THREE.RingGeometry(17.6, 32.4, 96), lam("jamShoulder", () => ({ color: "#8f979e" })));
    shoulder.rotation.x = -Math.PI / 2; shoulder.position.y = 0.02; shoulder.receiveShadow = true; R.add(shoulder);
    const asphalt = new THREE.Mesh(new THREE.RingGeometry(19, 31, 96), lam("jamAsphalt", () => ({ color: "#596069" })));
    asphalt.rotation.x = -Math.PI / 2; asphalt.position.y = 0.04; asphalt.receiveShadow = true; R.add(asphalt);
    const edgeM = lam("jamEdge", () => ({ color: "#dfe3e6" }));
    for (const [ri, ro] of [[19.05, 19.35], [30.65, 30.95]] as const) {
      const e = new THREE.Mesh(new THREE.RingGeometry(ri, ro, 96), edgeM);
      e.rotation.x = -Math.PI / 2; e.position.y = 0.055; R.add(e);
    }
    const dashM = lam("jamDash", () => ({ color: "#e8e8e2" }));
    for (let i = 0; i < 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      const d = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.02, 0.3), dashM);
      d.position.set(RING_R * Math.cos(a), 0.06, RING_R * Math.sin(a));
      d.rotation.y = yawForHeading(-Math.sin(a), Math.cos(a));
      R.add(d);
    }
    // infield: lighter disc, a small house and trees at the centre
    const infield = new THREE.Mesh(new THREE.CircleGeometry(17.6, 64), lam("jamInfield", () => ({ color: "#83ad60" })));
    infield.rotation.x = -Math.PI / 2; infield.position.y = 0.03; infield.receiveShadow = true; R.add(infield);
    const hut = makeHouse({ seed: 5 });
    hut.position.set(-3.5, 0, -4.5); hut.rotation.y = 0.7; hut.scale.setScalar(0.8); R.add(hut);
    for (const [x, z, h] of [[5, 3, 5.5], [-8, 6, 4.5], [7, -8, 6], [-1, 10, 4]] as const) {
      const tr = pineTree(h);
      tr.position.set(x, 0, z); R.add(tr);
    }
    // ---------- straight highway ----------
    const road = new THREE.Mesh(new THREE.BoxGeometry(230, 0.06, 11), lam("jamRoad", () => ({ color: "#596069" })));
    road.position.set(0, 0.03, 60); road.receiveShadow = true; R.add(road);
    const roadEdgeM = lam("jamRoadEdge", () => ({ color: "#dfe3e6" }));
    for (const dz of [55.1, 64.9]) {
      const e = new THREE.Mesh(new THREE.BoxGeometry(230, 0.02, 0.35), roadEdgeM);
      e.position.set(0, 0.07, dz); R.add(e);
    }
    for (let i = 0; i < 34; i++) {
      const d = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.02, 0.32), dashM);
      d.position.set(-108 + i * 6.5, 0.07, 60); R.add(d);
    }
    // ---------- city backdrop (far north-west corner) ----------
    const houseSpots: [number, number, number, number][] = [
      [-56, -36, 0.4, 2], [-68, -14, 0.9, 5], [-48, -60, -0.3, 8], [-74, -44, 0.2, 11],
      [-38, -76, 1.2, 14], [-64, 26, 0.5, 17], [-76, 46, 1.0, 20], [-30, -92, 0.1, 23],
    ];
    houseSpots.forEach(([x, z, ry, seed]) => {
      const h = makeHouse({ seed });
      h.position.set(x, 0, z); h.rotation.y = ry;
      R.add(h);
    });
    for (let i = 0; i < 14; i++) {
      const tr = i % 3 === 0 ? leafyTree(kit, 5 + hashRnd(i, 41) * 2, i * 7 + 3) : pineTree(4.5 + hashRnd(i, 41) * 2.5);
      if (!tr) continue;
      tr.position.set(-95 + hashRnd(i, 42) * 190, 0, -100 + hashRnd(i, 43) * 55);
      if (Math.abs(tr.position.x) < 40 && tr.position.z > -60) tr.position.z -= 45;
      R.add(tr);
    }
    // ---------- cars ----------
    const brakeTex = radialTex("jamBrake", "rgba(255,80,55,1)", "rgba(255,80,55,0)");
    const mkUnit = (bodyCol: string, cabinCol?: string, scale = 1): CarUnit => {
      const rig = makeCar({ bodyCol, cabinCol, scale });
      rig.group.rotation.order = "YXZ";
      const brakeMat = new THREE.SpriteMaterial({ map: brakeTex, color: "#ff7a5c", transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
      const brake = new THREE.Sprite(brakeMat);
      brake.scale.set(1.2, 0.8, 1);
      R.add(rig.group, brake);
      return { rig, brake, brakeMat };
    };
    for (let i = 0; i < RING_N; i++) {
      const u = i === HERO ? mkUnit(HERO_COL, "#8a6d1f", 1.06) : mkUnit(RING_COLS[i]);
      u.rig.group.position.y = 0.06;
      this.ringCars.push(u);
    }
    for (let i = 0; i < STR_N; i++) {
      const u = mkUnit(STR_COLS[i]);
      u.rig.group.position.y = 0.06;
      this.strCars.push(u);
    }
    // wheel spin: cumulative ∫v dt / wheel radius, from the sim speeds
    this.ringWheel = new Float32Array(TOTAL * RING_N);
    this.strWheel = new Float32Array(TOTAL * STR_N);
    for (let i = 0; i < RING_N; i++) {
      let a = 0;
      for (let f = 0; f < TOTAL; f++) { a += (this.sim.ringV[f * RING_N + i] / 30) / 0.37; this.ringWheel[f * RING_N + i] = a; }
    }
    for (let i = 0; i < STR_N; i++) {
      let a = 0;
      for (let f = 0; f < TOTAL; f++) { a += (this.sim.strV[f * STR_N + i] / 30) / 0.37; this.strWheel[f * STR_N + i] = a; }
    }
    // ---------- diagram layers ----------
    // red wave-zone sector, baked centred on angle 0; rotation.y = -wa centres it on the wave
    const sectorGeo = new THREE.RingGeometry(19.4, 30.6, 64, 1, -0.95, 1.9);
    sectorGeo.rotateX(-Math.PI / 2);
    this.waveSectorMat = new THREE.MeshBasicMaterial({ color: "#ff4030", transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, fog: false });
    this.waveSector = new THREE.Mesh(sectorGeo, this.waveSectorMat);
    this.waveSector.position.y = 0.08;
    R.add(this.waveSector);
    // backward chevron arrow (S7)
    const chevShape = new THREE.Shape();
    chevShape.moveTo(-1.15, -1.3); chevShape.lineTo(0.35, 0); chevShape.lineTo(-1.15, 1.3); chevShape.lineTo(-0.5, 0); chevShape.closePath();
    const chevGeo = new THREE.ExtrudeGeometry(chevShape, { depth: 0.22, bevelEnabled: false });
    chevGeo.rotateX(-Math.PI / 2);
    for (let k = 0; k < 6; k++) {
      const mat = new THREE.MeshBasicMaterial({ color: "#ffb020", transparent: true, opacity: 0, depthWrite: false, fog: false });
      const mesh = new THREE.Mesh(chevGeo, mat);
      mesh.scale.setScalar(1.3);
      R.add(mesh);
      this.chevrons.push({ mesh, mat });
    }
    // red distance bars (S9): a dimension line floated ABOVE each tight
    // gap, with end ticks — at gap scale the bar itself is centimetres
    // long, so it has to live over the roofs to be readable at all
    const barGeo = new THREE.BoxGeometry(1, 0.26, 0.7);
    const tickGeo = new THREE.BoxGeometry(0.2, 0.6, 0.7);
    for (let i = 0; i < RING_N; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: "#ff3b30", transparent: true, opacity: 0, depthWrite: false, fog: false });
      const grp = new THREE.Group();
      const bar = new THREE.Mesh(barGeo, mat); bar.position.y = 2.02;
      const tickA = new THREE.Mesh(tickGeo, mat); tickA.position.y = 1.8;
      const tickB = new THREE.Mesh(tickGeo, mat); tickB.position.y = 1.8;
      grp.add(bar, tickA, tickB);
      R.add(grp);
      this.bars.push({ grp, bar, tickA, tickB, mat });
    }
    // hero green gap zone + marker ring
    this.gapZoneMat = new THREE.MeshBasicMaterial({ color: "#2fe07a", transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, fog: false });
    this.gapZone = new THREE.Mesh(new THREE.BoxGeometry(1, 0.1, 10.8), this.gapZoneMat);
    this.gapZone.position.y = 0.07;
    R.add(this.gapZone);
    const heroRingGeo = new THREE.RingGeometry(2.7, 3.15, 40);
    heroRingGeo.rotateX(-Math.PI / 2);
    this.heroRingMat = new THREE.MeshBasicMaterial({ color: "#2fe07a", transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, fog: false });
    this.heroRing = new THREE.Mesh(heroRingGeo, this.heroRingMat);
    this.heroRing.position.y = 0.09;
    R.add(this.heroRing);
    // radar cone (S11): apex at the hero's nose, opening forward
    const coneGeo = new THREE.ConeGeometry(4.4, 11, 24, 1, true);
    coneGeo.rotateZ(Math.PI / 2);
    coneGeo.translate(5.5 + 1.9, 0, 0);
    this.radarMat = new THREE.MeshBasicMaterial({ color: "#57d7ff", transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false });
    const cone = new THREE.Mesh(coneGeo, this.radarMat);
    this.radarGrp = new THREE.Group();
    this.radarGrp.add(cone);
    R.add(this.radarGrp);
    // ---------- camera path (desired per shot, then box-blur smoothed) ----------
    const rawTX = new Float32Array(TOTAL), rawTZ = new Float32Array(TOTAL), rawHH = new Float32Array(TOTAL);
    for (let f = 0; f < TOTAL; f++) {
      const s = shotAt(f);
      let tx = 0, tz = 0, hh = s.hh;
      if (s.mode === "straight") { tx = this.sim.strX[f * STR_N] + (s.leadOff ?? -14); tz = STR_Z; }
      else if (s.mode === "wave") {
        const wa = this.sim.waveAngle[f] + (s.angOff ?? 0), k = s.follow ?? 0.6;
        tx = RING_R * Math.cos(wa) * k; tz = RING_R * Math.sin(wa) * k;
      } else if (s.mode === "hero") {
        const th = this.sim.ringTheta[f * RING_N + HERO], k = s.follow ?? 0.8;
        tx = RING_R * Math.cos(th) * k; tz = RING_R * Math.sin(th) * k;
      } else if (s.mode === "wide") {
        tz = 2; hh = s.hh + ((s.hh1 ?? s.hh) - s.hh) * ((f - s.a) / Math.max(1, s.b - s.a));
      }
      rawTX[f] = tx; rawTZ[f] = tz; rawHH[f] = hh;
    }
    const blur = (arr: Float32Array, radius: number, passes: number) => {
      let cur = Float32Array.from(arr);
      for (let p = 0; p < passes; p++) {
        const out = new Float32Array(cur.length);
        for (let i = 0; i < cur.length; i++) {
          let sum = 0, n = 0;
          for (let k = -radius; k <= radius; k++) {
            const j = i + k;
            if (j >= 0 && j < cur.length) { sum += cur[j]; n++; }
          }
          out[i] = sum / n;
        }
        cur = out;
      }
      return cur;
    };
    this.camTX = blur(rawTX, 16, 2);
    this.camTZ = blur(rawTZ, 16, 2);
    this.camHH = blur(rawHH, 16, 2);
    // ---------- lights ----------
    this.hemi = new THREE.HemisphereLight("#dcecff", "#b49a78", 0.55);
    this.sun = new THREE.DirectionalLight("#fff3e0", 2.8);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.fill = new THREE.DirectionalLight("#9fb8ff", 0.2);
    R.add(this.hemi, this.sun, this.sun.target, this.fill, this.fill.target);
    untone("#a8cdf0", this.bg);
    untone("#a8cdf0", this.fog.color);
    void SHOTS;
  }

  private placeCar(u: CarUnit, x: number, z: number, hx: number, hz: number, brake: number, wheelAng: number) {
    u.rig.group.position.x = x;
    u.rig.group.position.z = z;
    u.rig.group.rotation.y = yawForHeading(hx, hz);
    u.rig.group.rotation.z = -brake * 0.045; // nose dive under braking
    for (const w of u.rig.wheels) w.rotation.z = -wheelAng;
    u.brake.position.set(x - hx * 1.95, 0.78, z - hz * 1.95);
    const s = 1.1 + brake * 2.4;
    u.brake.scale.set(s, s * 0.7, 1);
    u.brakeMat.opacity = brake * 0.9;
  }

  update(f: number, cam: THREE.OrthographicCamera, scene: THREE.Scene) {
    const L = LIGHTS.day, K = LOOK.day;
    const sim = this.sim;
    const target = this.target.set(this.camTX[f], 0, this.camTZ[f]);
    const hh = this.camHH[f];
    // ---- isometric camera: fixed (1,1,1) direction, sliding target ----
    cam.position.copy(target).addScaledVector(ISO_DIR, 300);
    cam.up.set(0, 1, 0);
    cam.lookAt(target);
    const aspect = 16 / 9;
    cam.left = -hh * aspect; cam.right = hh * aspect; cam.top = hh; cam.bottom = -hh;
    cam.near = 50; cam.far = 800;
    cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    cam.layers.enable(NOINK); // noInkFallback parks every depthWrite:false mesh there
    // ---- day light rig (planes pattern, sun centred on the target) ----
    const fwd = new THREE.Vector3(); cam.getWorldDirection(fwd);
    const az = THREE.MathUtils.degToRad(L.az), el = THREE.MathUtils.degToRad(L.el);
    const hx = fwd.x * Math.cos(az) - fwd.z * Math.sin(az), hz = fwd.z * Math.cos(az) + fwd.x * Math.sin(az);
    const sunDir = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    const Rr = 62;
    this.sun.position.copy(target).addScaledVector(sunDir, 170); this.sun.target.position.copy(target);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 420; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    this.fill.intensity = 0;
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    scene.fog = this.fog;
    scene.background = this.bg;
    // ---- ring cars ----
    const wa = sim.waveAngle[f], depth = sim.waveDepth[f];
    for (let i = 0; i < RING_N; i++) {
      const th = sim.ringTheta[f * RING_N + i];
      const x = RING_R * Math.cos(th), z = RING_R * Math.sin(th);
      this.placeCar(this.ringCars[i], x, z, -Math.sin(th), Math.cos(th),
        sim.ringBrake[f * RING_N + i], this.ringWheel[f * RING_N + i]);
    }
    // ---- straight cars ----
    for (let i = 0; i < STR_N; i++) {
      this.placeCar(this.strCars[i], sim.strX[f * STR_N + i], STR_Z, 1, 0,
        sim.strBrake[f * STR_N + i], this.strWheel[f * STR_N + i]);
    }
    // ---- wave zone sector ----
    this.waveSector.rotation.y = -wa;
    this.waveSectorMat.opacity = depth * (0.26 + 0.05 * Math.sin(f * 0.11));
    // ---- chevron arrow (S7) ----
    const s7fade = f >= S7_A && f < S7_B ? Math.min(smooth((f - S7_A) / 25), smooth((S7_B - f) / 25)) : 0;
    for (let k = 0; k < this.chevrons.length; k++) {
      const c = this.chevrons[k];
      if (s7fade <= 0) { c.mat.opacity = 0; continue; }
      const ang = wa - 0.3 - k * 0.22;
      // inner lane (r 21.3): on the asphalt beside the car line — at the
      // cars' own radius the car bodies swallow the chevrons whole
      c.mesh.position.set(21.3 * Math.cos(ang), 0.14, 21.3 * Math.sin(ang));
      c.mesh.rotation.y = yawForHeading(Math.sin(ang), -Math.cos(ang)); // pointing backward, against traffic
      const ph = (((f * 0.045 - k * 0.16) % 1) + 1) % 1;
      c.mat.opacity = s7fade * (0.15 + 0.8 * (1 - Math.abs(ph - 0.5) * 2));
    }
    // ---- red distance bars (S9) ----
    const s9fade = f >= S9_A && f < S9_B ? Math.min(smooth((f - S9_A) / 20), smooth((S9_B - f) / 20)) : 0;
    for (let i = 0; i < RING_N; i++) {
      const bar = this.bars[i];
      if (s9fade <= 0) { bar.mat.opacity = 0; continue; }
      const thI = sim.ringTheta[f * RING_N + i];
      const thL = sim.ringTheta[f * RING_N + ((i + 1) % RING_N)];
      let d = (thL - thI) % (Math.PI * 2); if (d < 0) d += Math.PI * 2;
      const gap = d * RING_R - CAR_LEN;
      const mid = thI + (CAR_LEN / 2 + gap / 2) / RING_R;
      bar.grp.position.set(RING_R * Math.cos(mid), 0, RING_R * Math.sin(mid));
      bar.grp.rotation.y = yawForHeading(-Math.sin(mid), Math.cos(mid));
      const barLen = Math.max(gap, 0.85); // floor so near-zero gaps still read as a marker
      bar.bar.scale.x = barLen;
      bar.tickA.position.x = -barLen / 2;
      bar.tickB.position.x = barLen / 2;
      bar.mat.opacity = s9fade * 0.95 * clamp(1 - gap / 2.2, 0, 1);
    }
    // ---- hero gap zone + ring + radar ----
    const thH = sim.ringTheta[f * RING_N + HERO];
    const hxH = RING_R * Math.cos(thH), hzH = RING_R * Math.sin(thH);
    const thHL = sim.ringTheta[f * RING_N + ((HERO + 1) % RING_N)];
    let dH = (thHL - thH) % (Math.PI * 2); if (dH < 0) dH += Math.PI * 2;
    const gapH = dH * RING_R - CAR_LEN;
    const heroK = heroKAt(f);
    const midH = thH + (CAR_LEN / 2 + gapH / 2) / RING_R;
    this.gapZone.position.x = RING_R * Math.cos(midH);
    this.gapZone.position.z = RING_R * Math.sin(midH);
    this.gapZone.rotation.y = yawForHeading(-Math.sin(midH), Math.cos(midH));
    this.gapZone.scale.x = Math.max(gapH, 0.05);
    this.gapZoneMat.opacity = 0.36 * heroK;
    this.heroRing.position.x = hxH;
    this.heroRing.position.z = hzH;
    this.heroRingMat.opacity = 0.55 * heroK;
    const s11fade = f >= S11_A && f < S11_B ? Math.min(smooth((f - S11_A) / 20), smooth((S11_B - f) / 20)) : 0;
    this.radarGrp.position.set(hxH, 0.85, hzH);
    this.radarGrp.rotation.y = yawForHeading(-Math.sin(thH), Math.cos(thH));
    this.radarMat.opacity = s11fade * (0.13 + 0.04 * Math.sin(f * 0.15));
    return target;
  }
}
