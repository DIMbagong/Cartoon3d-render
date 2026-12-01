// Model-file people for the library — real .glb characters loaded with
// GLTFLoader, following the proven bridge/world.ts pattern (shared
// promise cache + staticFile). Added 2026-12-01 on deaji's order to use
// a free model source and adapt it ("gunakan salah satu lalu
// modifikasi dan sesuaikan").
//
// SOURCE: Kenney "Mini Characters" (kenney.nl), CC0 — see README.md
// "models.ts" section for the full story (Quaternius UAC was the first
// pick but its Google Drive folder was quota-blocked from this VM;
// Quaternius UBC downloaded fine but is unclothed base meshes only).
// Each Mini GLB ships 31 animation clips (idle, walk, sprint, sit,
// emote-yes, emote-no, interact-*, pick-up, ...) and references ONE
// shared external atlas, `Textures/colormap.png`, relative to the
// .glb — kept alongside them in public/models/Textures/. The rig is
// a simple segmented
// hierarchy (root > torso/head/arms/legs), NOT a skinned mesh —
// SkeletonUtils.clone still handles it correctly.
//
// ADAPTATIONS applied here (the "modifikasi dan sesuaikan" part):
// - every model is measured at load and scaled so its height matches
//   the registry target (adults 1.7 m), origin dropped to the feet
//   (y = 0), so any person can be dropped into sets.ts staging
//   coordinates that were tuned for the procedural cast;
// - animation is driven DETERMINISTICALLY: setClip(name, atTime) +
//   update(tSeconds) sets the action's local time and evaluates the
//   mixer at delta 0 — a pure function of the frame, safe for
//   Remotion's parallel rendering (never wall-clock, never delta
//   accumulation);
// - an optional whole-body `tint` (the atlas texture prevents
//   per-part recolouring; tint multiplies the whole colormap).
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";
import { staticFile } from "remotion";

export type PersonModelDef = {
  file: string;          // under public/models/
  targetHeight: number;  // metres after normalisation
  label: string;         // human-readable, for catalogs/captions
};

export const PEOPLE_MODELS = {
  "pria-a": { file: "pria-a.glb", targetHeight: 1.7, label: "Pria kasual A (Kenney male-a)" },
  "wanita-a": { file: "wanita-a.glb", targetHeight: 1.62, label: "Wanita kasual A (Kenney female-a)" },
  "pria-c": { file: "pria-c.glb", targetHeight: 1.72, label: "Petugas polisi (Kenney male-c)" },
  "wanita-c": { file: "wanita-c.glb", targetHeight: 1.64, label: "Wanita kasual C (Kenney female-c)" },
  "pekerja": { file: "pekerja.glb", targetHeight: 1.7, label: "Pekerja (Kenney worker)" },
} as const satisfies Record<string, PersonModelDef>;

export type PersonName = keyof typeof PEOPLE_MODELS;

export type PersonRig = {
  /** Place this in the scene: origin at the feet, faces +Z. */
  group: THREE.Group;
  /** Animation clip names embedded in the model file. */
  clips: string[];
  /** Height after normalisation (metres). */
  height: number;
  /** Start a clip at timeline time `atTime` (seconds). Loops forever. */
  setClip: (name: string, atTime?: number) => void;
  /** Pose the current clip at timeline time t (seconds). Pure. */
  update: (t: number) => void;
  /** Whole-body colour multiply (atlas texture: no per-part tint). */
  setTint: (hex: number | null) => void;
};

type LoadedPerson = { scene: THREE.Group; animations: THREE.AnimationClip[] };
const cache = new Map<string, Promise<LoadedPerson>>();
const loader = new GLTFLoader();

const loadFile = (file: string): Promise<LoadedPerson> => {
  let p = cache.get(file);
  if (!p) {
    p = loader.loadAsync(staticFile(`models/${file}`)).then((g) => ({
      scene: g.scene as THREE.Group,
      animations: g.animations,
    }));
    cache.set(file, p);
  }
  return p;
};

/** Load one person (a fresh, independently animatable instance). */
export const loadPerson = async (
  name: PersonName,
  opts: { height?: number; clip?: string; tint?: number } = {},
): Promise<PersonRig> => {
  const def = PEOPLE_MODELS[name];
  const src = await loadFile(def.file);
  const inner = cloneSkinned(src.scene) as THREE.Group;

  // measure, then normalise: uniform scale to target height, feet at y=0
  const bbox = new THREE.Box3().setFromObject(inner);
  const rawH = Math.max(0.01, bbox.max.y - bbox.min.y);
  const target = opts.height ?? def.targetHeight;
  const s = target / rawH;
  inner.scale.setScalar(s);
  inner.position.y = -bbox.min.y * s;

  const group = new THREE.Group();
  group.add(inner);
  inner.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.castShadow = true;
      mesh.receiveShadow = false;
      mesh.frustumCulled = false; // bone-driven parts: static bbox lies
      // own material copies per instance, so setTint never leaks
      // into the cached source or a sibling instance
      mesh.material = Array.isArray(mesh.material)
        ? mesh.material.map((m) => m.clone())
        : mesh.material.clone();
    }
  });

  const mixer = new THREE.AnimationMixer(inner);
  const clips = src.animations.map((a) => a.name);
  let action: THREE.AnimationAction | null = null;
  let clipStart = 0;

  const rig: PersonRig = {
    group,
    clips,
    height: target,
    setClip: (clipName: string, atTime = 0) => {
      const clip = src.animations.find((a) => a.name === clipName) ?? src.animations[0];
      if (!clip) return;
      mixer.stopAllAction();
      action = mixer.clipAction(clip);
      action.setLoop(THREE.LoopRepeat, Infinity);
      action.enabled = true;
      action.play();
      clipStart = atTime;
    },
    update: (t: number) => {
      if (!action) return;
      const dur = action.getClip().duration || 1;
      action.time = ((t - clipStart) % dur + dur) % dur;
      mixer.update(0);
    },
    setTint: (hex: number | null) => {
      inner.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh) return;
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        mats.forEach((m) => {
          const sm = m as THREE.MeshStandardMaterial;
          if (hex === null) sm.color.setHex(0xffffff);
          else sm.color.setHex(hex);
        });
      });
    },
  };
  if (opts.tint !== undefined) rig.setTint(opts.tint);
  if (opts.clip) rig.setClip(opts.clip, 0);
  else if (clips.includes("idle")) rig.setClip("idle", 0);
  return rig;
};

/** Load several people at once (files are cached, instances are not). */
export const loadPeople = (names: PersonName[]): Promise<PersonRig[]> =>
  Promise.all(names.map((n) => loadPerson(n)));
