// The toon car, generalized from moon/world.ts: boxy body + nose, cabin with
// pillars and glass, four spinnable wheels, headlight discs with glow sprites
// and tail lights. Local space: nose points +x, ground at y=0.
import * as THREE from "three";
import { lam } from "../videos/bridge/build";
import { radialTex } from "./util";

export type CarOpts = {
  bodyCol?: string;   // default "#d94f30" (the moon car red)
  cabinCol?: string;  // roof / pillars / far panel, default a darker red
  glassCol?: string;
  scale?: number;     // uniform scale of the whole car, default 1
  openCabin?: boolean; // true = convertible: no roof, no far glass panel
  headlights?: boolean; // lamp discs + glow sprites, default true
};

export type CarRig = { group: THREE.Group; wheels: THREE.Group[] };

/** build a car; spin rig.wheels[i].rotation.z to roll it */
export const makeCar = (opts: CarOpts = {}): CarRig => {
  const group = new THREE.Group();
  const wheels: THREE.Group[] = [];
  const body = lam(`libCarBody|${opts.bodyCol ?? ""}`, () => ({ color: opts.bodyCol ?? "#d94f30" }));
  const dark = lam(`libCarCabin|${opts.cabinCol ?? ""}`, () => ({ color: opts.cabinCol ?? "#8f2f1c" }));
  const lower = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.62, 1.62), body); lower.position.y = 0.62;
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.4, 1.5), body); nose.position.set(1.95, 0.52, 0);
  group.add(lower, nose);
  if (!opts.openCabin) {
    const farPanel = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.62, 0.06), dark); farPanel.position.set(-0.15, 1.22, -0.72);
    const glassFar = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.46), lam("libCarGlass", () => ({ color: opts.glassCol ?? "#a9cdea" })));
    glassFar.position.set(-0.15, 1.24, -0.68);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.09, 1.52), dark); roof.position.set(-0.15, 1.57, 0);
    group.add(farPanel, glassFar, roof);
  }
  const pillarF = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.62, 0.06), dark); pillarF.position.set(0.78, 1.22, 0.72);
  const pillarR = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.62, 0.06), dark); pillarR.position.set(-1.08, 1.22, 0.72);
  const sill = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.1, 0.06), dark); sill.position.set(-0.15, 0.95, 0.72);
  group.add(pillarF, pillarR, sill);
  const wheelM = lam("libCarWheel", () => ({ color: "#14161c" })), hubM = lam("libCarHub", () => ({ color: "#cfd6e4" }));
  for (const [wx, wz] of [[1.25, 0.82], [1.25, -0.82], [-1.25, 0.82], [-1.25, -0.82]] as const) {
    const wg = new THREE.Group(); wg.position.set(wx, 0.37, wz);
    const tyre = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.37, 0.24, 18), wheelM); tyre.rotation.x = Math.PI / 2;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.26, 12), hubM); hub.rotation.x = Math.PI / 2;
    wg.add(tyre, hub); wheels.push(wg); group.add(wg);
  }
  if (opts.headlights ?? true) {
    const glowT = radialTex("headlamp", "rgba(255,233,168,1)", "rgba(255,233,168,0)");
    for (const hz of [0.5, -0.5]) {
      const lampDisc = new THREE.Mesh(new THREE.CircleGeometry(0.1, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.0, 1.2), fog: false }));
      lampDisc.position.set(2.33, 0.66, hz); lampDisc.rotation.y = Math.PI / 2; group.add(lampDisc);
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: new THREE.Color(1.5, 1.25, 0.7), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      glow.position.set(2.42, 0.66, hz); glow.scale.setScalar(1.1); group.add(glow);
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 0.3), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.8, 0.35, 0.25), fog: false }));
      tail.position.set(-1.78, 0.7, hz); group.add(tail);
    }
  }
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 2.6),
    new THREE.MeshBasicMaterial({ map: radialTex("carblob", "rgba(0,0,0,0.42)", "rgba(0,0,0,0)"), transparent: true, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2; blob.position.y = 0.03; group.add(blob);
  group.traverse((o) => { o.castShadow = true; o.receiveShadow = true; });
  if (opts.scale && opts.scale !== 1) group.scale.setScalar(opts.scale);
  return { group, wheels };
};
