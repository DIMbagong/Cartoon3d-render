// Ground and road surfaces, generalized from blackout's streetTex (asphalt),
// phone45's roadTex (dirt) and parade's plazaTex (stone rings). makeGround
// returns a ready mesh lying on y=0: a plane for asphalt/dirt, a disc for
// plaza (its texture is radial).
import * as THREE from "three";
import { lam } from "../videos/bridge/build";
import { ctex } from "../videos/bridge/paint";
import { Pen } from "../videos/bridge/toon";

export type GroundKind = "asphalt" | "dirt" | "plaza";

const speckle = (p: Pen, n: number, cols: [string, string], size = 512) => {
  for (let i = 0; i < n; i++) {
    const x = (Math.sin(i * 39.7) * 0.5 + 0.5) * size, y = (Math.sin(i * 17.3 + 2) * 0.5 + 0.5) * size;
    p.ell(x, y, 2.1, 1.35, i % 3 ? cols[0] : cols[1], 0);
  }
};

const drawGround = (kind: GroundKind) => (g: CanvasRenderingContext2D) => {
  const p = new Pen(g);
  if (kind === "asphalt") { // blackout street: near-black asphalt, paler centre band
    p.poly([[0, 0], [512, 0], [512, 512], [0, 512]], "#23242c");
    speckle(p, 2400, ["#1d1e24", "#2c2d36"]);
    p.poly([[238, 0], [274, 0], [274, 512], [238, 512]], "#2e2f38");
  } else if (kind === "dirt") { // phone45 road: brown earth, two wheel ruts
    p.poly([[0, 0], [512, 0], [512, 512], [0, 512]], "#8a6f4d");
    speckle(p, 2600, ["#7d6444", "#97805c"]);
    p.poly([[118, 0], [150, 0], [150, 512], [118, 512]], "#755c3c");
    p.poly([[362, 0], [394, 0], [394, 512], [362, 512]], "#755c3c");
  } else { // parade plaza: concentric stone rings + radial joints + medallion
    p.ell(512, 512, 512, 512, "#b9b0a0", 0);
    for (let r = 480; r > 60; r -= 52) {
      g.strokeStyle = "rgba(90,82,70,0.55)"; g.lineWidth = 5;
      g.beginPath(); g.arc(512, 512, r, 0, Math.PI * 2); g.stroke();
    }
    g.strokeStyle = "rgba(90,82,70,0.4)"; g.lineWidth = 4;
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      g.beginPath(); g.moveTo(512 + 70 * Math.cos(a), 512 + 70 * Math.sin(a)); g.lineTo(512 + 505 * Math.cos(a), 512 + 505 * Math.sin(a)); g.stroke();
    }
    p.ell(512, 512, 66, 66, "#a33f35", 6);
    p.ell(512, 512, 40, 40, "#e8ddc4", 4);
  }
};

/** the (cached) canvas texture for a ground kind; seed variants share the drawing */
export const groundTexture = (kind: GroundKind, seed = 0) =>
  ctex(`lib|ground|${kind}|${seed}`, kind === "plaza" ? 1024 : 512, kind === "plaza" ? 1024 : 512, drawGround(kind));

export type GroundOpts = {
  kind: GroundKind;
  w?: number;       // plane width / plaza diameter, default 40
  h?: number;       // plane length (ignored for plaza), default 40
  seed?: number;
  repeat?: number;  // texture repeats along the length, default: one tile per 8 m
  y?: number;       // height offset, default 0
};

/** a textured ground mesh lying flat on y=0 (receiveShadow on) */
export const makeGround = (opts: GroundOpts): THREE.Mesh => {
  const w = opts.w ?? 40, h = opts.h ?? 40;
  const tex = groundTexture(opts.kind, opts.seed ?? 0);
  if (opts.kind === "plaza") {
    const m = new THREE.Mesh(new THREE.CircleGeometry(w / 2, 64), lam("libGroundPlaza", () => ({ map: tex })));
    m.rotation.x = -Math.PI / 2; m.position.y = opts.y ?? 0; m.receiveShadow = true;
    return m;
  }
  const t = tex.clone();
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1, opts.repeat ?? Math.max(1, Math.round(h / 8)));
  t.needsUpdate = true;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), lam(`libGround|${opts.kind}|${opts.seed ?? 0}|${opts.repeat ?? 0}`, () => ({ map: t })));
  m.rotation.x = -Math.PI / 2; m.position.y = opts.y ?? 0; m.receiveShadow = true;
  return m;
};

/** a huge plain underlay (yards / grass base) so streets never float on void */
export const underlay = (opts: { col?: string; size?: number; y?: number } = {}): THREE.Mesh => {
  const size = opts.size ?? 340;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), lam(`libUnderlay|${opts.col ?? ""}`, () => ({ color: opts.col ?? "#191b21" })));
  m.rotation.x = -Math.PI / 2; m.position.y = opts.y ?? -0.02; m.receiveShadow = true;
  return m;
};
