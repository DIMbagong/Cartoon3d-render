// Cast staging for the wheel what-if short — the IsoView mini-cast pattern
// (toon cards + contact blobs) driven by story.ts shot ranges and the
// shared motion helpers, so cast.ts, world.ts (crate/sack props) and the
// analytic projector all agree on where every actor stands at frame f.
import * as THREE from "three";
import { Pool, Place, Stage, CamInfo } from "../bridge/cast";
import { bodyFront, fxContact, FrontOpts, Pen, Expr } from "../bridge/toon";
import { townsfolk } from "../../library/characters";
import { MASCOT_WHO, KID_WHO, SISWA_SD_WHO, Who } from "../../library/characters";
import {
  FPS, shotAt, CITY_C, POTTER_AT, TOY_AT, CLOCK_AT,
  plazaPorterPos, sledgeCrewPos, boatPos, millWorkerPos, cityPorterPos, journeyPorterPos,
} from "./story";

const TW = (v: number): Who => ({ o: townsfolk(v), okey: `tw${v}`, seed: 40 + v });

// ---- card staging primitives (IsoView pattern) ----
const q = (v: number, n = 120) => Math.round(v * n) / n;
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));
const hh2 = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const tier = (d: number): [number, number, number] =>
  d < 3.2 ? [1800, 3000, 3.0] : d < 6.5 ? [1080, 1800, 1.8] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4];
const SUN2 = new THREE.Vector3(0.5, 0.75, -0.4).normalize();
const light2D = (cam: CamInfo, mirror: boolean) => {
  const sx = SUN2.dot(cam.right) * (mirror ? -1 : 1), sy = -SUN2.y;
  return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
};
const LID = [0.5, 1, 1, 0.5];
export const lidAt = (t: number, i: number) => {
  const f = Math.round(t * FPS);
  let s = Math.round(-60 * hh2(i, 9));
  for (let n = 0; s <= f && n < 400; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    s += Math.round(15 + 54 * hh2(i * 31 + n, 13));
  }
  return 0;
};
const tmpV = new THREE.Vector3();
const personP = (cam: CamInfo, who: Who, x: number, y: number, z: number, fo: FrontOpts, scale = 1): Place => {
  const d = cam.pos.distanceTo(tmpV.set(x, y + 1.2, z)) / scale;
  const [w, h, k] = tier(d);
  const f2: FrontOpts = { ...fo, light: light2D(cam, false), seed: who.seed };
  return { key: `F|${who.okey}|${fkey(f2)}`, x, y, z, scale, draw: (p: Pen) => bodyFront(p, who.o, f2), size: [w, h, k] };
};
const stand = (out: Stage, cam: CamInfo, who: Who, x: number, y: number, z: number, fo: FrontOpts, scale = 1) => {
  out.places.push(personP(cam, who, x, y, z, { mode: "stand", ...fo }, scale));
  out.fx.push({ key: "blob|contact|#20242e", cw: 128, ch: 128, draw: (p) => fxContact(p, "#20242e"), x, y: y + 0.02, z, w: 0.55 * scale, h: 0.42 * scale, flat: true, rot: 0.4 });
};

// ---- who stands where at frame f (projector reads this too) ----
export type Spec = { who: Who; x: number; y: number; z: number; expr: Expr; look?: number; wave?: boolean; scale?: number; blinkSeed: number };
const S = (who: Who, x: number, y: number, z: number, expr: Expr, extra: Partial<Spec> = {}): Spec =>
  ({ who, x, y, z, expr, blinkSeed: who.seed, ...extra });

export const specsAt = (f: number): Spec[] => {
  const id = shotAt(f).id;
  const t = f / FPS;
  switch (id) {
    case 1: {
      const wx = CITY_C[0] - 10 + ((f % 300) / 300) * 16;
      return [
        S(TW(1), CITY_C[0] - 6, 0, CITY_C[2] + 1, "smile"),
        S(TW(3), CITY_C[0] + 6, 0, CITY_C[2] - 1, "neutral", { look: -1 }),
        S(KID_WHO, CITY_C[0] + 3, 0, CITY_C[2] + 4, "grin", { scale: 0.78 }),
        S(TW(5), wx, 0, CITY_C[2] + 5.5, "neutral"),
      ];
    }
    case 2:
      return [
        S(TW(4), POTTER_AT[0], 0, POTTER_AT[2] + 1.7, "smile"),
        S(TW(6), POTTER_AT[0] - 2.6, 0, POTTER_AT[2] - 1.6, "neutral", { look: 1 }),
      ];
    case 3:
      return [S(TW(4), POTTER_AT[0], 0, POTTER_AT[2] + 1.7, "nervous", { look: 1 })];
    case 4: {
      const out: Spec[] = [];
      for (let i = 0; i < 5; i++) { const p = plazaPorterPos(i, f); out.push(S(TW(i), p[0], p[1], p[2], "neutral")); }
      out.push(S(TW(7), -28, 0, 33, "stern"));
      out.push(S(TW(2), -18, 0, 36, "neutral", { look: -1 }));
      return out;
    }
    case 5: {
      const out: Spec[] = [
        S(KID_WHO, TOY_AT[0] + 1.3, 0, TOY_AT[2] + 1.6, "grin", { scale: 0.78 }),
        S(SISWA_SD_WHO, TOY_AT[0] - 1.5, 0, TOY_AT[2] + 1.4, "smile", { scale: 0.8 }),
      ];
      for (let i = 1; i < 4; i++) { const p = plazaPorterPos(i, f); out.push(S(TW(i + 2), p[0], p[1], p[2], "neutral")); }
      return out;
    }
    case 6: {
      const out: Spec[] = [];
      for (let i = 0; i < 2; i++) for (let k = 0; k < 2; k++) {
        const p = sledgeCrewPos(i, k, f);
        out.push(S(TW(1 + i * 2 + k), p[0], p[1], p[2], "neutral"));
      }
      const b = boatPos(2, f);
      out.push(S(TW(6), b.p[0], 0.52, b.p[2], "smile"));
      out.push(S(TW(3), 22, 0, -20, "neutral"));
      out.push(S(TW(5), 21.5, 0, -30, "smile_closed", { look: -1 }));
      return out;
    }
    case 7:
      return [
        S(TW(2), -5.5, 1.6, 58.7, "stern"),
        S(TW(4), -2.5, 1.6, 58.7, "stern", { look: 1 }),
        S(TW(0), -6.5, 0, 62.5, "neutral"),
        S(TW(1), -1, 0, 63.5, "neutral"),
        S(TW(7), -4, 0, 64, "neutral", { look: -1 }),
        S(TW(3), 1.5, 0, 60, "stern", { look: -1 }),
      ];
    case 8:
      return [
        S(TW(5), CLOCK_AT[0] - 2.5, 0, CLOCK_AT[2] + 2.5, "smile_closed"),
        S(TW(1), CLOCK_AT[0] + 2.8, 0, CLOCK_AT[2] + 3, "neutral", { look: -1 }),
        S(KID_WHO, CLOCK_AT[0] - 1, 0, CLOCK_AT[2] - 3.5, "grin", { scale: 0.78 }),
      ];
    case 9: {
      const w0 = millWorkerPos(0, f), w1 = millWorkerPos(1, f);
      return [
        S(TW(2), w0[0], w0[1], w0[2], "neutral"),
        S(TW(6), w1[0], w1[1], w1[2], "neutral"),
        S(TW(4), 23.5, 0, -54, "neutral", { look: -1 }),
      ];
    }
    case 10: {
      const out: Spec[] = [];
      for (let i = 0; i < 6; i++) { const p = cityPorterPos(i, f); out.push(S(TW(i), p[0], p[1], p[2], "neutral")); }
      out.push(S(TW(7), CITY_C[0] - 6, 0, CITY_C[2] + 1, "smile"));
      out.push(S(KID_WHO, CITY_C[0] + 3, 0, CITY_C[2] + 4, "grin", { scale: 0.78 }));
      return out;
    }
    case 11: {
      const p = journeyPorterPos(f);
      return [S(TW(3), p[0], p[1], p[2], "neutral")];
    }
    case 12:
      return [S(TW(4), POTTER_AT[0] - 2.2, 0, POTTER_AT[2] + 1.8, "smile_closed", { look: 1 })];
    case 13:
      return [
        S(MASCOT_WHO, POTTER_AT[0] + 2.6, 0, POTTER_AT[2] + 2.2, "grin", { wave: true }),
        S(TW(4), POTTER_AT[0] - 2.2, 0, POTTER_AT[2] + 1.8, "smile"),
      ];
    default:
      return [];
  }
};

export const stageWheel = (t: number, cam: CamInfo, f: number): Stage => {
  const out: Stage = { places: [], fx: [] };
  for (const s of specsAt(f)) {
    stand(out, cam, s.who, s.x, s.y, s.z, {
      expr: s.expr,
      blink: lidAt(t, s.blinkSeed),
      look: s.look ?? 0,
      ...(s.wave ? { wave: q(Math.sin(t * 7), 30) } : {}),
    }, s.scale ?? 1);
  }
  return out;
};

export { Pool };
export type { Stage, CamInfo };
