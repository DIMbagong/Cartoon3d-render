// "Kamu Terlempar ke Tahun 1945 dengan Satu HP, Baterai 100%, Tanpa Charger":
// a Cerita Hipotetis in the bridge engine's flat-characters-in-a-3D-toon-world
// style, 9:16. Same post chain as the bridge short: InkPass -> lens blur (DOF
// per shot) -> bloom -> NEUTRAL tone -> colour grade.
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, continueRender, delayRender, getInputProps, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { World } from "./world";
import { loadKit } from "../bridge/world";
import { InkPass, noInkFallback } from "../bridge/ink";
import { LensBlur, GrainEffect } from "../bridge/lensblur";
import { GradeEffect, GRADES, GRADE_STRENGTH, gradeFor } from "../bridge/grade";
import { Kit } from "../bridge/build";
import { TOTAL, SHOTS, layersAt, dofAt } from "./story";

export const PHONE45_FRAMES = TOTAL;

type PostToggles = { ink: boolean; lens: boolean; pre: boolean; bloom: boolean; grade: boolean; grain: boolean };
const toggles = (): PostToggles => ({ ink: true, lens: true, pre: true, bloom: true, grade: true, grain: false, ...((getInputProps() as { post?: Partial<PostToggles> }).post ?? {}) });

const makeBloom = () => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.5, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6 });
  const mip = b.mipmapBlurPass;
  const setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};

const fwd = new THREE.Vector3(), fpt = new THREE.Vector3();

const useKit = () => {
  const [kit, setKit] = useState<Kit | null>(null);
  const [handle] = useState(() => delayRender("phone45 kit"));
  useEffect(() => { loadKit().then((k) => { setKit(k); continueRender(handle); }); }, [handle]);
  return kit;
};

const Inner: React.FC<{ id: number; kit: Kit }> = ({ id, kit }) => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();
  const world = useMemo(() => new World(kit), [kit]);
  const target = useMemo(() => new THREE.Vector3(), []);
  const on = useMemo(toggles, []);
  const fx = useMemo(() => ({
    ink: new InkPass(scene, camera as THREE.PerspectiveCamera),
    lens: new LensBlur({ maxCoC: 24, nearScale: 1.2 }),
    bloom: makeBloom(),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
    grade: new GradeEffect(GRADES.day, GRADE_STRENGTH.day),
    grain: new GrainEffect({ amount: 0.025, cellPx: 1.5 }),
  }), [camera, scene]);
  useEffect(() => () => { try { fx.ink.dispose?.(); } catch { /* crossfade unmount */ } }, [fx]);
  const post = useMemo(() => (
    <EffectComposer multisampling={4}>
      {on.ink ? <primitive object={fx.ink} dispose={null} /> : null}
      {on.lens && on.pre ? <primitive object={fx.lens.pre} dispose={null} /> : null}
      {on.lens ? <primitive object={fx.lens.main} dispose={null} /> : null}
      {on.bloom ? <primitive object={fx.bloom} dispose={null} /> : null}
      <primitive object={fx.tone} dispose={null} />
      {on.grade ? <primitive object={fx.grade} dispose={null} /> : null}
      {on.grain ? <primitive object={fx.grain} dispose={null} /> : null}
    </EffectComposer>
  ), [fx, on]);
  const cam = camera as THREE.PerspectiveCamera;
  target.copy(world.update(id, f, cam, scene));
  noInkFallback(world.root);
  const d = dofAt(f);
  cam.getWorldDirection(fwd);
  if (d.focus) fpt.set(...d.focus(f)); else fpt.copy(target);
  fx.lens.focus = Math.max(0.3, fpt.sub(cam.position).dot(fwd));
  fx.lens.cInf = d.cInf;
  gradeFor(fx.grade, SHOTS[id - 1].light);
  fx.grain.seed = f;
  return (
    <>
      <primitive object={world.root} dispose={null} />
      {post}
    </>
  );
};

const dprOverride = () => (getInputProps() as { post?: { dpr?: number } }).post?.dpr;
const ShotView: React.FC<{ id: number; kit: Kit; alpha: number }> = ({ id, kit, alpha }) => {
  // Canvas MUST match the composition size (a fixed 1080x1920 canvas inside a
  // 720x1280 composition is captured as a 1.5x top-left crop).
  const { width, height } = useVideoConfig();
  return (
  <AbsoluteFill style={{ opacity: alpha }}>
    <ThreeCanvas width={width} height={height} {...(dprOverride() ? { dpr: dprOverride() } : {})} shadows gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
      camera={{ fov: 40, near: 0.2, far: 1500 }}>
      <Inner id={id} kit={kit} />
    </ThreeCanvas>
  </AbsoluteFill>
  );
};

const useFont = () => {
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender("phone45 font"));
  useEffect(() => {
    const face = new FontFace("Baloo2", `url(${staticFile("fonts/baloo2-700.woff2")})`, { weight: "700" });
    face.load().then(() => { (document as unknown as { fonts: FontFaceSet }).fonts.add(face); setReady(true); continueRender(handle); })
      .catch(() => { setReady(true); continueRender(handle); });
  }, [handle]);
  return ready;
};

// Battery badges for the close-shot beats (58/25/1%) — overlay-rendered so
// they can never clip at the frame edge the way world-space labels did.
const BADGES: { text: string; a: number; b: number; accent?: boolean }[] = [
  { text: "BATERAI 58%", a: 1360, b: 1620 },
  { text: "BATERAI 25%", a: 1920, b: 2050, accent: true },
  { text: "BATERAI 1%", a: 2240, b: 2500, accent: true },
];

export const Phone45Short: React.FC = () => {
  const f = useCurrentFrame();
  const kit = useKit();
  const fontReady = useFont();
  if (!kit || !fontReady) return null;
  const badge = BADGES.find((x) => f >= x.a && f <= x.b);
  const badgeO = badge ? interpolate(f, [badge.a, badge.a + 8, badge.b - 8, badge.b], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 0;
  const titleO = interpolate(f, [10, 26, 96, 112], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const endO = interpolate(f, [2985, 3025], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: "#241a12" }}>
      {layersAt(f).map((l, i) => <ShotView key={i ? "over" : "base"} id={l.id} kit={kit} alpha={l.alpha} />)}
      {badge && badgeO > 0 ? (
        <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", padding: "118px 40px 0", opacity: badgeO }}>
          <div style={{ fontFamily: "Baloo2, sans-serif", fontSize: 42, letterSpacing: 1, color: badge.accent ? "#ffd93b" : "#ffffff", background: "rgba(16,24,40,0.92)", border: `3px solid ${badge.accent ? "#ff5a4e" : "#ffd93b"}`, borderRadius: 999, padding: "8px 36px 12px", boxShadow: "0 6px 24px rgba(0,0,0,0.45)" }}>
            {badge.text}
          </div>
        </AbsoluteFill>
      ) : null}
      {titleO > 0 ? (
        <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", padding: "92px 40px 0", opacity: titleO }}>
          <div style={{ textAlign: "center", fontFamily: "Baloo2, sans-serif", fontSize: 56, lineHeight: 1.04, color: "#ffffff", textShadow: "0 3px 0 #3a2415, 0 6px 22px rgba(0,0,0,0.55)" }}>
            TERLEMPAR KE 1945
          </div>
          <div style={{ textAlign: "center", fontFamily: "Baloo2, sans-serif", fontSize: 27, color: "#ffd93b", marginTop: 10, textShadow: "0 2px 10px rgba(0,0,0,0.6)" }}>
            dengan satu HP — baterai 100%, tanpa charger
          </div>
        </AbsoluteFill>
      ) : null}
      {endO > 0 ? (
        <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", opacity: endO, padding: "0 36px" }}>
          <div style={{ textAlign: "center", background: "rgba(16,12,8,0.74)", border: "3px solid rgba(255,217,59,0.85)", borderRadius: 28, padding: "30px 36px" }}>
            <div style={{ fontFamily: "Baloo2, sans-serif", fontSize: 44, color: "#ffffff", lineHeight: 1.12 }}>FOTO TERAKHIR TIDAK PERNAH MATI</div>
            <div style={{ fontFamily: "Baloo2, sans-serif", fontSize: 26, color: "#ffd93b", marginTop: 12 }}>Bateraimu tinggal 1% di 1945 — untuk apa kamu memakainya?</div>
          </div>
        </AbsoluteFill>
      ) : null}
    </AbsoluteFill>
  );
};
