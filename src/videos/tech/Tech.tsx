// "Siapa yang Memberi Tahu Rice Cooker?" — style B of the comparison
// test (@ahsann.02 mould): a polished 3D technical explainer. No
// characters — a cutaway rice cooker on a dark-teal blueprint grid,
// realistic metal via PMREM RoomEnvironment, ACES tone mapping, soft
// shadows, a smooth orbiting perspective camera, and bold white HTML
// labels with thin leader lines. 720x1280, silent (narration is muxed
// after the GitHub render — no <Audio> here by design).
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { QUALITY } from "../../library/quality";
import { SNAP_FRAME, TOTAL, camAt, clamp01, shotAt, shotProgress, smooth } from "./story";
import { buildCooker, createBlueprintGround } from "./world";

const useFont = () => {
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender("tech font"));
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
  const cam = useMemo(() => new THREE.PerspectiveCamera(38, 720 / 1280, 0.1, 140), []);
  useEffect(() => { set({ camera: cam }); }, [cam, set]);

  const rig = useMemo(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.1;
    gl.shadowMap.enabled = true;
    gl.shadowMap.type = THREE.PCFSoftShadowMap;
    // realistic metal reflections from a neutral room environment
    const pmrem = new THREE.PMREMGenerator(gl);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.5;
    scene.background = new THREE.Color(0x0c2a33);
    scene.fog = new THREE.Fog(0x0c2a33, 14, 38);

    const hemi = new THREE.HemisphereLight(0x9fd8e8, 0x14303a, 0.5);
    const key = new THREE.DirectionalLight(0xffffff, 1.7);
    key.position.set(6, 9, 7);
    key.castShadow = true;
    key.shadow.mapSize.set(QUALITY.shadowMapSize, QUALITY.shadowMapSize);
    const d = 5.5;
    key.shadow.camera.left = -d; key.shadow.camera.right = d;
    key.shadow.camera.top = d; key.shadow.camera.bottom = -d;
    key.shadow.camera.near = 1; key.shadow.camera.far = 32;
    key.shadow.bias = -0.0004;
    key.target.position.set(0, 0.4, 1);
    key.shadow.camera.updateProjectionMatrix();
    const rim = new THREE.DirectionalLight(0x7fd4ff, 0.55);
    rim.position.set(-6, 4, -6);
    scene.add(hemi, key, key.target, rim);
    scene.add(createBlueprintGround());
    const cooker = buildCooker();
    scene.add(cooker.group);
    return cooker;
  }, [scene, gl]);

  const { pos, target } = camAt(f);
  cam.position.set(pos[0], pos[1], pos[2]);
  cam.lookAt(target[0], target[1], target[2]);
  cam.updateProjectionMatrix();
  rig.update(f);
  return null;
};

// ---------------- HTML labels + chips ----------------
const FONT = "'Baloo 2', sans-serif";

/** Fade an overlay in/out inside its shot window. */
const fade = (f: number, from: number, to: number, edge = 10) =>
  Math.min(clamp01((f - from) / edge), clamp01((to - f) / edge));

type LabelDef = { shot: number; text: string; x: number; y: number; dir: 1 | -1; angle: number; len: number };
const LABELS: LabelDef[] = [
  { shot: 2, text: "panci", x: 5, y: 27, dir: 1, angle: 20, len: 120 },
  { shot: 2, text: "pelat pemanas", x: 58, y: 66, dir: -1, angle: -18, len: 110 },
  { shot: 6, text: "magnet ferit", x: 30, y: 74, dir: -1, angle: 30, len: 130 },
  { shot: 6, text: "tuas", x: 70, y: 36, dir: -1, angle: -14, len: 105 },
  { shot: 6, text: "pegas", x: 72, y: 60, dir: -1, angle: 16, len: 150 },
];

const Label: React.FC<{ def: LabelDef; f: number }> = ({ def, f }) => {
  const shot = shotAt(f);
  if (shot.id !== def.shot) return null;
  const o = fade(f, shot.from, shot.to);
  const lineStyle: React.CSSProperties = def.dir === 1
    ? { left: "100%", transformOrigin: "0 50%", transform: `rotate(${def.angle}deg)` }
    : { right: "100%", transformOrigin: "100% 50%", transform: `rotate(${def.angle}deg)` };
  return (
    <div style={{ position: "absolute", left: `${def.x}%`, top: `${def.y}%`, opacity: o, pointerEvents: "none" }}>
      <div style={{
        position: "relative", color: "#fff", fontFamily: FONT, fontWeight: 800,
        fontSize: 31, letterSpacing: 0.3, whiteSpace: "nowrap",
        textShadow: "0 2px 10px rgba(0,0,0,0.65)",
      }}>
        {def.text}
        <div style={{ position: "absolute", top: "50%", width: def.len, height: 2, background: "rgba(255,255,255,0.8)", ...lineStyle }}>
          <div style={{
            position: "absolute", top: -3.5, width: 9, height: 9, borderRadius: "50%",
            background: "#fff", boxShadow: "0 0 6px rgba(0,0,0,0.5)",
            ...(def.dir === 1 ? { right: -4 } : { left: -4 }),
          }} />
        </div>
      </div>
    </div>
  );
};

const chipBase: React.CSSProperties = {
  fontFamily: FONT, fontWeight: 800, color: "#fff", textAlign: "center",
  background: "rgba(6, 24, 32, 0.82)", border: "2px solid rgba(255,255,255,0.5)",
  borderRadius: 16, padding: "12px 24px", letterSpacing: 0.4, whiteSpace: "nowrap",
};

const Chip: React.FC<{ f: number; shotId: number; top: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ f, shotId, top, children, style }) => {
  const shot = shotAt(f);
  if (shot.id !== shotId) return null;
  const o = fade(f, shot.from, shot.to);
  return (
    <div style={{ position: "absolute", top, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: o, pointerEvents: "none" }}>
      <div style={{ ...chipBase, fontSize: 34, ...style }}>{children}</div>
    </div>
  );
};

const Overlays: React.FC<{ f: number }> = ({ f }) => {
  const shot = shotAt(f);
  // S5 temperature gauge counts 100 -> 103 across the shot
  const temp = Math.round(100 + 3 * smooth(shotProgress(f)));
  // S8 COOK -> WARM flip at the snap, with a small pop
  const snapped = f >= SNAP_FRAME;
  const pop = snapped && f < SNAP_FRAME + 7 ? 1 + 0.22 * (1 - (f - SNAP_FRAME) / 7) : 1;
  // S12 end line fades in and holds
  const endO = shot.id === 12 ? clamp01((f - shot.from) / 22) : 0;
  return (
    <>
      {LABELS.map((d) => <Label key={`${d.shot}-${d.text}`} def={d} f={f} />)}
      <Chip f={f} shotId={3} top={104}>100°C — terkunci</Chip>
      <Chip f={f} shotId={5} top={104} style={{ fontSize: 40, borderColor: "rgba(255,120,60,0.8)" }}>
        suhu: {temp}°C ↑
      </Chip>
      <Chip f={f} shotId={7} top={104}>103°C — titik Curie</Chip>
      {shot.id === 8 && (
        <div style={{ position: "absolute", top: 104, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: fade(f, shot.from, shot.to), pointerEvents: "none" }}>
          <div style={{
            ...chipBase, fontSize: 44, transform: `scale(${pop})`,
            background: snapped ? "rgba(84, 52, 4, 0.88)" : "rgba(84, 14, 8, 0.88)",
            borderColor: snapped ? "#ffb02e" : "#ff4438", color: snapped ? "#ffcf7d" : "#ffb3ad",
          }}>
            {snapped ? "WARM" : "COOK"}
          </div>
        </div>
      )}
      <Chip f={f} shotId={9} top={104}>mode hangat ±70°C</Chip>
      <Chip f={f} shotId={11} top={104}>tanpa timer</Chip>
      <Chip f={f} shotId={11} top={186}>tanpa sensor pintar</Chip>
      {shot.id === 12 && (
        <div style={{ position: "absolute", top: "60%", left: 0, right: 0, display: "flex", justifyContent: "center", opacity: endO, pointerEvents: "none" }}>
          <div style={{
            fontFamily: FONT, fontWeight: 800, color: "#fff", fontSize: 45,
            textAlign: "center", lineHeight: 1.25, maxWidth: 620, padding: "18px 30px",
            background: "rgba(6, 24, 32, 0.55)", borderRadius: 20,
            textShadow: "0 3px 16px rgba(0,0,0,0.8)",
          }}>
            Rice cooker-mu lebih pintar dari yang kamu kira.
          </div>
        </div>
      )}
    </>
  );
};

export const TechVideo: React.FC = () => {
  const { width, height } = useVideoConfig();
  const f = useCurrentFrame();
  const fontReady = useFont();
  if (!fontReady) return null;
  return (
    <AbsoluteFill style={{ background: "#0c2a33" }}>
      <ThreeCanvas width={width} height={height} shadows="soft"
        gl={{ antialias: true, stencil: false, powerPreference: "high-performance" }}
        camera={{ fov: 38, near: 0.1, far: 140, position: [0, 2.6, 6.4] }}>
        <Inner />
      </ThreeCanvas>
      <Overlays f={f} />
    </AbsoluteFill>
  );
};

export { TOTAL as TECH_TOTAL };
