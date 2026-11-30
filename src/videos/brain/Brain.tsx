// "Bagaimana Jika Mitos Otak 10% Itu Benar?" — first production on the
// upgraded standard: char3d cast (expressions + gestures per beat) acting
// in the locked isometric library street, ACES clean look, PCF soft
// shadows, hard cuts on line starts, HTML fact badges per shot.
// 720x1280, silent (audio is muxed after the GitHub render).
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { buildStylizedCharacter, createSkyTexture, poseStylized, CHAR3D_PRESETS, StylizedChar } from "../../library/char3d";
import { makeHouse } from "../../library/houses";
import { pineTree } from "../../library/nature";
import { streetLamp } from "../../library/props";
import { QUALITY } from "../../library/quality";
import { SHOTS, TOTAL, camAt, groundY, shotAt } from "./story";

const ISO = new THREE.Vector3(1, 1, 1).normalize();

type LiveActor = { ch: StylizedChar; mode: string; phase: number };
type LiveShot = { group: THREE.Group; actors: LiveActor[] };

const buildWorld = (scene: THREE.Scene, gl: THREE.WebGLRenderer): LiveShot[] => {
  gl.toneMapping = THREE.ACESFilmicToneMapping;
  gl.toneMappingExposure = 1.05;
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = THREE.PCFSoftShadowMap;
  scene.background = createSkyTexture();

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

  // one cast group per shot; visibility toggles on the hard cuts
  return SHOTS.map((shot, si) => {
    const group = new THREE.Group();
    const actors: LiveActor[] = shot.cast.map((spec, ci) => {
      const ch = buildStylizedCharacter({
        ...CHAR3D_PRESETS[spec.preset],
        expr: spec.expr,
        accessory: spec.accessory,
      });
      const wrap = new THREE.Group();
      wrap.position.set(spec.x, groundY(spec.z), spec.z);
      wrap.rotation.y = spec.ry ?? Math.PI / 4;
      wrap.scale.setScalar(spec.scale ?? 1);
      wrap.add(ch.group);
      group.add(wrap);
      return { ch, mode: spec.mode, phase: si * 1.31 + ci * 2.17 };
    });
    group.visible = false;
    scene.add(group);
    return { group, actors };
  });
};

const Inner: React.FC = () => {
  const f = useCurrentFrame();
  const { scene, gl, set } = useThree();
  const ortho = useMemo(() => new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 500), []);
  useEffect(() => { set({ camera: ortho }); }, [ortho, set]);
  const shots = useMemo(() => buildWorld(scene, gl), [scene, gl]);
  const si = shotAt(f);
  const { t, hh } = camAt(f);
  const aspect = 720 / 1280;
  ortho.left = -hh * aspect; ortho.right = hh * aspect;
  ortho.top = hh; ortho.bottom = -hh;
  ortho.position.set(t[0], t[1], t[2]).addScaledVector(ISO, 120);
  ortho.lookAt(t[0], t[1], t[2]);
  ortho.updateProjectionMatrix();
  shots.forEach((s, i) => { s.group.visible = i === si; });
  const tSec = f / 30;
  for (const a of shots[si].actors) {
    poseStylized(a.ch, tSec + a.phase, a.mode as never);
  }
  return null;
};

export const BrainIso: React.FC = () => {
  const { width, height } = useVideoConfig();
  const f = useCurrentFrame();
  const si = shotAt(f);
  const shot = SHOTS[si];
  // badge fades in over the first 8 frames of each shot
  const local = f - shot.from;
  const badgeOpacity = Math.min(1, local / 8);
  return (
    <AbsoluteFill style={{ background: "#8ec5fc" }}>
      <ThreeCanvas width={width} height={height} shadows="soft" gl={{ antialias: true, stencil: false, powerPreference: "high-performance" }}
        camera={{ fov: 40, near: 0.1, far: 500, position: [120, 120, 120] }}>
        <Inner />
      </ThreeCanvas>
      <div style={{
        position: "absolute", top: 64, left: 0, right: 0, display: "flex",
        justifyContent: "center", opacity: badgeOpacity, pointerEvents: "none",
      }}>
        <div style={{
          background: "rgba(10, 18, 32, 0.82)", color: "#ffd93b", borderRadius: 18,
          padding: "14px 26px", fontFamily: "'Baloo 2', sans-serif", fontWeight: 800,
          fontSize: 37, letterSpacing: 0.4, textAlign: "center", maxWidth: 640,
          border: "3px solid rgba(255, 217, 59, 0.55)", lineHeight: 1.15,
        }}>
          {shot.badge}
        </div>
      </div>
    </AbsoluteFill>
  );
};

export { TOTAL as BRAIN_TOTAL };
