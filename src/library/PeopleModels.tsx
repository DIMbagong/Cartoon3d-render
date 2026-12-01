// Proof composition for models.ts (2026-12-01): REAL .glb people
// (Kenney Mini Characters, CC0) integrated into the library, staged
// in sets.ts environments. Three 90-frame shots — (a) street corner:
// two people walking past each other (embedded `walk` clips, in-place
// root, the group slides), a worker standing idle; (b) living room:
// two people standing face to face on `idle`; (c) street corner
// lineup of all five integrated characters, full body. Shell follows
// the HumanCast.tsx pattern (PMREM RoomEnvironment, ACES, PCFSoft);
// async loading follows Bridge.tsx (delayRender until the models
// resolve). Silent — no <Audio>.
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { QUALITY } from "./quality";
import { setLivingRoom, setStreetCorner } from "./sets";
import { loadPerson, type PersonRig } from "./models";

export const PEOPLE_MODELS_TOTAL = 270;
const SHOT_LEN = 90;
const FPS = 30;

const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
const smooth = (p: number) => { const q = Math.min(1, Math.max(0, p)); return q * q * (3 - 2 * q); };

const GRADE = { bg: 0x8fb4cc, fogNear: 22, fogFar: 65, hemiSky: 0xcfe5ff, hemiGround: 0x5a6b4a, hemi: 0.85, keyColor: 0xfff4e0, key: 1.9, rimColor: 0xbcd7ff, rim: 0.4 };

const CAMS = [
  // A — street corner, walk-across (pulled back: the chibi models are wide)
  { from: [0.3, 1.85, 10.4], to: [0.1, 1.72, 9.8], target: [0.1, 0.95, 0.9] },
  // B — living room from the TV side: pair face the camera, angled
  // toward each other (chibi heads are ~0.55 m wide: frame them big)
  { from: [0, 1.92, -2.6], to: [0.03, 1.86, -2.48], target: [0, 0.75, 0.75] },
  // C — lineup, wide and generous (HumanCast shot A framing)
  { from: [0, 1.75, 11.6], to: [0.35, 1.65, 11.0], target: [0, 0.92, 0.9] },
] as const;

type Cast = {
  aWalkPria: PersonRig; aWalkWanita: PersonRig; aStand: PersonRig;
  bPria: PersonRig; bWanita: PersonRig;
  cPriaA: PersonRig; cWanitaA: PersonRig; cPekerja: PersonRig; cPriaC: PersonRig; cWanitaC: PersonRig;
};

const buildCast = async (): Promise<Cast> => {
  const [aWalkPria, aWalkWanita, aStand, bPria, bWanita, cPriaA, cWanitaA, cPekerja, cPriaC, cWanitaC] =
    await Promise.all([
      loadPerson("pria-a"), loadPerson("wanita-a"), loadPerson("pekerja"),
      loadPerson("pria-c"), loadPerson("wanita-c"),
      loadPerson("pria-a"), loadPerson("wanita-a"), loadPerson("pekerja"),
      loadPerson("pria-c"), loadPerson("wanita-c"),
    ]);
  aWalkPria.setClip("walk", 0);
  aWalkWanita.setClip("walk", 0);
  // everyone else stays on the loader's default `idle`
  return { aWalkPria, aWalkWanita, aStand, bPria, bWanita, cPriaA, cWanitaA, cPekerja, cPriaC, cWanitaC };
};

const useCast = () => {
  const [cast, setCast] = useState<Cast | null>(null);
  const [handle] = useState(() => delayRender("people models"));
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
  place(shotA, cast.aWalkPria, -2.6, 1.35, Math.PI / 2);
  place(shotA, cast.aWalkWanita, 2.6, 0.95, -Math.PI / 2);
  place(shotA, cast.aStand, 1.02, 0.35, 0.35);
  root.add(shotA);

  // ---------- shot B: living room, a standing conversation ----------
  const shotB = new THREE.Group();
  shotB.add(setLivingRoom().group);
  place(shotB, cast.bPria, -0.28, 0.75, Math.PI - 0.5);
  place(shotB, cast.bWanita, 0.28, 0.75, Math.PI + 0.5);
  root.add(shotB);

  // ---------- shot C: the full lineup, two rows ----------
  const shotC = new THREE.Group();
  shotC.add(setStreetCorner().group);
  place(shotC, cast.cPriaA, -1.1, 1.55, 0);
  place(shotC, cast.cWanitaA, 0, 1.55, 0);
  place(shotC, cast.cPekerja, 1.1, 1.55, 0);
  place(shotC, cast.cPriaC, -0.62, 0.35, 0);
  place(shotC, cast.cWanitaC, 0.62, 0.35, 0);
  root.add(shotC);

  const all = Object.values(cast);
  const update = (f: number) => {
    const t = f / FPS;
    const shot = Math.min(2, Math.floor(f / SHOT_LEN));
    shotA.visible = shot === 0;
    shotB.visible = shot === 1;
    shotC.visible = shot === 2;
    if (shot === 0) {
      const p = (f / SHOT_LEN) % 1;
      cast.aWalkPria.group.position.x = lerp(-2.6, 2.6, p);
      cast.aWalkWanita.group.position.x = lerp(2.6, -2.6, p);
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
  cam.lookAt(c.target[0], c.target[1], c.target[2]);
  cam.updateProjectionMatrix();
  return null;
};

export const PeopleModelsVideo: React.FC = () => {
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
