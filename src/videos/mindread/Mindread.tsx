// "Semua Orang Bisa Membaca Pikiranmu Selama 7 Hari": a Cerita Hipotetis in
// the bridge engine style, 9:16. The story's clock is the DAY counter,
// rendered as overlay badges (pixel-exact, never clipped). Same post chain
// as the blackout short. The thought bubbles themselves live in cast.ts.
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

export const MINDREAD_FRAMES = TOTAL;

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
  const [handle] = useState(() => delayRender("mindread kit"));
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
  const d = dofAt(id, f);
  cam.getWorldDirection(fwd);
  fpt.set(...d.focus);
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
  const [handle] = useState(() => delayRender("mindread font"));
  useEffect(() => {
    const face = new FontFace("Baloo2", `url(${staticFile("fonts/baloo2-700.woff2")})`, { weight: "700" });
    face.load().then(() => { (document as unknown as { fonts: FontFaceSet }).fonts.add(face); setReady(true); continueRender(handle); })
      .catch(() => { setReady(true); continueRender(handle); });
  }, [handle]);
  return ready;
};

// The day counter — the story's hourglass, as overlay badges.
const BADGES: { text: string; a: number; b: number; accent?: boolean }[] = [
  { text: "HARI 1", a: 300, b: 445 },
  { text: "HARI 3", a: 1500, b: 1730 },
  { text: "HARI 4", a: 1750, b: 2010 },
  { text: "HARI 5", a: 2040, b: 2250 },
  { text: "HARI 6", a: 2275, b: 2490 },
  { text: "HARI 7 — JAM TERAKHIR", a: 2805, b: 3020, accent: true },
];

export const MindreadShort: React.FC<{ silent?: boolean }> = ({ silent }) => {
  void silent; // the GH entry renders this composition without its <Audio> track
  const f = useCurrentFrame();
  const kit = useKit();
  const fontReady = useFont();
  if (!kit || !fontReady) return null;
  const badge = BADGES.find((x) => f >= x.a && f <= x.b);
  const badgeO = badge ? interpolate(f, [badge.a, badge.a + 8, badge.b - 8, badge.b], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 0;
  // the title clears out just as the first thought bubble pops (f46) so the
  // two never fight for the top of the frame
  const titleO = interpolate(f, [8, 22, 36, 50], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const endO = interpolate(f, [3190, 3230], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: "#79a6d8" }}>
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
          <div style={{ textAlign: "center", fontFamily: "Baloo2, sans-serif", fontSize: 54, lineHeight: 1.04, color: "#ffffff", textShadow: "0 3px 0 #101828, 0 6px 22px rgba(0,0,0,0.55)" }}>
            7 HARI PIKIRANMU TERBUKA
          </div>
          <div style={{ textAlign: "center", fontFamily: "Baloo2, sans-serif", fontSize: 27, color: "#ffd93b", marginTop: 10, textShadow: "0 2px 10px rgba(0,0,0,0.6)" }}>
            semua orang bisa membaca pikiranmu — tanpa sisa
          </div>
        </AbsoluteFill>
      ) : null}
      {endO > 0 ? (
        <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", opacity: endO, padding: "0 36px" }}>
          <div style={{ textAlign: "center", background: "rgba(10,14,26,0.78)", border: "3px solid rgba(255,217,59,0.85)", borderRadius: 28, padding: "30px 36px" }}>
            <div style={{ fontFamily: "Baloo2, sans-serif", fontSize: 42, color: "#ffffff", lineHeight: 1.12 }}>APA YANG PALING KAMU TAKUTKAN TERBACA?</div>
            <div style={{ fontFamily: "Baloo2, sans-serif", fontSize: 25, color: "#ffd93b", marginTop: 12 }}>Tulis di komentar — pikiranmu aman, yang ini tidak dibaca siapa-siapa.</div>
          </div>
        </AbsoluteFill>
      ) : null}
    </AbsoluteFill>
  );
};
