// Proof composition B for models.ts (2026-12-01): the Quaternius
// UAC everyday people sourced via Poly Pizza (CC0) — the family
// deaji picked from the preview sheet ("Animated Woman" style:
// NORMAL proportions, everyday clothes, painted faces).
//
// REALITY CHECK (measured, not assumed): of the eight Poly Pizza
// downloads, only the two "CharacterArmature" exports pose
// correctly in three.js — wanita-b (white tee + orange pants) and
// wanita-gaun-hijau (green dress, red hair), both 1.80 m posed,
// 24 clips each (Idle/Walk/Wave/Interact/...). The other six
// ("HumanArmature" + "Armature" exports, incl. the only Man and
// deaji's picked Animated Woman) have scrambled skinning — bind
// pose spans ~4.8 m, parts smeared along Y — and are EXCLUDED
// (raw files stay in downloads-polypizza/ for a future Blender
// re-export; see models.ts header). This proof therefore stars
// the two working models with multiple instances.
//
// Three 90-frame shots — (a) street corner: the two women walking
// past each other (embedded Walk clips, in-place root, group
// slides), a third instance standing idle; (b) living room: the
// pair on Idle clips, MEDIUM shot (telephoto fov) so faces read;
// (c) street corner lineup of the two integrated models, full
// body. Shell follows PeopleModels.tsx (PMREM RoomEnvironment,
// ACES, PCFSoft; delayRender until models resolve). Silent.
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { QUALITY } from "./quality";
import { setLivingRoom, setStreetCorner } from "./sets";
import { loadPerson, pickClip, type PersonRig } from "./models";

export const PEOPLE_MODELS_B_TOTAL = 270;
const SHOT_LEN = 90;
const FPS = 30;

const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
const smooth = (p: number) => { const q = Math.min(1, Math.max(0, p)); return q * q * (3 - 2 * q); };

const GRADE = { bg: 0x8fb4cc, fogNear: 22, fogFar: 65, hemiSky: 0xcfe5ff, hemiGround: 0x5a6b4a, hemi: 0.85, keyColor: 0xfff4e0, key: 1.9, rimColor: 0xbcd7ff, rim: 0.4 };

const CAMS = [
  // A — street corner, walk-across
  { from: [0.3, 1.85, 10.4], to: [0.1, 1.72, 9.8], target: [0.1, 0.95, 0.9], fov: 38 },
  // B — living room MEDIUM shot: same camera position as the Kenney
  // proof (clear of the furniture) but telephoto fov so the pair
  // fills the frame chest-up and faces read
  { from: [0, 1.8, -2.6], to: [0.03, 1.74, -2.48], target: [0, 1.0, 0.75], fov: 25 },
  // C — lineup of the two integrated models, closer framing
  { from: [0, 1.9, 7.8], to: [0.2, 1.8, 7.3], target: [0, 0.9, 1.2], fov: 38 },
] as const;

type Cast = {
  aWalkB: PersonRig; aWalkGaun: PersonRig; aStand: PersonRig;
  bB: PersonRig; bGaun: PersonRig;
  cB: PersonRig; cGaun: PersonRig;
};

const walk = (rig: PersonRig) => { const c = pickClip(rig, "walk"); if (c) rig.setClip(c, 0); };

const buildCast = async (): Promise<Cast> => {
  const [aWalkB, aWalkGaun, aStand, bB, bGaun, cB, cGaun] =
    await Promise.all([
      loadPerson("wanita-b"), loadPerson("wanita-gaun-hijau"), loadPerson("wanita-b"),
      loadPerson("wanita-b"), loadPerson("wanita-gaun-hijau"),
      loadPerson("wanita-b"), loadPerson("wanita-gaun-hijau"),
    ]);
  walk(aWalkB);
  walk(aWalkGaun);
  // everyone else stays on the loader's default idle clip
  return { aWalkB, aWalkGaun, aStand, bB, bGaun, cB, cGaun };
};

const useCast = () => {
  const [cast, setCast] = useState<Cast | null>(null);
  const [handle] = useState(() => delayRender("people models B"));
  useEffect(() => { buildCast().then((c) => { setCast(c); continueRender(handle); }); }, [handle]);
  return cast;
};

const buildWorld = (cast: Cast) => {
  const root = new THREE.Group();
  const place = (parent: THREE.Group, rig: PersonRig, x: number, z: number, ry: number) => {
    rig.group.position.set(x, 0.04, z);
    rig.group.rotation.y = ry;
    parent.add(rig.group);
    return rig;
  };

  // ---------- shot A: street corner, two walkers + one standing ----------
  const shotA = new THREE.Group();
  shotA.add(setStreetCorner().group);
  place(shotA, cast.aWalkB, -2.6, 1.35, Math.PI / 2);
  place(shotA, cast.aWalkGaun, 2.6, 0.95, -Math.PI / 2);
  place(shotA, cast.aStand, 1.02, 0.35, 0.35);
  root.add(shotA);

  // ---------- shot B: living room, a standing conversation ----------
  const shotB = new THREE.Group();
  shotB.add(setLivingRoom().group);
  place(shotB, cast.bB, -0.28, 0.75, Math.PI - 0.5);
  place(shotB, cast.bGaun, 0.28, 0.75, Math.PI + 0.5);
  root.add(shotB);

  // ---------- shot C: the two integrated models, full body ----------
  const shotC = new THREE.Group();
  shotC.add(setStreetCorner().group);
  place(shotC, cast.cB, -0.58, 1.2, 0);
  place(shotC, cast.cGaun, 0.58, 1.2, 0);
  root.add(shotC);

  const all: PersonRig[] = [cast.aWalkB, cast.aWalkGaun, cast.aStand, cast.bB, cast.bGaun, cast.cB, cast.cGaun];
  const update = (f: number) => {
    const t = f / FPS;
    const shot = Math.min(2, Math.floor(f / SHOT_LEN));
    shotA.visible = shot === 0;
    shotB.visible = shot === 1;
    shotC.visible = shot === 2;
    if (shot === 0) {
      const p = (f / SHOT_LEN) % 1;
      cast.aWalkB.group.position.x = lerp(-2.6, 2.6, p);
      cast.aWalkGaun.group.position.x = lerp(2.6, -2.6, p);
    }
    all.forEach((r) => r.update(t));
    return shot;
  };
  return { group: root, update };
};

const Inner: React.FC<{ cast: Cast }> = ({ cast }) => {
  const f = useCurrentFrame();
  const { scene, gl } = useThree();
  const set = useThree((s) => s.set);
  const cam = useMemo(() => new THREE.PerspectiveCamera(38, 720 / 1280, 0.1, 200), []);
  useEffect(() => { set({ camera: cam }); }, [cam, set]);

  const rig = useMemo(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.1;
    gl.shadowMap.enabled = true;
    gl.shadowMap.type = THREE.PCFSoftShadowMap;
    const pmrem = new THREE.PMREMGenerator(gl);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.5;
    scene.background = new THREE.Color(GRADE.bg);
    scene.fog = new THREE.Fog(GRADE.bg, GRADE.fogNear, GRADE.fogFar);
    const hemi = new THREE.HemisphereLight(GRADE.hemiSky, GRADE.hemiGround, GRADE.hemi);
    const key = new THREE.DirectionalLight(GRADE.keyColor, GRADE.key);
    key.position.set(8, 13, 7);
    key.castShadow = true;
    key.shadow.mapSize.set(QUALITY.shadowMapSize, QUALITY.shadowMapSize);
    const d = 12;
    key.shadow.camera.left = -d; key.shadow.camera.right = d;
    key.shadow.camera.top = d; key.shadow.camera.bottom = -d;
    key.shadow.camera.near = 1; key.shadow.camera.far = 60;
    key.shadow.bias = -0.0004;
    key.target.position.set(0, 0, -1);
    key.shadow.camera.updateProjectionMatrix();
    const rim = new THREE.DirectionalLight(GRADE.rimColor, GRADE.rim);
    rim.position.set(-7, 5, -6);
    scene.add(hemi, key, key.target, rim);
    const world = buildWorld(cast);
    scene.add(world.group);
    return { world };
  }, [scene, gl, cast]);

  const shot = rig.world.update(f);
  const c = CAMS[shot];
  const p = smooth((f - shot * SHOT_LEN) / SHOT_LEN);
  cam.position.set(
    lerp(c.from[0], c.to[0], p),
    lerp(c.from[1], c.to[1], p),
    lerp(c.from[2], c.to[2], p),
  );
  cam.fov = c.fov;
  cam.lookAt(c.target[0], c.target[1], c.target[2]);
  cam.updateProjectionMatrix();
  return null;
};

export const PeopleModelsBVideo: React.FC = () => {
  const { width, height } = useVideoConfig();
  const cast = useCast();
  if (!cast) return null;
  return (
    <AbsoluteFill style={{ background: "#8fb4cc" }}>
      <ThreeCanvas width={width} height={height} shadows="soft"
        gl={{ antialias: true, stencil: false, powerPreference: "high-performance" }}
        camera={{ fov: 38, near: 0.1, far: 200, position: [0, 1.7, 11] }}>
        <Inner cast={cast} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
