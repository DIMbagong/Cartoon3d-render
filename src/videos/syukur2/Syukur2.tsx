// Syukur2 REBUILD — "Bagaimana Jika Air Bersih Tidak Pernah Mengalir
// dari Keran?" What If Syukur, RHYTHMop Shorts 9:16, 720x1280 @30fps,
// TOTAL 3236 (107,87 dtk terukur). REBUILD VISUAL 2026-12-05 atas
// perintah deaji: gaya explainer HashMicro — karakter PROPORSI
// NORMAL vektor flat (rig.tsx), set SVG lengkap memenuhi frame
// (sets.tsx), infografis = kartu UI rapi, subtitle SATU baris kecil
// di bawah (BUKAN karaoke pil). Audio/naskah/grid kata versi lama
// dipakai ulang utuh (words.ts dari words.json terukur). SILENT —
// audio di-mux lokal saat rakit.
import React, { useEffect, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import { CAM_NEUTRAL, CamKey, Plane, camAt, floorY } from "../hiduptest2/CameraStage";
import { BucketShape, CamRef, Figure2, GayungShape, GlassShape, basePose, restLegs, walkAngles } from "./rig";
import { BakUnit, BenchUnit, DapurSet, HalamanSet, IcoClock, IcoDrop, IcoGlobe, IcoHome, IcoWarn, KamarMandiSet, PanggungSet, RockUnit, SinkUnit, StepsUnit, TableUnit, Timba, UICard, WaterFlow, WellUnit } from "./sets";
import { KARAOKE } from "./words";

export const SYUKUR2_TOTAL = 3236;
const LF = [0, 113, 352, 583, 816, 1054, 1289, 1522, 1789, 2079, 2340, 2590, 2819, 3055];
const FONT = "\"Baloo 2\", sans-serif";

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

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const easeInOut = (t: number) => { t = clamp01(t); return t * t * (3 - 2 * t); };
const easeOut = (t: number) => { t = clamp01(t); return 1 - Math.pow(1 - t, 3); };
const seg = (f: number, a: number, b: number) => clamp01((f - a) / (b - a));
const pulse = (f: number, a: number, b: number) => Math.sin(Math.PI * seg(f, a, b));
const blinkAt = (f: number, seed: number) => ((f * 7 + seed * 13) % 113) < 3;

// ---------------- kamera (gerakan halus ala referensi) ----------------
const CAM_KEYS: CamKey[] = [
  { f: 0, x: -20, y: 0, dolly: 0, focusZ: 0, blurDiv: 90 },
  { f: 113, x: -30, y: 10, dolly: 60, focusZ: 0, blurDiv: 90 },
  { f: 113, x: -15, y: 0, dolly: 0, focusZ: 0, blurDiv: 90 },
  { f: 352, x: 15, y: 0, dolly: 30, focusZ: 0, blurDiv: 90 },
  { f: 352, x: -25, y: 0, dolly: 0, focusZ: 0, blurDiv: 90 },
  { f: 583, x: 10, y: 0, dolly: 60, focusZ: 0, blurDiv: 90 },
  { f: 583, x: -35, y: 0, dolly: 0, focusZ: 0, blurDiv: 90 },
  { f: 816, x: 25, y: 0, dolly: 50, focusZ: 0, blurDiv: 90 },
  { f: 816, x: 0, y: 0, dolly: 0, focusZ: 0, blurDiv: 90 },
  { f: 1054, x: 0, y: -20, dolly: 40, focusZ: 0, blurDiv: 90 },
  { f: 1054, x: 0, y: 0, dolly: 0, focusZ: 0, blurDiv: 90 },
  { f: 1140, x: 0, y: 0, dolly: 0, focusZ: 0, blurDiv: 90 },
  { f: 1180, x: -260, y: 60, dolly: 150, focusZ: 0, blurDiv: 60 },
  { f: 1215, x: -260, y: 60, dolly: 150, focusZ: 0, blurDiv: 60 },
  { f: 1228, x: 0, y: 0, dolly: 60, focusZ: 0, blurDiv: 90 },
  { f: 1289, x: 0, y: 0, dolly: 0, focusZ: 0, blurDiv: 90 },
  { f: 1289, x: 0, y: 0, dolly: 0, focusZ: 0, blurDiv: 90 },
  { f: 1522, x: 0, y: 0, dolly: 70, focusZ: 0, blurDiv: 90 },
  { f: 1522, x: -25, y: 0, dolly: 0, focusZ: 0, blurDiv: 90 },
  { f: 1789, x: 25, y: 0, dolly: 30, focusZ: 0, blurDiv: 90 },
  { f: 1789, x: 0, y: 0, dolly: 0, focusZ: 0, blurDiv: 90 },
  { f: 2079, x: 0, y: -20, dolly: 50, focusZ: 0, blurDiv: 90 },
  { f: 2079, x: -30, y: 0, dolly: 0, focusZ: 0, blurDiv: 90 },
  { f: 2340, x: 20, y: 0, dolly: 40, focusZ: 0, blurDiv: 90 },
  { f: 2340, x: 0, y: 0, dolly: 0, focusZ: 0, blurDiv: 90 },
  { f: 2590, x: 0, y: -20, dolly: 50, focusZ: 0, blurDiv: 90 },
  { f: 2590, x: 0, y: 0, dolly: 20, focusZ: 0, blurDiv: 90 },
  { f: 2819, x: 0, y: 0, dolly: 60, focusZ: 0, blurDiv: 90 },
  { f: 2819, x: 0, y: 0, dolly: 0, focusZ: 0, blurDiv: 90 },
  { f: 2976, x: -10, y: 20, dolly: 80, focusZ: 0, blurDiv: 70 },
  { f: 3055, x: -10, y: 20, dolly: 80, focusZ: 0, blurDiv: 70 },
  { f: 3055, x: 0, y: 0, dolly: 50, focusZ: 0, blurDiv: 90 },
  { f: 3196, x: -40, y: 30, dolly: 110, focusZ: 0, blurDiv: 70 },
  { f: 3236, x: -40, y: 30, dolly: 110, focusZ: 0, blurDiv: 70 },
];

// ---------------- helper lokal ----------------
const P0: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const cam = CamRef.cam ?? CAM_NEUTRAL;
  return (
    <Plane z={0} cam={cam}>
      <svg viewBox="0 0 720 1280" style={{ position: "absolute", left: 0, top: 0, width: 720, height: 1280 }}>{children}</svg>
    </Plane>
  );
};
const Steam: React.FC<{ x: number; y: number; f: number }> = ({ x, y, f }) => {
  const cam = CamRef.cam ?? CAM_NEUTRAL;
  const ph = (f % 54) / 54, ph2 = ((f + 27) % 54) / 54;
  return (
    <Plane z={260} cam={cam}>
      <svg viewBox="0 0 720 1280" style={{ position: "absolute", left: 0, top: 0, width: 720, height: 1280 }}>
        <ellipse cx={x} cy={y - ph * 44} rx={11} ry={20} fill="#ffffff" opacity={0.5 * (1 - ph)} />
        <ellipse cx={x + 17} cy={y - ph2 * 40} rx={8} ry={15} fill="#ffffff" opacity={0.4 * (1 - ph2)} />
      </svg>
    </Plane>
  );
};
const Ayam: React.FC<{ x: number; y: number; f: number }> = ({ x, y, f }) => {
  const cam = CamRef.cam ?? CAM_NEUTRAL;
  const peck = Math.max(0, Math.sin(f / 7)) * 12;
  return (
    <Plane z={800} cam={cam}>
      <svg viewBox="0 0 720 1280" style={{ position: "absolute", left: 0, top: 0, width: 720, height: 1280 }}>
        <g transform={`translate(${x} ${y})`}>
          <ellipse cx={0} cy={0} rx={30} ry={19} fill="#f3ead8" stroke="#b09a72" strokeWidth={2.5} />
          <g transform={`rotate(${peck} 22 -8)`}>
            <circle cx={30} cy={-14} r={12} fill="#f3ead8" stroke="#b09a72" strokeWidth={2.5} />
            <polygon points="40,-16 54,-11 40,-7" fill="#e63946" />
            <path d="M26 -24 Q29 -31 34 -24" stroke="#e63946" strokeWidth={3.5} fill="none" strokeLinecap="round" />
          </g>
          <path d="M-8 17 L-10 28 M10 17 L12 28" stroke="#b09a72" strokeWidth={3} strokeLinecap="round" />
        </g>
      </svg>
    </Plane>
  );
};
const GlassSvg: React.FC<{ x: number; y: number; w: number; h: number; lit?: number; murky?: number; grey?: boolean }> = ({ x, y, w, h, lit = 0, murky = 0, grey }) => (
  <g>
    {lit > 0.03 && <ellipse cx={x + w / 2} cy={y + h / 2} rx={w * 0.85} ry={h * 0.62} fill="#ffb703" opacity={0.35 * lit} />}
    <path d={`M ${x + 4} ${y} L ${x + w - 4} ${y} L ${x + w - 12} ${y + h} Q ${x + w / 2} ${y + h + 7} ${x + 12} ${y + h} Z`} fill="rgba(255,255,255,0.4)" stroke="#455a64" strokeWidth={4} />
    <path d={`M ${x + 9} ${y + h * 0.3} L ${x + w - 9} ${y + h * 0.3} L ${x + w - 13} ${y + h - 3} Q ${x + w / 2} ${y + h + 3} ${x + 13} ${y + h - 3} Z`} fill={grey ? "#a8a8a8" : "#4aa8e0"} opacity={grey ? 0.95 : 1 - murky * 0.85} />
    {murky > 0 && <path d={`M ${x + 9} ${y + h * 0.3} L ${x + w - 9} ${y + h * 0.3} L ${x + w - 13} ${y + h - 3} Q ${x + w / 2} ${y + h + 3} ${x + 13} ${y + h - 3} Z`} fill="#8b5e3c" opacity={murky} />}
    <path d={`M ${x + w * 0.22} ${y + 10} L ${x + w * 0.28} ${y + h - 14}`} stroke="rgba(255,255,255,0.85)" strokeWidth={5} strokeLinecap="round" />
  </g>
);
const TitleCard: React.FC<{ pop: number; o?: number; children: React.ReactNode; top?: number }> = ({ pop, o = 1, children, top = 92 }) => (
  <div style={{ position: "absolute", left: 0, right: 0, top, display: "flex", justifyContent: "center", opacity: o, transform: `scale(${pop})`, transformOrigin: "50% 0%" }}>
    <div style={{ backgroundColor: "#ffffff", borderRadius: 18, boxShadow: "0 10px 28px rgba(38,50,56,0.22)", padding: "16px 30px", textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 40, lineHeight: 1.16, color: "#37474f" }}>
      {children}
    </div>
  </div>
);

// ---------------- S1 — hook: keran mengalir + kartu judul ----------------
const Shot1: React.FC<{ f: number }> = ({ f }) => {
  const pop = easeOut(seg(f, 0, 12)) + 0.1 * Math.sin(Math.PI * seg(f, 0, 12));
  const o = 1 - seg(f, 100, 113);
  return (
    <AbsoluteFill style={{ backgroundColor: "#fff3e0", overflow: "hidden" }}>
      <DapurSet f={f} />
      <P0><GlassShape x={336} y={629} s={1.15} /></P0>
      <WaterFlow x={336} y0={552} y1={650} f={f} />
      <SinkUnit />
      <Steam x={110} y={512} f={f} />
      <TitleCard pop={pop} o={o}>BAGAIMANA JIKA<br />AIR BERSIH TAK PERNAH<br />MENGALIR DARI KERAN?</TitleCard>
    </AbsoluteFill>
  );
};

// ---------------- S2 — dapur pagi: Ibu mencuci di wastafel, Anak meneguk di meja ----------------
const Shot2: React.FC<{ f: number }> = ({ f }) => {
  const breath = (f / 47) * Math.PI * 2;
  const drinkT = pulse(f, 221, 300);
  const ibu = {
    pose: basePose({
      head: blinkAt(f, 3) ? "blink" : "smile", breath,
      upperL: -6 + Math.sin(f / 9) * 3, foreL: -16 + Math.sin(f / 9) * 7,
      upperR: -4, foreR: -12 + Math.sin(f / 9 + 1) * 5,
      hipBob: Math.sin(f / 20) * 1.5,
    }), x: 225, y: floorY(0), z: 0,
  };
  const anak = {
    pose: basePose({
      head: blinkAt(f, 5) ? "blink" : drinkT > 0.4 ? "bliss" : "smile", breath: breath + 1.1,
      upperL: 12, foreL: 24,
      upperR: lerp(-14, 30, drinkT), foreR: lerp(-24, 150, drinkT),
      headRot: -5 * drinkT, headDy: -3 * drinkT,
      hipBob: Math.sin(f / 20 + 1) * 1.2,
    }), x: 580, y: floorY(0), z: 0,
  };
  return (
    <AbsoluteFill style={{ backgroundColor: "#fff3e0", overflow: "hidden" }}>
      <DapurSet f={f} />
      <SinkUnit />
      <WaterFlow x={336} y0={552} y1={650} f={f} />
      <Figure2 tag="ibu" {...ibu} propR={{ kind: "plate" }} />
      <Figure2 tag="anak" {...anak} propR={{ kind: "glass" }} />
      <TableUnit />
      <Steam x={110} y={512} f={f} />
    </AbsoluteFill>
  );
};

// ---------------- S3 — titik belok: sumur, tanpa keran ----------------
const Shot3: React.FC<{ f: number }> = ({ f }) => {
  const breath = (f / 47) * Math.PI * 2;
  const pullT = easeInOut(seg(f, 446, 532));
  const pulling = f >= 446 && f < 532 ? Math.sin(f / 8) * 5 : 0;
  const grip = seg(f, 420, 446);
  const bucketY = lerp(880, 540, pullT);
  const point = easeInOut(seg(f, 500, 530));
  const cardPop = easeOut(seg(f, 360, 382));
  const ibu = {
    pose: basePose({
      head: blinkAt(f, 9) ? "blink" : f >= 532 ? "smile" : "thinking", breath,
      upperL: lerp(10, -28, grip), foreL: lerp(22, 48, grip),
      upperR: lerp(-8, -24 + pulling, grip), foreR: lerp(-20, 42 - pulling * 1.4, grip),
      headRot: -2, hipBob: Math.sin(f / 20) * 1.2,
    }), x: 245, y: floorY(0), z: 0,
  };
  const anak = {
    pose: basePose({
      head: blinkAt(f, 11) ? "blink" : "surprised", breath: breath + 1.4,
      upperL: 12, foreL: 24,
      upperR: lerp(-10, 55, point), foreR: lerp(-22, 20, point),
      headDy: -2 * point, hipBob: Math.sin(f / 20 + 1) * 1.2,
    }), x: 550, y: floorY(100), z: 100,
  };
  return (
    <AbsoluteFill style={{ backgroundColor: "#4aa8e0", overflow: "hidden" }}>
      <HalamanSet f={f} />
      <Timba y={bucketY} />
      <WellUnit />
      <Figure2 tag="ibu" {...ibu} />
      <Figure2 tag="anak" {...anak} />
      <Ayam x={596} y={1052} f={f} />
      <UICard x={36} y={96} w={302} pop={cardPop} accent="#e63946" icon={<IcoWarn />} title="TANPA KERAN" rows={["Setiap tetes diambil sendiri dari sumur"]} />
    </AbsoluteFill>
  );
};

// ---------------- S4 — jalan ke sumur (beda kedalaman) ----------------
const Shot4: React.FC<{ f: number }> = ({ f }) => {
  const breath = (f / 47) * Math.PI * 2;
  const walkT = easeInOut(seg(f, 583, 716));
  const ibuX = lerp(150, 258, walkT), ibuZ = 20;
  const anakX = lerp(520, 585, walkT), anakZ = lerp(190, 130, walkT);
  const phase = (walkT * 6.2) * Math.PI;
  const wIbu = f < 716 ? walkAngles(phase) : restLegs;
  const wAnak = f < 716 ? walkAngles(phase + 1.2) : restLegs;
  const arriving = f >= 716;
  const lowerT = easeInOut(seg(f, 730, 790));
  const timbaY = lerp(560, 905, lowerT);
  const splash = seg(f, 790, 816);
  const ibu = {
    pose: basePose({
      head: blinkAt(f, 13) ? "blink" : arriving ? "determined" : "smile", breath,
      thighL: wIbu.thighL, shinL: wIbu.shinL, thighR: wIbu.thighR, shinR: wIbu.shinR, hipBob: wIbu.bob,
      upperL: 10 + Math.sin(phase) * 7, foreL: 24,
      upperR: arriving ? -24 : -6 + Math.sin(phase) * 5, foreR: arriving ? 42 : -14,
    }), x: ibuX, y: floorY(ibuZ), z: ibuZ,
  };
  const anak = {
    pose: basePose({
      head: blinkAt(f, 15) ? "blink" : "smile", breath: breath + 1.3,
      thighL: wAnak.thighL, shinL: wAnak.shinL, thighR: wAnak.thighR, shinR: wAnak.shinR, hipBob: wAnak.bob,
      upperL: 6, foreL: 14,
      upperR: -10 + Math.sin(phase + 1.2) * 7, foreR: -22,
      headRot: 2 * Math.sin(f / 45),
    }), x: anakX, y: floorY(anakZ), z: anakZ,
  };
  return (
    <AbsoluteFill style={{ backgroundColor: "#4aa8e0", overflow: "hidden" }}>
      <HalamanSet f={f} />
      <Figure2 tag="anak" {...anak} propL={{ kind: "bucket" }} />
      {arriving && <Timba y={timbaY} />}
      <WellUnit />
      {arriving && splash > 0 && (
        <P0>
          <ellipse cx={360} cy={742} rx={30 + splash * 42} ry={9 + splash * 7} fill="none" stroke="#4aa8e0" strokeWidth={4} opacity={0.9 * (1 - splash)} />
        </P0>
      )}
      <Figure2 tag="ibu" {...ibu} propR={{ kind: "bucketBlue" }} />
      <Ayam x={lerp(90, 620, seg(f, 600, 780))} y={1052} f={f} />
    </AbsoluteFill>
  );
};

// ---------------- S5 — tiga ember sehari (kartu UI + ember berderet) ----------------
const Shot5: React.FC<{ f: number }> = ({ f }) => {
  const pops = [easeOut(seg(f, 824, 884)), easeOut(seg(f, 899, 954)), easeOut(seg(f, 969, 1024))];
  const labels = ["MASAK", "MANDI", "CUCI"];
  const cardPop = easeOut(seg(f, 830, 856));
  return (
    <AbsoluteFill style={{ backgroundColor: "#4aa8e0", overflow: "hidden" }}>
      <HalamanSet f={f} />
      <P0>
        {pops.map((pop, i) => (
          <g key={i} transform={`translate(${168 + i * 192} ${1006 + (i === 1 ? 26 : 0)}) scale(${1.6 * Math.max(0.01, pop)})`} opacity={pop}>
            <BucketShape x={0} y={0} />
          </g>
        ))}
        <GayungShape x={596} y={1152} rot={18} />
      </P0>
      {pops.map((pop, i) => (
        <div key={i} style={{ position: "absolute", left: 168 + i * 192 - 52, top: 872 + (i === 1 ? 26 : 0), width: 104, textAlign: "center", opacity: pop, transform: `scale(${Math.max(0.01, pop)})`, backgroundColor: "#ffffff", borderRadius: 9, padding: "3px 0", fontFamily: FONT, fontWeight: 700, fontSize: 21, color: "#5d4037", boxShadow: "0 4px 12px rgba(38,50,56,0.20)" }}>
          {labels[i]}
        </div>
      ))}
      <UICard x={168} y={104} w={384} pop={cardPop} accent="#2a9d8f" icon={<IcoDrop />} title="SATU HARI PENUH" big="1 HARI = 3 EMBER" rows={["Semua diangkat dengan tangan"]} />
    </AbsoluteFill>
  );
};

// ---------------- S6 — siang: gelas kosong, Ibu menuang di konter ----------------
const Shot6: React.FC<{ f: number }> = ({ f }) => {
  const breath = (f / 47) * Math.PI * 2;
  const liftT = easeInOut(seg(f, 1054, 1120));
  const pourT = seg(f, 1190, 1222) * (1 - seg(f, 1252, 1280));
  const cardPop = easeOut(seg(f, 1170, 1192));
  const anak = {
    pose: basePose({
      head: blinkAt(f, 17) ? "blink" : f >= 1120 ? "thinking" : "sad", breath: breath + 0.7,
      upperL: -6, foreL: 16,
      upperR: lerp(-12, -55, liftT), foreR: lerp(-24, 170, liftT),
      headRot: lerp(4, -4, liftT), headDy: lerp(5, -2, liftT),
      hipBob: Math.sin(f / 20 + 1) * 1.2,
    }), x: 200, y: floorY(0), z: 0,
  };
  const ibu = {
    pose: basePose({
      head: blinkAt(f, 19) ? "blink" : "thinking", breath: breath + 1.8,
      upperL: lerp(8, -42, pourT), foreL: lerp(20, 58, pourT),
      upperR: -2, foreR: -8,
      headDy: 2, hipBob: Math.sin(f / 20 + 2) * 1,
    }), x: 570, y: floorY(60), z: 60,
  };
  return (
    <AbsoluteFill style={{ backgroundColor: "#fff3e0", overflow: "hidden" }}>
      <DapurSet f={f} warm />
      <SinkUnit />
      {/* teko di konter kanan + ember di lantai */}
      <P0>
        <g transform="translate(600 684) scale(0.78)">
          <path d="M-34 0 Q-40 -52 0 -58 Q40 -52 34 0 Z" fill="#fdfdf8" stroke="#b0bec5" strokeWidth={3} />
          <path d="M34 -38 Q54 -34 48 -18 Q44 -8 32 -14" fill="none" stroke="#b0bec5" strokeWidth={5} />
          <rect x={-11} y={-68} width={22} height={11} rx={5.5} fill="#90a4ae" />
        </g>
        <BucketShape x={648} y={1104} s={1.12} />
        {pourT > 0.05 && <rect x={596} y={630} width={7} height={30} rx={3.5} fill="#4aa8e0" opacity={pourT} transform="rotate(8 596 630)" />}
      </P0>
      <Figure2 tag="ibu" {...ibu} propL={{ kind: "gayung" }} />
      <Figure2 tag="anak" {...anak} propR={{ kind: "glassEmpty" }} />
      <UICard x={394} y={96} w={292} pop={cardPop} accent="#e63946" icon={<IcoWarn />} title="GELAS KOSONG" rows={["Air di ember tinggal setengah"]} />
    </AbsoluteFill>
  );
};

// ---------------- S7 — mandi pakai gayung (Anak solo) ----------------
const Shot7: React.FC<{ f: number }> = ({ f }) => {
  const breath = (f / 47) * Math.PI * 2;
  const scoopT = easeInOut(seg(f, 1289, 1360));
  const pourT = seg(f, 1397, 1440) * (1 - seg(f, 1478, 1506));
  const pourPulse = pourT;
  const anak = {
    pose: basePose({
      sit: 1,
      head: blinkAt(f, 21) ? "blink" : pourT > 0.25 ? "bliss" : f >= 1478 ? "smile" : "thinking", breath: breath + 0.5,
      upperL: lerp(-8, -170, pourT) + lerp(0, -32, scoopT) * (1 - pourT), foreL: lerp(-20, 10, pourT) + lerp(0, -10, scoopT) * (1 - pourT),
      upperR: -10, foreR: -22,
      headRot: pourT > 0.25 ? -4 : 2 * Math.sin(f / 45),
      hipBob: Math.sin(breath) * 0.8,
    }), x: 330, y: 912 + 420, z: 0, // y duduk: pinggul di permukaan bangku (912) → y = 912 + 420 (jarak pinggul lokal Anak)
  };
  return (
    <AbsoluteFill style={{ backgroundColor: "#fff3e0", overflow: "hidden" }}>
      <KamarMandiSet f={f} />
      <BakUnit />
      <BenchUnit />
      <P0><BucketShape x={602} y={1108} s={1.18} /></P0>
      {pourPulse > 0.05 && (
        <P0>
          <rect x={374} y={492} width={9} height={52} rx={4.5} fill="#4aa8e0" opacity={0.85 * pourPulse} />
          {[0, 1, 2].map((i) => (
            <circle key={i} cx={366 + i * 13} cy={540 + ((f * 3 + i * 29) % 62)} r={4.6} fill="#4aa8e0" opacity={0.85 * pourPulse} />
          ))}
        </P0>
      )}
      <Figure2 tag="anak" {...anak} propL={{ kind: "gayung" }} />
    </AbsoluteFill>
  );
};

// ---------------- S8 — sore: antre di sumur ----------------
const Shot8: React.FC<{ f: number }> = ({ f }) => {
  const breath = (f / 47) * Math.PI * 2;
  const chatT = seg(f, 1646, 1720);
  const laughT = seg(f, 1680, 1700) * (1 - seg(f, 1710, 1720));
  const circleT = easeInOut(seg(f, 1720, 1789));
  const ibu = {
    pose: basePose({
      head: blinkAt(f, 25) ? "blink" : "thinking", breath,
      upperL: -6, foreL: 30,
      upperR: -10 + Math.sin(f / 22) * 6 * chatT, foreR: -24,
      headRot: 3 * Math.sin(f / 30) * chatT, hipBob: Math.sin(f / 20) * 1.2,
    }), x: 178, y: floorY(0), z: 0,
  };
  const t1 = {
    pose: basePose({
      head: blinkAt(f, 27) ? "blink" : laughT > 0.4 ? "laugh" : "smile", breath: breath + 1.5,
      upperL: -4 + Math.sin(f / 18) * 5 * chatT, foreL: 14,
      upperR: 8 - Math.sin(f / 18 + 1) * 5 * chatT, foreR: 38,
      headRot: 3 * Math.sin(f / 40), headDy: 2 * laughT,
      squash: 1 + 0.018 * laughT * Math.abs(Math.sin(f / 5)),
    }), x: 508, y: floorY(10), z: 10,
  };
  const t2 = {
    pose: basePose({
      flip: -1, head: blinkAt(f, 29) ? "blink" : "tired", breath: breath + 2.6,
      upperL: 8, foreL: 20, upperR: -8, foreR: -20,
      headRot: 6, headDy: 5, hipBob: Math.sin(breath + 2.6) * 0.8,
    }), x: 612, y: floorY(380), z: 380,
  };
  const anak = {
    pose: basePose({
      sit: 1, head: blinkAt(f, 31) ? "blink" : "thinking", breath: breath + 0.9,
      upperL: 12, foreL: 26,
      upperR: -30 + Math.sin(f / 6) * 5, foreR: 138 + Math.cos(f / 6) * 6,
      headRot: -3, headDy: 3, hipBob: Math.sin(breath + 0.9) * 0.8,
    }), x: 620, y: 918 + 420 * (700 / 760), z: 60,
  };
  return (
    <AbsoluteFill style={{ backgroundColor: "#f5e6c8", overflow: "hidden" }}>
      <HalamanSet f={f} golden />
      <WellUnit />
      <P0>
        <BucketShape x={308} y={1102} s={1.08} />
        <BucketShape x={402} y={1112} s={1.08} />
      </P0>
      <RockUnit />
      <Figure2 tag="ibu" {...ibu} propR={{ kind: "bucketBlue" }} />
      <Figure2 tag="tetangga1" {...t1} />
      <Figure2 tag="tetangga2" {...t2} />
      <Figure2 tag="anak" {...anak} />
      <P0>
        <circle cx={668} cy={1158} r={26} fill="none" stroke="#6f4e37" strokeWidth={4} strokeDasharray={164} strokeDashoffset={164 * (1 - circleT)} strokeLinecap="round" opacity={circleT} />
      </P0>
      <Ayam x={150} y={1052} f={f} />
    </AbsoluteFill>
  );
};

// ---------------- S9 — angka dunia: kartu UI + gelas ----------------
const Shot9: React.FC<{ f: number }> = ({ f }) => {
  const rollT = easeOut(seg(f, 1898, 1998));
  const rollVal = (2.1 * rollT).toFixed(1).replace(".", ",");
  const lits = [0, 1, 2, 3].map((i) => seg(f, 1998 + i * 15, 2013 + i * 15));
  const murkT = easeInOut(seg(f, 2030, 2079));
  const cardPop = easeOut(seg(f, 1800, 1826));
  const card2Pop = easeOut(seg(f, 2030, 2052));
  const towerPop = easeOut(seg(f, 1789, 1840));
  return (
    <AbsoluteFill style={{ backgroundColor: "#fff3e0", overflow: "hidden" }}>
      <PanggungSet />
      <P0>
        <g transform={`translate(360 952) scale(${Math.max(0.01, towerPop)}) translate(-360 -952)`}>
          <GlassSvg x={108} y={986} w={104} h={148} lit={lits[0]} />
          <GlassSvg x={248} y={986} w={104} h={148} lit={lits[1]} />
          <GlassSvg x={388} y={986} w={104} h={148} lit={lits[2]} />
          <GlassSvg x={528} y={986} w={104} h={148} lit={lits[3]} murky={murkT} />
          {/* jeriken di samping deretan */}
          <g transform="translate(52 1010)">
            <rect x={-30} y={0} width={60} height={96} rx={10} fill="#ffb703" stroke="#8b5e3c" strokeWidth={3} />
            <rect x={-11} y={-14} width={22} height={15} rx={6} fill="#ffb703" stroke="#8b5e3c" strokeWidth={3} />
          </g>
          <g transform="translate(668 1010)">
            <rect x={-30} y={0} width={60} height={96} rx={10} fill="#2a9d8f" stroke="#8b5e3c" strokeWidth={3} />
            <rect x={-11} y={-14} width={22} height={15} rx={6} fill="#2a9d8f" stroke="#8b5e3c" strokeWidth={3} />
          </g>
        </g>
      </P0>
      <UICard x={104} y={118} w={512} pop={cardPop} accent="#2a9d8f" icon={<IcoGlobe />} title="DI SELURUH DUNIA" big={`${rollVal} MILIAR ORANG`} rows={["hidup tanpa air minum yang dikelola aman", "WHO / UNICEF — data 2024"]} />
      <UICard x={196} y={470} w={328} pop={card2Pop} accent="#e63946" icon={<IcoWarn />} title="1 DARI 4 ORANG" rows={["minum dari sumber yang belum aman"]} />
    </AbsoluteFill>
  );
};

// ---------------- S10 — 200 juta jam: Ibu bolak-balik + kartu ----------------
const Shot10: React.FC<{ f: number }> = ({ f }) => {
  const breath = (f / 47) * Math.PI * 2;
  const lap1 = easeInOut(seg(f, 2079, 2199));
  const lap2 = easeInOut(seg(f, 2199, 2276));
  const walking = f < 2276;
  const ibuX = lap2 > 0 ? lerp(525, 235, lap2) : lerp(235, 525, lap1);
  const dist = lap2 > 0 ? 290 + (525 - ibuX) : ibuX - 235;
  const phase = (dist / 52) * Math.PI;
  const w = walking ? walkAngles(phase) : restLegs;
  const rollT = easeOut(seg(f, 2276, 2320));
  const rollVal = Math.round(200 * rollT);
  const cardPop = easeOut(seg(f, 2296, 2318));
  const jam = f > 2276 ? { min: ((f - 2276) * 9) % 360, hour: ((f - 2276) * 0.75) % 360 } : { min: 305, hour: 248 };
  const ibu = {
    pose: basePose({
      flip: lap2 > 0 ? -1 : 1,
      head: blinkAt(f, 33) ? "blink" : "determined", breath,
      thighL: w.thighL, shinL: w.shinL, thighR: w.thighR, shinR: w.shinR, hipBob: w.bob,
      upperL: 10 + Math.sin(phase) * 7, foreL: 24,
      upperR: -6, foreR: -14,
    }), x: ibuX, y: floorY(0), z: 0,
  };
  const anak = {
    pose: basePose({
      head: blinkAt(f, 35) ? "blink" : "thinking", breath: breath + 1.2,
      upperL: 12, foreL: 24,
      upperR: -30 + Math.sin(f / 6) * 5, foreR: 138 + Math.cos(f / 6) * 6,
      headDy: 3,
    }), x: 520, y: floorY(220), z: 220,
  };
  return (
    <AbsoluteFill style={{ backgroundColor: "#4aa8e0", overflow: "hidden" }}>
      <HalamanSet f={f} jam={jam} />
      <WellUnit />
      <P0>
        <path d="M196 1152 Q360 1120 524 1152" stroke="#8a5a33" strokeWidth={5} strokeDasharray="14 13" fill="none" opacity={seg(f, 2079, 2200)} strokeLinecap="round" />
      </P0>
      <Figure2 tag="anak" {...anak} />
      <Figure2 tag="ibu" {...ibu} propR={{ kind: "bucketBlue" }} />
      <UICard x={322} y={100} w={368} pop={cardPop} accent="#ffb703" icon={<IcoClock />} title="SETIAP HARI" big={`${rollVal} JUTA JAM`} rows={["diambil perempuan & anak perempuan", "≈ 22.800 tahun waktu manusia"]} />
    </AbsoluteFill>
  );
};

// ---------------- S11 — Indonesia 36%: deretan gelas + kartu ----------------
const Shot11: React.FC<{ f: number }> = ({ f }) => {
  const rowPop = easeOut(seg(f, 2340, 2433));
  const glowT = seg(f, 2433, 2480);
  const rollT = easeOut(seg(f, 2514, 2570));
  const rollVal = Math.round(36 * rollT);
  const cardPop = easeOut(seg(f, 2496, 2520));
  return (
    <AbsoluteFill style={{ backgroundColor: "#fff3e0", overflow: "hidden" }}>
      <PanggungSet />
      <P0>
        <g transform={`translate(360 1130) scale(${Math.max(0.01, rowPop)}) translate(-360 -1130)`}>
          {Array.from({ length: 10 }, (_, i) => (
            <GlassSvg key={i} x={66 + i * 60} y={986} w={54} h={86} lit={i < 4 ? glowT : 0} grey={i >= 4} />
          ))}
          <g transform="translate(96 830)">
            <rect x={-32} y={0} width={64} height={118} rx={13} fill="#4aa8e0" stroke="#2f7fb8" strokeWidth={3} />
            <rect x={-11} y={-20} width={22} height={21} rx={6} fill="#2f7fb8" />
            <rect x={-20} y={42} width={40} height={34} rx={8} fill="#ffffff" opacity={0.4} />
          </g>
          <g transform="translate(624 856)">
            <rect x={-28} y={0} width={56} height={92} rx={10} fill="#ffb703" stroke="#8b5e3c" strokeWidth={3} />
            <rect x={-10} y={-13} width={20} height={14} rx={6} fill="#ffb703" stroke="#8b5e3c" strokeWidth={3} />
          </g>
        </g>
      </P0>
      <UICard x={150} y={126} w={420} pop={cardPop} accent="#2a9d8f" icon={<IcoHome />} title="RUMAH TANGGA INDONESIA" big={`${rollVal}%`} rows={["air minumnya benar-benar aman", "Kementerian Kesehatan — 2025"]} />
    </AbsoluteFill>
  );
};

// ---------------- S12 — satu hari terasa panjang (beranda, dutch tilt) ----------------
const Shot12: React.FC<{ f: number }> = ({ f }) => {
  const breath = (f / 47 / 1.5) * Math.PI * 2;
  const standT = easeInOut(seg(f, 2774, 2819));
  const anak = {
    pose: basePose({
      sit: 1 - standT,
      head: blinkAt(f, 37) ? "blink" : f < 2684 ? "tired" : f < 2774 ? "thinking" : "smile", breath,
      upperL: 12, foreL: 28,
      upperR: -10 + Math.sin(f / 24) * 3, foreR: -24,
      headRot: f >= 2684 && f < 2774 ? -6 : 1, headDy: f >= 2684 && f < 2774 ? -4 : 4,
      squash: 1 + 0.02 * standT,
    }), x: 300, y: lerp(912 + 420, floorY(0), standT), z: 0,
  };
  const ibu = {
    pose: basePose({
      head: blinkAt(f, 39) ? "blink" : "smile", breath: breath + 1.4,
      upperL: 12, foreL: 24,
      upperR: -6, foreR: -14,
      hipBob: Math.sin(f / 20 + 1) * 1,
}), x: 545, y: floorY(140), z: 140,
  };
  return (
    <AbsoluteFill style={{ backgroundColor: "#f5e6c8", overflow: "hidden" }}>
      <HalamanSet f={f} golden beranda />
      <StepsUnit />
      <P0>
        <BucketShape x={516} y={1096} s={1.05} />
        <GayungShape x={430} y={1080} rot={20} />
      </P0>
      <Figure2 tag="anak" {...anak} />
      <Figure2 tag="ibu" {...ibu} />
      <Ayam x={150} y={1052} f={f} />
    </AbsoluteFill>
  );
};

// ---------------- S13 — pulang ke hari ini: keran mengalir + push-in Anak ----------------
const Shot13: React.FC<{ f: number }> = ({ f }) => {
  const breath = (f / 47) * Math.PI * 2;
  const drinkT = pulse(f, 2908, 2976);
  const toastT = easeInOut(seg(f, 2908, 2960));
  const ibu = {
    pose: basePose({
      head: blinkAt(f, 43) ? "blink" : f >= 2976 ? "happy" : "smile", breath: breath + 1.1,
      upperL: -8, foreL: 18,
      upperR: lerp(-12, -56, toastT), foreR: lerp(-22, -28, toastT),
      hipBob: Math.sin(f / 20) * 1.5,
    }), x: 205, y: floorY(0), z: 0,
  };
  const anak = {
    pose: basePose({
      head: blinkAt(f, 41) ? "blink" : f >= 3000 ? "happy" : f >= 2976 ? "surprised" : drinkT > 0.4 ? "bliss" : "smile", breath,
      upperL: 12, foreL: 24,
      upperR: lerp(-14, 30, drinkT), foreR: lerp(-24, 150, drinkT),
      headRot: -5 * drinkT, headDy: -3 * drinkT,
      hipBob: Math.sin(f / 20 + 1) * 1.2,
    }), x: 440, y: floorY(0), z: 0,
  };
  return (
    <AbsoluteFill style={{ backgroundColor: "#fff3e0", overflow: "hidden" }}>
      <DapurSet f={f} />
      <SinkUnit />
      <WaterFlow x={336} y0={552} y1={650} f={f} />
      <Figure2 tag="ibu" {...ibu} />
      <Figure2 tag="anak" {...anak} propR={{ kind: "glass" }} />
      <TableUnit />
      <Steam x={110} y={512} f={f} />
    </AbsoluteFill>
  );
};

// ---------------- S14 — penutup: dua gelas + push-in Ibu + kartu pertanyaan ----------------
const Shot14: React.FC<{ f: number }> = ({ f }) => {
  const breath = (f / 47) * Math.PI * 2;
  const waving = f >= 3121 && f < 3196;
  const cardO = seg(f, 3196, 3212);
  const ibu = {
    pose: basePose({
      head: blinkAt(f, 47) ? "blink" : f >= 3196 ? "bliss" : "smile", breath,
      upperL: -8, foreL: 18, upperR: -12, foreR: -22,
      hipBob: Math.sin(f / 20) * 1.5,
    }), x: 185, y: floorY(0), z: 0,
  };
  const anak = {
    pose: basePose({
      head: blinkAt(f, 49) ? "blink" : "smile", breath: breath + 1.1,
      upperL: 12, foreL: 24,
      upperR: waving ? -160 : -12, foreR: waving ? -10 + Math.sin(f / 5) * 16 : -22,
      headRot: 2, hipBob: Math.sin(f / 20 + 1) * 1.2,
    }), x: 480, y: floorY(0), z: 0,
  };
  return (
    <AbsoluteFill style={{ backgroundColor: "#fff3e0", overflow: "hidden" }}>
      <DapurSet f={f} />
      <SinkUnit />
      <WaterFlow x={336} y0={552} y1={650} f={f} o={0.75} />
      <Figure2 tag="ibu" {...ibu} />
      <Figure2 tag="anak" {...anak} />
      <TableUnit>
        <GlassShape x={540} y={722} s={1.02} />
      </TableUnit>
      <P0><BucketShape x={622} y={1096} s={1.12} /></P0>
      <TitleCard pop={1} o={cardO} top={84}>HAL KECIL APA<br />YANG BARU TERASA MEWAH?</TitleCard>
    </AbsoluteFill>
  );
};

// ---------------- subtitle: SATU baris kecil per frasa (gaya referensi) ----------------
type Chunk = { start: number; end: number; text: string };
const CHUNKS: { lineStart: number; lineEnd: number; chunks: Chunk[] }[] = KARAOKE.map((ln, li) => {
  const chunks: Chunk[] = [];
  let cur: typeof ln.words = [];
  const flush = () => { if (cur.length) { chunks.push({ start: cur[0].s, end: cur[cur.length - 1].e, text: cur.map((w) => w.w).join(" ") }); cur = []; } };
  ln.words.forEach((w) => {
    const cand = [...cur, w].map((x) => x.w).join(" ");
    if (cur.length && cand.length > 46) flush();
    cur.push(w);
    const joined = cur.map((x) => x.w).join(" ");
    if (/[.,?]$/.test(w.w) && joined.length > 22) flush();
  });
  flush();
  const next = KARAOKE[li + 1];
  const lastE = ln.words[ln.words.length - 1].e;
  return { lineStart: ln.start, lineEnd: next ? next.start - 2 : lastE + 12, chunks };
});
const Subtitle: React.FC<{ f: number }> = ({ f }) => {
  const entry = CHUNKS.find((c) => f >= c.lineStart - 2 && f <= c.lineEnd);
  if (!entry) return null;
  const chunk = entry.chunks.find((c) => f < c.end) ?? entry.chunks[entry.chunks.length - 1];
  return (
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 40, display: "flex", justifyContent: "center", padding: "0 26px" }}>
      <div style={{
        fontFamily: FONT, fontWeight: 700, fontSize: 25, lineHeight: 1.25, color: "#ffffff", textAlign: "center", whiteSpace: "nowrap",
        textShadow: "0 2px 0 rgba(18,26,34,0.92), 2px 0 0 rgba(18,26,34,0.92), -2px 0 0 rgba(18,26,34,0.92), 0 -2px 0 rgba(18,26,34,0.92), 0 5px 12px rgba(0,0,0,0.45)",
      }}>
        {chunk.text}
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
      <Subtitle f={f} />
    </AbsoluteFill>
  );
};
