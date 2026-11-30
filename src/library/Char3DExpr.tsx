// EXPRESSION + ACCESSORY PROOF (2026-11-30): six char3d characters in the
// locked isometric style, each with a different face (flat / grin / stern /
// laugh / smile / wow), accessories (peci, glasses, cap) and gesture modes
// (idle / talk / wave / cheer). The reference channels' signature is a face
// that changes with the story beat — this still is the check that ours can.
// 30 frames @30fps, 720x1280, silent.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { buildStylizedCharacter, createPlazaGroundTexture, createSkyTexture, poseStylized, CHAR3D_PRESETS, CharAccessory, CharExpr, PoseMode, StylizedChar } from "./char3d";
import { QUALITY } from "./quality";

export const EXPR_FRAMES = 30;
const FPS = 30;

type Cast = { ch: StylizedChar; mode: PoseMode; phase: number };

const ROWS: { z: number; items: [string, CharExpr, CharAccessory, PoseMode, number][] }[] = [
  { z: -1.7, items: [["bapak", "flat", "peci", "idle", 1], ["dokter", "grin", "glasses", "talk", 1], ["petugas", "stern", "none", "idle", 1]] },
  { z: 1.7, items: [["ibu", "laugh", "none", "idle", 1], ["mascot", "smile", "none", "wave", 1], ["anak", "wow", "cap", "cheer", 0.78]] },
];
const SX = [-1.35, 0, 1.35];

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

  const grass = new THREE.Mesh(
    new THREE.CircleGeometry(45, 48),
    new THREE.MeshStandardMaterial({ color: 0x69a84f, roughness: 1 })
  );
  grass.rotation.x = -Math.PI / 2;
  grass.receiveShadow = true;
  scene.add(grass);
  const plaza = new THREE.Mesh(
    new THREE.CircleGeometry(7.5, 48),
    new THREE.MeshStandardMaterial({ map: createPlazaGroundTexture(), roughness: 0.9 })
  );
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.y = 0.02;
  plaza.receiveShadow = true;
  scene.add(plaza);

  const cast: Cast[] = [];
  ROWS.forEach((row, ri) => {
    row.items.forEach(([preset, expr, accessory, mode, scale], ci) => {
      const ch = buildStylizedCharacter({ ...CHAR3D_PRESETS[preset], expr, accessory });
      const wrap = new THREE.Group();
      wrap.position.set(SX[ci] * Math.SQRT2 + row.z, 0.02, row.z);
      wrap.rotation.y = Math.PI / 4;
      wrap.scale.setScalar(scale);
      wrap.add(ch.group);
      scene.add(wrap);
      cast.push({ ch, mode, phase: ri * 1.7 + ci * 2.3 });
    });
  });
  return cast;
};

const Inner: React.FC = () => {
  const f = useCurrentFrame();
  const { scene, gl, set } = useThree();
  const ortho = useMemo(() => new THREE.OrthographicCamera(-2.11, 2.11, 3.75, -3.75, 0.1, 200), []);
  useEffect(() => { set({ camera: ortho }); }, [ortho, set]);
  const cast = useMemo(() => buildScene(scene, gl), [scene, gl]);
  const t = f / FPS;
  const target = new THREE.Vector3(0, 1.0, 0);
  ortho.position.copy(target).add(new THREE.Vector3(40, 40, 40));
  ortho.lookAt(target);
  ortho.updateProjectionMatrix();
  for (const c of cast) poseStylized(c.ch, t + c.phase, c.mode);
  return null;
};

export const Char3DExpr: React.FC = () => {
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
