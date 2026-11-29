// Street furniture and hero props, generalized from the blackout / phone45 /
// parade worlds: street lamp, power pole with sagging (or cut) cable, cell
// tower with beacon, porch fridge with a hinged door, oil lamp, flag pole,
// bench, table, and parade's clock tower. Animated parts are returned in the
// rig objects so a world's update() can pose them per frame.
import * as THREE from "three";
import { lam } from "../videos/bridge/build";
import { ctex } from "../videos/bridge/paint";
import { NOINK } from "../videos/bridge/ink";
import { radialTex } from "./util";

// ---------------- street lamp ----------------
export type StreetLampRig = { group: THREE.Group; head: THREE.Mesh; headMat: THREE.MeshBasicMaterial };
/** lamp post with a head that is either glowing warm (on) or dead glass (off) */
export const streetLamp = (opts: { on?: boolean; h?: number; col?: string } = {}): StreetLampRig => {
  const h = opts.h ?? 4.6;
  const group = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, h, 8),
    lam(`libLampPole|${opts.col ?? ""}`, () => ({ color: opts.col ?? "#2c2e33" })));
  pole.position.y = h / 2; pole.castShadow = true; group.add(pole);
  const headMat = new THREE.MeshBasicMaterial({ fog: false });
  if (opts.on) headMat.color.setRGB(2.2, 1.7, 0.9); else headMat.color.setRGB(0.05, 0.06, 0.09);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), headMat);
  head.position.y = h + 0.05; head.layers.set(NOINK); group.add(head);
  if (opts.on) {
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: radialTex("lampglow", "rgba(255,205,120,1)", "rgba(255,205,120,0)"),
      color: new THREE.Color(1.7, 1.25, 0.6), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    glow.position.y = h + 0.05; glow.scale.setScalar(2.0); glow.layers.set(NOINK); group.add(glow);
  }
  return { group, head, headMat };
};

// ---------------- power pole + cable ----------------
export type PowerPoleOpts = {
  cable?: "intact" | "cut" | "none";
  h?: number;                              // pole height, default 6.2
  col?: string;
  /** local-space point the cable sags toward (default: 5.5 m along -x, near the top) */
  spanTo?: [number, number, number];
};
/** wooden power pole with crossarm; cable sags to spanTo, or hangs cut in two pieces */
export const powerPole = (opts: PowerPoleOpts = {}): THREE.Group => {
  const h = opts.h ?? 6.2;
  const group = new THREE.Group();
  const poleM = lam(`libPPole|${opts.col ?? ""}`, () => ({ color: opts.col ?? "#4c3a26" }));
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, h, 8), poleM);
  pole.position.y = h / 2; pole.castShadow = true; group.add(pole);
  const cross = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.1, 0.1), poleM);
  cross.position.y = h - 0.5; group.add(cross);
  const mode = opts.cable ?? "intact";
  if (mode !== "none") {
    const cableM = lam("libCable", () => ({ color: "#0c0c0e" }));
    const a: [number, number, number] = [-0.6, h - 0.5, 0];
    const b = opts.spanTo ?? [-5.5, h - 1.6, -0.3];
    const seg = (p: [number, number, number], q: [number, number, number], sag: number) => {
      const mid: [number, number, number] = [(p[0] + q[0]) / 2, Math.min(p[1], q[1]) - sag, (p[2] + q[2]) / 2];
      const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(...p), new THREE.Vector3(...mid), new THREE.Vector3(...q));
      group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.022, 5), cableM));
    };
    if (mode === "intact") {
      seg(a, b, 0.3);
    } else { // cut: pole-side piece ends mid-air, a stub at the far end, one dangling cut end
      const brk: [number, number, number] = [a[0] + (b[0] - a[0]) * 0.62, a[1] + (b[1] - a[1]) * 0.62 - 0.45, a[2] + (b[2] - a[0]) * 0 + (b[2] - a[2]) * 0.62];
      seg(a, brk, 0.3);
      seg([b[0] + (a[0] - b[0]) * 0.18, b[1] + 0.28, b[2]], b, 0.1);
      seg(brk, [brk[0] + 0.1, brk[1] - 1.0, brk[2] + 0.05], 0.02);
    }
  }
  return group;
};

// ---------------- cell tower ----------------
export type CellTowerRig = { group: THREE.Group; beacon: THREE.Mesh; beaconMat: THREE.MeshBasicMaterial };
/** lattice cell tower silhouette with a red beacon sphere at the top */
export const cellTower = (opts: { beaconOn?: boolean; h?: number; col?: string } = {}): CellTowerRig => {
  const group = new THREE.Group();
  const m = lam(`libTower|${opts.col ?? ""}`, () => ({ color: opts.col ?? "#14151a" }));
  for (const [ox, oz] of [[-1.1, -1.1], [1.1, -1.1], [-1.1, 1.1], [1.1, 1.1]] as const) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 15, 6), m);
    leg.position.set(ox * 0.55, 7.5, oz * 0.55); leg.rotation.z = -ox * 0.036; leg.rotation.x = oz * 0.036; group.add(leg);
  }
  for (const y of [3.5, 7, 10.5, 13.5]) {
    const ring = new THREE.Mesh(new THREE.BoxGeometry(1.7 - y * 0.05, 0.14, 1.7 - y * 0.05), m);
    ring.position.y = y; group.add(ring);
  }
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 3.4, 6), m);
  ant.position.y = 16.4; group.add(ant);
  const beaconMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 0.3, 0.25), fog: false });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), beaconMat);
  beacon.position.y = 15.2; beacon.layers.set(NOINK); beacon.visible = opts.beaconOn ?? true; group.add(beacon);
  const h = opts.h ?? 15;
  if (h !== 15) group.scale.setScalar(h / 17.5);
  group.traverse((o) => { o.castShadow = true; });
  return { group, beacon, beaconMat };
};

// ---------------- fridge ----------------
export type FridgeRig = { group: THREE.Group; door: THREE.Group; glow: THREE.Mesh };
/** porch fridge; doorOpen 0..1 pre-poses the hinged door (0 = shut, 1 = fully open) */
export const fridge = (opts: { doorOpen?: number; bodyCol?: string } = {}): FridgeRig => {
  const group = new THREE.Group();
  const bodyM = lam(`libFridge|${opts.bodyCol ?? ""}`, () => ({ color: opts.bodyCol ?? "#b9c0c4" }));
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.85, 0.8), bodyM);
  body.position.y = 0.925; body.castShadow = true; group.add(body);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.66),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.9, 2.1), fog: false }));
  glow.position.set(0, 0.95, 0.415); glow.layers.set(NOINK); group.add(glow);
  const shelfM = lam("libFridgeShelf", () => ({ color: "#7e8894" }));
  for (const sy of [0.55, 1.05, 1.5]) {
    const sh = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.04, 0.6), shelfM);
    sh.position.set(0, sy, 0.1); group.add(sh);
  }
  const door = new THREE.Group();
  door.position.set(-0.475, 0, 0.4);
  const doorMesh = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.85, 0.07), bodyM);
  doorMesh.position.set(0.475, 0.925, 0.035); doorMesh.castShadow = true; door.add(doorMesh);
  group.add(door);
  const open = Math.max(0, Math.min(1, opts.doorOpen ?? 0));
  door.rotation.y = -1.85 * open;
  glow.visible = open > 0.14;
  return { group, door, glow };
};

// ---------------- oil lamp ----------------
/** a small table oil lamp with a warm flame ball and glow sprite */
export const oilLamp = (opts: { on?: boolean; scale?: number } = {}): THREE.Group => {
  const group = new THREE.Group();
  const brass = lam("libOilBrass", () => ({ color: "#8a6a34" }));
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 0.05, 12), brass);
  base.position.y = 0.025; group.add(base);
  const tank = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), brass);
  tank.position.y = 0.11; tank.scale.y = 0.75; group.add(tank);
  const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.055, 0.22, 10, 1, true),
    lam("libOilGlass", () => ({ color: "#d8e4ea", transparent: true, opacity: 0.35, side: THREE.DoubleSide })));
  chimney.position.y = 0.3; group.add(chimney);
  if (opts.on ?? true) {
    const flame = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.6, 0.6), fog: false }));
    flame.position.y = 0.24; flame.scale.y = 1.5; flame.layers.set(NOINK); group.add(flame);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: radialTex("oillamp", "rgba(255,190,110,1)", "rgba(255,190,110,0)"),
      color: new THREE.Color(1.3, 0.95, 0.5), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    glow.position.y = 0.26; glow.scale.setScalar(0.85); glow.layers.set(NOINK); group.add(glow);
  }
  if (opts.scale && opts.scale !== 1) group.scale.setScalar(opts.scale);
  return group;
};

// ---------------- flag pole ----------------
export type FlagRig = { group: THREE.Group; flag: THREE.Mesh };
const idFlagTex = () => ctex("lib|flagID", 512, 340, (g) => {
  g.fillStyle = "#c22e2e"; g.fillRect(0, 0, 512, 170);
  g.fillStyle = "#f4f1ea"; g.fillRect(0, 170, 512, 170);
});
/** bamboo pole + a waving flag (Indonesian red-white by default). Animate
 *  rig.flag.rotation.y in update() for the wave, like phone45 does. */
export const flagPole = (opts: { h?: number; poleCol?: string; tex?: THREE.Texture } = {}): FlagRig => {
  const h = opts.h ?? 5.6;
  const group = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, h, 8),
    lam(`libFlagPole|${opts.poleCol ?? ""}`, () => ({ color: opts.poleCol ?? "#9a8256" })));
  pole.position.y = h / 2; pole.castShadow = true; group.add(pole);
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.5),
    new THREE.MeshBasicMaterial({ map: opts.tex ?? idFlagTex(), side: THREE.DoubleSide, fog: false }));
  flag.position.set(1.17, h - 0.85, 0);
  flag.layers.set(NOINK);
  group.add(flag);
  return { group, flag };
};

// ---------------- bench & table ----------------
export const bench = (opts: { w?: number; col?: string } = {}): THREE.Group => {
  const w = opts.w ?? 1.8;
  const group = new THREE.Group();
  const woodM = lam(`libBench|${opts.col ?? ""}`, () => ({ color: opts.col ?? "#6e5232" }));
  const seat = new THREE.Mesh(new THREE.BoxGeometry(w, 0.07, 0.42), woodM);
  seat.position.y = 0.45; group.add(seat);
  for (const sx of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.45, 0.38), woodM);
    leg.position.set(sx * (w / 2 - 0.14), 0.225, 0); group.add(leg);
  }
  group.traverse((o) => { o.castShadow = true; o.receiveShadow = true; });
  return group;
};

export const table = (opts: { w?: number; d?: number; col?: string } = {}): THREE.Group => {
  const w = opts.w ?? 1.6, d = opts.d ?? 1.0;
  const group = new THREE.Group();
  const woodM = lam(`libTable|${opts.col ?? ""}`, () => ({ color: opts.col ?? "#7a5a38" }));
  const top = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, d), woodM);
  top.position.y = 0.74; group.add(top);
  for (const [lx, lz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.72, 0.09), woodM);
    leg.position.set(lx * (w / 2 - 0.1), 0.36, lz * (d / 2 - 0.1)); group.add(leg);
  }
  group.traverse((o) => { o.castShadow = true; o.receiveShadow = true; });
  return group;
};

// ---------------- clock tower (parade) ----------------
export type ClockTowerRig = { group: THREE.Group; bellPivot: THREE.Group };
const clockTex = () => ctex("lib|clock", 512, 512, (g) => {
  g.fillStyle = "#f4ecd8"; g.beginPath(); g.arc(256, 256, 246, 0, Math.PI * 2); g.fill();
  g.strokeStyle = "#33302a"; g.lineWidth = 14;
  g.beginPath(); g.arc(256, 256, 246, 0, Math.PI * 2); g.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2, x = 256 + 205 * Math.sin(a), y = 256 - 205 * Math.cos(a);
    g.fillStyle = "#33302a"; g.beginPath(); g.arc(x, y, i % 3 === 0 ? 13 : 7, 0, Math.PI * 2); g.fill();
  }
  const hand = (ang: number, len: number, wdt: number) => {
    g.strokeStyle = "#33302a"; g.lineWidth = wdt; g.lineCap = "round";
    g.beginPath(); g.moveTo(256, 256); g.lineTo(256 + len * Math.sin(ang), 256 - len * Math.cos(ang)); g.stroke();
  };
  hand((11.92 / 12) * Math.PI * 2, 128, 17);
  hand((56 / 60) * Math.PI * 2, 178, 12);
  g.fillStyle = "#a33f35"; g.beginPath(); g.arc(256, 256, 17, 0, Math.PI * 2); g.fill();
});
/** parade's clock tower with an open belfry; swing rig.bellPivot.rotation.z in update() */
export const clockTower = (opts: { stoneCol?: string; roofCol?: string } = {}): ClockTowerRig => {
  const group = new THREE.Group();
  const stoneM = lam(`libTowerStone|${opts.stoneCol ?? ""}`, () => ({ color: opts.stoneCol ?? "#b3a68f" }));
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(4.4, 10.6, 4.4), stoneM); shaft.position.y = 5.3; group.add(shaft);
  const clockBack = new THREE.Mesh(new THREE.CircleGeometry(1.62, 40), lam("libClockBack", () => ({ color: "#6b5f49" })));
  clockBack.position.set(0, 8.4, 2.19); group.add(clockBack);
  const clock = new THREE.Mesh(new THREE.CircleGeometry(1.55, 40), new THREE.MeshBasicMaterial({ map: clockTex(), color: 0xf2ead6 }));
  clock.position.set(0, 8.4, 2.21); clock.layers.set(NOINK); group.add(clock);
  for (const [px, pz] of [[-1.9, -1.9], [1.9, -1.9], [-1.9, 1.9], [1.9, 1.9]] as const) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.42, 2.6, 0.42), stoneM);
    post.position.set(px, 11.9, pz); group.add(post);
  }
  const troof = new THREE.Mesh(new THREE.ConeGeometry(3.6, 2.4, 4), lam(`libTowerRoof|${opts.roofCol ?? ""}`, () => ({ color: opts.roofCol ?? "#4d5a68" })));
  troof.position.y = 14.4; troof.rotation.y = Math.PI / 4; group.add(troof);
  const bellPivot = new THREE.Group();
  bellPivot.position.set(0, 13.1, 0);
  const bellM = lam("libBell", () => ({ color: "#c9a227" }));
  const bellTop = new THREE.Mesh(new THREE.SphereGeometry(0.82, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55), bellM);
  bellTop.position.y = -0.75; bellTop.scale.y = 1.15;
  const bellSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 1.02, 0.62, 20, 1, true), bellM);
  bellSkirt.position.y = -1.28;
  const bellLip = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.09, 8, 24), bellM);
  bellLip.rotation.x = Math.PI / 2; bellLip.position.y = -1.58;
  bellPivot.add(bellTop, bellSkirt, bellLip);
  group.add(bellPivot);
  group.traverse((o) => { o.castShadow = true; o.receiveShadow = true; });
  return { group, bellPivot };
};
