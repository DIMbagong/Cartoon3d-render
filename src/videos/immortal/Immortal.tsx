// "Bagaimana Jika Kamu Hidup Abadi — dan Satu-Satunya di Dunia?" —
// Cerita Hipotetis shell, and the first production under deaji's NEW
// METHOD: the world is assembled from the reusable library (sets,
// human.ts hero, models.ts wanita-b, figures.ts crowds) by world.ts,
// shot with the Gaya B grammar (PMREM RoomEnvironment, ACES, PCFSoft
// shadows, MSAA from library/quality.ts, a designed camera move per
// shot, bold HTML chips in the TOP area only) and graded per shot to
// COLOUR STANDARD v2 by story.ts's GRADES table — eras shift the
// temperature, the world stays colourful. 720x1280, silent (the
// narration is muxed after the GitHub render — no <Audio> here).
// The wanita-b instances load async (models.ts) behind delayRender,
// following the PeopleModelsB.tsx pattern.
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { QUALITY } from "../../library/quality";
import { loadPerson, pickClip, type PersonRig } from "../../library/models";
import { TOTAL, camAt, clamp01, gradeAt, shotAt, shotProgress } from "./story";
import { buildWorld, type ImmortalCast } from "./world";

const useFont = () => {
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender("immortal font"));
  useEffect(() => {
    const face = new FontFace("Baloo 2", `url(${staticFile("fonts/baloo2-700.woff2")})`, { weight: "700" });
    face.load().then(() => { (document as unknown as { fonts: FontFaceSet }).fonts.add(face); setReady(true); continueRender(handle); })
      .catch(() => { setReady(true); continueRender(handle); });
  }, [handle]);
  return ready;
};

const buildCast = async (): Promise<ImmortalCast> => {
  const [wanitaS2, wanitaS7, wanitaS12] = await Promise.all([
    loadPerson("wanita-b"), loadPerson("wanita-b"), loadPerson("wanita-b"),
  ]);
  // S7 crosses the library carrying books — start her walk clip
  const walkClip = pickClip(wanitaS7, "walk");
  if (walkClip) wanitaS7.setClip(walkClip, 0);
  return { wanitaS2, wanitaS7, wanitaS12 };
};

const useCast = () => {
  const [cast, setCast] = useState<ImmortalCast | null>(null);
  const [handle] = useState(() => delayRender("immortal cast"));
  useEffect(() => { buildCast().then((c) => { setCast(c); continueRender(handle); }); }, [handle]);
  return cast;
};

const Inner: React.FC<{ cast: ImmortalCast }> = ({ cast }) => {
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
    const bg = new THREE.Color(0xd8d3c2);
    scene.background = bg;
    const fog = new THREE.Fog(0xd8d3c2, 11, 30);
    scene.fog = fog;

    const hemi = new THREE.HemisphereLight(0xfff2d8, 0x6b5a41, 0.6);
    const key = new THREE.DirectionalLight(0xffe9c0, 1.8);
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
    const rim = new THREE.DirectionalLight(0xd8b98a, 0.45);
    rim.position.set(-7, 5, -6);
    scene.add(hemi, key, key.target, rim);
    const world = buildWorld(cast);
    scene.add(world.group);
    return { world, hemi, key, rim, bg, fog };
  }, [scene, gl, cast]);

  const { pos, target } = camAt(f);
  cam.position.set(pos[0], pos[1], pos[2]);
  cam.lookAt(target[0], target[1], target[2]);
  cam.updateProjectionMatrix();

  // Colour Standard v2: the whole rig follows the shot's palette.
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
const GOLD = "#ffc98a";
const TEAL = "#7fe0d4";
const CYAN = "#7ae0ff";
const RED = "#ff8a7a";
const PINK = "#ffb3c8";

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
      {/* S1 the gift */}
      <Chip f={f} shotId={1} top={104} accent={GOLD}>Tidak menua · Tidak sakit · Selamanya</Chip>
      {/* S2 the prize years */}
      <Chip f={f} shotId={2} top={104} accent={GOLD}>Umurnya berhenti di 25</Chip>
      {/* S3 the first sign */}
      <Chip f={f} shotId={3} top={104}>Tahun ke-30</Chip>
      {/* S4 the generations leave */}
      <Chip f={f} shotId={4} top={104} accent={TEAL}>Tahun ke-100</Chip>
      {/* S5 the fact anchor */}
      <Chip f={f} shotId={5} top={104} accent={GOLD}>Rekor manusia: 122 tahun</Chip>
      {/* S6 the city changes */}
      <Chip f={f} shotId={6} top={104} accent={CYAN}>Kota berubah. Dia tidak.</Chip>
      {/* S7 he learns everything */}
      <Chip f={f} shotId={7} top={104} accent={GOLD}>Semua bahasa · Semua buku</Chip>
      {/* S8 the legend */}
      <Chip f={f} shotId={8} top={104} accent={PINK}>“Pria yang tidak pernah tua”</Chip>
      {/* S9 the punishment */}
      <Chip f={f} shotId={9} top={104} accent={CYAN} fontSize={30}>Setiap “sampai jumpa” terasa terakhir</Chip>
      {/* S10 the button */}
      <Chip f={f} shotId={10} top={104} accent={RED}>Satu tombol: menua lagi</Chip>
      {/* S11 the meaning */}
      <Chip f={f} shotId={11} top={104} accent={GOLD}>Batas waktu = makna</Chip>
      {/* S12 the choice + the end line */}
      {shot.id === 12 && choiceOp > 0 && (
        <div style={{
          position: "absolute", top: 104, left: 0, right: 0, display: "flex",
          justifyContent: "center", gap: 18, opacity: choiceOp, pointerEvents: "none",
        }}>
          <div style={{ ...chipBase, fontSize: 32, borderColor: GOLD, color: GOLD }}>Tim Abadi</div>
          <div style={{ ...chipBase, fontSize: 32, borderColor: TEAL, color: TEAL }}>Tim Sekali Saja</div>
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
            Hidup sekali, atau selamanya?
          </div>
        </div>
      )}
    </>
  );
};

export const ImmortalVideo: React.FC = () => {
  const { width, height } = useVideoConfig();
  const f = useCurrentFrame();
  const fontReady = useFont();
  const cast = useCast();
  if (!fontReady || !cast) return null;
  return (
    <AbsoluteFill style={{ background: "#d8d3c2" }}>
      <ThreeCanvas width={width} height={height} shadows="soft"
        gl={{ antialias: true, stencil: false, powerPreference: "high-performance" }}
        camera={{ fov: 38, near: 0.1, far: 160, position: [0, 1.6, 5] }}>
        <Inner cast={cast} />
      </ThreeCanvas>
      <Overlays f={f} />
    </AbsoluteFill>
  );
};

export { TOTAL as IMMORTAL_TOTAL };
