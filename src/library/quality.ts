// CANONICAL QUALITY STANDARD for cartoon-3D productions — set 2026-11-30 on
// deaji's order ("lebih bagus kualitasnya dan konsisten dan tidak ada cacat
// scene"). Every new composition shell and render workflow obeys these
// numbers instead of re-inventing them per video: per-video copies of the
// rig are exactly how quality and defect patterns used to drift between
// productions (720p vs 1080p shells, hard vs soft shadows, crf 18 vs 16
// segment encodes, hand-rolled doorway glows that z-fought).
//
// The defect rules that pair with these numbers live in the production
// skill; the short version: (1) project HEAD + FEET of every actor in
// every shot before rendering, (2) never overlap coplanar planes at a
// doorway — use makeHouse's doorGlow, (3) iso cameras push fog far
// (near 600 / far 1600), (4) run scripts/stillgate.mjs before any full
// render, (5) full consecutive-frame tear scan before delivery.
export const QUALITY = {
  // Render 3D segments at 1.5x the 720x1280 composition = true 1080x1920
  // geometry, not an upscale: finer edges on roofs, wires and character
  // cards, and the better bitrate tier YouTube Shorts gives 1080p.
  // Assembly keeps 1080x1920 end to end.
  renderScale: 1.5,
  // EffectComposer MSAA samples (WebGL2). The GL context itself keeps
  // antialias:false — the composer owns AA.
  msaa: 8,
  // Sun shadow map size for the standard rig, paired with PCFSoft shadows
  // (CANVAS_PROPS.shadows = "soft"; the bare `shadows` boolean gives
  // hard-edged PCF shadows that crawl on iso dioramas).
  shadowMapSize: 2048,
  // Texture anisotropy for character cards and textured props: iso
  // cameras see surfaces at grazing angles, where low anisotropy smears
  // line art. three r169 caps at the renderer's own maximum.
  anisotropy: 16,
  // Segment encodes are intermediates that get re-encoded at assembly;
  // near-lossless segments stop compression artifacts compounding.
  segmentCrf: 14,
  finalCrf: 15,
} as const;

// Shared ThreeCanvas props for every composition shell — spread after
// width/height: <ThreeCanvas width={width} height={height} {...CANVAS_PROPS} camera={...}>
export const CANVAS_PROPS = {
  shadows: "soft",
  gl: { antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 },
} as const;
