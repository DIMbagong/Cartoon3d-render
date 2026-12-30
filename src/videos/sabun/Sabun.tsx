// Sabun720 — "Bagaimana Jika Sabun Tidak Pernah Ditemukan?"
// What If Sejarah, RHYTHMop Shorts 9:16, 720x1280 @30fps, TOTAL 3596
// (119,86 dtk, terukur — BUKAN estimasi 3504). Method v9 DIGITAL 2D ART
// (flat bersih, cel shading lembut, tepi bersih — TANPA tekstur kertas /
// tepi sobek / kardus). Boneka chibi v6/v8 (kepala 42,7%), set
// multiplane v7 di rig CameraStage (diimpor dari hiduptest2, bukan
// ditulis ulang), naskah shot-by-shot v10 (production-sabun/SCRIPT.md).
// SILENT — audio + subtitle karaoke (.ass) di-mux/dibakar saat rakit;
// komposisi ini TIDAK menampilkan subtitle dan TIDAK memuat <Audio>.
// Sprite: public/sabun/ (209 file, geometri terukur di ./parts.ts).
import React, { useEffect, useState } from "react";
import { AbsoluteFill, Img, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import { CAM_NEUTRAL, CamKey, CamState, Plane, camAt, floorY, kz } from "../hiduptest2/CameraStage";
import { PARTS, HEAD_ASP } from "./parts";

export const SABUN_TOTAL = 3596;
// LINE_FRAMES terukur (script_data.py): 1 shot = 1 baris narasi.
const LF = [0, 97, 249, 511, 773, 985, 1303, 1557, 1837, 2121, 2522, 2760, 3064, 3362];

// ---------------- font (Baloo 2, pola Kertas.tsx) ----------------
const useFont = () => {
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender("sabun font"));
  useEffect(() => {
    const face = new FontFace("Baloo 2", `url(${staticFile("fonts/baloo2-700.woff2")})`, { weight: "700" });
    face.load().then(() => { (document as unknown as { fonts: FontFaceSet }).fonts.add(face); setReady(true); continueRender(handle); })
      .catch(() => { setReady(true); continueRender(handle); });
  }, [handle]);
  return ready;
};

// ---------------- helpers ----------------
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const easeInOut = (t: number) => { t = clamp01(t); return t * t * (3 - 2 * t); };
const easeOut = (t: number) => { t = clamp01(t); return 1 - Math.pow(1 - t, 3); };
const seg = (f: number, a: number, b: number) => clamp01((f - a) / (b - a));
const pulse = (f: number, a: number, b: number) => Math.sin(Math.PI * seg(f, a, b));
const FONT = "\"Baloo 2\", sans-serif";

// ---------------- camera choreography ----------------
// DENAH.md CAM_KEYS (estimasi), diskalakan proporsional ke LINE_FRAMES
// terukur (pola Kopi). Hard cut antar shot = dua key di frame yang sama
// (nilai akhir shot lama, lalu nilai awal shot baru).
const CAM_KEYS: CamKey[] = [
  { f: 0, x: 0, y: 0, dolly: 0, focusZ: 0, blurDiv: 90 },
  { f: 97, x: 0, y: 0, dolly: 120, focusZ: 0, blurDiv: 90 },
  { f: 97, x: -40, y: -30, dolly: 0, focusZ: 0, blurDiv: 90 },
  { f: 165, x: 120, y: -30, dolly: 40, focusZ: 0, blurDiv: 90 },
  { f: 249, x: 120, y: -30, dolly: 40, focusZ: 0, blurDiv: 90 },
  { f: 249, x: -120, y: 0, dolly: 0, focusZ: 0, blurDiv: 90 },
  { f: 430, x: 40, y: 0, dolly: 100, focusZ: 0, blurDiv: 90 },
  { f: 511, x: 40, y: 0, dolly: 100, focusZ: 0, blurDiv: 90 },
  { f: 511, x: 0, y: 20, dolly: 200, focusZ: 0, blurDiv: 60 },
  { f: 594, x: 0, y: 180, dolly: 573, focusZ: 0, blurDiv: 30 },
  { f: 773, x: 0, y: 0, dolly: 0, focusZ: 0, blurDiv: 90 },
  { f: 773, x: -100, y: 0, dolly: 0, focusZ: 0, blurDiv: 90 },
  { f: 985, x: 0, y: 40, dolly: 150, focusZ: 0, blurDiv: 60 },
  { f: 985, x: -60, y: 0, dolly: 0, focusZ: 0, blurDiv: 90 },
  { f: 1303, x: 0, y: 0, dolly: 120, focusZ: 0, blurDiv: 90 },
  { f: 1303, x: -120, y: -20, dolly: 0, focusZ: 0, blurDiv: 90 },
  { f: 1557, x: 60, y: -20, dolly: 60, focusZ: 0, blurDiv: 90 },
  { f: 1557, x: -80, y: 0, dolly: 0, focusZ: 0, blurDiv: 90 },
  { f: 1837, x: 0, y: 0, dolly: 120, focusZ: 0, blurDiv: 60 },
  { f: 1837, x: 0, y: 0, dolly: 0, focusZ: 0, blurDiv: 90 },
  { f: 2121, x: 60, y: 0, dolly: 60, focusZ: 0, blurDiv: 90 },
  { f: 2121, x: -40, y: 0, dolly: 0, focusZ: 0, blurDiv: 90 },
  { f: 2391, x: 0, y: 10, dolly: 150, focusZ: 0, blurDiv: 60 },
  { f: 2522, x: 0, y: 10, dolly: 150, focusZ: 0, blurDiv: 60 },
  { f: 2522, x: 0, y: -60, dolly: 0, focusZ: 0, blurDiv: 90 },
  { f: 2760, x: 0, y: -40, dolly: 150, focusZ: 0, blurDiv: 60 },
  { f: 2760, x: -40, y: -30, dolly: 0, focusZ: 0, blurDiv: 90 },
  { f: 3064, x: 120, y: -30, dolly: 40, focusZ: 0, blurDiv: 90 },
  { f: 3064, x: 0, y: 0, dolly: 0, focusZ: 0, blurDiv: 90 },
  { f: 3362, x: 0, y: 10, dolly: 120, focusZ: 0, blurDiv: 60 },
  { f: 3362, x: 0, y: 0, dolly: 0, focusZ: 0, blurDiv: 90 },
  { f: 3476, x: 0, y: 180, dolly: 573, focusZ: 0, blurDiv: 30 },
  { f: 3596, x: 10, y: 14, dolly: 268, focusZ: 0, blurDiv: 38 },
];
const CamRef: { cam: CamState } = { cam: CAM_NEUTRAL };

// ---------------- CHIBI puppet metrics (DENAH.md) ----------------
type Tag = keyof typeof PARTS;
const HEAD_H = 175, TORSO_H = 155, UA_L = 64, FA_L = 68, TH_L = 56, SH_H = 72;
const LEG_TOT = TH_L + SH_H - 10; // 118
const HIP_STAND = -LEG_TOT, HIP_SIT = -140;

type Pose = {
  flip: 1 | -1; sit: number;
  thighL: number; shinL: number; thighR: number; shinR: number;
  upperL: number; foreL: number; upperR: number; foreR: number;
  head: string; headRot: number; headDx: number; headDy: number;
  squash: number; breath: number; hipBob: number;
};

const SC = (n: string) => staticFile(`sabun/${n}`);
type Geom = { asp: number; bx0: number; by0: number; bw: number; bh: number; piv: number };

/** Render a part file clipped to its measured opaque bbox, at display
 *  size (w,h) = bbox size, pivot x at the joint (left = -piv*w). */
const Trim: React.FC<{ file: string; w: number; h: number; g: Geom }> = ({ file, w, h, g }) => (
  <div style={{ position: "absolute", left: -g.piv * w, top: -3, width: w, height: h, overflow: "hidden" }}>
    <Img src={SC(file)} style={{ position: "absolute", left: (-g.bx0 / g.bw) * w, top: (-g.by0 / g.bh) * h, width: w / g.bw, height: h / g.bh }} />
  </div>
);

const Legs: React.FC<{ tag: Tag; pose: Pose }> = ({ tag, pose }) => {
  const P = PARTS[tag];
  const hipY = lerp(HIP_STAND, HIP_SIT, pose.sit) + pose.hipBob;
  const thScaleY = lerp(1, 0.45, pose.sit);
  const mkLeg = (side: 1 | -1, thigh: number, shin: number) => {
    const thighEff = lerp(thigh, side * 8, pose.sit);
    const shinEff = lerp(shin, side * 12, pose.sit);
    const thW = TH_L * P.th.asp, shW = SH_H * P.sh.asp;
    const mirrorShin = side < 0 && pose.sit > 0.5;
    return (
      <div style={{ position: "absolute", left: side * 24, top: hipY, width: 0, height: 0, transform: `rotate(${thighEff}deg)`, transformOrigin: "0 0" }}>
        <div style={{ position: "absolute", left: 0, top: 0, transform: `scaleY(${thScaleY})`, transformOrigin: "50% 0%" }}>
          <Trim file={`thigh-${tag}.png`} w={thW} h={TH_L} g={P.th} />
        </div>
        <div style={{ position: "absolute", left: 0, top: TH_L * thScaleY, width: 0, height: 0, transform: `rotate(${shinEff}deg)`, transformOrigin: "0 0" }}>
          <div style={{ position: "absolute", left: 0, top: 0, transform: mirrorShin ? "scaleX(-1)" : undefined, transformOrigin: `${P.sh.piv * 100}% 0%` }}>
            <Trim file={`shin-${tag}.png`} w={shW} h={SH_H} g={P.sh} />
          </div>
        </div>
      </div>
    );
  };
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: 0, height: 0, transform: `scaleX(${pose.flip}) scale(${1 + (1 - pose.squash) * 0.6}, ${pose.squash})`, transformOrigin: "0 0" }}>
      {mkLeg(-1, pose.thighL, pose.shinL)}
      {mkLeg(1, pose.thighR, pose.shinR)}
    </div>
  );
};

// Barang yang dipegang tangan kanan (tongkat aduk / strigil): digambar
// di ujung lengan kanan, mengikuti sudut lengan (pola staff Kopi).
const HELD_SIZE: Record<string, { w: number; h: number; dx: number; dy: number }> = {
  "tongkat-aduk.png": { w: 42, h: 120, dx: 6, dy: -118 },
  "strigil.png": { w: 70, h: 64, dx: 2, dy: -52 },
};

const Upper: React.FC<{ tag: Tag; headTag?: string; pose: Pose; held?: string; noArms?: boolean }> = ({ tag, headTag, pose, held, noArms }) => {
  const P = PARTS[tag];
  const ht = headTag ?? tag;
  const torsoW = TORSO_H * P.to.asp;
  const breathPx = 1.4 * Math.sin(pose.breath);
  const hipY = lerp(HIP_STAND, HIP_SIT, pose.sit) + pose.hipBob;
  const torsoTop = hipY + 28 - TORSO_H;
  const shoulderY = torsoTop + 26;
  const shoulderX = torsoW * 0.36;
  const uaW = UA_L * P.ua.asp, faW = FA_L * P.fa.asp;
  const headAsp = (HEAD_ASP[ht] as unknown as Record<string, number>)[pose.head] ?? 0.9;
  const headW = HEAD_H * headAsp;

  const mkArm = (side: 1 | -1, upper: number, fore: number) => (
    <div style={{ position: "absolute", left: side * shoulderX, top: shoulderY, width: 0, height: 0, transform: `rotate(${upper}deg)`, transformOrigin: "0 0" }}>
      <Trim file={`upperarm-${tag}.png`} w={uaW} h={UA_L} g={P.ua} />
      <div style={{ position: "absolute", left: 0, top: UA_L - 4, width: 0, height: 0, transform: `rotate(${fore}deg)`, transformOrigin: "0 0" }}>
        <Trim file={`forearm-${tag}.png`} w={faW} h={FA_L} g={P.fa} />
      </div>
    </div>
  );

  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: 0, height: 0, transform: `scaleX(${pose.flip}) scale(${1 + (1 - pose.squash) * 0.6}, ${pose.squash})`, transformOrigin: "0 0" }}>
      {!noArms && mkArm(-1, pose.upperL, pose.foreL)}
      <div style={{ position: "absolute", left: -torsoW / 2, top: torsoTop, width: torsoW, height: TORSO_H, transform: `scaleY(${1 + 0.012 * Math.sin(pose.breath)})`, transformOrigin: "50% 100%" }}>
        <Img src={SC(`torso-${tag}.png`)} style={{ position: "absolute", left: (-P.to.bx0 / P.to.bw) * torsoW, top: (-P.to.by0 / P.to.bh) * TORSO_H, width: torsoW / P.to.bw, height: TORSO_H / P.to.bh }} />
      </div>
      {!noArms && mkArm(1, pose.upperR, pose.foreR)}
      {held && (
        <Img src={SC(held)} style={{ position: "absolute", left: shoulderX + HELD_SIZE[held].dx, top: shoulderY + HELD_SIZE[held].dy, width: HELD_SIZE[held].w, height: HELD_SIZE[held].h, transform: `rotate(${-pose.upperR * 0.4 + 6}deg)`, transformOrigin: "50% 78%" }} />
      )}
      <div style={{ position: "absolute", left: pose.headDx, top: torsoTop + 2 + pose.headDy + breathPx, width: headW, height: HEAD_H, transform: `translate(${-0.5 * headW}px, ${-HEAD_H + 8}px) rotate(${pose.headRot}deg)`, transformOrigin: "50% 92%" }}>
        <Img src={SC(`head-${ht}-${pose.head}.png`)} style={{ width: headW, height: HEAD_H }} />
      </div>
    </div>
  );
};

const Shadow: React.FC<{ x: number; y: number; w: number; o: number }> = ({ x, y, w, o }) => (
  <div style={{ position: "absolute", left: x - w / 2, top: y - w * 0.055, width: w, height: w * 0.11, borderRadius: "50%", background: "radial-gradient(ellipse at center, rgba(40,26,10,0.55) 0%, rgba(40,26,10,0) 68%)", opacity: o }} />
);

type FigState = { pose: Pose; x: number; y: number; z: number };
const Figure: React.FC<{ tag: Tag; headTag?: string; st: FigState; parts?: "full" | "legs" | "upper"; held?: string; noArms?: boolean }> = ({ tag, headTag, st, parts = "full", held, noArms }) => {
  const k = kz(st.z);
  return (
    <Plane z={st.z} cam={CamRef.cam} soft>
      {parts !== "upper" && <Shadow x={st.x} y={st.y + 6} w={122 * k} o={lerp(0.24, 0.13, clamp01(st.z / 460))} />}
      <div style={{ position: "absolute", left: st.x, top: st.y, width: 0, height: 0, transform: `scale(${k})`, transformOrigin: "0 0" }}>
        {(parts === "full" || parts === "legs") && <Legs tag={tag} pose={st.pose} />}
        {(parts === "full" || parts === "upper") && <Upper tag={tag} headTag={headTag} pose={st.pose} held={held} noArms={noArms} />}
      </div>
    </Plane>
  );
};

// ---------------- shared bits ----------------
// Info chip (gaya detektor chip_overlap.py: fill navy gelap,
// border 2px aksen). Chip bertumpuk WAJIB berjarak >=96px (CHIP_STACK_GAP).
const Chip: React.FC<{ left: number; top: number; children: React.ReactNode; accent?: string; size?: number; opacity?: number; flow?: boolean }> = ({ left, top, children, accent = "#ffb703", size = 30, opacity = 1, flow = false }) => (
  <div style={{ position: flow ? "relative" : "absolute", left: flow ? undefined : left, top: flow ? undefined : top, display: flow ? "inline-block" : undefined, opacity, backgroundColor: "rgba(8,11,16,0.94)", border: `2px solid ${accent}`, borderRadius: 10, padding: "8px 18px", fontFamily: FONT, fontWeight: 700, fontSize: size, lineHeight: 1.15, color: "#fff", letterSpacing: 0.5, whiteSpace: "nowrap", boxShadow: "0 4px 14px rgba(0,0,0,0.35)" }}>
    {children}
  </div>
);
// Chip terpusat: wadah flex lebar-penuh + Chip flow (tajam, di bidang z=0).
const ChipCenter: React.FC<{ top: number; pop: number; accent?: string; size?: number; children: React.ReactNode }> = ({ top, pop, accent, size, children }) => (
  <Plane z={0} cam={CamRef.cam}>
    <div style={{ position: "absolute", left: 0, right: 0, top, display: "flex", justifyContent: "center", transform: `scale(${pop})` }}>
      <Chip left={0} top={0} accent={accent} size={size} flow>{children}</Chip>
    </div>
  </Plane>
);
// Steam wisp (div, bukan sprite) — naik + bergoyang + memudar.
const Steam: React.FC<{ x: number; y: number; f: number; s?: number; o?: number }> = ({ x, y, f, s = 1, o = 0.5 }) => {
  const ph = f / 24;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: 10 * s, height: 44 * s, borderRadius: "50%", background: "radial-gradient(ellipse at center, rgba(255,255,255,0.85) 0%, rgba(255,255,255,0) 70%)", opacity: o * (0.7 + 0.3 * Math.sin(ph)), transform: `translateX(${Math.sin(ph) * 4 * s}px) rotate(${Math.sin(ph) * 8}deg)` }} />
  );
};
// Gelembung sabun (div) — naik pelan + bergoyang, warna-warni tipis.
const Bubble: React.FC<{ x: number; y: number; f: number; s?: number; o?: number }> = ({ x, y, f, s = 1, o = 0.7 }) => {
  const cyc = ((f * 0.9 + x) % 90) / 90;
  return (
    <div style={{ position: "absolute", left: x + Math.sin(f / 30 + x) * 8, top: y - cyc * 90, width: 22 * s, height: 22 * s, borderRadius: "50%", border: "2px solid rgba(255,255,255,0.9)", background: "radial-gradient(circle at 35% 35%, rgba(180,220,255,0.7) 0%, rgba(255,255,255,0.15) 60%)", opacity: o * (1 - cyc) }} />
  );
};
const DESAT = "saturate(0.55) brightness(0.92)";
// Full-bleed far/wall plate (1152x2048 -> 920x1635, bleed 100/177).
const Plate: React.FC<{ file: string; z: number; desat?: boolean; haze?: boolean }> = ({ file, z, desat, haze }) => (
  <Plane z={z} cam={CamRef.cam} haze={haze} extraFilter={desat ? DESAT : undefined}>
    <Img src={SC(file)} style={{ position: "absolute", left: -100, top: -177, width: 920, height: 1635 }} />
  </Plane>
);
// Floor plate: bottom bleed di y=1300, lebar 1060 (TIDAK di-stretch
// horizontal; tinggi display ~430 seperti Kopi — lantai diregang
// vertikal agar menutup bawah frame seperti pola Kopi).
const FloorImg: React.FC<{ file: string; w?: number; h: number; desat?: boolean; top?: number }> = ({ file, w = 1060, h, desat, top }) => (
  <Plane z={60} cam={CamRef.cam} extraFilter={desat ? DESAT : undefined}>
    <Img src={SC(file)} style={{ position: "absolute", left: (720 - w) / 2, top: top ?? 1300 - h, width: w, height: h }} />
  </Plane>
);

const walkAngles = (phase: number) => {
  const s = Math.sin(phase);
  return {
    thighL: s * 26, thighR: -s * 26,
    shinL: 4 + Math.max(0, Math.sin(phase - 2.1)) * 34,
    shinR: 4 + Math.max(0, Math.sin(phase + Math.PI - 2.1)) * 34,
    bob: -Math.abs(Math.sin(phase)) * 4,
  };
};
const restLegs = { thighL: 0, shinL: 2, thighR: 0, shinR: 2, bob: 0 };
const blinkAt = (f: number, seed: number) => ((f * 7 + seed * 13) % 113) < 3;
const basePose = (over: Partial<Pose>): Pose => ({
  flip: 1, sit: 0, thighL: 0, shinL: 2, thighR: 0, shinR: 2,
  upperL: 10, foreL: 24, upperR: -10, foreR: -24,
  head: "neutral", headRot: 0, headDx: 0, headDy: 0,
  squash: 1, breath: 0, hipBob: 0, ...over,
});

// ---------------- set pieces: kamar mandi modern (S1/S2/S13/S14) ----------------
const KamarMandiSet: React.FC<{ desat?: boolean }> = ({ desat }) => (
  <>
    <Plate file="jendela-langit-pagi.jpg" z={800} haze desat={desat} />
    <Plate file="dinding-kamar-mandi.png" z={460} desat={desat} />
    <FloorImg file="lantai-kamar-mandi.png" h={430} desat={desat} />
  </>
);
// Wastafel + sabun di atasnya (z=0, digambar sebelum figur agar figur
// berdiri DI DEPAN wastafel; sabun digambar sesudah figur agar terlihat
// di atas permukaan wastafel).
const Wastafel: React.FC<{ desat?: boolean; soap?: "batang" | "cair" | "both" | "none" }> = ({ desat, soap = "batang" }) => (
  <Plane z={0} cam={CamRef.cam} extraFilter={desat ? DESAT : undefined}>
    <Img src={SC("wastafel.png")} style={{ position: "absolute", left: 150, top: 830, width: 250, height: 325 }} />
    {(soap === "batang" || soap === "both") && (
      <Img src={SC("sabun-batang.png")} style={{ position: "absolute", left: 205, top: 920, width: 100, height: 73 }} />
    )}
    {(soap === "cair" || soap === "both") && (
      <Img src={SC("sabun-cair.png")} style={{ position: "absolute", left: 355, top: 838, width: 62, height: 122 }} />
    )}
  </Plane>
);
const HandukGantung: React.FC<{ desat?: boolean }> = ({ desat }) => (
  <Plane z={0} cam={CamRef.cam} extraFilter={desat ? DESAT : undefined}>
    <Img src={SC("handuk.png")} style={{ position: "absolute", left: 580, top: 690, width: 120, height: 160 }} />
  </Plane>
);
const FgTanaman: React.FC<{ f: number; opacity?: number }> = ({ f, opacity = 1 }) => (
  <Plane z={-280} cam={CamRef.cam}>
    <div style={{ position: "absolute", left: 500, top: -30, width: 200, height: 358, opacity, transform: `rotate(${Math.sin(f / 90) * 2}deg)`, transformOrigin: "50% 0%" }}>
      <Img src={SC("fg-tanaman.png")} style={{ width: 200, height: 358 }} />
    </div>
  </Plane>
);

// ---------------- S1 — hook: kamar mandi pagi, batang sabun ----------------
const Shot1: React.FC<{ f: number }> = ({ f }) => {
  const breath = (f / 47) * Math.PI * 2;
  const wipe = Math.sin(f / 12);
  const anak: FigState = {
    pose: basePose({
      head: blinkAt(f, 3) ? "blink" : "thinking", breath,
      upperL: 14 + wipe * 4, foreL: 52 + wipe * 8,
      upperR: -14 - wipe * 4, foreR: -52 - wipe * 8,
      hipBob: Math.sin(f / 20) * 1.5,
    }), x: 480, y: floorY(60), z: 60,
  };
  // Ibu di latar, menyeka cermin kiri (x~200, z=150 — di depan cermin
  // dinding yang berada di x 0–314 layar).
  const ibu: FigState = {
    pose: basePose({
      flip: -1, head: blinkAt(f, 5) ? "blink" : "smile", breath: breath + 1.1,
      upperL: 12, foreL: 30,
      upperR: -30 - wipe * 10, foreR: -40 - wipe * 8,
      hipBob: Math.sin(f / 22) * 1.2,
    }), x: 200, y: floorY(150), z: 150,
  };
  const titlePop = 0.9 + 0.1 * easeOut(seg(f, 0, 10)) + 0.05 * Math.sin(Math.PI * seg(f, 0, 10));
  return (
    <AbsoluteFill style={{ backgroundColor: "#f8f9fa", overflow: "hidden" }}>
      <KamarMandiSet />
      <Figure tag="ibu" st={ibu} />
      <Wastafel soap="batang" />
      <Figure tag="anak" st={anak} />
      <HandukGantung />
      {/* busa tipis di atas sabun — mengembang lalu menghilang */}
      <Plane z={0} cam={CamRef.cam}>
        <Bubble x={240} y={905} f={f} s={0.9} o={0.8 * (1 - seg(f, 45, 97))} />
        <Bubble x={270} y={895} f={f + 20} s={0.7} o={0.7 * (1 - seg(f, 45, 97))} />
        <Bubble x={220} y={900} f={f + 40} s={0.6} o={0.6 * (1 - seg(f, 45, 97))} />
      </Plane>
      <FgTanaman f={f} />
      {/* hook title — screen space, frame 0 = thumbnail */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 118, textAlign: "center", transform: `scale(${titlePop})`, transformOrigin: "50% 50%" }}>
        <div style={{ display: "inline-block", backgroundColor: "rgba(248,249,250,0.94)", borderRadius: 18, padding: "14px 26px", boxShadow: "0 6px 18px rgba(60,35,10,0.30)" }}>
          <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 56, lineHeight: 1.08, color: "#3a2410", letterSpacing: 0.5 }}>
            BAYANGKAN<br />DUNIA TANPA SABUN?
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ---------------- S2 — dunia tanpa sabun: wastafel kosong, tangan berminyak ----------------
const Shot2: React.FC<{ f: number }> = ({ f }) => {
  const breath = (f / 47) * Math.PI * 2;
  // close-up tangan di bawah keran mulai f157 (interrupt tengah baris)
  const closeUp = f >= 157;
  const rub = Math.sin(f / 5);
  // PERBAIKAN QA2 (2026-12-06): saat close-up, sudut lengan JANGAN membeku
  // jadi konstanta — versi lama membuat boneka diam total f170-249 (Life
  // Gate f200 = 0,80). Tangan menggosok KUAT di bawah keran (sia-sia, sesuai
  // naskah) + kepala bergoyang + napas seluruh tubuh + geser berat badan,
  // supaya pasangan 0,4 dtk menunjukkan gerak diferensial yang jelas.
  // Naskah/timing/audio tidak berubah. (Ukur ulang stillgate: edit pertama
  // ±5°/±10° hanya naik ke 1,01-1,26 — terlalu kecil karena gerbang diukur
  // satu frame penuh dengan kamera statis; amplitudo dinaikkan di sini.)
  const rubC = Math.sin(f / 5 + 1.2);
  const anak: FigState = {
    pose: basePose({
      head: blinkAt(f, 7) ? "blink" : "sad", breath,
      squash: 1 + 0.018 * Math.sin(breath),
      // kedua tangan terangkat ke keran, menggosok sia-sia
      upperL: closeUp ? 14 + rubC * 8 : 30 + rub * 6, foreL: closeUp ? 60 + rubC * 14 : 70 + rub * 10,
      upperR: closeUp ? -14 - rubC * 8 : -30 - rub * 6, foreR: closeUp ? -60 - rubC * 14 : -70 - rub * 10,
      headDy: closeUp ? 6 + Math.sin(f / 34) * 2.5 : 2, headRot: closeUp ? 4 + Math.sin(f / 28) * 3 : 0,
      headDx: closeUp ? Math.sin(f / 24) * 5 : 0,
      hipBob: Math.sin(f / 20) * 2.5,
    }), x: 360 + (closeUp ? Math.sin(f / 40) * 6 : 0), y: floorY(60), z: 60,
  };
  const ibu: FigState = {
    pose: basePose({
      flip: -1, head: "thinking", breath: breath + 1.4,
      upperL: 10, foreL: 24, upperR: -10, foreR: -24,
      headRot: 6 * Math.sin(f / 30), headDy: 2,
    }), x: 200, y: floorY(150), z: 150,
  };
  // tetesan keran (air saja — tidak membersihkan)
  const dripY = ((f * 2.2) % 90);
  return (
    <AbsoluteFill style={{ backgroundColor: "#e8ddcb", overflow: "hidden" }}>
      <KamarMandiSet desat />
      <Figure tag="ibu" st={ibu} />
      <Wastafel desat soap="none" />
      <Figure tag="anak" st={anak} />
      <HandukGantung desat />
      <Plane z={0} cam={CamRef.cam} extraFilter={DESAT}>
        {/* noda minyak di telapak tangan Anak — TIDAK hilang meski dibilas */}
        <div style={{ position: "absolute", left: 330, top: 880, width: 34, height: 22, borderRadius: "50%", background: "rgba(120,72,20,0.75)", transform: `rotate(${rub * 8}deg)` }} />
        <div style={{ position: "absolute", left: 372, top: 896, width: 26, height: 18, borderRadius: "50%", background: "rgba(120,72,20,0.65)", transform: `rotate(${-rub * 8}deg)` }} />
        {/* tetesan air keran */}
        <div style={{ position: "absolute", left: 348, top: 830 + dripY, width: 6, height: 12, borderRadius: "50%", background: "rgba(126,200,227,0.9)" }} />
        <div style={{ position: "absolute", left: 360, top: 830 + ((dripY + 45) % 90), width: 5, height: 10, borderRadius: "50%", background: "rgba(126,200,227,0.8)" }} />
      </Plane>
      <FgTanaman f={f} />
    </AbsoluteFill>
  );
};

// ---------------- set pieces: Babilonia (S3/S4) ----------------
const BabiloniaSet: React.FC = () => (
  <>
    <Plate file="langit-babilonia.jpg" z={800} haze />
    <Plate file="dinding-babilonia.png" z={460} />
    <FloorImg file="lantai-babilonia.png" h={430} />
    <Plane z={260} cam={CamRef.cam}>
      <Img src={SC("karung-gandum.png")} style={{ position: "absolute", left: 60, top: 900, width: 300, height: 239 }} />
    </Plane>
  </>
);
const FgPalem: React.FC<{ f: number; opacity?: number }> = ({ f, opacity = 1 }) => (
  <Plane z={-280} cam={CamRef.cam}>
    <div style={{ position: "absolute", left: 480, top: -20, width: 220, height: 196, opacity, transform: `rotate(${Math.sin(f / 85) * 1.5}deg)`, transformOrigin: "50% 0%" }}>
      <Img src={SC("fg-dahan-palem.png")} style={{ width: 220, height: 196 }} />
    </div>
  </Plane>
);

// ---------------- S3 — Babilonia: kuali pertama ----------------
const Shot3: React.FC<{ f: number }> = ({ f }) => {
  const breath = (f / 47) * Math.PI * 2;
  const walkT = easeInOut(seg(f, 249, 344));
  const bx = lerp(80, 380, walkT);
  const phase = ((bx - 80) / 34) * Math.PI;
  const walking = f < 344;
  const w = walking ? walkAngles(phase) : restLegs;
  const stir = easeInOut(seg(f, 344, 430));
  const stirOsc = Math.sin(f / 6) * 10 * stir;
  const lift = easeInOut(seg(f, 430, 470));
  const babilonia: FigState = {
    pose: basePose({
      head: blinkAt(f, 9) ? "blink" : f >= 430 ? "surprise" : f >= 344 ? "thinking" : "thinking", breath,
      thighL: w.thighL, shinL: w.shinL, thighR: w.thighR, shinR: w.shinR,
      hipBob: w.bob, upperL: 12 + Math.sin(phase) * 8, foreL: 26,
      upperR: lerp(-10, -72, stir) + stirOsc, foreR: lerp(-24, -10, stir),
      headRot: walking ? 6 * pulse(f, 280, 310) - 5 * pulse(f, 360, 390) : f >= 430 ? -4 : 0,
      headDx: walking ? 3 * pulse(f, 280, 310) : 0,
      squash: f >= 470 ? 1 + 0.03 * Math.sin(Math.PI * seg(f, 470, 495)) : 1,
    }), x: bx, y: 1184, z: 0,
  };
  // dua pedagang figuran di latar
  const ped1: FigState = {
    pose: basePose({
      head: blinkAt(f, 11) ? "blink" : "smile", breath: breath + 1.5,
      upperL: 10, foreL: 24, upperR: -10, foreR: -24,
      hipBob: Math.sin(f / 24) * 1.2,
    }), x: 600, y: floorY(200), z: 200,
  };
  const ped2: FigState = {
    pose: basePose({
      flip: -1, head: blinkAt(f, 13) ? "blink" : "neutral", breath: breath + 2.6,
      upperL: 10, foreL: 24, upperR: -10, foreR: -24,
      hipBob: Math.sin(f / 26) * 1.2,
    }), x: 120, y: floorY(250), z: 250,
  };
  const flame = 0.75 + 0.25 * Math.sin(f / 5) * Math.sin(f / 11);
  const birdX = (off: number) => lerp(-120, 840, seg(f, 280 + off, 500 + off));
  return (
    <AbsoluteFill style={{ backgroundColor: "#4aa8e0", overflow: "hidden" }}>
      <BabiloniaSet />
      <Plane z={800} cam={CamRef.cam}>
        {[0, 1].map((i) => (
          <svg key={i} viewBox="0 0 60 24" style={{ position: "absolute", left: birdX(i * 90) - 30, top: 210 + i * 70, width: 44, height: 18, opacity: 0.85 }}>
            <path d="M4 16 Q15 4 30 14 Q45 4 56 16" stroke="#2b2b2b" strokeWidth={3.5} fill="none" strokeLinecap="round" />
          </svg>
        ))}
        <div style={{ position: "absolute", left: 120 + Math.sin(f / 160) * 14, top: 150, width: 150, height: 44, borderRadius: "50%", background: "rgba(255,255,255,0.92)" }} />
        <div style={{ position: "absolute", left: 480 + Math.sin(f / 180 + 2) * 12, top: 260, width: 110, height: 34, borderRadius: "50%", background: "rgba(255,255,255,0.85)" }} />
      </Plane>
      <Figure tag="pedagang" headTag="pedagang" st={ped1} />
      <Figure tag="pedagang" headTag="pembeli" st={ped2} />
      <Figure tag="babilonia" st={babilonia} parts="legs" held="tongkat-aduk.png" />
      <Plane z={0} cam={CamRef.cam}>
        {/* kuali besar di atas api — di depan kaki Babilonia */}
        <Img src={SC("kuali-besar.png")} style={{ position: "absolute", left: 300, top: 900, width: 300, height: 266 }} />
        <div style={{ position: "absolute", left: 380, top: 1120, width: 140, height: 50, borderRadius: "50%", background: "radial-gradient(ellipse at center, rgba(255,159,28,0.75) 0%, rgba(255,159,28,0) 70%)", opacity: flame }} />
        <Img src={SC("karung-lemak.png")} style={{ position: "absolute", left: 180, top: 980, width: 110, height: 136 }} />
        {/* gelembung dari kuali — SFX gelembung L3 */}
        {stir > 0.2 && (
          <>
            <Bubble x={400} y={920} f={f} s={1} o={0.8 * stir} />
            <Bubble x={450} y={910} f={f + 30} s={0.8} o={0.7 * stir} />
            <Bubble x={360} y={915} f={f + 60} s={0.7} o={0.6 * stir} />
          </>
        )}
        <Steam x={420} y={860} f={f} o={0.5 * stir} />
        <Steam x={445} y={855} f={f + 11} s={0.8} o={0.4 * stir} />
      </Plane>
      <Figure tag="babilonia" st={babilonia} parts="upper" held="tongkat-aduk.png" />
      <FgPalem f={f} />
    </AbsoluteFill>
  );
};

// ---------------- S4 — Penenun mencuci wol (ECU -> close-up wajah) ----------------
const Shot4: React.FC<{ f: number }> = ({ f }) => {
  const breath = (f / 47) * Math.PI * 2;
  const scrub = Math.sin(f / 4);
  const closeUp = f >= 594;
  // kain terangkat + berubah kusam -> putih (overlay abu memudar f594-670)
  const cleanT = easeInOut(seg(f, 594, 670));
  const nod = closeUp ? Math.abs(Math.sin(f / 8)) * 3 : 0;
  const penenun: FigState = {
    pose: basePose({
      head: blinkAt(f, 15) ? "blink" : closeUp ? "happy" : f >= 670 ? "smile" : "smile", breath,
      upperL: closeUp ? 10 : 34 + scrub * 6, foreL: closeUp ? 24 : 48 + scrub * 10,
      upperR: closeUp ? -10 : -58 - scrub * 8, foreR: closeUp ? -24 : -18 + scrub * 8,
      headDy: nod + (closeUp ? 2 : 0), headRot: closeUp ? 2 * Math.sin(f / 40) : 0,
      hipBob: closeUp ? 0 : Math.sin(f / 20) * 1.2,
    }), x: 360, y: 1184, z: 0,
  };
  const babilonia: FigState = {
    pose: basePose({
      head: blinkAt(f, 17) ? "blink" : "smile", breath: breath + 1.2,
      upperL: 12, foreL: 26,
      upperR: -40 + Math.sin(f / 8) * 8, foreR: -12,
      hipBob: Math.sin(f / 24) * 1,
    }), x: 560, y: floorY(150), z: 150,
  };
  // fg okluder hilang sebelum dolly melewati 420 (f580-594), kembali f750-773
  const fgO = 1 - seg(f, 580, 594) + seg(f, 750, 773);
  // bak memudar saat close-up wajah (f660-700) agar wajah bersih di frame
  const bakO = 1 - seg(f, 660, 700);
  return (
    <AbsoluteFill style={{ backgroundColor: "#4aa8e0", overflow: "hidden" }}>
      <BabiloniaSet />
      <Figure tag="babilonia" st={babilonia} />
      <Figure tag="penenun" st={penenun} parts="legs" />
      <Plane z={0} cam={CamRef.cam}>
        <div style={{ opacity: bakO }}>
          <Img src={SC("bak-wol.png")} style={{ position: "absolute", left: 280, top: 980, width: 260, height: 208 }} />
          <Img src={SC("kain-wol.png")} style={{ position: "absolute", left: 320, top: 940, width: 180, height: 121 }} />
          {/* kain kusam (overlay abu) memudar saat diangkat */}
          <div style={{ position: "absolute", left: 320, top: 940 - cleanT * 60, width: 180, height: 121, borderRadius: 12, background: "rgba(120,110,90,0.55)", opacity: 1 - cleanT }} />
          {f < 660 && (
            <>
              <Bubble x={360} y={1000} f={f} s={0.9} o={0.8} />
              <Bubble x={420} y={1010} f={f + 25} s={0.7} o={0.7} />
            </>
          )}
        </div>
      </Plane>
      <Figure tag="penenun" st={penenun} parts="upper" />
      <FgPalem f={f} opacity={fgO} />
    </AbsoluteFill>
  );
};

// ---------------- set pieces: Mesir (S5) ----------------
const MesirSet: React.FC = () => (
  <>
    <Plate file="langit-mesir.jpg" z={800} haze />
    <Plate file="dinding-mesir.png" z={460} />
    <FloorImg file="lantai-mesir.png" h={460} />
    <Plane z={260} cam={CamRef.cam}>
      <Img src={SC("rak-papirus.png")} style={{ position: "absolute", left: 60, top: 700, width: 220, height: 146 }} />
    </Plane>
  </>
);
const FgKolomMesir: React.FC<{ f: number }> = ({ f }) => (
  <Plane z={-280} cam={CamRef.cam}>
    <div style={{ position: "absolute", left: -20, top: -10, width: 140, height: 341, opacity: 0.95, transform: `rotate(${Math.sin(f / 100) * 1.2}deg)`, transformOrigin: "50% 0%" }}>
      <Img src={SC("fg-kolom-mesir.png")} style={{ width: 140, height: 341 }} />
    </div>
  </Plane>
);

// ---------------- S5 — Mesir: papirus Ebers ----------------
const Shot5: React.FC<{ f: number }> = ({ f }) => {
  const breath = (f / 47) * Math.PI * 2;
  const stir = Math.sin(f / 7);
  const point = easeInOut(seg(f, 929, 985));
  const tabib: FigState = {
    pose: basePose({
      head: blinkAt(f, 19) ? "blink" : f >= 929 ? "smile" : "thinking", breath,
      upperL: 12, foreL: 26 + stir * 6,
      upperR: lerp(-10, -68, point), foreR: lerp(-24, -14, point),
      headDy: 3 * point, headRot: 2 * Math.sin(f / 45),
    }), x: 300, y: 1184, z: 0,
  };
  const pelayan: FigState = {
    pose: basePose({
      flip: -1, head: blinkAt(f, 21) ? "blink" : "neutral", breath: breath + 1.8,
      upperL: 10, foreL: 24, upperR: -10, foreR: -24,
      hipBob: Math.sin(f / 24) * 1.2,
    }), x: 580, y: floorY(200), z: 200,
  };
  const chipPop = easeOut(seg(f, 929, 949));
  return (
    <AbsoluteFill style={{ backgroundColor: "#e8dcc3", overflow: "hidden" }}>
      <MesirSet />
      <Figure tag="pelayan" st={pelayan} />
      <Figure tag="tabib" st={tabib} parts="legs" />
      <Plane z={0} cam={CamRef.cam}>
        <Img src={SC("meja-batu.png")} style={{ position: "absolute", left: 200, top: 950, width: 340, height: 198 }} />
        <Img src={SC("papirus-gulung.png")} style={{ position: "absolute", left: 230, top: 900, width: 280, height: 183 }} />
        <Img src={SC("mangkuk-salep.png")} style={{ position: "absolute", left: 480, top: 930, width: 110, height: 78 }} />
        <Img src={SC("botol-trona.png")} style={{ position: "absolute", left: 580, top: 900, width: 70, height: 146 }} />
        {/* debu beterbangan di berkas cahaya */}
        {[0, 1, 2, 3].map((i) => (
          <div key={i} style={{ position: "absolute", left: 220 + ((i * 97 + f * 0.25) % 300), top: 700 + ((i * 131 + f * 0.12) % 300), width: 5, height: 5, borderRadius: "50%", background: "rgba(255,250,230,0.8)", opacity: 0.35 + 0.3 * Math.sin(f / 20 + i) }} />
        ))}
      </Plane>
      <Figure tag="tabib" st={tabib} parts="upper" />
      <FgKolomMesir f={f} />
      <ChipCenter top={150} pop={chipPop} accent="#ffb703">PAPIRUS EBERS · 1550 SM</ChipCenter>
    </AbsoluteFill>
  );
};

// ---------------- set pieces: pemandian Romawi (S6) ----------------
const RomawiSet: React.FC = () => (
  <>
    <Plate file="langit-romawi.jpg" z={800} haze />
    <Plate file="dinding-romawi.png" z={460} />
    <FloorImg file="lantai-romawi.png" h={430} />
    <Plane z={260} cam={CamRef.cam}>
      <Img src={SC("kolom-tengah.png")} style={{ position: "absolute", left: 80, top: 600, width: 140, height: 327 }} />
    </Plane>
  </>
);
const FgZaitun: React.FC<{ f: number }> = ({ f }) => (
  <Plane z={-280} cam={CamRef.cam}>
    <div style={{ position: "absolute", left: 480, top: -20, width: 220, height: 107, opacity: 0.95, transform: `rotate(${Math.sin(f / 95) * 1.4}deg)`, transformOrigin: "50% 0%" }}>
      <Img src={SC("fg-daun-zaitun.png")} style={{ width: 220, height: 107 }} />
    </div>
  </Plane>
);

// ---------------- S6 — Romawi: minyak + strigil ----------------
const Shot6: React.FC<{ f: number }> = ({ f }) => {
  const breath = (f / 47) * Math.PI * 2;
  const pour = easeInOut(seg(f, 985, 1112));
  const scrape = f >= 1112 && f < 1221;
  const scrapeOsc = scrape ? Math.sin(f / 4) * 12 : 0;
  const romawi: FigState = {
    pose: basePose({
      head: blinkAt(f, 23) ? "blink" : f >= 1221 ? "thinking" : "smile", breath,
      upperL: lerp(12, 42, pour), foreL: lerp(26, 10, pour),
      upperR: scrape ? -62 + scrapeOsc : lerp(-10, -58, pour),
      foreR: scrape ? -14 : lerp(-24, -16, pour),
      headRot: f >= 1221 ? 6 : 2 * Math.sin(f / 45),
      headDy: f >= 1221 ? 4 : 0,
    }), x: 360, y: 1184, z: 0,
  };
  const pelayan: FigState = {
    pose: basePose({
      flip: -1, head: blinkAt(f, 25) ? "blink" : "neutral", breath: breath + 1.6,
      upperL: 10, foreL: 24, upperR: -10, foreR: -24,
      hipBob: Math.sin(f / 24) * 1.2,
    }), x: 580, y: floorY(200), z: 200,
  };
  const chipPop = easeOut(seg(f, 1221, 1241));
  return (
    <AbsoluteFill style={{ backgroundColor: "#f8f9fa", overflow: "hidden" }}>
      <RomawiSet />
      <Figure tag="pelayan" st={pelayan} />
      <Figure tag="romawi" st={romawi} parts="legs" />
      <Plane z={0} cam={CamRef.cam}>
        <Img src={SC("bangku-marmer.png")} style={{ position: "absolute", left: 200, top: 1000, width: 380, height: 241 }} />
        <Img src={SC("botol-minyak.png")} style={{ position: "absolute", left: 520, top: 940, width: 80, height: 170, transform: `rotate(${-24 * pour}deg)`, transformOrigin: "80% 80%" }} />
        <Img src={SC("handuk-romawi.png")} style={{ position: "absolute", left: 560, top: 1020, width: 120, height: 76 }} />
        {/* kilau minyak di lengan saat dituang */}
        {pour > 0.3 && pour < 1 && (
          <div style={{ position: "absolute", left: 400, top: 860, width: 60, height: 8, borderRadius: 4, background: "linear-gradient(90deg, rgba(255,215,0,0.9), rgba(255,215,0,0.2))", transform: "rotate(-24deg)", opacity: pour }} />
        )}
        {/* uap air dari kolam */}
        <Steam x={150} y={980} f={f} o={0.4} />
        <Steam x={600} y={990} f={f + 14} s={0.8} o={0.35} />
      </Plane>
      <Figure tag="romawi" st={romawi} parts="upper" held="strigil.png" />
      <FgZaitun f={f} />
      <ChipCenter top={150} pop={chipPop} accent="#ffb703">PENEMUAN ORANG GALIA</ChipCenter>
    </AbsoluteFill>
  );
};

// ---------------- set pieces: pasar Arab (S7) ----------------
const ArabSet: React.FC = () => (
  <>
    <Plate file="langit-arab.jpg" z={800} haze />
    <Plate file="dinding-arab.png" z={460} />
    <FloorImg file="lantai-arab.png" h={440} />
    <Plane z={260} cam={CamRef.cam}>
      <Img src={SC("rak-rempah.png")} style={{ position: "absolute", left: 60, top: 680, width: 220, height: 175 }} />
    </Plane>
  </>
);
const FgLentera: React.FC<{ f: number }> = ({ f }) => (
  <Plane z={-280} cam={CamRef.cam}>
    <div style={{ position: "absolute", left: -10, top: -10, width: 130, height: 291, opacity: 0.95, transform: `rotate(${Math.sin(f / 95) * 1.4}deg)`, transformOrigin: "50% 0%" }}>
      <Img src={SC("fg-lentera-arab.png")} style={{ width: 130, height: 291 }} />
    </div>
  </Plane>
);

// ---------------- S7 — Arab: sabun wangi pertama ----------------
const Shot7: React.FC<{ f: number }> = ({ f }) => {
  const breath = (f / 47) * Math.PI * 2;
  const sniff = easeInOut(seg(f, 1408, 1479));
  const arab: FigState = {
    pose: basePose({
      head: blinkAt(f, 27) ? "blink" : f >= 1408 ? "happy" : "smile", breath,
      upperL: 14, foreL: 30,
      upperR: lerp(-10, -95, sniff), foreR: lerp(-24, -12, sniff),
      headDy: 2 * sniff, headRot: 2 * Math.sin(f / 45),
      squash: f >= 1479 ? 1 + 0.02 * Math.abs(Math.sin(f / 6)) : 1,
    }), x: 360, y: 1184, z: 0,
  };
  const pembeli: FigState = {
    pose: basePose({
      flip: -1, head: blinkAt(f, 29) ? "blink" : "thinking", breath: breath + 1.7,
      upperL: 10, foreL: 24, upperR: -10, foreR: -24,
      headDy: f >= 1479 ? 3 * Math.abs(Math.sin(f / 8)) : 0,
      hipBob: Math.sin(f / 24) * 1.2,
    }), x: 560, y: floorY(150), z: 150,
  };
  const chipPop = easeOut(seg(f, 1303, 1323));
  return (
    <AbsoluteFill style={{ backgroundColor: "#f5e6c8", overflow: "hidden" }}>
      <ArabSet />
      <Figure tag="pedagang" headTag="pembeli" st={pembeli} />
      <Figure tag="arab" st={arab} parts="legs" />
      <Plane z={0} cam={CamRef.cam}>
        <Img src={SC("meja-pasar.png")} style={{ position: "absolute", left: 190, top: 960, width: 360, height: 229 }} />
        <Img src={SC("sabun-wangi.png")} style={{ position: "absolute", left: 280, top: 880, width: 150, height: 174 }} />
        <Img src={SC("botol-wangi.png")} style={{ position: "absolute", left: 460, top: 900, width: 80, height: 152 }} />
        <Img src={SC("timbangan.png")} style={{ position: "absolute", left: 540, top: 900, width: 180, height: 146 }} />
        {/* uap wangi naik dari sabun saat dicium */}
        {sniff > 0.3 && (
          <>
            <Steam x={340} y={840} f={f} o={0.6 * sniff} />
            <Steam x={360} y={830} f={f + 10} s={0.8} o={0.5 * sniff} />
          </>
        )}
      </Plane>
      <Figure tag="arab" st={arab} parts="upper" />
      <FgLentera f={f} />
      <ChipCenter top={130} pop={chipPop} accent="#2a9d8f">SABUN WANGI PERTAMA</ChipCenter>
    </AbsoluteFill>
  );
};

// ---------------- set pieces: lab abad 19 (S8/S9) ----------------
const LabSet: React.FC = () => (
  <>
    <Plate file="langit-lab.jpg" z={800} haze />
    <Plate file="dinding-lab.png" z={460} />
    <FloorImg file="lantai-lab.png" h={420} />
    <Plane z={260} cam={CamRef.cam}>
      <Img src={SC("rak-botol.png")} style={{ position: "absolute", left: 60, top: 660, width: 260, height: 135 }} />
    </Plane>
  </>
);
const FgLampuLab: React.FC<{ f: number }> = ({ f }) => (
  <Plane z={-280} cam={CamRef.cam}>
    <div style={{ position: "absolute", left: 480, top: -20, width: 180, height: 290, opacity: 0.95, transform: `rotate(${Math.sin(f / 92) * 1.2}deg)`, transformOrigin: "50% 0%" }}>
      <Img src={SC("fg-lampu-lab.png")} style={{ width: 180, height: 290 }} />
    </div>
  </Plane>
);

// ---------------- S8 — Leblanc 1791: alkali murah (beat infografis #1) ----------------
const Shot8: React.FC<{ f: number }> = ({ f }) => {
  const breath = (f / 47) * Math.PI * 2;
  const pour = easeInOut(seg(f, 1557, 1663));
  const lift = easeInOut(seg(f, 1663, 1775));
  const leblanc: FigState = {
    pose: basePose({
      head: blinkAt(f, 31) ? "blink" : f >= 1775 ? "determined" : f >= 1663 ? "smile" : "thinking", breath,
      upperL: lerp(12, 46, pour), foreL: lerp(26, 8, pour),
      upperR: lerp(-10, -72, lift), foreR: lerp(-24, -12, lift),
      headDy: 3 * lift,
    }), x: 360, y: 1184, z: 0,
  };
  const pekerja: FigState = {
    pose: basePose({
      flip: -1, head: blinkAt(f, 33) ? "blink" : "thinking", breath: breath + 1.9,
      upperL: 12, foreL: 26,
      upperR: -30 + Math.sin(f / 8) * 8, foreR: -16,
      hipBob: Math.sin(f / 24) * 1.2,
    }), x: 580, y: floorY(200), z: 200,
  };
  const chipPop = easeOut(seg(f, 1663, 1683));
  // tumpukan sabun pop-in stagger (3 sprite, posisi berjajar di meja)
  const soapPops = [0, 1, 2].map((i) => easeOut(seg(f, 1775 + i * 12, 1775 + i * 12 + 10)));
  return (
    <AbsoluteFill style={{ backgroundColor: "#f5e6c8", overflow: "hidden" }}>
      <LabSet />
      <Figure tag="pekerja" st={pekerja} />
      <Figure tag="leblanc" st={leblanc} parts="legs" />
      <Plane z={0} cam={CamRef.cam}>
        <Img src={SC("meja-lab.png")} style={{ position: "absolute", left: 180, top: 950, width: 380, height: 314 }} />
        <Img src={SC("labu-kimia.png")} style={{ position: "absolute", left: 300, top: 850 - lift * 40, width: 130, height: 219, transform: `rotate(${-8 * lift}deg)`, transformOrigin: "50% 80%" }} />
        {/* cairan labu berubah warna saat garam dituang */}
        <div style={{ position: "absolute", left: 318, top: 980 - lift * 40, width: 94, height: 60, borderRadius: "0 0 40px 40px", background: pour > 0.5 ? "#2e933c" : "#4aa8e0", opacity: 0.75 }} />
        <Img src={SC("botol-alkali.png")} style={{ position: "absolute", left: 460, top: 880, width: 90, height: 160, transform: `rotate(${-20 * pour}deg)`, transformOrigin: "80% 80%" }} />
        <Steam x={350} y={830 - lift * 40} f={f} o={0.45} />
        {/* tumpukan sabun murah — beat infografis #1 */}
        {soapPops.map((p, i) => (
          <Img key={i} src={SC("tumpukan-sabun.png")} style={{ position: "absolute", left: 480 + i * 12, top: 900 - i * 6, width: 90, height: 85, transform: `scale(${Math.max(0.01, p)})`, transformOrigin: "50% 100%", opacity: p }} />
        ))}
      </Plane>
      <Figure tag="leblanc" st={leblanc} parts="upper" />
      <FgLampuLab f={f} />
      <ChipCenter top={130} pop={chipPop} accent="#4361ee">ALKALI MURAH DARI GARAM</ChipCenter>
    </AbsoluteFill>
  );
};

// ---------------- S9 — Chevreul 1823: saponifikasi (top-down) ----------------
const Shot9: React.FC<{ f: number }> = ({ f }) => {
  const breath = (f / 47) * Math.PI * 2;
  const point = easeInOut(seg(f, 1837, 1961));
  // kata di papan menyala bergantian, lalu panah ke SABUN
  const lemakLit = f >= 1961 && f < 2041;
  const alkaliLit = f >= 2041 && f < 2081;
  const sabunLit = f >= 2081;
  const chevreul: FigState = {
    pose: basePose({
      head: blinkAt(f, 35) ? "blink" : sabunLit ? "smile" : "thinking", breath,
      upperL: 12, foreL: 26,
      upperR: lerp(-10, -72, point), foreR: lerp(-24, -12, point),
      headDy: sabunLit ? 3 * Math.abs(Math.sin(f / 8)) : 0,
    }), x: 360, y: 1184, z: 0,
  };
  const pekerja: FigState = {
    pose: basePose({
      flip: 1, head: blinkAt(f, 37) ? "blink" : "thinking", breath: breath + 2.2,
      upperL: 10, foreL: 24, upperR: -10, foreR: -24,
      hipBob: Math.sin(f / 24) * 1.2,
    }), x: 580, y: floorY(200), z: 200,
  };
  return (
    <AbsoluteFill style={{ backgroundColor: "#f5e6c8", overflow: "hidden" }}>
      <LabSet />
      <Figure tag="pekerja" st={pekerja} />
      <Figure tag="chevreul" st={chevreul} parts="legs" />
      <Plane z={0} cam={CamRef.cam}>
        <Img src={SC("meja-lab.png")} style={{ position: "absolute", left: 180, top: 950, width: 380, height: 314 }} />
        <Img src={SC("labu-kimia.png")} style={{ position: "absolute", left: 300, top: 850, width: 130, height: 219 }} />
        <Img src={SC("botol-alkali.png")} style={{ position: "absolute", left: 460, top: 880, width: 90, height: 160 }} />
        <Bubble x={350} y={870} f={f} s={0.9} o={0.7} />
        <Bubble x={380} y={860} f={f + 30} s={0.7} o={0.6} />
        {/* papan tulis rumus — teks layar, bukan sprite */}
        <div style={{ position: "absolute", left: 120, top: 560, width: 480, height: 220, backgroundColor: "#2b2b2b", border: "6px solid #8b5e3c", borderRadius: 12, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
          <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 44, color: lemakLit ? "#ffd60a" : "#fff", letterSpacing: 1 }}>
            LEMAK <span style={{ color: "#fff" }}>+</span> <span style={{ color: alkaliLit ? "#7ec8e3" : "#fff" }}>ALKALI</span>
          </div>
          <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 40, color: "#fff", marginTop: 6 }}>↓</div>
          <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 52, color: sabunLit ? "#2e933c" : "#fff", letterSpacing: 1, backgroundColor: sabunLit ? "#ffd60a" : "transparent", padding: "2px 18px", borderRadius: 10, marginTop: 4 }}>
            SABUN
          </div>
        </div>
      </Plane>
      <Figure tag="chevreul" st={chevreul} parts="upper" />
      <FgLampuLab f={f} />
    </AbsoluteFill>
  );
};

// ---------------- set pieces: rumah sakit Wina (S10) ----------------
const WinaSet: React.FC = () => (
  <>
    <Plate file="langit-wina.jpg" z={800} haze />
    <Plate file="dinding-wina.png" z={460} />
    <FloorImg file="lantai-wina.png" h={430} />
    <Plane z={260} cam={CamRef.cam}>
      <Img src={SC("rak-obat.png")} style={{ position: "absolute", left: 60, top: 680, width: 240, height: 157 }} />
    </Plane>
  </>
);
const FgTiraiWina: React.FC<{ f: number }> = ({ f }) => (
  <Plane z={-280} cam={CamRef.cam}>
    <div style={{ position: "absolute", left: -10, top: -10, width: 180, height: 213, opacity: 0.95, transform: `rotate(${Math.sin(f / 95) * 1.4}deg)`, transformOrigin: "50% 0%" }}>
      <Img src={SC("fg-tirai-wina.png")} style={{ width: 180, height: 213 }} />
    </div>
  </Plane>
);

// ---------------- S10 — Semmelweis 1847: cuci tangan (beat infografis #2) ----------------
const Shot10: React.FC<{ f: number }> = ({ f }) => {
  const breath = (f / 47) * Math.PI * 2;
  const wash = easeInOut(seg(f, 2121, 2262));
  const scrub = Math.sin(f / 4);
  const clean = f >= 2262;
  const semmelweis: FigState = {
    pose: basePose({
      head: blinkAt(f, 39) ? "blink" : clean ? "smile" : "determined", breath,
      upperL: lerp(12, 44, wash) + scrub * 4, foreL: lerp(26, 34, wash) + scrub * 8,
      upperR: lerp(-10, -44, wash) - scrub * 4, foreR: lerp(-24, -34, wash) - scrub * 8,
      headDy: clean ? 3 * Math.abs(Math.sin(f / 8)) : 0,
    }), x: 300, y: 1184, z: 0,
  };
  const perawat: FigState = {
    pose: basePose({
      flip: -1, head: blinkAt(f, 41) ? "blink" : clean ? "smile" : "neutral", breath: breath + 1.5,
      upperL: lerp(10, 38, wash), foreL: lerp(24, 32, wash),
      upperR: lerp(-10, -38, wash), foreR: lerp(-24, -32, wash),
      hipBob: Math.sin(f / 24) * 1.2,
    }), x: 580, y: floorY(200), z: 200,
  };
  // grafik batang 18,27% -> 1,27% (f2391-2522): batang merah menyusut
  // jadi batang hijau; label pop-in. Angka HANYA dari fakta brief.
  const barT = easeInOut(seg(f, 2391, 2480));
  const barH = lerp(220, 34, barT);
  const barIn = seg(f, 2380, 2391);
  const barColor = barT < 0.5 ? "#e63946" : "#2e933c";
  const labelPop = easeOut(seg(f, 2480, 2500));
  return (
    <AbsoluteFill style={{ backgroundColor: "#ffffff", overflow: "hidden" }}>
      <WinaSet />
      <Figure tag="perawat" st={perawat} />
      <Figure tag="semmelweis" st={semmelweis} parts="legs" />
      <Plane z={0} cam={CamRef.cam}>
        <Img src={SC("meja-periksa.png")} style={{ position: "absolute", left: 170, top: 950, width: 380, height: 294 }} />
        <Img src={SC("baskom-klorin.png")} style={{ position: "absolute", left: 290, top: 880, width: 190, height: 139 }} />
        <Img src={SC("botol-klorin.png")} style={{ position: "absolute", left: 500, top: 880, width: 90, height: 161 }} />
        <Img src={SC("handuk-wina.png")} style={{ position: "absolute", left: 580, top: 950, width: 130, height: 85 }} />
        {/* busa + cipratan di baskom saat mencuci */}
        {wash > 0.3 && (
          <>
            <Bubble x={360} y={900} f={f} s={1} o={0.8 * wash} />
            <Bubble x={410} y={890} f={f + 30} s={0.8} o={0.7 * wash} />
            <Bubble x={330} y={895} f={f + 60} s={0.7} o={0.6 * wash} />
          </>
        )}
      </Plane>
      {/* grafik batang — kartu layar kanan-atas (screen space: aman dari dolly + tidak menutupi perawat) */}
      <div style={{ position: "absolute", left: 480, top: 140, width: 200, height: 300, backgroundColor: "rgba(255,255,255,0.95)", border: "3px solid #1d3557", borderRadius: 16, padding: "10px 12px", opacity: barIn }}>
        <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 20, lineHeight: 1.1, color: "#3a2410", textAlign: "center", opacity: labelPop }}>
          KEMATIAN<br />DEMAM NIFAS
        </div>
        <div style={{ position: "absolute", left: 55, bottom: 12, width: 90, height: barH, backgroundColor: barColor, border: "3px solid #1d3557", borderRadius: "8px 8px 0 0" }} />
        <div style={{ position: "absolute", left: 0, right: 0, bottom: Math.max(12, barH - 40), textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 26, lineHeight: 1.05, color: "#fff", opacity: labelPop }}>
          {barT < 0.5 ? "18,27%" : "1,27%"}
        </div>
      </div>
      <Figure tag="semmelweis" st={semmelweis} parts="upper" />
      <FgTiraiWina f={f} />
    </AbsoluteFill>
  );
};

// ---------------- S11 — molekul amfifilik (beat infografis #3) ----------------
// Molekul sabun: kepala biru bulat (suka air) + ekor kuning (suka minyak).
const Molecule: React.FC<{ x: number; y: number; f: number; delay: number; pull: number }> = ({ x, y, f, delay, pull }) => {
  const swim = easeInOut(seg(f, 2522 + delay, 2522 + delay + 60));
  const px = lerp(x + 220, x, swim);
  const py = lerp(y - 120, y, swim) + Math.sin(f / 20 + delay) * 6;
  // ekor menarik kotoran saat pull>0
  const ty = pull * 26;
  return (
    <div style={{ position: "absolute", left: px, top: py, width: 90, height: 60, transform: `rotate(${-18 + Math.sin(f / 18 + delay) * 6}deg)` }}>
      <div style={{ position: "absolute", left: 0, top: 8, width: 34, height: 34, borderRadius: "50%", background: "#4aa8e0", border: "3px solid #1d3557" }} />
      <div style={{ position: "absolute", left: 30, top: 20, width: 52, height: 10, borderRadius: 5, background: "#ffd60a", border: "2px solid #b8860b", transform: `translateY(${ty}px)` }} />
    </div>
  );
};
const Shot11: React.FC<{ f: number }> = ({ f }) => {
  const pull = easeInOut(seg(f, 2600, 2679));
  const chipPop = easeOut(seg(f, 2679, 2699));
  const shine = 0.6 + 0.4 * Math.sin(f / 12);
  const dirtSpots = [
    { x: 300, y: 560 }, { x: 380, y: 620 }, { x: 280, y: 700 }, { x: 420, y: 580 },
  ];
  return (
    <AbsoluteFill style={{ backgroundColor: "#fff3e0", overflow: "hidden" }}>
      <Plane z={800} cam={CamRef.cam} haze>
        <div style={{ position: "absolute", left: -100, top: -177, width: 920, height: 1635, background: "linear-gradient(180deg, #ffe9b8 0%, #fff3e0 55%, #f5e6c8 100%)" }} />
        {/* garis cakrawala kota modern (SVG) */}
        <svg viewBox="0 0 720 200" style={{ position: "absolute", left: 0, top: 180, width: 720, height: 200, opacity: 0.5 }}>
          <path d="M0 200 L0 120 L60 120 L60 80 L120 80 L120 140 L180 140 L180 60 L240 60 L240 120 L300 120 L300 90 L360 90 L360 150 L420 150 L420 70 L480 70 L480 130 L540 130 L540 100 L600 100 L600 140 L660 140 L660 90 L720 90 L720 200 Z" fill="#d9c9a8" />
        </svg>
      </Plane>
      <Plane z={60} cam={CamRef.cam}>
        <div style={{ position: "absolute", left: 0, top: 1050, width: 720, height: 230, backgroundColor: "#e8dcc3", borderTop: "4px solid #8b5e3c" }} />
      </Plane>
      <Plane z={0} cam={CamRef.cam}>
        {/* SATU tangan (div/SVG) dengan kotoran hijau menempel */}
        <div style={{ position: "absolute", left: 150, top: 430, width: 420, height: 560 }}>
          <div style={{ position: "absolute", left: 80, top: 0, width: 260, height: 360, borderRadius: "120px 120px 40px 40px", background: "#f2c184", border: "4px solid #8d5524" }} />
          {[0, 1, 2, 3].map((i) => (
            <div key={i} style={{ position: "absolute", left: 110 + i * 48, top: 20 + (i % 2) * 130, width: 62, height: 135, borderRadius: 31, background: "#f2c184", border: "3px solid #8d5524" }} />
          ))}
          {/* kotoran hijau — terangkat + menghilang saat pull */}
          {dirtSpots.map((d, i) => (
            <div key={i} style={{ position: "absolute", left: d.x - 150, top: d.y - 430 - pull * 60, width: 26, height: 26, borderRadius: "50%", background: "#7dc383", border: "2px solid #2e933c", opacity: 1 - pull }} />
          ))}
          {/* kilau tangan bersih */}
          <div style={{ position: "absolute", left: 110, top: 110, width: 180, height: 30, borderRadius: 15, background: "rgba(255,255,255,0.9)", opacity: pull * shine, transform: "rotate(-20deg)" }} />
        </div>
        {/* molekul-molekul berenang masuk */}
        <Molecule x={300} y={560} f={f} delay={0} pull={pull} />
        <Molecule x={340} y={650} f={f} delay={25} pull={pull} />
        <Molecule x={290} y={700} f={f} delay={50} pull={pull} />
        <Molecule x={380} y={600} f={f} delay={75} pull={pull} />
        {/* gelembung sabun melayang */}
        <Bubble x={150} y={500} f={f} s={1} o={0.6} />
        <Bubble x={560} y={550} f={f + 40} s={0.8} o={0.5} />
        <Bubble x={480} y={420} f={f + 80} s={0.6} o={0.5} />
      </Plane>
      <ChipCenter top={200} pop={chipPop} accent="#4aa8e0">AIR SAJA TIDAK CUKUP</ChipCenter>
    </AbsoluteFill>
  );
};

// ---------------- set pieces: jalan kota modern (S12) ----------------
const KotaSet: React.FC<{ desat?: boolean }> = ({ desat }) => (
  <>
    <Plate file="langit-kota.jpg" z={800} haze desat={desat} />
    <Plate file="dinding-kota.png" z={460} desat={desat} />
    <FloorImg file="lantai-kota.png" h={460} desat={desat} />
    <Plane z={260} cam={CamRef.cam} extraFilter={desat ? DESAT : undefined}>
      <Img src={SC("lampu-jalan.png")} style={{ position: "absolute", left: 560, top: 700, width: 100, height: 470 }} />
    </Plane>
  </>
);
const FgDahanKota: React.FC<{ f: number }> = ({ f }) => (
  <Plane z={-280} cam={CamRef.cam}>
    <div style={{ position: "absolute", left: 480, top: -20, width: 220, height: 233, opacity: 0.95, transform: `rotate(${Math.sin(f / 92) * 1.4}deg)`, transformOrigin: "50% 0%" }}>
      <Img src={SC("fg-dahan-kota.png")} style={{ width: 220, height: 233 }} />
    </div>
  </Plane>
);

// ---------------- S12 — what-if: kota sarang wabah (siluet div) ----------------
const Shot12: React.FC<{ f: number }> = ({ f }) => {
  const germGrow = 1 + 0.35 * seg(f, 2922, 3064);
  const chipPop = easeOut(seg(f, 2922, 2942));
  // tiga siluet pejalan kaki berjalan pelan, kepala menunduk
  const silhouettes = [0, 1, 2].map((i) => {
    const sx = lerp(100 + i * 240, 160 + i * 240, seg(f, 2760, 3064));
    const bob = Math.sin(f / 12 + i * 2) * 3;
    return { x: sx, bob, i };
  });
  return (
    <AbsoluteFill style={{ backgroundColor: "#e8ddcb", overflow: "hidden" }}>
      <KotaSet desat />
      <Plane z={0} cam={CamRef.cam}>
        {silhouettes.map((s) => (
          <div key={s.i} style={{ position: "absolute", left: s.x, top: 900 + s.bob, width: 110, height: 260, opacity: 0.75, filter: "blur(1.5px)" }}>
            <div style={{ position: "absolute", left: 30, top: 0, width: 54, height: 54, borderRadius: "50%", background: "#3a3a3a" }} />
            <div style={{ position: "absolute", left: 20, top: 58, width: 72, height: 140, borderRadius: "30px 30px 8px 8px", background: "#3a3a3a" }} />
            <div style={{ position: "absolute", left: 26, top: 198, width: 22, height: 62, background: "#3a3a3a" }} />
            <div style={{ position: "absolute", left: 62, top: 198, width: 22, height: 62, background: "#3a3a3a" }} />
          </div>
        ))}
        {/* titik-titik kuman hijau melayang di udara */}
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
          <div key={i} style={{ position: "absolute", left: 60 + ((i * 71 + f * 0.4) % 600), top: 620 + ((i * 113 + f * 0.2) % 380), width: 26 * germGrow, height: 26 * germGrow, borderRadius: "50%", background: "rgba(125,195,131,0.9)", border: "2px solid #2e933c", opacity: 0.6 + 0.3 * Math.sin(f / 18 + i) }} />
        ))}
        {/* satu daun jatuh */}
        <div style={{ position: "absolute", left: 500 + Math.sin(f / 25) * 20, top: 800 + ((f * 0.8) % 300), width: 18, height: 12, borderRadius: "50%", background: "#6a994e", opacity: 0.8, transform: `rotate(${f * 2}deg)` }} />
      </Plane>
      <FgDahanKota f={f} />
      <ChipCenter top={200} pop={chipPop} accent="#b23a48" size={26}>TANPA SABUN, KOTA JADI<br />SARANG WABAH</ChipCenter>
    </AbsoluteFill>
  );
};

// ---------------- S13 — CDC hari ini: angka (beat infografis #4) ----------------
const Shot13: React.FC<{ f: number }> = ({ f }) => {
  const breath = (f / 47) * Math.PI * 2;
  const scrub = Math.sin(f / 4);
  const anak: FigState = {
    pose: basePose({
      head: blinkAt(f, 43) ? "blink" : "smile", breath,
      upperL: 34 + scrub * 6, foreL: 52 + scrub * 10,
      upperR: -34 - scrub * 6, foreR: -52 - scrub * 10,
      headDy: 2 * Math.abs(Math.sin(f / 8)),
    }), x: 300, y: floorY(60), z: 60,
  };
  const ibu: FigState = {
    pose: basePose({
      flip: -1, head: blinkAt(f, 45) ? "blink" : "smile", breath: breath + 1.3,
      upperL: 10, foreL: 24,
      upperR: -110, foreR: -60,
      headDy: 2 * Math.abs(Math.sin(f / 8)),
    }), x: 560, y: floorY(150), z: 150,
  };
  // panel CDC: 3 dari 10 ikon orang menyala hijau (f3174-3265),
  // 1 dari 5 ikon paru menyala (f3265-3362), batang tumbuh.
  const peopleLit = Math.min(3, Math.floor(seg(f, 3174, 3265) * 3.99));
  const lungLit = seg(f, 3265, 3330) > 0.5 ? 1 : 0;
  const bar30 = easeOut(seg(f, 3174, 3265));
  const bar20 = easeOut(seg(f, 3265, 3330));
  return (
    <AbsoluteFill style={{ backgroundColor: "#f8f9fa", overflow: "hidden" }}>
      <KamarMandiSet />
      <Figure tag="ibu" st={ibu} />
      <Wastafel soap="cair" />
      <Figure tag="anak" st={anak} parts="legs" />
      <Plane z={0} cam={CamRef.cam}>
        {/* busa tebal di tangan Anak */}
        <Bubble x={290} y={900} f={f} s={1.2} o={0.9} />
        <Bubble x={330} y={890} f={f + 20} s={1} o={0.8} />
        <Bubble x={260} y={910} f={f + 40} s={0.8} o={0.7} />
        <Bubble x={310} y={870} f={f + 60} s={0.9} o={0.8} />
      </Plane>
      {/* panel angka CDC — kartu layar kanan-atas (screen space: aman dari dolly, tidak menutupi Ibu/Anak) */}
      <div style={{ position: "absolute", left: 460, top: 130, width: 230, height: 400, backgroundColor: "rgba(255,255,255,0.95)", border: "3px solid #4361ee", borderRadius: 16, padding: "14px 14px" }}>
        <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 24, color: "#3a2410", textAlign: "center", lineHeight: 1.1 }}>CUCI TANGAN<br />PAKAI SABUN</div>
        <div style={{ display: "flex", justifyContent: "center", gap: 5, marginTop: 14 }}>
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} style={{ width: 20, height: 20, borderRadius: "50%", background: i < peopleLit ? "#2e933c" : "#d9c9a8", border: "2px solid #8b5e3c", transform: `scale(${i < peopleLit ? 1.15 : 1})` }} />
          ))}
        </div>
        <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 22, color: "#2e933c", textAlign: "center", marginTop: 8 }}>30% DIARE</div>
        <div style={{ display: "flex", justifyContent: "center", gap: 6, marginTop: 14 }}>
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} style={{ width: 26, height: 30, borderRadius: "50% 50% 40% 40%", background: i < lungLit ? "#2e933c" : "#d9c9a8", border: "2px solid #8b5e3c" }} />
          ))}
        </div>
        <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 22, color: "#2e933c", textAlign: "center", marginTop: 8 }}>20% INFEKSI</div>
        <div style={{ marginTop: 14 }}>
          <div style={{ height: 16, backgroundColor: "#e8dcc3", borderRadius: 8, overflow: "hidden" }}>
            <div style={{ width: `${30 * bar30}%`, height: "100%", backgroundColor: "#2e933c", borderRadius: 8 }} />
          </div>
          <div style={{ height: 16, backgroundColor: "#e8dcc3", borderRadius: 8, overflow: "hidden", marginTop: 8 }}>
            <div style={{ width: `${20 * bar20}%`, height: "100%", backgroundColor: "#4aa8e0", borderRadius: 8 }} />
          </div>
        </div>
        <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 16, color: "#6f4e37", textAlign: "center", marginTop: 10 }}>SUMBER: CDC</div>
      </div>
      <Figure tag="anak" st={anak} parts="upper" />
      <HandukGantung />
      <FgTanaman f={f} />
    </AbsoluteFill>
  );
};

// ---------------- S14 — penutup: tim sabun batang vs tim sabun cair ----------------
const Shot14: React.FC<{ f: number }> = ({ f }) => {
  const breath = (f / 47) * Math.PI * 2;
  const split = seg(f, 3418, 3448);
  const chipO = 1 - seg(f, 3440, 3470);
  const fgO = 1 - seg(f, 3465, 3476) + seg(f, 3560, 3596);
  const dry = Math.sin(f / 6);
  const anak: FigState = {
    pose: basePose({
      head: blinkAt(f, 47) ? "blink" : "happy", breath,
      upperL: 30 + dry * 5, foreL: 60 + dry * 8,
      upperR: -30 - dry * 5, foreR: -60 - dry * 8,
      headDy: 2 * Math.abs(Math.sin(f / 8)),
      squash: 1 + 0.02 * Math.abs(Math.sin(f / 8)),
    }), x: 360, y: floorY(60), z: 60,
  };
  const ibu: FigState = {
    pose: basePose({
      flip: -1, head: blinkAt(f, 49) ? "blink" : "smile", breath: breath + 1.2,
      upperL: 10, foreL: 24,
      upperR: -110, foreR: -60,
      headDy: 2 * Math.abs(Math.sin(f / 8)),
    }), x: 560, y: floorY(150), z: 150,
  };
  const close = f >= 3476;
  return (
    <AbsoluteFill style={{ backgroundColor: "#f8f9fa", overflow: "hidden" }}>
      <KamarMandiSet />
      <Figure tag="ibu" st={ibu} />
      <Wastafel soap="both" />
      <Figure tag="anak" st={anak} parts="legs" />
      <Plane z={0} cam={CamRef.cam}>
        {/* handuk di tangan Anak — mengeringkan tangan */}
        <Img src={SC("handuk.png")} style={{ position: "absolute", left: 300, top: 880, width: 110, height: 147, transform: `rotate(${dry * 6}deg)`, transformOrigin: "50% 0%" }} />
        {/* busa di tempat sabun — lingkaran tertutup dari S1 */}
        <Bubble x={235} y={905} f={f} s={0.8} o={0.7} />
        <Bubble x={375} y={840} f={f + 30} s={0.7} o={0.6} />
      </Plane>
      <Figure tag="anak" st={anak} parts="upper" />
      <HandukGantung />
      <FgTanaman f={f} opacity={fgO} />
      {/* chip pilih-sisi — screen space, hilang saat close-up */}
      <div style={{ position: "absolute", left: 40, top: 690, opacity: chipO * split }}>
        <Chip left={0} top={0} accent="#6f4e37">TIM SABUN BATANG</Chip>
      </div>
      <div style={{ position: "absolute", left: 400, top: 690, opacity: chipO * split }}>
        <Chip left={0} top={0} accent="#2e933c">TIM SABUN CAIR</Chip>
      </div>
      {close && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 150, textAlign: "center", opacity: seg(f, 3476, 3495) }}>
          <div style={{ display: "inline-block", backgroundColor: "rgba(248,249,250,0.94)", borderRadius: 18, padding: "12px 24px", boxShadow: "0 6px 18px rgba(60,35,10,0.30)" }}>
            <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 52, lineHeight: 1.1, color: "#3a2410" }}>TIM SABUN BATANG<br />ATAU TIM SABUN CAIR?</div>
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};

// ---------------- main ----------------
export const SabunVideo: React.FC = () => {
  useFont();
  const f = useCurrentFrame();
  const cam = camAt(CAM_KEYS, f);
  CamRef.cam = cam;
  const shotIdx = LF.reduce((acc, start, i) => (f >= start ? i : acc), 0);
  const shots = [
    <Shot1 key={1} f={f} />, <Shot2 key={2} f={f} />, <Shot3 key={3} f={f} />,
    <Shot4 key={4} f={f} />, <Shot5 key={5} f={f} />, <Shot6 key={6} f={f} />,
    <Shot7 key={7} f={f} />, <Shot8 key={8} f={f} />, <Shot9 key={9} f={f} />,
    <Shot10 key={10} f={f} />, <Shot11 key={11} f={f} />, <Shot12 key={12} f={f} />,
    <Shot13 key={13} f={f} />, <Shot14 key={14} f={f} />,
  ];
  return (
    <AbsoluteFill style={{ backgroundColor: "#f8f9fa", overflow: "hidden" }}>
      {shots[shotIdx]}
    </AbsoluteFill>
  );
};
