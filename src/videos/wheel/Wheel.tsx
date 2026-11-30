// "Bagaimana Jika Roda Tidak Pernah Ditemukan?" — What If Sejarah short,
// 9:16, LOCKED isometric style: true orthographic camera on the (1,1,1)
// axis, sliding target + frustum height only, post = NEUTRAL tone + day
// grade only. Badges are HTML pills in portrait safe areas; the closing
// question sits at paddingBottom 400, clear of the bottom-340 subtitle zone.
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
import { QUALITY } from "../../library/quality";

export const WHEEL_FRAMES = TOTAL;

const useKit = () => {
  const [kit, setKit] = useState<Kit | null>(null);
  const [handle] = useState(() => delayRender("wheel kit"));
  useEffect(() => { loadKit().then((k) => { setKit(k); continueRender(handle); }); }, [handle]);
  return kit;
};

const useFont = () => {
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender("wheel font"));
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
  // re-frames it every frame (target + frustum height per shot).
  const ortho = useMemo(() => {
    const o = new THREE.OrthographicCamera(-10, 10, 18, -18, 50, 1600);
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
    <EffectComposer multisampling={QUALITY.msaa}>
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
type Badge = { text: string; a: number; b: number; kind?: "gold" | "red" | "green" };
const TOP_BADGES: Badge[] = [
  { text: "KOTA TANPA GEROBAK", a: 850, b: 1010 },
  { text: "TANPA KATROL • TANPA RODA GIGI", a: 1660, b: 1860 },
  { text: "KOTA SEBELAH: 3 HARI JALAN KAKI", a: 2920, b: 3100 },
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

export const WheelShort: React.FC<{ silent?: boolean }> = ({ silent }) => {
  void silent; // renders are silent by construction (audio is muxed locally)
  const f = useCurrentFrame();
  const kit = useKit();
  const fontReady = useFont();
  const { width, height } = useVideoConfig();
  if (!kit || !fontReady) return null;
  const endO = interpolate(f, [3520, 3550], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: "#a8cdf0" }}>
      <ThreeCanvas width={width} height={height} {...(dprOverride() ? { dpr: dprOverride() } : {})} shadows="soft" gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
        camera={{ fov: 40, near: 0.2, far: 1600 }}>
        <Inner kit={kit} />
      </ThreeCanvas>
      {TOP_BADGES.map((b, i) => {
        const o = f >= b.a && f <= b.b ? fade(f, b.a, b.b) : 0;
        if (o <= 0) return null;
        return (
          <AbsoluteFill key={i} style={{ justifyContent: "flex-start", alignItems: "center", padding: "40px 24px 0", opacity: o }}>
            <div style={pillStyle(b.kind)}>{b.text}</div>
          </AbsoluteFill>
        );
      })}
      {endO > 0 ? (
        <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", padding: "0 24px 400px", opacity: endO }}>
          <div style={pillStyle("gold")}>Penemuan apa yang tak boleh hilang?</div>
        </AbsoluteFill>
      ) : null}
    </AbsoluteFill>
  );
};
