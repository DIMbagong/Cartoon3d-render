// HidupTest3-720 — Bukti visual standar animasi v8 (perintah deaji
// 2026-12-04 20:53, referensi Short "Yanti berhenti minum manis"):
// panggung multipelana + CameraStage v7 dan koreografi HidupTest2
// dipakai ulang PERSIS, tetapi rig boneka diganti CHIBI (kepala
// 42,7% tinggi total, mata raksasa, ekspresi ekstrem terbaca),
// ditambah BEAT CLOSE-UP reaksi (push-in CameraStage ke wajah A,
// 75% tinggi frame, latar melunak) dan BEAT OBJEK INFOGRAFIS
// (kartu coret tally "hari makan sendiri" yang berbalik menjadi
// kartu hati "BERDUA"). SATU bangku, palet siang cerah pastel.
// ARAH SENI (deaji 2026-12-04 21:44): DIGITAL 2D ART — ilustrasi
// digital flat bersih (vektor halus, cel shading lembut, tepi
// bersih); TANPA tekstur kertas/tepi sobek/kardus di aset mana pun.
// Semua bidang set + properti adalah versi digital produksi ini
// (public/hiduptest3/); rig CameraStage tetap diimpor dari
// hiduptest2 (kode). SILENT — musik bed sintesis di-mux saat rakit.
import React, { useEffect, useState } from "react";
import { AbsoluteFill, Img, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import { CAM_NEUTRAL, CamKey, Plane, camAt, kz, screenToPlane } from "../hiduptest2/CameraStage";

export const HIDUPTEST3_TOTAL = 810;
const TOTAL = HIDUPTEST3_TOTAL;

// ---------------- font (Baloo 2, pola Kertas.tsx) ----------------
const useFont = () => {
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender("hiduptest3 font"));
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

// ---------------- camera choreography (v2 + sisipan close-up) ------
const CAM_KEYS: CamKey[] = [
  { f: 0, x: -30, y: 6, dolly: 0, focusZ: -280, blurDiv: 90 },
  { f: 100, x: 185, y: 2, dolly: 150, focusZ: 0, blurDiv: 90 },
  { f: 200, x: 235, y: 6, dolly: 166, focusZ: 0, blurDiv: 90 },
  { f: 290, x: 60, y: 9, dolly: 176, focusZ: 0, blurDiv: 90 },
  { f: 350, x: -20, y: 10, dolly: 184, focusZ: 0, blurDiv: 90 },
  { f: 390, x: -38, y: 10, dolly: 186, focusZ: 0, blurDiv: 90 },
  { f: 520, x: -46, y: 10, dolly: 192, focusZ: 0, blurDiv: 90 },
  { f: 565, x: -46, y: 10, dolly: 192, focusZ: 0, blurDiv: 90 },
  { f: 640, x: 80, y: 10, dolly: 196, focusZ: 60, blurDiv: 90 },
  { f: 700, x: 30, y: 10, dolly: 200, focusZ: 150, blurDiv: 90 },
  { f: 718, x: 18, y: 26, dolly: 225, focusZ: 60, blurDiv: 80 },
  { f: 744, x: -60, y: 180, dolly: 573, focusZ: 0, blurDiv: 30 },
  { f: 778, x: -60, y: 180, dolly: 573, focusZ: 0, blurDiv: 30 },
  { f: 810, x: 10, y: 14, dolly: 268, focusZ: 0, blurDiv: 38 },
];

// ---------------- set geometry (rest-stage 720x1280) ---------------
// Diukur dari sprite DIGITAL produksi ini: bangku 460x283, garis
// permukaan dudukan di fraksi 0,551 tingginya -> BENCH dipilih agar
// permukaan dudukan jatuh di y~1015 (pinggul duduk A/B) dan kaki
// bangku berakhir di y~1195 (garis lantai). Meja 508x287 diskala
// agar bidang atasnya menutupi kaki yang duduk (ditarik sebelum
// torso) dan nampan beristirahat di bidang atasnya (bottom 960).
const FLOOR_SEAT = 1150;
const BENCH = { w: 684, h: 421, left: 18, top: 774 };
const TABLE = { w: 560, h: 316, left: 110, top: 836 };
const TRAY_ON_TABLE = { cx: 292, bottom: 960, w: 152 };

// ---------------- CHIBI puppet metrics ----------------
// Diukur dari sprite hasil potong production-hiduptest3/cut_chibi.py.
const HEAD_ASP = {
  a: { neutral: 0.872, blink: 0.954, look: 0.882, sad: 0.923, surprise: 0.959, smile: 0.989, happy: 0.989, laugh: 0.989, bliss: 0.989 },
  b: { neutral: 0.927, blink: 0.928, look: 0.927, smile: 0.927, sly: 0.942, laugh: 0.923, happy: 0.929 },
} as const;
const PARTS = {
  a: { torsoAsp: 0.970, uaAsp: 0.424, faAsp: 0.631, thAsp: 0.710, shAsp: 0.759, uaOx: 0.501, faOx: 0.557, thOx: 0.391, shOx: 0.392 },
  b: { torsoAsp: 1.168, uaAsp: 0.471, faAsp: 0.604, thAsp: 0.787, shAsp: 0.842, uaOx: 0.501, faOx: 0.546, thOx: 0.449, shOx: 0.431 },
} as const;
type Tag = keyof typeof PARTS;
const HEAD_H = 193, TORSO_H = 170, UA_L = 70, FA_L = 75, TH_L = 62, SH_H = 79;
const LEG_TOT = TH_L + SH_H - 10;
const HIP_STAND = -LEG_TOT;
const HIP_SIT = -135;

type Pose = {
  flip: 1 | -1; sit: number;
  thighL: number; shinL: number; thighR: number; shinR: number;
  upperL: number; foreL: number; upperR: number; foreR: number;
  head: string; headRot: number; headDx: number; headDy: number;
  squash: number; breath: number; hipBob: number; spoon: boolean;
};

const SC = (n: string) => staticFile(`hiduptest3/${n}`);

// ---------------- puppet rendering (anchor at 0,0 = feet point) ----
const Legs: React.FC<{ tag: Tag; pose: Pose }> = ({ tag, pose }) => {
  const P = PARTS[tag];
  const hipY = lerp(HIP_STAND, HIP_SIT, pose.sit) + pose.hipBob;
  const thScaleY = lerp(1, 0.45, pose.sit);
  const mkLeg = (side: 1 | -1, thigh: number, shin: number) => {
    const thighEff = lerp(thigh, side * 8, pose.sit);
    const shinEff = lerp(shin, side * 12, pose.sit);
    const thW = TH_L * P.thAsp, shW = SH_H * P.shAsp;
    const mirrorShin = side < 0 && pose.sit > 0.5;
    const shinOx = P.shOx;
    return (
      <div style={{ position: "absolute", left: side * 24, top: hipY, width: 0, height: 0, transform: `rotate(${thighEff}deg)`, transformOrigin: "0 0" }}>
        <Img src={SC(`thigh-${tag}.png`)} style={{ position: "absolute", left: -P.thOx * thW, top: -3, width: thW, height: TH_L, transform: `scaleY(${thScaleY})`, transformOrigin: "50% 0%" }} />
        <div style={{ position: "absolute", left: 0, top: TH_L * thScaleY, width: 0, height: 0, transform: `rotate(${shinEff}deg)`, transformOrigin: "0 0" }}>
          <Img src={SC(`shin-${tag}.png`)} style={{ position: "absolute", left: -shinOx * shW, top: -3, width: shW, height: SH_H, transform: mirrorShin ? "scaleX(-1)" : undefined, transformOrigin: `${shinOx * 100}% 0%` }} />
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

const Upper: React.FC<{ tag: Tag; pose: Pose }> = ({ tag, pose }) => {
  const P = PARTS[tag];
  const torsoW = TORSO_H * P.torsoAsp;
  const breathPx = 1.4 * Math.sin(pose.breath);
  const hipY = lerp(HIP_STAND, HIP_SIT, pose.sit) + pose.hipBob;
  const torsoTop = hipY + 28 - TORSO_H;
  const shoulderY = torsoTop + 26;
  const shoulderX = torsoW * 0.36;
  const uaW = UA_L * P.uaAsp, faW = FA_L * P.faAsp;
  const headAsp = (HEAD_ASP[tag] as Record<string, number>)[pose.head] ?? 0.85;
  const headW = HEAD_H * headAsp;
  const headFile = `head-${tag}-${pose.head}.png`;

  const mkArm = (side: 1 | -1, upper: number, fore: number, withSpoon: boolean) => (
    <div style={{ position: "absolute", left: side * shoulderX, top: shoulderY, width: 0, height: 0, transform: `rotate(${upper}deg)`, transformOrigin: "0 0" }}>
      <Img src={SC(`upperarm-${tag}.png`)} style={{ position: "absolute", left: -P.uaOx * uaW, top: -5, width: uaW, height: UA_L }} />
      <div style={{ position: "absolute", left: 0, top: UA_L - 4, width: 0, height: 0, transform: `rotate(${fore}deg)`, transformOrigin: "0 0" }}>
        <Img src={SC(`forearm-${tag}.png`)} style={{ position: "absolute", left: -P.faOx * faW, top: -3, width: faW, height: FA_L }} />
        {withSpoon && (
          <Img src={SC("spoon.png")} style={{ position: "absolute", left: -36, top: FA_L - 2, width: 52, height: 12, transform: "rotate(18deg)", transformOrigin: "80% 12%" }} />
        )}
      </div>
    </div>
  );

  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: 0, height: 0, transform: `scaleX(${pose.flip}) scale(${1 + (1 - pose.squash) * 0.6}, ${pose.squash})`, transformOrigin: "0 0" }}>
      {mkArm(-1, pose.upperL, pose.foreL, false)}
      <Img src={SC(`torso-${tag}.png`)} style={{ position: "absolute", left: -torsoW / 2, top: torsoTop, width: torsoW, height: TORSO_H, transform: `scaleY(${1 + 0.012 * Math.sin(pose.breath)})`, transformOrigin: "50% 100%" }} />
      {mkArm(1, pose.upperR, pose.foreR, pose.spoon)}
      <div style={{ position: "absolute", left: pose.headDx, top: torsoTop + 2 + pose.headDy + breathPx, width: headW, height: HEAD_H, transform: `translate(${-0.5 * headW}px, ${-HEAD_H + 8}px) rotate(${pose.headRot}deg)`, transformOrigin: "50% 92%" }}>
        <Img src={SC(headFile)} style={{ width: headW, height: HEAD_H }} />
      </div>
    </div>
  );
};

// ---------------- depth tracks (= v2) ----------------
type TrackKey = { f: number; x: number; y: number; z: number };
function trackAt(keys: TrackKey[], f: number): TrackKey {
  if (f <= keys[0].f) return keys[0];
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i], b = keys[i + 1];
    if (f <= b.f) {
      const t = easeInOut((f - a.f) / (b.f - a.f));
      return { f, x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), z: lerp(a.z, b.z, t) };
    }
  }
  return keys[keys.length - 1];
}
function phaseTable(keys: TrackKey[], stride: number): number[] {
  const tbl: number[] = [0];
  let prev = trackAt(keys, 0), acc = 0;
  for (let f = 1; f < TOTAL; f++) {
    const p = trackAt(keys, f);
    acc += (Math.hypot(p.x - prev.x, p.y - prev.y) / stride) * Math.PI;
    tbl.push(acc); prev = p;
  }
  return tbl;
}

const A_KEYS: TrackKey[] = [
  { f: 70, x: 585, y: 1130, z: 460 },
  { f: 88, x: 565, y: 1130, z: 452 },
  { f: 120, x: 648, y: 1122, z: 370 },
  { f: 200, x: 706, y: 1128, z: 235 },
  { f: 290, x: 430, y: 1158, z: 60 },
  { f: 350, x: 300, y: 1184, z: 0 },
];
const B_KEYS: TrackKey[] = [
  { f: 575, x: 790, y: 1112, z: 170 },
  { f: 620, x: 700, y: 1140, z: 110 },
  { f: 665, x: 560, y: 1168, z: 45 },
  { f: 690, x: 486, y: 1184, z: 0 },
];
const PHASE_A = phaseTable(A_KEYS, 34);
const PHASE_B = phaseTable(B_KEYS, 34);

// ---------------- choreography ----------------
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
const blendLegs = (w: ReturnType<typeof walkAngles>, t: number) => ({
  thighL: lerp(w.thighL, 0, t), shinL: lerp(w.shinL, 2, t),
  thighR: lerp(w.thighR, 0, t), shinR: lerp(w.shinR, 2, t), bob: lerp(w.bob, 0, t),
});
const biteCurve = (f: number, a: number, b: number) => {
  const t = seg(f, a, b);
  if (t <= 0 || t >= 1) return 0;
  if (t < 0.45) return easeOut(t / 0.45);
  if (t < 0.6) return 1;
  return 1 - easeInOut((t - 0.6) / 0.4);
};
const BITES_A = [[402, 430], [464, 492], [570, 598], [626, 658], [700, 728], [762, 790]] as const;
const biteAt = (f: number) => {
  let bite = 0;
  for (const [a, b] of BITES_A) bite = Math.max(bite, biteCurve(f, a, b));
  return bite;
};
const BLINKS_A = [95, 150, 215, 300, 380, 455, 600, 690, 760];
const BLINKS_B = [600, 650, 705, 745, 790];
const blinking = (f: number, list: number[]) => list.some((b) => f >= b && f < b + 3);

type CharState = { pose: Pose; x: number; y: number; z: number; seated: boolean } | null;

function stateA(f: number): CharState {
  if (f < 70) return null;
  const breath = (f / 47) * Math.PI * 2;
  const tr = trackAt(A_KEYS, f);
  let x = tr.x, y = tr.y, z = tr.z, sit = 0, legs = restLegs, hipBob = 0;
  const flip: 1 | -1 = f < 200 ? 1 : f < 350 ? -1 : 1;
  if (f < 350) {
    legs = walkAngles(PHASE_A[f]);
    hipBob = legs.bob;
  } else if (f < 362) {
    legs = blendLegs(walkAngles(PHASE_A[350]), seg(f, 350, 362));
  }
  if (f >= 360) {
    const t = easeInOut(seg(f, 360, 390));
    sit = t; y = lerp(1184, FLOOR_SEAT, t); x = 300; z = 0;
    legs = restLegs; hipBob = -Math.sin(Math.PI * t) * 5;
  }
  const seated = sit > 0.35;

  // arms: carry the tray until the sit, then eat with the spoon
  let upperL = 14, foreL = 98, upperR = -14, foreR = -98, spoon = false;
  if (f >= 368) {
    const t = easeInOut(seg(f, 368, 396));
    upperL = lerp(14, 6, t); foreL = lerp(98, 12, t);
    upperR = lerp(-14, -10, t); foreR = lerp(-98, -38, t);
  }
  if (f >= 396) {
    spoon = true;
    const bite = biteAt(f);
    foreR = -38 + 178 * bite + Math.sin(f / 9) * 2.5;
    upperR = -10 + 8 * bite;
    foreL = 12 + Math.sin(f / 11 + 1) * 2;
    upperL = 6;
  }

  // head & expression (v8: face-first — surprise/smile play out on the
  // close-up; laugh then bliss close the clip)
  let head = "neutral", headRot = 0, headDx = 0, headDy = 0;
  if (f < 350) { // looking around for a seat while walking in depth
    headRot = 9 * pulse(f, 95, 120) - 9 * pulse(f, 150, 175) + 7 * pulse(f, 250, 275);
    headDx = 3 * pulse(f, 95, 120) - 3 * pulse(f, 150, 175);
  }
  if (f >= 445) head = "sad";
  if (f >= 492 && f < 530) head = "look"; // glance at the empty seat
  if (f >= 530 && f < 564) { head = "look"; headRot = -5; } // watches B's silhouette pass
  if (f >= 445 && head === "sad") { headRot = 5; headDy = 3; }
  if (f >= 396 && f < 700) {
    const bite = biteAt(f);
    if (head === "sad" || head === "neutral") { headDy += 4 * bite; headRot += 4 * bite; }
  }
  if (f >= 700 && f < 725) { head = "look"; headRot = 6; headDy = 0; } // looks up at B arriving
  let squash = 1;
  if (f >= 725 && f < 752) { head = "surprise"; headRot = 5; squash = 1 + 0.05 * Math.sin(Math.PI * seg(f, 725, 740)); }
  if (f >= 752 && f < 767) { head = "smile"; headRot = 6; }
  if (f >= 767 && f < 780) { head = "happy"; headRot = 6; }
  if (f >= 780 && f < 794) { // laugh bounce
    head = "laugh"; headRot = 5;
    headDy += 3.5 * Math.abs(Math.sin(Math.PI * seg(f, 780, 794) * 2));
    headRot += 2 * Math.sin(Math.PI * seg(f, 780, 794) * 2);
  }
  if (f >= 794) { head = "bliss"; headRot = 3; headDy = 1 + Math.sin(f / 13) * 0.8; }
  if (blinking(f, BLINKS_A)) head = "blink";
  return { pose: { flip, sit, thighL: legs.thighL, shinL: legs.shinL, thighR: legs.thighR, shinR: legs.shinR, upperL, foreL, upperR, foreR, head, headRot, headDx, headDy, squash, breath, hipBob, spoon }, x, y, z, seated };
}

function stateB(f: number): CharState {
  if (f < 575) return null;
  const breath = (f / 47) * Math.PI * 2 + 2.1;
  const tr = trackAt(B_KEYS, f);
  let x = tr.x, y = tr.y, z = tr.z, sit = 0, legs = restLegs, hipBob = 0;
  if (f < 690) {
    legs = walkAngles(PHASE_B[f]);
    hipBob = legs.bob;
  } else if (f < 700) {
    legs = blendLegs(walkAngles(PHASE_B[690]), seg(f, 690, 700));
  }
  if (f >= 690) {
    const t = easeInOut(seg(f, 690, 720));
    sit = t; y = lerp(1184, FLOOR_SEAT, t); x = 486; z = 0;
    legs = restLegs; hipBob = -Math.sin(Math.PI * t) * 5;
  }
  const seated = sit > 0.35;

  // arms: free swing while walking, wave, then seated talk gesture
  let upperL = 8, foreL = 30, upperR = -8, foreR = -32;
  if (f < 690 && sit === 0) {
    const s = Math.sin(PHASE_B[f]);
    upperL = -s * 16; upperR = s * 16; foreL = 18 + s * 7; foreR = -18 + s * 7;
  }
  if (f >= 658 && f < 688) { // wave with the near arm while arriving
    const env = Math.sin(Math.PI * Math.min(1, seg(f, 658, 688) * 1.15));
    upperR = lerp(-8, -115, easeOut(seg(f, 658, 670)));
    if (f >= 680) upperR = lerp(-115, -10, easeInOut(seg(f, 680, 688)));
    foreR = -15 + Math.sin((f - 658) / 3.1) * 18 * env;
    upperL = 8; foreL = 30;
  }
  if (f >= 720) {
    upperL = 8; foreL = 30; upperR = -10; foreR = -34;
    if (f >= 745 && f < 800) {
      const env = Math.sin(Math.PI * seg(f, 745, 800));
      foreR = -34 - 15 * (0.5 + 0.5 * Math.sin((f - 745) * 0.55)) * env;
      upperR = -10 - 4 * env;
    }
    foreL = 30 + Math.sin(f / 10) * 2;
    foreR += Math.sin(f / 8 + 2) * 2;
  }
  // head (v8: sly-cheeky on the way in — he has a plan to cheer A up)
  let head = "neutral", headRot = 0, headDy = 0;
  if (f >= 600 && f < 655) { head = "sly"; headRot = -4; }
  if (f >= 655) head = "smile";
  if (f >= 720 && f < 745) head = "look";
  if (f >= 762 && f < 796) head = "laugh";
  if (f >= 796) head = "happy";
  if (blinking(f, BLINKS_B)) head = "blink";
  return { pose: { flip: -1, sit, thighL: legs.thighL, shinL: legs.shinL, thighR: legs.thighR, shinR: legs.shinR, upperL, foreL, upperR, foreR, head, headRot, headDx: 0, headDy, squash: 1, breath, hipBob, spoon: false }, x, y, z, seated };
}

// ---------------- scene pieces ----------------
const Shadow: React.FC<{ x: number; y: number; w: number; o: number }> = ({ x, y, w, o }) => (
  <div style={{ position: "absolute", left: x - w / 2, top: y - w * 0.055, width: w, height: w * 0.11, borderRadius: "50%", background: "radial-gradient(ellipse at center, rgba(40,26,10,0.55) 0%, rgba(40,26,10,0) 68%)", opacity: o }} />
);

/** A puppet anchored inside its own depth plane. */
const Figure: React.FC<{ tag: Tag; st: NonNullable<CharState>; parts: "full" | "legs" | "upper"; tray?: boolean; f: number }> = ({ tag, st, parts, tray, f }) => {
  const k = kz(st.z);
  return (
    <Plane z={st.z} cam={FigureCam.cam} soft>
      {parts !== "upper" && <Shadow x={st.x} y={st.y + 6} w={122 * k} o={lerp(0.24, 0.13, clamp01(st.z / 460))} />}
      <div style={{ position: "absolute", left: st.x, top: st.y, width: 0, height: 0, transform: `scale(${k})`, transformOrigin: "0 0" }}>
        {(parts === "full" || parts === "legs") && <Legs tag={tag} pose={st.pose} />}
        {(parts === "full" || parts === "upper") && <Upper tag={tag} pose={st.pose} />}
      </div>
      {tray && <TrayAndSteam f={f} st={st} />}
    </Plane>
  );
};
const FigureCam: { cam: typeof CAM_NEUTRAL } = { cam: CAM_NEUTRAL };

const TrayAndSteam: React.FC<{ f: number; st: NonNullable<CharState> }> = ({ f, st }) => {
  const k = kz(st.z);
  // carried at A's hands until the sit; lands on the table f368-392
  let cx = st.x, bottom = st.y - 205 * k + st.pose.hipBob * k, w = 132 * k;
  if (f >= 368) {
    const t = easeInOut(seg(f, 368, 392));
    cx = lerp(st.x, TRAY_ON_TABLE.cx, t);
    bottom = lerp(st.y - 205, TRAY_ON_TABLE.bottom, t) - Math.sin(Math.PI * t) * 12;
    w = lerp(132, TRAY_ON_TABLE.w, t);
  }
  const h = w / (380 / 216);
  const steamY = bottom - h - 8 * (f >= 368 ? 1 : k);
  return (
    <>
      <Img src={SC("tray.png")} style={{ position: "absolute", left: cx - w / 2, top: bottom - h, width: w, height: h }} />
      {[0, 1].map((i) => {
        const ph = f / 26 + i * 2.4;
        return (
          <Img key={i} src={SC("steam.png")} style={{ position: "absolute", left: cx - 46 * (w / 132) + i * 24 * (w / 132) + Math.sin(ph) * 3, top: steamY - i * 5 - (0.5 + 0.5 * Math.sin(ph * 0.7)) * 4, width: 34 * (w / 132), height: 48 * (w / 132), opacity: 0.42 + 0.2 * (0.5 + 0.5 * Math.sin(ph * 0.9)), transform: `rotate(${Math.sin(ph) * 6}deg) scaleX(${i === 1 ? -1 : 1})` }} />
        );
      })}
    </>
  );
};

// ---------------- infographic object beat: the tally card ----------
// A clean digital card pinned ON the wall plane (z=460, so it tracks
// the wall exactly), upper-middle wall where the eating camera can
// read it. Front: "HARI MAKAN SENDIRI" + 7 tally marks that pop in
// one by one while A eats alone. After B sits, it flips over (during
// the camera pull-back) to a fresh card: a heart and the two of
// them — "BERDUA".
const TALLY_AT = [415, 438, 461, 484, 507, 530, 550];
const TallyCard: React.FC<{ f: number }> = ({ f }) => {
  if (f < 396) return null;
  const popT = seg(f, 398, 414);
  const pop = popT >= 1 ? 1 : easeOut(popT) + 0.16 * Math.sin(Math.PI * popT) * (1 - popT);
  const flipP = seg(f, 784, 808);
  const flipX = Math.cos(flipP * Math.PI);
  const back = flipP >= 0.5;
  const sway = Math.sin(f / 43) * 0.7;
  const mark = (i: number, style: React.CSSProperties) => {
    const t = easeOut(seg(f, TALLY_AT[i], TALLY_AT[i] + 6));
    if (t <= 0) return null;
    return <div key={i} style={{ position: "absolute", backgroundColor: "#7a4a21", borderRadius: 5, ...style, transform: `${(style.transform as string) ?? ""} scale(${t})` }} />;
  };
  const vMark = (i: number, x: number, rot: number) =>
    mark(i, { left: x, top: 100, width: 13, height: 58, transform: `rotate(${rot}deg)` });
  return (
    <div style={{ position: "absolute", left: 298, top: 193, width: 230, height: 264, transform: `rotate(${-2 + sway}deg) scale(${pop}) scaleX(${flipX.toFixed(3)})`, transformOrigin: "50% 8%" }}>
      <div style={{ position: "absolute", inset: 0, backgroundColor: "#fff8ec", borderRadius: 10, boxShadow: "0 7px 16px rgba(60,35,10,0.35)", transform: back ? "scaleX(-1)" : undefined }}>
        {/* pin */}
        <div style={{ position: "absolute", left: 107, top: 8, width: 16, height: 16, borderRadius: "50%", background: "radial-gradient(circle at 35% 30%, #ff9a8a, #d93a2b 70%)", boxShadow: "0 2px 3px rgba(0,0,0,0.3)" }} />
        {!back ? (
          <>
            <div style={{ marginTop: 30, textAlign: "center", fontFamily: "\"Baloo 2\", sans-serif", fontWeight: 700, fontSize: 21, lineHeight: 1.15, color: "#6b4423", letterSpacing: 0.4 }}>
              HARI MAKAN<br />SENDIRI
            </div>
            {vMark(0, 34, -3)}
            {vMark(1, 58, 2)}
            {vMark(2, 82, -2)}
            {vMark(3, 106, 3)}
            {mark(4, { left: 66, top: 88, width: 13, height: 80, transform: "rotate(-58deg)" })}
            {vMark(5, 146, -2)}
            {vMark(6, 170, 2)}
            {f >= 556 && (
              <div style={{ position: "absolute", left: 0, right: 0, bottom: 16, textAlign: "center", fontFamily: "\"Baloo 2\", sans-serif", fontWeight: 700, fontSize: 19, color: "#6b4423" }}>
                = 7 hari
              </div>
            )}
          </>
        ) : (
          <>
            <svg viewBox="0 0 100 90" style={{ position: "absolute", left: 75, top: 34, width: 80, height: 72 }}>
              <path d="M50 82 C20 58 8 40 8 25 C8 12 18 5 29 5 C39 5 47 11 50 20 C53 11 61 5 71 5 C82 5 92 12 92 25 C92 40 80 58 50 82 Z" fill="#d93a2b" />
            </svg>
            <svg viewBox="0 0 120 60" style={{ position: "absolute", left: 40, top: 118, width: 150, height: 75 }}>
              <circle cx="35" cy="30" r="24" fill="#f2c894" stroke="#7a4a21" strokeWidth="2.5" />
              <circle cx="85" cy="30" r="24" fill="#f2c894" stroke="#7a4a21" strokeWidth="2.5" />
              <circle cx="27" cy="26" r="3.4" fill="#3a2410" />
              <circle cx="43" cy="26" r="3.4" fill="#3a2410" />
              <circle cx="77" cy="26" r="3.4" fill="#3a2410" />
              <circle cx="93" cy="26" r="3.4" fill="#3a2410" />
              <path d="M27 38 Q35 46 43 38" stroke="#3a2410" strokeWidth="2.5" fill="none" strokeLinecap="round" />
              <path d="M77 38 Q85 46 93 38" stroke="#3a2410" strokeWidth="2.5" fill="none" strokeLinecap="round" />
              <path d="M11 22 Q35 -2 59 22 L59 12 Q35 -8 11 12 Z" fill="#2b2b2b" />
              <path d="M61 22 Q85 -2 109 22 L109 12 Q85 -8 61 12 Z" fill="#2b2b2b" />
            </svg>
            <div style={{ position: "absolute", left: 0, right: 0, bottom: 15, textAlign: "center", fontFamily: "\"Baloo 2\", sans-serif", fontWeight: 700, fontSize: 23, color: "#a33327", letterSpacing: 1.5 }}>
              BERDUA
            </div>
          </>
        )}
      </div>
    </div>
  );
};

// ---------------- the stage ----------------
export const HidupTest3Video: React.FC = () => {
  useFont();
  const f = useCurrentFrame();
  const cam = camAt(CAM_KEYS, f);
  FigureCam.cam = cam;
  const A = stateA(f);
  const B = stateB(f);

  // foreground occluders fade OUT as the close-up push passes them
  // (their plane's dolly scale would invert beyond dolly 420) and
  // fade back IN on the pull-back
  const fgOpacity = clamp01(1 - seg(f, 704, 724) + seg(f, 784, 808));

  // B's near-camera silhouette pass (camera frozen f520-565)
  const silT = seg(f, 518, 564);
  const silActive = f >= 518 && f <= 564;
  const silSX = lerp(-480, 1080, easeInOut(silT));
  const silPos = screenToPlane(-420, cam, silSX, 300);
  const silW = 411 * silPos.invScale, silH = 680 * silPos.invScale;

  const aFar = A !== null && A.z > 260;
  const bFar = B !== null && B.z > 260;
  const aSeatedMode = A !== null && f >= 360;
  const bSeatedMode = B !== null && f >= 690;

  return (
    <AbsoluteFill style={{ backgroundColor: "#dceef7", overflow: "hidden" }}>
      {/* far exterior, seen through the wall's real holes */}
      <Plane z={800} cam={cam} haze>
        <Img src={SC("far.jpg")} style={{ position: "absolute", left: -90, top: -200, width: 900, height: 1800 }} />
      </Plane>
      {/* back wall with punched window/door holes */}
      <Plane z={460} cam={cam}>
        <Img src={SC("wall.png")} style={{ position: "absolute", left: -100, top: -180, width: 920, height: 1635 }} />
      </Plane>
      {/* floor */}
      <Plane z={60} cam={cam}>
        <Img src={SC("floor.png")} style={{ position: "absolute", left: -170, top: 879, width: 1060, height: 507 }} />
      </Plane>
      {/* far characters walk BEHIND the counter */}
      {A && aFar && <Figure tag="a" st={A} parts="full" tray f={f} />}
      {B && bFar && <Figure tag="b" st={B} parts="full" f={f} />}
      {/* mid-set counter row */}
      <Plane z={260} cam={cam}>
        <Img src={SC("counter.png")} style={{ position: "absolute", left: -160, top: 715, width: 620, height: 219 }} />
        <Shadow x={150} y={950} w={600} o={0.16} />
      </Plane>
      {/* the tally card, pinned on the wall (same plane as the wall,
          soft blur so its text stays readable) */}
      <Plane z={460} cam={cam} soft>
        <TallyCard f={f} />
      </Plane>
      {/* front bench (z=0) */}
      <Plane z={0} cam={cam}>
        <Shadow x={360} y={1192} w={700} o={0.20} />
        <Img src={SC("bench.png")} style={{ position: "absolute", left: BENCH.left, top: BENCH.top, width: BENCH.w, height: BENCH.h }} />
      </Plane>
      {/* seated legs slide behind the table (v6 layering) */}
      {A && aSeatedMode && A.seated && <Figure tag="a" st={A} parts="legs" f={f} />}
      {B && bSeatedMode && B.seated && <Figure tag="b" st={B} parts="legs" f={f} />}
      {/* the ONE table (solid front panel hides the seated legs —
          the digital table sprite is a slab on open legs) */}
      <Plane z={0} cam={cam}>
        <Shadow x={390} y={1156} w={620} o={0.20} />
        <div style={{ position: "absolute", left: TABLE.left + 26, top: TABLE.top + TABLE.h * 0.52, width: TABLE.w - 52, height: TABLE.h * 0.48, background: "linear-gradient(#8fd0c2, #6fb8a8)", borderRadius: "0 0 8px 8px" }} />
        <Img src={SC("table.png")} style={{ position: "absolute", left: TABLE.left, top: TABLE.top, width: TABLE.w, height: TABLE.h }} />
      </Plane>
      {/* near/walking figures in full; seated figures upper only */}
      {A && !aFar && <Figure tag="a" st={A} parts={aSeatedMode && A.seated ? "upper" : "full"} tray={!aSeatedMode} f={f} />}
      {B && !bFar && <Figure tag="b" st={B} parts={bSeatedMode && B.seated ? "upper" : "full"} f={f} />}
      {/* tray on the table once A sits (fades out for the close-up) */}
      {A && aSeatedMode && (
        <div style={{ position: "absolute", inset: 0, opacity: clamp01(1 - seg(f, 712, 730) + seg(f, 784, 800)) }}>
          <Plane z={0} cam={cam}><TrayAndSteam f={f} st={A} /></Plane>
        </div>
      )}
      {/* foreground occluders: giant lamps + leaves sweep the lens */}
      <Plane z={-280} cam={cam}>
        <div style={{ position: "absolute", left: -40, top: -150, width: 300, height: 501, opacity: fgOpacity, transform: `rotate(${Math.sin(f / 90) * 1.3}deg)`, transformOrigin: "50% 0%" }}>
          <Img src={SC("fg-lamp-a.png")} style={{ width: 300, height: 501 }} />
        </div>
        <div style={{ position: "absolute", left: 480, top: -170, width: 240, height: 402, opacity: fgOpacity, transform: `rotate(${Math.sin(f / 83 + 2) * 1.1}deg)`, transformOrigin: "50% 0%" }}>
          <Img src={SC("fg-lamp-b.png")} style={{ width: 240, height: 402 }} />
        </div>
        <div style={{ position: "absolute", left: 545, top: -40, width: 320, height: 494, opacity: fgOpacity, transform: `rotate(${Math.sin(f / 97 + 4) * 1.5}deg)`, transformOrigin: "50% 0%" }}>
          <Img src={SC("fg-leaves.png")} style={{ width: 320, height: 494 }} />
        </div>
      </Plane>
      {/* B crosses as a near-camera silhouette */}
      {silActive && (
        <Plane z={-420} cam={cam}>
          <Img src={SC("silhouette.png")} style={{ position: "absolute", left: silPos.left, top: silPos.top, width: silW, height: silH, opacity: 0.95, filter: "blur(6px) brightness(0.38)" }} />
        </Plane>
      )}
    </AbsoluteFill>
  );
};
