// "Seluruh Kota Mati Listrik 7 Hari, Tapi Rumahmu Satu-Satunya yang Tetap
// Menyala": a Cerita Hipotetis in the bridge engine style, 9:16. The story's
// clock is the DAY counter, rendered as overlay badges (pixel-exact, never
// clipped). Same post chain as the bridge short.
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

export const BLACKOUT_FRAMES = TOTAL;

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
  const [handle] = useState(() => delayRender("blackout kit"));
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
    grade: new GradeEffect(GRADES.night, GRADE_STRENGTH.night),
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
  const [handle] = useState(() => delayRender("blackout font"));
  useEffect(() => {
    const face = new FontFace("Baloo2", `url(${staticFile("fonts/baloo2-700.woff2")})`, { weight: "700" });
    face.load().then(() => { (document as unknown as { fonts: FontFaceSet }).fonts.add(face); setReady(true); continueRender(handle); })
      .catch(() => { setReady(true); continueRender(handle); });
  }, [handle]);
  return ready;
};

// The day counter — the story's hourglass, as overlay badges.
const BADGES: { text: string; a: number; b: number; accent?: boolean }[] = [
  { text: "HARI 1", a: 240, b: 470 },
  { text: "HARI 2", a: 1000, b: 1240 },
  { text: "HARI 3", a: 1410, b: 1670 },
  { text: "HARI 5 — MALAM", a: 1700, b: 1980, accent: true },
  { text: "HARI 7", a: 2490, b: 2710 },
];

export const BlackoutShort: React.FC = () => {
  const f = useCurrentFrame();
  const kit = useKit();
  const fontReady = useFont();
  if (!kit || !fontReady) return null;
  const badge = BADGES.find((x) => f >= x.a && f <= x.b);
  const badgeO = badge ? interpolate(f, [badge.a, badge.a + 8, badge.b - 8, badge.b], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 0;
  const titleO = interpolate(f, [10, 26, 96, 112], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const endO = interpolate(f, [3060, 3100], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: "#0a0e1a" }}>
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
            KOTA MATI LISTRIK 7 HARI
          </div>
          <div style={{ textAlign: "center", fontFamily: "Baloo2, sans-serif", fontSize: 27, color: "#ffd93b", marginTop: 10, textShadow: "0 2px 10px rgba(0,0,0,0.6)" }}>
            tapi rumahmu satu-satunya yang tetap menyala
          </div>
        </AbsoluteFill>
      ) : null}
      {endO > 0 ? (
        <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", opacity: endO, padding: "0 36px" }}>
          <div style={{ textAlign: "center", background: "rgba(10,14,26,0.78)", border: "3px solid rgba(255,217,59,0.85)", borderRadius: 28, padding: "30px 36px" }}>
            <div style={{ fontFamily: "Baloo2, sans-serif", fontSize: 42, color: "#ffffff", lineHeight: 1.12 }}>KENAPA RUMAH ITU TETAP MENYALA?</div>
            <div style={{ fontFamily: "Baloo2, sans-serif", fontSize: 25, color: "#ffd93b", marginTop: 12 }}>Kotamu mati listrik 7 hari — kamu mau jadi satu-satunya yang menyala?</div>
          </div>
        </AbsoluteFill>
      ) : null}
    </AbsoluteFill>
  );
};
