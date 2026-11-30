// The isometric airspace diorama: a grass slab with a small airport corner
// far below, three cruise levels of airliner traffic above it, and the
// diagram layers the narration names — airway ribbons, altitude slabs,
// ADS-B pulse rings, separation boxes and the TCAS divergence. Camera is a
// TRUE orthographic on the (1,1,1) axis; shots differ only by where the
// lookAt target slides and how tall the frustum is (see CAMKEYS).
import * as THREE from "three";
import { Kit, lam } from "../bridge/build";
import { LIGHTS, LOOK } from "../bridge/lights";
import { TONE, CHAR, untone } from "../bridge/shade";
import { NOINK } from "../bridge/ink";
import { makePlane, makeAtcTower, makeCloud } from "../../library/planes";
import { makeHouse } from "../../library/houses";
import { pineTree } from "../../library/nature";
import { hashRnd } from "../../library/util";
import { LEVELS, TOWER_AT, L11_FRAME, LANE_CHANGE_A, LANE_CHANGE_B, smooth, CAMKEYS_VERT, camFromKeys } from "./story";

const ISO_DIR = new THREE.Vector3(1, 1, 1).normalize();
const wrap190 = (v: number) => { const m = (v + 95) % 190; return (m < 0 ? m + 190 : m) - 95; };

// ---------------- camera keys (target + ortho half-height) ----------------
type CamKey = { f: number; t: [number, number, number]; hh: number };
const CAMKEYS: CamKey[] = [
  { f: 0,    t: [0, 18, 0],    hh: 30 },
  { f: 213,  t: [-15, 20, 0],  hh: 26 },
  { f: 300,  t: [25, 20, 0],   hh: 26 },
  { f: 368,  t: [-5, 20, -5],  hh: 24 },
  { f: 736,  t: [0, 21, 0],    hh: 25 },
  { f: 1161, t: [-14, 10, 6],  hh: 17 },
  { f: 1340, t: [-14, 10, 6],  hh: 17 },
  { f: 1407, t: [0, 21, 0],    hh: 24 },
  { f: 1615, t: [0, 22, 0],    hh: 20 },
  { f: 1893, t: [0, 22, 0],    hh: 21 },
  { f: 2322, t: [0, 21, 0],    hh: 24 },
  { f: 2550, t: [0, 16, 0],    hh: 30 },
  { f: 3072, t: [0, 16, 0],    hh: 40 },
];
const camAt = (f: number) => {
  let i = 0;
  while (i < CAMKEYS.length - 2 && f >= CAMKEYS[i + 1].f) i++;
  const a = CAMKEYS[i], b = CAMKEYS[i + 1];
  const u = smooth((f - a.f) / Math.max(1, b.f - a.f));
  return {
    t: new THREE.Vector3(
      a.t[0] + (b.t[0] - a.t[0]) * u,
      a.t[1] + (b.t[1] - a.t[1]) * u,
      a.t[2] + (b.t[2] - a.t[2]) * u),
    hh: a.hh + (b.hh - a.hh) * u,
  };
};
// portrait variant: same world, re-targeted keys (see story.ts CAMKEYS_VERT)
const camAtVert = (f: number) => {
  const { t, hh } = camFromKeys(CAMKEYS_VERT, f);
  return { t: new THREE.Vector3(t[0], t[1], t[2]), hh };
};

// ---------------- traffic agents ----------------
type Agent = {
  outer: THREE.Group; inner: THREE.Group;
  axis: "x" | "z"; dir: 1 | -1; lane: number; level: number;
  speed: number; phase: number;
  ring: THREE.Mesh; ringMat: THREE.MeshBasicMaterial;
  trail: THREE.Mesh[];
};
const RING_GEO = new THREE.RingGeometry(0.92, 1.0, 48);
const DOT_GEO = new THREE.SphereGeometry(0.17, 6, 5);
const ACCENTS = ["#1668d6", "#e2453c", "#f2a03c", "#57a639", "#7a4fd0", "#1a9aaa", "#e86a92", "#3f6fb5"];

export class World {
  root = new THREE.Group();
  private vert: boolean;
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight; private fill: THREE.DirectionalLight;
  private fog = new THREE.Fog("#a8cdf0", 600, 1600);
  private bg = new THREE.Color();
  private agents: Agent[] = [];
  private heroLane!: Agent;
  private sepA!: Agent; private sepB!: Agent;
  private sepBoxMats: THREE.MeshBasicMaterial[] = [];
  private sepEdgeMats: THREE.LineBasicMaterial[] = [];
  private tcasA!: Agent; private tcasB!: Agent;
  private greyA!: Agent; private greyB!: Agent;
  private prop!: Agent;
  private radar: THREE.Group;
  private sweep: THREE.Mesh; private sweepMat: THREE.MeshBasicMaterial;
  private ribbonsMat: THREE.MeshBasicMaterial;
  private slabsMat: THREE.MeshBasicMaterial;
  private arc: THREE.Line; private arcMat: THREE.LineDashedMaterial;
  private clouds: { g: THREE.Group; baseX: number }[] = [];
  private target = new THREE.Vector3();

  constructor(kit: Kit, vert = false) {
    this.vert = vert;
    const R = this.root;
    // ---------- ground far below ----------
    const grass = new THREE.Mesh(new THREE.BoxGeometry(200, 1, 160), lam("planesGrass", () => ({ color: "#79a45a" })));
    grass.position.y = -0.5; grass.receiveShadow = true; R.add(grass);
    // field patches: large thin slabs of alternating greens, kept away from
    // the airport corner (apron/runway sit around x -40..36, z -3..33)
    const fieldMats = [lam("planesFieldA", () => ({ color: "#6d9a4e" })), lam("planesFieldB", () => ({ color: "#86b364" }))];
    const fieldSpots: [number, number, number, number][] = [
      [62, -52, 52, 34], [-64, -48, 44, 30], [66, 54, 40, 26], [-68, 48, 36, 24], [0, -64, 56, 20],
    ];
    fieldSpots.forEach(([x, z, w, d], i) => {
      const fld = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, d), fieldMats[i % 2]);
      fld.position.set(x, 0.025, z); fld.receiveShadow = true;
      R.add(fld);
    });
    const apron = new THREE.Mesh(new THREE.BoxGeometry(64, 0.06, 36), lam("planesApron", () => ({ color: "#b9bfae" })));
    apron.position.set(-8, 0.03, 15); R.add(apron);
    const runway = new THREE.Mesh(new THREE.BoxGeometry(76, 0.08, 7.5), lam("planesRunway", () => ({ color: "#3c4148" })));
    runway.position.set(-2, 0.05, 21); R.add(runway);
    const dashM = lam("planesDash", () => ({ color: "#e8e8e2" }));
    for (let i = 0; i < 9; i++) {
      const d = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.03, 0.55), dashM);
      d.position.set(-34 + i * 8.5, 0.11, 21); R.add(d);
    }
    const atc = makeAtcTower(kit);
    atc.group.position.set(TOWER_AT[0], 0, TOWER_AT[2]);
    R.add(atc.group);
    this.radar = atc.radar;
    const parked = makePlane(kit, { accent: "#e2453c", scale: 0.85 });
    // far south-east corner of the apron, beyond the runway from the tower.
    // In iso projection a lane at level Y / lane L crosses a ground point
    // (xp, zp) on screen when zp = L - Y + 1.15 (x-lanes) or xp = L - Y + 1.15
    // (z-lanes); (18, 29) sits > 8 units from every lane's crossing band.
    parked.position.set(18, 1.15, 29); parked.rotation.y = -0.5;
    R.add(parked);
    const houseSpots: [number, number, number][] = [[58, 44, 0.4], [66, -26, -0.9], [-58, -44, 0.2], [44, 58, 2.6], [-66, 34, 1.2]];
    houseSpots.forEach(([x, z, ry], i) => {
      const h = makeHouse({ seed: i * 3 + 1 });
      h.position.set(x, 0, z); h.rotation.y = ry;
      R.add(h);
    });
    for (let i = 0; i < 11; i++) {
      const tr = pineTree(4 + hashRnd(i, 21) * 2.5);
      tr.position.set(-88 + hashRnd(i, 22) * 176, 0, (hashRnd(i, 23) - 0.5) * 140);
      if (Math.abs(tr.position.x) < 42 && Math.abs(tr.position.z - 15) < 26) tr.position.x += 90;
      R.add(tr);
    }
    // ---------- clouds ----------
    for (let i = 0; i < 15; i++) {
      const high = i < 11;
      const c = makeCloud(kit, 1.5 + hashRnd(i, 31) * 1.9);
      const baseX = -125 + hashRnd(i, 32) * 250;
      const rawZ = -85 + hashRnd(i, 34) * 170;
      // A cloud occludes a hero only at hero + s*(1,1,1), s > 0. For the
      // S6–S8 heroes (y 16–28.5, z -6..6) a high cloud (y 36–49) would need
      // z in [2, 39] to ever cover one — so high clouds are slotted to
      // |z| >= 44, permanently clear of the central stage. Low clouds fly
      // below every hero level (s < 0) and can never cover them.
      const cz = high ? (rawZ < 0 ? -1 : 1) * (44 + (Math.abs(rawZ) / 85) * 41) : rawZ;
      c.position.set(baseX, high ? 36 + hashRnd(i, 33) * 13 : 9.5 + hashRnd(i, 33) * 3, cz);
      R.add(c);
      this.clouds.push({ g: c, baseX });
    }
    // ---------- altitude slabs (S4 diagram layer) ----------
    this.slabsMat = new THREE.MeshBasicMaterial({ color: "#7fb2e8", transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, fog: false });
    for (const y of LEVELS) {
      const s = new THREE.Mesh(new THREE.PlaneGeometry(176, 136), this.slabsMat);
      s.rotation.x = -Math.PI / 2; s.position.y = y;
      R.add(s);
    }
    // ---------- airway ribbons (S3 diagram layer) ----------
    this.ribbonsMat = new THREE.MeshBasicMaterial({ color: "#ffd93b", transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false });
    const ribbon = (axis: "x" | "z", level: number, lane: number) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(188, 1.15), this.ribbonsMat);
      m.rotation.x = -Math.PI / 2;
      if (axis === "z") m.rotation.z = Math.PI / 2;
      m.position.set(axis === "x" ? 0 : lane, level - 0.15, axis === "x" ? lane : 0);
      R.add(m);
    };
    // ---------- traffic ----------
    const mkAgent = (axis: "x" | "z", dir: 1 | -1, level: number, lane: number, speed: number, phase: number,
      body: string | undefined, accent: string, scale = 1, withTrail = true): Agent => {
      const outer = new THREE.Group();
      const inner = new THREE.Group();
      inner.add(makePlane(kit, { body, accent, scale }));
      outer.add(inner);
      outer.rotation.y = axis === "x" ? (dir > 0 ? 0 : Math.PI) : (dir > 0 ? -Math.PI / 2 : Math.PI / 2);
      R.add(outer);
      const ringMat = new THREE.MeshBasicMaterial({ color: "#bfe6ff", transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, fog: false });
      const ring = new THREE.Mesh(RING_GEO, ringMat);
      R.add(ring);
      const trail: THREE.Mesh[] = [];
      if (withTrail) for (let k = 0; k < 5; k++) {
        const dm = new THREE.Mesh(DOT_GEO, new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0, depthWrite: false, fog: false }));
        R.add(dm); trail.push(dm);
      }
      const ag: Agent = { outer, inner, axis, dir, lane, level, speed, phase, ring, ringMat, trail };
      this.agents.push(ag);
      return ag;
    };
    // 8 regular airliners on the 3 levels
    mkAgent("x", 1, 28, -30, 0.34, -60, undefined, ACCENTS[0]);
    mkAgent("x", -1, 28, 12, 0.30, 40, undefined, ACCENTS[1]);
    mkAgent("z", 1, 28, 34, 0.28, -20, undefined, ACCENTS[2]);
    mkAgent("x", 1, 22, -38, 0.36, 10, undefined, ACCENTS[3]);
    mkAgent("z", -1, 22, -48, 0.33, 70, undefined, ACCENTS[4]);
    mkAgent("x", -1, 16, -60, 0.31, -80, undefined, ACCENTS[5]); // lowest lane: ground track kept clear of the apron (was z=26, crossed it)
    mkAgent("z", 1, 16, -14, 0.29, 30, undefined, ACCENTS[6]);
    mkAgent("x", 1, 16, -52, 0.35, 85, undefined, ACCENTS[7]);
    for (const ag of this.agents.slice(0, 8)) ribbon(ag.axis, ag.level, ag.lane);
    // hero that changes lane in S3 (L4), with the tower's permission
    this.heroLane = mkAgent("x", 1, 22, -20, 0.30, -30, undefined, "#1668d6");
    ribbon("x", 22, -20); ribbon("x", 22, 8);
    // S7 separation-box pair
    const mkSepBox = (parent: THREE.Group) => {
      const bm = new THREE.MeshBasicMaterial({ color: "#ffd93b", transparent: true, opacity: 0, depthWrite: false, fog: false });
      const box = new THREE.Mesh(new THREE.BoxGeometry(28, 6, 28), bm);
      const em = new THREE.LineBasicMaterial({ color: "#ffd93b", transparent: true, opacity: 0, fog: false });
      const edges = new THREE.LineSegments(new THREE.EdgesGeometry(box.geometry), em);
      parent.add(box, edges);
      this.sepBoxMats.push(bm); this.sepEdgeMats.push(em);
    };
    this.sepA = mkAgent("x", 1, 22, -6, 0, 0, undefined, "#1668d6", 1, false);
    mkSepBox(this.sepA.outer);
    this.sepB = mkAgent("z", 1, 28.5, 6, 0, 0, undefined, "#e2453c", 1, false);
    mkSepBox(this.sepB.outer);
    // S8 TCAS pair
    this.tcasA = mkAgent("x", 1, 22, -3, 0, 0, undefined, "#1668d6", 1, false);
    this.tcasB = mkAgent("z", -1, 22, 3, 0, 0, undefined, "#f2a03c", 1, false);
    // S9 grey pair (2002)
    this.greyA = mkAgent("x", 1, 22, -10, 0.22, -40, "#9aa3ad", "#6b7280", 1, false);
    this.greyB = mkAgent("z", 1, 22, 14, 0.20, 20, "#9aa3ad", "#6b7280", 1, false);
    // S10 little prop plane — no transponder kit, no rings
    this.prop = mkAgent("x", 1, 6, 25, 0.16, -50, "#f5efe0", "#e2453c", 0.45, false);
    // ---------- radar sweep ring ----------
    this.sweepMat = new THREE.MeshBasicMaterial({ color: "#8be08b", transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, fog: false });
    this.sweep = new THREE.Mesh(new THREE.RingGeometry(0.96, 1.0, 64), this.sweepMat);
    this.sweep.rotation.x = -Math.PI / 2;
    this.sweep.position.set(TOWER_AT[0], 12.4, TOWER_AT[2]);
    R.add(this.sweep);
    // ---------- permission arc (tower -> hero, S3) ----------
    this.arcMat = new THREE.LineDashedMaterial({ color: "#ffd93b", dashSize: 1.6, gapSize: 1.0, transparent: true, opacity: 0, fog: false });
    this.arc = new THREE.Line(new THREE.BufferGeometry(), this.arcMat);
    this.arc.frustumCulled = false;
    R.add(this.arc);
    // ---------- lights ----------
    this.hemi = new THREE.HemisphereLight("#dcecff", "#b49a78", 0.55);
    this.sun = new THREE.DirectionalLight("#fff3e0", 2.8);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.fill = new THREE.DirectionalLight("#9fb8ff", 0.2);
    R.add(this.hemi, this.sun, this.sun.target, this.fill, this.fill.target);
    untone("#a8cdf0", this.bg);
    untone("#a8cdf0", this.fog.color);
  }

  private flyAgent(ag: Agent, f: number, yOverride?: number) {
    const u = wrap190(ag.phase + ag.dir * ag.speed * f);
    const y = yOverride ?? ag.level + Math.sin(f * 0.045 + ag.phase * 1.7) * 0.28;
    if (ag.axis === "x") ag.outer.position.set(u, y, ag.lane);
    else ag.outer.position.set(ag.lane, y, u);
    ag.inner.rotation.x = Math.sin(f * 0.04 + ag.phase) * 0.035;
    ag.ring.position.copy(ag.outer.position);
  }

  private setRing(ag: Agent, f: number, period: number, off: number, color: string, maxOp = 0.55) {
    const c = (((f + off) % period) + period) % period / period;
    ag.ringMat.color.set(color);
    ag.ringMat.opacity = (1 - c) * maxOp;
    ag.ring.scale.setScalar(2 + c * 9);
  }

  update(f: number, cam: THREE.OrthographicCamera, scene: THREE.Scene) {
    const L = LIGHTS.day, K = LOOK.day;
    const { t: target, hh } = this.vert ? camAtVert(f) : camAt(f);
    this.target.copy(target);
    // ---- isometric camera: fixed (1,1,1) direction, sliding target ----
    cam.position.copy(target).addScaledVector(ISO_DIR, 300);
    cam.up.set(0, 1, 0);
    cam.lookAt(target);
    const aspect = this.vert ? 9 / 16 : 16 / 9;
    cam.left = -hh * aspect; cam.right = hh * aspect; cam.top = hh; cam.bottom = -hh;
    cam.near = 50; cam.far = 800;
    cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    cam.layers.enable(NOINK); // noInkFallback parks every depthWrite:false mesh there
    // ---- day light rig (IsoView pattern, sun centred on the target) ----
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
    // ---- clouds drift ----
    for (let i = 0; i < this.clouds.length; i++) {
      const c = this.clouds[i];
      c.g.position.x = -140 + ((c.baseX + 140 + f * 0.02 + i * 7) % 280);
    }
    // ---- diagram layers ----
    this.ribbonsMat.opacity = f >= 368 && f < 551 ? 0.34 * smooth((f - 368) / 183) : f >= 551 && f < 1161 ? 0.20 : 0;
    this.slabsMat.opacity = f >= 736 && f < 1161 ? 0.10 * Math.min(smooth((f - 736) / 64), smooth((1161 - f) / 61)) : f >= 2550 ? 0.05 : 0;
    // ---- regular traffic + hero lane change ----
    const inS5 = f >= 1161 && f < 1407, inS6 = f >= 1407 && f < 1615;
    this.heroLane.lane = f < LANE_CHANGE_A ? -20 : f > LANE_CHANGE_B ? 8 : -20 + 28 * smooth((f - LANE_CHANGE_A) / (LANE_CHANGE_B - LANE_CHANGE_A));
    for (let i = 0; i < this.agents.length; i++) {
      const ag = this.agents[i];
      if (ag === this.sepA || ag === this.sepB || ag === this.tcasA || ag === this.tcasB ||
          ag === this.greyA || ag === this.greyB || ag === this.prop) continue;
      this.flyAgent(ag, f);
      ag.ring.quaternion.copy(cam.quaternion);
      if (inS5) this.setRing(ag, f, 90, i * 11, "#8be08b", 0.4);
      else if (inS6) this.setRing(ag, f, 30, i * 7, "#bfe6ff");
      else ag.ringMat.opacity = 0;
      // dotted ADS-B trail (S6 only)
      const showTrail = inS6;
      for (let k = 0; k < ag.trail.length; k++) {
        const d = ag.trail[k];
        const m = d.material as THREE.MeshBasicMaterial;
        m.opacity = showTrail ? 0.5 - k * 0.09 : 0;
        if (showTrail) {
          const back = 3 + k * 1.7;
          const p = ag.outer.position;
          if (ag.axis === "x") d.position.set(p.x - ag.dir * back, p.y, p.z);
          else d.position.set(p.x, p.y, p.z - ag.dir * back);
        }
      }
    }
    // permission arc: tower grants the hero its lane change (S3)
    const arcOn = f >= 500 && f < 820;
    this.arc.visible = arcOn;
    if (arcOn) {
      const p0 = new THREE.Vector3(TOWER_AT[0], 12.6, TOWER_AT[2]);
      const p2 = this.heroLane.outer.position.clone();
      const p1 = p0.clone().add(p2).multiplyScalar(0.5); p1.y += 9;
      const curve = new THREE.QuadraticBezierCurve3(p0, p1, p2);
      this.arc.geometry.setFromPoints(curve.getPoints(20));
      this.arc.computeLineDistances();
      this.arcMat.opacity = 0.55 + 0.4 * Math.sin(f * 0.35);
    }
    // ---- radar sweep (S5) ----
    this.radar.rotation.y = f * 0.06;
    if (inS5) {
      const c = (f % 90) / 90;
      this.sweep.scale.setScalar(2 + c * 85);
      this.sweepMat.opacity = (1 - c) * 0.5;
    } else this.sweepMat.opacity = 0;
    // ---- S7 separation boxes ----
    const inS7 = f >= 1615 && f < 1893;
    this.sepA.outer.visible = inS7; this.sepB.outer.visible = inS7;
    if (inS7) {
      const p = (f - 1615) / 278;
      const fade = Math.min(smooth(p / 0.12), smooth((1 - p) / 0.12));
      this.sepA.outer.position.set(-58 + 116 * p, 22, -6);
      this.sepB.outer.position.set(6, 28.5, -58 + 116 * p);
      for (const m of this.sepBoxMats) m.opacity = 0.13 * fade;
      for (const m of this.sepEdgeMats) m.opacity = 0.85 * fade;
    }
    // ---- S8 TCAS ----
    const inS8 = f >= 1893 && f < 2322;
    this.tcasA.outer.visible = inS8; this.tcasB.outer.visible = inS8;
    if (inS8) {
      const q = (f - 1893) / 429;
      const div = smooth((f - L11_FRAME) / 130);
      this.tcasA.outer.position.set(-64 + 128 * q, 22 + 6 * div, -3);
      this.tcasB.outer.position.set(3, 22 - 6 * div, 64 - 128 * q);
      this.tcasA.inner.rotation.z = 0.18 * Math.sin(div * Math.PI);
      this.tcasB.inner.rotation.z = -0.18 * Math.sin(div * Math.PI);
      this.tcasA.ring.position.copy(this.tcasA.outer.position);
      this.tcasB.ring.position.copy(this.tcasB.outer.position);
      this.tcasA.ring.quaternion.copy(cam.quaternion);
      this.tcasB.ring.quaternion.copy(cam.quaternion);
      if (f < L11_FRAME) { // L10: red alerts pulse on both
        this.setRing(this.tcasA, f, 24, 0, "#ff3b30", 0.8);
        this.setRing(this.tcasB, f, 24, 12, "#ff3b30", 0.8);
      } else {
        this.tcasA.ringMat.opacity = 0; this.tcasB.ringMat.opacity = 0;
      }
    }
    // ---- S9 grey pair ----
    const inS9 = f >= 2322 && f < 2550;
    this.greyA.outer.visible = inS9; this.greyB.outer.visible = inS9;
    if (inS9) { this.flyAgent(this.greyA, f); this.flyAgent(this.greyB, f); }
    // ---- S10 little prop plane ----
    const inS10 = f >= 2550;
    this.prop.outer.visible = inS10;
    if (inS10) {
      this.flyAgent(this.prop, f, 6 + Math.sin(f * 0.09) * 0.5);
      this.prop.inner.rotation.x = Math.sin(f * 0.3) * 0.15;
    }
    return target;
  }
}
