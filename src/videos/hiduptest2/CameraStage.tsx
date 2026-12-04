// CameraStage — reusable virtual MULTIPLANE camera rig (Method v7,
// deaji's order 2026-12-04 20:42). Every plane and character carries a
// z-depth; camera moves are computed PER PLANE with the multiplane
// relation (Disney 1937): apparent travel/scale follow f/(f+z), so near
// planes travel and grow FASTER than far ones under the same camera
// move. A uniform zoom of the whole stage is exactly what this rig
// exists to forbid.
//
// Usage: give each layer <Plane z={...} cam={cam}> (or planeTransform()
// by hand), author layer content in rest-stage coordinates (the layout
// you see when the camera is neutral), and drive `cam` from keyframes
// with camAt(). Characters get the transform of their CURRENT z, and
// their internal scale is kz(z) — total apparent size f/(f+z-camD).
import React from "react";
import { AbsoluteFill } from "remotion";

export const FOCAL = 700;

/** Parallax factor of a depth: how much of a camera translation the
 *  plane appears to follow. 1 at the character plane, <1 far, >1 near. */
export const kz = (z: number) => FOCAL / (FOCAL + z);

/** Dolly scale of a plane: 1 when the camera is at rest; grows with
 *  dolly-in, fastest for near planes (and foreground occluders). */
export const dollyScale = (z: number, dolly: number) =>
  (FOCAL + z) / (FOCAL + z - dolly);

/** Total apparent size factor of an object painted on plane z. */
export const apparent = (z: number, dolly: number) => kz(z) * dollyScale(z, dolly);

export type CamState = {
  x: number; // lateral camera position (stage px at the z=0 plane)
  y: number;
  dolly: number; // push-in amount in z units
  focusZ: number; // plane currently in focus
  blurDiv: number; // DOF strength: blur = |z-focusZ| / blurDiv (smaller = stronger)
};

export const CAM_NEUTRAL: CamState = { x: 0, y: 0, dolly: 0, focusZ: 0, blurDiv: 90 };

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (t: number) => { t = clamp01(t); return t * t * (3 - 2 * t); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export type CamKey = CamState & { f: number };

/** Interpolate the camera through keyframes; every segment is eased
 *  (smoothstep) so moves accelerate and settle — never linear. */
export function camAt(keys: CamKey[], f: number): CamState {
  if (f <= keys[0].f) return keys[0];
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i], b = keys[i + 1];
    if (f <= b.f) {
      const t = smooth((f - a.f) / (b.f - a.f));
      return {
        x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t),
        dolly: lerp(a.dolly, b.dolly, t),
        focusZ: lerp(a.focusZ, b.focusZ, t),
        blurDiv: lerp(a.blurDiv, b.blurDiv, t),
      };
    }
  }
  return keys[keys.length - 1];
}

/** CSS transform for a whole plane under this camera. */
export function planeTransform(z: number, cam: CamState): string {
  const s = dollyScale(z, cam.dolly);
  const tx = -cam.x * kz(z) * s;
  const ty = -cam.y * kz(z) * s;
  return `translate(${tx.toFixed(2)}px, ${ty.toFixed(2)}px) scale(${s.toFixed(4)})`;
}

/** Depth-of-field blur (px) for a plane. Characters use the softer
 *  divisor so a far walker stays readable. */
export function planeBlur(z: number, cam: CamState, soft = false): number {
  const div = soft ? cam.blurDiv * 1.55 : cam.blurDiv;
  return Math.min(soft ? 3 : 16, Math.abs(z - cam.focusZ) / div);
}

/** Ground line (feet y) for a character standing at depth z, in
 *  rest-stage coordinates. Horizon y=690; front floor line (z=0) 1184. */
export const floorY = (z: number) => 690 + (1184 - 690) * kz(z);

/** Inverse of the plane transform: where to paint a sprite on plane z
 *  so that it appears at screen point (sx, sy) with screen-space size
 *  scaled by 1/s. Used for near-camera occluders authored in screen
 *  space (the passing silhouette). */
export function screenToPlane(z: number, cam: CamState, sx: number, sy: number) {
  const s = dollyScale(z, cam.dolly);
  const tx = -cam.x * kz(z) * s;
  const ty = -cam.y * kz(z) * s;
  return {
    left: 360 + (sx - 360 - tx) / s,
    top: 640 + (sy - 640 - ty) / s,
    invScale: 1 / s,
    s,
  };
}

export const Plane: React.FC<{
  z: number;
  cam: CamState;
  haze?: boolean;
  soft?: boolean;
  extraFilter?: string;
  children: React.ReactNode;
}> = ({ z, cam, haze, soft, extraFilter, children }) => {
  const blur = planeBlur(z, cam, soft);
  const filters: string[] = [];
  if (blur > 0.15) filters.push(`blur(${blur.toFixed(2)}px)`);
  if (haze) filters.push("brightness(1.07) contrast(0.86) saturate(0.82)");
  if (extraFilter) filters.push(extraFilter);
  return (
    <AbsoluteFill
      style={{
        transform: planeTransform(z, cam),
        transformOrigin: "50% 50%",
        filter: filters.length ? filters.join(" ") : undefined,
      }}
    >
      {children}
    </AbsoluteFill>
  );
};
