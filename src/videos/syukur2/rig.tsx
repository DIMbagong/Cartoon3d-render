// rig.tsx — boneka vektor PROPORSI NORMAL untuk rebuild Syukur2
// (gaya explainer HashMicro, perintah deaji 2026-12-05 16:03).
// Semua part digambar dari kode SVG: segmen lengan/kaki berbentuk
// kapsul dengan DISK SENDI sepusat persis di pivot — saat segmen
// berotasi, disk ikut berotasi pada pusatnya sendiri sehingga sendi
// SELALU tertutup di semua sudut (celah "lengan lepas" mustahil
// secara konstruksi). Koordinat lokal: asal di titik kaki (tanah),
// +y ke bawah, badan membentang ke y negatif.
import React from "react";
import { CamState, Plane } from "../hiduptest2/CameraStage";

export const CamRef: { cam: CamState | null } = { cam: null };

export type Pose = {
  flip: 1 | -1; sit: number;
  thighL: number; shinL: number; thighR: number; shinR: number;
  upperL: number; foreL: number; upperR: number; foreR: number;
  head: string; headRot: number; headDx: number; headDy: number;
  squash: number; breath: number; hipBob: number;
};
export const basePose = (over: Partial<Pose>): Pose => ({
  flip: 1, sit: 0, thighL: 0, shinL: 2, thighR: 0, shinR: 2,
  upperL: 10, foreL: 22, upperR: -10, foreR: -22,
  head: "neutral", headRot: 0, headDx: 0, headDy: 0,
  squash: 1, breath: 0, hipBob: 0, ...over,
});

export type Build = {
  H: number; headH: number; headW: number;
  torsoTop: number; hipY: number; torsoW: number;
  uaL: number; faL: number; thL: number; shL: number;
  skin: string; hair: string;
  hairStyle: "bun" | "bunSide" | "short" | "cap";
  topColor: string; sleeveColor: string;
  dress?: string; sash?: string; batik?: boolean; collar?: boolean;
  bottomColor: string; bottomType: "pants" | "shorts" | "dress";
  sandal: string;
};

export const ADULT = { H: 980, headH: 140, headW: 116, torsoTop: -840, hipY: -520, torsoW: 174, uaL: 150, faL: 140, thL: 250, shL: 270 };
export const CHILD = { H: 800, headH: 130, headW: 108, torsoTop: -670, hipY: -420, torsoW: 152, uaL: 118, faL: 112, thL: 205, shL: 215 };

export const BUILDS: Record<string, Build> = {
  ibu: { ...ADULT, skin: "#c98a5e", hair: "#26221f", hairStyle: "bun", topColor: "#3a86e0", sleeveColor: "#3a86e0", dress: "#3a86e0", sash: "#ffb703", bottomColor: "#3a86e0", bottomType: "dress", sandal: "#8a5a33" },
  anak: { ...CHILD, skin: "#cf9463", hair: "#26221f", hairStyle: "short", topColor: "#2e933c", sleeveColor: "#2e933c", bottomColor: "#274b8f", bottomType: "shorts", sandal: "#d23b3b", collar: true },
  ayah: { ...ADULT, skin: "#c98a5e", hair: "#26221f", hairStyle: "short", topColor: "#c9a06a", sleeveColor: "#c9a06a", batik: true, bottomColor: "#7a7f87", bottomType: "pants", sandal: "#8a5a33", collar: true },
  tetangga1: { ...ADULT, skin: "#d09a68", hair: "#26221f", hairStyle: "bunSide", topColor: "#8e44ad", sleeveColor: "#8e44ad", dress: "#8e44ad", bottomColor: "#8e44ad", bottomType: "dress", sandal: "#6c3483" },
  tetangga2: { ...ADULT, skin: "#c98a5e", hair: "#26221f", hairStyle: "cap", topColor: "#9aa0a6", sleeveColor: "#9aa0a6", bottomColor: "#4a4f55", bottomType: "pants", sandal: "#5d4037", collar: true },
};
/** Jarak vertikal pinggul→telapak saat duduk (paha terlipat 0,28). */
export const sitDrop = (b: Build) => b.thL * 0.28 + b.shL;

// ---------------- ekspresi wajah ----------------
type Face = { eyes: string; brows: string; mouth: string };
const FACES: Record<string, Face> = {
  neutral: { eyes: "open", brows: "soft", mouth: "slight" },
  smile: { eyes: "open", brows: "soft", mouth: "smile" },
  happy: { eyes: "open", brows: "raised", mouth: "grin" },
  bliss: { eyes: "closed", brows: "raised", mouth: "grin" },
  thinking: { eyes: "look", brows: "raised", mouth: "pressed" },
  sad: { eyes: "open", brows: "worry", mouth: "frown" },
  surprised: { eyes: "wide", brows: "raised", mouth: "o" },
  determined: { eyes: "open", brows: "angled", mouth: "flat" },
  tired: { eyes: "half", brows: "worry", mouth: "flat" },
  laugh: { eyes: "closed", brows: "raised", mouth: "laugh" },
  look: { eyes: "look", brows: "soft", mouth: "slight" },
  blink: { eyes: "blink", brows: "soft", mouth: "slight" },
};

const Eyes: React.FC<{ kind: string; x: number; y: number }> = ({ kind, x, y }) => {
  const s = x < 0 ? -1 : 1;
  if (kind === "blink") return <path d={`M ${x - 9} ${y} L ${x + 9} ${y}`} stroke="#3a2a1c" strokeWidth={3.4} strokeLinecap="round" />;
  if (kind === "closed") return <path d={`M ${x - 10} ${y + 1} Q ${x} ${y - 11} ${x + 10} ${y + 1}`} stroke="#3a2a1c" strokeWidth={3.6} fill="none" strokeLinecap="round" />;
  if (kind === "half") return (<g>
    <ellipse cx={x} cy={y + 2} rx={10} ry={7} fill="#fff" />
    <circle cx={x} cy={y + 3.5} r={5.6} fill="#6b4423" /><circle cx={x} cy={y + 3.5} r={2.8} fill="#241a12" />
    <path d={`M ${x - 11} ${y - 2} L ${x + 11} ${y - 2}`} stroke="#3a2a1c" strokeWidth={3.4} strokeLinecap="round" />
  </g>);
  const wide = kind === "wide";
  const dx = kind === "look" ? 4.2 * s : 0;
  return (<g>
    <ellipse cx={x} cy={y} rx={wide ? 12 : 10.5} ry={wide ? 14.5 : 12.5} fill="#fff" />
    <circle cx={x + dx} cy={y + 1} r={wide ? 5.6 : 6.8} fill="#6b4423" />
    <circle cx={x + dx} cy={y + 1} r={wide ? 2.9 : 3.4} fill="#241a12" />
    <circle cx={x + dx + 2.4} cy={y - 2.6} r={1.9} fill="#fff" />
  </g>);
};
const Brow: React.FC<{ kind: string; x: number; y: number }> = ({ kind, x, y }) => {
  const s = x < 0 ? -1 : 1;
  const d = kind === "raised" ? `M ${x - 13} ${y + 1} Q ${x} ${y - 8} ${x + 13} ${y}`
    : kind === "worry" ? `M ${x - 13 * s} ${y + 4} Q ${x} ${y - 3} ${x + 13 * s} ${y - 6}`
    : kind === "angled" ? `M ${x - 13 * s} ${y - 5} Q ${x} ${y - 2} ${x + 13 * s} ${y + 4}`
    : `M ${x - 13} ${y + 1} Q ${x} ${y - 5} ${x + 13} ${y}`;
  return <path d={d} stroke="#3a2a1c" strokeWidth={3.6} fill="none" strokeLinecap="round" />;
};
const Mouth: React.FC<{ kind: string; y: number }> = ({ kind, y }) => {
  const st = { stroke: "#7a4632", strokeWidth: 3.4, fill: "none", strokeLinecap: "round" as const };
  switch (kind) {
    case "smile": return <path d={`M -13 ${y - 1} Q 0 ${y + 10} 13 ${y - 1}`} {...st} />;
    case "grin": return (<g><path d={`M -14 ${y - 2} Q 0 ${y + 16} 14 ${y - 2} Q 0 ${y + 5} -14 ${y - 2} Z`} fill="#8a4638" /><path d={`M -11 ${y - 1} Q 0 ${y + 5} 11 ${y - 1} L 9 ${y + 2} Q 0 ${y + 7} -9 ${y + 2} Z`} fill="#fff" /></g>);
    case "laugh": return (<g><path d={`M -16 ${y - 3} Q 0 ${y + 23} 16 ${y - 3} Q 0 ${y + 8} -16 ${y - 3} Z`} fill="#8a4638" /><ellipse cx={0} cy={y + 10} rx={7} ry={4} fill="#d96a5a" /></g>);
    case "flat": return <path d={`M -9 ${y} L 9 ${y}`} {...st} />;
    case "pressed": return <path d={`M 1 ${y} L 14 ${y + 1.5}`} {...st} />;
    case "frown": return <path d={`M -11 ${y + 5} Q 0 ${y - 5} 11 ${y + 5}`} {...st} />;
    case "o": return <ellipse cx={0} cy={y + 2} rx={6} ry={8} fill="#7a3b2e" />;
    default: return <path d={`M -9 ${y} Q 0 ${y + 6} 9 ${y}`} {...st} />;
  }
};

const Head: React.FC<{ b: Build; pose: Pose }> = ({ b, pose }) => {
  const hh = b.headH, hw = b.headW;
  const face = FACES[pose.head] ?? FACES.neutral;
  const eyeY = -hh * 0.47, eyeX = hw * 0.215, browY = eyeY - hh * 0.17;
  return (
    <g transform={`translate(${pose.headDx} ${b.torsoTop + 4 + pose.headDy}) rotate(${pose.headRot})`}>
      {b.hairStyle === "bun" && <circle cx={0} cy={-hh - 4} r={19} fill={b.hair} />}
      {b.hairStyle === "bunSide" && <circle cx={hw * 0.42} cy={-hh + 8} r={17} fill={b.hair} />}
      <circle cx={-hw / 2 - 1} cy={-hh * 0.40} r={10} fill={b.skin} />
      <circle cx={hw / 2 + 1} cy={-hh * 0.40} r={10} fill={b.skin} />
      {/* rambut belakang/kapak */}
      <ellipse cx={0} cy={-hh * 0.55} rx={hw / 2 + 3} ry={hh * 0.56} fill={b.hair} />
      {/* wajah */}
      <ellipse cx={0} cy={-hh * 0.44} rx={hw / 2 - 3} ry={hh * 0.52} fill={b.skin} />
      {b.hairStyle === "short" && (<g fill={b.hair}>
        <ellipse cx={-hw * 0.27} cy={-hh * 0.79} rx={17} ry={10} />
        <ellipse cx={0} cy={-hh * 0.84} rx={18} ry={11} />
        <ellipse cx={hw * 0.27} cy={-hh * 0.79} rx={17} ry={10} />
      </g>)}
      {b.hairStyle === "cap" && (<g>
        <path d={`M ${-hw / 2 - 4} ${-hh * 0.62} A ${hw / 2 + 6} ${hh * 0.52} 0 0 1 ${hw / 2 + 4} ${-hh * 0.62} Z`} fill="#7a7f87" />
        <rect x={-hw / 2 - 12} y={-hh * 0.66} width={hw + 24} height={11} rx={5.5} fill="#5f646b" />
      </g>)}
      <ellipse cx={-hw * 0.33} cy={-hh * 0.24} rx={10} ry={6} fill="#f2a18c" opacity={0.32} />
      <ellipse cx={hw * 0.33} cy={-hh * 0.24} rx={10} ry={6} fill="#f2a18c" opacity={0.32} />
      <Eyes kind={face.eyes} x={-eyeX} y={eyeY} /><Eyes kind={face.eyes} x={eyeX} y={eyeY} />
      <Brow kind={face.brows} x={-eyeX} y={browY} /><Brow kind={face.brows} x={eyeX} y={browY} />
      <path d={`M -2 ${-hh * 0.32} Q 4 ${-hh * 0.27} 0 ${-hh * 0.235}`} stroke="#bd7f4f" strokeWidth={2.6} fill="none" strokeLinecap="round" />
      <Mouth kind={face.mouth} y={-hh * 0.155} />
    </g>
  );
};

// ---------------- segmen tubuh ----------------
const Arm: React.FC<{ b: Build; side: 1 | -1; upper: number; fore: number }> = ({ b, side, upper, fore }) => {
  const sx = side * (b.torsoW / 2 - 8), sy = b.torsoTop + 22;
  const uaW = b.H < 900 ? 52 : 64;
  return (
    <g transform={`translate(${sx} ${sy}) rotate(${upper})`}>
      <circle cx={0} cy={0} r={uaW / 2} fill={b.sleeveColor} />
      <rect x={-uaW / 2} y={-2} width={uaW} height={b.uaL * 0.45} rx={10} fill={b.sleeveColor} />
      <rect x={-20} y={b.uaL * 0.38} width={40} height={b.uaL * 0.62} rx={16} fill={b.skin} />
      <circle cx={0} cy={b.uaL} r={19} fill={b.skin} />
      <g transform={`translate(0 ${b.uaL}) rotate(${fore})`}>
        <rect x={-19} y={-2} width={38} height={b.faL - 14} rx={15} fill={b.skin} />
        <ellipse cx={0} cy={b.faL + 1} rx={17} ry={21} fill={b.skin} />
        <ellipse cx={side * 13} cy={b.faL - 10} rx={6} ry={10} fill={b.skin} transform={`rotate(${side * 18} 0 ${b.faL - 10})`} />
      </g>
    </g>
  );
};
const Leg: React.FC<{ b: Build; side: 1 | -1; thigh: number; shin: number; sit: number }> = ({ b, side, thigh, shin, sit }) => {
  // Saat duduk kaki WAJIB terpisah jelas (perbaikan QA3 2026-12-05):
  // pinggul melebar + paha membuka + betis bergeser keluar, supaya dua
  // kaki + dua sandal terbaca terpisah — bukan satu kolom menyatu.
  const hx = side * (30 + 22 * sit);
  const thScaleY = 1 - 0.72 * sit;
  const thighEff = thigh - side * 12 * sit;
  const topFill = b.bottomType === "pants" ? b.bottomColor : b.bottomColor;
  const lowFill = b.bottomType === "pants" ? b.bottomColor : b.skin;
  return (
    <g transform={`translate(${hx} ${b.hipY - 1}) rotate(${thighEff})`}>
      <circle cx={0} cy={0} r={32} fill={topFill} />
      <rect x={-32} y={-2} width={64} height={b.thL * thScaleY} rx={18} fill={topFill} />
      {b.bottomType === "shorts" && <rect x={-32} y={b.thL * thScaleY * 0.42} width={64} height={b.thL * thScaleY * 0.58} rx={16} fill={b.skin} />}
      <g transform={`translate(${side * 6 * sit} ${b.thL * thScaleY}) rotate(${shin - side * 4 * sit})`}>
        <circle cx={0} cy={0} r={24} fill={lowFill} />
        <rect x={-25} y={-2} width={50} height={b.shL - 12} rx={16} fill={lowFill} />
        {/* kaki + sandal (tampak depan) */}
        <path d={`M -17 ${b.shL - 16} L 23 ${b.shL - 16} Q 30 ${b.shL - 16} 30 ${b.shL - 6} L 30 ${b.shL + 1} L -19 ${b.shL + 1} Q -24 ${b.shL - 6} -17 ${b.shL - 16} Z`} fill={b.skin} />
        <rect x={-21} y={b.shL - 3} width={53} height={9} rx={4.5} fill={b.sandal} />
        <path d={`M -11 ${b.shL - 13} Q 4 ${b.shL - 20} 19 ${b.shL - 12}`} stroke={b.sandal} strokeWidth={4.5} fill="none" strokeLinecap="round" />
      </g>
    </g>
  );
};
const Torso: React.FC<{ b: Build; pose: Pose }> = ({ b, pose }) => {
  const tw = b.torsoW, top = b.torsoTop, hip = b.hipY;
  const br = 1 + 0.012 * Math.sin(pose.breath);
  return (
    <g transform={`translate(0 ${hip}) scale(1 ${br}) translate(0 ${-hip})`}>
      {/* leher */}
      <rect x={-13} y={top - 14} width={26} height={30} rx={8} fill={b.skin} />
      {b.dress ? (
        <path d={`M ${-tw / 2 + 4} ${top + 2} L ${tw / 2 - 4} ${top + 2} Q ${tw / 2 + 6} ${top + 10} ${tw / 2 + 2} ${top + 60} L ${tw / 2 + 50} ${hip + 306} Q ${tw / 2 + 52} ${hip + 322} ${tw / 2 + 32} ${hip + 322} L ${-tw / 2 - 32} ${hip + 322} Q ${-tw / 2 - 52} ${hip + 322} ${-tw / 2 - 50} ${hip + 306} L ${-tw / 2 - 2} ${top + 60} Q ${-tw / 2 - 6} ${top + 10} ${-tw / 2 + 4} ${top + 2} Z`} fill={b.dress} />
      ) : (
        <rect x={-tw / 2} y={top} width={tw} height={hip + 20 - top} rx={26} fill={b.topColor} />
      )}
      {b.dress && (<g fill="#ffffff" opacity={0.35}>
        {[-44, 6, 48, -20, 30].map((dx, i) => (<circle key={i} cx={dx} cy={top + 120 + (i % 3) * 74} r={5.5} />))}
      </g>)}
      {b.batik && (<g fill="#8a6a3c" opacity={0.5}>
        {[-46, 0, 46, -24, 24].map((dx, i) => (<circle key={i} cx={dx} cy={top + 84 + (i % 3) * 88} r={6} />))}
        {[-30, 30].map((dx, i) => (<circle key={i} cx={dx} cy={top + 128 + i * 88} r={4.5} />))}
      </g>)}
      {b.sash && <polygon points={`${-tw / 2 + 2},${top + 30} ${tw / 2 - 4},${top + 158} ${tw / 2 - 4},${top + 204} ${-tw / 2 + 2},${top + 76}`} fill={b.sash} opacity={0.95} />}
      {b.collar && <path d={`M -21 ${top + 1} L 0 ${top + 20} L 21 ${top + 1} L 13 ${top - 3} L -13 ${top - 3} Z`} fill="#ffffff" opacity={0.92} />}
      {b.dress && <path d={`M -16 ${top + 2} Q 0 ${top + 14} 16 ${top + 2}`} stroke="#ffffff" strokeWidth={4} fill="none" opacity={0.7} />}
    </g>
  );
};

// ---------------- properti di tangan ----------------
export type HandProp = { kind: "glass" | "glassEmpty" | "bucket" | "bucketBlue" | "gayung" | "spoon" | "plate"; rot?: number };
export const SpoonShape: React.FC<{ x: number; y: number; rot?: number }> = ({ x, y, rot = 0 }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot})`}>
    <rect x={-3.5} y={-8} width={7} height={46} rx={3.5} fill="#8fa3ad" />
    <ellipse cx={0} cy={46} rx={11} ry={15} fill="#b0bec5" />
  </g>
);
export const PlateShape: React.FC<{ x: number; y: number; rot?: number }> = ({ x, y, rot = 0 }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot})`}>
    <ellipse cx={0} cy={0} rx={34} ry={13} fill="#fdfdf8" stroke="#b0bec5" strokeWidth={3} />
    <ellipse cx={0} cy={-1} rx={20} ry={7} fill="none" stroke="#cfd8dc" strokeWidth={2.5} />
  </g>
);
export const BucketShape: React.FC<{ x: number; y: number; s?: number; blue?: boolean }> = ({ x, y, s = 1, blue }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d={`M -30 -34 A 32 22 0 0 1 30 -34`} stroke="#7d8590" strokeWidth={5} fill="none" />
    <path d={`M -34 -32 L 30 -32 L 24 44 Q 23 52 14 52 L -16 52 Q -25 52 -26 44 Z`} fill={blue ? "#3a86e0" : "#c7ccd1"} stroke={blue ? "#2a68b0" : "#9aa1a9"} strokeWidth={3} />
    <ellipse cx={-2} cy={-32} rx={31} ry={8} fill="#4aa8e0" />
    <rect x={-34} y={-38} width={64} height={9} rx={4.5} fill={blue ? "#2a68b0" : "#9aa1a9"} />
  </g>
);
export const GlassShape: React.FC<{ x: number; y: number; rot?: number; empty?: boolean; s?: number }> = ({ x, y, rot = 0, empty, s = 1 }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
    <path d={`M -21 -36 L 21 -36 L 16 34 Q 15 40 8 40 L -8 40 Q -15 40 -16 34 Z`} fill="rgba(210,235,250,0.55)" stroke="#5b7a8c" strokeWidth={3.5} />
    {!empty && <path d={`M -18 -16 L 18 -16 L 15 32 Q 14 37 8 37 L -8 37 Q -14 37 -15 32 Z`} fill="#4aa8e0" />}
    <path d={`M -13 -28 L -10 26`} stroke="rgba(255,255,255,0.85)" strokeWidth={4.5} strokeLinecap="round" />
  </g>
);
export const GayungShape: React.FC<{ x: number; y: number; rot?: number }> = ({ x, y, rot = 0 }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot})`}>
    <rect x={-4} y={-5} width={44} height={10} rx={5} fill="#c22e3c" />
    <path d={`M 34 -16 L 74 -16 L 70 22 Q 69 30 60 30 L 48 30 Q 39 30 38 22 Z`} fill="#e63946" />
    <ellipse cx={54} cy={-16} rx={20} ry={5.5} fill="#7cc4ee" />
  </g>
);
const PropAt: React.FC<{ b: Build; pose: Pose; side: 1 | -1; prop: HandProp }> = ({ b, pose, side, prop }) => {
  const upper = side < 0 ? pose.upperL : pose.upperR;
  const fore = side < 0 ? pose.foreL : pose.foreR;
  const sx = side * (b.torsoW / 2 - 8), sy = b.torsoTop + 22;
  const a1 = (upper * Math.PI) / 180, a2 = ((upper + fore) * Math.PI) / 180;
  const hx = sx - Math.sin(a1) * b.uaL - Math.sin(a2) * b.faL;
  const hy = sy + Math.cos(a1) * b.uaL + Math.cos(a2) * b.faL + 16;
  if (prop.kind === "bucket" || prop.kind === "bucketBlue") return <BucketShape x={hx} y={hy + 34} blue={prop.kind === "bucketBlue"} />;
  if (prop.kind === "gayung") return <GayungShape x={hx} y={hy} rot={(upper + fore) * 0.55} />;
  if (prop.kind === "spoon") return <SpoonShape x={hx} y={hy} rot={(upper + fore) * 0.4} />;
  if (prop.kind === "plate") return <PlateShape x={hx} y={hy + 8} rot={(upper + fore) * 0.3} />;
  return <GlassShape x={hx} y={hy} rot={prop.rot !== undefined ? prop.rot : (upper + fore) * 0.5} empty={prop.kind === "glassEmpty"} />;
};

// ---------------- figur utuh ----------------
export const Figure2: React.FC<{ tag: string; pose: Pose; x: number; y: number; z: number; propR?: HandProp; propL?: HandProp }> = ({ tag, pose, x, y, z, propR, propL }) => {
  const b = BUILDS[tag];
  const cam = CamRef.cam;
  if (!cam) return null;
  const k = 700 / (700 + z);
  const sq = pose.squash;
  return (
    <Plane z={z} cam={cam} soft>
      <div style={{ position: "absolute", left: x - 85 * k, top: y - 8, width: 170 * k, height: 20, borderRadius: "50%", background: "radial-gradient(ellipse at center, rgba(40,26,10,0.42) 0%, rgba(40,26,10,0) 68%)" }} />
      <svg viewBox="0 0 720 1280" style={{ position: "absolute", left: 0, top: 0, width: 720, height: 1280 }}>
        <g transform={`translate(${x} ${y + pose.hipBob}) scale(${k * (1 + (1 - sq) * 0.5)} ${k * sq}) scale(${pose.flip} 1)`}>
          <Leg b={b} side={-1} thigh={pose.thighL} shin={pose.shinL} sit={pose.sit} />
          <Leg b={b} side={1} thigh={pose.thighR} shin={pose.shinR} sit={pose.sit} />
          <Torso b={b} pose={pose} />
          <Arm b={b} side={-1} upper={pose.upperL} fore={pose.foreL} />
          <Arm b={b} side={1} upper={pose.upperR} fore={pose.foreR} />
          {propL && <PropAt b={b} pose={pose} side={-1} prop={propL} />}
          {propR && <PropAt b={b} pose={pose} side={1} prop={propR} />}
          <Head b={b} pose={pose} />
        </g>
      </svg>
    </Plane>
  );
};

export const walkAngles = (phase: number) => {
  const s = Math.sin(phase);
  return {
    thighL: s * 24, thighR: -s * 24,
    shinL: 4 + Math.max(0, Math.sin(phase - 2.1)) * 30,
    shinR: 4 + Math.max(0, Math.sin(phase + Math.PI - 2.1)) * 30,
    bob: -Math.abs(Math.sin(phase)) * 5,
  };
};
export const restLegs = { thighL: 0, shinL: 2, thighR: 0, shinR: 2, bob: 0 };
