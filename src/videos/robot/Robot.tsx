// "Bagaimana Jika Robot Bisa Membuat Robot — dan Sadar Seperti
// Manusia?" — Gaya B technical explainer shell (@ahsann.02 mould),
// built to COLOUR STANDARD v2: the rig re-grades background, fog and
// lights for EVERY shot (warm factory, bright lab, violet neural,
// dawn city, red switch), and the sets themselves are saturated and
// varied. Procedural robot arms + humanoids via PMREM RoomEnvironment,
// ACES tone mapping, soft shadows, a designed camera move per shot and
// bold HTML chips (Baloo 2) in the TOP area only — never in the bottom
// subtitle zone. 720x1280, silent (narration is muxed after the GitHub
// render — no <Audio> here by design).
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { QUALITY } from "../../library/quality";
import { TOTAL, camAt, clamp01, gradeAt, shotAt, shotProgress } from "./story";
import { buildWorld } from "./world";

const useFont = () => {
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender("robot font"));
  useEffect(() => {
    const face = new FontFace("Baloo 2", `url(${staticFile("fonts/baloo2-700.woff2")})`, { weight: "700" });
    face.load().then(() => { (document as unknown as { fonts: FontFaceSet }).fonts.add(face); setReady(true); continueRender(handle); })
      .catch(() => { setReady(true); continueRender(handle); });
  }, [handle]);
  return ready;
};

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
    const bg = new THREE.Color(0x2a2019);
    scene.background = bg;
    const fog = new THREE.Fog(0x2a2019, 13, 34);
    scene.fog = fog;

    const hemi = new THREE.HemisphereLight(0xffe0b8, 0x4a3423, 0.55);
    const key = new THREE.DirectionalLight(0xfff1dd, 1.75);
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
    const rim = new THREE.DirectionalLight(0xff8c3a, 0.6);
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

  // Colour Standard v2: the whole rig follows the shot's palette
  const gr = gradeAt(f);
  rig.bg.setHex(gr.bg);
  rig.fog.color.setHex(gr.bg);
  rig.fog.near = gr.fogNear;
  rig.fog.far = gr.fogFar;
  rig.hemi.color.setHex(gr.hemiSky);
  rig.hemi.groundColor.setHex(gr.hemiGround);
  rig.hemi.intensity = gr.hemi;
  rig.key.color.setHex(gr.keyColor);
  rig.key.intensity = gr.key;
  rig.rim.color.setHex(gr.rimColor);
  rig.rim.intensity = gr.rim;

  rig.world.update(f);
  return null;
};

// ---------------- HTML chips (top area only) ----------------
const FONT = "'Baloo 2', sans-serif";
const ORANGE = "#ffb340";
const VIOLET = "#c99aff";
const MAGENTA = "#ff7af2";
const RED = "#ff6b5e";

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

/** A speech chip (white pill, dark text) that pops in at a fraction of
 * its shot and stays to the shot end. */
const Speech: React.FC<{
  f: number; shotId: number; top: number; at: number; fontSize?: number; children: React.ReactNode;
}> = ({ f, shotId, top, at, fontSize = 36, children }) => {
  const shot = shotAt(f);
  if (shot.id !== shotId) return null;
  const start = shot.from + (shot.to - shot.from) * at;
  const o = Math.min(clamp01((f - start) / 9), clamp01((shot.to - f) / 8));
  if (o <= 0) return null;
  const pop = 0.85 + 0.15 * clamp01((f - start) / 9);
  return (
    <div style={{ position: "absolute", top, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: o, pointerEvents: "none" }}>
      <div style={{
        fontFamily: FONT, fontWeight: 800, color: "#1c2733", background: "#ffffff",
        border: "3px solid #1c2733", borderRadius: 999, padding: "12px 30px",
        fontSize, letterSpacing: 0.3, whiteSpace: "nowrap", transform: `scale(${pop})`,
        boxShadow: "0 6px 24px rgba(0,0,0,0.35)",
      }}>
        {children}
      </div>
    </div>
  );
};

const Overlays: React.FC<{ f: number }> = ({ f }) => {
  const shot = shotAt(f);
  const p = shotProgress(f);
  // S12: the two choice chips arrive mid-shot, the end line at the end
  const choiceOp = shot.id === 12
    ? Math.min(clamp01((p - 0.3) / 0.08), clamp01((shot.to - f) / 10))
    : 0;
  const endOp = shot.id === 12 ? clamp01((f - (shot.to - 90)) / 18) : 0;
  return (
    <>
      {/* S1 hook */}
      <Chip f={f} shotId={1} top={104} accent={ORANGE}>Robot merakit robot</Chip>
      {/* S2 FANUC factory */}
      <Chip f={f} shotId={2} top={104}>FANUC · sejak 2001</Chip>
      <Chip f={f} shotId={2} top={186} delay={12} accent={ORANGE}>±50 robot / hari</Chip>
      <Chip f={f} shotId={2} top={268} delay={24}>30 hari tanpa manusia</Chip>
      {/* S3 Cambridge mother */}
      <Chip f={f} shotId={3} top={104}>10 generasi → 2× lebih cepat</Chip>
      {/* S4 turning point */}
      <Chip f={f} shotId={4} top={104} accent={VIOLET}>Generasi 10 → Generasi 11</Chip>
      {/* S5 explosion */}
      <Chip f={f} shotId={5} top={104} accent={ORANGE}>Dalam hitungan jam</Chip>
      {/* S6 unreadable */}
      <Chip f={f} shotId={6} top={104} accent={MAGENTA}>Tak terbaca manusia</Chip>
      {/* S7 mirror */}
      <Chip f={f} shotId={7} top={104}>Kesadaran — atau akting?</Chip>
      {/* S8 the 2015 test */}
      <Chip f={f} shotId={8} top={104}>Uji kesadaran diri · 2015</Chip>
      <Speech f={f} shotId={8} top={330} at={0.52}>Itu… aku.</Speech>
      {/* S9 future world */}
      <Chip f={f} shotId={9} top={104} accent={ORANGE}>Penemuan setiap jam</Chip>
      {/* S10 the switch */}
      <Chip f={f} shotId={10} top={104} accent={RED}>Siapa memegang saklarnya?</Chip>
      {/* S11 the question — speech chip only */}
      <Speech f={f} shotId={11} top={120} at={0.55} fontSize={33}>Kenapa kami harus bekerja selamanya?</Speech>
      {/* S12 closing — the choice + the end line */}
      {shot.id === 12 && choiceOp > 0 && (
        <div style={{
          position: "absolute", top: 104, left: 0, right: 0, display: "flex",
          justifyContent: "center", gap: 18, opacity: choiceOp, pointerEvents: "none",
        }}>
          <div style={{ ...chipBase, fontSize: 32, borderColor: ORANGE, color: ORANGE }}>Buka pintu</div>
          <div style={{ ...chipBase, fontSize: 32, borderColor: RED, color: RED }}>Cari saklar</div>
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

export const RobotVideo: React.FC = () => {
  const { width, height } = useVideoConfig();
  const f = useCurrentFrame();
  const fontReady = useFont();
  if (!fontReady) return null;
  return (
    <AbsoluteFill style={{ background: "#2a2019" }}>
      <ThreeCanvas width={width} height={height} shadows="soft"
        gl={{ antialias: true, stencil: false, powerPreference: "high-performance" }}
        camera={{ fov: 38, near: 0.1, far: 160, position: [0, 1.4, 6.2] }}>
        <Inner />
      </ThreeCanvas>
      <Overlays f={f} />
    </AbsoluteFill>
  );
};

export { TOTAL as ROBOT_TOTAL };
