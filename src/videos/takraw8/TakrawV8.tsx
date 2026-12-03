import React from "react";
import {
  AbsoluteFill, Img, staticFile, useCurrentFrame,
  delayRender, continueRender,
} from "remotion";
import {
  SPR, FEET_Y, PLAT, NET_X, NET_TOP, NET_BOTTOM, NET_LEFT, NET_RIGHT, JAKA_SCALE, JALU_SCALE,
  animFrame, realFrame, sampleTrack, JAKA_KEYS, JALU_KEYS, ballAt, camAt, shakeAt,
  healthAt, rallyAt, scoreAt, CAPTIONS, SKILL1, SKILL2,
  clamp01, lerp, smooth, easeOutCubic, easeOutBack,
  type PoseState,
} from "./story";

const FONT = "Baloo2Takraw8";
const FONT_CSS = "Baloo 2, 'Baloo2Takraw8', sans-serif";
const handle = delayRender("font-takraw8");
if (typeof document !== "undefined") {
  const ff = new FontFace(FONT, `url(${staticFile("fonts/baloo2-700.woff2")})`);
  ff.load().then(() => {
    (document as any).fonts.add(ff);
    continueRender(handle);
  }).catch(() => continueRender(handle));
} else {
  continueRender(handle);
}

// ---------------- sprite helpers ----------------------------------
const Spr: React.FC<{
  name: string; h: number; cx: number; bottom: number;
  flip?: boolean; rot?: number; opacity?: number; blur?: number;
}> = ({ name, h, cx, bottom, flip, rot = 0, opacity = 1, blur }) => {
  const [w0, h0] = SPR[name];
  const w = (h / h0) * w0;
  return (
    <Img src={staticFile(`takraw2/${name}.png`)} style={{
      position: "absolute", width: w, height: h,
      left: cx - w / 2, top: bottom - h, opacity,
      transform: `${flip ? "scaleX(-1) " : ""}rotate(${rot}deg)`,
      transformOrigin: "50% 100%",
      filter: blur ? `blur(${blur}px)` : undefined,
    }} />
  );
};

const SprC: React.FC<{
  name: string; w: number; cx: number; cy: number;
  flip?: boolean; rot?: number; opacity?: number;
}> = ({ name, w, cx, cy, flip, rot = 0, opacity = 1 }) => {
  const [w0, h0] = SPR[name];
  const h = (w / w0) * h0;
  return (
    <Img src={staticFile(`takraw2/${name}.png`)} style={{
      position: "absolute", width: w, height: h,
      left: cx - w / 2, top: cy - h / 2, opacity,
      transform: `${flip ? "scaleX(-1) " : ""}rotate(${rot}deg)`,
    }} />
  );
};

const Shadow: React.FC<{ cx: number; w: number; opacity: number }> = ({ cx, w, opacity }) => (
  <div style={{
    position: "absolute", left: cx - w / 2, top: FEET_Y + 4,
    width: w, height: w * 0.16, borderRadius: "50%",
    background: "rgba(43,32,16,0.55)", filter: "blur(3px)", opacity,
  }} />
);

// ---------------- actor (scale-locked) -----------------------------
// v6 (fix 4): the whole stage group rides 80 px higher; the
// platform's stone face is extended downward (apron, in the main
// component), so the empty green band below the platform shrinks
// to a thin strip above the bottom HUD.
const STAGE_DY = -80;

const Actor: React.FC<{ st: PoseState; scale: number; flip?: boolean; bob: number }> =
  ({ st, scale, flip, bob }) => {
    const [w0, h0] = SPR[st.pose];
    const h = h0 * scale * st.squash;
    const w = w0 * scale * (1 + (1 - st.squash) * 0.6);
    return (
      <Img src={staticFile(`takraw2/${st.pose}.png`)} style={{
        position: "absolute", width: w, height: h,
        left: st.x - w / 2, top: st.y + bob - h,
        transform: `${flip ? "scaleX(-1) " : ""}rotate(${st.rot}deg)`,
        transformOrigin: "50% 100%",
      }} />
    );
  };

// ---------------- contact smear (v6, fix 2b) ----------------------
// A fake in-between: the strike sprite stretched along the strike
// (x1.12 / y0.92) and offset into the swing, at low opacity. It is
// keyed on REAL frames in the main component (exactly 2 frames at
// the contact) so the hit-stop freeze itself stays clean.
// v7 (fix 4): the SPIKE smear is DROPPED entirely — warm-tinted at
// 0.18 it still read as a grey smudge above the gate in the
// full-res contact still, so the rotation sweep carries the
// motion alone. Only the TIP smear remains (never flagged).
const Smear: React.FC<{
  st: PoseState; scale: number; flip?: boolean; dx: number; dy: number; op?: number;
}> = ({ st, scale, flip, dx, dy, op = 0.35 }) => {
  const [w0, h0] = SPR[st.pose];
  const h = h0 * scale * 0.92;
  const w = w0 * scale * 1.12;
  return (
    <Img src={staticFile(`takraw2/${st.pose}.png`)} style={{
      position: "absolute", width: w, height: h,
      left: st.x + dx - w / 2, top: st.y + dy - h,
      transform: `${flip ? "scaleX(-1) " : ""}rotate(${st.rot}deg)`,
      transformOrigin: "50% 100%", opacity: op,
    }} />
  );
};

// ---------------- backdrop: sky, sun, DRIFTING clouds, hills ------
const Cloud: React.FC<{ x: number; y: number; s: number; o?: number }> = ({ x, y, s, o = 0.9 }) => (
  <div style={{ position: "absolute", left: x, top: y, opacity: o }}>
    <div style={{ position: "absolute", width: 120 * s, height: 44 * s, borderRadius: 999, background: "#ffffff" }} />
    <div style={{ position: "absolute", left: 26 * s, top: -20 * s, width: 66 * s, height: 66 * s, borderRadius: "50%", background: "#ffffff" }} />
    <div style={{ position: "absolute", left: 62 * s, top: -10 * s, width: 48 * s, height: 48 * s, borderRadius: "50%", background: "#ffffff" }} />
  </div>
);

const Backdrop: React.FC<{ ef: number }> = ({ ef }) => (
  <AbsoluteFill style={{
    background: "linear-gradient(180deg, #6fb6ec 0%, #9fd0f4 30%, #d8ecfb 58%, #fdeeda 82%, #f7e3c2 100%)",
    overflow: "hidden",
  }}>
    <div style={{
      position: "absolute", left: 468, top: 150, width: 150, height: 150, borderRadius: "50%",
      background: "radial-gradient(circle, rgba(255,244,200,0.95) 0%, rgba(255,226,150,0.55) 45%, rgba(255,226,150,0) 72%)",
    }} />
    <div style={{
      position: "absolute", left: 508, top: 190, width: 70, height: 70, borderRadius: "50%",
      background: "#fff3c4",
    }} />
    {/* clouds drift slowly to the right, each at its own rate */}
    <Cloud x={-30 + ef * 0.30} y={205} s={1.05} />
    <Cloud x={400 + ef * 0.18} y={330} s={0.8} o={0.8} />
    <Cloud x={110 + ef * 0.42} y={430} s={0.62} o={0.7} />
    <Cloud x={560 + ef * 0.24} y={120} s={0.55} o={0.65} />
    <div style={{
      position: "absolute", left: -160, top: 800, width: 620, height: 300, borderRadius: "50%",
      background: "#a9c6de",
    }} />
    <div style={{
      position: "absolute", left: 330, top: 845, width: 560, height: 260, borderRadius: "50%",
      background: "#97b8d2",
    }} />
    <div style={{
      position: "absolute", left: 0, top: 720, width: 720, height: 280,
      background: "linear-gradient(180deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.18) 48%, rgba(255,255,255,0) 100%)",
    }} />
    <div style={{
      position: "absolute", left: 0, top: 905, width: 720, height: 295,
      background: "linear-gradient(180deg, #b7cf9e 0%, #93b57e 55%, #7ea56a 100%)",
    }} />
  </AbsoluteFill>
);

// ---------------- birds: two distant crossings ---------------------
// v7 (fix 5): REDRAWN as an SVG silhouette with a TWO-FRAME wing
// flap (wings-up / wings-down swapped every 4 frames). v6's
// div-based bird — three rounded bars — read as a dark dash of
// dirt on the sky no matter its size; a real silhouette with a
// flapping wing shape reads as a bird at a glance. Darker fill,
// and the flight paths are shifted so they never cross the sun
// disc (bird 1 lower + earlier, bird 2 higher). ~3 s crossings,
// high in the sky, never near the fighters. Own layer (~0.3).
const Bird: React.FC<{ ef: number; f0: number; f1: number; y: number; dir: 1 | -1; ph: number }> =
  ({ ef, f0, f1, y, dir, ph }) => {
    if (ef < f0 || ef > f1) return null;
    const p = (ef - f0) / (f1 - f0);
    const x = dir === 1 ? lerp(-80, 810, p) : lerp(800, -90, p);
    const yy = y + Math.sin(p * Math.PI * 3 + ph) * 7;
    const up = Math.floor(ef / 4) % 2 === 0;
    const FILL = "#22303e";
    return (
      <div style={{
        position: "absolute", left: x, top: yy, width: 56, height: 32, opacity: 0.88,
        transform: dir === 1 ? undefined : "scaleX(-1)",
      }}>
        <svg width={56} height={32} viewBox="0 0 56 32">
          {/* tail fan */}
          <path d="M18 16 L5 11 L8 16 L5 21 Z" fill={FILL} />
          {/* wings — two-frame flap */}
          {up ? (
            <>
              <path d="M28 13 L1 1 L5 11 L20 11 L28 8 Z" fill={FILL} />
              <path d="M28 13 L55 1 L51 11 L36 11 L28 8 Z" fill={FILL} />
            </>
          ) : (
            <>
              <path d="M28 19 L1 31 L5 21 L20 21 L28 24 Z" fill={FILL} />
              <path d="M28 19 L55 31 L51 21 L36 21 L28 24 Z" fill={FILL} />
            </>
          )}
          {/* body + head (head toward +x; the wrapper flips for dir -1) */}
          <ellipse cx={28} cy={16} rx={11.5} ry={4.4} fill={FILL} />
          <circle cx={38.5} cy={14.2} r={3.6} fill={FILL} />
        </svg>
      </div>
    );
  };

// ---------------- court markings + procedural net ------------------
// Drawn on the deck plane (court layer). The marked court runs
// x 16..704 (13.4 m); centre line under the net; a service circle
// at each tekong spot, 63% of the half-depth from the net — where
// the servers actually stand.
const CourtMarkings: React.FC = () => (
  <svg width={720} height={1280} style={{ position: "absolute", left: 0, top: 0 }}>
    <polygon points="354,896 366,896 370,970 350,970" fill="#ffffff" opacity={0.30} />
    <polygon points="12,896 24,896 28,970 8,970" fill="#ffffff" opacity={0.26} />
    <polygon points="696,896 708,896 712,970 692,970" fill="#ffffff" opacity={0.26} />
    <ellipse cx={142} cy={950} rx={30} ry={10} fill="none" stroke="#ffffff" strokeWidth={3} opacity={0.5} />
    <ellipse cx={578} cy={950} rx={30} ry={10} fill="none" stroke="#ffffff" strokeWidth={3} opacity={0.5} />
    <circle cx={142} cy={950} r={3.5} fill="#ffffff" opacity={0.5} />
    <circle cx={578} cy={950} r={3.5} fill="#ffffff" opacity={0.5} />
  </svg>
);

// Procedural net at the REAL height: top tape at NET_TOP = 696 =
// 0.88 x the 300 px player; mesh band ~0.76 m.
// v8 (fix 1): the net is now a SUBSTANTIAL DIVIDER — the panel is
// widened to NET_LEFT..NET_RIGHT (+-120 px around the plane) with
// the posts at its edges, a thick white top tape and a finer mesh,
// so in every shot the two halves read as separated courts and the
// mesh is visibly between the fighters at the net contacts.
const Net: React.FC = () => (
  <svg width={720} height={1280} style={{ position: "absolute", left: 0, top: 0 }}>
    <defs>
      <pattern id="netmesh8" width={10} height={9} patternUnits="userSpaceOnUse">
        <path d="M10 0H0V9" fill="none" stroke="rgba(255,255,255,0.62)" strokeWidth={1.3} />
      </pattern>
    </defs>
    <rect x={NET_LEFT} y={NET_TOP + 14} width={NET_RIGHT - NET_LEFT} height={NET_BOTTOM - NET_TOP - 14} fill="rgba(190,220,245,0.13)" />
    <rect x={NET_LEFT} y={NET_TOP + 14} width={NET_RIGHT - NET_LEFT} height={NET_BOTTOM - NET_TOP - 14} fill="url(#netmesh8)" />
    {/* thick white top tape spanning the whole panel */}
    <rect x={NET_LEFT - 4} y={NET_TOP - 3} width={NET_RIGHT - NET_LEFT + 8} height={17} rx={4} fill="#f7f7f7" stroke="rgba(20,20,20,0.2)" strokeWidth={1.5} />
    {/* red centre mark on the tape — the divider's middle */}
    <rect x={NET_X - 3} y={NET_TOP - 3} width={6} height={17} fill="#e33f3f" opacity={0.85} />
    <rect x={NET_LEFT} y={NET_BOTTOM - 5} width={NET_RIGHT - NET_LEFT} height={8} rx={2} fill="rgba(247,247,247,0.9)" />
    {/* posts at the panel edges */}
    <rect x={NET_LEFT - 5} y={NET_TOP - 16} width={11} height={280} rx={4} fill="#6b4a2f" />
    <rect x={NET_RIGHT - 6} y={NET_TOP - 16} width={11} height={280} rx={4} fill="#6b4a2f" />
    <circle cx={NET_LEFT + 0.5} cy={NET_TOP - 16} r={6.5} fill="#54381f" />
    <circle cx={NET_RIGHT - 0.5} cy={NET_TOP - 16} r={6.5} fill="#54381f" />
  </svg>
);

// ---------------- FX beats (ANIM frames) ---------------------------
// v4's hit recipe, re-aimed at the v5 rally. Bursts start 1 f
// BEFORE their contact so they are up during the hit-stop freeze.
// Soft touches (receive/set/tip) get puffs and small stars only.
// NEW in v5: dust on every RETREAT and ADVANCE dash — the
// positional variety must read in the feet, not just the map.
type FxEv = {
  n: string; f0: number; f1: number; x: number; y: number;
  w0: number; w1: number; dx?: number; dy?: number; rot?: number; flip?: boolean;
  behind?: boolean; // v7 (fix 1): render BEHIND actors + ball
};
const FX: FxEv[] = [
  // SERVE (contact A16): hard flat kick — medium burst, no fire
  { n: "fx_dust_flat", f0: 14, f1: 21, x: 185, y: 956, w0: 40, w1: 80 },
  { n: "fx_swoosh", f0: 13, f1: 19, x: 308, y: 712, w0: 100, w1: 190, rot: -12 },
  { n: "fx_star", f0: 15, f1: 21, x: 302, y: 721, w0: 55, w1: 150 },
  { n: "fx_spark", f0: 15, f1: 20, x: 310, y: 715, w0: 45, w1: 95 },
  // RECEIVE (A30, deep): cushion — puffs only
  { n: "fx_dust_round", f0: 29, f1: 38, x: 540, y: 908, w0: 45, w1: 85 },
  { n: "fx_dust_flat", f0: 30, f1: 38, x: 558, y: 954, w0: 40, w1: 75 },
  // Jalu advance + SET 1 (A44, from mid court)
  { n: "fx_dust_flat", f0: 40, f1: 47, x: 505, y: 956, w0: 36, w1: 70 },
  { n: "fx_dust_flat", f0: 43, f1: 50, x: 462, y: 956, w0: 36, w1: 70 },
  { n: "fx_dust_round", f0: 43, f1: 50, x: 462, y: 884, w0: 40, w1: 75 },
  // SKILL 1 activation (A78): ring only. v7 (fix 2): the big
  // activation SPARK is DELETED — in v6 it sat at the net post
  // for the whole wind-up and read as a random explosion ~9 f
  // before contact. Anticipation is now a small glow tracking
  // Jalu's striking foot (FootGlow, anim 92-100, in the TSX).
  { n: "fx_shockwave", f0: 78, f1: 86, x: 445, y: 720, w0: 60, w1: 190 },
  // the ROTATION SWEEP (A95-100): a diagonal swoosh tracing the foot arc
  { n: "fx_swoosh", f0: 95, f1: 101, x: 435, y: 585, w0: 130, w1: 225, rot: 35 },
  // ROLL SPIKE contact (A100): the full stack — v6 ball hangs at (402,572).
  // v7 (fix 1): star shrunk to 0.7x and star + shockwave render
  // BEHIND the actors/ball, so the foot is seen touching the ball
  // (in v6 the 330 px star swallowed both). Spark stays in front.
  { n: "fx_star", f0: 99, f1: 106, x: 402, y: 572, w0: 70, w1: 231, behind: true },
  { n: "fx_shockwave", f0: 99, f1: 105, x: 402, y: 572, w0: 50, w1: 175, behind: true },
  { n: "fx_spark", f0: 99, f1: 104, x: 406, y: 564, w0: 60, w1: 140 },
  { n: "fx_feathers", f0: 99, f1: 116, x: 420, y: 590, w0: 90, w1: 150, dx: 26, dy: 44 },
  { n: "fx_dust_flat", f0: 123, f1: 132, x: 486, y: 954, w0: 55, w1: 110 }, // Jalu landing (v8: at 2.46 m, clear of the divider)
  { n: "fx_dust_flat", f0: 129, f1: 136, x: 490, y: 956, w0: 36, w1: 70 }, // Jalu RECOVERY step to home base (fix 3)
  // DIG (contact A118, mid/back court)
  { n: "fx_swoosh", f0: 110, f1: 118, x: 285, y: 850, w0: 80, w1: 140, rot: 28 },
  { n: "fx_star", f0: 117, f1: 123, x: 245, y: 872, w0: 70, w1: 195 },
  { n: "fx_spark", f0: 117, f1: 121, x: 251, y: 864, w0: 50, w1: 105 },
  { n: "fx_dust_round", f0: 117, f1: 127, x: 240, y: 898, w0: 55, w1: 105 },
  { n: "fx_dust_flat", f0: 118, f1: 129, x: 190, y: 954, w0: 70, w1: 150 }, // the slide
  // Jaka scramble + RETREAT deep (A126-140)
  { n: "fx_dust_flat", f0: 128, f1: 135, x: 205, y: 956, w0: 38, w1: 74 },
  { n: "fx_dust_flat", f0: 134, f1: 141, x: 168, y: 956, w0: 38, w1: 74 },
  // DEEP RETURN strike (A140, from 4.3 m): a launch, not a net hit
  { n: "fx_swoosh", f0: 137, f1: 145, x: 185, y: 628, w0: 110, w1: 200, rot: -18 },
  { n: "fx_star", f0: 139, f1: 145, x: 170, y: 644, w0: 60, w1: 160 },
  { n: "fx_dust_flat", f0: 139, f1: 146, x: 140, y: 956, w0: 45, w1: 90 },
  // Jalu RUN-BACK (fix 2, A150-172): he turns at home base and
  // sprints to his back line under the lob — dust at each stride
  { n: "fx_dust_flat", f0: 151, f1: 158, x: 522, y: 956, w0: 38, w1: 74 },
  { n: "fx_dust_flat", f0: 159, f1: 166, x: 568, y: 956, w0: 38, w1: 74 },
  { n: "fx_dust_flat", f0: 167, f1: 174, x: 612, y: 956, w0: 38, w1: 74 },
  // DEEP RECEIVE (A176, at the back line): cushion — puffs only
  { n: "fx_dust_round", f0: 175, f1: 184, x: 640, y: 890, w0: 45, w1: 85 },
  { n: "fx_dust_flat", f0: 176, f1: 184, x: 636, y: 954, w0: 40, w1: 75 },
  // LONG SET (A186, from deep)
  { n: "fx_dust_round", f0: 185, f1: 192, x: 618, y: 700, w0: 40, w1: 75 },
  { n: "fx_dust_flat", f0: 185, f1: 192, x: 630, y: 956, w0: 36, w1: 70 },
  // Jaka ADVANCE to home (A158-172) + Jalu ADVANCE (A192-203)
  { n: "fx_dust_flat", f0: 159, f1: 166, x: 192, y: 956, w0: 38, w1: 74 },
  { n: "fx_dust_flat", f0: 167, f1: 174, x: 226, y: 956, w0: 38, w1: 74 },
  { n: "fx_dust_flat", f0: 192, f1: 199, x: 560, y: 956, w0: 38, w1: 74 },
  { n: "fx_dust_flat", f0: 198, f1: 205, x: 518, y: 956, w0: 38, w1: 74 },
  // SKILL 2 activation (A192): aura + ring at Jaka's load spot
  // (grin chip is screen-space, TSX)
  { n: "fx_spark", f0: 192, f1: 208, x: 272, y: 700, w0: 100, w1: 190 },
  { n: "fx_shockwave", f0: 192, f1: 199, x: 272, y: 720, w0: 50, w1: 150 },
  { n: "fx_swoosh", f0: 202, f1: 208, x: 345, y: 585, w0: 120, w1: 215, rot: -22 }, // the big wind-up
  // TIP (A208): v7 (fix 3) carried forward — the burst sits at
  // the actual foot-ball contact point, small: a tip is a soft
  // touch. v8: the contact is at the tape over the divider,
  // (368,580); the mesh stays visible between the two bodies.
  { n: "fx_star", f0: 207, f1: 212, x: 368, y: 580, w0: 26, w1: 64 },
  { n: "fx_spark", f0: 207, f1: 211, x: 368, y: 580, w0: 20, w1: 40 },
  { n: "fx_dust_flat", f0: 218, f1: 226, x: 252, y: 956, w0: 50, w1: 100 }, // Jaka landing
  // POINT bounce (A222) + CRASH (A226, on Jalu's own side)
  { n: "fx_dust_round", f0: 221, f1: 230, x: 400, y: 928, w0: 60, w1: 125 },
  { n: "fx_shockwave", f0: 221, f1: 227, x: 400, y: 934, w0: 40, w1: 115 },
  { n: "fx_dust_flat", f0: 225, f1: 236, x: 496, y: 954, w0: 80, w1: 175 },
  { n: "fx_dust_round", f0: 225, f1: 235, x: 496, y: 902, w0: 65, w1: 135 },
  { n: "fx_feathers", f0: 225, f1: 241, x: 506, y: 876, w0: 75, w1: 125, dx: 14, dy: 28 },
  { n: "fx_sweat", f0: 228, f1: 244, x: 486, y: 736, w0: 55, w1: 90, dy: 14 },
  // victory (AT HOME BASE, fix 3)
  { n: "fx_spark", f0: 232, f1: 241, x: 232, y: 560, w0: 50, w1: 100 },
  { n: "fx_confetti", f0: 232, f1: 250, x: 232, y: 596, w0: 170, w1: 270, dy: 56 },
];

const FxLayer: React.FC<{ ef: number; behind?: boolean }> = ({ ef, behind = false }) => (
  <>
    {FX.filter((e) => (e.behind ?? false) === behind && ef >= e.f0 && ef <= e.f1).map((e, i) => {
      const p = (ef - e.f0) / Math.max(1, e.f1 - e.f0);
      const op = Math.min(smooth(p / 0.15), smooth((1 - p) / 0.3)) *
        (e.n === "fx_confetti" ? Math.min(1, (e.f1 - ef) / 6 + 0.15) : 1);
      return (
        <SprC key={i} name={e.n} w={lerp(e.w0, e.w1, easeOutCubic(p))}
          cx={e.x + (e.dx ?? 0) * p} cy={e.y + (e.dy ?? 0) * p}
          rot={e.rot ?? 0} flip={e.flip} opacity={Math.max(0, Math.min(1, op))} />
      );
    })}
  </>
);

// ---------------- foot glow (v7, fix 2) ---------------------------
// Anticipation cue replacing the deleted activation starburst: a
// SMALL spark glow that TRACKS Jalu's striking foot through the
// roll-spike wind-up (anim 90-100). Anchors measured from the v6
// stills + story landmarks: in the jump pose his claws sit tucked
// at ~(508,736); at the A94 pose swap the striking foot is cocked
// at (497,564); it sweeps to the contact at (399,589) at A100.
// The 94->95 hop rides the pose swap itself (the foot teleports
// with the pose, so the glow does too).
const FootGlow: React.FC<{ ef: number }> = ({ ef }) => {
  if (ef < 90 || ef > 100) return null;
  const PTS: Array<[number, number, number, number]> = [
    // [anim, x, y, w]
    [90, 503, 724, 40],
    [94, 508, 736, 48],
    [95, 497, 564, 56],
    [100, 399, 589, 66],
  ];
  let x = PTS[0][1], y = PTS[0][2], w = PTS[0][3];
  for (let i = 0; i + 1 < PTS.length; i++) {
    const [f0, x0, y0, w0] = PTS[i];
    const [f1, x1, y1, w1] = PTS[i + 1];
    if (ef >= f0 && ef <= f1) {
      const p = (ef - f0) / Math.max(1, f1 - f0);
      x = lerp(x0, x1, p); y = lerp(y0, y1, p); w = lerp(w0, w1, p);
    }
  }
  if (ef >= PTS[PTS.length - 1][0]) { x = PTS[PTS.length - 1][1]; y = PTS[PTS.length - 1][2]; w = PTS[PTS.length - 1][3]; }
  const op = Math.min(smooth((ef - 90) / 2), smooth((100.6 - ef) / 1.2)) * 0.8;
  return <SprC name="fx_spark" w={w} cx={x} cy={y} opacity={Math.max(0, op)} />;
};

// ---------------- HUD (as v3) --------------------------------------
const HealthBar: React.FC<{
  name: string; pct: number; lvl: number; color: string; build: number; right?: boolean;
}> = ({ name, pct, lvl, color, build, right }) => (
  <div style={{ width: 252, transform: `scaleX(${build})`, transformOrigin: right ? "right" : "left" }}>
    <div style={{ display: "flex", justifyContent: right ? "flex-end" : "flex-start", marginBottom: 3 }}>
      <div style={{
        background: "#17233f", color: "#fff", fontFamily: FONT_CSS, fontWeight: 700,
        fontSize: 17, padding: "1px 10px", borderRadius: 7, letterSpacing: 0.6,
        display: "flex", gap: 7, alignItems: "center",
      }}>
        <span>{name}</span>
        <span style={{
          background: "#ffd23e", color: "#17233f", borderRadius: 5,
          fontSize: 12.5, padding: "0 6px", lineHeight: 1.5,
        }}>LVL {lvl}</span>
      </div>
    </div>
    <div style={{
      height: 17, borderRadius: 9, background: "rgba(10,16,32,0.72)",
      border: "2px solid rgba(255,255,255,0.85)", overflow: "hidden",
      display: "flex", justifyContent: right ? "flex-end" : "flex-start",
    }}>
      <div style={{ width: `${pct}%`, height: "100%", background: color, borderRadius: 7 }} />
    </div>
  </div>
);

const Portrait: React.FC<{ head: string; flip?: boolean }> = ({ head, flip }) => (
  <div style={{
    width: 62, height: 62, borderRadius: "50%", overflow: "hidden",
    border: "3px solid #fff", background: "#ffe9c9", flexShrink: 0,
    display: "flex", alignItems: "flex-start", justifyContent: "center",
  }}>
    <Img src={staticFile(`takraw2/${head}.png`)} style={{
      width: 58, height: 58, objectFit: "cover", objectPosition: "50% 12%",
      transform: flip ? "scaleX(-1)" : undefined,
    }} />
  </div>
);

const Chip: React.FC<{ head: string; label: string; x: number; y: number; p: number; flip?: boolean }> =
  ({ head, label, x, y, p, flip }) => (
    <div style={{
      position: "absolute", left: x - 36, top: y - 36,
      transform: `scale(${easeOutBack(p)})`, opacity: clamp01(p * 2),
      display: "flex", flexDirection: "column", alignItems: "center",
    }}>
      <div style={{
        width: 66, height: 66, borderRadius: "50%", overflow: "hidden",
        border: "3.5px solid #fff", background: "#ffe9c9",
        boxShadow: "0 4px 14px rgba(0,0,0,0.35)",
        display: "flex", alignItems: "flex-start", justifyContent: "center",
      }}>
        <Img src={staticFile(`takraw2/${head}.png`)} style={{
          width: 62, height: 62, objectFit: "cover", objectPosition: "50% 10%",
          transform: flip ? "scaleX(-1)" : undefined,
        }} />
      </div>
      <div style={{
        marginTop: 3, background: "#17233f", color: "#ffd23e", fontFamily: FONT_CSS,
        fontWeight: 700, fontSize: 13, padding: "0 8px", borderRadius: 6, letterSpacing: 1,
      }}>{label}</div>
    </div>
  );

// ---------------- main ---------------------------------------------
export const TakrawV8Video: React.FC = () => {
  const f = useCurrentFrame();
  const ef = animFrame(f);
  const cam = camAt(ef);
  const sh = shakeAt(ef);
  const layer = (p: number): React.CSSProperties => ({
    position: "absolute", inset: 0,
    transform: `translate(${cam.tx * p + sh.x * p}px, ${cam.ty * p + sh.y * p}px) scale(${1 + (cam.s - 1) * p})`,
    transformOrigin: "360px 830px",
  });

  const jaka = sampleTrack(JAKA_KEYS, ef);
  const jalu = sampleTrack(JALU_KEYS, ef);
  const ball = ballAt(ef);
  const ballName = ball.state === "fire" ? "fx_ball_fire" : ball.state === "energy" ? "fx_ball_energy" : "fx_ball";
  const ballW = ball.state === "fire" ? 140 : ball.state === "energy" ? 128 : 48; // v6 (fix 3): x1.25 everywhere
  const [bw0, bh0] = SPR[ballName];
  const ballH = (ballW / bw0) * bh0;

  const bobJ = jaka.pose.includes("stance") ? Math.sin(ef * 0.25) * 3
    : jaka.pose === "jaka_victory" ? -Math.abs(Math.sin(ef * 0.3)) * 8 : 0;
  const bobU = jalu.pose.includes("stance") ? Math.sin(ef * 0.25 + 1.4) * 3 : 0;

  const build = easeOutCubic((ef - 4) / 16);
  const titleP = easeOutBack((ef - 10) / 12);
  const hpJ = healthAt(ef, "jaka");
  const hpU = healthAt(ef, "jalu");
  const rally = rallyAt(ef);
  const [sJ, sU] = scoreAt(ef);
  const bannerP = easeOutBack((ef - 232) / 9);

  // skill activation flash (2-3 anim frames, super-style)
  const flash = Math.max(
    ef >= SKILL1 && ef <= SKILL1 + 3 ? 0.20 * (1 - (ef - SKILL1) / 3) : 0,
    ef >= SKILL2 && ef <= SKILL2 + 3 ? 0.20 * (1 - (ef - SKILL2) / 3) : 0,
  );

  // ball trail (v6, fix 3): the last ~6 ball positions drawn as
  // tapering, fading streaks on EVERY flight leg — warm orange
  // when the ball is moving fast, soft white when it is slow.
  // The ball must be findable in every flight still.
  const trail: React.ReactNode[] = [];
  {
    const bPrev = ballAt(ef - 3);
    const speed = Math.hypot(ball.x - bPrev.x, ball.y - bPrev.y) / 3;
    if (ball.leg >= 0 && speed > 2.5) {
      const hot = speed > 20;
      [3, 6, 9, 12, 15, 18].forEach((back, i) => {
        const g = ballAt(ef - back);
        if (g.leg !== ball.leg) return;
        const wdt = ballW * (0.95 - i * 0.13);
        trail.push(
          <div key={`tr${back}`} style={{
            position: "absolute", left: g.x - wdt / 2, top: g.y - (wdt * 0.72) / 2,
            width: wdt, height: wdt * 0.72, borderRadius: "50%",
            background: hot ? "#ff9632" : "#ffffff",
            opacity: 0.30 - i * 0.045, filter: "blur(1.5px)",
          }} />,
        );
      });
    }
  }

  // contact smear (fix 2b): exactly 2 REAL frames at the TIP
  // contact. (The spike smear was dropped in v7 — see Smear.)
  const tipHitR = realFrame(208);
  const smearTip = f === tipHitR || f === tipHitR + 1;

  return (
    <AbsoluteFill style={{ background: "#0b1226", overflow: "hidden" }}>
      {/* backdrop (parallax 0.15) */}
      <div style={layer(0.15)}><Backdrop ef={ef} /></div>

      {/* birds (parallax ~0.3, their own layer) */}
      <div style={layer(0.3)}>
        <Bird ef={ef} f0={24} f1={100} y={345} dir={1} ph={0} />
        <Bird ef={ef} f0={150} f1={238} y={128} dir={-1} ph={2.1} />
      </div>

      {/* midground (parallax 0.50) — rides with the stage (fix 4) */}
      <div style={layer(0.5)}>
        <div style={{ position: "absolute", inset: 0, transform: `translateY(${STAGE_DY}px)` }}>
          <Spr name="tree" h={400} cx={30} bottom={912} />
          <Spr name="arch" h={410} cx={235} bottom={905} />
          <Spr name="pillar_broken" h={300} cx={575} bottom={898} />
          <Spr name="pillar_tall" h={520} cx={655} bottom={905} />
          <Spr name="rock_stack" h={170} cx={706} bottom={895} />
        </div>
      </div>

      {/* court + fighters (parallax 1.0) — rides with the stage (fix 4) */}
      <div style={layer(1)}>
        <div style={{ position: "absolute", inset: 0, transform: `translateY(${STAGE_DY}px)` }}>
        <Img src={staticFile("takraw2/platform_clean.png")} style={{
          position: "absolute", left: PLAT.x, top: PLAT.y, width: PLAT.w, height: PLAT.h,
        }} />
        {/* stone apron (fix 4): extends the platform's front face
            downward so the stage reads taller and the green band
            below it shrinks to a thin strip */}
        <div style={{
          position: "absolute", left: PLAT.x, top: PLAT.y + PLAT.h - 6,
          width: PLAT.w, height: 158,
          borderTop: "5px solid rgba(30,22,16,0.35)",
          background: "repeating-linear-gradient(180deg, rgba(0,0,0,0) 0px, rgba(0,0,0,0) 51px, rgba(0,0,0,0.15) 51px, rgba(0,0,0,0.15) 54px), linear-gradient(180deg, #7d6a5e 0%, #6e5d52 45%, #594a40 100%)",
        }} />
        <CourtMarkings />
        <Net />
        <Shadow cx={jaka.x} w={132 * clamp01(1 - (FEET_Y - jaka.y) / 900)}
          opacity={0.85 * clamp01(1 - (FEET_Y - jaka.y) / 520)} />
        <Shadow cx={jalu.x} w={140 * clamp01(1 - (FEET_Y - jalu.y) / 900)}
          opacity={0.85 * clamp01(1 - (FEET_Y - jalu.y) / 520)} />
        <Shadow cx={ball.x} w={34 * clamp01(1 - (FEET_Y - ball.y) / 1100)}
          opacity={0.7 * clamp01(1 - (FEET_Y - ball.y) / 800)} />

        {/* v7 (fix 1): behind-FX (spike star + shockwave) render
            UNDER the actors and the ball, so the striking foot and
            the fire ball stay visible at the contact point */}
        <FxLayer ef={ef} behind />

        {smearTip && <Smear st={jaka} scale={JAKA_SCALE} dx={10} dy={4} />}
        {/* v8: a key's flip overrides the actor default — Jalu's
            run-back keys carry flip:false so he turns and sprints
            AWAY from the net to reach the lob (fix 2) */}
        <Actor st={jalu} scale={JALU_SCALE} flip={jalu.flip ?? true} bob={bobU} />
        <Actor st={jaka} scale={JAKA_SCALE} flip={jaka.flip ?? false} bob={bobJ} />

        {/* v7 (fix 2): anticipation glow tracking Jalu's foot */}
        <FootGlow ef={ef} />

        {trail}
        {/* the ball, with contact squash */}
        <div style={{
          position: "absolute", left: ball.x - ballW / 2, top: ball.y - ballH / 2,
          width: ballW, height: ballH,
          transform: `rotate(${ball.rot}deg) scale(${ball.sqX}, ${ball.sqY})`,
        }}>
          <Img src={staticFile(`takraw2/${ballName}.png`)} style={{ width: "100%", height: "100%" }} />
        </div>

        <FxLayer ef={ef} />
        </div>
      </div>

      {/* foreground framing (parallax 1.8, as v3) */}
      <div style={layer(1.8)}>
        <Spr name="bush_big" h={200} cx={692} bottom={1312} />
        <Spr name="barrel" h={175} cx={724} bottom={1252} />
        <Spr name="bush_small" h={130} cx={120} bottom={1272} />
        <Spr name="rock_a" h={92} cx={215} bottom={1262} />
        <Spr name="crate" h={230} cx={-6} bottom={1312} blur={2.5} />
      </div>

      {/* skill activation flash */}
      {flash > 0 && (
        <div style={{ position: "absolute", inset: 0, background: "#ffffff", opacity: flash }} />
      )}

      {/* Jaka's grin chip at the SPIKE TIPUAN activation — v7
          (fix 3): moved OUT of the court layer (in v6 it hovered
          beside Jalu's face at the tip) into screen space, down
          beside the bottom HUD bar, clear of both fighters */}
      {ef >= 198 && ef <= 222 && (
        <div style={{
          position: "absolute", left: 120, top: 1118,
          transform: `scale(${easeOutBack((ef - 198) / 6)})`,
          opacity: Math.min(1, (222 - ef) / 5),
          width: 56, height: 56, borderRadius: "50%", overflow: "hidden",
          border: "3px solid #fff", background: "#ffe9c9",
          boxShadow: "0 4px 12px rgba(0,0,0,0.35)",
          display: "flex", alignItems: "flex-start", justifyContent: "center",
        }}>
          <Img src={staticFile("takraw2/jaka_head_grin.png")} style={{
            width: 52, height: 52, objectFit: "cover", objectPosition: "50% 10%",
          }} />
        </div>
      )}

      {/* ============ HUD (screen space) ============ */}
      <div style={{
        position: "absolute", top: 24, left: 26, right: 26,
        display: "flex", justifyContent: "space-between", alignItems: "flex-start",
      }}>
        <HealthBar name="JAKA" pct={hpJ} lvl={5} color="linear-gradient(90deg,#37d67a,#8bf551)" build={build} />
        <div style={{
          fontFamily: FONT_CSS, fontWeight: 700, color: "#fff", fontSize: 21,
          background: "rgba(10,16,32,0.72)", borderRadius: 9, padding: "2px 12px",
          border: "2px solid rgba(255,255,255,0.5)", marginTop: 16,
          transform: `scale(${build})`,
        }}>VS</div>
        <HealthBar name="JALU" pct={hpU} lvl={3} color="linear-gradient(90deg,#ff9a3e,#ffd23e)" build={build} right />
      </div>

      <div style={{
        position: "absolute", top: 92, left: 0, right: 0, display: "flex", justifyContent: "center",
        transform: `scale(${titleP})`, opacity: clamp01((ef - 10) / 6),
      }}>
        <div style={{
          fontFamily: FONT_CSS, fontWeight: 700, fontSize: 30, color: "#fff",
          letterSpacing: 2.5, background: "linear-gradient(180deg,#274b9f,#17233f)",
          padding: "3px 22px 6px", borderRadius: 12, border: "2.5px solid #ffd23e",
          boxShadow: "0 5px 16px rgba(0,0,0,0.35)",
        }}>TAKRAW CLASH</div>
      </div>

      {ef >= 232 && (
        <div style={{
          position: "absolute", top: 148, left: 0, right: 0, display: "flex", justifyContent: "center",
          transform: `scale(${bannerP})`, opacity: clamp01((ef - 232) / 4),
        }}>
          <div style={{
            fontFamily: FONT_CSS, fontWeight: 700, fontSize: 29, color: "#17233f",
            letterSpacing: 1.5, background: "linear-gradient(180deg,#ffe066,#ffb52e)",
            padding: "2px 20px 5px", borderRadius: 11, border: "2.5px solid #fff",
            boxShadow: "0 5px 16px rgba(0,0,0,0.35)",
          }}>SPIKE TIPUAN!</div>
        </div>
      )}

      {CAPTIONS.filter((c) => ef >= c.f0 && ef <= c.f1).map((c) => {
        if (c.skill) {
          const p = easeOutBack((ef - c.f0) / 6);
          const out = smooth((c.f1 - ef) / 5);
          return (
            <div key={c.text} style={{
              position: "absolute", top: 168, left: 0, right: 0,
              display: "flex", justifyContent: "center",
              transform: `scale(${p})`, opacity: Math.min(1, out),
            }}>
              <div style={{
                fontFamily: FONT_CSS, fontWeight: 700, fontSize: 34, color: "#ffd23e",
                letterSpacing: 2.5, background: "linear-gradient(180deg,#274b9f,#17233f)",
                padding: "2px 20px 5px", borderRadius: 11, border: "2.5px solid #ffd23e",
                boxShadow: "0 6px 18px rgba(0,0,0,0.45)",
              }}>{c.text}</div>
            </div>
          );
        }
        const p = easeOutBack((ef - c.f0) / 7);
        const out = smooth((c.f1 - ef) / 6);
        return (
          <div key={c.text} style={{
            position: "absolute", top: c.big ? 1050 : 452, left: 0, right: 0,
            display: "flex", justifyContent: "center",
            transform: `scale(${p}) rotate(${c.big ? -1.5 : -2}deg)`, opacity: Math.min(1, out),
          }}>
            <div style={{
              fontFamily: FONT_CSS, fontWeight: 700, fontSize: c.big ? 56 : 46, color: "#ffd23e",
              WebkitTextStroke: "2.5px #141414", letterSpacing: 1,
              textShadow: "0 4px 0 #141414, 0 8px 18px rgba(0,0,0,0.4)",
            }}>{c.text}</div>
          </div>
        );
      })}

      {ef >= 236 && <Chip head="jaka_head_grin" label="JAKA" x={108} y={172} p={(ef - 236) / 7} />}
      {ef >= 238 && <Chip head="jalu_head_annoyed_b" label="JALU" x={612} y={172} p={(ef - 238) / 7} flip />}

      {/* bottom bar */}
      <div style={{
        position: "absolute", left: 0, right: 0, bottom: 0, height: 88,
        background: "linear-gradient(180deg, rgba(13,20,40,0.88), rgba(13,20,40,0.97))",
        borderTop: "2.5px solid rgba(255,210,62,0.85)",
        display: "flex", alignItems: "center", padding: "0 16px", gap: 11,
        transform: `translateY(${(1 - build) * 92}px)`,
      }}>
        <Portrait head="jaka_head_determined" />
        <div style={{ fontFamily: FONT_CSS, lineHeight: 1.04 }}>
          <div style={{ color: "#fff", fontWeight: 700, fontSize: 18.5 }}>JAKA</div>
          <div style={{ color: "#8bf551", fontWeight: 700, fontSize: 13.5, letterSpacing: 0.8 }}>GAYA SEIMBANG</div>
        </div>
        <div style={{ flex: 1, textAlign: "center", fontFamily: FONT_CSS }}>
          <div style={{ color: "#ffd23e", fontWeight: 700, fontSize: 14, letterSpacing: 2 }}>RALLY</div>
          <div style={{
            color: "#fff", fontWeight: 700, fontSize: 31, lineHeight: 1,
            transform: `scale(${1 + 0.25 * Math.max(0, 1 - Math.abs(ef - 222) / 6)})`,
          }}>{rally}</div>
        </div>
        <div style={{ fontFamily: FONT_CSS, textAlign: "center", marginRight: 2 }}>
          <div style={{ color: "#ffd23e", fontWeight: 700, fontSize: 14, letterSpacing: 2 }}>SKOR</div>
          <div style={{ color: "#fff", fontWeight: 700, fontSize: 31, lineHeight: 1 }}>{sJ} - {sU}</div>
        </div>
        <div style={{ fontFamily: FONT_CSS, lineHeight: 1.04, textAlign: "right" }}>
          <div style={{ color: "#fff", fontWeight: 700, fontSize: 18.5 }}>JALU</div>
          <div style={{ color: "#ff9a3e", fontWeight: 700, fontSize: 13.5, letterSpacing: 0.8 }}>GAYA SPIKE</div>
        </div>
        <Portrait head="jalu_head_proud" flip />
      </div>
    </AbsoluteFill>
  );
};
