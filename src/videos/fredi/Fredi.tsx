// Fredi720 — 2.5D flat-illustration story cartoon (@wayan_fredi style).
// Painterly plates (720x1440) are camera'd with per-shot scale/focus/drift;
// flat SVG characters ride on their own slightly-weaker parallax layer;
// scene overlays (bubbles, gauge, lever, lights) live INSIDE the plate
// transform so they stick to the pictured cooker. Silent by design — the
// narration mix is muxed locally after the GitHub render.
import React, { useState } from "react";
import {
  AbsoluteFill, Img, continueRender, delayRender, staticFile, useCurrentFrame,
} from "remotion";
import kitchenUrl from "./assets/kitchen.jpg";
import cutawayUrl from "./assets/cutaway.jpg";
import mechanismUrl from "./assets/mechanism.jpg";
import diningUrl from "./assets/dining.jpg";
import { TOTAL, SHOTS, shotAt, camAt, shotProgress, type Cam, type PlateKey } from "./story";
import { Ibu, Anak } from "./chars";

export const FREDI_FRAMES = TOTAL;

const PLATES: Record<PlateKey, string> = {
  kitchen: kitchenUrl,
  cutaway: cutawayUrl,
  mechanism: mechanismUrl,
  dining: diningUrl,
};

const OUT = "#211d18";
const FONT = "Baloo2, 'DejaVu Sans', sans-serif";

const useBaloo = () => {
  const [handle] = useState(() => delayRender("load-baloo-fredi"));
  useState(() => {
    const f = new FontFace("Baloo2", `url(${staticFile("fonts/baloo2-700.woff2")})`, { weight: "700" });
    f.load()
      .then(() => { (document as unknown as { fonts: FontFaceSet }).fonts.add(f); continueRender(handle); })
      .catch(() => continueRender(handle));
  });
};

/** deterministic pseudo-random from an index (stable across renders) */
const rnd = (i: number, s = 0) => {
  const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/* ---------------- plate + camera ---------------- */

const PlateLayer: React.FC<{ src: string; cam: Cam; children?: React.ReactNode }> = ({ src, cam, children }) => (
  <div
    style={{
      position: "absolute",
      width: 720,
      height: 1440,
      left: 360 - cam.fx * 720,
      top: 640 - cam.fy * 1440,
      transformOrigin: `${cam.fx * 720}px ${cam.fy * 1440}px`,
      transform: `translate(${cam.tx}px, ${cam.ty}px) scale(${cam.scale})`,
    }}
  >
    <Img src={src} style={{ width: 720, height: 1440, display: "block" }} />
    {children}
  </div>
);

/** Characters: same camera, much weaker — a touch of parallax. The factor
 * must stay small: scaling around the frame centre pushes edge-placed
 * characters out of frame (proven in the first stillgate pass). */
const CharLayer: React.FC<{ cam: Cam; children?: React.ReactNode }> = ({ cam, children }) => (
  <AbsoluteFill
    style={{
      transform: `translate(${cam.tx * 0.6}px, ${cam.ty * 0.6}px) scale(${1 + (cam.scale - 1) * 0.45})`,
      transformOrigin: "360px 640px",
    }}
  >
    {children}
  </AbsoluteFill>
);

const Place: React.FC<{ cx: number; bottom: number; height: number; children: React.ReactNode }> = ({
  cx, bottom, height, children,
}) => (
  <div style={{ position: "absolute", left: cx * 720 - height / 4, bottom, width: height / 2, height }}>
    {children}
  </div>
);

/* ---------------- in-plate overlays (plate px coords) ---------------- */

/** Cooker switch light on the kitchen plate (cooker switch ≈ 472, 871). */
const CookLight: React.FC<{ color: string }> = ({ color }) => (
  <>
    <div
      style={{
        position: "absolute", left: 472 - 48, top: 871 - 48, width: 96, height: 96, borderRadius: "50%",
        background: `radial-gradient(circle, ${color} 0%, transparent 65%)`, opacity: 0.85,
      }}
    />
    <div
      style={{
        position: "absolute", left: 472 - 10, top: 871 - 10, width: 20, height: 20, borderRadius: "50%",
        background: color, border: "3px solid rgba(30,20,10,0.45)",
      }}
    />
  </>
);

const Bubbles: React.FC<{ frame: number }> = ({ frame }) => (
  <svg style={{ position: "absolute", left: 0, top: 0 }} width={720} height={1440} viewBox="0 0 720 1440">
    {Array.from({ length: 22 }, (_, i) => {
      const x = 205 + rnd(i, 1) * 310;
      const r = 4 + rnd(i, 2) * 8;
      const p = (frame * (0.006 + rnd(i, 3) * 0.008) + rnd(i, 4)) % 1;
      const y = 1035 - p * 265;
      return (
        <circle key={i} cx={x} cy={y} r={r} fill="rgba(255,255,255,0.45)" stroke="rgba(255,255,255,0.85)" strokeWidth={2} />
      );
    })}
  </svg>
);

const Steam: React.FC<{ frame: number; count: number; big?: boolean }> = ({ frame, count, big }) => {
  const xs = [255, 335, 420, 480];
  return (
    <svg style={{ position: "absolute", left: 0, top: 0 }} width={720} height={1440} viewBox="0 0 720 1440">
      {xs.slice(0, count).map((x, i) => {
        const p = (frame * 0.008 + i * 0.27) % 1;
        const drift = Math.sin(p * 5 + i) * 10;
        return (
          <g key={i} transform={`translate(${x + drift} ${700 - p * 80}) scale(${big ? 1.35 : 1})`} opacity={Math.sin(p * Math.PI) * 0.55}>
            <path
              d="M0,0 C -20,-45 20,-85 0,-130 C -15,-160 12,-190 0,-225"
              fill="none"
              stroke="#cfe0ee"
              strokeWidth={big ? 15 : 11}
              strokeLinecap="round"
            />
          </g>
        );
      })}
    </svg>
  );
};

/** Dial thermometer pinned over the pot's upper right (plate 430..590,
 * 532..702 — kept inside the zoomed camera's visible plate region). */
const Gauge: React.FC<{ temp: number }> = ({ temp }) => {
  const angle = -120 + ((temp - 40) / 80) * 240;
  return (
    <svg style={{ position: "absolute", left: 430, top: 532 }} width={160} height={170} viewBox="0 0 160 170">
      <circle cx={80} cy={78} r={64} fill="#fdfdf6" stroke={OUT} strokeWidth={6} />
      <path d="M 30 44 A 64 64 0 0 1 130 44" fill="none" stroke="#e2543e" strokeWidth={7} />
      {Array.from({ length: 9 }, (_, i) => {
        const a = ((-120 + i * 30 - 90) * Math.PI) / 180;
        const x1 = 80 + Math.cos(a) * 50, y1 = 78 + Math.sin(a) * 50;
        const x2 = 80 + Math.cos(a) * 58, y2 = 78 + Math.sin(a) * 58;
        return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={OUT} strokeWidth={3} />;
      })}
      <g transform={`rotate(${angle} 80 78)`}>
        <line x1={80} y1={78} x2={80} y2={32} stroke="#c22e1c" strokeWidth={6} strokeLinecap="round" />
      </g>
      <circle cx={80} cy={78} r={8} fill={OUT} />
      <text x={80} y={128} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={27} fill={OUT}>
        {Math.round(temp)}°C
      </text>
      <circle cx={80} cy={6} r={6} fill="#c9962e" stroke={OUT} strokeWidth={3} />
    </svg>
  );
};

const RiceGrains: React.FC<{ p: number }> = ({ p }) => (
  <svg style={{ position: "absolute", left: 0, top: 0 }} width={720} height={1440} viewBox="0 0 720 1440">
    {Array.from({ length: 26 }, (_, i) => {
      const x = 215 + rnd(i, 5) * 300;
      const y = 790 + rnd(i, 6) * 220;
      const rot = rnd(i, 7) * 160 - 80;
      const s = 1 + p * 0.5;
      return (
        <ellipse
          key={i} cx={x} cy={y} rx={14} ry={6.5}
          fill="#ffffff" stroke="#cbbfa8" strokeWidth={1.6} opacity={0.92}
          transform={`rotate(${rot} ${x} ${y}) scale(1)`}
          style={{ transform: `scale(${s})`, transformOrigin: `${x}px ${y}px` }}
        />
      );
    })}
  </svg>
);

const FluffyRice: React.FC = () => (
  <svg style={{ position: "absolute", left: 0, top: 0 }} width={720} height={1440} viewBox="0 0 720 1440">
    {[
      [255, 748, 62, 30], [330, 728, 74, 36], [410, 730, 70, 34], [478, 750, 58, 28],
      [295, 762, 66, 28], [368, 758, 78, 32], [445, 766, 62, 26],
    ].map(([x, y, rx, ry], i) => (
      <ellipse key={i} cx={x} cy={y} rx={rx} ry={ry} fill="#fffdf6" stroke="#ddd3c0" strokeWidth={2.5} />
    ))}
    {Array.from({ length: 16 }, (_, i) => (
      <ellipse
        key={`g${i}`} cx={250 + rnd(i, 8) * 260} cy={716 + rnd(i, 9) * 44} rx={11} ry={5}
        fill="#ffffff" stroke="#d8cdb6" strokeWidth={1.4}
        transform={`rotate(${rnd(i, 10) * 120 - 60} ${250 + rnd(i, 8) * 260} ${716 + rnd(i, 9) * 44})`}
      />
    ))}
  </svg>
);

const HeatWaves: React.FC<{ frame: number }> = ({ frame }) => (
  <svg style={{ position: "absolute", left: 0, top: 0 }} width={720} height={1440} viewBox="0 0 720 1440">
    {[225, 305, 385, 460].map((x, i) => {
      const p = ((frame * 1.6 + i * 23) % 46) / 46;
      return (
        <path
          key={i}
          d={`M${x},1150 C ${x - 13},1122 ${x + 13},1096 ${x},1068 C ${x - 10},1046 ${x + 10},1028 ${x},1006`}
          fill="none" stroke="#ff7a26" strokeWidth={7} strokeLinecap="round"
          opacity={0.8 * (1 - p)}
          transform={`translate(0 ${-p * 42})`}
        />
      );
    })}
  </svg>
);

/** Ferrite magnet glow (mechanism plate: magnet centre 346, 518). */
const MagnetGlow: React.FC<{ opacity: number }> = ({ opacity }) => (
  <div
    style={{
      position: "absolute", left: 346 - 155, top: 518 - 155, width: 310, height: 310, borderRadius: "50%",
      background: "radial-gradient(circle, rgba(255,196,64,0.9) 0%, rgba(255,150,30,0.4) 55%, transparent 72%)",
      opacity,
    }}
  />
);

/** Brass lever drawn over the painted one; pivot at plate (338, 734). */
const Lever: React.FC<{ angle: number }> = ({ angle }) => (
  <svg style={{ position: "absolute", left: 0, top: 0 }} width={720} height={1440} viewBox="0 0 720 1440">
    <g transform={`rotate(${angle} 338 734)`}>
      <line x1={338} y1={734} x2={80} y2={994} stroke={OUT} strokeWidth={42} strokeLinecap="round" />
      <line x1={338} y1={734} x2={80} y2={994} stroke="#d9a83c" strokeWidth={28} strokeLinecap="round" />
    </g>
    <circle cx={338} cy={734} r={28} fill="#d9a83c" stroke={OUT} strokeWidth={6} />
    <circle cx={338} cy={734} r={9} fill="#8a6420" />
  </svg>
);

const MechLabels: React.FC = () => (
  <svg style={{ position: "absolute", left: 0, top: 0 }} width={720} height={1440} viewBox="0 0 720 1440">
    {[
      { text: "magnet ferit", tx: 100, ty: 338, sx: 282, sy: 350, lx: 300, ly: 401 },
      { text: "tuas", tx: 470, ty: 806, sx: 462, sy: 796, lx: 360, ly: 752 },
      { text: "pegas", tx: 488, ty: 1016, sx: 480, sy: 1006, lx: 452, ly: 1010 },
    ].map((l, i) => (
      <g key={i}>
        <line x1={l.sx} y1={l.sy} x2={l.lx} y2={l.ly} stroke={OUT} strokeWidth={3.5} />
        <circle cx={l.lx} cy={l.ly} r={6} fill={OUT} />
        <text
          x={l.tx} y={l.ty} fontFamily={FONT} fontWeight={700} fontSize={32} fill="#2a2118"
          stroke="#fdf6e9" strokeWidth={7} style={{ paintOrder: "stroke" }}
        >
          {l.text}
        </text>
      </g>
    ))}
  </svg>
);

const TempChip: React.FC<{ pop: number }> = ({ pop }) => (
  <div
    style={{
      position: "absolute", left: 448, top: 322,
      transform: `scale(${0.6 + 0.4 * pop}) rotate(-4deg)`,
      background: OUT, color: "#ffd93b", fontFamily: FONT, fontWeight: 700, fontSize: 32,
      padding: "8px 20px", borderRadius: 999, border: "3px solid #ffd93b",
    }}
  >
    103°C
  </div>
);

const KlikBurst: React.FC<{ t: number }> = ({ t }) => {
  // t = frames since the snap; visible ~22 frames
  if (t < 0 || t > 22) return null;
  const pop = Math.min(1, t / 3);
  const scale = 0.5 + 0.62 * pop;
  const opacity = t > 16 ? 1 - (t - 16) / 6 : 1;
  const pts: string[] = [];
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12;
    const r = i % 2 === 0 ? 104 : 48;
    pts.push(`${300 + Math.cos(a) * r},${688 + Math.sin(a) * r}`);
  }
  return (
    <svg style={{ position: "absolute", left: 0, top: 0, opacity }} width={720} height={1440} viewBox="0 0 720 1440">
      <g transform={`translate(300 688) scale(${scale}) translate(-300 -688)`}>
        <polygon points={pts.join(" ")} fill="#ffd93b" stroke={OUT} strokeWidth={5} strokeLinejoin="round" />
        <text
          x={300} y={706} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={47}
          fill={OUT} transform="rotate(-8 300 688)"
        >
          KLIK!
        </text>
      </g>
    </svg>
  );
};

/* ---------------- the composition ---------------- */

export const Fredi: React.FC = () => {
  useBaloo();
  const frame = useCurrentFrame();
  const idx = shotAt(frame);
  const shot = SHOTS[idx];
  const local = frame - shot.from;
  const p = shotProgress(frame);
  const cam = camAt(frame);

  // S8 lever snap at local 30: 4-frame swing, then hold; shake 4 frames.
  const snapT = local - 30;
  const leverAngle = idx === 7 ? (snapT < 0 ? 0 : snapT >= 4 ? -34 : -34 * (snapT / 4)) : 0;
  const shake =
    idx === 7 && snapT >= 0 && snapT < 4
      ? [[3, 0], [-3, 1], [2, -1], [-1, 0]][snapT]
      : [0, 0];

  return (
    <AbsoluteFill style={{ background: "#f3e7d3", transform: `translate(${shake[0]}px, ${shake[1]}px)` }}>
      <PlateLayer src={PLATES[shot.plate]} cam={cam}>
        {idx === 0 && <CookLight color="#ff2d1e" />}
        {idx === 2 && (
          <>
            <Bubbles frame={frame} />
            <Gauge temp={100} />
            <Steam frame={frame} count={2} />
          </>
        )}
        {idx === 3 && (
          <>
            <RiceGrains p={p} />
            <Steam frame={frame} count={3} />
          </>
        )}
        {idx === 4 && (
          <>
            <HeatWaves frame={frame} />
            <Gauge temp={100 + 3.5 * p * p * (3 - 2 * p)} />
            <Steam frame={frame} count={4} />
          </>
        )}
        {idx === 5 && (
          <>
            <MagnetGlow opacity={0.55} />
            <Lever angle={0} />
            <MechLabels />
          </>
        )}
        {idx === 6 && (
          <>
            <MagnetGlow opacity={0.55 * (1 - p)} />
            <Lever angle={0} />
            {p > 0.45 && <TempChip pop={Math.min(1, (p - 0.45) / 0.12)} />}
          </>
        )}
        {idx === 7 && (
          <>
            <Lever angle={leverAngle} />
            <KlikBurst t={snapT} />
          </>
        )}
        {(idx === 8 || idx === 10) && <CookLight color="#ffb020" />}
        {idx === 9 && (
          <>
            <FluffyRice />
            <Steam frame={frame} count={4} big />
          </>
        )}
      </PlateLayer>

      <CharLayer cam={cam}>
        {idx === 0 && (
          <Place cx={0.27} bottom={0} height={600}>
            <Ibu pose="press" mouth="open" frame={frame} />
          </Place>
        )}
        {idx === 1 && (
          <Place cx={0.15} bottom={6} height={330}>
            <Ibu pose="point" mouth="smile" frame={frame} phase={11} />
          </Place>
        )}
        {idx === 8 &&
          (local < 85 ? (
            <Place cx={0.76} bottom={0} height={500}>
              <Ibu pose="stand" mouth="smile" frame={frame} phase={23} />
            </Place>
          ) : (
            <Place cx={0.76 + 0.2 * ((local - 85) / Math.max(1, shot.to - shot.from - 85))} bottom={0} height={500}>
              <Ibu pose="walk" mouth="smile" frame={frame} phase={23} />
            </Place>
          ))}
        {idx === 10 && (
          <Place cx={0.3} bottom={0} height={520}>
            <Ibu pose="shrug" mouth="flat" frame={frame} phase={5} />
          </Place>
        )}
        {idx === 11 && (
          <>
            <Place cx={0.21} bottom={0} height={500}>
              <Ibu pose="wave" mouth="smile" frame={frame} />
            </Place>
            <Place cx={0.79} bottom={0} height={350}>
              <Anak pose="stand" mouth="smile" frame={frame} />
            </Place>
          </>
        )}
      </CharLayer>
    </AbsoluteFill>
  );
};
