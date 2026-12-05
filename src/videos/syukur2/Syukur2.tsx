// Syukur2-720 — "Bagaimana Jika Air Bersih Tidak Pernah Mengalir dari Keran?"
// What If Syukur, RHYTHMop Shorts 9:16, 720x1280 @30fps, TOTAL 3236
// (107,87 dtk, terukur — BUKAN estimasi 2892). Method v9 DIGITAL 2D ART
// (flat bersih, cel shading lembut, tepi bersih — TANPA tekstur kertas /
// tepi sobek / kardus). Boneka chibi v6/v8 (kepala 42,7%), set
// multiplane v7 di rig CameraStage (diimpor dari hiduptest2, bukan
// ditulis ulang), naskah shot-by-shot v10 (production-syukur2/SCRIPT.md,
// DENAH.md). SILENT — audio di-mux lokal saat rakit; komposisi ini
// TIDAK memuat <Audio>. Subtitle karaoke kata-per-kata dirender di
// dalam komposisi (words.ts dari words.json terukur; kata aktif
// bersorotan pil gelap, MarginV 340). Sprite: public/syukur2/
// (130 file, geometri terukur di ./parts.ts).
import React, { useEffect, useState } from "react";
import { AbsoluteFill, Img, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import { CAM_NEUTRAL, CamKey, CamState, Plane, camAt, floorY, kz } from "../hiduptest2/CameraStage";
import { PARTS, HEAD_ASP, HEAD_PIV } from "./parts";
import { KARAOKE } from "./words";

export const SYUKUR2_TOTAL = 3236;
// LINE_FRAMES terukur (script_data.py): 1 shot = 1 baris narasi.
const LF = [0, 113, 352, 583, 816, 1054, 1289, 1522, 1789, 2079, 2340, 2590, 2819, 3055];

// ---------------- font (Baloo 2, pola Kertas.tsx) ----------------
const useFont = () => {
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender("syukur2 font"));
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
// DENAH.md CAM_KEYS, dipetakan ke LINE_FRAMES terukur (batas shot baru;
// kunci dalam shot diskalakan proporsional). Hard cut antar shot =
// dua key di frame yang sama (nilai akhir shot lama, lalu nilai awal
// shot baru); camAt() tidak pernah memasuki segmen nol-panjang itu.
// S6 interrupt (close-up gelas kosong) mengikuti tabel DENAH: push-in
// 1054->1163 lalu pull-back 1163->1289 (bukan hard cut harfiah). D6:
// interrupt-nya adalah REFRAME KAMERA sungguhan ke gelas yang diangkat
// Anak (kunci 1180/1215: dolly 350, kamera dipusatkan ke gelas
// (380,863)), bukan overlay gelas raksasa — jadi gelas bertumpu pada
// tangan Anak + meja di belakangnya, tidak melayang.
// S3 (D2): dolly akhir 90 (dulu 150) agar garis tanah + kaki Ibu/Anak
// masuk frame.
const CAM_KEYS: CamKey[] = [
  { f: 0, x: 0, y: 0, dolly: 0, focusZ: 0, blurDiv: 90 },
  { f: 113, x: 0, y: 0, dolly: 120, focusZ: 0, blurDiv: 90 },
  { f: 113, x: -40, y: -30, dolly: 0, focusZ: 0, blurDiv: 90 },
  { f: 221, x: 120, y: -30, dolly: 40, focusZ: 0, blurDiv: 90 },
  { f: 352, x: 120, y: -30, dolly: 40, focusZ: 0, blurDiv: 90 },
  { f: 352, x: -120, y: 0, dolly: 0, focusZ: 0, blurDiv: 90 },
  { f: 500, x: 40, y: 0, dolly: 90, focusZ: 0, blurDiv: 90 },
  { f: 583, x: 40, y: 0, dolly: 90, focusZ: 0, blurDiv: 90 },
  { f: 583, x: -100, y: 0, dolly: 0, focusZ: 0, blurDiv: 90 },
  { f: 816, x: 60, y: 0, dolly: 100, focusZ: 0, blurDiv: 90 },
  { f: 816, x: 0, y: 0, dolly: 0, focusZ: 0, blurDiv: 90 },
  { f: 1054, x: 0, y: -40, dolly: 150, focusZ: 0, blurDiv: 60 },
  { f: 1054, x: 0, y: 0, dolly: 0, focusZ: 0, blurDiv: 90 },
  { f: 1163, x: 0, y: 0, dolly: 100, focusZ: 0, blurDiv: 60 },
  { f: 1180, x: 20, y: 300, dolly: 350, focusZ: 0, blurDiv: 60 },
  { f: 1215, x: 20, y: 300, dolly: 350, focusZ: 0, blurDiv: 60 },
  { f: 1228, x: 0, y: 0, dolly: 100, focusZ: 0, blurDiv: 60 },
  { f: 1289, x: 0, y: 0, dolly: 0, focusZ: 0, blurDiv: 90 },
  { f: 1289, x: 0, y: 10, dolly: 0, focusZ: 0, blurDiv: 90 },
  { f: 1522, x: 0, y: 40, dolly: 150, focusZ: 0, blurDiv: 60 },
  { f: 1522, x: -40, y: -30, dolly: 0, focusZ: 0, blurDiv: 90 },
  { f: 1646, x: 120, y: -30, dolly: 40, focusZ: 0, blurDiv: 90 },
  { f: 1789, x: 120, y: -30, dolly: 40, focusZ: 0, blurDiv: 90 },
  { f: 1789, x: 0, y: -60, dolly: 0, focusZ: 0, blurDiv: 90 },
  { f: 2079, x: 0, y: -40, dolly: 150, focusZ: 0, blurDiv: 60 },
  { f: 2079, x: -60, y: 0, dolly: 0, focusZ: 0, blurDiv: 90 },
  { f: 2340, x: 0, y: 0, dolly: 120, focusZ: 0, blurDiv: 60 },
  { f: 2340, x: 0, y: 0, dolly: 0, focusZ: 0, blurDiv: 90 },
  { f: 2590, x: 0, y: 10, dolly: 120, focusZ: 0, blurDiv: 60 },
  { f: 2590, x: 0, y: 0, dolly: 60, focusZ: 0, blurDiv: 60 },
  { f: 2819, x: 0, y: 20, dolly: 150, focusZ: 0, blurDiv: 60 },
  { f: 2819, x: 0, y: 0, dolly: 0, focusZ: 0, blurDiv: 90 },
  { f: 2976, x: 0, y: 180, dolly: 573, focusZ: 0, blurDiv: 30 },
  { f: 3055, x: 0, y: 0, dolly: 0, focusZ: 0, blurDiv: 90 },
  { f: 3196, x: 0, y: 180, dolly: 573, focusZ: 0, blurDiv: 30 },
  { f: 3236, x: 10, y: 14, dolly: 268, focusZ: 0, blurDiv: 38 },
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

type HandProp = { file: string; w: number; h: number };

const SC = (n: string) => staticFile(`syukur2/${n}`);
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

const Upper: React.FC<{ tag: Tag; pose: Pose; propR?: HandProp; propL?: HandProp; noArms?: boolean }> = ({ tag, pose, propR, propL, noArms }) => {
  const P = PARTS[tag];
  const torsoW = TORSO_H * P.to.asp;
  const breathPx = 1.4 * Math.sin(pose.breath);
  const hipY = lerp(HIP_STAND, HIP_SIT, pose.sit) + pose.hipBob;
  const torsoTop = hipY + 28 - TORSO_H;
  const shoulderY = torsoTop + 26;
  const shoulderX = torsoW * 0.36;
  const uaW = UA_L * P.ua.asp, faW = FA_L * P.fa.asp;
  const headAsp = (HEAD_ASP[tag] as unknown as Record<string, number>)[pose.head] ?? 0.9;
  const headPiv = (HEAD_PIV[tag] as unknown as Record<string, number>)[pose.head] ?? 0.5;
  const headW = HEAD_H * headAsp;

  // Posisi tangan dari sudut lengan (lengan menunjuk +y saat sudut 0).
  const handAt = (side: 1 | -1, upper: number, fore: number) => {
    const a1 = (upper * Math.PI) / 180, a2 = ((upper + fore) * Math.PI) / 180;
    return {
      x: side * shoulderX + Math.sin(a1) * UA_L + Math.sin(a2) * FA_L,
      y: shoulderY + Math.cos(a1) * UA_L + Math.cos(a2) * FA_L,
      rot: upper + fore,
    };
  };
  const renderProp = (side: 1 | -1, upper: number, fore: number, prop: HandProp) => {
    const h = handAt(side, upper, fore);
    return (
      <Img src={SC(prop.file)} style={{ position: "absolute", left: h.x - prop.w / 2, top: h.y - prop.h * 0.25, width: prop.w, height: prop.h, transform: `rotate(${h.rot}deg)`, transformOrigin: "50% 20%" }} />
    );
  };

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
      {/* M4: prop tangan kiri dirender SETELAH torso (seperti propR) — kalau
          sebelum torso, ember di tangan kiri tertutup badan sendiri.
          propL hanya dipakai S4 (ember Anak), jadi tidak ada shot lain
          yang berubah. */}
      {propL && !noArms && renderProp(-1, pose.upperL, pose.foreL, propL)}
      {!noArms && mkArm(1, pose.upperR, pose.foreR)}
      {propR && !noArms && renderProp(1, pose.upperR, pose.foreR, propR)}
      <div style={{ position: "absolute", left: pose.headDx, top: torsoTop + 2 + pose.headDy + breathPx, width: headW, height: HEAD_H, transform: `translate(${-headPiv * headW}px, ${-HEAD_H + 8}px) rotate(${pose.headRot}deg)`, transformOrigin: "50% 92%" }}>
        <Img src={SC(`head-${tag}-${pose.head}.png`)} style={{ width: headW, height: HEAD_H }} />
      </div>
    </div>
  );
};

const Shadow: React.FC<{ x: number; y: number; w: number; o: number }> = ({ x, y, w, o }) => (
  <div style={{ position: "absolute", left: x - w / 2, top: y - w * 0.055, width: w, height: w * 0.11, borderRadius: "50%", background: "radial-gradient(ellipse at center, rgba(40,26,10,0.55) 0%, rgba(40,26,10,0) 68%)", opacity: o }} />
);

type FigState = { pose: Pose; x: number; y: number; z: number };
const Figure: React.FC<{ tag: Tag; st: FigState; parts?: "full" | "legs" | "upper"; propR?: HandProp; propL?: HandProp; noArms?: boolean }> = ({ tag, st, parts = "full", propR, propL, noArms }) => {
  const k = kz(st.z);
  return (
    <Plane z={st.z} cam={CamRef.cam} soft>
      {parts !== "upper" && <Shadow x={st.x} y={st.y + 6} w={122 * k} o={lerp(0.24, 0.13, clamp01(st.z / 460))} />}
      <div style={{ position: "absolute", left: st.x, top: st.y, width: 0, height: 0, transform: `scale(${k})`, transformOrigin: "0 0" }}>
        {(parts === "full" || parts === "legs") && <Legs tag={tag} pose={st.pose} />}
        {(parts === "full" || parts === "upper") && <Upper tag={tag} pose={st.pose} propR={propR} propL={propL} noArms={noArms} />}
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
const DESAT = "saturate(0.55) brightness(0.92)";
// Full-bleed far/wall plate (1152x2048 -> 920x1635, bleed 100/177).
const Plate: React.FC<{ file: string; z: number; desat?: boolean; haze?: boolean }> = ({ file, z, desat, haze }) => (
  <Plane z={z} cam={CamRef.cam} haze={haze} extraFilter={desat ? DESAT : undefined}>
    <Img src={SC(file)} style={{ position: "absolute", left: -100, top: -177, width: 920, height: 1635 }} />
  </Plane>
);
// Floor plate: bottom bleed di y=1300 (TIDAK di-stretch — lebar dihitung
// dari aspek file). URUTAN GAMBAR: lantai WAJIB sebelum bidang mid-set
// (z=260) — kalau tidak, lantai menutupi rak/pohon.
const FloorImg: React.FC<{ file: string; w: number; h: number; desat?: boolean; top?: number }> = ({ file, w, h, desat, top }) => (
  <Plane z={60} cam={CamRef.cam} extraFilter={desat ? DESAT : undefined}>
    <Img src={SC(file)} style={{ position: "absolute", left: (720 - w) / 2, top: top ?? 1300 - h, width: w, height: h }} />
  </Plane>
);
// Aliran air keran (div, bukan sprite) + cipratan di bawahnya.
const WaterStream: React.FC<{ x: number; y0: number; y1: number; f: number; o?: number }> = ({ x, y0, y1, f, o = 0.9 }) => (
  <Plane z={0} cam={CamRef.cam}>
    <div style={{ position: "absolute", left: x, top: y0, width: 13, height: y1 - y0, background: "linear-gradient(180deg, rgba(74,168,224,0.95) 0%, rgba(74,168,224,0.75) 70%, rgba(74,168,224,0.25) 100%)", borderRadius: 7, opacity: o }} />
    <div style={{ position: "absolute", left: x - 14, top: y1 - 8, width: 41, height: 14, borderRadius: "50%", border: "3px solid rgba(74,168,224,0.7)", opacity: (0.55 + 0.3 * Math.sin(f / 4)) * o }} />
  </Plane>
);
// Gelas kosong (SVG, bukan sprite): gelas-anak.png digambar PENUH berisi
// air (DELIVERY-ASET.md no. 7), jadi di S6 gelas kosong digambar di kode.
const EmptyGlassSvg: React.FC<{ w: number; h: number }> = ({ w, h }) => (
  <svg viewBox="0 0 100 140" style={{ width: w, height: h }}>
    <path d="M15 6 L25 132 Q50 140 75 132 L85 6 Z" fill="rgba(255,255,255,0.28)" stroke="#3a2410" strokeWidth={5} strokeLinejoin="round" />
    <path d="M15 6 L85 6" stroke="#3a2410" strokeWidth={5} strokeLinecap="round" />
    <path d="M28 22 L33 118" stroke="rgba(255,255,255,0.85)" strokeWidth={5} strokeLinecap="round" />
  </svg>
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

// ---------------- set pieces: dapur (S1/S2/S6/S13/S14) ----------------
// Wastafel + keran SATU-SATUNYA di video; meja SATU; teko SATU.
// Kucing tidur di ambang jendela bidang jauh (terlihat lewat lubang
// jendela dinding-dapur, union x -86..306 / y 142..1149).
const DapurSet: React.FC<{ f: number; warm?: boolean }> = ({ f, warm }) => (
  <>
    <Plate file="jendela-langit-pagi.jpg" z={800} haze />
    <Plate file="dinding-dapur.png" z={460} />
    <Plane z={800} cam={CamRef.cam}>
      <Img src={SC("kucing-tidur.png")} style={{ position: "absolute", left: 60, top: 1040, width: 150, height: 105 }} />
    </Plane>
    <FloorImg file="lantai-dapur.png" w={904} h={430} />
    <Plane z={260} cam={CamRef.cam}>
      <Img src={SC("rak-piring.png")} style={{ position: "absolute", left: 500, top: 620, width: 200, height: 205 }} />
    </Plane>
    {warm && <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse at 50% 30%, rgba(255,159,28,0.16) 0%, rgba(255,159,28,0.05) 70%)" }} />}
  </>
);
// Wastafel dirender SEBELUM figur (agar tidak menutupi torso mereka);
// meja dirender SETELAH figur (menutupi kaki yang berdiri di belakangnya).
const Wastafel: React.FC = () => (
  <Plane z={0} cam={CamRef.cam}>
    <Img src={SC("wastafel-keran.png")} style={{ position: "absolute", left: 230, top: 800, width: 260, height: 249 }} />
  </Plane>
);
const MejaDapur: React.FC<{ tekoAt?: { left: number; top: number } | null }> = ({ tekoAt = { left: 480, top: 920 } }) => (
  <Plane z={0} cam={CamRef.cam}>
    <Img src={SC("meja-makan.png")} style={{ position: "absolute", left: 170, top: 960, width: 380, height: 219 }} />
    {tekoAt && <Img src={SC("teko-teh.png")} style={{ position: "absolute", left: tekoAt.left, top: tekoAt.top, width: 110, height: 83 }} />}
    <Img src={SC("kursi.png")} style={{ position: "absolute", left: 110, top: 980, width: 130, height: 199 }} />
    <Img src={SC("kursi.png")} style={{ position: "absolute", left: 480, top: 980, width: 130, height: 199, transform: "scaleX(-1)" }} />
  </Plane>
);
const FgDapur: React.FC<{ f: number; opacity?: number }> = ({ f, opacity = 1 }) => (
  <Plane z={-280} cam={CamRef.cam}>
    <div style={{ position: "absolute", left: 520, top: -30, width: 200, height: 306, opacity, transform: `rotate(${Math.sin(f / 90) * 2}deg)`, transformOrigin: "50% 0%" }}>
      <Img src={SC("fg-tanaman-gantung.png")} style={{ width: 200, height: 306 }} />
    </div>
  </Plane>
);

// ---------------- set pieces: halaman + sumur (S3/S4/S5/S8/S10/S12) ----------------
// Sumur SATU-SATUNYA di video (pusat x=360); gayung SATU (dipakai bergiliran).
const HalamanSet: React.FC<{ f: number; golden?: boolean }> = ({ f, golden }) => (
  <>
    <Plate file="langit-halaman.jpg" z={800} haze />
    <Plate file="pagar-bambu.png" z={460} />
    <FloorImg file="tanah-halaman.png" w={874} h={430} />
    <Plane z={260} cam={CamRef.cam}>
      <Img src={SC("pohon-mangga.png")} style={{ position: "absolute", left: -20, top: 620, width: 480, height: 536, transform: `rotate(${Math.sin(f / 90) * 0.8}deg)`, transformOrigin: "50% 100%" }} />
    </Plane>
    {golden && <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse at 50% 30%, rgba(255,183,3,0.14) 0%, rgba(255,183,3,0.04) 70%)" }} />}
  </>
);
const Sumur: React.FC = () => (
  <Plane z={0} cam={CamRef.cam}>
    <Img src={SC("sumur-timba.png")} style={{ position: "absolute", left: 220, top: 861, width: 280, height: 323 }} />
  </Plane>
);
const FgHalaman: React.FC<{ f: number; opacity?: number }> = ({ f, opacity = 1 }) => (
  <Plane z={-280} cam={CamRef.cam}>
    <div style={{ position: "absolute", left: -20, top: -20, width: 260, height: 216, opacity, transform: `rotate(${Math.sin(f / 85) * 1.5}deg)`, transformOrigin: "50% 0%" }}>
      <Img src={SC("fg-dahan-mangga.png")} style={{ width: 260, height: 216 }} />
    </div>
  </Plane>
);
// Ayam kecil di bidang jauh (SVG, mematuk) — kehidupan latar halaman.
const Ayam: React.FC<{ x: number; y: number; f: number; z?: number }> = ({ x, y, f, z = 800 }) => (
  <Plane z={z} cam={CamRef.cam}>
    <svg viewBox="0 0 60 50" style={{ position: "absolute", left: x, top: y, width: 44, height: 37, transform: `rotate(${Math.max(0, Math.sin(f / 7)) * 14}deg)`, transformOrigin: "80% 90%" }}>
      <ellipse cx={28} cy={34} rx={20} ry={13} fill="#e8e0cc" stroke="#8b5e3c" strokeWidth={2} />
      <circle cx={46} cy={18} r={9} fill="#e8e0cc" stroke="#8b5e3c" strokeWidth={2} />
      <path d="M54 16 L62 19 L54 22 Z" fill="#e63946" />
      <path d="M44 8 Q46 2 50 8" stroke="#e63946" strokeWidth={3} fill="none" strokeLinecap="round" />
      <path d="M20 46 L18 50 M34 46 L36 50" stroke="#8b5e3c" strokeWidth={2.5} strokeLinecap="round" />
    </svg>
  </Plane>
);

// ---------------- set pieces: kamar mandi (S7) ----------------
const KamarMandiSet: React.FC<{ f: number }> = ({ f }) => (
  <>
    <Plate file="jendela-kecil.png" z={800} haze />
    <Plate file="dinding-biru.png" z={460} />
    <FloorImg file="lantai-kamar-mandi.png" w={1030} h={400} />
    <Plane z={260} cam={CamRef.cam}>
      <Img src={SC("rak-kamar-mandi.png")} style={{ position: "absolute", left: 440, top: 640, width: 240, height: 143 }} />
    </Plane>
  </>
);
const FgKamarMandi: React.FC<{ f: number }> = ({ f }) => (
  <Plane z={-280} cam={CamRef.cam}>
    <div style={{ position: "absolute", left: 540, top: -10, width: 160, height: 186, transform: `rotate(${Math.sin(f / 95) * 1.6}deg)`, transformOrigin: "50% 0%" }}>
      <Img src={SC("fg-handuk.png")} style={{ width: 160, height: 186 }} />
    </div>
  </Plane>
);

// ---------------- set pieces: panggung angka (S9/S11) ----------------
const PanggungSet: React.FC = () => (
  <>
    <Plane z={800} cam={CamRef.cam} haze>
      {[40, 130, 250, 380, 500, 590].map((x, i) => (
        <div key={i} style={{ position: "absolute", left: x, top: 880 - (i % 3) * 40, width: 90, height: 220, backgroundColor: i % 2 === 0 ? "#e8dcc3" : "#dccfb2", opacity: 0.75 }} />
      ))}
      <div style={{ position: "absolute", left: 0, top: 1080, width: 720, height: 200, backgroundColor: "#f5e6c8" }} />
    </Plane>
    <Plane z={60} cam={CamRef.cam}>
      <div style={{ position: "absolute", left: 0, top: 1050, width: 720, height: 230, backgroundColor: "#d9c9a8", borderTop: "4px solid #8b5e3c" }} />
    </Plane>
  </>
);

// ---------------- S1 — hook: keran mengalir, teks hook besar ----------------
const Shot1: React.FC<{ f: number }> = ({ f }) => {
  const titlePop = easeOut(seg(f, 0, 10)) + 0.12 * Math.sin(Math.PI * seg(f, 0, 10));
  const titleO = 1 - seg(f, 100, 113);
  return (
    <AbsoluteFill style={{ backgroundColor: "#fff3e0", overflow: "hidden" }}>
      <DapurSet f={f} />
      <Wastafel />
      <MejaDapur />
      <WaterStream x={353} y0={884} y1={968} f={f} />
      {/* gelas Anak terisi di bawah keran */}
      <Plane z={0} cam={CamRef.cam}>
        <Img src={SC("gelas-anak.png")} style={{ position: "absolute", left: 315, top: 950, width: 90, height: 130 }} />
      </Plane>
      <Steam x={522} y={884} f={f} o={0.5} />
      <Steam x={536} y={878} f={f + 9} s={0.8} o={0.4} />
      <FgDapur f={f} />
      {/* hook title — screen space, frame 1 = thumbnail */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 118, textAlign: "center", transform: `scale(${titlePop})`, transformOrigin: "50% 50%", opacity: titleO }}>
        <div style={{ display: "inline-block", backgroundColor: "rgba(255,243,224,0.94)", borderRadius: 18, padding: "14px 26px", boxShadow: "0 6px 18px rgba(60,35,10,0.30)" }}>
          <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 54, lineHeight: 1.1, color: "#3a2410", letterSpacing: 0.5 }}>
            BAGAIMANA JIKA<br />AIR BERSIH TAK PERNAH<br />MENGALIR DARI KERAN?
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ---------------- S2 — dapur pagi yang biasa: Ibu memasak, Anak meneguk, Ayah baca koran ----------------
const Shot2: React.FC<{ f: number }> = ({ f }) => {
  const breath = (f / 47) * Math.PI * 2;
  const drinkT = pulse(f, 221, 300);
  const foldT = easeInOut(seg(f, 260, 300));
  const ibu: FigState = {
    pose: basePose({
      head: blinkAt(f, 3) ? "blink" : "smile", breath,
      upperL: 20 + Math.sin(f / 9) * 6, foreL: 52 + Math.sin(f / 9) * 8,
      upperR: -16 - Math.sin(f / 9) * 5, foreR: -30,
      hipBob: Math.sin(f / 20) * 1.5,
    }), x: 500, y: floorY(0), z: 0,
  };
  const anak: FigState = {
    pose: basePose({
      head: blinkAt(f, 5) ? "blink" : drinkT > 0.4 ? "bliss" : "smile", breath: breath + 1.1,
      upperL: 12, foreL: 26,
      upperR: lerp(-15, -98, drinkT), foreR: lerp(-25, -14, drinkT),
      headRot: -6 * drinkT, headDy: -4 * drinkT,
      hipBob: Math.sin(f / 20 + 1) * 1.2,
    }), x: 250, y: floorY(0), z: 0,
  };
  const ayah: FigState = {
    pose: basePose({
      head: blinkAt(f, 7) ? "blink" : "smile", breath: breath + 2.2,
      upperL: 18, foreL: 42, upperR: -18, foreR: -42,
      headDy: 2 * foldT, hipBob: Math.sin(f / 20 + 2) * 1,
    }), x: 560, y: floorY(100), z: 100,
  };
  return (
    <AbsoluteFill style={{ backgroundColor: "#fff3e0", overflow: "hidden" }}>
      <DapurSet f={f} />
      <Wastafel />
      {/* D1: aliran air DI BELAKANG karakter (render sebelum <Figure>) —
          dulu di atas Anak dan membelah wajahnya. x=404 = sejajar aliran
          yang terlukis di sprite wastafel, jadi satu aliran utuh yang
          jatuh ke bak di samping Anak (Anak digeser ke x=250 agar keran
          tidak tertutup tubuhnya). */}
      <WaterStream x={404} y0={884} y1={968} f={f} />
      <Figure tag="ibu" st={ibu} />
      <Figure tag="anak" st={anak} propR={{ file: "gelas-anak.png", w: 62, h: 90 }} />
      <Figure tag="ayah" st={ayah} />
      {/* koran Ayah — dilipat ke bawah di akhir shot */}
      <Plane z={100} cam={CamRef.cam}>
        <div style={{ position: "absolute", left: 505, top: 905, width: 120, height: 92, backgroundColor: "#fff8ec", border: "3px solid #8b5e3c", borderRadius: 4, transform: `rotate(${-4 - 22 * foldT}deg)`, transformOrigin: "50% 100%", overflow: "hidden" }}>
          {[0, 1, 2, 3].map((i) => (
            <div key={i} style={{ position: "absolute", left: 10, top: 14 + i * 18, width: 100, height: 7, backgroundColor: "#8b8b8b", opacity: 0.7, borderRadius: 3 }} />
          ))}
          <div style={{ position: "absolute", left: 10, top: 68, width: 60, height: 16, backgroundColor: "#e63946", borderRadius: 3 }} />
        </div>
      </Plane>
      <MejaDapur />
      <Steam x={522} y={884} f={f} o={0.5} />
      <FgDapur f={f} />
    </AbsoluteFill>
  );
};

// ---------------- S3 — titik belok: halaman + sumur, tanpa keran ----------------
const Shot3: React.FC<{ f: number }> = ({ f }) => {
  const breath = (f / 47) * Math.PI * 2;
  const chipPop = easeOut(seg(f, 352, 372));
  const pullT = seg(f, 446, 532);
  const pull = Math.sin(f / 8) * (pullT > 0 && pullT < 1 ? 1 : 0);
  const bucketY = lerp(1050, 884, easeInOut(pullT));
  const point = easeInOut(seg(f, 532, 552));
  const ibu: FigState = {
    pose: basePose({
      head: blinkAt(f, 9) ? "blink" : "thinking", breath,
      upperL: 30, foreL: 100,
      upperR: lerp(-10, -34, pullT) - pull * 14, foreR: lerp(-24, -30, pullT) - pull * 10,
      headRot: -3, headDy: 2,
    }), x: 300, y: floorY(0), z: 0,
  };
  const anak: FigState = {
    pose: basePose({
      head: blinkAt(f, 11) ? "blink" : "surprised", breath: breath + 1.4,
      upperL: 12, foreL: 26,
      upperR: lerp(-10, -78, point), foreR: lerp(-24, -8, point),
      headDy: -2 * point, hipBob: Math.sin(f / 20 + 1) * 1.2,
    }), x: 560, y: floorY(100), z: 100,
  };
  return (
    <AbsoluteFill style={{ backgroundColor: "#4aa8e0", overflow: "hidden" }}>
      <HalamanSet f={f} />
      <Plane z={800} cam={CamRef.cam}>
        <div style={{ position: "absolute", left: 120 + Math.sin(f / 160) * 14, top: 150, width: 150, height: 44, borderRadius: "50%", background: "rgba(255,255,255,0.92)" }} />
        <div style={{ position: "absolute", left: 480 + Math.sin(f / 180 + 2) * 12, top: 260, width: 110, height: 34, borderRadius: "50%", background: "rgba(255,255,255,0.85)" }} />
      </Plane>
      <Sumur />
      {/* timba naik dari sumur saat Ibu menarik tali */}
      {pullT > 0 && (
        <Plane z={0} cam={CamRef.cam}>
          <div style={{ position: "absolute", left: 354, top: 868, width: 4, height: Math.max(0, bucketY - 868), backgroundColor: "#8b5e3c" }} />
          <div style={{ position: "absolute", left: 333, top: bucketY, width: 46, height: 40, backgroundColor: "#a67c52", border: "3px solid #5e3d24", borderRadius: "6px 6px 12px 12px" }} />
        </Plane>
      )}
      <Figure tag="ibu" st={ibu} />
      <Figure tag="anak" st={anak} />
      <Ayam x={560} y={1010} f={f} />
      <FgHalaman f={f} />
      <ChipCenter top={150} pop={chipPop} accent="#e63946">TANPA KERAN</ChipCenter>
    </AbsoluteFill>
  );
};

// ---------------- S4 — pagi: jalan ke sumur (walk-in-depth) ----------------
const Shot4: React.FC<{ f: number }> = ({ f }) => {
  const breath = (f / 47) * Math.PI * 2;
  const walkT = easeInOut(seg(f, 583, 716));
  const ibuX = lerp(150, 520, walkT), ibuZ = lerp(0, 300, walkT);
  const ibuY = floorY(ibuZ);
  const phase = ((ibuX - 150) / 34 + ibuZ / 68) * Math.PI;
  const wIbu = f < 716 ? walkAngles(phase) : restLegs;
  const anakX = lerp(200, 480, walkT), anakZ = lerp(50, 300, walkT);
  const anakY = floorY(anakZ);
  const phaseA = phase + 1.2;
  const wAnak = f < 716 ? walkAngles(phaseA) : restLegs;
  const arriving = f >= 716;
  const lowerT = easeInOut(seg(f, 730, 790));
  const bucketY = lerp(880, 1060, lowerT);
  const splash = seg(f, 790, 816);
  const ibu: FigState = {
    pose: basePose({
      head: blinkAt(f, 13) ? "blink" : arriving ? "determined" : "smile", breath,
      thighL: wIbu.thighL, shinL: wIbu.shinL, thighR: wIbu.thighR, shinR: wIbu.shinR,
      hipBob: wIbu.bob, upperL: 10, foreL: 55,
      upperR: arriving ? lerp(27, -52, lowerT) : 22 + Math.sin(phase) * 6,
      foreR: arriving ? lerp(-24, -34, lowerT) : -24,
      headRot: arriving ? 0 : 3 * Math.sin(f / 40),
    }), x: ibuX, y: ibuY, z: ibuZ,
  };
  const anak: FigState = {
    pose: basePose({
      head: blinkAt(f, 15) ? "blink" : "smile", breath: breath + 1.3,
      thighL: wAnak.thighL, shinL: wAnak.shinL, thighR: wAnak.thighR, shinR: wAnak.shinR,
      hipBob: wAnak.bob, upperL: -8, foreL: 0,
      upperR: -10 + Math.sin(phaseA) * 8, foreR: -24,
      headRot: 3 * Math.sin(f / 45),
    }), x: anakX, y: anakY, z: anakZ,
  };
  const henX = lerp(100, 620, seg(f, 600, 780));
  return (
    <AbsoluteFill style={{ backgroundColor: "#4aa8e0", overflow: "hidden" }}>
      <HalamanSet f={f} />
      <Sumur />
      {/* timba diturunkan ke lubang sumur + ceburan */}
      {arriving && (
        <Plane z={0} cam={CamRef.cam}>
          <div style={{ position: "absolute", left: 354, top: 868, width: 4, height: Math.max(0, bucketY - 868), backgroundColor: "#8b5e3c" }} />
          <div style={{ position: "absolute", left: 333, top: bucketY, width: 46, height: 40, backgroundColor: "#a67c52", border: "3px solid #5e3d24", borderRadius: "6px 6px 12px 12px", opacity: 1 - splash }} />
          {splash > 0 && (
            <>
              <div style={{ position: "absolute", left: 330, top: 1000, width: 60, height: 18, borderRadius: "50%", border: "3px solid rgba(74,168,224,0.9)", opacity: 0.9 * (1 - splash), transform: `scale(${1 + splash * 0.9})` }} />
              <div style={{ position: "absolute", left: 340, top: 1006, width: 40, height: 12, borderRadius: "50%", border: "2px solid rgba(74,168,224,0.7)", opacity: 0.7 * (1 - splash), transform: `scale(${1 + splash * 1.2})` }} />
            </>
          )}
        </Plane>
      )}
      <Figure tag="ibu" st={ibu} propR={{ file: "ember-ibu.png", w: 90, h: 89 }} />
      <Figure tag="anak" st={anak} propL={{ file: "ember.png", w: 70, h: 84 }} />
      <Ayam x={henX} y={1010} f={f} />
      <FgHalaman f={f} />
    </AbsoluteFill>
  );
};

// ---------------- S5 — tiga ember sehari (beat infografis #1, top-down) ----------------
const Shot5: React.FC<{ f: number }> = ({ f }) => {
  const pops = [easeOut(seg(f, 816, 891)), easeOut(seg(f, 891, 961)), easeOut(seg(f, 961, 1031))];
  const labels = ["MASAK", "MANDI", "CUCI"];
  const chipPop = easeOut(seg(f, 1031, 1054));
  return (
    <AbsoluteFill style={{ backgroundColor: "#b08968", overflow: "hidden" }}>
      <HalamanSet f={f} />
      {/* bayangan daun mangga bergerak pelan di atas lantai */}
      <Plane z={60} cam={CamRef.cam}>
        <div style={{ position: "absolute", left: 140 + Math.sin(f / 70) * 16, top: 900, width: 220, height: 70, borderRadius: "50%", background: "rgba(46,120,40,0.18)" }} />
        <div style={{ position: "absolute", left: 420 + Math.sin(f / 80 + 2) * 14, top: 1060, width: 180, height: 60, borderRadius: "50%", background: "rgba(46,120,40,0.15)" }} />
      </Plane>
      <Plane z={0} cam={CamRef.cam}>
        {pops.map((pop, i) => {
          const cx = 100 + i * 175;
          return (
            <div key={i} style={{ position: "absolute", left: cx, top: 950, transform: `scale(${Math.max(0.01, pop)})`, transformOrigin: "50% 100%", opacity: pop }}>
              <Img src={SC("ember.png")} style={{ width: 150, height: 180 }} />
              <div style={{ position: "absolute", left: 15, top: -58, width: 120, textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 30, color: "#3a2410", backgroundColor: "rgba(255,243,224,0.94)", border: "2px solid #8b5e3c", borderRadius: 8, padding: "4px 0" }}>
                {labels[i]}
              </div>
            </div>
          );
        })}
        <Img src={SC("gayung.png")} style={{ position: "absolute", left: 540, top: 1120, width: 150, height: 93, transform: "rotate(15deg)" }} />
      </Plane>
      <FgHalaman f={f} />
      {/* D5: chip dipendekkan jadi "1 HARI = 3 EMBER" (teks lama 38 karakter
          terpotong di kedua tepi frame pada dolly 1,27×) dan dipindah ke
          top=320 — langit kosong, jauh di atas zona karaoke. Barisan ember
          dirapatkan (jarak 200→175) agar CUCI masuk penuh dalam frame. */}
      <ChipCenter top={320} pop={chipPop} accent="#ffb703" size={26}>1 HARI = 3 EMBER</ChipCenter>
    </AbsoluteFill>
  );
};

// ---------------- S6 — siang: haus, gelas kosong (interrupt close-up) ----------------
const Shot6: React.FC<{ f: number }> = ({ f }) => {
  const breath = (f / 47) * Math.PI * 2;
  const liftT = easeInOut(seg(f, 1054, 1120));
  const pourT = seg(f, 1228, 1260);
  const closeO = seg(f, 1163, 1169) * (1 - seg(f, 1222, 1228));
  const anak: FigState = {
    pose: basePose({
      head: blinkAt(f, 17) ? "blink" : f >= 1163 ? "thinking" : "sad", breath: breath + 0.7,
      upperL: 12, foreL: 26,
      upperR: lerp(-12, -46, liftT), foreR: lerp(-24, -58, liftT),
      headRot: 8 * liftT, headDy: 6 * liftT,
      hipBob: Math.sin(f / 20 + 1) * 1.2,
    }), x: 360, y: floorY(0), z: 0,
  };
  const ibu: FigState = {
    pose: basePose({
      head: blinkAt(f, 19) ? "blink" : "thinking", breath: breath + 1.8,
      upperL: 16, foreL: 40,
      upperR: lerp(-12, -58, pourT), foreR: lerp(-26, -34, pourT),
      headDy: 2, hipBob: Math.sin(f / 20 + 2) * 1,
    }), x: 560, y: floorY(100), z: 100,
  };
  return (
    <AbsoluteFill style={{ backgroundColor: "#fff3e0", overflow: "hidden" }}>
      <DapurSet f={f} warm />
      <Wastafel />
      <Figure tag="ibu" st={ibu} />
      <Figure tag="anak" st={anak} />
      {/* gelas kosong (SVG) — diangkat Anak untuk dilihat isinya */}
      <Plane z={0} cam={CamRef.cam}>
        <div style={{ position: "absolute", left: lerp(320, 335, liftT), top: lerp(845, 800, liftT), transform: `rotate(${-18 * liftT}deg)`, transformOrigin: "50% 80%" }}>
          <EmptyGlassSvg w={90} h={126} />
        </div>
        {/* ember setengah di lantai dekat wastafel; Ibu menuang ke teko */}
        <Img src={SC("ember-setengah.png")} style={{ position: "absolute", left: 500, top: 1020, width: 150, height: 153, transform: `rotate(${-18 * pourT}deg)`, transformOrigin: "50% 100%" }} />
        {pourT > 0.1 && (
          <div style={{ position: "absolute", left: 606, top: 1030, width: 6, height: 46, background: "linear-gradient(180deg, rgba(74,168,224,0.9), rgba(74,168,224,0.3))", borderRadius: 3, transform: "rotate(28deg)", transformOrigin: "50% 0%", opacity: pourT }} />
        )}
        <Img src={SC("teko-teh.png")} style={{ position: "absolute", left: 610, top: 1050, width: 90, height: 68 }} />
      </Plane>
      <MejaDapur tekoAt={null} />
      {/* D6: interrupt kini reframe kamera sungguhan ke gelas yang diangkat
          Anak (kunci 1180/1215 di CAM_KEYS) — gelas tidak lagi melayang
          sebagai overlay raksasa, melainkan dipegang Anak. Label KOSONG
          di ruang layar atas (top 150), jauh di atas zona karaoke. */}
      {closeO > 0 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 150, display: "flex", justifyContent: "center", opacity: closeO }}>
          <Chip left={0} top={0} accent="#e63946" size={34} flow>KOSONG</Chip>
        </div>
      )}
      <FgDapur f={f} />
    </AbsoluteFill>
  );
};

// ---------------- S7 — mandi pakai gayung (over-shoulder) ----------------
const Shot7: React.FC<{ f: number }> = ({ f }) => {
  const breath = (f / 47) * Math.PI * 2;
  const scoopT = easeInOut(seg(f, 1289, 1340));
  const pourT = seg(f, 1397, 1440);
  const countT = seg(f, 1478, 1500);
  const pourPulse = pourT * (1 - pourT) * 4;
  const anak: FigState = {
    pose: basePose({
      flip: -1, sit: 1,
      head: blinkAt(f, 21) ? "blink" : pourT > 0.2 && pourT < 0.9 ? "bliss" : countT > 0.3 ? "smile" : "thinking", breath: breath + 0.5,
      upperL: 14, foreL: 30,
      upperR: scoopT < 1 ? lerp(-10, -55, scoopT) : lerp(-55, -118, pourT),
      foreR: scoopT < 1 ? lerp(-24, -42, scoopT) : lerp(-42, -12, pourT),
      headRot: pourT > 0.2 && pourT < 0.9 ? -5 : 3 * Math.sin(f / 45),
      headDy: pourT > 0.2 && pourT < 0.9 ? -3 : 0,
      hipBob: Math.sin(breath) * 1,
    }), x: 300, y: 1236, z: 0,
  };
  const ibu: FigState = {
    pose: basePose({
      head: blinkAt(f, 23) ? "blink" : "smile", breath: breath + 1.6,
      upperL: 12, foreL: 26,
      upperR: -82, foreR: -10,
      headDy: 1, hipBob: Math.sin(f / 20 + 2) * 1,
    }), x: 620, y: floorY(100), z: 100,
  };
  return (
    <AbsoluteFill style={{ backgroundColor: "#fff3e0", overflow: "hidden" }}>
      <KamarMandiSet f={f} />
      {/* bak + bangku + ember di samping bak (D3: ember di ujung KIRI bak,
          jauh dari kaki Ibu yang berdiri di kanan — dulu di x=560, tepat
          di bawah kaki Ibu sehingga ia berdiri di dalam ember) */}
      <Plane z={0} cam={CamRef.cam}>
        <Img src={SC("bak-mandi.png")} style={{ position: "absolute", left: 150, top: 911, width: 420, height: 273 }} />
        <Img src={SC("bangku-kecil.png")} style={{ position: "absolute", left: 240, top: 1096, width: 200, height: 88 }} />
        <Img src={SC("ember.png")} style={{ position: "absolute", left: 90, top: 1028, width: 130, height: 156 }} />
        {/* air terguyur dari gayung ke kepala Anak */}
        {pourPulse > 0.05 && (
          <>
            <div style={{ position: "absolute", left: 336, top: 830, width: 8, height: 120, background: "linear-gradient(180deg, rgba(74,168,224,0.85), rgba(74,168,224,0.2))", borderRadius: 4, opacity: pourPulse }} />
            {[0, 1, 2].map((i) => (
              <div key={i} style={{ position: "absolute", left: 322 + i * 14, top: 940 + ((f * 3 + i * 27) % 70), width: 6, height: 9, borderRadius: "50%", background: "rgba(74,168,224,0.85)", opacity: pourPulse }} />
            ))}
          </>
        )}
      </Plane>
      <Figure tag="anak" st={anak} propR={{ file: "gayung.png", w: 110, h: 68 }} />
      <Figure tag="ibu" st={ibu} />
      <FgKamarMandi f={f} />
    </AbsoluteFill>
  );
};

// ---------------- S8 — sore: antre di sumur (high angle, rima S2) ----------------
const Shot8: React.FC<{ f: number }> = ({ f }) => {
  const breath = (f / 47) * Math.PI * 2;
  const chatT = seg(f, 1646, 1720);
  const laughT = seg(f, 1680, 1700) * (1 - seg(f, 1710, 1720));
  const circleT = easeInOut(seg(f, 1720, 1789));
  const ibu: FigState = {
    pose: basePose({
      head: blinkAt(f, 25) ? "blink" : f >= 1740 ? "look" : "thinking", breath,
      upperL: 12, foreL: 50,
      upperR: -12 + Math.sin(f / 22) * 6 * chatT, foreR: -28,
      headRot: f >= 1740 ? -4 : 3 * Math.sin(f / 30) * chatT,
      hipBob: Math.sin(f / 20) * 1.2,
    }), x: 200, y: floorY(0), z: 0,
  };
  const t1: FigState = {
    pose: basePose({
      head: blinkAt(f, 27) ? "blink" : laughT > 0.4 ? "laugh" : "smile", breath: breath + 1.5,
      upperL: 10 + Math.sin(f / 18) * 10 * chatT, foreL: 24,
      upperR: -10 - Math.sin(f / 18 + 1) * 12 * chatT, foreR: -24,
      headRot: 4 * Math.sin(f / 40), headDy: 2 * laughT,
      squash: 1 + 0.02 * laughT * Math.abs(Math.sin(f / 5)),
    }), x: 380, y: floorY(0), z: 0,
  };
  const t2: FigState = {
    pose: basePose({
      flip: -1, head: blinkAt(f, 29) ? "blink" : "tired", breath: breath + 2.6,
      upperL: 8, foreL: 20, upperR: -8, foreR: -20,
      headRot: 7, headDy: 6, hipBob: Math.sin(breath + 2.6) * 0.8,
    }), x: 480, y: floorY(100), z: 100,
  };
  const anak: FigState = {
    pose: basePose({
      sit: 1, head: blinkAt(f, 31) ? "blink" : "thinking", breath: breath + 0.9,
      upperL: 14, foreL: 30,
      upperR: -30 + Math.sin(f / 6) * 6, foreR: -60 + Math.cos(f / 6) * 6,
      headRot: -4, headDy: 4, hipBob: Math.sin(breath + 0.9) * 1,
    }), x: 520, y: 1210, z: 150, // M5: DUDUK di batu — y menaruh pinggul
    // (sit=1, hip -140) ~21px di bawah permukaan batu (top layar ~1122),
    // hubungan yang sama seperti Anak duduk di bangku S7 (pinggul -19px
    // dari permukaan bangku, terbukti terbaca duduk) — kaki menjuntai
    // ke ~1225 dengan sandal merah terlihat penuh dalam frame.
    // y=1310 (percobaan pertama) terlalu rendah: pinggul 126px di bawah
    // batu dan kaki terpotong tepi bawah frame.
  };
  const henX = lerp(600, 200, seg(f, 1522, 1750));
  return (
    <AbsoluteFill style={{ backgroundColor: "#f5e6c8", overflow: "hidden" }}>
      <HalamanSet f={f} golden />
      <Sumur />
      <Plane z={0} cam={CamRef.cam}>
        {[120, 280, 440].map((x, i) => (
          <Img key={i} src={SC("ember.png")} style={{ position: "absolute", left: x, top: 1080, width: 110, height: 132 }} />
        ))}
        <Img src={SC("batu-duduk.png")} style={{ position: "absolute", left: 480, top: 1065, width: 180, height: 119 }} />
      </Plane>
      <Figure tag="ibu" st={ibu} propR={{ file: "ember-ibu.png", w: 90, h: 89 }} />
      <Figure tag="tetangga1" st={t1} />
      <Figure tag="tetangga2" st={t2} />
      <Figure tag="anak" st={anak} />
      {/* M5 (QA2): Anak DUDUK di batu — muka depan batu dilukis SESUDAH figur
          (pola oklusi yang sama seperti MejaDapur di dapur): kaki Anak yang
          terlipat sit=1 tertutup muka batu, hanya torso+kepala di atas
          permukaan batu yang terlihat = terbaca duduk. Tanpa ini kaki
          terlihat utuh di atas batu dan terbaca berdiri. Lingkaran yang
          digambar Anak dipindah ke lapisan depan ini agar tetap terlihat
          di tanah depan batu. */}
      <Plane z={0} cam={CamRef.cam}>
        <Img src={SC("batu-duduk.png")} style={{ position: "absolute", left: 480, top: 1065, width: 180, height: 119 }} />
        <svg viewBox="0 0 80 80" style={{ position: "absolute", left: 540, top: 1130, width: 80, height: 80, opacity: circleT }}>
          <circle cx={40} cy={40} r={30} fill="none" stroke="#6f4e37" strokeWidth={4} strokeDasharray={190} strokeDashoffset={190 * (1 - circleT)} strokeLinecap="round" />
        </svg>
      </Plane>
      <Ayam x={henX} y={1010} f={f} />
      <FgHalaman f={f} />
    </AbsoluteFill>
  );
};

// ---------------- S9 — angka dunia: menara gelas + 1 dari 4 (beat infografis #2) ----------------
const GlassBig: React.FC<{ x: number; y: number; lit: number; murky?: number; w?: number; h?: number; grey?: boolean }> = ({ x, y, lit, murky = 0, w = 90, h = 130, grey = false }) => (
  <div style={{ position: "absolute", left: x, top: y, width: w, height: h, border: "4px solid #3a2410", borderRadius: "10px 10px 22px 22px", backgroundColor: "rgba(255,255,255,0.35)", boxShadow: lit > 0.05 ? `0 0 ${26 * lit}px ${6 * lit}px rgba(255,183,3,0.8)` : undefined, overflow: "hidden" }}>
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: "72%", backgroundColor: grey ? "#a8a8a8" : "#4aa8e0", opacity: grey ? 1 : 1 - murky }} />
    {!grey && murky > 0 && <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: "72%", backgroundColor: "#8b5e3c", opacity: murky }} />}
    <div style={{ position: "absolute", left: Math.max(4, w * 0.09), top: h * 0.08, width: Math.max(4, w * 0.11), height: h * 0.54, backgroundColor: "rgba(255,255,255,0.7)", borderRadius: 5 }} />
  </div>
);
const Shot9: React.FC<{ f: number }> = ({ f }) => {
  const towerPop = easeOut(seg(f, 1789, 1830)) + 0.1 * Math.sin(Math.PI * seg(f, 1789, 1830));
  const jer1 = easeOut(seg(f, 1830, 1850)), jer2 = easeOut(seg(f, 1850, 1870));
  const rollT = easeOut(seg(f, 1898, 1998));
  const rollVal = (2.1 * rollT).toFixed(1).replace(".", ",");
  const lits = [0, 1, 2, 3].map((i) => seg(f, 1998 + i * 15, 2013 + i * 15));
  const murkT = easeInOut(seg(f, 2030, 2079));
  const labelPop = easeOut(seg(f, 2030, 2050));
  return (
    <AbsoluteFill style={{ backgroundColor: "#fff3e0", overflow: "hidden" }}>
      <PanggungSet />
      <Plane z={0} cam={CamRef.cam}>
        {/* jeriken di samping menara */}
        <div style={{ position: "absolute", left: 110, top: 800, width: 80, height: 110, backgroundColor: "#ffb703", border: "3px solid #8b5e3c", borderRadius: 10, transform: `scale(${Math.max(0.01, jer1)})`, transformOrigin: "50% 100%" }}>
          <div style={{ position: "absolute", left: 22, top: -14, width: 36, height: 16, backgroundColor: "#ffb703", border: "3px solid #8b5e3c", borderRadius: 8 }} />
        </div>
        <div style={{ position: "absolute", left: 530, top: 800, width: 80, height: 110, backgroundColor: "#2a9d8f", border: "3px solid #8b5e3c", borderRadius: 10, transform: `scale(${Math.max(0.01, jer2)})`, transformOrigin: "50% 100%" }}>
          <div style={{ position: "absolute", left: 22, top: -14, width: 36, height: 16, backgroundColor: "#2a9d8f", border: "3px solid #8b5e3c", borderRadius: 8 }} />
        </div>
        {/* menara gelas (sprite ekstra) */}
        <div style={{ position: "absolute", left: 230, top: 600, width: 260, height: 343, transform: `scale(${Math.max(0.01, towerPop)})`, transformOrigin: "50% 100%" }}>
          <Img src={SC("menara-gelas.png")} style={{ width: 260, height: 343 }} />
        </div>
        <GlassBig x={120} y={1000} lit={lits[0]} />
        <GlassBig x={250} y={1000} lit={lits[1]} />
        <GlassBig x={380} y={1000} lit={lits[2]} />
        <GlassBig x={510} y={1000} lit={lits[3]} murky={murkT} />
      </Plane>
      <ChipCenter top={880} pop={labelPop} accent="#e63946" size={26}>1 DARI 4 ORANG</ChipCenter>
      {/* DigitRoll — teks layar */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 170, textAlign: "center", opacity: seg(f, 1898, 1918) }}>
        <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 30, color: "#6f4e37", letterSpacing: 2 }}>DI SELURUH DUNIA</div>
        <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 78, lineHeight: 1.05, color: "#3a2410" }}>{rollVal} MILIAR</div>
        <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 30, color: "#6f4e37" }}>orang tanpa air minum aman</div>
        <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 24, color: "#8b8b8b" }}>WHO / UNICEF 2024</div>
      </div>
    </AbsoluteFill>
  );
};

// ---------------- S10 — 200 juta jam (beat infografis #3) ----------------
const Shot10: React.FC<{ f: number }> = ({ f }) => {
  const breath = (f / 47) * Math.PI * 2;
  const lap1 = easeInOut(seg(f, 2079, 2199));
  const lap2 = easeInOut(seg(f, 2199, 2276));
  const walking = f < 2276;
  const ibuX = lap2 > 0 ? lerp(520, 200, lap2) : lerp(200, 520, lap1);
  const dist = lap2 > 0 ? 320 + (520 - ibuX) : ibuX - 200;
  const phase = (dist / 34) * Math.PI;
  const w = walking ? walkAngles(phase) : restLegs;
  const jejakO = seg(f, 2079, 2200);
  const rollT = easeOut(seg(f, 2276, 2320));
  const rollVal = Math.round(200 * rollT);
  const chipPop = easeOut(seg(f, 2300, 2315));
  const minAngle = (f - 2276) * 9, hourAngle = (f - 2276) * 0.75;
  const ibu: FigState = {
    pose: basePose({
      flip: lap2 > 0 ? -1 : 1,
      head: blinkAt(f, 33) ? "blink" : "determined", breath,
      thighL: w.thighL, shinL: w.shinL, thighR: w.thighR, shinR: w.shinR,
      hipBob: w.bob, upperL: 10, foreL: 55,
      upperR: -10 + Math.sin(phase) * 8, foreR: -24,
    }), x: ibuX, y: floorY(0), z: 0,
  };
  const anak: FigState = {
    pose: basePose({
      head: blinkAt(f, 35) ? "blink" : "thinking", breath: breath + 1.2,
      upperL: 12, foreL: 26,
      upperR: -52 + Math.sin(f / 6) * 6, foreR: -38 + Math.cos(f / 6) * 5,
      headDy: 2,
    }), x: 600, y: floorY(150), z: 150,
  };
  return (
    <AbsoluteFill style={{ backgroundColor: "#4aa8e0", overflow: "hidden" }}>
      <HalamanSet f={f} />
      {/* jam dinding halaman — jarum berputar cepat di akhir shot */}
      <Plane z={460} cam={CamRef.cam}>
        <Img src={SC("jam-dinding-halaman.png")} style={{ position: "absolute", left: 60, top: 300, width: 180, height: 180 }} />
        <div style={{ position: "absolute", left: 148, top: 322, width: 4, height: 68, backgroundColor: "#3a2410", borderRadius: 2, transform: `rotate(${minAngle}deg)`, transformOrigin: "50% 100%" }} />
        <div style={{ position: "absolute", left: 147, top: 342, width: 6, height: 48, backgroundColor: "#3a2410", borderRadius: 3, transform: `rotate(${hourAngle}deg)`, transformOrigin: "50% 100%" }} />
        <div style={{ position: "absolute", left: 144, top: 384, width: 12, height: 12, borderRadius: "50%", backgroundColor: "#e63946" }} />
      </Plane>
      <Sumur />
      {/* jejak langkah Ibu (sprite ekstra) — muncul mengikuti putaran */}
      <Plane z={0} cam={CamRef.cam}>
        <Img src={SC("jejak-langkah.png")} style={{ position: "absolute", left: 260, top: 920, width: 200, height: 257, opacity: jejakO, transform: "rotate(-5deg)" }} />
      </Plane>
      {/* siluet perempuan-perempuan lain membawa ember di bidang jauh */}
      <Plane z={800} cam={CamRef.cam}>
        {[0, 1].map((i) => (
          <div key={i} style={{ position: "absolute", left: lerp(-80, 780, seg(f, 2100 + i * 60, 2320 + i * 60)), top: 980 + i * 40, width: 56, height: 104, borderRadius: "28px 28px 8px 8px", background: "rgba(30,30,40,0.4)", filter: "blur(2px)" }} />
        ))}
      </Plane>
      <Figure tag="ibu" st={ibu} propR={{ file: "ember-ibu.png", w: 90, h: 89 }} />
      <Figure tag="anak" st={anak} />
      <FgHalaman f={f} />
      {/* DigitRoll — teks layar */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 150, textAlign: "center", opacity: seg(f, 2276, 2290) }}>
        <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 78, lineHeight: 1.05, color: "#3a2410" }}>{rollVal} JUTA</div>
        <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 34, color: "#6f4e37" }}>JAM / HARI</div>
      </div>
      <ChipCenter top={340} pop={chipPop} accent="#ffb703" size={26}>≈ 22.800 TAHUN</ChipCenter>
    </AbsoluteFill>
  );
};

// ---------------- S11 — Indonesia: 36 persen (beat infografis #4) ----------------
const Shot11: React.FC<{ f: number }> = ({ f }) => {
  const galonPop = easeOut(seg(f, 2340, 2380));
  const rowPop = easeOut(seg(f, 2340, 2433)) + 0.08 * Math.sin(Math.PI * seg(f, 2340, 2433));
  const glowT = seg(f, 2433, 2480);
  const rollT = easeOut(seg(f, 2514, 2570));
  const rollVal = Math.round(36 * rollT);
  const chipPop = easeOut(seg(f, 2540, 2560));
  return (
    <AbsoluteFill style={{ backgroundColor: "#fff3e0", overflow: "hidden" }}>
      <PanggungSet />
      <Plane z={0} cam={CamRef.cam}>
        {/* galon isi ulang + jeriken kecil di belakang deretan gelas */}
        <div style={{ position: "absolute", left: 120, top: 780, width: 90, height: 150, backgroundColor: "#4aa8e0", border: "3px solid #2f7fb8", borderRadius: "14px 14px 10px 10px", transform: `scale(${Math.max(0.01, galonPop)})`, transformOrigin: "50% 100%" }}>
          <div style={{ position: "absolute", left: 30, top: -22, width: 30, height: 24, backgroundColor: "#2f7fb8", borderRadius: "6px 6px 0 0" }} />
          <div style={{ position: "absolute", left: 10, right: 10, top: 60, height: 40, backgroundColor: "rgba(255,255,255,0.35)", borderRadius: 8 }} />
        </div>
        <div style={{ position: "absolute", left: 520, top: 810, width: 80, height: 110, backgroundColor: "#ffb703", border: "3px solid #8b5e3c", borderRadius: 10, transform: `scale(${Math.max(0.01, galonPop)})`, transformOrigin: "50% 100%" }}>
          <div style={{ position: "absolute", left: 22, top: -14, width: 36, height: 16, backgroundColor: "#ffb703", border: "3px solid #8b5e3c", borderRadius: 8 }} />
        </div>
        {/* D7: sepuluh gelas digambar di kode — TEPAT 4 biru menyala + 6
            abu-abu meredup (36% ≈ 4/10). Sprite gelas-sepuluh.png ternyata
            berisi 6 biru + 4 abu-abu (60%), jadi tidak dipakai lagi;
            sorotan glow kini datang dari prop lit GlassBig. Barisan
            dirapatkan (x 70 + i*59) agar gelas tepi masuk frame saat
            push-in dolly 120. */}
        <div style={{ position: "absolute", left: 0, top: 960, transform: `scale(${Math.max(0.01, rowPop)})`, transformOrigin: "50% 100%" }}>
          {Array.from({ length: 10 }, (_, i) => (
            <GlassBig key={i} x={70 + i * 59} y={0} w={54} h={84} lit={i < 4 ? glowT : 0} grey={i >= 4} />
          ))}
        </div>
      </Plane>
      {/* DigitRoll — teks layar */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 170, textAlign: "center", opacity: seg(f, 2514, 2530) }}>
        <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 78, lineHeight: 1.05, color: "#3a2410" }}>{rollVal}%</div>
        <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 30, color: "#6f4e37" }}>RUMAH TANGGA INDONESIA</div>
      </div>
      {/* D7: chip dipindah ke top=440 — celah terukur ±96px dari bawah label
          "RUMAH TANGGA INDONESIA" (dulu top=340 sehingga chip menutupi
          setengah bawah label). */}
      <ChipCenter top={440} pop={chipPop} accent="#2a9d8f" size={26}>AIR MINUM AMAN — KEMENKES 2025</ChipCenter>
    </AbsoluteFill>
  );
};

// ---------------- S12 — satu hari terasa panjang (dutch tilt) ----------------
const Shot12: React.FC<{ f: number }> = ({ f }) => {
  const breath = (f / 47 / 1.5) * Math.PI * 2;
  const standT = easeInOut(seg(f, 2774, 2819));
  const sit = 1 - standT;
  const anak: FigState = {
    pose: basePose({
      sit,
      head: blinkAt(f, 37) ? "blink" : f < 2684 ? "tired" : f < 2774 ? "thinking" : "smile", breath,
      upperL: 12, foreL: 30,
      upperR: -12 + Math.sin(f / 24) * 4, foreR: -28,
      headRot: f >= 2684 && f < 2774 ? -8 : 2, headDy: f >= 2684 && f < 2774 ? -6 : 4,
      hipBob: Math.sin(breath) * 0.8,
      squash: 1 + 0.03 * standT,
    }), x: 300, y: lerp(1236, 1184, standT), z: 0,
  };
  const ibu: FigState = {
    pose: basePose({
      head: blinkAt(f, 39) ? "blink" : "smile", breath: breath + 1.4,
      upperL: 12, foreL: 26,
      upperR: -40 + Math.sin(f / 25) * 8, foreR: -30,
      headDy: 1, hipBob: Math.sin(f / 20 + 1) * 1,
    }), x: 600, y: floorY(150), z: 150,
  };
  return (
    <AbsoluteFill style={{ backgroundColor: "#f5e6c8", overflow: "hidden" }}>
      <HalamanSet f={f} golden />
      <Plane z={0} cam={CamRef.cam}>
        <Img src={SC("bangku-kecil.png")} style={{ position: "absolute", left: 260, top: 1096, width: 200, height: 88 }} />
        <Img src={SC("ember.png")} style={{ position: "absolute", left: 480, top: 1052, width: 110, height: 132 }} />
        <Img src={SC("gayung.png")} style={{ position: "absolute", left: 520, top: 1120, width: 150, height: 93, transform: "rotate(20deg)" }} />
      </Plane>
      <Figure tag="anak" st={anak} />
      <Figure tag="ibu" st={ibu} />
      <Ayam x={180} y={1010} f={f} />
      <FgHalaman f={f} />
    </AbsoluteFill>
  );
};

// ---------------- S13 — pulang ke hari ini: keran mengalir + close-up Anak ----------------
const Shot13: React.FC<{ f: number }> = ({ f }) => {
  const breath = (f / 47) * Math.PI * 2;
  const drinkT = pulse(f, 2908, 2976);
  const fgO = 1 - seg(f, 2957, 2976) + seg(f, 3034, 3055);
  const toastT = easeInOut(seg(f, 2908, 2960));
  const anak: FigState = {
    pose: basePose({
      head: blinkAt(f, 41) ? "blink" : f >= 3000 ? "happy" : f >= 2976 ? "surprised" : drinkT > 0.4 ? "bliss" : "smile", breath,
      upperL: 12, foreL: 26,
      upperR: lerp(-15, -98, drinkT), foreR: lerp(-25, -14, drinkT),
      headRot: -6 * drinkT, headDy: -4 * drinkT,
      hipBob: Math.sin(f / 20 + 1) * 1.2,
    }), x: 360, y: floorY(0), z: 0,
  };
  const ibu: FigState = {
    pose: basePose({
      head: blinkAt(f, 43) ? "blink" : f >= 2976 ? "happy" : "smile", breath: breath + 1.1,
      upperL: 12, foreL: 26,
      upperR: -58, foreR: -30,
      hipBob: Math.sin(f / 20) * 1.5,
    }), x: 300, y: floorY(0), z: 0,
  };
  const ayah: FigState = {
    pose: basePose({
      head: blinkAt(f, 45) ? "blink" : "happy", breath: breath + 2.2,
      upperL: 14, foreL: 30,
      upperR: lerp(-14, -100, toastT), foreR: lerp(-24, -12, toastT),
      headDy: 2, hipBob: Math.sin(f / 20 + 2) * 1,
    }), x: 560, y: floorY(100), z: 100,
  };
  return (
    <AbsoluteFill style={{ backgroundColor: "#fff3e0", overflow: "hidden" }}>
      <DapurSet f={f} />
      <Wastafel />
      {/* D1: aliran air DI BELAKANG karakter (render sebelum <Figure>) —
          dulu jatuh di tengah torso Anak pada medium shot. Tetap di-fade
          out saat push-in close-up (f2840→2880). */}
      <WaterStream x={353} y0={884} y1={968} f={f} o={0.9 * (1 - seg(f, 2840, 2880))} />
      <Figure tag="ibu" st={ibu} />
      <Figure tag="anak" st={anak} propR={{ file: "gelas-anak.png", w: 62, h: 90 }} />
      <Figure tag="ayah" st={ayah} />
      <MejaDapur />
      <Steam x={522} y={884} f={f} o={0.5} />
      <FgDapur f={f} opacity={fgO} />
    </AbsoluteFill>
  );
};

// ---------------- S14 — penutup: dua gelas + close-up Ibu + pertanyaan syukur ----------------
const Shot14: React.FC<{ f: number }> = ({ f }) => {
  const breath = (f / 47) * Math.PI * 2;
  const chipPop = easeOut(seg(f, 3055, 3075));
  const waving = f >= 3121 && f < 3196;
  const fgO = 1 - seg(f, 3176, 3196);
  const ibuX = lerp(300, 355, easeInOut(seg(f, 3176, 3196)));
  const ibu: FigState = {
    pose: basePose({
      head: blinkAt(f, 47) ? "blink" : f >= 3196 ? "bliss" : "smile", breath,
      upperL: 12, foreL: 26,
      upperR: -58, foreR: -30,
      hipBob: Math.sin(f / 20) * 1.5,
    }), x: ibuX, y: floorY(0), z: 0,
  };
  const anak: FigState = {
    pose: basePose({
      head: blinkAt(f, 49) ? "blink" : "smile", breath: breath + 1.1,
      upperL: 12, foreL: 26,
      upperR: waving ? -60 + Math.sin(f / 5) * 25 : -14, foreR: waving ? -20 : -24,
      headRot: 2, hipBob: Math.sin(f / 20 + 1) * 1.2,
    }), x: 360, y: floorY(0), z: 0,
  };
  const ayah: FigState = {
    pose: basePose({
      head: blinkAt(f, 51) ? "blink" : "smile", breath: breath + 2.2,
      upperL: 14, foreL: 30,
      upperR: -82, foreR: -10,
      hipBob: Math.sin(f / 20 + 2) * 1,
    }), x: 560, y: floorY(150), z: 150,
  };
  return (
    <AbsoluteFill style={{ backgroundColor: "#fff3e0", overflow: "hidden" }}>
      <DapurSet f={f} />
      <Wastafel />
      {/* D1: aliran air DI BELAKANG karakter (render sebelum <Figure>) —
          dulu tampak samar di wajah pada f~3080. Tetap di-fade out saat
          close-up (f3070→3110). */}
      <WaterStream x={353} y0={884} y1={968} f={f} o={0.7 * (1 - seg(f, 3070, 3110))} />
      <Figure tag="ibu" st={ibu} />
      <Figure tag="anak" st={anak} />
      <Figure tag="ayah" st={ayah} />
      <MejaDapur />
      {/* dua gelas berdampingan di meja: air keran vs ember sumur */}
      <Plane z={0} cam={CamRef.cam}>
        <Img src={SC("gelas-anak.png")} style={{ position: "absolute", left: 250, top: 900, width: 90, height: 130 }} />
        <Img src={SC("ember.png")} style={{ position: "absolute", left: 480, top: 1020, width: 130, height: 156 }} />
        {/* label chip AIR KERAN / EMBER SUMUR DIHAPUS (stillgate f3080/f3140):
            chip di bidang z=0 membesar 5,5× saat close-up dan menabrak
            pita karaoke bahkan pada framing lebar — kontras dua wadah
            sudah terbaca tanpa label */}
      </Plane>
      <FgDapur f={f} opacity={fgO} />
      {/* teks penutup — screen space, muncul saat close-up Ibu */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 150, textAlign: "center", opacity: seg(f, 3196, 3210) }}>
        <div style={{ display: "inline-block", backgroundColor: "rgba(255,243,224,0.94)", borderRadius: 18, padding: "12px 24px", boxShadow: "0 6px 18px rgba(60,35,10,0.30)" }}>
          <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 48, lineHeight: 1.1, color: "#3a2410" }}>HAL KECIL APA<br />YANG BARU TERASA MEWAH?</div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ---------------- karaoke (screen space, MarginV 340, kata aktif pil gelap) ----------------
const Karaoke: React.FC<{ f: number }> = ({ f }) => {
  let line: (typeof KARAOKE)[number] | null = null;
  for (let i = 0; i < KARAOKE.length; i++) {
    const ln = KARAOKE[i];
    const next = KARAOKE[i + 1];
    const lastE = ln.words[ln.words.length - 1].e;
    const end = next ? next.start - 2 : lastE + 12;
    if (f >= ln.start - 2 && f <= end) { line = ln; break; }
  }
  if (!line) return null;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 340, display: "flex", justifyContent: "center", padding: "0 60px" }}>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "0 10px" }}>
        {line.words.map((wd, i) => {
          const active = f >= wd.s && f < wd.e;
          return (
            <span key={i} style={{
              fontFamily: FONT, fontWeight: 700, fontSize: 40, lineHeight: 1.35,
              color: "#fff", padding: "2px 12px", borderRadius: 10,
              border: `2px solid ${active ? "#ffb703" : "transparent"}`,
              backgroundColor: active ? "rgba(8,11,16,0.94)" : "transparent",
              textShadow: active ? "none" : "0 2px 0 rgba(16,24,32,0.9), 0 0 10px rgba(16,24,32,0.55)",
              boxShadow: active ? "0 4px 14px rgba(0,0,0,0.35)" : undefined,
              transform: active ? "scale(1.06)" : undefined,
            }}>{wd.w}</span>
          );
        })}
      </div>
    </div>
  );
};

// ---------------- main ----------------
export const Syukur2Video: React.FC = () => {
  useFont();
  const f = useCurrentFrame();
  const cam = camAt(CAM_KEYS, f);
  CamRef.cam = cam;
  const shotIdx = LF.reduce((acc, start, i) => (f >= start ? i : acc), 0);
  // S12 dutch tilt ±5° — satu-satunya shot miring (ketukan hari terasa panjang)
  const tiltIn = easeInOut(seg(f, 2590, 2650));
  const tiltOut = easeInOut(seg(f, 2759, 2819));
  const tilt = f >= 2590 && f < 2819 ? -5 * tiltIn * (1 - tiltOut) : 0;
  const shots = [
    <Shot1 key={1} f={f} />, <Shot2 key={2} f={f} />, <Shot3 key={3} f={f} />,
    <Shot4 key={4} f={f} />, <Shot5 key={5} f={f} />, <Shot6 key={6} f={f} />,
    <Shot7 key={7} f={f} />, <Shot8 key={8} f={f} />, <Shot9 key={9} f={f} />,
    <Shot10 key={10} f={f} />, <Shot11 key={11} f={f} />, <Shot12 key={12} f={f} />,
    <Shot13 key={13} f={f} />, <Shot14 key={14} f={f} />,
  ];
  return (
    <AbsoluteFill style={{ backgroundColor: "#fff3e0", overflow: "hidden" }}>
      <div style={{ position: "absolute", inset: 0, transform: `rotate(${tilt.toFixed(2)}deg) scale(${(1 + 0.15 * Math.abs(tilt) / 5).toFixed(3)})`, transformOrigin: "50% 50%" }}>
        {shots[shotIdx]}
      </div>
      <Karaoke f={f} />
    </AbsoluteFill>
  );
};
