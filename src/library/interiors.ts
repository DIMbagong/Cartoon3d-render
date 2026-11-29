// Indoor room sets: a living room, a kitchen, a classroom. Each returns one
// Group built in the same local space: floor centred on the origin (y=0),
// back wall along z = -depth/2, the room opening toward +z where the camera
// usually sits. Exported anchor constants give story code the staging points
// (sofa seat, stove front, blackboard...) without measuring the set.
import * as THREE from "three";
import { lam } from "../videos/bridge/build";
import { fridge, table } from "./props";

type V3 = [number, number, number];
const shadowed = (g: THREE.Group) => { g.traverse((o) => { o.castShadow = true; o.receiveShadow = true; }); return g; };

/** floor slab + back wall + one side wall (left), shared by all three rooms */
const roomShell = (w: number, d: number, floorCol: string, wallCol: string, key: string): THREE.Group => {
  const g = new THREE.Group();
  const floor = new THREE.Mesh(new THREE.BoxGeometry(w, 0.1, d), lam(`libFloor|${key}`, () => ({ color: floorCol })));
  floor.position.y = -0.05; g.add(floor);
  const wallM = lam(`libWall|${key}`, () => ({ color: wallCol }));
  const back = new THREE.Mesh(new THREE.BoxGeometry(w, 3.3, 0.15), wallM);
  back.position.set(0, 1.65, -d / 2); g.add(back);
  const side = new THREE.Mesh(new THREE.BoxGeometry(0.15, 3.3, d), wallM);
  side.position.set(-w / 2, 1.65, 0); g.add(side);
  const skirting = new THREE.Mesh(new THREE.BoxGeometry(w, 0.18, 0.05), lam(`libSkirt|${key}`, () => ({ color: "#8a7a5e" })));
  skirting.position.set(0, 0.09, -d / 2 + 0.1); g.add(skirting);
  return g;
};

// ---------------- ruang tamu (living room) ----------------
export const RUANGTAMU_ANCHORS = {
  SOFA_AT: [0, 0, 1.15] as V3,       // sit actors here, facing -z (the TV)
  SOFA_SEAT_Y: 0.52,
  TV_AT: [0, 1.05, -2.85] as V3,
  TABLE_AT: [0, 0, -0.6] as V3,      // coffee table between sofa and TV
  CENTRE: [0, 0, 0] as V3,
};
/** a living room: shell + 3-seat sofa facing a TV on its stand, coffee
 *  table between them, and a rug under the table */
export const ruangTamuSet = (opts: { sofaCol?: string; wallCol?: string } = {}): THREE.Group => {
  const group = new THREE.Group();
  group.add(roomShell(9, 6.5, "#8a6f4d", opts.wallCol ?? "#e8ddc4", "tamu"));
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 2.6), lam("libRug", () => ({ color: "#a33f35" })));
  rug.rotation.x = -Math.PI / 2; rug.position.set(0, 0.012, -0.4); group.add(rug);
  // sofa at +z facing -z
  const sofaM = lam(`libSofa|${opts.sofaCol ?? ""}`, () => ({ color: opts.sofaCol ?? "#3f6fb5" }));
  const sofa = new THREE.Group(); sofa.position.set(...RUANGTAMU_ANCHORS.SOFA_AT);
  const seatBase = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.42, 0.95), sofaM);
  seatBase.position.y = 0.31; sofa.add(seatBase);
  const backrest = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.85, 0.24), sofaM);
  backrest.position.set(0, 0.85, 0.42); sofa.add(backrest);
  for (const sx of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.62, 0.95), sofaM);
    arm.position.set(sx * 1.36, 0.62, 0); sofa.add(arm);
  }
  const cushM = lam("libSofaCush", () => ({ color: "#f2a03c" }));
  for (const sx of [-0.85, 0.85]) {
    const cush = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.14), cushM);
    cush.position.set(sx, 0.82, 0.28); cush.rotation.x = -0.15; sofa.add(cush);
  }
  group.add(sofa);
  // coffee table from props.table, between sofa and TV
  const ct = table({ w: 1.4, d: 0.7 });
  ct.position.set(...RUANGTAMU_ANCHORS.TABLE_AT);
  group.add(ct);
  // TV on its stand against the back wall
  const stand = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.45, 0.45), lam("libTVStand", () => ({ color: "#4c3a26" })));
  stand.position.set(0, 0.225, -2.85); group.add(stand);
  const tv = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.98, 0.07), lam("libTVBody", () => ({ color: "#101016" })));
  tv.position.set(...RUANGTAMU_ANCHORS.TV_AT); group.add(tv);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.56, 0.84),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.35, 0.5, 0.75), fog: false }));
  screen.position.set(0, 1.05, -2.81); group.add(screen);
  return shadowed(group);
};

// ---------------- dapur (kitchen) ----------------
export const DAPUR_ANCHORS = {
  COUNTER_AT: [0.4, 0, -2.6] as V3,  // stand an actor in front of the counter here
  STOVE_AT: [-1.5, 0.95, -2.85] as V3,
  FRIDGE_AT: [3.1, 0, -2.7] as V3,
  SINK_AT: [1.6, 0.95, -2.85] as V3,
  CENTRE: [0, 0, 0] as V3,
};
/** a kitchen: shell + counter run along the back wall with stove + sink,
 *  a rail of hanging pans, wall shelf, and the library fridge at the end */
export const dapurSet = (opts: { counterCol?: string; wallCol?: string } = {}): THREE.Group => {
  const group = new THREE.Group();
  group.add(roomShell(9, 6.5, "#b9b0a0", opts.wallCol ?? "#dfe8dd", "dapur"));
  const counterM = lam(`libCounter|${opts.counterCol ?? ""}`, () => ({ color: opts.counterCol ?? "#7a9a6d" }));
  const counter = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.9, 0.8), counterM);
  counter.position.set(0.2, 0.45, -2.85); group.add(counter);
  const top = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.07, 0.95), lam("libCounterTop", () => ({ color: "#e8e2d2" })));
  top.position.set(0.2, 0.93, -2.85); group.add(top);
  // stove: dark block + two burner rings on the counter top
  const stove = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.05, 0.6), lam("libStove", () => ({ color: "#23242c" })));
  stove.position.set(DAPUR_ANCHORS.STOVE_AT[0], 0.99, -2.85); group.add(stove);
  const burnerM = lam("libBurner", () => ({ color: "#4a4f58" }));
  for (const bx of [-1.75, -1.25]) {
    const burner = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.02, 14), burnerM);
    burner.position.set(bx, 1.02, -2.85); group.add(burner);
  }
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.16, 0.22, 12), lam("libPotSteel", () => ({ color: "#9aa2ae" })));
  pot.position.set(-1.75, 1.13, -2.85); group.add(pot);
  // sink: inset rim + faucet
  const sink = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.04, 0.55), lam("libSink", () => ({ color: "#9aa2ae" })));
  sink.position.set(DAPUR_ANCHORS.SINK_AT[0], 0.97, -2.85); group.add(sink);
  const faucetM = lam("libFaucet", () => ({ color: "#cfd6e4" }));
  const fUp = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.35, 8), faucetM);
  fUp.position.set(1.6, 1.14, -3.15); group.add(fUp);
  const fArm = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.3, 8), faucetM);
  fArm.rotation.x = Math.PI / 2; fArm.position.set(1.6, 1.3, -3.0); group.add(fArm);
  // hanging pans on a rail under the shelf
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.06, 0.4), lam("libDapurShelf", () => ({ color: "#6e5232" })));
  shelf.position.set(-0.6, 2.35, -3.0); group.add(shelf);
  const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 3.2, 6), faucetM);
  rail.rotation.z = Math.PI / 2; rail.position.set(-0.6, 2.05, -2.95); group.add(rail);
  const panM = lam("libPan", () => ({ color: "#33363e" }));
  for (let i = 0; i < 4; i++) {
    const px = -1.9 + i * 0.85;
    const hook = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.16, 4), faucetM);
    hook.position.set(px, 1.97, -2.95); group.add(hook);
    const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.17 - (i % 2) * 0.04, 0.15 - (i % 2) * 0.04, 0.05, 14), panM);
    pan.position.set(px, 1.82, -2.95); group.add(pan);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.2, 0.03), panM);
    handle.position.set(px, 1.97, -2.95); group.add(handle);
  }
  // the library fridge closes the run
  const fr = fridge({ doorOpen: 0 });
  fr.group.position.set(...DAPUR_ANCHORS.FRIDGE_AT);
  group.add(fr.group);
  return shadowed(group);
};

// ---------------- kelas (classroom) ----------------
export const KELAS_ANCHORS = {
  BOARD_AT: [0, 1.7, -3.58] as V3,
  TEACHER_AT: [0, 0, -2.2] as V3,    // teacher desk; stand the teacher behind it at z -2.7
  DESK_POSITIONS: [
    [-1.9, 0, -0.9], [0, 0, -0.9], [1.9, 0, -0.9],
    [-1.9, 0, 0.9], [0, 0, 0.9], [1.9, 0, 0.9],
  ] as V3[],                          // six student seats, facing -z (the board)
  CENTRE: [0, 0, 0.2] as V3,
};
/** a classroom: shell + blackboard + teacher desk + six student desk/chair
 *  pairs in two rows of three, all facing the board */
export const kelasSet = (opts: { deskCol?: string; wallCol?: string } = {}): THREE.Group => {
  const group = new THREE.Group();
  group.add(roomShell(9.5, 7.5, "#9a8a70", opts.wallCol ?? "#efe6cf", "kelas"));
  const board = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.5, 0.06), lam("libBoard", () => ({ color: "#2c4a3a" })));
  board.position.set(...KELAS_ANCHORS.BOARD_AT); group.add(board);
  const boardFrame = new THREE.Mesh(new THREE.BoxGeometry(4.8, 1.7, 0.04), lam("libBoardFrame", () => ({ color: "#6e5232" })));
  boardFrame.position.set(0, 1.7, -3.62); group.add(boardFrame);
  const deskM = lam(`libDesk|${opts.deskCol ?? ""}`, () => ({ color: opts.deskCol ?? "#b98d5f" }));
  const chairM = lam("libChair", () => ({ color: "#7a5a38" }));
  const teacherDesk = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.75, 0.65), deskM);
  teacherDesk.position.set(KELAS_ANCHORS.TEACHER_AT[0], 0.375, KELAS_ANCHORS.TEACHER_AT[2]); group.add(teacherDesk);
  for (const [dx, , dz] of KELAS_ANCHORS.DESK_POSITIONS) {
    const desk = new THREE.Group(); desk.position.set(dx, 0, dz);
    const dtop = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.06, 0.55), deskM);
    dtop.position.y = 0.62; desk.add(dtop);
    for (const [lx, lz] of [[-0.42, -0.22], [0.42, -0.22], [-0.42, 0.22], [0.42, 0.22]] as const) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.6, 0.05), deskM);
      leg.position.set(lx, 0.31, lz); desk.add(leg);
    }
    const chair = new THREE.Group(); chair.position.set(0, 0, 0.52);
    const cseat = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.05, 0.42), chairM);
    cseat.position.y = 0.4; chair.add(cseat);
    const cback = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.5, 0.05), chairM);
    cback.position.set(0, 0.68, 0.2); chair.add(cback);
    for (const [lx, lz] of [[-0.19, -0.17], [0.19, -0.17], [-0.19, 0.17], [0.19, 0.17]] as const) {
      const cleg = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.4, 0.04), chairM);
      cleg.position.set(lx, 0.2, lz); chair.add(cleg);
    }
    desk.add(chair);
    group.add(desk);
  }
  return shadowed(group);
};
