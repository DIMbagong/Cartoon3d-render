// ZeroIso720 — ISOMETRIC STYLE TEST (deaji's order "Buatkan
// dengan menggunakan workflow baru", 2026-12-02). Shot S4 of
// Zero720 — Brahmagupta and the dust board, 628 CE — rebuilt a
// third way under Method v4: the perspective 3D original, the
// 2.5D layered test, and now an ISOMETRIC 3D diorama, for a
// three-way comparison on identical content (same narration
// window 31.49s–42.75s, same chips, same beats). NOT a
// production-method change. 720x1280, silent (the mix slice is
// muxed later at assembly, subtitles burned from the sliced
// .ass — same as the other tests).
//
// The three critiques under test, answered in the build:
//  1. CAMERA ZOOMED OUT — a true isometric OrthographicCamera
//     (azimuth 45°, elevation atan(1/√2)) opens on the WHOLE
//     room diorama at frustum height 8.5 world units.
//  2. CAMERA PLAY + SMOOTH MOVEMENT — no cuts at all: a slow
//     azimuth orbit 45° → 58°, a continuous ortho push-in
//     8.5 → 6.6, and at the ring moment an extra eased settle
//     closer with the elevation relaxing ~3°. All easeInOut /
//     easeOut — no linear motion (camera math in ./iso.ts).
//  3. A RICHLY DRESSED ROOM — library-first assembly: sets.ts
//     makeRoom shell (back + left walls, a lit window), a
//     bookcase filled with machines.ts books and zero.ts
//     palm-leaf manuscripts, the dust board + bindu rig, a
//     manuscript stool, tally bundle, abacus, a lit oil lamp,
//     a rug and a wall panel — not the plain 3D stage.
//
// Beats (content frames 0–337; the composition is authored at
// 340 frames with 0–1 a held duplicate of the opening state —
// render.mjs drops 2 warmup frames): the scholar works the
// board (talk pose — see the note in the update for why not
// "point" in iso) → at p≈0.42 the dot shrinks away and the
// golden RING blooms with an overshoot, then rises and hovers
// → the scholar throws his arms up (cheer) — the same beats
// as the original S4. Chips keep the FIXED stacking rule (chip 2 at
// top 200 = 104 + 96); the chip_overlap gate applies here too.
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { QUALITY } from "../../library/quality";
import { clamp01, easeOutBack, easeOutCubic } from "./story";
import { ISO_LAST, ISO_TOTAL, SCHOLAR_POS, applyIsoCamera } from "./iso";
import { makeRoom } from "../../library/sets";
import { makeAbacus, makeDustBoard, makeManuscript, makeTallyBundle } from "../../library/zero";
import { buildHuman, poseHuman, HUMAN_PRESETS } from "../../library/human";
import { makeBook } from "../../library/machines";
import { makeHalo } from "../../library/glass";
import { oilLamp } from "../../library/props";

export { ISO_TOTAL as ZEROISO_TOTAL };

const useFont = () => {
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender("zeroiso font"));
  useEffect(() => {
    const face = new FontFace("Baloo 2", `url(${staticFile("fonts/baloo2-700.woff2")})`, { weight: "700" });
    face.load().then(() => { (document as unknown as { fonts: FontFaceSet }).fonts.add(face); setReady(true); continueRender(handle); })
      .catch(() => { setReady(true); continueRender(handle); });
  }, [handle]);
  return ready;
};

// ---------------- world (library-first assembly) ----------------
const std = (color: number, roughness: number, metalness = 0, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

const box = (w: number, h: number, d: number, mat: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
};

/** A low bookcase frame (the library exports no standalone
 * shelf — sets.ts keeps its units internal) filled entirely
 * with library stock: palm-leaf manuscripts and bound books. */
const buildBookcase = (): THREE.Group => {
  const g = new THREE.Group();
  const woodM = std(0x5d4630, 0.75, 0.05);
  const W = 1.2, H = 1.9, D = 0.3;
  g.add(box(0.05, H, D, woodM, -W / 2 + 0.025, H / 2, 0));
  g.add(box(0.05, H, D, woodM, W / 2 - 0.025, H / 2, 0));
  g.add(box(W, 0.05, D, woodM, 0, H - 0.025, 0));
  g.add(box(W, 0.06, D, woodM, 0, 0.03, 0));
  [0.62, 1.22].forEach((y) => g.add(box(W - 0.06, 0.04, D - 0.02, woodM, 0, y, 0)));
  // bottom shelf: a palm-leaf manuscript stack
  const ms = makeManuscript({ w: 0.85, seed: 41 });
  ms.position.set(-0.05, 0.06, 0);
  g.add(ms);
  // middle shelf: two piles of bound books
  const pile = (x: number, cols: number[], seed: number) => {
    cols.forEach((c, i) => {
      const b = makeBook({ w: 0.36 - i * 0.02, h: 0.055, d: 0.26, coverCol: c });
      b.position.set(x, 0.665 + i * 0.058, 0);
      b.rotation.y = (i % 2 ? -1 : 1) * 0.07 * ((seed + i) % 3);
      g.add(b);
    });
  };
  pile(-0.28, [0x7a3a2e, 0x1f6e5e, 0x8a5f33], 1);
  pile(0.3, [0x44586e, 0x7a2230], 2);
  // top shelf: one pile + a small tally bundle
  const b3 = makeBook({ w: 0.34, h: 0.06, d: 0.25, coverCol: 0x5a3d6e });
  b3.position.set(-0.3, 1.27, 0);
  g.add(b3);
  const tally = makeTallyBundle({ n: 5, h: 0.55, seed: 43 });
  tally.position.set(0.32, 1.24, 0);
  g.add(tally);
  // on top: another manuscript, fanned leaves up
  const msTop = makeManuscript({ w: 0.8, leaves: 6, seed: 42 });
  msTop.position.set(0, H, 0);
  msTop.rotation.y = 0.15;
  g.add(msTop);
  return g;
};

const buildIsoWorld = () => {
  const g = new THREE.Group();
  // the room shell: back + left walls only (diorama), lit window
  const room = makeRoom({
    w: 3.5, d: 2.9, h: 2.6, wallCol: "#dfc49a", floorKind: "wood",
    floorCol: "#9a7448", walls: "back-left", window: true, windowX: 0.7,
  });
  g.add(room.group);
  // a deep-red rug under the working area
  g.add(box(2.5, 0.025, 1.85, std(0x8c3a2e, 0.95, 0), 0.05, 0.013, 0.4));
  g.add(box(2.18, 0.012, 1.55, std(0xa34a34, 0.95, 0), 0.05, 0.03, 0.4));
  // the bookcase against the back wall, left of the window
  const shelf = buildBookcase();
  shelf.position.set(-1.05, 0, -1.24);
  g.add(shelf);
  // a parchment panel hung on the left wall
  const panel = new THREE.Group();
  panel.add(box(0.04, 0.95, 0.7, std(0x5d4630, 0.8, 0), 0, 0, 0));
  const parch = box(0.02, 0.8, 0.56, std(0xd9bd8a, 0.95, 0), 0.025, 0, 0);
  parch.castShadow = false;
  panel.add(parch);
  [-0.18, 0, 0.18].forEach((dz) => {
    const line = box(0.012, 0.03, 0.34, std(0x9a7c50, 1, 0), 0.04, dz * 1.6, 0);
    line.castShadow = false;
    panel.add(line);
  });
  panel.position.set(-1.68, 1.62, -0.3);
  g.add(panel);
  // the dust board, front and centre (same seed as the original)
  const board = makeDustBoard({ seed: 628 });
  board.group.position.set(0.3, 0, 0.45);
  board.group.rotation.y = -0.14;
  g.add(board.group);
  // the glow that lives over the bindu's cell
  const dotGlow = makeHalo(0xffc23e, 1.0, 0);
  dotGlow.position.set(board.dot.position.x, board.dot.position.y + 0.12, board.dot.position.z);
  board.group.add(dotGlow);
  // his manuscripts on a low stool beside the board
  g.add(box(0.55, 0.3, 0.45, std(0x6e5232, 0.8, 0), 1.28, 0.15, 0.02));
  const ms = makeManuscript({ seed: 31 });
  ms.position.set(1.28, 0.3, 0.02);
  ms.rotation.y = -0.3;
  g.add(ms);
  // tally bundle against the left wall + the abacus by the window
  const tally = makeTallyBundle({ seed: 32, potCol: 0x8a6a42 });
  tally.position.set(-1.42, 0, -0.55);
  tally.scale.setScalar(0.9);
  g.add(tally);
  const abacus = makeAbacus({ seed: 11 });
  abacus.group.position.set(1.45, 0, -0.8);
  abacus.group.rotation.y = -0.5;
  g.add(abacus.group);
  // a lit oil lamp on a crate in the front-right corner
  g.add(box(0.42, 0.42, 0.42, std(0x7a5a38, 0.85, 0), 1.45, 0.21, 0.85));
  const lamp = oilLamp({ on: true, scale: 1.15 });
  lamp.position.set(1.45, 0.42, 0.85);
  g.add(lamp);
  // loose books on the rug's edge
  const loose1 = makeBook({ w: 0.36, h: 0.06, d: 0.27, coverCol: 0x1f6e5e });
  loose1.position.set(1.05, 0.045, 1.12);
  loose1.rotation.y = 0.5;
  g.add(loose1);
  const loose2 = makeBook({ w: 0.32, h: 0.055, d: 0.24, coverCol: 0xc9a227 });
  loose2.position.set(1.02, 0.1, 1.1);
  loose2.rotation.y = 0.2;
  g.add(loose2);
  // the scholar — the SAME human.ts Brahmagupta as Zero720's S4
  // (pria preset, orange robe), staged at SCHOLAR_POS
  const wrap = new THREE.Group();
  const ch = buildHuman({ ...HUMAN_PRESETS.pria, shirtCol: 0xd97c2e, pantsCol: 0x7a4a2a, hairCol: 0x1d1a17, expr: "smile" });
  wrap.add(ch.group);
  wrap.position.set(SCHOLAR_POS[0], SCHOLAR_POS[1], SCHOLAR_POS[2]);
  wrap.rotation.y = 1.0;
  g.add(wrap);

  const update = (cf: number) => {
    const t = cf / 30;
    const p = clamp01(cf / ISO_LAST);
    // S4's beats: before the beat he works the board with both
    // hands; at p≈0.42 the dot shrinks away and the RING blooms out of
    // its cell with an overshoot, then RISES and hovers; he
    // throws his arms up toward it
    const beat = clamp01((p - 0.42) / 0.13);
    const grow = easeOutBack(beat);
    board.dot.scale.setScalar(Math.max(0.05, 1 - beat));
    board.ring.scale.setScalar(Math.max(0.001, grow * 3.1));
    board.ringMat.emissiveIntensity = 2.3 * beat - 0.9 * clamp01((p - 0.62) / 0.3) * beat;
    const rise = easeOutCubic(clamp01((p - 0.55) / 0.25));
    board.ring.position.y = board.sandY + 0.085 + rise * 0.38
      + (beat >= 1 ? Math.sin(t * 2.2) * 0.012 + 0.02 : 0);
    const burst = Math.exp(-Math.pow((p - 0.5) * 11, 2));
    (dotGlow.material as THREE.SpriteMaterial).opacity = burst * 0.6 + beat * 0.18;
    // Pre-beat he works the board with both hands ("talk" — the
    // raised, bent forearms read as writing/gesturing over the
    // sand). The original S4 used "point", but in isometric
    // projection a forward point collapses onto the screen-down
    // axis and reads as arms-at-sides (verified on the f12
    // stillgate still, and analytically: the arm's screen
    // direction is (0.11, -0.57)). Post-beat: "cheer", arms up.
    poseHuman(ch, t, p < 0.42 ? "talk" : "cheer");
  };
  return { group: g, update };
};

// ---------------- shell (Zero.tsx pattern, iso camera) ----------------
const Inner: React.FC = () => {
  const f = useCurrentFrame();
  const { scene, gl } = useThree();
  const set = useThree((s) => s.set);
  const cam = useMemo(() => new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 300), []);
  useEffect(() => { set({ camera: cam }); }, [cam, set]);

  const world = useMemo(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.1;
    gl.shadowMap.enabled = true;
    gl.shadowMap.type = THREE.PCFSoftShadowMap;
    const pmrem = new THREE.PMREMGenerator(gl);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.5;
    scene.background = new THREE.Color(0x9c7443); // S4's warm terracotta grade
    const hemi = new THREE.HemisphereLight(0xf2e0b8, 0x5d4630, 0.52);
    const key = new THREE.DirectionalLight(0xffe0a8, 1.9);
    key.position.set(7, 11, 6);
    key.castShadow = true;
    key.shadow.mapSize.set(QUALITY.shadowMapSize, QUALITY.shadowMapSize);
    const d = 5;
    key.shadow.camera.left = -d; key.shadow.camera.right = d;
    key.shadow.camera.top = d; key.shadow.camera.bottom = -d;
    key.shadow.camera.near = 1; key.shadow.camera.far = 40;
    key.shadow.bias = -0.0004;
    key.target.position.set(0, 0, 0);
    key.shadow.camera.updateProjectionMatrix();
    const rim = new THREE.DirectionalLight(0xffb060, 0.5);
    rim.position.set(-6, 5, -5);
    scene.add(hemi, key, key.target, rim);
    const w = buildIsoWorld();
    scene.add(w.group);
    return w;
  }, [scene, gl]);

  const cf = Math.max(0, Math.min(ISO_LAST, f - 2));
  applyIsoCamera(cam, cf);
  world.update(cf);
  return null;
};

// ---------------- HTML chips (top area only) ----------------
const FONT = "'Baloo 2', sans-serif";
const GOLD = "#ffc98a";
const PINK = "#ffb3c8";
// Two-chip STACK geometry (defect fix 2026-12-02, measured): a
// 34px chip at top 104 stands ~70px tall, so the second chip of
// a stack sits at STACK2_TOP = 104 + 96 — a 26px clear gap that
// survives the pop's overshoot. Never place a stacked chip by eye.
const STACK2_TOP = 200;

const chipBase: React.CSSProperties = {
  fontFamily: FONT, fontWeight: 800, color: "#fff", textAlign: "center",
  background: "rgba(8, 11, 16, 0.94)", border: "2px solid rgba(255,255,255,0.5)",
  borderRadius: 16, padding: "12px 24px", letterSpacing: 0.4, whiteSpace: "nowrap",
};

const Chip: React.FC<{
  cf: number; top: number; delay?: number; accent?: string;
  fontSize?: number; children: React.ReactNode;
}> = ({ cf, top, delay = 0, accent, fontSize = 34, children }) => {
  const o = Math.min(clamp01((cf - delay) / 10), clamp01((ISO_LAST - cf) / 10));
  if (o <= 0) return null;
  const pop = easeOutBack(clamp01((cf - delay) / 12));
  return (
    <div style={{
      position: "absolute", top, left: 0, right: 0, display: "flex", justifyContent: "center",
      opacity: o, transform: `translateY(${(1 - o) * -8}px) scale(${0.85 + 0.15 * pop})`, pointerEvents: "none",
    }}>
      <div style={{ ...chipBase, fontSize, ...(accent ? { borderColor: accent, color: accent } : {}) }}>{children}</div>
    </div>
  );
};

const Overlays: React.FC<{ cf: number }> = ({ cf }) => (
  <>
    <Chip cf={cf} top={104} accent={GOLD}>628 — nol menjadi angka</Chip>
    <Chip cf={cf} top={STACK2_TOP} delay={150} accent={PINK} fontSize={31}>Shunya: kehampaan</Chip>
  </>
);

export const ZeroIsoVideo: React.FC = () => {
  const { width, height } = useVideoConfig();
  const f = useCurrentFrame();
  const fontReady = useFont();
  if (!fontReady) return null;
  const cf = Math.max(0, Math.min(ISO_LAST, f - 2));
  return (
    <AbsoluteFill style={{ background: "#9c7443" }}>
      <ThreeCanvas width={width} height={height} shadows="soft"
        gl={{ antialias: true, stencil: false, powerPreference: "high-performance" }}
        camera={{ near: 0.1, far: 300, position: [42, 35, 42] }}>
        <Inner />
      </ThreeCanvas>
      <Overlays cf={cf} />
    </AbsoluteFill>
  );
};
