import React from "react";
import {
  AbsoluteFill, Img, staticFile, useCurrentFrame,
  delayRender, continueRender,
} from "remotion";
import {
  SPR, FEET_Y, PLAT, NET_X, NET_TOP, NET_BOTTOM, NET_LEFT, NET_RIGHT, JAKA_SCALE, JALU_SCALE,
  animFrame, realFrame, sampleTrack, JAKA_KEYS, JALU_KEYS, ballAt, camAt, shakeAt,
  healthAt, rallyAt, scoreAt, CAPTIONS, SKILL1, SKILL2, SKILL3, METEOR_CONTACT,
  clamp01, lerp, smooth, easeOutCubic, easeOutBack,
  type PoseState,
} from "./story";

const FONT = "Baloo2TakrawFull";
const FONT_CSS = "Baloo 2, 'Baloo2TakrawFull', sans-serif";
const handle = delayRender("font-takrawfull");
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

// ---------------- contact smear ------------------------------------
// A fake in-between at the TIP contact only (exactly 2 REAL
// frames). The spike smear was dropped in v7 (read as a grey
// smudge); the meteor needs none — flash + trail carry it.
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
    {/* clouds drift slowly to the right, each at its own rate;
        positions wrap by construction over the 30 s match */}
    <Cloud x={-30 + (ef * 0.30) % 760} y={205} s={1.05} />
    <Cloud x={400 + (ef * 0.18) % 420} y={330} s={0.8} o={0.8} />
    <Cloud x={110 + (ef * 0.42) % 700} y={430} s={0.62} o={0.7} />
    <Cloud x={560 - (ef * 0.24) % 640} y={120} s={0.55} o={0.65} />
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

// ---------------- birds: distant crossings (SVG, two-frame flap) ---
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
          <path d="M18 16 L5 11 L8 16 L5 21 Z" fill={FILL} />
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
          <ellipse cx={28} cy={16} rx={11.5} ry={4.4} fill={FILL} />
          <circle cx={38.5} cy={14.2} r={3.6} fill={FILL} />
        </svg>
      </div>
    );
  };

// ---------------- court markings + procedural net ------------------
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

// The net is a SUBSTANTIAL DIVIDER (v8): wide panel NET_LEFT..
// NET_RIGHT, thick white top tape, red centre mark, posts at the
// panel edges — the mesh reads between the fighters at contacts.
const Net: React.FC = () => (
  <svg width={720} height={1280} style={{ position: "absolute", left: 0, top: 0 }}>
    <defs>
      <pattern id="netmeshF" width={10} height={9} patternUnits="userSpaceOnUse">
        <path d="M10 0H0V9" fill="none" stroke="rgba(255,255,255,0.62)" strokeWidth={1.3} />
      </pattern>
    </defs>
    <rect x={NET_LEFT} y={NET_TOP + 14} width={NET_RIGHT - NET_LEFT} height={NET_BOTTOM - NET_TOP - 14} fill="rgba(190,220,245,0.13)" />
    <rect x={NET_LEFT} y={NET_TOP + 14} width={NET_RIGHT - NET_LEFT} height={NET_BOTTOM - NET_TOP - 14} fill="url(#netmeshF)" />
    <rect x={NET_LEFT - 4} y={NET_TOP - 3} width={NET_RIGHT - NET_LEFT + 8} height={17} rx={4} fill="#f7f7f7" stroke="rgba(20,20,20,0.2)" strokeWidth={1.5} />
    <rect x={NET_X - 3} y={NET_TOP - 3} width={6} height={17} fill="#e33f3f" opacity={0.85} />
    <rect x={NET_LEFT} y={NET_BOTTOM - 5} width={NET_RIGHT - NET_LEFT} height={8} rx={2} fill="rgba(247,247,247,0.9)" />
    <rect x={NET_LEFT - 5} y={NET_TOP - 16} width={11} height={280} rx={4} fill="#6b4a2f" />
    <rect x={NET_RIGHT - 6} y={NET_TOP - 16} width={11} height={280} rx={4} fill="#6b4a2f" />
    <circle cx={NET_LEFT + 0.5} cy={NET_TOP - 16} r={6.5} fill="#54381f" />
    <circle cx={NET_RIGHT - 0.5} cy={NET_TOP - 16} r={6.5} fill="#54381f" />
  </svg>
);

// ---------------- FX beats (ANIM frames) ---------------------------
// Bursts start 1 f BEFORE their contact so they are up during the
// hit-stop freeze. MICRO-FIX 1: NO fx_shockwave ring at any ball
// contact — contacts are star (behind) + spark + fire ball +
// swoosh. Rings appear only at skill activations and as ground
// rings at point bounces.
type FxEv = {
  n: string; f0: number; f1: number; x: number; y: number;
  w0: number; w1: number; dx?: number; dy?: number; rot?: number; flip?: boolean;
  behind?: boolean;
};
const FX: FxEv[] = [
  // ===== RALLY 1 =====
  // SERVE (contact A16)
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
  // SKILL 1 activation (A78): ring allowed here (not a contact)
  { n: "fx_shockwave", f0: 78, f1: 86, x: 445, y: 720, w0: 60, w1: 190 },
  // the ROTATION SWEEP (A95-100)
  { n: "fx_swoosh", f0: 95, f1: 101, x: 435, y: 585, w0: 130, w1: 225, rot: 35 },
  // ROLL SPIKE contact (A100) — micro-fix 1: star + spark + fire
  // ball + swoosh ONLY (the behind shockwave ring is REMOVED)
  { n: "fx_star", f0: 99, f1: 106, x: 402, y: 572, w0: 70, w1: 231, behind: true },
  { n: "fx_spark", f0: 99, f1: 104, x: 406, y: 564, w0: 60, w1: 140 },
  { n: "fx_feathers", f0: 99, f1: 116, x: 420, y: 590, w0: 90, w1: 150, dx: 26, dy: 44 },
  { n: "fx_dust_flat", f0: 123, f1: 132, x: 486, y: 954, w0: 55, w1: 110 }, // Jalu landing
  { n: "fx_dust_flat", f0: 129, f1: 136, x: 490, y: 956, w0: 36, w1: 70 }, // Jalu recovery step
  // DIG (contact A118)
  { n: "fx_swoosh", f0: 110, f1: 118, x: 285, y: 850, w0: 80, w1: 140, rot: 28 },
  { n: "fx_star", f0: 117, f1: 123, x: 245, y: 872, w0: 70, w1: 195 },
  { n: "fx_spark", f0: 117, f1: 121, x: 251, y: 864, w0: 50, w1: 105 },
  { n: "fx_dust_round", f0: 117, f1: 127, x: 240, y: 898, w0: 55, w1: 105 },
  { n: "fx_dust_flat", f0: 118, f1: 129, x: 190, y: 954, w0: 70, w1: 150 }, // the slide
  // Jaka scramble + RETREAT deep (A126-140)
  { n: "fx_dust_flat", f0: 128, f1: 135, x: 205, y: 956, w0: 38, w1: 74 },
  { n: "fx_dust_flat", f0: 134, f1: 141, x: 168, y: 956, w0: 38, w1: 74 },
  // LOB LAUNCH (A140, from 4.3 m)
  { n: "fx_swoosh", f0: 137, f1: 145, x: 185, y: 628, w0: 110, w1: 200, rot: -18 },
  { n: "fx_star", f0: 139, f1: 145, x: 170, y: 644, w0: 60, w1: 160 },
  { n: "fx_dust_flat", f0: 139, f1: 146, x: 140, y: 956, w0: 45, w1: 90 },
  // Jalu RUN-BACK (A150-172): dust at each stride
  { n: "fx_dust_flat", f0: 151, f1: 158, x: 522, y: 956, w0: 38, w1: 74 },
  { n: "fx_dust_flat", f0: 159, f1: 166, x: 568, y: 956, w0: 38, w1: 74 },
  { n: "fx_dust_flat", f0: 167, f1: 174, x: 612, y: 956, w0: 38, w1: 74 },
  // DEEP RECEIVE (A176): cushion — puffs only
  { n: "fx_dust_round", f0: 175, f1: 184, x: 640, y: 890, w0: 45, w1: 85 },
  { n: "fx_dust_flat", f0: 176, f1: 184, x: 636, y: 954, w0: 40, w1: 75 },
  // LONG SET (A186)
  { n: "fx_dust_round", f0: 185, f1: 192, x: 618, y: 700, w0: 40, w1: 75 },
  { n: "fx_dust_flat", f0: 185, f1: 192, x: 630, y: 956, w0: 36, w1: 70 },
  // advances (A158-203)
  { n: "fx_dust_flat", f0: 159, f1: 166, x: 192, y: 956, w0: 38, w1: 74 },
  { n: "fx_dust_flat", f0: 167, f1: 174, x: 226, y: 956, w0: 38, w1: 74 },
  { n: "fx_dust_flat", f0: 192, f1: 199, x: 560, y: 956, w0: 38, w1: 74 },
  { n: "fx_dust_flat", f0: 198, f1: 205, x: 518, y: 956, w0: 38, w1: 74 },
  // SKILL 2 activation (A192): aura + ring at Jaka's load spot
  { n: "fx_spark", f0: 192, f1: 208, x: 272, y: 700, w0: 100, w1: 190 },
  { n: "fx_shockwave", f0: 192, f1: 199, x: 272, y: 720, w0: 50, w1: 150 },
  { n: "fx_swoosh", f0: 202, f1: 208, x: 345, y: 585, w0: 120, w1: 215, rot: -22 }, // the big wind-up
  // TIP (A208) — micro-fix 3: the burst sits at the moved contact
  // point (358,590), small: a tip is a soft touch
  { n: "fx_star", f0: 207, f1: 212, x: 358, y: 590, w0: 26, w1: 64 },
  { n: "fx_spark", f0: 207, f1: 211, x: 358, y: 590, w0: 20, w1: 40 },
  { n: "fx_dust_flat", f0: 218, f1: 226, x: 252, y: 956, w0: 50, w1: 100 }, // Jaka landing
  // POINT bounce (A222) + CRASH (A226)
  { n: "fx_dust_round", f0: 221, f1: 230, x: 400, y: 928, w0: 60, w1: 125 },
  { n: "fx_shockwave", f0: 221, f1: 227, x: 400, y: 934, w0: 40, w1: 115 },
  { n: "fx_dust_flat", f0: 225, f1: 236, x: 496, y: 954, w0: 80, w1: 175 },
  { n: "fx_dust_round", f0: 225, f1: 235, x: 496, y: 902, w0: 65, w1: 135 },
  { n: "fx_feathers", f0: 225, f1: 241, x: 506, y: 876, w0: 75, w1: 125, dx: 14, dy: 28 },
  { n: "fx_sweat", f0: 228, f1: 244, x: 486, y: 736, w0: 55, w1: 90, dy: 14 },
  // victory R1 (at home base)
  { n: "fx_spark", f0: 232, f1: 241, x: 232, y: 560, w0: 50, w1: 100 },
  { n: "fx_confetti", f0: 232, f1: 250, x: 232, y: 596, w0: 170, w1: 270, dy: 56 },
  // reset walks (A256-278)
  { n: "fx_dust_flat", f0: 264, f1: 271, x: 250, y: 956, w0: 34, w1: 64 },
  { n: "fx_dust_flat", f0: 266, f1: 273, x: 545, y: 956, w0: 34, w1: 64 },

  // ===== RALLY 2 =====
  // JALU SERVE (contact A282)
  { n: "fx_dust_flat", f0: 280, f1: 287, x: 560, y: 956, w0: 40, w1: 80 },
  { n: "fx_swoosh", f0: 279, f1: 285, x: 412, y: 712, w0: 100, w1: 190, rot: 12, flip: true },
  { n: "fx_star", f0: 281, f1: 287, x: 418, y: 721, w0: 55, w1: 150 },
  { n: "fx_spark", f0: 281, f1: 286, x: 410, y: 715, w0: 45, w1: 95 },
  // RECEIVE (A294, mid): cushion
  { n: "fx_dust_round", f0: 293, f1: 302, x: 288, y: 902, w0: 45, w1: 85 },
  { n: "fx_dust_flat", f0: 294, f1: 302, x: 282, y: 954, w0: 40, w1: 75 },
  // Jaka steps in + SET (A314)
  { n: "fx_dust_flat", f0: 304, f1: 311, x: 250, y: 956, w0: 36, w1: 70 },
  { n: "fx_dust_round", f0: 313, f1: 320, x: 252, y: 778, w0: 40, w1: 75 },
  { n: "fx_dust_flat", f0: 313, f1: 320, x: 252, y: 956, w0: 36, w1: 70 },
  // Jalu advance to home + close on the net (A298-326)
  { n: "fx_dust_flat", f0: 300, f1: 307, x: 520, y: 956, w0: 36, w1: 70 },
  { n: "fx_dust_flat", f0: 322, f1: 329, x: 488, y: 956, w0: 36, w1: 70 },
  // Jaka's spike swing (A326-330)
  { n: "fx_swoosh", f0: 326, f1: 331, x: 312, y: 588, w0: 110, w1: 200, rot: -20 },
  // BLOCK contact (A330) — star behind + spark + feathers off Jalu
  { n: "fx_star", f0: 329, f1: 336, x: 344, y: 578, w0: 60, w1: 175, behind: true },
  { n: "fx_spark", f0: 329, f1: 334, x: 350, y: 571, w0: 55, w1: 125 },
  { n: "fx_feathers", f0: 329, f1: 344, x: 372, y: 592, w0: 80, w1: 135, dx: -18, dy: 42 },
  { n: "fx_dust_flat", f0: 336, f1: 344, x: 250, y: 954, w0: 50, w1: 100 }, // Jaka landing
  { n: "fx_dust_flat", f0: 343, f1: 350, x: 488, y: 954, w0: 45, w1: 90 },  // Jalu landing
  // DIVING SAVE (A342) — the big dust moment
  { n: "fx_swoosh", f0: 336, f1: 343, x: 250, y: 855, w0: 80, w1: 140, rot: 30 },
  { n: "fx_star", f0: 341, f1: 347, x: 215, y: 905, w0: 60, w1: 165 },
  { n: "fx_spark", f0: 341, f1: 346, x: 221, y: 897, w0: 50, w1: 105 },
  { n: "fx_dust_round", f0: 341, f1: 351, x: 212, y: 910, w0: 60, w1: 125 },
  { n: "fx_dust_flat", f0: 342, f1: 353, x: 195, y: 954, w0: 80, w1: 175 }, // the slide — BIG dust
  // DESPERATE LOB (A348, from the floor)
  { n: "fx_swoosh", f0: 346, f1: 354, x: 232, y: 852, w0: 100, w1: 180, rot: -25 },
  { n: "fx_star", f0: 347, f1: 353, x: 222, y: 880, w0: 50, w1: 130 },
  { n: "fx_dust_flat", f0: 347, f1: 354, x: 218, y: 956, w0: 40, w1: 80 },
  // Jalu recovery + load (A350-366)
  { n: "fx_dust_flat", f0: 350, f1: 357, x: 494, y: 956, w0: 36, w1: 70 },
  { n: "fx_dust_flat", f0: 360, f1: 367, x: 490, y: 956, w0: 34, w1: 64 },
  // QUICK SPIKE (A372) — full speed: swoosh + star behind + spark
  { n: "fx_swoosh", f0: 368, f1: 373, x: 420, y: 562, w0: 120, w1: 215, rot: 25 },
  { n: "fx_star", f0: 371, f1: 378, x: 438, y: 596, w0: 65, w1: 200, behind: true },
  { n: "fx_spark", f0: 371, f1: 376, x: 444, y: 588, w0: 55, w1: 130 },
  { n: "fx_feathers", f0: 371, f1: 386, x: 452, y: 612, w0: 85, w1: 140, dx: 22, dy: 40 },
  { n: "fx_dust_flat", f0: 386, f1: 394, x: 490, y: 954, w0: 50, w1: 100 }, // Jalu landing
  // POINT bounce R2 (A380, on Jaka's side)
  { n: "fx_dust_round", f0: 379, f1: 388, x: 185, y: 928, w0: 60, w1: 125 },
  { n: "fx_shockwave", f0: 379, f1: 385, x: 185, y: 934, w0: 40, w1: 115 },
  // Jalu celebration + Jaka rise (A388-396)
  { n: "fx_spark", f0: 390, f1: 399, x: 492, y: 560, w0: 50, w1: 100 },
  { n: "fx_confetti", f0: 390, f1: 408, x: 492, y: 596, w0: 170, w1: 270, dy: 56 },
  { n: "fx_dust_flat", f0: 388, f1: 395, x: 240, y: 956, w0: 40, w1: 80 },
  // reset walks (A404-436)
  { n: "fx_dust_flat", f0: 406, f1: 413, x: 255, y: 956, w0: 34, w1: 64 },
  { n: "fx_dust_flat", f0: 414, f1: 421, x: 195, y: 956, w0: 34, w1: 64 },
  { n: "fx_dust_flat", f0: 428, f1: 435, x: 550, y: 956, w0: 34, w1: 64 },

  // ===== RALLY 3 =====
  // SERVE (contact A438) — mirrors R1
  { n: "fx_dust_flat", f0: 436, f1: 443, x: 185, y: 956, w0: 40, w1: 80 },
  { n: "fx_swoosh", f0: 435, f1: 441, x: 308, y: 712, w0: 100, w1: 190, rot: -12 },
  { n: "fx_star", f0: 437, f1: 443, x: 302, y: 721, w0: 55, w1: 150 },
  { n: "fx_spark", f0: 437, f1: 442, x: 310, y: 715, w0: 45, w1: 95 },
  // RECEIVE (A452)
  { n: "fx_dust_round", f0: 451, f1: 460, x: 540, y: 908, w0: 45, w1: 85 },
  { n: "fx_dust_flat", f0: 452, f1: 460, x: 558, y: 954, w0: 40, w1: 75 },
  // advance + SET (A466)
  { n: "fx_dust_flat", f0: 461, f1: 468, x: 505, y: 956, w0: 36, w1: 70 },
  { n: "fx_dust_flat", f0: 465, f1: 472, x: 462, y: 956, w0: 36, w1: 70 },
  { n: "fx_dust_round", f0: 465, f1: 472, x: 462, y: 884, w0: 40, w1: 75 },
  // SKILL activation for the R3 spike (A486): ring at activation
  { n: "fx_shockwave", f0: 486, f1: 493, x: 445, y: 720, w0: 55, w1: 170 },
  // the sweep (A493-496)
  { n: "fx_swoosh", f0: 492, f1: 497, x: 435, y: 585, w0: 120, w1: 210, rot: 35 },
  // ROLL SPIKE contact (A496) — micro-fix 1 stack, no ring
  { n: "fx_star", f0: 495, f1: 502, x: 402, y: 572, w0: 70, w1: 231, behind: true },
  { n: "fx_spark", f0: 495, f1: 500, x: 406, y: 564, w0: 60, w1: 140 },
  { n: "fx_feathers", f0: 495, f1: 512, x: 420, y: 590, w0: 90, w1: 150, dx: 26, dy: 44 },
  { n: "fx_dust_flat", f0: 519, f1: 528, x: 486, y: 954, w0: 55, w1: 110 }, // Jalu landing
  { n: "fx_dust_flat", f0: 525, f1: 532, x: 490, y: 956, w0: 36, w1: 70 }, // Jalu recovery
  // DIVING DIG (A510)
  { n: "fx_swoosh", f0: 502, f1: 510, x: 285, y: 850, w0: 80, w1: 140, rot: 28 },
  { n: "fx_star", f0: 509, f1: 515, x: 215, y: 880, w0: 70, w1: 195 },
  { n: "fx_spark", f0: 509, f1: 514, x: 221, y: 872, w0: 50, w1: 105 },
  { n: "fx_dust_round", f0: 509, f1: 519, x: 212, y: 905, w0: 55, w1: 105 },
  { n: "fx_dust_flat", f0: 510, f1: 521, x: 185, y: 954, w0: 70, w1: 150 }, // the slide
  // scramble + retreat + LONG SET launch (A518-536)
  { n: "fx_dust_flat", f0: 520, f1: 527, x: 208, y: 956, w0: 38, w1: 74 },
  { n: "fx_dust_flat", f0: 528, f1: 535, x: 168, y: 956, w0: 38, w1: 74 },
  { n: "fx_swoosh", f0: 533, f1: 541, x: 185, y: 628, w0: 110, w1: 200, rot: -18 },
  { n: "fx_star", f0: 535, f1: 541, x: 172, y: 646, w0: 60, w1: 160 },
  { n: "fx_dust_flat", f0: 535, f1: 542, x: 142, y: 956, w0: 45, w1: 90 },
  // convergence advances (A550-570)
  { n: "fx_dust_flat", f0: 553, f1: 560, x: 195, y: 956, w0: 38, w1: 74 },
  { n: "fx_dust_flat", f0: 560, f1: 567, x: 228, y: 956, w0: 38, w1: 74 },
  { n: "fx_dust_flat", f0: 549, f1: 556, x: 505, y: 956, w0: 38, w1: 74 },
  { n: "fx_dust_flat", f0: 557, f1: 564, x: 500, y: 956, w0: 38, w1: 74 },
  // LOOSE BALL beat (A566-574): a tiny sparkle on the hanging ball
  { n: "fx_spark", f0: 566, f1: 573, x: 370, y: 592, w0: 20, w1: 42 },
  // SKILL 3 activation (A574): ring + long aura at Jaka's load spot
  { n: "fx_shockwave", f0: 574, f1: 582, x: 262, y: 720, w0: 60, w1: 200 },
  { n: "fx_spark", f0: 574, f1: 604, x: 280, y: 680, w0: 100, w1: 200 },
  // the METEOR sweep (A600-604)
  { n: "fx_swoosh", f0: 600, f1: 605, x: 350, y: 560, w0: 140, w1: 240, rot: 30 },
  // METEOR contact (A604) — star behind + spark; flash + fire
  // trail live in the main component. NO ring (micro-fix 1).
  { n: "fx_star", f0: 603, f1: 611, x: 372, y: 578, w0: 90, w1: 330, behind: true },
  { n: "fx_spark", f0: 603, f1: 609, x: 378, y: 570, w0: 70, w1: 170 },
  { n: "fx_feathers", f0: 603, f1: 620, x: 420, y: 590, w0: 90, w1: 155, dx: 30, dy: 50 }, // Jalu's feathers blown by the blast
  // Jalu blown back, dive + crash (A608-626)
  { n: "fx_dust_flat", f0: 610, f1: 620, x: 540, y: 940, w0: 70, w1: 150 },
  { n: "fx_dust_flat", f0: 617, f1: 628, x: 556, y: 954, w0: 80, w1: 175 },
  { n: "fx_dust_round", f0: 617, f1: 627, x: 556, y: 902, w0: 65, w1: 135 },
  { n: "fx_feathers", f0: 617, f1: 633, x: 566, y: 876, w0: 75, w1: 125, dx: 14, dy: 28 },
  { n: "fx_sweat", f0: 622, f1: 638, x: 548, y: 736, w0: 55, w1: 90, dy: 14 },
  // final bounce (A614)
  { n: "fx_dust_round", f0: 613, f1: 622, x: 505, y: 928, w0: 60, w1: 125 },
  { n: "fx_shockwave", f0: 613, f1: 619, x: 505, y: 934, w0: 40, w1: 115 },
  { n: "fx_dust_flat", f0: 616, f1: 624, x: 262, y: 956, w0: 50, w1: 100 }, // Jaka landing
  // ===== END CARD: confetti storm in waves =====
  { n: "fx_spark", f0: 624, f1: 633, x: 232, y: 560, w0: 50, w1: 100 },
  { n: "fx_confetti", f0: 624, f1: 652, x: 232, y: 596, w0: 200, w1: 320, dy: 70 },
  { n: "fx_confetti", f0: 632, f1: 665, x: 400, y: 560, w0: 220, w1: 340, dy: 64 },
  { n: "fx_confetti", f0: 645, f1: 680, x: 552, y: 596, w0: 190, w1: 300, dy: 60 },
  { n: "fx_confetti", f0: 660, f1: 700, x: 300, y: 540, w0: 210, w1: 330, dy: 66 },
  { n: "fx_confetti", f0: 690, f1: 730, x: 450, y: 560, w0: 200, w1: 320, dy: 62 },
  { n: "fx_confetti", f0: 720, f1: 762, x: 360, y: 580, w0: 190, w1: 300, dy: 58 },
  { n: "fx_spark", f0: 652, f1: 661, x: 552, y: 560, w0: 45, w1: 90 }, // Jalu rises — a small fair-play sparkle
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

// ---------------- foot glow (anticipation cue) ---------------------
// A SMALL spark glow TRACKING the striking foot through a skill
// wind-up. R1: Jalu's roll spike (anim 90-100, anchors as v8).
// R3: Jaka's METEOR (anim 590-604) — points estimated from his
// kick-pose geometry (anchor + ~(+76,-222) to the foot at the top
// of the leap; the last point is the contact itself).
const FootGlow: React.FC<{ ef: number }> = ({ ef }) => {
  const WINDOWS: Array<{ f0: number; f1: number; pts: Array<[number, number, number, number]> }> = [
    {
      f0: 90, f1: 100, pts: [
        [90, 503, 724, 40], [94, 508, 736, 48], [95, 497, 564, 56], [100, 399, 589, 66],
      ],
    },
    {
      f0: 590, f1: 604, pts: [
        [590, 352, 602, 44], [596, 366, 570, 56], [600, 374, 562, 62], [604, 372, 578, 74],
      ],
    },
  ];
  for (const win of WINDOWS) {
    if (ef < win.f0 || ef > win.f1) continue;
    const PTS = win.pts;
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
    const op = Math.min(smooth((ef - win.f0) / 2), smooth((win.f1 + 0.6 - ef) / 1.2)) * 0.8;
    return <SprC name="fx_spark" w={w} cx={x} cy={y} opacity={Math.max(0, op)} />;
  }
  return null;
};

// ---------------- HUD ----------------------------------------------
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
export const TakrawFullVideo: React.FC = () => {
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
  const ballW = ball.state === "fire" ? 140 : ball.state === "energy" ? 128 : 48;
  const [bw0, bh0] = SPR[ballName];
  const ballH = (ballW / bw0) * bh0;

  const bobJ = jaka.pose.includes("stance") ? Math.sin(ef * 0.25) * 3
    : jaka.pose === "jaka_victory" ? -Math.abs(Math.sin(ef * 0.3)) * 8 : 0;
  const bobU = jalu.pose.includes("stance") ? Math.sin(ef * 0.25 + 1.4) * 3
    : jalu.pose === "jalu_victory" ? -Math.abs(Math.sin(ef * 0.3 + 0.8)) * 7 : 0;

  const build = easeOutCubic((ef - 4) / 16);
  const titleP = easeOutBack((ef - 10) / 12);
  const hpJ = healthAt(ef, "jaka");
  const hpU = healthAt(ef, "jalu");
  const rally = rallyAt(ef);
  const [sJ, sU] = scoreAt(ef);

  // skill activation flash (2-3 anim frames) + the METEOR contact
  // flash: ONE full white frame at the contact, a softer echo on
  // the next — the super's punctuation.
  const flash = Math.max(
    ef >= SKILL1 && ef <= SKILL1 + 3 ? 0.20 * (1 - (ef - SKILL1) / 3) : 0,
    ef >= SKILL2 && ef <= SKILL2 + 3 ? 0.20 * (1 - (ef - SKILL2) / 3) : 0,
    ef >= SKILL3 && ef <= SKILL3 + 3 ? 0.22 * (1 - (ef - SKILL3) / 3) : 0,
    ef >= METEOR_CONTACT && ef < METEOR_CONTACT + 1 ? 0.85 : 0,
    ef >= METEOR_CONTACT + 1 && ef < METEOR_CONTACT + 2 ? 0.30 : 0,
  );

  // ball trail: the last ~6 ball positions as tapering, fading
  // streaks on EVERY flight leg — warm when fast, soft when slow.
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

  // METEOR fire trail (anim 604-617): a GIANT tapering comet of
  // fire discs behind the driven ball, plus a hot glow at its
  // head — on top of the standard trail, only for the super.
  const meteorTrail: React.ReactNode[] = [];
  if (ef >= METEOR_CONTACT && ef <= METEOR_CONTACT + 13) {
    [2, 4, 6, 8, 10, 12].forEach((back, i) => {
      const g = ballAt(ef - back);
      if (g.leg !== ball.leg && ef - back >= METEOR_CONTACT) return;
      const wdt = 170 - i * 20;
      meteorTrail.push(
        <div key={`mt${back}`} style={{
          position: "absolute", left: g.x - wdt / 2, top: g.y - wdt / 2,
          width: wdt, height: wdt, borderRadius: "50%",
          background: i < 2 ? "#ffb03a" : "#ff6a1f",
          opacity: 0.42 - i * 0.055, filter: "blur(3px)",
        }} />,
      );
    });
    meteorTrail.push(
      <div key="mglow" style={{
        position: "absolute", left: ball.x - 95, top: ball.y - 95,
        width: 190, height: 190, borderRadius: "50%",
        background: "radial-gradient(circle, rgba(255,190,80,0.55) 0%, rgba(255,120,30,0.25) 55%, rgba(255,120,30,0) 75%)",
      }} />,
    );
  }

  // contact smear: exactly 2 REAL frames at the TIP contact.
  const tipHitR = realFrame(208);
  const smearTip = f === tipHitR || f === tipHitR + 1;

  // the bottom-bar RALLY counter pulses at every point bounce
  const rallyPulse = 1 + 0.25 * Math.max(0,
    1 - Math.abs(ef - 222) / 6, 1 - Math.abs(ef - 380) / 6, 1 - Math.abs(ef - 614) / 6);

  return (
    <AbsoluteFill style={{ background: "#0b1226", overflow: "hidden" }}>
      {/* backdrop (parallax 0.15) */}
      <div style={layer(0.15)}><Backdrop ef={ef} /></div>

      {/* birds (parallax ~0.3) — five crossings across the match */}
      <div style={layer(0.3)}>
        <Bird ef={ef} f0={24} f1={100} y={345} dir={1} ph={0} />
        <Bird ef={ef} f0={150} f1={238} y={128} dir={-1} ph={2.1} />
        <Bird ef={ef} f0={310} f1={392} y={300} dir={1} ph={1.3} />
        <Bird ef={ef} f0={470} f1={556} y={150} dir={-1} ph={0.7} />
        <Bird ef={ef} f0={648} f1={736} y={262} dir={1} ph={2.6} />
      </div>

      {/* midground (parallax 0.50) */}
      <div style={layer(0.5)}>
        <div style={{ position: "absolute", inset: 0, transform: `translateY(${STAGE_DY}px)` }}>
          <Spr name="tree" h={400} cx={30} bottom={912} />
          <Spr name="arch" h={410} cx={235} bottom={905} />
          <Spr name="pillar_broken" h={300} cx={575} bottom={898} />
          <Spr name="pillar_tall" h={520} cx={655} bottom={905} />
          <Spr name="rock_stack" h={170} cx={706} bottom={895} />
        </div>
      </div>

      {/* court + fighters (parallax 1.0) */}
      <div style={layer(1)}>
        <div style={{ position: "absolute", inset: 0, transform: `translateY(${STAGE_DY}px)` }}>
        <Img src={staticFile("takraw2/platform_clean.png")} style={{
          position: "absolute", left: PLAT.x, top: PLAT.y, width: PLAT.w, height: PLAT.h,
        }} />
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

        {/* behind-FX (contact stars) render UNDER the actors */}
        <FxLayer ef={ef} behind />

        {smearTip && <Smear st={jaka} scale={JAKA_SCALE} dx={10} dy={4} />}
        <Actor st={jalu} scale={JALU_SCALE} flip={jalu.flip ?? true} bob={bobU} />
        <Actor st={jaka} scale={JAKA_SCALE} flip={jaka.flip ?? false} bob={bobJ} />

        <FootGlow ef={ef} />

        {trail}
        {meteorTrail}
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

      {/* foreground framing (parallax 1.8) */}
      <div style={layer(1.8)}>
        <Spr name="bush_big" h={200} cx={692} bottom={1312} />
        <Spr name="barrel" h={175} cx={724} bottom={1252} />
        <Spr name="bush_small" h={130} cx={120} bottom={1272} />
        <Spr name="rock_a" h={92} cx={215} bottom={1262} />
        <Spr name="crate" h={230} cx={-6} bottom={1312} blur={2.5} />
      </div>

      {/* skill activation + meteor contact flash */}
      {flash > 0 && (
        <div style={{ position: "absolute", inset: 0, background: "#ffffff", opacity: flash }} />
      )}

      {/* Jaka's grin chip at the SPIKE TIPUAN activation — screen
          space beside the bottom HUD, clear of both fighters */}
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

      {CAPTIONS.filter((c) => ef >= c.f0 && ef <= c.f1).map((c) => {
        if (c.skill) {
          const p = easeOutBack((ef - c.f0) / 6);
          const out = smooth((c.f1 - ef) / 5);
          return (
            <div key={c.text + c.f0} style={{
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
          <div key={c.text + c.f0} style={{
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

      {/* expression chips after each point + the end card */}
      {ef >= 236 && ef <= 262 && <Chip head="jaka_head_grin" label="JAKA" x={108} y={172} p={(ef - 236) / 7} />}
      {ef >= 238 && ef <= 262 && <Chip head="jalu_head_annoyed_b" label="JALU" x={612} y={172} p={(ef - 238) / 7} flip />}
      {ef >= 392 && ef <= 418 && <Chip head="jalu_head_grin" label="JALU" x={612} y={172} p={(ef - 392) / 7} flip />}
      {ef >= 394 && ef <= 418 && <Chip head="jaka_head_pained" label="JAKA" x={108} y={172} p={(ef - 394) / 7} />}
      {ef >= 660 && <Chip head="jaka_head_triumphant" label="JAKA" x={108} y={172} p={(ef - 660) / 7} />}
      {ef >= 664 && <Chip head="jalu_head_content" label="JALU" x={612} y={172} p={(ef - 664) / 7} flip />}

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
            transform: `scale(${rallyPulse})`,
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
