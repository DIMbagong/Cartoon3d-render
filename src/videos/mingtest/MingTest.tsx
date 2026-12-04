// MingTest720 — UJI COBA Ming-Image-0.2-Design-Layer (inclusionAI, MIT).
// Satu keyframe diorama kertas (production-mingtest/keyframe.png) dipecah
// model menjadi layer RGBA terurut belakang->depan di public/mingtest/.
// Tes ini membuktikan pola aset Takraw untuk gaya paper: gambar -> layer
// terproses -> animasi Remotion -> render GitHub Actions.
// 150 frame / 5 dtk, 720x1280 @ skala 1.5 = 1080x1920. Tanpa <Audio>
// (pola index-gh silent). Animasi: layer masuk berjenjang (naik + fade),
// parallax halus antar-layer, satu denyut glow di posisi lampion.
import React from "react";
import {
  AbsoluteFill,
  Img,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";

export const MINGTEST_TOTAL = 150;

// Back-to-front layer files (order fixed after decomposition QA).
const LAYERS: { file: string; depth: number }[] = [
  { file: "layer-01.png", depth: 0.15 },
  { file: "layer-02.png", depth: 0.3 },
  { file: "layer-03.png", depth: 0.45 },
  { file: "layer-04.png", depth: 0.6 },
  { file: "layer-05.png", depth: 0.75 },
  { file: "layer-06.png", depth: 0.9 },
  { file: "layer-07.png", depth: 1.0 },
];

const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

export const MingTestVideo: React.FC = () => {
  const frame = useCurrentFrame();

  // Slow global push-in across the whole shot.
  const push = interpolate(frame, [0, MINGTEST_TOTAL - 1], [1.0, 1.045]);
  // Gentle horizontal sway for parallax life.
  const sway = Math.sin((frame / MINGTEST_TOTAL) * Math.PI * 2) * 6;

  // Glow pulse at the paper lantern (upper-centre of the keyframe).
  const glowPulse =
    0.55 + 0.3 * (0.5 + 0.5 * Math.sin((frame / 30) * Math.PI * 2 * 1.5));
  const glowIn = interpolate(frame, [30, 70], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ backgroundColor: "#241708", overflow: "hidden" }}>
      {LAYERS.map((layer, i) => {
        const start = 6 + i * 11;
        const p = interpolate(frame, [start, start + 22], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
        const e = easeOutCubic(p);
        const rise = (1 - e) * 90;
        const driftX = sway * layer.depth;
        const driftY = Math.cos((frame / MINGTEST_TOTAL) * Math.PI * 2) * 3 * layer.depth;
        return (
          <AbsoluteFill key={layer.file}>
            <Img
              src={staticFile(`mingtest/${layer.file}`)}
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                opacity: e,
                transform: `scale(${push * 1.05}) translate(${driftX}px, ${rise + driftY}px)`,
              }}
            />
          </AbsoluteFill>
        );
      })}

      {/* Lantern glow pulse (screen blend, radial warm light). */}
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(circle at 50% 13%, rgba(255,176,84,0.85) 0%, rgba(255,140,40,0.35) 26%, rgba(255,120,30,0) 55%)",
          mixBlendMode: "screen",
          opacity: glowPulse * glowIn,
        }}
      />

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
