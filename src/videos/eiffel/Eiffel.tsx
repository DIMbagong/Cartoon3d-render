// "Bagaimana Jika Menara Eiffel Jadi Dibongkar?" — Sejarah shell,
// the second METHOD v3 production and the first with the locked
// V2 signature voice (audio side). The world is assembled from
// the reusable library (library/eiffel.ts + glass.ts + sets +
// human.ts) by world.ts, shot with the Gaya B grammar (PMREM
// RoomEnvironment, ACES, PCFSoft shadows, MSAA from
// library/quality.ts, a designed eased camera move per shot) and
// graded per shot to COLOUR STANDARD v2 by story.ts's GRADES —
// Paris warm for the real timeline, cold grey for the
// hypothetical branch (S8–S10). V3 signatures: S1's first frame
// is a designed COVER — the tower centred against dawn, the hook
// title in the middle-square safe zone, held ~0.8 s before the
// camera moves — and every overlay pops with an overshoot ease.
// 720x1280, silent (narration muxed after the GitHub render).
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { QUALITY } from "../../library/quality";
import { TOTAL, camAt, clamp01, easeOutBack, gradeAt, shotAt, shotProgress } from "./story";
import { buildWorld } from "./world";

const useFont = () => {
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender("eiffel font"));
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
  const cam = useMemo(() => new THREE.PerspectiveCamera(38, 720 / 1280, 0.1, 220), []);
  useEffect(() => { set({ camera: cam }); }, [cam, set]);

  const rig = useMemo(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.1;
    gl.shadowMap.enabled = true;
    gl.shadowMap.type = THREE.PCFSoftShadowMap;
    const pmrem = new THREE.PMREMGenerator(gl);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.5;
    const bg = new THREE.Color(0x39324e);
    scene.background = bg;
    const fog = new THREE.Fog(0x39324e, 16, 60);
    scene.fog = fog;

    const hemi = new THREE.HemisphereLight(0xc8b4d8, 0x3a2f26, 0.42);
    const key = new THREE.DirectionalLight(0xffb060, 1.7);
    key.position.set(8, 13, 7);
    key.castShadow = true;
    key.shadow.mapSize.set(QUALITY.shadowMapSize, QUALITY.shadowMapSize);
    const d = 12;
    key.shadow.camera.left = -d; key.shadow.camera.right = d;
    key.shadow.camera.top = d; key.shadow.camera.bottom = -d;
    key.shadow.camera.near = 1; key.shadow.camera.far = 60;
    key.shadow.bias = -0.0004;
    key.target.position.set(0, 0, -1);
    key.shadow.camera.updateProjectionMatrix();
    const rim = new THREE.DirectionalLight(0xf2a0b5, 0.55);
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
const GREEN = "#8affc9";
const PINK = "#ffb3c8";

const chipOp = (f: number, delay = 0) => {
  const s = shotAt(f);
  return Math.min(clamp01((f - s.from - delay) / 10), clamp01((s.to - f) / 10));
};

const chipBase: React.CSSProperties = {
  fontFamily: FONT, fontWeight: 800, color: "#fff", textAlign: "center",
  background: "rgba(8, 11, 16, 0.94)", border: "2px solid rgba(255,255,255,0.5)",
  borderRadius: 16, padding: "12px 24px", letterSpacing: 0.4, whiteSpace: "nowrap",
};

const Chip: React.FC<{
  f: number; shotId: number; top: number; delay?: number; accent?: string;
  fontSize?: number; children: React.ReactNode;
}> = ({ f, shotId, top, delay = 0, accent, fontSize = 34, children }) => {
  const shot = shotAt(f);
  if (shot.id !== shotId) return null;
  const o = chipOp(f, delay);
  // v3: chips POP in with the overshoot ease, not a plain slide
  const pop = easeOutBack(clamp01((f - shot.from - delay) / 12));
  return (
    <div style={{
      position: "absolute", top, left: 0, right: 0, display: "flex", justifyContent: "center",
      opacity: o, transform: `translateY(${(1 - o) * -8}px) scale(${0.85 + 0.15 * pop})`, pointerEvents: "none",
    }}>
      <div style={{ ...chipBase, fontSize, ...(accent ? { borderColor: accent, color: accent } : {}) }}>{children}</div>
    </div>
  );
};

const Overlays: React.FC<{ f: number }> = ({ f }) => {
  const shot = shotAt(f);
  const p = shotProgress(f);
  // S1 COVER TITLE: the hook, in the middle-square safe zone,
  // held with the cover frame, gone before the cascade starts
  const coverOp = shot.id === 1
    ? Math.min(clamp01(f / 8), clamp01((112 - f) / 16))
    : 0;
  // S12: the two choice chips arrive mid-shot, the end line at the end
  const choiceOp = shot.id === 12
    ? Math.min(clamp01((p - 0.3) / 0.08), clamp01((shot.to - f) / 10))
    : 0;
  const endOp = shot.id === 12 ? clamp01((f - (shot.to - 95)) / 18) : 0;
  return (
    <>
      {shot.id === 1 && coverOp > 0 && (
        <div style={{
          position: "absolute", top: "31%", left: 0, right: 0, display: "flex",
          justifyContent: "center", opacity: coverOp, pointerEvents: "none", padding: "0 40px",
        }}>
          <div style={{
            fontFamily: FONT, fontWeight: 800, color: "#fff", fontSize: 58,
            textAlign: "center", lineHeight: 1.18,
            textShadow: "0 4px 26px rgba(0,0,0,0.85), 0 2px 6px rgba(0,0,0,0.9)",
          }}>
            MENARA <span style={{ color: GOLD }}>EIFFEL</span>
            <br />
            <span style={{ fontSize: 66 }}>DIBONGKAR?</span>
          </div>
        </div>
      )}
      {/* S2 the fair */}
      <Chip f={f} shotId={2} top={104} accent={GOLD}>1889 — tertinggi di dunia: 312 m</Chip>
      <Chip f={f} shotId={2} top={104} delay={215} accent={TEAL} fontSize={30}>18.038 potong besi • 2,5 juta paku keling</Chip>
      {/* S3 the protest */}
      <Chip f={f} shotId={3} top={104} accent={RED}>Izin berdiri: hanya 20 tahun</Chip>
      {/* S4 the summit lab */}
      <Chip f={f} shotId={4} top={104} accent={GOLD}>Puncak jadi laboratorium</Chip>
      {/* S5 the first signal */}
      <Chip f={f} shotId={5} top={104} accent={CYAN}>1898 — sinyal radio pertama: 4 km</Chip>
      {/* S6 Ferrié's aerials */}
      <Chip f={f} shotId={6} top={104} accent={TEAL}>1903 — antena militer Ferrié</Chip>
      {/* S7: the green context chip runs first; the stamp chip is
          later in DOM so it paints OVER it when it lands (p≈0.42) */}
      <Chip f={f} shotId={7} top={104} accent={GREEN} fontSize={31}>Bangunan sebelahnya dibongkar habis</Chip>
      <Chip f={f} shotId={7} top={104} delay={128} accent={RED} fontSize={37}>1910 — DIPERPANJANG 70 TAHUN</Chip>
      {/* S8 the hypothetical demolition */}
      <Chip f={f} shotId={8} top={104} accent={RED}>Andaikan: dibongkar baut demi baut</Chip>
      {/* S9 the empty field */}
      <Chip f={f} shotId={9} top={104}>Radio tanpa antena tertinggi</Chip>
      {/* S10 Paris without its face */}
      <Chip f={f} shotId={10} top={104}>Paris tanpa wajahnya</Chip>
      {/* S11 today */}
      <Chip f={f} shotId={11} top={104} delay={12} accent={GOLD}>±7 juta pengunjung / tahun</Chip>
      <Chip f={f} shotId={11} top={172} delay={215} accent={PINK} fontSize={30}>dicat ulang: 60 ton cat</Chip>
      {/* S12 the choice + the end line */}
      {shot.id === 12 && choiceOp > 0 && (
        <div style={{
          position: "absolute", top: 104, left: 0, right: 0, display: "flex",
          justifyContent: "center", gap: 18, opacity: choiceOp, pointerEvents: "none",
        }}>
          <div style={{ ...chipBase, fontSize: 32, borderColor: RED, color: RED }}>Tim Bongkar</div>
          <div style={{ ...chipBase, fontSize: 32, borderColor: GOLD, color: GOLD }}>Tim Ikon</div>
        </div>
      )}
      {shot.id === 12 && endOp > 0 && (
        <div style={{ position: "absolute", top: "56%", left: 0, right: 0, display: "flex", justifyContent: "center", opacity: endOp, pointerEvents: "none" }}>
          <div style={{
            fontFamily: FONT, fontWeight: 800, color: "#fff", fontSize: 46,
            textAlign: "center", lineHeight: 1.25, maxWidth: 640, padding: "18px 30px",
            background: "rgba(10, 14, 20, 0.55)", borderRadius: 20,
            textShadow: "0 3px 16px rgba(0,0,0,0.8)",
          }}>
            Satu antena mengalahkan satu surat izin.
          </div>
        </div>
      )}
    </>
  );
};

export const EiffelVideo: React.FC = () => {
  const { width, height } = useVideoConfig();
  const f = useCurrentFrame();
  const fontReady = useFont();
  if (!fontReady) return null;
  return (
    <AbsoluteFill style={{ background: "#39324e" }}>
      <ThreeCanvas width={width} height={height} shadows="soft"
        gl={{ antialias: true, stencil: false, powerPreference: "high-performance" }}
        camera={{ fov: 38, near: 0.1, far: 220, position: [0, 1.6, 5] }}>
        <Inner />
      </ThreeCanvas>
      <Overlays f={f} />
    </AbsoluteFill>
  );
};

export { TOTAL as EIFFEL_TOTAL };
