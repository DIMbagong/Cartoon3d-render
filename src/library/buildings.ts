// Bigger built structures than houses.ts: the warung stall, a school block,
// a small masjid, a stilt house, a gapura gate, a fence run, and the ronda
// guard post (blackout's gardu, generalized). Same conventions as the rest of
// the library: lam() materials, local space with the front facing +z and the
// ground at y=0 unless noted.
import * as THREE from "three";
import { lam } from "../videos/bridge/build";
import { hashRnd, houseProfileGeo, roofProfileGeo } from "./util";

// ---------------- warung (small food stall) ----------------
export type WarungOpts = {
  awningCol?: string;  // the slanted front awning, default "#c2452e"
  bodyCol?: string;    // stall walls, default warm wood cream
  seed?: number;       // drives the hanging-goods colours
};
const GOODS_COLS = ["#e2453c", "#f2a03c", "#57a639", "#3f6fb5", "#e8ddc4", "#c95d9b"];
/** a warung: back box, front counter, four posts and a slanted awning with
 *  little hanging goods (snack packets / fruit) along its front edge */
export const warung = (opts: WarungOpts = {}): THREE.Group => {
  const group = new THREE.Group();
  const seed = opts.seed ?? 0;
  const bodyM = lam(`libWarungBody|${opts.bodyCol ?? ""}`, () => ({ color: opts.bodyCol ?? "#d9c49a" }));
  const woodM = lam("libWarungWood", () => ({ color: "#6e5232" }));
  const back = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.3, 0.35), bodyM);
  back.position.set(0, 1.15, -1.0); group.add(back);
  for (const sx of [-1, 1]) { // side walls
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.3, 2.2), bodyM);
    side.position.set(sx * 1.54, 1.15, 0); group.add(side);
  }
  const counter = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.92, 0.55), woodM);
  counter.position.set(0, 0.46, 0.95); group.add(counter);
  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.07, 0.75), lam("libWarungTop", () => ({ color: "#8a6a42" })));
  counterTop.position.set(0, 0.95, 0.95); group.add(counterTop);
  for (let i = 0; i < 5; i++) { // goods ON the counter: little jars / boxes
    const gj = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.34 + hashRnd(seed + i, 41) * 0.2, 0.26),
      lam(`libGoods${i}`, () => ({ color: GOODS_COLS[Math.abs(seed + i) % GOODS_COLS.length] })));
    gj.position.set(-1.2 + i * 0.6, 1.16, 0.9); group.add(gj);
  }
  for (const [px, pz] of [[-1.55, 1.15], [1.55, 1.15], [-1.55, -1.05], [1.55, -1.05]] as const) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.5, 0.12), woodM);
    post.position.set(px, 1.25, pz); group.add(post);
  }
  const roof = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.09, 2.9), lam("libWarungRoof", () => ({ color: "#54382a" })));
  roof.position.set(0, 2.56, 0); group.add(roof);
  const awning = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.05, 1.5),
    lam(`libWarungAwn|${opts.awningCol ?? ""}`, () => ({ color: opts.awningCol ?? "#c2452e" })));
  awning.position.set(0, 2.18, 1.75); awning.rotation.x = 0.38; group.add(awning);
  for (let i = 0; i < 6; i++) { // hanging goods along the awning's front lip
    const hx = -1.5 + i * 0.6;
    const str = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 4), woodM);
    str.position.set(hx, 1.98, 2.32); group.add(str);
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.28, 0.06),
      lam(`libHang${i}`, () => ({ color: GOODS_COLS[Math.abs(seed * 3 + i + 2) % GOODS_COLS.length] })));
    pack.position.set(hx, 1.74, 2.32); pack.rotation.y = hashRnd(seed + i, 42) * 0.5 - 0.25; group.add(pack);
  }
  group.traverse((o) => { o.castShadow = true; o.receiveShadow = true; });
  return group;
};

// ---------------- sekolah (school block) ----------------
/** a long two-storey school block: window grid, centre door, and a flag pole
 *  on a concrete base out front. Front faces +z, ~15 m wide. */
export const sekolah = (opts: { bodyCol?: string; roofCol?: string; trimCol?: string } = {}): THREE.Group => {
  const group = new THREE.Group();
  const bodyM = lam(`libSchoolBody|${opts.bodyCol ?? ""}`, () => ({ color: opts.bodyCol ?? "#e8ddc4" }));
  const trimM = lam(`libSchoolTrim|${opts.trimCol ?? ""}`, () => ({ color: opts.trimCol ?? "#3f6fb5" }));
  const block = new THREE.Mesh(new THREE.BoxGeometry(15, 6.4, 4.5), bodyM);
  block.position.y = 3.2; group.add(block);
  const band = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.35, 4.7), trimM);
  band.position.y = 3.2; group.add(band);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(15.6, 0.35, 5.4), lam(`libSchoolRoof|${opts.roofCol ?? ""}`, () => ({ color: opts.roofCol ?? "#8f4a34" })));
  roof.position.y = 6.6; group.add(roof);
  const winM = lam("libSchoolWin", () => ({ color: "#a9cdea" }));
  for (const wy of [1.8, 4.7]) for (let i = 0; i < 6; i++) {
    if (wy < 3 && i === 2) continue; // the door takes the middle bay (i 2..3 spans it loosely)
    if (wy < 3 && i === 3) continue;
    const win = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.5), winM);
    win.position.set(-6.2 + i * 2.5, wy, 2.26); group.add(win);
    const sill = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.09, 0.06), trimM);
    sill.position.set(-6.2 + i * 2.5, wy - 0.8, 2.27); group.add(sill);
  }
  const door = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 2.5), lam("libSchoolDoor", () => ({ color: "#4a3826" })));
  door.position.set(0, 1.25, 2.26); group.add(door);
  const step = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.18, 1.0), lam("libSchoolStep", () => ({ color: "#9a958a" })));
  step.position.set(0, 0.09, 2.8); group.add(step);
  // flag pole on its base in the yard
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.5, 0.9), lam("libSchoolBase", () => ({ color: "#b9b2a2" })));
  base.position.set(0, 0.25, 6.5); group.add(base);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 7.5, 8), lam("libSchoolPole", () => ({ color: "#cfd6e4" })));
  pole.position.set(0, 4.2, 6.5); group.add(pole);
  group.traverse((o) => { o.castShadow = true; o.receiveShadow = true; });
  return group;
};

// ---------------- masjid (small prayer hall) ----------------
export type MasjidRig = { group: THREE.Group; dome: THREE.Mesh };
/** a small masjid: prayer-hall box, arched window planes, a dome on a drum
 *  (rig.dome is the dome mesh) and a slim minaret with its own cap */
export const masjid = (opts: { domeCol?: string; bodyCol?: string } = {}): MasjidRig => {
  const group = new THREE.Group();
  const bodyM = lam(`libMasjidBody|${opts.bodyCol ?? ""}`, () => ({ color: opts.bodyCol ?? "#eef0e6" }));
  const hall = new THREE.Mesh(new THREE.BoxGeometry(6.4, 3.1, 6.4), bodyM);
  hall.position.y = 1.55; group.add(hall);
  const trimM = lam("libMasjidTrim", () => ({ color: "#3e7d5a" }));
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.3, 6.8), trimM);
  cornice.position.y = 3.25; group.add(cornice);
  const winM = lam("libMasjidWin", () => ({ color: "#7fb08a" }));
  for (const wx of [-2, 0, 2]) { // arched-look windows: plane + half-disc top
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 1.6), winM);
    win.position.set(wx, 1.5, 3.21); group.add(win);
    const arch = new THREE.Mesh(new THREE.CircleGeometry(0.475, 16, 0, Math.PI), winM);
    arch.position.set(wx, 2.3, 3.21); group.add(arch);
  }
  const door = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 2.3), lam("libMasjidDoor", () => ({ color: "#4a5d43" })));
  door.position.set(0, 1.15, 3.22); group.add(door);
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 0.7, 16), bodyM);
  drum.position.y = 3.75; group.add(drum);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(2.05, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    lam(`libMasjidDome|${opts.domeCol ?? ""}`, () => ({ color: opts.domeCol ?? "#3e9d6a" })));
  dome.position.y = 4.1; dome.scale.y = 1.15; group.add(dome);
  const finialM = lam("libMasjidFin", () => ({ color: "#c9a227" }));
  const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.8, 6), finialM);
  finial.position.y = 6.7; group.add(finial);
  const crescent = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), finialM);
  crescent.position.y = 7.15; group.add(crescent);
  // minaret at the right-front corner
  const minaret = new THREE.Group(); minaret.position.set(4.3, 0, 2.6);
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.95, 7.6, 0.95), bodyM);
  shaft.position.y = 3.8; minaret.add(shaft);
  const balcony = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.22, 1.35), trimM);
  balcony.position.y = 6.1; minaret.add(balcony);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.85, 1.5, 8), lam(`libMasjidCap|${opts.domeCol ?? ""}`, () => ({ color: opts.domeCol ?? "#3e9d6a" })));
  cap.position.y = 8.3; minaret.add(cap);
  group.add(minaret);
  group.traverse((o) => { o.castShadow = true; o.receiveShadow = true; });
  return { group, dome };
};

// ---------------- rumah panggung (stilt house) ----------------
/** a wooden stilt house: gabled body on six stilts, floor platform, and a
 *  stepped stair up to the front door. Front faces +z. */
export const rumahPanggung = (opts: { bodyCol?: string; roofCol?: string; seed?: number } = {}): THREE.Group => {
  const group = new THREE.Group();
  const seed = opts.seed ?? 0;
  const stiltH = 1.6, w = 6.4, wall = 2.9, peak = wall + 1.8, dep = 5.0;
  const woodM = lam("libPanggungWood", () => ({ color: "#5d4630" }));
  for (const [sx, sz] of [[-1, -1], [0, -1], [1, -1], [-1, 1], [0, 1], [1, 1]] as const) {
    const stilt = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, stiltH, 7), woodM);
    stilt.position.set(sx * (w / 2 - 0.5), stiltH / 2, sz * (dep / 2 - 0.5)); group.add(stilt);
  }
  const floor = new THREE.Mesh(new THREE.BoxGeometry(w + 0.7, 0.18, dep + 1.6), woodM);
  floor.position.set(0, stiltH + 0.09, 0.4); group.add(floor);
  const body = new THREE.Mesh(houseProfileGeo(w, wall, peak, dep),
    lam(`libPanggungBody|${opts.bodyCol ?? ""}`, () => ({ color: opts.bodyCol ?? "#a9805a" })));
  body.position.y = stiltH + 0.18; group.add(body);
  const roof = new THREE.Mesh(roofProfileGeo(w, wall, peak, dep),
    lam(`libPanggungRoof|${opts.roofCol ?? ""}`, () => ({ color: opts.roofCol ?? "#6e4a38" })));
  roof.position.y = stiltH + 0.18; group.add(roof);
  const door = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 1.9), lam("libPanggungDoor", () => ({ color: "#3d2c1c" })));
  door.position.set(0.9, stiltH + 1.13, dep / 2 + 0.02); group.add(door);
  const winM = lam("libPanggungWin", () => ({ color: "#2c313a" }));
  for (const wx of [-1.9, -0.6]) {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.0), winM);
    win.position.set(wx, stiltH + 1.6, dep / 2 + 0.02); group.add(win);
  }
  for (let i = 0; i < 5; i++) { // the stair, descending toward +z from the porch edge
    const step = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.14, 0.34), woodM);
    step.position.set(0.9, stiltH - 0.12 - i * 0.32, dep / 2 + 1.1 + i * 0.34); group.add(step);
  }
  void seed;
  group.traverse((o) => { o.castShadow = true; o.receiveShadow = true; });
  return group;
};

// ---------------- gapura (split-gate entrance arch) ----------------
/** a gapura: two tapered stone towers with a stepped lintel across the top —
 *  the kampung / temple entrance gate. Passage is ~2.6 m wide, faces ±z. */
export const gapura = (opts: { stoneCol?: string; trimCol?: string } = {}): THREE.Group => {
  const group = new THREE.Group();
  const stoneM = lam(`libGapura|${opts.stoneCol ?? ""}`, () => ({ color: opts.stoneCol ?? "#9c4a34" }));
  const trimM = lam(`libGapuraTrim|${opts.trimCol ?? ""}`, () => ({ color: opts.trimCol ?? "#6e3423" }));
  for (const sx of [-1, 1]) {
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 1.05, 4.8, 4), stoneM);
    tower.position.set(sx * 1.85, 2.4, 0); tower.rotation.y = Math.PI / 4; group.add(tower);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.5, 1.9), trimM);
    foot.position.set(sx * 1.85, 0.25, 0); group.add(foot);
    for (const ty of [1.5, 2.9]) { // stepped bands up the tower
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.72 - (ty - 1.5) * 0.08, 0.86 - (ty - 1.5) * 0.08, 0.22, 4), trimM);
      band.position.set(sx * 1.85, ty, 0); band.rotation.y = Math.PI / 4; group.add(band);
    }
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.55, 0.7, 4), stoneM);
    cap.position.set(sx * 1.85, 5.15, 0); cap.rotation.y = Math.PI / 4; group.add(cap);
  }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.55, 1.1), stoneM);
  lintel.position.y = 4.35; group.add(lintel);
  const lintelTop = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.4, 0.9), trimM);
  lintelTop.position.y = 4.82; group.add(lintelTop);
  group.traverse((o) => { o.castShadow = true; o.receiveShadow = true; });
  return group;
};

// ---------------- pagar (fence run) ----------------
/** a wooden fence run along local x, centred: posts every ~1.2 m + two rails */
export const pagar = (opts: { len?: number; col?: string; h?: number } = {}): THREE.Group => {
  const group = new THREE.Group();
  const len = opts.len ?? 6, h = opts.h ?? 1.1;
  const woodM = lam(`libPagar|${opts.col ?? ""}`, () => ({ color: opts.col ?? "#7a5a38" }));
  const n = Math.max(2, Math.round(len / 1.2) + 1);
  for (let i = 0; i < n; i++) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.11, h + 0.12, 0.11), woodM);
    post.position.set(-len / 2 + (i * len) / (n - 1), (h + 0.12) / 2, 0); group.add(post);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.14, 4), woodM);
    tip.position.set(-len / 2 + (i * len) / (n - 1), h + 0.18, 0); tip.rotation.y = Math.PI / 4; group.add(tip);
  }
  for (const ry of [h * 0.72, h * 0.3]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.09, 0.05), woodM);
    rail.position.set(0, ry, 0.05); group.add(rail);
  }
  group.traverse((o) => { o.castShadow = true; o.receiveShadow = true; });
  return group;
};

// ---------------- pos ronda (guard post) ----------------
/** a pos ronda: raised wooden platform, four posts, pyramid roof, open sides,
 *  a bench inside and a kentongan log hanging from the roof beam */
export const posRonda = (opts: { roofCol?: string; col?: string } = {}): THREE.Group => {
  const group = new THREE.Group();
  const woodM = lam(`libRondaWood|${opts.col ?? ""}`, () => ({ color: opts.col ?? "#6e5232" }));
  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.28, 2.7), woodM);
  deck.position.y = 0.42; group.add(deck);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.3, 0.16), woodM);
    leg.position.set(sx * 1.15, 0.14, sz * 1.15); group.add(leg);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.3, 0.14), woodM);
    post.position.set(sx * 1.2, 0.56 + 1.15, sz * 1.2); group.add(post);
  }
  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.35, 1.1, 4),
    lam(`libRondaRoof|${opts.roofCol ?? ""}`, () => ({ color: opts.roofCol ?? "#8f4a34" })));
  roof.position.y = 3.35; roof.rotation.y = Math.PI / 4; group.add(roof);
  const benchIn = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.09, 0.45), woodM);
  benchIn.position.set(0, 0.85, -0.95); group.add(benchIn);
  const kentongan = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.85, 9),
    lam("libKentongan", () => ({ color: "#8a5a2c" })));
  kentongan.rotation.z = Math.PI / 2; kentongan.position.set(0.7, 2.35, 1.1); group.add(kentongan);
  group.traverse((o) => { o.castShadow = true; o.receiveShadow = true; });
  return group;
};

// ---------------- step pyramid (Mesoamerican) ----------------
export type StepPyramidOpts = {
  base?: number;       // footprint width/depth of the lowest step, default 16
  steps?: number;      // number of stacked tiers, default 5
  stepH?: number;      // height of one tier, default 1.6
  inset?: number;      // per-side inset per tier, default 1.5
  stoneCol?: string;   // base stone colour, default warm sandstone
  seed?: number;       // per-tier tint jitter
  temple?: boolean;    // small shrine box on the top platform, default true
};
/** a stepped pyramid: stacked shrinking tiers, a shrine on top, and a wide
 *  staircase slab up the +z face. Ground at y=0, centred on the origin. */
export const stepPyramid = (opts: StepPyramidOpts = {}): THREE.Group => {
  const group = new THREE.Group();
  const base = opts.base ?? 16, steps = opts.steps ?? 5, stepH = opts.stepH ?? 1.6;
  const inset = opts.inset ?? 1.5;
  const stone = opts.stoneCol ?? "#c9a877";
  for (let i = 0; i < steps; i++) {
    const w = base - i * inset * 2;
    const jitter = (hashRnd(i, (opts.seed ?? 0) * 7 + 3) - 0.5) * 0.05;
    const m = lam(`libPyr|${stone}|${i}|${opts.seed ?? 0}`, () => {
      const c = new THREE.Color(stone);
      c.offsetHSL(0, 0, jitter);
      return { color: `#${c.getHexString()}` };
    });
    const tier = new THREE.Mesh(new THREE.BoxGeometry(w, stepH, w), m);
    tier.position.y = stepH * (i + 0.5);
    group.add(tier);
  }
  const topW = base - (steps - 1) * inset * 2;
  const topY = stepH * steps;
  if (opts.temple ?? true) {
    const shrine = new THREE.Mesh(new THREE.BoxGeometry(topW * 0.42, stepH * 0.95, topW * 0.42),
      lam(`libPyrTemple|${stone}`, () => ({ color: stone })));
    shrine.position.y = topY + stepH * 0.475;
    group.add(shrine);
    const slab = new THREE.Mesh(new THREE.BoxGeometry(topW * 0.58, 0.28, topW * 0.58),
      lam("libPyrSlab", () => ({ color: "#a8874f" })));
    slab.position.y = topY + stepH * 0.95 + 0.14;
    group.add(slab);
  }
  // staircase: a stepped ramp of thin slabs up the +z face
  const stairM = lam("libPyrStair", () => ({ color: "#b28c58" }));
  const totalRise = topY;
  const run = inset * steps + 2.2;
  const n = 10;
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n;
    const s = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.22, run / n + 0.06), stairM);
    s.position.set(0, totalRise * u, base / 2 + run * (1 - u) - run / (2 * n));
    group.add(s);
  }
  group.traverse((o) => { o.castShadow = true; o.receiveShadow = true; });
  return group;
};
