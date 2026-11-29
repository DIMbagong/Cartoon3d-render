// Cast staging for "Rumah Terakhir yang Menyala": the mascot homeowner, his
// neighbours, a mother, shadowy strangers and the PLN officer — staged per shot
// around one dark street with a single lit house. Reuses the bridge engine's
// billboard system and character drawings (bridge/toon.ts).
import * as THREE from "three";
import {
  bodyFront, fxContact, fxBurst,
  MASCOT, townsfolk, SKINS, FrontOpts, SideOpts, Expr, Outfit, Pen,
} from "../bridge/toon";
import { Place, Stage, CamInfo } from "../bridge/cast";
import {
  FPS, MASCOT_AT, TETANGGA_AT, IBU_AT, FRIDGE_AT, DOOR_AT, CABLE_AT,
  clamp01, smooth,
} from "./story";

const q = (v: number, n = 120) => Math.round(v * n) / n;
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));
const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const tier = (d: number): [number, number, number] =>
  d < 3.2 ? [1800, 3000, 3.0] : d < 6.5 ? [1080, 1800, 1.8] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4];

const SUN2 = new THREE.Vector3(0.5, 0.75, -0.4).normalize();
const light2D = (cam: CamInfo, mirror: boolean) => {
  const sx = SUN2.dot(cam.right) * (mirror ? -1 : 1), sy = -SUN2.y;
  return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
};
const LID = [0.5, 1, 1, 0.5];
const lidAt = (t: number, i: number) => {
  const f = Math.round(t * FPS);
  let s = Math.round(-60 * hh(i, 9));
  for (let n = 0; s <= f && n < 400; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    s += Math.round(15 + 54 * hh(i * 31 + n, 13));
  }
  return 0;
};

type Who = { o: Outfit; okey: string; seed: number };
const MASCOT_WHO: Who = { o: MASCOT, okey: "mascot", seed: 3 };
const TETANGGA_WHO: Who = { o: townsfolk(2), okey: "tetangga", seed: 7 };
const IBU_WHO: Who = {
  o: { jacket: "#7a4a6e", pants: "#4c3550", boots: "#33262e", hat: "bonnet", cap: "#a8769a", buttons: "#e8d9a0", skin: SKINS[1] },
  okey: "ibu", seed: 12,
};
const PETUGAS_WHO: Who = {
  o: { jacket: "#c96a1e", pants: "#3c3a44", boots: "#2a2622", hat: "cap", cap: "#274b8f", buttons: "#f2e3b3", skin: SKINS[2] },
  okey: "petugas", seed: 21,
};
const asing = (v: number): Outfit => ({
  jacket: "#101016", pants: "#0c0c10", boots: "#08080a", hat: "cap", cap: "#0a0a0e", buttons: "#1c1c22", skin: "#4a3a30",
});
const ASING: Who[] = [0, 1].map((v) => ({ o: asing(v), okey: `asing${v}`, seed: 31 + v }));
const FOLK: Who[] = [0, 1, 2, 3, 4, 5].map((v) => ({ o: townsfolk(v), okey: `f${v}`, seed: v + 1 }));
const tmpV = new THREE.Vector3();

const personP = (cam: CamInfo, who: Who, x: number, y: number, z: number, side: boolean, mirror: boolean,
  fo: FrontOpts, so: SideOpts, scale = 1): Place => {
  const d = cam.pos.distanceTo(tmpV.set(x, y + 1.2, z)) / scale;
  const [w, h, k] = tier(d);
  const light = light2D(cam, side && mirror);
  const f2: FrontOpts = { ...fo, light, seed: who.seed }, s2: SideOpts = { ...so, light, seed: who.seed };
  const key = side ? `S|${who.okey}|${fkey(s2)}` : `F|${who.okey}|${fkey(f2)}`;
  return { key, x, y, z, scale, mirror, draw: (p) => (side ? bodyFront(p, who.o, f2) : bodyFront(p, who.o, f2)), size: [w, h, k] };
};
const blobP = (out: Stage, x: number, y: number, z: number, sc = 1) => {
  out.fx.push({ key: "blob|contact|#20242e", cw: 128, ch: 128, draw: (p) => fxContact(p, "#20242e"), x, y: y + 0.02, z, w: 0.55 * sc, h: 0.42 * sc, flat: true, rot: 0.4 });
};
const stand = (out: Stage, cam: CamInfo, who: Who, x: number, y: number, z: number, fo: FrontOpts, scale = 1) => {
  out.places.push(personP(cam, who, x, y, z, false, false, { mode: "stand", ...fo }, {}, scale));
  blobP(out, x, y, z, scale);
};
const sit = (out: Stage, cam: CamInfo, who: Who, x: number, y: number, z: number, fo: FrontOpts) => {
  out.places.push(personP(cam, who, x, y, z, false, false, { mode: "sit", ...fo }, {}));
};

/** a dead phone in a neighbour's hand: black screen, no glow */
const fxPhoneDead = (p: Pen) => {
  p.poly([[60, 10], [160, 10], [160, 330], [60, 330]], "#0c0e12");
  p.poly([[74, 52], [146, 52], [146, 292], [74, 292]], "#161a20");
  p.ell(110, 312, 7, 7, "#2c313a", 0);
};
const deadPhoneFx = (out: Stage, cam: CamInfo, x: number, y: number, z: number, big = 1) => {
  out.fx.push({
    key: "phone|dead", cw: 220, ch: 340, draw: fxPhoneDead,
    x: x + cam.right.x * 0.45 * big, y, z: z + cam.right.z * 0.45 * big - 0.05,
    w: 0.30 * big, h: 0.46 * big, rot: -0.06,
  });
};
/** the porch charging row: six phones glowing on a bench, cables drooping */
const fxChargeRow = (p: Pen) => {
  p.poly([[10, 210], [590, 210], [590, 246], [10, 246]], "#4a3826");
  for (let i = 0; i < 6; i++) {
    const x = 40 + i * 92;
    p.poly([[x, 60], [x + 56, 60], [x + 56, 208], [x, 208]], "#14161c");
    p.poly([[x + 7, 78], [x + 49, 78], [x + 49, 188], [x + 7, 188]], "#d7ecff");
    p.poly([[x + 12, 88], [x + 12 + 20 + (i % 3) * 6, 88], [x + 12 + 20 + (i % 3) * 6, 100], [x + 12, 100]], i % 2 ? "#57a639" : "#e2a63c");
    p.line([[x + 28, 208], [x + 28 + (i % 2 ? 14 : -10), 262]], "#0c0e12", 5);
  }
};
const chargeRowFx = (out: Stage, x: number, y: number, z: number) => {
  out.fx.push({ key: "chargerow", cw: 600, ch: 280, draw: fxChargeRow, x, y, z, w: 2.5, h: 1.17, rot: 0 });
};
/** a baby's milk bottle */
const fxBottle = (p: Pen) => {
  p.poly([[92, 96], [128, 96], [128, 120], [146, 150], [146, 300], [74, 300], [74, 150], [92, 120]], "#eef4f2");
  p.poly([[80, 190], [140, 190], [140, 294], [80, 294]], "#fdfdf8");
  p.ell(110, 82, 20, 16, "#e8a0b4", 0);
  p.poly([[96, 60], [124, 60], [118, 84], [102, 84]], "#e8a0b4");
};
const bottleFx = (out: Stage, cam: CamInfo, x: number, y: number, z: number) => {
  out.fx.push({
    key: "bottle", cw: 220, ch: 340, draw: fxBottle,
    x: x + cam.right.x * 0.42, y, z: z + cam.right.z * 0.42 - 0.04, w: 0.26, h: 0.40, rot: 0.05,
  });
};
/** a small candle flame card for the dark houses */
const fxCandle = (fl: number) => (p: Pen) => {
  p.poly([[96, 190], [124, 190], [124, 300], [96, 300]], "#e8e2d2");
  p.ell(110, 158 - fl * 6, 13, 24 + fl * 5, "#ffb52e", 0);
  p.ell(110, 166 - fl * 6, 6, 12, "#fff3b0", 0);
  p.ell(110, 150, 44, 44, "rgba(255,170,60,0.16)", 0);
};

export const stageBlackout = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const f = Math.round(t * FPS);
  const M = MASCOT_AT;
  switch (id) {
    case 1: { // aerial: the mascot small on his lit porch, the street asleep in the dark
      stand(out, cam, MASCOT_WHO, M[0], 0.32, -5.9, { expr: "shock", blink: lidAt(t, 3), look: 0 }, 0.95);
      break;
    }
    case 2: { // phones die one by one; warga stare at black screens
      stand(out, cam, MASCOT_WHO, M[0], 0.32, -5.9, { expr: "nervous", blink: lidAt(t, 3), look: -1 });
      stand(out, cam, FOLK[1], -0.9, 0, -3.6, { expr: "dazed", blink: lidAt(t, 5), look: 0 });
      deadPhoneFx(out, cam, -0.9, 1.05, -3.6);
      stand(out, cam, FOLK[3], 0.95, 0, -3.9, { expr: "nervous", blink: lidAt(t, 6), look: 0 });
      deadPhoneFx(out, cam, 0.95, 1.05, -3.9);
      stand(out, cam, FOLK[4], 1.8, 0, -4.8, { expr: "neutral", blink: lidAt(t, 8), look: 1 }, 0.9);
      break;
    }
    case 3: { // the neighbour begs to charge his phone
      stand(out, cam, MASCOT_WHO, -0.7, 0.32, -5.3, { expr: "neutral", blink: lidAt(t, 3), look: 1 });
      stand(out, cam, TETANGGA_WHO, 0.9, 0, -4.9, { expr: "nervous", blink: lidAt(t, 7), look: -1 });
      deadPhoneFx(out, cam, 0.9, 1.02, -4.9, 1.05);
      break;
    }
    case 4: { // the porch charging station: phones in a row, owners waiting
      chargeRowFx(out, -0.5, 0.78, -5.75);
      sit(out, cam, FOLK[0], -1.75, 0.32, -5.5, { expr: "neutral", blink: lidAt(t, 4), look: 1 });
      sit(out, cam, FOLK[2], 1.2, 0.32, -5.5, { expr: "smile_closed", blink: lidAt(t, 5), look: -1 });
      stand(out, cam, MASCOT_WHO, 1.15, 0, -4.4, { expr: "smile", blink: lidAt(t, 3), look: -1 });
      stand(out, cam, FOLK[5], -2.9, 0, -4.0, { expr: "neutral", blink: lidAt(t, 9), look: 1 }, 0.9);
      break;
    }
    case 5: { // dark side: a neighbour fans himself by candlelight; then the cold fridge
      if (f < 1120) {
        stand(out, cam, FOLK[2], -6.3, 0.32, -6.4, { expr: "dazed", blink: lidAt(t, 6), look: 0 });
        out.fx.push({ key: `candle|${Math.round(t * 6) % 3}`, cw: 220, ch: 340, draw: fxCandle((Math.round(t * 6) % 3) / 2), x: -5.6, y: 0.95, z: -6.2, w: 0.3, h: 0.46 });
      } else { // the hero fridge, door open, cold light spilling out
        stand(out, cam, MASCOT_WHO, -3.3, 0, -5.6, { expr: "smile", blink: lidAt(t, 3), look: 1 });
      }
      break;
    }
    case 6: { // the mother with the baby's milk
      stand(out, cam, IBU_WHO, -0.85, 0, -4.9, { expr: "nervous", blink: lidAt(t, 12), look: 1 });
      bottleFx(out, cam, -0.85, 1.0, -4.9);
      stand(out, cam, MASCOT_WHO, 0.75, 0.32, -5.3, { expr: "smile", blink: lidAt(t, 3), look: -1 });
      break;
    }
    case 7: { // the fridge queue: precious things carried to the one cold place
      stand(out, cam, FOLK[0], -1.15, 0, -2.3, { expr: "neutral", blink: lidAt(t, 4), look: 1 });
      stand(out, cam, FOLK[4], -1.5, 0, -3.9, { expr: "nervous", blink: lidAt(t, 6), look: 1 });
      bottleFx(out, cam, -1.5, 1.0, -3.9);
      stand(out, cam, IBU_WHO, -0.8, 0, -4.8, { expr: "smile", blink: lidAt(t, 12), look: 1 });
      stand(out, cam, MASCOT_WHO, 0.35, 0.32, -5.8, { expr: "neutral", blink: lidAt(t, 3), look: -1 });
      stand(out, cam, FOLK[3], 1.35, 0, -3.4, { expr: "neutral", blink: lidAt(t, 8), look: -1 }, 0.92);
      break;
    }
    case 8: { // the lighthouse: one small figure in the doorway of the only light
      stand(out, cam, MASCOT_WHO, M[0], 0.32, -6.6, { expr: "neutral", blink: lidAt(t, 3), look: 0 }, 0.9);
      break;
    }
    case 9: { // strangers in the dark, the mascot backlit in his doorway
      stand(out, cam, MASCOT_WHO, DOOR_AT[0], 0.32, DOOR_AT[2], { expr: "nervous", blink: lidAt(t, 3), look: 0 });
      stand(out, cam, ASING[0], -0.72, 0, -5.2, { expr: "stern", blink: lidAt(t, 31), look: 1 }, 1.02);
      stand(out, cam, ASING[1], 0.78, 0, -5.5, { expr: "dazed", blink: lidAt(t, 33), look: -1 }, 0.98);
      break;
    }
    case 10: { // the sleepless night: slumped against the door, head nodding
      const nod = f > 2260 ? Math.max(0, Math.sin((f - 2260) * 0.05)) * 0.14 : 0;
      sit(out, cam, MASCOT_WHO, 0.25, 0.32, -6.35, { expr: f > 2260 ? "dazed" : "nervous", blink: lidAt(t, 3), look: 0, headTilt: 0.1 + nod });
      break;
    }
    case 11: { // day 7: the officer, the mascot, and the cut cable
      if (f < 2720) {
        stand(out, cam, MASCOT_WHO, M[0], 0.32, -5.9, { expr: "relief", blink: lidAt(t, 3), look: 0 });
        stand(out, cam, FOLK[1], -3.0, 0, -3.6, { expr: "laugh", blink: lidAt(t, 5), look: 1 });
        stand(out, cam, FOLK[3], 3.2, 0, -3.2, { expr: "grin", blink: lidAt(t, 6), look: -1 });
      } else {
        stand(out, cam, PETUGAS_WHO, 1.15, 0, -6.2, { expr: f > 2800 ? "shock" : "stern", blink: lidAt(t, 21), look: 1 });
        stand(out, cam, MASCOT_WHO, 0.15, 0, -5.6, { expr: f > 2800 ? "shock" : "neutral", blink: lidAt(t, 3), look: 1 });
        if (f >= 2745 && f < 2830 && (f % 12) < 5) { // sparks from the cut cable ends
          out.fx.push({ key: `spark|${f}`, cw: 300, ch: 300, draw: (p) => fxBurst(p, 0.4), x: CABLE_AT[0], y: 3.1, z: CABLE_AT[2], w: 0.8, h: 0.8 });
        }
      }
      break;
    }
    case 12: { // closing: the street alive again, neighbours waving thanks
      stand(out, cam, MASCOT_WHO, M[0], 0.32, -5.9, { expr: "smile_closed", blink: lidAt(t, 3), look: 0 });
      stand(out, cam, TETANGGA_WHO, TETANGGA_AT[0], 0, TETANGGA_AT[2], { expr: "grin", blink: lidAt(t, 7), look: -1, wave: q(Math.sin(t * 7), 30) });
      stand(out, cam, IBU_WHO, IBU_AT[0], 0, IBU_AT[2], { expr: "smile", blink: lidAt(t, 12), look: 1 });
      break;
    }
  }
  return out;
};
export { FPS };
