// Zero25D720 — 2.5D STYLE TEST (deaji's "Uji coba", 2026-12-02).
// ONE scene from Zero720 — S4, Brahmagupta and the dust board,
// 628 CE — rebuilt as a layered flat illustration so deaji can
// compare it directly with the 3D version. NOT a production
// method change. Pure 2D Remotion (divs/SVG), no three.js, no
// <Audio> (the mix slice is muxed later at assembly, subtitles
// burned from the sliced .ass — same as the main pipeline).
//
// The three things under test:
//  1. WIDE framing — the whole dressed room is visible at the
//     start (the 3D S4 was a tight stage).
//  2. CAMERA PLAY + SMOOTH TRANSITIONS — one virtual camera
//     (scale/translate on the layer stack, per-layer parallax
//     factors): a slow easeInOut push-in, ONE soft 12-frame
//     slide to a marginally different angle at the "Shunya"
//     chip entrance, then an ease to a closer framing as the
//     ring blooms. No hard cut anywhere, no linear easing.
//  3. A RICHLY DRESSED ROOM — arched window with light rays,
//     patterned wall band, hanging scroll, bookshelf with
//     colourful spines + scroll jars, hanging oil lamp, rug,
//     manuscript and ink pot on the desk, foreground curtain
//     and plant silhouettes for depth.
//
// Layers back→front (parallax translate factors): back wall
// 0.35, mid-back (shelf + lamp) 0.60, mid (desk + scholar +
// ring) 1.00 (the focal plane), foreground 1.35. All layer
// content is authored on a 1000x1560 stage (frame coords +
// 140 bleed on every side) and every layer transforms about
// the desk focus, stage (510, 940) = frame (370, 800) —
// centred between the scholar and the board so the closing
// push-in crops neither.
//
// Beats (338 frames = narration line 4, 31.49s–42.75s of the
// mix): writing tallies (0–150) → chip 2 + soft slide
// (150–162) → the dot swells into the golden ring and rises
// (158–215) → the scholar's arm swaps from writing to raised
// (205–227) → hover to the end. Chips keep the FIXED stacking
// rule (chip 2 at top 200 = 104 + 96) — the chip_overlap gate
// applies to this style too.
import React, { useEffect, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import { clamp01, easeOutBack, easeOutCubic } from "./story";

export const ZERO25D_TOTAL = 338;

const useFont = () => {
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender("zero25d font"));
  useEffect(() => {
    const face = new FontFace("Baloo 2", `url(${staticFile("fonts/baloo2-700.woff2")})`, { weight: "700" });
    face.load().then(() => { (document as unknown as { fonts: FontFaceSet }).fonts.add(face); setReady(true); continueRender(handle); })
      .catch(() => { setReady(true); continueRender(handle); });
  }, [handle]);
  return ready;
};

// ---------------- easing + camera ----------------
const easeInOutCubic = (x: number) => {
  const u = clamp01(x);
  return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
};
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

type CamK = { f: number; zoom: number; x: number; y: number };
// Keyframes: wide → slow push-in (0–150) → the soft slide
// (150–162, +26px pan and a zoom step while chip 2 lands) →
// closer framing on the desk/ring (162–215) → a gentle
// breathing drift to the end (215–337). Every segment is
// interpolated with easeInOutCubic — no linear motion.
const CAM: CamK[] = [
  { f: 0, zoom: 1.0, x: 0, y: 0 },
  { f: 150, zoom: 1.12, x: 20, y: 8 },
  { f: 162, zoom: 1.15, x: 38, y: 12 },
  { f: 215, zoom: 1.27, x: 50, y: 26 },
  { f: 337, zoom: 1.31, x: 55, y: 30 },
];
const camAt = (f: number): CamK => {
  if (f <= CAM[0].f) return CAM[0];
  for (let i = 1; i < CAM.length; i++) {
    if (f <= CAM[i].f) {
      const a = CAM[i - 1], b = CAM[i];
      const t = easeInOutCubic((f - a.f) / (b.f - a.f));
      return { f, zoom: lerp(a.zoom, b.zoom, t), x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) };
    }
  }
  return CAM[CAM.length - 1];
};

const ORIGIN = "510px 940px"; // stage coords of frame (370, 800) — the desk focus
const Layer: React.FC<{
  d: number; dz?: number; cam: CamK; fx?: React.CSSProperties; children: React.ReactNode;
}> = ({ d, dz, cam, fx, children }) => {
  const z = 1 + (cam.zoom - 1) * (dz ?? d);
  return (
    <div style={{
      position: "absolute", left: -140, top: -140, width: 1000, height: 1560,
      transform: `translate(${-cam.x * d}px, ${-cam.y * d}px) scale(${z})`,
      transformOrigin: ORIGIN, pointerEvents: "none",
    }}>
      <div style={{ position: "absolute", inset: 0, ...fx }}>{children}</div>
    </div>
  );
};

// ---------------- back layer: wall, window, band, scroll, floor ----------------
const BackLayer: React.FC<{ f: number }> = ({ f }) => {
  const rayOp = 0.75 + 0.12 * Math.sin(f * 0.045 + 1);
  return (
    <>
      {/* wall */}
      <div style={{
        position: "absolute", left: 0, top: 0, width: 1000, height: 1560,
        background: "linear-gradient(180deg, #eaa75c 0%, #e09547 55%, #d37f38 100%)",
      }} />
      <div style={{
        position: "absolute", left: 0, top: 0, width: 1000, height: 1140,
        background: "repeating-linear-gradient(90deg, rgba(255,255,255,0.035) 0 46px, transparent 46px 92px)",
      }} />
      {/* patterned band across the wall */}
      <div style={{ position: "absolute", left: 0, top: 372, width: 1000, height: 4, background: "#f2c14e", opacity: 0.9 }} />
      <div style={{
        position: "absolute", left: 0, top: 376, width: 1000, height: 30, opacity: 0.88,
        background: "repeating-linear-gradient(45deg, #a83c2a 0 16px, #c8542f 16px 32px)",
      }} />
      <div style={{ position: "absolute", left: 0, top: 406, width: 1000, height: 4, background: "#f2c14e", opacity: 0.9 }} />
      {/* arched window, warm light */}
      <div style={{
        position: "absolute", left: 210, top: 390, width: 220, height: 340,
        background: "#5f3719", borderRadius: "110px 110px 14px 14px", padding: 12,
        boxShadow: "0 6px 18px rgba(90,45,5,0.35)",
      }}>
        <div style={{
          position: "relative", width: "100%", height: "100%", overflow: "hidden",
          background: "linear-gradient(180deg, #ffeec2 0%, #ffd98f 70%, #ffca66 100%)",
          borderRadius: "98px 98px 8px 8px",
        }}>
          <div style={{ position: "absolute", left: "50%", top: 0, width: 9, height: "100%", marginLeft: -4, background: "#5f3719" }} />
          <div style={{ position: "absolute", left: 0, top: "55%", width: "100%", height: 9, background: "#5f3719" }} />
          <div style={{
            position: "absolute", left: 18, top: 26, width: 62, height: 62, borderRadius: "50%",
            background: "radial-gradient(circle, rgba(255,255,255,0.95) 0%, rgba(255,255,255,0) 70%)",
          }} />
        </div>
      </div>
      {/* sun shaft from the window */}
      <div style={{
        position: "absolute", left: 420, top: 540, width: 470, height: 430, opacity: rayOp,
        background: "linear-gradient(100deg, rgba(255,232,170,0.30), rgba(255,232,170,0.03) 70%)",
        clipPath: "polygon(0 6%, 100% 46%, 100% 88%, 0 60%)",
      }} />
      {/* hanging scroll with an ink circle — the empty circle foreshadows zero */}
      <div style={{ position: "absolute", left: 380, top: 470, width: 118, height: 290 }}>
        <div style={{ position: "absolute", left: -8, top: 0, width: 134, height: 13, background: "#4e2c12", borderRadius: 6 }} />
        <div style={{
          position: "absolute", left: 0, top: 10, width: 118, height: 262,
          background: "linear-gradient(180deg, #f9efdb, #f3e3c2)", boxShadow: "0 5px 14px rgba(90,45,5,0.3)",
        }}>
          <div style={{
            position: "absolute", left: 22, top: 30, width: 74, height: 74, borderRadius: "50%",
            border: "6px solid rgba(43,38,34,0.82)",
          }} />
          <div style={{ position: "absolute", left: 30, top: 132, width: 58, height: 7, background: "rgba(43,38,34,0.55)", borderRadius: 3 }} />
          <div style={{ position: "absolute", left: 30, top: 152, width: 44, height: 7, background: "rgba(43,38,34,0.4)", borderRadius: 3 }} />
          <div style={{ position: "absolute", left: 30, top: 172, width: 52, height: 7, background: "rgba(43,38,34,0.3)", borderRadius: 3 }} />
        </div>
        <div style={{ position: "absolute", left: -8, top: 272, width: 134, height: 13, background: "#4e2c12", borderRadius: 6 }} />
      </div>
      {/* floor + baseboard */}
      <div style={{ position: "absolute", left: 0, top: 1126, width: 1000, height: 14, background: "#7a4416" }} />
      <div style={{
        position: "absolute", left: 0, top: 1140, width: 1000, height: 420,
        background: "linear-gradient(180deg, #b4622a, #96501f)",
      }} />
      <div style={{
        position: "absolute", left: 0, top: 1140, width: 1000, height: 420,
        background: "repeating-linear-gradient(90deg, rgba(0,0,0,0.09) 0 3px, transparent 3px 118px)",
      }} />
    </>
  );
};

// ---------------- mid-back layer: bookshelf + hanging lamp ----------------
type Book = { w: number; h: number; c: string; lean?: number };
const ROW_A: Book[] = [
  { w: 18, h: 64, c: "#2e7f76" }, { w: 14, h: 58, c: "#b0413e" }, { w: 20, h: 70, c: "#d9a441" },
  { w: 16, h: 62, c: "#44579e" }, { w: 22, h: 66, c: "#5d8a4a" }, { w: 15, h: 56, c: "#7a4a8c" },
  { w: 18, h: 68, c: "#c96f2e" }, { w: 16, h: 60, c: "#2e7f76" }, { w: 14, h: 64, c: "#b0413e" },
];
const ROW_C: Book[] = [
  { w: 16, h: 60, c: "#44579e" }, { w: 20, h: 68, c: "#c96f2e" }, { w: 14, h: 55, c: "#5d8a4a" },
  { w: 18, h: 63, c: "#d9a441" }, { w: 15, h: 58, c: "#b0413e", lean: 9 }, { w: 17, h: 61, c: "#2e7f76" },
  { w: 19, h: 66, c: "#7a4a8c" },
];
const BookRow: React.FC<{ books: Book[]; bottom: number }> = ({ books, bottom }) => (
  <div style={{
    position: "absolute", left: 14, right: 14, bottom, height: 84,
    display: "flex", alignItems: "flex-end",
  }}>
    {books.map((b, i) => (
      <div key={i} style={{
        width: b.w, height: b.h, background: b.c, marginRight: 4, borderRadius: "3px 3px 1px 1px",
        transform: b.lean ? `rotate(${b.lean}deg)` : undefined, transformOrigin: "50% 100%",
        boxShadow: "inset 3px 0 0 rgba(255,255,255,0.18), inset -3px 0 0 rgba(0,0,0,0.18)",
      }} />
    ))}
  </div>
);
const ScrollJar: React.FC<{ left: number }> = ({ left }) => (
  <div style={{ position: "absolute", left, bottom: 0, width: 46, height: 58 }}>
    {[8, 20, 32].map((x, i) => (
      <div key={i} style={{
        position: "absolute", left: x, top: -30, width: 6, height: 44, background: "#f7ead0",
        borderRadius: 3, transform: `rotate(${[-8, 0, 9][i]}deg)`, boxShadow: "0 0 0 1px rgba(120,85,30,0.35)",
      }} />
    ))}
    <div style={{
      position: "absolute", left: 0, bottom: 0, width: 46, height: 58, borderRadius: "8px 8px 12px 12px",
      background: "linear-gradient(90deg, #8a5a28, #c08c42, #8a5a28)",
    }} />
  </div>
);
const MidBackLayer: React.FC<{ f: number }> = ({ f }) => {
  const glow = 0.45 + 0.07 * Math.sin(f * 0.9) + 0.04 * Math.sin(f * 2.3);
  return (
    <>
      {/* bookshelf */}
      <div style={{
        position: "absolute", left: 608, top: 685, width: 220, height: 460,
        background: "#6f3f1c", borderRadius: 8, boxShadow: "0 8px 20px rgba(90,45,5,0.35)",
      }}>
        <div style={{ position: "absolute", inset: 10, background: "#54300f", borderRadius: 4 }} />
        {[112, 227, 342].map((y, i) => (
          <div key={i} style={{ position: "absolute", left: 10, top: y, width: 200, height: 11, background: "#7d4a20", borderRadius: 3 }} />
        ))}
        <BookRow books={ROW_A} bottom={348} />
        {/* middle compartment: scroll jars + a few books */}
        <div style={{ position: "absolute", left: 14, right: 14, bottom: 233, height: 84 }}>
          <ScrollJar left={6} />
          <ScrollJar left={66} />
          <div style={{ position: "absolute", right: 2, bottom: 0, display: "flex", alignItems: "flex-end" }}>
            {[{ w: 16, h: 62, c: "#b0413e" }, { w: 14, h: 56, c: "#d9a441" }, { w: 17, h: 60, c: "#44579e" }].map((b, i) => (
              <div key={i} style={{
                width: b.w, height: b.h, background: b.c, marginRight: 4, borderRadius: "3px 3px 1px 1px",
                boxShadow: "inset 3px 0 0 rgba(255,255,255,0.18), inset -3px 0 0 rgba(0,0,0,0.18)",
              }} />
            ))}
          </div>
        </div>
        <BookRow books={ROW_C} bottom={118} />
        {/* bottom compartment: a horizontal stack + a brass pot */}
        <div style={{ position: "absolute", left: 16, bottom: 8, width: 104 }}>
          {[0, 1, 2].map((i) => (
            <div key={i} style={{
              width: 96 - i * 10, height: 13, background: ["#2e7f76", "#d9a441", "#b0413e"][i],
              borderRadius: 3, marginBottom: 3, boxShadow: "inset 0 -3px 0 rgba(0,0,0,0.2)",
            }} />
          ))}
        </div>
        <div style={{
          position: "absolute", right: 22, bottom: 8, width: 44, height: 40, borderRadius: "6px 6px 14px 14px",
          background: "linear-gradient(90deg, #9a742f, #e8c268, #9a742f)",
        }} />
      </div>
      {/* hanging oil lamp */}
      <div style={{ position: "absolute", left: 690, top: 0, width: 100, height: 430 }}>
        <div style={{
          position: "absolute", left: 49, top: 0, width: 3, height: 388,
          background: "repeating-linear-gradient(180deg, #3a2c1c 0 7px, #57432a 7px 14px)",
        }} />
        <div style={{
          position: "absolute", left: -45, top: 322, width: 190, height: 190, borderRadius: "50%",
          background: "radial-gradient(circle, rgba(255,205,105,0.55) 0%, rgba(255,205,105,0) 65%)", opacity: glow,
        }} />
        <div style={{
          position: "absolute", left: 11, top: 384, width: 78, height: 32,
          background: "linear-gradient(180deg, #e8c268, #9a742f)", borderRadius: "8px 8px 40px 40px",
          boxShadow: "0 3px 8px rgba(90,45,5,0.4)",
        }} />
        <div style={{
          position: "absolute", left: 42, top: 414, width: 16, height: 16, borderRadius: "50%",
          background: "#ffd98a", boxShadow: "0 0 18px 6px rgba(255,205,105,0.75)",
        }} />
      </div>
    </>
  );
};

// ---------------- mid layer: rug, desk, dust board, ring, scholar ----------------
const TALLY_AT = [14, 30, 46, 62, 94, 110, 126, 142];
const TALLY_POS = [
  { x: 26, y: 14, r: -4 }, { x: 52, y: 14, r: 3 }, { x: 78, y: 14, r: -2 }, { x: 104, y: 14, r: 5 },
  { x: 26, y: 54, r: 3 }, { x: 52, y: 54, r: -3 }, { x: 78, y: 54, r: 4 }, { x: 104, y: 54, r: -2 },
];
const Scholar: React.FC<{ f: number }> = ({ f }) => {
  // Arm: writing (~-35° from straight-down, bobbing) until
  // the ring blooms, then a smooth swap to raised (~-80°,
  // pointing at the ring) over frames 205–227, then a gentle
  // sway. SVG rotate() is clockwise in y-down coords, so
  // NEGATIVE angles swing the downward arm toward the board
  // (viewer right); positive angles cross it over his chest —
  // the first stillgate round proved the sign the hard way.
  const damp = f < 158 ? 1 : Math.max(0, 1 - (f - 158) / 47);
  const swap = easeInOutCubic((f - 205) / 22);
  const writeAngle = -35 + (Math.sin(f * 0.32) * 2.6 + Math.sin(f * 0.11) * 1.2) * damp;
  const raisedAngle = -80 + Math.sin(Math.max(0, f - 227) * 0.06) * 1.6;
  const armAngle = lerp(writeAngle, raisedAngle, swap);
  const headTilt = -5 * easeInOutCubic((f - 170) / 40);
  const sway = Math.sin(f * 0.05) * 1.5;
  const breathe = Math.sin(f * 0.05) * 1.6;
  return (
    <svg width={460} height={470} viewBox="0 0 460 470"
      style={{ position: "absolute", left: 200, top: 692, transform: `translateY(${breathe}px)` }}>
      {/* left arm (viewer left), resting, slight sway */}
      <g transform={`rotate(${sway} 92 158)`}>
        <rect x={70} y={152} width={31} height={108} rx={15} fill="#d97722" />
        <circle cx={85} cy={270} r={12} fill="#f6c391" />
      </g>
      {/* legs + shoes */}
      <path d="M102,322 h40 v126 h-40 z" fill="#7a4a28" />
      <path d="M172,322 h40 v126 h-40 z" fill="#6e4224" />
      <rect x={92} y={446} width={54} height={17} rx={7} fill="#3a2a20" />
      <rect x={166} y={446} width={54} height={17} rx={7} fill="#3a2a20" />
      {/* robe */}
      <path d="M88,150 C80,240 76,300 74,348 L246,348 C244,300 240,240 232,150 C200,130 120,130 88,150 Z" fill="#f08a2e" />
      <path d="M196,132 C214,136 226,142 232,150 C240,240 244,300 246,348 L196,348 Z" fill="#e07f24" opacity={0.55} />
      <rect x={78} y={316} width={164} height={15} fill="#a33b2e" />
      <circle cx={160} cy={202} r={5} fill="#8a4d16" />
      <circle cx={160} cy={246} r={5} fill="#8a4d16" />
      <circle cx={160} cy={290} r={5} fill="#8a4d16" />
      <path d="M138,140 L160,168 L182,140 L172,132 L160,146 L148,132 Z" fill="#c96a1c" />
      {/* neck + head (tilts up as the ring rises) */}
      <rect x={146} y={116} width={28} height={28} fill="#f2b98a" />
      <g transform={`rotate(${headTilt} 160 130)`}>
        <circle cx={108} cy={86} r={10} fill="#f6c391" />
        <circle cx={212} cy={86} r={10} fill="#f6c391" />
        <circle cx={160} cy={82} r={52} fill="#f6c391" />
        <path d="M106,88 A54,54 0 0 1 214,88 Z" fill="#2b2622" />
        <ellipse cx={140} cy={88} rx={5} ry={6.5} fill="#26221f" />
        <ellipse cx={180} cy={88} rx={5} ry={6.5} fill="#26221f" />
        <circle cx={141.5} cy={85.5} r={1.8} fill="#fff" />
        <circle cx={181.5} cy={85.5} r={1.8} fill="#fff" />
        <path d="M131,74 q9,-5 18,-1" stroke="#26221f" strokeWidth={3.4} fill="none" strokeLinecap="round" />
        <path d="M171,73 q9,-4 18,1" stroke="#26221f" strokeWidth={3.4} fill="none" strokeLinecap="round" />
        <path d="M160,92 q5,10 -2,14" stroke="#d99a5f" strokeWidth={3} fill="none" strokeLinecap="round" />
        <path d="M148,116 q12,8 24,0" stroke="#b06a35" strokeWidth={3.2} fill="none" strokeLinecap="round" />
        <ellipse cx={126} cy={106} rx={8} ry={5} fill="#f2a56b" opacity={0.4} />
        <ellipse cx={194} cy={106} rx={8} ry={5} fill="#f2a56b" opacity={0.4} />
      </g>
      {/* right arm (viewer right) — the acting arm, origin at the shoulder */}
      <g transform={`rotate(${armAngle} 228 162)`}>
        <rect x={213} y={156} width={31} height={108} rx={15} fill="#d97722" />
        <rect x={213} y={250} width={31} height={14} fill="#a34d12" />
        <line x1={234} y1={268} x2={248} y2={304} stroke="#7a4a1c" strokeWidth={5} strokeLinecap="round" />
        <circle cx={228} cy={280} r={12} fill="#f6c391" />
      </g>
    </svg>
  );
};

const MidLayer: React.FC<{ f: number }> = ({ f }) => {
  // The dot swells (158–180), then the ring blooms out of it
  // and rises above the board (175–215, easeOutBack scale +
  // easeOutCubic rise); afterwards it hovers with a slow bob
  // and a pulsing halo.
  const swell = easeOutCubic((f - 158) / 22);
  const bloom = easeOutBack((f - 175) / 40);
  const rise = easeOutCubic((f - 175) / 40);
  const ringScale = Math.max(0.001, bloom) * 1.0;
  const ringY = -74 * rise + (f > 215 ? Math.sin((f - 215) * 0.05) * 5 : 0);
  const haloOp = clamp01((f - 180) / 25) * (0.6 + 0.18 * Math.sin(Math.max(0, f - 215) * 0.07));
  const dotScale = (1 + 0.1 * Math.sin(f * 0.15)) * (1 + swell * 1.3);
  const dotOp = 1 - clamp01((f - 178) / 12);
  const sparkP = clamp01((f - 184) / 24);
  return (
    <>
      {/* rug */}
      <div style={{
        position: "absolute", left: 285, top: 1085, width: 540, height: 105, borderRadius: "50%",
        background: "#a83c2a", border: "5px solid #d9a441", opacity: 0.96,
      }}>
        <div style={{
          position: "absolute", inset: 11, borderRadius: "50%",
          border: "3px dashed rgba(247,234,208,0.65)",
        }} />
      </div>
      {/* ground shadows */}
      <div style={{
        position: "absolute", left: 330, top: 1150, width: 480, height: 30, borderRadius: "50%",
        background: "radial-gradient(ellipse, rgba(60,30,5,0.28) 0%, rgba(60,30,5,0) 70%)",
      }} />
      <div style={{
        position: "absolute", left: 230, top: 1154, width: 240, height: 22, borderRadius: "50%",
        background: "radial-gradient(ellipse, rgba(60,30,5,0.25) 0%, rgba(60,30,5,0) 70%)",
      }} />
      {/* desk */}
      <div style={{ position: "absolute", left: 350, top: 995, width: 440, height: 170 }}>
        <div style={{
          position: "absolute", left: 0, top: 0, width: 440, height: 27, borderRadius: 8,
          background: "linear-gradient(180deg, #8a5427, #6f3f1c)", boxShadow: "0 4px 10px rgba(60,30,5,0.35)",
        }} />
        <div style={{ position: "absolute", left: 14, top: 27, width: 412, height: 92, background: "#5f3719" }}>
          <div style={{ position: "absolute", left: 26, top: 14, width: 168, height: 62, border: "3px solid rgba(0,0,0,0.25)", borderRadius: 6 }} />
          <div style={{ position: "absolute", right: 26, top: 14, width: 168, height: 62, border: "3px solid rgba(0,0,0,0.25)", borderRadius: 6 }} />
          <div style={{ position: "absolute", left: 102, top: 40, width: 11, height: 11, borderRadius: "50%", background: "#d9a441" }} />
          <div style={{ position: "absolute", right: 102, top: 40, width: 11, height: 11, borderRadius: "50%", background: "#d9a441" }} />
        </div>
        <div style={{ position: "absolute", left: 22, top: 112, width: 27, height: 58, background: "#4e2c12" }} />
        <div style={{ position: "absolute", right: 22, top: 112, width: 27, height: 58, background: "#4e2c12" }} />
      </div>
      {/* palm-leaf manuscript on the desk's left end */}
      <div style={{ position: "absolute", left: 368, top: 972, width: 92, height: 30, transform: "rotate(-2deg)" }}>
        {[0, 1, 2].map((i) => (
          <div key={i} style={{
            position: "absolute", left: i * 3, top: i * 8, width: 88, height: 12, borderRadius: 6,
            background: i === 2 ? "#f7ead0" : "#e8d5ac", boxShadow: "inset 0 -2px 0 rgba(120,85,30,0.4)",
          }} />
        ))}
      </div>
      {/* dust board */}
      <div style={{
        position: "absolute", left: 420, top: 932, width: 300, height: 96, borderRadius: 10,
        backgroundColor: "#efdbA6", border: "3px solid #b98d4f",
        transform: "rotate(-1.2deg)", boxShadow: "0 4px 8px rgba(60,30,5,0.3), inset 0 0 18px rgba(150,110,50,0.35)",
        backgroundImage: "linear-gradient(rgba(150,110,50,0.16) 1px, transparent 1px), linear-gradient(90deg, rgba(150,110,50,0.16) 1px, transparent 1px)",
        backgroundSize: "30px 30px",
      }}>
        {/* tallies appear one by one while he writes */}
        {TALLY_POS.map((t, i) => {
          const s = easeOutBack((f - TALLY_AT[i]) / 10);
          if (s <= 0) return null;
          return (
            <div key={i} style={{
              position: "absolute", left: t.x, top: t.y, width: 5, height: 22, borderRadius: 2.5,
              background: "#6e4f22", opacity: clamp01((f - TALLY_AT[i]) / 5),
              transform: `rotate(${t.r}deg) scale(${Math.max(0.01, s)})`,
            }} />
          );
        })}
        {/* the gate crossbar over the first four tallies */}
        {f >= 78 && (
          <div style={{
            position: "absolute", left: 20, top: 25, width: 100, height: 5, borderRadius: 2.5,
            background: "#6e4f22", transform: `rotate(11deg) scale(${Math.max(0.01, easeOutBack((f - 78) / 10))})`,
            transformOrigin: "0 50%", opacity: clamp01((f - 78) / 5),
          }} />
        )}
        {/* warm light the ring casts back onto the board */}
        <div style={{
          position: "absolute", left: 75, top: 6, width: 150, height: 74, borderRadius: "50%",
          background: "radial-gradient(ellipse, rgba(255,194,62,0.5) 0%, rgba(255,194,62,0) 70%)",
          opacity: haloOp * 0.8,
        }} />
      </div>
      {/* ink pot on the desk's right end */}
      <div style={{
        position: "absolute", left: 748, top: 972, width: 27, height: 22, borderRadius: "5px 5px 8px 8px",
        background: "linear-gradient(180deg, #3a3230, #241f1d)",
      }}>
        <div style={{ position: "absolute", left: 5, top: 3, width: 8, height: 5, borderRadius: "50%", background: "rgba(255,255,255,0.35)" }} />
      </div>
      {/* the dot (bindu) on the board */}
      {dotOp > 0 && (
        <div style={{
          position: "absolute", left: 562, top: 972, width: 16, height: 16, borderRadius: "50%",
          background: "radial-gradient(circle at 35% 35%, #a8742a, #5f3c0e)",
          transform: `scale(${dotScale})`, opacity: dotOp,
          boxShadow: "0 0 10px 2px rgba(255,170,40,0.45)",
        }} />
      )}
      {/* the golden ring — zero itself */}
      {f >= 172 && (
        <>
          <div style={{
            position: "absolute", left: 465, top: 875, width: 210, height: 210, borderRadius: "50%",
            background: "radial-gradient(circle, rgba(255,194,62,0.55) 0%, rgba(255,194,62,0) 65%)",
            transform: `translateY(${ringY}px) scale(${0.25 + ringScale * 0.75})`, opacity: haloOp,
          }} />
          <div style={{
            position: "absolute", left: 518, top: 928, width: 104, height: 104, borderRadius: "50%",
            border: "13px solid #ffc23e",
            boxShadow: "0 0 26px 6px rgba(255,194,62,0.65), inset 0 0 12px rgba(255,150,20,0.55)",
            transform: `translateY(${ringY}px) scale(${ringScale})`,
            opacity: clamp01((f - 172) / 8),
          }} />
          {/* sparkle burst as it blooms */}
          {sparkP > 0 && sparkP < 1 && [15, 75, 135, 195, 255, 315].map((deg, i) => {
            const rad = (deg * Math.PI) / 180;
            const dist = easeOutCubic(sparkP) * 52;
            return (
              <div key={i} style={{
                position: "absolute",
                left: 570 + Math.cos(rad) * dist - 4, top: 912 + ringY * 0.6 + Math.sin(rad) * dist - 4,
                width: 8, height: 8, borderRadius: "50%", background: "#ffd873",
                boxShadow: "0 0 8px 2px rgba(255,200,80,0.8)", opacity: 1 - sparkP,
              }} />
            );
          })}
        </>
      )}
      {/* the scholar stands at the desk's left end, arm over the board */}
      <Scholar f={f} />
    </>
  );
};

// ---------------- foreground layer: curtain + plant silhouettes ----------------
const ForegroundLayer: React.FC = () => (
  <>
    {/* curtain edge, left */}
    <div style={{
      position: "absolute", left: 30, top: 0, width: 240, height: 900,
      background: "repeating-linear-gradient(90deg, #7e2f2a 0 26px, #93382f 26px 52px)",
      clipPath: "polygon(0 0, 100% 0, 92% 88%, 78% 100%, 55% 90%, 30% 100%, 12% 90%, 0 98%)",
    }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: "100%", height: 54, background: "rgba(0,0,0,0.22)" }} />
      <div style={{ position: "absolute", left: 0, top: 596, width: "100%", height: 15, background: "#d9a441", opacity: 0.85 }} />
    </div>
    {/* plant, bottom right */}
    <div style={{ position: "absolute", left: 730, top: 1235, width: 120, height: 130 }}>
      {[
        { r: -52, h: 118 }, { r: -30, h: 148 }, { r: -12, h: 134 },
        { r: 10, h: 150 }, { r: 32, h: 126 }, { r: 54, h: 104 },
      ].map((leaf, i) => (
        <div key={i} style={{
          position: "absolute", left: "50%", bottom: 96, width: 30, height: leaf.h, marginLeft: -15,
          background: "linear-gradient(180deg, #356b38, #274d2a)", borderRadius: "50% 50% 50% 50% / 60% 60% 40% 40%",
          transform: `rotate(${leaf.r}deg)`, transformOrigin: "50% 100%",
        }} />
      ))}
      <div style={{
        position: "absolute", left: 6, bottom: 88, width: 108, height: 14, borderRadius: 6,
        background: "#5d3a22",
      }} />
      <div style={{
        position: "absolute", left: 0, bottom: 0, width: 120, height: 92,
        background: "linear-gradient(180deg, #54341e, #3c2413)",
        clipPath: "polygon(4% 0, 96% 0, 80% 100%, 20% 100%)",
      }} />
    </div>
    {/* a dark cushion corner, bottom left */}
    <div style={{
      position: "absolute", left: -30, top: 1340, width: 250, height: 140, borderRadius: 44,
      background: "#6e2a24",
    }} />
  </>
);

// ---------------- info chips (identical to Zero720's S4 pair) ----------------
const FONT = "'Baloo 2', sans-serif";
const GOLD = "#ffc98a";
const PINK = "#ffb3c8";
const chipBase: React.CSSProperties = {
  fontFamily: FONT, fontWeight: 800, color: "#fff", textAlign: "center",
  background: "rgba(8, 11, 16, 0.94)", border: "2px solid rgba(255,255,255,0.5)",
  borderRadius: 16, padding: "12px 24px", letterSpacing: 0.4, whiteSpace: "nowrap",
};
const Chip: React.FC<{
  f: number; top: number; delay: number; accent: string; fontSize?: number; children: React.ReactNode;
}> = ({ f, top, delay, accent, fontSize = 34, children }) => {
  if (f < delay) return null;
  const o = Math.min(clamp01((f - delay) / 8), clamp01((ZERO25D_TOTAL - 1 - f) / 10));
  const pop = easeOutBack((f - delay) / 12);
  return (
    <div style={{
      position: "absolute", top, left: 0, right: 0, display: "flex", justifyContent: "center",
      opacity: o, transform: `translateY(${(1 - o) * -8}px) scale(${0.85 + 0.15 * pop})`, pointerEvents: "none",
    }}>
      <div style={{ ...chipBase, fontSize, borderColor: accent, color: accent }}>{children}</div>
    </div>
  );
};

export const Zero25DVideo: React.FC = () => {
  const f = useCurrentFrame();
  const fontReady = useFont();
  if (!fontReady) return null;
  const cam = camAt(f);
  return (
    <AbsoluteFill style={{ background: "#d37f38", overflow: "hidden" }}>
      <Layer d={0.35} cam={cam}><BackLayer f={f} /></Layer>
      <Layer d={0.6} cam={cam}><MidBackLayer f={f} /></Layer>
      <Layer d={1.0} cam={cam}><MidLayer f={f} /></Layer>
      <Layer d={1.35} dz={0.8} cam={cam} fx={{ filter: "blur(1.6px) brightness(0.88)" }}>
        <ForegroundLayer />
      </Layer>
      <Chip f={f} top={104} delay={4} accent={GOLD}>628 — nol menjadi angka</Chip>
      <Chip f={f} top={200} delay={150} accent={PINK} fontSize={31}>Shunya: kehampaan</Chip>
    </AbsoluteFill>
  );
};
