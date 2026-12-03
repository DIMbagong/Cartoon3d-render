// The birth of photography — reusable builders for the Foto720
// universe: the tools Niépce used in 1826 (camera obscura, the
// pewter plate with its fading image), the painted world that
// came before (portrait frame, easel), the descendants that
// would never exist without it (film strip, cinema projector),
// and the modern relics of a world without pictures (the blank
// X-ray plate, the dead screen, the photo wall gone grey).
// Built for "Bagaimana Jika Foto Tidak Pernah Ditemukan?"
// (Foto720, 2026-12-03) and kept here so future productions
// reuse them.
//
// Conventions (same as the rest of the library): groups are
// staged with their origin at floor level unless noted;
// animation is a pure function of time (seeded rng only, never
// Math.random); rigs expose the parts a world needs to animate
// (image opacity, beam, reels, print materials) instead of
// hiding them. Canvas textures are drawn once at build time —
// the plate's rooftop view, the painted portrait, the ribcage
// sketch, the little photo prints.
import * as THREE from "three";
import { glassPrng } from "./glass";

const std = (color: number, roughness: number, metalness = 0, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

const box = (w: number, h: number, d: number, mat: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
};
const cyl = (rt: number, rb: number, h: number, mat: THREE.Material, seg = 14): THREE.Mesh => {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
};

/** Draw once onto a canvas, use forever as a texture. */
const canvasTexture = (
  w: number,
  h: number,
  draw: (c: CanvasRenderingContext2D, w: number, h: number) => void,
): THREE.CanvasTexture => {
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext("2d")!;
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
};

/** The view from the window at Le Gras, impressionistically:
 * pale sky, sun glare, warm rooftops, the tower and the barn —
 * the first photograph ever made, as a painted-plate texture. */
const rooftopTexture = (): THREE.CanvasTexture =>
  canvasTexture(512, 360, (c, w, h) => {
    const sky = c.createLinearGradient(0, 0, 0, h * 0.62);
    sky.addColorStop(0, "#f7e3b0");
    sky.addColorStop(0.7, "#eec98f");
    sky.addColorStop(1, "#dfb877");
    c.fillStyle = sky;
    c.fillRect(0, 0, w, h);
    // sun glare, high left (the 8-hour sun crossed the sky)
    const glare = c.createRadialGradient(w * 0.3, h * 0.2, 8, w * 0.3, h * 0.2, 130);
    glare.addColorStop(0, "rgba(255,246,214,0.95)");
    glare.addColorStop(1, "rgba(255,246,214,0)");
    c.fillStyle = glare;
    c.fillRect(0, 0, w, h);
    // distant field band
    c.fillStyle = "#b99a5e";
    c.fillRect(0, h * 0.58, w, h * 0.1);
    // the tower (left)
    c.fillStyle = "#8a6a48";
    c.fillRect(w * 0.1, h * 0.34, w * 0.11, h * 0.34);
    c.fillStyle = "#6e5236";
    c.beginPath();
    c.moveTo(w * 0.08, h * 0.35);
    c.lineTo(w * 0.155, h * 0.24);
    c.lineTo(w * 0.23, h * 0.35);
    c.closePath();
    c.fill();
    // the long roof (centre)
    c.fillStyle = "#7d5f3d";
    c.fillRect(w * 0.3, h * 0.52, w * 0.34, h * 0.2);
    c.fillStyle = "#5f4630";
    c.beginPath();
    c.moveTo(w * 0.28, h * 0.53);
    c.lineTo(w * 0.47, h * 0.4);
    c.lineTo(w * 0.66, h * 0.53);
    c.closePath();
    c.fill();
    // the barn (right)
    c.fillStyle = "#96754e";
    c.fillRect(w * 0.72, h * 0.48, w * 0.2, h * 0.24);
    c.fillStyle = "#77572f";
    c.beginPath();
    c.moveTo(w * 0.7, h * 0.49);
    c.lineTo(w * 0.82, h * 0.37);
    c.lineTo(w * 0.94, h * 0.49);
    c.closePath();
    c.fill();
    // courtyard ground + shadows
    c.fillStyle = "#a8834f";
    c.fillRect(0, h * 0.72, w, h * 0.28);
    c.fillStyle = "rgba(90,64,32,0.35)";
    c.fillRect(w * 0.3, h * 0.72, w * 0.36, h * 0.06);
    c.fillRect(w * 0.72, h * 0.72, w * 0.2, h * 0.05);
    // heliograph grain: sparse pale speckle
    const rnd = glassPrng(1826);
    c.fillStyle = "rgba(255,250,230,0.16)";
    for (let i = 0; i < 260; i++) c.fillRect(rnd() * w, rnd() * h, 2, 2);
  });

/** Hairline cracks spreading from a centre — the failure overlay
 * for the plate whose image never survives. Transparent canvas;
 * the world fades crackMat.opacity in. */
const crackTexture = (): THREE.CanvasTexture =>
  canvasTexture(256, 192, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.strokeStyle = "rgba(28,22,16,0.9)";
    c.lineWidth = 2;
    const rnd = glassPrng(55);
    const cx = w * 0.52, cy = h * 0.46;
    for (let arm = 0; arm < 7; arm++) {
      const a = (arm / 7) * Math.PI * 2 + rnd() * 0.5;
      let x = cx, y = cy;
      c.beginPath();
      c.moveTo(x, y);
      const steps = 4 + Math.floor(rnd() * 3);
      for (let s = 0; s < steps; s++) {
        const len = 14 + rnd() * 22;
        const na = a + (rnd() - 0.5) * 0.7;
        x += Math.cos(na) * len;
        y += Math.sin(na) * len * 0.75;
        c.lineTo(x, y);
      }
      c.stroke();
    }
  });

// ---------------- the camera obscura ----------------
export type CameraObscuraRig = { group: THREE.Group };

/** Niépce's camera obscura: a dark wooden box on a stand, a
 * brass lens tube at the front (+Z), a ground-glass back. The
 * box that waited eight hours. Origin at floor centre; the
 * lens faces +Z — rotate the group to aim it. */
export const makeCameraObscura = (opts: { scale?: number } = {}): CameraObscuraRig => {
  const g = new THREE.Group();
  const wood = std(0x4f3a22, 0.75, 0.05);
  const woodD = std(0x382818, 0.8, 0.05);
  const brass = std(0xb08a3a, 0.3, 0.9);
  // stand: a post + splayed feet + a top plate
  const post = cyl(0.05, 0.07, 0.72, woodD, 10);
  post.position.y = 0.36;
  g.add(post);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.4;
    const foot = box(0.09, 0.05, 0.5, woodD, Math.sin(a) * 0.2, 0.03, Math.cos(a) * 0.2);
    foot.rotation.y = a;
    g.add(foot);
  }
  g.add(box(0.56, 0.05, 0.6, woodD, 0, 0.74, 0));
  // the box body, riding at y≈1.05
  const body = box(0.62, 0.52, 0.72, wood, 0, 1.05, 0);
  g.add(body);
  g.add(box(0.66, 0.05, 0.76, woodD, 0, 1.33, 0)); // lid lip
  g.add(box(0.5, 0.4, 0.03, std(0x6e5638, 0.7, 0.05), 0, 1.05, -0.37)); // back panel
  // brass lens tube at the front
  const tube = cyl(0.085, 0.105, 0.24, brass, 16);
  tube.rotation.x = Math.PI / 2;
  tube.position.set(0, 1.08, 0.45);
  g.add(tube);
  const lensGlass = new THREE.Mesh(
    new THREE.CircleGeometry(0.07, 18),
    std(0x9fd4e8, 0.1, 0.4, { emissive: 0x9fd4e8, emissiveIntensity: 0.35 }),
  );
  lensGlass.position.set(0, 1.08, 0.575);
  lensGlass.userData.noShadow = true;
  g.add(lensGlass);
  // a carrying handle on top
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.016, 8, 18, Math.PI), brass);
  handle.position.set(0, 1.36, 0);
  handle.castShadow = true;
  g.add(handle);
  g.scale.setScalar(opts.scale ?? 1);
  return { group: g };
};

// ---------------- the pewter plate ----------------
export type PewterPlateRig = {
  group: THREE.Group;
  /** the photograph itself — a canvas-textured plane the world
   * fades in/out (imageMat.opacity) */
  imageMat: THREE.MeshStandardMaterial;
  /** hairline cracks for the failure beat (crackMat.opacity) */
  crackMat: THREE.MeshStandardMaterial;
};

/** The pewter plate: bitumen-coated tin that held the first
 * photograph. A metal slab with a kickstand; the rooftop image
 * rides on a transparent plane just above its face (+Z).
 * Origin at the plate's centre; face looks +Z. */
export const makePewterPlate = (opts: { w?: number; h?: number } = {}): PewterPlateRig => {
  const W = opts.w ?? 0.56, H = opts.h ?? 0.44;
  const g = new THREE.Group();
  const back = box(W + 0.04, H + 0.04, 0.02, std(0x6a7076, 0.45, 0.8), 0, 0, -0.012);
  g.add(back);
  const face = box(W, H, 0.03, std(0x767d83, 0.5, 0.15), 0, 0, 0);
  g.add(face);
  const imageMat = new THREE.MeshStandardMaterial({
    map: rooftopTexture(), transparent: true, opacity: 0, roughness: 0.55, metalness: 0.1,
  });
  const image = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.92, H * 0.9), imageMat);
  image.position.z = 0.017;
  image.userData.noShadow = true;
  g.add(image);
  const crackMat = new THREE.MeshStandardMaterial({
    map: crackTexture(), transparent: true, opacity: 0, roughness: 0.7, metalness: 0,
    depthWrite: false,
  });
  const cracks = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.92, H * 0.9), crackMat);
  cracks.position.z = 0.021;
  cracks.userData.noShadow = true;
  g.add(cracks);
  // kickstand behind
  const stand = box(0.05, H * 0.8, 0.03, std(0x4a4038, 0.7, 0.3), 0, -H * 0.18, -0.09);
  stand.rotation.x = 0.5;
  g.add(stand);
  return { group: g, imageMat, crackMat };
};

// ---------------- the window view (Le Gras diorama) ----------------
export type WindowViewRig = {
  group: THREE.Group;
  /** the sky panel's material — the world rides its colour
   * through the 8-hour sun arc */
  skyMat: THREE.MeshBasicMaterial;
};

/** The world outside Niépce's window: a framed opening with a
 * miniature rooftop diorama behind it — gradient sky panel,
 * gabled roofs, the tower, warm courtyard ground. Origin at
 * the window's centre; the diorama extends toward −Z. Size it
 * to the wall opening it fills. */
export const makeWindowView = (opts: { w?: number; h?: number } = {}): WindowViewRig => {
  const W = opts.w ?? 2.0, H = opts.h ?? 1.35;
  const g = new THREE.Group();
  const frameM = std(0x6e5232, 0.7, 0.05);
  // frame + mullions (in the opening plane)
  g.add(box(W + 0.14, 0.08, 0.09, frameM, 0, H / 2 + 0.02, 0));
  g.add(box(W + 0.14, 0.08, 0.09, frameM, 0, -H / 2 - 0.02, 0));
  g.add(box(0.08, H, 0.09, frameM, -W / 2 - 0.02, 0, 0));
  g.add(box(0.08, H, 0.09, frameM, W / 2 + 0.02, 0, 0));
  g.add(box(0.05, H, 0.05, frameM, 0, 0, 0.01));
  g.add(box(W, 0.05, 0.05, frameM, 0, 0, 0.01));
  // sky panel far behind
  const skyTex = canvasTexture(256, 160, (c, w, h) => {
    const gr = c.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, "#ffe9b8");
    gr.addColorStop(0.55, "#f7cf8e");
    gr.addColorStop(1, "#e8b878");
    c.fillStyle = gr;
    c.fillRect(0, 0, w, h);
  });
  const skyMat = new THREE.MeshBasicMaterial({ map: skyTex, fog: false });
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(W + 1.6, H + 1.1), skyMat);
  sky.position.set(0, 0.05, -1.9);
  sky.userData.noShadow = true;
  g.add(sky);
  // courtyard ground strip
  const yard = box(W + 1.2, 0.06, 1.6, std(0xa8834f, 1, 0), 0, -H / 2 - 0.28, -1.15);
  yard.castShadow = false;
  g.add(yard);
  // rooftops: gabled blocks at staggered depths
  const roofAt = (x: number, y: number, z: number, w: number, hgt: number, wallCol: number, roofCol: number) => {
    const bg = new THREE.Group();
    bg.add(box(w, hgt, 0.5, std(wallCol, 0.95, 0), 0, hgt / 2, 0));
    const r1 = box(w * 0.62, 0.05, 0.56, std(roofCol, 0.9, 0), -w * 0.21, hgt + w * 0.13, 0);
    r1.rotation.z = 0.72;
    bg.add(r1);
    const r2 = box(w * 0.62, 0.05, 0.56, std(roofCol, 0.9, 0), w * 0.21, hgt + w * 0.13, 0);
    r2.rotation.z = -0.72;
    bg.add(r2);
    bg.position.set(x, y, z);
    g.add(bg);
  };
  roofAt(-W * 0.31, -H / 2 - 0.05, -1.25, 0.62, 0.5, 0x8a6a48, 0x6e5236); // the tower block
  roofAt(W * 0.05, -H / 2 - 0.12, -1.05, 0.85, 0.34, 0x7d5f3d, 0x5f4630); // the long roof
  roofAt(W * 0.36, -H / 2 - 0.08, -1.35, 0.55, 0.42, 0x96754e, 0x77572f); // the barn
  // chimneys
  const chim = box(0.09, 0.22, 0.09, std(0x7a4a3a, 0.9, 0), W * 0.14, -H / 2 + 0.42, -1.05);
  g.add(chim);
  return { group: g, skyMat };
};

// ---------------- the painted portrait + easel ----------------
export type PortraitFrameRig = { group: THREE.Group };

/** A gilt-framed painted portrait — the ONLY way a face
 * survived before 1826. The sitter is drawn on canvas: dark
 * umber ground, a face, a robe. Origin at the frame's centre;
 * face looks +Z. */
export const makePortraitFrame = (opts: { w?: number; h?: number; robeCol?: number } = {}): PortraitFrameRig => {
  const W = opts.w ?? 0.72, H = opts.h ?? 0.92;
  const robe = opts.robeCol ?? 0x7a2e2e;
  const g = new THREE.Group();
  const gold = std(0xc9a227, 0.35, 0.8);
  const goldD = std(0x9a7a1e, 0.45, 0.8);
  g.add(box(W + 0.1, 0.07, 0.05, gold, 0, H / 2 + 0.02, 0));
  g.add(box(W + 0.1, 0.07, 0.05, gold, 0, -H / 2 - 0.02, 0));
  g.add(box(0.07, H + 0.1, 0.05, goldD, -W / 2 - 0.02, 0, 0));
  g.add(box(0.07, H + 0.1, 0.05, goldD, W / 2 + 0.02, 0, 0));
  const robeCss = `#${robe.toString(16).padStart(6, "0")}`;
  const tex = canvasTexture(256, 320, (c, w, h) => {
    c.fillStyle = "#3a2c1e";
    c.fillRect(0, 0, w, h);
    const vg = c.createRadialGradient(w / 2, h * 0.42, 20, w / 2, h * 0.42, 190);
    vg.addColorStop(0, "rgba(232,196,130,0.5)");
    vg.addColorStop(1, "rgba(232,196,130,0)");
    c.fillStyle = vg;
    c.fillRect(0, 0, w, h);
    // shoulders / robe
    c.fillStyle = robeCss;
    c.beginPath();
    c.moveTo(w * 0.18, h);
    c.quadraticCurveTo(w * 0.2, h * 0.62, w * 0.38, h * 0.6);
    c.lineTo(w * 0.62, h * 0.6);
    c.quadraticCurveTo(w * 0.8, h * 0.62, w * 0.82, h);
    c.closePath();
    c.fill();
    // collar
    c.fillStyle = "#e8dcc0";
    c.beginPath();
    c.moveTo(w * 0.4, h * 0.6);
    c.lineTo(w * 0.5, h * 0.72);
    c.lineTo(w * 0.6, h * 0.6);
    c.closePath();
    c.fill();
    // head + hair
    c.fillStyle = "#e8b48c";
    c.beginPath();
    c.ellipse(w / 2, h * 0.42, w * 0.16, h * 0.15, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#4a3826";
    c.beginPath();
    c.ellipse(w / 2, h * 0.31, w * 0.17, h * 0.07, 0, Math.PI, Math.PI * 2);
    c.fill();
    // painterly face marks
    c.fillStyle = "#2c2018";
    c.beginPath();
    c.ellipse(w * 0.44, h * 0.42, 4, 6, 0, 0, Math.PI * 2);
    c.ellipse(w * 0.56, h * 0.42, 4, 6, 0, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = "rgba(120,70,50,0.8)";
    c.lineWidth = 3;
    c.beginPath();
    c.arc(w / 2, h * 0.5, w * 0.06, 0.15 * Math.PI, 0.85 * Math.PI);
    c.stroke();
  });
  const canvas = new THREE.Mesh(
    new THREE.PlaneGeometry(W, H),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, metalness: 0 }),
  );
  canvas.position.z = 0.012;
  canvas.userData.noShadow = true;
  g.add(canvas);
  const back = box(W + 0.04, H + 0.04, 0.03, std(0x4a3826, 0.85, 0), 0, 0, -0.02);
  g.add(back);
  return { group: g };
};

export type EaselRig = { group: THREE.Group };

/** A painter's easel: two splayed front legs, a back leg, a
 * ledge and a top clamp. Origin at floor centre; the canvas
 * leans back against it facing +Z. */
export const makeEasel = (opts: { h?: number } = {}): EaselRig => {
  const H = opts.h ?? 1.6;
  const g = new THREE.Group();
  const wood = std(0x7a5a34, 0.75, 0.05);
  const woodD = std(0x5d4426, 0.8, 0.05);
  [-0.3, 0.3].forEach((x) => {
    const leg = box(0.055, H, 0.055, wood, x, H / 2, 0);
    leg.rotation.x = 0.1;
    g.add(leg);
  });
  const backLeg = box(0.055, H * 0.96, 0.055, woodD, 0, H * 0.46, -0.3);
  backLeg.rotation.x = -0.42;
  g.add(backLeg);
  g.add(box(0.78, 0.06, 0.09, wood, 0, 0.52, 0.09)); // ledge
  g.add(box(0.2, 0.05, 0.07, woodD, 0, H - 0.12, 0.03)); // top clamp
  const mast = box(0.05, H, 0.05, wood, 0, H / 2, -0.06);
  mast.rotation.x = 0.1;
  g.add(mast);
  return { group: g };
};

// ---------------- film strip ----------------
export type FilmStripRig = { group: THREE.Group };

/** A strip of 35mm film: black band, pale perforations along
 * both edges, five faint frames. Origin at the strip's centre;
 * it runs along X, face +Z. */
export const makeFilmStrip = (opts: { len?: number; w?: number } = {}): FilmStripRig => {
  const L = opts.len ?? 2.4, W = opts.w ?? 0.36;
  const g = new THREE.Group();
  const band = box(L, W, 0.015, std(0x14161c, 0.5, 0.2), 0, 0, 0);
  band.castShadow = false;
  g.add(band);
  const perfM = std(0xd8d4c8, 0.6, 0);
  const n = Math.floor(L / 0.16);
  for (let i = 0; i < n; i++) {
    const x = -L / 2 + 0.1 + i * 0.16;
    [W / 2 - 0.035, -W / 2 + 0.035].forEach((y) => {
      const p = box(0.055, 0.04, 0.006, perfM, x, y, 0.01);
      p.castShadow = false;
      p.userData.noShadow = true;
      g.add(p);
    });
  }
  const cellCols = [0x2e4a5e, 0x5e2e2e, 0x2e5e3a, 0x5e532e, 0x3a2e5e];
  for (let i = 0; i < 5; i++) {
    const x = -L / 2 + 0.32 + i * 0.44;
    const cell = new THREE.Mesh(
      new THREE.PlaneGeometry(0.36, W * 0.68),
      std(cellCols[i], 0.4, 0, { emissive: cellCols[i], emissiveIntensity: 0.25 }),
    );
    cell.position.set(x, 0, 0.011);
    cell.userData.noShadow = true;
    g.add(cell);
  }
  return { group: g };
};

// ---------------- the cinema projector ----------------
export type ProjectorRig = {
  group: THREE.Group;
  /** the light beam's material — the world flickers/kills
   * beamMat.opacity; the beam mesh itself is scaled to length
   * at build time via opts.beamLen */
  beamMat: THREE.MeshBasicMaterial;
  /** reel pivots — rotate .rotation.x to spin the reels */
  reelPivots: THREE.Group[];
};

/** A 35mm cinema projector: stand, iron body, two reels up
 * top, a brass lens, and a volumetric-feeling beam cone that
 * leaves the lens toward +Z. Origin at floor centre; the
 * machine faces +Z — rotate the group to aim it. */
export const makeProjector = (opts: { beamLen?: number } = {}): ProjectorRig => {
  const g = new THREE.Group();
  const iron = std(0x2c2f36, 0.45, 0.7);
  const ironD = std(0x1e2026, 0.5, 0.7);
  const brass = std(0xb08a3a, 0.3, 0.9);
  // stand
  const post = cyl(0.05, 0.08, 0.9, ironD, 10);
  post.position.y = 0.45;
  g.add(post);
  g.add(box(0.5, 0.05, 0.5, ironD, 0, 0.03, 0));
  g.add(box(0.6, 0.05, 0.66, ironD, 0, 0.93, 0));
  // body at y≈1.2
  const body = box(0.52, 0.42, 0.66, iron, 0, 1.2, 0);
  g.add(body);
  g.add(box(0.4, 0.1, 0.4, ironD, 0, 1.46, -0.05)); // lamp house top
  // reels: discs facing ±X on pivots above the body
  const reelPivots: THREE.Group[] = [];
  [-0.19, 0.19].forEach((x) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 1.62, -0.02);
    const disc = cyl(0.2, 0.2, 0.045, ironD, 24);
    disc.rotation.z = Math.PI / 2;
    pivot.add(disc);
    const hub = cyl(0.05, 0.05, 0.07, brass, 12);
    hub.rotation.z = Math.PI / 2;
    pivot.add(hub);
    for (let s = 0; s < 3; s++) {
      const spoke = box(0.02, 0.34, 0.05, iron, 0, 0, 0);
      spoke.rotation.x = (s / 3) * Math.PI;
      pivot.add(spoke);
    }
    g.add(pivot);
    reelPivots.push(pivot);
  });
  // lens at the front
  const lens = cyl(0.06, 0.075, 0.16, brass, 14);
  lens.rotation.x = Math.PI / 2;
  lens.position.set(0, 1.22, 0.4);
  g.add(lens);
  // the beam: a cone (cylinder r 0.05→0.9, unit length along
  // local −Y after geometry translate) rotated to run +Z,
  // stretched by scale.y to the throw distance
  const beamGeo = new THREE.CylinderGeometry(0.05, 0.9, 1, 20, 1, true);
  beamGeo.translate(0, -0.5, 0);
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xfff0bc, transparent: true, opacity: 0,
    side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
  });
  const beam = new THREE.Mesh(beamGeo, beamMat);
  beam.rotation.x = -Math.PI / 2;
  beam.position.set(0, 1.22, 0.48);
  beam.scale.set(1, opts.beamLen ?? 7, 1);
  beam.userData.noShadow = true;
  g.add(beam);
  return { group: g, beamMat, reelPivots };
};

// ---------------- the X-ray plate ----------------
export type XrayPlateRig = {
  group: THREE.Group;
  /** the ribcage sketch — the world decides whether anything
   * was captured on the plate (sketchMat.opacity) */
  sketchMat: THREE.MeshStandardMaterial;
};

/** A photographic X-ray plate: a dark slab whose face carries
 * the ghost of a ribcage, drawn pale-cyan on a transparent
 * canvas. Origin at the plate's centre; face looks +Z. */
export const makeXrayPlate = (opts: { w?: number; h?: number } = {}): XrayPlateRig => {
  const W = opts.w ?? 0.52, H = opts.h ?? 0.64;
  const g = new THREE.Group();
  g.add(box(W + 0.05, H + 0.05, 0.03, std(0x232830, 0.65, 0.2), 0, 0, -0.01));
  g.add(box(W, H, 0.025, std(0x0d1016, 0.62, 0.15), 0, 0, 0));
  const tex = canvasTexture(256, 320, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.strokeStyle = "rgba(190,240,255,0.95)";
    c.lineWidth = 6;
    c.shadowColor = "rgba(140,220,255,0.9)";
    c.shadowBlur = 7;
    // spine
    c.beginPath();
    c.moveTo(w / 2, h * 0.14);
    c.lineTo(w / 2, h * 0.86);
    c.stroke();
    // ribs: five arcs each side, widening then narrowing
    for (let i = 0; i < 5; i++) {
      const y = h * (0.24 + i * 0.12);
      const rx = w * (0.3 + Math.sin((i / 4) * Math.PI) * 0.1);
      const ry = h * 0.075;
      c.beginPath();
      c.ellipse(w / 2, y, rx, ry, 0, 0.15 * Math.PI, 0.85 * Math.PI);
      c.stroke();
      c.beginPath();
      c.ellipse(w / 2, y, rx, ry, 0, Math.PI * 1.15, Math.PI * 1.85);
      c.stroke();
    }
    // clavicles
    c.beginPath();
    c.moveTo(w * 0.22, h * 0.16);
    c.quadraticCurveTo(w * 0.38, h * 0.1, w / 2, h * 0.15);
    c.quadraticCurveTo(w * 0.62, h * 0.1, w * 0.78, h * 0.16);
    c.stroke();
  });
  const sketchMat = new THREE.MeshStandardMaterial({
    map: tex, transparent: true, opacity: 1, roughness: 0.4, metalness: 0,
    emissive: 0x9fd4ff, emissiveMap: tex, emissiveIntensity: 0.7, depthWrite: false,
  });
  const sketch = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.94, H * 0.94), sketchMat);
  sketch.position.z = 0.016;
  sketch.userData.noShadow = true;
  g.add(sketch);
  return { group: g, sketchMat };
};

// ---------------- the dead screen ----------------
export type BlankScreenRig = {
  group: THREE.Group;
  screenMat: THREE.MeshStandardMaterial;
};

/** A screen that will never light: TV or phone slab with a
 * matte dead-grey face. Origin at the slab's centre; face
 * looks +Z. The world may warm screenMat's emissive for a
 * different relic — by default it stays corpse-grey. */
export const makeBlankScreen = (opts: { w?: number; h?: number } = {}): BlankScreenRig => {
  const W = opts.w ?? 1.7, H = opts.h ?? 1.0;
  const g = new THREE.Group();
  g.add(box(W + 0.08, H + 0.08, 0.06, std(0x17191f, 0.4, 0.6), 0, 0, -0.02));
  const screenMat = std(0x565d63, 0.92, 0.05);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(W, H), screenMat);
  screen.position.z = 0.012;
  screen.userData.noShadow = true;
  g.add(screen);
  return { group: g, screenMat };
};

// ---------------- the photo wall ----------------
export type PhotoWallRig = {
  group: THREE.Group;
  /** one material per print — the world greys them out
   * (desaturate via .color) in a world without photographs */
  printMats: THREE.MeshStandardMaterial[];
};

/** A wall of framed photo prints: seeded miniature scenes
 * (sun, mountain, sea, face…) drawn on tiny canvases. In the
 * real timeline they glow with colour; in the hypothetical
 * branch the world drains them to grey paper. Origin at the
 * board's centre; prints face +Z. */
export const makePhotoWall = (opts: { cols?: number; rows?: number; w?: number; seed?: number } = {}): PhotoWallRig => {
  const cols = opts.cols ?? 4, rows = opts.rows ?? 3;
  const W = opts.w ?? 1.7;
  const pw = 0.34, ph = 0.26, gap = 0.055;
  const H = rows * ph + (rows + 1) * gap;
  const g = new THREE.Group();
  g.add(box(W + 0.1, H + 0.1, 0.04, std(0x5d4630, 0.8, 0), 0, 0, -0.02));
  const rnd = glassPrng(opts.seed ?? 7);
  const printMats: THREE.MeshStandardMaterial[] = [];
  const scenes = ["sun", "peak", "sea", "face", "tree", "house"];
  for (let r = 0; r < rows; r++) {
    for (let cIdx = 0; cIdx < cols; cIdx++) {
      const i = r * cols + cIdx;
      const hue = Math.floor(rnd() * 360);
      const kind = scenes[Math.floor(rnd() * scenes.length)];
      const tex = canvasTexture(96, 72, (c, w, h) => {
        c.fillStyle = `hsl(${hue}, 55%, 72%)`;
        c.fillRect(0, 0, w, h);
        c.fillStyle = `hsl(${(hue + 40) % 360}, 60%, 45%)`;
        if (kind === "peak") {
          c.beginPath();
          c.moveTo(0, h);
          c.lineTo(w * 0.5, h * 0.25);
          c.lineTo(w, h);
          c.closePath();
          c.fill();
        } else if (kind === "sea") {
          c.fillRect(0, h * 0.55, w, h * 0.45);
        } else if (kind === "face") {
          c.beginPath();
          c.ellipse(w / 2, h * 0.45, w * 0.16, h * 0.24, 0, 0, Math.PI * 2);
          c.fill();
        } else if (kind === "tree") {
          c.fillRect(w * 0.46, h * 0.5, w * 0.08, h * 0.5);
          c.beginPath();
          c.ellipse(w / 2, h * 0.35, w * 0.24, h * 0.28, 0, 0, Math.PI * 2);
          c.fill();
        } else if (kind === "house") {
          c.fillRect(w * 0.28, h * 0.45, w * 0.44, h * 0.4);
          c.beginPath();
          c.moveTo(w * 0.22, h * 0.46);
          c.lineTo(w / 2, h * 0.2);
          c.lineTo(w * 0.78, h * 0.46);
          c.closePath();
          c.fill();
        } else {
          c.beginPath();
          c.ellipse(w * 0.72, h * 0.3, w * 0.13, h * 0.17, 0, 0, Math.PI * 2);
          c.fill();
          c.fillStyle = `hsl(${(hue + 200) % 360}, 45%, 55%)`;
          c.fillRect(0, h * 0.78, w, h * 0.22);
        }
      });
      const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, metalness: 0 });
      printMats.push(mat);
      const x = -((cols - 1) * (pw + gap)) / 2 + cIdx * (pw + gap);
      const y = ((rows - 1) * (ph + gap)) / 2 - r * (ph + gap);
      const frame = box(pw + 0.03, ph + 0.03, 0.02, std(0xe8e2d4, 0.7, 0), x, y, 0.005);
      frame.castShadow = false;
      g.add(frame);
      const print = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), mat);
      print.position.set(x, y, 0.017);
      print.userData.noShadow = true;
      g.add(print);
      void i;
    }
  }
  return { group: g, printMats };
};
