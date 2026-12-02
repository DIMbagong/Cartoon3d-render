// Proof composition for the Method v4 Blender-workshop repair
// (2026-12-02): wanita-merah — the first of the six broken Poly
// Pizza "HumanArmature" exports, repaired by a Blender 4.2.16
// headless re-export (see models.ts header for the full story).
// She stars in all three shots next to the two proven models:
// (a) street corner: wanita-merah walks across frame on her real
// Female_Walk clip while wanita-b stands idle; (b) living room
// MEDIUM shot: wanita-merah + wanita-gaun-hijau on Idle clips so
// her face reads; (c) street lineup of all three, full body, for
// scale/proportion comparison. Shell follows PeopleModelsB.tsx
// (PMREM RoomEnvironment, ACES, PCFSoft; delayRender until the
// models resolve). Silent.
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { QUALITY } from "./quality";
import { setLivingRoom, setStreetCorner } from "./sets";
import { loadPerson, pickClip, type PersonRig } from "./models";

export const PEOPLE_REPAIR_TOTAL = 270;
const SHOT_LEN = 90;
const FPS = 30;

const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
const smooth = (p: number) => { const q = Math.min(1, Math.max(0, p)); return q * q * (3 - 2 * q); };

const GRADE = { bg: 0x8fb4cc, fogNear: 22, fogFar: 65, hemiSky: 0xcfe5ff, hemiGround: 0x5a6b4a, hemi: 0.85, keyColor: 0xfff4e0, key: 1.9, rimColor: 0xbcd7ff, rim: 0.4 };

const CAMS = [
  // A — street corner, walk-across
  { from: [0.3, 1.85, 10.4], to: [0.1, 1.72, 9.8], target: [0.1, 0.95, 0.9], fov: 38 },
  // B — living room MEDIUM shot (telephoto so faces read)
  { from: [0, 1.8, -2.6], to: [0.03, 1.74, -2.48], target: [0, 1.0, 0.75], fov: 25 },
  // C — lineup of the three models, full body
  { from: [0, 1.9, 7.8], to: [0.2, 1.8, 7.3], target: [0, 0.9, 1.2], fov: 38 },
] as const;

type Cast = {
  aWalkMerah: PersonRig; aStandB: PersonRig;
  bMerah: PersonRig; bGaun: PersonRig;
  cMerah: PersonRig; cB: PersonRig; cGaun: PersonRig;
};

const walk = (rig: PersonRig) => { const c = pickClip(rig, "walk"); if (c) rig.setClip(c, 0); };

const buildCast = async (): Promise<Cast> => {
  const [aWalkMerah, aStandB, bMerah, bGaun, cMerah, cB, cGaun] =
    await Promise.all([
      loadPerson("wanita-merah"), loadPerson("wanita-b"),
      loadPerson("wanita-merah"), loadPerson("wanita-gaun-hijau"),
      loadPerson("wanita-merah"), loadPerson("wanita-b"), loadPerson("wanita-gaun-hijau"),
    ]);
  walk(aWalkMerah);
  walk(cMerah); // frozen mid-stride in the lineup via update(t) below
  return { aWalkMerah, aStandB, bMerah, bGaun, cMerah, cB, cGaun };
};

const useCast = () => {
  const [cast, setCast] = useState<Cast | null>(null);
  const [handle] = useState(() => delayRender("people repair proof"));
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

  // ---------- shot A: street corner, repaired model walks ----------
  const shotA = new THREE.Group();
  shotA.add(setStreetCorner().group);
  place(shotA, cast.aWalkMerah, -2.6, 1.35, Math.PI / 2);
  place(shotA, cast.aStandB, 1.02, 0.35, 0.35);
  root.add(shotA);

  // ---------- shot B: living room, a standing conversation ----------
  const shotB = new THREE.Group();
  shotB.add(setLivingRoom().group);
  place(shotB, cast.bMerah, -0.28, 0.75, Math.PI - 0.5);
  place(shotB, cast.bGaun, 0.28, 0.75, Math.PI + 0.5);
  root.add(shotB);

  // ---------- shot C: lineup of all three, full body ----------
  const shotC = new THREE.Group();
  shotC.add(setStreetCorner().group);
  place(shotC, cast.cB, -0.85, 1.2, 0);
  place(shotC, cast.cMerah, 0, 1.2, 0);
  place(shotC, cast.cGaun, 0.85, 1.2, 0);
  root.add(shotC);

  const all: PersonRig[] = [cast.aWalkMerah, cast.aStandB, cast.bMerah, cast.bGaun, cast.cMerah, cast.cB, cast.cGaun];
  const update = (f: number) => {
    const t = f / FPS;
    const shot = Math.min(2, Math.floor(f / SHOT_LEN));
    shotA.visible = shot === 0;
    shotB.visible = shot === 1;
    shotC.visible = shot === 2;
    if (shot === 0) {
      const p = (f / SHOT_LEN) % 1;
      cast.aWalkMerah.group.position.x = lerp(-2.6, 2.6, p);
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

export const PeopleRepairVideo: React.FC = () => {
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
