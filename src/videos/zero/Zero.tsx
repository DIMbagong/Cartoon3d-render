// "Bagaimana Jika Angka Nol Tidak Pernah Ditemukan?" — Sejarah
// shell, a METHOD v3 production with the locked V2 signature
// voice (audio side). The world is assembled from the reusable
// library (library/zero.ts + machines.ts + glass.ts + human.ts)
// by world.ts, shot with the Gaya B grammar (PMREM
// RoomEnvironment, ACES, PCFSoft shadows, MSAA from
// library/quality.ts, a designed eased camera move per shot) and
// graded per shot to COLOUR STANDARD v2 by story.ts's GRADES —
// warm sandstone for the counting arc, cold slate for the
// hypothetical branch (S8–S10), teal+gold for today. V3
// signatures: S1's first frame is a designed COVER — the great
// ring centred over the counting-board world, the hook title in
// the middle-square safe zone, held ~0.8 s before the camera
// moves — and every overlay pops with an overshoot ease.
// The S7 market also carries an OPTIONAL guest: if the Blender
// workshop's repaired Quaternius model ("wanita-merah") is
// registered in library/models.ts, she is cast beside the
// merchant; if she is absent or fails to load, the production
// proceeds without her (the load is timeout-raced so a bad file
// can never hang a render). 720x1280, silent (narration muxed
// after the GitHub render).
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { QUALITY } from "../../library/quality";
import { TOTAL, camAt, clamp01, easeOutBack, gradeAt, shotAt, shotProgress } from "./story";
import { buildWorld } from "./world";
import { loadPerson, PEOPLE_MODELS, pickClip, type PersonRig } from "../../library/models";

const useFont = () => {
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender("zero font"));
  useEffect(() => {
    const face = new FontFace("Baloo 2", `url(${staticFile("fonts/baloo2-700.woff2")})`, { weight: "700" });
    face.load().then(() => { (document as unknown as { fonts: FontFaceSet }).fonts.add(face); setReady(true); continueRender(handle); })
      .catch(() => { setReady(true); continueRender(handle); });
  }, [handle]);
  return ready;
};

/** The optional Blender-workshop guest for S7. Resolves to null
 * (promptly, and never hangs) when the model is not registered
 * or fails to load — the show goes on without her. */
const useGuestCast = (): PersonRig | null | undefined => {
  const registered = "wanita-merah" in PEOPLE_MODELS;
  const [cast, setCast] = useState<PersonRig | null | undefined>(registered ? undefined : null);
  const [handle] = useState(() => (registered ? delayRender("zero guest cast") : null));
  useEffect(() => {
    if (!registered) return;
    let done = false;
    const finish = (rig: PersonRig | null) => {
      if (done) return;
      done = true;
      if (rig) {
        const clip = pickClip(rig, "idle", "stand") ?? rig.clips[0];
        if (clip) rig.setClip(clip, 0);
      }
      setCast(rig);
      if (handle !== null) continueRender(handle);
    };
    const timeout = new Promise<null>((res) => setTimeout(() => res(null), 25000));
    Promise.race([loadPerson("wanita-merah" as never).catch(() => null), timeout]).then(finish);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return cast;
};

const Inner: React.FC<{ cast: PersonRig | null }> = ({ cast }) => {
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
    const bg = new THREE.Color(0x2c2742);
    scene.background = bg;
    const fog = new THREE.Fog(0x2c2742, 15, 55);
    scene.fog = fog;

    const hemi = new THREE.HemisphereLight(0xb8a8d8, 0x33291f, 0.42);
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
const GREEN = "#8affc9";
const PINK = "#ffb3c8";

// Two-chip STACK geometry (defect fix 2026-12-02): a 34px chip
// starting at top 104 measures ~70px tall (f1114 probe: fill rows
// 106–171 + borders), so a second chip at the old top 172 TOUCHED
// its bottom border — the same clipped-border defect Glass and
// Eiffel shipped. Second chips in a stack now sit at STACK2_TOP:
// 104 + 70 + 26 = a 26px clear gap, which stays ≥19px even at the
// easeOutBack pop's peak overshoot (~7px of growth across both
// chips). Never place a stacked chip by eye again — use this.
const STACK2_TOP = 200;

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
    ? Math.min(clamp01(f / 8), clamp01((120 - f) / 16))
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
            ANGKA <span style={{ color: GOLD }}>NOL</span>
            <br />
            <span style={{ fontSize: 52 }}>TIDAK DITEMUKAN?</span>
          </div>
        </div>
      )}
      {/* S2 the Roman world */}
      <Chip f={f} shotId={2} top={104} accent={RED}>Tanpa nol: 2026 ditulis MMXXVI</Chip>
      {/* S3 the bindu */}
      <Chip f={f} shotId={3} top={104} accent={GOLD}>Bindu — titik penjaga tempat kosong</Chip>
      {/* S4 628: the turning point lands, then its name */}
      <Chip f={f} shotId={4} top={104} accent={GOLD}>628 — nol menjadi angka</Chip>
      <Chip f={f} shotId={4} top={STACK2_TOP} delay={150} accent={PINK} fontSize={31}>Shunya: kehampaan</Chip>
      {/* S5 debts & fortunes */}
      <Chip f={f} shotId={5} top={104} accent={TEAL}>Utang &amp; harta, satu aturan</Chip>
      {/* S6 Baghdad: the place first, then the word he gave us —
          the second chip paints over the first when it lands */}
      <Chip f={f} shotId={6} top={104} accent={TEAL} fontSize={31}>±825 — al-Khwarizmi, Baghdad</Chip>
      <Chip f={f} shotId={6} top={104} delay={140} accent={GREEN} fontSize={37}>Dari namanya: ALGORITMA</Chip>
      {/* S7 the market */}
      <Chip f={f} shotId={7} top={104} accent={GOLD}>1202 — Liber Abaci</Chip>
      <Chip f={f} shotId={7} top={STACK2_TOP} delay={160} accent={GREEN} fontSize={30}>Pedagang membuang angka Romawi</Chip>
      {/* S8 the hypothetical */}
      <Chip f={f} shotId={8} top={104} accent={RED}>Andaikan: nol tak pernah jadi angka</Chip>
      {/* S9 no origin */}
      <Chip f={f} shotId={9} top={104}>Grafik tanpa titik awal</Chip>
      {/* S10 no binary */}
      <Chip f={f} shotId={10} top={104} accent={CYAN}>Tanpa 0, tak ada biner</Chip>
      {/* S11 today */}
      <Chip f={f} shotId={11} top={104} delay={12} accent={GOLD}>0 di semua harga, semua koordinat</Chip>
      <Chip f={f} shotId={11} top={STACK2_TOP} delay={185} accent={TEAL} fontSize={30}>Kehampaan paling berkuasa</Chip>
      {/* S12 the choice + the end line */}
      {shot.id === 12 && choiceOp > 0 && (
        <div style={{
          position: "absolute", top: 104, left: 0, right: 0, display: "flex",
          justifyContent: "center", gap: 18, opacity: choiceOp, pointerEvents: "none",
        }}>
          <div style={{ ...chipBase, fontSize: 32, borderColor: GOLD, color: GOLD }}>Tim Nol</div>
          <div style={{ ...chipBase, fontSize: 32, borderColor: RED, color: RED }}>Tim Romawi</div>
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
            Dari ketiadaan, lahir angka terpenting.
          </div>
        </div>
      )}
    </>
  );
};

export const ZeroVideo: React.FC = () => {
  const { width, height } = useVideoConfig();
  const f = useCurrentFrame();
  const fontReady = useFont();
  const cast = useGuestCast();
  if (!fontReady || cast === undefined) return null;
  return (
    <AbsoluteFill style={{ background: "#2c2742" }}>
      <ThreeCanvas width={width} height={height} shadows="soft"
        gl={{ antialias: true, stencil: false, powerPreference: "high-performance" }}
        camera={{ fov: 38, near: 0.1, far: 220, position: [0, 1.6, 5] }}>
        <Inner cast={cast} />
      </ThreeCanvas>
      <Overlays f={f} />
    </AbsoluteFill>
  );
};

export { TOTAL as ZERO_TOTAL };
