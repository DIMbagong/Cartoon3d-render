// HidupTest720 — Bukti visual standar animasi v6 (perintah deaji
// 2026-12-04 19:38): boneka kertas BERARTIKULASI (kepala multi-ekspresi
// + pupil profil, lengan bersendi bahu-siku, kaki bersendi pinggul-
// lutut) dianimasikan dari kode; SATU set kantin utuh (lempeng KOSONG,
// bangku & meja sprite tunggal); palet siang cerah jenuh.
// Adegan = pembangunan ulang adegan kantin Syukur: A masuk membawa
// nampan (siklus jalan), duduk sendiri makan bersendok, sedih melirik
// kursi kosong; B masuk, melambai, duduk di SEBELAH A di bangku yang
// SAMA; A terkejut lalu tersenyum; keduanya terus bergerak mikro.
// SILENT — tanpa <Audio>; musik bed sintesis di-mux saat rakit.
import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from "remotion";

export const HIDUPTEST_TOTAL = 630;
const TOTAL = HIDUPTEST_TOTAL;

// ---------------- helpers ----------------
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const easeInOut = (t: number) => { t = clamp01(t); return t * t * (3 - 2 * t); };
const easeOut = (t: number) => { t = clamp01(t); return 1 - Math.pow(1 - t, 3); };
const seg = (f: number, a: number, b: number) => clamp01((f - a) / (b - a));
const pulse = (f: number, a: number, b: number) => Math.sin(Math.PI * seg(f, a, b));

// ---------------- set geometry (720x1280) ----------------
const FLOOR_WALK = 1184;
const FLOOR_SEAT = 1150;
const BENCH = { w: 890, h: 316, left: -85, top: FLOOR_SEAT - 316 }; // seatY ≈ 1006
const TABLE = { w: 787, h: 235, left: -33, top: 1152 - 235 }; // top edge slab ≈ 955
const TRAY_ON_TABLE = { cx: 292, bottom: 960, w: 152 };

// ---------------- puppet metrics ----------------
// natural aspects measured from the cut sprites
const PARTS = {
  a: { headAsp: 0.812, torsoAsp: 0.922, uaAsp: 0.474, faAsp: 0.384, thAsp: 142 / 218, shAsp: 248 / 274, uaOx: 0.55, faOx: 0.46, thOx: 0.52, shOx: 0.263, lookOx: 0.68 },
  b: { headAsp: 0.80, torsoAsp: 0.837, uaAsp: 0.436, faAsp: 0.353, thAsp: 151 / 235, shAsp: 300 / 316, uaOx: 0.55, faOx: 0.46, thOx: 0.51, shOx: 0.262, lookOx: 0.676 },
} as const;
type Tag = keyof typeof PARTS;
const HEAD_H = 126, TORSO_H = 254, UA_L = 97, FA_L = 102, TH_L = 86, SH_H = 120;
const LEG_TOT = TH_L + SH_H - 12; // 194
const HIP_STAND = -LEG_TOT; // -194
const HIP_SIT = -140;
const TORSO_TOP = HIP_STAND + 28 - TORSO_H; // -420 (standing reference)

type Pose = {
  x: number; groundY: number; flip: 1 | -1; sit: number;
  thighL: number; shinL: number; thighR: number; shinR: number;
  upperL: number; foreL: number; upperR: number; foreR: number;
  head: string; headRot: number; headDx: number; headDy: number;
  squash: number; breath: number; hipBob: number; spoon: boolean;
};

const S = (n: string) => staticFile(`hiduptest/${n}`);

// ---------------- puppet rendering ----------------
const Legs: React.FC<{ tag: Tag; pose: Pose }> = ({ tag, pose }) => {
  const P = PARTS[tag];
  const hipY = lerp(HIP_STAND, HIP_SIT, pose.sit) + pose.hipBob;
  const thScaleY = lerp(1, 0.45, pose.sit);
  const mkLeg = (side: 1 | -1, thigh: number, shin: number) => {
    const thighEff = lerp(thigh, side * 8, pose.sit);
    const shinEff = lerp(shin, side * 12, pose.sit);
    const thW = TH_L * P.thAsp, shW = SH_H * P.shAsp;
    // seated: mirror the far shin around its ankle column (same left/origin
    // as unmirrored) so the two shoes point outward, not crossed
    const mirrorShin = side < 0 && pose.sit > 0.5;
    const shinOx = P.shOx;
    return (
      <div style={{ position: "absolute", left: side * 27, top: hipY, width: 0, height: 0, transform: `rotate(${thighEff}deg)`, transformOrigin: "0 0" }}>
        <Img src={S(`thigh-${tag}.png`)} style={{ position: "absolute", left: -P.thOx * thW, top: -3, width: thW, height: TH_L, transform: `scaleY(${thScaleY})`, transformOrigin: "50% 0%" }} />
        <div style={{ position: "absolute", left: 0, top: TH_L * thScaleY, width: 0, height: 0, transform: `rotate(${shinEff}deg)`, transformOrigin: "0 0" }}>
          <Img src={S(`shin-${tag}.png`)} style={{ position: "absolute", left: -shinOx * shW, top: -3, width: shW, height: SH_H, transform: mirrorShin ? "scaleX(-1)" : undefined, transformOrigin: `${shinOx * 100}% 0%` }} />
        </div>
      </div>
    );
  };
  return (
    <div style={{ position: "absolute", left: pose.x, top: pose.groundY, width: 0, height: 0, transform: `scaleX(${pose.flip}) scale(${1 + (1 - pose.squash) * 0.6}, ${pose.squash})`, transformOrigin: "0 0" }}>
      {mkLeg(-1, pose.thighL, pose.shinL)}
      {mkLeg(1, pose.thighR, pose.shinR)}
    </div>
  );
};

const Upper: React.FC<{ tag: Tag; pose: Pose }> = ({ tag, pose }) => {
  const P = PARTS[tag];
  const torsoW = TORSO_H * P.torsoAsp;
  const breathPx = 1.7 * Math.sin(pose.breath);
  const hipY = lerp(HIP_STAND, HIP_SIT, pose.sit) + pose.hipBob;
  const torsoTop = hipY + 28 - TORSO_H;
  const shoulderY = torsoTop + 42;
  const shoulderX = torsoW * 0.365;
  const uaW = UA_L * P.uaAsp, faW = FA_L * P.faAsp;
  const headW = HEAD_H * P.headAsp;
  const headFile = `head-${tag}-${pose.head}.png`;
  const headOx = pose.head === "look" ? P.lookOx : 0.5;

  const mkArm = (side: 1 | -1, upper: number, fore: number, withSpoon: boolean) => (
    <div style={{ position: "absolute", left: side * shoulderX, top: shoulderY, width: 0, height: 0, transform: `rotate(${upper}deg)`, transformOrigin: "0 0" }}>
      <Img src={S(`upperarm-${tag}.png`)} style={{ position: "absolute", left: -P.uaOx * uaW, top: -6, width: uaW, height: UA_L }} />
      <div style={{ position: "absolute", left: 0, top: UA_L - 4, width: 0, height: 0, transform: `rotate(${fore}deg)`, transformOrigin: "0 0" }}>
        <Img src={S(`forearm-${tag}.png`)} style={{ position: "absolute", left: -P.faOx * faW, top: -4, width: faW, height: FA_L }} />
        {withSpoon && (
          <Img src={S("spoon.png")} style={{ position: "absolute", left: -30, top: FA_L - 8, width: 42, height: 29, transform: "rotate(18deg)", transformOrigin: "80% 12%" }} />
        )}
      </div>
    </div>
  );

  return (
    <div style={{ position: "absolute", left: pose.x, top: pose.groundY, width: 0, height: 0, transform: `scaleX(${pose.flip}) scale(${1 + (1 - pose.squash) * 0.6}, ${pose.squash})`, transformOrigin: "0 0" }}>
      {mkArm(-1, pose.upperL, pose.foreL, false)}
      <Img src={S(`torso-${tag}.png`)} style={{ position: "absolute", left: -torsoW / 2, top: torsoTop, width: torsoW, height: TORSO_H, transform: `scaleY(${1 + 0.012 * Math.sin(pose.breath)})`, transformOrigin: "50% 100%" }} />
      {mkArm(1, pose.upperR, pose.foreR, pose.spoon)}
      <div style={{ position: "absolute", left: pose.headDx, top: torsoTop + 4 + pose.headDy + breathPx, width: headW, height: HEAD_H, transform: `translate(${-headOx * headW}px, ${-HEAD_H + 6}px) rotate(${pose.headRot}deg)`, transformOrigin: `${headOx * 100}% 92%` }}>
        <Img src={S(headFile)} style={{ width: headW, height: HEAD_H }} />
      </div>
    </div>
  );
};

// ---------------- choreography ----------------
const walkAngles = (phase: number) => {
  const s = Math.sin(phase);
  return {
    thighL: s * 26, thighR: -s * 26,
    shinL: 4 + Math.max(0, Math.sin(phase - 2.1)) * 34,
    shinR: 4 + Math.max(0, Math.sin(phase + Math.PI - 2.1)) * 34,
    bob: -Math.abs(Math.sin(phase)) * 4.5,
  };
};
const restLegs = { thighL: 0, shinL: 2, thighR: 0, shinR: 2, bob: 0 };
const blendLegs = (w: ReturnType<typeof walkAngles>, t: number) => ({
  thighL: lerp(w.thighL, 0, t), shinL: lerp(w.shinL, 2, t),
  thighR: lerp(w.thighR, 0, t), shinR: lerp(w.shinR, 2, t), bob: lerp(w.bob, 0, t),
});
// bite curve: raise (0-.45), hold (.45-.6), lower (.6-1)
const biteCurve = (f: number, a: number, b: number) => {
  const t = seg(f, a, b);
  if (t <= 0 || t >= 1) return 0;
  if (t < 0.45) return easeOut(t / 0.45);
  if (t < 0.6) return 1;
  return 1 - easeInOut((t - 0.6) / 0.4);
};
const BLINKS_A = [30, 98, 190, 255, 322, 392, 470, 560, 602];
const BLINKS_B = [360, 415, 503, 530, 576, 616];
const blinking = (f: number, list: number[]) => list.some((b) => f >= b && f < b + 3);

function poseA(f: number): Pose {
  const breath = (f / 47) * Math.PI * 2;
  // ---- x & legs ----
  let x = 300, groundY = FLOOR_SEAT, sit = 1, legs = restLegs, hipBob = 0;
  if (f < 140) {
    const t = easeInOut(seg(f, 0, 140));
    x = lerp(40, 300, t);
    groundY = FLOOR_WALK;
    sit = 0;
    const phase = ((x - 40) / 44) * Math.PI;
    legs = walkAngles(phase);
    hipBob = legs.bob;
  } else if (f < 150) {
    groundY = FLOOR_WALK; sit = 0;
    const phase = ((300 - 40) / 44) * Math.PI;
    legs = blendLegs(walkAngles(phase), seg(f, 140, 150));
  } else if (f < 178) {
    const t = easeInOut(seg(f, 150, 178));
    sit = t;
    groundY = lerp(FLOOR_WALK, FLOOR_SEAT, t);
    legs = restLegs;
    hipBob = -Math.sin(Math.PI * t) * 5;
  }
  if (f >= 178) { sit = 1; groundY = FLOOR_SEAT; legs = restLegs; }

  // ---- arms ----
  let upperL = 6, foreL = 12, upperR = -10, foreR = -38, spoon = false;
  if (f < 150) { // carrying the tray with both hands
    upperL = 14; foreL = 98; upperR = -14; foreR = -98;
  } else if (f < 182) {
    const t = easeInOut(seg(f, 150, 182));
    upperL = lerp(14, 6, t); foreL = lerp(98, 12, t);
    upperR = lerp(-14, -10, t); foreR = lerp(-98, -38, t);
  }
  if (f >= 178) {
    spoon = true;
    let bite = 0;
    for (const [a, b] of [[186, 214], [248, 276], [302, 330], [352, 384], [410, 442], [604, 630]] as const) {
      bite = Math.max(bite, biteCurve(f, a, b));
    }
    // right forearm sweeps from rest (-38, hand at tray) up-inward to the
    // mouth (+140 aims the hand at the chin from the low elbow)
    foreR = -38 + 178 * bite + Math.sin(f / 9) * 2.5;
    upperR = -10 + 8 * bite;
    foreL = 12 + Math.sin(f / 11 + 1) * 2;
  }

  // ---- head & expression ----
  let head = "neutral", headRot = 0, headDx = 0, headDy = 0;
  if (f < 140) { // looking around for a seat while walking
    headRot = 9 * pulse(f, 38, 64) - 9 * pulse(f, 86, 112);
    headDx = 3 * pulse(f, 38, 64) - 3 * pulse(f, 86, 112);
  }
  if (f >= 200 && f < 512) head = "sad";
  if (f >= 262 && f < 300) { head = "look"; headRot = 0; } // glance at the empty seat
  if (f >= 428 && f < 505) { head = "look"; } // looks up at B arriving
  if (f >= 200 && f < 512) { // sad posture: slight downward tilt between glances
    if (head === "sad") { headRot = 5; headDy = 3; }
  }
  // eating dip follows the spoon
  if (f >= 178 && f < 505) {
    let bite = 0;
    for (const [a, b] of [[186, 214], [248, 276], [302, 330], [352, 384], [410, 442]] as const) {
      bite = Math.max(bite, biteCurve(f, a, b));
    }
    if (head === "sad" || head === "neutral") { headDy += 4 * bite; headRot += 4 * bite; }
  }
  let squash = 1;
  if (f >= 512 && f < 545) { head = "surprise"; headRot = 7; squash = 1 + 0.05 * Math.sin(Math.PI * seg(f, 512, 528)); }
  if (f >= 545) { head = "smile"; headRot = 6; }
  if (f >= 578 && f < 608) head = "happy";
  if (f >= 582 && f < 606) { // two nods at B's story
    headDy += 3.5 * Math.abs(Math.sin(Math.PI * seg(f, 582, 606) * 2));
    headRot += 2 * Math.sin(Math.PI * seg(f, 582, 606) * 2);
  }
  if (blinking(f, BLINKS_A)) head = "blink";
  return { x, groundY, flip: 1, sit, thighL: legs.thighL, shinL: legs.shinL, thighR: legs.thighR, shinR: legs.shinR, upperL, foreL, upperR, foreR, head, headRot, headDx, headDy, squash, breath, hipBob, spoon };
}

function poseB(f: number): Pose | null {
  if (f < 328) return null;
  const breath = (f / 47) * Math.PI * 2 + 2.1;
  let x = 486, groundY = FLOOR_SEAT, sit = 1, legs = restLegs, hipBob = 0;
  if (f < 442) {
    const t = easeOut(seg(f, 330, 442));
    x = lerp(806, 486, t);
    groundY = FLOOR_WALK; sit = 0;
    const phase = ((806 - x) / 44) * Math.PI;
    legs = walkAngles(phase);
    hipBob = legs.bob;
  } else if (f < 452) {
    groundY = FLOOR_WALK; sit = 0;
    const phase = ((806 - 486) / 44) * Math.PI;
    legs = blendLegs(walkAngles(phase), seg(f, 442, 452));
  } else if (f < 482) { groundY = FLOOR_WALK; sit = 0; legs = restLegs; }
  else if (f < 512) {
    const t = easeInOut(seg(f, 482, 512));
    sit = t; groundY = lerp(FLOOR_WALK, FLOOR_SEAT, t); legs = restLegs;
    hipBob = -Math.sin(Math.PI * t) * 5;
  }
  // ---- arms ----
  let upperL = 8, foreL = 30, upperR = -8, foreR = -32;
  if (f < 452 && sit === 0) { // free arm swing while walking
    const phase = ((806 - x) / 44) * Math.PI;
    const s = Math.sin(phase);
    upperL = -s * 16; upperR = s * 16; foreL = 18 + s * 7; foreR = -18 + s * 7;
  }
  if (f >= 458 && f < 486) { // wave with the near (local-right) arm toward A;
    // it renders in front of the torso, raised up-outward in local space
    const t = seg(f, 458, 486);
    const env = Math.sin(Math.PI * Math.min(1, t * 1.15));
    upperR = lerp(-8, -115, easeOut(seg(f, 458, 470)));
    if (f >= 478) upperR = lerp(-115, -10, easeInOut(seg(f, 478, 486)));
    foreR = -15 + Math.sin((f - 458) / 3.1) * 18 * env;
    upperL = 8; foreL = 30;
  }
  if (f >= 512) { // seated: talking gesture with local-right forearm
    upperL = 8; foreL = 30; upperR = -10;
    foreR = -34;
    if (f >= 552 && f < 602) {
      const env = Math.sin(Math.PI * seg(f, 552, 602));
      foreR = -34 - 15 * (0.5 + 0.5 * Math.sin((f - 552) * 0.55)) * env;
      upperR = -10 - 4 * env;
    }
    foreL = 30 + Math.sin(f / 10) * 2;
    foreR += Math.sin(f / 8 + 2) * 2;
  }
  // ---- head ----
  let head = "neutral", headRot = 0, headDy = 0;
  if (f >= 452) head = "smile";
  if (f >= 486 && f < 512) head = "smile";
  if (f >= 520 && f < 548) { head = "look"; } // glances at A while settling (profile flipped by container)
  if (f >= 578 && f < 608) head = "happy";
  if (f >= 608) head = "smile";
  if (blinking(f, BLINKS_B)) head = "blink";
  return { x, groundY, flip: -1, sit, thighL: legs.thighL, shinL: legs.shinL, thighR: legs.thighR, shinR: legs.shinR, upperL, foreL, upperR, foreR, head, headRot, headDx: 0, headDy, squash: 1, breath, hipBob, spoon: false };
}

// ---------------- scene ----------------
const Shadow: React.FC<{ x: number; y: number; w: number; o: number }> = ({ x, y, w, o }) => (
  <div style={{ position: "absolute", left: x - w / 2, top: y - w * 0.055, width: w, height: w * 0.11, borderRadius: "50%", background: "radial-gradient(ellipse at center, rgba(40,26,10,0.55) 0%, rgba(40,26,10,0) 68%)", opacity: o }} />
);

export const HidupTestVideo: React.FC = () => {
  const f = useCurrentFrame();
  const A = poseA(f);
  const B = poseB(f);
  const camScale = 1 + 0.09 * easeInOut(seg(f, 0, TOTAL - 1));

  // tray: carried by A until f152, lands on the table f152-174
  let trayCx = A.x, trayBottom = FLOOR_WALK - 318 + A.hipBob, trayW = 132;
  if (f >= 152) {
    const t = easeInOut(seg(f, 152, 174));
    trayCx = lerp(A.x, TRAY_ON_TABLE.cx, t);
    trayBottom = lerp(FLOOR_WALK - 318, TRAY_ON_TABLE.bottom, t) - Math.sin(Math.PI * t) * 12;
    trayW = lerp(132, TRAY_ON_TABLE.w, t);
  }
  const trayH = trayW / (832 / 388);
  const steamY = trayBottom - trayH - 26;

  const aBehindTable = A.sit > 0.35;
  const bBehindTable = B !== null && B.sit > 0.35;

  return (
    <AbsoluteFill style={{ backgroundColor: "#f7ead2", overflow: "hidden" }}>
      <div style={{ position: "absolute", inset: 0, transform: `scale(${camScale})`, transformOrigin: "50% 58%" }}>
        <Img src={S("bg-canteen.jpg")} style={{ position: "absolute", left: -8, top: -8, width: 736, height: 1296, objectFit: "cover" }} />
        {/* ONE bench, ONE table */}
        <Shadow x={360} y={1156} w={760} o={0.20} />
        <Img src={S("bench.png")} style={{ position: "absolute", left: BENCH.left, top: BENCH.top, width: BENCH.w, height: BENCH.h }} />
        {aBehindTable && <Legs tag="a" pose={A} />}
        {bBehindTable && B && <Legs tag="b" pose={B} />}
        <Shadow x={360} y={1160} w={680} o={0.20} />
        <Img src={S("table.png")} style={{ position: "absolute", left: TABLE.left, top: TABLE.top, width: TABLE.w, height: TABLE.h }} />
        {!aBehindTable && <Legs tag="a" pose={A} />}
        {!bBehindTable && B && <Legs tag="b" pose={B} />}
        {A.sit < 0.9 && <Shadow x={A.x} y={A.groundY + 6} w={120} o={0.22} />}
        {B && B.sit < 0.9 && <Shadow x={B.x} y={B.groundY + 6} w={120} o={0.22} />}
        <Upper tag="a" pose={A} />
        {B && <Upper tag="b" pose={B} />}
        {/* tray + steam */}
        <Img src={S("tray.png")} style={{ position: "absolute", left: trayCx - trayW / 2, top: trayBottom - trayH, width: trayW, height: trayH }} />
        {[0, 1].map((i) => {
          const ph = f / 26 + i * 2.4;
          return (
            <Img key={i} src={S("steam.png")} style={{ position: "absolute", left: trayCx - 52 + i * 34 + Math.sin(ph) * 4, top: steamY - (i * 7) - (0.5 + 0.5 * Math.sin(ph * 0.7)) * 5, width: 52, height: 38, opacity: 0.55 + 0.3 * (0.5 + 0.5 * Math.sin(ph * 0.9)), transform: `rotate(${Math.sin(ph) * 6}deg) scaleX(${i === 1 ? -1 : 1})` }} />
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
