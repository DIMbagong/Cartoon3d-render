// Kompas720 — "Bagaimana Jika Kompas Tidak Pernah Ditemukan?"
// What If Sejarah, RHYTHMop Shorts 9:16. Paper Motion Graphic
// Diorama (STYLE-DNA.md): deep-sea blue + gold needle + brick-red
// sail on warm kraft/cream, 4-5 paper layers with inter-layer
// shadows, one in-scene light source per shot, TornTitle cover on
// frame 1, PaperChip facts (+96 stack gap). Pure 2D SVG — no
// <Audio> mounted; the locked production-kompas audio + karaoke
// .ass are muxed/burned at assembly. Authored on a 900x1480 stage
// (frame 720x1280 + bleed), per-layer parallax, one virtual camera
// (very slow push-in per phase), hard cuts on narration line starts
// + mid-line interrupts every 4-6 s (13 interrupts, 25 sub-scenes).
import React, { useEffect, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import {
  CHIP_STACK_GAP, CompassRose, GlowSource, GrassStrip, IronFish, KOMPAS_PALETTE,
  KraftTexture, PAPER_PALETTE, PaperCaiLun, PaperChip, PaperDefs, PaperFigure,
  PaperScroll, PaperShape, PaperShip, PaperStars, PaperTiles, PaperTree,
  PaperWaves, PetaKertas, RingMoon, SilkNeedle, SinanSpoon, SteamCurl,
  TornStrip, TornTitle, WarmWash, blobPath, hillPath, pcRng, roughCirclePath,
  roughRectPath, tornRectPath,
} from "../../library/papercut";
import { TOTAL, camAt, easeInOut, easeOutCubic, layerT, phaseStart, shotAt, shotPhase, smooth } from "./story";

export const KOMPAS_TOTAL = TOTAL;
const PAL = PAPER_PALETTE;
const KP = KOMPAS_PALETTE;

const useFont = () => {
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender("kompas font"));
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

// Paper sun: warm halo + disc + gold ring (the ring keeps the
// pale disc readable against a pale warm sky).
const PaperSun: React.FC<{ cx: number; cy: number; r?: number }> = ({ cx, cy, r = 58 }) => (
  <g>
    <circle cx={cx} cy={cy} r={r * 2.6} fill="url(#pcGlowAmber)" opacity={0.7} />
    <path d={roughCirclePath(cx, cy, r, 41, 0.02)} fill="url(#pcMoonGrad)" filter="url(#pcPaperSoft)" />
    <path d={roughCirclePath(cx, cy, r * 1.02, 42, 0.012)} fill="none" stroke={KOMPAS_PALETTE.gold} strokeWidth={6} opacity={0.9} />
  </g>
);

// Paper birds: small dark chevrons in the sky (fills the empty
// upper half of outdoor shots; seeded, slow drift via f).
const Birds: React.FC<{ f: number; seed?: number; count?: number; x?: number; y?: number; w?: number; h?: number }> = ({
  f, seed = 601, count = 5, x = 120, y = 200, w = 660, h = 260,
}) => {
  const rnd = pcRng(seed);
  const birds = Array.from({ length: count }, () => ({
    bx: x + rnd() * w, by: y + rnd() * h, s: 0.7 + rnd() * 0.7, ph: rnd() * Math.PI * 2,
  }));
  return (
    <g>
      {birds.map((b, i) => (
        <path key={i}
          d={`M${(b.bx - 13 * b.s).toFixed(1)},${(b.by + Math.sin(f * 0.04 + b.ph) * 4).toFixed(1)} Q${b.bx.toFixed(1)},${(b.by - 9 * b.s).toFixed(1)} ${(b.bx + 13 * b.s).toFixed(1)},${(b.by + Math.sin(f * 0.04 + b.ph) * 4).toFixed(1)}`}
          fill="none" stroke={PAL.brownDark} strokeWidth={3.4} strokeLinecap="round" />
      ))}
    </g>
  );
};

// Hanging wall scroll: torn paper + ink mountain strokes + red
// seal (fills empty interior walls; a real object, not a panel).
const WallScroll: React.FC<{ x: number; y: number; w?: number; h?: number; seed?: number }> = ({
  x, y, w = 170, h = 250, seed = 611,
}) => (
  <g>
    <PaperShape d={tornRectPath(x, y, w, h, seed, 6)} fill={PAL.paperWhite} shadow={8} />
    <path d={`M${x + w * 0.15},${y + h * 0.62} L${x + w * 0.38},${y + h * 0.34} L${x + w * 0.55},${y + h * 0.55} L${x + w * 0.72},${y + h * 0.3} L${x + w * 0.88},${y + h * 0.62}`}
      fill="none" stroke={PAL.kraftDeep} strokeWidth={4} strokeLinecap="round" />
    <path d={`M${x + w * 0.2},${y + h * 0.72} L${x + w * 0.8},${y + h * 0.72}`} stroke={PAL.kraftDeep} strokeWidth={3} opacity={0.6} />
    <rect x={x + w * 0.68} y={y + h * 0.78} width={22} height={22} rx={3} fill={KOMPAS_PALETTE.brick} opacity={0.85} />
    <rect x={x - 6} y={y - 8} width={w + 12} height={10} rx={5} fill={PAL.brownDark} />
  </g>
);

// Wall shelf: wood band + 3 jars (fills empty interior walls).
const ShelfJars: React.FC<{ x: number; y: number; seed?: number }> = ({ x, y, seed = 621 }) => (
  <g>
    <PaperShape d={roughRectPath(x, y, 220, 20, seed, 2)} fill="url(#pcWood)" shadow={6} />
    {[0, 1, 2].map((i) => (
      <g key={i}>
        <rect x={x + 18 + i * 68} y={y - 62} width={44} height={62} rx={16}
          fill={[PAL.creamWarm, PAL.kraft, PAL.slateLight][i]} filter="url(#pcPaperSoft)" />
        <rect x={x + 26 + i * 68} y={y - 72} width={28} height={12} rx={5} fill={PAL.brownDark} />
      </g>
    ))}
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

// Slanted paper rain streaks (storm / murky night). Seeded, static
// per frame except a slow vertical drift via f.
const RainStreaks: React.FC<{ f: number; seed?: number; x?: number; y?: number; w?: number; h?: number; count?: number; tone?: string }> = ({
  f, seed = 301, x = 40, y = 120, w = 820, h = 900, count = 26, tone = "#8b9bb0",
}) => {
  const rnd = pcRng(seed);
  const drops = Array.from({ length: count }, () => ({
    dx: rnd() * w, dy: rnd() * h, len: 34 + rnd() * 26, op: 0.35 + rnd() * 0.4,
  }));
  return (
    <g>
      {drops.map((d, i) => {
        const yy = y + ((d.dy + f * 2.2) % h);
        return (
          <line key={i} x1={x + d.dx} y1={yy} x2={x + d.dx - 10} y2={yy + d.len}
            stroke={tone} strokeWidth={4} strokeLinecap="round" opacity={d.op} />
        );
      })}
    </g>
  );
};

// Gold lightning zigzag (storm flash). opacity is frame-driven
// by the caller.
const LightningBolt: React.FC<{ x: number; y: number; s?: number; opacity?: number }> = ({ x, y, s = 1, opacity = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} opacity={opacity}>
    <path d="M0,0 L-38,150 L-6,140 L-58,320 L-8,300 L-34,440 L52,190 L8,205 L66,30 Z"
      fill="#ffdf8a" filter="url(#pcPaperSoft)" stroke={PAL.accentYellow} strokeWidth={3} />
  </g>
);

// Dark storm clouds (seeded blobs, slate tones).
const StormClouds: React.FC<{ x?: number; y?: number; seed?: number }> = ({ x = 0, y = 120, seed = 311 }) => (
  <g>
    <path d={blobPath(x + 220, y + 60, 170, seed, 0.2)} fill={PAL.slateDark} opacity={0.95} filter="url(#pcPaperSoft)" />
    <path d={blobPath(x + 620, y + 40, 190, seed + 1, 0.2)} fill={PAL.slate} opacity={0.9} filter="url(#pcPaperSoft)" />
    <path d={blobPath(x + 430, y + 130, 150, seed + 2, 0.2)} fill="#2c3a4e" opacity={0.9} filter="url(#pcPaperSoft)" />
  </g>
);

// ---------------- S1: hook — the giant compass rose ----------------
const Shot1: React.FC<{ f: number }> = ({ f }) => {
  const cam = camAt(f);
  const lf = f - 0;
  // Needle swings wide then settles north (0 deg) by the end.
  const needle = 46 * Math.sin(lf * 0.16) * Math.exp(-lf / 26);
  const heel = Math.sin(f * 0.05) * 2.5;
  return (
    <>
      <g transform={layerT(cam, 0.25)}>
        <rect x={-30} y={60} width={960} height={1420} fill="url(#pcSeaGrad)" />
        <PaperStars f={f} seed={321} x={40} y={120} w={820} h={420} count={20} />
        <path d={blobPath(180, 330, 90, 322)} fill={PAL.creamWarm} opacity={0.55} />
        <path d={blobPath(720, 380, 70, 323)} fill={PAL.creamWarm} opacity={0.45} />
      </g>
      <g transform={layerT(cam, 0.55)}>
        <CompassRose x={450} y={720} r={230} f={f} seed={201} needleAngle={needle} />
      </g>
      <g transform={layerT(cam, 0.8)}>
        <PaperWaves x={-30} y={1120} w={960} h={110} f={f} seed={331} tone={KP.seaLight} />
        <PaperShip x={450} y={1180} scale={0.85} f={f} seed={221} kind="jong" heel={heel} />
        <PaperWaves x={-30} y={1230} w={960} h={120} f={f + 9} seed={332} tone={KP.sea} />
      </g>
      <g transform={layerT(cam, 1.0)}>
        <GlowSource cx={150} cy={300} r={30} f={f} kind="lantern" seed={22} hang={60} />
        <WarmWash cx={450} cy={720} rx={330} ry={260} opacity={0.8} />
      </g>
      <g transform={layerT(cam, 1.35)}>
        <PaperWaves x={-30} y={1340} w={960} h={140} f={f + 18} seed={333} tone={KP.seaDeep} foam={false} />
      </g>
      {/* Title stays FIXED in frame (no camera zoom/drift): a
          zoom about oy=900 pushes top content out of frame. */}
      <g>
        <TornTitle text="TANPA KOMPAS?" x={120} y={150} size={96} f={lf} seed={31} maxWidth={660} />
      </g>
    </>
  );
};

// ---------------- S2: coast-hugging -> sun/stars/coast (L2+L3) ----------------
const Shot2A: React.FC<{ f: number }> = ({ f }) => {
  const cam = camAt(f);
  const lf = f - 92;
  const sail = lf * 0.5;
  return (
    <>
      <g transform={layerT(cam, 0.25)}>
        <rect x={-30} y={60} width={960} height={1420} fill="url(#pcWarmSky)" />
        <PaperSun cx={700} cy={250} r={56} />
        <path d={blobPath(180, 300, 90, 341)} fill={PAL.creamWarm} opacity={0.9} />
        <path d={blobPath(430, 230, 70, 342)} fill={PAL.creamWarm} opacity={0.8} />
        <Birds f={f} seed={601} x={120} y={380} w={660} h={220} count={5} />
      </g>
      <g transform={layerT(cam, 0.55)}>
        <path d={hillPath(-30, 930, 880, 1480, 343, 22)} fill={PAL.kraft} filter="url(#pcPaperSoft)" />
        {/* coastal house: wall + pitched roof + door (not a ball) */}
        <PaperShape d={roughRectPath(660, 820, 120, 80, 345, 2)} fill={PAL.kraftDark} shadow={7} />
        <path d="M650,820 L720,768 L790,820 Z" fill={KP.brick} filter="url(#pcPaperSoft)" />
        <rect x={706} y={856} width={28} height={44} rx={4} fill={PAL.brownDark} />
      </g>
      <g transform={layerT(cam, 0.8)}>
        {/* coastline strip + three ships hugging it */}
        <path d={hillPath(-30, 930, 980, 1480, 347, 12)} fill={PAL.kraftDark} filter="url(#pcPaperSoft)" />
        <PaperWaves x={-30} y={1000} w={960} h={100} f={f} seed={348} tone={KP.seaLight} />
        <PaperShip x={230 + sail * 0.4} y={1100} scale={0.55} f={f} seed={222} kind="jong" heel={Math.sin(f * 0.06) * 2} />
        <PaperShip x={450 + sail * 0.4} y={1080} scale={0.62} f={f} seed={223} kind="jong" heel={Math.sin(f * 0.06 + 1) * 2} />
        <PaperShip x={670 + sail * 0.4} y={1100} scale={0.55} f={f} seed={224} kind="jong" heel={Math.sin(f * 0.06 + 2) * 2} />
      </g>
      <g transform={layerT(cam, 1.0)}>
        <ContactShadow cx={210} cy={1160} rx={100} />
        <PaperFigure x={210} y={1150} scale={1.0} f={f} seed={12} pose="point" expression="serious" tunic={PAL.cream} />
        <WarmWash cx={450} cy={900} rx={320} ry={220} opacity={0.7} />
      </g>
      <g transform={layerT(cam, 1.35)}>
        <GrassStrip f={f} x0={-20} x1={920} y={1420} seed={349} count={44} hMax={50} tone={PAL.leaf} />
        <PaperChip x={240} y={1240} w={420} value="HANYA TEPI PANTAI" label="KAPAL TAK BERANI KE TENGAH" seed={41} accent={KP.brick} />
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
        <PaperSun cx={450} cy={320} r={110} />
        <path d={blobPath(180, 240, 80, 351)} fill={PAL.cream} opacity={0.9} />
        <path d={blobPath(700, 260, 70, 352)} fill={PAL.cream} opacity={0.8} />
        <PaperStars f={f} seed={353} x={80} y={140} w={740} h={260} count={10} tone="#e8cf9f" />
        <Birds f={f} seed={602} x={120} y={560} w={660} h={180} count={4} />
      </g>
      <g transform={layerT(cam, 0.55)}>
        <path d={hillPath(-30, 930, 1000, 1480, 354, 18)} fill={PAL.kraft} filter="url(#pcPaperSoft)" />
        <PaperShip x={700} y={1060} scale={0.5} f={f} seed={225} kind="jong" heel={Math.sin(f * 0.06) * 2} />
      </g>
      <g transform={layerT(cam, 0.8)}>
        <PetaKertas x={520} y={880} w={260} h={190} seed={232} fill={0.08} showQuestion />
        <ContactShadow cx={380} cy={1160} rx={100} />
        <PaperFigure x={380} y={1150} scale={1.0} f={f} seed={13} pose="stand" expression="think" tunic={PAL.cream} />
      </g>
      <g transform={layerT(cam, 1.0)}>
        <WarmWash cx={450} cy={420} rx={330} ry={240} opacity={0.7} />
      </g>
      <g transform={layerT(cam, 1.35)}>
        <GrassStrip f={f} x0={-20} x1={920} y={1420} seed={355} count={44} hMax={50} tone={PAL.leaf} />
        <PaperChip x={240} y={1240} w={420} value="MATAHARI" label="BINTANG & GARIS PANTAI" seed={42} accent={KP.gold} />
      </g>
    </>
  );
};

const Shot2: React.FC<{ f: number }> = ({ f }) => (shotPhase(f) === 0 ? <Shot2A f={f} /> : <Shot2B f={f} />);

// ---------------- S3: storm gathers -> breaks (L4) ----------------
const Shot3A: React.FC<{ f: number }> = ({ f }) => {
  const cam = camAt(f);
  const lf = f - 504;
  const darken = smooth(lf / 60);
  return (
    <>
      <g transform={layerT(cam, 0.25)}>
        <rect x={-30} y={60} width={960} height={1420} fill="url(#pcWarmSky)" />
        <g opacity={0.7 - darken * 0.4}>
          <PaperSun cx={650} cy={280} r={56} />
        </g>
        <g opacity={darken}>
          <StormClouds seed={311} />
        </g>
        <g opacity={1 - darken}>
          <path d={blobPath(200, 300, 90, 361)} fill={PAL.creamWarm} opacity={0.9} />
        </g>
      </g>
      <g transform={layerT(cam, 0.55)}>
        <path d={hillPath(-30, 930, 900, 1480, 362, 22)} fill={PAL.kraft} filter="url(#pcPaperSoft)" />
        <path d={hillPath(-30, 930, 760, 1480, 363, 14)} fill={PAL.kraftDark} filter="url(#pcPaperSoft)" opacity={0.9} />
        <Birds f={f} seed={603} x={120} y={460} w={660} h={160} count={3} />
      </g>
      <g transform={layerT(cam, 0.8)}>
        <PaperWaves x={-30} y={1000} w={960} h={110} f={f} seed={363} tone={KP.seaLight} />
        <PaperShip x={450} y={1100} scale={0.95} f={f} seed={226} kind="jong" heel={Math.sin(f * 0.06) * 3 + lf * 0.02} />
        <PaperWaves x={-30} y={1200} w={960} h={120} f={f + 7} seed={364} tone={KP.sea} />
      </g>
      <g transform={layerT(cam, 1.0)}>
        {/* dock planks under the sailor's feet */}
        <PaperShape d={roughRectPath(140, 1130, 150, 30, 366, 2)} fill="url(#pcWood)" shadow={6} />
        <ContactShadow cx={210} cy={1160} rx={95} />
        <PaperFigure x={210} y={1150} scale={1.0} f={f} seed={14} pose="stand" expression="surprised" tunic={PAL.cream} />
        <WarmWash cx={450} cy={900} rx={320} ry={220} opacity={0.6} />
      </g>
      <g transform={layerT(cam, 1.35)}>
        <PaperWaves x={-30} y={1340} w={960} h={140} f={f + 14} seed={365} tone={KP.seaDeep} foam={false} />
      </g>
    </>
  );
};

const Shot3B: React.FC<{ f: number }> = ({ f }) => {
  const cam = camAt(f);
  const lf = f - 597;
  // One lightning flash mid-phase, then the bolt stays dim.
  const flash = smooth((lf - 18) / 8) * (1 - smooth((lf - 46) / 26));
  const heel = 14 + Math.sin(f * 0.11) * 5;
  return (
    <>
      <g transform={layerT(cam, 0.25)}>
        <rect x={-30} y={60} width={960} height={1420} fill={PAL.slateDark} />
        <StormClouds seed={312} />
        <LightningBolt x={600} y={200} s={1.1} opacity={0.25 + flash * 0.75} />
        <circle cx={600} cy={380} r={260} fill="url(#pcLanternGlow)" opacity={0.25 + flash * 0.45} />
        <RainStreaks f={f} seed={313} />
      </g>
      <g transform={layerT(cam, 0.55)}>
        <PaperWaves x={-30} y={920} w={960} h={130} f={f} seed={366} tone={KP.seaDeep} amp={16} />
      </g>
      <g transform={layerT(cam, 0.8)}>
        {/* torn sail: sail half-reefed + a ripped strip flapping */}
        <PaperShip x={450} y={1120} scale={1.0} f={f} seed={227} kind="jong" heel={heel} sail={0.55} />
        <g transform={`rotate(${(Math.sin(f * 0.14) * 14).toFixed(1)} 520 900)`}>
          <PaperShape d={tornRectPath(500, 860, 90, 60, 367, 6)} fill={KP.brick} shadow={5} />
        </g>
        <PaperWaves x={-30} y={1200} w={960} h={130} f={f + 7} seed={368} tone="#16324e" amp={14} />
      </g>
      <g transform={layerT(cam, 1.0)}>
        <GlowSource cx={600} cy={1000} r={20} f={f} kind="lantern" seed={24} hang={0} />
        <PaperShape d={roughRectPath(140, 1130, 150, 30, 366, 2)} fill="url(#pcWood)" shadow={6} />
        <ContactShadow cx={210} cy={1160} rx={95} />
        <PaperFigure x={210} y={1150} scale={1.0} f={f} seed={15} pose="walk" expression="surprised" tunic={PAL.cream} />
        <WarmWash cx={450} cy={900} rx={300} ry={200} opacity={0.4} />
      </g>
      <g transform={layerT(cam, 1.35)}>
        <PaperWaves x={-30} y={1340} w={960} h={140} f={f + 14} seed={369} tone="#0e2438" foam={false} />
        <PaperChip x={240} y={1240} w={420} value="BADAI" label="GARIS PANTAI HILANG" seed={43} accent={KP.goldLight} />
      </g>
    </>
  );
};

const Shot3: React.FC<{ f: number }> = ({ f }) => (shotPhase(f) === 0 ? <Shot3A f={f} /> : <Shot3B f={f} />);

// ---------------- S4: lodestone (L5) ----------------
const Shot4A: React.FC<{ f: number }> = ({ f }) => {
  const cam = camAt(f);
  const lf = f - 690;
  // Iron bits creep onto the lodestone one by one.
  const bitOp = (i: number) => smooth((lf - 14 - i * 12) / 22);
  const bits: [number, number, number][] = [[360, 880, -18], [540, 860, 24], [390, 940, 8], [520, 940, -30], [450, 850, 12]];
  return (
    <>
      <g transform={layerT(cam, 0.25)}>
        <KraftTexture x={-30} y={60} w={960} h={1420} seed={13} />
        <WarmWindow x={600} y={200} w={190} h={240} seed={371} />
      </g>
      <g transform={layerT(cam, 0.55)}>
        <PaperShape d={roughRectPath(150, 1000, 600, 90, 372, 2.5)} fill="url(#pcWood)" shadow={8} />
        <WallScroll x={640} y={480} w={150} h={240} seed={612} />
        <ShelfJars x={150} y={560} seed={622} />
      </g>
      <g transform={layerT(cam, 0.8)}>
        {/* lodestone rock + iron bits stuck to it */}
        <PaperShape d={blobPath(450, 900, 62, 373, 0.2)} fill="#4a4a52" shadow={10} />
        <PaperShape d={blobPath(430, 880, 30, 374, 0.2)} fill="#5c5c66" shadow={4} />
        {bits.map(([bx, by, rot], i) => (
          <g key={i} opacity={bitOp(i)} transform={`rotate(${rot} ${bx} ${by})`}>
            <rect x={bx - 16} y={by - 4} width={32} height={8} rx={4} fill="#2e2e36" />
          </g>
        ))}
        <PaperScroll x={620} y={900} w={200} h={90} seed={28} lines={3} />
      </g>
      <g transform={layerT(cam, 1.0)}>
        <ContactShadow cx={300} cy={1160} rx={95} />
        <PaperFigure x={300} y={1150} scale={0.98} f={f} seed={16} pose="read" expression="think" prop="scroll" tunic={PAL.cream} />
        <GlowSource cx={700} cy={330} r={38} f={f} kind="lantern" seed={25} hang={80} />
        <WarmWash cx={450} cy={880} rx={300} ry={180} opacity={0.9} />
      </g>
      <g transform={layerT(cam, 1.35)}>
        <PaperChip x={120} y={1160} w={300} value="2000+ THN" label="LALU · DINASTI HAN" seed={44} accent={KP.gold} />
        <PaperChip x={120} y={1160 + CHIP_STACK_GAP} w={300} value="LODESTONE" label="BATU SELALU MENUNJUK" seed={45} accent={KP.brick} />
      </g>
    </>
  );
};

const Shot4B: React.FC<{ f: number }> = ({ f }) => {
  const cam = camAt(f);
  const lf = f - 796;
  // Needle swings wide, then settles north (0 deg).
  const needle = 52 * Math.sin(lf * 0.13) * Math.exp(-lf / 30);
  return (
    <>
      <g transform={layerT(cam, 0.25)}>
        <KraftTexture x={-30} y={60} w={960} h={1420} seed={13} />
        <WarmWindow x={600} y={200} w={190} h={240} seed={371} />
      </g>
      <g transform={layerT(cam, 0.55)}>
        <PaperShape d={roughRectPath(150, 1000, 600, 90, 372, 2.5)} fill="url(#pcWood)" shadow={8} />
        <WallScroll x={640} y={480} w={150} h={240} seed={612} />
        <ShelfJars x={150} y={560} seed={622} />
      </g>
      <g transform={layerT(cam, 0.8)}>
        <CompassRose x={620} y={880} r={110} f={f} seed={202} needleAngle={needle} showLetters={false} />
        <ContactShadow cx={300} cy={1160} rx={95} />
        <PaperFigure x={300} y={1150} scale={0.98} f={f} seed={17} pose="point" expression="surprised" tunic={PAL.cream} />
      </g>
      <g transform={layerT(cam, 1.0)}>
        <GlowSource cx={700} cy={330} r={38} f={f} kind="lantern" seed={25} hang={80} />
        <WarmWash cx={620} cy={880} rx={280} ry={180} opacity={0.9} />
      </g>
      <g transform={layerT(cam, 1.35)}>
        <PaperChip x={120} y={1160} w={300} value="2000+ THN" label="LALU · DINASTI HAN" seed={44} accent={KP.gold} />
        <PaperChip x={120} y={1160 + CHIP_STACK_GAP} w={300} value="LODESTONE" label="BATU SELALU MENUNJUK" seed={45} accent={KP.brick} />
      </g>
    </>
  );
};

const Shot4: React.FC<{ f: number }> = ({ f }) => (shotPhase(f) === 0 ? <Shot4A f={f} /> : <Shot4B f={f} />);

// ---------------- S5: sinan spoon (L6) ----------------
const Shot5A: React.FC<{ f: number }> = ({ f }) => {
  const cam = camAt(f);
  const lf = f - 902;
  // Spoon spins, then eases to a stop pointing south (0 deg =
  // handle down = south on the plate).
  const spin = (1 - easeOutCubic(lf / 72)) * 300;
  const bow = easeInOut((lf - 60) / 30) * 3;
  return (
    <>
      <g transform={layerT(cam, 0.25)}>
        <KraftTexture x={-30} y={60} w={960} h={1420} fill="#a97f52" seed={14} />
        <RingMoon cx={620} cy={230} r={54} f={f} seed={61} />
      </g>
      <g transform={layerT(cam, 0.55)}>
        <PaperShape d={roughRectPath(120, 180, 56, 900, 381, 2)} fill="#7a3b2e" shadow={8} />
        <PaperShape d={roughRectPath(724, 180, 56, 900, 382, 2)} fill="#7a3b2e" shadow={8} />
        <TornStrip x={200} y={470} w={500} h={54} seed={389} fill={KP.brick} />
        {[300, 450, 600].map((lx, i) => (
          <circle key={i} cx={lx} cy={330} r={16} fill="url(#pcLanternGlow)" opacity={0.7} />
        ))}
        <PaperShape d={roughRectPath(300, 1020, 300, 60, 383, 2)} fill="url(#pcWood)" shadow={8} />
      </g>
      <g transform={layerT(cam, 0.8)}>
        <SinanSpoon x={450} y={940} scale={1.15} rotate={spin} seed={241} />
        <ContactShadow cx={300} cy={1130} rx={100} />
        <g transform={`rotate(${bow.toFixed(2)} 300 1120)`}>
          <PaperCaiLun x={300} y={1120} scale={1.0} f={f} seed={105} />
        </g>
      </g>
      <g transform={layerT(cam, 1.0)}>
        <GlowSource cx={170} cy={320} r={34} f={f} kind="lantern" seed={26} hang={70} />
        <GlowSource cx={760} cy={320} r={34} f={f} kind="lantern" seed={27} hang={70} />
        <WarmWash cx={450} cy={940} rx={320} ry={200} opacity={0.9} />
      </g>
      <g transform={layerT(cam, 1.35)}>
        <PaperTiles x={60} y={1300} w={780} h={140} seed={384} opacity={0.85} />
        <PaperChip x={120} y={1160} w={300} value="SINAN" label="SENDOK PENUNJUK" seed={46} accent={KP.gold} />
        <PaperChip x={120} y={1160 + CHIP_STACK_GAP} w={300} value="SELATAN" label="MERAMAL & MENATA" seed={47} accent={KP.brick} />
      </g>
    </>
  );
};

const Shot5B: React.FC<{ f: number }> = ({ f }) => {
  const cam = camAt(f);
  return (
    <>
      <g transform={layerT(cam, 0.25)}>
        <KraftTexture x={-30} y={60} w={960} h={1420} fill="#a97f52" seed={14} />
        <RingMoon cx={620} cy={230} r={54} f={f} seed={61} />
      </g>
      <g transform={layerT(cam, 0.55)}>
        <PaperShape d={roughRectPath(120, 180, 56, 900, 381, 2)} fill="#7a3b2e" shadow={8} />
        <PaperShape d={roughRectPath(724, 180, 56, 900, 382, 2)} fill="#7a3b2e" shadow={8} />
        <TornStrip x={200} y={470} w={500} h={54} seed={389} fill={KP.brick} />
        {/* feng-shui denah: lembar + rumah-rumah kecil + kompas mini */}
        <PaperShape d={tornRectPath(230, 780, 440, 240, 385, 7)} fill={PAL.paperWhite} shadow={12} />
        <path d={roughRectPath(280, 830, 90, 70, 386, 2)} fill={PAL.kraftDark} filter="url(#pcPaperSoft)" />
        <path d="M270,830 L325,790 L380,830 Z" fill={KP.brick} filter="url(#pcPaperSoft)" />
        <path d={roughRectPath(430, 880, 110, 80, 387, 2)} fill={PAL.kraft} filter="url(#pcPaperSoft)" />
        <path d="M420,880 L485,830 L550,880 Z" fill={PAL.slate} filter="url(#pcPaperSoft)" />
        <path d={roughRectPath(300, 930, 70, 50, 388, 2)} fill={PAL.creamWarm} filter="url(#pcPaperSoft)" />
      </g>
      <g transform={layerT(cam, 0.8)}>
        <CompassRose x={625} y={835} r={64} f={f} seed={203} needleAngle={0} showLetters={false} />
        <ContactShadow cx={250} cy={1130} rx={100} />
        <PaperCaiLun x={250} y={1120} scale={1.0} f={f} seed={106} />
      </g>
      <g transform={layerT(cam, 1.0)}>
        <GlowSource cx={170} cy={320} r={34} f={f} kind="lantern" seed={26} hang={70} />
        <WarmWash cx={450} cy={900} rx={320} ry={200} opacity={0.9} />
      </g>
      <g transform={layerT(cam, 1.35)}>
        <PaperTiles x={60} y={1300} w={780} h={140} seed={384} opacity={0.85} />
        <PaperChip x={120} y={1160} w={300} value="SINAN" label="SENDOK PENUNJUK" seed={46} accent={KP.gold} />
        <PaperChip x={120} y={1160 + CHIP_STACK_GAP} w={300} value="SELATAN" label="MERAMAL & MENATA" seed={47} accent={KP.brick} />
      </g>
    </>
  );
};

const Shot5: React.FC<{ f: number }> = ({ f }) => (shotPhase(f) === 0 ? <Shot5A f={f} /> : <Shot5B f={f} />);

// ---------------- S6: iron fish 1044 (L7) ----------------
const Shot6A: React.FC<{ f: number }> = ({ f }) => {
  const cam = camAt(f);
  const lf = f - 1118;
  const spark = (i: number) => {
    const u = ((lf * 0.02 + i * 0.33) % 1 + 1) % 1;
    return { y: 900 - u * 130, op: (1 - u) * 0.9, x: 450 + Math.sin(i * 7 + lf * 0.1) * (10 + u * 26) };
  };
  return (
    <>
      <g transform={layerT(cam, 0.25)}>
        <KraftTexture x={-30} y={60} w={960} h={1420} fill="#b98d5e" seed={15} />
        <g>
          <rect x={600} y={180} width={190} height={230} fill={PAL.slateDark} filter="url(#pcPaperSoft)" />
          <RingMoon cx={695} cy={270} r={48} f={f} seed={62} />
          <path d={roughRectPath(600, 180, 190, 230, 391, 2)} fill="none" stroke={PAL.brownDark} strokeWidth={12} />
        </g>
      </g>
      <g transform={layerT(cam, 0.55)}>
        <ShelfJars x={150} y={600} seed={623} />
        <PaperShape d={roughRectPath(150, 1000, 600, 90, 395, 2.5)} fill={PAL.kraftDark} shadow={8} />
      </g>
      <g transform={layerT(cam, 0.8)}>
        {/* tungku batu + bara; ikan besi di landasan kiri (terlihat) */}
        <PaperShape d={roughRectPath(330, 880, 240, 130, 396, 3)} fill={PAL.brownDark} shadow={10} />
        <PaperShape d={roughRectPath(600, 950, 100, 60, 397, 2)} fill={PAL.slate} shadow={7} />
        <g transform={`translate(650 940) rotate(${(Math.sin(f * 0.08) * 3).toFixed(1)})`}>
          <path d="M-52,0 Q-20,-22 22,-8 L48,0 L22,8 Q-20,22 -52,0 Z" fill="#3c3c46" filter="url(#pcPaperSoft)" stroke="#23232c" strokeWidth={2} />
          <path d="M-52,0 L-70,-16 L-66,0 L-70,16 Z" fill="#3c3c46" filter="url(#pcPaperSoft)" />
          <circle cx={28} cy={-4} r={4} fill={KP.gold} />
        </g>
        {[0, 1, 2, 3, 4].map((i) => {
          const s = spark(i);
          return <circle key={i} cx={s.x} cy={s.y} r={4} fill={PAL.accentYellow} opacity={s.op} />;
        })}
      </g>
      <g transform={layerT(cam, 1.0)}>
        <ContactShadow cx={300} cy={1160} rx={95} />
        <PaperFigure x={300} y={1150} scale={1.0} f={f} seed={18} pose="stand" expression="serious" tunic={PAL.leaf} />
        <GlowSource cx={450} cy={960} r={44} f={f} kind="fire" seed={28} />
        <WarmWash cx={450} cy={900} rx={300} ry={190} opacity={0.9} />
      </g>
      <g transform={layerT(cam, 1.35)}>
        <PaperChip x={120} y={1160} w={300} value="1044" label="BUKU MILITER SONG" seed={48} accent={KP.gold} />
        <PaperChip x={120} y={1160 + CHIP_STACK_GAP} w={300} value="IKAN BESI" label="DIPANASKAN DULU" seed={49} accent={KP.brick} />
      </g>
    </>
  );
};

const Shot6B: React.FC<{ f: number }> = ({ f }) => {
  const cam = camAt(f);
  const lf = f - 1238;
  // Fish spins, then settles facing south (rotate 90 = head down).
  const rot = 90 + 140 * Math.sin(lf * 0.09) * Math.exp(-lf / 34);
  return (
    <>
      <g transform={layerT(cam, 0.25)}>
        <KraftTexture x={-30} y={60} w={960} h={1420} fill="#b98d5e" seed={15} />
        <g>
          <rect x={600} y={180} width={190} height={230} fill={PAL.slateDark} filter="url(#pcPaperSoft)" />
          <RingMoon cx={695} cy={270} r={48} f={f} seed={62} />
          <path d={roughRectPath(600, 180, 190, 230, 391, 2)} fill="none" stroke={PAL.brownDark} strokeWidth={12} />
        </g>
        <RainStreaks f={f} seed={397} x={600} y={180} w={190} h={230} count={10} />
      </g>
      <g transform={layerT(cam, 0.55)}>
        <ShelfJars x={150} y={560} seed={624} />
        <PaperShape d={roughRectPath(150, 1000, 600, 90, 395, 2.5)} fill={PAL.kraftDark} shadow={8} />
        <PaperScroll x={640} y={880} w={190} h={90} seed={29} lines={3} />
      </g>
      <g transform={layerT(cam, 0.8)}>
        <IronFish x={450} y={940} scale={1.05} f={f} rotate={rot} seed={251} />
        <SteamCurl x={450} y={880} f={f} scale={0.9} seed={4} count={2} rise={90} />
        <ContactShadow cx={280} cy={1160} rx={95} />
        <PaperFigure x={280} y={1150} scale={0.98} f={f} seed={19} pose="read" expression="surprised" prop="scroll" tunic={PAL.cream} />
      </g>
      <g transform={layerT(cam, 1.0)}>
        {/* candle on the table (not inside the window/moon) */}
        <GlowSource cx={700} cy={960} r={22} f={f} kind="candle" seed={29} />
        <WarmWash cx={450} cy={920} rx={300} ry={190} opacity={0.85} />
      </g>
      <g transform={layerT(cam, 1.35)}>
        <PaperChip x={120} y={1160} w={300} value="1044" label="BUKU MILITER SONG" seed={48} accent={KP.gold} />
        <PaperChip x={120} y={1160 + CHIP_STACK_GAP} w={300} value="IKAN BESI" label="MENGAPUNG KE SELATAN" seed={49} accent={KP.brick} />
      </g>
    </>
  );
};

const Shot6: React.FC<{ f: number }> = ({ f }) => (shotPhase(f) === 0 ? <Shot6A f={f} /> : <Shot6B f={f} />);

// ---------------- S7: Shen Kuo 1088 (L8) ----------------
const Shot7A: React.FC<{ f: number }> = ({ f }) => {
  const cam = camAt(f);
  const lf = f - 1358;
  // Rubbing hand: the gold needle strokes back and forth over
  // the lodestone on the desk.
  const rub = Math.sin(lf * 0.16) * 26;
  return (
    <>
      <g transform={layerT(cam, 0.25)}>
        <KraftTexture x={-30} y={60} w={960} h={1420} seed={16} />
        <WarmWindow x={600} y={200} w={190} h={240} seed={401} />
      </g>
      <g transform={layerT(cam, 0.55)}>
        {/* framed bookshelf: wood frame + two shelves of books */}
        <PaperShape d={roughRectPath(140, 470, 260, 190, 402, 2.5)} fill={PAL.brownDark} shadow={8} />
        <PaperShape d={roughRectPath(156, 486, 228, 66, 403, 2)} fill={PAL.kraftDark} shadow={4} />
        <PaperShape d={roughRectPath(156, 576, 228, 66, 404, 2)} fill={PAL.kraftDark} shadow={4} />
        {[0, 1, 2, 3, 4].map((i) => (
          <PaperShape key={i} d={roughRectPath(168 + i * 44, 500 - (i % 2) * 8, 34, 52 + (i % 2) * 8, 405 + i, 1.4)}
            fill={[PAL.accentRed, PAL.accentYellow, PAL.leaf, PAL.slate, PAL.kraftLight][i]} shadow={3} />
        ))}
        {[0, 1, 2, 3].map((i) => (
          <PaperShape key={i} d={roughRectPath(172 + i * 52, 590 - (i % 2) * 6, 40, 52 + (i % 2) * 6, 409 + i, 1.4)}
            fill={[PAL.leaf, PAL.slate, PAL.accentYellow, PAL.accentRed][i]} shadow={3} />
        ))}
        <PaperShape d={roughRectPath(150, 1000, 600, 90, 412, 2.5)} fill={PAL.kraftDark} shadow={8} />
      </g>
      <g transform={layerT(cam, 0.8)}>
        <PaperShape d={blobPath(450, 920, 52, 413, 0.2)} fill="#4a4a52" shadow={8} />
        <g transform={`translate(${rub.toFixed(1)} 0)`}>
          <line x1={420} y1={890} x2={480} y2={890} stroke={KP.gold} strokeWidth={8} strokeLinecap="round" />
        </g>
        <PaperScroll x={620} y={880} w={190} h={90} seed={30} lines={3} />
        <PaperShape d={roughRectPath(250, 940, 46, 70, 414, 1.6)} fill={PAL.ink} shadow={5} />
      </g>
      <g transform={layerT(cam, 1.0)}>
        <ContactShadow cx={300} cy={1160} rx={95} />
        <PaperFigure x={300} y={1150} scale={1.0} f={f} seed={20} pose="read" expression="serious" prop="scroll" tunic={PAL.brown} />
        <GlowSource cx={700} cy={330} r={38} f={f} kind="lantern" seed={30} hang={80} />
        <WarmWash cx={450} cy={900} rx={300} ry={190} opacity={0.9} />
      </g>
      <g transform={layerT(cam, 1.35)}>
        <PaperChip x={120} y={1160} w={300} value="1088" label="SHEN KUO MENULIS" seed={50} accent={KP.gold} />
        <PaperChip x={120} y={1160 + CHIP_STACK_GAP} w={300} value="JARUM" label="DIGOSOK LODESTONE" seed={51} accent={KP.brick} />
      </g>
    </>
  );
};

const Shot7B: React.FC<{ f: number }> = ({ f }) => {
  const cam = camAt(f);
  const lf = f - 1483;
  // Needle settles tilted slightly east (8 deg).
  const tilt = 8 * smooth(lf / 50);
  return (
    <>
      <g transform={layerT(cam, 0.25)}>
        <KraftTexture x={-30} y={60} w={960} h={1420} seed={16} />
        <WarmWindow x={600} y={200} w={190} h={240} seed={401} />
      </g>
      <g transform={layerT(cam, 0.55)}>
        <WallScroll x={150} y={470} w={170} h={250} seed={613} />
        <PaperShape d={roughRectPath(150, 1000, 600, 90, 412, 2.5)} fill={PAL.kraftDark} shadow={8} />
        {[0, 1, 2].map((i) => (
          <PaperShape key={i} d={tornRectPath(640, 880 - i * 30, 150, 32, 415 + i, 4)} fill={i % 2 ? PAL.paperWhite : PAL.cream} shadow={5} />
        ))}
      </g>
      <g transform={layerT(cam, 0.8)}>
        <CompassRose x={450} y={880} r={130} f={f} seed={204} needleAngle={0} showLetters={false} />
        {/* needle hangs ON the rose centre (not above it) */}
        <SilkNeedle x={450} y={690} threadLen={190} f={f} tilt={tilt} seed={261} />
        {/* east tick highlighted on the rose */}
        <circle cx={580} cy={880} r={10} fill={KP.gold} opacity={0.9} />
        <ContactShadow cx={250} cy={1160} rx={95} />
        <PaperFigure x={250} y={1150} scale={1.0} f={f} seed={21} pose="point" expression="think" tunic={PAL.brown} />
      </g>
      <g transform={layerT(cam, 1.0)}>
        <GlowSource cx={700} cy={330} r={38} f={f} kind="lantern" seed={30} hang={80} />
        <WarmWash cx={450} cy={880} rx={300} ry={190} opacity={0.9} />
      </g>
      <g transform={layerT(cam, 1.35)}>
        <PaperChip x={120} y={1160} w={300} value="1088" label="SHEN KUO MENULIS" seed={50} accent={KP.gold} />
        <PaperChip x={120} y={1160 + CHIP_STACK_GAP} w={300} value="MIRING" label="SEDIKIT KE TIMUR" seed={51} accent={KP.brick} />
      </g>
    </>
  );
};

const Shot7: React.FC<{ f: number }> = ({ f }) => (shotPhase(f) === 0 ? <Shot7A f={f} /> : <Shot7B f={f} />);

// ---------------- S8: Zhu Yu, dark weather (L9) ----------------
const Shot8A: React.FC<{ f: number }> = ({ f }) => {
  const cam = camAt(f);
  const drift = Math.sin(f * 0.02) * 14;
  return (
    <>
      <g transform={layerT(cam, 0.25)}>
        <rect x={-30} y={60} width={960} height={1420} fill="#9aa7b5" />
        {/* empty sky: no sun, no stars — only thin flat fog */}
        <g opacity={0.32}>
          <path d={blobPath(250, 300, 150, 421, 0.2)} fill={PAL.creamWarm} transform="translate(250 300) scale(1 0.55) translate(-250 -300)" />
          <path d={blobPath(650, 260, 130, 422, 0.2)} fill={PAL.creamWarm} transform="translate(650 260) scale(1 0.55) translate(-650 -260)" />
        </g>
      </g>
      <g transform={layerT(cam, 0.55)}>
        <PaperWaves x={-30} y={920} w={960} h={120} f={f} seed={423} tone={KP.sea} />
        <g transform={`translate(${drift.toFixed(1)} 0)`} opacity={0.3}>
          <path d={blobPath(450, 760, 220, 424, 0.18)} fill={PAL.creamWarm} transform="translate(450 760) scale(1 0.5) translate(-450 -760)" />
        </g>
      </g>
      <g transform={layerT(cam, 0.8)}>
        <PaperShip x={450} y={1100} scale={1.0} f={f} seed={228} kind="jong" heel={Math.sin(f * 0.05) * 2.5} />
        <PaperWaves x={-30} y={1200} w={960} h={120} f={f + 7} seed={425} tone={KP.seaDeep} />
      </g>
      <g transform={layerT(cam, 1.0)}>
        <GlowSource cx={570} cy={1010} r={20} f={f} kind="lantern" seed={31} hang={0} />
        <ContactShadow cx={210} cy={1160} rx={95} />
        <PaperFigure x={210} y={1150} scale={1.0} f={f} seed={22} pose="stand" expression="think" tunic={PAL.cream} />
        <WarmWash cx={450} cy={900} rx={300} ry={200} opacity={0.5} />
      </g>
      <g transform={layerT(cam, 1.35)}>
        <g opacity={0.3}>
          <path d={blobPath(200, 1400, 200, 426, 0.18)} fill={PAL.creamWarm} transform="translate(200 1400) scale(1 0.5) translate(-200 -1400)" />
          <path d={blobPath(700, 1420, 180, 427, 0.18)} fill={PAL.creamWarm} transform="translate(700 1420) scale(1 0.5) translate(-700 -1420)" />
        </g>
      </g>
    </>
  );
};

const Shot8B: React.FC<{ f: number }> = ({ f }) => {
  const cam = camAt(f);
  const lf = f - 1760;
  // Fog parts to the edges as the needle glows.
  const part = smooth(lf / 70);
  return (
    <>
      <g transform={layerT(cam, 0.25)}>
        <rect x={-30} y={60} width={960} height={1420} fill="url(#pcSeaGrad)" />
        <PaperStars f={f} seed={428} x={40} y={120} w={820} h={380} count={16} />
        <RingMoon cx={700} cy={260} r={54} f={f} seed={63} />
        <path d={blobPath(180, 420, 80, 434)} fill={PAL.creamWarm} opacity={0.3} />
        <path d={blobPath(720, 460, 70, 435)} fill={PAL.creamWarm} opacity={0.25} />
      </g>
      <g transform={layerT(cam, 0.55)}>
        <PaperWaves x={-30} y={920} w={960} h={120} f={f} seed={429} tone={KP.sea} />
        <g opacity={1 - part}>
          <path d={blobPath(450, 760, 220, 430, 0.18)} fill={PAL.creamWarm} opacity={0.5} />
        </g>
        <g opacity={(1 - part) * 0.7}>
          <path d={blobPath(150, 700, 150, 431, 0.18)} fill={PAL.creamWarm} opacity={0.5} />
          <path d={blobPath(760, 720, 150, 432, 0.18)} fill={PAL.creamWarm} opacity={0.5} />
        </g>
      </g>
      <g transform={layerT(cam, 0.8)}>
        <PaperShip x={450} y={1100} scale={1.0} f={f} seed={229} kind="jong" heel={Math.sin(f * 0.05) * 2} />
        <CompassRose x={620} y={900} r={105} f={f} seed={205} needleAngle={0} showLetters={false} />
        <PaperWaves x={-30} y={1200} w={960} h={120} f={f + 7} seed={433} tone={KP.seaDeep} />
      </g>
      <g transform={layerT(cam, 1.0)}>
        <GlowSource cx={570} cy={1010} r={20} f={f} kind="lantern" seed={31} hang={0} />
        <ContactShadow cx={280} cy={1160} rx={95} />
        <PaperFigure x={280} y={1150} scale={1.0} f={f} seed={23} pose="point" expression="smile" tunic={PAL.cream} />
        <WarmWash cx={620} cy={900} rx={260} ry={180} opacity={0.9} />
      </g>
      <g transform={layerT(cam, 1.35)}>
        <PaperChip x={120} y={1160} w={300} value="1111–1117" label="ZHU YU MENCATAT" seed={52} accent={KP.gold} />
        <PaperChip x={120} y={1160 + CHIP_STACK_GAP} w={300} value="JARUM" label="DI LAUT GELAP" seed={53} accent={KP.brick} />
      </g>
    </>
  );
};

const Shot8: React.FC<{ f: number }> = ({ f }) => (shotPhase(f) === 0 ? <Shot8A f={f} /> : <Shot8B f={f} />);

// ---------------- S9: Zheng He fleet -> Mao Kun map (L10) ----------------
const Shot9A: React.FC<{ f: number }> = ({ f }) => {
  const cam = camAt(f);
  const lf = f - 1912;
  const sail = lf * 0.4;
  return (
    <>
      <g transform={layerT(cam, 0.25)}>
        <rect x={-30} y={60} width={960} height={1420} fill="url(#pcWarmSky)" />
        <PaperSun cx={700} cy={240} r={58} />
        <path d={blobPath(180, 280, 90, 441)} fill={PAL.creamWarm} opacity={0.9} />
        <path d={blobPath(450, 210, 70, 442)} fill={PAL.creamWarm} opacity={0.8} />
        <Birds f={f} seed={604} x={120} y={380} w={660} h={200} count={5} />
      </g>
      <g transform={layerT(cam, 0.55)}>
        <path d={hillPath(-30, 930, 880, 1480, 443, 20)} fill={KP.seaLight} filter="url(#pcPaperSoft)" opacity={0.7} />
      </g>
      <g transform={layerT(cam, 0.8)}>
        <PaperWaves x={-30} y={1000} w={960} h={110} f={f} seed={444} tone={KP.seaLight} />
        <PaperShip x={200 + sail * 0.3} y={1120} scale={0.7} f={f} seed={230} kind="jong" heel={Math.sin(f * 0.05) * 2} />
        <PaperShip x={450 + sail * 0.3} y={1080} scale={0.92} f={f} seed={231} kind="jong" heel={Math.sin(f * 0.05 + 1) * 2} />
        <PaperShip x={690 + sail * 0.3} y={1120} scale={0.7} f={f} seed={232} kind="jong" heel={Math.sin(f * 0.05 + 2) * 2} />
        <PaperWaves x={-30} y={1210} w={960} h={120} f={f + 7} seed={445} tone={KP.sea} />
      </g>
      <g transform={layerT(cam, 1.0)}>
        <ContactShadow cx={250} cy={1160} rx={95} />
        <PaperCaiLun x={250} y={1150} scale={0.98} f={f} seed={107} />
        <WarmWash cx={450} cy={950} rx={320} ry={200} opacity={0.7} />
      </g>
      <g transform={layerT(cam, 1.35)}>
        <PaperWaves x={-30} y={1340} w={960} h={140} f={f + 14} seed={446} tone={KP.seaDeep} foam={false} />
        <PaperChip x={120} y={1160} w={300} value="ZHENG HE" label="ARMADA · ABAD 15" seed={54} accent={KP.gold} />
        <PaperChip x={120} y={1160 + CHIP_STACK_GAP} w={300} value="KOMPAS" label="DAN PETA JARUM" seed={55} accent={KP.brick} />
      </g>
    </>
  );
};

const Shot9B: React.FC<{ f: number }> = ({ f }) => {
  const cam = camAt(f);
  const lf = f - 2016;
  // The Mao Kun map fills in over the phase (fill 0 -> 1).
  const fill = smooth(lf / 80);
  return (
    <>
      <g transform={layerT(cam, 0.25)}>
        <KraftTexture x={-30} y={60} w={960} h={1420} seed={17} />
        <WarmWindow x={600} y={200} w={190} h={240} seed={447} />
      </g>
      <g transform={layerT(cam, 0.55)}>
        <PaperShape d={roughRectPath(150, 1000, 600, 90, 448, 2.5)} fill="url(#pcWood)" shadow={8} />
        <WallScroll x={150} y={450} w={170} h={240} seed={614} />
      </g>
      <g transform={layerT(cam, 0.8)}>
        <PetaKertas x={150} y={760} w={560} h={380} seed={233} fill={fill} />
        <ContactShadow cx={720} cy={1160} rx={90} />
        <PaperCaiLun x={720} y={1150} scale={0.95} f={f} seed={108} />
      </g>
      <g transform={layerT(cam, 1.0)}>
        <GlowSource cx={450} cy={320} r={40} f={f} kind="lantern" seed={33} hang={100} />
        <WarmWash cx={430} cy={950} rx={330} ry={220} opacity={0.9} />
      </g>
      <g transform={layerT(cam, 1.35)}>
        <PaperChip x={120} y={1160} w={300} value="PETA JARUM" label="MAO KUN · HINDIA" seed={54} accent={KP.gold} />
        <PaperChip x={120} y={1160 + CHIP_STACK_GAP} w={300} value="ZHENG HE" label="SAMUDRA HINDIA" seed={55} accent={KP.brick} />
      </g>
    </>
  );
};

const Shot9: React.FC<{ f: number }> = ({ f }) => (shotPhase(f) === 0 ? <Shot9A f={f} /> : <Shot9B f={f} />);

// ---------------- S10: Columbus -> da Gama -> Magellan (L11) ----------------
// One shared sea/caravel staging; the phase changes sky, landmark
// and chip only — the same compass stays on every deck.
const Shot10Base: React.FC<{ f: number; phase: number }> = ({ f, phase }) => {
  const cam = camAt(f);
  const lf = f - phaseStart(f);
  const sail = lf * 0.45;
  const globeSpin = phase === 2 ? lf * 0.35 : 0;
  const chip = phase === 0
    ? { value: "1492", label: "COLUMBUS · ATLANTIK" }
    : phase === 1
      ? { value: "1498", label: "DA GAMA · INDIA" }
      : { value: "1519–1522", label: "MAGELLAN · KELILING DUNIA" };
  return (
    <>
      <g transform={layerT(cam, 0.25)}>
        {phase === 0 && (
          <>
            <rect x={-30} y={60} width={960} height={1420} fill="url(#pcWarmSky)" />
            <PaperSun cx={700} cy={250} r={56} />
            <path d={blobPath(180, 300, 90, 451)} fill={PAL.creamWarm} opacity={0.9} />
            <Birds f={f} seed={605} x={120} y={420} w={660} h={200} count={4} />
          </>
        )}
        {phase === 1 && (
          <>
            <rect x={-30} y={60} width={960} height={1420} fill="url(#pcWarmSky)" />
            <circle cx={680} cy={280} r={150} fill="url(#pcGlowAmber)" opacity={0.6} />
            <path d={roughCirclePath(680, 280, 62, 452, 0.02)} fill={PAL.accentAmber} filter="url(#pcPaperSoft)" />
            <path d={blobPath(200, 260, 80, 453)} fill={PAL.creamWarm} opacity={0.85} />
            <Birds f={f} seed={606} x={120} y={420} w={560} h={180} count={3} />
          </>
        )}
        {phase === 2 && (
          <>
            <rect x={-30} y={60} width={960} height={1420} fill="url(#pcSeaGrad)" />
            <PaperStars f={f} seed={454} x={40} y={120} w={820} h={380} count={18} />
            <RingMoon cx={700} cy={260} r={54} f={f} seed={64} />
          </>
        )}
      </g>
      <g transform={layerT(cam, 0.55)}>
        {phase === 1 && (
          <>
            {/* rocky cape the caravel rounds */}
            <path d={hillPath(560, 930, 700, 1480, 455, 30)} fill={PAL.kraftDark} filter="url(#pcPaperSoft)" />
          </>
        )}
        {phase === 2 && (
          <g transform={`translate(450 780)`}>
            {/* the paper globe + the route circling it */}
            <circle cx={0} cy={0} r={250} fill="url(#pcLanternGlow)" opacity={0.4} />
            <path d={roughCirclePath(0, 0, 220, 457, 0.015)} fill={KP.sea} filter="url(#pcPaperSoft)" />
            <path d={blobPath(-60, -40, 80, 458, 0.24)} fill={PAL.kraft} opacity={0.95} filter="url(#pcPaperSoft)" />
            <path d={blobPath(70, 60, 90, 459, 0.24)} fill={PAL.kraftDark} opacity={0.95} filter="url(#pcPaperSoft)" />
            <path d={blobPath(40, -90, 50, 460, 0.24)} fill={PAL.kraftLight} opacity={0.9} filter="url(#pcPaperSoft)" />
            <g transform={`rotate(${globeSpin.toFixed(1)})`}>
              <ellipse cx={0} cy={0} rx={220} ry={70} fill="none" stroke={KP.gold} strokeWidth={6} strokeDasharray="2 14" strokeLinecap="round" />
            </g>
            <path d={roughCirclePath(0, 0, 220, 461, 0.015)} fill="none" stroke={KP.gold} strokeWidth={4} />
          </g>
        )}
      </g>
      <g transform={layerT(cam, 0.8)}>
        <PaperWaves x={-30} y={980} w={960} h={160} f={f} seed={462} tone={phase === 2 ? KP.seaDeep : KP.seaLight} />
        {phase === 2 ? (
          <>
            <PaperShip x={300} y={1120} scale={0.42} f={f} seed={233} kind="caravel" heel={Math.sin(f * 0.06) * 2} />
            <PaperShip x={450} y={1140} scale={0.42} f={f} seed={234} kind="caravel" heel={Math.sin(f * 0.06 + 1) * 2} />
            <PaperShip x={650} y={1120} scale={0.42} f={f} seed={235} kind="caravel" heel={Math.sin(f * 0.06 + 2) * 2} />
          </>
        ) : (
          <>
            <PaperShip x={430 + sail * 0.35} y={1100} scale={1.0} f={f} seed={236} kind="caravel" heel={Math.sin(f * 0.06) * 2.5} />
            <CompassRose x={phase === 1 ? 600 : 540} y={phase === 1 ? 1020 : 1000} r={phase === 1 ? 58 : 50} f={f} seed={206} needleAngle={0} showLetters={false} />
          </>
        )}
        <PaperWaves x={-30} y={1130} w={960} h={160} f={f + 7} seed={463} tone={phase === 2 ? "#16324e" : KP.sea} />
      </g>
      <g transform={layerT(cam, 1.0)}>
        <GlowSource cx={phase === 2 ? 690 : phase === 1 ? 700 : 620} cy={phase === 2 ? 1040 : phase === 1 ? 900 : 950} r={phase === 1 ? 22 : 20} f={f} kind="lantern" seed={34} hang={0} />
        <ContactShadow cx={210} cy={1160} rx={95} />
        <PaperFigure x={210} y={1150} scale={1.0} f={f} seed={24} pose="point" expression={phase === 2 ? "smile" : "serious"} tunic={PAL.cream} />
        {phase === 1 && (
          <>
            {/* spice sacks on the foredeck */}
            <PaperShape d={blobPath(650, 1150, 46, 464, 0.2)} fill={PAL.kraftDark} shadow={6} />
            <PaperShape d={blobPath(720, 1160, 40, 465, 0.2)} fill={PAL.brown} shadow={6} />
            <line x1={650} y1={1120} x2={650} y2={1180} stroke={PAL.brownDark} strokeWidth={4} />
          </>
        )}
        <WarmWash cx={450} cy={950} rx={320} ry={200} opacity={0.7} />
      </g>
      <g transform={layerT(cam, 1.35)}>
        <PaperWaves x={-30} y={1340} w={960} h={140} f={f + 14} seed={466} tone={phase === 2 ? "#0e2438" : KP.seaDeep} foam={false} />
        <PaperChip x={240} y={1240} w={420} value={chip.value} label={chip.label} seed={56} accent={KP.gold} />
      </g>
    </>
  );
};

const Shot10: React.FC<{ f: number }> = ({ f }) => <Shot10Base f={f} phase={shotPhase(f)} />;

// ---------------- S11: without a compass -> the phone (L12+L13) ----------------
const Shot11A: React.FC<{ f: number }> = ({ f }) => {
  const cam = camAt(f);
  return (
    <>
      <g transform={layerT(cam, 0.25)}>
        <rect x={-30} y={60} width={960} height={1420} fill="url(#pcWarmSky)" />
        <g opacity={0.6}>
          <PaperSun cx={700} cy={250} r={54} />
        </g>
        <path d={blobPath(180, 300, 90, 471)} fill={PAL.creamWarm} opacity={0.8} />
        <Birds f={f} seed={607} x={120} y={420} w={660} h={200} count={4} />
      </g>
      <g transform={layerT(cam, 0.55)}>
        <path d={hillPath(-30, 930, 880, 1480, 472, 22)} fill={PAL.kraft} filter="url(#pcPaperSoft)" />
        {/* coastal house: wall + pitched roof + door */}
        <PaperShape d={roughRectPath(660, 820, 120, 80, 474, 2)} fill={PAL.kraftDark} shadow={7} />
        <path d="M650,820 L720,768 L790,820 Z" fill={KP.brick} filter="url(#pcPaperSoft)" />
        <rect x={706} y={856} width={28} height={44} rx={4} fill={PAL.brownDark} />
      </g>
      <g transform={layerT(cam, 0.8)}>
        <path d={hillPath(-30, 930, 980, 1480, 475, 12)} fill={PAL.kraftDark} filter="url(#pcPaperSoft)" />
        <PaperWaves x={-30} y={1000} w={960} h={100} f={f} seed={476} tone={KP.seaLight} />
        {/* anchored, sails furled — going nowhere */}
        <PaperShip x={320} y={1100} scale={0.75} f={f} seed={237} kind="jong" heel={Math.sin(f * 0.04) * 1.5} sail={0} />
        <PaperShip x={620} y={1100} scale={0.75} f={f} seed={238} kind="caravel" heel={Math.sin(f * 0.04 + 1) * 1.5} sail={0} />
      </g>
      <g transform={layerT(cam, 1.0)}>
        <ContactShadow cx={210} cy={1160} rx={95} />
        <PaperFigure x={210} y={1150} scale={1.0} f={f} seed={25} pose="stand" expression="serious" tunic={PAL.cream} />
        <WarmWash cx={450} cy={950} rx={300} ry={200} opacity={0.5} />
      </g>
      <g transform={layerT(cam, 1.35)}>
        <GrassStrip f={f} x0={-20} x1={920} y={1420} seed={477} count={44} hMax={50} tone={PAL.leaf} />
        <PaperChip x={240} y={1240} w={420} value="MENEMPEL" label="KAPAL TAK BERANI KE TENGAH" seed={57} accent={KP.brick} />
      </g>
    </>
  );
};

const Shot11B: React.FC<{ f: number }> = ({ f }) => {
  const cam = camAt(f);
  return (
    <>
      <g transform={layerT(cam, 0.25)}>
        <KraftTexture x={-30} y={60} w={960} h={1420} seed={18} />
        <WarmWindow x={600} y={200} w={190} h={240} seed={481} />
      </g>
      <g transform={layerT(cam, 0.55)}>
        <PaperShape d={roughRectPath(150, 1000, 600, 90, 482, 2.5)} fill="url(#pcWood)" shadow={8} />
        <ShelfJars x={560} y={560} seed={625} />
      </g>
      <g transform={layerT(cam, 0.8)}>
        <PetaKertas x={150} y={720} w={560} h={400} seed={234} fill={0.06} showQuestion />
        <ContactShadow cx={740} cy={1160} rx={85} />
        {/* stands at the map's right edge, looking at it (no
            pointing arm past the frame edge) */}
        <PaperFigure x={740} y={1150} scale={0.95} f={f} seed={26} pose="stand" expression="think" tunic={PAL.cream} />
      </g>
      <g transform={layerT(cam, 1.0)}>
        <GlowSource cx={450} cy={320} r={36} f={f} kind="lantern" seed={35} hang={90} />
        <WarmWash cx={430} cy={920} rx={320} ry={220} opacity={0.7} />
      </g>
      <g transform={layerT(cam, 1.35)}>
        <PaperChip x={240} y={1240} w={420} value="KOSONG" label="PETA DUNIA TANPA RUTE" seed={58} accent={KP.brick} />
      </g>
    </>
  );
};

const Shot11C: React.FC<{ f: number }> = ({ f }) => {
  const cam = camAt(f);
  return (
    <>
      <g transform={layerT(cam, 0.25)}>
        <KraftTexture x={-30} y={60} w={960} h={1420} seed={19} />
        <WarmWindow x={600} y={200} w={190} h={240} seed={491} />
      </g>
      <g transform={layerT(cam, 0.55)}>
        {/* market stall: striped awning + tied-shut spice sacks */}
        <PaperShape d={tornRectPath(120, 420, 660, 90, 492, 6)} fill={KP.brick} shadow={8} />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <rect key={i} x={140 + i * 108} y={420} width={54} height={90} fill={i % 2 ? PAL.paperWhite : KP.brickLight} opacity={0.85} />
        ))}
        <PaperShape d={roughRectPath(150, 1000, 600, 90, 493, 2.5)} fill="url(#pcWood)" shadow={8} />
        {/* balance scale, empty pans */}
        <line x1={450} y1={640} x2={450} y2={900} stroke={PAL.brownDark} strokeWidth={8} />
        <line x1={350} y1={680} x2={550} y2={680} stroke={PAL.brownDark} strokeWidth={6} />
        <path d="M350,680 L320,760 L380,760 Z" fill={PAL.kraftDark} filter="url(#pcPaperSoft)" />
        <path d="M550,680 L520,760 L580,760 Z" fill={PAL.kraftDark} filter="url(#pcPaperSoft)" />
      </g>
      <g transform={layerT(cam, 0.8)}>
        {[240, 380, 560].map((sx, i) => (
          <g key={i}>
            <PaperShape d={blobPath(sx, 950, 58, 494 + i, 0.2)} fill={i % 2 ? PAL.kraftDark : PAL.brown} shadow={7} />
            <path d={`M${sx - 30},${920} L${sx + 30},${980} M${sx + 30},${920} L${sx - 30},${980}`} stroke={PAL.brownDark} strokeWidth={5} />
          </g>
        ))}
        <ContactShadow cx={280} cy={1160} rx={95} />
        <PaperFigure x={280} y={1150} scale={1.0} f={f} seed={27} pose="stand" expression="think" tunic={PAL.leaf} />
      </g>
      <g transform={layerT(cam, 1.0)}>
        <GlowSource cx={700} cy={330} r={34} f={f} kind="lantern" seed={36} hang={80} />
        <WarmWash cx={450} cy={900} rx={300} ry={200} opacity={0.6} />
      </g>
      <g transform={layerT(cam, 1.35)}>
        <PaperTiles x={60} y={1300} w={780} h={140} seed={495} opacity={0.85} />
        <PaperChip x={240} y={1240} w={420} value="JAUH" label="REMPAH TETAP DI SEBERANG" seed={59} accent={KP.brick} />
      </g>
    </>
  );
};

const Shot11D: React.FC<{ f: number }> = ({ f }) => {
  const cam = camAt(f);
  const lf = f - 2950;
  // The phone's digital needle spins, then settles north.
  const needle = 40 * Math.sin(lf * 0.15) * Math.exp(-lf / 24);
  return (
    <>
      <g transform={layerT(cam, 0.25)}>
        <KraftTexture x={-30} y={60} w={960} h={1420} seed={20} />
        <g>
          <rect x={600} y={180} width={190} height={230} fill={PAL.slateDark} filter="url(#pcPaperSoft)" />
          <RingMoon cx={695} cy={270} r={48} f={f} seed={65} />
          <path d={roughRectPath(600, 180, 190, 230, 496, 2)} fill="none" stroke={PAL.brownDark} strokeWidth={12} />
        </g>
      </g>
      <g transform={layerT(cam, 0.55)}>
        <ShelfJars x={150} y={540} seed={626} />
        <PaperShape d={roughRectPath(150, 1000, 600, 90, 497, 2.5)} fill="url(#pcWood)" shadow={8} />
        <PaperShape d={tornRectPath(640, 880, 150, 32, 498, 4)} fill={PAL.paperWhite} shadow={5} />
        <PaperShape d={tornRectPath(640, 910, 150, 32, 499, 4)} fill={PAL.cream} shadow={5} />
      </g>
      <g transform={layerT(cam, 0.8)}>
        {/* the phone: slate body + glowing compass screen */}
        <g style={{ filter: "drop-shadow(0 14px 18px rgba(10,16,30,0.55))" }}>
          <PaperShape d={roughRectPath(330, 660, 240, 420, 500, 3)} fill={PAL.slateDark} shadow={0} />
        </g>
        <circle cx={450} cy={870} r={190} fill="url(#pcLanternGlow)" opacity={0.5} />
        <g transform="translate(450 870) scale(0.62)">
          <CompassRose x={0} y={0} r={170} f={f} seed={207} needleAngle={needle} showLetters={false} />
        </g>
        {/* holding hand: paper palm + fingers under the phone */}
        <PaperShape d={blobPath(450, 1100, 80, 501, 0.18)} fill={PAL.skin} shadow={8} />
        {[390, 430, 470, 510].map((fx, i) => (
          <rect key={i} x={fx - 14} y={1040} width={28} height={70} rx={14} fill={PAL.skin} filter="url(#pcPaperSoft)" />
        ))}
      </g>
      <g transform={layerT(cam, 1.0)}>
        <ContactShadow cx={220} cy={1160} rx={95} />
        <PaperFigure x={220} y={1150} scale={1.0} f={f} seed={28} pose="stand" expression="surprised" tunic={PAL.cream} />
        <WarmWash cx={450} cy={870} rx={280} ry={200} opacity={0.9} />
      </g>
      <g transform={layerT(cam, 1.35)}>
        <PaperChip x={240} y={1240} w={420} value="DI PONSEL" label="KOMPAS DIGITAL MASIH HIDUP" seed={60} accent={KP.gold} />
      </g>
    </>
  );
};

const Shot11: React.FC<{ f: number }> = ({ f }) => {
  const p = shotPhase(f);
  if (p === 0) return <Shot11A f={f} />;
  if (p === 1) return <Shot11B f={f} />;
  if (p === 2) return <Shot11C f={f} />;
  return <Shot11D f={f} />;
};

// ---------------- S12: closing — pick a side (L14) ----------------
const Shot12: React.FC<{ f: number }> = ({ f }) => {
  const cam = camAt(f);
  const lf = f - 3072;
  const needle = 6 * Math.sin(f * 0.05);
  void lf;
  return (
    <>
      <g transform={layerT(cam, 0.25)}>
        <rect x={-30} y={60} width={960} height={1420} fill="url(#pcSeaGrad)" />
        <PaperStars f={f} seed={511} x={40} y={120} w={820} h={420} count={20} />
        <path d={blobPath(180, 330, 90, 512)} fill={PAL.creamWarm} opacity={0.32} />
        <path d={blobPath(720, 380, 70, 513)} fill={PAL.creamWarm} opacity={0.28} />
        <path d={blobPath(620, 200, 55, 514)} fill={PAL.creamWarm} opacity={0.22} />
      </g>
      <g transform={layerT(cam, 0.55)}>
        <CompassRose x={450} y={620} r={200} f={f} seed={208} needleAngle={needle} />
      </g>
      <g transform={layerT(cam, 0.8)}>
        <PaperWaves x={-30} y={1080} w={960} h={110} f={f} seed={514} tone={KP.seaLight} />
        <PaperShip x={300} y={1150} scale={0.55} f={f} seed={239} kind="jong" heel={Math.sin(f * 0.05) * 2} />
        <PaperShip x={600} y={1150} scale={0.55} f={f} seed={240} kind="caravel" heel={Math.sin(f * 0.05 + 1) * 2} />
        <PaperWaves x={-30} y={1220} w={960} h={120} f={f + 7} seed={515} tone={KP.sea} />
      </g>
      <g transform={layerT(cam, 1.0)}>
        <GlowSource cx={720} cy={400} r={28} f={f} kind="lantern" seed={37} hang={60} />
        <ContactShadow cx={200} cy={1160} rx={95} />
        <PaperFigure x={200} y={1150} scale={1.0} f={f} seed={29} pose="point" expression="smile" tunic={PAL.cream} />
        <WarmWash cx={450} cy={620} rx={320} ry={240} opacity={0.8} />
      </g>
      <g transform={layerT(cam, 1.35)}>
        <PaperWaves x={-30} y={1340} w={960} h={140} f={f + 14} seed={516} tone={KP.seaDeep} foam={false} />
      </g>
      {/* Title fixed in frame (same zoom-clip trap as S1). */}
      <g>
        <TornTitle text="PILIH TIMMU!" x={120} y={150} size={72} f={0} seed={35} maxWidth={660} />
      </g>
      <g transform={layerT(cam, 1.35)}>
        <PaperChip x={110} y={1240} w={320} value="TIM BINTANG" label="MENATAP LANGIT" seed={61} accent={PAL.slate} />
        <PaperChip x={470} y={1240} w={320} value="TIM JARUM" label="TAK PERNAH TERSESAT" seed={62} accent={KP.gold} />
      </g>
    </>
  );
};

const SHOT_COMPONENTS: Record<number, React.FC<{ f: number }>> = {
  1: Shot1, 2: Shot2, 3: Shot3, 4: Shot4, 5: Shot5, 6: Shot6,
  7: Shot7, 8: Shot8, 9: Shot9, 10: Shot10, 11: Shot11, 12: Shot12,
};

export const KompasVideo: React.FC = () => {
  const f = useCurrentFrame();
  const fontReady = useFont();
  if (!fontReady) return null;
  const shot = shotAt(f);
  const Shot = SHOT_COMPONENTS[shot.id];
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: "#1d3a5c" }}>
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
