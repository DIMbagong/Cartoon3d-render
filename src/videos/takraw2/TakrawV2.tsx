import React from "react";
import {
  AbsoluteFill, Img, staticFile, useCurrentFrame,
  delayRender, continueRender,
} from "remotion";
import {
  SPR, FEET_Y, PLAT, JAKA_SCALE, JALU_SCALE, animFrame, sampleTrack,
  JAKA_KEYS, JALU_KEYS, ballAt, camAt, healthAt, rallyAt, scoreAt,
  CAPTIONS, clamp01, lerp, smooth, easeOutCubic, easeOutBack,
  type PoseState,
} from "./story";

const FONT = "Baloo2Takraw2";
const FONT_CSS = "Baloo 2, 'Baloo2Takraw2', sans-serif";
const handle = delayRender("font-takraw2");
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
  flip?: boolean; rot?: number; opacity?: number;
}> = ({ name, h, cx, bottom, flip, rot = 0, opacity = 1 }) => {
  const [w0, h0] = SPR[name];
  const w = (h / h0) * w0;
  return (
    <Img src={staticFile(`takraw2/${name}.png`)} style={{
      position: "absolute", width: w, height: h,
      left: cx - w / 2, top: bottom - h, opacity,
      transform: `${flip ? "scaleX(-1) " : ""}rotate(${rot}deg)`,
      transformOrigin: "50% 100%",
    }} />
  );
};

// centre-anchored sprite, sized by width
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

// ---------------- backdrop (drawn in code) -------------------------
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
    {/* sun */}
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
    {/* hills */}
    <div style={{
      position: "absolute", left: -160, top: 800, width: 620, height: 300, borderRadius: "50%",
      background: "#a9c6de",
    }} />
    <div style={{
      position: "absolute", left: 330, top: 845, width: 560, height: 260, borderRadius: "50%",
      background: "#97b8d2",
    }} />
    {/* ground band under the court */}
    <div style={{
      position: "absolute", left: 0, top: 985, width: 720, height: 295,
      background: "linear-gradient(180deg, #b7cf9e 0%, #93b57e 55%, #7ea56a 100%)",
    }} />
  </AbsoluteFill>
);

// ---------------- FX beats -----------------------------------------
type FxEv = {
  n: string; f0: number; f1: number; x: number; y: number;
  w0: number; w1: number; dx?: number; dy?: number; rot?: number; flip?: boolean;
};
const FX: FxEv[] = [
  { n: "fx_dust_flat", f0: 34, f1: 44, x: 252, y: 956, w0: 40, w1: 78 },
  { n: "fx_dust_flat", f0: 41, f1: 50, x: 264, y: 956, w0: 36, w1: 70 },
  { n: "fx_swoosh", f0: 58, f1: 67, x: 368, y: 418, w0: 120, w1: 215, rot: -18 },
  { n: "fx_spark", f0: 62, f1: 70, x: 388, y: 400, w0: 60, w1: 120 },
  { n: "fx_dust_flat", f0: 78, f1: 90, x: 250, y: 954, w0: 60, w1: 120 },
  { n: "fx_star", f0: 92, f1: 101, x: 466, y: 668, w0: 70, w1: 165 },
  { n: "fx_shockwave", f0: 92, f1: 100, x: 466, y: 668, w0: 46, w1: 132 },
  { n: "fx_feathers", f0: 92, f1: 112, x: 492, y: 648, w0: 90, w1: 140, dx: 26, dy: 44 },
  { n: "fx_dust_round", f0: 92, f1: 102, x: 470, y: 700, w0: 60, w1: 110 },
  { n: "fx_dust_flat", f0: 108, f1: 118, x: 522, y: 954, w0: 50, w1: 95 },
  { n: "fx_swoosh", f0: 128, f1: 137, x: 418, y: 566, w0: 110, w1: 195, rot: 14, flip: true },
  { n: "fx_dust_flat", f0: 146, f1: 156, x: 524, y: 954, w0: 50, w1: 95 },
  { n: "fx_dust_flat", f0: 150, f1: 159, x: 238, y: 954, w0: 44, w1: 84 },
  { n: "fx_spark", f0: 172, f1: 179, x: 352, y: 590, w0: 50, w1: 95 },
  { n: "fx_dust_flat", f0: 182, f1: 193, x: 252, y: 954, w0: 60, w1: 115 },
  { n: "fx_dust_round", f0: 254, f1: 266, x: 428, y: 918, w0: 70, w1: 145 },
  { n: "fx_dust_flat", f0: 254, f1: 266, x: 460, y: 954, w0: 70, w1: 150 },
  { n: "fx_sweat", f0: 256, f1: 274, x: 436, y: 716, w0: 60, w1: 96, dy: 16 },
  { n: "fx_spark", f0: 266, f1: 275, x: 238, y: 566, w0: 50, w1: 100 },
  { n: "fx_confetti", f0: 266, f1: 296, x: 238, y: 600, w0: 170, w1: 270, dy: 56 },
];

const FxLayer: React.FC<{ ef: number }> = ({ ef }) => (
  <>
    {FX.filter((e) => ef >= e.f0 && ef <= e.f1).map((e, i) => {
      const p = (ef - e.f0) / Math.max(1, e.f1 - e.f0);
      const op = Math.min(smooth(p / 0.15), smooth((1 - p) / 0.3) + 0.0) *
        (e.n === "fx_confetti" ? Math.min(1, (e.f1 - ef) / 6 + 0.15) : 1);
      return (
        <SprC key={i} name={e.n} w={lerp(e.w0, e.w1, easeOutCubic(p))}
          cx={e.x + (e.dx ?? 0) * p} cy={e.y + (e.dy ?? 0) * p}
          rot={e.rot ?? 0} flip={e.flip} opacity={Math.max(0, Math.min(1, op))} />
      );
    })}
  </>
);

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
      <div style={{
        width: `${pct}%`, height: "100%", background: color,
        transition: "none", borderRadius: 7,
      }} />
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
export const TakrawV2Video: React.FC = () => {
  const f = useCurrentFrame();
  const ef = animFrame(f);
  const cam = camAt(f);
  // point-bounce shake (real frames 257-262)
  const shakeAmp = f >= 257 && f < 262 ? (1 - (f - 257) / 5) * 5 : 0;
  const shX = shakeAmp * Math.sin(f * 2.9);
  const shY = shakeAmp * Math.cos(f * 3.7) * 0.7;
  const layer = (p: number): React.CSSProperties => ({
    position: "absolute", inset: 0,
    transform: `translate(${(cam.tx + shX) * p}px, ${(cam.ty + shY) * p}px) scale(${1 + (cam.s - 1) * p})`,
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

  const build = easeOutCubic((f - 4) / 16);
  const titleP = easeOutBack((f - 10) / 12);
  const hpJ = healthAt(ef, "jaka");
  const hpU = healthAt(ef, "jalu");
  const rally = rallyAt(ef);
  const [sJ, sU] = scoreAt(ef);
  const bannerP = easeOutBack((ef - 266) / 9);

  return (
    <AbsoluteFill style={{ background: "#0b1226", overflow: "hidden" }}>
      {/* backdrop (parallax 0.25) */}
      <div style={layer(0.25)}><Backdrop /></div>

      {/* midground (parallax 0.55) */}
      <div style={layer(0.55)}>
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

        {/* ball trails on powered shots */}
        {(ball.state === "fire" || ball.state === "energy") && [4, 2].map((back) => {
          const g = ballAt(ef - back);
          if (g.state !== ball.state) return null;
          return <SprC key={back} name={ballName} w={ballW * (back === 2 ? 0.92 : 0.8)}
            cx={g.x} cy={g.y} rot={g.rot} opacity={back === 2 ? 0.32 : 0.16} />;
        })}
        <SprC name={ballName} w={ballW} cx={ball.x} cy={ball.y} rot={ball.rot} />

        <FxLayer ef={ef} />
      </div>

      {/* foreground accents (parallax 1.2) */}
      <div style={layer(1.2)}>
        <Spr name="crate" h={150} cx={36} bottom={1272} />
        <Spr name="rock_a" h={64} cx={128} bottom={1284} />
        <Spr name="bush_big" h={118} cx={655} bottom={1288} />
        <Spr name="barrel" h={138} cx={688} bottom={1274} />
        <Spr name="bush_small" h={92} cx={60} bottom={1296} />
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
        transform: `scale(${titleP})`, opacity: clamp01((f - 10) / 6),
      }}>
        <div style={{
          fontFamily: FONT_CSS, fontWeight: 700, fontSize: 30, color: "#fff",
          letterSpacing: 2.5, background: "linear-gradient(180deg,#274b9f,#17233f)",
          padding: "3px 22px 6px", borderRadius: 12, border: "2.5px solid #ffd23e",
          boxShadow: "0 5px 16px rgba(0,0,0,0.35)",
        }}>TAKRAW CLASH</div>
      </div>

      {/* end banner — small, under the top HUD */}
      {ef >= 266 && (
        <div style={{
          position: "absolute", top: 148, left: 0, right: 0, display: "flex", justifyContent: "center",
          transform: `scale(${bannerP})`, opacity: clamp01((ef - 266) / 4),
        }}>
          <div style={{
            fontFamily: FONT_CSS, fontWeight: 700, fontSize: 29, color: "#17233f",
            letterSpacing: 1.5, background: "linear-gradient(180deg,#ffe066,#ffb52e)",
            padding: "2px 20px 5px", borderRadius: 11, border: "2.5px solid #fff",
            boxShadow: "0 5px 16px rgba(0,0,0,0.35)",
          }}>POIN PENIPUAN!</div>
        </div>
      )}

      {/* captions */}
      {CAPTIONS.filter((c) => ef >= c.f0 && ef <= c.f1).map((c) => {
        const p = easeOutBack((ef - c.f0) / 7);
        const out = smooth((c.f1 - ef) / 6);
        return (
          <div key={c.text} style={{
            position: "absolute", top: c.big ? 1050 : 452, left: 0, right: 0,
            display: "flex", justifyContent: "center",
            transform: `scale(${p}) rotate(${c.big ? -1.5 : -2}deg)`, opacity: Math.min(1, out + 0.0),
          }}>
            <div style={{
              fontFamily: FONT_CSS, fontWeight: 700, fontSize: c.big ? 56 : 46, color: "#ffd23e",
              WebkitTextStroke: "2.5px #141414", letterSpacing: 1,
              textShadow: "0 4px 0 #141414, 0 8px 18px rgba(0,0,0,0.4)",
            }}>{c.text}</div>
          </div>
        );
      })}

      {/* expression chips — top corners, clear of fighters + banner */}
      {ef >= 268 && <Chip head="jaka_head_grin" label="JAKA" x={108} y={172} p={(ef - 268) / 7} />}
      {ef >= 270 && <Chip head="jalu_head_annoyed_b" label="JALU" x={612} y={172} p={(ef - 270) / 7} flip />}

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
            transform: `scale(${1 + 0.25 * Math.max(0, 1 - Math.abs(ef - 254) / 6)})`,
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
