// CoinDrop — "Koin Jatuh 60 Meter": ONE continuous shot, no cuts.
// A gold Rp1000 coin tips off a 60 m rooftop parapet; the camera dives
// with it (real gravity: 3.50 s fall, 34.6 m/s impact), it bounces twice,
// catches its edge, spins, topples flat. No narration, no text, no music —
// the clink is the payoff (audio is synthesised + muxed locally; renders
// here are silent by construction).
import React, { useMemo } from "react";
import * as THREE from "three";
import {
  AbsoluteFill,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { CANVAS_PROPS, QUALITY } from "../../library/quality";
import { cameraStateAt, coinStateAt, TOTAL_FRAMES } from "./physics";

export const COINDROP_TOTAL = TOTAL_FRAMES;

// ---------------- canvas textures (all procedural, no downloads) ----------

function makeFacadeTexture(): THREE.CanvasTexture {
  const W = 1408;
  const H = 2816; // 30 m × 60 m at ~47 px/m
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const g = cv.getContext("2d")!;
  g.fillStyle = "#b3a58f";
  g.fillRect(0, 0, W, H);
  // subtle vertical weathering streaks
  for (let i = 0; i < 260; i++) {
    const x = Math.random() * W;
    g.fillStyle = `rgba(70,60,45,${0.02 + Math.random() * 0.05})`;
    g.fillRect(x, Math.random() * H * 0.4, 2 + Math.random() * 5, 200 + Math.random() * 700);
  }
  const floors = 20;
  const cols = 15;
  const cw = W / cols;
  const ch = H / floors;
  for (let r = 0; r < floors; r++) {
    // floor band line — the streaking reference during the fall
    g.fillStyle = "rgba(60,50,38,0.35)";
    g.fillRect(0, r * ch, W, 3);
    g.fillStyle = "rgba(255,255,255,0.10)";
    g.fillRect(0, r * ch + 3, W, 2);
    for (let c = 0; c < cols; c++) {
      const wx = c * cw + cw * 0.24;
      const wy = r * ch + ch * 0.22;
      const ww = cw * 0.52;
      const wh = ch * 0.52;
      const roll = Math.random();
      let fill = "#33465c";
      if (roll > 0.965) fill = "#bd9648"; // a few lit windows
      else if (roll > 0.6) fill = "#5d7d99";
      else if (roll > 0.3) fill = "#41586e";
      g.fillStyle = "#8d8070";
      g.fillRect(wx - 4, wy - 4, ww + 8, wh + 8);
      g.fillStyle = fill;
      g.fillRect(wx, wy, ww, wh);
      g.fillStyle = "rgba(255,255,255,0.20)";
      g.fillRect(wx, wy, ww, wh * 0.3);
      g.fillStyle = "rgba(0,0,0,0.25)";
      g.fillRect(wx + ww / 2 - 1.5, wy, 3, wh);
    }
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.anisotropy = QUALITY.anisotropy;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeCoinFace(back: boolean): THREE.CanvasTexture {
  const S = 512;
  const cv = document.createElement("canvas");
  cv.width = S;
  cv.height = S;
  const g = cv.getContext("2d")!;
  const grad = g.createRadialGradient(200, 190, 40, 256, 256, 260);
  grad.addColorStop(0, "#ffe27a");
  grad.addColorStop(0.55, "#f4bd45");
  grad.addColorStop(1, "#cf8f1f");
  g.fillStyle = grad;
  g.fillRect(0, 0, S, S);
  g.strokeStyle = "#a86f10";
  g.lineWidth = 10;
  g.beginPath();
  g.arc(256, 256, 238, 0, Math.PI * 2);
  g.stroke();
  g.lineWidth = 4;
  g.beginPath();
  g.arc(256, 256, 208, 0, Math.PI * 2);
  g.stroke();
  // beaded ring
  g.fillStyle = "#b57d16";
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    g.beginPath();
    g.arc(256 + 222 * Math.cos(a), 256 + 222 * Math.sin(a), 4.5, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = "#8a5c08";
  g.textAlign = "center";
  if (!back) {
    g.font = "700 74px Arial, sans-serif";
    g.fillText("Rp", 256, 168);
    g.font = "900 178px Arial, sans-serif";
    g.fillText("1000", 256, 330);
    g.font = "700 52px Arial, sans-serif";
    g.fillText("R U P I A H", 256, 412);
  } else {
    // star emblem
    g.save();
    g.translate(256, 218);
    g.fillStyle = "#a86f10";
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 92 : 40;
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const px = r * Math.cos(a);
      const py = r * Math.sin(a);
      if (i === 0) g.moveTo(px, py);
      else g.lineTo(px, py);
    }
    g.closePath();
    g.fill();
    g.restore();
    g.font = "900 92px Arial, sans-serif";
    g.fillStyle = "#8a5c08";
    g.fillText("1000", 256, 408);
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.anisotropy = QUALITY.anisotropy;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeCoinEdge(): THREE.CanvasTexture {
  const cv = document.createElement("canvas");
  cv.width = 256;
  cv.height = 64;
  const g = cv.getContext("2d")!;
  for (let x = 0; x < 256; x += 8) {
    g.fillStyle = "#d9a83a";
    g.fillRect(x, 0, 4, 64);
    g.fillStyle = "#9c6f14";
    g.fillRect(x + 4, 0, 4, 64);
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(20, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSidewalkTexture(): THREE.CanvasTexture {
  const S = 512;
  const cv = document.createElement("canvas");
  cv.width = S;
  cv.height = S;
  const g = cv.getContext("2d")!;
  g.fillStyle = "#c7c5bd";
  g.fillRect(0, 0, S, S);
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = `rgba(90,88,80,${Math.random() * 0.12})`;
    g.fillRect(Math.random() * S, Math.random() * S, 2, 2);
  }
  g.strokeStyle = "rgba(80,78,70,0.55)";
  g.lineWidth = 3;
  g.strokeRect(1, 1, S - 2, S - 2);
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(20, 1.4);
  tex.anisotropy = QUALITY.anisotropy;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeRoadTexture(): THREE.CanvasTexture {
  const cv = document.createElement("canvas");
  cv.width = 512;
  cv.height = 256;
  const g = cv.getContext("2d")!;
  g.fillStyle = "#3d4145";
  g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 1800; i++) {
    g.fillStyle = `rgba(255,255,255,${Math.random() * 0.05})`;
    g.fillRect(Math.random() * 512, Math.random() * 256, 2, 2);
  }
  g.fillStyle = "#e8e4da";
  g.fillRect(30, 118, 190, 16); // one dash per tile
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(14, 1);
  tex.anisotropy = QUALITY.anisotropy;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ---------------- world build (plain three, all from code) ----------------

const M = (
  color: number,
  opts: Partial<THREE.MeshStandardMaterialParameters> = {},
) => new THREE.MeshStandardMaterial({ color, roughness: 0.92, metalness: 0.0, ...opts });

function box(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material | THREE.Material[],
  shadow = true,
) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = shadow;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function buildWorld() {
  const root = new THREE.Group();
  const sceneBg = new THREE.Color(0x8ec9f0);

  // ---- the 60 m building ----
  const facadeTex = makeFacadeTexture();
  const facadeMat = new THREE.MeshStandardMaterial({
    map: facadeTex,
    roughness: 0.95,
    metalness: 0,
  });
  const sideMat = M(0x9c8f7a);
  const tower = new THREE.Mesh(new THREE.BoxGeometry(30, 60, 9), [
    sideMat,
    sideMat,
    M(0x8a7f6c),
    sideMat,
    facadeMat,
    sideMat,
  ]);
  tower.position.set(0, 30, -4.5);
  tower.castShadow = true;
  tower.receiveShadow = true;
  root.add(tower);

  // roof slab lip + parapet ring (front parapet top = y 61.0, front z 0.25)
  box(root, 31, 0.35, 10, 0, 60.05, -4.5, M(0xa39a86));
  box(root, 30.6, 1.0, 0.5, 0, 60.5, 0.0, M(0xb0a48d)); // front parapet
  box(root, 30.6, 1.0, 0.5, 0, 60.5, -9.0, M(0xb0a48d));
  box(root, 0.5, 1.0, 9.5, -15.05, 60.5, -4.5, M(0xb0a48d));
  box(root, 0.5, 1.0, 9.5, 15.05, 60.5, -4.5, M(0xb0a48d));
  // roof props
  box(root, 2.4, 1.3, 1.6, -6, 60.85, -3, M(0x7e8a91)); // AC unit
  box(root, 1.4, 0.9, 1.1, 3.5, 60.65, -2.2, M(0x939da3));
  const tank = new THREE.Mesh(
    new THREE.CylinderGeometry(1.35, 1.35, 2.7, 20),
    M(0xb9c0c4, { roughness: 0.6, metalness: 0.35 }),
  );
  tank.position.set(8, 62.2, -5.5);
  tank.castShadow = true;
  root.add(tank);
  box(root, 2.2, 0.9, 2.2, 8, 60.4, -5.5, M(0x6f7a80));
  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 5.5, 8), M(0x555f66));
  antenna.position.set(-11.5, 63.5, -6.5);
  root.add(antenna);

  // ---- neighbouring buildings ----
  const nbTex = facadeTex;
  const nb = (w: number, h: number, d: number, x: number, z: number, tint: number) => {
    const mat = new THREE.MeshStandardMaterial({ map: nbTex, color: tint, roughness: 0.95 });
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    b.position.set(x, h / 2 - 0.14, z);
    b.castShadow = true;
    b.receiveShadow = true;
    root.add(b);
  };
  nb(16, 34, 12, -25, 16, 0xcfc4ae);
  nb(20, 26, 12, 4, 28, 0xb9c4c9);
  nb(14, 40, 14, 27, 12, 0xd8cdb8);
  nb(18, 30, 12, -8, 34, 0xc4b49a);
  // distant skyline silhouettes (fog does the haze)
  const silMat = M(0x7fa3c8, { roughness: 1 });
  [
    [-45, 46, 95], [-18, 62, 110], [8, 38, 90], [30, 55, 105], [55, 44, 92], [-70, 34, 100],
  ].forEach(([x, h, z]) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(16, h, 12), silMat);
    b.position.set(x, h / 2 - 0.14, z);
    root.add(b);
  });

  // ---- street ----
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(500, 500), M(0x999d9a));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.16;
  ground.receiveShadow = true;
  root.add(ground);

  const walkMat = new THREE.MeshStandardMaterial({ map: makeSidewalkTexture(), roughness: 0.97 });
  const walk = new THREE.Mesh(new THREE.BoxGeometry(70, 0.14, 4.0), walkMat);
  walk.position.set(0, -0.07, 2.25); // top y=0, z 0.25..4.25
  walk.receiveShadow = true;
  root.add(walk);
  box(root, 70, 0.15, 0.3, 0, -0.145, 4.32, M(0x8f8c84)); // curb
  const roadMat = new THREE.MeshStandardMaterial({ map: makeRoadTexture(), roughness: 0.98 });
  const road = new THREE.Mesh(new THREE.BoxGeometry(140, 0.1, 10.2), [
    M(0x3d4145), M(0x3d4145), roadMat, M(0x3d4145), M(0x3d4145), M(0x3d4145),
  ]);
  road.position.set(0, -0.19, 9.5); // top y=-0.14, z 4.4..14.6
  road.receiveShadow = true;
  root.add(road);
  // far sidewalk strip
  box(root, 140, 0.12, 3.4, 0, -0.08, 16.3, M(0xbdbab2), false);

  // street lamp (scale cue near the landing zone)
  const lampMat = M(0x3f4a44, { roughness: 0.55, metalness: 0.5 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 5.4, 10), lampMat);
  pole.position.set(-3.6, 2.7, 3.9);
  pole.castShadow = true;
  root.add(pole);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.5, 8), lampMat);
  arm.rotation.z = Math.PI / 2.4;
  arm.position.set(-2.95, 5.45, 3.9);
  root.add(arm);
  box(root, 0.7, 0.12, 0.3, -2.35, 5.72, 3.9, lampMat);

  // small tree
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 1.7, 8), M(0x6d4c2f));
  trunk.position.set(5.2, 0.85, 2.6);
  trunk.castShadow = true;
  root.add(trunk);
  const leafMat = M(0x4e9a3d, { roughness: 1 });
  [
    [5.2, 2.6, 2.6, 1.05],
    [4.55, 2.15, 2.35, 0.72],
    [5.85, 2.25, 2.85, 0.78],
  ].forEach(([x, y, z, r]) => {
    const s = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 12), leafMat);
    s.position.set(x, y, z);
    s.castShadow = true;
    root.add(s);
  });

  // simple parked car across the street
  const car = new THREE.Group();
  const carMat = M(0xb8452e, { roughness: 0.35, metalness: 0.4 });
  box(car, 4.2, 0.55, 1.7, 0, 0.55, 0, carMat);
  box(car, 2.1, 0.5, 1.55, -0.2, 1.05, 0, M(0x2c3844, { roughness: 0.2, metalness: 0.3 }));
  const wheelMat = M(0x1c1e20, { roughness: 0.9 });
  [
    [-1.45, 0.85], [1.45, 0.85], [-1.45, -0.85], [1.45, -0.85],
  ].forEach(([x, z]) => {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.2, 16), wheelMat);
    w.rotation.x = Math.PI / 2;
    w.position.set(x, 0.33, z);
    car.add(w);
  });
  car.position.set(9.5, -0.14, 10.8);
  car.rotation.y = 0.06;
  root.add(car);

  // ---- THE COIN ----
  const coin = new THREE.Group();
  coin.rotation.order = "YXZ";
  const faceFront = new THREE.MeshStandardMaterial({
    map: makeCoinFace(false),
    roughness: 0.32,
    metalness: 0.75,
  });
  const faceBack = new THREE.MeshStandardMaterial({
    map: makeCoinFace(true),
    roughness: 0.32,
    metalness: 0.75,
  });
  const edgeMat = new THREE.MeshStandardMaterial({
    map: makeCoinEdge(),
    roughness: 0.4,
    metalness: 0.7,
  });
  const coinMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.175, 0.045, 56), [
    edgeMat,
    faceFront,
    faceBack,
  ]);
  coinMesh.castShadow = true;
  coin.add(coinMesh);
  root.add(coin);

  // ---- lights ----
  const hemi = new THREE.HemisphereLight(0xbfd9ff, 0x8a7a5f, 0.95);
  root.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff1da, 2.6);
  sun.position.set(38, 78, 42);
  sun.castShadow = true;
  sun.shadow.mapSize.set(QUALITY.shadowMapSize, QUALITY.shadowMapSize);
  sun.shadow.camera.left = -60;
  sun.shadow.camera.right = 60;
  sun.shadow.camera.top = 80;
  sun.shadow.camera.bottom = -30;
  sun.shadow.camera.near = 10;
  sun.shadow.camera.far = 260;
  sun.shadow.bias = -0.0006;
  sun.target.position.set(0, 18, 2);
  root.add(sun);
  root.add(sun.target);

  return { root, coin, sceneBg };
}

// ---------------- composition ----------------

const Inner: React.FC = () => {
  const f = useCurrentFrame();
  const camera = useThree((s) => s.camera);
  const scene = useThree((s) => s.scene);
  const world = useMemo(() => buildWorld(), []);
  scene.background = world.sceneBg;
  scene.fog = new THREE.Fog(0xa8cfee, 160, 700);
  const fx = useMemo(
    () => ({ tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }) }),
    [],
  );
  const post = useMemo(
    () => (
      <EffectComposer multisampling={QUALITY.msaa}>
        <primitive object={fx.tone} dispose={null} />
      </EffectComposer>
    ),
    [fx],
  );

  const t = f / 30;
  const cs = coinStateAt(t);
  world.coin.position.set(cs.pos[0], cs.pos[1], cs.pos[2]);
  world.coin.rotation.set(cs.euler[0], cs.euler[1], cs.euler[2]);
  const cam = cameraStateAt(t);
  camera.position.set(cam.pos[0], cam.pos[1], cam.pos[2]);
  camera.lookAt(cam.target[0], cam.target[1], cam.target[2]);

  return (
    <>
      <primitive object={world.root} dispose={null} />
      {post}
    </>
  );
};

export const CoinDropVideo: React.FC<{ silent?: boolean }> = () => {
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: "#8ec9f0" }}>
      <ThreeCanvas
        width={width}
        height={height}
        {...CANVAS_PROPS}
        camera={{ fov: 50, near: 0.1, far: 900, position: [3.1, 62.9, 4.4] }}
      >
        <Inner />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
