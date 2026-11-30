// "Kenapa Pesawat Tidak Pernah Bertabrakan Satu Sama Lain?" — the 9:16
// Shorts variant of PlanesIso1080: SAME world, story, timing and audio grid,
// re-framed for portrait (World's vert camera table, story.ts CAMKEYS_VERT).
// Iso grammar unchanged: true orthographic on the (1,1,1) axis, sliding
// target + frustum height only, post = NEUTRAL tone + day grade only.
// Badges are HTML pills repositioned for portrait safe areas: top stack for
// the info pills, NAIK/TURUN flanking the TCAS split, and the closing
// question held at paddingBottom 400 — clear of the bottom-340 subtitle zone.
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, continueRender, delayRender, getInputProps, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { World } from "./world";
import { loadKit } from "../bridge/world";
import { noInkFallback } from "../bridge/ink";
import { GradeEffect, GRADES, GRADE_STRENGTH } from "../bridge/grade";
import { Kit } from "../bridge/build";
import { TOTAL } from "./story";

export const PLANES_VERT_FRAMES = TOTAL;

const useKit = () => {
  const [kit, setKit] = useState<Kit | null>(null);
  const [handle] = useState(() => delayRender("planesvert kit"));
  useEffect(() => { loadKit().then((k) => { setKit(k); continueRender(handle); }); }, [handle]);
  return kit;
};

const useFont = () => {
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender("planesvert font"));
  useEffect(() => {
    const face = new FontFace("Baloo2", `url(${staticFile("fonts/baloo2-700.woff2")})`, { weight: "700" });
    face.load().then(() => { (document as unknown as { fonts: FontFaceSet }).fonts.add(face); setReady(true); continueRender(handle); })
      .catch(() => { setReady(true); continueRender(handle); });
  }, [handle]);
  return ready;
};

const Inner: React.FC<{ kit: Kit }> = ({ kit }) => {
  const f = useCurrentFrame();
  const { scene } = useThree();
  const set = useThree((s) => s.set);
  // ISOMETRIC LOCK: true orthographic camera on the (1,1,1) axis; the world
  // re-frames it every frame (vert target + frustum height per shot).
  const ortho = useMemo(() => {
    const o = new THREE.OrthographicCamera(-20.25, 20.25, 36, -36, 50, 800);
    o.position.set(173, 173, 173);
    o.lookAt(0, 18, 0);
    o.updateProjectionMatrix();
    return o;
  }, []);
  useEffect(() => { set({ camera: ortho }); }, [ortho, set]);
  const world = useMemo(() => new World(kit, true), [kit]);
  const fx = useMemo(() => ({
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
    grade: new GradeEffect(GRADES.day, GRADE_STRENGTH.day),
  }), []);
  const post = useMemo(() => (
    <EffectComposer multisampling={4}>
      <primitive object={fx.tone} dispose={null} />
      <primitive object={fx.grade} dispose={null} />
    </EffectComposer>
  ), [fx]);
  world.update(f, ortho, scene);
  noInkFallback(world.root);
  return (
    <>
      <primitive object={world.root} dispose={null} />
      {post}
    </>
  );
};

const dprOverride = () => (getInputProps() as { post?: { dpr?: number } }).post?.dpr;

// ---------------- HTML overlay badges (portrait layout) ----------------
type Badge = { text: string; a: number; b: number; kind?: "gold" | "red" | "green"; top?: number };
const TOP_BADGES: Badge[] = [
  { text: "100.000+ penerbangan setiap hari", a: 213, b: 368 },
  { text: "1.000 kaki antar tingkat", a: 800, b: 1161 },
  { text: "5 mil laut ↔  •  1.000 kaki ↕", a: 1615, b: 1893 },
  { text: "✕ DUA PERINTAH BERLAWANAN", a: 2322, b: 2500, kind: "red", top: 40 },
  { text: "ATURAN EMAS: IKUTI TCAS", a: 2352, b: 2520, kind: "gold", top: 108 },
];
const pillStyle = (kind?: Badge["kind"]): React.CSSProperties => ({
  fontFamily: "Baloo2, sans-serif", fontSize: 30, letterSpacing: 0.5,
  color: kind === "gold" ? "#ffd93b" : "#ffffff",
  background: "rgba(16,24,40,0.92)",
  border: `3px solid ${kind === "red" ? "#ff5a4e" : kind === "green" ? "#57e389" : "#ffd93b"}`,
  borderRadius: 999, padding: "5px 22px 8px", boxShadow: "0 6px 24px rgba(0,0,0,0.45)",
  whiteSpace: "nowrap",
});
const fade = (f: number, a: number, b: number) =>
  interpolate(f, [a, a + 8, b - 8, b], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

export const PlanesVert: React.FC<{ silent?: boolean }> = ({ silent }) => {
  void silent; // renders are silent by construction (audio is muxed locally)
  const f = useCurrentFrame();
  const kit = useKit();
  const fontReady = useFont();
  const { width, height } = useVideoConfig();
  if (!kit || !fontReady) return null;
  const sombre = interpolate(f, [2322, 2352, 2520, 2550], [0, 0.35, 0.35, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const naikO = f >= 2115 && f < 2322 ? fade(f, 2115, 2322) : 0;
  const endO = interpolate(f, [2982, 3010], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: "#a8cdf0" }}>
      <ThreeCanvas width={width} height={height} {...(dprOverride() ? { dpr: dprOverride() } : {})} shadows gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
        camera={{ fov: 40, near: 0.2, far: 1500 }}>
        <Inner kit={kit} />
      </ThreeCanvas>
      {sombre > 0 ? <AbsoluteFill style={{ background: "#0a1020", opacity: sombre }} /> : null}
      {TOP_BADGES.map((b, i) => {
        const o = f >= b.a && f <= b.b ? fade(f, b.a, b.b) : 0;
        if (o <= 0) return null;
        return (
          <AbsoluteFill key={i} style={{ justifyContent: "flex-start", alignItems: "center", padding: `${b.top ?? 40}px 24px 0`, opacity: o }}>
            <div style={pillStyle(b.kind)}>{b.text}</div>
          </AbsoluteFill>
        );
      })}
      {naikO > 0 ? (
        <>
          <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "flex-start", padding: "250px 0 0 36px", opacity: naikO }}>
            <div style={pillStyle("green")}>NAIK! ↑</div>
          </AbsoluteFill>
          <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "flex-end", padding: "700px 36px 0 0", opacity: naikO }}>
            <div style={pillStyle("green")}>TURUN! ↓</div>
          </AbsoluteFill>
        </>
      ) : null}
      {endO > 0 ? (
        <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", padding: "0 24px 400px", opacity: endO }}>
          <div style={pillStyle("gold")}>Lapisan mana yang paling penting?</div>
        </AbsoluteFill>
      ) : null}
    </AbsoluteFill>
  );
};
