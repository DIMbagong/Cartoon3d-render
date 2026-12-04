// Syukur720 — "Bagaimana Jika Kamu Selalu Makan Siang Sendirian?"
// What If Syukur, RHYTHMop Shorts 9:16. Paper Motion Graphic
// Diorama (STYLE-DNA.md): lempeng latar JPG + sprite PNG transparan
// pola aset Takraw Metode v5 (public/syukur/), dianimasikan dari kode
// — pola src/videos/api/Api.tsx (SpriteSpec anchor + depth parallax +
// entrance easeOutCubic/easeOutBack + glow radial screen-blend berdenyut).
// Judul/chip kertas sobek dari library/papercut.tsx (TornTitle,
// PaperChip) — DIGAMBAR TANPA transform kamera (fixed overlay).
// SILENT — tanpa <Audio>; narasi + karaoke di-mux/dibakar saat
// perakitan dari production-syukur (audio TERKUNCI).
//
// Keputusan penempatan (dari DENAH.md + STYLE-DNA.md, BUKAN asumsi):
// - Kepala swap (head-*) semuanya FRONT-FACING — HANYA di badan
//   front-facing (anak-sit-alone, anak-laugh). DENAH menulis head-down
//   di atas anak-corridor (S2/S4) — DITOLAK: corridor profil, kepala
//   depan di atasnya = topeng (STYLE-DNA §6). Corridor sudah menunduk.
// - anak-sit-alone SUDAH membawa bangku + kotak bekal -> JANGAN dobel
//   tray-bekal di posisi yang sama (S1: tanpa tray; S10: tray DI ATAS
//   meja bawaan teman-sit).
// - anak-eat-wall SUDAH membawa panel dinding + mangkuk; badan di
//   ~55% kiri bbox -> frac 0.55, tray/bekal-box di depannya saja.
// - teman-sit SUDAH membawa meja; group-class SUDAH membawa meja +
//   buku; bg-facts SUDAH mengandung globe + gedung mini + peta ->
//   sprite globe-kertas/school-mini/map-kertas JANGAN dipakai di S8.
// - backpack.png & arm-invite.png CADANGAN saja (semua pose sudah
//   beransel; teman-stand sudah mengulurkan kedua lengan).
// - group-class & group-laugh SANGAT lebar (aspek ~1.09): h dikecilkan
//   (380/360) + ax digeser supaya bbox tidak keluar frame kanan.
// - Payung kertas (S9) di-render SEBELUM figur (koreksi ronde 1):
//   kanopi di depan menutupi kedua kepala; di belakang, kubah emas
//   jadi latar di atas kepala dan wajah tetap terlihat. Hati kertas
//   pop-in di tengah shot (f1650) tetap di depan.
import React, { useEffect, useState } from "react";
import {
  AbsoluteFill, continueRender, delayRender, Img, staticFile, useCurrentFrame,
} from "remotion";
import {
  CHIP_STACK_GAP, PAPER_PALETTE, PaperChip, PaperDefs, TornTitle,
} from "../../library/papercut";
import {
  TOTAL, camAt, clamp01, easeInOut, easeOutBack, easeOutCubic,
  shotAt, shotPhase,
} from "./story";

export const SYUKUR_TOTAL = TOTAL;
const PAL = PAPER_PALETTE;
const GOLD = "#f5b942";
const GOLD_DEEP = "#e8b23a";
const BRICK = "#b4552d";
const SLATE = "#5b6b7f";

const useFont = () => {
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender("syukur font"));
  useEffect(() => {
    const face = new FontFace("Baloo 2", `url(${staticFile("fonts/baloo2-700.woff2")})`, { weight: "700" });
    face.load().then(() => { (document as unknown as { fonts: FontFaceSet }).fonts.add(face); setReady(true); continueRender(handle); })
      .catch(() => { setReady(true); continueRender(handle); });
  }, [handle]);
  return ready;
};

const enter = (frame: number, start: number, dur: number) =>
  easeOutCubic(clamp01((frame - start) / dur));
const popIn = (frame: number, start: number, dur = 16) =>
  easeOutBack(clamp01((frame - start) / dur));

// ---------------- primitives ----------------

// Background plate (1080x1920 jpg -> 736x1296, slight oversize for drift).
const Bg: React.FC<{ file: string; sway: number; opacity?: number }> = ({ file, sway, opacity = 1 }) => (
  <Img
    src={staticFile(`syukur/${file}`)}
    style={{
      position: "absolute", left: sway * 0.08 - 8, top: -8,
      width: 736, height: 1296, objectFit: "cover", opacity,
    }}
  />
);

// Warm radial glow, screen blend, breathing opacity (pola MingTest).
const Glow: React.FC<{ cx: number; cy: number; r: number; f: number; opacity?: number; period?: number }> = ({
  cx, cy, r, f, opacity = 0.7, period = 26,
}) => {
  const breathe = 0.86 + 0.14 * Math.sin((f / period) * Math.PI * 2);
  return (
    <div
      style={{
        position: "absolute", inset: 0, pointerEvents: "none",
        background: `radial-gradient(circle ${r}px at ${cx}px ${cy}px, rgba(255,176,84,0.85) 0%, rgba(255,140,40,0.35) 45%, rgba(255,120,30,0) 100%)`,
        mixBlendMode: "screen", opacity: opacity * breathe,
      }}
    />
  );
};

// Cold slate wash for the lonely world (S2-S7, tipis di S9).
const ColdOverlay: React.FC<{ opacity?: number }> = ({ opacity = 0.22 }) => (
  <div
    style={{
      position: "absolute", inset: 0, pointerEvents: "none",
      background: "linear-gradient(180deg, rgba(30,45,75,0.32) 0%, rgba(15,25,50,0.42) 100%)",
      opacity,
    }}
  />
);

// Soft contact shadow under a figure/prop.
const Shadow: React.FC<{ cx: number; ay: number; rx: number; opacity?: number }> = ({ cx, ay, rx, opacity = 0.4 }) => (
  <div
    style={{
      position: "absolute", left: cx - rx, top: ay - rx * 0.16,
      width: rx * 2, height: rx * 0.32, borderRadius: "50%",
      background: "radial-gradient(ellipse at center, rgba(12,6,2,0.5) 0%, rgba(12,6,2,0) 70%)",
      opacity,
    }}
  />
);

type SpriteProps = {
  file: string;
  ax: number; ay: number; h: number; aspect: number;
  depth?: number; start?: number; rise?: number;
  frac?: number; // fraction of width where the anchor sits (0.5 = centre)
  flip?: boolean; shadow?: boolean; sway: number;
  pop?: boolean; // easeOutBack scale entrance (for mid-shot pop-ins)
  extra?: (f: number) => React.CSSProperties;
  opacity?: number;
};

const Sprite: React.FC<SpriteProps & { f: number }> = ({
  file, ax, ay, h, aspect, depth = 0.6, start = 0, rise = 40,
  frac = 0.5, flip = false, shadow = false, sway, pop = false, extra, opacity = 1, f,
}) => {
  const p = pop
    ? popIn(f, start, 16)
    : enter(f, start, 20);
  if (p <= 0) return null;
  const w = h * aspect;
  const driftX = sway * depth;
  const driftY = Math.cos(f / 47) * 3 * depth;
  const riseOff = (1 - (pop ? clamp01((f - start) / 16) : enter(f, start, 20))) * rise;
  const ex = extra ? extra(f) : {};
  return (
    <Img
      src={staticFile(`syukur/${file}`)}
      style={{
        position: "absolute",
        left: ax - frac * w + driftX,
        top: ay - h + riseOff + driftY,
        height: h, width: w,
        opacity: Math.min(1, p) * opacity,
        scale: pop ? `${Math.max(0.01, p)}` : flip ? "-1 1" : undefined,
        transformOrigin: "50% 100%",
        filter: shadow ? "drop-shadow(7px 16px 12px rgba(24,12,0,0.35))" : undefined,
        ...ex,
      }}
    />
  );
};

// A paper figure with idle life: breathing bob + micro tilt, shared
// by body and (front-facing) head overlay so they move as one.
// head: front-facing head sprite ONLY (anak-sit-alone, anak-laugh).
// xOff = head centre offset from ax (px);
// topOff = head top offset from body top (px).
type FigureProps = {
  file: string; ax: number; ay: number; h: number; aspect: number;
  depth?: number; start?: number; rise?: number; frac?: number;
  flip?: boolean; shadow?: boolean; sway: number; f: number;
  bobAmp?: number; bobPeriod?: number; bobPhase?: number;
  tiltAmp?: number; tiltPeriod?: number;
  head?: { file: string; aspect: number; h: number; xOff?: number; topOff?: number };
  extra?: (f: number) => React.CSSProperties;
};

const Figure: React.FC<FigureProps> = ({
  file, ax, ay, h, aspect, depth = 0.65, start = 0, rise = 46,
  frac = 0.5, flip = false, shadow = true, sway, f,
  bobAmp = 2.2, bobPeriod = 34, bobPhase = 0, tiltAmp = 0.6, tiltPeriod = 40,
  head, extra,
}) => {
  const p = enter(f, start, 20);
  if (p <= 0) return null;
  const w = h * aspect;
  const bobY = Math.sin(f / bobPeriod + bobPhase) * bobAmp;
  const tilt = Math.sin(f / tiltPeriod + bobPhase) * tiltAmp;
  const riseOff = (1 - p) * rise;
  const driftX = sway * depth;
  const driftY = Math.cos(f / 47) * 3 * depth;
  const ex = extra ? extra(f) : {};
  const body = (
    <Img
      src={staticFile(`syukur/${file}`)}
      style={{
        position: "absolute",
        left: ax - frac * w + driftX,
        top: ay - h + riseOff + driftY,
        height: h, width: w,
        opacity: Math.min(1, p),
        scale: flip ? "-1 1" : undefined,
        transformOrigin: "50% 100%",
        translate: `0px ${bobY.toFixed(2)}px`,
        rotate: `${tilt.toFixed(2)}deg`,
        filter: shadow ? "drop-shadow(7px 16px 12px rgba(24,12,0,0.35))" : undefined,
        ...ex,
      }}
    />
  );
  if (!head) return body;
  const hw = head.h * head.aspect;
  const hx = ax + (head.xOff ?? 0) - hw / 2 + driftX;
  const hy = ay - h + (head.topOff ?? 0) + riseOff + driftY;
  return (
    <>
      {body}
      <Img
        src={staticFile(`syukur/${head.file}`)}
        style={{
          position: "absolute", left: hx, top: hy,
          height: head.h, width: hw, opacity: Math.min(1, p),
          transformOrigin: "50% 100%",
          translate: `0px ${bobY.toFixed(2)}px`,
          rotate: `${(tilt * 1.6).toFixed(2)}deg`,
          filter: "drop-shadow(5px 10px 10px rgba(24,12,0,0.3))",
        }}
      />
    </>
  );
};

// Rising steam: a slow loop upward with fade in/out at the
// loop ends (so the reset is invisible), plus a gentle sway.
const Rising: React.FC<{
  file: string; ax: number; ay: number; h: number; aspect: number;
  start: number; loop?: number; risePx?: number; opacity?: number;
  depth?: number; sway: number; off?: number; f: number;
}> = ({ file, ax, ay, h, aspect, start, loop = 170, risePx = 55, opacity = 0.8, depth = 0.6, sway, off = 0, f }) => {
  if (f < start) return null;
  const w = h * aspect;
  const cyc = (((f - start) * 0.55 + off) % loop) / loop;
  const fade = cyc < 0.12 ? cyc / 0.12 : cyc > 0.75 ? (1 - cyc) / 0.25 : 1;
  return (
    <Img
      src={staticFile(`syukur/${file}`)}
      style={{
        position: "absolute",
        left: ax - w / 2 + sway * depth,
        top: ay - h - cyc * risePx,
        height: h, width: w, opacity: opacity * Math.max(0, fade),
        transformOrigin: "50% 100%",
        rotate: `${Math.sin(f / 19 + off) * 2.4}deg`,
      }}
    />
  );
};

// ---------------- S1: hook — sampul (L1, f0-96, bg-canteen) ----------------
const Shot1: React.FC<{ f: number; sway: number }> = ({ f, sway }) => (
  <>
    <Bg file="bg-canteen.jpg" sway={sway} />
    {/* RONDE 1: lamp-warm DITOLAK — lempeng bg-canteen sudah punya
        lampion gantung; sprite menambah lampion kedua berdampingan.
        Glow tetap sebagai sumber cahaya hangat. */}
    <Glow cx={360} cy={500} r={300} f={f} opacity={0.55} />
    <Shadow cx={360} ay={1162} rx={150} />
    <Sprite file="chair-empty.png" ax={520} ay={1140} h={260} aspect={0.618}
      depth={0.6} start={-16} sway={sway} f={f} shadow />
    {/* Cover frame (f0) must already be FULL: negative starts so the
        entrance completes before frame 0 instead of fading in on it. */}
    {/* RONDE 1: head-sad h150 TERLALU KECIL — wajah badan (lebar
        112px, pusat (371,680) terukur via skin-cluster) mengintip di
        samping overlay = dua wajah. h189 menyamakan lebar wajah. */}
    <Figure file="anak-sit-alone.png" ax={360} ay={1130} h={560} aspect={0.511}
      depth={0.65} start={-12} sway={sway} f={f} bobAmp={2.2} bobPeriod={34} tiltAmp={0.6}
      head={{ file: "head-sad.png", aspect: 0.713, h: 189, xOff: 7, topOff: -6 }} />
    <Sprite file="bottle-minum.png" ax={170} ay={1150} h={120} aspect={0.377}
      depth={0.55} start={-16} sway={sway} f={f} />
    <Rising file="steam-bekal.png" ax={360} ay={980} h={180} aspect={0.427}
      start={-40} loop={180} risePx={55} opacity={0.8} sway={sway} f={f} />
  </>
);

// ---------------- S2: kelompok sudah terbentuk (L2, f96-316, bg-corridor) ----------------
const Shot2: React.FC<{ f: number; sway: number }> = ({ f, sway }) => {
  const phase = shotPhase(f);
  return (
    <>
      <Bg file="bg-corridor.jpg" sway={sway} />
      <ColdOverlay opacity={0.22} />
      {/* group-class SANGAT lebar (aspek 1.088): h380 + ax520 supaya
          bbox muat di frame; DENAH mentah h480 keluar tepi kanan. */}
      <Figure file="group-class.png" ax={520} ay={1130} h={380} aspect={1.088}
        depth={0.6} start={100} sway={sway} f={f} bobAmp={1.8} bobPeriod={36} tiltAmp={0.4} />
      <Shadow cx={250} ay={1142} rx={110} />
      {/* anak-corridor profil — TANPA head swap (kepala depan = topeng). */}
      <Figure file="anak-corridor.png" ax={250} ay={1130} h={560} aspect={0.490}
        depth={0.7} start={98} sway={sway} f={f} bobAmp={2} bobPeriod={30}
        tiltAmp={0.8} tiltPeriod={phase >= 1 ? 24 : 40}
        extra={(ff) => ({ translate: `0px ${(Math.sin(ff / 30) * 2).toFixed(2)}px` })} />
      <Sprite file="book-stack.png" ax={620} ay={1150} h={100} aspect={1.0}
        depth={0.55} start={110} sway={sway} f={f} />
    </>
  );
};

// ---------------- S3: pagi berangkat, langkah berat (L3, f316-442, bg-street) ----------------
const Shot3: React.FC<{ f: number; sway: number }> = ({ f, sway }) => {
  const phase = shotPhase(f);
  return (
    <>
      <Bg file="bg-street.jpg" sway={sway} />
      <ColdOverlay opacity={0.14} />
      <Sprite file="bottle-minum.png" ax={180} ay={1150} h={130} aspect={0.377}
        depth={0.5} start={322} sway={sway} f={f} />
      <Sprite file="book-stack.png" ax={545} ay={1150} h={100} aspect={1.0}
        depth={0.5} start={328} sway={sway} f={f} />
      <Shadow cx={360} ay={1152} rx={110} />
      {/* langkah berat: sway bahu lebar, periode pendek di fase 1. */}
      <Figure file="anak-walk-heavy.png" ax={360} ay={1140} h={580} aspect={0.499}
        depth={0.7} start={320} sway={sway} f={f} bobAmp={2.4} bobPeriod={28}
        tiltAmp={1.4} tiltPeriod={phase >= 1 ? 7 : 11} />
    </>
  );
};

// ---------------- S4: bisik-bisik di koridor (L4, f442-617, bg-corridor) ----------------
const Shot4: React.FC<{ f: number; sway: number }> = ({ f, sway }) => {
  const phase = shotPhase(f);
  return (
    <>
      <Bg file="bg-corridor.jpg" sway={sway} />
      <ColdOverlay opacity={0.22} />
      <Figure file="group-whisper.png" ax={560} ay={1130} h={480} aspect={0.685}
        depth={0.6} start={448} frac={0.55} sway={sway} f={f}
        bobAmp={1.8} bobPeriod={32} tiltAmp={0.7} />
      <Shadow cx={280} ay={1142} rx={100} />
      <Figure file="anak-corridor.png" ax={280} ay={1130} h={560} aspect={0.490}
        depth={0.7} start={446} sway={sway} f={f} bobAmp={2} bobPeriod={30}
        tiltAmp={0.5} tiltPeriod={40} />
      {phase >= 1 && (
        // RONDE 1: bubble ay780 menutupi wajah anak kanan — naik ke
        // ay640 (bawah bubble tepat di atas kepala kelompok).
        <Sprite file="whisper-bubble.png" ax={540} ay={640} h={130} aspect={0.890}
          depth={0.65} start={530} pop sway={sway} f={f}
          extra={(ff) => ({
            translate: `0px ${(Math.sin(ff / 36) * 6).toFixed(2)}px`,
            rotate: `${(Math.sin(ff / 40) * 2).toFixed(2)}deg`,
          })} />
      )}
      {/* RONDE 3: laugh-marks DITOLAK — busur tipis warna tan
          (188,138,100) tak terbaca di latar kraft mana pun (dicek
          crop f560 & f2100: tak terlihat di 3 posisi). Tawa sudah
          dibawa wajah kelompok yang tersenyum. */}
    </>
  );
};

// ---------------- S5: kelas, nama tak dipanggil (L5, f617-764, bg-classroom) ----------------
const Shot5: React.FC<{ f: number; sway: number }> = ({ f, sway }) => (
  <>
    <Bg file="bg-classroom.jpg" sway={sway} />
    <ColdOverlay opacity={0.2} />
    <Figure file="group-class.png" ax={520} ay={1130} h={380} aspect={1.088}
      depth={0.6} start={622} sway={sway} f={f} bobAmp={1.8} bobPeriod={36} tiltAmp={0.4} />
    <Sprite file="bottle-minum.png" ax={600} ay={1150} h={110} aspect={0.377}
      depth={0.55} start={630} sway={sway} f={f} />
    <Shadow cx={220} ay={1142} rx={100} />
    <Figure file="anak-sit-alone.png" ax={220} ay={1130} h={520} aspect={0.511}
      depth={0.7} start={620} sway={sway} f={f} bobAmp={2} bobPeriod={34} tiltAmp={0.5}
      head={{ file: "head-sad.png", aspect: 0.713, h: 189, xOff: 6, topOff: -14 }} />
    <Sprite file="book-stack.png" ax={150} ay={1150} h={100} aspect={1.0}
      depth={0.55} start={628} sway={sway} f={f} />
  </>
);

// ---------------- S6: kantin, makan menghadap dinding (L6, f764-978, bg-canteen) ----------------
const Shot6: React.FC<{ f: number; sway: number }> = ({ f, sway }) => {
  const phase = shotPhase(f);
  return (
    <>
      <Bg file="bg-canteen.jpg" sway={sway} />
      <ColdOverlay opacity={0.16} />
      {/* kursi kosong kedua (flip) di kiri — motif berulang S1 -> S6. */}
      <Sprite file="chair-empty.png" ax={140} ay={1140} h={240} aspect={0.618}
        depth={0.55} start={770} flip sway={sway} f={f} shadow />
      <Sprite file="chair-empty.png" ax={520} ay={1140} h={260} aspect={0.618}
        depth={0.6} start={772} sway={sway} f={f} shadow />
      <Shadow cx={300} ay={1142} rx={120} />
      {/* eat-wall: badan di ~55% kiri bbox (frac 0.55); panel dinding
          + mangkuk sudah di dalam sprite — jangan dobel. */}
      <Figure file="anak-eat-wall.png" ax={300} ay={1130} h={540} aspect={0.538}
        depth={0.7} start={768} frac={0.55} sway={sway} f={f}
        bobAmp={1.6} bobPeriod={30} tiltAmp={0.5} tiltPeriod={phase >= 1 ? 6 : 9}
        extra={(ff) => ({ rotate: `${(Math.sin(ff / (phase >= 1 ? 6 : 9)) * 1).toFixed(2)}deg` })} />
      <Sprite file="tray-bekal.png" ax={300} ay={1150} h={110} aspect={0.823}
        depth={0.75} start={776} sway={sway} f={f} />
      <Sprite file="bekal-box.png" ax={390} ay={1150} h={90} aspect={0.915}
        depth={0.75} start={780} sway={sway} f={f} />
      {/* RONDE 1: uap ax300 menempel di punggung anak — geser ke
          mangkuk di depan panel dinding (ax400, ay880). */}
      <Rising file="steam-bekal.png" ax={400} ay={880} h={160} aspect={0.427}
        start={790} loop={150} risePx={70} opacity={phase >= 1 ? 0.95 : 0.8}
        sway={sway} off={40} f={f} />
    </>
  );
};

// ---------------- S7: pulang sendiri, jalan panjang (L7, f978-1140, bg-street) ----------------
const Shot7: React.FC<{ f: number; sway: number }> = ({ f, sway }) => {
  const phase = shotPhase(f);
  return (
    <>
      <Bg file="bg-street.jpg" sway={sway} />
      <ColdOverlay opacity={0.18} />
      {/* bird-origami SATU sprite berisi 2 burung — satu instance di
          tengah langit, bukan dua instance (jadi 4 burung). */}
      <Sprite file="bird-origami.png" ax={360} ay={320} h={80} aspect={0.886}
        depth={0.5} start={984} sway={sway} f={f}
        extra={(ff) => ({
          translate: `${(Math.sin(ff / 48) * 10).toFixed(2)}px ${(Math.sin(ff / 36 + 1) * 6).toFixed(2)}px`,
        })} />
      <Shadow cx={360} ay={1152} rx={100} />
      <Figure file="anak-walk-home.png" ax={360} ay={1140} h={560} aspect={0.468}
        depth={0.7} start={982} sway={sway} f={f} bobAmp={2} bobPeriod={30}
        tiltAmp={1} tiltPeriod={phase >= 1 ? 8 : 12} />
      <Sprite file="book-stack.png" ax={560} ay={1150} h={90} aspect={1.0}
        depth={0.5} start={990} sway={sway} f={f} />
    </>
  );
};

// ---------------- S8: fakta UNESCO (L8+L9, f1140-1527, bg-facts) ----------------
const Shot8: React.FC<{ f: number; sway: number }> = ({ f, sway }) => {
  const phase = shotPhase(f);
  return (
    <>
      <Bg file="bg-facts.jpg" sway={sway} />
      {/* bg-facts SUDAH mengandung globe + gedung mini + peta —
          JANGAN dobel sprite globe-kertas/school-mini/map-kertas. */}
      <Sprite file="star-paper.png" ax={300} ay={820} h={90} aspect={1.025}
        depth={0.55} start={1146} sway={sway} f={f}
        extra={(ff) => ({
          translate: `0px ${(Math.sin(ff / 40) * 5).toFixed(2)}px`,
          rotate: `${(Math.sin(ff / 44) * 2).toFixed(2)}deg`,
        })} />
      {/* RONDE 1: star-single ay720 menempel di pintu rumah sekolah
          — pindah ke langit di atas atap (560,640). */}
      <Sprite file="star-single.png" ax={560} ay={640} h={55} aspect={1.0}
        depth={0.55} start={1152} sway={sway} f={f}
        extra={(ff) => ({ opacity: `${(0.6 + 0.35 * Math.sin(ff / 22)).toFixed(2)}` })} />
      <Sprite file="flower-paper.png" ax={600} ay={880} h={80} aspect={0.979}
        depth={0.5} start={1156} sway={sway} f={f} />
      <Glow cx={360} cy={700} r={320} f={f} opacity={phase >= 2 ? 0.4 : 0.3} />
    </>
  );
};

// ---------------- S9: riset Kendrick — satu teman mengubah (L10, f1527-1760, bg-corridor) ----------------
const Shot9: React.FC<{ f: number; sway: number }> = ({ f, sway }) => {
  const phase = shotPhase(f);
  return (
    <>
      <Bg file="bg-corridor.jpg" sway={sway} />
      <ColdOverlay opacity={0.12} />
      {/* RONDE 1: payung DI DEPAN figur menutupi KEDUA kepala
          (kanopi kuning y520-858, kepala di 610-720). Kanopi diukur:
          kuning sampai 89% tinggi sprite. Perbaikan: payung di-render
          SEBELUM figur (di belakang) — kubah emas jadi latar di atas
          kepala, wajah tetap terlihat; hati tetap pop-in di depan. */}
      <Sprite file="umbrella-kertas.png" ax={400} ay={900} h={380} aspect={1.131}
        depth={0.55} start={1530} sway={sway} f={f}
        extra={(ff) => ({ rotate: `${(Math.sin(ff / 42) * 1.6).toFixed(2)}deg` })} />
      <Figure file="anak-sit-alone.png" ax={280} ay={1130} h={520} aspect={0.511}
        depth={0.65} start={1532} sway={sway} f={f} bobAmp={2} bobPeriod={34} tiltAmp={0.5}
        head={{ file: "head-sad.png", aspect: 0.713, h: 189, xOff: 6, topOff: -14 }} />
      <Shadow cx={500} ay={1142} rx={110} />
      {/* teman-stand sudah mengulurkan kedua lengan — arm-invite
          cadangan TIDAK dipakai (menggandakan lengan). */}
      <Figure file="teman-stand.png" ax={500} ay={1130} h={560} aspect={0.585}
        depth={0.7} start={1536} sway={sway} f={f} bobAmp={2.2} bobPeriod={34}
        tiltAmp={0.7} tiltPeriod={38} />
      <Glow cx={400} cy={760} r={260} f={f} opacity={0.6} period={30} />
      {phase >= 2 && (
        // RONDE 2: hati ay700 menutupi mata kiri teman — naik ke
        // (375,615), di antara/di atas kedua kepala, di atas kanopi.
        <Sprite file="heart-paper.png" ax={375} ay={615} h={85} aspect={1.041}
          depth={0.8} start={1650} pop sway={sway} f={f}
          extra={(ff) => ({
            translate: `0px ${(Math.sin(ff / 30) * 5).toFixed(2)}px`,
          })} />
      )}
    </>
  );
};

// ---------------- S10: titik balik (L11, f1760-1895, bg-canteen-warm) ----------------
const Shot10: React.FC<{ f: number; sway: number }> = ({ f, sway }) => {
  const phase = shotPhase(f);
  const headFile = phase >= 1 ? "head-smile.png" : "head-sad.png";
  const headAspect = phase >= 1 ? 0.696 : 0.713;
  return (
    <>
      <Bg file="bg-canteen-warm.jpg" sway={sway} />
      {/* RONDE 1: lamp-warm DITOLAK — bg-canteen-warm sudah penuh
          lampion gantung; sprite menambah lampion besar kedua di tengah. */}
      <Glow cx={380} cy={500} r={320} f={f} opacity={0.7} />
      <Shadow cx={480} ay={1142} rx={120} />
      {/* teman-sit SUDAH membawa meja — tray diletakkan DI ATAS meja
          itu (ay 1150), bukan sebagai meja terpisah. Kursi kosong
          TIDAK tampil: kursi kini terisi teman. */}
      <Figure file="teman-sit.png" ax={480} ay={1130} h={540} aspect={0.569}
        depth={0.65} start={1764} sway={sway} f={f} bobAmp={2.2} bobPeriod={34} tiltAmp={0.6} />
      <Shadow cx={280} ay={1142} rx={100} />
      {/* Hard swap kepala sad -> smile di f1830 (pola Takraw). */}
      <Figure file="anak-sit-alone.png" ax={280} ay={1130} h={520} aspect={0.511}
        depth={0.7} start={phase >= 1 ? 1830 : 1762} sway={sway} f={f}
        bobAmp={2} bobPeriod={34} tiltAmp={phase >= 1 ? 0.9 : 0.5}
        head={{ file: headFile, aspect: headAspect, h: 189, xOff: phase >= 1 ? 8 : 6, topOff: phase >= 1 ? -12 : -14 }} />
      <Sprite file="tray-bekal.png" ax={380} ay={1150} h={110} aspect={0.823}
        depth={0.75} start={1770} sway={sway} f={f} />
      <Sprite file="bottle-minum.png" ax={580} ay={1150} h={110} aspect={0.377}
        depth={0.55} start={1774} sway={sway} f={f} />
    </>
  );
};

// ---------------- S11: kursi tak pernah kosong; tawa bersama (L12+L13, f1895-2243, bg-canteen-warm) ----------------
const Shot11: React.FC<{ f: number; sway: number }> = ({ f, sway }) => {
  const phase = shotPhase(f);
  return (
    <>
      <Bg file="bg-canteen-warm.jpg" sway={sway} />
      <Glow cx={380} cy={500} r={340} f={f} opacity={0.65} />
      {/* group-laugh SANGAT lebar (aspek 1.086): h360 + ax545 supaya
          bbox muat; DENAH mentah h500 keluar tepi kanan. */}
      <Figure file="group-laugh.png" ax={545} ay={1130} h={360} aspect={1.086}
        depth={0.6} start={1900} frac={0.58} sway={sway} f={f}
        bobAmp={2.4} bobPeriod={26} tiltAmp={0.8} tiltPeriod={22} />
      <Shadow cx={420} ay={1142} rx={110} />
      <Figure file="teman-sit.png" ax={420} ay={1130} h={540} aspect={0.569}
        depth={0.65} start={1898} sway={sway} f={f}
        bobAmp={2.4} bobPeriod={26} tiltAmp={0.8} tiltPeriod={22} />
      <Shadow cx={240} ay={1142} rx={100} />
      {/* RONDE 1: head-laugh h130 terlalu kecil — rambut badan
          mengintip di kanan overlay. h157 menyamakan lebar wajah. */}
      <Figure file="anak-laugh.png" ax={240} ay={1130} h={540} aspect={0.334}
        depth={0.7} start={1896} sway={sway} f={f}
        bobAmp={2.6} bobPeriod={24} tiltAmp={1} tiltPeriod={22}
        head={{ file: "head-laugh.png", aspect: 0.706, h: 157, xOff: 3, topOff: 4 }} />
      <Sprite file="tray-bekal.png" ax={330} ay={1150} h={110} aspect={0.823}
        depth={0.75} start={1904} sway={sway} f={f} />
      <Sprite file="bekal-box.png" ax={430} ay={1150} h={90} aspect={0.915}
        depth={0.75} start={1908} sway={sway} f={f} />
      {/* RONDE 2: uap masih menempel di lengan teman — turunkan ke
          meja (ay1040, h130, risePx 40): uap naik dari bekal, bukan
          dari dada. */}
      <Rising file="steam-bekal.png" ax={320} ay={1040} h={130} aspect={0.427}
        start={1920} loop={150} risePx={40} opacity={0.85} sway={sway} off={20} f={f} />
      {/* RONDE 3: laugh-marks DITOLAK di S11 juga (tak terbaca di
          celah antar kepala — crop f2100 membuktikan). Tawa bersama
          sudah dibawa wajah tertawa anak + teman + kelompok. */}
    </>
  );
};

// ---------------- S12: pulang ke hari ini — gerbang + penutup syukur (L14+L15+L16, f2243-2854, bg-gate-sunset) ----------------
const Shot12: React.FC<{ f: number; sway: number }> = ({ f, sway }) => {
  const phase = shotPhase(f);
  return (
    <>
      <Bg file="bg-gate-sunset.jpg" sway={sway} />
      <Glow cx={360} cy={450} r={420} f={f} opacity={phase >= 2 ? 0.8 : 0.55} />
      {phase < 1 ? (
        <>
          {/* L14: berjalan berdampingan menuju gerbang.
              RONDE 1: pasangan terlalu rapat (teman 40% tersembunyi
              di balik anak) — renggangkan: anak ax270, teman ax480. */}
          <Figure file="teman-walk.png" ax={480} ay={1140} h={560} aspect={0.514}
            depth={0.6} start={2248} sway={sway} f={f} bobAmp={2.2} bobPeriod={30}
            tiltAmp={0.8} tiltPeriod={10} />
          <Shadow cx={270} ay={1152} rx={100} />
          <Figure file="anak-walk-home.png" ax={270} ay={1140} h={560} aspect={0.468}
            depth={0.7} start={2246} sway={sway} f={f} bobAmp={2.2} bobPeriod={30}
            tiltAmp={0.8} tiltPeriod={10} />
        </>
      ) : (
        <>
          {/* L15: menunggu di gerbang — anak melambai, teman di samping.
              RONDE 1: teman-stand ax520 tersembunyi di balik anak-wave
              (hanya kepala + lengan) — geser ax570 frac 0.55. */}
          <Figure file="teman-stand.png" ax={570} ay={1140} h={520} aspect={0.585}
            depth={0.6} start={2541} frac={0.55} sway={sway} f={f} bobAmp={2.2} bobPeriod={34} tiltAmp={0.6} />
          <Shadow cx={360} ay={1152} rx={110} />
          <Figure file="anak-wave.png" ax={360} ay={1140} h={580} aspect={0.423}
            depth={0.7} start={2541} sway={sway} f={f} bobAmp={2.2} bobPeriod={34}
            tiltAmp={0.8} tiltPeriod={28}
            extra={(ff) => ({ rotate: `${(Math.sin(ff / 14) * 2.5).toFixed(2)}deg` })} />
        </>
      )}
      {phase >= 3 && (
        <>
          {/* L16: burung origami di langit. RONDE 1: sun-sore DITOLAK —
              bg-gate-sunset sudah punya matahari besar di tengah;
              sprite = matahari kedua. Judul penutup juga fase 3
              (bukan fase 2 — di f2600 judul sudah muncul di L15). */}
          <Sprite file="bird-origami.png" ax={300} ay={450} h={70} aspect={0.886}
            depth={0.5} start={2670} sway={sway} f={f}
            extra={(ff) => ({
              translate: `${(Math.sin(ff / 48) * 10).toFixed(2)}px ${(Math.sin(ff / 36 + 1) * 6).toFixed(2)}px`,
            })} />
        </>
      )}
    </>
  );
};

const SHOT_COMPONENTS: Record<number, React.FC<{ f: number; sway: number }>> = {
  1: Shot1, 2: Shot2, 3: Shot3, 4: Shot4, 5: Shot5, 6: Shot6,
  7: Shot7, 8: Shot8, 9: Shot9, 10: Shot10, 11: Shot11, 12: Shot12,
};

// ---------------- fixed overlay: titles / chips ----------------
// Drawn OUTSIDE the camera wrapper (no zoom/drift — pelajaran
// stillgate Kertas: zoom berpusat oy=900 mendorong judul keluar frame).
const Overlay: React.FC<{ f: number }> = ({ f }) => {
  const shot = shotAt(f);
  const phase = shotPhase(f);
  const stacked = (
    v1: string, l1: string, v2: string, l2: string, y: number, x = 120, w = 480,
  ) => (
    <>
      <PaperChip x={x} y={y} w={w} value={v1} label={l1} seed={72} accent={GOLD_DEEP} />
      <PaperChip x={x} y={y + CHIP_STACK_GAP} w={w} value={v2} label={l2} seed={73} accent={BRICK} />
    </>
  );
  return (
    <svg width={720} height={1280} viewBox="0 0 720 1280"
      style={{ position: "absolute", left: 0, top: 0 }}>
      <PaperDefs />
      {shot.id === 1 && (
        <TornTitle text="MAKAN SIANG SENDIRIAN?" x={30} y={90} size={96} f={0} seed={31}
          maxWidth={660} color={GOLD} band={PAL.slateDark} />
      )}
      {shot.id === 8 && (
        <>
          {/* RONDE 1: chip x120 menutupi ~40% globe — geser x200 y340.
              RONDE 2: label chip 1 meluber keluar chip di w420 —
              lebarkan ke w470 x170 (label berakhir di dalam chip). */}
          <PaperChip x={170} y={340} w={470} value="1 DARI 3 SISWA"
            label="PERNAH DI-BULLY SEBULAN TERAKHIR — UNESCO" seed={72} accent={GOLD_DEEP} />
          {phase >= 1 && (
            <PaperChip x={170} y={340 + CHIP_STACK_GAP} w={470} value="246 JUTA"
              label="ANAK & REMAJA TIAP TAHUN" seed={73} accent={BRICK} />
          )}
        </>
      )}
      {shot.id === 9 && (
        <>
          <PaperChip x={150} y={300} w={420} value="1 TEMAN"
            label="DUKUNGAN TULUS MENGUBAH DAMPAK" seed={72} accent={GOLD_DEEP} />
          {phase >= 1 && (
            <PaperChip x={150} y={300 + CHIP_STACK_GAP} w={420} value="SETAHUN KEMUDIAN"
              label="RISIKO LEBIH RENDAH" seed={73} accent={BRICK} />
          )}
        </>
      )}
      {shot.id === 12 && phase >= 3 && (
        <TornTitle text="SIAPA YANG DUDUK DI SISIMU?" x={60} y={90} size={72} f={0} seed={35}
          maxWidth={600} color={GOLD} band={PAL.slateDark} />
      )}
    </svg>
  );
};

export const SyukurVideo: React.FC = () => {
  const f = useCurrentFrame();
  const fontReady = useFont();
  if (!fontReady) return null;
  const shot = shotAt(f);
  const Shot = SHOT_COMPONENTS[shot.id];
  const cam = camAt(f);
  // Slow global sway (parallax driver, pola MingTest).
  const sway = Math.sin((f / TOTAL) * Math.PI * 2) * 7;
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: "#241708" }}>
      <AbsoluteFill
        style={{
          transform: `translate(${cam.x.toFixed(2)}px, ${cam.y.toFixed(2)}px) scale(${cam.zoom.toFixed(4)})`,
          transformOrigin: "50% 50%",
        }}
      >
        <Shot f={f} sway={sway} />
      </AbsoluteFill>
      <Overlay f={f} />
      {/* warm vignette to seat the diorama */}
      <div style={{
        position: "absolute", inset: 0, pointerEvents: "none",
        background: "radial-gradient(ellipse at 50% 42%, rgba(46,32,21,0) 58%, rgba(46,32,21,0.30) 100%)",
      }} />
    </AbsoluteFill>
  );
};
