// Isometric camera + staging constants for ZeroIso720 — the
// ISOMETRIC STYLE TEST (deaji's order "Buatkan dengan menggunakan
// workflow baru", 2026-12-02): shot S4 of Zero720 (Brahmagupta,
// 628) rebuilt a third way, after the perspective 3D original and
// the 2.5D test, so the three can be compared on identical
// content. Pure module (no JSX, no remotion) so the framing-gate
// script (scripts/project-zeroiso.mjs) drives the REAL camera
// math, exactly like project-zero.mjs does for story.ts.
//
// The camera is a true isometric OrthographicCamera: azimuth 45°,
// elevation atan(1/√2) ≈ 35.264°. It then PLAYS, smoothly and
// without any cut: azimuth orbits 45° → 58° (easeInOut over the
// whole clip), the frustum pushes in 8.5 → 6.6 world units, and
// at the ring moment (~content frame 190–300) an extra ease
// closer lands together with a slight elevation settle
// (35.264° → ~32.3°). No linear easing anywhere.
//
// FRAME ACCOUNTING: the composition is authored at 340 frames.
// render.mjs (warmup ON — this is a three.js scene) renders
// [0..339] and drops the first 2 frames, so the delivered segment
// is composition frames 2..339 = the 338 content frames. Frames
// 0–1 are therefore authored as a held duplicate of the opening
// state: everything in the composition is driven by the CONTENT
// frame cf = clamp(f − 2, 0, 337).
import * as THREE from "three";
import { clamp01, easeInOut } from "./story";

export const ISO_TOTAL = 340;
export const ISO_CONTENT = 338;
export const ISO_LAST = ISO_CONTENT - 1; // 337

/** The scholar's floor position + height — the framing gate's
 * source of truth (ZeroIso.tsx stages exactly this). */
export const SCHOLAR_POS: [number, number, number] = [-0.95, 0, 0.75];
export const SCHOLAR_H = 1.75;

const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
const DEG = Math.PI / 180;
export const ISO_ELEVATION = Math.atan(1 / Math.SQRT2) / DEG; // 35.264°

export type IsoCam = {
  az: number;
  el: number;
  frustumH: number;
  target: THREE.Vector3;
  pos: THREE.Vector3;
};

export const isoCamAt = (cfIn: number): IsoCam => {
  const cf = Math.max(0, Math.min(ISO_LAST, cfIn));
  const q = cf / ISO_LAST;
  const az = lerp(45, 58, easeInOut(q));
  // the ring-moment settle: extra push + a gentler elevation
  const settle = easeInOut(clamp01((cf - 190) / 100));
  const el = ISO_ELEVATION - 3 * settle;
  const frustumH = lerp(8.5, 7.35, easeInOut(q)) - 0.75 * settle;
  const target = new THREE.Vector3(
    lerp(0, 0.1, easeInOut(q)),
    lerp(0.95, 0.85, easeInOut(q)),
    lerp(-0.1, 0.15, easeInOut(q)),
  );
  const azR = az * DEG;
  const elR = el * DEG;
  const dir = new THREE.Vector3(
    Math.cos(elR) * Math.sin(azR),
    Math.sin(elR),
    Math.cos(elR) * Math.cos(azR),
  );
  const pos = target.clone().addScaledVector(dir, 60);
  return { az, el, frustumH, target, pos };
};

/** Configure an OrthographicCamera for content frame cf
 * (720×1280 portrait frustum: height = frustumH, width follows
 * the aspect). */
export const applyIsoCamera = (cam: THREE.OrthographicCamera, cf: number): void => {
  const c = isoCamAt(cf);
  const aspect = 720 / 1280;
  cam.left = -(c.frustumH / 2) * aspect;
  cam.right = (c.frustumH / 2) * aspect;
  cam.top = c.frustumH / 2;
  cam.bottom = -c.frustumH / 2;
  cam.position.copy(c.pos);
  cam.lookAt(c.target);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
};
