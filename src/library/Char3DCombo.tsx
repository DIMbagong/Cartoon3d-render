// COMBINATION PROOF (2026-11-30): deaji's true-3D stylized characters
// (char3d.ts, v3-fixed) acting inside OUR isometric library world —
// makeHouse (one with the new doorGlow), pineTree, streetLamp — under the
// locked iso camera and the quality-v2 standard. The characters keep
// their native clean standard-material look (ACES, PCF soft shadows, no
// composer); the library assets keep their lam/TONE look. One rig lights
// both: hemi + warm key + rim.
// 90 frames @30fps, 720x1280, silent.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { buildStylizedCharacter, createSkyTexture, poseStylized, CHAR3D_PRESETS, StylizedChar } from "./char3d";
import { makeHouse } from "./houses";
import { pineTree } from "./nature";
import { streetLamp } from "./props";
import { QUALITY } from "./quality";

export const COMBO_FRAMES = 90;
const FPS = 30;
const TARGET0 = new THREE.Vector3(0, 1.15, 0);

type Cast = { ch: StylizedChar; wrap: THREE.Group; phase: number; hero: boolean };

const buildScene = (scene: THREE.Scene, gl: THREE.WebGLRenderer): Cast[] => {
  gl.toneMapping = THREE.ACESFilmicToneMapping;
  gl.toneMappingExposure = 1.05;
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = THREE.PCFSoftShadowMap;
  scene.background = createSkyTexture();
  scene.fog = new THREE.FogExp2(0xd9ecff, 0.008);

  const hemi = new THREE.HemisphereLight(0xdbeeff, 0x8d7b68, 0.75);
  const key = new THREE.DirectionalLight(0xffe3b3, 2.2);
  key.position.set(6, 10, 5);
  key.castShadow = true;
  key.shadow.mapSize.set(QUALITY.shadowMapSize, QUALITY.shadowMapSize);
  const d = 11;
  key.shadow.camera.left = -d; key.shadow.camera.right = d;
  key.shadow.camera.top = d; key.shadow.camera.bottom = -d;
  key.shadow.camera.near = 1; key.shadow.camera.far = 40;
  key.shadow.bias = -0.0005;
  key.shadow.camera.updateProjectionMatrix();
  const rim = new THREE.DirectionalLight(0xa3d5ff, 0.7);
  rim.position.set(-5, 5, -5);
  scene.add(hemi, key, rim);

  const world = new THREE.Group();
  // grass, road, sidewalk
  const grass = new THREE.Mesh(
    new THREE.CircleGeometry(45, 48),
    new THREE.MeshStandardMaterial({ color: 0x69a84f, roughness: 1 })
  );
  grass.rotation.x = -Math.PI / 2;
  grass.receiveShadow = true;
  world.add(grass);
  const road = new THREE.Mesh(
    new THREE.BoxGeometry(34, 0.04, 4.6),
    new THREE.MeshStandardMaterial({ color: 0x3c4148, roughness: 0.95 })
  );
  road.position.set(0, 0.02, 4.6);
  road.receiveShadow = true;
  world.add(road);
  const walk = new THREE.Mesh(
    new THREE.BoxGeometry(34, 0.12, 2.4),
    new THREE.MeshStandardMaterial({ color: 0xb9b0a2, roughness: 0.9 })
  );
  walk.position.set(0, 0.06, 1.35);
  walk.receiveShadow = true;
  world.add(walk);
  // library houses: the left one shows off the new built-in doorGlow
  // Portrait-iso staging: the visible band is the diagonal where
  // (x - z) stays within ±2.5 — background pieces are placed on it.
  const houseA = makeHouse({ seed: 3, windows: "dark", doorGlow: true });
  houseA.position.set(-4.8, 0, -5.5);
  world.add(houseA);
  const houseB = makeHouse({ seed: 5, windows: "mixed" });
  houseB.position.set(0.5, 0, -7.5);
  world.add(houseB);
  const pine1 = pineTree(2.2);
  pine1.position.set(-5.4, 0, -3.2);
  world.add(pine1);
  const lamp = streetLamp({ on: false, h: 3.4 });
  lamp.group.position.set(2.3, 0, -0.5);
  world.add(lamp.group);
  scene.add(world);

  // the cast: hero mascot waves, neighbours idle (breath + head sway)
  const mk = (preset: string, x: number, z: number, ry: number, phase: number, hero: boolean): Cast => {
    const ch = buildStylizedCharacter(CHAR3D_PRESETS[preset]);
    const wrap = new THREE.Group();
    wrap.position.set(x, 0.12, z);
    wrap.rotation.y = ry;
    wrap.add(ch.group);
    scene.add(wrap);
    return { ch, wrap, phase, hero };
  };
  return [
    mk("mascot", 1.35, 1.3, Math.PI / 4, 0, true),
    mk("warga", 0.1, 0.8, Math.PI / 4 + 0.14, 2.1, false),
    mk("tetangga", 2.6, 0.8, Math.PI / 4 - 0.14, 4.4, false),
  ];
};

const Inner: React.FC = () => {
  const f = useCurrentFrame();
  const { scene, gl, set } = useThree();
  const ortho = useMemo(() => {
    const o = new THREE.OrthographicCamera(-2.11, 2.11, 3.75, -3.75, 0.1, 200);
    return o;
  }, []);
  useEffect(() => { set({ camera: ortho }); }, [ortho, set]);
  const cast = useMemo(() => buildScene(scene, gl), [scene, gl]);
  const t = f / FPS;
  // locked iso angle, flat slide along the screen-horizontal world axis
  const slide = -0.35 + 0.7 * (f / (COMBO_FRAMES - 1));
  const target = TARGET0.clone().add(new THREE.Vector3(slide / Math.SQRT2, 0, -slide / Math.SQRT2));
  ortho.position.copy(target).add(new THREE.Vector3(40, 40, 40));
  ortho.lookAt(target);
  ortho.updateProjectionMatrix();
  for (const c of cast) {
    if (c.hero) {
      poseStylized(c.ch, t);
    } else {
      // neighbours: quiet idle — breath bob + gentle head sway, arms rest
      c.ch.group.position.y = Math.sin(t * 2.0 + c.phase) * 0.015;
      c.ch.headGroup.rotation.z = Math.sin(t * 1.5 + c.phase) * 0.03;
      c.ch.headGroup.rotation.y = Math.sin(t * 0.9 + c.phase) * 0.06;
      c.ch.leftArmPivot.rotation.z = -2.05 + Math.sin(t * 2.0 + c.phase) * 0.03;
    }
  }
  return null;
};

export const Char3DCombo: React.FC = () => {
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: "#8ec5fc" }}>
      <ThreeCanvas width={width} height={height} shadows="soft" gl={{ antialias: true, stencil: false, powerPreference: "high-performance" }}
        camera={{ fov: 40, near: 0.1, far: 200, position: [40, 40, 40] }}>
        <Inner />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
