// Flat SVG characters in the @wayan_fredi design language: HUGE round pale
// head, dot eyes (blink = swap to line eyes), small line mouth, red blush
// strokes, tiny body, stick arms/legs, thick black outlines everywhere.
// Motion is deliberately limited — poses swap, heads stay still, the camera
// does the storytelling. viewBox 0 0 300 600 (head cy 130 r 92, feet ~575).
import React from "react";

export type Pose = "stand" | "point" | "press" | "shrug" | "wave" | "walk";
export type Mouth = "flat" | "smile" | "open" | "wow";

const OUT = "#211d18";
const SKIN = "#ffe9d6";

type Pt = [number, number];

const Arm: React.FC<{ pts: Pt[] }> = ({ pts }) => (
  <>
    <polyline
      points={pts.map((p) => p.join(",")).join(" ")}
      fill="none"
      stroke={OUT}
      strokeWidth={13}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx={pts[pts.length - 1][0]} cy={pts[pts.length - 1][1]} r={10} fill={SKIN} stroke={OUT} strokeWidth={5} />
  </>
);

const Leg: React.FC<{ hip: Pt; foot: Pt }> = ({ hip, foot }) => (
  <>
    <line x1={hip[0]} y1={hip[1]} x2={foot[0]} y2={foot[1]} stroke={OUT} strokeWidth={13} strokeLinecap="round" />
    <ellipse cx={foot[0] + 4} cy={foot[1] + 4} rx={16} ry={7} fill={OUT} />
  </>
);

const Face: React.FC<{ mouth: Mouth; blink: boolean; hair: "bun" | "boy" }> = ({ mouth, blink, hair }) => (
  <>
    {/* head */}
    <circle cx={150} cy={130} r={92} fill={SKIN} stroke={OUT} strokeWidth={7} />
    {/* hair cap + (ibu) bun */}
    {hair === "bun" && <circle cx={150} cy={30} r={27} fill="#2b2118" stroke={OUT} strokeWidth={6} />}
    <path
      d="M59,138 A91,91 0 0 1 241,138 L226,116 A78,72 0 0 0 74,116 Z"
      fill={hair === "bun" ? "#2b2118" : "#3a2a18"}
      stroke={OUT}
      strokeWidth={5}
      strokeLinejoin="round"
    />
    {/* eyes: dots, or lines while blinking */}
    {blink ? (
      <>
        <line x1={104} y1={134} x2={128} y2={134} stroke={OUT} strokeWidth={6} strokeLinecap="round" />
        <line x1={172} y1={134} x2={196} y2={134} stroke={OUT} strokeWidth={6} strokeLinecap="round" />
      </>
    ) : (
      <>
        <circle cx={116} cy={132} r={7.5} fill={OUT} />
        <circle cx={184} cy={132} r={7.5} fill={OUT} />
      </>
    )}
    {/* blush strokes */}
    <line x1={84} y1={164} x2={106} y2={159} stroke="#e2543e" strokeWidth={5} strokeLinecap="round" />
    <line x1={194} y1={159} x2={216} y2={164} stroke="#e2543e" strokeWidth={5} strokeLinecap="round" />
    {/* mouth variants */}
    {mouth === "flat" && <line x1={136} y1={170} x2={164} y2={170} stroke={OUT} strokeWidth={6} strokeLinecap="round" />}
    {mouth === "smile" && (
      <path d="M134,164 Q150,184 166,164" fill="none" stroke={OUT} strokeWidth={6} strokeLinecap="round" />
    )}
    {mouth === "open" && <ellipse cx={150} cy={172} rx={8} ry={11} fill="#7a2e22" stroke={OUT} strokeWidth={4} />}
    {mouth === "wow" && <circle cx={150} cy={174} r={11} fill="#7a2e22" stroke={OUT} strokeWidth={4} />}
  </>
);

type CharProps = {
  pose: Pose;
  mouth?: Mouth;
  frame: number;
  /** blink phase offset so characters don't blink in sync */
  phase?: number;
};

const useBlink = (frame: number, phase: number) => (frame + phase) % 100 < 6;

/** Arm point sets per pose. Shoulders: L(108,248) R(192,248). */
const armsFor = (pose: Pose, frame: number): { l: Pt[]; r: Pt[]; waveDeg?: number } => {
  const standL: Pt[] = [[108, 248], [76, 322], [68, 398]];
  const standR: Pt[] = [[192, 248], [224, 322], [232, 398]];
  switch (pose) {
    case "point":
      return { l: standL, r: [[192, 248], [246, 224], [294, 188]] };
    case "press":
      return { l: standL, r: [[192, 248], [242, 302], [284, 376]] };
    case "shrug":
      return { l: [[108, 248], [64, 292], [56, 220]], r: [[192, 248], [236, 292], [244, 220]] };
    case "wave":
      return { l: standL, r: [[192, 248], [240, 192], [254, 116]], waveDeg: Math.sin(frame * 0.35) * 13 };
    case "walk": {
      const s = Math.floor(frame / 6) % 2 === 0 ? 8 : -8;
      return {
        l: [[108, 248], [78, 322], [70 + s, 398]],
        r: [[192, 248], [222, 322], [230 - s, 398]],
      };
    }
    default:
      return { l: standL, r: standR };
  }
};

export const Ibu: React.FC<CharProps> = ({ pose, mouth = "smile", frame, phase = 0 }) => {
  const arms = armsFor(pose, frame);
  const step = pose === "walk" ? (Math.floor(frame / 6) % 2 === 0 ? 1 : -1) : 0;
  return (
    <svg viewBox="0 0 300 600" width="100%" height="100%">
      {/* legs (dress covers the hips) */}
      <Leg hip={[126, 452]} foot={[118 + step * 17, 566]} />
      <Leg hip={[174, 452]} foot={[182 - step * 17, 566]} />
      {/* arms behind the dress */}
      <Arm pts={arms.l} />
      {arms.waveDeg !== undefined ? (
        <g transform={`rotate(${arms.waveDeg} 192 248)`}>
          <Arm pts={arms.r} />
        </g>
      ) : (
        <Arm pts={arms.r} />
      )}
      {/* pink daster dress */}
      <path
        d="M112,222 L188,222 L216,462 Q150,478 84,462 Z"
        fill="#f2a7bb"
        stroke={OUT}
        strokeWidth={6}
        strokeLinejoin="round"
      />
      <path d="M96,392 Q150,404 204,392" fill="none" stroke={OUT} strokeWidth={4} opacity={0.45} />
      <Face mouth={mouth} blink={useBlink(frame, phase)} hair="bun" />
    </svg>
  );
};

export const Anak: React.FC<CharProps> = ({ pose, mouth = "smile", frame, phase = 37 }) => {
  const arms = armsFor(pose, frame);
  const step = pose === "walk" ? (Math.floor(frame / 6) % 2 === 0 ? 1 : -1) : 0;
  return (
    <svg viewBox="0 0 300 600" width="100%" height="100%">
      <Leg hip={[128, 408]} foot={[120 + step * 17, 566]} />
      <Leg hip={[172, 408]} foot={[180 - step * 17, 566]} />
      <Arm pts={arms.l} />
      {arms.waveDeg !== undefined ? (
        <g transform={`rotate(${arms.waveDeg} 192 248)`}>
          <Arm pts={arms.r} />
        </g>
      ) : (
        <Arm pts={arms.r} />
      )}
      {/* yellow shirt + blue shorts */}
      <rect x={104} y={220} width={92} height={138} rx={16} fill="#f5c93f" stroke={OUT} strokeWidth={6} />
      <rect x={106} y={352} width={88} height={66} rx={10} fill="#4a7fb5" stroke={OUT} strokeWidth={6} />
      <Face mouth={mouth} blink={useBlink(frame, phase)} hair="boy" />
    </svg>
  );
};
