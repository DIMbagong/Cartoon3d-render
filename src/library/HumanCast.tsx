// Proof composition for human.ts (2026-12-01): the NORMAL human cast.
// Three 90-frame shots on the sets.ts street corner — (a) a two-row
// lineup of all 7 HUMAN_PRESETS standing idle, full bodies head to
// feet; (b) a MEDIUM shot: pria talking, wanita listening, anak waving
// in front — framed tight enough that the faces read; (c) wanita and
// bapak walking across the sidewalk while petugas points. Shell
// follows the Robot.tsx / LibrarySets.tsx pattern (PMREM
// RoomEnvironment, ACES, PCFSoft soft shadows, useVideoConfig canvas).
// Silent — no <Audio>.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { QUALITY } from "./quality";
import { setStreetCorner } from "./sets";
import { buildHuman, HUMAN_PRESETS, poseHuman, type HumanChar, type HumanPoseMode } from "./human";

export const HUMAN_CAST_TOTAL = 270;
const SHOT_LEN = 90;

const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
const smooth = (p: number) => { const q = Math.min(1, Math.max(0, p)); return q * q * (3 - 2 * q); };

const GRADE = { bg: 0x8fb4cc, fogNear: 22, fogFar: 65, hemiSky: 0xcfe5ff, hemiGround: 0x5a6b4a, hemi: 0.85, keyColor: 0xfff4e0, key: 1.9, rimColor: 0xbcd7ff, rim: 0.4 };

const CAMS = [
  // A — lineup, wide and generous
  { from: [0, 1.75, 11.6], to: [0.35, 1.65, 11.0], target: [0, 0.92, 0.9] },
  // B — medium shot, faces readable
  { from: [0.05, 1.52, 4.85], to: [0.1, 1.47, 4.5], target: [0.02, 1.08, 1.2] },
  // C — walk-across, mid-wide
  { from: [0.3, 1.85, 9.2], to: [0.1, 1.7, 8.6], target: [0.1, 0.92, 0.9] },
] as const;

type Staged = { wrap: THREE.Group; ch: HumanChar; mode: HumanPoseMode; phase: number };

const buildWorld = () => {
  const root = new THREE.Group();
  const stage = (parent: THREE.Group, preset: string, x: number, z: number, ry: number, mode: HumanPoseMode, phase = 0): Staged => {
    const wrap = new THREE.Group();
    wrap.position.set(x, 0.04, z);
    wrap.rotation.y = ry;
    const ch = buildHuman(HUMAN_PRESETS[preset]);
    wrap.add(ch.group);
    parent.add(wrap);
    return { wrap, ch, mode, phase };
  };

  // ---------- shot A: the full cast lineup (two rows) ----------
  const shotA = new THREE.Group();
  shotA.add(setStreetCorner().group);
  const castA: Staged[] = [
    stage(shotA, "pria", -1.62, 1.55, 0, "idle"),
    stage(shotA, "wanita", -0.54, 1.55, 0, "idle", 1),
    stage(shotA, "anak", 0.54, 1.55, 0, "idle", 2),
    stage(shotA, "dokter", 1.62, 1.55, 0, "idle", 3),
    stage(shotA, "bapak", -1.08, 0.4, 0, "idle", 4),
    stage(shotA, "ibu", 0, 0.4, 0, "idle", 5),
    stage(shotA, "petugas", 1.08, 0.4, 0, "idle", 6),
  ];
  root.add(shotA);

  // ---------- shot B: medium — talk / listen / wave ----------
  const shotB = new THREE.Group();
  shotB.add(setStreetCorner().group);
  const castB: Staged[] = [
    stage(shotB, "pria", -0.34, 1.15, 0.45, "talk"),
    stage(shotB, "wanita", 0.34, 1.15, -0.45, "idle", 2),
    stage(shotB, "anak", 0.02, 1.62, -0.15, "wave", 1),
  ];
  root.add(shotB);

  // ---------- shot C: walk-across + point ----------
  const shotC = new THREE.Group();
  shotC.add(setStreetCorner().group);
  const walkerW = stage(shotC, "wanita", -2.8, 1.15, Math.PI / 2, "walk");
  const walkerB = stage(shotC, "bapak", -3.6, 0.7, Math.PI / 2, "walk", 2.2);
  const officer = stage(shotC, "petugas", 1.25, 0.45, 0.35, "point", 1);
  root.add(shotC);

  const update = (f: number) => {
    const t = f / 30;
    const shot = Math.min(2, Math.floor(f / SHOT_LEN));
    shotA.visible = shot === 0;
    shotB.visible = shot === 1;
    shotC.visible = shot === 2;
    if (shot === 0) {
      castA.forEach((s) => poseHuman(s.ch, t + s.phase, s.mode));
    } else if (shot === 1) {
      castB.forEach((s) => poseHuman(s.ch, t + s.phase, s.mode));
    } else {
      const p = (f - 2 * SHOT_LEN) / SHOT_LEN;
      walkerW.wrap.position.x = lerp(-2.8, 2.8, p);
      walkerB.wrap.position.x = lerp(-3.6, 2.0, p);
      poseHuman(walkerW.ch, t, "walk");
      poseHuman(walkerB.ch, t + walkerB.phase, "walk");
      poseHuman(officer.ch, t + officer.phase, "point");
    }
    return shot;
  };
  return { group: root, update };
};

const Inner: React.FC = () => {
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
    const world = buildWorld();
    scene.add(world.group);
    return { world };
  }, [scene, gl]);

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

export const HumanCastVideo: React.FC = () => {
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: "#8fb4cc" }}>
      <ThreeCanvas width={width} height={height} shadows="soft"
        gl={{ antialias: true, stencil: false, powerPreference: "high-performance" }}
        camera={{ fov: 38, near: 0.1, far: 200, position: [0, 1.7, 11] }}>
        <Inner />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
