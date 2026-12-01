// Proof composition for the 2026-12-01 library expansion (machines.ts /
// figures.ts / sets.ts): three 90-frame shots built ONLY from the new
// reusable assets — (a) a workshop interior with the printing press,
// the balance scale on the bench, and two posed figures; (b) a library
// room with the dynamo on the reading table and a listening crowd;
// (c) a street corner with figures and the char3d mascot waving.
// Shell follows the Robot.tsx pattern (PMREM RoomEnvironment, ACES,
// PCFSoft soft shadows, useVideoConfig canvas). Silent — no <Audio>.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { QUALITY } from "./quality";
import { makeBalanceScale, makeBook, makeDynamo, makePrintingPress, workPrintingPress } from "./machines";
import { makeCrowd, makeFigure } from "./figures";
import { LIBRARY_TABLE_TOP_Y, setLibraryRoom, setStreetCorner, setWorkshop } from "./sets";
import { buildStylizedCharacter, CHAR3D_PRESETS, poseStylized } from "./char3d";

export const LIBRARY_SETS_TOTAL = 270;
const SHOT_LEN = 90;

const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
const smooth = (p: number) => { const q = Math.min(1, Math.max(0, p)); return q * q * (3 - 2 * q); };

type Grade = { bg: number; fogNear: number; fogFar: number; hemiSky: number; hemiGround: number; hemi: number; keyColor: number; key: number; rimColor: number; rim: number };
const GRADES: Grade[] = [
  // A — warm workshop
  { bg: 0x2a2019, fogNear: 13, fogFar: 32, hemiSky: 0xffe0b8, hemiGround: 0x4a3423, hemi: 0.55, keyColor: 0xfff1dd, key: 1.75, rimColor: 0xff8c3a, rim: 0.6 },
  // B — library lamplight
  { bg: 0x241a10, fogNear: 13, fogFar: 32, hemiSky: 0xffdfae, hemiGround: 0x3d2c1c, hemi: 0.5, keyColor: 0xffe8c4, key: 1.6, rimColor: 0xff9c4a, rim: 0.5 },
  // C — street daylight
  { bg: 0x8fb4cc, fogNear: 20, fogFar: 60, hemiSky: 0xcfe5ff, hemiGround: 0x5a6b4a, hemi: 0.85, keyColor: 0xfff4e0, key: 1.9, rimColor: 0xbcd7ff, rim: 0.4 },
];

const CAMS = [
  { from: [4.9, 2.5, 6.0], to: [4.1, 2.2, 5.1], target: [-0.3, 1.05, -0.9] },
  { from: [4.6, 2.7, 7.0], to: [3.9, 2.35, 6.2], target: [0, 0.95, 0.5] },
  { from: [5.8, 2.5, 8.8], to: [4.9, 2.2, 7.6], target: [-0.2, 1.05, 0.3] },
] as const;

const buildWorld = () => {
  const root = new THREE.Group();

  // ---------- shot A: workshop + printing press + figures ----------
  const shotA = new THREE.Group();
  shotA.add(setWorkshop().group);
  const press = makePrintingPress();
  press.group.position.set(-1.7, 0, -1.15);
  press.group.rotation.y = 0.3;
  press.group.scale.setScalar(0.88);
  shotA.add(press.group);
  const scale = makeBalanceScale();
  scale.group.position.set(1.95, 0.94, -3.0);
  scale.group.scale.setScalar(0.55);
  shotA.add(scale.group);
  const panBook = makeBook({ w: 0.44, h: 0.17, d: 0.32, coverCol: 0x7a2230 });
  panBook.position.set(0, -0.42, 0);
  scale.pans[0].add(panBook);
  const reader = makeFigure({ pose: "read", shirt: "#7a2e22", pants: "#33383f", seed: 3 });
  reader.group.position.set(1.15, 0, 0.95);
  reader.group.rotation.y = -0.5;
  shotA.add(reader.group);
  const pointer = makeFigure({ pose: "point", shirt: "#2e6e4e", pants: "#2e3a52", seed: 5 });
  pointer.group.position.set(1.95, 0, 0.35);
  pointer.group.rotation.y = -0.9;
  shotA.add(pointer.group);
  root.add(shotA);

  // ---------- shot B: library room + dynamo + crowd ----------
  const shotB = new THREE.Group();
  shotB.add(setLibraryRoom().group);
  const dynamo = makeDynamo();
  dynamo.group.position.set(0.1, LIBRARY_TABLE_TOP_Y, 0.2);
  dynamo.group.rotation.y = 0.55;
  dynamo.group.scale.setScalar(0.62);
  shotB.add(dynamo.group);
  const crowd = makeCrowd(3, 7);
  crowd.position.set(0, 0, 2.0);
  crowd.rotation.y = Math.PI;
  shotB.add(crowd);
  root.add(shotB);

  // ---------- shot C: street corner + figures + mascot ----------
  const shotC = new THREE.Group();
  shotC.add(setStreetCorner().group);
  const walker = makeFigure({ pose: "walk", shirt: "#c96a2e", pants: "#33383f", seed: 8 });
  walker.group.position.set(-1.7, 0.04, 1.0);
  walker.group.rotation.y = Math.PI / 2;
  shotC.add(walker.group);
  const stander = makeFigure({ pose: "stand", shirt: "#3f6fb5", pants: "#4a3b2c", seed: 11 });
  stander.group.position.set(1.5, 0.04, 0.65);
  stander.group.rotation.y = 0.35;
  shotC.add(stander.group);
  const listener = makeFigure({ pose: "listen", shirt: "#4a7a52", pants: "#23242a", seed: 13 });
  listener.group.position.set(2.45, 0.04, 1.35);
  listener.group.rotation.y = -0.5;
  shotC.add(listener.group);
  const mascotWrap = new THREE.Group();
  mascotWrap.position.set(0.15, 0.04, 0.95);
  const mascot = buildStylizedCharacter(CHAR3D_PRESETS.mascot);
  mascotWrap.add(mascot.group);
  shotC.add(mascotWrap);
  root.add(shotC);

  const update = (f: number) => {
    const t = f / 30;
    const shot = Math.min(2, Math.floor(f / SHOT_LEN));
    shotA.visible = shot === 0;
    shotB.visible = shot === 1;
    shotC.visible = shot === 2;
    if (shot === 0) {
      workPrintingPress(press, t, 1.5, 0.45);
      scale.balance(t);
    } else if (shot === 1) {
      dynamo.rotor.rotation.x = t * 1.4;
      dynamo.glowMat.emissiveIntensity = 0.7 + 0.25 * Math.sin(t * 2.4);
    } else {
      poseStylized(mascot, t, "wave");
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
    const bg = new THREE.Color(GRADES[0].bg);
    scene.background = bg;
    const fog = new THREE.Fog(GRADES[0].bg, 13, 32);
    scene.fog = fog;
    const hemi = new THREE.HemisphereLight(0xffe0b8, 0x4a3423, 0.55);
    const key = new THREE.DirectionalLight(0xfff1dd, 1.75);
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
    const rim = new THREE.DirectionalLight(0xff8c3a, 0.6);
    rim.position.set(-7, 5, -6);
    scene.add(hemi, key, key.target, rim);
    const world = buildWorld();
    scene.add(world.group);
    return { world, hemi, key, rim, bg, fog };
  }, [scene, gl]);

  const shot = rig.world.update(f);
  const gr = GRADES[shot];
  rig.bg.setHex(gr.bg);
  rig.fog.color.setHex(gr.bg);
  rig.fog.near = gr.fogNear;
  rig.fog.far = gr.fogFar;
  rig.hemi.color.setHex(gr.hemiSky);
  rig.hemi.groundColor.setHex(gr.hemiGround);
  rig.hemi.intensity = gr.hemi;
  rig.key.color.setHex(gr.keyColor);
  rig.key.intensity = gr.key;
  rig.rim.color.setHex(gr.rimColor);
  rig.rim.intensity = gr.rim;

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

export const LibrarySetsVideo: React.FC = () => {
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: "#2a2019" }}>
      <ThreeCanvas width={width} height={height} shadows="soft"
        gl={{ antialias: true, stencil: false, powerPreference: "high-performance" }}
        camera={{ fov: 38, near: 0.1, far: 200, position: [4.6, 2.4, 5.6] }}>
        <Inner />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
