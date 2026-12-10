import * as THREE from 'three';
import {
  PALETTE,
  makeMat,
  roundedBox,
  contactShadow,
  makeLabelPlate,
  makeHero
} from './kit.js';

const TOTAL = 56.96;
const _urlParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
const TOFF = _urlParams && _urlParams.has('toff') ? parseFloat(_urlParams.get('toff')) || 0 : 0;
const SET_X = { A: 0, B: 120, C: 240, D: 360 };

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;
const invLerp = (a, b, v) => clamp((v - a) / (b - a || 1e-6), 0, 1);
const ss = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0 || 1e-6), 0, 1);
  return t * t * (3 - 2 * t);
};

function addMesh(parent, geo, mat, pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1]) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(pos[0], pos[1], pos[2]);
  m.rotation.set(rot[0], rot[1], rot[2]);
  m.scale.set(scale[0], scale[1], scale[2]);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function makeSimpleTree(rng, trunkH = 1.9, foliageScale = 1.0, leafColor = '#8FA88B') {
  const g = new THREE.Group();
  const trunkMat = makeMat('matte', '#5E4230');
  const leafMat = makeMat('matte', leafColor);
  addMesh(g, new THREE.CylinderGeometry(0.11, 0.17, trunkH, 20), trunkMat, [0, trunkH * 0.5, 0]);
  const c1 = addMesh(g, new THREE.SphereGeometry(0.78 * foliageScale, 24, 20), leafMat, [0, trunkH + 0.35 * foliageScale, 0]);
  const c2 = addMesh(g, new THREE.SphereGeometry(0.62 * foliageScale, 24, 20), leafMat, [0.42 * foliageScale, trunkH + 0.12 * foliageScale, 0.25 * foliageScale]);
  const c3 = addMesh(g, new THREE.SphereGeometry(0.58 * foliageScale, 24, 20), leafMat, [-0.38 * foliageScale, trunkH + 0.16 * foliageScale, -0.22 * foliageScale]);
  c1.rotation.y = rng() * Math.PI;
  c2.rotation.y = rng() * Math.PI;
  c3.rotation.y = rng() * Math.PI;
  const sh = contactShadow(1.9 * foliageScale, 0.28);
  sh.position.y = 0.005;
  g.add(sh);
  return g;
}

function makeFishMesh(silverMat, finMat) {
  const fg = new THREE.Group();
  const body = addMesh(fg, new THREE.CapsuleGeometry(0.055, 0.22, 16, 24), silverMat, [0, 0, 0], [0, 0, Math.PI * 0.5], [1, 1, 0.58]);
  body.castShadow = true;
  const tailGeo = new THREE.ConeGeometry(0.075, 0.13, 20);
  addMesh(fg, tailGeo, finMat, [-0.18, 0, 0], [0, 0, -Math.PI * 0.5], [1, 1, 0.35]);
  const dorsal = addMesh(fg, new THREE.ConeGeometry(0.035, 0.08, 20), finMat, [0.02, 0.055, 0], [0, 0, 0.25], [1, 1, 0.3]);
  dorsal.castShadow = false;
  return fg;
}

function makeLogBundle(woodMat, barkMat, ropeMat) {
  const bg = new THREE.Group();
  const offs = [
    [0, 0.04, 0],
    [0.055, 0.04, 0.04],
    [0.028, 0.088, 0.02]
  ];
  offs.forEach(([ox, oy, oz]) => {
    addMesh(bg, new THREE.CylinderGeometry(0.036, 0.038, 0.38, 20), barkMat, [ox, oy, oz], [0, 0, Math.PI * 0.5]);
    addMesh(bg, new THREE.CylinderGeometry(0.031, 0.031, 0.384, 20), woodMat, [ox, oy, oz], [0, 0, Math.PI * 0.5]);
  });
  addMesh(bg, new THREE.TorusGeometry(0.068, 0.011, 16, 24), ropeMat, [0.03, 0.055, 0.02], [0, Math.PI * 0.5, 0]);
  return bg;
}

export function buildScene() {
  const rng = mulberry32(20261210);
  const group = new THREE.Group();

  const refs = {
    hero: null,
    sellerA: null,
    chickens: [],
    steamA: [],
    scaleArmA: null,
    eggBasket: null,
    goodsA: {
      eggBasket: null,
      fishProp: null,
      logProp: null,
      riceBowl: null
    },
    boardTiles: null,
    flipIdx: [],
    dustB: [],
    lampsB: [],
    physicsReport: {}
  };

  if (typeof window !== 'undefined') {
    window.__physicsReport = refs.physicsReport;
  }

  // Strip tanah penghubung antar-set + pohon penanda jalan tiap 15 m
  const stripMat = makeMat('matte', '#B5A68E');
  const roadEdgeMat = makeMat('matte', '#9B8B72');
  const stripMesh = addMesh(group, roundedBox(500, 0.04, 26, 0.01, 2), stripMat, [180, -0.02, 0]);
  stripMesh.castShadow = false;
  addMesh(group, roundedBox(500, 0.02, 2.6, 0.005, 2), roadEdgeMat, [180, -0.008, 4.2]);

  for (let x = -15; x <= 390; x += 15) {
    const nearSet =
      Math.abs(x - SET_X.A) < 8.5 ||
      Math.abs(x - SET_X.B) < 8.5 ||
      Math.abs(x - SET_X.C) < 8.5 ||
      Math.abs(x - SET_X.D) < 8.5;
    if (nearSet) continue;
    const tLeft = makeSimpleTree(rng, 1.8 + rng() * 0.5, 0.85 + rng() * 0.3, rng() > 0.4 ? '#8FA88B' : '#7E987A');
    tLeft.position.set(x, 0, -5.8 - rng() * 2.2);
    group.add(tLeft);

    const tRight = makeSimpleTree(rng, 1.7 + rng() * 0.5, 0.8 + rng() * 0.25, '#8FA88B');
    tRight.position.set(x + 7.5, 0, 5.8 + rng() * 1.8);
    group.add(tRight);
  }

  // Grup set utama
  const gA = new THREE.Group();
  gA.position.set(SET_X.A, 0, 0);
  group.add(gA);

  const gB = new THREE.Group();
  gB.position.set(SET_X.B, 0, 0);
  group.add(gB);

  const gC = new THREE.Group();
  gC.position.set(SET_X.C, 0, 0);
  group.add(gC);

  const gD = new THREE.Group();
  gD.position.set(SET_X.D, 0, 0);
  group.add(gD);

  // =========================================================================
  // SET A: PASAR BARTER PAGI (x = 0)
  // =========================================================================
  const floorAMat = makeMat('matte', '#A68868');
  const plankAMat = makeMat('matte', '#8F6A4A');
  const woodLightMat = makeMat('matte', '#B58963');
  const woodDarkMat = makeMat('matte', '#6E4C34');
  const creamMat = makeMat('matte', PALETTE.cream);
  const sageMat = makeMat('matte', PALETTE.sage);
  const terracottaMat = makeMat('matte', PALETTE.heroShirt);
  const ochreMat = makeMat('matte', '#D68945');
  const plumMat = makeMat('matte', '#7D5A78');
  const iceMat = makeMat('glass', '#DCEAF2');
  const silverFishMat = makeMat('metal', '#8EA5B8');
  const finFishMat = makeMat('matte', '#60788D');
  const brassMat = makeMat('metal', '#C49A45');
  const ropeMat = makeMat('matte', '#C7B089');
  const roofMat = makeMat('matte', '#7A4F38');

  // Lantai tanah-papan pasar 14 x 10 m
  const floorA = addMesh(gA, roundedBox(14, 0.06, 10, 0.02, 3), floorAMat, [0, -0.03, 0]);
  floorA.castShadow = false;
  for (let i = -5; i <= 5; i++) {
    const p = addMesh(gA, roundedBox(13.2, 0.015, 0.34, 0.006, 2), plankAMat, [0, 0.004, i * 0.85]);
    p.castShadow = false;
  }

  // 1. Warung Nasi di (1.6, 0, -1.6)
  const warungG = new THREE.Group();
  warungG.position.set(1.6, 0, -1.6);
  gA.add(warungG);
  addMesh(warungG, roundedBox(2.2, 1.05, 0.8, 0.04, 4), plankAMat, [0, 0.525, 0]);
  addMesh(warungG, roundedBox(2.32, 0.07, 0.92, 0.025, 3), woodLightMat, [0, 1.06, 0]);
  // Tiang & atap tenda kain sage miring
  const poleCoords = [
    [-1.02, 1.15, -0.34],
    [1.02, 1.15, -0.34],
    [-1.02, 1.02, 0.34],
    [1.02, 1.02, 0.34]
  ];
  poleCoords.forEach(([px, ph, pz]) => {
    addMesh(warungG, new THREE.CylinderGeometry(0.035, 0.04, ph, 20), woodDarkMat, [px, 1.05 + ph * 0.5, pz]);
  });
  addMesh(warungG, roundedBox(2.45, 0.05, 1.18, 0.02, 3), sageMat, [0, 2.16, 0.02], [0.18, 0, 0]);
  // Valance lipatan depan tenda
  for (let k = -3; k <= 3; k++) {
    addMesh(warungG, roundedBox(0.32, 0.14, 0.04, 0.015, 2), k % 2 === 0 ? sageMat : creamMat, [k * 0.33, 2.02, 0.58]);
  }
  // Baskom lebar + gunung nasi cream
  addMesh(warungG, new THREE.CylinderGeometry(0.34, 0.24, 0.14, 28), woodDarkMat, [-0.35, 1.16, 0.05]);
  addMesh(warungG, new THREE.SphereGeometry(0.31, 28, 22, 0, Math.PI * 2, 0, Math.PI * 0.52), creamMat, [-0.35, 1.19, 0.05]);
  // Mangkuk-mangkuk kecil di konter
  for (let b = 0; b < 4; b++) {
    addMesh(warungG, new THREE.CylinderGeometry(0.11, 0.07, 0.08, 24), creamMat, [0.35 + (b % 2) * 0.26, 1.13 + Math.floor(b / 2) * 0.065, -0.08 + (b % 2) * 0.18]);
  }
  const plateNasi = makeLabelPlate('NASI', { w: 0.62, h: 0.24, bg: PALETTE.cream, ink: PALETTE.labelInk });
  plateNasi.position.set(0, 0.62, 0.415);
  warungG.add(plateNasi);

  // Kepulan uap nasi (8 sprite plane transparan kecil)
  const steamTexCanvas = document.createElement('canvas');
  steamTexCanvas.width = 64;
  steamTexCanvas.height = 64;
  const sctx = steamTexCanvas.getContext('2d');
  const sgrad = sctx.createRadialGradient(32, 32, 4, 32, 32, 30);
  sgrad.addColorStop(0, 'rgba(255,252,245,0.75)');
  sgrad.addColorStop(1, 'rgba(255,252,245,0)');
  sctx.fillStyle = sgrad;
  sctx.fillRect(0, 0, 64, 64);
  const steamTex = new THREE.CanvasTexture(steamTexCanvas);

  for (let i = 0; i < 8; i++) {
    const sMat = new THREE.SpriteMaterial({ map: steamTex, transparent: true, opacity: 0.55, depthWrite: false });
    const sp = new THREE.Sprite(sMat);
    sp.position.set(1.25 + Math.cos(i) * 0.1, 1.48 + i * 0.09, -1.55 + Math.sin(i) * 0.1);
    sp.scale.set(0.22, 0.22, 1);
    gA.add(sp);
    refs.steamA.push(sp);
  }

  // 2. Lapak Sayur di (-2.4, 0, -1.4)
  const sayurG = new THREE.Group();
  sayurG.position.set(-2.4, 0, -1.4);
  gA.add(sayurG);
  addMesh(sayurG, roundedBox(1.35, 0.78, 0.76, 0.035, 3), woodLightMat, [0, 0.39, 0]);
  addMesh(sayurG, roundedBox(1.44, 0.06, 0.84, 0.02, 3), plankAMat, [0, 0.8, 0]);
  // 3 bakul kayu dangkal + tumpukan bola sayur
  const vegColors = [sageMat, ochreMat, plumMat];
  [-0.42, 0, 0.42].forEach((bx, idx) => {
    addMesh(sayurG, new THREE.CylinderGeometry(0.2, 0.15, 0.09, 24), woodDarkMat, [bx, 0.87, 0]);
    for (let v = 0; v < 6; v++) {
      const ang = (v / 5) * Math.PI * 2;
      const rOff = v < 5 ? 0.09 : 0;
      const yOff = v < 5 ? 0.93 : 1.01;
      addMesh(
        sayurG,
        new THREE.SphereGeometry(0.068, 22, 20),
        vegColors[idx],
        [bx + Math.cos(ang) * rOff, yOff, Math.sin(ang) * rOff]
      );
    }
  });
  const plateSayur = makeLabelPlate('SAYUR', { w: 0.68, h: 0.24, bg: PALETTE.cream, ink: PALETTE.labelInk });
  plateSayur.position.set(0, 0.48, 0.395);
  sayurG.add(plateSayur);

  // 3. Lapak Ikan di (-2.5, 0, 1.5)
  const ikanG = new THREE.Group();
  ikanG.position.set(-2.5, 0, 1.5);
  gA.add(ikanG);
  addMesh(ikanG, roundedBox(1.36, 0.76, 0.76, 0.035, 3), plankAMat, [0, 0.38, 0]);
  addMesh(ikanG, roundedBox(1.44, 0.06, 0.84, 0.02, 3), woodLightMat, [0, 0.78, 0]);
  // Alas es roundedBox putih kebiruan
  addMesh(ikanG, roundedBox(1.16, 0.09, 0.58, 0.025, 3), iceMat, [0, 0.855, 0]);
  // 4 ikan di atas es
  const fishOffsets = [
    [-0.36, 0.93, -0.1, 0.22],
    [-0.12, 0.93, 0.11, -0.18],
    [0.14, 0.93, -0.09, 0.15],
    [0.37, 0.93, 0.09, -0.25]
  ];
  fishOffsets.forEach(([fx, fy, fz, fry]) => {
    const f = makeFishMesh(silverFishMat, finFishMat);
    f.position.set(fx, fy, fz);
    f.rotation.y = fry;
    ikanG.add(f);
  });
  const plateIkan = makeLabelPlate('IKAN', { w: 0.62, h: 0.24, bg: PALETTE.cream, ink: PALETTE.labelInk });
  plateIkan.position.set(0, 0.46, 0.395);
  ikanG.add(plateIkan);

  // 4. Lapak Kayu di (2.6, 0, 0.9)
  const kayuG = new THREE.Group();
  kayuG.position.set(2.6, 0, 0.9);
  gA.add(kayuG);
  addMesh(kayuG, roundedBox(1.1, 0.14, 0.86, 0.02, 3), woodDarkMat, [0, 0.07, 0]);
  // Tumpukan 9 batang kayu tersusun piramida (4 + 3 + 2)
  const rows = [
    { count: 4, y: 0.23, xStart: -0.3 },
    { count: 3, y: 0.39, xStart: -0.2 },
    { count: 2, y: 0.55, xStart: -0.1 }
  ];
  rows.forEach((row) => {
    for (let c = 0; c < row.count; c++) {
      const lx = row.xStart + c * 0.2;
      addMesh(kayuG, new THREE.CylinderGeometry(0.092, 0.095, 0.74, 22), woodDarkMat, [lx, row.y, 0], [Math.PI * 0.5, 0, 0]);
      addMesh(kayuG, new THREE.CylinderGeometry(0.078, 0.078, 0.746, 22), woodLightMat, [lx, row.y, 0], [Math.PI * 0.5, 0, 0]);
    }
  });
  const plateKayu = makeLabelPlate('KAYU', { w: 0.64, h: 0.24, bg: PALETTE.cream, ink: PALETTE.labelInk });
  plateKayu.position.set(0, 0.24, 0.45);
  kayuG.add(plateKayu);

  // 5. Timbangan gantung di (0.4, 0, -0.6)
  const scaleStandG = new THREE.Group();
  scaleStandG.position.set(0.4, 0, -0.6);
  gA.add(scaleStandG);
  addMesh(scaleStandG, roundedBox(0.36, 0.08, 0.36, 0.02, 3), woodDarkMat, [0, 0.04, 0]);
  addMesh(scaleStandG, new THREE.CylinderGeometry(0.025, 0.032, 1.38, 20), woodDarkMat, [0, 0.72, 0]);
  addMesh(scaleStandG, roundedBox(0.32, 0.04, 0.05, 0.015, 2), woodDarkMat, [0.12, 1.38, 0]);

  const scaleArmA = new THREE.Group();
  scaleArmA.position.set(0.24, 1.34, 0);
  scaleStandG.add(scaleArmA);
  refs.scaleArmA = scaleArmA;
  addMesh(scaleArmA, new THREE.CylinderGeometry(0.012, 0.012, 0.5, 20), brassMat, [0, 0, 0], [0, 0, Math.PI * 0.5]);
  [-0.24, 0.24].forEach((px) => {
    addMesh(scaleArmA, new THREE.CylinderGeometry(0.005, 0.005, 0.26, 20), ropeMat, [px, -0.13, 0]);
    addMesh(scaleArmA, new THREE.CylinderGeometry(0.095, 0.075, 0.022, 24), brassMat, [px, -0.26, 0]);
  });

  // 6. Properti tukar hero (goodsA)
  const eggBasket = new THREE.Group();
  eggBasket.position.set(-0.35, 0, 0.55);
  gA.add(eggBasket);
  addMesh(eggBasket, new THREE.CylinderGeometry(0.19, 0.14, 0.18, 24, 1, true), plankAMat, [0, 0.09, 0]);
  addMesh(eggBasket, new THREE.CylinderGeometry(0.14, 0.14, 0.02, 24), woodDarkMat, [0, 0.01, 0]);
  addMesh(eggBasket, new THREE.TorusGeometry(0.185, 0.014, 16, 28), woodDarkMat, [0, 0.18, 0], [Math.PI * 0.5, 0, 0]);
  // 10 telur bola cream kecil
  for (let e = 0; e < 10; e++) {
    const layer = e < 6 ? 0 : 1;
    const idx = layer === 0 ? e : e - 6;
    const totalInLayer = layer === 0 ? 6 : 4;
    const a = (idx / totalInLayer) * Math.PI * 2 + layer * 0.4;
    const rad = layer === 0 ? 0.085 : 0.048;
    const ey = layer === 0 ? 0.11 : 0.165;
    addMesh(eggBasket, new THREE.SphereGeometry(0.036, 22, 20), creamMat, [Math.cos(a) * rad, ey, Math.sin(a) * rad], [0, 0, 0], [0.88, 1.18, 0.88]);
  }
  const plateTelur = makeLabelPlate('TELUR', { w: 0.42, h: 0.17, bg: PALETTE.cream, ink: PALETTE.labelInk });
  plateTelur.position.set(0, 0.09, 0.185);
  eggBasket.add(plateTelur);

  const fishProp = makeFishMesh(silverFishMat, finFishMat);
  fishProp.position.set(-2.1, 0.93, 1.5);
  fishProp.visible = false;
  gA.add(fishProp);

  const logProp = makeLogBundle(woodLightMat, woodDarkMat, ropeMat);
  logProp.position.set(2.2, 0.25, 0.9);
  logProp.visible = false;
  gA.add(logProp);

  const riceBowl = new THREE.Group();
  addMesh(riceBowl, new THREE.CylinderGeometry(0.14, 0.09, 0.09, 24), terracottaMat, [0, 0.045, 0]);
  addMesh(riceBowl, new THREE.SphereGeometry(0.125, 24, 20, 0, Math.PI * 2, 0, Math.PI * 0.5), creamMat, [0, 0.075, 0]);
  riceBowl.position.set(1.3, 1.12, -1.4);
  riceBowl.visible = false;
  gA.add(riceBowl);

  refs.eggBasket = eggBasket;
  refs.goodsA = { eggBasket, fishProp, logProp, riceBowl };

  // 7. Latar belakang Set A: 3 rumah sederhana di z=-4.5 x=-4 / 0.5 / 4.5
  [-4, 0.5, 4.5].forEach((hx, idx) => {
    const houseG = new THREE.Group();
    houseG.position.set(hx, 0, -4.5);
    gA.add(houseG);
    const hw = idx === 1 ? 2.6 : 2.2;
    const hh = idx === 1 ? 2.1 : 1.85;
    addMesh(houseG, roundedBox(hw, hh, 2.0, 0.04, 3), creamMat, [0, hh * 0.5, 0]);
    // Atap segitiga kayu
    const roofGeo = new THREE.ConeGeometry(hw * 0.78, 1.05, 4);
    addMesh(houseG, roofGeo, roofMat, [0, hh + 0.5, 0], [0, Math.PI * 0.25, 0], [1.15, 1, 0.95]);
    // Pintu & jendela
    addMesh(houseG, roundedBox(0.55, 1.15, 0.06, 0.02, 2), woodDarkMat, [0, 0.575, 1.01]);
    addMesh(houseG, roundedBox(0.45, 0.45, 0.06, 0.02, 2), plankAMat, [0.68, 1.1, 1.01]);
  });

  // 4 pohon tepi pasar + semak bola kecil
  [
    [-5.8, -3.2, 1.05],
    [5.9, -2.8, 1.1],
    [-5.6, 3.1, 0.95],
    [5.7, 3.3, 1.0]
  ].forEach(([tx, tz, sc]) => {
    const tree = makeSimpleTree(rng, 1.9, sc, PALETTE.sage);
    tree.position.set(tx, 0, tz);
    gA.add(tree);
  });

  [
    [-4.6, -2.6, 0.34],
    [-4.2, -2.9, 0.26],
    [4.8, -2.4, 0.32],
    [-4.5, 2.7, 0.3],
    [4.9, 2.5, 0.35],
    [0.2, -3.5, 0.28]
  ].forEach(([bx, bz, br]) => {
    addMesh(gA, new THREE.SphereGeometry(br, 22, 20), sageMat, [bx, br * 0.78, bz]);
  });

  // Minimal 12 item dressing interior pasar (peti kayu, kendi terracotta, karung goni, bangku, payung)
  const dressingSpecs = [
    { type: 'crate', pos: [-1.45, 0.2, -1.6], rot: 0.2, col: plankAMat },
    { type: 'crate', pos: [-1.45, 0.56, -1.6], rot: -0.15, col: woodLightMat },
    { type: 'jar', pos: [0.35, 0, -1.85], rot: 0, col: terracottaMat },
    { type: 'jar', pos: [0.12, 0, -1.72], rot: 0.4, col: ochreMat },
    { type: 'sack', pos: [-3.35, 0.24, -1.1], rot: 0.3, col: ropeMat },
    { type: 'sack', pos: [-3.3, 0.24, -1.55], rot: -0.2, col: creamMat },
    { type: 'crate', pos: [-3.4, 0.2, 1.3], rot: 0.1, col: woodDarkMat },
    { type: 'jar', pos: [3.35, 0, 0.55], rot: 0, col: terracottaMat },
    { type: 'stool', pos: [2.45, 0, -2.2], rot: 0.3, col: woodDarkMat },
    { type: 'crate', pos: [3.15, 0.2, -1.35], rot: -0.25, col: plankAMat },
    { type: 'sack', pos: [1.95, 0.24, 1.55], rot: 0.5, col: ropeMat },
    { type: 'jar', pos: [-1.6, 0, 1.85], rot: 0.2, col: plumMat },
    { type: 'crate', pos: [-0.95, 0.18, -2.35], rot: 0.12, col: woodLightMat },
    { type: 'stool', pos: [-1.95, 0, -0.55], rot: -0.4, col: plankAMat }
  ];
  dressingSpecs.forEach((d) => {
    if (d.type === 'crate') {
      addMesh(gA, roundedBox(0.44, 0.38, 0.44, 0.02, 2), d.col, d.pos, [0, d.rot, 0]);
    } else if (d.type === 'jar') {
      addMesh(gA, new THREE.CylinderGeometry(0.11, 0.15, 0.34, 24), d.col, [d.pos[0], 0.17, d.pos[2]], [0, d.rot, 0]);
      addMesh(gA, new THREE.TorusGeometry(0.11, 0.018, 16, 24), d.col, [d.pos[0], 0.34, d.pos[2]], [Math.PI * 0.5, 0, 0]);
    } else if (d.type === 'sack') {
      addMesh(gA, new THREE.SphereGeometry(0.24, 22, 20), makeMat('cloth', '#B99B6B'), [d.pos[0], 0.17, d.pos[2]], [0, d.rot, 0], [1.18, 0.78, 1.0]);
    } else if (d.type === 'stool') {
      addMesh(gA, roundedBox(0.38, 0.34, 0.38, 0.02, 2), d.col, [d.pos[0], 0.17, d.pos[2]], [0, d.rot, 0]);
    }
  });

  // Dua ayam prosedural di (-1.2, 0, 2.2) dan (3.1, 0, 2.6)
  const chickenPositions = [
    [-1.2, 0, 2.2, 0.6],
    [3.1, 0, 2.6, -2.1]
  ];
  chickenPositions.forEach(([cx, cy, cz, cry]) => {
    const cg = new THREE.Group();
    cg.position.set(cx, cy, cz);
    cg.rotation.y = cry;
    gA.add(cg);

    const pivot = new THREE.Group();
    pivot.position.set(0, 0.16, 0);
    cg.add(pivot);

    addMesh(pivot, new THREE.SphereGeometry(0.13, 22, 20), creamMat, [0, 0.02, 0], [0, 0, 0], [0.85, 0.95, 1.2]);
    addMesh(pivot, new THREE.SphereGeometry(0.072, 20, 20), creamMat, [0, 0.13, 0.11]);
    // Paruh kerucut oranye + jengger merah
    addMesh(pivot, new THREE.ConeGeometry(0.024, 0.065, 20), ochreMat, [0, 0.125, 0.195], [Math.PI * 0.5, 0, 0]);
    addMesh(pivot, new THREE.SphereGeometry(0.024, 20, 20), terracottaMat, [0, 0.195, 0.115], [0, 0, 0], [0.5, 1.1, 1.2]);
    // Ekor pipih
    addMesh(pivot, roundedBox(0.03, 0.12, 0.11, 0.01, 2), creamMat, [0, 0.11, -0.14], [-0.45, 0, 0]);
    // Kaki
    addMesh(cg, new THREE.CylinderGeometry(0.01, 0.01, 0.12, 20), ochreMat, [-0.04, 0.06, 0]);
    addMesh(cg, new THREE.CylinderGeometry(0.01, 0.01, 0.12, 20), ochreMat, [0.04, 0.06, 0]);

    const csh = contactShadow(0.36, 0.26);
    csh.position.y = 0.004;
    cg.add(csh);

    refs.chickens.push({ group: cg, pivot });
  });

  // NPC Penjual Nasi di (1.6, 0, -2.15) menghadap +z
  const sellerA = makeHero({ shirt: PALETTE.sage, blinkSeed: 777 });
  sellerA.group.position.set(2.25, 0, -2.05);
  sellerA.group.rotation.y = 0;
  const sellerShadow = contactShadow(0.75, 0.34);
  sellerShadow.position.y = 0.004;
  sellerA.group.add(sellerShadow);
  gA.add(sellerA.group);
  refs.sellerA = sellerA;

  // HERO utama
  const hero = makeHero({ blinkSeed: 12345 });
  hero.group.position.set(-0.6, 0, 0.9);
  const heroShadow = contactShadow(0.78, 0.35);
  heroShadow.position.y = 0.004;
  hero.group.add(heroShadow);
  group.add(hero.group);
  refs.hero = hero;

  // =========================================================================
  // SET B: AULA PAPAN KURS (x = 120, palet sejuk)
  // =========================================================================
  const floorBMat = makeMat('matte', '#C5D0DC');
  const wallBMat = makeMat('matte', '#DCE4EC');
  const darkBoardMat = makeMat('matte', '#6B4A33');
  const trimBoardMat = makeMat('matte', '#523724');
  const glassMat = makeMat('glass', '#EBF4FA');
  const benchWoodMat = makeMat('matte', '#7D583E');

  // Lantai aula 14 x 10 m abu-biru muda
  const floorB = addMesh(gB, roundedBox(14, 0.06, 10, 0.02, 3), floorBMat, [0, -0.03, 0]);
  floorB.castShadow = false;

  // Dinding samping & belakang aula
  addMesh(gB, roundedBox(14.2, 8.2, 0.25, 0.02, 2), wallBMat, [0, 4.1, -3.35]);
  [-6.5, 6.5].forEach((wx) => {
    addMesh(gB, roundedBox(0.24, 8.2, 10, 0.02, 2), wallBMat, [wx, 4.1, 0]);
    // Jendela tinggi di dinding samping (bingkai cream + plane glass)
    [-1.4, 1.6].forEach((wz) => {
      const innerX = wx > 0 ? wx - 0.14 : wx + 0.14;
      addMesh(gB, roundedBox(0.08, 4.2, 1.5, 0.02, 2), creamMat, [innerX, 3.4, wz]);
      addMesh(gB, roundedBox(0.03, 3.9, 1.24, 0.01, 2), glassMat, [innerX, 3.4, wz]);
    });
  });

  // Dinding papan kurs raksasa di z = -3 (lebar 13m, tinggi 7.5m, tebal 0.3m, y=0..7.5)
  addMesh(gB, roundedBox(13, 7.5, 0.3, 0.03, 3), darkBoardMat, [0, 3.75, -3.0]);
  // Bingkai keliling papan
  addMesh(gB, roundedBox(13.3, 0.22, 0.38, 0.02, 2), trimBoardMat, [0, 7.55, -2.98]);
  addMesh(gB, roundedBox(13.3, 0.22, 0.38, 0.02, 2), trimBoardMat, [0, 0.11, -2.98]);
  addMesh(gB, roundedBox(0.22, 7.6, 0.38, 0.02, 2), trimBoardMat, [-6.55, 3.75, -2.98]);
  addMesh(gB, roundedBox(0.22, 7.6, 0.38, 0.02, 2), trimBoardMat, [6.55, 3.75, -2.98]);

  // Grid petak plakat kecil: 55 kolom x 90 baris = 4.950 petak
  const COLS = 55;
  const ROWS = 90;
  const TOTAL_TILES = COLS * ROWS;
  const tileGeo = roundedBox(0.16, 0.055, 0.02, 0.005, 2);
  const tileMat = makeMat('matte', '#FFFFFF');
  const boardTiles = new THREE.InstancedMesh(tileGeo, tileMat, TOTAL_TILES);
  boardTiles.castShadow = false;
  boardTiles.receiveShadow = true;

  const tilePalette = [
    new THREE.Color(PALETTE.cream),
    new THREE.Color('#EAE4D7'),
    new THREE.Color('#C8D6C5')
  ];
  const dummy = new THREE.Object3D();
  const startX = -((COLS - 1) * 0.22) * 0.5;
  const startY = 0.42;
  const stepX = 0.22;
  const stepY = 0.076;

  let idx = 0;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      dummy.position.set(startX + c * stepX, startY + r * stepY, -2.835);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      boardTiles.setMatrixAt(idx, dummy.matrix);
      const cPick = Math.floor(rng() * tilePalette.length);
      boardTiles.setColorAt(idx, tilePalette[cPick]);
      idx++;
    }
  }
  boardTiles.instanceMatrix.needsUpdate = true;
  if (boardTiles.instanceColor) boardTiles.instanceColor.needsUpdate = true;
  gB.add(boardTiles);
  refs.boardTiles = boardTiles;

  // 12 indeks petak dipilih PRNG untuk berbalik di Bagian 3
  const usedFlip = new Set();
  while (refs.flipIdx.length < 12) {
    const pick = Math.floor(rng() * TOTAL_TILES);
    if (!usedFlip.has(pick)) {
      usedFlip.add(pick);
      refs.flipIdx.push(pick);
    }
  }

  // 5 plat label besar makeLabelPlate menempel di papan
  const rateLabels = [
    { text: 'TELUR = 3 IKAN', pos: [-3.4, 5.4, -2.805] },
    { text: 'IKAN = 2 KAYU', pos: [3.2, 5.1, -2.805] },
    { text: 'KAYU = 1 NASI', pos: [-2.8, 2.8, -2.805] },
    { text: 'AYAM = 40 TELUR', pos: [0.2, 4.1, -2.805] },
    { text: 'NASI = 6 TELUR', pos: [3.0, 2.5, -2.805] }
  ];
  rateLabels.forEach((rl) => {
    const pl = makeLabelPlate(rl.text, { w: 2.35, h: 0.56, bg: PALETTE.cream, ink: PALETTE.labelInk });
    pl.position.set(rl.pos[0], rl.pos[1], rl.pos[2]);
    gB.add(pl);
  });

  // Podium kecil + tumpukan 3 buku kurs di (-2.2, 0, -0.8) relatif set B
  const podiumG = new THREE.Group();
  podiumG.position.set(-2.2, 0, -0.8);
  gB.add(podiumG);
  addMesh(podiumG, roundedBox(0.85, 0.1, 0.65, 0.02, 2), trimBoardMat, [0, 0.05, 0]);
  addMesh(podiumG, roundedBox(0.62, 0.96, 0.44, 0.03, 3), benchWoodMat, [0, 0.58, 0]);
  addMesh(podiumG, roundedBox(0.92, 0.08, 0.68, 0.025, 3), trimBoardMat, [0, 1.08, 0], [0.14, 0, 0]);
  // 3 buku kurs bertumpuk
  const bookCols = [terracottaMat, sageMat, plankAMat];
  bookCols.forEach((bMat, bi) => {
    addMesh(
      podiumG,
      roundedBox(0.38 - bi * 0.02, 0.065, 0.28 - bi * 0.015, 0.012, 2),
      bMat,
      [-0.08, 1.155 + bi * 0.068, 0.02],
      [0.14, (bi - 1) * 0.12, 0]
    );
  });

  // Bangku panjang kayu di (2.4, 0, -0.6) relatif set B
  const benchG = new THREE.Group();
  benchG.position.set(2.4, 0, -0.6);
  gB.add(benchG);
  addMesh(benchG, roundedBox(1.5, 0.07, 0.46, 0.02, 3), benchWoodMat, [0, 0.46, 0]);
  [-0.58, 0.58].forEach((bx) => {
    addMesh(benchG, roundedBox(0.1, 0.44, 0.38, 0.015, 2), trimBoardMat, [bx, 0.22, 0]);
  });

  // Lampu gantung aula 2 buah (bola glass + tali)
  [-2.6, 2.6].forEach((lx) => {
    const lampPivot = new THREE.Group();
    lampPivot.position.set(lx, 7.6, -1.2);
    gB.add(lampPivot);
    addMesh(lampPivot, new THREE.CylinderGeometry(0.012, 0.012, 1.8, 20), trimBoardMat, [0, -0.9, 0]);
    addMesh(lampPivot, new THREE.ConeGeometry(0.24, 0.16, 24), brassMat, [0, -1.82, 0]);
    const bulb = addMesh(lampPivot, new THREE.SphereGeometry(0.18, 24, 22), glassMat, [0, -1.96, 0]);
    bulb.castShadow = false;
    refs.lampsB.push(lampPivot);
  });

  // Debu beterbangan di aula (20 titik sprite kecil)
  for (let d = 0; d < 20; d++) {
    const dMat = new THREE.SpriteMaterial({
      map: steamTex,
      color: '#F4F7FA',
      transparent: true,
      opacity: 0.42,
      depthWrite: false
    });
    const dsp = new THREE.Sprite(dMat);
    const bx = (rng() - 0.5) * 10.5;
    const by = 0.6 + rng() * 5.2;
    const bz = -2.2 + rng() * 4.5;
    dsp.position.set(bx, by, bz);
    const sc = 0.05 + rng() * 0.05;
    dsp.scale.set(sc, sc, 1);
    dsp.userData = { baseX: bx, baseY: by, baseZ: bz, phase: rng() * Math.PI * 2, speed: 0.4 + rng() * 0.5 };
    gB.add(dsp);
    refs.dustB.push(dsp);
  }

// === BAGIAN 2 ===

// =========================================================================
  // SET C: SUPERMARKET MODERN (x = 240, preset day terang sejuk)
  // =========================================================================
  const floorCMat = makeMat('floor', '#A9BFD2', { roughness: 0.85 });
  const wallCMat = makeMat('matte', '#7E95AD');
  const rackMetalMat = makeMat('metal', '#C8D0D8');
  const rackShelfMat = makeMat('matte', '#ECE9E2');
  const counterMat = makeMat('matte', '#B5BFC9');
  const beltDarkMat = makeMat('matte', '#2B3038');
  const goldEmissiveMat = makeMat('matte', '#FFF2C8', {
    emissive: '#FFE49E',
    emissiveIntensity: 1.6
  });
  const panelLampMat = makeMat('matte', '#FAF6EB', {
    emissive: '#FFF5DA',
    emissiveIntensity: 0.9
  });
  const coconutMat = makeMat('matte', '#4B3222');
  const pigPinkMat = makeMat('matte', '#D99B96');
  const pigSnoutMat = makeMat('matte', '#C47D78');

  // Lantai ubin 14 (x) x 12 (z) m
  const floorC = addMesh(gC, roundedBox(14, 0.06, 12, 0.02, 3), floorCMat, [0, -0.03, 0]);
  floorC.castShadow = false;

  // Dinding samping & ujung lorong belakang (z = -6.5)
  addMesh(gC, roundedBox(14.2, 4.4, 0.28, 0.02, 2), wallCMat, [0, 2.2, -6.5]);
  [-6.8, 6.8].forEach((wx) => {
    addMesh(gC, roundedBox(0.26, 4.4, 12.6, 0.02, 2), wallCMat, [wx, 2.2, -0.2]);
  });

  // Jam dinding di dinding belakang
  const clockG = new THREE.Group();
  clockG.position.set(0, 2.65, -6.32);
  gC.add(clockG);
  addMesh(clockG, new THREE.CylinderGeometry(0.42, 0.42, 0.06, 28), trimBoardMat, [0, 0, 0], [Math.PI * 0.5, 0, 0]);
  addMesh(clockG, new THREE.CylinderGeometry(0.37, 0.37, 0.07, 28), creamMat, [0, 0, 0.01], [Math.PI * 0.5, 0, 0]);
  addMesh(clockG, roundedBox(0.025, 0.24, 0.02, 0.005, 2), beltDarkMat, [0, 0.09, 0.05]);
  addMesh(clockG, roundedBox(0.18, 0.022, 0.02, 0.005, 2), terracottaMat, [0.07, 0, 0.05]);

  // Dua baris rak gondola membujur arah z di x relatif -2.3 dan +2.3 (z = -5.5..1.5)
  const shelvesC = new THREE.Group();
  gC.add(shelvesC);
  refs.shelvesC = shelvesC;

  const shelfLevelsY = [0.42, 1.02, 1.62];
  [-2.3, 2.3].forEach((sx) => {
    // Tiang vertikal rak
    for (let zPost = -5.4; zPost <= 1.45; zPost += 1.7) {
      addMesh(shelvesC, roundedBox(0.07, 2.1, 0.07, 0.015, 2), rackMetalMat, [sx, 1.05, zPost]);
    }
    // Panel tengah pemisah dua sisi rak
    addMesh(shelvesC, roundedBox(0.04, 1.98, 7.0, 0.01, 2), rackMetalMat, [sx, 1.02, -2.0]);
    // 3 tingkat papan rak + alas bawah
    [0.08, ...shelfLevelsY].forEach((sy) => {
      addMesh(shelvesC, roundedBox(0.86, 0.045, 7.04, 0.012, 2), rackShelfMat, [sx, sy, -2.0]);
    });
  });

  // InstancedMesh produk di rak (~220 buah)
  const prodGeo = roundedBox(0.34, 0.44, 0.26, 0.025, 3);
  const prodMat = makeMat('matte', '#FFFFFF');
  const prodTransforms = [];
  const prodColors = [
    new THREE.Color(PALETTE.sage),
    new THREE.Color(PALETTE.denim),
    new THREE.Color(PALETTE.floorWood),
    new THREE.Color(PALETTE.cream),
    new THREE.Color('#D68945'),
    new THREE.Color('#7D5A78')
  ];

  [-2.3, 2.3].forEach((sx) => {
    const innerX = sx < 0 ? sx + 0.24 : sx - 0.24;
    shelfLevelsY.forEach((sy) => {
      for (let pz = -5.2; pz <= 1.25; pz += 0.34) {
        if (prodTransforms.length >= 224) break;
        if (rng() < 0.06) continue;
        prodTransforms.push({
          x: innerX + (rng() - 0.5) * 0.04,
          y: sy + 0.245,
          z: pz,
          ry: (rng() - 0.5) * 0.14,
          syScale: 0.88 + rng() * 0.22,
          col: prodColors[Math.floor(rng() * prodColors.length)]
        });
      }
    });
  });

  const prodInst = new THREE.InstancedMesh(prodGeo, prodMat, prodTransforms.length);
  prodInst.castShadow = true;
  prodInst.receiveShadow = true;
  const pDummy = new THREE.Object3D();
  prodTransforms.forEach((pt, i) => {
    pDummy.position.set(pt.x, pt.y, pt.z);
    pDummy.rotation.set(0, pt.ry, 0);
    pDummy.scale.set(1, pt.syScale, 1);
    pDummy.updateMatrix();
    prodInst.setMatrixAt(i, pDummy.matrix);
    prodInst.setColorAt(i, pt.col);
  });
  prodInst.instanceMatrix.needsUpdate = true;
  if (prodInst.instanceColor) prodInst.instanceColor.needsUpdate = true;
  shelvesC.add(prodInst);

  // 10 plat label kecil bergantian di muka rak terdepan
  const groceryNames = ['BERAS', 'SUSU', 'MINYAK', 'TEH', 'KOPI', 'GULA', 'SABUN', 'MIE', 'ROTI', 'TELUR'];
  groceryNames.forEach((lbl, idx) => {
    const isLeft = idx % 2 === 0;
    const lx = isLeft ? -1.85 : 1.85;
    const ly = shelfLevelsY[idx % 3] - 0.01;
    const lz = 1.15 - Math.floor(idx / 2) * 0.95;
    const plate = makeLabelPlate(lbl, { w: 0.3, h: 0.18, bg: PALETTE.cream, ink: PALETTE.labelInk });
    plate.position.set(lx, ly, lz);
    plate.rotation.y = isLeft ? Math.PI * 0.5 : -Math.PI * 0.5;
    shelvesC.add(plate);
  });

  // Langit-langit: 6 panel lampu di y=3.4 + SKYLIGHT bercahaya di (0, 3.6, -0.5) relatif set C
  refs.lampPanelsC = [];
  [-2.6, 2.6].forEach((lx) => {
    [-4.2, -1.2, 2.2].forEach((lz) => {
      const lp = addMesh(gC, roundedBox(1.35, 0.06, 0.72, 0.015, 2), panelLampMat, [lx, 3.4, lz]);
      lp.castShadow = false;
      refs.lampPanelsC.push(lp);
    });
  });

  const skylightG = new THREE.Group();
  skylightG.position.set(0, 3.6, -0.5);
  gC.add(skylightG);
  addMesh(skylightG, roundedBox(3.65, 0.14, 2.85, 0.02, 2), rackMetalMat, [0, 0.02, 0]);
  const skylightPlane = addMesh(skylightG, roundedBox(3.4, 0.04, 2.6, 0.01, 2), goldEmissiveMat, [0, -0.02, 0]);
  skylightPlane.castShadow = false;
  refs.skylightC = skylightG;

  // Konter kasir di (0, 0, 3.6) relatif set C
  const counterG = new THREE.Group();
  counterG.position.set(0, 0, 3.6);
  gC.add(counterG);
  addMesh(counterG, roundedBox(2.6, 1.0, 0.9, 0.035, 3), counterMat, [0, 0.5, 0]);
  // Ban berjalan gelap
  addMesh(counterG, roundedBox(1.45, 0.04, 0.52, 0.01, 2), beltDarkMat, [-0.45, 1.01, 0]);
  // Mesin kasir kecil + layar miring
  addMesh(counterG, roundedBox(0.36, 0.16, 0.34, 0.02, 2), rackMetalMat, [0.78, 1.08, 0.05]);
  addMesh(counterG, roundedBox(0.32, 0.24, 0.04, 0.015, 2), glassMat, [0.78, 1.26, 0.12], [-0.35, 0, 0]);
  const plateKasir = makeLabelPlate('KASIR', { w: 0.78, h: 0.28, bg: PALETTE.cream, ink: PALETTE.labelInk });
  plateKasir.position.set(0, 0.58, 0.465);
  counterG.add(plateKasir);

  // NPC Kasir di (0.7, 0, 4.35) relatif set C menghadap -z
  const cashierC = makeHero({ shirt: PALETTE.denim, blinkSeed: 4242 });
  cashierC.group.position.set(0.7, 0, 4.35);
  cashierC.group.rotation.y = Math.PI;
  const cashierSh = contactShadow(0.75, 0.34);
  cashierSh.position.y = 0.004;
  cashierC.group.add(cashierSh);
  gC.add(cashierC.group);
  refs.cashierC = cashierC;

  // NPC Pembeli jauh di (-1.8, 0, -4.2) relatif set C membelakangi kamera
  const shopperC = makeHero({ shirt: PALETTE.sage, blinkSeed: 99 });
  shopperC.group.position.set(-1.8, 0, -4.2);
  shopperC.group.rotation.y = Math.PI;
  const shopperSh = contactShadow(0.72, 0.3);
  shopperSh.position.y = 0.004;
  shopperC.group.add(shopperSh);
  gC.add(shopperC.group);
  refs.shopperC = shopperC;

  // Troli belanja hero (refs.cartC) posisi awal (0, 0, -1.2) relatif set C
  const cartC = new THREE.Group();
  cartC.position.set(0, 0, -1.2);
  gC.add(cartC);
  // Rangka bawah & 4 roda
  addMesh(cartC, roundedBox(0.46, 0.04, 0.66, 0.01, 2), rackMetalMat, [0, 0.14, 0]);
  const cartWheels = [];
  [
    [-0.2, 0.06, -0.26],
    [0.2, 0.06, -0.26],
    [-0.2, 0.06, 0.26],
    [0.2, 0.06, 0.26]
  ].forEach(([wx, wy, wz]) => {
    const w = addMesh(cartC, new THREE.CylinderGeometry(0.055, 0.055, 0.03, 20), beltDarkMat, [wx, wy, wz], [0, 0, Math.PI * 0.5]);
    cartWheels.push(w);
  });
  // Tiang penyangga & keranjang kawat
  [
    [-0.2, 0.32, -0.24],
    [0.2, 0.32, -0.24],
    [-0.2, 0.32, 0.24],
    [0.2, 0.32, 0.24]
  ].forEach(([px, py, pz]) => {
    addMesh(cartC, new THREE.CylinderGeometry(0.014, 0.014, 0.36, 20), rackMetalMat, [px, py, pz]);
  });
  addMesh(cartC, roundedBox(0.48, 0.03, 0.68, 0.01, 2), rackMetalMat, [0, 0.48, 0]);
  addMesh(cartC, roundedBox(0.48, 0.26, 0.025, 0.008, 2), rackMetalMat, [0, 0.61, 0.33]);
  addMesh(cartC, roundedBox(0.48, 0.26, 0.025, 0.008, 2), rackMetalMat, [0, 0.61, -0.33]);
  addMesh(cartC, roundedBox(0.025, 0.26, 0.68, 0.008, 2), rackMetalMat, [-0.23, 0.61, 0]);
  addMesh(cartC, roundedBox(0.025, 0.26, 0.68, 0.008, 2), rackMetalMat, [0.23, 0.61, 0]);
  // Pegangan troli
  addMesh(cartC, new THREE.CylinderGeometry(0.016, 0.016, 0.5, 20), terracottaMat, [0, 0.84, -0.38], [0, 0, Math.PI * 0.5]);
  addMesh(cartC, new THREE.CylinderGeometry(0.012, 0.012, 0.24, 20), rackMetalMat, [-0.22, 0.74, -0.34], [-0.45, 0, 0]);
  addMesh(cartC, new THREE.CylinderGeometry(0.012, 0.012, 0.24, 20), rackMetalMat, [0.22, 0.74, -0.34], [-0.45, 0, 0]);
  const cartSh = contactShadow(0.75, 0.26);
  cartSh.position.y = 0.004;
  cartC.add(cartSh);
  cartC.userData.wheels = cartWheels;
  refs.cartC = cartC;

  // Objek gaji di konter (refs.salaryC): 8 kelapa + 1 ayam + babi mini + rollCoconut
  const salaryC = new THREE.Group();
  salaryC.position.set(0, 0, 3.6);
  gC.add(salaryC);
  refs.salaryC = salaryC;
  refs.coconuts = [];

  const cocoCoords = [
    [-0.55, 1.11, 0.14],
    [-0.37, 1.11, 0.16],
    [-0.19, 1.11, 0.14],
    [-0.46, 1.11, -0.04],
    [-0.28, 1.11, -0.04],
    [-0.46, 1.25, 0.08],
    [-0.28, 1.25, 0.08],
    [-0.37, 1.38, 0.06]
  ];
  cocoCoords.forEach(([cx, cy, cz]) => {
    const coco = addMesh(salaryC, new THREE.SphereGeometry(0.09, 24, 20), coconutMat, [cx, cy, cz]);
    refs.coconuts.push(coco);
  });

  // 1 ayam gaji di atas konter
  const salChickG = new THREE.Group();
  salChickG.position.set(0.18, 1.02, 0.08);
  salChickG.rotation.y = -0.5;
  salaryC.add(salChickG);
  const salChickPivot = new THREE.Group();
  salChickPivot.position.set(0, 0.14, 0);
  salChickG.add(salChickPivot);
  addMesh(salChickPivot, new THREE.SphereGeometry(0.12, 22, 20), creamMat, [0, 0.02, 0], [0, 0, 0], [0.85, 0.95, 1.2]);
  addMesh(salChickPivot, new THREE.SphereGeometry(0.068, 20, 20), creamMat, [0, 0.12, 0.1]);
  addMesh(salChickPivot, new THREE.ConeGeometry(0.022, 0.06, 20), ochreMat, [0, 0.115, 0.18], [Math.PI * 0.5, 0, 0]);
  addMesh(salChickPivot, new THREE.SphereGeometry(0.022, 20, 20), terracottaMat, [0, 0.18, 0.105], [0, 0, 0], [0.5, 1.1, 1.2]);
  addMesh(salChickPivot, roundedBox(0.028, 0.11, 0.1, 0.01, 2), creamMat, [0, 0.1, -0.13], [-0.45, 0, 0]);
  addMesh(salChickG, new THREE.CylinderGeometry(0.01, 0.01, 0.11, 20), ochreMat, [-0.038, 0.055, 0]);
  addMesh(salChickG, new THREE.CylinderGeometry(0.01, 0.01, 0.11, 20), ochreMat, [0.038, 0.055, 0]);
  refs.salaryChicken = { group: salChickG, pivot: salChickPivot };

  // Babi mini prosedural di lantai samping konter (-1.0, 0, -0.4) relatif konter -> (239.0, 0, 3.2)
  const pigG = new THREE.Group();
  pigG.position.set(-1.0, 0, -0.4);
  pigG.rotation.y = 0.65;
  salaryC.add(pigG);
  addMesh(pigG, roundedBox(0.32, 0.26, 0.52, 0.11, 4), pigPinkMat, [0, 0.23, 0]);
  addMesh(pigG, new THREE.SphereGeometry(0.145, 22, 20), pigPinkMat, [0, 0.27, 0.26]);
  addMesh(pigG, new THREE.CylinderGeometry(0.055, 0.06, 0.07, 20), pigSnoutMat, [0, 0.24, 0.39], [Math.PI * 0.5, 0, 0]);
  // Telinga segitiga pipih
  addMesh(pigG, new THREE.ConeGeometry(0.045, 0.09, 20), pigSnoutMat, [-0.08, 0.39, 0.25], [0.35, 0, 0.35], [1, 1, 0.35]);
  addMesh(pigG, new THREE.ConeGeometry(0.045, 0.09, 20), pigSnoutMat, [0.08, 0.39, 0.25], [0.35, 0, -0.35], [1, 1, 0.35]);
  // 4 kaki pendek
  [
    [-0.09, 0.07, 0.15],
    [0.09, 0.07, 0.15],
    [-0.09, 0.07, -0.15],
    [0.09, 0.07, -0.15]
  ].forEach(([lx, ly, lz]) => {
    addMesh(pigG, new THREE.CylinderGeometry(0.032, 0.028, 0.14, 20), pigSnoutMat, [lx, ly, lz]);
  });
  const pigSh = contactShadow(0.55, 0.28);
  pigSh.position.y = 0.004;
  pigG.add(pigSh);
  refs.salaryPig = pigG;

  // Kelapa khusus di tepi konter untuk fisika menggelinding Bagian 3
  const rollCoconut = addMesh(gC, new THREE.SphereGeometry(0.09, 24, 20), coconutMat, [-0.62, 1.11, 3.24]);
  refs.rollCoconut = rollCoconut;

  // =========================================================================
  // SET D: TERASERING INCA SENJA (x = 360, preset warm)
  // =========================================================================
  const terracesD = new THREE.Group();
  gD.add(terracesD);
  refs.terracesD = terracesD;

  const terraceColors = ['#8E806E', '#817362', '#746757', '#675B4C'];
  const cropSageMat = makeMat('matte', '#6F8C68');
  const cropLeafMat = makeMat('matte', '#89A67E');
  const waterChannelMat = makeMat('glass', '#7FB3D5');
  const darkStoneMat = makeMat('matte', '#4E463C');
  const thatchMat = makeMat('matte', '#B58958');
  const blackDoorMat = makeMat('matte', '#232A33', { roughness: 0.92 });
  const mtnTeal1 = makeMat('matte', '#2E4A44');
  const mtnTeal2 = makeMat('matte', '#243B36');
  const sunDiscMat = makeMat('matte', '#FFD27D', {
    emissive: '#FFAE42',
    emissiveIntensity: 1.5
  });
  const coinGoldMat = makeMat('toy', '#D9A441', {
    roughness: 0.4,
    metalness: 0.05,
    emissive: '#8A5A14',
    emissiveIntensity: 0.25
  });

  // Lantai dasar depan terasering
  const baseD = addMesh(terracesD, roundedBox(18, 0.08, 6, 0.02, 3), makeMat('matte', '#998974'), [0, -0.04, 2.2]);
  baseD.castShadow = false;

  // 4 tingkat teras batu membujur x, naik ke arah -z
  for (let i = 0; i < 4; i++) {
    const tz = -0.4 - i * 1.55;
    const ty = 0.275 + i * 0.55;
    const surfY = 0.55 * (i + 1);
    const tMat = makeMat('matte', terraceColors[i]);
    addMesh(terracesD, roundedBox(16, 0.55, 2.2, 0.04, 3), tMat, [0, ty, tz]);

    // Barisan tanaman hijau (~14 per tingkat)
    for (let p = 0; p < 14; p++) {
      const px = -6.8 + p * 1.04 + (rng() - 0.5) * 0.28;
      const pz = tz + 0.35 + (rng() - 0.5) * 0.45;
      // Hindari area gudang di tingkat 1 & tangga di kanan
      if (i === 1 && px < -3.0 && px > -6.2) continue;
      if (px > 2.3 && px < 3.9) continue;

      const rad = 0.13 + rng() * 0.05;
      addMesh(terracesD, new THREE.SphereGeometry(rad, 20, 20), cropSageMat, [px, surfY + rad * 0.75, pz]);
      addMesh(
        terracesD,
        new THREE.CapsuleGeometry(0.035, 0.14, 16, 20),
        cropLeafMat,
        [px + 0.06, surfY + rad * 1.35, pz],
        [0.35, rng() * Math.PI, -0.3]
      );
    }

    // Saluran air tipis di tepi tingkat 1
    if (i === 1) {
      addMesh(terracesD, roundedBox(15.6, 0.04, 0.18, 0.01, 2), waterChannelMat, [0, surfY + 0.01, tz + 0.92]);
    }
  }

  // Gudang batu qollqa di kiri (relatif x = -4.6, permukaan tingkat 1 y = 1.10, z = -2.2)
  const storehouseD = new THREE.Group();
  storehouseD.position.set(-3.6, 1.1, -2.2);
  gD.add(storehouseD);
  refs.storehouseD = storehouseD;

  addMesh(storehouseD, roundedBox(2.6, 2.2, 2.2, 0.05, 3), darkStoneMat, [0, 1.1, 0]);
  // Atap segitiga jerami
  addMesh(storehouseD, new THREE.ConeGeometry(2.05, 1.15, 4), thatchMat, [0, 2.75, 0], [0, Math.PI * 0.25, 0], [1.1, 1, 1.05]);
  // PINTU GELAP BESAR (1.1 x 1.6) menghadap +z
  const darkDoor = addMesh(storehouseD, roundedBox(1.1, 1.6, 0.05, 0.01, 2), blackDoorMat, [0, 0.8, 1.09]);
  darkDoor.castShadow = false;
  // Tumpukan 3 karung hasil bumi samar di depan/dalam ambang pintu
  addMesh(storehouseD, roundedBox(0.42, 0.34, 0.34, 0.08, 3), ropeMat, [-0.24, 0.18, 0.92], [0, 0.2, 0]);
  addMesh(storehouseD, roundedBox(0.4, 0.32, 0.32, 0.08, 3), plankAMat, [0.22, 0.17, 0.94], [0, -0.15, 0]);
  addMesh(storehouseD, roundedBox(0.38, 0.3, 0.3, 0.08, 3), creamMat, [0.0, 0.46, 0.9], [0, 0.1, 0.08]);

  // Tangga batu di kanan (relatif x = +3.1): 8 anak tangga menaiki teras dari z=1.8 ke z=-2.6
  for (let s = 0; s < 8; s++) {
    const frac = s / 7;
    const sz = lerp(1.8, -2.6, frac);
    const sy = 0.14 + s * 0.275;
    addMesh(terracesD, roundedBox(1.25, 0.28, 0.68, 0.025, 3), darkStoneMat, [3.1, sy, sz]);
  }

  // Gunung latar: 2 siluet gunung besar di z = -14, x relatif -6 dan +7
  const mtn1 = addMesh(gD, new THREE.ConeGeometry(7.2, 11.5, 4), mtnTeal1, [-6.0, 5.75, -14.0], [0, 0.35, 0], [1.3, 1, 0.7]);
  mtn1.castShadow = false;
  const mtn2 = addMesh(gD, new THREE.ConeGeometry(6.2, 9.6, 4), mtnTeal2, [7.0, 4.8, -14.0], [0, -0.25, 0], [1.25, 1, 0.7]);
  mtn2.castShadow = false;

  // Cakram matahari senja di (5.5, 3.4, -13.5) relatif set D
  const sunDiscD = addMesh(gD, new THREE.CylinderGeometry(1.45, 1.45, 0.08, 32), sunDiscMat, [5.5, 3.4, -13.5], [Math.PI * 0.5, 0, 0]);
  sunDiscD.castShadow = false;
  refs.sunDiscD = sunDiscD;

  // Cakram KOIN EMAS raksasa refs.coinD di (4.4, 1.7, -4.2) relatif set D
  const coinD = new THREE.Group();
  coinD.position.set(4.4, 1.7, -4.2);
  gD.add(coinD);
  addMesh(coinD, new THREE.CylinderGeometry(0.85, 0.85, 0.12, 32), coinGoldMat, [0, 0, 0], [Math.PI * 0.5, 0, 0]);
  addMesh(coinD, new THREE.TorusGeometry(0.85, 0.045, 20, 32), coinGoldMat, [0, 0, 0]);
  addMesh(coinD, new THREE.TorusGeometry(0.62, 0.025, 16, 32), coinGoldMat, [0, 0, 0.065]);
  addMesh(coinD, new THREE.TorusGeometry(0.62, 0.025, 16, 32), coinGoldMat, [0, 0, -0.065]);
  refs.coinD = coinD;

  // NPC pekerja x2 memanggul keranjang di punggung
  function makeBackBasket() {
    const bg = new THREE.Group();
    addMesh(bg, new THREE.CylinderGeometry(0.18, 0.13, 0.28, 22), plankAMat, [0, 0, 0]);
    addMesh(bg, new THREE.SphereGeometry(0.11, 20, 20), cropSageMat, [-0.05, 0.16, 0.03]);
    addMesh(bg, new THREE.SphereGeometry(0.1, 20, 20), ochreMat, [0.06, 0.15, -0.02]);
    return bg;
  }

  const workerA = makeHero({ shirt: PALETTE.sage, blinkSeed: 31337 });
  workerA.group.position.set(3.1, 0.55, 0.4);
  const wShA = contactShadow(0.72, 0.32);
  wShA.position.y = 0.004;
  workerA.group.add(wShA);
  const basketA = makeBackBasket();
  basketA.position.set(0, 1.12, -0.22);
  workerA.parts.upper.add(basketA);
  gD.add(workerA.group);
  refs.workerA = workerA;
  refs.basketA = basketA;

  const workerB = makeHero({ shirt: PALETTE.floorWood, blinkSeed: 2718 });
  workerB.group.position.set(3.1, 1.38, -1.2);
  const wShB = contactShadow(0.72, 0.32);
  wShB.position.y = 0.004;
  workerB.group.add(wShB);
  const basketB = makeBackBasket();
  basketB.position.set(0, 1.12, -0.22);
  workerB.parts.upper.add(basketB);
  gD.add(workerB.group);
  refs.workerB = workerB;
  refs.basketB = basketB;

  // Cincin barang barter refs.ringD di sekitar (0, 1.15, 0.6) relatif set D -> (360, 1.15, 0.6)
  const ringD = new THREE.Group();
  ringD.position.set(0, 1.15, 0.6);
  ringD.visible = false;
  gD.add(ringD);
  refs.ringD = ringD;
  refs.ringItems = [];

  for (let k = 0; k < 5; k++) {
    const itemG = new THREE.Group();
    const ang = (k / 5) * Math.PI * 2;
    itemG.position.set(Math.cos(ang) * 0.85, 0, Math.sin(ang) * 0.85);
    if (k === 0) {
      // Telur
      addMesh(itemG, new THREE.SphereGeometry(0.11, 22, 20), creamMat, [0, 0, 0], [0, 0, 0], [0.88, 1.18, 0.88]);
    } else if (k === 1) {
      // Ikan mini
      const mf = makeFishMesh(silverFishMat, finFishMat);
      mf.scale.set(0.85, 0.85, 0.85);
      itemG.add(mf);
    } else if (k === 2) {
      // Ikat kayu mini
      const ml = makeLogBundle(woodLightMat, woodDarkMat, ropeMat);
      ml.scale.set(0.78, 0.78, 0.78);
      itemG.add(ml);
    } else if (k === 3) {
      // Kelapa
      addMesh(itemG, new THREE.SphereGeometry(0.11, 22, 20), coconutMat, [0, 0, 0]);
    } else {
      // Mangkuk nasi mini
      addMesh(itemG, new THREE.CylinderGeometry(0.12, 0.08, 0.08, 22), terracottaMat, [0, -0.02, 0]);
      addMesh(itemG, new THREE.SphereGeometry(0.105, 22, 20, 0, Math.PI * 2, 0, Math.PI * 0.5), creamMat, [0, 0.01, 0]);
    }
    ringD.add(itemG);
    refs.ringItems.push(itemG);
  }

  // 3 pohon sage gelap di tepi teras
  [
    [-6.6, 0.55, 0.4, 0.95],
    [6.4, 0.55, 0.3, 1.05],
    [6.8, 1.65, -2.5, 0.9]
  ].forEach(([tx, ty, tz, sc]) => {
    const tr = makeSimpleTree(rng, 1.65, sc, '#587354');
    tr.position.set(tx, ty, tz);
    gD.add(tr);
  });

  // 4 awan pipih melayang lambat di langit z = -10
  refs.cloudsD = [];
  const cloudMat = makeMat('matte', '#F5E4CC');
  [
    [-5.5, 5.2, -10.2, 1.1],
    [-1.2, 6.0, -10.8, 0.95],
    [3.4, 5.5, -10.0, 1.15],
    [7.2, 4.9, -10.5, 0.85]
  ].forEach(([cx, cy, cz, sc], ci) => {
    const clG = new THREE.Group();
    clG.position.set(cx, cy, cz);
    addMesh(clG, new THREE.SphereGeometry(0.75 * sc, 22, 20), cloudMat, [0, 0, 0], [0, 0, 0], [1.7, 0.42, 0.7]);
    addMesh(clG, new THREE.SphereGeometry(0.55 * sc, 20, 20), cloudMat, [0.65 * sc, -0.04, 0.05], [0, 0, 0], [1.4, 0.38, 0.65]);
    addMesh(clG, new THREE.SphereGeometry(0.52 * sc, 20, 20), cloudMat, [-0.62 * sc, -0.05, -0.04], [0, 0, 0], [1.35, 0.36, 0.65]);
    clG.userData = { baseX: cx, baseY: cy, baseZ: cz, speed: 0.18 + ci * 0.04 };
    gD.add(clG);
    refs.cloudsD.push(clG);
  });

// === BAGIAN 3 ===

// =========================================================================
  // FISIKA & LAPORAN PRESISI
  // =========================================================================
  const PHYSICS = {
    pendulumPeriod: 1.418,
    pendulumLength: 0.5,
    coconutFallTime: 0.428,
    coconutDropHeight: 0.9,
    ringOmega: 0.5,
    workerSpeed: 0.55
  };
  Object.assign(refs.physicsReport, PHYSICS);
  if (typeof window !== 'undefined') {
    window.__physicsReport = Object.assign({}, PHYSICS);
  }

  // Helper rotasi Y terpendek
  function lerpAngle(a, b, t) {
    let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (diff < -Math.PI) diff += Math.PI * 2;
    return a + diff * t;
  }

  // =========================================================================
  // KOREOGRAFI HERO & PROPERTI TUKAR
  // =========================================================================
  const _handOffset = new THREE.Vector3();
  const _heroPos = new THREE.Vector3();
  const _heroTargetPos = new THREE.Vector3();

  function applyWalkPose(fig, distTraveled, walkBlend) {
    const phase = distTraveled * 4.4;
    const bob = Math.abs(Math.sin(phase)) * 0.035 * walkBlend;
    const swing = 0.5 * Math.sin(phase) * walkBlend;
    fig.parts.hipL.rotation.x = swing;
    fig.parts.hipR.rotation.x = -swing;
    fig.parts.kneeL.rotation.x = Math.max(0, -swing) * 0.65;
    fig.parts.kneeR.rotation.x = Math.max(0, swing) * 0.65;
    fig.parts.shoulderL.rotation.x = -swing * 0.55;
    return bob;
  }

  function resetHeroPose(fig) {
    fig.parts.upper.rotation.set(0, 0, 0);
    fig.parts.head.rotation.set(0, 0, 0);
    fig.parts.shoulderL.rotation.set(0, 0, 0);
    fig.parts.shoulderR.rotation.set(0, 0, 0);
    fig.parts.elbowL.rotation.set(0, 0, 0);
    fig.parts.elbowR.rotation.set(0, 0, 0);
    fig.parts.hipL.rotation.set(0, 0, 0);
    fig.parts.hipR.rotation.set(0, 0, 0);
    fig.parts.kneeL.rotation.set(0, 0, 0);
    fig.parts.kneeR.rotation.set(0, 0, 0);
  }

  function updateHeroAndProps(t) {
    resetHeroPose(hero);

    let hx = 0;
    let hy = 0;
    let hz = 1.3;
    let hYaw = 0;
    let walkDist = 0;
    let walkBlend = 0;

    // Default properti Set A kembali ke asal
    const { eggBasket: basket, fishProp, logProp, riceBowl } = refs.goodsA;
    basket.visible = true;
    basket.scale.set(1, 1, 1);
    basket.position.set(0.45, 0, 1.0);
    basket.rotation.set(0, 0, 0);

    fishProp.visible = false;
    fishProp.scale.set(1, 1, 1);
    fishProp.position.set(-2.1, 0.93, 1.5);
    fishProp.rotation.set(0, 0, 0);

    logProp.visible = false;
    logProp.scale.set(1, 1, 1);
    logProp.position.set(2.2, 0.25, 0.9);
    logProp.rotation.set(0, 0, 0);

    riceBowl.visible = false;
    riceBowl.scale.set(1, 1, 1);
    riceBowl.position.set(1.3, 1.12, -1.4);
    riceBowl.rotation.set(0, 0, 0);

    let activeGood = null;
    let popTime = -1;

    if (t < 15.0) {
      // === SET A (0 - 14.72) ===
      if (t < 3.9) {
        hx = 0;
        hz = 1.3;
        hYaw = 0; // +z
        hero.parts.shoulderR.rotation.x = -1.15;
        hero.parts.elbowR.rotation.x = -0.25;
        activeGood = basket;
      } else if (t < 5.2) {
        const k = ss(3.9, 5.2, t);
        hx = lerp(0, 1.0, k);
        hz = lerp(1.3, -0.45, k);
        hYaw = lerpAngle(0, Math.PI, k);
        walkDist = k * 2.02;
        walkBlend = Math.sin(k * Math.PI);
        hero.parts.shoulderR.rotation.x = -1.15;
        hero.parts.elbowR.rotation.x = -0.25;
        activeGood = basket;
      } else if (t < 6.4) {
        hx = 1.0;
        hz = -0.45;
        hYaw = Math.PI; // -z
        const offer = ss(5.2, 5.65, t) * (1 - ss(6.05, 6.4, t));
        hero.parts.shoulderR.rotation.x = lerp(-1.15, -1.35, offer);
        hero.parts.elbowR.rotation.x = -0.25;
        activeGood = basket;
      } else if (t < 8.8) {
        const k = ss(6.4, 8.8, t);
        hx = lerp(1.0, -0.7, k);
        hz = lerp(-0.45, 0.9, k);
        hYaw = lerpAngle(Math.PI, 0, k);
        walkDist = k * 2.17;
        walkBlend = Math.sin(k * Math.PI);
        hero.parts.shoulderR.rotation.x = -1.05;
        hero.parts.elbowR.rotation.x = -0.25;
        activeGood = basket;
      } else if (t < 9.2) {
        hx = -0.7;
        hz = 0.9;
        hYaw = 0;
        hero.parts.shoulderR.rotation.x = -1.05;
        hero.parts.elbowR.rotation.x = -0.25;
        activeGood = basket;
      } else if (t < 10.6) {
        const k = ss(9.2, 10.6, t);
        hx = lerp(-0.7, -1.65, k);
        hz = lerp(0.9, 1.75, k);
        hYaw = lerpAngle(0, -Math.PI * 0.5, k);
        walkDist = k * 2.3;
        walkBlend = Math.sin(k * Math.PI);
        hero.parts.shoulderR.rotation.x = -1.1;
        hero.parts.elbowR.rotation.x = -0.25;
        activeGood = basket;
      } else if (t < 12.2) {
        const k = ss(10.6, 12.2, t);
        hx = lerp(-1.65, 1.85, k);
        hz = lerp(1.75, 0.25, k);
        hYaw = lerpAngle(-Math.PI * 0.5, Math.PI * 0.5, k);
        walkDist = k * 5.2;
        walkBlend = Math.sin(k * Math.PI);
        hero.parts.shoulderR.rotation.x = -1.1;
        hero.parts.elbowR.rotation.x = -0.25;
        activeGood = fishProp;
        popTime = 10.6;
      } else if (t < 13.2) {
        const k = ss(12.2, 13.2, t);
        hx = lerp(1.85, 1.0, k);
        hz = lerp(0.25, -0.45, k);
        hYaw = lerpAngle(Math.PI * 0.5, Math.PI, k);
        walkDist = k * 1.65;
        walkBlend = Math.sin(k * Math.PI);
        hero.parts.shoulderR.rotation.x = -1.15;
        hero.parts.elbowR.rotation.x = -0.25;
        activeGood = logProp;
        popTime = 12.2;
      } else {
        hx = 1.0;
        hz = -0.45;
        hYaw = Math.PI;
        const eatK = ss(13.2, 13.7, t);
        hero.parts.shoulderR.rotation.x = lerp(-1.15, -1.9, eatK);
        hero.parts.elbowR.rotation.x = lerp(-0.25, -0.55, eatK);
        hero.parts.head.rotation.x = lerp(0, -0.12, eatK) + Math.sin(t * 7.5) * 0.04 * eatK;
        activeGood = riceBowl;
        popTime = 13.2;
      }
    } else if (t < 22.01) {
      // === SET B (15.0 - 22.01) ===
      hx = SET_X.B;
      hy = 0;
      hz = 1.6;
      hYaw = Math.PI; // -z hadap papan
      hero.parts.head.rotation.x = -0.34;
      const pointK = ss(17.0, 17.3, t) * (1 - ss(19.2, 19.5, t));
      hero.parts.shoulderR.rotation.x = lerp(0, -2.6, pointK);
      hero.parts.elbowR.rotation.x = lerp(0, -0.1, pointK);
    } else if (t < 36.42) {
      // === SET C (22.01 - 36.42) ===
      if (t < 29.7) {
        const k = ss(22.45, 29.7, t);
        hx = SET_X.C;
        hz = lerp(-3.6, 1.4, k);
        hYaw = 0; // +z menyusuri lorong
        walkDist = k * 5.0;
        walkBlend = t >= 22.45 ? Math.sin(clamp(invLerp(22.45, 29.7, t), 0, 1) * Math.PI) : 0;
        hero.parts.shoulderL.rotation.x = -0.85;
        hero.parts.shoulderR.rotation.x = -0.85;
        hero.parts.elbowL.rotation.x = -0.2;
        hero.parts.elbowR.rotation.x = -0.2;
        hero.parts.head.rotation.y = 0.4 * Math.sin(t * 0.9);

        // Troli selalu 0.55 m di depan hero
        refs.cartC.position.set(0, 0, hz + 0.55);
        refs.cartC.rotation.y = 0;
        if (refs.cartC.userData.wheels) {
          refs.cartC.userData.wheels.forEach((w) => {
            w.rotation.x = walkDist * 14.0;
          });
        }
      } else if (t < 30.6) {
        const k = ss(29.7, 30.6, t);
        hx = SET_X.C + lerp(0, -0.7, k);
        hz = lerp(1.4, 2.55, k);
        hYaw = lerpAngle(0, -0.25, k);
        walkDist = k * 1.35;
        walkBlend = Math.sin(k * Math.PI);
        // Troli diparkir di (240.8, 0, 1.9) rotasi y 0.4
        refs.cartC.position.set(0.8, 0, 1.9);
        refs.cartC.rotation.y = 0.4;
      } else {
        hx = SET_X.C - 0.7; // 239.3
        hz = 2.55;
        hYaw = -0.25; // hadap konter (+z)
        refs.cartC.position.set(0.8, 0, 1.9);
        refs.cartC.rotation.y = 0.4;
        const p1 = ss(31.5, 31.7, t) * (1 - ss(32.0, 32.2, t));
        const p2 = ss(34.0, 34.2, t) * (1 - ss(34.4, 34.6, t));
        const pAny = Math.max(p1, p2);
        hero.parts.shoulderR.rotation.x = lerp(0, -1.2, pAny);
        hero.parts.elbowR.rotation.x = lerp(0, -0.25, pAny);
      }
    } else {
      // === SET D (36.42 - 56.96) ===
      hx = SET_X.D;
      hy = 0.55;
      hz = 0.6;
      if (t < 42.2) {
        hYaw = lerpAngle(0, 0.35, ss(37.3, 38.0, t));
        const w1z = 1.8 - ((t * PHYSICS.workerSpeed) % 4.6);
        hero.parts.head.rotation.y = clamp((1.8 - w1z) * 0.14 - 0.25, -0.3, 0.3);
      } else {
        hYaw = lerpAngle(0.35, 0, ss(42.2, 42.7, t));
        const askK = ss(47.6, 48.0, t) * (1 - ss(51.9, 52.3, t));
        hero.parts.upper.rotation.x = lerp(0, 0.08, askK);
        hero.parts.shoulderR.rotation.x = lerp(0, -0.9, askK);
        hero.parts.elbowR.rotation.x = lerp(0, -0.3, askK);
      }
    }

    const bob = applyWalkPose(hero, walkDist, walkBlend);
    hero.group.position.set(hx, hy + bob, hz);
    hero.group.rotation.y = hYaw;

    if (activeGood) {
      activeGood.visible = true;
      _handOffset.set(0.3, 0.92, 0.1).applyAxisAngle(new THREE.Vector3(0, 1, 0), hYaw);
      activeGood.position.set(hx + _handOffset.x, hy + bob + _handOffset.y, hz + _handOffset.z);
      activeGood.rotation.y = hYaw;
      if (popTime >= 0) {
        const pk = ss(popTime, popTime + 0.15, t);
        const sc = lerp(0.7, 1.0, pk);
        activeGood.scale.set(sc, sc, sc);
      }
    }

    _heroPos.set(hx, hy, hz);
    _heroTargetPos.set(hx, hy + 1.02, hz);
  }

  // =========================================================================
  // EKSPRESI HERO DETERMINISTIK
  // =========================================================================
  const EXPR_TABLE = [
    [0.0, 'happy'],
    [3.91, 'worried'],
    [9.23, 'worried'],
    [12.2, 'happy'],
    [14.72, 'surprised'],
    [22.01, 'worried'],
    [29.68, 'happy'],
    [33.0, 'worried'],
    [36.42, 'happy'],
    [42.2, 'happy']
  ];
  let lastExpr = '';

  function updateHeroExpression(t) {
    let targetExpr = 'happy';
    for (let i = 0; i < EXPR_TABLE.length; i++) {
      if (t >= EXPR_TABLE[i][0]) {
        targetExpr = EXPR_TABLE[i][1];
      } else {
        break;
      }
    }
    if (targetExpr !== lastExpr) {
      hero.setExpression(targetExpr, { duration: 0.45 });
      lastExpr = targetExpr;
    }
  }

  // =========================================================================
  // ANIMASI NPC & PROPERTI (FUNGSI MURNI DARI t)
  // =========================================================================
  const _tileDummy = new THREE.Object3D();
  const _tileBasePos = new THREE.Vector3();
  const _tileQuat = new THREE.Quaternion();
  const _tileScale = new THREE.Vector3();
  const _origMatrices = [];
  if (refs.boardTiles) {
    for (let k = 0; k < refs.flipIdx.length; k++) {
      const m = new THREE.Matrix4();
      refs.boardTiles.getMatrixAt(refs.flipIdx[k], m);
      _origMatrices.push(m);
    }
  }

  function updatePropsAndNPCs(t) {
    // 1. Penjual A: geleng kepala 5.4-6.4 + angkat bahu halus
    if (refs.sellerA) {
      if (t >= 5.4 && t <= 6.4) {
        const dt = t - 5.4;
        refs.sellerA.parts.head.rotation.y = 0.32 * Math.sin(dt * 13.8) * (1 - dt / 1.0);
      } else {
        refs.sellerA.parts.head.rotation.y = 0;
      }
      refs.sellerA.parts.upper.rotation.x = 0.05 * Math.sin(t * 1.3);
      refs.sellerA.update(t);
    }

    // 2. Ayam A: mematuk
    refs.chickens.forEach((ch, idx) => {
      const peck = Math.pow(Math.max(0, Math.sin(t * 1.7 + idx * 2.1)), 6);
      ch.pivot.rotation.x = 0.55 * peck;
      ch.pivot.position.y = 0.16 - 0.025 * peck;
    });

    // 3. Bandul timbangan A (periode 1.418 dtk)
    if (refs.scaleArmA) {
      refs.scaleArmA.rotation.z = 0.38 * Math.sin((2 * Math.PI * t) / PHYSICS.pendulumPeriod);
    }

    // 4. Uap nasi A (8 sprite)
    refs.steamA.forEach((sp, i) => {
      const s = ((t * 0.12 + i / 8) % 1 + 1) % 1;
      sp.position.y = 1.15 + s * 0.85;
      sp.position.x = 1.25 + 0.05 * Math.sin(t * 2 + i);
      sp.position.z = -1.55 + 0.05 * Math.cos(t * 2 + i);
      sp.material.opacity = 0.34 * (1 - s) * s * 4;
      const sc = 0.22 * (0.6 + s);
      sp.scale.set(sc, sc, 1);
    });

    // 5. Petak papan B berbalik (12 indeks flipIdx)
    if (refs.boardTiles && _origMatrices.length === refs.flipIdx.length) {
      for (let k = 0; k < refs.flipIdx.length; k++) {
        const idx = refs.flipIdx[k];
        const p = ((t * 0.24 + k / 12) % 1 + 1) % 1;
        const ang = p < 0.25 ? Math.sin(p * Math.PI * 2) * 0.9 : 0;
        _origMatrices[k].decompose(_tileBasePos, _tileQuat, _tileScale);
        _tileDummy.position.copy(_tileBasePos);
        _tileDummy.rotation.set(ang, 0, 0);
        _tileDummy.scale.copy(_tileScale);
        _tileDummy.updateMatrix();
        refs.boardTiles.setMatrixAt(idx, _tileDummy.matrix);
      }
      refs.boardTiles.instanceMatrix.needsUpdate = true;
    }

    // 6. Debu B + lampu gantung B
    refs.dustB.forEach((dsp) => {
      const { baseX, baseY, baseZ, phase, speed } = dsp.userData;
      dsp.position.set(
        baseX + Math.sin(t * speed + phase) * 0.3,
        baseY + Math.sin(t * speed * 0.7 + phase * 1.7) * 0.2,
        baseZ
      );
    });
    refs.lampsB.forEach((lp, i) => {
      lp.rotation.z = 0.025 * Math.sin(t * 0.85 + i * 1.4);
    });

    // 7. Kasir C + 8 kelapa jatuh + rollCoconut fisika
    if (refs.cashierC) {
      let dropArm = 0;
      const cocoTargets = [
        [0.0, 1.13, -0.05],
        [0.18, 1.13, -0.05],
        [-0.18, 1.13, -0.05],
        [0.09, 1.13, 0.12],
        [-0.09, 1.13, 0.12],
        [0.09, 1.27, 0.02],
        [-0.09, 1.27, 0.02],
        [0.0, 1.4, 0.03]
      ];
      refs.coconuts.forEach((coco, i) => {
        const ti = 30.3 + i * 0.72;
        if (t < ti) {
          coco.visible = false;
        } else {
          coco.visible = true;
          const k = clamp((t - ti) / 0.22, 0, 1);
          const easeIn = k * k;
          const tgt = cocoTargets[i];
          coco.position.set(
            lerp(0.35, tgt[0], easeIn),
            lerp(1.55, tgt[1], easeIn),
            lerp(0.15, tgt[2], easeIn)
          );
          if (t >= ti - 0.12 && t <= ti + 0.22) {
            dropArm = Math.max(dropArm, Math.sin(clamp((t - (ti - 0.12)) / 0.34, 0, 1) * Math.PI));
          }
        }
      });
      refs.cashierC.parts.shoulderR.rotation.x = lerp(-0.35, -1.25, dropArm);
      refs.cashierC.parts.elbowR.rotation.x = lerp(-0.2, -0.45, dropArm);
      refs.cashierC.update(t);
    }
    if (refs.shopperC) {
      refs.shopperC.update(t);
    }

    // rollCoconut (lokal gC: x = worldX - 240)
    if (refs.rollCoconut) {
      const rc = refs.rollCoconut;
      if (t < 34.6) {
        rc.position.set(-0.85, 1.13, 3.5);
        rc.rotation.set(0, 0, 0);
      } else if (t < 35.03) {
        const k = invLerp(34.6, 35.03, t);
        rc.position.set(lerp(-0.85, -1.05, k), 1.13, 3.5);
        rc.rotation.z = k * 2.2;
      } else if (t < 35.46) {
        const dt = t - 35.03;
        const y = Math.max(0.09, 1.13 - 4.905 * dt * dt);
        rc.position.set(-1.05 - dt * 0.22, y, 3.5 - dt * 0.12);
        rc.rotation.z = 2.2 + dt * 6.0;
      } else if (t < 35.7) {
        const k = invLerp(35.46, 35.7, t);
        const bounce = Math.sin(k * Math.PI) * 0.06;
        rc.position.set(lerp(-1.14, -1.22, k), 0.09 + bounce, lerp(3.45, 3.41, k));
        rc.rotation.z = 4.77 + k * 1.1;
      } else {
        const k = ss(35.7, 36.3, t);
        rc.position.set(lerp(-1.22, -1.4, k), 0.09, lerp(3.41, 3.35, k));
        rc.rotation.z = 5.87 + k * 2.0;
      }
    }

    // 8. Ayam gaji C & Babi C & Panel lampu C
    if (refs.salaryChicken) {
      const peck = Math.pow(Math.max(0, Math.sin(t * 1.7 + 0.9)), 6);
      refs.salaryChicken.pivot.rotation.x = 0.55 * peck;
    }
    if (refs.salaryPig) {
      const frac = (t * 0.23) % 1;
      refs.salaryPig.rotation.z = frac < 0.06 ? 0.04 * Math.sin(t * 14) : 0;
    }
    if (refs.lampPanelsC && refs.lampPanelsC.length > 0) {
      const em = 0.85 + 0.05 * Math.sin(t * 2.3);
      refs.lampPanelsC[0].material.emissiveIntensity = em;
    }

    // 9. Pekerja D (tangga x = 3.1 lokal gD, z dari 1.8 ke -2.6)
    const workers = [
      { fig: refs.workerA, off: 0.0 },
      { fig: refs.workerB, off: 4.6 }
    ];
    workers.forEach(({ fig, off }) => {
      if (!fig) return;
      const u = ((t * PHYSICS.workerSpeed + off) % 9.2 + 9.2) % 9.2;
      const goingUp = u < 4.6;
      const prog = goingUp ? u / 4.6 : (9.2 - u) / 4.6;
      const wz = lerp(1.8, -2.6, prog);
      const rawStep = clamp((-wz + 0.4) / 1.55 + 1, 0, 4);
      const wy = 0.55 * rawStep;
      const dist = prog * 4.6;
      const bob = applyWalkPose(fig, dist, 1.0);
      fig.group.position.set(3.1, wy + bob, wz);
      fig.group.rotation.y = goingUp ? Math.PI : 0;
      fig.update(t);
    });

    // 10. Awan D, coinD, ringD, sunDiscD
    refs.cloudsD.forEach((cl) => {
      const { baseX, baseY, baseZ, speed } = cl.userData;
      cl.position.set(baseX + Math.sin(t * 0.05 + speed * 10) * 0.8, baseY, baseZ);
    });

    if (refs.coinD) {
      if (t < 52.29) {
        refs.coinD.position.set(4.4, 1.7, -4.2);
        refs.coinD.scale.set(0.55, 0.55, 0.55);
        refs.coinD.rotation.y = t * 0.35;
      } else {
        const k = ss(52.29, 53.6, t);
        refs.coinD.position.set(
          lerp(4.4, -1.2, k),
          lerp(1.7, 2.35, k) + Math.sin((t - 52.29) * 2.2) * 0.08 * k,
          lerp(-4.2, -5.5, k)
        );
        const sc = lerp(0.55, 1.5, k);
        refs.coinD.scale.set(sc, sc, sc);
        refs.coinD.rotation.y = (1 - k) * t * 0.7 + k * Math.sin(t * 0.5) * 0.15;
        const cMesh = refs.coinD.children[0];
        if (cMesh && cMesh.material) {
          cMesh.material.emissiveIntensity = lerp(0.25, 0.9, k);
        }
      }
    }

    if (refs.ringD) {
      refs.ringD.visible = t >= 42.2;
      if (refs.ringD.visible) {
        const rIn = ss(42.2, 42.9, t);
        const rSc = lerp(0.6, 1.0, rIn);
        refs.ringD.scale.set(rSc, rSc, rSc);
        refs.ringD.position.set(_heroPos.x - SET_X.D, _heroPos.y + 1.05, _heroPos.z);
        refs.ringItems.forEach((it, i) => {
          const ang = PHYSICS.ringOmega * t + i * ((Math.PI * 2) / 5);
          it.position.set(Math.cos(ang) * 0.85, 0.06 * Math.sin(t * 1.3 + i), Math.sin(ang) * 0.85);
          it.rotation.y = -ang;
        });
      }
    }

    if (refs.sunDiscD && refs.sunDiscD.material) {
      refs.sunDiscD.material.emissiveIntensity = 0.9 + 0.08 * Math.sin(t * 0.8);
    }
  }

  // =========================================================================
  // SISTEM KAMERA
  // =========================================================================
  const _camPos = new THREE.Vector3();
  const _camTgt = new THREE.Vector3();
  const _vTmp1 = new THREE.Vector3();
  const _vTmp2 = new THREE.Vector3();

  function resolveTarget(spec, out) {
    if (spec === 'HERO') {
      out.copy(_heroTargetPos);
    } else {
      out.set(spec[0], spec[1], spec[2]);
    }
    return out;
  }

  function evalKeyList(keys, t, outPos, outTgt) {
    if (t <= keys[0][0]) {
      outPos.set(keys[0][1][0], keys[0][1][1], keys[0][1][2]);
      return resolveTarget(keys[0][2], outTgt);
    }
    const last = keys[keys.length - 1];
    if (t >= last[0]) {
      outPos.set(last[1][0], last[1][1], last[1][2]);
      return resolveTarget(last[2], outTgt);
    }
    for (let i = 0; i < keys.length - 1; i++) {
      const k0 = keys[i];
      const k1 = keys[i + 1];
      if (t >= k0[0] && t <= k1[0]) {
        const s = ss(k0[0], k1[0], t);
        outPos.set(
          lerp(k0[1][0], k1[1][0], s),
          lerp(k0[1][1], k1[1][1], s),
          lerp(k0[1][2], k1[1][2], s)
        );
        resolveTarget(k0[2], _vTmp1);
        resolveTarget(k1[2], _vTmp2);
        outTgt.lerpVectors(_vTmp1, _vTmp2, s);
        return outTgt;
      }
    }
    return outTgt;
  }

  const KEYS_A = [
    [0.0, [0, 1.7, 6.6], 'HERO'],
    [1.9, [0, 1.55, 4.7], 'HERO'],
    [3.9, [2.7, 1.5, 4.3], 'HERO'],
    [6.4, [-2.6, 1.5, 3.4], 'HERO'],
    [9.2, [-1.4, 1.5, 3.2], 'HERO'],
    [11.7, [-2.9, 1.7, 4.9], 'HERO'],
    [14.3, [2.2, 1.6, 4.6], 'HERO']
  ];

  const KEYS_B = [
    [15.3, [118.1, 0.6, 6.3], [120.6, 2.3, -3]],
    [18.0, [118.4, 0.65, 6.0], [120.7, 2.5, -3]],
    [21.6, [119.0, 1.5, 4.6], [120.4, 3.3, -3]]
  ];

  const KEYS_C = [
    [22.45, [237.4, 2.5, -3.2], 'HERO'],
    [24.2, [238.2, 3.1, -4.6], 'HERO'],
    [26.5, [238.7, 3.9, -6.2], [241.3, 0.6, 1.8]],
    [29.7, [237.2, 1.6, -0.6], 'HERO'],
    [33.0, [237.9, 1.5, 5.9], [240, 1.0, 3.6]],
    [36.0, [238.7, 1.35, 5.2], [240, 1.05, 3.6]]
  ];

  function evalOrbitD(t, outPos, outTgt) {
    const k = invLerp(42.2, 47.1, t);
    const azDeg = lerp(-38, 32, ss(42.2, 47.1, t));
    const az = (azDeg * Math.PI) / 180;
    const radius = 4.3;
    outTgt.set(_heroPos.x, _heroPos.y + 1.05, _heroPos.z);
    outPos.set(
      outTgt.x + Math.sin(az) * radius,
      _heroPos.y + 2.35 + 0.25 * Math.sin(k * Math.PI),
      outTgt.z + Math.cos(az) * radius
    );
  }

  function updateCamera(t) {
    const app = typeof window !== 'undefined' ? window.__app : null;
    if (!app || !app.camera) return;
    const cam = app.camera;
    const controls = app.controls;

    let fov = 42;
    let rollZ = 0;

    if (t <= 14.3) {
      evalKeyList(KEYS_A, t, _camPos, _camTgt);
    } else if (t < 15.3) {
      // TRANSISI A -> B (14.3 - 15.3)
      const k = invLerp(14.3, 15.3, t);
      const s = ss(14.3, 15.3, t);
      if (k < 0.35) {
        const sub = ss(0, 0.35, k);
        _camPos.set(lerp(2.2, 8.0, sub), lerp(1.6, 6.0, sub), lerp(4.6, -1.0, sub));
      } else {
        const sub = ss(0.35, 1.0, k);
        _camPos.set(lerp(8.0, 118.1, sub), lerp(6.0, 0.6, sub), lerp(-1.0, 6.3, sub));
      }
      _camTgt.set(
        lerp(_heroTargetPos.x, 120.6, s),
        lerp(_heroTargetPos.y, 2.3, s),
        lerp(_heroTargetPos.z, -3, s)
      );
      fov = 42 + 18 * Math.sin(Math.PI * k);
    } else if (t <= 21.6) {
      evalKeyList(KEYS_B, t, _camPos, _camTgt);
    } else if (t < 22.45) {
      // WHIP B -> C (21.6 - 22.45)
      const k = invLerp(21.6, 22.45, t);
      const s = ss(21.6, 22.45, t);
      _camPos.set(lerp(119.0, 237.4, s), lerp(1.5, 2.5, s), lerp(4.6, -3.2, s));
      _camTgt.set(
        lerp(120.4, _heroTargetPos.x, s),
        lerp(3.3, _heroTargetPos.y, s),
        lerp(-3, _heroTargetPos.z, s)
      );
      rollZ = 0.12 * Math.sin(Math.PI * k);
      fov = 42 + 16 * Math.sin(Math.PI * k);
    } else if (t <= 36.0) {
      evalKeyList(KEYS_C, t, _camPos, _camTgt);
    } else if (t < 37.3) {
      // TRANSISI C -> D (36.0 - 37.3)
      const s = ss(36.0, 37.3, t);
      if (t < 36.6) {
        const sub = ss(36.0, 36.6, t);
        _camPos.set(lerp(238.7, 240.0, sub), lerp(1.35, 5.6, sub), lerp(5.2, -0.5, sub));
      } else {
        const sub = ss(36.6, 37.3, t);
        _camPos.set(lerp(240.0, 353.5, sub), lerp(5.6, 3.0, sub), lerp(-0.5, 7.0, sub));
      }
      _camTgt.set(lerp(240, 360, s), lerp(1.05, 1.3, s), lerp(3.6, -0.5, s));
    } else if (t <= 41.8) {
      const s = ss(37.3, 41.8, t);
      _camPos.set(lerp(353.5, 356.5, s), lerp(3.0, 2.4, s), lerp(7.0, 6.2, s));
      _camTgt.set(
        lerp(360, _heroTargetPos.x, s),
        lerp(1.3, _heroTargetPos.y, s),
        lerp(-0.5, _heroTargetPos.z, s)
      );
    } else if (t < 42.2) {
      // Jembatan mulus ke awal orbit D
      const s = ss(41.8, 42.2, t);
      evalOrbitD(42.2, _vTmp1, _vTmp2);
      _camPos.set(lerp(356.5, _vTmp1.x, s), lerp(2.4, _vTmp1.y, s), lerp(6.2, _vTmp1.z, s));
      _camTgt.lerpVectors(_heroTargetPos, _vTmp2, s);
    } else if (t <= 47.1) {
      evalOrbitD(t, _camPos, _camTgt);
    } else {
      // KEY D lanjut (47.1 - 56.96)
      evalOrbitD(47.1, _vTmp1, _vTmp2);
      const heroY = 0.55;
      const keysDAfter = [
        [47.1, [_vTmp1.x, _vTmp1.y, _vTmp1.z], 'HERO'],
        [49.5, [358.9, heroY + 1.45, 4.1], 'HERO'],
        [52.3, [359.2, heroY + 1.4, 3.7], 'HERO'],
        [56.96, [361.9, 2.7, 5.3], [359.6, 1.35, -0.3]]
      ];
      evalKeyList(keysDAfter, t, _camPos, _camTgt);
    }

    cam.position.copy(_camPos);
    if (controls && controls.target) {
      controls.target.copy(_camTgt);
    }
    cam.lookAt(_camTgt);
    if (rollZ !== 0) {
      cam.rotation.z += rollZ;
    }
    if (Math.abs(cam.fov - fov) > 1e-3) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }

    if (typeof window !== 'undefined') {
      window.__focusX = _camTgt.x;
      window.__focusZ = _camTgt.z;
    }
  }

  // =========================================================================
  // KARTU DOM
  // =========================================================================
  const CARD_SPECS = [
    { id: 'card-hook', start: 0.0, end: 3.91 },
    { id: 'card-tolak', start: 3.91, end: 9.23 },
    { id: 'card-rantai', start: 9.23, end: 14.72 },
    { id: 'card-kurs', start: 14.72, end: 22.01 },
    { id: 'card-super', start: 22.01, end: 29.68 },
    { id: 'card-gaji', start: 29.68, end: 36.42 },
    { id: 'card-inca', start: 36.42, end: 42.2 },
    { id: 'card-berkesan', start: 42.2, end: 47.56 },
    { id: 'card-tanya', start: 47.56, end: 52.29 },
    { id: 'card-tease', start: 52.29, end: 56.96 }
  ];

  function updateCards(t) {
    if (typeof document === 'undefined') return;

    const seriesEl = document.getElementById('card-series');
    if (seriesEl) {
      if (t >= 0 && t < 52.29) {
        const fadeOutSeries = 1 - invLerp(52.09, 52.29, t);
        seriesEl.style.opacity = String(clamp(fadeOutSeries, 0, 1));
        seriesEl.style.transform = 'translateY(0px) scale(1)';
      } else {
        seriesEl.style.opacity = '0';
      }
    }

    for (let i = 0; i < CARD_SPECS.length; i++) {
      const c = CARD_SPECS[i];
      const el = document.getElementById(c.id);
      if (!el) continue;
      if (t < c.start || t >= c.end) {
        el.style.opacity = '0';
        el.style.transform = 'translateY(10px) scale(0.92)';
        continue;
      }
      const kIn = clamp((t - c.start) / 0.18, 0, 1);
      const kOut = clamp((c.end - t) / 0.15, 0, 1);
      const alpha = kIn * kOut;
      const ty = (1 - kIn) * 10;
      const sc = 0.92 + 0.08 * kIn;
      el.style.opacity = alpha.toFixed(4);
      el.style.transform = `translateY(${ty.toFixed(2)}px) scale(${sc.toFixed(4)})`;
    }
  }

  // =========================================================================
  // PIPELINE APPLYFRAME / RECORDFRAME / UPDATE
  // =========================================================================
  function applyFrame(tRaw) {
    const t = clamp(tRaw, 0, TOTAL);
    updateHeroAndProps(t);
    updatePropsAndNPCs(t);
    updateHeroExpression(t);
    updateCamera(t);
    updateCards(t);
    hero.update(t);
  }

  function recordFrame(tt) {
    applyFrame(tt + TOFF);
  }

  let previewStartNow = null;
  function update(now) {
    if (previewStartNow === null) {
      previewStartNow = now;
    }
    const elapsed = (now - previewStartNow) % TOTAL;
    applyFrame(elapsed);
  }

  applyFrame(0);

  return { group, recordFrame, update };
}
