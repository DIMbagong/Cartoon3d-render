// Second wave of street props: traffic light, bus stop, text shop signs,
// clothesline, tent, big umbrella, bin, post box, flower pot and a ladder.
// Same conventions as props.ts: lam() materials, ctex keys prefixed "lib|",
// animated/relightable parts returned in rig objects.
import * as THREE from "three";
import { lam } from "../videos/bridge/build";
import { ctex } from "../videos/bridge/paint";
import { NOINK } from "../videos/bridge/ink";
import { hashRnd } from "./util";

const shadowed = (g: THREE.Group) => { g.traverse((o) => { o.castShadow = true; o.receiveShadow = true; }); return g; };

// ---------------- traffic light ----------------
export type TrafficState = "red" | "yellow" | "green";
export type TrafficLightRig = {
  group: THREE.Group;
  mats: Record<TrafficState, THREE.MeshBasicMaterial>;
  setState: (s: TrafficState) => void;
};
const TRAFFIC_RGB: Record<TrafficState, [number, number, number]> = {
  red: [2.6, 0.35, 0.3], yellow: [2.6, 1.9, 0.35], green: [0.4, 2.4, 0.7],
};
/** a traffic light on a pole; rig.setState() relights one lamp (others dim) */
export const trafficLight = (opts: { state?: TrafficState; h?: number } = {}): TrafficLightRig => {
  const group = new THREE.Group();
  const h = opts.h ?? 3.6;
  const poleM = lam("libTrafficPole", () => ({ color: "#2c2e33" }));
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, h, 8), poleM);
  pole.position.y = h / 2; group.add(pole);
  const headBox = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.05, 0.34), lam("libTrafficHead", () => ({ color: "#1d1e24" })));
  headBox.position.y = h + 0.55; group.add(headBox);
  const mats = {} as Record<TrafficState, THREE.MeshBasicMaterial>;
  const order: TrafficState[] = ["red", "yellow", "green"];
  order.forEach((s, i) => {
    const m = new THREE.MeshBasicMaterial({ fog: false });
    mats[s] = m;
    const lampDisc = new THREE.Mesh(new THREE.CircleGeometry(0.115, 14), m);
    lampDisc.position.set(0, h + 0.88 - i * 0.33, 0.18);
    lampDisc.layers.set(NOINK);
    group.add(lampDisc);
  });
  const setState = (s: TrafficState) => {
    for (const k of order) {
      if (k === s) mats[k].color.setRGB(...TRAFFIC_RGB[k]);
      else mats[k].color.setRGB(0.05, 0.055, 0.07);
    }
  };
  setState(opts.state ?? "red");
  return { group: shadowed(group), mats, setState };
};

// ---------------- halte (bus stop) ----------------
const halteTex = () => ctex("lib|halte", 512, 128, (g) => {
  g.fillStyle = "#3f6fb5"; g.fillRect(0, 0, 512, 128);
  g.font = "700 74px 'DejaVu Sans', sans-serif";
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillStyle = "#f4f1ea"; g.fillText("HALTE", 256, 68);
});
/** a bus stop: three posts, a flat roof, a bench and a blue HALTE sign */
export const halte = (opts: { roofCol?: string } = {}): THREE.Group => {
  const group = new THREE.Group();
  const postM = lam("libHaltePost", () => ({ color: "#5a5f6a" }));
  for (const [px, pz] of [[-1.5, -0.5], [1.5, -0.5], [-1.5, 0.55], [1.5, 0.55]] as const) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.09, 2.5, 0.09), postM);
    post.position.set(px, 1.25, pz); group.add(post);
  }
  const roof = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.08, 1.7),
    lam(`libHalteRoof|${opts.roofCol ?? ""}`, () => ({ color: opts.roofCol ?? "#3f6fb5" })));
  roof.position.y = 2.55; group.add(roof);
  const benchSeat = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.07, 0.45), lam("libHalteBench", () => ({ color: "#7a5a38" })));
  benchSeat.position.set(0, 0.5, -0.35); group.add(benchSeat);
  for (const sx of [-1.3, 1.3]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.5, 0.4), postM);
    leg.position.set(sx, 0.25, -0.35); group.add(leg);
  }
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.38),
    new THREE.MeshBasicMaterial({ map: halteTex(), fog: false }));
  sign.position.set(0, 2.2, 0.9); sign.layers.set(NOINK); group.add(sign);
  return shadowed(group);
};

// ---------------- shop sign ----------------
/** a text board on two posts, painted like moon's in-world labels: dark
 *  rounded board, coloured border, bold centred text auto-fitted */
export const shopSign = (opts: { text: string; col?: string; w?: number }): THREE.Group => {
  const group = new THREE.Group();
  const col = opts.col ?? "#ffd93b";
  const w = opts.w ?? 3;
  const tex = ctex(`lib|sign|${opts.text}|${col}`, 1024, 256, (g) => {
    g.clearRect(0, 0, 1024, 256);
    g.beginPath(); g.roundRect(10, 38, 1004, 180, 42);
    g.fillStyle = "rgba(8,14,30,0.88)"; g.fill();
    g.lineWidth = 9; g.strokeStyle = col; g.stroke();
    let size = 108;
    g.textAlign = "center"; g.textBaseline = "middle";
    do { g.font = `700 ${size}px 'DejaVu Sans', sans-serif`; size -= 6; } while (g.measureText(opts.text).width > 940 && size > 40);
    g.fillStyle = col;
    g.fillText(opts.text, 512, 132);
  });
  const postM = lam("libSignPost", () => ({ color: "#4c3a26" }));
  for (const sx of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.11, 2.5, 0.11), postM);
    post.position.set(sx * (w / 2 - 0.25), 1.25, 0); group.add(post);
  }
  const board = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, fog: false }));
  board.position.y = 2.35; board.layers.set(NOINK); group.add(board);
  const back = new THREE.Mesh(new THREE.BoxGeometry(w, w / 4, 0.05), lam("libSignBack", () => ({ color: "#2c2118" })));
  back.position.set(0, 2.35, -0.04); group.add(back);
  return shadowed(group);
};

// ---------------- jemuran (clothesline) ----------------
const CLOTH_COLS = ["#e2453c", "#f2a03c", "#3f6fb5", "#e8ddc4", "#57a639"];
/** a clothesline: two T poles, one sagging line, 3-4 coloured cloths drying */
export const jemuran = (opts: { seed?: number; n?: number; span?: number } = {}): THREE.Group => {
  const group = new THREE.Group();
  const seed = opts.seed ?? 0, span = opts.span ?? 3.6, n = opts.n ?? 4;
  const poleM = lam("libJemuranPole", () => ({ color: "#7a6248" }));
  for (const sx of [-1, 1]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 2.1, 7), poleM);
    pole.position.set(sx * span / 2, 1.05, 0); group.add(pole);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.7, 6), poleM);
    bar.rotation.x = Math.PI / 2; bar.position.set(sx * span / 2, 2.05, 0); group.add(bar);
  }
  const curve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-span / 2, 2.05, 0), new THREE.Vector3(0, 1.9, 0), new THREE.Vector3(span / 2, 2.05, 0));
  group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.014, 5), lam("libJemuranLine", () => ({ color: "#d8d2c2" }))));
  for (let i = 0; i < n; i++) {
    const t = (i + 0.7) / (n + 0.4);
    const p = curve.getPoint(t);
    const cw = 0.5 + hashRnd(seed + i, 31) * 0.25, ch = 0.6 + hashRnd(seed + i, 32) * 0.35;
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(cw, ch),
      lam(`libCloth${i}`, () => ({ color: CLOTH_COLS[Math.abs(seed + i) % CLOTH_COLS.length], side: THREE.DoubleSide })));
    cloth.position.set(p.x, p.y - ch / 2 + 0.02, p.z);
    cloth.rotation.y = (hashRnd(seed + i, 33) - 0.5) * 0.35;
    group.add(cloth);
  }
  return shadowed(group);
};

// ---------------- tenda (tent) ----------------
export type TendaRig = { group: THREE.Group; flap: THREE.Mesh };
/** a camping tent: prism body, ground sheet, and a front door flap
 *  (rig.flap — rotate it on x to open the door) */
export const tenda = (opts: { col?: string } = {}): TendaRig => {
  const group = new THREE.Group();
  const s = new THREE.Shape();
  s.moveTo(-1.05, 0); s.lineTo(1.05, 0); s.lineTo(0, 1.25); s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: 2.3, bevelEnabled: false });
  geo.translate(0, 0, -1.15);
  const body = new THREE.Mesh(geo, lam(`libTenda|${opts.col ?? ""}`, () => ({ color: opts.col ?? "#e07b39" })));
  group.add(body);
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 2.7), lam("libTendaSheet", () => ({ color: "#5d7a43" })));
  sheet.rotation.x = -Math.PI / 2; sheet.position.y = 0.012; group.add(sheet);
  const flap = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.0),
    lam(`libTendaFlap|${opts.col ?? ""}`, () => ({ color: opts.col ?? "#e07b39", side: THREE.DoubleSide })));
  flap.geometry.translate(0, -0.5, 0); // hinge along the top edge
  flap.position.set(0, 1.02, 1.16);
  group.add(flap);
  return { group: shadowed(group), flap };
};

// ---------------- payung besar (big umbrella) ----------------
/** a market/beach umbrella: pole + wide open cone canopy + finial ball */
export const payungBesar = (opts: { col?: string; h?: number } = {}): THREE.Group => {
  const group = new THREE.Group();
  const h = opts.h ?? 2.3;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, h, 7), lam("libPayungPole", () => ({ color: "#8a8f9a" })));
  pole.position.y = h / 2; group.add(pole);
  const canopy = new THREE.Mesh(new THREE.ConeGeometry(1.45, 0.5, 10, 1, true),
    lam(`libPayung|${opts.col ?? ""}`, () => ({ color: opts.col ?? "#c2452e", side: THREE.DoubleSide })));
  canopy.position.y = h + 0.18; group.add(canopy);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 7), lam("libPayungTip", () => ({ color: "#4c3a26" })));
  tip.position.y = h + 0.48; group.add(tip);
  return shadowed(group);
};

// ---------------- tempat sampah (bin) ----------------
/** a street litter bin: green drum, rim band, slightly-domed lid */
export const tempatSampah = (opts: { col?: string } = {}): THREE.Group => {
  const group = new THREE.Group();
  const bodyM = lam(`libBin|${opts.col ?? ""}`, () => ({ color: opts.col ?? "#3e7d5a" }));
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.26, 0.85, 12), bodyM);
  body.position.y = 0.45; group.add(body);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.035, 8, 18), lam("libBinRim", () => ({ color: "#2c5a40" })));
  rim.rotation.x = Math.PI / 2; rim.position.y = 0.88; group.add(rim);
  const lid = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), bodyM);
  lid.position.y = 0.88; lid.scale.y = 0.45; group.add(lid);
  return shadowed(group);
};

// ---------------- kotak pos (post box) ----------------
/** the red Indonesian post box: rounded-top box on legs, dark mail slot,
 *  white label plate */
export const kotakPos = (opts: { col?: string } = {}): THREE.Group => {
  const group = new THREE.Group();
  const bodyM = lam(`libPos|${opts.col ?? ""}`, () => ({ color: opts.col ?? "#d23c28" }));
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.85, 0.45), bodyM);
  body.position.y = 0.78; group.add(body);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.225, 0.62, 12, 1, false, 0, Math.PI), bodyM);
  top.rotation.z = Math.PI / 2; // axis along x, curved half up: a rounded cap
  top.position.y = 1.2; group.add(top);
  const slot = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.03), lam("libPosSlot", () => ({ color: "#23242c" })));
  slot.position.set(0, 1.02, 0.24); group.add(slot);
  const label = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.22), lam("libPosLabel", () => ({ color: "#f4f1ea" })));
  label.position.set(0, 0.72, 0.235); group.add(label);
  for (const sx of [-0.22, 0.22]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.36, 0.07), lam("libPosLeg", () => ({ color: "#8c2f28" })));
    leg.position.set(sx, 0.18, 0); group.add(leg);
  }
  return shadowed(group);
};

// ---------------- pot bunga (flower pot) ----------------
/** a terracotta pot with a green blob plant and coloured flower dots */
export const potBunga = (opts: { col?: string; seed?: number; potCol?: string } = {}): THREE.Group => {
  const group = new THREE.Group();
  const seed = opts.seed ?? 0;
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.21, 0.42, 12),
    lam(`libPot|${opts.potCol ?? ""}`, () => ({ color: opts.potCol ?? "#b05a35" })));
  pot.position.y = 0.21; group.add(pot);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.09, 12),
    lam(`libPotRim|${opts.potCol ?? ""}`, () => ({ color: opts.potCol ?? "#b05a35" })));
  rim.position.y = 0.44; group.add(rim);
  const blob = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), lam("libPotPlant", () => ({ color: "#3d8e41" })));
  blob.position.y = 0.68; blob.scale.y = 0.8; group.add(blob);
  for (let i = 0; i < 5; i++) {
    const a = hashRnd(seed + i, 41) * Math.PI * 2, r = 0.12 + hashRnd(seed + i, 42) * 0.17;
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.05, 7, 6),
      lam(`libPotFlower|${opts.col ?? ""}`, () => ({ color: opts.col ?? "#e2453c" })));
    dot.position.set(Math.cos(a) * r, 0.78 + hashRnd(seed + i, 43) * 0.14, Math.sin(a) * r);
    group.add(dot);
  }
  return shadowed(group);
};

// ---------------- tangga (ladder) ----------------
/** a wooden ladder, pre-leaned (rotation.z) as if resting against a wall
 *  on its +x side — un-lean by zeroing group.rotation.z */
export const tangga = (opts: { h?: number; col?: string } = {}): THREE.Group => {
  const group = new THREE.Group();
  const h = opts.h ?? 3;
  const woodM = lam(`libTangga|${opts.col ?? ""}`, () => ({ color: opts.col ?? "#8a6a42" }));
  const inner = new THREE.Group();
  for (const sz of [-0.26, 0.26]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, h, 0.045), woodM);
    rail.position.set(0, h / 2, sz); inner.add(rail);
  }
  const rungs = Math.floor(h / 0.38);
  for (let i = 0; i < rungs; i++) {
    const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.52, 7), woodM);
    rung.rotation.x = Math.PI / 2;
    rung.position.set(0, 0.3 + i * 0.38, 0); inner.add(rung);
  }
  inner.position.y = 0; // pivot at the feet so the lean looks grounded
  group.add(inner);
  group.rotation.z = -0.24;
  group.traverse((o) => { o.castShadow = true; o.receiveShadow = true; });
  return group;
};
