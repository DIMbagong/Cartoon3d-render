// "Sumur Tua" — papercut horror micro-story STYLE TEST
// (deaji 2026-12-03, after studying the @fathulfarhani Threads
// reference: layered textured paper-cutout night scenes, deep
// parallax, karaoke subtitles, "FIKSI" watermark). Pure 2D
// Remotion (SVG paper layers from library/papercut.tsx), silent
// composition — narration + karaoke are muxed/burned at assembly
// from production-papercut (audio is LOCKED, do not touch).
// 6 shots = 6 narration lines, hard cuts on the measured line
// starts. NO linear easing anywhere.
export const FPS = 30;
export const TOTAL = 1063; // 35.43 s at 30 fps (locked)

// measured line starts (frames) — production-papercut/audio/starts.json
export const LINE_FRAMES = [0, 172, 319, 479, 632, 806];

// locked SFX beats (production-papercut/audio/sfx_cues.json)
export const SFX = {
  boardCreak: 112, // L1, at the word "papan"
  ropeCreak: 505, // L4, at "menurunkan"
  waterPlip: 530, // L4, just after "tali"
  lowSwell: 744, // L5, at the second "memanggil" (2.8 s)
};

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

// ---------------- easing (NO linear motion) ----------------
export const easeOutCubic = (x: number) => 1 - Math.pow(1 - clamp01(x), 3);
export const easeInOut = (x: number) => { const u = clamp01(x); return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };
export const easeOutBack = (x: number) => {
  const c1 = 1.2, c3 = c1 + 1, u = clamp01(x);
  return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2);
};

export type ShotDef = { id: number; from: number; to: number };

export const SHOTS: ShotDef[] = LINE_FRAMES.map((from, i) => ({
  id: i + 1,
  from,
  to: i + 1 < LINE_FRAMES.length ? LINE_FRAMES[i + 1] : TOTAL,
}));

export const shotAt = (f: number): ShotDef =>
  SHOTS.find((s) => f >= s.from && f < s.to) ?? SHOTS[SHOTS.length - 1];

export const shotProgress = (f: number): number => {
  const s = shotAt(f);
  return clamp01((f - s.from) / Math.max(1, s.to - s.from));
};

// Per-shot virtual camera: a very slow push-in (zoom 1.00 →
// zoomEnd) with a gentle drift, eased in-out over the whole
// shot. Layers multiply the drift by their parallax factor.
export type CamDef = { zoomEnd: number; dx: number; dy: number; ox: number; oy: number };
export const CAMS: Record<number, CamDef> = {
  1: { zoomEnd: 1.06, dx: 10, dy: 5, ox: 450, oy: 900 },
  2: { zoomEnd: 1.06, dx: -8, dy: 4, ox: 450, oy: 940 },
  3: { zoomEnd: 1.06, dx: 6, dy: 6, ox: 450, oy: 880 },
  4: { zoomEnd: 1.06, dx: 0, dy: 8, ox: 450, oy: 860 },
  5: { zoomEnd: 1.05, dx: -12, dy: 4, ox: 420, oy: 900 },
  6: { zoomEnd: 1.08, dx: 4, dy: 6, ox: 450, oy: 920 },
};

export type Cam = { zoom: number; x: number; y: number; ox: number; oy: number };
export const camAt = (f: number): Cam => {
  const s = shotAt(f);
  const def = CAMS[s.id];
  // S6: the push-in completes by local f234 and the frame then
  // holds perfectly still to the end (the "end still").
  const span = s.id === 6 ? Math.min(1, (f - s.from) / 234) : shotProgress(f);
  const p = easeInOut(span);
  return { zoom: 1 + (def.zoomEnd - 1) * p, x: def.dx * p, y: def.dy * p, ox: def.ox, oy: def.oy };
};

// SVG layer transform: zoom about the shot focus, drift scaled
// by the layer's parallax factor d (and zoom response dz).
export const layerT = (cam: Cam, d: number, dz = d): string => {
  const z = 1 + (cam.zoom - 1) * dz;
  return `translate(${cam.ox} ${cam.oy}) scale(${z.toFixed(4)}) translate(${-cam.ox} ${-cam.oy}) translate(${(-cam.x * d).toFixed(2)} ${(-cam.y * d).toFixed(2)})`;
};
