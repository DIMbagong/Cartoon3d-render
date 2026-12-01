// "Bagaimana Jika Mesin Cetak Tidak Pernah Ditemukan?" — Gaya B
// technical explainer shell (@ahsann.02 mould), built to COLOUR
// STANDARD v2: the rig re-grades background, fog and lights for EVERY
// shot in a warm 15th-century print palette (parchment amber, candle
// gold, wood, brass, teal-green, burgundy), and in S4 the grade itself
// DRAINS to cold grey mid-shot as the invention fails. Procedural sets
// via PMREM RoomEnvironment, ACES tone mapping, soft shadows, a
// designed camera move per shot and bold HTML chips (Baloo 2) in the
// TOP area only — never in the bottom subtitle zone. 720x1280, silent
// (narration is muxed after the GitHub render — no <Audio> here).
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { QUALITY } from "../../library/quality";
import { TOTAL, camAt, clamp01, drainAt, gradeAt, shotAt, shotProgress } from "./story";
import { buildWorld } from "./world";

const useFont = () => {
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender("press font"));
  useEffect(() => {
    const face = new FontFace("Baloo 2", `url(${staticFile("fonts/baloo2-700.woff2")})`, { weight: "700" });
    face.load().then(() => { (document as unknown as { fonts: FontFaceSet }).fonts.add(face); setReady(true); continueRender(handle); })
      .catch(() => { setReady(true); continueRender(handle); });
  }, [handle]);
  return ready;
};

const lerpHex = (a: number, b: number, p: number): number =>
  new THREE.Color(a).lerp(new THREE.Color(b), p).getHex();

const Inner: React.FC = () => {
  const f = useCurrentFrame();
  const { scene, gl } = useThree();
  const set = useThree((s) => s.set);
  const cam = useMemo(() => new THREE.PerspectiveCamera(38, 720 / 1280, 0.1, 160), []);
  useEffect(() => { set({ camera: cam }); }, [cam, set]);

  const rig = useMemo(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.1;
    gl.shadowMap.enabled = true;
    gl.shadowMap.type = THREE.PCFSoftShadowMap;
    const pmrem = new THREE.PMREMGenerator(gl);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.5;
    const bg = new THREE.Color(0x2e2118);
    scene.background = bg;
    const fog = new THREE.Fog(0x2e2118, 12, 32);
    scene.fog = fog;

    const hemi = new THREE.HemisphereLight(0xffe3b8, 0x4a3421, 0.55);
    const key = new THREE.DirectionalLight(0xffeeda, 1.8);
    key.position.set(8, 13, 7);
    key.castShadow = true;
    key.shadow.mapSize.set(QUALITY.shadowMapSize, QUALITY.shadowMapSize);
    const d = 10;
    key.shadow.camera.left = -d; key.shadow.camera.right = d;
    key.shadow.camera.top = d; key.shadow.camera.bottom = -d;
    key.shadow.camera.near = 1; key.shadow.camera.far = 50;
    key.shadow.bias = -0.0004;
    key.target.position.set(0, 0, -1);
    key.shadow.camera.updateProjectionMatrix();
    const rim = new THREE.DirectionalLight(0xd88f3a, 0.6);
    rim.position.set(-7, 5, -6);
    scene.add(hemi, key, key.target, rim);
    const world = buildWorld();
    scene.add(world.group);
    return { world, hemi, key, rim, bg, fog };
  }, [scene, gl]);

  const { pos, target } = camAt(f);
  cam.position.set(pos[0], pos[1], pos[2]);
  cam.lookAt(target[0], target[1], target[2]);
  cam.updateProjectionMatrix();

  // Colour Standard v2: the whole rig follows the shot's palette.
  // S4 special: the grade DRAINS toward cold grey as the light dies.
  const gr = gradeAt(f);
  const drain = drainAt(f);
  rig.bg.setHex(lerpHex(gr.bg, 0x232323, drain));
  rig.fog.color.setHex(lerpHex(gr.bg, 0x232323, drain));
  rig.fog.near = gr.fogNear;
  rig.fog.far = gr.fogFar;
  rig.hemi.color.setHex(lerpHex(gr.hemiSky, 0x9a9a9a, drain));
  rig.hemi.groundColor.setHex(lerpHex(gr.hemiGround, 0x2c2c2c, drain));
  rig.hemi.intensity = gr.hemi * (1 - 0.25 * drain);
  rig.key.color.setHex(lerpHex(gr.keyColor, 0xcfd4d8, drain));
  rig.key.intensity = gr.key * (1 - 0.3 * drain);
  rig.rim.color.setHex(lerpHex(gr.rimColor, 0x5a6a72, drain));
  rig.rim.intensity = gr.rim * (1 - 0.4 * drain);

  rig.world.update(f);
  return null;
};

// ---------------- HTML chips (top area only) ----------------
const FONT = "'Baloo 2', sans-serif";
const GOLD = "#ffc98a";
const TEAL = "#7fe0d4";
const CYAN = "#7ae0ff";
const RED = "#ff8a7a";

/** Chip opacity inside its shot: fade/slide in over ~10 frames at the
 * shot start (staggered by `delay`), out at the shot end. */
const chipOp = (f: number, delay = 0) => {
  const s = shotAt(f);
  return Math.min(clamp01((f - s.from - delay) / 10), clamp01((s.to - f) / 10));
};

const chipBase: React.CSSProperties = {
  fontFamily: FONT, fontWeight: 800, color: "#fff", textAlign: "center",
  background: "rgba(10, 14, 20, 0.78)", border: "2px solid rgba(255,255,255,0.5)",
  borderRadius: 16, padding: "12px 24px", letterSpacing: 0.4, whiteSpace: "nowrap",
};

const Chip: React.FC<{
  f: number; shotId: number; top: number; delay?: number; accent?: string;
  fontSize?: number; children: React.ReactNode;
}> = ({ f, shotId, top, delay = 0, accent, fontSize = 34, children }) => {
  const shot = shotAt(f);
  if (shot.id !== shotId) return null;
  const o = chipOp(f, delay);
  return (
    <div style={{
      position: "absolute", top, left: 0, right: 0, display: "flex", justifyContent: "center",
      opacity: o, transform: `translateY(${(1 - o) * -8}px)`, pointerEvents: "none",
    }}>
      <div style={{ ...chipBase, fontSize, ...(accent ? { borderColor: accent, color: accent } : {}) }}>{children}</div>
    </div>
  );
};

/** Indonesian thousand separator (dots), built by hand so the render
 * never depends on ICU data in the headless browser. */
const formatID = (n: number): string => {
  const s = Math.round(n).toString();
  return s.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
};

const Overlays: React.FC<{ f: number }> = ({ f }) => {
  const shot = shotAt(f);
  const p = shotProgress(f);
  // S3: the animated book counter — 30.000 exploding to 10.000.000,
  // easing out as the field of books fills the frame
  const count = 30000 + (10000000 - 30000) * (1 - Math.pow(1 - p, 2.2));
  // S12: the two choice chips arrive mid-shot, the end line at the end
  const choiceOp = shot.id === 12
    ? Math.min(clamp01((p - 0.3) / 0.08), clamp01((shot.to - f) / 10))
    : 0;
  const endOp = shot.id === 12 ? clamp01((f - (shot.to - 90)) / 18) : 0;
  return (
    <>
      {/* S1 hook */}
      <Chip f={f} shotId={1} top={104} accent={GOLD}>1 buku = 1 rumah</Chip>
      {/* S2 scriptorium */}
      <Chip f={f} shotId={2} top={104}>1 Alkitab = 1 tahun menyalin</Chip>
      {/* S3 explosion of numbers — the live counter */}
      {shot.id === 3 && (
        <div style={{
          position: "absolute", top: 104, left: 0, right: 0, display: "flex", justifyContent: "center",
          opacity: chipOp(f), pointerEvents: "none",
        }}>
          <div style={{ ...chipBase, fontSize: 38, borderColor: GOLD, color: GOLD }}>
            {formatID(count)} buku
          </div>
        </div>
      )}
      {/* S4 turning point reversed */}
      <Chip f={f} shotId={4} top={104}>Mainz, ±1450 — andaikan gagal</Chip>
      {/* S5 knowledge locked */}
      <Chip f={f} shotId={5} top={104} accent={TEAL}>Ilmu terkunci</Chip>
      {/* S6 literacy as luxury */}
      <Chip f={f} shotId={6} top={104} accent={GOLD}>9 dari 10 buta huruf</Chip>
      {/* S7 walking speed */}
      <Chip f={f} shotId={7} top={104}>Menyebar secepat orang berjalan</Chip>
      {/* S8 no newspapers */}
      <Chip f={f} shotId={8} top={104}>Kabar tiba berminggu-minggu</Chip>
      {/* S9 mother of ideas */}
      <Chip f={f} shotId={9} top={104} accent={GOLD}>Induk semua penyebaran ide</Chip>
      {/* S10 altered world */}
      <Chip f={f} shotId={10} top={104} accent={RED}>Pengetahuan dari mulut ke mulut</Chip>
      {/* S11 the twist — reality */}
      <Chip f={f} shotId={11} top={104} accent={GOLD}>1450 → hari ini</Chip>
      <Chip f={f} shotId={11} top={186} delay={14} accent={CYAN}>Gratis untuk semua</Chip>
      {/* S12 closing — the choice + the end line */}
      {shot.id === 12 && choiceOp > 0 && (
        <div style={{
          position: "absolute", top: 104, left: 0, right: 0, display: "flex",
          justifyContent: "center", gap: 18, opacity: choiceOp, pointerEvents: "none",
        }}>
          <div style={{ ...chipBase, fontSize: 32, borderColor: GOLD, color: GOLD }}>Tim Halaman Cetak</div>
          <div style={{ ...chipBase, fontSize: 32, borderColor: CYAN, color: CYAN }}>Tim Layar</div>
        </div>
      )}
      {shot.id === 12 && endOp > 0 && (
        <div style={{ position: "absolute", top: "56%", left: 0, right: 0, display: "flex", justifyContent: "center", opacity: endOp, pointerEvents: "none" }}>
          <div style={{
            fontFamily: FONT, fontWeight: 800, color: "#fff", fontSize: 48,
            textAlign: "center", lineHeight: 1.25, maxWidth: 640, padding: "18px 30px",
            background: "rgba(10, 14, 20, 0.55)", borderRadius: 20,
            textShadow: "0 3px 16px rgba(0,0,0,0.8)",
          }}>
            Kamu tim mana?
          </div>
        </div>
      )}
    </>
  );
};

export const PressVideo: React.FC = () => {
  const { width, height } = useVideoConfig();
  const f = useCurrentFrame();
  const fontReady = useFont();
  if (!fontReady) return null;
  return (
    <AbsoluteFill style={{ background: "#2e2118" }}>
      <ThreeCanvas width={width} height={height} shadows="soft"
        gl={{ antialias: true, stencil: false, powerPreference: "high-performance" }}
        camera={{ fov: 38, near: 0.1, far: 160, position: [0, 1.4, 6.2] }}>
        <Inner />
      </ThreeCanvas>
      <Overlays f={f} />
    </AbsoluteFill>
  );
};

export { TOTAL as PRESS_TOTAL };
