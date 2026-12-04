// Api720 — "Bagaimana Jika Api Tidak Pernah Ditemukan?"
// What If Sejarah, RHYTHMop Shorts 9:16. Paper Motion Graphic
// Diorama (STYLE-DNA.md): lempeng latar JPG + sprite PNG transparan
// pola aset Takraw Metode v5 (public/api/), dianimasikan dari kode
// — pola MingTest.tsx (SpriteSpec anchor + depth parallax + entrance
// easeOutCubic/easeOutBack + glow radial screen-blend berdenyut).
// Judul/chip kertas sobek dari library/papercut.tsx (TornTitle,
// PaperChip) — DIGAMBAR TANPA transform kamera (fixed overlay).
// SILENT — tanpa <Audio>; narasi + karaoke di-mux/dibakar saat
// perakitan dari production-api (audio TERKUNCI).
//
// Keputusan penempatan (dari inspeksi langsung sprite, BUKAN asumsi):
// - purba-blow menghadap KANAN (meniup ke kanan) -> di S4 di-FLIP agar
//   meniup ke kiri ke arah api; badan di ~62-65% lebar bbox (frac).
// - purba-stir & purba-sit SUDAH membawa panci/api menempel -> JANGAN
//   dobel pot.png / fire-small.png di posisi sama (S6: api kecil
//   diletakkan di bawah panci bawaan, BUKAN pot.png terpisah).
// - Kepala swap (head-*) semuanya FRONT-FACING, sedangkan purba-gaze
//   profil & purba-crouch 3/4 — kepala swap HANYA dipakai di badan
//   front-facing (purba-stand: head-big S5, head-happy S9/S12).
//   Pose lain sudah membawa ekspresinya sendiri (gaze takjub,
//   crouch takut, sit tersenyum) — jangan tutupi dengan topeng depan.
// - arm-blow TIDAK dipakai: bentuknya tabung kertas bengkok tanpa
//   tangan/pusaran (purba-blow sudah membawa pusaran napasnya).
// - arm-stir TIDAK dipakai: lengan+sendok sudah ada di dalam sprite
//   purba-stir; overlay menggandakan lengan. Gerak aduk lewat sway
//   badan + uap naik.
// - S11: DENAH menulis lighter.png terpisah di tangan modern-stand,
//   tapi sprite modern-lighter.png SUDAH berisi figur + korek menyala
//   di tangan (nyala di y~620, bukan 950) -> fase 2 memakai SWAP POSE
//   ke modern-lighter (pola Takraw), lighter.png tidak dipakai.
// - Api unggun (S1/S9/S12) di-render SETELAH figur (foreground):
//   figur berkumpul DI BELAKANG api, lidah api menutupi tepi dalam
//   figur — seperti melihat melewati api. Kalau api di belakang,
//   figur depan menutupi api seluruhnya.
// - purba-sit.png diperbaiki Tahap 3: tinju melayang di pojok kiri
//   atas (komponen alpha terpisah 4810px) dihapus via PIL.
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

export const API_TOTAL = TOTAL;
const PAL = PAPER_PALETTE;
const GOLD = "#f5b942";
const GOLD_DEEP = "#e8b23a";
const BRICK = "#b4552d";

const useFont = () => {
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender("api font"));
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
    src={staticFile(`api/${file}`)}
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

// Cold slate wash for the fireless world (S2/S3, S11 ph0).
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
      src={staticFile(`api/${file}`)}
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

// Fire with flame flicker (scaleY/scaleX wobble, origin at base).
const Fire: React.FC<SpriteProps & { f: number; grow?: number }> = (props) => {
  const { f, grow = 1, extra, ...rest } = props;
  return (
    <Sprite
      {...rest}
      f={f}
      extra={(ff) => ({
        transformOrigin: "50% 100%",
        scale: `${(1 + Math.sin(ff * 2.3 + 1) * 0.02) * grow} ${(1 + Math.sin(ff * 1.7) * 0.05 + Math.sin(ff * 4.3) * 0.02) * grow}`,
        ...(extra ? extra(ff) : {}),
      })}
    />
  );
};

// Rising smoke/steam: a slow loop upward with fade in/out at the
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
      src={staticFile(`api/${file}`)}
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

// A paper figure with idle life: breathing bob + micro tilt, shared
// by body and (front-facing) head overlay so they move as one.
// head: front-facing head sprite ONLY (head-big / head-happy on
// purba-stand). xOff = head centre offset from ax (px);
// topOff = head top offset from body top (px, may be negative when
// the head (brain) rises above the body's own head).
type FigureProps = {
  file: string; ax: number; ay: number; h: number; aspect: number;
  depth?: number; start?: number; rise?: number; frac?: number;
  flip?: boolean; shadow?: boolean; sway: number; f: number;
  bobAmp?: number; bobPeriod?: number; bobPhase?: number;
  tiltAmp?: number; tiltPeriod?: number;
  shiver?: boolean; // fast small x-jitter (freezing)
  head?: { file: string; h: number; xOff?: number; topOff?: number };
  extra?: (f: number) => React.CSSProperties;
};

const Figure: React.FC<FigureProps> = ({
  file, ax, ay, h, aspect, depth = 0.65, start = 0, rise = 46,
  frac = 0.5, flip = false, shadow = true, sway, f,
  bobAmp = 2.2, bobPeriod = 34, bobPhase = 0, tiltAmp = 0.6, tiltPeriod = 40,
  shiver = false, head, extra,
}) => {
  const p = enter(f, start, 20);
  if (p <= 0) return null;
  const w = h * aspect;
  const bobY = Math.sin(f / bobPeriod + bobPhase) * bobAmp;
  const tilt = Math.sin(f / tiltPeriod + bobPhase) * tiltAmp;
  const shiverX = shiver ? Math.sin(f * 0.9) * 1.6 : 0;
  const riseOff = (1 - p) * rise;
  const driftX = sway * depth;
  const driftY = Math.cos(f / 47) * 3 * depth;
  const ex = extra ? extra(f) : {};
  const body = (
    <Img
      src={staticFile(`api/${file}`)}
      style={{
        position: "absolute",
        left: ax - frac * w + driftX + shiverX,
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
  const hw = head.h * (head.file === "head-big.png" ? 543 / 670 : 500 / 490);
  const hx = ax + (head.xOff ?? 0) - hw / 2 + driftX + shiverX;
  const hy = ay - h + (head.topOff ?? 0) + riseOff + driftY;
  return (
    <>
      {body}
      <Img
        src={staticFile(`api/${head.file}`)}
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

// Predator eyes: one glowing pair, blinking slowly, drifting.
const EyePair: React.FC<{ cx: number; cy: number; h?: number; f: number; off?: number; bright?: number; sway: number }> = ({
  cx, cy, h = 50, f, off = 0, bright = 1, sway,
}) => {
  const cyc = (f + off) % 110;
  const blink = cyc < 8 ? Math.sin((cyc / 8) * Math.PI) : 0;
  const scaleY = 1 - 0.85 * blink;
  const drift = Math.sin(f / 55 + off) * 5;
  const w = h * 1.243;
  const common: React.CSSProperties = {
    position: "absolute", height: h, width: w,
    transformOrigin: "50% 50%",
    scale: `1 ${scaleY.toFixed(3)}`,
    filter: "drop-shadow(0 0 12px rgba(255,120,40,0.8))",
    opacity: bright,
  };
  return (
    <>
      <div style={{
        position: "absolute", left: cx - 90 + drift, top: cy - 70,
        width: 180, height: 140, borderRadius: "50%", pointerEvents: "none",
        background: "radial-gradient(ellipse at center, rgba(255,110,30,0.5) 0%, rgba(255,110,30,0) 70%)",
        opacity: 0.7 * bright,
      }} />
      <Img src={staticFile("api/predator-eye-l.png")} style={{ ...common, left: cx - w - 4 + drift + sway * 0.2, top: cy - h / 2 }} />
      <Img src={staticFile("api/predator-eye-r.png")} style={{ ...common, left: cx + 4 + drift + sway * 0.2, top: cy - h / 2 }} />
    </>
  );
};

// ---------------- S1: hook — sampul (L1, f0-93, bg-campfire) ----------------
const Shot1: React.FC<{ f: number; sway: number }> = ({ f, sway }) => (
  <>
    <Bg file="bg-campfire.jpg" sway={sway} />
    <Shadow cx={360} ay={1162} rx={150} />
    {/* Cover frame (f0) must already be FULL: negative starts so the
        entrance completes before frame 0 instead of fading in on it. */}
    <Figure file="purba-gaze.png" ax={235} ay={1130} h={560} aspect={0.536}
      depth={0.65} start={-12} sway={sway} f={f} bobAmp={2.2} bobPeriod={34} tiltAmp={0.6} />
    <Sprite file="firewood.png" ax={360} ay={1160} h={140} aspect={1.337}
      depth={0.8} start={-16} sway={sway} f={f} />
    <Fire file="fire-big.png" ax={360} ay={1160} h={420} aspect={0.710}
      depth={0.85} start={-18} sway={sway} f={f} />
    <Glow cx={360} cy={1050} r={420} f={f} opacity={0.75} />
    <Rising file="smoke.png" ax={360} ay={760} h={260} aspect={0.486}
      start={-40} loop={180} risePx={55} opacity={0.8} sway={sway} f={f} />
  </>
);

// ---------------- S2: dunia tanpa cahaya (L2+L3, f93-530, bg-cave-night) ----------------
const Shot2: React.FC<{ f: number; sway: number }> = ({ f, sway }) => {
  const phase = shotPhase(f);
  const meat = phase >= 2 ? "meat-leaf.png" : "meat-raw.png";
  const meatAspect = phase >= 2 ? 1.559 : 1.403;
  return (
    <>
      <Bg file="bg-cave-night.jpg" sway={sway} />
      <ColdOverlay opacity={phase >= 3 ? 0.3 : 0.22} />
      <Sprite file="stone-axe.png" ax={180} ay={1150} h={90} aspect={2.132}
        depth={0.5} start={100} sway={sway} f={f} />
      <Sprite file={meat} ax={520} ay={1150} h={130} aspect={meatAspect}
        depth={0.55} start={112} sway={sway} f={f} />
      <Shadow cx={360} ay={1142} rx={110} />
      <Figure file="purba-crouch.png" ax={360} ay={1140} h={320} aspect={0.753}
        depth={0.7} start={96} sway={sway} f={f} shiver
        bobAmp={1.5} bobPeriod={26} tiltAmp={0.4} />
    </>
  );
};

// ---------------- S3: malam datang (L4, f530-712, bg-cave-night) ----------------
const Shot3: React.FC<{ f: number; sway: number }> = ({ f, sway }) => {
  const phase = shotPhase(f);
  const bright = phase >= 1 ? 1 : 0.4;
  return (
    <>
      <Bg file="bg-cave-night.jpg" sway={sway} />
      <ColdOverlay opacity={0.25} />
      <EyePair cx={170} cy={360} h={50} f={f} off={0} bright={bright} sway={sway} />
      <EyePair cx={550} cy={300} h={48} f={f} off={55} bright={bright} sway={sway} />
      <Shadow cx={360} ay={1142} rx={100} />
      <Figure file="purba-crouch.png" ax={360} ay={1140} h={288} aspect={0.753}
        depth={0.7} start={534} sway={sway} f={f} shiver
        bobAmp={1.5} bobPeriod={24} tiltAmp={0.4} />
    </>
  );
};

// ---------------- S4: Gua Wonderwerk (L5, f712-990, bg-wonderwerk) ----------------
const Shot4: React.FC<{ f: number; sway: number }> = ({ f, sway }) => {
  const phase = shotPhase(f);
  return (
    <>
      <Bg file="bg-wonderwerk.jpg" sway={sway} />
      <Sprite file="bones-burnt.png" ax={280} ay={1120} h={110} aspect={1.428}
        depth={0.5} start={720} sway={sway} f={f} />
      <Sprite file="ash-pile.png" ax={520} ay={1130} h={70} aspect={1.568}
        depth={0.5} start={728} sway={sway} f={f} />
      <Sprite file="ember-nest.png" ax={430} ay={1100} h={80} aspect={1.059}
        depth={0.6} start={716} sway={sway} f={f} />
      <Fire file="fire-small.png" ax={430} ay={1095} h={210} aspect={0.733}
        depth={0.65} start={720} sway={sway} f={f} grow={phase >= 1 ? 1.1 : 1} />
      <Shadow cx={565} ay={1132} rx={120} />
      {/* purba-blow faces RIGHT in the sprite -> flip so it blows LEFT
          toward the fire; body sits at ~65% of the flipped bbox width. */}
      <Figure file="purba-blow.png" ax={565} ay={1130} h={460} aspect={0.970}
        depth={0.7} start={716} frac={0.65} flip sway={sway} f={f}
        bobAmp={2} bobPeriod={30} tiltAmp={0.8} tiltPeriod={40}
        extra={(ff) => ({ rotate: `${(Math.sin(ff / 40) * 1.2).toFixed(2)}deg` })} />
      <Glow cx={430} cy={1000} r={260} f={f} opacity={phase >= 1 ? 0.85 : 0.65} />
    </>
  );
};

// ---------------- S5: Homo erectus (L6, f990-1178, bg-wonderwerk) ----------------
const Shot5: React.FC<{ f: number; sway: number }> = ({ f, sway }) => {
  const phase = shotPhase(f);
  return (
    <>
      <Bg file="bg-wonderwerk.jpg" sway={sway} />
      <Sprite file="stone-axe.png" ax={540} ay={1140} h={90} aspect={2.132}
        depth={0.5} start={998} sway={sway} f={f} />
      <Shadow cx={360} ay={1132} rx={130} />
      <Figure file="purba-stand.png" ax={360} ay={1130} h={640} aspect={0.670}
        depth={0.7} start={994} sway={sway} f={f} bobAmp={2.4} bobPeriod={36}
        head={{ file: "head-big.png", h: 190, xOff: 0, topOff: -37 }} />
      {phase >= 1 && (
        <Sprite file="brain-paper.png" ax={360} ay={460} h={180} aspect={0.878}
          depth={0.6} start={1050} pop sway={sway} f={f}
          extra={(ff) => ({
            translate: `0px ${(Math.sin(ff / 36) * 6).toFixed(2)}px`,
            rotate: `${(Math.sin(ff / 40) * 2).toFixed(2)}deg`,
          })} />
      )}
      <Glow cx={360} cy={420} r={220} f={f} opacity={phase >= 1 ? 0.5 : 0.35} />
    </>
  );
};

// ---------------- S6: memasak (L7, f1178-1395, bg-cook) ----------------
const Shot6: React.FC<{ f: number; sway: number }> = ({ f, sway }) => {
  const phase = shotPhase(f);
  return (
    <>
      <Bg file="bg-cook.jpg" sway={sway} />
      <Sprite file="meat-raw.png" ax={530} ay={1140} h={130} aspect={1.403}
        depth={0.55} start={1186} sway={sway} f={f} />
      <Shadow cx={225} ay={1132} rx={130} />
      {/* purba-stir brings its own pot + steam (right-bottom of the
          sprite, pot centre ~x336) -> no pot.png here; the small fire
          sits under the built-in pot, flames in front of it. */}
      <Figure file="purba-stir.png" ax={225} ay={1130} h={540} aspect={0.823}
        depth={0.7} start={1182} sway={sway} f={f} bobAmp={2} bobPeriod={30}
        tiltAmp={1.2} tiltPeriod={phase >= 1 ? 6 : 9} />
      <Fire file="fire-small.png" ax={336} ay={1125} h={130} aspect={0.733}
        depth={0.6} start={1184} sway={sway} f={f} grow={phase >= 1 ? 1.06 : 1} />
      <Rising file="steam.png" ax={375} ay={990} h={250} aspect={0.543}
        start={1200} loop={150} risePx={70} opacity={phase >= 1 ? 0.9 : 0.8}
        sway={sway} off={40} f={f} />
      <Glow cx={330} cy={980} r={200} f={f} opacity={0.5} />
    </>
  );
};

// ---------------- S7: otak besar (L8, f1395-1560, bg-cook) ----------------
const Shot7: React.FC<{ f: number; sway: number }> = ({ f, sway }) => {
  const phase = shotPhase(f);
  return (
    <>
      <Bg file="bg-cook.jpg" sway={sway} />
      <Figure file="purba-gaze.png" ax={200} ay={1130} h={520} aspect={0.536}
        depth={0.65} start={1400} sway={sway} f={f} bobAmp={2.2} bobPeriod={34} />
      <Shadow cx={360} ay={1142} rx={110} />
      <Sprite file="brain-paper.png" ax={360} ay={640} h={340} aspect={0.878}
        depth={0.6} start={1398} pop sway={sway} f={f}
        extra={(ff) => ({
          translate: `0px ${(Math.sin(ff / 36) * 6).toFixed(2)}px`,
          rotate: `${(Math.sin(ff / 40) * 2).toFixed(2)}deg`,
        })} />
      <Glow cx={360} cy={640} r={300} f={f} opacity={phase >= 1 ? 0.75 : 0.55} />
    </>
  );
};

// ---------------- S8: waktu bebas (L9, f1560-1751, bg-campfire) ----------------
const Shot8: React.FC<{ f: number; sway: number }> = ({ f, sway }) => {
  const phase = shotPhase(f);
  const chewPeriod = phase >= 1 ? 4.5 : 6;
  return (
    <>
      <Bg file="bg-campfire.jpg" sway={sway} />
      <Shadow cx={200} ay={1142} rx={120} />
      <Figure file="ape-chew.png" ax={200} ay={1140} h={380} aspect={0.971}
        depth={0.65} start={1564} sway={sway} f={f}
        bobAmp={0} tiltAmp={0}
        extra={(ff) => ({
          translate: `0px ${(-Math.abs(Math.sin(ff / chewPeriod)) * 5).toFixed(2)}px`,
          rotate: `${(Math.sin(ff / 9) * 1).toFixed(2)}deg`,
        })} />
      <Sprite file="meat-raw.png" ax={200} ay={1150} h={110} aspect={1.403}
        depth={0.55} start={1572} sway={sway} f={f} />
      <Shadow cx={510} ay={1132} rx={120} />
      <Figure file="purba-sit.png" ax={510} ay={1130} h={480} aspect={0.847}
        depth={0.7} start={1568} sway={sway} f={f} bobAmp={2} bobPeriod={32}
        extra={(ff) => ({ rotate: `${((phase >= 1 ? -1.5 : 0) + Math.sin(ff / 38) * 0.5).toFixed(2)}deg` })} />
      <Fire file="fire-small.png" ax={360} ay={1130} h={180} aspect={0.733}
        depth={0.6} start={1562} sway={sway} f={f} />
      <Glow cx={360} cy={1040} r={240} f={f} opacity={0.6} />
    </>
  );
};

// ---------------- S9: berkumpul (L10, f1751-1976, bg-campfire) ----------------
// Staging ronde 2 (pelajaran ronde 1): DENAH mentah menumpuk 4 figur +
// api di satu titik — crouch hilang total di balik api, wajah gaze
// tertutup stand. Re-stage: dua baris (sit+stand belakang, crouch+gaze
// depan), api digeser ke kiri (ax340) supaya SEMUA wajah terlihat:
// crouch 180 < api 205, stand 450 di atas api (top 800), gaze 566 >
// api 475, sit 195 < api 205.
const Shot9: React.FC<{ f: number; sway: number }> = ({ f, sway }) => {
  const phase = shotPhase(f);
  return (
    <>
      <Bg file="bg-campfire.jpg" sway={sway} />
      <Shadow cx={195} ay={1132} rx={110} />
      <Figure file="purba-sit.png" ax={195} ay={1130} h={450} aspect={0.847}
        depth={0.6} start={1756} sway={sway} f={f} bobAmp={2} bobPeriod={32} />
      <Shadow cx={430} ay={1142} rx={110} />
      <Figure file="purba-stand.png" ax={430} ay={1140} h={540} aspect={0.670}
        depth={0.65} start={1768} sway={sway} f={f} bobAmp={2.4} bobPeriod={36}
        head={{ file: "head-happy.png", h: 150, xOff: 0, topOff: -15 }} />
      <Shadow cx={170} ay={1152} rx={85} />
      <Figure file="purba-crouch.png" ax={170} ay={1150} h={280} aspect={0.753}
        depth={0.8} start={1764} sway={sway} f={f} bobAmp={1.8} bobPeriod={30} />
      <Shadow cx={600} ay={1132} rx={95} />
      {/* gaze faces right in the sprite -> flip to face the fire (left). */}
      <Figure file="purba-gaze.png" ax={600} ay={1130} h={420} aspect={0.536}
        depth={0.85} start={1760} flip sway={sway} f={f} bobAmp={2.2} bobPeriod={34} />
      {/* fire in the FOREGROUND (after the figures): the group sits
          BEHIND the campfire, flames licking over their inner edges. */}
      <Sprite file="firewood.png" ax={340} ay={1160} h={130} aspect={1.337}
        depth={0.75} start={1754} sway={sway} f={f} />
      <Fire file="fire-big.png" ax={340} ay={1160} h={380} aspect={0.710}
        depth={0.8} start={1752} sway={sway} f={f} grow={phase >= 1 ? 1.06 : 1} />
      <Glow cx={340} cy={1050} r={400} f={f} opacity={phase >= 1 ? 0.9 : 0.75} />
      <Rising file="smoke.png" ax={340} ay={760} h={240} aspect={0.486}
        start={1780} loop={180} risePx={55} opacity={phase >= 1 ? 0.95 : 0.8}
        sway={sway} f={f} />
    </>
  );
};

// ---------------- S10: membuat api (L11, f1976-2215, bg-cook) ----------------
const Shot10: React.FC<{ f: number; sway: number }> = ({ f, sway }) => {
  const phase = shotPhase(f);
  return (
    <>
      <Bg file="bg-cook.jpg" sway={sway} />
      <Sprite file="tinder-nest.png" ax={380} ay={1140} h={80} aspect={1.167}
        depth={0.5} start={1984} sway={sway} f={f} />
      <Sprite file="ember-nest.png" ax={300} ay={1115} h={70} aspect={1.059}
        depth={0.55} start={1980} sway={sway} f={f} />
      <Sprite file="flint.png" ax={480} ay={1130} h={120} aspect={0.634}
        depth={0.55} start={1990} sway={sway} f={f} />
      <Sprite file="steel.png" ax={545} ay={1130} h={120} aspect={0.354}
        depth={0.55} start={1994} sway={sway} f={f} />
      <Sprite file="match-1826.png" ax={600} ay={1120} h={160} aspect={0.131}
        depth={0.55} start={1998} sway={sway} f={f} />
      <Sprite file="matchbox.png" ax={655} ay={1130} h={90} aspect={0.570}
        depth={0.5} start={2002} sway={sway} f={f} />
      {/* bow-drill leaning on the ground at the stove's left foot
          (ronde 1: it was invisible behind the crouch's body). */}
      <Sprite file="drill-bow.png" ax={150} ay={1130} h={180} aspect={1.092}
        depth={0.5} start={1984} sway={sway} f={f}
        extra={(ff) => ({ rotate: `${(-8 + Math.sin(ff / 5) * 2).toFixed(2)}deg` })} />
      <Shadow cx={300} ay={1132} rx={120} />
      <Figure file="purba-crouch.png" ax={300} ay={1130} h={420} aspect={0.753}
        depth={0.7} start={1980} sway={sway} f={f} bobAmp={1.5} bobPeriod={26}
        extra={(ff) => ({ rotate: `${(Math.sin(ff / 5) * 2.5).toFixed(2)}deg` })} />
      {phase >= 1 && (
        <>
          <Fire file="fire-small.png" ax={300} ay={1100} h={120} aspect={0.733}
            depth={0.8} start={2100} pop sway={sway} f={f} />
          <Glow cx={300} cy={1040} r={160} f={f} opacity={0.6} />
          <Rising file="smoke.png" ax={300} ay={980} h={120} aspect={0.486}
            start={2100} loop={150} risePx={40} opacity={0.5} sway={sway} f={f} />
        </>
      )}
    </>
  );
};

// ---------------- S11: kota gelap -> menyala (L12+L13, f2215-2575) ----------------
const Shot11: React.FC<{ f: number; sway: number }> = ({ f, sway }) => {
  const phase = shotPhase(f);
  const t = easeInOut(clamp01((f - 2417) / 40)); // dark -> lit crossfade
  return (
    <>
      <Bg file="bg-city-dark.jpg" sway={sway} opacity={1 - t} />
      <Bg file="bg-city-lit.jpg" sway={sway} opacity={t} />
      <ColdOverlay opacity={(1 - t) * 0.15} />
      <Glow cx={360} cy={800} r={500} f={f} opacity={t * 0.35} period={40} />
      <Shadow cx={360} ay={1142} rx={110} />
      {phase < 2 ? (
        <Figure file="modern-stand.png" ax={360} ay={1140} h={560} aspect={0.385}
          depth={0.7} start={2220} sway={sway} f={f} bobAmp={2} bobPeriod={34} />
      ) : (
        // Hard pose swap (Takraw style): the same man raises a lighter.
        // modern-lighter.png already holds lighter + flame (flame at
        // ~(425,620)) -> no separate lighter.png sprite.
        <Figure file="modern-lighter.png" ax={360} ay={1140} h={560} aspect={0.442}
          depth={0.7} start={2500} sway={sway} f={f} bobAmp={2} bobPeriod={34} />
      )}
      {phase >= 2 && <Glow cx={425} cy={620} r={160} f={f} opacity={0.7} period={18} />}
    </>
  );
};

// ---------------- S12: penutup pilih-sisi (L14, f2575-2712, bg-campfire) ----------------
const Shot12: React.FC<{ f: number; sway: number }> = ({ f, sway }) => (
  <>
    <Bg file="bg-campfire.jpg" sway={sway} />
    <Shadow cx={175} ay={1142} rx={110} />
    <Figure file="ape-chew.png" ax={175} ay={1140} h={360} aspect={0.971}
      depth={0.6} start={2580} sway={sway} f={f} bobAmp={0} tiltAmp={0}
      extra={(ff) => ({
        translate: `0px ${(-Math.abs(Math.sin(ff / 6)) * 5).toFixed(2)}px`,
        rotate: `${(Math.sin(ff / 9) * 1).toFixed(2)}deg`,
      })} />
    <Shadow cx={275} ay={1142} rx={90} />
    <Figure file="purba-crouch.png" ax={275} ay={1140} h={320} aspect={0.753}
      depth={0.75} start={2584} sway={sway} f={f} bobAmp={1.8} bobPeriod={30} />
    <Sprite file="meat-raw.png" ax={200} ay={1150} h={120} aspect={1.403}
      depth={0.7} start={2588} sway={sway} f={f} />
    <Shadow cx={480} ay={1132} rx={110} />
    {/* Tim Api = stand + api besar saja (ronde 1: purba-sit di posisi
        DENAH tersembunyi total di balik api, hanya kepala mengintip —
        figur yang tak terlihat = cacat; api sendiri adalah anggota
        kedua tim ini). */}
    <Figure file="purba-stand.png" ax={490} ay={1130} h={560} aspect={0.670}
      depth={0.8} start={2582} sway={sway} f={f} bobAmp={2.4} bobPeriod={36}
      head={{ file: "head-happy.png", h: 150, xOff: 0, topOff: -15 }} />
    <Sprite file="firewood.png" ax={550} ay={1160} h={110} aspect={1.337}
      depth={0.8} start={2578} sway={sway} f={f} />
    <Fire file="fire-big.png" ax={550} ay={1160} h={380} aspect={0.710}
      depth={0.85} start={2576} sway={sway} f={f} />
    <Glow cx={550} cy={1050} r={380} f={f} opacity={0.75} />
    <Rising file="smoke.png" ax={550} ay={780} h={220} aspect={0.486}
      start={2600} loop={180} risePx={50} opacity={0.7} sway={sway} f={f} />
  </>
);

const SHOT_COMPONENTS: Record<number, React.FC<{ f: number; sway: number }>> = {
  1: Shot1, 2: Shot2, 3: Shot3, 4: Shot4, 5: Shot5, 6: Shot6,
  7: Shot7, 8: Shot8, 9: Shot9, 10: Shot10, 11: Shot11, 12: Shot12,
};

// ---------------- fixed overlay: titles / chips / energy lines ----------------
// Drawn OUTSIDE the camera wrapper (no zoom/drift — pelajaran
// stillgate Kertas: zoom berpusat oy=900 mendorong judul keluar frame).
const Overlay: React.FC<{ f: number }> = ({ f }) => {
  const shot = shotAt(f);
  const phase = shotPhase(f);
  const chip = (value: string, label: string, accent: string) => (
    <PaperChip x={150} y={1170} w={420} value={value} label={label} seed={71} accent={accent} />
  );
  const stacked = (
    v1: string, l1: string, v2: string, l2: string,
  ) => (
    <>
      <PaperChip x={120} y={1090} w={300} value={v1} label={l1} seed={72} accent={GOLD_DEEP} />
      <PaperChip x={120} y={1090 + CHIP_STACK_GAP} w={300} value={v2} label={l2} seed={73} accent={BRICK} />
    </>
  );
  return (
    <svg width={720} height={1280} viewBox="0 0 720 1280"
      style={{ position: "absolute", left: 0, top: 0 }}>
      <PaperDefs />
      {shot.id === 1 && (
        <TornTitle text="TANPA API?" x={120} y={100} size={110} f={0} seed={31}
          maxWidth={660} color={GOLD} band={PAL.slateDark} />
      )}
      {shot.id === 2 && chip("DAGING MENTAH", "MAKAN TANPA MEMASAK", BRICK)}
      {shot.id === 3 && chip("PREDATOR", "MALAM MILIK BINATANG BUAS", BRICK)}
      {shot.id === 4 && stacked("±1 JUTA THN", "GUA WONDERWERK", "500°C", "TULANG GOSONG DI GUA")}
      {shot.id === 5 && stacked("HOMO ERECTUS", "OTAK 50% LEBIH BESAR", "1,8 JUTA THN", "HIPOTESIS MEMASAK")}
      {shot.id === 6 && chip("MEMASAK", "LEBIH LUNAK · LEBIH ENERGI", GOLD_DEEP)}
      {shot.id === 7 && (
        <>
          {/* energy lines radiating from the brain centre (360,470).
              Lines i=3,4 would cross the gaze figure's face (down-left)
              and are skipped; lengths are capped so no line leaves the
              frame (pelajaran ronde 1). */}
          {Array.from({ length: 10 }, (_, i) => {
            if (i === 3 || i === 4) return null;
            const a = (i / 10) * Math.PI * 2 + 0.31;
            const len = i === 2 ? 60 : i % 2 ? 130 : 100;
            const op = phase >= 1
              ? 0.5 + 0.4 * (0.5 + 0.5 * Math.sin(f / 16 + i * 0.7))
              : 0.15 + 0.15 * (0.5 + 0.5 * Math.sin(f / 22 + i));
            return (
              <line key={i}
                x1={360 + Math.cos(a) * 190} y1={470 + Math.sin(a) * 190}
                x2={360 + Math.cos(a) * (190 + len)} y2={470 + Math.sin(a) * (190 + len)}
                stroke={GOLD} strokeWidth={4} strokeLinecap="round" opacity={op} />
            );
          })}
          {chip("1/5 ENERGI", "OTAK PAKAI SEPERLIMA ENERGI", GOLD_DEEP)}
        </>
      )}
      {shot.id === 8 && chip("SETENGAH HARI", "KERA MENGUNYAH · MANUSIA TIDAK", GOLD_DEEP)}
      {shot.id === 9 && chip("API UNGGUN", "TEMPAT PERTAMA BERKUMPUL", GOLD_DEEP)}
      {shot.id === 10 && stacked("1826", "JOHN WALKER · KOREK", "1844", "KOREK AMAN · PASCH")}
      {shot.id === 11 && (phase === 0
        ? chip("TANPA API", "TAK ADA KOTA MENYALA", BRICK)
        : chip("IRONI", "API DI DALAM SAKUMU", GOLD_DEEP))}
      {shot.id === 12 && (
        <>
          <TornTitle text="PILIH TIMMU!" x={90} y={150} size={72} f={0} seed={35}
            maxWidth={600} color={GOLD} band={PAL.slateDark} />
          <PaperChip x={30} y={1160} w={300} value="TIM MENTAH" label="MENGUNYAH SEHARIAN" seed={74} accent={PAL.slate} />
          <PaperChip x={390} y={1160} w={300} value="TIM API" label="MEMASAK PERADABAN" seed={75} accent={GOLD_DEEP} />
        </>
      )}
    </svg>
  );
};

export const ApiVideo: React.FC = () => {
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
