// Kopi720 — "Bagaimana Jika Kopi Tidak Pernah Ditemukan?"
// What If Sejarah, RHYTHMop Shorts 9:16, 720x1280 @30fps, TOTAL 3425
// (114,18 dtk, terukur — BUKAN estimasi 3024). Method v9 DIGITAL 2D ART
// (flat bersih, cel shading lembut, tepi bersih — TANPA tekstur kertas /
// tepi sobek / kardus). Boneka chibi v6/v8 (kepala 42,7%), set
// multiplane v7 di rig CameraStage (diimpor dari hiduptest2, bukan
// ditulis ulang), naskah shot-by-shot v10 (production-kopi/SCRIPT.md).
// SILENT — audio + subtitle karaoke (.ass) di-mux/dibakar saat rakit;
// komposisi ini TIDAK menampilkan subtitle dan TIDAK memuat <Audio>.
// Sprite: public/kopi/ (190 file, geometri terukur di ./parts.ts).
import React, { useEffect, useState } from "react";
import { AbsoluteFill, Img, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import { CAM_NEUTRAL, CamKey, CamState, Plane, camAt, floorY, kz, screenToPlane } from "../hiduptest2/CameraStage";
import { PARTS, HEAD_ASP, GOAT } from "./parts";

export const KOPI_TOTAL = 3425;
// LINE_FRAMES terukur (script_data.py): 1 shot = 1 baris narasi.
const LF = [0, 86, 274, 592, 789, 975, 1174, 1439, 1694, 1943, 2249, 2556, 2845, 3143];

// ---------------- font (Baloo 2, pola Kertas.tsx) ----------------
const useFont = () => {
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender("kopi font"));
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
const CAM_KEYS: CamKey[] = [
  { f: 0, x: 0, y: 0, dolly: 0, focusZ: 0, blurDiv: 90 },
  { f: 86, x: 0, y: 0, dolly: 120, focusZ: 0, blurDiv: 90 },
  { f: 86, x: -40, y: -30, dolly: 0, focusZ: 0, blurDiv: 90 },
  { f: 167, x: 120, y: -30, dolly: 40, focusZ: 0, blurDiv: 90 },
  { f: 274, x: 120, y: -30, dolly: 40, focusZ: 0, blurDiv: 90 },
  { f: 274, x: -120, y: 0, dolly: 0, focusZ: 0, blurDiv: 90 },
  { f: 512, x: 40, y: 0, dolly: 100, focusZ: 0, blurDiv: 90 },
  { f: 592, x: 40, y: 0, dolly: 100, focusZ: 0, blurDiv: 90 },
  { f: 592, x: 0, y: 20, dolly: 200, focusZ: 0, blurDiv: 60 },
  { f: 673, x: 0, y: 180, dolly: 573, focusZ: 0, blurDiv: 30 },
  { f: 789, x: 0, y: 0, dolly: 0, focusZ: 0, blurDiv: 90 },
  { f: 789, x: -100, y: 0, dolly: 0, focusZ: 0, blurDiv: 90 },
  { f: 975, x: 60, y: 0, dolly: 100, focusZ: 0, blurDiv: 90 },
  { f: 975, x: 0, y: 10, dolly: 0, focusZ: 0, blurDiv: 90 },
  { f: 1174, x: 0, y: 40, dolly: 150, focusZ: 0, blurDiv: 60 },
  { f: 1174, x: -60, y: 0, dolly: 0, focusZ: 0, blurDiv: 90 },
  { f: 1439, x: 0, y: 0, dolly: 120, focusZ: 0, blurDiv: 90 },
  { f: 1439, x: 0, y: 0, dolly: 60, focusZ: 0, blurDiv: 60 },
  { f: 1694, x: 0, y: 20, dolly: 150, focusZ: 0, blurDiv: 60 },
  { f: 1694, x: 0, y: 0, dolly: 0, focusZ: 0, blurDiv: 90 },
  { f: 1943, x: 80, y: 0, dolly: 60, focusZ: 0, blurDiv: 90 },
  { f: 1943, x: -40, y: 0, dolly: 0, focusZ: 0, blurDiv: 90 },
  { f: 2082, x: 0, y: 0, dolly: 100, focusZ: 0, blurDiv: 90 },
  { f: 2249, x: 0, y: 10, dolly: 180, focusZ: 0, blurDiv: 60 },
  { f: 2249, x: -40, y: -30, dolly: 0, focusZ: 0, blurDiv: 90 },
  { f: 2556, x: 120, y: -30, dolly: 40, focusZ: 0, blurDiv: 90 },
  { f: 2556, x: 0, y: -60, dolly: 0, focusZ: 0, blurDiv: 90 },
  { f: 2845, x: 0, y: -40, dolly: 150, focusZ: 0, blurDiv: 60 },
  { f: 2845, x: 0, y: 0, dolly: 0, focusZ: 0, blurDiv: 90 },
  { f: 3143, x: 0, y: 10, dolly: 120, focusZ: 0, blurDiv: 60 },
  { f: 3143, x: 0, y: 0, dolly: 0, focusZ: 0, blurDiv: 90 },
  { f: 3331, x: 0, y: 180, dolly: 573, focusZ: 0, blurDiv: 30 },
  { f: 3425, x: 10, y: 14, dolly: 268, focusZ: 0, blurDiv: 38 },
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

const SC = (n: string) => staticFile(`kopi/${n}`);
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

// Lebar torso per karakter: torso-finlandia adalah sweter lebar
// berlengan (asp ~1,9) — tanpa skala ini badannya 295px, menutupi meja.
const TORSO_W_SCALE: Partial<Record<Tag, number>> = { finlandia: 0.68 };

const Upper: React.FC<{ tag: Tag; pose: Pose; staff?: boolean; basket?: boolean; noArms?: boolean }> = ({ tag, pose, staff, basket, noArms }) => {
  const P = PARTS[tag];
  const torsoW = TORSO_H * P.to.asp * (TORSO_W_SCALE[tag] ?? 1);
  const breathPx = 1.4 * Math.sin(pose.breath);
  const hipY = lerp(HIP_STAND, HIP_SIT, pose.sit) + pose.hipBob;
  const torsoTop = hipY + 28 - TORSO_H;
  const shoulderY = torsoTop + 26;
  const shoulderX = torsoW * 0.36;
  const uaW = UA_L * P.ua.asp, faW = FA_L * P.fa.asp;
  const headAsp = (HEAD_ASP[tag] as unknown as Record<string, number>)[pose.head] ?? 0.9;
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
      {basket && (
        <Img src={SC("keranjang-buah.png")} style={{ position: "absolute", left: -shoulderX - 62, top: shoulderY + 96, width: 80, height: 66, transform: `rotate(${Math.sin(pose.breath) * 2}deg)` }} />
      )}
      {staff && (
        <Img src={SC("tongkat-gembala.png")} style={{ position: "absolute", left: shoulderX + 6, top: shoulderY - 118, width: 42, height: 196, transform: `rotate(${-pose.upperR * 0.4 + 6}deg)`, transformOrigin: "50% 78%" }} />
      )}
      <div style={{ position: "absolute", left: pose.headDx, top: torsoTop + 2 + pose.headDy + breathPx, width: headW, height: HEAD_H, transform: `translate(${-0.5 * headW}px, ${-HEAD_H + 8}px) rotate(${pose.headRot}deg)`, transformOrigin: "50% 92%" }}>
        <Img src={SC(`head-${tag}-${pose.head}.png`)} style={{ width: headW, height: HEAD_H }} />
      </div>
    </div>
  );
};

const Shadow: React.FC<{ x: number; y: number; w: number; o: number }> = ({ x, y, w, o }) => (
  <div style={{ position: "absolute", left: x - w / 2, top: y - w * 0.055, width: w, height: w * 0.11, borderRadius: "50%", background: "radial-gradient(ellipse at center, rgba(40,26,10,0.55) 0%, rgba(40,26,10,0) 68%)", opacity: o }} />
);

type FigState = { pose: Pose; x: number; y: number; z: number };
const Figure: React.FC<{ tag: Tag; st: FigState; parts?: "full" | "legs" | "upper"; staff?: boolean; basket?: boolean; noArms?: boolean }> = ({ tag, st, parts = "full", staff, basket, noArms }) => {
  const k = kz(st.z);
  return (
    <Plane z={st.z} cam={CamRef.cam} soft>
      {parts !== "upper" && <Shadow x={st.x} y={st.y + 6} w={122 * k} o={lerp(0.24, 0.13, clamp01(st.z / 460))} />}
      <div style={{ position: "absolute", left: st.x, top: st.y, width: 0, height: 0, transform: `scale(${k})`, transformOrigin: "0 0" }}>
        {(parts === "full" || parts === "legs") && <Legs tag={tag} pose={st.pose} />}
        {(parts === "full" || parts === "upper") && <Upper tag={tag} pose={st.pose} staff={staff} basket={basket} noArms={noArms} />}
      </div>
    </Plane>
  );
};

// ---------------- goat (quadruped; body faces LEFT, head at bell end) ----------------
const Goat: React.FC<{ x: number; y: number; z: number; f: number; happy: boolean; jump: number; walk?: number }> = ({ x, y, z, f, happy, jump, walk = 0 }) => {
  const k = kz(z);
  const bw = 210 * k, bh = bw / GOAT.body.asp;
  const legH = 62 * k, legW = legH * GOAT.k1.asp;
  const bobY = -jump * 26 * k;
  const tuck = jump * 22;
  const headH = 82 * k, headW = headH * GOAT.head_neutral.asp;
  return (
    <Plane z={z} cam={CamRef.cam} soft>
      <Shadow x={x} y={y + 6} w={150 * k} o={0.2 - jump * 0.08} />
      <div style={{ position: "absolute", left: x, top: y + bobY, width: 0, height: 0, transform: `scale(${k})`, transformOrigin: "0 0" }}>
        <div style={{ transform: `scaleY(${1 + jump * 0.04})`, transformOrigin: "50% 100%" }}>
          {[0.14, 0.36, 0.62, 0.84].map((fx, i) => {
            const sw = Math.sin(f / 6 + i * 1.7 + walk) * (6 + jump * 10);
            return (
              <div key={i} style={{ position: "absolute", left: -bw / 2 + fx * bw, top: bh - 14, width: 0, height: 0, transform: `rotate(${sw - tuck * (i % 2 === 0 ? 1 : 0.4)}deg)`, transformOrigin: "0 0" }}>
                <div style={{ position: "absolute", left: -GOAT.k1.piv * legW, top: -2, width: legW, height: legH, overflow: "hidden" }}>
                  <Img src={SC(`kaki-kambing-${i + 1}.png`)} style={{ position: "absolute", left: (-GOAT.k1.bx0 / GOAT.k1.bw) * legW, top: (-GOAT.k1.by0 / GOAT.k1.bh) * legH, width: legW / GOAT.k1.bw, height: legH / GOAT.k1.bh }} />
                </div>
              </div>
            );
          })}
          <div style={{ position: "absolute", left: -bw / 2, top: 0, width: bw, height: bh, overflow: "hidden" }}>
            <Img src={SC("body-kambing.png")} style={{ position: "absolute", left: (-GOAT.body.bx0 / GOAT.body.bw) * bw, top: (-GOAT.body.by0 / GOAT.body.bh) * bh, width: bw / GOAT.body.bw, height: bh / GOAT.body.bh }} />
          </div>
          <div style={{ position: "absolute", left: -bw / 2 - headW * 0.42, top: -headH * 0.52 + Math.sin(f / 9) * 2, width: headW, height: headH, transform: `rotate(${happy ? -6 : 4}deg)`, transformOrigin: "80% 80%" }}>
            <Img src={SC(happy ? "head-kambing-a-happy.png" : "head-kambing-a-neutral.png")} style={{ width: headW, height: headH }} />
          </div>
        </div>
      </div>
    </Plane>
  );
};

// ---------------- shared bits ----------------
// Info chip (gaya detektor chip_overlap.py: fill navy gelap,
// border 2px aksen). Chip bertumpuk WAJIB berjarak >=96px (CHIP_STACK_GAP).
// `flow` = chip mengalir di dalam wadah flex (untuk chip terpusat) —
// tanpa ini, Chip yang absolute di dalam wrapper lebar-nol akan
// terlempar ke tepi (cacat stillgate ronde 1: chip "SEKOLAH..." terpotong).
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
// Floor plate: bottom bleed di y=1300, lebar 1060 (TIDAK di-stretch).
// URUTAN GAMBAR: lantai WAJIB sebelum bidang mid-set (z=260) — kalau
// tidak, lantai menutupi konter/semak/rak (cacat stillgate ronde 1).
// `top` = tepi jauh lantai; S5 memakai 1040 agar lubang pintu biara
// (y 879) terlihat di atas garis rumput.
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

// ---------------- set pieces: kedai modern (S1/S2/S14) ----------------
const Counter: React.FC<{ desat?: boolean }> = ({ desat }) => (
  <Plane z={260} cam={CamRef.cam} extraFilter={desat ? DESAT : undefined}>
    <Img src={SC("konter-kayu.png")} style={{ position: "absolute", left: -10, top: 900, width: 740, height: 283 }} />
  </Plane>
);
const FgDaun: React.FC<{ f: number; opacity?: number }> = ({ f, opacity = 1 }) => (
  <Plane z={-280} cam={CamRef.cam}>
    <div style={{ position: "absolute", left: 500, top: -30, width: 200, height: 303, opacity, transform: `rotate(${Math.sin(f / 90) * 2}deg)`, transformOrigin: "50% 0%" }}>
      <Img src={SC("fg-daun-jendela.png")} style={{ width: 200, height: 303 }} />
    </div>
  </Plane>
);
const MejaDepan: React.FC<{ desat?: boolean }> = ({ desat }) => (
  <Plane z={0} cam={CamRef.cam} extraFilter={desat ? DESAT : undefined}>
    <Img src={SC("meja-depan.png")} style={{ position: "absolute", left: 170, top: 950, width: 380, height: 247 }} />
  </Plane>
);

// ---------------- S1 — hook: kedai modern pagi, cangkir kosong ----------------
const Shot1: React.FC<{ f: number }> = ({ f }) => {
  const breath = (f / 47) * Math.PI * 2;
  const wipe = Math.sin(f / 12);
  const barista: FigState = {
    pose: basePose({
      head: blinkAt(f, 3) ? "blink" : "smile", breath,
      upperL: 14 + wipe * 6, foreL: 62 + wipe * 10,
      upperR: -14 - wipe * 6, foreR: -62 - wipe * 10,
      hipBob: Math.sin(f / 20) * 1.5,
    }), x: 600, y: floorY(60), z: 60,
  };
  const steamO = 0.55 * (1 - seg(f, 36, 72));
  const titlePop = easeOut(seg(f, 0, 10)) + 0.12 * Math.sin(Math.PI * seg(f, 0, 10));
  return (
    <AbsoluteFill style={{ backgroundColor: "#fff3e0", overflow: "hidden" }}>
      <Plate file="jendela-langit-pagi.jpg" z={800} haze />
      <Plate file="dinding-kedai.png" z={460} />
      {/* lantai SEBELUM konter (kalau tidak, lantai menutupi konter);
          barista berdiri DI DEPAN konter (z=60) agar kepala + torso +
          lengan pengusapnya terlihat, bukan cuma kepala mengintip */}
      <FloorImg file="lantai-kedai.png" h={430} />
      <Counter />
      <Figure tag="barista" st={barista} />
      <MejaDepan />
      <Plane z={0} cam={CamRef.cam}>
        {/* cangkir duduk DI ATAS permukaan meja (bukan melayang):
            permukaan meja ~y 997 -> top 900 */}
        <Img src={SC("cangkir-kosong.png")} style={{ position: "absolute", left: 305, top: 900, width: 110, height: 97 }} />
        <Steam x={348} y={848} f={f} o={steamO} />
        <Steam x={362} y={842} f={f + 9} s={0.8} o={steamO * 0.8} />
      </Plane>
      <FgDaun f={f} />
      {/* hook title — screen space, frame 0 = thumbnail */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 118, textAlign: "center", transform: `scale(${titlePop})`, transformOrigin: "50% 50%" }}>
        <div style={{ display: "inline-block", backgroundColor: "rgba(255,243,224,0.94)", borderRadius: 18, padding: "14px 26px", boxShadow: "0 6px 18px rgba(60,35,10,0.30)" }}>
          <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 56, lineHeight: 1.08, color: "#3a2410", letterSpacing: 0.5 }}>
            BAYANGKAN<br />PAGI TANPA KOPI?
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ---------------- S2 — dunia tanpa kopi: ruangan sepi, pelanggan tidur ----------------
const Shot2: React.FC<{ f: number }> = ({ f }) => {
  const breath = (f / 47) * Math.PI * 2;
  const yawn = pulse(f, 150, 200);
  const barista: FigState = {
    pose: basePose({
      head: blinkAt(f, 5) ? "blink" : "sleepy", breath,
      upperL: 12, foreL: 30,
      upperR: lerp(-12, -95, yawn), foreR: lerp(-28, -60, yawn),
      headDy: 4 * yawn, headRot: 3 * yawn,
    }), x: 600, y: floorY(60), z: 60,
  };
  const sleeper: FigState = {
    pose: basePose({
      flip: -1, sit: 1, head: "sleepy", breath: breath + 1.2,
      upperL: 30, foreL: 108, upperR: -30, foreR: -108,
      headDy: 18, headRot: 18, hipBob: Math.sin(breath) * 1.2,
    }), x: 300, y: 1150, z: 0,
  };
  const zzz = (i: number) => {
    const cyc = ((f + i * 22) % 66) / 66;
    return { opacity: cyc < 0.7 ? 0.9 * (1 - cyc / 0.7) : 0, y: -cyc * 70, s: 0.7 + cyc * 0.6 };
  };
  return (
    <AbsoluteFill style={{ backgroundColor: "#e8ddcb", overflow: "hidden" }}>
      <Plate file="jendela-langit-pagi.jpg" z={800} haze desat />
      <Plate file="dinding-kedai.png" z={460} desat />
      <FloorImg file="lantai-kedai.png" h={430} desat />
      <Counter desat />
      <Plane z={0} cam={CamRef.cam} extraFilter={DESAT}>
        {[110, 320, 530].map((x, i) => (
          <Img key={i} src={SC("kursi-kosong.png")} style={{ position: "absolute", left: x, top: 1000 + (i % 2) * 12, width: 120, height: 187, transform: `scaleX(${i === 1 ? -1 : 1})` }} />
        ))}
      </Plane>
      <Figure tag="barista" st={barista} />
      {/* pelanggan tidur DUDUK DI BELAKANG meja (figur utuh sebelum
          meja, jadi meja menutupi pangkuannya — bukan duduk DI ATAS meja) */}
      <Figure tag="pelanggan" st={sleeper} />
      <MejaDepan desat />
      <Plane z={0} cam={CamRef.cam}>
        {[0, 1, 2].map((i) => {
          const z = zzz(i);
          return (
            <div key={i} style={{ position: "absolute", left: 350 + i * 14, top: 760 + z.y, fontFamily: FONT, fontWeight: 700, fontSize: 34 * z.s, color: "#6f4e37", opacity: z.opacity, transform: `rotate(${8 + i * 4}deg)` }}>
              Z
            </div>
          );
        })}
      </Plane>
      <FgDaun f={f} />
    </AbsoluteFill>
  );
};

// ---------------- S3 — Kaldi & kambing di padang Ethiopia ----------------
const Shot3: React.FC<{ f: number }> = ({ f }) => {
  const breath = (f / 47) * Math.PI * 2;
  const walkT = easeInOut(seg(f, 274, 450));
  const kx = lerp(80, 380, walkT);
  const phase = ((kx - 80) / 34) * Math.PI;
  const walking = f < 450;
  const w = walking ? walkAngles(phase) : restLegs;
  const point = easeInOut(seg(f, 450, 480));
  const jumpA = pulse(f, 360, 450), jumpB = pulse(f, 390, 478);
  const kaldi: FigState = {
    pose: basePose({
      head: blinkAt(f, 7) ? "blink" : f >= 450 ? "surprise" : "thinking", breath,
      thighL: w.thighL, shinL: w.shinL, thighR: w.thighR, shinR: w.shinR,
      hipBob: w.bob, upperL: 12 + Math.sin(phase) * 8, foreL: 26,
      upperR: lerp(-10, -78, point), foreR: lerp(-24, -8, point),
      headRot: walking ? 6 * pulse(f, 300, 330) - 5 * pulse(f, 380, 410) : -4,
      headDx: walking ? 3 * pulse(f, 300, 330) : 0,
    }), x: kx, y: 1184, z: 0,
  };
  const birdX = (off: number) => lerp(-120, 840, seg(f, 300 + off, 520 + off));
  return (
    <AbsoluteFill style={{ backgroundColor: "#4aa8e0", overflow: "hidden" }}>
      <Plate file="langit-ethiopia.jpg" z={800} haze />
      <Plane z={800} cam={CamRef.cam}>
        {[0, 1].map((i) => (
          <svg key={i} viewBox="0 0 60 24" style={{ position: "absolute", left: birdX(i * 90) - 30, top: 210 + i * 70, width: 44, height: 18, opacity: 0.85 }}>
            <path d="M4 16 Q15 4 30 14 Q45 4 56 16" stroke="#2b2b2b" strokeWidth={3.5} fill="none" strokeLinecap="round" />
          </svg>
        ))}
        <div style={{ position: "absolute", left: 120 + Math.sin(f / 160) * 14, top: 150, width: 150, height: 44, borderRadius: "50%", background: "rgba(255,255,255,0.92)" }} />
        <div style={{ position: "absolute", left: 480 + Math.sin(f / 180 + 2) * 12, top: 260, width: 110, height: 34, borderRadius: "50%", background: "rgba(255,255,255,0.85)" }} />
      </Plane>
      <Plate file="bukit-hijau.png" z={460} />
      <FloorImg file="padang-rumput.png" h={484} />
      <Plane z={260} cam={CamRef.cam}>
        <Img src={SC("semak-kopi.png")} style={{ position: "absolute", left: 280, top: 880, width: 300, height: 276, transform: `rotate(${Math.sin(f / 70) * 0.8}deg)`, transformOrigin: "50% 100%" }} />
      </Plane>
      <Goat x={500} y={floorY(150)} z={150} f={f} happy={f > 400} jump={jumpA} walk={phase} />
      <Goat x={590} y={floorY(120)} z={120} f={f + 6} happy={f > 420} jump={jumpB} walk={phase + 2} />
      <Figure tag="kaldi" st={kaldi} staff />
    </AbsoluteFill>
  );
};

// ---------------- S4 — Kaldi mencoba buah: ECU tangan -> close-up wajah ----------------
const Shot4: React.FC<{ f: number }> = ({ f }) => {
  const breath = (f / 47) * Math.PI * 2;
  const reach = easeInOut(seg(f, 592, 640));
  const chewing = f >= 673 && f < 720;
  const energized = f >= 720;
  const chewBob = chewing ? Math.sin(f / 3) * 3 : 0;
  const kaldi: FigState = {
    pose: basePose({
      head: blinkAt(f, 9) ? "blink" : energized ? "happy" : chewing ? "happy" : "thinking", breath: breath * (energized ? 1.6 : 1),
      upperL: 12, foreL: 26,
      upperR: energized ? -125 : lerp(-10, -118, reach),
      foreR: energized ? -12 : lerp(-24, -14, reach),
      headRot: energized ? 4 : -8 * (1 - seg(f, 660, 700)),
      headDy: chewBob + (energized ? 2 : 0),
      squash: energized ? 1 + 0.04 * Math.sin(Math.PI * seg(f, 720, 745)) : 1,
    }), x: 360, y: 1184, z: 0,
  };
  // fg okluder (dahan) harus hilang sebelum dolly melewati 420
  const fgO = 1 - seg(f, 615, 640) + seg(f, 708, 740);
  return (
    <AbsoluteFill style={{ backgroundColor: "#4aa8e0", overflow: "hidden" }}>
      <Plate file="langit-ethiopia.jpg" z={800} haze />
      <Plate file="bukit-hijau.png" z={460} />
      <FloorImg file="padang-rumput.png" h={484} />
      <Plane z={260} cam={CamRef.cam}>
        <Img src={SC("semak-kopi.png")} style={{ position: "absolute", left: 280, top: 880, width: 300, height: 276 }} />
      </Plane>
      <Figure tag="kaldi" st={kaldi} staff={energized} />
      <Plane z={0} cam={CamRef.cam}>
        <Img src={SC("dahan-buah.png")} style={{ position: "absolute", left: 470, top: 560, width: 200, height: 290, transform: `rotate(${Math.sin(f / 80) * 1.2}deg)`, transformOrigin: "50% 0%", opacity: 1 - seg(f, 700, 740) }} />
      </Plane>
      <Plane z={-280} cam={CamRef.cam}>
        <div style={{ position: "absolute", left: 520, top: -20, width: 160, height: 386, opacity: fgO, transform: `rotate(${Math.sin(f / 85) * 1.5}deg)`, transformOrigin: "50% 0%" }}>
          <Img src={SC("fg-dahan.png")} style={{ width: 160, height: 386 }} />
        </div>
      </Plane>
    </AbsoluteFill>
  );
};

// ---------------- S5 — legenda: jalan ke biara ----------------
const Shot5: React.FC<{ f: number }> = ({ f }) => {
  const breath = (f / 47) * Math.PI * 2;
  const walkT = easeInOut(seg(f, 789, 940));
  const kx = lerp(150, 520, walkT);
  const kzNow = lerp(0, 300, walkT);
  const ky = floorY(kzNow);
  const phase = ((kx - 150) / 34 + kzNow / 68) * Math.PI;
  const w = f < 940 ? walkAngles(phase) : restLegs;
  const arriving = f >= 940;
  const knock = arriving ? Math.max(0, Math.sin((f - 920) / 3.5)) * (1 - seg(f, 960, 975)) : 0;
  const doorOpen = seg(f, 900, 960);
  const kaldi: FigState = {
    pose: basePose({
      head: blinkAt(f, 11) ? "blink" : arriving ? "determined" : "smile", breath,
      thighL: w.thighL, shinL: w.shinL, thighR: w.thighR, shinR: w.shinR,
      hipBob: w.bob, upperL: 10, foreL: 55,
      upperR: arriving ? -10 - 62 * knock : -10 + Math.sin(phase) * 8,
      foreR: arriving ? -24 - 10 * knock : -24,
      headRot: arriving ? 0 : 3 * Math.sin(f / 40),
    }), x: kx, y: ky, z: kzNow,
  };
  const goatZ = Math.min(300, kzNow + 150);
  const chipPop = easeOut(seg(f, 800, 816));
  return (
    <AbsoluteFill style={{ backgroundColor: "#4aa8e0", overflow: "hidden" }}>
      <Plate file="langit-ethiopia.jpg" z={800} haze />
      <Plane z={460} cam={CamRef.cam}>
        <Img src={SC("biara-batu.png")} style={{ position: "absolute", left: -100, top: -177, width: 920, height: 1635 }} />
        {/* daun pintu biara di atas lubang pintu gelap (x 0,497-0,805 /
            y 0,646-1,0 citra) — terbuka sedikit di akhir shot */}
        <div style={{ position: "absolute", left: 357, top: 879, width: 150, height: 411, transform: `scaleX(${1 - 0.45 * doorOpen})`, transformOrigin: "0 50%" }}>
          <Img src={SC("pintu-biara.png")} style={{ width: 150, height: 411 }} />
        </div>
      </Plane>
      {/* lantai top 1040: lubang pintu (y 879) terlihat; kaki Kaldi
          (y 1036) mendarat tepat di garis rumput */}
      <FloorImg file="padang-rumput.png" h={484} top={1040} />
      <Goat x={kx - 130} y={floorY(goatZ)} z={goatZ} f={f} happy={false} jump={Math.max(0, Math.sin(f / 12)) * 0.35} walk={phase + 1} />
      <Figure tag="kaldi" st={kaldi} staff basket />
      {/* chip LEGENDA di bidang z=0 (tajam + selalu dalam frame,
          bukan di dinding yang blur dan terpotong saat dolly) */}
      <ChipCenter top={150} pop={chipPop} accent="#e63946">LEGENDA</ChipCenter>
    </AbsoluteFill>
  );
};

// ---------------- S6 — Sufi begadang (satu-satunya adegan malam) ----------------
const Shot6: React.FC<{ f: number }> = ({ f }) => {
  const breath = (f / 47) * Math.PI * 2;
  const pour = seg(f, 975, 1040);
  const sip = f >= 1040 && f < 1100;
  const pray = f >= 1100;
  const sufi: FigState = {
    pose: basePose({
      flip: -1, sit: 1,
      head: blinkAt(f, 13) ? "blink" : pray ? "calm" : sip ? "surprise" : "thinking", breath: breath + 0.8,
      upperL: 16, foreL: 42,
      upperR: pour < 1 ? lerp(-12, -72, easeInOut(pour)) : sip ? -58 : -14,
      foreR: pour < 1 ? lerp(-24, -30, easeInOut(pour)) : sip ? -95 : -30,
      headDy: pray ? 8 * easeInOut(seg(f, 1100, 1140)) : sip ? -2 : 0,
      headRot: pray ? 6 * easeInOut(seg(f, 1100, 1140)) : 0,
      hipBob: Math.sin(breath) * 1,
    }), x: 360, y: 1150, z: 0,
  };
  const sufi2: FigState = {
    pose: basePose({
      flip: 1, sit: 1, head: "calm", breath: breath + 2.4,
      upperL: 8, foreL: 20, upperR: -8, foreR: -20,
      headDy: 6, hipBob: Math.sin(breath + 2.4) * 1,
    }), x: 540, y: floorY(150), z: 150,
  };
  const flame = 0.75 + 0.25 * Math.sin(f / 5) * Math.sin(f / 11);
  return (
    <AbsoluteFill style={{ backgroundColor: "#1d3557", overflow: "hidden" }}>
      <Plate file="jendela-bulan.png" z={800} haze />
      <Plate file="dinding-masjid.png" z={460} />
      <FloorImg file="karpet-merah.png" w={1060} h={600} />
      <Plane z={260} cam={CamRef.cam}>
        <Img src={SC("rak-buku.png")} style={{ position: "absolute", left: 60, top: 700, width: 200, height: 188 }} />
      </Plane>
      <Figure tag="sufi" st={sufi2} parts="full" />
      <Figure tag="sufi" st={sufi} parts="legs" />
      <Figure tag="sufi" st={sufi} parts="upper" />
      <Plane z={0} cam={CamRef.cam}>
        <Img src={SC("meja-rendah.png")} style={{ position: "absolute", left: 200, top: 980, width: 320, height: 162 }} />
        <Img src={SC("lampu-minyak.png")} style={{ position: "absolute", left: 470, top: 872, width: 90, height: 126 }} />
        <div style={{ position: "absolute", left: 440, top: 800, width: 150, height: 150, borderRadius: "50%", background: "radial-gradient(circle, rgba(255,183,3,0.55) 0%, rgba(255,183,3,0) 70%)", opacity: flame }} />
        <Img src={SC("teko-kecil.png")} style={{ position: "absolute", left: 250 + pour * 40, top: 900 - pour * 8, width: 110, height: 81, transform: `rotate(${-18 * pour}deg)`, transformOrigin: "80% 80%" }} />
        <Img src={SC("cangkir-sufi.png")} style={{ position: "absolute", left: 300, top: 930, width: 90, height: 66 }} />
        {pour > 0.15 && pour < 1 && (
          <div style={{ position: "absolute", left: 340, top: 928, width: 5, height: 34, background: "linear-gradient(#8b5e3c, #6f4e37)", borderRadius: 3, opacity: 0.9 }} />
        )}
        <Steam x={338} y={892} f={f} o={0.5} />
        <Steam x={352} y={886} f={f + 11} s={0.8} o={0.4} />
      </Plane>
      {/* cahaya lampu hangat di wajah & tangan — malam tetap hangat */}
      <Plane z={0} cam={CamRef.cam}>
        <div style={{ position: "absolute", left: 180, top: 620, width: 380, height: 420, borderRadius: "50%", background: "radial-gradient(ellipse at center, rgba(255,183,3,0.20) 0%, rgba(255,183,3,0) 65%)" }} />
      </Plane>
      <Plane z={-280} cam={CamRef.cam}>
        <div style={{ position: "absolute", left: -20, top: -10, width: 220, height: 241, opacity: 0.95, transform: `rotate(${Math.sin(f / 100) * 1.2}deg)`, transformOrigin: "50% 0%" }}>
          <Img src={SC("fg-tirai.png")} style={{ width: 220, height: 241 }} />
        </div>
      </Plane>
    </AbsoluteFill>
  );
};

// ---------------- S7 — kedai Mekkah lahir ----------------
const MekkahSet: React.FC<{ desat?: boolean }> = ({ desat }) => (
  <>
    <Plate file="jalan-mekkah.jpg" z={800} haze desat={desat} />
    <Plate file="dinding-moor.png" z={460} desat={desat} />
    <FloorImg file="lantai-kedai-mekkah.png" h={420} desat={desat} />
    <Plane z={260} cam={CamRef.cam} extraFilter={desat ? DESAT : undefined}>
      <Img src={SC("rak-rempah.png")} style={{ position: "absolute", left: 540, top: 640, width: 160, height: 202 }} />
    </Plane>
    <Plane z={0} cam={CamRef.cam} extraFilter={desat ? DESAT : undefined}>
      {[140, 330, 540].map((x, i) => (
        <Img key={i} src={SC("bantal-lantai.png")} style={{ position: "absolute", left: x, top: 1080 + (i % 2) * 8, width: 130, height: 93 }} />
      ))}
    </Plane>
  </>
);
const MekkahTable: React.FC<{ f: number; desat?: boolean; boardTilt?: number; emptyBoard?: boolean; cups?: boolean }> = ({ f, desat, boardTilt = 0, emptyBoard = false, cups = true }) => (
  <Plane z={0} cam={CamRef.cam} extraFilter={desat ? DESAT : undefined}>
    <Img src={SC("meja-bundar.png")} style={{ position: "absolute", left: 210, top: 960, width: 300, height: 214 }} />
    {emptyBoard ? (
      <div style={{ position: "absolute", left: 275, top: 905, width: 170, height: 148, backgroundColor: "#f5e6c8", border: "3px solid #8b5e3c", borderRadius: 6, overflow: "hidden", transform: "perspective(500px) rotateX(58deg)", transformOrigin: "50% 100%" }}>
        {Array.from({ length: 8 }).map((_, r) => Array.from({ length: 8 }).map((_, c) => (
          <div key={`${r}-${c}`} style={{ position: "absolute", left: c * 21.25, top: r * 18.5, width: 21.25, height: 18.5, backgroundColor: (r + c) % 2 === 0 ? "#f5e6c8" : "#8b5e3c" }} />
        )))}
      </div>
    ) : (
      <Img src={SC("papan-catur.png")} style={{ position: "absolute", left: 275, top: 905, width: 170, height: 148, transform: `rotate(${boardTilt}deg)`, transformOrigin: "50% 50%" }} />
    )}
    {cups && (
      <>
        <Img src={SC("cangkir-mekkah-1.png")} style={{ position: "absolute", left: 225, top: 940, width: 70, height: 51 }} />
        <Img src={SC("cangkir-mekkah-2.png")} style={{ position: "absolute", left: 440, top: 940, width: 70, height: 51 }} />
        <Steam x={252} y={912} f={f} s={0.7} o={0.4} />
        <Steam x={467} y={912} f={f + 8} s={0.7} o={0.4} />
      </>
    )}
  </Plane>
);
const MekkahFg: React.FC<{ f: number }> = ({ f }) => (
  <Plane z={-280} cam={CamRef.cam}>
    <div style={{ position: "absolute", left: 480, top: -20, width: 230, height: 269, opacity: 0.95, transform: `rotate(${Math.sin(f / 95) * 1.4}deg)`, transformOrigin: "50% 0%" }}>
      <Img src={SC("fg-tirai-mekkah.png")} style={{ width: 230, height: 269 }} />
    </div>
  </Plane>
);

const Shot7: React.FC<{ f: number }> = ({ f }) => {
  const breath = (f / 47) * Math.PI * 2;
  const movePiece = easeInOut(seg(f, 1260, 1330));
  const laugh = f >= 1330;
  const sufi: FigState = {
    pose: basePose({
      sit: 1, head: blinkAt(f, 15) ? "blink" : "smile", breath,
      upperL: 14, foreL: 30, upperR: -14 + 6 * Math.sin(f / 25), foreR: -30,
      headRot: 4 * Math.sin(f / 45), headDy: laugh ? 2 * Math.abs(Math.sin(f / 6)) : 0,
    }), x: 300, y: 1120, z: 0,
  };
  const p1: FigState = {
    pose: basePose({
      flip: 1, sit: 1, head: blinkAt(f, 17) ? "blink" : "thinking", breath: breath + 1.5,
      upperL: 10, foreL: 24,
      upperR: lerp(-10, -52, movePiece), foreR: lerp(-24, -38, movePiece),
      headDy: 3 * movePiece,
    }), x: 180, y: 1120, z: 0,
  };
  const p2: FigState = {
    pose: basePose({
      flip: -1, sit: 1,
      head: blinkAt(f, 19) ? "blink" : laugh ? "laugh" : "neutral", breath: breath + 3,
      upperL: laugh ? 34 : 10, foreL: laugh ? 60 : 24,
      upperR: -10, foreR: -24,
      headRot: laugh ? 5 : 0,
      headDy: laugh ? 3 * Math.abs(Math.sin(f / 5)) : 0,
      squash: laugh ? 1 + 0.03 * Math.abs(Math.sin(f / 5)) : 1,
    }), x: 480, y: 1120, z: 0,
  };
  const musisi: FigState = {
    pose: basePose({
      flip: -1, sit: 1, head: blinkAt(f, 21) ? "blink" : "smile", breath: breath + 0.9,
      upperL: 22, foreL: 46 + Math.sin(f / 4) * 8,
      upperR: -18, foreR: -40 - Math.sin(f / 4) * 8,
      headRot: 3 * Math.sin(f / 50),
    }), x: 620, y: floorY(200), z: 200,
  };
  const chipPop = easeOut(seg(f, 1180, 1200));
  return (
    <AbsoluteFill style={{ backgroundColor: "#f5e6c8", overflow: "hidden" }}>
      <MekkahSet />
      <Figure tag="musisi" st={musisi} />
      <Plane z={200} cam={CamRef.cam}>
        <Img src={SC("oud.png")} style={{ position: "absolute", left: 585, top: 950, width: 60, height: 126, transform: `rotate(${-12 + Math.sin(f / 4) * 2}deg)`, transformOrigin: "50% 50%" }} />
      </Plane>
      <Figure tag="sufi" st={sufi} parts="legs" />
      <Figure tag="pengunjung1" st={p1} parts="legs" />
      <Figure tag="pengunjung2" st={p2} parts="legs" />
      <MekkahTable f={f} />
      <Figure tag="sufi" st={sufi} parts="upper" />
      <Figure tag="pengunjung1" st={p1} parts="upper" />
      <Figure tag="pengunjung2" st={p2} parts="upper" />
      <MekkahFg f={f} />
      <ChipCenter top={130} pop={chipPop} accent="#2a9d8f">SEKOLAH KEBIJAKSANAAN</ChipCenter>
    </AbsoluteFill>
  );
};

// ---------------- S8 — larangan 1511 (dutch tilt) ----------------
const Shot8: React.FC<{ f: number }> = ({ f }) => {
  const breath = (f / 47) * Math.PI * 2;
  const enterT = easeInOut(seg(f, 1439, 1520));
  const gx = lerp(660, 580, enterT);
  const stop = easeInOut(seg(f, 1520, 1580));
  const bow = easeInOut(seg(f, 1580, 1650));
  const sufi: FigState = {
    pose: basePose({
      sit: 1, head: blinkAt(f, 23) ? "blink" : f >= 1600 ? "determined" : "sad", breath,
      upperL: 14, foreL: 26, upperR: -14, foreR: -26,
      headDy: lerp(6, -2, seg(f, 1600, 1660)), headRot: lerp(4, 0, seg(f, 1600, 1660)),
    }), x: 300, y: 1120, z: 0,
  };
  const p1: FigState = {
    pose: basePose({
      flip: 1, sit: 1, head: blinkAt(f, 25) ? "blink" : "sad", breath: breath + 1.5,
      upperL: 10, foreL: 24, upperR: -10, foreR: -24,
      headDy: 10 * bow, headRot: 9 * bow,
    }), x: 180, y: 1120, z: 0,
  };
  const p2: FigState = {
    pose: basePose({
      flip: -1, sit: 1, head: blinkAt(f, 27) ? "blink" : "sad", breath: breath + 3,
      upperL: 10, foreL: 24, upperR: -10, foreR: -24,
      headDy: 10 * bow, headRot: -9 * bow,
    }), x: 480, y: 1120, z: 0,
  };
  const guardWalk = enterT < 1 ? walkAngles(enterT * 6) : restLegs;
  const guard: FigState = {
    pose: basePose({
      flip: -1, head: blinkAt(f, 29) ? "blink" : "stern", breath: breath + 1,
      thighL: guardWalk.thighL, shinL: guardWalk.shinL, thighR: guardWalk.thighR, shinR: guardWalk.shinR,
      hipBob: guardWalk.bob,
      upperL: 10, foreL: 24,
      upperR: lerp(-10, -88, stop), foreR: lerp(-24, -8, stop),
    }), x: gx, y: floorY(100), z: 100,
  };
  const chipPop = easeOut(seg(f, 1445, 1465));
  return (
    <AbsoluteFill style={{ backgroundColor: "#f5e6c8", overflow: "hidden" }}>
      <MekkahSet />
      <Figure tag="sufi" st={sufi} parts="legs" />
      <Figure tag="pengunjung1" st={p1} parts="legs" />
      <Figure tag="pengunjung2" st={p2} parts="legs" />
      <MekkahTable f={f} boardTilt={-8} />
      <Figure tag="sufi" st={sufi} parts="upper" />
      <Figure tag="pengunjung1" st={p1} parts="upper" />
      <Figure tag="pengunjung2" st={p2} parts="upper" />
      <Figure tag="penjaga" st={guard} />
      {/* cahaya menyempit — vignette lembut dari bidang depan */}
      <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse at 50% 55%, rgba(0,0,0,0) 42%, rgba(30,10,5,0.38) 100%)" }} />
      <MekkahFg f={f} />
      <ChipCenter top={240} pop={chipPop} accent="#e63946">1511</ChipCenter>
    </AbsoluteFill>
  );
};

// ---------------- S9 — peta laut ke Eropa (beat infografis #1) ----------------
const Ship: React.FC<{ x: number; y: number; s: number; f: number }> = ({ x, y, s, f }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ellipse cx={0} cy={26} rx={34} ry={6} fill="#2b4a5e" opacity={0.35} />
    <path d="M-32 8 Q0 26 32 8 L26 22 Q0 30 -26 22 Z" fill="#8b5e3c" stroke="#5e3d24" strokeWidth={2} />
    <rect x={-2} y={-34} width={4} height={44} fill="#5e3d24" />
    <path d="M2 -32 L2 -2 L26 -2 Z" fill="#fff8ec" stroke="#d9c9a8" strokeWidth={1.5} />
    <path d="M-2 -26 L-2 -2 L-22 -2 Z" fill="#ffe9b8" stroke="#d9c9a8" strokeWidth={1.5} />
    <path d="M2 -36 L26 -31 L2 -26 Z" fill="#e63946" />
    <rect x={-12} y={2} width={16} height={12} rx={3} fill="#a67c52" stroke="#5e3d24" strokeWidth={1.5} />
    <path d="M-12 2 Q-4 -4 4 2" stroke="#5e3d24" strokeWidth={1.5} fill="none" />
  </g>
);
const Shot9: React.FC<{ f: number }> = ({ f }) => {
  const drawT = easeInOut(seg(f, 1694, 1787));
  const sailT = easeInOut(seg(f, 1787, 1888));
  const chipPop = easeOut(seg(f, 1888, 1908));
  // rute Venesia (180,900) -> London (520,320), bezier kuadratik
  const bx = (t: number) => (1 - t) * (1 - t) * 180 + 2 * (1 - t) * t * 150 + t * t * 520;
  const by = (t: number) => (1 - t) * (1 - t) * 900 + 2 * (1 - t) * t * 480 + t * t * 320;
  const sx = bx(sailT), sy = by(sailT);
  const routeLen = 760;
  const wave = Math.sin(f / 18) * 4;
  return (
    <AbsoluteFill style={{ backgroundColor: "#4aa8e0", overflow: "hidden" }}>
      <Plane z={800} cam={CamRef.cam}>
        <div style={{ position: "absolute", left: -100, top: -177, width: 920, height: 1635, background: "linear-gradient(180deg, #7cc4ea 0%, #4aa8e0 55%, #2f7fb8 100%)" }} />
        {[300, 520, 760, 1000].map((y, i) => (
          <svg key={i} viewBox="0 0 720 30" style={{ position: "absolute", left: 0, top: y, width: 720, height: 30, opacity: 0.5 }}>
            <path d={`M0 15 Q60 ${15 + wave * (i % 2 === 0 ? 1 : -1)} 120 15 T240 15 T360 15 T480 15 T600 15 T720 15`} stroke="#bfe3f5" strokeWidth={3} fill="none" strokeLinecap="round" />
          </svg>
        ))}
      </Plane>
      <Plane z={0} cam={CamRef.cam}>
        <svg viewBox="0 0 720 1280" style={{ position: "absolute", left: 0, top: 0, width: 720, height: 1280 }}>
          <rect x={60} y={180} width={600} height={920} rx={24} fill="#f5e6c8" stroke="#8b5e3c" strokeWidth={4} />
          <rect x={76} y={196} width={568} height={888} rx={18} fill="none" stroke="#d9c9a8" strokeWidth={2} />
          {/* kompas mawar */}
          <g transform="translate(150 300)">
            <circle r={52} fill="#fff8ec" stroke="#8b5e3c" strokeWidth={3} />
            <path d="M0 -48 L10 0 L0 48 L-10 0 Z" fill="#e63946" />
            <path d="M-48 0 L0 -10 L48 0 L0 10 Z" fill="#2a9d8f" />
            <circle r={7} fill="#8b5e3c" />
            <text x={0} y={-60} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={20} fill="#8b5e3c">U</text>
          </g>
          {/* garis pantai sederhana */}
          <path d="M90 1020 Q200 960 240 860 Q280 760 220 680 Q180 620 240 560" stroke="#2a9d8f" strokeWidth={5} fill="none" strokeLinecap="round" />
          <path d="M620 420 Q560 380 540 300 Q530 240 580 200" stroke="#2a9d8f" strokeWidth={5} fill="none" strokeLinecap="round" />
          <text x={120} y={930} fontFamily={FONT} fontWeight={700} fontSize={26} fill="#2a9d8f">VENESIA</text>
          <text x={400} y={250} fontFamily={FONT} fontWeight={700} fontSize={26} fill="#2a9d8f">LONDON</text>
          {/* garis rute putus-putus, tergambar */}
          <path d={`M180 900 Q150 480 520 320`} stroke="#e63946" strokeWidth={5} fill="none" strokeDasharray={routeLen} strokeDashoffset={routeLen * (1 - drawT)} strokeLinecap="round" />
          <circle cx={180} cy={900} r={9} fill="#e63946" />
          <circle cx={520} cy={320} r={9} fill="#e63946" />
          {/* garis waktu mini di tepi bawah peta */}
          {["850", "1400-an", "1511", "1652"].map((t, i) => (
            <text key={t} x={120 + i * 130} y={1060} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={24} fill="#6f4e37">{t}</text>
          ))}
          <line x1={90} y1={1032} x2={630} y2={1032} stroke="#8b5e3c" strokeWidth={2} opacity={0.6} />
          {sailT > 0.02 && <Ship x={sx} y={sy - 8} s={1.0 + 0.6 * sailT} f={f} />}
          <g style={{ transform: `translate(0 ${Math.sin(f / 14) * 3}px)` }}>
            <path d="M470 300 Q492 280 515 300 Q538 280 560 300" stroke="#2b2b2b" strokeWidth={4} fill="none" strokeLinecap="round" />
          </g>
        </svg>
      </Plane>
      <ChipCenter top={130} pop={chipPop} accent="#e63946">1652 · LONDON</ChipCenter>
    </AbsoluteFill>
  );
};

// ---------------- S10 — kedai Edward Lloyd, London ----------------
const Shot10: React.FC<{ f: number }> = ({ f }) => {
  const breath = (f / 47) * Math.PI * 2;
  const openMap = easeInOut(seg(f, 1943, 2082));
  const point = easeInOut(seg(f, 2082, 2160));
  const shake = easeInOut(seg(f, 2180, 2240));
  const lloyd: FigState = {
    pose: basePose({
      head: blinkAt(f, 31) ? "blink" : shake > 0.3 ? "determined" : "smile", breath,
      upperL: lerp(10, 42, openMap) - shake * 18, foreL: lerp(24, 6, openMap) - shake * 20,
      upperR: lerp(-10, -42, openMap) + shake * 18, foreR: lerp(-24, -6, openMap) + shake * 20,
      headDy: 4 * shake, headRot: 0,
    }), x: 360, y: 1184, z: 0,
  };
  const owner: FigState = {
    pose: basePose({
      flip: 1, head: blinkAt(f, 33) ? "blink" : "thinking", breath: breath + 1.3,
      upperL: 10, foreL: 24,
      upperR: lerp(-10, -58, point) + shake * 22, foreR: lerp(-24, -16, point) + shake * 18,
      headDy: 3 * point,
    }), x: 160, y: 1184, z: 0,
  };
  const insurer: FigState = {
    pose: basePose({
      flip: -1, head: blinkAt(f, 35) ? "blink" : "smile", breath: breath + 2.6,
      upperL: lerp(10, 30, shake), foreL: lerp(24, 8, shake),
      upperR: -10, foreR: -24,
      headRot: 3 * Math.sin(f / 40),
    }), x: 520, y: 1184, z: 0,
  };
  const chipPop = easeOut(seg(f, 2180, 2200));
  const flame = 0.7 + 0.3 * Math.sin(f / 6) * Math.sin(f / 13);
  return (
    <AbsoluteFill style={{ backgroundColor: "#f5e6c8", overflow: "hidden" }}>
      <Plate file="pelabuhan-london.jpg" z={800} haze />
      <Plate file="dinding-lloyd.png" z={460} />
      <Plane z={260} cam={CamRef.cam}>
        <Img src={SC("rak-pipa.png")} style={{ position: "absolute", left: 520, top: 660, width: 180, height: 147 }} />
      </Plane>
      <FloorImg file="lantai-kayu-gelap.png" h={405} />
      {/* siluet pelaut lalu-lalang di luar jendela (bidang jauh) */}
      <Plane z={800} cam={CamRef.cam}>
        <div style={{ position: "absolute", left: lerp(-160, 880, seg(f, 2000, 2200)), top: 700, width: 70, height: 130, borderRadius: "35px 35px 8px 8px", background: "rgba(30,30,40,0.5)", filter: "blur(2px)" }} />
      </Plane>
      <Figure tag="lloyd" st={lloyd} parts="legs" />
      <Figure tag="pemilik-kapal" st={owner} parts="legs" />
      <Figure tag="penjamin" st={insurer} parts="legs" />
      <Plane z={0} cam={CamRef.cam}>
        <Img src={SC("meja-panjang.png")} style={{ position: "absolute", left: 80, top: 980, width: 560, height: 254 }} />
        <Img src={SC("lilin.png")} style={{ position: "absolute", left: 590, top: 880, width: 50, height: 137 }} />
        <div style={{ position: "absolute", left: 602, top: 862, width: 26, height: 26, borderRadius: "50%", background: "radial-gradient(circle, rgba(255,183,3,0.8) 0%, rgba(255,183,3,0) 70%)", opacity: flame }} />
        <Img src={SC("cangkir-lloyd-1.png")} style={{ position: "absolute", left: 210, top: 950, width: 70, height: 52 }} />
        <Img src={SC("cangkir-lloyd-2.png")} style={{ position: "absolute", left: 450, top: 950, width: 70, height: 52 }} />
        <Steam x={238} y={922} f={f} s={0.7} o={0.4} />
      </Plane>
      <Figure tag="lloyd" st={lloyd} parts="upper" />
      <Figure tag="pemilik-kapal" st={owner} parts="upper" />
      <Figure tag="penjamin" st={insurer} parts="upper" />
      {/* peta laut dibuka Lloyd DI DEPAN badannya (bukan tersembunyi
          di balik torso) — ia mempresentasikan peta */}
      <Plane z={0} cam={CamRef.cam}>
        <Img src={SC("peta-laut-kertas.png")} style={{ position: "absolute", left: 295, top: 920, width: 130, height: 184, transform: `rotate(-6deg) scale(${0.7 + 0.3 * openMap})`, transformOrigin: "50% 50%" }} />
      </Plane>
      <Plane z={-280} cam={CamRef.cam}>
        <div style={{ position: "absolute", left: 60, top: -40, width: 150, height: 292, opacity: 0.9, transform: `rotate(${Math.sin(f / 88) * 1.2}deg)`, transformOrigin: "50% 0%" }}>
          <Img src={SC("fg-lampu-gantung.png")} style={{ width: 150, height: 292 }} />
        </div>
      </Plane>
      <ChipCenter top={225} pop={chipPop} accent="#ffb703">LLOYD'S OF LONDON</ChipCenter>
    </AbsoluteFill>
  );
};

// ---------------- S11 — kedai kosong: tanpa ruang publik ----------------
const Shot11: React.FC<{ f: number }> = ({ f }) => {
  const silT = seg(f, 2400, 2500);
  const silActive = f >= 2400 && f <= 2500;
  const silSX = lerp(-480, 1080, easeInOut(silT));
  const silPos = screenToPlane(-420, CamRef.cam, silSX, 300);
  const silW = 200 * silPos.invScale, silH = 369 * silPos.invScale;
  const chipPop = easeOut(seg(f, 2280, 2300));
  return (
    <AbsoluteFill style={{ backgroundColor: "#e8ddcb", overflow: "hidden" }}>
      <MekkahSet desat />
      <MekkahTable f={f} desat emptyBoard cups={false} />
      {/* debu beterbangan pelan di berkas cahaya */}
      <Plane z={0} cam={CamRef.cam}>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} style={{ position: "absolute", left: 180 + ((i * 97 + f * 0.25) % 380), top: 700 + ((i * 131 + f * 0.12) % 380), width: 5, height: 5, borderRadius: "50%", background: "rgba(255,250,230,0.8)", opacity: 0.35 + 0.3 * Math.sin(f / 20 + i) }} />
        ))}
      </Plane>
      <MekkahFg f={f} />
      <ChipCenter top={130} pop={chipPop} accent="#b23a48" size={26}>TANPA RUANG PUBLIK,<br />IDE TAK BERTEMU</ChipCenter>
      {silActive && (
        <Plane z={-420} cam={CamRef.cam}>
          <Img src={SC("silhouette-sufi.png")} style={{ position: "absolute", left: silPos.left, top: silPos.top, width: silW, height: silH, opacity: 0.9, filter: "blur(5px) brightness(0.35)" }} />
        </Plane>
      )}
    </AbsoluteFill>
  );
};

// ---------------- S12 — menara cangkir + karung Brasil (beat infografis #2) ----------------
const Cup: React.FC<{ x: number; y: number; pop: number }> = ({ x, y, pop }) => (
  <div style={{ position: "absolute", left: x, top: y, width: 56, height: 44, transform: `scale(${Math.max(0.01, pop)})`, transformOrigin: "50% 100%" }}>
    <div style={{ position: "absolute", inset: 0, backgroundColor: "#6f4e37", border: "3px solid #3a2410", borderRadius: "6px 6px 14px 14px" }} />
    <div style={{ position: "absolute", left: 4, right: 4, top: 8, height: 10, backgroundColor: "#fff3e0", borderRadius: 4 }} />
    <div style={{ position: "absolute", right: -11, top: 8, width: 14, height: 20, border: "3px solid #3a2410", borderRadius: "50%" }} />
  </div>
);
const Shot12: React.FC<{ f: number }> = ({ f }) => {
  const rows = [5, 4, 3, 2, 1];
  const cups: { x: number; y: number; i: number }[] = [];
  let idx = 0;
  rows.forEach((count, r) => {
    const rowW = count * 68 - 12;
    for (let c = 0; c < count; c++) {
      cups.push({ x: 360 - rowW / 2 + c * 68, y: 1050 - (r + 1) * 52, i: idx++ });
    }
  });
  const rollT = easeOut(seg(f, 2660, 2752));
  const rollVal = (2.25 * rollT).toFixed(2).replace(".", ",");
  const sackIn = easeOut(seg(f, 2752, 2820));
  const sackX = (1 - sackIn) * 320;
  const chipPop = easeOut(seg(f, 2800, 2820));
  return (
    <AbsoluteFill style={{ backgroundColor: "#fff3e0", overflow: "hidden" }}>
      <Plane z={800} cam={CamRef.cam} haze>
        {[40, 130, 250, 380, 500, 590].map((x, i) => (
          <div key={i} style={{ position: "absolute", left: x, top: 880 - (i % 3) * 40, width: 90, height: 220, backgroundColor: i % 2 === 0 ? "#e8dcc3" : "#dccfb2", opacity: 0.75 }} />
        ))}
        <div style={{ position: "absolute", left: 0, top: 1080, width: 720, height: 200, backgroundColor: "#f5e6c8" }} />
      </Plane>
      <Plane z={60} cam={CamRef.cam}>
        <div style={{ position: "absolute", left: 0, top: 1050, width: 720, height: 230, backgroundColor: "#d9c9a8", borderTop: "4px solid #8b5e3c" }} />
      </Plane>
      <Plane z={0} cam={CamRef.cam}>
        {cups.map((c) => {
          const pop = easeOut(seg(f, 2556 + c.i * 6, 2556 + c.i * 6 + 8)) + 0.1 * Math.sin(Math.PI * seg(f, 2556 + c.i * 6, 2556 + c.i * 6 + 8));
          return <Cup key={c.i} x={c.x} y={c.y} pop={Math.max(0.01, pop)} />;
        })}
        {/* karung Brasil x3 */}
        {[{ x: 500, y: 1010 }, { x: 566, y: 1010 }, { x: 533, y: 924 }].map((s, i) => (
          <div key={i} style={{ position: "absolute", left: s.x + sackX, top: s.y, width: 120, height: 86, backgroundColor: "#8b5e3c", border: "3px solid #5e3d24", borderRadius: 12, transform: `rotate(${i === 2 ? 0 : i === 0 ? -3 : 3}deg)` }}>
            <div style={{ position: "absolute", left: 30, top: -12, width: 60, height: 16, backgroundColor: "#a67c52", border: "3px solid #5e3d24", borderRadius: 8 }} />
            <div style={{ position: "absolute", left: 0, right: 0, top: 30, textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 22, color: "#fff3e0" }}>BRASIL</div>
          </div>
        ))}
        <div style={{ position: "absolute", left: 380, top: 740, transform: `scale(${chipPop})`, transformOrigin: "50% 50%" }}>
          <Chip left={0} top={0} accent="#2e933c">37% DUNIA</Chip>
        </div>
      </Plane>
      {/* DigitRoll — teks layar (bukan chip gelap) */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 170, textAlign: "center", opacity: seg(f, 2660, 2680) }}>
        <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 30, color: "#6f4e37", letterSpacing: 2 }}>DUNIA MINUM SETIAP HARI</div>
        <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 78, lineHeight: 1.05, color: "#3a2410" }}>{rollVal} MILIAR</div>
        <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 34, color: "#6f4e37" }}>cangkir / hari</div>
      </div>
    </AbsoluteFill>
  );
};

// ---------------- S13 — teras Finlandia (beat infografis #3) ----------------
const Shot13: React.FC<{ f: number }> = ({ f }) => {
  const breath = (f / 47) * Math.PI * 2;
  const sipping = f >= 2845 && f < 2950;
  const cupLift = sipping ? Math.sin(Math.PI * seg(f, 2845, 2950)) * 12 : 0;
  const fig: FigState = {
    pose: basePose({
      sit: 1, head: blinkAt(f, 37) ? "blink" : sipping ? "bliss" : "smile", breath,
      upperL: 14, foreL: 34, upperR: -14, foreR: -34,
      headDy: sipping ? 2 : 0, headRot: sipping ? 3 : 0,
    }), x: 270, y: 1120, z: 0,
  };
  const barH = 240 * easeOut(seg(f, 3030, 3143));
  const barPop = seg(f, 3100, 3130);
  return (
    <AbsoluteFill style={{ backgroundColor: "#f8f9fa", overflow: "hidden" }}>
      <Plate file="langit-salju.jpg" z={800} haze />
      <Plate file="dinding-kayu-teras.png" z={460} />
      <FloorImg file="teras-salju.png" h={396} />
      <Plane z={260} cam={CamRef.cam}>
        <Img src={SC("pagar-salu.png")} style={{ position: "absolute", left: 150, top: 850, width: 420, height: 250 }} />
      </Plane>
      <Figure tag="finlandia" st={fig} parts="legs" />
      <Plane z={0} cam={CamRef.cam}>
        <Img src={SC("meja-teras.png")} style={{ position: "absolute", left: 170, top: 970, width: 420, height: 356 }} />
        {/* 4 cangkir kecil berjejer di sisi kanan meja (kiri terhalang figur) */}
        {[380, 425, 470, 515].map((x, i) => {
          const lit = f >= 2950 + i * 20;
          const pop = easeOut(seg(f, 2950 + i * 20, 2950 + i * 20 + 8));
          return (
            <div key={i} style={{ position: "absolute", left: x, top: 1005 + (i % 2) * 2, width: 52, height: 40, transform: `scale(${0.6 + 0.4 * pop + (lit ? 0.12 : 0)})`, transformOrigin: "50% 100%", opacity: lit ? 1 : 0.45, boxShadow: lit ? "0 0 18px 4px rgba(255,183,3,0.75)" : undefined, borderRadius: 10 }}>
              <Img src={SC("cangkir-kecil.png")} style={{ width: 52, height: 40 }} />
            </div>
          );
        })}
        {/* grafik batang pasar kopi global — digeser kiri agar tidak
            terpotong tepi frame saat dolly; nilai di DALAM batang
            (putih) agar tidak bertabrakan dengan judul */}
        <div style={{ position: "absolute", left: 480, top: 640, width: 170, height: 300 }}>
          <div style={{ position: "absolute", left: 0, right: 0, top: 0, textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 22, lineHeight: 1.1, color: "#3a2410", opacity: barPop }}>
            PASAR KOPI<br />GLOBAL
          </div>
          <div style={{ position: "absolute", left: 40, bottom: 0, width: 90, height: barH, backgroundColor: "#2e933c", border: "3px solid #1d5c26", borderRadius: "8px 8px 0 0" }} />
          <div style={{ position: "absolute", left: 0, right: 0, bottom: Math.max(0, barH - 52), textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 22, lineHeight: 1.05, color: "#fff", opacity: barPop }}>$250<br />MILIAR</div>
        </div>
      </Plane>
      {/* sweter Finlandia berlengan — lengan terpisah disembunyikan
          (noArms) agar tidak tampak melayang di sisi sweter */}
      <Figure tag="finlandia" st={fig} parts="upper" noArms />
      <Plane z={0} cam={CamRef.cam}>
        <Img src={SC("cangkir-besar.png")} style={{ position: "absolute", left: 235, top: 885 - cupLift, width: 110, height: 147 }} />
        <Steam x={277} y={841 - cupLift} f={f} o={0.55} />
        <Steam x={293} y={835 - cupLift} f={f + 10} s={0.8} o={0.45} />
      </Plane>
      {/* salju turun pelan */}
      {Array.from({ length: 10 }).map((_, i) => (
        <div key={i} style={{ position: "absolute", left: (i * 73 + f * 0.35) % 720, top: (i * 137 + f * 1.1) % 1280, width: 7, height: 7, borderRadius: "50%", background: "rgba(255,255,255,0.9)" }} />
      ))}
      <Plane z={-280} cam={CamRef.cam}>
        <div style={{ position: "absolute", left: 520, top: -20, width: 180, height: 276, opacity: 0.95, transform: `rotate(${Math.sin(f / 92) * 1.4}deg)`, transformOrigin: "50% 0%" }}>
          <Img src={SC("fg-dahan-salju.png")} style={{ width: 180, height: 276 }} />
        </div>
      </Plane>
    </AbsoluteFill>
  );
};

// ---------------- S14 — penutup: kembali ke kedai, tim kopi vs tim teh ----------------
const Shot14: React.FC<{ f: number }> = ({ f }) => {
  const breath = (f / 47) * Math.PI * 2;
  const split = seg(f, 3230, 3260);
  const chipO = 1 - seg(f, 3255, 3295);
  const fgO = 1 - seg(f, 3230, 3270) + seg(f, 3378, 3425);
  const barista: FigState = {
    pose: basePose({
      head: blinkAt(f, 39) ? "blink" : "smile", breath,
      upperL: 14, foreL: 60, upperR: lerp(-14, -82, easeInOut(seg(f, 3200, 3280))), foreR: lerp(-62, -18, easeInOut(seg(f, 3200, 3280))),
      hipBob: Math.sin(f / 20) * 1.5,
    }), x: 600, y: floorY(60), z: 60,
  };
  const pelanggan: FigState = {
    pose: basePose({
      flip: -1, sit: 1, head: blinkAt(f, 41) ? "blink" : "happy", breath: breath + 1.1,
      upperL: 16, foreL: 40, upperR: -16, foreR: -40,
      headDy: 2 * Math.abs(Math.sin(f / 8)), headRot: 2,
      squash: 1 + 0.02 * Math.abs(Math.sin(f / 8)),
    }), x: 300, y: 1150, z: 0,
  };
  const close = f >= 3331;
  return (
    <AbsoluteFill style={{ backgroundColor: "#fff3e0", overflow: "hidden" }}>
      <Plate file="jendela-langit-pagi.jpg" z={800} haze />
      <Plate file="dinding-kedai.png" z={460} />
      <FloorImg file="lantai-kedai.png" h={430} />
      <Counter />
      <Figure tag="barista" st={barista} />
      {/* pelanggan DUDUK DI BELAKANG meja (figur utuh sebelum meja) */}
      <Figure tag="pelanggan" st={pelanggan} />
      <MejaDepan />
      <Plane z={0} cam={CamRef.cam}>
        <div style={{ transform: `rotate(${Math.sin(f / 16) * 2 * split}deg)`, transformOrigin: "50% 100%" }}>
          <Img src={SC("cangkir-isi.png")} style={{ position: "absolute", left: 255, top: 900, width: 110, height: 97 }} />
        </div>
        <Img src={SC("cangkir-teh.png")} style={{ position: "absolute", left: 430, top: 900, width: 90, height: 97 }} />
        <Steam x={302} y={848} f={f} o={0.6} />
        <Steam x={316} y={842} f={f + 9} s={0.8} o={0.5} />
        <Steam x={468} y={852} f={f + 5} s={0.9} o={0.45} />
      </Plane>
      <FgDaun f={f} opacity={fgO} />
      {/* chip pilih-sisi — screen space, hilang saat close-up */}
      <div style={{ position: "absolute", left: 40, top: 690, opacity: chipO * split }}>
        <Chip left={0} top={0} accent="#6f4e37">TIM KOPI ☕</Chip>
      </div>
      <div style={{ position: "absolute", left: 420, top: 690, opacity: chipO * split }}>
        <Chip left={0} top={0} accent="#2e933c">TIM TEH 🍵</Chip>
      </div>
      {close && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 150, textAlign: "center", opacity: seg(f, 3331, 3350) }}>
          <div style={{ display: "inline-block", backgroundColor: "rgba(255,243,224,0.94)", borderRadius: 18, padding: "12px 24px", boxShadow: "0 6px 18px rgba(60,35,10,0.30)" }}>
            <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 52, lineHeight: 1.1, color: "#3a2410" }}>TIM KOPI ATAU TIM TEH?</div>
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};

// ---------------- main ----------------
export const KopiVideo: React.FC = () => {
  useFont();
  const f = useCurrentFrame();
  const cam = camAt(CAM_KEYS, f);
  CamRef.cam = cam;
  const shotIdx = LF.reduce((acc, start, i) => (f >= start ? i : acc), 0);
  // S8 dutch tilt ±6° — satu-satunya shot miring (ketukan larangan)
  const tiltIn = easeInOut(seg(f, 1439, 1500));
  const tiltOut = easeInOut(seg(f, 1630, 1694));
  const tilt = f >= 1439 && f < 1694 ? -6 * tiltIn * (1 - tiltOut) : 0;
  const shots = [
    <Shot1 key={1} f={f} />, <Shot2 key={2} f={f} />, <Shot3 key={3} f={f} />,
    <Shot4 key={4} f={f} />, <Shot5 key={5} f={f} />, <Shot6 key={6} f={f} />,
    <Shot7 key={7} f={f} />, <Shot8 key={8} f={f} />, <Shot9 key={9} f={f} />,
    <Shot10 key={10} f={f} />, <Shot11 key={11} f={f} />, <Shot12 key={12} f={f} />,
    <Shot13 key={13} f={f} />, <Shot14 key={14} f={f} />,
  ];
  return (
    <AbsoluteFill style={{ backgroundColor: "#fff3e0", overflow: "hidden" }}>
      <div style={{ position: "absolute", inset: 0, transform: `rotate(${tilt.toFixed(2)}deg) scale(${(1 + 0.18 * Math.abs(tilt) / 6).toFixed(3)})`, transformOrigin: "50% 50%" }}>
        {shots[shotIdx]}
      </div>
    </AbsoluteFill>
  );
};
