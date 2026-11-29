// "Kenapa Jalan Bisa Macet Padahal Tidak Ada Apa-Apa?" — 16:9 explainer in
// the LOCKED isometric style: true orthographic camera on the (1,1,1) axis
// (see IsoView / Planes), post = NEUTRAL tone + day grade only (no ink /
// lens / bloom). All text lives in HTML overlay badges (Baloo pills) —
// never world-space, so nothing clips at the frame edges.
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

export const JAM_FRAMES = TOTAL;

const useKit = () => {
  const [kit, setKit] = useState<Kit | null>(null);
  const [handle] = useState(() => delayRender("jam kit"));
  useEffect(() => { loadKit().then((k) => { setKit(k); continueRender(handle); }); }, [handle]);
  return kit;
};

const useFont = () => {
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender("jam font"));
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
  // re-frames it every frame (sliding target + frustum height per shot).
  const ortho = useMemo(() => {
    const o = new THREE.OrthographicCamera(-53.3, 53.3, 30, -30, 50, 800);
    o.position.set(173, 173, 173);
    o.lookAt(0, 0, 0);
    o.updateProjectionMatrix();
    return o;
  }, []);
  useEffect(() => { set({ camera: ortho }); }, [ortho, set]);
  const world = useMemo(() => new World(kit), [kit]);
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

// ---------------- HTML overlay badges ----------------
type Badge = { text: string; a: number; b: number; kind?: "gold" | "red" | "green"; top?: number };
const TOP_BADGES: Badge[] = [
  { text: "MACET TANPA SEBAB?", a: 8, b: 217 },
  { text: "MACET HANTU", a: 225, b: 396, kind: "red" },
  { text: "22 MOBIL • LINTASAN MELINGKAR 230 M", a: 404, b: 560 },
  { text: "KECEPATAN TETAP 30 KM/JAM", a: 566, b: 710 },
  { text: "GELOMBANG MUNDUR ±20 KM/JAM", a: 1406, b: 1672 },
  { text: "PENYEBABNYA SUDAH PERGI", a: 1680, b: 1859 },
  { text: "1 MOBIL MENJAGA JARAK", a: 2091, b: 2502, kind: "green" },
  { text: "CRUISE CONTROL ADAPTIF", a: 2510, b: 2725 },
];
const pillStyle = (kind?: Badge["kind"]): React.CSSProperties => ({
  fontFamily: "Baloo2, sans-serif", fontSize: 34, letterSpacing: 0.5,
  color: kind === "gold" ? "#ffd93b" : "#ffffff",
  background: "rgba(16,24,40,0.92)",
  border: `3px solid ${kind === "red" ? "#ff5a4e" : kind === "green" ? "#57e389" : "#ffd93b"}`,
  borderRadius: 999, padding: "6px 30px 10px", boxShadow: "0 6px 24px rgba(0,0,0,0.45)",
  whiteSpace: "nowrap",
});
const fade = (f: number, a: number, b: number) =>
  interpolate(f, [a, a + 8, b - 8, b], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

export const JamShort: React.FC<{ silent?: boolean }> = ({ silent }) => {
  void silent; // renders are silent by construction (audio is muxed locally)
  const f = useCurrentFrame();
  const kit = useKit();
  const fontReady = useFont();
  const { width, height } = useVideoConfig();
  if (!kit || !fontReady) return null;
  const endO = interpolate(f, [2980, 3010], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: "#a8cdf0" }}>
      <ThreeCanvas width={width} height={height} {...(dprOverride() ? { dpr: dprOverride() } : {})} shadows gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
        camera={{ fov: 40, near: 0.2, far: 1500 }}>
        <Inner kit={kit} />
      </ThreeCanvas>
      {TOP_BADGES.map((b, i) => {
        const o = f >= b.a && f <= b.b ? fade(f, b.a, b.b) : 0;
        if (o <= 0) return null;
        return (
          <AbsoluteFill key={i} style={{ justifyContent: "flex-start", alignItems: "center", padding: `${b.top ?? 44}px 40px 0`, opacity: o }}>
            <div style={pillStyle(b.kind)}>{b.text}</div>
          </AbsoluteFill>
        );
      })}
      {endO > 0 ? (
        <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", padding: "0 40px 54px", opacity: endO }}>
          <div style={pillStyle("gold")}>MACET HANTU MASIH BISA LAHIR? TULIS PENDAPATMU!</div>
        </AbsoluteFill>
      ) : null}
    </AbsoluteFill>
  );
};
