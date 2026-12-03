// Takraw720 — "TAKRAW CLASH" fighting-game STYLE TEST
// (deaji 2026-12-03). Frame-based sprite animation (game-asset
// method) from Flow-generated sheets, layered sprite stage with
// bobbing floating islands, code-drawn fighting-game HUD, and a
// Dutch-angle end card. Silent — production-takraw audio is
// muxed at assembly.
import React, { useEffect, useState } from "react";
import { AbsoluteFill, Img, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import {
  BALL_LEGS, CAPTIONS, COURT, FEET_Y, JAKA_KEYS, JALU_KEYS, SPR, TOTAL,
  animFrame, ballAt, clamp01, easeInOut, easeOutBack, easeOutCubic, healthAt,
  lerp, rallyAt, sampleTrack, scoreAt, smooth,
} from "./story";

export const TAKRAW_TOTAL = TOTAL;

const useFont = () => {
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender("takraw font"));
  useEffect(() => {
    const face = new FontFace("Baloo 2", `url(${staticFile("fonts/baloo2-700.woff2")})`, { weight: "700" });
    face.load().then(() => { (document as unknown as { fonts: FontFaceSet }).fonts.add(face); setReady(true); continueRender(handle); })
      .catch(() => { setReady(true); continueRender(handle); });
  }, [handle]);
  return ready;
};

const FONT = "'Baloo 2', sans-serif";
const OUTLINE = "3px 3px 0 #10131c, -3px 3px 0 #10131c, 3px -3px 0 #10131c, -3px -3px 0 #10131c, 0 5px 0 #10131c, 5px 0 0 #10131c, -5px 0 0 #10131c, 0 -5px 0 #10131c";

// Sprite anchored by centre-x and BOTTOM y (feet), sized by height.
const Spr: React.FC<{
  name: string; cx: number; bottom: number; h: number;
  flip?: boolean; rot?: number; opacity?: number; anchorCx?: number;
}> = ({ name, cx, bottom, h, flip, rot, opacity, anchorCx }) => {
  const [w0, h0] = SPR[name];
  const w = (h * w0) / h0;
  const ax = anchorCx ?? 0.5;
  return (
    <Img
      src={staticFile(`takraw/${name}.png`)}
      style={{
        position: "absolute", width: w, height: h,
        left: cx - w * ax, top: bottom - h, opacity: opacity ?? 1,
        transform: `${flip ? "scaleX(-1) " : ""}${rot ? `rotate(${rot}deg)` : ""}`,
      }}
    />
  );
};

// Sprite anchored by its CENTRE (ball, FX).
const SprC: React.FC<{
  name: string; cx: number; cy: number; w: number;
  flip?: boolean; rot?: number; opacity?: number;
}> = ({ name, cx, cy, w, flip, rot, opacity }) => {
  const [w0, h0] = SPR[name];
  const h = (w * h0) / w0;
  return (
    <Img
      src={staticFile(`takraw/${name}.png`)}
      style={{
        position: "absolute", width: w, height: h,
        left: cx - w / 2, top: cy - h / 2, opacity: opacity ?? 1,
        transform: `${flip ? "scaleX(-1) " : ""}${rot ? `rotate(${rot}deg)` : ""}`,
      }}
    />
  );
};

const Shadow: React.FC<{ cx: number; cy: number; w: number; opacity: number }> = ({ cx, cy, w, opacity }) => (
  <div style={{
    position: "absolute", left: cx - w / 2, top: cy - w * 0.09, width: w, height: w * 0.18,
    borderRadius: "50%", background: "rgba(10,26,18,0.55)", filter: "blur(3px)", opacity,
  }} />
);

// ---------------- stage ----------------
const Stage: React.FC<{ ef: number; f: number }> = ({ ef, f }) => {
  const push = 1 + 0.05 * smooth(f / TOTAL);
  const bob = (phase: number, amp = 7) => Math.sin(ef / 28 + phase) * amp;
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: "#79b5e8" }}>
      <div style={{ position: "absolute", inset: 0, transform: `scale(${push})`, transformOrigin: "50% 55%" }}>
        <Img src={staticFile("takraw/stage_bg.jpg")} style={{ position: "absolute", width: 720, height: 1290, left: 0, top: -5 }} />
      </div>
      {/* side pillars, bases tucked behind the court */}
      <Spr name="pillar_tall_a" cx={26} bottom={892} h={472} />
      <Spr name="pillar_tall_b" cx={694} bottom={892} h={472} flip />
      {/* floating islands, gentle bob */}
      <Spr name="island_falls_b" cx={586} bottom={452 + bob(2.1)} h={243} />
      <Spr name="island_falls_a" cx={150} bottom={545 + bob(0)} h={275} />
      <Spr name="island_small" cx={176} bottom={588 + bob(1.2, 5)} h={104} />
      <Spr name="island_falls_d" cx={540} bottom={648 + bob(4.0, 6)} h={194} />
      {/* the court */}
      <Img src={staticFile("takraw/court.png")} style={{ position: "absolute", width: COURT.w, height: COURT.h, left: COURT.x, top: COURT.y }} />
      {/* foreground maple corners, slight sway */}
      <div style={{ position: "absolute", left: -88, top: -46, transform: `rotate(${Math.sin(ef / 40) * 1.3}deg)`, transformOrigin: "12% 8%" }}>
        <Img src={staticFile("takraw/maple_b.png")} style={{ width: 252, height: 152 }} />
      </div>
      <div style={{ position: "absolute", right: -80, top: -40, transform: `rotate(${Math.sin(ef / 40 + 2) * -1.3}deg) scaleX(-1)`, transformOrigin: "88% 8%" }}>
        <Img src={staticFile("takraw/maple_c.png")} style={{ width: 238, height: 158 }} />
      </div>
    </AbsoluteFill>
  );
};

// ---------------- ball ----------------
const Ball: React.FC<{ ef: number }> = ({ ef }) => {
  const b = ballAt(ef);
  if (!b.visible) return null;
  const leg = BALL_LEGS.find((l) => ef >= l.f0 && ef <= l.f1);
  const flip = leg ? leg.x1 < leg.x0 : false;
  const airK = clamp01(1 - (1012 - b.y) / 460);
  return (
    <>
      <Shadow cx={b.x} cy={1014} w={54 * (0.5 + 0.5 * airK)} opacity={0.25 + 0.35 * airK} />
      {b.state === "ball" && <SprC name="fx_ball" cx={b.x} cy={b.y} w={62} rot={b.rot} />}
      {b.state === "fire" && <SprC name="fx_ball_fire" cx={b.x - (flip ? -16 : 16)} cy={b.y} w={122} flip={flip} />}
      {b.state === "energy" && <SprC name="fx_ball_energy" cx={b.x - (flip ? -14 : 14)} cy={b.y} w={116} flip={flip} />}
    </>
  );
};

// ---------------- impact FX ----------------
const FxLayer: React.FC<{ ef: number }> = ({ ef }) => {
  const pop = (f0: number, dur: number) => {
    const p = (ef - f0) / dur;
    return p >= 0 && p <= 1 ? p : -1;
  };
  const out: React.ReactNode[] = [];
  // spike contact: ink burst at the raised foot
  let p = pop(58, 9);
  if (p >= 0) out.push(<SprC key="ink" name="fx_ink" cx={345} cy={460} w={120 + 60 * p} opacity={1 - p} />);
  // block: smoke + feathers
  p = pop(88, 17);
  if (p >= 0) {
    out.push(<SprC key="smk" name="fx_smoke" cx={486} cy={700} w={130 + 120 * p} opacity={0.95 - 0.5 * p} />);
    out.push(<SprC key="fth" name="fx_feathers" cx={520 + 26 * p} cy={660 + 90 * p} w={110} opacity={1 - p * 0.7} rot={14 * p} />);
  }
  // whiff: speed lines at Jaka's raised foot
  p = pop(240, 9);
  if (p >= 0) out.push(<SprC key="spd1" name="fx_speedlines" cx={305} cy={452} w={190} opacity={0.9 - 0.6 * p} />);
  // spin return: speed lines at the spin foot
  p = pop(172, 10);
  if (p >= 0) out.push(<SprC key="spd2" name="fx_speedlines" cx={272} cy={566} w={170} flip opacity={0.85 - 0.55 * p} />);
  // point bounce: small explosion
  p = pop(278, 13);
  if (p >= 0) out.push(<SprC key="exp" name="fx_explosion" cx={398} cy={972} w={90 + 90 * p} opacity={1 - p} />);
  return <>{out}</>;
};

// ---------------- HUD ----------------
const HealthBar: React.FC<{ f: number; who: "jaka" | "jalu"; delay: number }> = ({ f, who, delay }) => {
  const pct = healthAt(f, who);
  const ghost = healthAt(Math.max(0, f - 16), who);
  const isJaka = who === "jaka";
  const inn = easeOutBack((f - delay) / 16);
  const segs = Array.from({ length: 9 }, (_, i) => (i + 1) * 10);
  return (
    <div style={{
      position: "absolute", top: 24, [isJaka ? "left" : "right"]: 24, width: 252,
      transform: `translateY(${-84 * (1 - clamp01(inn))}px)`, opacity: clamp01(inn + 0.4),
    }}>
      <div style={{ position: "relative", height: 24, background: "#30060d", border: "3px solid #10131c", borderRadius: 6, overflow: "hidden" }}>
        <div style={{ position: "absolute", top: 0, bottom: 0, [isJaka ? "left" : "right"]: 0, width: `${ghost}%`, background: "#f2f2f2" }} />
        <div style={{ position: "absolute", top: 0, bottom: 0, [isJaka ? "left" : "right"]: 0, width: `${pct}%`, background: pct > 30 ? "#37d67a" : "#e8b93c" }} />
        {segs.map((s) => (
          <div key={s} style={{ position: "absolute", top: 0, bottom: 0, left: `${s}%`, width: 2, background: "rgba(16,19,28,0.55)" }} />
        ))}
      </div>
      <div style={{ display: "flex", justifyContent: isJaka ? "flex-start" : "flex-end", alignItems: "center", gap: 8, marginTop: 5 }}>
        {isJaka && <span style={{ fontFamily: FONT, fontSize: 22, color: "#fff", textShadow: "2px 2px 0 #10131c" }}>JAKA</span>}
        <span style={{ fontFamily: FONT, fontSize: 14, color: "#10131c", background: "#ffc93c", border: "2px solid #10131c", borderRadius: 10, padding: "0 8px" }}>
          LVL {isJaka ? 5 : 3}
        </span>
        {!isJaka && <span style={{ fontFamily: FONT, fontSize: 22, color: "#fff", textShadow: "2px 2px 0 #10131c" }}>JALU</span>}
      </div>
    </div>
  );
};

const BottomBar: React.FC<{ f: number }> = ({ f }) => {
  const inn = easeOutCubic((f - 6) / 16);
  const rally = rallyAt(f);
  const [sj, su] = scoreAt(f);
  const rallyPop = [60, 140, 180, 340].some((c) => f >= c && f < c + 7) ? 1 + 0.45 * (1 - (f - [60, 140, 180, 340].filter((c) => f >= c).pop()!) / 7) : 1;
  const scorePop = f >= 305 && f < 314 ? 1 + 0.5 * (1 - (f - 305) / 9) : 1;
  return (
    <div style={{
      position: "absolute", left: 0, right: 0, bottom: 0, height: 86,
      background: "rgba(8,10,20,0.85)", borderTop: "3px solid #ffc93c",
      transform: `translateY(${86 * (1 - clamp01(inn))}px)`,
      display: "flex", alignItems: "center", padding: "0 16px", gap: 10,
    }}>
      <Img src={staticFile("takraw/jaka_head_determined.png")} style={{ width: 56, height: 58 }} />
      <div style={{ lineHeight: 1.05 }}>
        <div style={{ fontFamily: FONT, fontSize: 20, color: "#fff" }}>JAKA</div>
        <div style={{ fontFamily: FONT, fontSize: 12, color: "#ffc93c" }}>SEIMBANG</div>
      </div>
      <div style={{ flex: 1, textAlign: "center", lineHeight: 1 }}>
        <div style={{ fontFamily: FONT, fontSize: 11, color: "#9fb4cc", letterSpacing: 2 }}>SKOR</div>
        <div style={{ fontFamily: FONT, fontSize: 38, color: "#fff", transform: `scale(${scorePop})` }}>{sj} - {su}</div>
      </div>
      <div style={{ textAlign: "center", lineHeight: 1 }}>
        <div style={{ fontFamily: FONT, fontSize: 11, color: "#9fb4cc", letterSpacing: 2 }}>RALLY</div>
        <div style={{ fontFamily: FONT, fontSize: 38, color: "#ffc93c", transform: `scale(${rallyPop})` }}>{rally}</div>
      </div>
      <div style={{ lineHeight: 1.05, textAlign: "right" }}>
        <div style={{ fontFamily: FONT, fontSize: 20, color: "#fff" }}>JALU</div>
        <div style={{ fontFamily: FONT, fontSize: 12, color: "#ff7a59" }}>SPIKE</div>
      </div>
      <Img src={staticFile("takraw/jalu_head_proud.png")} style={{ width: 46, height: 58 }} />
    </div>
  );
};

const Captions: React.FC<{ f: number }> = ({ f }) => (
  <>
    {CAPTIONS.map((c) => {
      if (f < c.f0 || f > c.f1) return null;
      const inn = easeOutBack((f - c.f0) / 8);
      const outp = clamp01((c.f1 - f) / 5);
      return (
        <div key={c.text} style={{
          position: "absolute", left: 0, right: 0, top: c.big ? 520 : 548, textAlign: "center",
          fontFamily: FONT, fontSize: c.big ? 64 : 50, color: "#ffd93c",
          textShadow: OUTLINE, transform: `scale(${Math.max(0.01, inn)})`, opacity: Math.min(1, outp + 0.2),
        }}>{c.text}</div>
      );
    })}
  </>
);

const Chips: React.FC<{ f: number }> = ({ f }) => {
  if (f < 332 || f > 446) return null;
  const inJ = easeOutBack((f - 350) / 10);
  const inU = easeOutBack((f - 335) / 10);
  const outp = clamp01((446 - f) / 10);
  const chip: React.CSSProperties = {
    position: "absolute", display: "flex", alignItems: "center", gap: 8,
    background: "rgba(10,13,24,0.88)", border: "3px solid #ffc93c", borderRadius: 16, padding: "6px 14px 6px 8px",
  };
  return (
    <>
      <div style={{ ...chip, left: 30, top: 596, transform: `translateX(${-160 * (1 - clamp01(inJ))}px)`, opacity: Math.min(clamp01(inJ + 0.3), outp) }}>
        <Img src={staticFile("takraw/jaka_head_grin.png")} style={{ width: 62, height: 63 }} />
        <div style={{ lineHeight: 1 }}>
          <div style={{ fontFamily: FONT, fontSize: 17, color: "#ffc93c" }}>JAKA</div>
          <div style={{ fontFamily: FONT, fontSize: 24, color: "#fff" }}>HEHE!</div>
        </div>
      </div>
      <div style={{ ...chip, right: 30, top: 612, transform: `translateX(${160 * (1 - clamp01(inU))}px)`, opacity: Math.min(clamp01(inU + 0.3), outp) }}>
        <div style={{ lineHeight: 1, textAlign: "right" }}>
          <div style={{ fontFamily: FONT, fontSize: 17, color: "#ff7a59" }}>JALU</div>
          <div style={{ fontFamily: FONT, fontSize: 24, color: "#fff" }}>?!</div>
        </div>
        <Img src={staticFile("takraw/jalu_head_annoyed.png")} style={{ width: 50, height: 63 }} />
      </div>
    </>
  );
};

const EndCard: React.FC<{ f: number }> = ({ f }) => {
  if (f < 450) return null;
  const barIn = easeOutCubic((f - 450) / 11);
  const banIn = easeOutBack((f - 456) / 12);
  const jakaIn = easeOutCubic((f - 452) / 14);
  return (
    <>
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 100, background: "#05060a", transform: `translateY(${-100 * (1 - barIn)}px)` }} />
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 100, background: "#05060a", transform: `translateY(${100 * (1 - barIn)}px)` }} />
      <Spr name="jaka_spike" cx={188 - 260 * (1 - clamp01(jakaIn))} bottom={1035} h={428} />
      <Spr name="jalu_fall" cx={586} bottom={1168} h={148} rot={-8} opacity={0.96} />
      <div style={{
        position: "absolute", left: 196, top: 448, width: 486, textAlign: "center",
        transform: `rotate(-3deg) scale(${Math.max(0.01, banIn)})`, opacity: clamp01(banIn + 0.3),
      }}>
        <div style={{
          background: "#ff7a1a", border: "5px solid #fff", borderRadius: 18, padding: "14px 10px 18px",
          boxShadow: "0 10px 0 rgba(16,19,28,0.85)",
        }}>
          <div style={{ fontFamily: FONT, fontSize: 21, color: "#7a2b00", letterSpacing: 3 }}>TAKRAW CLASH</div>
          <div style={{ fontFamily: FONT, fontSize: 66, color: "#fff", textShadow: "4px 4px 0 #10131c", lineHeight: 1.02 }}>LUAR BIASA!</div>
        </div>
        <div style={{
          display: "inline-block", marginTop: 16, background: "rgba(10,13,24,0.92)", border: "3px solid #ffc93c",
          borderRadius: 12, padding: "7px 18px", fontFamily: FONT, fontSize: 22, color: "#fff",
        }}>
          SPIKE TIPUAN&nbsp;&nbsp;•&nbsp;&nbsp;JARAK 8,02 m&nbsp;&nbsp;•&nbsp;&nbsp;RALLY 13
        </div>
      </div>
    </>
  );
};

// ---------------- main ----------------
export const TakrawVideo: React.FC = () => {
  const f = useCurrentFrame();
  useFont();
  const ef = animFrame(f);
  const jaka = sampleTrack(JAKA_KEYS, ef);
  const jalu = sampleTrack(JALU_KEYS, ef);
  const bobJ = jaka.pose === "jaka_stance" ? Math.sin(ef / 6) * 3 : 0;
  const bobU = jalu.pose === "jalu_stance" ? Math.sin(ef / 6 + 2) * 3 : 0;
  // screen shake on the point bounce (real frames 278-284)
  const shP = f >= 278 && f < 284 ? 1 - (f - 278) / 6 : 0;
  const shX = shP * Math.sin(f * 41) * 5;
  const shY = shP * Math.cos(f * 37) * 3;
  // end-card Dutch tilt of the whole game world
  const tilt = f >= 450 ? easeInOut((f - 450) / 16) : 0;
  const airJ = clamp01(1 - (FEET_Y - jaka.y) / 430);
  const airU = clamp01(1 - (FEET_Y - jalu.y) / 430);
  // end card: the in-scene fighters fade out so the portrait Jaka
  // and the fallen Jalu are the only characters on the card
  const castOp = f >= 450 ? 1 - clamp01((f - 450) / 8) : 1;
  return (
    <AbsoluteFill style={{ background: "#05060a", overflow: "hidden" }}>
      <div style={{
        position: "absolute", inset: 0,
        transform: `translate(${shX}px, ${shY}px) rotate(${-4 * tilt}deg) scale(${1 + 0.07 * tilt})`,
        transformOrigin: "50% 50%",
      }}>
        <Stage ef={ef} f={f} />
        <Shadow cx={jaka.x} cy={FEET_Y + 8} w={150 * (0.5 + 0.5 * airJ)} opacity={(0.22 + 0.3 * airJ) * castOp} />
        <Shadow cx={jalu.x} cy={FEET_Y + 8} w={145 * (0.5 + 0.5 * airU)} opacity={(0.22 + 0.3 * airU) * castOp} />
        <Spr name={jalu.pose} cx={jalu.x} bottom={jalu.y + bobU} h={jalu.h * jalu.squash} flip={jalu.flip} rot={jalu.rot} opacity={castOp} />
        <Spr name={jaka.pose} cx={jaka.x} bottom={jaka.y + bobJ} h={jaka.h * jaka.squash} flip={jaka.flip} opacity={castOp} />
        <Ball ef={ef} />
        <FxLayer ef={ef} />
        <HealthBar f={f} who="jaka" delay={0} />
        <HealthBar f={f} who="jalu" delay={4} />
        <div style={{
          position: "absolute", left: 0, right: 0, top: 96, textAlign: "center",
          transform: `scale(${Math.max(0.01, easeOutBack((f - 8) / 14))})`,
        }}>
          <span style={{
            fontFamily: FONT, fontSize: 29, color: "#fff", background: "rgba(10,13,24,0.85)",
            border: "3px solid #ffc93c", borderRadius: 14, padding: "3px 20px", textShadow: "2px 2px 0 #10131c",
          }}>TAKRAW CLASH</span>
        </div>
        <BottomBar f={f} />
        <Captions f={f} />
        <Chips f={f} />
      </div>
      <EndCard f={f} />
    </AbsoluteFill>
  );
};
