// Whole WORLDS assembled purely from library assets: a gridded small city
// with named districts, and a kampung desa along one dirt street. Both
// builders return { group, anchors, update? } — add group to your world,
// stage actors at the anchors, call update(f) per frame if present (traffic
// lights cycle, the desa flag waves). Layout math for the city lives in the
// pure cityLayout() so the exported CITY_ANCHORS always matches what
// buildCity() generates for the default grid.
import * as THREE from "three";
import { lam, Kit } from "../videos/bridge/build";
import { makeHouse } from "./houses";
import { warung, sekolah, masjid, rumahPanggung, gapura, pagar, posRonda } from "./buildings";
import { makeCar } from "./vehicles";
import { angkot, motor, gerobak } from "./vehicles2";
import { pineTree, leafyTree } from "./nature";
import { palmTree, bananaTree, bambooClump, flowerBed, grassTufts, rocks } from "./nature2";
import { streetLamp, powerPole, bench, table, flagPole } from "./props";
import { trafficLight, halte, shopSign, jemuran, tenda, payungBesar, kotakPos, potBunga } from "./props2";
import { makeGround, underlay } from "./ground";
import { hashRnd } from "./util";

type V3 = [number, number, number];

const treeAt = (root: THREE.Group, kit: Kit | undefined, x: number, z: number, h: number, seed: number) => {
  const t = kit ? leafyTree(kit, h, seed) : pineTree(h);
  if (!t) return;
  t.position.set(x, 0, z);
  root.add(t);
};

// =====================================================================
// CITY
// =====================================================================
export type District = "PASAR" | "SEKOLAH" | "MASJID" | "TAMAN" | "PERUMAHAN";

export type CityAnchors = {
  SIMPANG: V3;     // the central intersection (on the asphalt)
  PASAR: V3;       // street-side front of the market block
  SEKOLAH: V3;     // the school yard, by the flag pole
  MASJID: V3;      // in front of the masjid
  TAMAN: V3;       // the park's central plaza
  HALTE: V3;       // at the bus stop on the main road
  PERUMAHAN: V3;   // the middle of the first residential block
};

export type CityLayout = {
  blocksX: number; blocksZ: number; pitch: number; roadW: number;
  w: number; d: number;                       // total footprint (m)
  roadsX: number[]; roadsZ: number[];         // road centre lines
  districts: District[][];                    // [j][i]
  centres: [number, number][][];              // [j][i] block centres (x, z)
  simpang: V3;
  anchors: CityAnchors;
};

const CITY_PITCH = 26;   // road centre line to road centre line
const CITY_ROAD_W = 8;   // asphalt width between block slabs

/** pure layout for buildCity: grid, district claims, anchors. No scene objects. */
export const cityLayout = (blocksX = 4, blocksZ = 3, seed = 0): CityLayout => {
  const bx = Math.max(1, Math.floor(blocksX)), bz = Math.max(1, Math.floor(blocksZ));
  const pitch = CITY_PITCH, roadW = CITY_ROAD_W;
  const w = bx * pitch, d = bz * pitch;
  const x0 = -w / 2, z0 = -d / 2;
  const roadsX = Array.from({ length: bx + 1 }, (_, i) => x0 + i * pitch);
  const roadsZ = Array.from({ length: bz + 1 }, (_, j) => z0 + j * pitch);
  const centres: [number, number][][] = [];
  const districts: District[][] = [];
  for (let j = 0; j < bz; j++) {
    centres.push([]); districts.push([]);
    for (let i = 0; i < bx; i++) {
      centres[j].push([x0 + (i + 0.5) * pitch, z0 + (j + 0.5) * pitch]);
      districts[j].push("PERUMAHAN");
    }
  }
  // district claims: preference lists, claimed in spec order so all four
  // named districts always exist; everything else stays PERUMAHAN.
  const taken = new Set<string>();
  const claim = (prefs: [number, number][], dname: District) => {
    const tryCell = (i: number, j: number): boolean => {
      if (i < 0 || j < 0 || i >= bx || j >= bz || taken.has(`${i},${j}`)) return false;
      districts[j][i] = dname; taken.add(`${i},${j}`); return true;
    };
    for (const [i, j] of prefs) if (tryCell(i, j)) return;
    for (let j = 0; j < bz; j++) for (let i = 0; i < bx; i++) if (tryCell(i, j)) return;
  };
  const ci = Math.floor((bx - 1) / 2), cj = Math.floor((bz - 1) / 2);
  claim([[ci, cj], [ci + 1, cj], [ci, cj + 1], [ci - 1, cj]], "PASAR");
  claim([[0, 0], [0, bz - 1], [1, 0]], "SEKOLAH");
  claim([[bx - 1, bz - 1], [bx - 1, 0], [0, bz - 1]], "MASJID");
  claim([[1, 0], [0, 1], [bx - 1, 0], [1, 1]], "TAMAN");
  const cellOf = (dname: District): [number, number] => {
    for (let j = 0; j < bz; j++) for (let i = 0; i < bx; i++)
      if (districts[j][i] === dname) return centres[j][i];
    return [0, 0];
  };
  // the central intersection: road lines nearest the origin (ties go +)
  const near0 = (lines: number[]) => lines.reduce((best, v) => (Math.abs(v) <= Math.abs(best) ? v : best), lines[0]);
  const simpang: V3 = [near0(roadsX), 0, near0(roadsZ)];
  const [px, pz] = cellOf("PASAR");
  const [sx, sz] = cellOf("SEKOLAH");
  const [mx, mz] = cellOf("MASJID");
  const [tx, tz] = cellOf("TAMAN");
  const [rx, rz] = cellOf("PERUMAHAN");
  const anchors: CityAnchors = {
    SIMPANG: simpang,
    PASAR: [px, 0, pz + 7.6],
    SEKOLAH: [sx, 0, sz + 3.2],
    MASJID: [mx, 0, mz + 5],
    TAMAN: [tx, 0, tz],
    HALTE: [8, 0, simpang[2] + 5.0],
    PERUMAHAN: [rx, 0, rz],
  };
  void seed; // layout is positional; the seed drives in-block variation only
  return { blocksX: bx, blocksZ: bz, pitch, roadW, w, d, roadsX, roadsZ, districts, centres, simpang, anchors };
};

/** anchors of the default city (4×3 blocks, the layout buildCity() makes with no opts) */
export const CITY_ANCHORS: CityAnchors = cityLayout().anchors;

export type CityOpts = {
  blocksX?: number;   // default 4
  blocksZ?: number;   // default 3
  seed?: number;
  night?: boolean;    // lamps on, windows mixed-lit, dark underlay
  kit?: Kit;          // leafy kit trees when given, pines otherwise
};

export type WorldBuild<A> = { group: THREE.Group; anchors: A; update?: (f: number) => void };

/** a small city: road grid + district blocks (pasar / sekolah / masjid /
 *  taman / perumahan) + street dressing + parked vehicles */
export const buildCity = (opts: CityOpts = {}): WorldBuild<CityAnchors> => {
  const seed = opts.seed ?? 0;
  const night = !!opts.night;
  const L = cityLayout(opts.blocksX ?? 4, opts.blocksZ ?? 3, seed);
  const group = new THREE.Group();
  const halfSlab = (L.pitch - L.roadW) / 2;   // 9 m: block slab half-size
  group.add(underlay({ col: night ? "#191b21" : "#3d5a2e", size: Math.max(L.w, L.d) + 180 }));
  const asphalt = makeGround({ kind: "asphalt", w: L.w + L.roadW, h: L.d + L.roadW, seed, repeat: Math.max(1, Math.round((L.d + L.roadW) / 8)) });
  group.add(asphalt);
  const slabM = lam("libCitySlab", () => ({ color: "#96907f" }));
  const yardM = lam("libCityYard", () => ({ color: "#a08b6d" }));
  const grassM = lam("libCityGrass", () => ({ color: "#4e7d36" }));
  const flatPatch = (cx: number, cz: number, size: number, y: number, m: THREE.Material) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(size, size), m);
    p.rotation.x = -Math.PI / 2; p.position.set(cx, y, cz); p.receiveShadow = true; group.add(p);
  };

  // ---------- blocks ----------
  for (let j = 0; j < L.blocksZ; j++) for (let i = 0; i < L.blocksX; i++) {
    const [cx, cz] = L.centres[j][i];
    const district = L.districts[j][i];
    const bs = seed * 31 + j * L.blocksX + i;   // per-block seed base
    flatPatch(cx, cz, halfSlab * 2, 0.02, slabM);

    if (district === "PERUMAHAN") {
      const houseAt = (x: number, z: number, rotY: number, s: number) => {
        const h = makeHouse({
          w: 6.6 + hashRnd(s, 4) * 1.2, wallH: 3.2 + hashRnd(s, 5) * 0.8, depth: 5.5,
          seed: s, windows: "mixed", colonial: hashRnd(s, 51) < 0.3,
        });
        h.position.set(x, 0, z); h.rotation.y = rotY; group.add(h);
      };
      houseAt(cx - 4.4, cz + 5.4, 0, bs + 1);
      houseAt(cx + 4.4, cz + 5.4, 0, bs + 2);
      houseAt(cx - 4.4, cz - 5.4, Math.PI, bs + 3);
      houseAt(cx + 4.4, cz - 5.4, Math.PI, bs + 4);
      const fence = pagar({ len: 6 });
      fence.position.set(cx - 4.4, 0, cz + 8.55); group.add(fence);
      if (hashRnd(bs, 61) < 0.65) {
        const jm = jemuran({ seed: bs, n: 3 + Math.floor(hashRnd(bs, 62) * 2) });
        jm.position.set(cx + (hashRnd(bs, 63) - 0.5) * 5, 0, cz + (hashRnd(bs, 64) - 0.5) * 3);
        jm.rotation.y = hashRnd(bs, 65) * 0.8 - 0.4; group.add(jm);
      }
      treeAt(group, opts.kit, cx - 7.8, cz + (hashRnd(bs, 66) < 0.5 ? 7.4 : -7.4), 4.2 + hashRnd(bs, 67) * 1.4, bs + 5);
      const tufts = grassTufts({ seed: bs, n: 8, spread: 3 });
      tufts.position.set(cx + 7.4, 0, cz + 5.8); group.add(tufts);
    }

    if (district === "PASAR") {
      const warungAt = (x: number, z: number, rotY: number, s: number) => {
        const wst = warung({ seed: s, awningCol: ["#c2452e", "#3f6fb5", "#57a639", "#e8a33c"][Math.abs(s) % 4] });
        wst.position.set(x, 0, z); wst.rotation.y = rotY; group.add(wst);
      };
      warungAt(cx - 5.5, cz + 4.2, 0, bs + 1);
      warungAt(cx, cz + 4.8, 0, bs + 2);
      warungAt(cx + 5.5, cz + 4.2, 0, bs + 3);
      warungAt(cx - 3.2, cz - 4.2, Math.PI, bs + 4);
      warungAt(cx + 3.2, cz - 4.2, Math.PI, bs + 5);
      const sign = shopSign({ text: "PASAR", col: "#ffd93b", w: 3.4 });
      sign.position.set(cx - 6.8, 0, cz + 7.4); group.add(sign);
      const cart1 = gerobak({ col: "#a9805a" }); cart1.group.position.set(cx - 2.6, 0, cz - 0.6); cart1.group.rotation.y = 0.4; group.add(cart1.group);
      const cart2 = gerobak({ col: "#7a9a6d", umbrellaCol: "#3f6fb5" }); cart2.group.position.set(cx + 3.8, 0, cz + 0.8); cart2.group.rotation.y = -0.7; group.add(cart2.group);
      const umb = payungBesar({ col: "#e8a33c" }); umb.position.set(cx + 0.6, 0, cz - 1.8); group.add(umb);
      const tbl = table({ w: 1.5, d: 0.9 }); tbl.position.set(cx + 0.6, 0, cz - 1.6); group.add(tbl);
      const bnc = bench({ w: 1.7 }); bnc.position.set(cx + 0.6, 0, cz - 0.6); group.add(bnc);
      const tent = tenda({ col: "#3f6fb5" }); tent.group.position.set(cx + 7.2, 0, cz - 6.4); tent.group.rotation.y = 0.7; group.add(tent.group);
      const bike = motor({ col: "#23242c" }); bike.group.position.set(cx + 6.5, 0, cz + 7.8); bike.group.rotation.y = 0.9; group.add(bike.group);
    }

    if (district === "SEKOLAH") {
      flatPatch(cx, cz, halfSlab * 2 - 0.6, 0.03, yardM);
      const sch = sekolah({}); sch.position.set(cx, 0, cz - 4.2); group.add(sch);
      for (const fx of [cx - 5.4, cx + 5.4]) {
        const f = pagar({ len: 7 }); f.position.set(fx, 0, cz + 8.9); group.add(f);
      }
      treeAt(group, opts.kit, cx - 7.8, cz - 7.6, 5.4, bs + 1);
      treeAt(group, opts.kit, cx + 7.8, cz - 7.6, 4.8, bs + 2);
      const tufts = grassTufts({ seed: bs, n: 10, spread: 3.4 });
      tufts.position.set(cx + 6.8, 0, cz + 4.5); group.add(tufts);
    }

    if (district === "MASJID") {
      flatPatch(cx, cz, halfSlab * 2 - 0.6, 0.03, yardM);
      const msj = masjid({}); msj.group.position.set(cx - 1.5, 0, cz - 2.5); group.add(msj.group);
      for (const fx of [cx - 5.4, cx + 5.4]) {
        const f = pagar({ len: 7 }); f.position.set(fx, 0, cz + 8.9); group.add(f);
      }
      for (const px of [cx - 4.5, cx + 1.5]) {
        const pot = potBunga({ seed: bs, col: "#e2453c" }); pot.position.set(px, 0, cz + 5.5); group.add(pot);
      }
      treeAt(group, opts.kit, cx + 6.8, cz - 6.2, 5.2, bs + 1);
      const palm = palmTree(6.2, { lean: 0.4 }); palm.position.set(cx - 7.6, 0, cz + 6.4); group.add(palm);
    }

    if (district === "TAMAN") {
      flatPatch(cx, cz, halfSlab * 2 - 0.6, 0.03, grassM);
      const disc = makeGround({ kind: "plaza", w: 9, seed: bs, y: 0.04 });
      disc.position.x = cx; disc.position.z = cz; group.add(disc);
      const b1 = bench({ w: 1.8 }); b1.position.set(cx, 0, cz + 5.4); group.add(b1);
      const b2 = bench({ w: 1.8 }); b2.position.set(cx - 5.4, 0, cz); b2.rotation.y = Math.PI / 2; group.add(b2);
      const b3 = bench({ w: 1.8 }); b3.position.set(cx + 5.4, 0, cz); b3.rotation.y = -Math.PI / 2; group.add(b3);
      treeAt(group, opts.kit, cx - 7.6, cz - 7.6, 6.2, bs + 1);
      treeAt(group, opts.kit, cx + 7.6, cz - 7.6, 5.6, bs + 2);
      const palm = palmTree(6.8, { lean: 0.6 }); palm.position.set(cx + 7.4, 0, cz + 7.4); group.add(palm);
      const palm2 = palmTree(5.8, { lean: 0.3 }); palm2.position.set(cx - 7.4, 0, cz + 7.4); palm2.rotation.y = 2.2; group.add(palm2);
      const fb1 = flowerBed({ seed: bs, w: 3.2 }); fb1.position.set(cx - 5.6, 0, cz + 8.2); group.add(fb1);
      const fb2 = flowerBed({ seed: bs + 7, w: 3.2 }); fb2.position.set(cx + 5.6, 0, cz + 8.2); group.add(fb2);
      const fb3 = flowerBed({ seed: bs + 13, w: 3.2 }); fb3.position.set(cx, 0, cz - 8.2); group.add(fb3);
      for (const [px, pz] of [[-3.4, 3.4], [3.4, 3.4], [-3.4, -3.4], [3.4, -3.4]] as const) {
        const pot = potBunga({ seed: bs + Math.floor(px), col: "#c95d9b" });
        pot.position.set(cx + px, 0, cz + pz); group.add(pot);
      }
    }
  }

  // ---------- street dressing ----------
  const simpang = L.simpang;
  // lamps at the crossings of the two main roads (through SIMPANG), offset
  // toward the city centre so they always land on a corner inside the grid
  const lampAt = (x: number, z: number) => {
    const l = streetLamp({ on: night });
    l.group.position.set(x, 0, z); group.add(l.group);
  };
  for (const rz of L.roadsZ) lampAt(simpang[0] + (simpang[0] > 0 ? -4.4 : 4.4), rz + (rz > 0 ? -4.4 : 4.4));
  for (const rx of L.roadsX) if (Math.abs(rx - simpang[0]) > 1) lampAt(rx + (rx > 0 ? -4.4 : 4.4), simpang[2] + (simpang[2] > 0 ? -4.4 : 4.4));
  // traffic lights at the central intersection
  const tlA = trafficLight({ state: "green" });
  tlA.group.position.set(simpang[0] + 4.4, 0, simpang[2] + 4.4); tlA.group.rotation.y = Math.PI; group.add(tlA.group);
  const tlB = trafficLight({ state: "red" });
  tlB.group.position.set(simpang[0] - 4.4, 0, simpang[2] - 4.4); tlB.group.rotation.y = Math.PI / 2; group.add(tlB.group);
  // halte + post box on the main (simpang) road
  const bus = halte({}); bus.position.set(L.anchors.HALTE[0], 0, L.anchors.HALTE[2]); bus.rotation.y = Math.PI; group.add(bus);
  const post = kotakPos({}); post.position.set(simpang[0] - 4.7, 0, simpang[2] + 4.7); post.rotation.y = 0.3; group.add(post);
  // power poles along the central north-south road, cables running north
  const poleZs: number[] = [];
  for (let z = L.roadsZ[0] + 7; z < L.roadsZ[L.roadsZ.length - 1] - 3; z += 13) poleZs.push(z);
  poleZs.forEach((z, k) => {
    const last = k === 0;   // the southernmost pole has nothing to span to
    const p = powerPole(last ? { cable: "none" } : { cable: "intact", spanTo: [-13, 5.3, 0] });
    p.position.set(simpang[0] + 4.7, 0, z); p.rotation.y = -Math.PI / 2; group.add(p);
  });
  // sidewalk trees along the main road + the central avenue
  [-45, -33, 20, 33, 45].forEach((x, k) => {
    if (Math.abs(x) > L.w / 2 - 4) return;
    treeAt(group, opts.kit, x, simpang[2] + (k % 2 ? 5.9 : -5.9), 4.6 + hashRnd(seed + k, 71) * 1.2, seed + k + 40);
  });
  [-33, 26].forEach((z, k) => {
    if (Math.abs(z) > L.d / 2 - 4) return;
    treeAt(group, opts.kit, simpang[0] + (k % 2 ? 5.9 : -5.9), z, 5, seed + k + 60);
  });

  // ---------- parked vehicles ----------
  const car1 = makeCar({ bodyCol: "#3f6fb5" });
  car1.group.position.set(-18, 0, simpang[2] - 3.1); group.add(car1.group);
  const car2 = makeCar({ bodyCol: "#e8a33c", headlights: false });
  car2.group.position.set(24, 0, simpang[2] + 3.1); car2.group.rotation.y = Math.PI; group.add(car2.group);
  const ang = angkot({ col: "#57a639" });
  ang.group.position.set(simpang[0] - 3.1, 0, -24); ang.group.rotation.y = Math.PI / 2; group.add(ang.group);
  const bike2 = motor({ col: "#c2452e" });
  bike2.group.position.set(L.anchors.HALTE[0] + 3.4, 0, L.anchors.HALTE[2] - 0.6); bike2.group.rotation.y = -0.5; group.add(bike2.group);

  // ---------- update: traffic light cycle (270 f ≈ 9 s) ----------
  let lastA = "", lastB = "";
  const update = (f: number) => {
    const ph = f % 270;
    const aState = ph < 110 ? "green" : ph < 135 ? "yellow" : "red";
    const bState = ph < 135 ? "red" : ph < 245 ? "green" : "yellow";
    if (aState !== lastA) { tlA.setState(aState as "red" | "yellow" | "green"); lastA = aState; }
    if (bState !== lastB) { tlB.setState(bState as "red" | "yellow" | "green"); lastB = bState; }
  };
  return { group, anchors: L.anchors, update };
};

// =====================================================================
// DESA (village)
// =====================================================================
export type DesaAnchors = {
  GAPURA: V3;      // just inside the entrance gate
  POS_RONDA: V3;   // in front of the guard post, street side
  SAWAH: V3;       // the west edge of the rice terraces, by the side lane
  BALAI: V3;       // street-side front of the balai (big house) plot
  TENGAH: V3;      // mid-village, on the main street
};

/** the desa layout is fixed (seed only jitters the plots), so the anchors
 *  are constants the builder itself uses */
export const DESA_ANCHORS: DesaAnchors = {
  GAPURA: [0, 0, 13],
  POS_RONDA: [4.2, 0, -8],
  SAWAH: [14.5, 0, -17.5],
  BALAI: [-4.8, 0, -20],
  TENGAH: [0, 0, -6],
};

export type DesaOpts = {
  seed?: number;
  night?: boolean;
  kit?: Kit;
};

/** a kampung desa: one dirt street, stilt + kampung houses, a gapura at the
 *  mouth, pos ronda mid-village, rice terraces stepping down one side */
export const buildDesa = (opts: DesaOpts = {}): WorldBuild<DesaAnchors> => {
  const seed = opts.seed ?? 0;
  const night = !!opts.night;
  const group = new THREE.Group();
  group.add(underlay({ col: night ? "#191b21" : "#4a7038", size: 260 }));
  const street = makeGround({ kind: "dirt", w: 7.5, h: 68, seed, repeat: 8 });
  street.position.z = -11; group.add(street);
  const lane = new THREE.Group(); lane.position.set(12.5, 0, -17.5); lane.rotation.y = Math.PI / 2;
  const laneMesh = makeGround({ kind: "dirt", w: 4, h: 21, seed: seed + 5, repeat: 3 });
  lane.add(laneMesh); group.add(lane);

  // houses on both sides, fronts to the street (+x side turns -x and back)
  const plots: { side: 1 | -1; z: number; panggung: boolean }[] = [
    { side: 1, z: 6, panggung: false },
    { side: -1, z: 2, panggung: true },
    { side: 1, z: -4, panggung: false },
    { side: -1, z: -10, panggung: false },
    { side: 1, z: -16, panggung: true },
    { side: -1, z: -27, panggung: false },
    { side: 1, z: -31, panggung: false },
  ];
  plots.forEach((pl, k) => {
    const s = seed + k * 3 + 1;
    const x = pl.side * (7.4 + hashRnd(s, 21) * 1.4);
    const z = pl.z + (hashRnd(s, 22) - 0.5) * 1.6;
    const rotY = pl.side > 0 ? -Math.PI / 2 : Math.PI / 2;
    if (pl.panggung) {
      const rp = rumahPanggung({ seed: s });
      rp.position.set(x, 0, z); rp.rotation.y = rotY; group.add(rp);
    } else {
      const h = makeHouse({
        w: 6.4 + hashRnd(s, 23) * 1.3, wallH: 3.1 + hashRnd(s, 24) * 0.7, depth: 5.2,
        seed: s, windows: "mixed", porch: hashRnd(s, 25) < 0.5,
      });
      h.position.set(x, 0, z); h.rotation.y = rotY; group.add(h);
    }
  });

  // the balai: the village's big house on the west side
  const balai = makeHouse({ w: 9.5, wallH: 3.9, peakH: 6, depth: 6.5, seed: seed + 40, windows: "mixed", colonial: true, porch: true });
  balai.position.set(-9.2, 0, -20); balai.rotation.y = Math.PI / 2; group.add(balai);
  const balaiFence = pagar({ len: 7 });
  balaiFence.position.set(-4.9, 0, -20); balaiFence.rotation.y = Math.PI / 2; group.add(balaiFence);
  const flag = flagPole({ h: 6 });
  flag.group.position.set(-5.6, 0, -16.2); group.add(flag.group);

  // entrance gate + guard post
  const gate = gapura({}); gate.position.set(0, 0, 15.5); group.add(gate);
  const ronda = posRonda({}); ronda.position.set(5.9, 0, -8); ronda.rotation.y = -0.35; group.add(ronda);
  const cart = gerobak({ col: "#8a6a42" }); cart.group.position.set(4.9, 0, -11.6); cart.group.rotation.y = 0.9; group.add(cart.group);

  // lamps: two at the gate, one by the ronda (lit at night)
  for (const [lx, lz] of [[-3.6, 13.2], [3.6, 13.2], [4.5, -5.2]] as const) {
    const l = streetLamp({ on: night });
    l.group.position.set(lx, 0, lz); group.add(l.group);
  }
  // power poles up the east verge, cables running north
  [10, -3, -16, -29].forEach((z, k) => {
    const p = powerPole(k === 3 ? { cable: "none" } : { cable: "intact", spanTo: [-13, 5.3, 0] });
    p.position.set(4.7, 0, z); p.rotation.y = -Math.PI / 2; group.add(p);
  });

  // sawah: three stepped terraces east of the lane + a water-sheen strip
  const sawahCols = ["#5da24a", "#67ad52", "#54963f"];
  sawahCols.forEach((col, k) => {
    const patch = new THREE.Mesh(new THREE.PlaneGeometry(17, 8.2),
      lam(`libSawah|${col}`, () => ({ color: col })));
    patch.rotation.x = -Math.PI / 2;
    patch.position.set(22.5, 0.02 + k * 0.03, -8.5 - k * 9);
    patch.receiveShadow = true; group.add(patch);
    const tufts = grassTufts({ seed: seed + k * 7, n: 16, spread: 6, col: "#69b657" });
    tufts.position.set(22.5, 0.05 + k * 0.03, -8.5 - k * 9); group.add(tufts);
  });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(17, 1.7),
    lam("libSawahWater", () => ({ color: "#9fc9b4" })));
  water.rotation.x = -Math.PI / 2; water.position.set(22.5, 0.035, -13.6); water.receiveShadow = true; group.add(water);

  // yards + greenery
  const jm1 = jemuran({ seed: seed + 3, n: 4 }); jm1.position.set(-6.6, 0, 4.5); jm1.rotation.y = 0.4; group.add(jm1);
  const jm2 = jemuran({ seed: seed + 9, n: 3 }); jm2.position.set(7.2, 0, -23); jm2.rotation.y = -0.3; group.add(jm2);
  const palm1 = palmTree(6.6, { lean: 0.7 }); palm1.position.set(-10.5, 0, -2); group.add(palm1);
  const palm2 = palmTree(7.4, { lean: 0.5 }); palm2.position.set(11.5, 0, -35); palm2.rotation.y = 1.4; group.add(palm2);
  const palm3 = palmTree(5.9, { lean: 0.9 }); palm3.position.set(-11.5, 0, -34); palm3.rotation.y = -0.8; group.add(palm3);
  [[-8.6, 9.5], [9.8, -19.5], [-7.8, -14.5]].forEach(([x, z], k) => {
    const b = bananaTree(3 + hashRnd(seed + k, 31) * 0.7);
    b.position.set(x, 0, z); b.rotation.y = hashRnd(seed + k, 32) * 2; group.add(b);
  });
  const bamb1 = bambooClump({ seed: seed + 21 }); bamb1.position.set(-13.5, 0, -25); group.add(bamb1);
  const bamb2 = bambooClump({ seed: seed + 27, n: 5 }); bamb2.position.set(12.5, 0, 3); group.add(bamb2);
  for (let k = 0; k < 5; k++) {
    const rk = rocks({ seed: seed + k * 3, n: 3 });
    rk.position.set((hashRnd(seed + k, 41) - 0.5) * 16 + (k % 2 ? 6 : -6), 0, 10 - k * 11);
    group.add(rk);
    const gt = grassTufts({ seed: seed + k * 5, n: 9, spread: 3 });
    gt.position.set((hashRnd(seed + k, 43) - 0.5) * 9, 0, 8 - k * 10.5);
    group.add(gt);
  }
  treeAt(group, opts.kit, -8.8, 12.5, 5.4, seed + 51);
  treeAt(group, opts.kit, 9.2, -37, 6, seed + 52);

  const update = (f: number) => {
    flag.flag.rotation.y = Math.sin(f * 0.09) * 0.32 + Math.sin(f * 0.023) * 0.12;
  };
  return { group, anchors: DESA_ANCHORS, update };
};
