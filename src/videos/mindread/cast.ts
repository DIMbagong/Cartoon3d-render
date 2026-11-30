// Cast staging for "Semua Orang Bisa Membaca Pikiranmu Selama 7 Hari": the
// mascot ("kamu"), a barista, a bos, a kurir, warga, Bude and a teman — staged
// per shot around the sets in world.ts. The KEY device is the thought bubble:
// a white rounded card that POPS above the thinker's head at each quote frame
// (story.ts QUOTE_BUBBLES) while the thought-voice plays, plus little "…"
// flicker bubbles that establish the premise. Reuses the bridge engine's
// billboard system (bridge/toon.ts) and the library's character presets.
import * as THREE from "three";
import {
  bodyFront, fxContact,
  townsfolk, SKINS, FrontOpts, Pen,
} from "../bridge/toon";
import { Place, Stage, CamInfo } from "../bridge/cast";
import {
  MASCOT_WHO, IBU_WHO, IBU_KEBAYA_WHO, MAHASISWA_WHO, Who,
} from "../../library/characters";
import {
  FPS, POS, QUOTE_BUBBLES, DOTS_BUBBLES, BUBBLE_H_RATIO, BubbleSpot,
  S1_CUT, smooth, easeOutBack,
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

// ---------------- the cast ----------------
const BARISTA_WHO: Who = {
  o: { jacket: "#d9c49a", pants: "#4c4230", boots: "#3a2e20", hat: "cap", cap: "#c2452e", buttons: "#8a6a42", skin: SKINS[0] },
  okey: "barista", seed: 41,
};
const BOS_WHO: Who = {
  o: { jacket: "#2e3444", pants: "#23242c", boots: "#1c1a20", hat: "hair", hair: "#1c1c22", buttons: "#d9dde0", skin: SKINS[1], build: "stout" },
  okey: "bos", seed: 43,
};
const KURIR_WHO: Who = {
  o: { jacket: "#c2452e", pants: "#33302a", boots: "#2a2622", hat: "cap", cap: "#8f2f1f", buttons: "#f2e3b3", skin: SKINS[3] },
  okey: "kurir", seed: 47,
};
const FOLK: Who[] = [0, 1, 2, 3, 4, 5].map((v) => ({ o: townsfolk(v), okey: `f${v}`, seed: v + 1 }));
const TEMAN_WHO = MAHASISWA_WHO;
const BUDE_WHO = IBU_WHO;
const tmpV = new THREE.Vector3();

const personP = (cam: CamInfo, who: Who, x: number, y: number, z: number,
  fo: FrontOpts, scale = 1, roll = 0): Place => {
  const d = cam.pos.distanceTo(tmpV.set(x, y + 1.2, z)) / scale;
  const [w, h, k] = tier(d);
  const light = light2D(cam, false);
  const f2: FrontOpts = { ...fo, light, seed: who.seed };
  const key = `F|${who.okey}|${fkey(f2)}`;
  return { key, x, y, z, scale, roll, draw: (p) => bodyFront(p, who.o, f2), size: [w, h, k] };
};
const blobP = (out: Stage, x: number, y: number, z: number, sc = 1) => {
  out.fx.push({ key: "blob|contact|#20242e", cw: 128, ch: 128, draw: (p) => fxContact(p, "#20242e"), x, y: y + 0.02, z, w: 0.55 * sc, h: 0.42 * sc, flat: true, rot: 0.4 });
};
type Spot = { x: number; y: number; z: number; scale?: number };
const stand = (out: Stage, cam: CamInfo, who: Who, s: Spot, fo: FrontOpts, roll = 0) => {
  out.places.push(personP(cam, who, s.x, s.y, s.z, { mode: "stand", ...fo }, s.scale ?? 1, roll));
  blobP(out, s.x, s.y, s.z, s.scale ?? 1);
};
const sit = (out: Stage, cam: CamInfo, who: Who, s: Spot, fo: FrontOpts) => {
  out.places.push(personP(cam, who, s.x, s.y, s.z, { mode: "sit", ...fo }, s.scale ?? 1));
};

// ---------------- the thought bubble ----------------
const rrect = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  g.beginPath();
  g.moveTo(x + r, y);
  g.lineTo(x + w - r, y); g.arcTo(x + w, y, x + w, y + r, r);
  g.lineTo(x + w, y + h - r); g.arcTo(x + w, y + h, x + w - r, y + h, r);
  g.lineTo(x + r, y + h); g.arcTo(x, y + h, x, y + h - r, r);
  g.lineTo(x, y + r); g.arcTo(x, y, x + r, y, r);
  g.closePath();
};
const INK = "#23262e";
const drawBubble = (text: string) => (p: Pen) => {
  const g = p.g;
  // tail: three shrinking circles descending toward the thinker's head
  for (const [cx, cy, r] of [[322, 330, 27], [288, 366, 18], [266, 394, 11]] as const) {
    g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2);
    g.fillStyle = "#ffffff"; g.fill(); g.lineWidth = 9; g.strokeStyle = INK; g.stroke();
  }
  rrect(g, 24, 14, 872, 282, 56);
  g.fillStyle = "#ffffff"; g.fill(); g.lineWidth = 10; g.strokeStyle = INK; g.stroke();
  g.fillStyle = INK; g.textAlign = "center"; g.textBaseline = "middle";
  if (text === "…") {
    for (const cx of [380, 460, 540]) { g.beginPath(); g.arc(cx, 155, 30, 0, Math.PI * 2); g.fill(); }
    return;
  }
  if (text === "…?") {
    for (const cx of [330, 405, 480]) { g.beginPath(); g.arc(cx, 155, 22, 0, Math.PI * 2); g.fill(); }
    g.font = "700 170px 'Baloo2', 'DejaVu Sans', sans-serif";
    g.fillText("?", 620, 168);
    return;
  }
  // word-wrap to <= 2 lines, shrinking the font until both lines fit
  let size = 84, lines: string[] = [];
  for (; size >= 38; size -= 6) {
    g.font = `700 ${size}px 'Baloo2', 'DejaVu Sans', sans-serif`;
    lines = [];
    let cur = "";
    for (const word of text.split(" ")) {
      const next = cur ? cur + " " + word : word;
      if (g.measureText(next).width > 800 && cur) { lines.push(cur); cur = word; } else cur = next;
    }
    if (cur) lines.push(cur);
    if (lines.length <= 2) break;
  }
  const ys = lines.length === 1 ? [158] : [112, 208];
  lines.forEach((ln, i) => g.fillText(ln, 460, ys[i]));
};
/** pop scale at frame f: easeOutBack in over 7 f, shrink out over the last 8 f */
const bubbleScale = (f: number, b: BubbleSpot, flicker?: number) => {
  if (f < b.f0 || f > b.f1) return 0;
  let s = easeOutBack((f - b.f0) / 7);
  const out = (b.f1 - f) / 8;
  if (out < 1) s *= Math.max(0, out);
  if (flicker !== undefined) {
    const ph = (f + flicker) % 46;
    s *= smooth(ph / 4) * (1 - smooth((ph - 30) / 5));
  }
  return s;
};
const putBubble = (out: Stage, b: BubbleSpot, f: number, s: number) => {
  if (s < 0.03) return;
  const w = b.w * s, h = w * BUBBLE_H_RATIO;
  out.fx.push({ key: `bubble|${b.text}`, cw: 920, ch: 420, draw: drawBubble(b.text), x: b.x, y: b.y, z: b.z, w, h });
};
const bubbles = (out: Stage, id: number, f: number) => {
  for (const b of QUOTE_BUBBLES) if (b.shot === id) putBubble(out, b, f, bubbleScale(f, b));
  for (const b of DOTS_BUBBLES) {
    if (b.shot !== id) continue;
    let s = bubbleScale(f, b, b.flicker);
    if (id === 12) s *= 1 - smooth((f - 3150) / 55); // the power fades away
    putBubble(out, b, f, s);
  }
};

// ---------------- small props (fx cards) ----------------
/** the kurir's parcel */
const fxPackage = (p: Pen) => {
  p.poly([[50, 70], [310, 70], [310, 290], [50, 290]], "#b5854d");
  p.poly([[50, 160], [310, 160], [310, 196], [50, 196]], "#8a6a42", 0);
  p.poly([[162, 70], [198, 70], [198, 290], [162, 290]], "#8a6a42", 0);
  p.poly([[215, 105], [290, 105], [290, 150], [215, 150]], "#f4f1ea", 4);
  p.line([[228, 120], [276, 120]], "#8a8f98", 6, false);
  p.line([[228, 136], [262, 136]], "#8a8f98", 6, false);
};
const packageFx = (out: Stage, cam: CamInfo, x: number, y: number, z: number) => {
  out.fx.push({ key: "package", cw: 360, ch: 320, draw: fxPackage, x: x + cam.right.x * 0.05, y, z: z + 0.30, w: 0.54, h: 0.48 });
};
/** a coffee cup on the warung counter */
const fxCup = (p: Pen) => {
  p.poly([[52, 84], [148, 84], [140, 160], [60, 160]], "#f7f7f2");
  p.ell(100, 84, 48, 10, "#6e4a2e", 0);
  p.arc(152, 118, 20, 20, -80, 80, 9, INK);
  p.ell(100, 168, 62, 9, "#d9d2c2", 0);
  p.arc(82, 58, 10, 16, -30, 160, 5, "#b9c2cc");
  p.arc(112, 54, 10, 18, -30, 160, 5, "#b9c2cc");
};
/** the barista's kettle, tilted for the re-pour */
const fxPot = (p: Pen) => {
  p.poly([[110, 120], [230, 120], [246, 250], [94, 250]], "#9aa2ae");
  p.poly([[110, 120], [230, 120], [230, 146], [110, 146]], "#7e8894", 0);
  p.line([[100, 150], [44, 196]], "#7e8894", 20);
  p.arc(196, 96, 44, 30, 180, 360, 12, INK);
  p.line([[52, 210], [52, 292]], "#a9cdea", 7, false);
};
/** the form sheet on the loket writing desk */
const fxPaper = (p: Pen) => {
  p.poly([[26, 20], [274, 20], [274, 380], [26, 380]], "#fdfdf8");
  for (let i = 0; i < 6; i++) p.line([[52, 78 + i * 44], [52 + 150 + (i % 3) * 26, 78 + i * 44]], "#b9c2cc", 7, false);
  p.line([[52, 52], [196, 52]], "#7e8894", 9, false);
};
/** sweat drops for the family inquisition (S8), phase-animated */
const fxSweat = (ph: number) => (p: Pen) => {
  const drop = (cx: number, cy: number, r: number) => {
    p.ell(cx, cy + r * 0.4, r * 0.72, r, "#7fb8e8", 4);
    p.poly([[cx - r * 0.5, cy - r * 0.2], [cx + r * 0.5, cy - r * 0.2], [cx, cy - r * 1.15]], "#7fb8e8", 4);
  };
  drop(66, 50 + ph * 130, 17 * (1 - ph * 0.4));
  drop(158, 20 + ph * 165, 14 * (1 - ph * 0.4));
};
/** the S7 disguise: cap + sunglasses + mask drawn over the mascot's face.
 *  Canvas maps to rel-y 1.165..1.675 above the feet at scale 1 (the card is
 *  scaled with the actor in stageMindread): crown ~y0, eyes ~y187, mouth ~y318. */
const fxDisguise = (p: Pen) => {
  const g = p.g;
  // masker (light blue, over the mouth) + ear loops
  p.arc(112, 322, 40, 50, 90, 250, 7, "#8aa4bd");
  p.arc(408, 322, 40, 50, -70, 90, 7, "#8aa4bd");
  rrect(g, 150, 272, 220, 100, 30);
  g.fillStyle = "#bcd8f2"; g.fill(); g.lineWidth = 8; g.strokeStyle = INK; g.stroke();
  p.line([[166, 308], [354, 308]], "#e8f2fa", 6, false);
  p.line([[166, 340], [354, 340]], "#e8f2fa", 6, false);
  // sunglasses: two black lenses + bridge, centred on the eyes (y ~187)
  rrect(g, 128, 168, 118, 64, 20);
  g.fillStyle = "#14161c"; g.fill(); g.lineWidth = 8; g.strokeStyle = INK; g.stroke();
  rrect(g, 274, 168, 118, 64, 20);
  g.fillStyle = "#14161c"; g.fill(); g.lineWidth = 8; g.strokeStyle = INK; g.stroke();
  p.line([[246, 184], [274, 184]], INK, 10);
  p.line([[128, 178], [86, 162]], INK, 9);
  p.line([[392, 178], [434, 162]], INK, 9);
  // topi: dome + brim, sitting on the crown
  p.ell(260, 96, 138, 88, "#7a3a2a", 10, 180, 360);
  p.ell(260, 100, 172, 24, "#8f4633", 10);
};

export const stageMindread = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const f = Math.round(t * FPS);
  const P = POS[id];
  switch (id) {
    case 1: {
      if (f < S1_CUT) { // the bedroom: he wakes, and a bubble pops over his OWN head
        sit(out, cam, MASCOT_WHO, P.mascotBed, { expr: f < 46 ? "dazed" : "shock", blink: lidAt(t, 3), look: 0 });
      } else { // the street: everyone has a bubble over their head
        stand(out, cam, MASCOT_WHO, P.mascot, { expr: "nervous", blink: lidAt(t, 3), look: f < 210 ? -1 : 1 });
        stand(out, cam, FOLK[1], P.w1, { expr: "smile", blink: lidAt(t, 5), look: 0 });
        stand(out, cam, FOLK[3], P.w2, { expr: "neutral", blink: lidAt(t, 6), look: 0 });
        stand(out, cam, FOLK[4], P.w3, { expr: "smile_closed", blink: lidAt(t, 8), look: 0 });
      }
      break;
    }
    case 2: { // warung kopi: Q1 pops, the barista winces and re-pours
      stand(out, cam, MASCOT_WHO, P.mascot, { expr: f < 449 ? "smile" : f < 525 ? "nervous" : "relief", blink: lidAt(t, 3), look: 1 });
      stand(out, cam, BARISTA_WHO, P.barista, { expr: f < 449 ? "smile" : f < 505 ? "pained" : "smile_closed", blink: lidAt(t, 41), look: -1 });
      out.fx.push({ key: "cup", cw: 200, ch: 180, draw: fxCup, x: -0.05, y: 1.08, z: -7.12, w: 0.17, h: 0.15 });
      if (f >= 505 && f <= 605) out.fx.push({ key: "pot", cw: 320, ch: 300, draw: fxPot, x: 0.28, y: 1.38, z: -7.35, w: 0.42, h: 0.39, rot: -0.5 });
      break;
    }
    case 3: { // the office: Q2 answers before his mouth opens; the bos reels
      stand(out, cam, MASCOT_WHO, P.mascot, { expr: f < 854 ? "smile_closed" : f < 940 ? "shock" : "nervous", blink: lidAt(t, 3), look: 1 });
      stand(out, cam, BOS_WHO, P.bos, { expr: f < 854 ? "neutral" : f < 905 ? "shock" : "stern", blink: lidAt(t, 43), look: -1 });
      break;
    }
    case 4: { // kerja dari rumah fails too: the kurir reads him through the door
      stand(out, cam, MASCOT_WHO, P.mascot, { expr: f < 1107 ? "nervous" : f < 1165 ? "shock" : "nervous", blink: lidAt(t, 3), look: 1 });
      const kz = P.kurir.z + (f > 1107 ? 0.7 * smooth((f - 1107) / 70) : 0);
      stand(out, cam, KURIR_WHO, { ...P.kurir, z: kz }, {
        expr: f < 1107 ? "smile" : "nervous", blink: lidAt(t, 47), look: -1,
        headTilt: f >= 1107 && f < 1170 ? 0.2 : 0,
      });
      packageFx(out, cam, P.kurir.x, 1.02, kz);
      break;
    }
    case 5: { // only writing now — but the queue behind him reads everything
      sit(out, cam, MASCOT_WHO, P.mascot, { expr: "nervous", blink: lidAt(t, 3), look: 0, headTilt: 0.14 });
      out.fx.push({ key: "paper", cw: 300, ch: 400, draw: fxPaper, x: P.mascot.x + 0.1, y: 0.77, z: -5.82, w: 0.36, h: 0.48, flat: true, rot: 0.15 });
      stand(out, cam, FOLK[0], P.q1, { expr: "grin", blink: lidAt(t, 4), look: -1 }, 0.07);
      stand(out, cam, FOLK[2], P.q2, { expr: "smile", blink: lidAt(t, 5), look: 1 }, 0.05);
      stand(out, cam, FOLK[5], P.q3, { expr: "grin", blink: lidAt(t, 9), look: -1 }, 0.08);
      break;
    }
    case 6: { // thinking in English doesn't help: they read the MEANING
      stand(out, cam, MASCOT_WHO, P.mascot, { expr: "nervous", blink: lidAt(t, 3), look: 1, headTilt: -0.06 });
      const nod = (i: number) => 0.045 * Math.sin(t * 2.3 + i * 1.7);
      stand(out, cam, FOLK[1], P.a, { expr: "smile_closed", blink: lidAt(t, 5), look: 0 }, nod(1));
      stand(out, cam, FOLK[3], P.b, { expr: "smile_closed", blink: lidAt(t, 6), look: 0 }, nod(2));
      stand(out, cam, FOLK[4], P.c, { expr: "smile", blink: lidAt(t, 8), look: 0 }, nod(3));
      stand(out, cam, FOLK[0], P.d, { expr: "smile_closed", blink: lidAt(t, 4), look: 0 }, nod(4));
      break;
    }
    case 7: { // topi + kacamata + masker: the crowd reads suspicion instead (Q4)
      stand(out, cam, MASCOT_WHO, P.mascot, { expr: "nervous", blink: lidAt(t, 3), look: -1 });
      const dsc = P.mascot.scale ?? 1;
      out.fx.push({ key: "disguise", cw: 520, ch: 440, draw: fxDisguise, x: P.mascot.x, y: P.mascot.y + 1.42 * dsc, z: P.mascot.z + 0.10, w: 0.60 * dsc, h: 0.51 * dsc });
      stand(out, cam, FOLK[2], P.a, { expr: f < 1961 ? "neutral" : "stern", blink: lidAt(t, 6), look: 1 });
      stand(out, cam, FOLK[3], P.b, { expr: "smile_closed", blink: lidAt(t, 7), look: 0 });
      stand(out, cam, FOLK[5], P.c, { expr: "neutral", blink: lidAt(t, 9), look: 0 });
      stand(out, cam, FOLK[0], P.d, { expr: "smile", blink: lidAt(t, 4), look: 0 });
      break;
    }
    case 8: { // kumpul keluarga: Bude asks, his thoughts answer honestly
      sit(out, cam, BUDE_WHO, P.bude, { expr: f < 2140 ? "smile" : "smile_closed", blink: lidAt(t, 12), look: 1 });
      sit(out, cam, MASCOT_WHO, P.mascot, { expr: "nervous", blink: lidAt(t, 3), look: -1 });
      if (f >= 2060) {
        const ph = q((t * 1.2) % 1, 8);
        out.fx.push({ key: `sweat|${ph}`, cw: 220, ch: 300, draw: fxSweat(ph), x: P.mascot.x + cam.right.x * 0.44, y: P.mascot.y + 0.95, z: P.mascot.z + 0.12, w: 0.34, h: 0.46 });
      }
      // one relative leans in over the sofa back, centred in the gap between
      // the two sitters so her grin actually reads (a pair at the sides was
      // fully hidden behind the sitters' heads in the first proof round)
      stand(out, cam, IBU_KEBAYA_WHO, P.r1, { expr: "grin", blink: lidAt(t, 11), look: 0 }, -0.05);
      break;
    }
    case 9: { // day 6: no more pretending — he speaks openly, they answer in kind
      stand(out, cam, MASCOT_WHO, P.mascot, { expr: "smile", blink: lidAt(t, 3), look: 0, wave: q(Math.sin(t * 6), 30) });
      stand(out, cam, TEMAN_WHO, P.teman, { expr: "smile", blink: lidAt(t, 21), look: 1 });
      stand(out, cam, BARISTA_WHO, P.barista, { expr: "smile", blink: lidAt(t, 41), look: -1 });
      break;
    }
    case 10: { // the terrace group: everyone laughing together now
      stand(out, cam, MASCOT_WHO, P.mascot, { expr: "laugh", blink: lidAt(t, 3), look: 0 });
      sit(out, cam, TEMAN_WHO, P.teman, { expr: "laugh", blink: lidAt(t, 21), look: 1 });
      stand(out, cam, BARISTA_WHO, P.barista, { expr: "grin", blink: lidAt(t, 41), look: -1 });
      sit(out, cam, BUDE_WHO, P.bude, { expr: "laugh", blink: lidAt(t, 12), look: -1 });
      break;
    }
    case 11: { // day 7, the last hour: calm by the window
      stand(out, cam, MASCOT_WHO, P.mascot, { expr: f < 2920 ? "relief" : "smile_closed", blink: lidAt(t, 3), look: 1 });
      break;
    }
    case 12: { // the power is gone — and strangely, he misses it
      stand(out, cam, MASCOT_WHO, P.mascot, { expr: "smile_closed", blink: lidAt(t, 3), look: 0 });
      stand(out, cam, FOLK[1], P.w1, { expr: "smile", blink: lidAt(t, 5), look: 0 });
      stand(out, cam, FOLK[3], P.w2, { expr: "smile", blink: lidAt(t, 6), look: 0 });
      stand(out, cam, FOLK[4], P.w3, { expr: "smile_closed", blink: lidAt(t, 8), look: 0 });
      stand(out, cam, FOLK[0], P.w4, { expr: "smile", blink: lidAt(t, 4), look: 0 });
      break;
    }
  }
  bubbles(out, id, f);
  return out;
};
export { FPS };
