// CAST LINEUP PROOF (2026-11-30): the char3d cast (CHAR3D_PRESETS) staged
// in the locked isometric style — 9 characters in 3 depth rows on the
// plaza, mascot + anak waving, the rest idle. One still is the deliverable;
// the composition exists so the cast can be eyeballed exactly as it will
// appear in productions. 30 frames @30fps, 720x1280, silent.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { buildStylizedCharacter, createPlazaGroundTexture, createSkyTexture, poseStylized, CHAR3D_PRESETS, StylizedChar } from "./char3d";
import { QUALITY } from "./quality";

export const CAST_FRAMES = 30;
const FPS = 30;

type Cast = { ch: StylizedChar; phase: number; hero: boolean };

// rows: [preset, scale, wave] — placed on the iso diagonal band
const ROWS: { z: number; items: [string, number, boolean][] }[] = [
  { z: -1.8, items: [["bapak", 1, false], ["dokter", 1, false], ["petugas", 1, false]] },
  { z: 0, items: [["ibu", 1, false], ["warga", 1, false], ["pemuda", 1, false]] },
  { z: 1.8, items: [["tetangga", 1, false], ["mascot", 1, true], ["anak", 0.78, true]] },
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
    row.items.forEach(([preset, scale, wave], ci) => {
      const ch = buildStylizedCharacter(CHAR3D_PRESETS[preset]);
      const wrap = new THREE.Group();
      const x = SX[ci] * Math.SQRT2 + row.z;
      wrap.position.set(x, 0.02, row.z);
      wrap.rotation.y = Math.PI / 4;
      wrap.scale.setScalar(scale);
      wrap.add(ch.group);
      scene.add(wrap);
      cast.push({ ch, phase: ri * 1.7 + ci * 2.3, hero: wave });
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
  for (const c of cast) {
    if (c.hero) {
      poseStylized(c.ch, t + c.phase);
    } else {
      c.ch.group.position.y = Math.sin(t * 2.0 + c.phase) * 0.015;
      c.ch.headGroup.rotation.z = Math.sin(t * 1.5 + c.phase) * 0.03;
      c.ch.headGroup.rotation.y = Math.sin(t * 0.9 + c.phase) * 0.06;
      c.ch.leftArmPivot.rotation.z = -2.05 + Math.sin(t * 2.0 + c.phase) * 0.03;
    }
  }
  return null;
};

export const Char3DCast: React.FC = () => {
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
