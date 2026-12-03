import React from "react";
import {
  AbsoluteFill, Img, staticFile, useCurrentFrame,
  delayRender, continueRender,
} from "remotion";
import {
  SPR, FEET_Y, PLAT, JAKA_SCALE, JALU_SCALE, animFrame, sampleTrack,
  JAKA_KEYS, JALU_KEYS, ballAt, camAt, shakeAt, healthAt, rallyAt, scoreAt,
  CAPTIONS, clamp01, lerp, smooth, easeOutCubic, easeOutBack,
  type PoseState,
} from "./story";

const FONT = "Baloo2Takraw3";
const FONT_CSS = "Baloo 2, 'Baloo2Takraw3', sans-serif";
const handle = delayRender("font-takraw3");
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

// ---------------- backdrop (drawn in code, as v2) ------------------
const Cloud: React.FC<{ x: number; y: number; s: number; o?: number }> = ({ x, y, s, o = 0.9 }) => (
  <div style={{ position: "absolute", left: x, top: y, opacity: o }}>
    <div style={{ position: "absolute", width: 120 * s, height: 44 * s, borderRadius: 999, background: "#ffffff" }} />
    <div style={{ position: "absolute", left: 26 * s, top: -20 * s, width: 66 * s, height: 66 * s, borderRadius: "50%", background: "#ffffff" }} />
    <div style={{ position: "absolute", left: 62 * s, top: -10 * s, width: 48 * s, height: 48 * s, borderRadius: "50%", background: "#ffffff" }} />
  </div>
);

const Backdrop: React.FC = () => (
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
    <Cloud x={60} y={210} s={1.05} />
    <Cloud x={430} y={330} s={0.8} o={0.8} />
    <Cloud x={150} y={430} s={0.62} o={0.7} />
    <div style={{
      position: "absolute", left: -160, top: 800, width: 620, height: 300, borderRadius: "50%",
      background: "#a9c6de",
    }} />
    <div style={{
      position: "absolute", left: 330, top: 845, width: 560, height: 260, borderRadius: "50%",
      background: "#97b8d2",
    }} />
    {/* atmospheric haze over the hills/sky boundary — pushes the
        far backdrop back (reference: @amarashaf 2.5D depth pass) */}
    <div style={{
      position: "absolute", left: 0, top: 720, width: 720, height: 280,
      background: "linear-gradient(180deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.18) 48%, rgba(255,255,255,0) 100%)",
    }} />
    <div style={{
      position: "absolute", left: 0, top: 985, width: 720, height: 295,
      background: "linear-gradient(180deg, #b7cf9e 0%, #93b57e 55%, #7ea56a 100%)",
    }} />
  </AbsoluteFill>
);

// ---------------- FX beats (ANIM frames) ---------------------------
// The hit recipe: star bursts are 1.6x v2's size and live ~6 f;
// glow flashes (fx_spark) sit on the striking foot for 4 f; dust
// rings (fx_dust_flat) fire at the striker's feet on launch and
// landing; feathers scatter on Jalu's contacts and his crash.
type FxEv = {
  n: string; f0: number; f1: number; x: number; y: number;
  w0: number; w1: number; dx?: number; dy?: number; rot?: number; flip?: boolean;
};
const FX: FxEv[] = [
  // Jaka dash + jump (shot B)
  { n: "fx_dust_flat", f0: 44, f1: 52, x: 246, y: 956, w0: 40, w1: 80 },
  { n: "fx_dust_flat", f0: 48, f1: 56, x: 262, y: 956, w0: 36, w1: 72 },
  { n: "fx_dust_flat", f0: 52, f1: 60, x: 270, y: 956, w0: 44, w1: 86 },
  { n: "fx_swoosh", f0: 58, f1: 65, x: 372, y: 420, w0: 120, w1: 215, rot: -18 },
  // C1 — spike contact (anim 62)
  { n: "fx_star", f0: 61, f1: 67, x: 388, y: 405, w0: 90, w1: 295 },
  { n: "fx_shockwave", f0: 61, f1: 66, x: 388, y: 405, w0: 46, w1: 125 },
  { n: "fx_spark", f0: 61, f1: 65, x: 400, y: 398, w0: 60, w1: 130 }, // foot glow flash
  { n: "fx_dust_flat", f0: 72, f1: 82, x: 252, y: 954, w0: 60, w1: 125 }, // landing
  // C2 — block contact (anim 86)
  { n: "fx_star", f0: 85, f1: 91, x: 478, y: 650, w0: 90, w1: 290 },
  { n: "fx_shockwave", f0: 85, f1: 91, x: 478, y: 650, w0: 50, w1: 140 },
  { n: "fx_spark", f0: 85, f1: 89, x: 445, y: 625, w0: 55, w1: 120 }, // wing glow flash
  { n: "fx_feathers", f0: 85, f1: 104, x: 492, y: 640, w0: 100, w1: 165, dx: 30, dy: 50 },
  { n: "fx_dust_round", f0: 85, f1: 95, x: 478, y: 690, w0: 60, w1: 115 },
  { n: "fx_dust_flat", f0: 96, f1: 105, x: 520, y: 954, w0: 50, w1: 95 }, // Jalu landing
  // C3 — Jalu's energy kick (anim 130)
  { n: "fx_dust_flat", f0: 124, f1: 132, x: 522, y: 954, w0: 50, w1: 95 }, // launch
  { n: "fx_swoosh", f0: 126, f1: 133, x: 430, y: 566, w0: 110, w1: 195, rot: 14, flip: true },
  { n: "fx_star", f0: 129, f1: 135, x: 415, y: 560, w0: 85, w1: 270 },
  { n: "fx_shockwave", f0: 129, f1: 134, x: 415, y: 560, w0: 46, w1: 120 },
  { n: "fx_spark", f0: 129, f1: 133, x: 400, y: 565, w0: 55, w1: 125 }, // foot glow flash
  { n: "fx_feathers", f0: 129, f1: 142, x: 430, y: 600, w0: 70, w1: 110, dx: -18, dy: 26 },
  { n: "fx_dust_flat", f0: 144, f1: 153, x: 524, y: 954, w0: 50, w1: 95 }, // Jalu landing
  // C4 — Jaka's dive save (anim 168)
  { n: "fx_dust_flat", f0: 146, f1: 154, x: 240, y: 954, w0: 40, w1: 76 }, // dash step
  { n: "fx_swoosh", f0: 164, f1: 170, x: 330, y: 700, w0: 80, w1: 140, rot: 30 },
  { n: "fx_star", f0: 167, f1: 173, x: 302, y: 698, w0: 70, w1: 205 },
  { n: "fx_spark", f0: 167, f1: 171, x: 310, y: 690, w0: 50, w1: 105 }, // foot glow flash
  { n: "fx_dust_round", f0: 167, f1: 177, x: 300, y: 725, w0: 55, w1: 105 },
  { n: "fx_dust_flat", f0: 170, f1: 181, x: 252, y: 954, w0: 70, w1: 150 }, // slide
  // fake-out (shot F/G)
  { n: "fx_dust_flat", f0: 218, f1: 226, x: 274, y: 954, w0: 50, w1: 100 }, // leap launch
  { n: "fx_swoosh", f0: 224, f1: 231, x: 360, y: 345, w0: 130, w1: 230, rot: -24 }, // big wind-up
  // C5 — the soft tip (anim 230): deliberately SMALL burst
  { n: "fx_star", f0: 229, f1: 234, x: 372, y: 320, w0: 40, w1: 95 },
  { n: "fx_spark", f0: 229, f1: 232, x: 372, y: 320, w0: 35, w1: 65 },
  { n: "fx_dust_flat", f0: 246, f1: 255, x: 272, y: 954, w0: 55, w1: 105 }, // Jaka landing
  // the point bounce (anim 250) + Jalu's crash (anim 254)
  { n: "fx_dust_round", f0: 249, f1: 259, x: 424, y: 920, w0: 65, w1: 135 },
  { n: "fx_dust_flat", f0: 249, f1: 259, x: 424, y: 954, w0: 60, w1: 120 },
  { n: "fx_dust_flat", f0: 253, f1: 265, x: 462, y: 954, w0: 80, w1: 175 },
  { n: "fx_dust_round", f0: 253, f1: 264, x: 462, y: 905, w0: 70, w1: 140 },
  { n: "fx_feathers", f0: 253, f1: 268, x: 470, y: 880, w0: 80, w1: 130, dx: 16, dy: 30 },
  { n: "fx_sweat", f0: 256, f1: 272, x: 450, y: 735, w0: 60, w1: 96, dy: 16 },
  // victory
  { n: "fx_spark", f0: 260, f1: 268, x: 248, y: 566, w0: 50, w1: 100 },
  { n: "fx_confetti", f0: 258, f1: 287, x: 248, y: 600, w0: 170, w1: 270, dy: 56 },
];

const FxLayer: React.FC<{ ef: number }> = ({ ef }) => (
  <>
    {FX.filter((e) => ef >= e.f0 && ef <= e.f1).map((e, i) => {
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

// ---------------- HUD (as v2) --------------------------------------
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
export const TakrawV3Video: React.FC = () => {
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
  const ballW = ball.state === "fire" ? 118 : ball.state === "energy" ? 108 : 46;

  const bobJ = jaka.pose.includes("stance") ? Math.sin(ef * 0.25) * 3
    : jaka.pose === "jaka_victory" ? -Math.abs(Math.sin(ef * 0.3)) * 8 : 0;
  const bobU = jalu.pose.includes("stance") ? Math.sin(ef * 0.25 + 1.4) * 3 : 0;

  const build = easeOutCubic((ef - 4) / 16);
  const titleP = easeOutBack((ef - 10) / 12);
  const hpJ = healthAt(ef, "jaka");
  const hpU = healthAt(ef, "jalu");
  const rally = rallyAt(ef);
  const [sJ, sU] = scoreAt(ef);
  const bannerP = easeOutBack((ef - 258) / 9);

  // smoke trail: puffs sampled along the powered flight legs
  const trail: React.ReactNode[] = [];
  if (ball.state === "fire" || ball.state === "energy") {
    for (const back of [12, 9, 6, 3]) {
      const g = ballAt(ef - back);
      if (g.leg !== ball.leg || g.state !== ball.state) continue;
      trail.push(
        <SprC key={`t${back}`} name="fx_dust_round" w={40 + back * 5}
          cx={g.x} cy={g.y} opacity={0.5 - back * 0.032} />,
      );
    }
    const ghost = ballAt(ef - 2);
    if (ghost.leg === ball.leg && ghost.state === ball.state) {
      trail.push(
        <SprC key="ghost" name={ballName} w={ballW * 0.94}
          cx={ghost.x} cy={ghost.y} rot={ghost.rot} opacity={0.26} />,
      );
    }
  }

  return (
    <AbsoluteFill style={{ background: "#0b1226", overflow: "hidden" }}>
      {/* backdrop (parallax 0.15 — widened depth pass: the far
          layer barely travels while the foreground races) */}
      <div style={layer(0.15)}><Backdrop /></div>

      {/* midground (parallax 0.50) */}
      <div style={layer(0.5)}>
        <Spr name="tree" h={400} cx={30} bottom={912} />
        <Spr name="arch" h={410} cx={235} bottom={905} />
        <Spr name="pillar_broken" h={300} cx={575} bottom={898} />
        <Spr name="pillar_tall" h={520} cx={655} bottom={905} />
        <Spr name="rock_stack" h={170} cx={706} bottom={895} />
      </div>

      {/* court + fighters (parallax 1.0) */}
      <div style={layer(1)}>
        <Img src={staticFile("takraw2/platform.png")} style={{
          position: "absolute", left: PLAT.x, top: PLAT.y, width: PLAT.w, height: PLAT.h,
        }} />
        <Shadow cx={jaka.x} w={150 * clamp01(1 - (FEET_Y - jaka.y) / 900)}
          opacity={0.85 * clamp01(1 - (FEET_Y - jaka.y) / 520)} />
        <Shadow cx={jalu.x} w={160 * clamp01(1 - (FEET_Y - jalu.y) / 900)}
          opacity={0.85 * clamp01(1 - (FEET_Y - jalu.y) / 520)} />
        <Shadow cx={ball.x} w={46 * clamp01(1 - (FEET_Y - ball.y) / 1100)}
          opacity={0.7 * clamp01(1 - (FEET_Y - ball.y) / 800)} />

        <Actor st={jalu} scale={JALU_SCALE} flip bob={bobU} />
        <Actor st={jaka} scale={JAKA_SCALE} bob={bobJ} />

        {trail}
        <SprC name={ballName} w={ballW} cx={ball.x} cy={ball.y} rot={ball.rot} />

        <FxLayer ef={ef} />
      </div>

      {/* foreground framing (parallax 1.8): oversized props hug
          the bottom corners / side edges and are PARTIALLY CROPPED
          by the frame, curtain-style (reference: @amarashaf 2.5D
          legend videos). All tops stay below y~1075 in layout
          space — clear of the fighters, the net, the ball's lowest
          flight (~938) and the HUD. In close push-in shots this
          layer expands outward and exits, as in the reference.
          The crate is the single nearest element: slight blur. */}
      <div style={layer(1.8)}>
        <Spr name="bush_big" h={200} cx={692} bottom={1312} />
        <Spr name="barrel" h={175} cx={724} bottom={1252} />
        <Spr name="bush_small" h={130} cx={120} bottom={1272} />
        <Spr name="rock_a" h={92} cx={215} bottom={1262} />
        <Spr name="crate" h={230} cx={-6} bottom={1312} blur={2.5} />
      </div>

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

      {ef >= 258 && (
        <div style={{
          position: "absolute", top: 148, left: 0, right: 0, display: "flex", justifyContent: "center",
          transform: `scale(${bannerP})`, opacity: clamp01((ef - 258) / 4),
        }}>
          <div style={{
            fontFamily: FONT_CSS, fontWeight: 700, fontSize: 29, color: "#17233f",
            letterSpacing: 1.5, background: "linear-gradient(180deg,#ffe066,#ffb52e)",
            padding: "2px 20px 5px", borderRadius: 11, border: "2.5px solid #fff",
            boxShadow: "0 5px 16px rgba(0,0,0,0.35)",
          }}>POIN PENIPUAN!</div>
        </div>
      )}

      {CAPTIONS.filter((c) => ef >= c.f0 && ef <= c.f1).map((c) => {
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

      {ef >= 262 && <Chip head="jaka_head_grin" label="JAKA" x={108} y={172} p={(ef - 262) / 7} />}
      {ef >= 264 && <Chip head="jalu_head_annoyed_b" label="JALU" x={612} y={172} p={(ef - 264) / 7} flip />}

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
            transform: `scale(${1 + 0.25 * Math.max(0, 1 - Math.abs(ef - 250) / 6)})`,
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
