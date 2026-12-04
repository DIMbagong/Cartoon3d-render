// MingTest720 — UJI METODE ASET GAYA TAKRAW untuk paper-diorama
// (keputusan deaji 2026-12-04; model Ming/HF diparkir).
// Pola Takraw: aset digenerate PER POTONG (lempeng latar kosong + lembar
// karakter 4 pose + lembar 9 properti di atas magenta) -> dipotong
// kunci-kroma menjadi sprite PNG transparan di public/mingtest/ ->
// dianimasikan dari kode di sini -> render GitHub Actions.
// 150 frame / 5 dtk, 720x1280 @ skala 1.5 = 1080x1920. Tanpa <Audio>
// (pola index-gh silent). Gerakan: parallax halus antar-lapisan,
// karakter masuk berjenjang, pose perempuan SWAP KERAS ala Takraw,
// uap berayun, glow lampion + api berdenyut.
import React from "react";
import {
  AbsoluteFill,
  Img,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";

export const MINGTEST_TOTAL = 150;

const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const easeOutBack = (t: number) => {
  const c = 1.70158;
  const u = t - 1;
  return 1 + (c + 1) * u * u * u + c * u * u;
};
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

// Entrance progress helper.
const enter = (frame: number, start: number, dur: number) =>
  easeOutCubic(clamp01((frame - start) / dur));

type SpriteSpec = {
  file: string;
  // anchor: bottom-center point the sprite stands on (comp px)
  ax: number;
  ay: number;
  h: number; // display height (width auto by aspect)
  aspect: number; // w/h of the source sprite
  depth: number;
  start: number;
  rise?: number;
  shadow?: boolean;
  extra?: (frame: number) => React.CSSProperties;
};

const SPRITES: Record<string, SpriteSpec> = {
  photo: {
    file: "photo.png", ax: 88, ay: 590, h: 130, aspect: 411 / 329,
    depth: 0.22, start: 14, rise: 26,
  },
  chili: {
    file: "chili.png", ax: 92, ay: 475, h: 300, aspect: 230 / 445,
    depth: 0.25, start: 20, rise: -60,
  },
  garlic: {
    file: "garlic.png", ax: 160, ay: 485, h: 285, aspect: 192 / 452,
    depth: 0.25, start: 26, rise: -60,
  },
  lantern: {
    file: "lantern.png", ax: 338, ay: 330, h: 336, aspect: 370 / 497,
    depth: 0.4, start: 8, rise: -130,
    extra: (f) => ({
      transformOrigin: "50% 0%",
      rotate: `${Math.sin(f / 26) * 1.3}deg`,
    }),
  },
  stove: {
    file: "stove.png", ax: 354, ay: 1112, h: 322, aspect: 269 / 422,
    depth: 0.55, start: 34, rise: 46, shadow: true,
  },
  steam: {
    file: "steam.png", ax: 354, ay: 806, h: 300, aspect: 156 / 444,
    depth: 0.6, start: 48, rise: 10,
    extra: (f) => ({
      transformOrigin: "50% 100%",
      rotate: `${Math.sin(f / 19) * 2.4}deg`,
      scale: `1 ${1 + Math.sin(f / 23) * 0.03}`,
      opacity: 0.94 + Math.sin(f / 15) * 0.06,
    }),
  },
  man: {
    file: "man-sit.png", ax: 585, ay: 1090, h: 470, aspect: 407 / 767,
    depth: 0.65, start: 58, rise: 42, shadow: true,
    extra: (f) => ({ translate: `0px ${Math.sin(f / 30) * 2.2}px` }),
  },
  cup: {
    file: "cup.png", ax: 432, ay: 812, h: 100, aspect: 208 / 304,
    depth: 0.8, start: 86, rise: 0,
  },
  crane: {
    file: "crane.png", ax: 672, ay: 664, h: 92, aspect: 421 / 392,
    depth: 0.3, start: 40, rise: 20,
  },
  monstera: {
    file: "monstera.png", ax: 128, ay: 1284, h: 302, aspect: 407 / 413,
    depth: 1.0, start: 102, rise: 90,
  },
};

const Sprite: React.FC<{
  spec: SpriteSpec;
  frame: number;
  sway: number;
  pop?: boolean;
}> = ({ spec, frame, sway, pop }) => {
  const p = pop
    ? easeOutBack(clamp01((frame - spec.start) / 16))
    : enter(frame, spec.start, 22);
  if (p <= 0) return null;
  const w = spec.h * spec.aspect;
  const driftX = sway * spec.depth;
  const driftY = Math.cos(frame / 47) * 3 * spec.depth;
  const rise = (1 - (pop ? clamp01((frame - spec.start) / 16) : enter(frame, spec.start, 22))) * (spec.rise ?? 40);
  const extra = spec.extra ? spec.extra(frame) : {};
  return (
    <Img
      src={staticFile(`mingtest/${spec.file}`)}
      style={{
        position: "absolute",
        left: spec.ax - w / 2 + driftX,
        top: spec.ay - spec.h + rise + driftY,
        height: spec.h,
        width: w,
        opacity: Math.min(1, p),
        scale: pop ? `${Math.max(0.01, p)}` : undefined,
        filter: spec.shadow
          ? "drop-shadow(7px 16px 12px rgba(24,12,0,0.35))"
          : undefined,
        ...extra,
      }}
    />
  );
};

// Woman with Takraw-style HARD pose swaps:
// walk-in (f16-52) -> look back (f52-98) -> stir at the stove (f98-150).
const Woman: React.FC<{ frame: number; sway: number }> = ({ frame, sway }) => {
  const H = 566;
  const ay = 1118;
  const driftX = sway * 0.7;
  let file: string;
  let ax: number;
  let aspect: number;
  let ty = 0;
  let rot = 0;
  if (frame < 52) {
    file = "woman-walk.png";
    aspect = 424 / 775;
    const t = easeOutCubic(clamp01((frame - 16) / 36));
    ax = -195 + (150 + 195) * t;
    ty = -Math.abs(Math.sin(frame * 0.55)) * 7 * (frame > 18 ? 1 : 0);
  } else if (frame < 98) {
    file = "woman-look.png";
    aspect = 236 / 791;
    ax = 150;
    rot = Math.sin(frame / 34) * 0.5;
    // 3-frame punch-in right after the swap
    const punch = frame < 56 ? 1 + (56 - frame) * 0.008 : 1;
    return (
      <Img
        src={staticFile(`mingtest/${file}`)}
        style={{
          position: "absolute",
          left: ax - (H * aspect) / 2 + driftX,
          top: ay - H,
          height: H,
          width: H * aspect,
          rotate: `${rot}deg`,
          scale: `${punch}`,
          transformOrigin: "50% 100%",
          filter: "drop-shadow(7px 16px 12px rgba(24,12,0,0.35))",
        }}
      />
    );
  } else {
    file = "woman-stir.png";
    aspect = 412 / 791;
    ax = 170;
    rot = Math.sin(frame / 8) * 0.85; // stirring sway
  }
  const w = H * aspect;
  return (
    <Img
      src={staticFile(`mingtest/${file}`)}
      style={{
        position: "absolute",
        left: ax - w / 2 + driftX,
        top: ay - H + ty,
        height: H,
        width: w,
        rotate: `${rot}deg`,
        transformOrigin: "50% 100%",
        filter: "drop-shadow(7px 16px 12px rgba(24,12,0,0.35))",
      }}
    />
  );
};

export const MingTestVideo: React.FC = () => {
  const frame = useCurrentFrame();

  // Slow global push-in + gentle sway (parallax driver).
  const push = interpolate(frame, [0, MINGTEST_TOTAL - 1], [1.0, 1.045]);
  const sway = Math.sin((frame / MINGTEST_TOTAL) * Math.PI * 2) * 7;

  // Lantern glow pulse + stove flame flicker.
  const glowPulse =
    0.55 + 0.3 * (0.5 + 0.5 * Math.sin((frame / 30) * Math.PI * 2 * 1.5));
  const glowIn = interpolate(frame, [26, 66], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const flame =
    0.22 + 0.1 * (0.5 + 0.5 * Math.sin(frame * 1.7)) + 0.04 * Math.sin(frame * 4.3);

  return (
    <AbsoluteFill style={{ backgroundColor: "#241708", overflow: "hidden" }}>
      <AbsoluteFill style={{ transform: `scale(${push})` }}>
        {/* Background plate (empty diorama room), slight oversize for drift */}
        <Img
          src={staticFile("mingtest/bg.jpg")}
          style={{
            position: "absolute",
            left: sway * 0.08 - 8,
            top: -8,
            width: 736,
            height: 1296,
            objectFit: "cover",
            opacity: enter(frame, 0, 18),
          }}
        />

        <Sprite spec={SPRITES.photo} frame={frame} sway={sway} />
        <Sprite spec={SPRITES.chili} frame={frame} sway={sway} />
        <Sprite spec={SPRITES.garlic} frame={frame} sway={sway} />
        <Sprite spec={SPRITES.lantern} frame={frame} sway={sway} />
        <Sprite spec={SPRITES.crane} frame={frame} sway={sway} />
        <Sprite spec={SPRITES.stove} frame={frame} sway={sway} />
        <Sprite spec={SPRITES.steam} frame={frame} sway={sway} />
        <Woman frame={frame} sway={sway} />
        <Sprite spec={SPRITES.man} frame={frame} sway={sway} />
        <Sprite spec={SPRITES.cup} frame={frame} sway={sway} pop />
        <Sprite spec={SPRITES.monstera} frame={frame} sway={sway} />

        {/* Lantern glow (screen blend). */}
        <AbsoluteFill
          style={{
            background:
              "radial-gradient(circle at 47% 14%, rgba(255,176,84,0.85) 0%, rgba(255,140,40,0.35) 26%, rgba(255,120,30,0) 55%)",
            mixBlendMode: "screen",
            opacity: glowPulse * glowIn,
          }}
        />
        {/* Stove flame glow (small, fast flicker). */}
        <AbsoluteFill
          style={{
            background:
              "radial-gradient(circle at 49% 62%, rgba(255,150,50,0.8) 0%, rgba(255,110,30,0.3) 30%, rgba(255,100,20,0) 60%)",
            mixBlendMode: "screen",
            opacity: flame * glowIn,
          }}
        />
      </AbsoluteFill>

      {/* Soft vignette to seat the diorama. */}
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(20,10,2,0.42) 100%)",
        }}
      />
    </AbsoluteFill>
  );
};
