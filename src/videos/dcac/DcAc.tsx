// "Bagaimana Jika Edison Menang Perang Arus Melawan Tesla?" — Gaya B
// technical explainer shell (@ahsann.02 mould): procedural machinery on
// a dark blueprint grid, realistic metal via PMREM RoomEnvironment,
// ACES tone mapping, soft shadows, a designed camera move per shot and
// bold HTML chips (Baloo 2, dark pills, amber DC / cyan AC accents).
// 720x1280, silent (narration is muxed after the GitHub render — no
// <Audio> here by design).
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { QUALITY } from "../../library/quality";
import { TOTAL, camAt, clamp01, duskAt, shotAt, smooth } from "./story";
import { buildWorld } from "./world";

const useFont = () => {
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender("dcac font"));
  useEffect(() => {
    const face = new FontFace("Baloo 2", `url(${staticFile("fonts/baloo2-700.woff2")})`, { weight: "700" });
    face.load().then(() => { (document as unknown as { fonts: FontFaceSet }).fonts.add(face); setReady(true); continueRender(handle); })
      .catch(() => { setReady(true); continueRender(handle); });
  }, [handle]);
  return ready;
};

const STD_BG = new THREE.Color(0x0c2a33);
const DUSK_BG = new THREE.Color(0x171126);
const KEY_STD = new THREE.Color(0xffffff);
const KEY_DUSK = new THREE.Color(0xffc38a);
const lerpN = (a: number, b: number, p: number) => a + (b - a) * p;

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
    const bg = new THREE.Color(0x0c2a33);
    scene.background = bg;
    const fog = new THREE.Fog(0x0c2a33, 14, 38);
    scene.fog = fog;

    const hemi = new THREE.HemisphereLight(0x9fd8e8, 0x14303a, 0.5);
    const key = new THREE.DirectionalLight(0xffffff, 1.7);
    key.position.set(10, 16, 8);
    key.castShadow = true;
    key.shadow.mapSize.set(QUALITY.shadowMapSize, QUALITY.shadowMapSize);
    const d = 17;
    key.shadow.camera.left = -d; key.shadow.camera.right = d;
    key.shadow.camera.top = d; key.shadow.camera.bottom = -d;
    key.shadow.camera.near = 1; key.shadow.camera.far = 60;
    key.shadow.bias = -0.0004;
    key.target.position.set(0, 0, -2);
    key.shadow.camera.updateProjectionMatrix();
    const rim = new THREE.DirectionalLight(0x7fd4ff, 0.55);
    rim.position.set(-6, 4, -6);
    scene.add(hemi, key, key.target, rim);
    const world = buildWorld();
    scene.add(world.group);
    return { world, hemi, key, bg, fog };
  }, [scene, gl]);

  const { pos, target } = camAt(f);
  cam.position.set(pos[0], pos[1], pos[2]);
  cam.lookAt(target[0], target[1], target[2]);
  cam.updateProjectionMatrix();

  // grade: S9 sinks into dusk (dim ambient, amber key, nearer fog)
  const dusk = duskAt(f);
  rig.hemi.intensity = lerpN(0.5, 0.22, dusk);
  rig.key.intensity = lerpN(1.7, 0.85, dusk);
  rig.key.color.copy(KEY_STD).lerp(KEY_DUSK, dusk);
  rig.bg.copy(STD_BG).lerp(DUSK_BG, dusk);
  rig.fog.color.copy(rig.bg);
  rig.fog.near = lerpN(14, 7, dusk);
  rig.fog.far = lerpN(38, 24, dusk);

  rig.world.update(f);
  return null;
};

// ---------------- HTML chips ----------------
const FONT = "'Baloo 2', sans-serif";
const AMBER = "#ffb340";
const CYAN = "#59d7ff";

/** Chip opacity inside its shot: fade/slide in over ~10 frames at the
 * shot start (staggered by `delay`), out at the shot end. */
const chipOp = (f: number, delay = 0) => {
  const s = shotAt(f);
  return Math.min(clamp01((f - s.from - delay) / 10), clamp01((s.to - f) / 10));
};

const chipBase: React.CSSProperties = {
  fontFamily: FONT, fontWeight: 800, color: "#fff", textAlign: "center",
  background: "rgba(6, 24, 32, 0.82)", border: "2px solid rgba(255,255,255,0.5)",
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

/** Side chip for S1 (one system per side of the frame). */
const SideChip: React.FC<{
  f: number; side: "left" | "right"; top: number; accent: string; children: React.ReactNode;
}> = ({ f, side, top, accent, children }) => {
  const shot = shotAt(f);
  if (shot.id !== 1) return null;
  const o = chipOp(f, side === "right" ? 12 : 0);
  return (
    <div style={{
      position: "absolute", top, [side]: 18, opacity: o,
      transform: `translateY(${(1 - o) * -8}px)`, pointerEvents: "none",
    } as React.CSSProperties}>
      <div style={{ ...chipBase, fontSize: 32, borderColor: accent, color: accent }}>{children}</div>
    </div>
  );
};

/** S11 vignette chip: visible while the pan crosses its third. */
const SegChip: React.FC<{ f: number; idx: number; children: React.ReactNode }> = ({ f, idx, children }) => {
  const s = shotAt(f);
  if (s.id !== 11) return null;
  const len = s.to - s.from;
  const a = s.from + (idx * len) / 3, b = s.from + ((idx + 1) * len) / 3;
  const o = Math.min(clamp01((f - a) / 12), clamp01((b - f) / 12));
  if (o <= 0) return null;
  return (
    <div style={{ position: "absolute", top: 196, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: o, pointerEvents: "none" }}>
      <div style={{ ...chipBase, fontSize: 32, borderColor: AMBER, color: AMBER }}>{children}</div>
    </div>
  );
};

const fmtNum = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");

const Overlays: React.FC<{ f: number }> = ({ f }) => {
  const shot = shotAt(f);
  // S10 voltage counts up across the first ~100 frames, then holds
  const local10 = f - shot.from;
  const volts = Math.round(110 + (11000 - 110) * smooth(local10 / 100));
  // S11 big chip arrives late in the shot
  const bigOp = shot.id === 11
    ? Math.min(clamp01((f - (shot.from + (shot.to - shot.from) * 0.62)) / 14), clamp01((shot.to - f) / 10))
    : 0;
  // S12 end line: only the last ~90 frames
  const endOp = shot.id === 12 ? clamp01((f - (shot.to - 90)) / 18) : 0;
  return (
    <>
      {/* S1 — the war of the currents */}
      <SideChip f={f} side="left" top={120} accent={AMBER}>DC — Edison</SideChip>
      <SideChip f={f} side="right" top={120} accent={CYAN}>AC — Tesla</SideChip>
      <Chip f={f} shotId={1} top={216} delay={24} fontSize={28}>perang arus • 1880-an</Chip>
      {/* S2 */}
      <Chip f={f} shotId={2} top={104}>Chicago 1893</Chip>
      <Chip f={f} shotId={2} top={186} delay={12} accent={CYAN}>Niagara → Buffalo • 26 mil</Chip>
      {/* S3 */}
      <Chip f={f} shotId={3} top={104} accent={AMBER}>andaikan: DC menang</Chip>
      {/* S4 */}
      <Chip f={f} shotId={4} top={104}>New York • 1882</Chip>
      <Chip f={f} shotId={4} top={186} delay={12} accent={AMBER}>{"jangkauan < 1 mil"}</Chip>
      {/* S5 */}
      <Chip f={f} shotId={5} top={104} accent={AMBER}>1 pembangkit / 1,5 km</Chip>
      {/* S6 */}
      <Chip f={f} shotId={6} top={104}>kabel jarak jauh versi DC</Chip>
      <Chip f={f} shotId={6} top={186} delay={12} accent={AMBER}>tembaga = barang mewah</Chip>
      {/* S7 */}
      <Chip f={f} shotId={7} top={104} accent={CYAN}>motor induksi — tak pernah lahir</Chip>
      <Chip f={f} shotId={7} top={186} delay={12}>uap & sabuk penggerak</Chip>
      {/* S8 */}
      <Chip f={f} shotId={8} top={104}>lift & kulkas tertunda</Chip>
      <Chip f={f} shotId={8} top={186} delay={12}>kota melebar, bukan menjulang</Chip>
      {/* S9 */}
      <Chip f={f} shotId={9} top={104} accent={AMBER}>dunia hari ini — versi DC</Chip>
      {/* S10 */}
      <Chip f={f} shotId={10} top={104} accent={CYAN} fontSize={38}>110 V → {fmtNum(volts)} V</Chip>
      <Chip f={f} shotId={10} top={190} delay={12}>transformator: naik → antar → turun</Chip>
      <Chip f={f} shotId={10} top={272} delay={24} accent={CYAN}>1 pembangkit = 1 kota</Chip>
      {/* S11 */}
      <SegChip f={f} idx={0}>USB</SegChip>
      <SegChip f={f} idx={1}>panel surya</SegChip>
      <SegChip f={f} idx={2}>mobil listrik</SegChip>
      {shot.id === 11 && bigOp > 0 && (
        <div style={{ position: "absolute", top: 104, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: bigOp, pointerEvents: "none" }}>
          <div style={{ ...chipBase, fontSize: 36, borderColor: AMBER, color: AMBER }}>semuanya arus searah (DC)</div>
        </div>
      )}
      {/* S12 — closing */}
      {shot.id === 12 && endOp > 0 && (
        <>
          <div style={{ position: "absolute", top: 104, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: endOp, pointerEvents: "none" }}>
            <div style={{ ...chipBase, fontSize: 34 }}>Kamu tim mana?</div>
          </div>
          <div style={{ position: "absolute", top: "58%", left: 0, right: 0, display: "flex", justifyContent: "center", opacity: endOp, pointerEvents: "none" }}>
            <div style={{
              fontFamily: FONT, fontWeight: 800, color: "#fff", fontSize: 45,
              textAlign: "center", lineHeight: 1.25, maxWidth: 620, padding: "18px 30px",
              background: "rgba(6, 24, 32, 0.55)", borderRadius: 20,
              textShadow: "0 3px 16px rgba(0,0,0,0.8)",
            }}>
              Tesla mengantarnya. Edison memakainya.
            </div>
          </div>
        </>
      )}
    </>
  );
};

export const DcAcVideo: React.FC = () => {
  const { width, height } = useVideoConfig();
  const f = useCurrentFrame();
  const fontReady = useFont();
  if (!fontReady) return null;
  return (
    <AbsoluteFill style={{ background: "#0c2a33" }}>
      <ThreeCanvas width={width} height={height} shadows="soft"
        gl={{ antialias: true, stencil: false, powerPreference: "high-performance" }}
        camera={{ fov: 38, near: 0.1, far: 160, position: [0, 1.2, 8.6] }}>
        <Inner />
      </ThreeCanvas>
      <Overlays f={f} />
    </AbsoluteFill>
  );
};

export { TOTAL as DCAC_TOTAL };
