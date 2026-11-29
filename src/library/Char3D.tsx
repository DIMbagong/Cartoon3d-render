// Proof composition for the true-3D stylized character (char3d.ts, ported
// from deaji's StylizedCharacterScene): his scene staged 1:1 in the Remotion
// pipeline — sky canvas texture as background, FogExp2, his 3-light rig with
// PCF soft shadows, ACES filmic tone mapping, plaza env, and the waving
// character at the origin under a fixed camera. Deliberately NO bridge post
// chain (no InkPass / LensBlur / Grade): his look is clean standard-material
// 3D and stays pure. 60 frames @30fps, silent.
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { buildPlazaEnv, buildStylizedCharacter, createSkyTexture, poseStylized, StylizedChar } from "./char3d";

export const CHAR3D_FRAMES = 60;
const FPS = 30;
const CAM_POS = new THREE.Vector3(0, 1.85, 5.2);
const CAM_TARGET = new THREE.Vector3(0, 1.55, 0);

const Inner: React.FC = () => {
  const f = useCurrentFrame();
  const { camera, scene, gl } = useThree();
  const ch = useMemo<StylizedChar>(() => {
    // his renderer look: ACES filmic, exposure 1.1, PCF soft shadow map
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.1;
    gl.shadowMap.enabled = true;
    gl.shadowMap.type = THREE.PCFSoftShadowMap;
    // his scene: sky texture background + exponential fog
    scene.background = createSkyTexture();
    scene.fog = new THREE.FogExp2(0xd9ecff, 0.015);
    // his lighting rig (setupLighting)
    const hemi = new THREE.HemisphereLight(0xdbeeff, 0x8d7b68, 0.85);
    const key = new THREE.DirectionalLight(0xffe3b3, 2.4);
    key.position.set(5, 8, 4);
    key.castShadow = true;
    key.shadow.mapSize.width = 2048;
    key.shadow.mapSize.height = 2048;
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 20;
    const d = 4.5;
    key.shadow.camera.left = -d;
    key.shadow.camera.right = d;
    key.shadow.camera.top = d;
    key.shadow.camera.bottom = -d;
    key.shadow.bias = -0.0005;
    key.shadow.camera.updateProjectionMatrix();
    const rim = new THREE.DirectionalLight(0xa3d5ff, 0.9);
    rim.position.set(-4, 4, -4);
    const env = buildPlazaEnv();
    const c = buildStylizedCharacter();
    scene.add(hemi, key, rim, env, c.group);
    return c;
  }, [gl, scene]);
  const cam = camera as THREE.PerspectiveCamera;
  cam.position.copy(CAM_POS);
  cam.lookAt(CAM_TARGET);
  cam.fov = 40;
  cam.near = 0.1;
  cam.far = 100;
  cam.updateProjectionMatrix();
  poseStylized(ch, f / FPS);
  return null;
};

export const Char3DStage: React.FC = () => {
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: "#8ec5fc" }}>
      <ThreeCanvas width={width} height={height} shadows gl={{ antialias: true, stencil: false, powerPreference: "high-performance" }}
        camera={{ fov: 40, near: 0.1, far: 100, position: [0, 1.85, 5.2] }}>
        <Inner />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
