// "Bagaimana Jika Foto Tidak Pernah Ditemukan?" — Sejarah
// shell, a METHOD v4 production with the locked V2 signature
// voice (audio side), directed in the SETAU KITA formula: the
// world is assembled from the reusable library (library/foto.ts
// + glass.ts + human.ts + figures.ts) by world.ts, shot with
// the Gaya B grammar (PMREM RoomEnvironment, ACES, PCFSoft
// shadows, MSAA from library/quality.ts), graded per shot to
// COLOUR STANDARD v2 by story.ts's GRADES — and the FORMULA
// lives here in the HTML layer: a hook title card on frame 1
// (which IS the cover), a game stat card, giant number punches
// on the locked SFX frames, numbered yellow/black fact labels,
// hard angle cuts inside S2. Every overlay pops with an
// overshoot ease; stacked chips obey the measured STACK rule.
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
  const [handle] = useState(() => delayRender("foto font"));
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
    const bg = new THREE.Color(0x7a5c3e);
    scene.background = bg;
    const fog = new THREE.Fog(0x7a5c3e, 15, 60);
    scene.fog = fog;

    const hemi = new THREE.HemisphereLight(0xf0dcb2, 0x5d4630, 0.52);
    const key = new THREE.DirectionalLight(0xffd9a0, 1.8);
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
    const rim = new THREE.DirectionalLight(0xe8a878, 0.4);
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

// ---------------- the graphics layer (Setau Kita formula) ----------------
const FONT = "'Baloo 2', sans-serif";
const GOLD = "#ffc98a";
const TEAL = "#7fe0d4";
const ORANGE = "#ffa018";

// Chip geometry follows the measured stack rule (defect fix
// 2026-12-02): a 34px chip measures ~70px tall, so any second
// chip in a stack sits at first_top + 96. This production has
// no vertical stacks — S12's choice pair sits side-by-side
// with an 18px flex gap — and the chip_overlap gate still
// runs on every multi-overlay still.
const chipBase: React.CSSProperties = {
  fontFamily: FONT, fontWeight: 800, color: "#fff", textAlign: "center",
  background: "rgba(8, 11, 16, 0.94)", border: "2px solid rgba(255,255,255,0.5)",
  borderRadius: 16, padding: "12px 24px", letterSpacing: 0.4, whiteSpace: "nowrap",
};

/** S1 HOOK TITLE CARD — frame 1 IS the cover: the question,
 * stacked huge in the middle-square safe zone, the key word
 * boxed red/black like the reference formula. Gone by ~f96. */
const HookTitle: React.FC<{ f: number }> = ({ f }) => {
  if (shotAt(f).id !== 1) return null;
  // frame 1 IS the cover: the card is at full strength from
  // the first frame (a 1-frame settle, not a fade-in)
  const o = Math.min(clamp01((f + 3) / 4), clamp01((96 - f) / 16));
  if (o <= 0) return null;
  const pop = easeOutBack(clamp01(f / 14));
  return (
    <div style={{
      position: "absolute", top: "27%", left: 0, right: 0, display: "flex",
      justifyContent: "center", opacity: o, pointerEvents: "none", padding: "0 36px",
    }}>
      <div style={{
        fontFamily: FONT, fontWeight: 800, color: "#fff", fontSize: 57,
        textAlign: "center", lineHeight: 1.22, transform: `scale(${0.9 + 0.1 * pop})`,
        textShadow: "3px 3px 0 rgba(20,14,8,0.9), -3px 3px 0 rgba(20,14,8,0.9), 3px -3px 0 rgba(20,14,8,0.9), -3px -3px 0 rgba(20,14,8,0.9), 0 6px 26px rgba(0,0,0,0.6)",
      }}>
        BAGAIMANA JIKA
        <br />
        <span style={{
          display: "inline-block", background: "#c22418", color: "#fff",
          border: "4px solid #111", borderRadius: 10, padding: "0 18px",
          transform: "rotate(-2deg)", textShadow: "none",
        }}>FOTO</span>
        <br />
        <span style={{ fontSize: 50 }}>TIDAK PERNAH DITEMUKAN?</span>
      </div>
    </div>
  );
};

/** GIANT NUMBER PUNCH — the formula's exclamation mark: a huge
 * orange number that pops (overshoot) exactly on its locked
 * SFX frame and is gone ~26 frames later. */
const Punch: React.FC<{ f: number; at: number; text: string; sub?: string; small?: boolean; top?: string }> = ({ f, at, text, sub, small, top }) => {
  const u = f - at;
  if (u < -6 || u > 30) return null;
  const pop = easeOutBack(clamp01((u + 6) / 11));
  const o = Math.min(clamp01((u + 6) / 4), clamp01((30 - u) / 7));
  return (
    <div style={{
      position: "absolute", top: top ?? (small ? "24%" : "28%"), left: 0, right: 0,
      display: "flex", flexDirection: "column", alignItems: "center",
      opacity: o, pointerEvents: "none",
      transform: `scale(${0.6 + 0.4 * pop}) rotate(-1.5deg)`,
    }}>
      <div style={{
        fontFamily: FONT, fontWeight: 800, color: ORANGE,
        fontSize: small ? 58 : 96, lineHeight: 1,
        textShadow: "0 0 0 #111, 3px 3px 0 #111, -3px 3px 0 #111, 3px -3px 0 #111, -3px -3px 0 #111, 0 10px 30px rgba(0,0,0,0.55)",
      }}>{text}</div>
      {sub && (
        <div style={{
          fontFamily: FONT, fontWeight: 800, color: "#fff", fontSize: small ? 26 : 34,
          marginTop: 6, letterSpacing: 2,
          textShadow: "2px 2px 0 #111, -2px 2px 0 #111, 2px -2px 0 #111, -2px -2px 0 #111",
        }}>{sub}</div>
      )}
    </div>
  );
};

/** S2 STAT CARD — the game card that front-loads every number
 * in the video (f235–405, lower-left, clear of the centre
 * punches above it and the karaoke zone below). */
const StatCard: React.FC<{ f: number }> = ({ f }) => {
  if (f < 228 || f > 412) return null;
  const o = Math.min(clamp01((f - 235) / 10), clamp01((405 - f) / 10));
  if (o <= 0) return null;
  const pop = easeOutBack(clamp01((f - 235) / 12));
  const rows: { label: string; value: string; fill: number; col: string }[] = [
    { label: "TAHUN", value: "1826", fill: 0.3, col: "#8affc9" },
    { label: "PENEMU", value: "NIÉPCE", fill: 0.55, col: "#ffc98a" },
    { label: "EXPOSURE", value: "8 JAM", fill: 0.75, col: "#ffa018" },
    { label: "FOTO / TAHUN", value: "2,1 TRILIUN", fill: 1.0, col: "#ff6a5e" },
  ];
  return (
    <div style={{
      position: "absolute", left: 34, top: 566, width: 336, opacity: o,
      transform: `translateY(${(1 - pop) * 16}px) scale(${0.92 + 0.08 * pop})`,
      transformOrigin: "left top", pointerEvents: "none",
      background: "rgba(18, 13, 9, 0.93)", border: "2px solid rgba(255,201,138,0.75)",
      borderRadius: 14, padding: "13px 16px 15px",
      fontFamily: FONT, color: "#fff",
    }}>
      <div style={{ fontSize: 29, fontWeight: 800, color: GOLD, letterSpacing: 0.5, marginBottom: 9 }}>
        FOTOGRAFI <span style={{ color: "#ff6a5e" }}>— LV.1</span>
      </div>
      {rows.map((r, i) => (
        <div key={r.label} style={{ marginTop: i === 0 ? 0 : 9 }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 20, fontWeight: 800 }}>
            <span style={{ color: "rgba(255,255,255,0.75)", letterSpacing: 1 }}>{r.label}</span>
            <span style={{ color: r.col }}>{r.value}</span>
          </div>
          <div style={{ height: 8, borderRadius: 4, background: "rgba(255,255,255,0.16)", marginTop: 3 }}>
            <div style={{ height: "100%", width: `${Math.round(r.fill * 100)}%`, borderRadius: 4, background: r.col }} />
          </div>
        </div>
      ))}
    </div>
  );
};

/** FACT LABEL — the numbered yellow/black tag, top-left,
 * tilted, one per hypothetical beat. */
const FactLabel: React.FC<{ f: number; shotId: number; delay?: number; children: React.ReactNode }> = ({ f, shotId, delay = 14, children }) => {
  const shot = shotAt(f);
  if (shot.id !== shotId) return null;
  const o = Math.min(clamp01((f - shot.from - delay) / 9), clamp01((shot.to - f) / 10));
  if (o <= 0) return null;
  const pop = easeOutBack(clamp01((f - shot.from - delay) / 11));
  return (
    <div style={{ position: "absolute", top: 104, left: 34, opacity: o, pointerEvents: "none" }}>
      <div style={{
        fontFamily: FONT, fontWeight: 800, fontSize: 30, color: "#141414",
        background: "#ffd21e", border: "3px solid #141414", borderRadius: 9,
        padding: "9px 18px", letterSpacing: 0.5, whiteSpace: "nowrap",
        transform: `rotate(-2deg) scale(${0.85 + 0.15 * pop})`,
      }}>{children}</div>
    </div>
  );
};

/** S7's floating "?" — the sound of a claim nobody can check. */
const QuestionBubble: React.FC<{ f: number }> = ({ f }) => {
  const shot = shotAt(f);
  if (shot.id !== 7) return null;
  const p = shotProgress(f);
  const o = Math.min(clamp01((p - 0.42) / 0.07), clamp01((0.86 - p) / 0.07));
  if (o <= 0) return null;
  const pop = easeOutBack(clamp01((p - 0.42) / 0.09));
  return (
    <div style={{
      position: "absolute", top: "21%", left: 0, right: 0, display: "flex",
      justifyContent: "center", opacity: o, pointerEvents: "none",
    }}>
      <div style={{
        width: 92, height: 92, borderRadius: "50%",
        background: "rgba(8, 11, 16, 0.94)", border: "3px solid #ffd21e",
        display: "flex", alignItems: "center", justifyContent: "center",
        fontFamily: FONT, fontWeight: 800, fontSize: 58, color: "#ffd21e",
        transform: `scale(${0.7 + 0.3 * pop}) rotate(4deg)`,
      }}>?</div>
    </div>
  );
};

const Overlays: React.FC<{ f: number }> = ({ f }) => {
  const shot = shotAt(f);
  const p = shotProgress(f);
  // S12: the choice chips arrive mid-shot; the echo line closes
  const choiceOp = shot.id === 12
    ? Math.min(clamp01((p - 0.3) / 0.08), clamp01((shot.to - f) / 10))
    : 0;
  const endOp = shot.id === 12 ? clamp01((f - (shot.to - 110)) / 18) : 0;
  return (
    <>
      <HookTitle f={f} />
      {/* S2: the stat card + the two giant numbers of today */}
      <StatCard f={f} />
      <Punch f={f} at={261} text="2,1 TRILIUN" />
      <Punch f={f} at={327} text="61.400" sub="FOTO / DETIK" top="13%" />
      {/* S3/S4/S5: the year, the wait, the wait again (smaller) */}
      <Punch f={f} at={510} text="1826" />
      <Punch f={f} at={754} text="8 JAM" />
      <Punch f={f} at={798} text="8 JAM" small />
      {/* the hypothetical branch's numbered fact labels */}
      <FactLabel f={f} shotId={6}>#1 SEJARAH TANPA BUKTI</FactLabel>
      <FactLabel f={f} shotId={8}>#2 TANPA FILM, TANPA LAYAR</FactLabel>
      <FactLabel f={f} shotId={10}>#3 SAINS TANPA MATA</FactLabel>
      <QuestionBubble f={f} />
      {/* S12 the choice + the closing echo of the hook */}
      {shot.id === 12 && choiceOp > 0 && (
        <div style={{
          position: "absolute", top: 104, left: 0, right: 0, display: "flex",
          justifyContent: "center", gap: 18, opacity: choiceOp, pointerEvents: "none",
        }}>
          <div style={{ ...chipBase, fontSize: 32, borderColor: GOLD, color: GOLD }}>TIM FOTO</div>
          <div style={{ ...chipBase, fontSize: 32, borderColor: TEAL, color: TEAL }}>TIM LUKIS</div>
        </div>
      )}
      {shot.id === 12 && endOp > 0 && (
        <div style={{ position: "absolute", top: "55%", left: 0, right: 0, display: "flex", justifyContent: "center", opacity: endOp, pointerEvents: "none" }}>
          <div style={{
            fontFamily: FONT, fontWeight: 800, color: "#fff", fontSize: 44,
            textAlign: "center", lineHeight: 1.25, maxWidth: 630, padding: "18px 30px",
            background: "rgba(10, 14, 20, 0.55)", borderRadius: 20,
            textShadow: "0 3px 16px rgba(0,0,0,0.8)",
          }}>
            Satu pelat. Delapan jam. Semua foto yang pernah kamu lihat.
          </div>
        </div>
      )}
    </>
  );
};

export const FotoVideo: React.FC = () => {
  const { width, height } = useVideoConfig();
  const f = useCurrentFrame();
  const fontReady = useFont();
  if (!fontReady) return null;
  return (
    <AbsoluteFill style={{ background: "#7a5c3e" }}>
      <ThreeCanvas width={width} height={height} shadows="soft"
        gl={{ antialias: true, stencil: false, powerPreference: "high-performance" }}
        camera={{ fov: 38, near: 0.1, far: 220, position: [0, 1.6, 5] }}>
        <Inner />
      </ThreeCanvas>
      <Overlays f={f} />
    </AbsoluteFill>
  );
};

export { TOTAL as FOTO_TOTAL };
