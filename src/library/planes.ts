// Aviation assets in the library's toon language: a stylized airliner, an
// ATC tower with a spinnable radar bar, and puffy low-poly clouds. The plane
// faces local +x with its fuselage centre at the origin (cruise altitude is
// the group's y). Ground assets sit on y=0.
import * as THREE from "three";
import { lam, Kit } from "../videos/bridge/build";

const shadowed = (g: THREE.Group) => { g.traverse((o) => { o.castShadow = true; o.receiveShadow = true; }); return g; };

export type PlaneOpts = { body?: string; accent?: string; scale?: number };

/** a stylized airliner, nose toward +x, fuselage ±6 units long (12 total) */
export const makePlane = (kit: Kit, opts: PlaneOpts = {}): THREE.Group => {
  void kit;
  const group = new THREE.Group();
  const bodyM = lam(`libPlaneBody|${opts.body ?? ""}`, () => ({ color: opts.body ?? "#ffffff" }));
  const accM = lam(`libPlaneAcc|${opts.accent ?? ""}`, () => ({ color: opts.accent ?? "#1668d6" }));
  const glassM = lam("libPlaneGlass", () => ({ color: "#20303e" }));
  const darkM = lam("libPlaneDark", () => ({ color: "#3a4150" }));

  // fuselage: capsule along x (radius 1.1, total length 12)
  const fus = new THREE.Mesh(new THREE.CapsuleGeometry(1.1, 9.8, 6, 14), bodyM);
  fus.rotation.z = Math.PI / 2;
  group.add(fus);
  // upswept tail cone
  const tailCone = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 1.02, 3.4, 12), bodyM);
  tailCone.position.set(-6.6, 0.42, 0); tailCone.rotation.z = Math.PI / 2 - 0.38;
  group.add(tailCone);
  // belly accent stripe
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.3, 2.24), accM);
  stripe.position.set(0.1, -0.62, 0);
  group.add(stripe);
  // window bands on both flanks
  for (const sz of [1, -1]) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.34, 0.05), glassM);
    band.position.set(0.3, 0.28, sz * 1.08);
    group.add(band);
  }
  // cockpit band: dark cap over the nose top
  const cockpit = new THREE.Mesh(new THREE.SphereGeometry(1.12, 14, 10), glassM);
  cockpit.scale.set(0.5, 0.46, 0.94);
  cockpit.position.set(4.85, 0.34, 0);
  group.add(cockpit);
  // main wing: swept flattened box, low-mid
  const wing = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.16, 11.6), bodyM);
  wing.position.set(-0.35, -0.42, 0); wing.rotation.y = 0.30;
  group.add(wing);
  for (const sz of [1, -1]) { // winglets
    const wl = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.75, 0.12), accM);
    wl.position.set(-1.95, 0.05, sz * 5.55); wl.rotation.y = 0.30; wl.rotation.x = sz * -0.25;
    group.add(wl);
    // engines under the wing
    const eng = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 1.8, 12), accM);
    eng.rotation.z = Math.PI / 2;
    eng.position.set(0.55, -1.0, sz * 2.6);
    group.add(eng);
    const intake = new THREE.Mesh(new THREE.CircleGeometry(0.36, 12), darkM);
    intake.position.set(1.46, -1.0, sz * 2.6); intake.rotation.y = Math.PI / 2;
    group.add(intake);
  }
  // vertical fin (accent) + horizontal stabilizers
  const fin = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.3, 0.18), accM);
  fin.position.set(-5.9, 1.75, 0); fin.rotation.z = -0.28;
  group.add(fin);
  const stab = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.14, 5.4), bodyM);
  stab.position.set(-6.1, 0.72, 0); stab.rotation.y = 0.28;
  group.add(stab);

  if (opts.scale && opts.scale !== 1) group.scale.setScalar(opts.scale);
  return shadowed(group);
};

export type AtcTower = { group: THREE.Group; radar: THREE.Group };

/** an ATC tower (~12 units tall): tapered shaft, glass cab, roof disc and a
 *  radar bar on a spinnable mount — rotate `radar.rotation.y` to sweep. */
export const makeAtcTower = (kit: Kit): AtcTower => {
  void kit;
  const group = new THREE.Group();
  const concM = lam("libAtcConc", () => ({ color: "#d8d2c2" }));
  const glassM = lam("libAtcGlass", () => ({ color: "#7fb2d9" }));
  const roofM = lam("libAtcRoof", () => ({ color: "#8a4a3a" }));
  const base = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.0, 5.2), concM);
  base.position.y = 0.5; group.add(base);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.8, 8.2, 10), concM);
  shaft.position.y = 5.1; group.add(shaft);
  const cab = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 1.65, 1.7, 8), glassM);
  cab.position.y = 9.9; group.add(cab);
  const cabBase = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.35, 8), concM);
  cabBase.position.y = 8.95; group.add(cabBase);
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.35, 0.28, 8), roofM);
  roof.position.y = 10.9; group.add(roof);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.1, 6), concM);
  mast.position.y = 11.55; group.add(mast);
  const radar = new THREE.Group();
  radar.position.y = 12.15;
  const bar = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.2, 0.55), lam("libAtcRadar", () => ({ color: "#e8e4da" })));
  radar.add(bar);
  group.add(radar);
  return { group: shadowed(group), radar };
};

/** a puffy cloud: 4–6 flattened white spheres clustered into a soft blob */
export const makeCloud = (kit: Kit, scale = 1): THREE.Group => {
  void kit;
  const group = new THREE.Group();
  const m = lam("libCloud", () => ({ color: "#ffffff" }));
  const puffs: [number, number, number, number][] = [
    [0, 0, 0, 2.6], [2.2, -0.25, 0.4, 1.9], [-2.1, -0.3, -0.3, 1.8],
    [1.0, 0.55, -0.7, 1.6], [-1.0, 0.5, 0.8, 1.5], [3.6, -0.5, -0.5, 1.25],
  ];
  for (const [x, y, z, r] of puffs) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 9), m);
    s.position.set(x, y, z);
    s.scale.y = 0.55;
    group.add(s);
  }
  if (scale !== 1) group.scale.setScalar(scale);
  return group;
};
