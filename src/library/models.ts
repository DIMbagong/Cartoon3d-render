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
//
// SECOND FAMILY (added later the same day): the Quaternius UAC
// everyday people after all — deaji picked the style of Poly Pizza's
// "Animated Woman" (normal proportions, everyday clothes), and the
// SAME UAC characters are individually downloadable from Poly Pizza's
// CDN (static.poly.pizza), which is not Drive-blocked. All CC0 by
// Quaternius. Three rig families with prefixed clip names:
// "HumanArmature|Man_*" / "HumanArmature|Female_*" (11 clips),
// "Armature|*" (10 clips, one embedded texture), and
// "CharacterArmature|*" (24 clips, multi-part skins). All textures
// are embedded or vertex-colour — no external files needed.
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
  source?: string;       // asset provenance key (see header comment)
};

export const PEOPLE_MODELS = {
  "pria-a": { file: "pria-a.glb", targetHeight: 1.7, label: "Pria kasual A (Kenney male-a)", source: "kenney" },
  "wanita-a": { file: "wanita-a.glb", targetHeight: 1.62, label: "Wanita kasual A (Kenney female-a)", source: "kenney" },
  "pria-c": { file: "pria-c.glb", targetHeight: 1.72, label: "Petugas polisi (Kenney male-c)", source: "kenney" },
  "wanita-c": { file: "wanita-c.glb", targetHeight: 1.64, label: "Wanita kasual C (Kenney female-c)", source: "kenney" },
  "pekerja": { file: "pekerja.glb", targetHeight: 1.7, label: "Pekerja (Kenney worker)", source: "kenney" },
  // Quaternius UAC everyday people via Poly Pizza (CC0) — normal
  // proportions, everyday clothes; the family deaji approved.
  // ONLY the "CharacterArmature" exports survive three.js: the
  // "HumanArmature" / "Armature" uploads (Man, Animated Woman,
  // Woman in Dress, Woman Casual, Woman in Tank Top, Woman) have
  // scrambled skinning — even their bind pose spans ~4.8 m with
  // body parts smeared along Y (verified by per-mesh posed-bounds
  // measurement 2026-12-01; IBM rebuild does not fix them). Those
  // six files are kept ONLY in downloads-polypizza/ as raw material
  // for a future Blender re-export, never in public/models/.
  //
  // UPDATE 2026-12-02 (Method v4 Blender workshop): the first of
  // the six HAS been repaired — downloads-polypizza/906a0cbe…
  // (black top, red jacket sleeves, magenta hair). Diagnosis: the
  // geometry, weights and animations were always intact (Blender
  // renders + animates the raw file perfectly); the export's
  // bind data is inconsistent in a way strict glTF consumers
  // (three.js) smear on, and the character is authored at 4.62 m.
  // Repair = Blender 4.2.16 headless import → root rescale to
  // 1.70 m → clean GLB re-export (all 11 clips kept, clip names
  // back to "HumanArmature|Female_*") PLUS one surgical fix: the
  // Blender exporter corrupted exactly one animation channel —
  // Idle's UpperArm.R (its 2-key constant channel came back with
  // the arm pointing sideways in strict glTF math, verified by a
  // numpy glTF evaluator calibrated on wanita-b) — so that
  // channel's TRS keys were transplanted back from the original
  // file's world-space motion (~/workspace/tools/blender/work/
  // transplant.py). After the transplant, ALL 11 clips' arm/leg
  // bone directions match the original file's evaluated values.
  // Verified by Blender re-import (1.70 m, walk/sitting sane),
  // the numpy evaluator, and the PeopleRepair720 stillgate
  // proof. The other five broken files can follow the same route
  // (~/workspace/tools/blender/work/repair_export.py + evaluator
  // check per clip; transplant only if a channel comes back
  // corrupted).
  "wanita-b": { file: "wanita-b.glb", targetHeight: 1.68, label: "Wanita kaos putih + celana oranye (Quaternius 'Animated Woman B')", source: "quaternius-polypizza" },
  "wanita-gaun-hijau": { file: "wanita-gaun-hijau.glb", targetHeight: 1.66, label: "Wanita gaun hijau, rambut merah (Quaternius 'Animated Woman C')", source: "quaternius-polypizza" },
  "wanita-merah": { file: "wanita-merah.glb", targetHeight: 1.68, label: "Wanita lengan merah, rambut magenta (Quaternius 'Animated Woman' — DIPERBAIKI via Blender)", source: "quaternius-polypizza-blender-repaired" },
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

  const mixer = new THREE.AnimationMixer(inner);
  const clips = src.animations.map((a) => a.name);
  let action: THREE.AnimationAction | null = null;
  let clipStart = 0;
  const startClip = (clipName: string, atTime = 0) => {
    const clip = src.animations.find((a) => a.name === clipName) ?? src.animations[0];
    if (!clip) return;
    mixer.stopAllAction();
    action = mixer.clipAction(clip);
    action.setLoop(THREE.LoopRepeat, Infinity);
    action.enabled = true;
    action.play();
    clipStart = atTime;
  };

  // POSE BEFORE MEASURING — load-bearing order for SKINNED models:
  // measuring a freshly cloned skinned rig before its skeleton has
  // been evaluated returns a garbage bounds (~100x too large on the
  // Quaternius exports, verified 2026-12-01), which normalises the
  // person to a few centimetres tall. So: start the initial clip
  // (requested clip, else an idle clip — exact "idle" for Kenney,
  // first name containing "idle" for the prefixed Quaternius
  // names), evaluate it once, and only then measure.
  const initialClip = opts.clip
    ?? clips.find((c) => c === "idle")
    ?? clips.find((c) => c.toLowerCase().includes("idle"))
    ?? clips[0];
  if (initialClip) {
    startClip(initialClip, 0);
    if (action) {
      action.time = 0;
      mixer.update(0);
    }
  }
  inner.updateMatrixWorld(true);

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

  const rig: PersonRig = {
    group,
    clips,
    height: target,
    setClip: startClip,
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
  return rig;
};

/** Load several people at once (files are cached, instances are not). */
export const loadPeople = (names: PersonName[]): Promise<PersonRig[]> =>
  Promise.all(names.map((n) => loadPerson(n)));

/** Find a clip on a rig by case-insensitive substring — the rig
 * families prefix their clip names differently ("Man_Walk",
 * "Walking", "CharacterArmature|Walk"), so callers ask by role:
 * pickClip(rig, "walk"), pickClip(rig, "idle"), pickClip(rig, "wave"). */
export const pickClip = (rig: PersonRig, ...words: string[]): string | undefined => {
  for (const w of words) {
    const hit = rig.clips.find((c) => c.toLowerCase().includes(w.toLowerCase()));
    if (hit) return hit;
  }
  return undefined;
};
