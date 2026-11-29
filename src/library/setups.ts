// Ready-made scene setups: a whole street, the blackout street, or a town
// square, assembled purely from library assets. Each returns {root, update?} —
// add root to your world, call update(f) per frame if present (beacon blink,
// porch flicker). Anchor constants mirror blackout's story layout so story
// code can stage actors against them.
import * as THREE from "three";
import { lam, Kit } from "../videos/bridge/build";
import { NOINK } from "../videos/bridge/ink";
import { makeHouse, houseRow } from "./houses";
import { makeGround, underlay } from "./ground";
import { streetLamp, powerPole, cellTower, fridge } from "./props";
import { pineTree, leafyTree } from "./nature";
import { hashRnd } from "./util";

export type SceneSet = { root: THREE.Group; update?: (f: number) => void };
type V3 = [number, number, number];

/** blackout's street layout: hero house centre-back, road along z, rows at |x| 10.5 */
export const STREET_ANCHORS = {
  HERO_AT: [0, 0, -9] as V3,
  PORCH_AT: [0, 0, -6.2] as V3,
  FRIDGE_AT: [-2.3, 0, -6.0] as V3,
  TOWER_AT: [-15, 0, -30] as V3,
  POLE_AT: [3.4, 0, -8.6] as V3,
  ROAD_HALF: 4.6,
  HOUSE_X: 10.5,
};

const treeAt = (root: THREE.Group, kit: Kit | undefined, x: number, z: number, h: number, seed: number) => {
  const t = kit ? leafyTree(kit, h, seed) : pineTree(h);
  if (!t) return;
  t.position.set(x, 0, z);
  root.add(t);
};

export type StreetSetOpts = {
  side?: "day" | "night";   // day: lit lamps, mixed windows; night: dark windows, lamps off
  seed?: number;
  kit?: Kit;                // leafy kit trees when given, pines otherwise
  colonial?: boolean;
};

/** a kampung street: asphalt road, two house rows, lamps, power poles, trees */
export const streetSet = (opts: StreetSetOpts = {}): SceneSet => {
  const root = new THREE.Group();
  const night = (opts.side ?? "day") === "night";
  const seed = opts.seed ?? 0;
  root.add(underlay({ col: night ? "#191b21" : "#3d5a2e" }));
  const road = makeGround({ kind: "asphalt", w: 9.2, h: 100, seed });
  road.position.z = -10;
  root.add(road);
  const windows = night ? "dark" as const : "mixed" as const;
  root.add(houseRow({ count: 4, side: -1, seed: seed + 1, windows, colonial: opts.colonial }));
  root.add(houseRow({ count: 4, side: 1, seed: seed + 11, windows, colonial: opts.colonial }));
  for (const [lx, lz] of [[-4.4, 2], [4.4, -4], [-4.4, -10], [4.4, -16]] as const) {
    const lamp = streetLamp({ on: !night });
    lamp.group.position.set(lx, 0, lz);
    root.add(lamp.group);
  }
  for (const [px, pz] of [[-4.2, -14], [4.2, 4]] as const) {
    const pole = powerPole({ cable: "intact", spanTo: [px < 0 ? 5.5 : -5.5, 4.6, -0.3] });
    pole.position.set(px, 0, pz);
    root.add(pole);
  }
  for (let i = 0; i < 6; i++) {
    const sx = i % 2 ? 1 : -1;
    treeAt(root, opts.kit, sx * (7.6 + hashRnd(i + seed, 31) * 1.4), 6 - i * 6.5, 3.4 + hashRnd(i + seed, 32) * 1.6, i + seed);
  }
  return { root };
};

export type BlackoutSetOpts = { seed?: number; kit?: Kit };

/** THE blackout street: streetSet's night twin with exactly ONE lit house —
 *  the hero's — plus dark neighbours, a cell tower whose beacon blinks (and,
 *  like the original, dies at f=340 unless beaconDies:false), the porch
 *  fridge, and the cut power cable. update(f) drives beacon + porch flicker. */
export const nightBlackoutSet = (opts: BlackoutSetOpts & { beaconDies?: boolean } = {}): SceneSet => {
  const root = new THREE.Group();
  const seed = opts.seed ?? 0;
  root.add(underlay({ col: "#191b21" }));
  const road = makeGround({ kind: "asphalt", w: 9.2, h: 100, seed });
  road.position.z = -10;
  root.add(road);
  // the hero house: the ONLY lit windows in the kampung
  const heroGlowMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.3, 1.45, 0.55), fog: false });
  const hero = makeHouse({ w: 8.6, wallH: 3.6, peakH: 5.6, depth: 5.6, bodyCol: "#8a7a5e", roofCol: "#4c3626", seed: 5, windows: "lit", door: false, porch: true });
  hero.position.set(...STREET_ANCHORS.HERO_AT);
  root.add(hero);
  const doorGlow = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 2.15), heroGlowMat);
  doorGlow.position.set(0, 1.32, -6.15); doorGlow.layers.set(NOINK); root.add(doorGlow);
  const spill = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.2),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(1.1, 0.66, 0.24), transparent: true, opacity: 0.30, fog: false, depthWrite: false }));
  spill.rotation.x = -Math.PI / 2; spill.position.set(0, 0.36, -5.2); spill.layers.set(NOINK); root.add(spill);
  const lampBall = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), heroGlowMat);
  lampBall.position.set(2.9, 2.6, -5.1); lampBall.layers.set(NOINK); root.add(lampBall);
  const porchLight = new THREE.PointLight("#ffb45e", 30, 16, 1.8);
  porchLight.position.set(0, 2.3, -5.4); root.add(porchLight);
  // every other house: dark
  root.add(houseRow({ count: 4, side: -1, seed: seed + 1, windows: "dark" }));
  root.add(houseRow({ count: 4, side: 1, seed: seed + 11, windows: "dark" }));
  for (let j = 0; j < 5; j++) { // rooftops behind the hero (the black city)
    const h = makeHouse({ w: 7 + hashRnd(j, 8) * 2, wallH: 3.4, peakH: 5.4, depth: 5.4, seed: j + 3, windows: "dark" });
    h.position.set(-16 + j * 8, 0, -22 - (j % 2) * 5);
    root.add(h);
  }
  // dead street lamps
  for (const [lx, lz] of [[-4.4, 2], [4.4, -4], [-4.4, -10], [4.4, -16]] as const) {
    const lamp = streetLamp({ on: false });
    lamp.group.position.set(lx, 0, lz);
    root.add(lamp.group);
  }
  // the tower + its dying beacon
  const tower = cellTower({ beaconOn: true });
  tower.group.position.set(...STREET_ANCHORS.TOWER_AT);
  root.add(tower.group);
  // the porch fridge, door shut
  const fr = fridge({ doorOpen: 0 });
  fr.group.position.set(STREET_ANCHORS.FRIDGE_AT[0], 0.32, STREET_ANCHORS.FRIDGE_AT[2]);
  fr.group.rotation.y = 0.5;
  root.add(fr.group);
  // the cut cable pole
  const pole = powerPole({ cable: "cut", spanTo: [-2.85, 4.15, -0.7] });
  pole.position.set(...STREET_ANCHORS.POLE_AT);
  root.add(pole);
  const update = (f: number) => {
    tower.beacon.visible = (opts.beaconDies ?? true) ? (f < 340 && (f % 40) < 26) : (f % 40) < 26;
    const t = f / 30;
    const flick = 1 + 0.03 * Math.sin(t * 12.7) + 0.02 * Math.sin(t * 31.3);
    porchLight.intensity = 30 * flick;
    heroGlowMat.color.setRGB(2.3 * flick, 1.45 * flick, 0.55 * flick);
  };
  return { root, update };
};
export type PlazaSetOpts = { seed?: number; kit?: Kit; side?: "day" | "night" };

/** parade's town square: stone plaza disc, a ring of houses facing in, lamps */
export const plazaSet = (opts: PlazaSetOpts = {}): SceneSet => {
  const root = new THREE.Group();
  const seed = opts.seed ?? 0;
  const night = opts.side === "night";
  root.add(underlay({ col: night ? "#191b21" : "#4a6a38" }));
  root.add(makeGround({ kind: "plaza", w: 34, seed }));
  const rim = new THREE.Mesh(new THREE.RingGeometry(17, 17.7, 64), lam("libPlazaRim", () => ({ color: "#8f8674" })));
  rim.rotation.x = -Math.PI / 2; rim.position.y = 0.002; rim.receiveShadow = true; root.add(rim);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.13;
    const r = 29 + hashRnd(i + seed, 3) * 3;
    const x = r * Math.sin(a), z = r * Math.cos(a);
    if (z < -20 && Math.abs(x) < 8) continue; // gap at the back (clock tower spot)
    const house = makeHouse({
      w: 6.5 + hashRnd(i + seed, 4) * 2, wallH: 3.4 + hashRnd(i + seed, 5) * 1.2, depth: 5.5,
      seed: i + seed, windows: night ? "dark" : "mixed",
      bodyCol: ["#e8d9b8", "#dfc2a0", "#e5cfae", "#d9b48f", "#ecdcc0", "#e0bfa5"][i % 6],
      roofCol: ["#a3512f", "#8f4a34", "#b05a35", "#96502f"][i % 4],
    });
    house.position.set(x, 0, z);
    house.rotation.y = Math.atan2(-x, -z) + Math.PI;
    root.add(house);
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.4;
    const lamp = streetLamp({ on: night });
    lamp.group.position.set(Math.sin(a) * 15.2, 0, Math.cos(a) * 15.2);
    root.add(lamp.group);
    treeAt(root, opts.kit, Math.sin(a + 0.3) * 21, Math.cos(a + 0.3) * 21, 4.5, i + seed);
  }
  return { root };
};
