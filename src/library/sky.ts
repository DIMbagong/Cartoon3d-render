// Sky pieces every world rebuilds by hand: sun disc + halo sprites, the moon,
// and a star dome. All live on the NOINK layer with fog off, like the worlds'.
import * as THREE from "three";
import { ctex } from "../videos/bridge/paint";
import { NOINK } from "../videos/bridge/ink";
import { discTex, haloTex, hashRnd, radialTex } from "./util";

export type SunSprites = { disc: THREE.Sprite; halo: THREE.Sprite };
/** sun disc + additive halo sprites (unpositioned — place them like the worlds
 *  do: at camera position + sunDir * 900, scaled by the angular-size formula) */
export const sunSprites = (opts: { discColor?: THREE.Color } = {}): SunSprites => {
  const disc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: opts.discColor ?? new THREE.Color(6.0, 4.4, 2.4), fog: false, depthWrite: false }));
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1, 1, 1), fog: false, depthWrite: false, depthTest: true, transparent: true, blending: THREE.AdditiveBlending }));
  disc.renderOrder = -0.5; halo.renderOrder = 5;
  for (const m of [disc, halo]) { m.frustumCulled = false; m.layers.set(NOINK); }
  return { disc, halo };
};

/** the blackout moon: a pale disc sprite (caller positions it) */
export const moonSprite = (opts: { scale?: number } = {}): THREE.Sprite => {
  const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(1.5, 1.7, 2.1), fog: false, depthWrite: false, transparent: true }));
  moon.scale.setScalar(opts.scale ?? 16);
  moon.renderOrder = -0.4; moon.frustumCulled = false; moon.layers.set(NOINK);
  return moon;
};

const moonSurfTex = () => ctex("lib|moonSurf", 512, 512, (g) => {
  g.fillStyle = "#e9eef7"; g.fillRect(0, 0, 512, 512);
  const gr = g.createRadialGradient(190, 180, 60, 256, 256, 300);
  gr.addColorStop(0, "rgba(255,255,255,0.25)"); gr.addColorStop(1, "rgba(120,135,170,0.35)");
  g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 26; i++) {
    const x = 60 + hashRnd(i, 1) * 390, y = 60 + hashRnd(i, 2) * 390, r = 12 + hashRnd(i, 3) * 34;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2);
    g.fillStyle = `rgba(148,163,190,${0.16 + hashRnd(i, 4) * 0.16})`; g.fill();
    g.beginPath(); g.arc(x - r * 0.18, y - r * 0.18, r * 0.82, 0, Math.PI * 2);
    g.fillStyle = "rgba(255,255,255,0.10)"; g.fill();
  }
});

/** the moon explainer's moon: cratered disc mesh + additive halo, as a group
 *  (re-pin the group to the camera every frame for zero parallax) */
export const moonGroup = (opts: { radius?: number } = {}): THREE.Group => {
  const group = new THREE.Group();
  const r = opts.radius ?? 55;
  const disc = new THREE.Mesh(new THREE.CircleGeometry(r, 40),
    new THREE.MeshBasicMaterial({ map: moonSurfTex(), transparent: true, fog: false, depthWrite: false }));
  disc.layers.set(NOINK);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: radialTex("moonhalo", "rgba(190,205,240,0.55)", "rgba(190,205,240,0)"),
    color: new THREE.Color(0.9, 0.95, 1.15), transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending,
  }));
  halo.scale.setScalar(r * 6); halo.layers.set(NOINK);
  group.add(halo, disc);
  group.frustumCulled = false;
  return group;
};

export type StarDome = { points: THREE.Points; mat: THREE.PointsMaterial };
/** a static dome of star points (worlds keep cameras near the origin, so no
 *  pinning is needed; fade mat.opacity to hide them by day) */
export const starDome = (opts: { n?: number; radius?: number; size?: number; seed?: number } = {}): StarDome => {
  const n = opts.n ?? 420, radius = opts.radius ?? 700, seed = opts.seed ?? 0;
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const a = hashRnd(i + seed * 1000, 1) * Math.PI * 2, e = 0.12 + hashRnd(i + seed * 1000, 2) * 1.25;
    pos[i * 3] = Math.cos(a) * Math.cos(e) * radius;
    pos[i * 3 + 1] = Math.sin(e) * radius;
    pos[i * 3 + 2] = Math.sin(a) * Math.cos(e) * radius;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ color: new THREE.Color(1.4, 1.5, 1.8), size: opts.size ?? 2.2, sizeAttenuation: false, fog: false, transparent: true, opacity: 1 });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false; points.layers.set(NOINK);
  return { points, mat };
};
