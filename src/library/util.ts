// Shared helpers for the asset library: the seeded hash random every world
// uses, the flat ground-quad geometry, the extruded house profiles, and the
// radial glow textures that sun/moon/lamp sprites all share. Texture keys are
// prefixed "lib|" so the library never collides with a video's own ctex cache.
import * as THREE from "three";
import { ctex } from "../videos/bridge/paint";

/** deterministic pseudo-random in [0,1) from an index + salt (the worlds' rnd) */
export const hashRnd = (i: number, s = 0) => {
  const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

/** flat XZ quad (normal +y) spanning x0..x1, z0..z1 at height y, uv 0..u / 0..v */
export const quadUpGeo = (x0: number, x1: number, z0: number, z1: number, u: number, v: number, y: number) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z1, x1, y, z0, x0, y, z0], 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, u, 0, u, v, 0, 0, u, v, 0, v], 2));
  return g;
};

/** gabled house body: rectangle + triangular peak, extruded along z, centred */
export const houseProfileGeo = (w: number, wall: number, peak: number, depth: number) => {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, wall); s.lineTo(0, peak); s.lineTo(-w / 2, wall); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false });
  g.translate(0, 0, -depth / 2);
  return g;
};

/** roof slab: a wide shallow triangle overhanging the body on every side */
export const roofProfileGeo = (w: number, wall: number, peak: number, depth: number) => {
  const s = new THREE.Shape();
  s.moveTo(-w / 2 - 0.45, wall - 0.12); s.lineTo(w / 2 + 0.45, wall - 0.12); s.lineTo(0, peak + 0.42); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: depth + 0.7, bevelEnabled: false });
  g.translate(0, 0, -(depth + 0.7) / 2);
  return g;
};

/** soft radial gradient texture (white core fading out) for glows and discs */
export const radialTex = (key: string, inner: string, outer: string) =>
  ctex(`lib|rad|${key}`, 128, 128, (g) => {
    const gr = g.createRadialGradient(64, 64, 2, 64, 64, 62);
    gr.addColorStop(0, inner); gr.addColorStop(1, outer);
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  });

/** the sun/moon disc sprite texture: hard-ish white core, soft edge */
export const discTex = () => ctex("lib|sunDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 58, 64, 64, 64);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});

/** the sun halo: two-lobe gaussian falloff, painted per-pixel like the worlds do */
export const haloTex = () => ctex("lib|sunHalo", 256, 256, (g) => {
  const im = g.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const u = Math.hypot(x - 127.5, y - 127.5) / 128;
    const a = (0.55 * Math.exp(-((u / 0.25) ** 2)) + 0.35 * Math.exp(-((u / 0.6) ** 2))) * (1 - Math.min(1, Math.max(0, (u - 0.8) / 0.2)));
    const i = (y * 256 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = Math.round(255 * Math.min(1, a));
  }
  g.putImageData(im, 0, 0);
});
