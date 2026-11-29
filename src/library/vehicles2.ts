// The rest of the Indonesian street fleet, in the same toon language as
// vehicles.ts: motor, sepeda, becak, truk, angkot, perahu, gerobak. Ground
// vehicles face local +x with the ground at y=0; wheeled ones return a rig
// with `wheels` groups you spin on rotation.z to roll them.
import * as THREE from "three";
import { lam } from "../videos/bridge/build";
import { hashRnd } from "./util";

export type WheelRig = { group: THREE.Group; wheels: THREE.Group[] };

const wheel = (r: number, w: number, tyreM: THREE.Material, hubM: THREE.Material): THREE.Group => {
  const wg = new THREE.Group();
  const tyre = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 16), tyreM);
  tyre.rotation.x = Math.PI / 2;
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.42, r * 0.42, w + 0.02, 10), hubM);
  hub.rotation.x = Math.PI / 2;
  wg.add(tyre, hub);
  return wg;
};

/** a cylinder strut between two local points (bike frames, handles, forks) */
const tube = (a: [number, number, number], b: [number, number, number], r: number, m: THREE.Material): THREE.Mesh => {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
  const d = vb.clone().sub(va);
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 6), m);
  mesh.position.copy(va).addScaledVector(d, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return mesh;
};

const tyreM = () => lam("libTyre", () => ({ color: "#14161c" }));
const hubM = () => lam("libHub", () => ({ color: "#cfd6e4" }));
const shadowed = (g: THREE.Group) => { g.traverse((o) => { o.castShadow = true; o.receiveShadow = true; }); return g; };

// ---------------- motor (motorcycle) ----------------
/** a low-poly motorcycle: two wheels, tank + seat spine, slanted fork,
 *  handlebar and a headlight disc. Length ~1.9 m along x. */
export const motor = (opts: { col?: string } = {}): WheelRig => {
  const group = new THREE.Group();
  const wheels: THREE.Group[] = [];
  const bodyM = lam(`libMotor|${opts.col ?? ""}`, () => ({ color: opts.col ?? "#c2452e" }));
  const darkM = lam("libMotorDark", () => ({ color: "#23242c" }));
  for (const wx of [0.68, -0.68]) {
    const w = wheel(0.34, 0.09, tyreM(), hubM());
    w.position.set(wx, 0.34, 0); wheels.push(w); group.add(w);
  }
  const spine = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.16, 0.2), bodyM);
  spine.position.set(-0.02, 0.62, 0); spine.rotation.z = 0.1; group.add(spine);
  const tank = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.24, 0.3), bodyM);
  tank.position.set(0.22, 0.74, 0); tank.rotation.z = -0.12; group.add(tank);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.1, 0.26), darkM);
  seat.position.set(-0.42, 0.76, 0); group.add(seat);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.09, 0.2), bodyM);
  tail.position.set(-0.78, 0.82, 0); tail.rotation.z = 0.3; group.add(tail);
  group.add(tube([0.52, 0.78, 0], [0.68, 0.36, 0], 0.035, darkM)); // fork
  group.add(tube([0.52, 0.78, -0.2], [0.52, 0.86, 0.2], 0.03, darkM)); // handlebar across z
  const lampDisc = new THREE.Mesh(new THREE.CircleGeometry(0.075, 12),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.9, 1.1), fog: false }));
  lampDisc.position.set(0.6, 0.72, 0); lampDisc.rotation.y = Math.PI / 2; group.add(lampDisc);
  const engine = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.3, 0.3), lam("libMotorEng", () => ({ color: "#5a5f6a" })));
  engine.position.set(0, 0.42, 0); group.add(engine);
  return { group: shadowed(group), wheels };
};

// ---------------- sepeda (bicycle) ----------------
/** a bicycle: two thin wheels and a diamond frame of tubes, seat + bars */
export const sepeda = (opts: { col?: string } = {}): WheelRig => {
  const group = new THREE.Group();
  const wheels: THREE.Group[] = [];
  const frameM = lam(`libSepeda|${opts.col ?? ""}`, () => ({ color: opts.col ?? "#3f6fb5" }));
  for (const wx of [0.55, -0.55]) {
    const w = wheel(0.36, 0.045, tyreM(), hubM());
    w.position.set(wx, 0.36, 0); wheels.push(w); group.add(w);
  }
  const seatTop: [number, number, number] = [-0.18, 0.88, 0];
  const bars: [number, number, number] = [0.42, 0.92, 0];
  const crank: [number, number, number] = [-0.05, 0.38, 0];
  group.add(tube([-0.55, 0.36, 0], seatTop, 0.028, frameM));
  group.add(tube(seatTop, bars, 0.028, frameM));
  group.add(tube(bars, [0.55, 0.36, 0], 0.028, frameM));
  group.add(tube([0.55, 0.36, 0], crank, 0.028, frameM));
  group.add(tube(crank, [-0.55, 0.36, 0], 0.028, frameM));
  group.add(tube(crank, seatTop, 0.028, frameM));
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.05, 0.16), lam("libSepedaSeat", () => ({ color: "#4a3826" })));
  seat.position.set(-0.2, 0.92, 0); group.add(seat);
  group.add(tube([0.42, 0.92, -0.17], [0.42, 0.96, 0.17], 0.022, frameM));
  const pedal = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 12), lam("libSepedaCrank", () => ({ color: "#2c2e33" })));
  pedal.rotation.x = Math.PI / 2; pedal.position.copy(new THREE.Vector3(...crank)); group.add(pedal);
  return { group: shadowed(group), wheels };
};

// ---------------- becak (pedicab) ----------------
/** a becak: passenger bench with canopy at the FRONT (+x), two wheels under
 *  it, and the driver's saddle + single wheel + pedal frame behind */
export const becak = (opts: { col?: string; canopyCol?: string } = {}): WheelRig => {
  const group = new THREE.Group();
  const wheels: THREE.Group[] = [];
  const bodyM = lam(`libBecak|${opts.col ?? ""}`, () => ({ color: opts.col ?? "#3e7d5a" }));
  for (const wz of [0.62, -0.62]) {
    const w = wheel(0.36, 0.06, tyreM(), hubM());
    w.position.set(0.72, 0.36, wz); wheels.push(w); group.add(w);
  }
  const rear = wheel(0.36, 0.05, tyreM(), hubM());
  rear.position.set(-0.85, 0.36, 0); wheels.push(rear); group.add(rear);
  const benchBase = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.16, 1.25), bodyM);
  benchBase.position.set(0.72, 0.52, 0); group.add(benchBase);
  const benchBack = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.62, 1.25), bodyM);
  benchBack.position.set(0.32, 0.92, 0); group.add(benchBack);
  const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.09, 1.1), lam("libBecakSeat", () => ({ color: "#8f2f1c" })));
  cushion.position.set(0.78, 0.64, 0); group.add(cushion);
  for (const wz of [0.58, -0.58]) { // canopy posts + the curved-ish canopy (two slanted slabs)
    group.add(tube([0.38, 0.8, wz], [0.38, 1.78, wz], 0.028, bodyM));
    group.add(tube([1.06, 0.8, wz], [1.06, 1.78, wz], 0.028, bodyM));
  }
  const canM = lam(`libBecakCan|${opts.canopyCol ?? ""}`, () => ({ color: opts.canopyCol ?? "#e2d2ae", side: THREE.DoubleSide }));
  const canA = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.04, 1.3), canM);
  canA.position.set(0.55, 1.86, 0); canA.rotation.z = 0.35; group.add(canA);
  const canB = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.04, 1.3), canM);
  canB.position.set(0.92, 1.86, 0); canB.rotation.z = -0.35; group.add(canB);
  group.add(tube([-0.85, 0.36, 0], [-0.1, 0.55, 0], 0.03, bodyM)); // driver frame
  group.add(tube([-0.1, 0.55, 0], [0.3, 0.6, 0], 0.03, bodyM));
  const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.06, 0.2), lam("libBecakSaddle", () => ({ color: "#4a3826" })));
  saddle.position.set(-0.32, 0.98, 0); group.add(saddle);
  group.add(tube([-0.38, 0.9, 0], [-0.05, 1.02, 0], 0.026, bodyM));
  group.add(tube([-0.05, 1.02, -0.18], [-0.05, 1.06, 0.18], 0.022, bodyM));
  const foot = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 1.1), bodyM);
  foot.position.set(1.22, 0.3, 0); group.add(foot);
  return { group: shadowed(group), wheels };
};

// ---------------- truk (truck) ----------------
/** a cargo truck: cab + windshield at +x, big cargo box behind, six wheels */
export const truk = (opts: { col?: string; boxCol?: string } = {}): WheelRig => {
  const group = new THREE.Group();
  const wheels: THREE.Group[] = [];
  const cabM = lam(`libTrukCab|${opts.col ?? ""}`, () => ({ color: opts.col ?? "#d9903c" }));
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.5, 1.9), cabM);
  cab.position.set(2.05, 1.15, 0); group.add(cab);
  const shield = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.62), lam("libTrukGlass", () => ({ color: "#a9cdea" })));
  shield.position.set(2.81, 1.5, 0); shield.rotation.y = Math.PI / 2; group.add(shield);
  const shieldSide = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.55), lam("libTrukGlass", () => ({ color: "#a9cdea" })));
  shieldSide.position.set(2.3, 1.52, 0.96); group.add(shieldSide);
  const cargo = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.3, 2.1),
    lam(`libTrukBox|${opts.boxCol ?? ""}`, () => ({ color: opts.boxCol ?? "#e8e2d2" })));
  cargo.position.set(-0.65, 1.55, 0); group.add(cargo);
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(5.3, 0.25, 1.7), lam("libTrukChas", () => ({ color: "#2c2e33" })));
  chassis.position.set(0.45, 0.55, 0); group.add(chassis);
  for (const [wx, wz] of [[1.95, 0.95], [1.95, -0.95], [-1.35, 0.95], [-1.35, -0.95], [-2.15, 0.95], [-2.15, -0.95]] as const) {
    const w = wheel(0.44, 0.26, tyreM(), hubM());
    w.position.set(wx, 0.44, wz); wheels.push(w); group.add(w);
  }
  return { group: shadowed(group), wheels };
};

// ---------------- angkot (minibus) ----------------
/** an angkot: rounded-ish minibus body, a band of side windows, the sliding
 *  door outlined on the +z side, four wheels */
export const angkot = (opts: { col?: string } = {}): WheelRig => {
  const group = new THREE.Group();
  const wheels: THREE.Group[] = [];
  const bodyM = lam(`libAngkot|${opts.col ?? ""}`, () => ({ color: opts.col ?? "#57a639" }));
  const body = new THREE.Mesh(new THREE.BoxGeometry(3.7, 1.55, 1.7), bodyM);
  body.position.y = 1.12; group.add(body);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.14, 1.6), bodyM);
  roof.position.y = 1.96; group.add(roof);
  const skirt = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.3, 1.72), lam("libAngkotSkirt", () => ({ color: "#2c2e33" })));
  skirt.position.y = 0.42; group.add(skirt);
  const winM = lam("libAngkotWin", () => ({ color: "#a9cdea" }));
  for (let i = 0; i < 4; i++) for (const sz of [1, -1]) {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.55), winM);
    win.position.set(-1.35 + i * 0.82, 1.42, sz * 0.86);
    if (sz < 0) win.rotation.y = Math.PI;
    group.add(win);
  }
  const shield = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 0.6), winM);
  shield.position.set(1.86, 1.45, 0); shield.rotation.y = Math.PI / 2; group.add(shield);
  const doorLine = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.25, 0.03), lam("libAngkotDoor", () => ({ color: "#23242c" })));
  doorLine.position.set(1.15, 1.05, 0.86); group.add(doorLine);
  for (const [wx, wz] of [[1.3, 0.85], [1.3, -0.85], [-1.3, 0.85], [-1.3, -0.85]] as const) {
    const w = wheel(0.36, 0.22, tyreM(), hubM());
    w.position.set(wx, 0.36, wz); wheels.push(w); group.add(w);
  }
  return { group: shadowed(group), wheels };
};

// ---------------- perahu (boat) ----------------
/** a wooden perahu: hull from an extruded side profile (bow + stern tips
 *  raised), three bench seats inside. Bow points +x, floats with the hull
 *  base at y=0 — drop it on water at y≈-0.15. */
export const perahu = (opts: { col?: string; trimCol?: string } = {}): THREE.Group => {
  const group = new THREE.Group();
  const s = new THREE.Shape();
  s.moveTo(-2.4, 0.15); s.lineTo(-1.9, 0.55); s.lineTo(1.9, 0.55); s.lineTo(2.4, 0.15);
  s.lineTo(2.05, 0.0); s.lineTo(-2.05, 0.0); s.closePath();
  const hullGeo = new THREE.ExtrudeGeometry(s, { depth: 1.05, bevelEnabled: false });
  hullGeo.translate(0, 0, -0.525);
  const hull = new THREE.Mesh(hullGeo, lam(`libPerahu|${opts.col ?? ""}`, () => ({ color: opts.col ?? "#8a5a2c" })));
  group.add(hull);
  const rim = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.07, 1.14),
    lam(`libPerahuTrim|${opts.trimCol ?? ""}`, () => ({ color: opts.trimCol ?? "#3f6fb5" })));
  rim.position.y = 0.56; group.add(rim);
  const benchM = lam("libPerahuBench", () => ({ color: "#6e5232" }));
  for (const bx of [-1.3, 0, 1.3]) {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.05, 0.95), benchM);
    bench.position.set(bx, 0.42, 0); group.add(bench);
  }
  return shadowed(group);
};

// ---------------- gerobak (push cart) ----------------
/** a gerobak: wooden box body on two big wheels, push handles trailing at
 *  -x, and an umbrella on its mount pole shading the box */
export const gerobak = (opts: { col?: string; umbrellaCol?: string } = {}): WheelRig => {
  const group = new THREE.Group();
  const wheels: THREE.Group[] = [];
  const woodM = lam(`libGerobak|${opts.col ?? ""}`, () => ({ color: opts.col ?? "#a9805a" }));
  const box = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.85, 0.95), woodM);
  box.position.set(0.15, 0.95, 0); group.add(box);
  const lid = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.07, 1.0), lam("libGerobakLid", () => ({ color: "#6e5232" })));
  lid.position.set(0.15, 1.41, 0); group.add(lid);
  for (let i = 0; i < 3; i++) { // goods peeking over the rim
    const g = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 7),
      lam(`libGerobakG${i}`, () => ({ color: ["#e2453c", "#f2a03c", "#57a639"][i] })));
    g.position.set(-0.3 + i * 0.4, 1.5, (hashRnd(i, 51) - 0.5) * 0.4); group.add(g);
  }
  for (const wz of [0.56, -0.56]) {
    const w = wheel(0.5, 0.07, tyreM(), hubM());
    w.position.set(0.15, 0.5, wz); wheels.push(w); group.add(w);
  }
  for (const wz of [0.3, -0.3]) { // push handles
    group.add(tube([-0.6, 0.95, wz], [-1.55, 0.78, wz], 0.032, woodM));
  }
  const legM = lam("libGerobakLeg", () => ({ color: "#5d4630" }));
  for (const wz of [0.35, -0.35]) { // front rest legs
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.55, 0.07), legM);
    leg.position.set(0.8, 0.27, wz); group.add(leg);
  }
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.6, 6), legM);
  pole.position.set(-0.45, 2.1, -0.4); group.add(pole);
  const umb = new THREE.Mesh(new THREE.ConeGeometry(1.05, 0.42, 10, 1, true),
    lam(`libGerobakUmb|${opts.umbrellaCol ?? ""}`, () => ({ color: opts.umbrellaCol ?? "#e2453c", side: THREE.DoubleSide })));
  umb.position.set(-0.45, 2.95, -0.4); group.add(umb);
  return { group: shadowed(group), wheels };
};
