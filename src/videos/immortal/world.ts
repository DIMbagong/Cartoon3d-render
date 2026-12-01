// World for "Bagaimana Jika Kamu Hidup Abadi" — the first NEW
// METHOD production: every place and person comes from the reusable
// library (sets.ts living room / library room / street corner,
// human.ts hero + aged friends, models.ts wanita-b, figures.ts
// crowds, machines.ts books, props/buildings/vehicles dressing).
// Hand-rolled here ONLY what the library lacks: a cheval mirror,
// photo frames, balloons, a portrait easel + "122" plaque, the
// button pedestal, an hourglass, a dusk window with rain. The
// recurring motif is literal: the SAME living room and the SAME
// street corner return across the eras — the furniture and photos
// change, the hero (buildHuman, HUMAN_PRESETS.pria, identical in
// every shot) never does. All animation is a pure function of the
// frame (seeded rng only, never Math.random).
import * as THREE from "three";
import { clamp01, heroWalkX, shotAt, shotProgress, smooth } from "./story";
import { setLibraryRoom, setLivingRoom, setStreetCorner, LIBRARY_TABLE_TOP_Y } from "../../library/sets";
import { buildHuman, poseHuman, HUMAN_PRESETS, type HumanChar, type HumanOpts } from "../../library/human";
import { makeFigure, type FigureRig } from "../../library/figures";
import type { PersonRig } from "../../library/models";
import { makeBook } from "../../library/machines";
import { oilLamp, streetLamp, cellTower, table } from "../../library/props";
import { trafficLight } from "../../library/props2";
import { sekolah } from "../../library/buildings";
import { makeHouse } from "../../library/houses";
import { makeCar } from "../../library/vehicles";

const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

/** Deterministic PRNG so the build is identical on every renderer. */
const prng = (seed: number) => {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
};

const std = (color: number, roughness: number, metalness = 0, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

const WOOD_DARK = std(0x5a3d22, 0.75, 0.05);
const WOOD = std(0x8a5f33, 0.7, 0.05);
const BRASS = std(0xc9a227, 0.3, 0.85);
const PAPER = std(0xf2e6c4, 0.9, 0);
const SAND = std(0xe8c98a, 0.9, 0);

// ---------------- textures / glow ----------------
let _glowTex: THREE.CanvasTexture | null = null;
const glowTexture = (): THREE.CanvasTexture => {
  if (_glowTex) return _glowTex;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(64, 64, 2, 64, 64, 62);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.35, "rgba(255,255,255,0.45)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  _glowTex = new THREE.CanvasTexture(c);
  return _glowTex;
};

const makeHalo = (color: number, size: number, opacity = 0.8): THREE.Sprite => {
  const m = new THREE.SpriteMaterial({ map: glowTexture(), color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false });
  const s = new THREE.Sprite(m);
  s.scale.setScalar(size);
  s.userData.noShadow = true;
  return s;
};

// ---------------- shared builders ----------------
const box = (w: number, h: number, d: number, mat: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
};
const cyl = (rt: number, rb: number, h: number, mat: THREE.Material, seg = 24): THREE.Mesh => {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
};

/** The hero: ALWAYS the same buildHuman preset, staged in a wrapper
 * (poseHuman writes group.position.y for breathing/bob). */
const heroHuman = (extra: HumanOpts = {}): { wrap: THREE.Group; ch: HumanChar } => {
  const wrap = new THREE.Group();
  const ch = buildHuman({ ...HUMAN_PRESETS.pria, ...extra });
  wrap.add(ch.group);
  return { wrap, ch };
};

/** A full seated pose written directly on the rig (poseHuman has no
 * sit mode): thighs forward, shins down, feet on the floor. The
 * wrapper must be dropped by ≈0.36 so the pelvis meets the seat. */
const poseSeated = (ch: HumanChar, t: number, mode: "book" | "lap") => {
  ch.group.position.y = 0;
  ch.leftLegPivot.rotation.set(-1.45, 0, 0);
  ch.rightLegPivot.rotation.set(-1.45, 0, 0);
  ch.leftKneePivot.rotation.set(1.45, 0, 0);
  ch.rightKneePivot.rotation.set(1.45, 0, 0);
  if (mode === "book") {
    ch.leftArmPivot.rotation.set(-0.62 + Math.sin(t * 1.8) * 0.012, 0, 0.16);
    ch.rightArmPivot.rotation.set(-0.62 - Math.sin(t * 1.8) * 0.012, 0, -0.16);
    ch.leftForePivot.rotation.set(-0.52, 0, 0);
    ch.rightForePivot.rotation.set(-0.52, 0, 0);
    ch.headGroup.rotation.set(0.34 + Math.sin(t * 1.3) * 0.012, Math.sin(t * 0.6) * 0.05, 0);
  } else {
    ch.leftArmPivot.rotation.set(-0.28, 0, 0.06);
    ch.rightArmPivot.rotation.set(-0.28, 0, -0.06);
    ch.leftForePivot.rotation.set(-0.82, 0, 0);
    ch.rightForePivot.rotation.set(-0.82, 0, 0);
    ch.headGroup.rotation.set(0.07, Math.sin(t * 0.45) * 0.04, 0);
  }
};

/** A framed "photo" for the living-room wall: a canvas portrait
 * silhouette (head + shoulders) on a muted two-tone ground. The wall
 * fills with these as the decades pass — everyone he has known. */
const photoTexture = (idx: number): THREE.CanvasTexture => {
  const c = document.createElement("canvas");
  c.width = 128; c.height = 164;
  const x = c.getContext("2d")!;
  const grounds = ["#c9b18a", "#9db3a4", "#b3a0b8", "#a8bfc9", "#c9a08a", "#b8b08a"];
  const cloths = ["#7a4a3a", "#3a5a6e", "#5d3a4a", "#3f5a4a", "#6e5636", "#44586e"];
  x.fillStyle = grounds[idx % grounds.length];
  x.fillRect(0, 0, 128, 164);
  x.fillStyle = "rgba(255,255,255,0.16)";
  x.fillRect(0, 0, 128, 54);
  x.fillStyle = "#e8c39a"; // skin
  x.beginPath(); x.arc(64, 74, 21, 0, Math.PI * 2); x.fill();
  x.fillStyle = ["#2c2118", "#4a3a28", "#8f8f8c", "#1a1512", "#5a4632", "#33383f"][idx % 6]; // hair
  x.beginPath(); x.arc(64, 66, 21.5, Math.PI, Math.PI * 2); x.fill();
  x.fillRect(43, 62, 42, 7);
  x.fillStyle = cloths[idx % cloths.length]; // shoulders
  x.beginPath(); x.ellipse(64, 148, 40, 34, 0, Math.PI, Math.PI * 2); x.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
};

const photoFrame = (idx: number): THREE.Group => {
  const g = new THREE.Group();
  g.add(box(0.6, 0.76, 0.045, WOOD_DARK, 0, 0, 0));
  const inner = new THREE.Mesh(
    new THREE.PlaneGeometry(0.48, 0.64),
    new THREE.MeshStandardMaterial({ map: photoTexture(idx), roughness: 0.85 })
  );
  inner.position.z = 0.026;
  inner.userData.noShadow = true;
  g.add(inner);
  return g;
};

/** The six frames of S4/S9, on the living-room back wall. */
const PHOTO_POS: [number, number][] = [[-2.4, 2.05], [-1.45, 2.12], [-0.5, 2.05], [0.45, 2.12], [1.4, 2.05], [2.35, 2.12]];
const photoWall = (): THREE.Group[] => PHOTO_POS.map(([px, py], i) => {
  const fr = photoFrame(i);
  fr.position.set(px, py, -3.12);
  return fr;
});

/** A cheval (standing) mirror — the library has no mirror. Polished
 * metal panel: with the PMREM room environment it reads as glass. */
const chevalMirror = (): THREE.Group => {
  const g = new THREE.Group();
  [-0.44, 0.44].forEach((px) => {
    g.add(box(0.06, 1.92, 0.06, WOOD_DARK, px, 0.96, 0));
    const foot = box(0.07, 0.05, 0.5, WOOD_DARK, px, 0.025, 0.02);
    g.add(foot);
  });
  g.add(box(0.94, 0.06, 0.06, WOOD_DARK, 0, 0.32, 0));
  const frame = box(0.92, 1.46, 0.05, BRASS, 0, 1.18, 0);
  g.add(frame);
  const panel = new THREE.Mesh(
    new THREE.PlaneGeometry(0.8, 1.34),
    new THREE.MeshStandardMaterial({ color: 0xd6e4ec, metalness: 1, roughness: 0.08 })
  );
  panel.position.set(0, 1.18, 0.032);
  panel.userData.noShadow = true;
  g.add(panel);
  return g;
};

/** Gentle crowd life for figures.ts people: a breathing sway. */
const swayFigures = (figs: { fig: FigureRig; phase: number }[], t: number) => {
  figs.forEach(({ fig, phase }) => {
    fig.group.rotation.z = Math.sin(t * 1.5 + phase) * 0.018;
    fig.head.rotation.y = Math.sin(t * 0.6 + phase * 2.1) * 0.14;
  });
};

// ---------------- S1: the gift — hero before the mirror ----------------
const buildMirrorRoom = () => {
  const g = new THREE.Group();
  g.add(setLivingRoom().group);
  const mirror = chevalMirror();
  mirror.position.set(-1.55, 0, -2.15);
  mirror.rotation.y = 0.45;
  g.add(mirror);
  // the FIRST photo on the wall — by S4 there will be six
  const fr = photoFrame(0);
  fr.position.set(1.7, 2.05, -3.12);
  g.add(fr);
  const hero = heroHuman();
  hero.wrap.position.set(-1.02, 0, -1.12);
  hero.wrap.rotation.y = Math.PI - 0.5;
  g.add(hero.wrap);
  const update = (f: number) => {
    const t = f / 30;
    poseHuman(hero.ch, t, "idle");
    // right hand rises to his cheek — checking the face that never changes
    hero.ch.rightArmPivot.rotation.set(-0.55, 0, -0.15);
    hero.ch.rightForePivot.rotation.set(-2.45, 0, 0);
    hero.ch.headGroup.rotation.y = -0.3;
    hero.ch.headGroup.rotation.x = 0.05;
  };
  return { group: g, update };
};

// ---------------- S2: the prize years — a party in the same room ----------------
const buildPartyRoom = (wanita: PersonRig) => {
  const g = new THREE.Group();
  g.add(setLivingRoom().group);
  const hero = heroHuman();
  hero.wrap.position.set(-0.72, 0, 0.15);
  hero.wrap.rotation.y = 0.12;
  g.add(hero.wrap);
  wanita.group.position.set(0.78, 0, 0.5);
  wanita.group.rotation.y = -0.55;
  g.add(wanita.group);
  // five friends, laughing and talking around them
  const guests: { fig: FigureRig; phase: number }[] = [];
  const guestDefs: [number, number, number, string, "stand" | "listen" | "point"][] = [
    [-1.65, -0.85, 0.7, "#b03a30", "listen"],
    [1.7, -0.75, -0.7, "#2e6e4e", "stand"],
    [-1.85, 0.75, 1.15, "#c9a227", "stand"],
    [1.95, 0.8, -1.15, "#44586e", "listen"],
    [0.05, -1.55, 0.15, "#7a4a8a", "point"],
  ];
  guestDefs.forEach(([gx, gz, ry, col, pose], i) => {
    const fig = makeFigure({ pose, shirt: col, seed: i * 3 + 1, height: 1.68 + (i % 3) * 0.05 });
    fig.group.position.set(gx, 0, gz);
    fig.group.rotation.y = ry;
    g.add(fig.group);
    guests.push({ fig, phase: i * 1.7 });
  });
  // balloons + streamers (hand-rolled party dressing)
  const balloons: { grp: THREE.Group; baseY: number; phase: number }[] = [];
  const balloonCols = [0xd84a3a, 0x2ec4b6, 0xffc93c, 0xf28ab2, 0x7ac74f, 0x8a6ae0];
  const rnd = prng(42);
  balloonCols.forEach((col, i) => {
    const b = new THREE.Group();
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 12), std(col, 0.35, 0.05));
    bulb.scale.y = 1.18;
    bulb.castShadow = true;
    b.add(bulb);
    const knot = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.06, 8), std(col, 0.4, 0));
    knot.position.y = -0.21;
    knot.rotation.x = Math.PI;
    b.add(knot);
    const string = cyl(0.004, 0.004, 0.75, std(0xd8d3c8, 0.9, 0), 5);
    string.position.y = -0.6;
    string.userData.noShadow = true;
    b.add(string);
    const bx = -2.5 + i * 1.0 + (rnd() - 0.5) * 0.3;
    const by = 2.45 + rnd() * 0.4;
    b.position.set(bx, by, -1.7 + (rnd() - 0.5) * 1.2);
    g.add(b);
    balloons.push({ grp: b, baseY: by, phase: i * 1.31 });
  });
  const streamers: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const s = box(0.055, 0.72, 0.012, std(balloonCols[i], 0.7, 0), -2.2 + i * 0.88, 2.85, -2.9);
    s.userData.noShadow = true;
    streamers.push(s);
    g.add(s);
  }
  const warm = new THREE.PointLight(0xffb060, 10, 9, 2);
  warm.position.set(0, 2.4, 0.5);
  g.add(warm);
  const update = (f: number) => {
    const t = f / 30;
    poseHuman(hero.ch, t, "talk");
    wanita.update(t);
    swayFigures(guests, t);
    balloons.forEach(({ grp, baseY, phase }) => {
      grp.position.y = baseY + Math.sin(t * 1.2 + phase) * 0.05;
      grp.rotation.z = Math.sin(t * 0.9 + phase) * 0.06;
    });
    streamers.forEach((s, i) => { s.rotation.x = Math.sin(t * 1.7 + i * 1.1) * 0.13; });
  };
  return { group: g, update };
};

// ---------------- S3: year 30 — the same street corner, friends aged ----------------
const buildAgedCorner = () => {
  const g = new THREE.Group();
  g.add(setStreetCorner().group);
  const hero = heroHuman();
  hero.wrap.position.set(-0.7, 0.04, 1.0);
  hero.wrap.rotation.y = 0.1;
  g.add(hero.wrap);
  // the aged friends: the library's grey-haired presets
  const bapak = buildHuman(HUMAN_PRESETS.bapak);
  const bapakWrap = new THREE.Group();
  bapakWrap.add(bapak.group);
  bapakWrap.position.set(0.08, 0.04, 0.72);
  bapakWrap.rotation.y = -1.15;
  g.add(bapakWrap);
  const ibu = buildHuman(HUMAN_PRESETS.ibu);
  const ibuWrap = new THREE.Group();
  ibuWrap.add(ibu.group);
  ibuWrap.position.set(0.62, 0.04, 0.95);
  ibuWrap.rotation.y = -1.5;
  g.add(ibuWrap);
  // …and a grandchild who waves at the "student"
  const anak = buildHuman(HUMAN_PRESETS.anak);
  const anakWrap = new THREE.Group();
  anakWrap.add(anak.group);
  anakWrap.position.set(0.32, 0.04, 1.78);
  anakWrap.rotation.y = -0.5;
  g.add(anakWrap);
  const update = (f: number) => {
    const t = f / 30;
    poseHuman(hero.ch, t, "talk");
    poseHuman(bapak, t, "idle");
    bapak.headGroup.rotation.x += 0.17; // the stoop of thirty years
    bapak.headGroup.rotation.y += 0.2;
    poseHuman(ibu, t, "idle");
    ibu.headGroup.rotation.x += 0.1;
    ibu.headGroup.rotation.z += 0.05;
    poseHuman(anak, t, "wave");
  };
  return { group: g, update };
};

// ---------------- S4: year 100 — the room empties, the wall fills ----------------
const buildEmptyingRoom = () => {
  const g = new THREE.Group();
  g.add(setLivingRoom().group);
  const frames = photoWall();
  frames.forEach((fr) => g.add(fr));
  const hero = heroHuman();
  hero.wrap.position.set(0.3, 0, -0.75);
  hero.wrap.rotation.y = 0.15;
  g.add(hero.wrap);
  // three companions who will not finish the shot — kept inside the
  // portrait camera's narrow central band so their leaving is SEEN
  const compA = makeFigure({ pose: "listen", shirt: "#8a5f33", seed: 5 });
  compA.group.position.set(-0.95, 0, -1.5);
  compA.group.rotation.y = 0.5;
  g.add(compA.group);
  const compB = makeFigure({ pose: "sit", shirt: "#51606e", seed: 9 });
  compB.group.position.set(-0.62, 0.06, 1.02);
  compB.group.rotation.y = Math.PI;
  g.add(compB.group);
  const compC = makeFigure({ pose: "stand", shirt: "#6e4a3a", seed: 13 });
  compC.group.position.set(1.3, 0, -1.55);
  compC.group.rotation.y = -0.45;
  g.add(compC.group);
  const comps = [
    { grp: compA.group, gone: 0.3 },
    { grp: compB.group, gone: 0.55 },
    { grp: compC.group, gone: 0.78 },
  ];
  const update = (f: number, from: number, len: number) => {
    const t = f / 30;
    const p = clamp01((f - from) / Math.max(1, len));
    poseHuman(hero.ch, t, "idle");
    hero.ch.headGroup.rotation.x = 0.05 + 0.13 * p; // the head bows as the room empties
    comps.forEach(({ grp, gone }) => {
      const s = 1 - smooth((p - gone) / 0.05);
      grp.visible = s > 0.02;
      grp.scale.setScalar(Math.max(0.001, s));
    });
    frames.forEach((fr, i) => {
      const s = smooth((p - (0.1 + i * 0.13)) / 0.04);
      fr.visible = s > 0.02;
      fr.scale.setScalar(Math.max(0.001, 0.7 + 0.3 * s));
    });
  };
  return { group: g, update };
};

// ---------------- S5: the record — portrait, "122", and the mirror ----------------
/** A bold gold "122" on a burgundy plaque (canvas texture). */
const plaque122 = (): THREE.Group => {
  const g = new THREE.Group();
  const c = document.createElement("canvas");
  c.width = 256; c.height = 176;
  const x = c.getContext("2d")!;
  x.fillStyle = "#5e1f28";
  x.fillRect(0, 0, 256, 176);
  x.strokeStyle = "#c9a227";
  x.lineWidth = 6;
  x.strokeRect(10, 10, 236, 156);
  x.fillStyle = "#ffc93c";
  x.font = "800 96px 'Baloo 2', sans-serif";
  x.textAlign = "center";
  x.fillText("122", 128, 112);
  x.font = "700 30px 'Baloo 2', sans-serif";
  x.fillText("TAHUN", 128, 152);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.54),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }));
  face.userData.noShadow = true;
  g.add(box(0.84, 0.6, 0.04, WOOD_DARK, 0, 0, -0.03));
  face.position.z = 0.012;
  g.add(face);
  [-0.25, 0.25].forEach((lx) => {
    const leg = box(0.04, 0.22, 0.04, WOOD_DARK, lx, -0.4, -0.05);
    leg.rotation.x = 0.35;
    g.add(leg);
  });
  return g;
};

/** A big framed portrait silhouette on an easel (hand-rolled). */
const portraitEasel = (): THREE.Group => {
  const g = new THREE.Group();
  [-0.5, 0.5].forEach((lx) => {
    const leg = box(0.06, 1.9, 0.06, WOOD_DARK, lx, 0.9, -0.12);
    leg.rotation.x = 0.16;
    g.add(leg);
  });
  const back = box(0.06, 1.9, 0.06, WOOD_DARK, 0, 0.9, -0.42);
  back.rotation.x = -0.3;
  g.add(back);
  g.add(box(1.14, 0.06, 0.08, WOOD_DARK, 0, 0.52, 0.02));
  const frame = box(1.1, 1.44, 0.05, BRASS, 0, 1.32, 0.05);
  frame.rotation.x = -0.06;
  g.add(frame);
  const c = document.createElement("canvas");
  c.width = 220; c.height = 288;
  const x = c.getContext("2d")!;
  const grad = x.createLinearGradient(0, 0, 0, 288);
  grad.addColorStop(0, "#d8b98a");
  grad.addColorStop(1, "#8a6a44");
  x.fillStyle = grad;
  x.fillRect(0, 0, 220, 288);
  x.fillStyle = "#3a2c1c"; // the silhouette: head + shoulders, ageless
  x.beginPath(); x.arc(110, 118, 40, 0, Math.PI * 2); x.fill();
  x.beginPath(); x.ellipse(110, 268, 78, 66, 0, Math.PI, Math.PI * 2); x.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const inner = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 1.3),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 }));
  inner.position.set(0, 1.32, 0.082);
  inner.rotation.x = -0.06;
  inner.userData.noShadow = true;
  g.add(inner);
  return g;
};

/** A small hand mirror on a stand (hand-rolled), for the library table. */
const tableMirror = (): THREE.Group => {
  const g = new THREE.Group();
  g.add(box(0.2, 0.03, 0.14, WOOD_DARK, 0, 0.015, 0));
  const stem = cyl(0.018, 0.018, 0.16, BRASS, 10);
  stem.position.y = 0.1;
  g.add(stem);
  const disc = cyl(0.155, 0.155, 0.018, BRASS, 28);
  disc.rotation.x = Math.PI / 2 - 0.38;
  disc.position.set(0, 0.26, 0.02);
  g.add(disc);
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.138, 28),
    new THREE.MeshStandardMaterial({ color: 0xd6e4ec, metalness: 1, roughness: 0.08, side: THREE.DoubleSide }));
  face.rotation.x = -0.38;
  face.position.set(0, 0.263, 0.032);
  face.userData.noShadow = true;
  g.add(face);
  return g;
};

const buildPortraitLibrary = () => {
  const g = new THREE.Group();
  g.add(setLibraryRoom().group);
  const easel = portraitEasel();
  easel.position.set(0.95, 0, -1.15);
  easel.rotation.y = -0.35;
  g.add(easel);
  const plaque = plaque122();
  plaque.position.set(0.05, LIBRARY_TABLE_TOP_Y + 0.28, -0.25);
  plaque.rotation.set(-0.14, 0.15, 0);
  g.add(plaque);
  const mirror = tableMirror();
  mirror.position.set(0.55, LIBRARY_TABLE_TOP_Y, 0.35);
  mirror.rotation.y = -0.7;
  g.add(mirror);
  const hero = heroHuman();
  hero.wrap.position.set(-0.7, 0, 1.5); // beside the table, never in it
  hero.wrap.rotation.y = 2.63; // facing the portrait
  g.add(hero.wrap);
  const update = (f: number, from: number, len: number) => {
    const t = f / 30;
    const p = clamp01((f - from) / Math.max(1, len));
    poseHuman(hero.ch, t, "idle");
    // the gaze travels: portrait first, then down to the small mirror —
    // the face in both is twenty-five
    const look = smooth((p - 0.3) / 0.45);
    hero.ch.headGroup.rotation.y = lerp(0, -0.6, look) + Math.sin(t * 0.7) * 0.02;
    hero.ch.headGroup.rotation.x = lerp(0.02, 0.24, look);
  };
  return { group: g, update };
};

// ---------------- S6: the city changes around the same corner ----------------
const buildModernCorner = () => {
  const g = new THREE.Group();
  g.add(setStreetCorner().group);
  // taller backdrop: the library school block + two colonial houses
  const school = sekolah({});
  school.position.set(-11.5, 0, -14);
  school.rotation.y = 0.25;
  g.add(school);
  const towerA = makeHouse({ colonial: true, seed: 8, windows: "lit" });
  towerA.scale.setScalar(1.35);
  towerA.position.set(9.2, 0, -7.2);
  g.add(towerA);
  const towerB = makeHouse({ colonial: true, seed: 11, windows: "mixed", bodyCol: "#b8c4c9" });
  towerB.scale.setScalar(1.25);
  towerB.position.set(-9.4, 0, -7.6);
  g.add(towerB);
  const tower = cellTower({ beaconOn: true, h: 13 });
  tower.group.position.set(12.5, 0, -10);
  g.add(tower.group);
  // modern street dressing: a second lamp, a traffic light, a parked car
  const lamp2 = streetLamp({ on: true });
  lamp2.group.position.set(-3.4, 0.04, 1.55);
  g.add(lamp2.group);
  const tl = trafficLight({ state: "green" });
  tl.group.position.set(3.6, 0, 3.0);
  tl.group.rotation.y = Math.PI;
  g.add(tl.group);
  const car = makeCar({ bodyCol: "#3f6fb5" });
  car.group.position.set(-3.4, 0.03, 4.55);
  g.add(car.group);
  // the hero, in modern clothes — same face, same hair, same man
  const hero = heroHuman({ shirtCol: 0x37474f, pantsCol: 0x23272e });
  hero.wrap.position.set(-2.4, 0.04, 1.05);
  g.add(hero.wrap);
  const update = (f: number, from: number, len: number) => {
    const t = f / 30;
    const p = clamp01((f - from) / Math.max(1, len));
    hero.wrap.position.x = heroWalkX(6, p);
    hero.wrap.rotation.y = Math.PI / 2; // walking +x along the sidewalk
    poseHuman(hero.ch, t * 1.15, "walk");
    tower.beacon.visible = Math.sin(t * 2.2) > -0.2;
  };
  return { group: g, update };
};

// ---------------- S7: he learns everything — the library, buried in books ----------------
const bookStack = (n: number, seed: number): THREE.Group => {
  const g = new THREE.Group();
  const rnd = prng(seed);
  const cols = [0x7a2230, 0x1f6e5e, 0x8a5f33, 0xc9a227, 0x44586e, 0x5a3d6e, 0x9a4a2a, 0x2e5e4e];
  for (let i = 0; i < n; i++) {
    const b = makeBook({ w: 0.42, h: 0.09, d: 0.3, coverCol: cols[Math.floor(rnd() * cols.length)] });
    b.position.set((rnd() - 0.5) * 0.03, 0.045 + i * 0.092, (rnd() - 0.5) * 0.03);
    b.rotation.y = (rnd() - 0.5) * 0.35;
    g.add(b);
  }
  return g;
};

const buildReadingLibrary = (wanita: PersonRig) => {
  const g = new THREE.Group();
  g.add(setLibraryRoom().group);
  // tall stacks of books on the table and the floor — a life of reading
  const onTable: [number, number, number][] = [[-0.95, 0.0, 4], [-0.5, 0.55, 3], [1.08, -0.05, 5]];
  onTable.forEach(([sx, sz, n]) => {
    const st = bookStack(n, 20 + sx * 10);
    st.position.set(sx, LIBRARY_TABLE_TOP_Y, sz);
    g.add(st);
  });
  const onFloor: [number, number, number][] = [[-2.0, 1.0, 7], [2.1, 0.8, 6], [1.9, -1.2, 5]];
  onFloor.forEach(([sx, sz, n]) => {
    const st = bookStack(n, 40 + sx * 10);
    st.position.set(sx, 0, sz);
    g.add(st);
  });
  // the hero, seated at the reading table with a book — the library's
  // own chair (seat ≈0.475), so the wrapper drops by 0.36
  const hero = heroHuman();
  hero.wrap.position.set(0.8, -0.36, 1.12);
  hero.wrap.rotation.y = Math.PI;
  g.add(hero.wrap);
  const held = makeBook({ w: 0.4, h: 0.07, d: 0.3, coverCol: 0x7a2230 });
  held.position.set(0, 1.02, 0.36);
  held.rotation.x = -0.5;
  hero.wrap.add(held);
  // wanita-b crosses behind the table with an armful of books
  const armful = new THREE.Group();
  [0, 1, 2].forEach((i) => {
    const b = makeBook({ w: 0.38, h: 0.08, d: 0.28, coverCol: [0x1f6e5e, 0xc9a227, 0x44586e][i] });
    b.position.set(0, i * 0.085, 0);
    b.rotation.y = (i - 1) * 0.14;
    armful.add(b);
  });
  armful.position.set(0, 1.0, 0.3);
  wanita.group.add(armful);
  wanita.group.position.set(-2.9, 0, -1.35);
  wanita.group.rotation.y = Math.PI / 2;
  g.add(wanita.group);
  const update = (f: number, from: number, len: number) => {
    const t = f / 30;
    const p = clamp01((f - from) / Math.max(1, len));
    poseSeated(hero.ch, t, "book");
    wanita.group.position.x = lerp(-2.9, 3.1, p);
    wanita.update(t);
  };
  return { group: g, update };
};

// ---------------- S8: the legend — whispers on the same corner ----------------
const buildLegendCorner = () => {
  const g = new THREE.Group();
  g.add(setStreetCorner().group);
  const hero = heroHuman();
  hero.wrap.position.set(-2.6, 0.04, 1.3);
  g.add(hero.wrap);
  // whispering pairs along the sidewalk + one who points
  const crowd: { fig: FigureRig; phase: number }[] = [];
  const pairDefs: [number, number, number, string, "stand" | "listen" | "point"][] = [
    [-1.55, 0.45, 1.2, "#8a5f33", "listen"],
    [-1.12, 0.18, -1.9, "#51606e", "listen"],
    [-0.5, 0.15, -2.2, "#2e6e4e", "stand"],
    [-0.12, 0.5, 0.9, "#b03a30", "listen"],
    [0.8, 0.4, 0.25, "#c9a227", "point"],
    [2.25, 0.35, 2.6, "#44586e", "listen"],
    [2.62, 0.12, -0.8, "#6e4a3a", "stand"],
  ];
  pairDefs.forEach(([fx, fz, ry, col, pose], i) => {
    const fig = makeFigure({ pose, shirt: col, seed: i * 7 + 2, height: 1.66 + (i % 4) * 0.04 });
    fig.group.position.set(fx, 0.04, fz);
    fig.group.rotation.y = ry;
    g.add(fig.group);
    crowd.push({ fig, phase: i * 1.3 });
  });
  const update = (f: number, from: number, len: number) => {
    const t = f / 30;
    const p = clamp01((f - from) / Math.max(1, len));
    hero.wrap.position.x = heroWalkX(8, p);
    hero.wrap.rotation.y = Math.PI / 2;
    poseHuman(hero.ch, t * 1.15, "walk");
    swayFigures(crowd, t);
  };
  return { group: g, update };
};

// ---------------- S9: the punishment — dusk rain, one chair, one lamp ----------------
const buildRainRoom = () => {
  const g = new THREE.Group();
  g.add(setLivingRoom().group);
  // photos only on the right of the wall — the left stretch is the
  // window's (the full six-frame wall is S4's beat)
  photoWall().forEach((fr) => { if (fr.position.x > 0) g.add(fr); });
  // a dusk window on the back wall's left stretch (hand-rolled: the
  // library living room has none) — cold blue glass, rain running
  // down it; this room instance hangs photos only on the right
  const winG = new THREE.Group();
  winG.position.set(-1.55, 0, -3.14);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5),
    std(0x2c4258, 0.12, 0.4));
  glass.position.set(0, 1.75, 0);
  glass.userData.noShadow = true;
  winG.add(glass);
  winG.add(box(1.62, 0.07, 0.05, WOOD_DARK, 0, 2.53, 0.02));
  winG.add(box(1.62, 0.07, 0.05, WOOD_DARK, 0, 0.97, 0.02));
  winG.add(box(0.07, 1.62, 0.05, WOOD_DARK, -0.79, 1.75, 0.02));
  winG.add(box(0.07, 1.62, 0.05, WOOD_DARK, 0.79, 1.75, 0.02));
  winG.add(box(0.045, 1.5, 0.04, WOOD_DARK, 0, 1.75, 0.02));
  winG.add(box(1.5, 0.045, 0.04, WOOD_DARK, 0, 1.75, 0.02));
  g.add(winG);
  // the rain: 70 streaks looping down the glass, seeded
  const RAIN = 70;
  const rainGeo = new THREE.BufferGeometry();
  const rainPos = new Float32Array(RAIN * 2 * 3);
  rainGeo.setAttribute("position", new THREE.BufferAttribute(rainPos, 3));
  const rain = new THREE.LineSegments(rainGeo,
    new THREE.LineBasicMaterial({ color: 0x9fc3e8, transparent: true, opacity: 0.55 }));
  rain.frustumCulled = false;
  rain.userData.noShadow = true;
  rain.position.set(-1.55, 0, -3.06);
  g.add(rain);
  const rainSeed = prng(777);
  const drops = Array.from({ length: RAIN }, () => ({
    x: (rainSeed() - 0.5) * 1.4, y0: rainSeed() * 1.5, speed: 0.55 + rainSeed() * 0.8, len: 0.07 + rainSeed() * 0.06,
  }));
  // one wooden chair, deep in the room past the coffee table (the
  // sofa owns the near side — a chair there hides behind its back)
  const chair = new THREE.Group();
  chair.position.set(0, 0, -1.35);
  chair.add(box(0.48, 0.05, 0.46, WOOD, 0, 0.46, 0));
  chair.add(box(0.48, 0.55, 0.05, WOOD, 0, 0.76, -0.21));
  [[-0.2, -0.19], [0.2, -0.19], [-0.2, 0.19], [0.2, 0.19]].forEach(([lx, lz]) =>
    chair.add(box(0.045, 0.46, 0.045, WOOD_DARK, lx, 0.23, lz)));
  g.add(chair);
  // the hero, seated, still — hands in his lap
  const hero = heroHuman();
  hero.wrap.position.set(0.95, -0.36, -1.35);
  g.add(hero.wrap);
  // the one warm lamp on a side table + its light against the cold
  g.add(box(0.45, 0.55, 0.45, WOOD_DARK, 0.2, 0.275, -1.3));
  const lamp = oilLamp({ on: true, scale: 1.15 });
  lamp.position.set(0.2, 0.55, -1.3);
  g.add(lamp);
  const lampGlow = makeHalo(0xffb060, 1.6, 0.5);
  lampGlow.position.set(0.2, 0.9, -1.3);
  g.add(lampGlow);
  const warm = new THREE.PointLight(0xffa050, 11, 8, 2);
  warm.position.set(0.2, 1.0, -1.3);
  g.add(warm);
  const cold = new THREE.PointLight(0x5a7ac9, 7, 9, 2);
  cold.position.set(-1.55, 1.8, -2.5);
  g.add(cold);
  const update = (f: number) => {
    const t = f / 30;
    poseSeated(hero.ch, t, "lap");
    drops.forEach((d, i) => {
      const y = 1.0 + ((d.y0 + t * d.speed) % 1.5);
      const o = i * 6;
      rainPos[o] = d.x; rainPos[o + 1] = y; rainPos[o + 2] = 0;
      rainPos[o + 3] = d.x; rainPos[o + 4] = y - d.len; rainPos[o + 5] = 0;
    });
    (rainGeo.getAttribute("position") as THREE.BufferAttribute).needsUpdate = true;
    (lampGlow.material as THREE.SpriteMaterial).opacity = 0.44 + Math.sin(t * 9.3) * 0.05;
    warm.intensity = 11 + Math.sin(t * 9.3) * 0.7;
  };
  return { group: g, update };
};

// ---------------- S10: the button — one press to age again ----------------
const buildButtonStage = () => {
  const g = new THREE.Group();
  const floor = new THREE.Mesh(new THREE.CircleGeometry(30, 40), std(0x1a1512, 0.95, 0));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  g.add(floor);
  // the pedestal
  const ped = cyl(0.42, 0.58, 0.9, std(0x2e2a26, 0.6, 0.2), 28);
  ped.position.y = 0.45;
  g.add(ped);
  const cap = cyl(0.5, 0.5, 0.07, std(0x3d3833, 0.5, 0.3), 28);
  cap.position.y = 0.93;
  g.add(cap);
  // THE BUTTON: red, glowing, waiting under its glass dome
  const btnBase = cyl(0.2, 0.23, 0.06, std(0x14120f, 0.4, 0.5), 24);
  btnBase.position.y = 0.99;
  g.add(btnBase);
  const btnMat = std(0x8a1408, 0.35, 0.1, { emissive: 0xff2413, emissiveIntensity: 1.6 });
  const button = cyl(0.13, 0.15, 0.07, btnMat, 24);
  button.position.y = 1.05;
  button.userData.noShadow = true;
  g.add(button);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.34, 28, 18, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0xd8e4ea, transparent: true, opacity: 0.2, roughness: 0.05, metalness: 0.1, side: THREE.DoubleSide }));
  dome.position.y = 0.97;
  dome.userData.noShadow = true;
  g.add(dome);
  const btnGlow = makeHalo(0xff3520, 1.1, 0.5);
  btnGlow.position.set(0, 1.12, 0);
  g.add(btnGlow);
  const red = new THREE.PointLight(0xff2a1a, 6, 5.5, 2);
  red.position.set(0, 1.35, 0);
  g.add(red);
  // the hero beside it, his hand hovering — trembling, not pressing
  const hero = heroHuman();
  hero.wrap.position.set(0.72, 0, 0.85);
  hero.wrap.rotation.y = -2.44;
  g.add(hero.wrap);
  const update = (f: number) => {
    const t = f / 30;
    poseHuman(hero.ch, t, "idle");
    hero.ch.leftArmPivot.rotation.set(-1.02 + Math.sin(t * 31) * 0.012, 0, 0.12);
    hero.ch.leftForePivot.rotation.set(-0.18 + Math.sin(t * 27 + 1) * 0.02, 0, 0);
    hero.ch.headGroup.rotation.x = 0.3; // looking down at the button
    const pulse = 1.6 + Math.sin(t * 2.4) * 0.7;
    btnMat.emissiveIntensity = pulse;
    (btnGlow.material as THREE.SpriteMaterial).opacity = 0.38 + Math.sin(t * 2.4) * 0.14;
    red.intensity = 5 + Math.sin(t * 2.4) * 1.6;
  };
  return { group: g, update };
};

// ---------------- S11: frozen time — the hourglass ----------------
const buildHourglassStage = () => {
  const g = new THREE.Group();
  const floor = new THREE.Mesh(new THREE.CircleGeometry(26, 40), std(0x2e2115, 0.95, 0));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  g.add(floor);
  const halo = makeHalo(0xffbe78, 3.4, 0.26);
  halo.position.set(0, 1.7, -1.7);
  g.add(halo);
  const tbl = table({ w: 1.7, d: 1.1 });
  g.add(tbl);
  // two books beside it — everything he has read, waiting too
  const b1 = makeBook({ coverCol: 0x1f6e5e });
  b1.position.set(0.62, 0.865, 0.18);
  b1.rotation.y = 0.4;
  g.add(b1);
  const b2 = makeBook({ coverCol: 0x7a2230 });
  b2.position.set(0.6, 0.865, -0.22);
  b2.rotation.y = -0.2;
  g.add(b2);
  // THE HOURGLASS (hand-rolled — the library has none), base at table top
  const hg = new THREE.Group();
  hg.position.set(-0.15, 0.78, 0);
  g.add(hg);
  const baseDisc = cyl(0.36, 0.39, 0.05, WOOD_DARK, 28);
  baseDisc.position.y = 0.025;
  hg.add(baseDisc);
  const topDisc = cyl(0.36, 0.39, 0.05, WOOD_DARK, 28);
  topDisc.position.y = 1.375;
  hg.add(topDisc);
  [90, 210, 330].forEach((deg) => {
    const a = (deg * Math.PI) / 180;
    const post = cyl(0.028, 0.028, 1.3, WOOD, 10);
    post.position.set(Math.cos(a) * 0.3, 0.7, Math.sin(a) * 0.3);
    hg.add(post);
  });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xd8ecf2, transparent: true, opacity: 0.26, roughness: 0.08, metalness: 0.1 });
  const bulbGeo = new THREE.SphereGeometry(0.2, 20, 14);
  const bulbBot = new THREE.Mesh(bulbGeo, glassMat);
  bulbBot.position.y = 0.4;
  bulbBot.scale.y = 1.5;
  bulbBot.userData.noShadow = true;
  const bulbTop = new THREE.Mesh(bulbGeo, glassMat);
  bulbTop.position.y = 1.0;
  bulbTop.scale.y = 1.5;
  bulbTop.userData.noShadow = true;
  const neck = cyl(0.032, 0.032, 0.16, glassMat, 12);
  neck.position.y = 0.7;
  neck.userData.noShadow = true;
  hg.add(bulbBot, bulbTop, neck);
  // the sand: a shrinking cone above, a growing cone below, a stream
  const sandTop = new THREE.Mesh(new THREE.ConeGeometry(0.115, 0.17, 14), SAND);
  sandTop.rotation.x = Math.PI;
  const sandBot = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.18, 14), SAND);
  const stream = cyl(0.007, 0.007, 0.17, SAND, 6);
  stream.position.y = 0.7;
  stream.userData.noShadow = true;
  hg.add(sandTop, sandBot, stream);
  // …and the last grains, hanging in the neck, going nowhere
  const grains: THREE.Mesh[] = [];
  const grnd = prng(31);
  for (let i = 0; i < 5; i++) {
    const gr = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 6), SAND);
    gr.position.set((grnd() - 0.5) * 0.016, 0.63 + i * 0.035, (grnd() - 0.5) * 0.016);
    gr.userData.noShadow = true;
    gr.visible = false;
    grains.push(gr);
    hg.add(gr);
  }
  const update = (f: number, from: number, len: number) => {
    const p = clamp01((f - from) / Math.max(1, len));
    const flow = clamp01(p / 0.6); // sand runs for the first 60%…
    const topS = 1 - 0.8 * flow;
    sandTop.scale.set(topS, topS, topS);
    sandTop.position.y = 0.88 - (1 - topS) * 0.05;
    const botS = 0.25 + 0.75 * flow;
    sandBot.scale.set(0.45 + 0.55 * flow, botS, 0.45 + 0.55 * flow);
    sandBot.position.y = 0.1 + 0.09 * botS;
    stream.visible = p < 0.6;
    grains.forEach((gr) => { gr.visible = p >= 0.6; }); // …then time stops
  };
  return { group: g, update };
};

// ---------------- S12: the choice — sunrise on the same corner ----------------
const buildSunriseCorner = (wanita: PersonRig) => {
  const g = new THREE.Group();
  g.add(setStreetCorner().group);
  const hero = heroHuman();
  hero.wrap.position.set(-2.3, 0.04, 1.35);
  g.add(hero.wrap);
  wanita.group.position.set(0.95, 0.04, 0.95);
  wanita.group.rotation.y = -0.5;
  g.add(wanita.group);
  // a morning crowd, going about one ordinary day
  const crowd: { fig: FigureRig; phase: number }[] = [];
  const defs: [number, number, number, string, "stand" | "listen" | "walk"][] = [
    [-1.15, 0.3, 1.4, "#b03a30", "walk"],
    [-0.45, 2.3, -0.4, "#2e6e4e", "stand"],
    [0.5, 0.25, -1.8, "#c9a227", "listen"],
    [1.4, 2.35, 0.6, "#44586e", "stand"],
    [-1.75, 1.95, 2.2, "#7a4a8a", "walk"],
  ];
  defs.forEach(([fx, fz, ry, col, pose], i) => {
    const fig = makeFigure({ pose, shirt: col, seed: i * 5 + 3, height: 1.66 + (i % 3) * 0.05 });
    fig.group.position.set(fx, 0.04, fz);
    fig.group.rotation.y = ry;
    g.add(fig.group);
    crowd.push({ fig, phase: i * 1.9 });
  });
  const update = (f: number, from: number, len: number) => {
    const t = f / 30;
    const p = clamp01((f - from) / Math.max(1, len));
    hero.wrap.position.x = heroWalkX(12, p);
    hero.wrap.rotation.y = Math.PI / 2;
    poseHuman(hero.ch, t * 1.15, "walk");
    wanita.update(t);
    swayFigures(crowd, t);
  };
  return { group: g, update };
};

// ---------------- assembly ----------------
export type ImmortalCast = {
  wanitaS2: PersonRig;
  wanitaS7: PersonRig;
  wanitaS12: PersonRig;
};

export const buildWorld = (cast: ImmortalCast) => {
  const group = new THREE.Group();
  const shots = [
    buildMirrorRoom(),
    buildPartyRoom(cast.wanitaS2),
    buildAgedCorner(),
    buildEmptyingRoom(),
    buildPortraitLibrary(),
    buildModernCorner(),
    buildReadingLibrary(cast.wanitaS7),
    buildLegendCorner(),
    buildRainRoom(),
    buildButtonStage(),
    buildHourglassStage(),
    buildSunriseCorner(cast.wanitaS12),
  ];
  shots.forEach((s) => group.add(s.group));
  const update = (f: number) => {
    const s = shotAt(f);
    shots.forEach((sh, i) => { sh.group.visible = i === s.id - 1; });
    const active = shots[s.id - 1] as { update: (f: number, from: number, len: number) => void };
    active.update(f, s.from, s.to - s.from);
  };
  return { group, update };
};
