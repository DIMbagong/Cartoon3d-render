// Papercut720 — "Sumur Tua", papercut horror micro-story STYLE
// TEST (deaji 2026-12-03). Six layered paper-cutout night
// scenes, hard cuts on the narration line starts, built entirely
// from library/papercut.tsx (grain-filtered, edge-jittered paper
// shapes with inter-layer drop shadows + parallax). Mirrors the
// Zero25D720 2D pattern: authored on a 900x1480 stage (frame
// 720x1280 + bleed), per-layer parallax factors, one virtual
// camera (very slow push-in per shot), silent — the locked
// production-papercut audio + karaoke .ass are muxed/burned at
// assembly. "FIKSI" watermark top-left throughout, like the
// reference.
import React, { useEffect, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import {
  Fireflies, GrassStrip, PaperDefs, PaperGrandmother, PaperBoy, PaperHouse,
  PaperPine, PaperTree, PaperWell, RingMoon, RippleRings, RopeHands, Stars,
  blobPath, hillPath, roughPolyPath, roughRectPath,
} from "../../library/papercut";
import { SFX, TOTAL, camAt, clamp01, easeInOut, easeOutCubic, layerT, shotAt, smooth } from "./story";
import { PAL, S1_HOUSES, S1_HOUSES_FAR, S3_TREES_FAR, S3_TREES_MID, S3_TREES_NEAR, S5_TREES_FAR, S5_TREES_NEAR, scatter } from "./world";

export const PAPERCUT_TOTAL = TOTAL;

const useFont = () => {
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender("papercut font"));
  useEffect(() => {
    const face = new FontFace("Baloo 2", `url(${staticFile("fonts/baloo2-700.woff2")})`, { weight: "700" });
    face.load().then(() => { (document as unknown as { fonts: FontFaceSet }).fonts.add(face); setReady(true); continueRender(handle); })
      .catch(() => { setReady(true); continueRender(handle); });
  }, [handle]);
  return ready;
};

const ContactShadow: React.FC<{ cx: number; cy: number; rx: number; opacity?: number }> = ({ cx, cy, rx, opacity = 0.42 }) => (
  <ellipse cx={cx} cy={cy} rx={rx} ry={rx * 0.15} fill="#02061a" opacity={opacity} />
);

const TreeBySpec: React.FC<{ t: { x: number; y: number; h: number; seed: number; pine?: boolean; tone: string } }> = ({ t }) =>
  t.pine ? <PaperPine x={t.x} y={t.y} h={t.h} seed={t.seed} tone={t.tone} />
    : <PaperTree x={t.x} y={t.y} h={t.h} seed={t.seed} tone={t.tone} />;

// ---------------- S1: the village + the boarded well ----------------
const Shot1: React.FC<{ f: number }> = ({ f }) => {
  const cam = camAt(f);
  const lf = f - 0;
  const creak = lf >= SFX.boardCreak
    ? Math.sin((lf - SFX.boardCreak) * 1.25) * 1.7 * Math.max(0, 1 - (lf - SFX.boardCreak) / 22)
    : 0;
  return (
    <>
      <g transform={layerT(cam, 0.25)}>
        <Stars f={f} seed={501} count={52} />
        <RingMoon cx={606} cy={322} r={126} f={f} />
      </g>
      <g transform={layerT(cam, 0.5)}>
        <path d={hillPath(-30, 930, 908, 1480, 601, 30)} fill={PAL.hillFar} filter="url(#pcPaperSoft)" />
        {S1_HOUSES_FAR.map((h, i) => <PaperHouse key={i} {...h} roof="#0a1730" shadow={5} />)}
        <PaperTree x={420} y={906} h={150} seed={115} tone={PAL.treeFar} shadow={4} />
      </g>
      <g transform={layerT(cam, 0.8)}>
        <path d={hillPath(-30, 930, 1012, 1480, 602, 12)} fill={PAL.groundFar} filter="url(#pcPaperSoft)" />
        {S1_HOUSES.map((h, i) => <PaperHouse key={i} {...h} />)}
        <PaperTree x={486} y={1058} h={212} seed={121} tone={PAL.treeMid} />
        <Fireflies f={f} seed={801} count={13} x={90} y={690} w={700} h={380} />
      </g>
      <g transform={layerT(cam, 1.0)}>
        <path d={hillPath(-30, 930, 1152, 1480, 603, 10)} fill={PAL.ground} filter="url(#pcPaperSoft)" />
        {/* path from the viewer to the well */}
        <path d="M392,1480 L516,1150 L566,1150 L716,1480 Z" fill="url(#pcPath)" opacity={0.85} filter="url(#pcPaperSoft)" />
        {/* fence silhouette, left */}
        <g opacity={0.9}>
          {[128, 208, 288].map((fx, i) => (
            <path key={i} d={roughRectPath(fx, 1136 + i * 6, 13, 118, 710 + i, 1.6)} fill={PAL.silhouette} />
          ))}
          <path d={roughRectPath(112, 1168, 220, 11, 714, 1.6)} fill={PAL.silhouette} transform="rotate(3 220 1173)" />
        </g>
        <ContactShadow cx={548} cy={1288} rx={196} />
        <PaperWell x={548} y={1118} scale={1.06} boards creak={creak} />
        <GrassStrip f={f} x0={60} x1={330} y={1306} seed={721} count={20} hMax={40} />
      </g>
      <g transform={layerT(cam, 1.35)}>
        <path d={blobPath(40, 1462, 130, 731)} fill={PAL.silhouette} />
        <path d={blobPath(880, 1470, 140, 732)} fill={PAL.silhouette} />
        <GrassStrip f={f} x0={-20} x1={920} y={1428} seed={733} count={58} hMax={62} tone="#203a6e" />
      </g>
    </>
  );
};

// ---------------- S2: grandmother's warning on the porch ----------------
const Shot2: React.FC<{ f: number }> = ({ f }) => {
  const cam = camAt(f);
  const lf = f - 172;
  const raise = easeOutCubic((lf - 26) / 36);
  return (
    <>
      <g transform={layerT(cam, 0.3)}>
        <Stars f={f} seed={502} count={26} h={300} />
      </g>
      <g transform={layerT(cam, 0.55)}>
        {/* house wall + plank seams — the wall runs off the top
            of the frame (a smoothed rect edge left mid-frame
            sags like cloth and strands the porch posts) */}
        <path d={roughRectPath(-30, 56, 960, 1100, 751, 3)} fill="#1c2c56" filter="url(#pcPaper)" />
        {[170, 330, 640, 800].map((lx, i) => (
          <line key={i} x1={lx} y1={250} x2={lx + (i % 2 ? 5 : -5)} y2={1140} stroke="rgba(2,6,22,0.35)" strokeWidth={4} />
        ))}
        {/* the warm window behind them */}
        <circle cx={452} cy={590} r={236} fill="url(#pcGlowAmber)" opacity={0.66} />
        <path d={roughPolyPath(318, 436, 268, 308, 755)} fill="#ffb84d" filter="url(#pcPaperSoft)" />
        <path d={roughPolyPath(318, 436, 268, 308, 756)} fill="none" stroke="#5d3a1e" strokeWidth={13} />
        <line x1={452} y1={436} x2={452} y2={744} stroke="#5d3a1e" strokeWidth={10} />
        <line x1={318} y1={590} x2={586} y2={590} stroke="#5d3a1e" strokeWidth={10} />
        {/* curtain edges inside the window */}
        <path d="M318,436 L378,436 C364,530 364,650 378,744 L318,744 Z" fill="#7a2e35" opacity={0.85} />
        <path d="M586,436 L526,436 C540,530 540,650 526,744 L586,744 Z" fill="#7a2e35" opacity={0.85} />
        {/* hanging lantern, right */}
        <line x1={706} y1={110} x2={706} y2={330} stroke="#0c0f22" strokeWidth={5} />
        <circle cx={706} cy={392} r={86} fill="url(#pcGlowAmber)" opacity={0.8} />
        <path d="M678,336 L734,336 L726,404 L686,404 Z" fill="#2c1c10" filter="url(#pcPaperSoft)" />
        <rect x={690} y={352} width={32} height={38} rx={5} fill="#ffcf7d" />
      </g>
      <g transform={layerT(cam, 0.8)}>
        {/* porch posts + floor */}
        <path d={roughRectPath(112, 36, 30, 1080, 761, 2)} fill="url(#pcWood)" />
        <path d={roughRectPath(758, 36, 30, 1080, 762, 2)} fill="url(#pcWood)" />
        <path d={hillPath(-30, 930, 1092, 1480, 763, 8)} fill={PAL.ground} filter="url(#pcPaperSoft)" />
        {[1150, 1216, 1290, 1372].map((ly, i) => (
          <line key={i} x1={-20} y1={ly} x2={920} y2={ly - 6} stroke="rgba(2,6,22,0.4)" strokeWidth={5} />
        ))}
        <Fireflies f={f} seed={802} count={5} x={120} y={800} w={660} h={300} dim={0.8} />
      </g>
      <g transform={layerT(cam, 1.0)}>
        <ContactShadow cx={330} cy={1140} rx={86} />
        <ContactShadow cx={548} cy={1140} rx={80} />
        <PaperGrandmother x={330} y={1132} scale={1.16} f={f} raise={raise} />
        <PaperBoy x={548} y={1132} scale={1.09} f={f} bucketSway={Math.sin(f * 0.05) * 1.6} />
      </g>
      <g transform={layerT(cam, 1.3)}>
        <path d={blobPath(24, 1450, 120, 771)} fill={PAL.silhouette} />
        <path d={blobPath(892, 1458, 128, 772)} fill={PAL.silhouette} />
        <GrassStrip f={f} x0={-20} x1={920} y={1436} seed={773} count={40} hMax={48} tone="#203a6e" />
      </g>
    </>
  );
};

// ---------------- S3: the boy walks to the well, alone ----------------
const Shot3: React.FC<{ f: number }> = ({ f }) => {
  const cam = camAt(f);
  const lf = f - 319;
  const walkPhase = lf * 0.17;
  const stones = scatter(830, 9, 330, 570, 1080, 1420);
  return (
    <>
      <g transform={layerT(cam, 0.25)}>
        <Stars f={f} seed={503} count={56} />
        <RingMoon cx={450} cy={428} r={163} f={f} seed={61} />
      </g>
      <g transform={layerT(cam, 0.5)}>
        <path d={hillPath(-30, 930, 996, 1480, 811, 20)} fill={PAL.hillFar} filter="url(#pcPaperSoft)" />
        {S3_TREES_FAR.map((t, i) => <TreeBySpec key={i} t={t} />)}
      </g>
      <g transform={layerT(cam, 0.8)}>
        <path d={hillPath(-30, 930, 1042, 1480, 812, 10)} fill={PAL.groundFar} filter="url(#pcPaperSoft)" />
        {/* the path, winding down from the horizon */}
        <path d="M408,1010 C430,1130 396,1260 356,1480 L560,1480 C520,1270 486,1136 492,1010 Z"
          fill="url(#pcPath)" filter="url(#pcPaperSoft)" opacity={0.95} />
        {stones.map((s, i) => (
          <ellipse key={i} cx={s.x} cy={s.y} rx={s.r * 0.5} ry={s.r * 0.2} fill="#26355f" opacity={0.8} />
        ))}
        {S3_TREES_MID.map((t, i) => <TreeBySpec key={i} t={t} />)}
        <Fireflies f={f} seed={803} count={12} x={110} y={780} w={680} h={400} />
      </g>
      <g transform={layerT(cam, 1.0)}>
        <ContactShadow cx={450} cy={1196} rx={92} opacity={0.5} />
        <PaperBoy x={450} y={1184} scale={1.5} f={f} walkPhase={walkPhase}
          bucketSway={Math.sin(walkPhase - 0.7) * 8} />
      </g>
      <g transform={layerT(cam, 1.35)}>
        {S3_TREES_NEAR.map((t, i) => <TreeBySpec key={i} t={t} />)}
        <GrassStrip f={f} x0={-20} x1={920} y={1436} seed={833} count={54} hMax={60} tone="#203a6e" />
      </g>
    </>
  );
};

// ---------------- S4: lowering the rope into the black ----------------
const Shot4: React.FC<{ f: number }> = ({ f }) => {
  const cam = camAt(f);
  const lf = f - 479;
  const lower = easeInOut((lf - 6) / 44);
  // rope end (bucket top) travels local -152 → +20: it sinks
  // just into the black mouth and no further — a longer rope
  // pokes out BELOW the well body (first stillgate round).
  const ropeLen = 40 + lower * 172;
  const creakT = lf - (SFX.ropeCreak - 479);
  const sway = Math.sin(f * 0.03) * 0.8
    + (creakT > 0 ? Math.sin(creakT * 0.85) * 2.3 * Math.max(0, 1 - creakT / 28) : 0);
  const bucketFade = clamp01((lf - 38) / 12);
  const rippleT = clamp01((lf - (SFX.waterPlip - 479)) / 46);
  const gripY = 556 + lower * 38;
  return (
    <>
      <g transform={layerT(cam, 0.25)}>
        <Stars f={f} seed={504} count={30} h={420} />
        <RingMoon cx={782} cy={196} r={58} f={f} seed={66} />
      </g>
      <g transform={layerT(cam, 0.65)}>
        <path d={blobPath(96, 760, 190, 841)} fill={PAL.treeMid} />
        <path d={blobPath(828, 720, 200, 842)} fill={PAL.treeMid} />
        <path d={hillPath(-30, 930, 1128, 1480, 843, 9)} fill={PAL.groundNear} filter="url(#pcPaperSoft)" />
        <Fireflies f={f} seed={804} count={6} x={110} y={560} w={680} h={300} dim={0.85} />
      </g>
      <g transform={layerT(cam, 1.0)}>
        <PaperWell x={450} y={902} scale={2.05} ropeLen={ropeLen} sway={sway}
          bucketFade={bucketFade} dark={0.45} pulleyAngle={lower * 130} />
        {rippleT > 0 && rippleT < 1 && <RippleRings cx={450} cy={908} t={rippleT} />}
        <RopeHands cx={450} gripY={gripY} sway={sway} />
      </g>
      <g transform={layerT(cam, 1.3)}>
        <path d={blobPath(16, 1466, 132, 851)} fill={PAL.silhouette} />
        <path d={blobPath(896, 1472, 138, 852)} fill={PAL.silhouette} />
        <GrassStrip f={f} x0={-20} x1={920} y={1432} seed={853} count={48} hMax={54} tone="#203a6e" />
      </g>
    </>
  );
};

// ---------------- S5: he looks back — nobody there ----------------
const Shot5: React.FC<{ f: number }> = ({ f }) => {
  const cam = camAt(f);
  const lf = f - 632;
  const turn = smooth((lf - 8) / 22);
  const swellT = lf - (SFX.lowSwell - 632);
  const fliesDim = 1 - 0.75 * smooth(swellT / 26);
  const tremble = turn > 0.9 ? Math.sin(f * 0.55) * 1.1 : 0;
  return (
    <>
      <g transform={layerT(cam, 0.25)}>
        <Stars f={f} seed={505} count={54} />
        <RingMoon cx={212} cy={298} r={104} f={f} seed={71} />
      </g>
      <g transform={layerT(cam, 0.5)}>
        <path d={hillPath(-30, 930, 1006, 1480, 861, 18)} fill={PAL.hillFar} filter="url(#pcPaperSoft)" />
        {S5_TREES_FAR.map((t, i) => <TreeBySpec key={i} t={t} />)}
      </g>
      <g transform={layerT(cam, 0.8)}>
        <path d={hillPath(-30, 930, 1064, 1480, 862, 10)} fill={PAL.groundFar} filter="url(#pcPaperSoft)" />
        {/* the empty path stretching away behind him */}
        <path d="M560,1016 C620,1130 660,1270 668,1480 L892,1480 C830,1280 720,1120 618,1016 Z"
          fill="url(#pcPath)" filter="url(#pcPaperSoft)" opacity={0.95} />
        <PaperTree x={452} y={1122} h={238} seed={863} tone={PAL.treeMid} />
        <Fireflies f={f} seed={805} count={10} x={360} y={740} w={480} h={380} dim={Math.max(0.15, fliesDim)} />
      </g>
      <g transform={layerT(cam, 1.0)}>
        <ContactShadow cx={298} cy={1224} rx={98} opacity={0.5} />
        <g transform={`rotate(${turn * -3.5} 298 1210)`}>
          <PaperBoy x={298} y={1212} scale={1.38} f={f} headTurn={turn}
            bucketSway={tremble + Math.sin(f * 0.05) * 1.2} />
        </g>
      </g>
      <g transform={layerT(cam, 1.35)}>
        {S5_TREES_NEAR.map((t, i) => <TreeBySpec key={i} t={t} />)}
        <GrassStrip f={f} x0={-20} x1={920} y={1436} seed={873} count={50} hMax={58} tone="#203a6e" />
      </g>
    </>
  );
};

// ---------------- S6: the well alone at midnight ----------------
const Shot6: React.FC<{ f: number }> = ({ f }) => {
  const cam = camAt(f);
  const lf = f - 806;
  const wind = easeInOut((lf - 84) / 106);
  const wind2 = easeInOut((lf - 98) / 112);
  const settle = 1 - 0.4 * smooth((lf - 224) / 32);
  const sway = Math.sin(lf * 0.055) * (1.1 + wind * 2.8) * settle;
  return (
    <>
      <g transform={layerT(cam, 0.25)}>
        <Stars f={f} seed={506} count={64} />
        <RingMoon cx={646} cy={262} r={92} f={f} seed={81} />
      </g>
      <g transform={layerT(cam, 0.5)}>
        <path d={hillPath(-30, 930, 922, 1480, 881, 26)} fill={PAL.hillFar} filter="url(#pcPaperSoft)" />
        <g opacity={0.72}>
          {S1_HOUSES_FAR.map((h, i) => <PaperHouse key={i} {...h} roof="#0a1730" shadow={4} lit={i === 1 ? 1 : 0} />)}
        </g>
      </g>
      <g transform={layerT(cam, 0.8)}>
        <path d={hillPath(-30, 930, 1082, 1480, 882, 10)} fill={PAL.groundFar} filter="url(#pcPaperSoft)" />
        <PaperTree x={118} y={1096} h={246} seed={883} tone={PAL.treeMid} />
        <PaperTree x={796} y={1100} h={262} seed={884} tone={PAL.treeMid} />
        <Fireflies f={f} seed={806} count={10} x={110} y={700} w={680} h={360} />
      </g>
      <g transform={layerT(cam, 1.0)}>
        <path d={hillPath(-30, 930, 1210, 1480, 885, 8)} fill={PAL.ground} filter="url(#pcPaperSoft)" />
        <path d="M368,1480 L438,1170 L500,1170 L620,1480 Z" fill="url(#pcPath)" opacity={0.8} filter="url(#pcPaperSoft)" />
        <ContactShadow cx={450} cy={1296} rx={186} />
        <PaperWell x={450} y={1108} scale={1.12} ropeLen={98 - wind2 * 30}
          sway={sway} pulleyAngle={wind * 55} dark={0.3} />
        <GrassStrip f={f} x0={70} x1={330} y={1318} seed={886} count={18} hMax={38} />
        <GrassStrip f={f} x0={580} x1={850} y={1324} seed={887} count={18} hMax={38} />
      </g>
      <g transform={layerT(cam, 1.35)}>
        <path d={blobPath(30, 1464, 128, 891)} fill={PAL.silhouette} />
        <path d={blobPath(884, 1470, 136, 892)} fill={PAL.silhouette} />
        <GrassStrip f={f} x0={-20} x1={920} y={1430} seed={893} count={56} hMax={60} tone="#203a6e" />
      </g>
    </>
  );
};

const SHOT_COMPONENTS: Record<number, React.FC<{ f: number }>> = {
  1: Shot1, 2: Shot2, 3: Shot3, 4: Shot4, 5: Shot5, 6: Shot6,
};

export const PapercutVideo: React.FC = () => {
  const f = useCurrentFrame();
  const fontReady = useFont();
  if (!fontReady) return null;
  const shot = shotAt(f);
  const Shot = SHOT_COMPONENTS[shot.id];
  // S5 tension: the vignette closes in on the low swell.
  const lf5 = f - 632;
  const swellDark = shot.id === 5 ? 0.34 * smooth((lf5 - (SFX.lowSwell - 632)) / 30) * (1 - smooth((lf5 - 168) / 6)) : 0;
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: `linear-gradient(180deg, ${PAL.skyTop} 0%, ${PAL.skyMid} 52%, ${PAL.skyLow} 100%)` }}>
      <svg width={900} height={1480} viewBox="0 0 900 1480"
        style={{ position: "absolute", left: -90, top: -100 }}>
        <PaperDefs />
        <Shot f={f} />
      </svg>
      {/* vignette */}
      <div style={{
        position: "absolute", inset: 0, pointerEvents: "none",
        background: "radial-gradient(ellipse at 50% 42%, rgba(2,5,18,0) 52%, rgba(2,5,18,0.52) 100%)",
      }} />
      {swellDark > 0 && (
        <div style={{
          position: "absolute", inset: 0, pointerEvents: "none", opacity: swellDark,
          background: "radial-gradient(ellipse at 50% 46%, rgba(1,3,12,0) 30%, rgba(1,3,12,0.9) 100%)",
        }} />
      )}
      {/* FIKSI watermark — the reference's mark, present throughout */}
      <div style={{
        position: "absolute", top: 30, left: 28, pointerEvents: "none",
        fontFamily: "'Baloo 2', sans-serif", fontWeight: 700, fontSize: 21,
        letterSpacing: 5, color: "rgba(232,236,247,0.58)",
      }}>
        FIKSI
      </div>
    </AbsoluteFill>
  );
};
