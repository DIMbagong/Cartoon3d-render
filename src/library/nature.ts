// Trees and plants. The pine is moon/world.ts's hand-built cone pine (no kit
// needed); the rest wrap bridge/build.ts kitClone(), whose VEG branch draws
// the Kenney names as procedural cartoon vegetation — so they work even when
// the GLB kit failed to load a model. Every function returns an Object3D with
// its base at y=0, `h` = total height in metres.
import * as THREE from "three";
import { lam, kitClone, Kit } from "../videos/bridge/build";
import { hashRnd } from "./util";

/** the moon pine: trunk + three stacked foliage cones */
export const pineTree = (h = 3, opts: { folCol?: string; trunkCol?: string } = {}): THREE.Group => {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, h * 0.3, 6),
    lam(`libPineTrunk|${opts.trunkCol ?? ""}`, () => ({ color: opts.trunkCol ?? "#2c2018" })));
  trunk.position.y = h * 0.15; g.add(trunk);
  const fol = lam(`libPineFol|${opts.folCol ?? ""}`, () => ({ color: opts.folCol ?? "#17382b" }));
  for (let i = 0; i < 3; i++) {
    const r = h * (0.34 - i * 0.075), y = h * (0.32 + i * 0.21);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h * 0.42, 8), fol);
    cone.position.y = y + h * 0.18; g.add(cone);
  }
  g.traverse((o) => { o.castShadow = true; o.receiveShadow = true; });
  return g;
};

/** any Kenney/procedural plant by kit name ("tree_oak", "plant_bush", ...) */
export const kitPlant = (kit: Kit, name: string, h: number, seed = 0): THREE.Object3D | null => {
  const o = kitClone(kit, name, h);
  if (o && seed) o.rotation.y = hashRnd(seed, 77) * Math.PI * 2;
  return o;
};

/** round-canopy leafy tree (kit name tree_oak) */
export const leafyTree = (kit: Kit, h = 6, seed = 0) => kitPlant(kit, "tree_oak", h, seed);
/** fat round tree (tree_fat) */
export const fatTree = (kit: Kit, h = 6, seed = 0) => kitPlant(kit, "tree_fat", h, seed);
/** tall poplar-like tree (tree-high-round) */
export const tallTree = (kit: Kit, h = 8, seed = 0) => kitPlant(kit, "tree-high-round", h, seed);
/** cone evergreen (tree_cone) — the procedural twin of pineTree */
export const coneTree = (kit: Kit, h = 6, seed = 0) => kitPlant(kit, "tree_cone", h, seed);
/** leafy bush (plant_bushLarge) */
export const bush = (kit: Kit, h = 1.2, seed = 0) => kitPlant(kit, "plant_bushLarge", h, seed);
/** a 3.3 m rounded hedge segment (hedge) */
export const hedge = (kit: Kit, h = 1.5, seed = 0) => kitPlant(kit, "hedge", h, seed);
