// ONE parameterized house builder for every video, generalized from
// blackout's makeHouseBO (lit/dark windows), phone45's makeHouse (colonial
// two-storey windows) and parade's ring houses. Local space: front facade
// faces +z, ground at y=0, house centred on x/z.
import * as THREE from "three";
import { lam } from "../videos/bridge/build";
import { hashRnd, houseProfileGeo, roofProfileGeo } from "./util";

export type WindowMode = "lit" | "dark" | "mixed";

export type HouseOpts = {
  w?: number;          // width (m), default 7
  wallH?: number;      // wall height to the eaves, default 3.4
  peakH?: number;      // roof peak height, default wallH + 2.1
  depth?: number;      // front-to-back depth, default 5.5
  bodyCol?: string;    // wall colour, default seeded from the kampung palette
  roofCol?: string;    // roof colour, default seeded
  seed?: number;       // drives palette + mixed-window choices
  windows?: WindowMode; // default "mixed"
  door?: boolean;      // front door, default true (thin box since 2026-11-30)
  doorCol?: string;
  doorGlow?: boolean;  // lit doorway built into the facade: warm glow panel +
                       // frame + door panel ajar. Use this instead of adding
                       // a hand-rolled glow plane over the door — coplanar
                       // planes at the doorway z-fight into striped moiré
                       // (proven on the blackout video, shots 9-11).
  porch?: boolean;     // wooden deck + posts + flat porch roof in front
  colonial?: boolean;  // two-storey window rows + porch by default
};

const BODY_COLS = ["#ece1c8", "#e2d2ae", "#f0e6d2", "#dcc7a2", "#e8dcbc", "#dfcfae"];
const ROOF_COLS = ["#6e4a38", "#5d4034", "#77503a", "#66503c"];
const DARK_BODY_COLS = ["#5e5648", "#66584a", "#59503f", "#6b5a44", "#524a3e", "#5f5344"];
const DARK_ROOF_COLS = ["#3c2e24", "#443228", "#38291f", "#403026"];

const litWinMat = () => new THREE.MeshBasicMaterial({ color: new THREE.Color(2.3, 1.45, 0.55), fog: false });
const darkWinMat = () => new THREE.MeshBasicMaterial({ color: new THREE.Color(0.03, 0.045, 0.08), fog: false });

/** a gabled toon house as a THREE.Group (front faces local +z) */
export const makeHouse = (opts: HouseOpts = {}): THREE.Group => {
  const seed = opts.seed ?? 0;
  const dark = opts.windows === "dark";
  const w = opts.w ?? 7;
  const wall = opts.wallH ?? 3.4;
  const peak = opts.peakH ?? wall + 2.1;
  const dep = opts.depth ?? 5.5;
  const bodyCol = opts.bodyCol ?? (dark ? DARK_BODY_COLS : BODY_COLS)[Math.abs(seed) % 6];
  const roofCol = opts.roofCol ?? (dark ? DARK_ROOF_COLS : ROOF_COLS)[Math.abs(seed) % 4];
  const mode: WindowMode = opts.windows ?? "mixed";
  const colonial = !!opts.colonial;
  const house = new THREE.Group();
  const body = new THREE.Mesh(houseProfileGeo(w, wall, peak, dep), lam(`libHouseB${seed % 4}`, () => ({ color: bodyCol })));
  const roof = new THREE.Mesh(roofProfileGeo(w, wall, peak, dep), lam(`libHouseR${seed % 3}`, () => ({ color: roofCol })));
  house.add(body, roof);
  const winFor = (i: number): THREE.Material => {
    if (mode === "lit") return litWinMat();
    if (mode === "dark") return darkWinMat();
    return hashRnd(seed * 7 + i, 21) < 0.45 ? litWinMat() : darkWinMat();
  };
  const rows = colonial || wall >= 3.9 ? [1.7, 2.8] : [1.7];
  let wi = 0;
  for (const wy of rows) {
    if (wy > wall - 0.5) continue;
    for (const wx of [-w / 4, w / 4]) {
      const win = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 1.15), winFor(wi++));
      win.position.set(wx, wy, dep / 2 + 0.02);
      house.add(win);
    }
  }
  if (opts.doorGlow) {
    // Lit doorway with every layer at its own depth (wall face = dep/2,
    // glow +0.03, frame +0.045, ajar panel +0.07): nothing is coplanar, so
    // the striped moiré of the old hand-rolled glow planes cannot recur.
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(1.04, 2.04), litWinMat());
    glow.position.set(0, 1.02, dep / 2 + 0.03);
    house.add(glow);
    const frameM = lam("libDoorFrame", () => ({ color: "#3a2a1a" }));
    for (const fx of [-0.58, 0.58]) {
      const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.16, 0.05), frameM);
      jamb.position.set(fx, 1.08, dep / 2 + 0.045);
      house.add(jamb);
    }
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.12, 0.05), frameM);
    lintel.position.set(0, 2.16, dep / 2 + 0.045);
    house.add(lintel);
    const panelGeo = new THREE.BoxGeometry(0.98, 2.0, 0.05);
    panelGeo.translate(0.49, 0, 0); // hinge on the left jamb
    const panel = new THREE.Mesh(panelGeo, lam("libDoor", () => ({ color: opts.doorCol ?? "#4a3826" })));
    panel.position.set(-0.49, 1.0, dep / 2 + 0.07);
    panel.rotation.y = -0.65; // ajar, warm light spilling past it
    house.add(panel);
  } else if (opts.door ?? true) {
    // Thin BOX, not a plane (2026-11-30): a coplanar door plane z-fights
    // with any glow or decal plane a scene layers at the doorway.
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.0, 0.08), lam("libDoor", () => ({ color: opts.doorCol ?? "#4a3826" })));
    door.position.set(0, 1.0, dep / 2 + 0.02);
    house.add(door);
  }
  if (opts.porch ?? colonial) {
    const woodM = lam("libPorchWood", () => ({ color: "#6e5232" }));
    const deck = new THREE.Mesh(new THREE.BoxGeometry(w * 0.86, 0.32, 2.8), woodM);
    deck.position.set(0, 0.16, dep / 2 + 1.35);
    house.add(deck);
    for (const px of [-w * 0.4, w * 0.4]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.7, 0.18), woodM);
      post.position.set(px, 1.65, dep / 2 + 2.55);
      house.add(post);
    }
    const proof = new THREE.Mesh(new THREE.BoxGeometry(w * 0.9, 0.14, 3.2), lam("libPorchRoof", () => ({ color: "#54382a" })));
    proof.position.set(0, Math.min(3.05, wall - 0.35), dep / 2 + 1.35);
    house.add(proof);
  }
  house.traverse((o) => { o.castShadow = true; o.receiveShadow = true; });
  return house;
};

export type HouseRowOpts = {
  count?: number;        // houses in the row, default 4
  seed?: number;
  windows?: WindowMode;
  colonial?: boolean;
  x?: number;            // street-side x of the row, default 10.5
  side?: 1 | -1;         // -1 = left side (x negative), fronts turn toward the street
  z0?: number;           // z of the first house, default 9
  zStep?: number;        // spacing along -z, default 8.6
  skip?: (j: number) => boolean; // leave a gap (gardu, kitchen, driveway...)
};

/** a seeded row of varied houses along one side of a street, fronts facing in */
export const houseRow = (opts: HouseRowOpts = {}): THREE.Group => {
  const row = new THREE.Group();
  const count = opts.count ?? 4;
  const side = opts.side ?? 1;
  const x = opts.x ?? side * 10.5;
  const seed0 = opts.seed ?? 0;
  for (let j = 0; j < count; j++) {
    if (opts.skip?.(j)) continue;
    const s = seed0 + j;
    const z = (opts.z0 ?? 9) - j * (opts.zStep ?? 8.6) + hashRnd(s, 3) * 1.2;
    const house = makeHouse({
      w: 6.6 + hashRnd(s, 4) * 1.4,
      wallH: 3.2 + hashRnd(s, 5) * 0.9,
      depth: 5.4,
      seed: s,
      windows: opts.windows,
      colonial: opts.colonial,
    });
    house.position.set(x, 0, z);
    house.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
    row.add(house);
  }
  return row;
};
