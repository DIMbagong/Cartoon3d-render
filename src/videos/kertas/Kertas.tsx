// Kertas720 — "Bagaimana Jika Kertas Tidak Pernah Ditemukan?"
// What If Sejarah, RHYTHMop Shorts 9:16. Paper Motion Graphic
// Diorama (STYLE-DNA.md): warm bright kraft palette, 4-5 paper
// layers with inter-layer shadows, one in-scene light source per
// shot, TornTitle cover on frame 1, PaperChip facts (+96 stack
// gap). Pure 2D SVG — no <Audio> mounted; the locked
// production-kertas audio + karaoke .ass are muxed/burned at
// assembly. Authored on a 900x1480 stage (frame 720x1280 +
// bleed), per-layer parallax, one virtual camera (very slow
// push-in per shot), hard cuts on narration line starts.
import React, { useEffect, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import {
  BambooSlips, GlowSource, GrassStrip, KraftTexture, OrigamiCrane, PAPER_PALETTE,
  PaperCaiLun, PaperChip, PaperDefs, PaperFigure, PaperScroll, PaperShape, PaperTiles,
  PaperTree, RingMoon, SteamCurl, TornPhoto, TornTitle, WarmWash,
  blobPath, hillPath, roughCirclePath, roughRectPath, tornRectPath,
} from "../../library/papercut";
import { CHIP_STACK_GAP } from "../../library/papercut";
import { TOTAL, camAt, easeInOut, easeOutCubic, layerT, shotAt, shotPhase, smooth } from "./story";

export const KERTAS_TOTAL = TOTAL;
const PAL = PAPER_PALETTE;

const useFont = () => {
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender("kertas font"));
  useEffect(() => {
    const face = new FontFace("Baloo 2", `url(${staticFile("fonts/baloo2-700.woff2")})`, { weight: "700" });
    face.load().then(() => { (document as unknown as { fonts: FontFaceSet }).fonts.add(face); setReady(true); continueRender(handle); })
      .catch(() => { setReady(true); continueRender(handle); });
  }, [handle]);
  return ready;
};

const ContactShadow: React.FC<{ cx: number; cy: number; rx: number; opacity?: number }> = ({ cx, cy, rx, opacity = 0.35 }) => (
  <ellipse cx={cx} cy={cy} rx={rx} ry={rx * 0.14} fill="#2e2015" opacity={opacity} />
);

// Paper sun: warm halo + disc (daylight source in outdoor shots).
const PaperSun: React.FC<{ cx: number; cy: number; r?: number }> = ({ cx, cy, r = 58 }) => (
  <g>
    <circle cx={cx} cy={cy} r={r * 2.6} fill="url(#pcGlowAmber)" opacity={0.55} />
    <path d={roughCirclePath(cx, cy, r, 41, 0.02)} fill="url(#pcMoonGrad)" filter="url(#pcPaperSoft)" />
  </g>
);

// Framed window onto a warm sky + distant hills (interior shots).
const WarmWindow: React.FC<{ x: number; y: number; w: number; h: number; seed?: number }> = ({ x, y, w, h, seed = 71 }) => (
  <g>
    <rect x={x} y={y} width={w} height={h} fill="url(#pcWarmSky)" filter="url(#pcPaperSoft)" />
    <path d={hillPath(x, x + w, y + h * 0.62, y + h, seed + 1, 14)} fill={PAL.kraft} opacity={0.85} />
    <path d={blobPath(x + w * 0.3, y + h * 0.3, w * 0.16, seed + 2)} fill={PAL.creamWarm} opacity={0.9} />
    <path d={roughRectPath(x, y, w, h, seed, 2)} fill="none" stroke={PAL.brownDark} strokeWidth={12} />
    <line x1={x + w / 2} y1={y} x2={x + w / 2} y2={y + h} stroke={PAL.brownDark} strokeWidth={8} />
    <line x1={x} y1={y + h / 2} x2={x + w} y2={y + h / 2} stroke={PAL.brownDark} strokeWidth={8} />
  </g>
);

// Mini paper camel for the Samarkand caravan (seeded, frame-driven walk).
const Camel: React.FC<{ x: number; y: number; s?: number; f: number; seed?: number }> = ({ x, y, s = 1, f, seed = 5 }) => {
  const swing = Math.sin(f * 0.09 + seed) * 7;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx={0} cy={2} rx={46} ry={7} fill="#2e2015" opacity={0.3} />
      {[[-26, swing], [-12, -swing], [12, -swing], [26, swing]].map(([lx, sw], i) => (
        <g key={i} transform={`rotate(${sw} ${lx} -20)`}>
          <rect x={lx - 3.5} y={-26} width={7} height={26} rx={3} fill={PAL.brown} />
        </g>
      ))}
      <path d={blobPath(0, -38, 36, seed + 1, 0.14)} fill={PAL.kraftDark} filter="url(#pcPaperSoft)" />
      <path d="M-14,-52 Q-2,-72 14,-54 Q2,-40 -14,-52 Z" fill={PAL.kraft} filter="url(#pcPaperSoft)" />
      <path d="M26,-58 Q44,-84 52,-66 Q46,-52 34,-48 Q26,-44 26,-58 Z" fill={PAL.kraftDark} filter="url(#pcPaperSoft)" />
      <circle cx={54} cy={-68} r={9} fill={PAL.kraftDark} />
      <path d="M60,-70 L70,-66 L60,-62 Z" fill={PAL.brownDark} />
      <path d="M-36,-36 L-48,-18" stroke={PAL.brownDark} strokeWidth={4} strokeLinecap="round" />
    </g>
  );
};

// ---------------- S1: hook — the blank sheet ----------------
const Shot1: React.FC<{ f: number }> = ({ f }) => {
  const cam = camAt(f);
  const lf = f - 0;
  const craneSway = Math.sin(f * 0.05) * 2;
  return (
    <>
      <g transform={layerT(cam, 0.25)}>
        <KraftTexture x={-30} y={60} w={960} h={1420} seed={11} />
        <WarmWindow x={596} y={430} w={210} h={260} seed={72} />
      </g>
      <g transform={layerT(cam, 0.55)}>
        <PaperShape d={roughRectPath(60, 1000, 780, 130, 73, 2.5)} fill="url(#pcWood)" shadow={8} />
        <PaperShape d={roughRectPath(120, 1040, 90, 260, 74, 2)} fill="url(#pcWood)" shadow={5} />
        <PaperShape d={roughRectPath(700, 1040, 90, 260, 75, 2)} fill="url(#pcWood)" shadow={5} />
      </g>
      <g transform={layerT(cam, 0.8)}>
        {/* stack of blank paper + ink bottle + brush on the desk */}
        <g transform="rotate(-4 300 960)">
          <PaperShape d={tornRectPath(220, 920, 170, 110, 76, 6)} fill={PAL.paperWhite} shadow={6} />
          <PaperShape d={tornRectPath(228, 908, 170, 110, 77, 6)} fill={PAL.creamWarm} shadow={6} />
        </g>
        <PaperShape d={roughRectPath(640, 930, 46, 70, 78, 1.6)} fill={PAL.ink} shadow={6} />
        <circle cx={663} cy={922} r={16} fill={PAL.brownDark} />
        <g transform="rotate(28 600 960)">
          <rect x={596} y={900} width={7} height={110} rx={3} fill={PAL.brownDark} />
          <path d="M592,900 L607,900 L603,876 L596,876 Z" fill={PAL.ink} />
        </g>
        {/* THE blank sheet — big, white, waiting */}
        <PaperShape d={tornRectPath(250, 700, 400, 290, 79, 7)} fill={PAL.paperWhite} shadow={16} />
        <WarmWash cx={450} cy={845} rx={260} ry={170} opacity={0.9} />
        <OrigamiCrane x={700} y={990} scale={0.85} f={f + craneSway} seed={8} />
      </g>
      <g transform={layerT(cam, 1.0)}>
        <GlowSource cx={168} cy={940} r={26} f={f} kind="candle" seed={21} />
      </g>
      <g transform={layerT(cam, 1.35)}>
        <PaperShape d={roughRectPath(40, 1260, 820, 220, 80, 3)} fill={PAL.brownDark} shadow={10} />
      </g>
      {/* Title stays FIXED in frame (no camera zoom/drift): a
          zoom about oy=900 pushes top content out of frame. */}
      <g>
        <TornTitle text="TANPA KERTAS?" x={120} y={150} size={96} f={lf} seed={31} maxWidth={660} />
      </g>
    </>
  );
};

// ---------------- S2: books vanish -> bamboo (L2+L3) ----------------
const Shot2A: React.FC<{ f: number }> = ({ f }) => {
  const cam = camAt(f);
  const lf = f - 78;
  // Books fade out one shelf at a time as the narration says "lenyap".
  const bookOp = (i: number) => 1 - smooth((lf - 18 - i * 14) / 34);
  const shelf = (y: number, i: number) => (
    <g key={i} opacity={bookOp(i)}>
      <PaperShape d={roughRectPath(150, y, 600, 26, 81 + i, 2)} fill={PAL.brownDark} shadow={6} />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((b) => (
        <PaperShape key={b} d={roughRectPath(170 + b * 72, y - 118 - (b % 3) * 14, 58, 118 + (b % 3) * 14, 90 + i * 10 + b, 1.6)}
          fill={[PAL.accentRed, PAL.accentYellow, PAL.leaf, PAL.slate][b % 4]} shadow={4} />
      ))}
    </g>
  );
  return (
    <>
      <g transform={layerT(cam, 0.25)}>
        <KraftTexture x={-30} y={60} w={960} h={1420} seed={12} />
        <WarmWindow x={140} y={180} w={200} h={240} seed={82} />
      </g>
      <g transform={layerT(cam, 0.55)}>
        {shelf(560, 0)}
        {shelf(760, 1)}
        {shelf(960, 2)}
      </g>
      <g transform={layerT(cam, 0.8)}>
        <TornPhoto x={600} y={470} w={180} h={150} rotate={3} seed={17} photo={PAL.wall} clipId="kertas-photo-empty" />
        <ContactShadow cx={450} cy={1160} rx={110} />
        <PaperFigure x={450} y={1150} scale={1.05} f={f} seed={12} pose="stand" expression="surprised" tunic={PAL.cream} />
      </g>
      <g transform={layerT(cam, 1.0)}>
        <GlowSource cx={700} cy={330} r={38} f={f} kind="lantern" seed={22} hang={70} />
        <WarmWash cx={450} cy={800} rx={330} ry={240} opacity={0.7} />
      </g>
    </>
  );
};

const Shot2B: React.FC<{ f: number }> = ({ f }) => {
  const cam = camAt(f);
  return (
    <>
      <g transform={layerT(cam, 0.25)}>
        <rect x={-30} y={60} width={960} height={1420} fill="url(#pcWarmSky)" />
        <PaperSun cx={680} cy={260} r={56} />
        <path d={blobPath(180, 300, 90, 91)} fill={PAL.creamWarm} opacity={0.9} />
        <path d={blobPath(420, 240, 70, 92)} fill={PAL.creamWarm} opacity={0.8} />
      </g>
      <g transform={layerT(cam, 0.55)}>
        <path d={hillPath(-30, 930, 900, 1480, 93, 22)} fill={PAL.kraft} filter="url(#pcPaperSoft)" />
        <PaperTree x={190} y={900} h={230} seed={94} tone={PAL.leaf} />
        <PaperTree x={740} y={920} h={200} seed={95} tone={PAL.leafLight} />
      </g>
      <g transform={layerT(cam, 0.8)}>
        <path d={hillPath(-30, 930, 1020, 1480, 96, 12)} fill={PAL.kraftDark} filter="url(#pcPaperSoft)" />
        <ContactShadow cx={450} cy={1180} rx={200} />
        {/* BambooSlips x = LEFT edge: centre the pile (w=360 -> x=270). */}
        <BambooSlips x={270} y={900} w={360} h={170} count={9} rows={2} seed={33} />
      </g>
      <g transform={layerT(cam, 1.0)}>
        <PaperFigure x={210} y={1160} scale={1.0} f={f} seed={13} pose="read" expression="serious" prop="slips" tunic={PAL.cream} />
        <WarmWash cx={450} cy={900} rx={320} ry={220} opacity={0.8} />
      </g>
      <g transform={layerT(cam, 1.35)}>
        <GrassStrip f={f} x0={-20} x1={920} y={1420} seed={97} count={46} hMax={52} tone={PAL.leaf} />
      </g>
    </>
  );
};

const Shot2: React.FC<{ f: number }> = ({ f }) => (shotPhase(f) === 0 ? <Shot2A f={f} /> : <Shot2B f={f} />);

// ---------------- S3: one book = one cartload (L4) ----------------
const Shot3: React.FC<{ f: number }> = ({ f }) => {
  const cam = camAt(f);
  const lf = f - 421;
  const roll = lf * 0.9;
  return (
    <>
      <g transform={layerT(cam, 0.25)}>
        <rect x={-30} y={60} width={960} height={1420} fill="url(#pcWarmSky)" />
        <PaperSun cx={180} cy={260} r={54} />
        <path d={blobPath(620, 300, 100, 101)} fill={PAL.creamWarm} opacity={0.9} />
      </g>
      <g transform={layerT(cam, 0.55)}>
        <path d={hillPath(-30, 930, 880, 1480, 103, 24)} fill={PAL.kraft} filter="url(#pcPaperSoft)" />
        <PaperTree x={760} y={880} h={220} seed={104} tone={PAL.leaf} />
        <path d={hillPath(-30, 930, 1000, 1480, 105, 12)} fill={PAL.kraftDark} filter="url(#pcPaperSoft)" />
      </g>
      <g transform={layerT(cam, 0.8)}>
        {/* dirt road */}
        <path d="M330,1480 L420,1020 L500,1020 L640,1480 Z" fill={PAL.kraftLight} filter="url(#pcPaperSoft)" opacity={0.9} />
        {/* cart: bed + wheels, piled high with bamboo slips */}
        <g transform={`translate(${Math.sin(lf * 0.02) * 3} 0)`}>
          <PaperShape d={roughRectPath(300, 940, 360, 110, 106, 2.5)} fill="url(#pcWood)" shadow={9} />
          <path d={roughCirclePath(350, 1080, 52, 107, 0.02)} fill={PAL.brownDark} filter="url(#pcPaperSoft)" />
          <path d={roughCirclePath(610, 1080, 52, 108, 0.02)} fill={PAL.brownDark} filter="url(#pcPaperSoft)" />
          <circle cx={350} cy={1080} r={14} fill={PAL.kraftLight} />
          <circle cx={610} cy={1080} r={14} fill={PAL.kraftLight} />
          <line x1={350} y1={1080} x2={350 + 40 * Math.cos(roll * 0.05)} y2={1080 + 40 * Math.sin(roll * 0.05)} stroke={PAL.kraftLight} strokeWidth={5} />
          <BambooSlips x={290} y={710} w={380} h={110} count={9} rows={2} seed={34} />
        </g>
        {/* pull rope from the cart to the hauler */}
        <line x1={300} y1={960} x2={238} y2={1010} stroke={PAL.brownDark} strokeWidth={6} strokeLinecap="round" />
      </g>
      <g transform={layerT(cam, 1.0)}>
        <ContactShadow cx={480} cy={1160} rx={210} />
        <PaperFigure x={215} y={1150} scale={1.02} f={f} seed={14} pose="walk" expression="serious" tunic={PAL.cream} />
        <WarmWash cx={480} cy={900} rx={320} ry={220} opacity={0.7} />
      </g>
      <g transform={layerT(cam, 1.35)}>
        <GrassStrip f={f} x0={-20} x1={920} y={1420} seed={109} count={44} hMax={50} tone={PAL.leaf} />
        <PaperChip x={240} y={1240} w={420} value="1 GEROBAK" label="= 1 BUKU SAJA" seed={41} accent={PAL.accentRed} />
      </g>
    </>
  );
};

// ---------------- S4: silk — light, fine, elite only (L5) ----------------
const Shot4: React.FC<{ f: number }> = ({ f }) => {
  const cam = camAt(f);
  return (
    <>
      <g transform={layerT(cam, 0.25)}>
        <KraftTexture x={-30} y={60} w={960} h={1420} fill="#cfa878" seed={13} />
        <WarmWindow x={130} y={200} w={190} h={230} seed={111} />
        {/* commoners with bamboo outside the window, tiny silhouettes */}
        <g opacity={0.85}>
          <BambooSlips x={225} y={360} w={70} h={50} count={5} seed={112} />
          <circle cx={180} cy={390} r={12} fill={PAL.brownDark} />
          <rect x={172} y={400} width={16} height={30} rx={6} fill={PAL.brownDark} />
        </g>
      </g>
      <g transform={layerT(cam, 0.55)}>
        {/* silk drapes + rack of silk rolls */}
        <PaperShape d={tornRectPath(560, 220, 240, 420, 113, 6)} fill={PAL.creamWarm} shadow={8} />
        <PaperShape d={tornRectPath(600, 240, 160, 380, 114, 6)} fill={PAL.accentRed} shadow={6} opacity={0.85} />
        {[0, 1, 2].map((i) => (
          <g key={i}>
            <rect x={620 + i * 56} y={700} width={40} height={150} rx={18} fill={PAL.creamWarm} filter="url(#pcPaperSoft)" />
            <circle cx={640 + i * 56} cy={700} r={20} fill={PAL.brownDark} />
          </g>
        ))}
        <PaperShape d={roughRectPath(180, 1000, 560, 90, 115, 2.5)} fill="url(#pcWood)" shadow={8} />
      </g>
      <g transform={layerT(cam, 0.8)}>
        <PaperScroll x={540} y={860} w={400} h={160} seed={27} lines={5} />
        <PaperShape d={roughRectPath(250, 940, 60, 80, 116, 1.6)} fill={PAL.ink} shadow={5} />
        <ContactShadow cx={300} cy={1160} rx={100} />
        <PaperFigure x={300} y={1150} scale={0.98} f={f} seed={15} pose="read" expression="serious" prop="scroll" tunic="#7a3b2e" />
      </g>
      <g transform={layerT(cam, 1.0)}>
        <GlowSource cx={700} cy={330} r={40} f={f} kind="lantern" seed={23} hang={80} />
        <WarmWash cx={540} cy={860} rx={300} ry={180} opacity={0.9} />
      </g>
      <g transform={layerT(cam, 1.35)}>
        <PaperTiles x={60} y={1260} w={780} h={180} seed={117} opacity={0.9} />
        <PaperChip x={240} y={1240} w={420} value="SUTRA" label="MAHAL · HANYA ELITE ISTANA" seed={42} accent={PAL.accentYellow} />
      </g>
    </>
  );
};

// ---------------- S5: Cai Lun, 105 M, Han court (L6) ----------------
const Shot5: React.FC<{ f: number }> = ({ f }) => {
  const cam = camAt(f);
  const lf = f - 778;
  const bow = easeInOut((lf - 30) / 40) * 4;
  return (
    <>
      <g transform={layerT(cam, 0.25)}>
        <KraftTexture x={-30} y={60} w={960} h={1420} fill="#a97f52" seed={14} />
        <RingMoon cx={700} cy={260} r={62} f={f} seed={61} />
      </g>
      <g transform={layerT(cam, 0.55)}>
        {/* red pillars + hanging lantern row */}
        <PaperShape d={roughRectPath(120, 180, 56, 900, 122, 2)} fill="#7a3b2e" shadow={8} />
        <PaperShape d={roughRectPath(724, 180, 56, 900, 123, 2)} fill="#7a3b2e" shadow={8} />
        {[300, 450, 600].map((lx, i) => (
          <circle key={i} cx={lx} cy={330} r={16} fill="url(#pcLanternGlow)" opacity={0.7} />
        ))}
        {/* offering table + first sheet */}
        <PaperShape d={roughRectPath(330, 990, 240, 60, 124, 2)} fill="url(#pcWood)" shadow={8} />
        <PaperScroll x={450} y={950} w={200} h={80} seed={28} lines={3} />
      </g>
      <g transform={layerT(cam, 0.8)}>
        <ContactShadow cx={430} cy={1130} rx={110} />
        <ContactShadow cx={680} cy={1140} rx={90} />
        <g transform={`rotate(${bow.toFixed(2)} 430 1120)`}>
          <PaperCaiLun x={430} y={1120} scale={1.08} f={f} seed={105} />
        </g>
        <PaperFigure x={680} y={1130} scale={0.92} f={f} seed={16} pose="stand" expression="surprised" tunic="#7a3b2e" pants={PAL.brownDark} />
      </g>
      <g transform={layerT(cam, 1.0)}>
        <GlowSource cx={170} cy={320} r={34} f={f} kind="lantern" seed={24} hang={70} />
        <GlowSource cx={760} cy={320} r={34} f={f} kind="lantern" seed={25} hang={70} />
        <WarmWash cx={450} cy={950} rx={320} ry={200} opacity={0.9} />
      </g>
      <g transform={layerT(cam, 1.35)}>
        <PaperTiles x={60} y={1300} w={780} h={140} seed={125} opacity={0.85} />
        <PaperChip x={120} y={1160} w={300} value="105 M" label="CAI LUN · HAN TIMUR" seed={43} accent={PAL.accentYellow} />
        <PaperChip x={120} y={1160 + CHIP_STACK_GAP} w={300} value="KERTAS" label="LEMBAR PERTAMA" seed={44} accent={PAL.accentRed} />
      </g>
    </>
  );
};

// ---------------- S6: soak + pound into pulp (L7) ----------------
const Shot6: React.FC<{ f: number }> = ({ f }) => {
  const cam = camAt(f);
  const lf = f - 972;
  const stir = Math.sin(lf * 0.11) * 14;
  const pound = Math.abs(Math.sin(lf * 0.09)) * -26;
  return (
    <>
      <g transform={layerT(cam, 0.25)}>
        <KraftTexture x={-30} y={60} w={960} h={1420} seed={15} />
        <WarmWindow x={620} y={200} w={200} h={240} seed={131} />
      </g>
      <g transform={layerT(cam, 0.55)}>
        {/* hanging raw fibres: bark strips + rags */}
        {[620, 690, 760].map((fx, i) => (
          <g key={i}>
            <line x1={fx} y1={180} x2={fx} y2={300} stroke={PAL.brownDark} strokeWidth={4} />
            <PaperShape d={tornRectPath(fx - 26, 300, 52, 130 + (i % 2) * 30, 132 + i, 5)} fill={i % 2 ? PAL.kraftLight : PAL.cream} shadow={5} />
          </g>
        ))}
        <PaperShape d={roughRectPath(150, 1080, 600, 80, 135, 2.5)} fill={PAL.kraftDark} shadow={8} />
      </g>
      <g transform={layerT(cam, 0.8)}>
        {/* soaking vat + mortar */}
        <PaperShape d={roughRectPath(230, 820, 300, 180, 136, 3)} fill="url(#pcWood)" shadow={10} />
        <ellipse cx={380} cy={830} rx={140} ry={26} fill={PAL.slateLight} filter="url(#pcPaperSoft)" />
        <SteamCurl x={380} y={800} f={f} scale={1.1} seed={3} count={3} rise={110} />
        <path d={roughCirclePath(640, 1010, 62, 137, 0.02)} fill={PAL.brownDark} filter="url(#pcPaperSoft)" />
        <ellipse cx={640} cy={1000} rx={44} ry={14} fill={PAL.cream} opacity={0.9} />
        {/* stir stick + pestle, frame-driven */}
        <g transform={`rotate(${stir.toFixed(1)} 330 900)`}>
          <line x1={330} y1={760} x2={330} y2={920} stroke={PAL.brownDark} strokeWidth={9} strokeLinecap="round" />
        </g>
        <g transform={`translate(0 ${pound.toFixed(1)})`}>
          <line x1={640} y1={880} x2={640} y2={1000} stroke={PAL.brownDark} strokeWidth={10} strokeLinecap="round" />
        </g>
      </g>
      <g transform={layerT(cam, 1.0)}>
        <ContactShadow cx={330} cy={1160} rx={90} />
        <ContactShadow cx={640} cy={1160} rx={90} />
        <PaperFigure x={300} y={1150} scale={0.95} f={f} seed={17} pose="stand" expression="think" tunic={PAL.cream} />
        <PaperFigure x={660} y={1150} scale={0.95} f={f} seed={18} pose="stand" expression="serious" tunic={PAL.leaf} />
        <GlowSource cx={380} cy={1030} r={26} f={f} kind="fire" seed={26} />
        <WarmWash cx={380} cy={860} rx={280} ry={170} opacity={0.8} />
      </g>
      <g transform={layerT(cam, 1.35)}>
        <PaperChip x={120} y={170} w={300} value="1 RENDAM" label="SERAT DIRENDAM" seed={45} accent={PAL.accentYellow} />
        <PaperChip x={120} y={170 + CHIP_STACK_GAP} w={300} value="2 TUMBUK" label="JADI BUBUR" seed={46} accent={PAL.accentRed} />
      </g>
    </>
  );
};

// ---------------- S7: strain -> press -> dry (L8, 9.04 s) ----------------
const Shot7A: React.FC<{ f: number }> = ({ f }) => {
  const cam = camAt(f);
  const lf = f - 1187;
  const lift = easeOutCubic((lf - 10) / 60);
  return (
    <>
      <g transform={layerT(cam, 0.25)}>
        <KraftTexture x={-30} y={60} w={960} h={1420} seed={16} />
        <WarmWindow x={620} y={200} w={200} h={240} seed={141} />
      </g>
      <g transform={layerT(cam, 0.55)}>
        <PaperShape d={roughRectPath(150, 1080, 600, 80, 142, 2.5)} fill={PAL.kraftDark} shadow={8} />
        <PaperShape d={roughRectPath(230, 900, 300, 170, 143, 3)} fill="url(#pcWood)" shadow={10} />
        <ellipse cx={380} cy={910} rx={140} ry={26} fill="#d9c9a8" filter="url(#pcPaperSoft)" />
      </g>
      <g transform={layerT(cam, 0.8)}>
        {/* bamboo screen lifted out of the vat, wet sheet on it */}
        <g transform={`translate(0 ${(-lift * 130).toFixed(1)}) rotate(${(lift * -8).toFixed(1)} 450 880)`}>
          <BambooSlips x={290} y={860} w={320} h={130} count={8} seed={35} />
          <PaperShape d={tornRectPath(310, 830, 280, 90, 144, 5)} fill={PAL.paperWhite} shadow={8} opacity={0.65 + lift * 0.35} />
        </g>
        <SteamCurl x={380} y={880} f={f} scale={0.9} seed={4} count={2} rise={90} />
        <ContactShadow cx={620} cy={1160} rx={100} />
        <PaperFigure x={620} y={1150} scale={1.0} f={f} seed={19} pose="stand" expression="smile" tunic={PAL.cream} />
      </g>
      <g transform={layerT(cam, 1.0)}>
        <GlowSource cx={700} cy={330} r={36} f={f} kind="lantern" seed={27} hang={80} />
        <WarmWash cx={450} cy={880} rx={300} ry={190} opacity={0.8} />
      </g>
      <g transform={layerT(cam, 1.35)}>
        <PaperChip x={240} y={1240} w={420} value="3 LANGKAH" label="SARING · TEKAN · KERING" seed={47} accent={PAL.accentYellow} />
      </g>
    </>
  );
};

const Shot7B: React.FC<{ f: number }> = ({ f }) => {
  const cam = camAt(f);
  const lf = f - 1327;
  const flutter = (i: number) => Math.sin(f * 0.07 + i * 1.3) * 5;
  return (
    <>
      <g transform={layerT(cam, 0.25)}>
        <rect x={-30} y={60} width={960} height={1420} fill="url(#pcWarmSky)" />
        <PaperSun cx={170} cy={250} r={52} />
        <path d={blobPath(600, 280, 90, 145)} fill={PAL.creamWarm} opacity={0.9} />
      </g>
      <g transform={layerT(cam, 0.55)}>
        <path d={hillPath(-30, 930, 900, 1480, 146, 20)} fill={PAL.kraft} filter="url(#pcPaperSoft)" />
        {/* drying line with fluttering sheets */}
        <line x1={120} y1={480} x2={790} y2={460} stroke={PAL.brownDark} strokeWidth={5} />
        {[200, 380, 560, 720].map((sx, i) => (
          <g key={i} transform={`rotate(${flutter(i).toFixed(1)} ${sx} 470)`}>
            <PaperShape d={tornRectPath(sx - 55, 470, 110, 140, 147 + i, 5)} fill={PAL.paperWhite} shadow={7} />
            <rect x={sx - 30} y={500} width={60} height={4} rx={2} fill={PAL.kraftDeep} opacity={0.5} />
          </g>
        ))}
      </g>
      <g transform={layerT(cam, 0.8)}>
        {/* press: stack of wet sheets under a heavy stone */}
        <PaperShape d={roughRectPath(240, 980, 220, 130, 150, 2.5)} fill="url(#pcWood)" shadow={9} />
        {[0, 1, 2].map((i) => (
          <PaperShape key={i} d={tornRectPath(260, 940 - i * 22, 180, 26, 151 + i, 4)} fill={PAL.paperWhite} shadow={5} />
        ))}
        <path d={roughCirclePath(350, 900, 56, 154, 0.02)} fill={PAL.slate} filter="url(#pcPaperSoft)" />
        <PaperFigure x={620} y={1150} scale={1.0} f={f} seed={20} pose="walk" expression="smile" prop="scroll" tunic={PAL.cream} />
        <ContactShadow cx={620} cy={1160} rx={100} />
      </g>
      <g transform={layerT(cam, 1.0)}>
        <WarmWash cx={450} cy={520} rx={340} ry={180} opacity={0.9} />
      </g>
      <g transform={layerT(cam, 1.35)}>
        <GrassStrip f={f} x0={-20} x1={920} y={1420} seed={155} count={44} hMax={50} tone={PAL.leaf} />
        <PaperChip x={240} y={1240} w={420} value="3 LANGKAH" label="SARING · TEKAN · KERING" seed={48} accent={PAL.accentYellow} />
      </g>
    </>
  );
};

const Shot7: React.FC<{ f: number }> = ({ f }) => (shotPhase(f) === 0 ? <Shot7A f={f} /> : <Shot7B f={f} />);

// ---------------- S8: Samarkand 751 — the caravan (L9) ----------------
const Shot8: React.FC<{ f: number }> = ({ f }) => {
  const cam = camAt(f);
  const lf = f - 1469;
  const march = lf * 0.55;
  return (
    <>
      <g transform={layerT(cam, 0.25)}>
        <rect x={-30} y={60} width={960} height={1420} fill="url(#pcWarmSky)" />
        <PaperSun cx={720} cy={240} r={58} />
        <path d={blobPath(200, 280, 90, 161)} fill={PAL.creamWarm} opacity={0.9} />
      </g>
      <g transform={layerT(cam, 0.55)}>
        <path d={hillPath(-30, 930, 860, 1480, 162, 26)} fill={PAL.kraft} filter="url(#pcPaperSoft)" />
        {/* Samarkand: small domes left */}
        <PaperShape d={roughRectPath(150, 800, 130, 90, 163, 2)} fill={PAL.kraftDark} shadow={7} />
        <path d={roughCirclePath(215, 800, 62, 164, 0.02)} fill={PAL.accentYellow} filter="url(#pcPaperSoft)" />
        <rect x={300} y={730} width={26} height={160} rx={10} fill={PAL.kraftDark} />
        <path d={roughCirclePath(313, 724, 26, 165, 0.02)} fill={PAL.accentYellow} />
        {/* Bagdad: big domes right */}
        <PaperShape d={roughRectPath(600, 760, 180, 130, 166, 2)} fill={PAL.kraftDark} shadow={8} />
        <path d={roughCirclePath(690, 760, 84, 167, 0.02)} fill={PAL.accentYellow} filter="url(#pcPaperSoft)" />
        <rect x={770} y={680} width={26} height={210} rx={10} fill={PAL.kraftDark} />
        <path d={roughCirclePath(783, 674, 26, 168, 0.02)} fill={PAL.accentYellow} />
      </g>
      <g transform={layerT(cam, 0.8)}>
        <path d={hillPath(-30, 930, 1000, 1480, 169, 12)} fill={PAL.kraftDark} filter="url(#pcPaperSoft)" />
        {/* dotted caravan route */}
        {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
          <circle key={i} cx={330 + i * 52} cy={1010 - Math.sin(i * 0.55) * 26} r={9} fill={PAL.brownDark} opacity={0.7} />
        ))}
        <Camel x={260 + march * 0.9} y={1030} s={1.35} f={f} seed={5} />
        <Camel x={370 + march * 0.9} y={1050} s={1.25} f={f} seed={9} />
        <Camel x={470 + march * 0.9} y={1032} s={1.3} f={f} seed={13} />
      </g>
      <g transform={layerT(cam, 1.0)}>
        <GlowSource cx={690} cy={700} r={30} f={f} kind="lantern" seed={28} hang={0} />
        <WarmWash cx={690} cy={760} rx={220} ry={150} opacity={0.8} />
      </g>
      <g transform={layerT(cam, 1.35)}>
        <PaperChip x={120} y={1160} w={340} value="751" label="SAMARKAND · TALAS" seed={49} accent={PAL.accentYellow} />
        <PaperChip x={120} y={1160 + CHIP_STACK_GAP} w={340} value="BAGDAD" label="BAYT AL-HIKMAH" seed={50} accent={PAL.accentRed} />
      </g>
    </>
  );
};

// ---------------- S9: Bagdad — Bayt al-Hikmah copies books (L10) ----------------
const Shot9: React.FC<{ f: number }> = ({ f }) => {
  const cam = camAt(f);
  const lf = f - 1692;
  const copyBob = Math.sin(lf * 0.06) * 2;
  const bookTones = [PAL.accentRed, PAL.accentYellow, PAL.leaf, PAL.slate, PAL.kraftDark];
  const shelfRow = (y: number, seed: number) => (
    <g>
      <PaperShape d={roughRectPath(150, y, 600, 24, seed, 2)} fill={PAL.brownDark} shadow={6} />
      {Array.from({ length: 10 }, (_, i) => (
        <PaperShape key={i} d={roughRectPath(168 + i * 58, y - 84 - (i % 3) * 12, 44, 84 + (i % 3) * 12, seed + i, 1.4)}
          fill={bookTones[(seed + i) % bookTones.length]} shadow={3} />
      ))}
    </g>
  );
  return (
    <>
      <g transform={layerT(cam, 0.25)}>
        <KraftTexture x={-30} y={60} w={960} h={1420} seed={17} />
        <WarmWindow x={620} y={180} w={200} h={230} seed={171} />
      </g>
      <g transform={layerT(cam, 0.55)}>
        {shelfRow(560, 172)}
        {shelfRow(760, 182)}
        <PaperShape d={roughRectPath(180, 1000, 540, 90, 192, 2.5)} fill="url(#pcWood)" shadow={8} />
      </g>
      <g transform={layerT(cam, 0.8)}>
        {/* book stacks on the copying table */}
        {[0, 1, 2, 3].map((i) => (
          <PaperShape key={i} d={tornRectPath(240, 940 - i * 26, 190, 30, 193 + i, 4)} fill={i % 2 ? PAL.paperWhite : PAL.cream} shadow={5} />
        ))}
        <PaperScroll x={580} y={920} w={220} h={100} seed={29} lines={4} />
        <g transform={`translate(0 ${copyBob.toFixed(1)})`}>
          <ContactShadow cx={330} cy={1160} rx={95} />
          <PaperFigure x={330} y={1150} scale={0.98} f={f} seed={21} pose="read" expression="smile" prop="scroll" tunic={PAL.cream} />
        </g>
        <ContactShadow cx={640} cy={1160} rx={95} />
        <PaperFigure x={640} y={1150} scale={0.98} f={f} seed={22} pose="read" expression="think" prop="scroll" tunic={PAL.leaf} />
      </g>
      <g transform={layerT(cam, 1.0)}>
        <GlowSource cx={450} cy={320} r={40} f={f} kind="lantern" seed={30} hang={100} />
        <WarmWash cx={450} cy={900} rx={330} ry={220} opacity={0.9} />
      </g>
      <g transform={layerT(cam, 1.35)}>
        <PaperChip x={240} y={1240} w={420} value="RIBUAN BUKU" label="MURAH · RINGAN · MELIMPAH" seed={51} accent={PAL.accentYellow} />
      </g>
    </>
  );
};

// ---------------- S10: Europe + Gutenberg press explodes (L11) ----------------
const Shot10: React.FC<{ f: number }> = ({ f }) => {
  const cam = camAt(f);
  const lf = f - 1898;
  const pull = easeInOut((lf - 24) / 44);
  const burst = smooth((lf - 46) / 60);
  const flySheets = [0, 1, 2, 3, 4, 5].map((i) => ({
    x: 450 + [-260, -170, -60, 60, 170, 260][i],
    y: 700 + [-120, -190, -230, -220, -170, -110][i],
    r: [-38, -22, -8, 10, 24, 40][i],
  }));
  return (
    <>
      <g transform={layerT(cam, 0.25)}>
        <KraftTexture x={-30} y={60} w={960} h={1420} fill="#b98d5e" seed={18} />
        <g>
          <rect x={620} y={180} width={200} height={230} fill={PAL.slateDark} filter="url(#pcPaperSoft)" />
          <RingMoon cx={720} cy={270} r={48} f={f} seed={62} />
          <path d={roughRectPath(620, 180, 200, 230, 201, 2)} fill="none" stroke={PAL.brownDark} strokeWidth={12} />
        </g>
      </g>
      <g transform={layerT(cam, 0.55)}>
        {/* type-case rack: little letter boxes */}
        {[0, 1, 2].map((r) => [0, 1, 2, 3].map((c) => (
          <PaperShape key={`${r}-${c}`} d={roughRectPath(150 + c * 52, 480 + r * 52, 44, 44, 202 + r * 4 + c, 1.4)}
            fill={r % 2 ? PAL.kraftLight : PAL.cream} shadow={3} />
        )))}
        <PaperShape d={roughRectPath(150, 1000, 600, 90, 212, 2.5)} fill={PAL.kraftDark} shadow={8} />
      </g>
      <g transform={layerT(cam, 0.8)}>
        {/* the wooden press: posts + beam + screw + lever */}
        <PaperShape d={roughRectPath(360, 520, 44, 480, 213, 2)} fill="url(#pcWood)" shadow={8} />
        <PaperShape d={roughRectPath(500, 520, 44, 480, 214, 2)} fill="url(#pcWood)" shadow={8} />
        <PaperShape d={roughRectPath(330, 480, 244, 52, 215, 2)} fill="url(#pcWood)" shadow={8} />
        <rect x={438} y={560} width={28} height={300} rx={10} fill={PAL.brownDark} />
        <g transform={`rotate(${(-18 + pull * 34).toFixed(1)} 452 620)`}>
          <rect x={452} y={600} width={180} height={16} rx={8} fill={PAL.brownDark} />
          <circle cx={632} cy={608} r={12} fill={PAL.ink} />
        </g>
        <PaperShape d={tornRectPath(400, 860, 110, 140, 216, 5)} fill={PAL.paperWhite} shadow={7} />
        {/* printed sheets bursting out, staggered by the pull */}
        {flySheets.map((s, i) => (
          <g key={i} transform={`translate(${(s.x + burst * (s.x - 450) * 0.35).toFixed(1)} ${(s.y + burst * (s.y - 700) * 0.4).toFixed(1)}) rotate(${(s.r * (0.3 + burst)).toFixed(1)})`}
            opacity={0.35 + burst * 0.65}>
            <PaperShape d={tornRectPath(-52, -66, 104, 132, 217 + i, 5)} fill={PAL.paperWhite} shadow={6} />
            <rect x={-34} y={-40} width={68} height={4} rx={2} fill={PAL.kraftDeep} opacity={0.55} />
            <rect x={-34} y={-24} width={68} height={4} rx={2} fill={PAL.kraftDeep} opacity={0.55} />
          </g>
        ))}
      </g>
      <g transform={layerT(cam, 1.0)}>
        <ContactShadow cx={250} cy={1160} rx={95} />
        <PaperFigure x={250} y={1150} scale={1.0} f={f} seed={23} pose="stand" expression="surprised" tunic={PAL.cream} />
        <GlowSource cx={700} cy={940} r={26} f={f} kind="candle" seed={31} />
        <WarmWash cx={452} cy={700} rx={300} ry={220} opacity={0.85} />
      </g>
      <g transform={layerT(cam, 1.35)}>
        <PaperChip x={120} y={1160} w={340} value="1450-AN" label="GUTENBERG · CETAK" seed={52} accent={PAL.accentYellow} />
        <PaperChip x={120} y={1160 + CHIP_STACK_GAP} w={340} value="MELEDAK" label="BUKU KE SELURUH EROPA" seed={53} accent={PAL.accentRed} />
      </g>
    </>
  );
};

// ---------------- S11: the world today, minus paper (L12+L13) ----------------
const Shot11A: React.FC<{ f: number }> = ({ f }) => {
  const cam = camAt(f);
  return (
    <>
      <g transform={layerT(cam, 0.25)}>
        <KraftTexture x={-30} y={60} w={960} h={1420} seed={19} />
        <WarmWindow x={600} y={200} w={210} h={250} seed={221} />
      </g>
      <g transform={layerT(cam, 0.55)}>
        {/* EMPTY bookshelf: frame + shelves, no books */}
        <PaperShape d={roughRectPath(120, 480, 300, 420, 222, 2.5)} fill={PAL.kraftDark} shadow={8} />
        {[580, 700, 820].map((sy, i) => (
          <PaperShape key={i} d={roughRectPath(140, sy, 260, 20, 223 + i, 1.6)} fill={PAL.brownDark} shadow={4} />
        ))}
        <TornPhoto x={470} y={480} w={170} h={140} rotate={-3} seed={18} photo={PAL.wall} clipId="kertas-photo-empty2" />
        {/* sofa + table with empty wallet + empty tissue box */}
        <PaperShape d={roughRectPath(470, 940, 320, 130, 226, 3)} fill={PAL.accentRed} shadow={9} opacity={0.9} />
        <PaperShape d={roughRectPath(470, 860, 320, 90, 227, 3)} fill={PAL.accentRed} shadow={7} opacity={0.9} />
        <PaperShape d={roughRectPath(150, 1060, 260, 50, 228, 2)} fill="url(#pcWood)" shadow={7} />
        <PaperShape d={roughRectPath(200, 1000, 90, 60, 229, 2)} fill={PAL.brownDark} shadow={5} />
        <ellipse cx={245} cy={1000} rx={34} ry={10} fill={PAL.ink} opacity={0.8} />
        <PaperShape d={tornRectPath(560, 1000, 120, 70, 230, 4)} fill={PAL.paperWhite} shadow={5} />
        <ellipse cx={620} cy={1000} rx={26} ry={9} fill={PAL.ink} opacity={0.7} />
      </g>
      <g transform={layerT(cam, 0.8)}>
        <ContactShadow cx={280} cy={1130} rx={95} />
        <PaperFigure x={280} y={1120} scale={0.95} f={f} seed={24} pose="stand" expression="think" tunic={PAL.cream} />
      </g>
      <g transform={layerT(cam, 1.0)}>
        <GlowSource cx={700} cy={330} r={38} f={f} kind="lantern" seed={32} hang={80} />
        <WarmWash cx={450} cy={800} rx={320} ry={220} opacity={0.7} />
      </g>
      <g transform={layerT(cam, 1.35)}>
        <PaperTiles x={60} y={1300} w={780} h={140} seed={231} opacity={0.85} />
        <PaperChip x={440} y={1080} w={340} h={68} value="BUKU HILANG" label="RAK KOSONG" seed={54} accent={PAL.accentRed} />
        <PaperChip x={440} y={1080 + CHIP_STACK_GAP} w={340} h={68} value="UANG KERTAS" label="DOMPET KOSONG" seed={55} accent={PAL.accentRed} />
        <PaperChip x={440} y={1080 + CHIP_STACK_GAP * 2} w={340} h={68} value="TISU & KEMASAN" label="KOTAK KOSONG" seed={56} accent={PAL.accentRed} />
      </g>
    </>
  );
};

const Shot11B: React.FC<{ f: number }> = ({ f }) => {
  const cam = camAt(f);
  return (
    <>
      <g transform={layerT(cam, 0.25)}>
        <KraftTexture x={-30} y={60} w={960} h={1420} seed={20} />
        <WarmWindow x={596} y={430} w={210} h={260} seed={232} />
      </g>
      <g transform={layerT(cam, 0.55)}>
        <PaperShape d={roughRectPath(60, 1000, 780, 130, 233, 2.5)} fill="url(#pcWood)" shadow={8} />
        {[0, 1, 2].map((i) => (
          <PaperShape key={i} d={tornRectPath(640, 880 - i * 30, 150, 32, 234 + i, 4)} fill={i % 2 ? PAL.paperWhite : PAL.cream} shadow={5} />
        ))}
      </g>
      <g transform={layerT(cam, 0.8)}>
        {/* the same sheet from S1 — now FULL of sketches of the journey */}
        <PaperShape d={tornRectPath(250, 700, 400, 290, 235, 7)} fill={PAL.paperWhite} shadow={16} />
        {[0, 1, 2, 3].map((i) => (
          <rect key={i} x={290} y={740 + i * 26} width={200 - i * 30} height={5} rx={2.5} fill={PAL.kraftDeep} opacity={0.6} />
        ))}
        <path d={roughCirclePath(590, 780, 26, 236, 0.02)} fill={PAL.accentYellow} />
        <path d="M330,900 Q360,860 390,900 Q360,930 330,900 Z" fill={PAL.kraftDark} />
        <rect x={560} y={880} width={70} height={50} rx={4} fill={PAL.slateLight} opacity={0.8} />
        <PaperShape d={tornRectPath(300, 880, 120, 70, 237, 4)} fill={PAL.cream} shadow={4} />
        <WarmWash cx={450} cy={845} rx={260} ry={170} opacity={0.9} />
        <OrigamiCrane x={700} y={990} scale={1.05} f={f} seed={8} />
      </g>
      <g transform={layerT(cam, 1.0)}>
        <GlowSource cx={168} cy={940} r={26} f={f} kind="candle" seed={33} />
      </g>
      <g transform={layerT(cam, 1.35)}>
        <PaperShape d={roughRectPath(40, 1260, 820, 220, 238, 3)} fill={PAL.brownDark} shadow={10} />
      </g>
      {/* Title fixed in frame (same zoom-clip trap as S1). */}
      <g>
        <TornTitle text="KERTAS MENULIS SEJARAH" x={120} y={150} size={54} f={0} seed={34} maxWidth={660} />
      </g>
    </>
  );
};

const Shot11: React.FC<{ f: number }> = ({ f }) => (shotPhase(f) === 0 ? <Shot11A f={f} /> : <Shot11B f={f} />);

// ---------------- S12: closing — pick a side (L14) ----------------
const Shot12: React.FC<{ f: number }> = ({ f }) => {
  const cam = camAt(f);
  return (
    <>
      <g transform={layerT(cam, 0.25)}>
        <KraftTexture x={-30} y={60} w={960} h={1420} seed={21} />
        <WarmWindow x={596} y={430} w={210} h={260} seed={241} />
      </g>
      <g transform={layerT(cam, 0.55)}>
        <PaperShape d={roughRectPath(60, 1000, 780, 130, 242, 2.5)} fill="url(#pcWood)" shadow={8} />
        <PaperShape d={roughRectPath(120, 1040, 90, 260, 243, 2)} fill="url(#pcWood)" shadow={5} />
        <PaperShape d={roughRectPath(700, 1040, 90, 260, 244, 2)} fill="url(#pcWood)" shadow={5} />
      </g>
      <g transform={layerT(cam, 0.8)}>
        <PaperShape d={tornRectPath(250, 700, 400, 290, 245, 7)} fill={PAL.paperWhite} shadow={16} />
        <BambooSlips x={330} y={800} w={130} h={90} count={6} seed={36} rotate={-6} />
        <PaperScroll x={560} y={850} w={170} h={90} seed={30} lines={3} />
        <WarmWash cx={450} cy={845} rx={260} ry={170} opacity={0.9} />
        <OrigamiCrane x={640} y={1000} scale={1.0} f={f} seed={8} />
      </g>
      <g transform={layerT(cam, 1.0)}>
        {/* Figure stands LEFT of the sheet, not in front of it:
            cream tunic on white paper made the torso invisible. */}
        <GlowSource cx={775} cy={940} r={26} f={f} kind="candle" seed={34} />
        <ContactShadow cx={185} cy={1130} rx={95} />
        <PaperFigure x={185} y={1120} scale={0.95} f={f} seed={25} pose="point" expression="smile" tunic={PAL.cream} />
      </g>
      <g transform={layerT(cam, 1.35)}>
        <PaperShape d={roughRectPath(40, 1260, 820, 220, 246, 3)} fill={PAL.brownDark} shadow={10} />
      </g>
      {/* Title fixed in frame (same zoom-clip trap as S1). */}
      <g>
        <TornTitle text="PILIH TIMMU!" x={120} y={150} size={72} f={0} seed={35} maxWidth={660} />
      </g>
      <g transform={layerT(cam, 1.35)}>
        <PaperChip x={110} y={1240} w={320} value="TIM BAMBU" label="BERAT TAPI ABADI" seed={57} accent={PAL.kraftDark} />
        <PaperChip x={470} y={1240} w={320} value="TIM KERTAS" label="RINGAN TAPI RAPUH" seed={58} accent={PAL.accentYellow} />
      </g>
    </>
  );
};

const SHOT_COMPONENTS: Record<number, React.FC<{ f: number }>> = {
  1: Shot1, 2: Shot2, 3: Shot3, 4: Shot4, 5: Shot5, 6: Shot6,
  7: Shot7, 8: Shot8, 9: Shot9, 10: Shot10, 11: Shot11, 12: Shot12,
};

export const KertasVideo: React.FC = () => {
  const f = useCurrentFrame();
  const fontReady = useFont();
  if (!fontReady) return null;
  const shot = shotAt(f);
  const Shot = SHOT_COMPONENTS[shot.id];
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: "#e8cf9f" }}>
      <svg width={900} height={1480} viewBox="0 0 900 1480"
        style={{ position: "absolute", left: -90, top: -100 }}>
        <PaperDefs />
        <Shot f={f} />
      </svg>
      {/* warm vignette — light paper edge, never a night vignette */}
      <div style={{
        position: "absolute", inset: 0, pointerEvents: "none",
        background: "radial-gradient(ellipse at 50% 42%, rgba(46,32,21,0) 58%, rgba(46,32,21,0.28) 100%)",
      }} />
    </AbsoluteFill>
  );
};
