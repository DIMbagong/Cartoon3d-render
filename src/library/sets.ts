// Sets — reusable ENVIRONMENT sets so explainer scenes happen in real
// places (a workshop, a library room, a street corner) instead of on a
// void stage. makeRoom() is the parameterised interior shell; the
// furnished presets build on it — or wrap the existing interiors.ts
// rooms (kelasSet / dapurSet / ruangTamuSet) where those already exist.
// Every set returns { group, anchors } with named Vector3 staging
// points for figures, machines and cameras.
//
// Space convention (same as interiors.ts): floor centred on the
// origin at y=0, back wall at z = -depth/2, room opening toward +Z.
import * as THREE from "three";
import { lam } from "../videos/bridge/build";
import { hashRnd } from "./util";
import { makeHouse } from "./houses";
import { bench, oilLamp, streetLamp } from "./props";
import { pineTree } from "./nature";
import { dapurSet, kelasSet, ruangTamuSet, DAPUR_ANCHORS, KELAS_ANCHORS, RUANGTAMU_ANCHORS } from "./interiors";
import { makeBook } from "./machines";

export type SetBuild = {
  group: THREE.Group;
  anchors: Record<string, THREE.Vector3>;
};

const v3 = (a: readonly [number, number, number]) => new THREE.Vector3(a[0], a[1], a[2]);
const shadowed = (g: THREE.Group): THREE.Group => {
  g.traverse((o) => {
    if ((o as THREE.Mesh).isMesh && !o.userData.noShadow) {
      (o as THREE.Mesh).castShadow = true;
      (o as THREE.Mesh).receiveShadow = true;
    }
  });
  return g;
};
const boxM = (w: number, h: number, d: number, mat: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  return m;
};

// ================= makeRoom — the interior shell =================

export type RoomOpts = {
  /** room width along X (default 9) */
  w?: number;
  /** room depth along Z (default 7) */
  d?: number;
  /** wall height (default 3.3) */
  h?: number;
  wallCol?: string;
  /** floor surface: "wood" planks or "tile" grid (default "wood") */
  floorKind?: "wood" | "tile";
  floorCol?: string;
  /** which walls to build (the back wall always exists) */
  walls?: "back" | "back-left" | "back-right" | "all";
  /** window opening in the back wall, with a bright light panel */
  window?: boolean;
  /** window centre along X (default 0) */
  windowX?: number;
  /** door opening in a side wall, panel ajar into the room */
  door?: boolean;
  doorWall?: "left" | "right";
};

export type RoomBuild = SetBuild & {
  anchors: {
    CENTRE: THREE.Vector3;
    WINDOW_AT: THREE.Vector3;
    DOOR_AT: THREE.Vector3;
    BACK_AT: THREE.Vector3;
    [k: string]: THREE.Vector3;
  };
};

/** A parameterised interior room: floor (wood planks or tile), back
 * wall with an optional window opening + glowing light panel, side
 * walls per `walls`, skirting boards, and an optional door opening
 * with the panel ajar. Opening toward +Z. */
export const makeRoom = (opts: RoomOpts = {}): RoomBuild => {
  const w = opts.w ?? 9, d = opts.d ?? 7, h = opts.h ?? 3.3;
  const wallCol = opts.wallCol ?? "#e8ddc4";
  const floorKind = opts.floorKind ?? "wood";
  const floorCol = opts.floorCol ?? (floorKind === "wood" ? "#8a6f4d" : "#b9b0a0");
  const walls = opts.walls ?? "back-left";
  const key = `${w}x${d}x${h}|${wallCol}|${floorCol}`;
  const g = new THREE.Group();

  // floor slab + surface seams
  const floor = boxM(w, 0.1, d, lam(`libRoomFloor|${key}`, () => ({ color: floorCol })), 0, -0.05, 0);
  g.add(floor);
  const seamM = lam("libRoomSeam", () => ({ color: "#000000", transparent: true, opacity: 0.18 }));
  if (floorKind === "wood") {
    for (let z = -d / 2 + 0.95; z < d / 2 - 0.2; z += 0.95) g.add(boxM(w, 0.006, 0.035, seamM, 0, 0.004, z));
  } else {
    for (let x = -w / 2 + 0.8; x < w / 2 - 0.2; x += 0.8) g.add(boxM(0.035, 0.006, d, seamM, x, 0.004, 0));
    for (let z = -d / 2 + 0.8; z < d / 2 - 0.2; z += 0.8) g.add(boxM(w, 0.006, 0.035, seamM, 0, 0.004, z));
  }

  const wallM = lam(`libRoomWall|${key}`, () => ({ color: wallCol }));
  const trimM = lam("libRoomTrim", () => ({ color: "#8a7a5e" }));
  const T = 0.15; // wall thickness
  const hasWindow = opts.window ?? false;
  const winW = 2.0, winH = 1.35, sillY = 0.95, winX = opts.windowX ?? 0;

  // back wall (z = -d/2), with the window opening if requested
  if (hasWindow) {
    const zc = -d / 2;
    const leftW = (winX - winW / 2) - (-w / 2);
    const rightW = w / 2 - (winX + winW / 2);
    if (leftW > 0.01) g.add(boxM(leftW, h, T, wallM, -w / 2 + leftW / 2, h / 2, zc));
    if (rightW > 0.01) g.add(boxM(rightW, h, T, wallM, w / 2 - rightW / 2, h / 2, zc));
    g.add(boxM(winW, sillY, T, wallM, winX, sillY / 2, zc)); // below the sill
    const topY = sillY + winH;
    if (h - topY > 0.01) g.add(boxM(winW, h - topY, T, wallM, winX, (h + topY) / 2, zc)); // lintel band
    // bright light panel just outside + frame + mullions + sill
    const panel = new THREE.Mesh(
      new THREE.PlaneGeometry(winW + 0.3, winH + 0.3),
      new THREE.MeshBasicMaterial({ color: 0xfff0c4, fog: false }),
    );
    panel.position.set(winX, sillY + winH / 2, zc - T / 2 - 0.03);
    panel.userData.noShadow = true;
    g.add(panel);
    const frameM = lam("libRoomWinFrame", () => ({ color: "#6e5232" }));
    g.add(boxM(winW + 0.12, 0.07, 0.06, frameM, winX, topY + 0.02, zc + T / 2));
    g.add(boxM(winW + 0.12, 0.07, 0.06, frameM, winX, sillY - 0.02, zc + T / 2));
    g.add(boxM(0.07, winH, 0.06, frameM, winX - winW / 2 - 0.02, sillY + winH / 2, zc + T / 2));
    g.add(boxM(0.07, winH, 0.06, frameM, winX + winW / 2 + 0.02, sillY + winH / 2, zc + T / 2));
    g.add(boxM(0.045, winH, 0.04, frameM, winX, sillY + winH / 2, zc + T / 2));
    g.add(boxM(winW, 0.045, 0.04, frameM, winX, sillY + winH / 2, zc + T / 2));
    g.add(boxM(winW + 0.2, 0.05, 0.24, frameM, winX, sillY - 0.06, zc + T / 2)); // sill ledge
  } else {
    g.add(boxM(w, h, T, wallM, 0, h / 2, -d / 2));
  }
  g.add(boxM(w, 0.16, 0.05, trimM, 0, 0.08, -d / 2 + T / 2 + 0.03)); // back skirting

  // side walls (optionally carrying the door opening)
  const doorWall = opts.doorWall ?? "left";
  const buildSide = (side: 1 | -1) => {
    const xc = side * (w / 2);
    const withDoor = opts.door && ((side === -1 && doorWall === "left") || (side === 1 && doorWall === "right"));
    if (!withDoor) {
      g.add(boxM(T, h, d, wallM, xc, h / 2, 0));
    } else {
      const doorW = 1.0, doorH = 2.15, doorZ = 0.9;
      const frontLen = d / 2 - (doorZ + doorW / 2);
      const backLen = (doorZ - doorW / 2) - (-d / 2);
      if (frontLen > 0.01) g.add(boxM(T, h, frontLen, wallM, xc, h / 2, d / 2 - frontLen / 2));
      if (backLen > 0.01) g.add(boxM(T, h, backLen, wallM, xc, h / 2, -d / 2 + backLen / 2));
      if (h - doorH > 0.01) g.add(boxM(T, h - doorH, doorW, wallM, xc, (h + doorH) / 2, doorZ));
      // the door panel, hinged at the back jamb, ajar into the room
      const hinge = new THREE.Group();
      hinge.position.set(xc - side * (T / 2 + 0.02), 0, doorZ - doorW / 2);
      const panelM = lam("libRoomDoor", () => ({ color: "#7a5a38" }));
      const panel = boxM(0.05, doorH - 0.06, doorW - 0.06, panelM, 0, (doorH - 0.06) / 2, (doorW - 0.06) / 2);
      hinge.add(panel);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), lam("libRoomKnob", () => ({ color: "#c9a227" })));
      knob.position.set(-side * 0.06, 1.02, doorW - 0.22);
      hinge.add(knob);
      hinge.rotation.y = side * 0.65;
      g.add(hinge);
    }
    g.add(boxM(0.05, 0.16, d, trimM, xc - side * (T / 2 + 0.03), 0.08, 0)); // side skirting
  };
  if (walls === "back-left" || walls === "all" || (opts.door && doorWall === "left")) buildSide(-1);
  if (walls === "back-right" || walls === "all" || (opts.door && doorWall === "right")) buildSide(1);

  shadowed(g);
  return {
    group: g,
    anchors: {
      CENTRE: new THREE.Vector3(0, 0, 0),
      WINDOW_AT: new THREE.Vector3(winX, sillY + winH / 2, -d / 2 + 0.5),
      DOOR_AT: new THREE.Vector3((doorWall === "left" ? -1 : 1) * (w / 2 - 0.6), 0, 0.9),
      BACK_AT: new THREE.Vector3(0, 1.4, -d / 2 + 0.6),
    },
  };
};

// ================= furnished presets =================

/** A carpenter's / inventor's workshop: room + long workbench along
 * the back wall with tools, a wall tool shelf, stool and crates. The
 * natural home of the printing press and the dynamo. */
export const setWorkshop = (): SetBuild => {
  const room = makeRoom({ w: 10, d: 7.5, h: 3.4, wallCol: "#d9c9a3", floorKind: "wood", walls: "all", window: true, windowX: -2.4, door: true, doorWall: "right" });
  const g = room.group;
  const woodM = lam("libShopBench", () => ({ color: "#8a5f33" }));
  const woodDarkM = lam("libShopBenchD", () => ({ color: "#5a3d22" }));
  const steelM = lam("libShopSteel", () => ({ color: "#3a4149" }));
  // workbench along the back wall
  const benchTopY = 0.94;
  g.add(boxM(4.8, 0.12, 1.05, woodM, 0.6, benchTopY - 0.06, -3.0));
  for (const [lx, lz] of [[-1.7, -0.4], [1.7, -0.4], [-1.7, 0.4], [1.7, 0.4]] as const) {
    g.add(boxM(0.12, benchTopY - 0.12, 0.12, woodDarkM, 0.6 + lx, (benchTopY - 0.12) / 2, -3.0 + lz));
  }
  g.add(boxM(4.4, 0.07, 0.85, woodM, 0.6, 0.32, -3.0)); // lower shelf
  // on the bench: a vice, a plank stack, jars, a red toolbox
  g.add(boxM(0.34, 0.22, 0.26, steelM, -1.15, benchTopY + 0.11, -3.1));
  const viceHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.4, 8), steelM);
  viceHandle.rotation.z = Math.PI / 2;
  viceHandle.position.set(-1.15, benchTopY + 0.16, -2.9);
  g.add(viceHandle);
  for (let i = 0; i < 3; i++) g.add(boxM(0.9, 0.045, 0.28, lam("libShopPlank", () => ({ color: "#b0824e" })), 0.35, benchTopY + 0.03 + i * 0.05, -3.15));
  const jarM = lam("libShopJar", () => ({ color: "#7fb8d8", transparent: true, opacity: 0.55 }));
  [1.35, 1.62, 1.89].forEach((jx, i) => {
    const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.24 + i * 0.05, 12), jarM);
    jar.position.set(jx, benchTopY + 0.12 + i * 0.025, -3.2);
    g.add(jar);
  });
  g.add(boxM(0.55, 0.24, 0.3, lam("libShopToolbox", () => ({ color: "#b03a30" })), 2.35, benchTopY + 0.12, -2.95));
  // tool shelf on the back wall + hanging tool silhouettes
  for (const sy of [1.95, 2.4]) g.add(boxM(2.0, 0.05, 0.32, woodM, 3.4, sy, -3.52));
  for (let i = 0; i < 5; i++) {
    const tool = boxM(0.07, 0.34 + hashRnd(i, 5) * 0.2, 0.04, steelM, 2.65 + i * 0.38, 1.72, -3.5);
    tool.rotation.z = (hashRnd(i, 6) - 0.5) * 0.15;
    g.add(tool);
  }
  for (let i = 0; i < 4; i++) g.add(boxM(0.16, 0.2, 0.2, lam(`libShopPot|${i}`, () => ({ color: ["#c9a227", "#7a9a6d", "#b5762e", "#51606c"][i] })), 2.75 + i * 0.45, 2.53, -3.52));
  // stool + crates on the floor
  const stoolSeat = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.06, 14), woodM);
  stoolSeat.position.set(-1.5, 0.56, -1.9);
  g.add(stoolSeat);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.56, 8), woodDarkM);
    leg.position.set(-1.5 + Math.cos(a) * 0.13, 0.28, -1.9 + Math.sin(a) * 0.13);
    g.add(leg);
  }
  g.add(boxM(0.72, 0.72, 0.72, lam("libShopCrate", () => ({ color: "#a8845c" })), -3.9, 0.36, -2.6));
  const crate2 = boxM(0.5, 0.5, 0.5, lam("libShopCrate", () => ({ color: "#a8845c" })), -3.85, 0.97, -2.55);
  crate2.rotation.y = 0.4;
  g.add(crate2);
  shadowed(g);
  return {
    group: g,
    anchors: {
      CENTRE: new THREE.Vector3(0, 0, 0.4),
      BENCH_AT: new THREE.Vector3(0.6, 0, -2.1),
      BENCH_TOP: new THREE.Vector3(0.6, benchTopY, -3.0),
      SHELF_AT: new THREE.Vector3(3.4, 0, -2.9),
      WINDOW_AT: room.anchors.WINDOW_AT,
      DOOR_AT: room.anchors.DOOR_AT,
    },
  };
};

/** The reading-table top height in setLibraryRoom (put machines on it). */
export const LIBRARY_TABLE_TOP_Y = 0.78;

const BOOK_COLS = ["#7a2230", "#1f6e5e", "#8a5f33", "#c9a227", "#44586e", "#5a3d6e", "#9a4a2a", "#2e5e4e"];

/** A library room: three bookshelf units along the back wall + one on
 * the side, a reading table with chairs and an oil lamp. The natural
 * home of the chained-library and study scenes. */
export const setLibraryRoom = (): SetBuild => {
  const room = makeRoom({ w: 10, d: 7.5, h: 3.4, wallCol: "#e6d6b0", floorKind: "wood", walls: "all", window: true, windowX: 2.6, door: true, doorWall: "left" });
  const g = room.group;
  const shelfM = lam("libLibShelf", () => ({ color: "#5a3d22" }));
  const bookMats = BOOK_COLS.map((c) => lam(`libLibBook|${c}`, () => ({ color: c })));

  const shelfUnit = (seed: number): THREE.Group => {
    const u = new THREE.Group();
    const W = 2.7, H = 2.6, D = 0.36;
    u.add(boxM(0.07, H, D, shelfM, -W / 2, H / 2, 0));
    u.add(boxM(0.07, H, D, shelfM, W / 2, H / 2, 0));
    u.add(boxM(W, 0.08, D, shelfM, 0, H - 0.04, 0));
    u.add(boxM(W, 0.1, D, shelfM, 0, 0.05, 0));
    const shelfYs = [0.12, 0.72, 1.32, 1.92];
    shelfYs.forEach((sy, si) => {
      u.add(boxM(W - 0.1, 0.05, D - 0.04, shelfM, 0, sy, 0));
      let bx = -W / 2 + 0.14;
      let bi = seed * 40 + si * 17;
      while (bx < W / 2 - 0.2) {
        if (hashRnd(bi, 3) < 0.08) { bx += 0.14; bi++; continue; } // a gap
        const bw = 0.05 + hashRnd(bi, 5) * 0.04;
        const bh = 0.3 + hashRnd(bi, 7) * 0.14;
        const book = boxM(bw, bh, 0.24, bookMats[bi % bookMats.length], bx + bw / 2, sy + 0.03 + bh / 2, 0);
        if (hashRnd(bi, 11) < 0.07) book.rotation.z = 0.13; // a leaning book
        u.add(book);
        bx += bw + 0.008;
        bi++;
      }
    });
    return u;
  };
  [-3.25, 0, 3.25].forEach((sx, i) => {
    const u = shelfUnit(i + 1);
    u.position.set(sx, 0, -3.42);
    g.add(u);
  });
  const sideUnit = shelfUnit(9);
  sideUnit.rotation.y = Math.PI / 2;
  sideUnit.position.set(-4.62, 0, -0.6);
  g.add(sideUnit);

  // reading table + 4 chairs + a book and the oil lamp on top
  const tableM = lam("libLibTable", () => ({ color: "#6e5232" }));
  g.add(boxM(2.6, 0.08, 1.3, tableM, 0, LIBRARY_TABLE_TOP_Y - 0.04, 0.2));
  for (const [lx, lz] of [[-1.15, -0.5], [1.15, -0.5], [-1.15, 0.5], [1.15, 0.5]] as const) {
    g.add(boxM(0.09, LIBRARY_TABLE_TOP_Y - 0.08, 0.09, tableM, lx, (LIBRARY_TABLE_TOP_Y - 0.08) / 2, 0.2 + lz));
  }
  const chairM = lam("libLibChair", () => ({ color: "#7a5a38" }));
  const mkChair = (x: number, z: number, ry: number) => {
    const c = new THREE.Group();
    c.position.set(x, 0, z);
    c.rotation.y = ry;
    c.add(boxM(0.46, 0.05, 0.44, chairM, 0, 0.45, 0));
    c.add(boxM(0.46, 0.55, 0.05, chairM, 0, 0.75, -0.2));
    for (const [lx, lz] of [[-0.19, -0.18], [0.19, -0.18], [-0.19, 0.18], [0.19, 0.18]] as const) {
      c.add(boxM(0.045, 0.45, 0.045, chairM, lx, 0.225, lz));
    }
    return c;
  };
  g.add(mkChair(-0.8, 1.15, Math.PI), mkChair(0.8, 1.15, Math.PI), mkChair(-0.8, -0.75, 0), mkChair(0.8, -0.75, 0));
  const book = makeBook({ w: 0.4, h: 0.07, d: 0.3, coverCol: 0x1f6e5e });
  book.position.set(-0.5, LIBRARY_TABLE_TOP_Y + 0.035, 0.25);
  book.rotation.y = 0.3;
  g.add(book);
  const lamp = oilLamp({ on: true, scale: 1.1 });
  lamp.position.set(0.85, LIBRARY_TABLE_TOP_Y, 0.1);
  g.add(lamp);
  shadowed(g);
  return {
    group: g,
    anchors: {
      CENTRE: new THREE.Vector3(0, 0, 0.6),
      TABLE_AT: new THREE.Vector3(0, 0, 0.2),
      TABLE_TOP: new THREE.Vector3(0, LIBRARY_TABLE_TOP_Y, 0.2),
      SHELF_AT: new THREE.Vector3(0, 0, -2.9),
      WINDOW_AT: room.anchors.WINDOW_AT,
      DOOR_AT: room.anchors.DOOR_AT,
    },
  };
};

/** A classroom — wraps the interiors.ts kelasSet (blackboard + teacher
 * desk + six student desks) with named anchors. */
export const setClassroom = (): SetBuild => {
  const group = kelasSet({});
  const anchors: Record<string, THREE.Vector3> = {
    CENTRE: v3(KELAS_ANCHORS.CENTRE),
    BOARD_AT: v3(KELAS_ANCHORS.BOARD_AT),
    TEACHER_AT: v3(KELAS_ANCHORS.TEACHER_AT),
  };
  KELAS_ANCHORS.DESK_POSITIONS.forEach((p, i) => { anchors[`DESK_${i + 1}`] = v3(p); });
  return { group, anchors };
};

/** A kitchen — wraps the interiors.ts dapurSet (counter, stove, sink,
 * hanging pans, fridge) with named anchors. */
export const setKitchenRoom = (): SetBuild => ({
  group: dapurSet({}),
  anchors: {
    CENTRE: v3(DAPUR_ANCHORS.CENTRE),
    COUNTER_AT: v3(DAPUR_ANCHORS.COUNTER_AT),
    STOVE_AT: v3(DAPUR_ANCHORS.STOVE_AT),
    SINK_AT: v3(DAPUR_ANCHORS.SINK_AT),
    FRIDGE_AT: v3(DAPUR_ANCHORS.FRIDGE_AT),
  },
});

/** A living room — wraps the interiors.ts ruangTamuSet (sofa, coffee
 * table, TV) with named anchors. */
export const setLivingRoom = (): SetBuild => ({
  group: ruangTamuSet({}),
  anchors: {
    CENTRE: v3(RUANGTAMU_ANCHORS.CENTRE),
    SOFA_AT: v3(RUANGTAMU_ANCHORS.SOFA_AT),
    TV_AT: v3(RUANGTAMU_ANCHORS.TV_AT),
    TABLE_AT: v3(RUANGTAMU_ANCHORS.TABLE_AT),
  },
});

// ================= exterior =================

/** A street corner: grass base, asphalt road with centre dashes, a
 * concrete sidewalk, two house fronts facing the street, a lit street
 * lamp, pines and a bench. Houses face +Z toward the road (road at
 * z ≈ +4.6, sidewalk at z ≈ +1). */
export const setStreetCorner = (): SetBuild => {
  const g = new THREE.Group();
  const base = boxM(30, 0.1, 30, lam("libStreetGrass", () => ({ color: "#66713f" })), 0, -0.05, 0);
  g.add(base);
  const road = boxM(30, 0.05, 5.2, lam("libStreetRoad", () => ({ color: "#33373d" })), 0, 0.005, 4.6);
  g.add(road);
  const dashM = lam("libStreetDash", () => ({ color: "#e8e4da" }));
  for (let x = -14; x < 15; x += 2.6) g.add(boxM(1.25, 0.012, 0.15, dashM, x, 0.035, 4.6));
  const walk = boxM(30, 0.07, 1.9, lam("libStreetWalk", () => ({ color: "#9a958a" })), 0, 0.005, 1.05);
  g.add(walk);

  const houseA = makeHouse({ seed: 3, windows: "lit" });
  houseA.position.set(-4.6, 0, -3.2);
  g.add(houseA);
  const houseB = makeHouse({ seed: 5, windows: "mixed", bodyCol: "#a8bf9a", roofCol: "#7a4a3a" });
  houseB.position.set(4.4, 0, -3.4);
  g.add(houseB);

  const lamp = streetLamp({ on: true });
  lamp.group.position.set(3.1, 0.04, 1.55);
  g.add(lamp.group);
  const pine1 = pineTree(4.6);
  pine1.position.set(-8.8, 0, -1.4);
  g.add(pine1);
  const pine2 = pineTree(3.8, { folCol: "#1e4a30" });
  pine2.position.set(8.9, 0, -1.0);
  g.add(pine2);
  const b = bench({ w: 1.7 });
  b.position.set(-1.9, 0.04, 0.75);
  b.rotation.y = Math.PI;
  g.add(b);
  shadowed(g);
  return {
    group: g,
    anchors: {
      CENTRE: new THREE.Vector3(0, 0, 1.0),
      SIDEWALK_AT: new THREE.Vector3(0, 0, 1.0),
      ROAD_AT: new THREE.Vector3(0, 0, 4.6),
      LAMP_AT: new THREE.Vector3(3.1, 0, 1.55),
      HOUSE_A_AT: new THREE.Vector3(-4.6, 0, -0.2),
      HOUSE_B_AT: new THREE.Vector3(4.4, 0, -0.2),
    },
  };
};
