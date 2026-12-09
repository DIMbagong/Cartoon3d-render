import * as THREE from 'three';
import { Kit, place, lathe, canvasTex, rng } from './kit.js';

const TOTAL = 59.5;
const SEG = { B: 15.1, C: 28.4, D: 48.9 };
const SET_OFFSET = { A: 0, B: 120, C: 240, D: 360 };
const FPS = 30;
const TOTAL_FRAMES = Math.ceil(TOTAL * FPS) + 2;

const TOFF = (() => {
  try {
    const v = parseFloat(new URLSearchParams(location.search).get('toff'));
    return Number.isFinite(v) ? v : 0;
  } catch (_) {
    return 0;
  }
})();

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const ss = (t, a = 0, b = 1) => {
  const x = clamp((t - a) / (b - a), 0, 1);
  return x * x * x * (x * (x * 6 - 15) + 10);
};
const samp = (arr, t) => {
  const f = clamp(t * FPS, 0, arr.length - 1);
  const i0 = Math.floor(f);
  const i1 = Math.min(i0 + 1, arr.length - 1);
  return lerp(arr[i0], arr[i1], f - i0);
};
const fmtID = (n, dec = 0) => {
  const fixed = Number(n).toFixed(dec);
  const parts = fixed.split('.');
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return dec > 0 ? `${parts[0]},${parts[1]}` : parts[0];
};

// Kurva waktu tau untuk slow-motion pada jatuh bola matahari pertama (t = 2.2 .. 4.2)
const TAU_TABLE = new Float32Array(TOTAL_FRAMES);
(() => {
  const dt = 1 / FPS;
  let tau = 0;
  for (let i = 0; i < TOTAL_FRAMES; i++) {
    const t = i * dt;
    TAU_TABLE[i] = tau;
    let rate = 1.0;
    if (t >= 2.2 && t <= 4.2) {
      const u = (t - 2.2) / 2.0;
      const dip = Math.sin(u * Math.PI);
      rate = 1.0 - 0.7 * dip * dip;
    }
    tau += rate * dt;
  }
})();
const getTau = (t) => samp(TAU_TABLE, t);

// Helper bentuk daun elips dua sisi
function makeLeaf(len = 0.42, wid = 0.22, color = 0x4ca638) {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(wid * 0.75, len * 0.25, wid * 0.85, len * 0.75, 0, len);
  shape.bezierCurveTo(-wid * 0.85, len * 0.75, -wid * 0.75, len * 0.25, 0, 0);
  const geo = new THREE.ShapeGeometry(shape, 14);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const arch = Math.sin((y / len) * Math.PI) * 0.04;
    const cup = (x * x) / (wid * wid + 1e-4) * 0.025;
    pos.setZ(i, arch - cup);
  }
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.55,
    metalness: 0.02,
    side: THREE.DoubleSide
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// Figur manusia tinggi total 1.72 m
function makeFigure(warnaKulit = 0xe8b896, warnaBaju = 0x3b82f6, warnaCelana = 0x1e293b) {
  const root = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: warnaKulit, roughness: 0.65 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: warnaBaju, roughness: 0.75 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: warnaCelana, roughness: 0.8 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x22252a, roughness: 0.7 });

  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.2), pantsMat);
  pelvis.position.y = 0.86;
  pelvis.castShadow = true;
  root.add(pelvis);

  const chest = new THREE.Mesh(new THREE.CapsuleGeometry(0.155, 0.26, 6, 12), shirtMat);
  chest.scale.set(1.12, 1.0, 0.76);
  chest.position.y = 1.15;
  chest.castShadow = true;
  root.add(chest);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.1, 10), skinMat);
  neck.position.y = 1.41;
  root.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.125, 16, 14), skinMat);
  head.scale.set(0.94, 1.08, 0.98);
  head.position.y = 1.585; // puncak kepala di 1.72 m
  head.castShadow = true;
  root.add(head);

  const makeLimb = (rTop, rBot, len, mat) => {
    const g = new THREE.Group();
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, len, 10), mat);
    m.position.y = -len * 0.5;
    m.castShadow = true;
    g.add(m);
    return g;
  };

  const legL = makeLimb(0.075, 0.055, 0.78, pantsMat);
  legL.position.set(-0.095, 0.82, 0);
  const shoeL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.06, 0.21), shoeMat);
  shoeL.position.set(0, -0.78, 0.04);
  legL.add(shoeL);

  const legR = makeLimb(0.075, 0.055, 0.78, pantsMat);
  legR.position.set(0.095, 0.82, 0);
  const shoeR = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.06, 0.21), shoeMat);
  shoeR.position.set(0, -0.78, 0.04);
  legR.add(shoeR);

  const armL = makeLimb(0.055, 0.042, 0.56, skinMat);
  armL.position.set(-0.22, 1.32, 0);
  const sleeveL = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.06, 0.18, 10), shirtMat);
  sleeveL.position.y = -0.09;
  armL.add(sleeveL);

  const armR = makeLimb(0.055, 0.042, 0.56, skinMat);
  armR.position.set(0.22, 1.32, 0);
  const sleeveR = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.06, 0.18, 10), shirtMat);
  sleeveR.position.y = -0.09;
  armR.add(sleeveR);

  root.add(legL, legR, armL, armR);
  root.userData = { pelvis, chest, head, legL, legR, armL, armR, leaves: [] };
  return root;
}

// Varian hero berkulit hijau muda + mahkota 7 daun elips besar
function makeHero() {
  const fig = makeFigure(0x7ec850, 0x3b8a3e, 0x264635);
  const { head, chest } = fig.userData;
  const leafGroup = new THREE.Group();
  const crownSpecs = [
    { p: [0, 0.11, 0.01], r: [-0.35, 0, 0], s: 1.05, c: 0x56b840 },
    { p: [-0.08, 0.09, -0.02], r: [-0.25, 0.4, 0.55], s: 0.95, c: 0x4ca638 },
    { p: [0.08, 0.09, -0.02], r: [-0.25, -0.4, -0.55], s: 0.95, c: 0x64c74c },
    { p: [-0.05, 0.06, -0.09], r: [-0.75, 0.3, 0.35], s: 1.0, c: 0x439632 },
    { p: [0.05, 0.06, -0.09], r: [-0.75, -0.3, -0.35], s: 1.0, c: 0x56b840 }
  ];
  crownSpecs.forEach((sp) => {
    const lf = makeLeaf(0.44, 0.21, sp.c);
    lf.position.set(...sp.p);
    lf.rotation.set(...sp.r);
    lf.scale.setScalar(sp.s);
    head.add(lf);
    fig.userData.leaves.push(lf);
  });
  // 2 daun besar di punggung atas
  [-1, 1].forEach((dir) => {
    const backLf = makeLeaf(0.56, 0.26, 0x4ca638);
    backLf.position.set(dir * 0.06, 0.1, -0.13);
    backLf.rotation.set(-0.95, dir * 0.45, dir * 0.55);
    chest.add(backLf);
    fig.userData.leaves.push(backLf);
  });
  fig.add(leafGroup);
  return fig;
}

function makeTree(seed = 1, scale = 1.0) {
  const rand = rng(seed);
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6d4c3d, roughness: 0.9 });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.3, 2.5, 10), trunkMat);
  trunk.position.y = 1.25;
  trunk.castShadow = true;
  g.add(trunk);

  const leafColors = [0x3d8c33, 0x4ca63e, 0x2f7527, 0x5ab54a];
  const puffs = [
    [0, 3.1, 0, 1.35],
    [-0.85, 2.75, 0.35, 0.95],
    [0.9, 2.8, -0.25, 1.0],
    [0.15, 2.7, 0.85, 0.9],
    [-0.2, 3.7, -0.2, 0.95]
  ];
  puffs.forEach((pf, idx) => {
    const mat = new THREE.MeshStandardMaterial({
      color: leafColors[idx % leafColors.length],
      roughness: 0.8
    });
    const m = new THREE.Mesh(new THREE.SphereGeometry(pf[3] * (0.94 + rand() * 0.12), 14, 12), mat);
    m.position.set(pf[0], pf[1], pf[2]);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
  });
  g.scale.setScalar(scale);
  return g;
}

// Kanvas billboard papan teks (maks 34 karakter per baris)
function boardTexture(lines, opts = {}) {
  const w = 640;
  const h = lines.length > 1 ? 220 : 150;
  const bg = opts.bg || '#f6edd9';
  const border = opts.border || '#6b4423';
  const fg = opts.fg || '#1f291e';
  const accent = opts.accent || '#3b8a3e';
  return canvasTex(w, h, (ctx) => {
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.roundRect(10, 10, w - 20, h - 20, 22);
    ctx.fill();
    ctx.lineWidth = 10;
    ctx.strokeStyle = border;
    ctx.stroke();

    ctx.fillStyle = accent;
    ctx.fillRect(28, 26, w - 56, 12);

    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const fontSize = lines.length > 1 ? 44 : 50;
    ctx.font = `800 ${fontSize}px system-ui, -apple-system, sans-serif`;
    const startY = h * 0.5 + 6 - ((lines.length - 1) * (fontSize + 10)) * 0.5;
    lines.forEach((raw, i) => {
      const txt = String(raw).slice(0, 34);
      ctx.fillText(txt, w * 0.5, startY + i * (fontSize + 10));
    });
  });
}

const BILLBOARDS = [];
function makeBoard(parent, lines, pos, opts = {}) {
  const width = opts.width || 1.55;
  const height = lines.length > 1 ? width * 0.36 : width * 0.25;
  const holder = new THREE.Group();
  holder.position.set(pos[0], pos[1], pos[2]);

  if (opts.post !== false) {
    const postH = Math.max(0.3, pos[1] - height * 0.45);
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.045, postH, 8),
      new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.85 })
    );
    post.position.y = -postH * 0.5;
    holder.add(post);
  }

  const tex = boardTexture(lines, opts);
  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.65 })
  );
  holder.add(plane);
  parent.add(holder);
  BILLBOARDS.push(plane);
  return holder;
}

// ============================================================================
// PRAHITUNG FISIKA DETERMINISTIK (dt = 1/240, g = 9.81, disampel di 30 fps)
// ============================================================================
const REPORT = { sun: null, leaf: null };
const PHYS_DT = 1 / 240;
const GRAV = 9.81;

// P1: 5 bola cahaya jatuh di Set A pada waktu tau mulai tau=2.2, jeda ~2.25s dalam tau
const SUN_BALLS_COUNT = 5;
const SUN_START_TAU = [2.2, 4.45, 6.7, 8.95, 11.2];
const SUN_Y_START = 3.2;
const SUN_Y_PLATE = 0.72; // permukaan piring (0.56) + jari-jari bola (0.16)
const sunYArr = Array.from({ length: SUN_BALLS_COUNT }, () => new Float32Array(TOTAL_FRAMES));
const sunArrivedArr = new Float32Array(TOTAL_FRAMES);

(() => {
  let firstFallTime = 0;
  let firstImpactV = 0;

  for (let b = 0; b < SUN_BALLS_COUNT; b++) {
    const t0 = SUN_START_TAU[b];
    let y = SUN_Y_START;
    let vy = 0;
    let bounces = 0;
    let settled = false;
    let simT = t0;
    let frameIdx = 0;

    while (frameIdx < TOTAL_FRAMES) {
      const fTau = frameIdx / FPS;
      while (simT < fTau && !settled) {
        vy -= GRAV * PHYS_DT;
        y += vy * PHYS_DT;
        simT += PHYS_DT;
        if (y <= SUN_Y_PLATE) {
          if (b === 0 && bounces === 0) {
            firstFallTime = Number((simT - t0).toFixed(3));
            firstImpactV = Number(Math.abs(vy).toFixed(3));
          }
          y = SUN_Y_PLATE;
          if (bounces < 2) {
            vy = -vy * 0.3;
            bounces += 1;
          } else {
            vy = 0;
            settled = true;
          }
        }
      }
      sunYArr[b][frameIdx] = fTau < t0 ? SUN_Y_START : y;
      frameIdx++;
    }
  }

  for (let i = 0; i < TOTAL_FRAMES; i++) {
    const fTau = i / FPS;
    let count = 0;
    for (let b = 0; b < SUN_BALLS_COUNT; b++) {
      if (fTau >= SUN_START_TAU[b] + 0.75 && sunYArr[b][i] <= SUN_Y_PLATE + 0.015) {
        count += 1;
      }
    }
    sunArrivedArr[i] = count;
  }

  REPORT.sun = {
    fallTime: firstFallTime,
    impactV: firstImpactV,
    balls: SUN_BALLS_COUNT
  };
})();

// P2: Daun lebar jatuh di Set B dari y=3.4 ke y=0.95 mulai t=23.9 dengan drag kuadrat
const leafYArr = new Float32Array(TOTAL_FRAMES);
const leafXArr = new Float32Array(TOTAL_FRAMES);
(() => {
  const tStart = 23.9;
  const y0 = 3.4;
  const yGround = 0.95;
  const vTerm = 1.1;
  const kDrag = GRAV / (vTerm * vTerm);
  let y = y0;
  let vy = 0;
  let simT = tStart;
  let landedTime = 0;
  let landed = false;

  for (let i = 0; i < TOTAL_FRAMES; i++) {
    const t = i / FPS;
    if (t <= tStart) {
      leafYArr[i] = y0;
      leafXArr[i] = 0;
      continue;
    }
    while (simT < t && !landed) {
      const ay = -GRAV + kDrag * vy * Math.abs(vy);
      vy += ay * PHYS_DT;
      y += vy * PHYS_DT;
      simT += PHYS_DT;
      if (y <= yGround) {
        y = yGround;
        vy = 0;
        landed = true;
        landedTime = Number((simT - tStart).toFixed(3));
      }
    }
    leafYArr[i] = y;
    const progress = clamp((y0 - y) / (y0 - yGround), 0, 1);
    const swayEnv = Math.sin(progress * Math.PI);
    leafXArr[i] = Math.sin((t - tStart) * 4.2) * 0.34 * swayEnv;
  }

  REPORT.leaf = {
    fallTime: landedTime,
    terminalV: vTerm
  };
})();

if (typeof window !== 'undefined') {
  window.__physicsReport = REPORT;
}

// ============================================================================
// PEMBANGUNAN SET A — PADANG BERJEMUR
// ============================================================================
function buildSetA(gA) {
  // Lantai rumput 40x14 m berbintik
  const grassTex = canvasTex(512, 256, (ctx) => {
    const r = rng(101);
    ctx.fillStyle = '#58a83c';
    ctx.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 2400; i++) {
      ctx.fillStyle = r() > 0.5 ? '#66b847' : '#4a9431';
      ctx.fillRect(r() * 512, r() * 256, 3, 5);
    }
  });
  grassTex.wrapS = THREE.RepeatWrapping;
  grassTex.wrapT = THREE.RepeatWrapping;
  grassTex.repeat.set(6, 2);

  const lawn = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 14),
    new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.92 })
  );
  lawn.rotation.x = -Math.PI / 2;
  lawn.receiveShadow = true;
  gA.add(lawn);

  // Jalur setapak pasir membujur sebagai rel mata
  const path = new THREE.Mesh(
    new THREE.PlaneGeometry(36, 1.35),
    new THREE.MeshStandardMaterial({ color: 0xe6cfa3, roughness: 0.95 })
  );
  path.rotation.x = -Math.PI / 2;
  path.position.set(0, 0.01, -2.2);
  path.receiveShadow = true;
  gA.add(path);

  // Tikar oranye hero di (0, 0.06, 0)
  const heroMat = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 0.04, 2.15),
    new THREE.MeshStandardMaterial({ color: 0xff8c42, roughness: 0.85 })
  );
  heroMat.position.set(0, 0.03, 0);
  heroMat.receiveShadow = true;
  gA.add(heroMat);

  // Hero berbaring menghadap atas (di atas tikar y=0.06)
  const heroPivot = new THREE.Group();
  heroPivot.position.set(0, 0.14, 0.72);
  const hero = makeHero();
  hero.rotation.x = -Math.PI / 2;
  hero.userData.armL.rotation.z = 0.25;
  hero.userData.armR.rotation.z = -0.25;
  heroPivot.add(hero);
  gA.add(heroPivot);

  // Meja kecil + piring penampung + tabung kaca di kanan hero (1.6, y, 0.8)
  const tableGroup = new THREE.Group();
  tableGroup.position.set(1.6, 0, 0.8);
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x9c663b, roughness: 0.75 });
  const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.06, 20), woodMat);
  tableTop.position.y = 0.52;
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;
  tableGroup.add(tableTop);

  [[-0.35, -0.35], [0.35, -0.35], [-0.35, 0.35], [0.35, 0.35]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.5, 8), woodMat);
    leg.position.set(lx, 0.25, lz);
    tableGroup.add(leg);
  });

  // Piring penampung di tengah meja (1.6, 0.55, 0.8)
  const plate = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.24, 0.05, 20),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 })
  );
  plate.position.set(0, 0.56, 0);
  plate.receiveShadow = true;
  tableGroup.add(plate);

  // Tabung kaca di samping piring di atas meja
  const tubeX = 0.44;
  const tubeZ = -0.18;
  const tubeH = 1.5;
  const tubeR = 0.34;
  const glassTube = new THREE.Mesh(
    new THREE.CylinderGeometry(tubeR, tubeR, tubeH, 24, 1, true),
    new THREE.MeshStandardMaterial({
      color: 0xe0f7fa,
      transparent: true,
      opacity: 0.28,
      roughness: 0.15,
      side: THREE.DoubleSide
    })
  );
  glassTube.position.set(tubeX, 0.55 + tubeH * 0.5, tubeZ);
  tableGroup.add(glassTube);

  const capMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.5, roughness: 0.4 });
  const baseCap = new THREE.Mesh(new THREE.CylinderGeometry(tubeR + 0.02, tubeR + 0.03, 0.06, 24), capMat);
  baseCap.position.set(tubeX, 0.57, tubeZ);
  const topCap = new THREE.Mesh(new THREE.CylinderGeometry(tubeR + 0.02, tubeR + 0.02, 0.05, 24), capMat);
  topCap.position.set(tubeX, 0.55 + tubeH, tubeZ);
  tableGroup.add(baseCap, topCap);

  // Silinder cairan emas di dalam tabung (scale.y diatur di applyFrame)
  const liquidGeo = new THREE.CylinderGeometry(tubeR * 0.88, tubeR * 0.88, tubeH - 0.1, 20);
  liquidGeo.translate(0, (tubeH - 0.1) * 0.5, 0);
  const liquidMesh = new THREE.Mesh(
    liquidGeo,
    new THREE.MeshStandardMaterial({
      color: 0xffd166,
      emissive: 0xff9f1c,
      emissiveIntensity: 0.75,
      roughness: 0.2
    })
  );
  liquidMesh.position.set(tubeX, 0.6, tubeZ);
  liquidMesh.scale.y = 0.001;
  tableGroup.add(liquidMesh);
  gA.add(tableGroup);

  // 5 Bola cahaya matahari
  const sunBalls = [];
  const ballGeo = new THREE.SphereGeometry(0.16, 16, 14);
  const ballMat = new THREE.MeshStandardMaterial({
    color: 0xfff3b0,
    emissive: 0xffb703,
    emissiveIntensity: 1.4,
    roughness: 0.2
  });
  const plateOffsets = [
    [0, 0],
    [-0.13, 0.09],
    [0.13, 0.08],
    [-0.1, -0.11],
    [0.11, -0.1]
  ];
  for (let b = 0; b < SUN_BALLS_COUNT; b++) {
    const bm = new THREE.Mesh(ballGeo, ballMat);
    bm.position.set(1.6 + plateOffsets[b][0], SUN_Y_START, 0.8 + plateOffsets[b][1]);
    gA.add(bm);
    sunBalls.push(bm);
  }

  // Papan kayu kecil dekat piring
  makeBoard(gA, ['PANEN MATAHARI'], [-2.9, 0.95, -1.6], {
    width: 1.45,
    bg: '#f7ebd2',
    border: '#7c4d25'
  });

  // 3 Figur lain berjemur di tikar warna-warni (posisi tersebar)
  const sunbathers = [];
  const otherSpecs = [
    { pos: [-4.6, 0, -0.6], rotY: 0.35, matCol: 0x38bdf8, skin: 0xd99b72, shirt: 0xf43f5e },
    { pos: [-2.8, 0, -4.1], rotY: -0.4, matCol: 0xfacc15, skin: 0x8d5524, shirt: 0x10b981 },
    { pos: [5.4, 0, -3.5], rotY: 0.55, matCol: 0xa78bfa, skin: 0xf1c27d, shirt: 0x0ea5e9 }
  ];
  otherSpecs.forEach((sp) => {
    const grp = new THREE.Group();
    grp.position.set(...sp.pos);
    grp.rotation.y = sp.rotY;
    const mat = new THREE.Mesh(
      new THREE.BoxGeometry(1.05, 0.04, 2.0),
      new THREE.MeshStandardMaterial({ color: sp.matCol, roughness: 0.85 })
    );
    mat.position.y = 0.02;
    grp.add(mat);

    const f = makeFigure(sp.skin, sp.shirt, 0x334155);
    f.position.set(0, 0.13, 0.68);
    f.rotation.x = -Math.PI / 2;
    grp.add(f);
    gA.add(grp);
    sunbathers.push(f);
  });

  // 1 Pohon rindang di kanan jauh + bayangan elips gelap di rumput
  const tree = makeTree(42, 1.35);
  tree.position.set(8.6, 0, -3.8);
  gA.add(tree);

  const treeShadow = new THREE.Mesh(
    new THREE.CircleGeometry(2.3, 24),
    new THREE.MeshBasicMaterial({ color: 0x264d19, transparent: true, opacity: 0.42 })
  );
  treeShadow.rotation.x = -Math.PI / 2;
  treeShadow.scale.set(1.25, 0.85, 1);
  treeShadow.position.set(8.3, 0.02, -3.5);
  gA.add(treeShadow);

  // 2 Payung pantai
  [
    { pos: [-5.6, 0, -1.5], col: 0xef4444 },
    { pos: [6.4, 0, -4.4], col: 0x0284c7 }
  ].forEach((um) => {
    const ug = new THREE.Group();
    ug.position.set(...um.pos);
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.03, 2.1, 8),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0 })
    );
    pole.position.y = 1.05;
    const canopy = new THREE.Mesh(
      new THREE.ConeGeometry(1.25, 0.45, 16),
      new THREE.MeshStandardMaterial({ color: um.col, roughness: 0.7 })
    );
    canopy.position.y = 2.05;
    canopy.castShadow = true;
    ug.add(pole, canopy);
    gA.add(ug);
  });

  // 4 Gumpalan awan putih melayang lambat
  const clouds = [];
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 });
  const cloudBase = [
    [-11, 7.2, -7.5],
    [-3, 8.0, -8.5],
    [5, 7.4, -7.0],
    [13, 7.8, -8.0]
  ];
  cloudBase.forEach((cp, idx) => {
    const cg = new THREE.Group();
    cg.position.set(...cp);
    [
      [0, 0, 0, 1.1],
      [-0.95, -0.15, 0.1, 0.8],
      [0.95, -0.1, -0.1, 0.85],
      [0.2, 0.35, 0.15, 0.75]
    ].forEach((p) => {
      const s = new THREE.Mesh(new THREE.SphereGeometry(p[3], 12, 10), cloudMat);
      s.position.set(p[0], p[1], p[2]);
      cg.add(s);
    });
    gA.add(cg);
    clouds.push({ mesh: cg, baseX: cp[0], speed: 0.18 + idx * 0.03 });
  });

  return { heroPivot, hero, sunBalls, liquidMesh, sunbathers, clouds };
}

// ============================================================================
// PEMBANGUNAN SET B — RUMAH KACA
// ============================================================================
function buildSetB(gB) {
  // Lantai 12x9 m ubin pucat
  const tileTex = canvasTex(512, 384, (ctx) => {
    ctx.fillStyle = '#f4f7f0';
    ctx.fillRect(0, 0, 512, 384);
    ctx.strokeStyle = '#d8e3d2';
    ctx.lineWidth = 4;
    for (let x = 0; x <= 512; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 384);
      ctx.stroke();
    }
    for (let y = 0; y <= 384; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }
  });
  tileTex.wrapS = THREE.RepeatWrapping;
  tileTex.wrapT = THREE.RepeatWrapping;
  tileTex.repeat.set(3, 2);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(12, 9),
    new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.65 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  gB.add(floor);

  // Rangka kaca & panel transparan (celah atap di sisi z positif untuk kamera masuk)
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x8fb892, metalness: 0.25, roughness: 0.5 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xdff3e6,
    transparent: true,
    opacity: 0.18,
    roughness: 0.15,
    side: THREE.DoubleSide
  });

  // Dinding belakang (z = -4.5) & dinding samping (x = -6, x = 6)
  const backGlass = new THREE.Mesh(new THREE.PlaneGeometry(12, 3.6), glassMat);
  backGlass.position.set(0, 1.8, -4.5);
  gB.add(backGlass);

  [-6, 6].forEach((wx) => {
    const sideGlass = new THREE.Mesh(new THREE.PlaneGeometry(9, 3.6), glassMat);
    sideGlass.rotation.y = Math.PI / 2;
    sideGlass.position.set(wx, 1.8, 0);
    gB.add(sideGlass);
  });

  // Tiang rangka vertikal dan balok horizontal
  for (let x = -6; x <= 6; x += 3) {
    const postB = new THREE.Mesh(new THREE.BoxGeometry(0.1, 3.6, 0.1), frameMat);
    postB.position.set(x, 1.8, -4.5);
    gB.add(postB);
  }
  for (let z = -4.5; z <= 4.5; z += 3) {
    [-6, 6].forEach((wx) => {
      const postS = new THREE.Mesh(new THREE.BoxGeometry(0.1, 3.6, 0.1), frameMat);
      postS.position.set(wx, 1.8, z);
      gB.add(postS);
    });
  }
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.12, 0.12), frameMat);
  ridge.position.set(0, 5.1, 0);
  gB.add(ridge);

  // Atap miring hanya pada sisi belakang (z < 0) agar sisi z positif tetap terbuka untuk A7/B1
  const roofBack = new THREE.Mesh(new THREE.PlaneGeometry(12, 4.8), glassMat);
  roofBack.position.set(0, 4.35, -2.25);
  roofBack.rotation.x = Math.PI / 2 - 0.32;
  gB.add(roofBack);

  // 8 Pot tanaman di kiri
  const potMat = new THREE.MeshStandardMaterial({ color: 0xc26d4a, roughness: 0.85 });
  const plantMat = new THREE.MeshStandardMaterial({ color: 0x4ca63e, roughness: 0.75 });
  for (let i = 0; i < 8; i++) {
    const row = i % 2;
    const col = Math.floor(i / 2);
    const px = -4.9 + row * 1.1;
    const pz = -3.2 + col * 1.85;
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.19, 0.42, 14), potMat);
    pot.position.set(px, 0.21, pz);
    pot.castShadow = true;
    const bush = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), plantMat);
    bush.position.set(px, 0.62, pz);
    bush.castShadow = true;
    gB.add(pot, bush);
  }

  // Bingkai ukur 1.34x1.34 m (luas 1,8 m2) di dinding belakang
  const frameGroup = new THREE.Group();
  frameGroup.position.set(0, 1.35, -3.5);
  const pipeMat = new THREE.MeshStandardMaterial({
    color: 0x6ee7b7,
    emissive: 0x10b981,
    emissiveIntensity: 0.9,
    roughness: 0.3
  });
  const s = 1.34;
  const half = s * 0.5;
  const barH = new THREE.BoxGeometry(s + 0.08, 0.06, 0.06);
  const barV = new THREE.BoxGeometry(0.06, s + 0.08, 0.06);
  const topB = new THREE.Mesh(barH, pipeMat);
  topB.position.y = half;
  const botB = new THREE.Mesh(barH, pipeMat);
  botB.position.y = -half;
  const leftB = new THREE.Mesh(barV, pipeMat);
  leftB.position.x = -half;
  const rightB = new THREE.Mesh(barV, pipeMat);
  rightB.position.x = half;
  frameGroup.add(topB, botB, leftB, rightB);

  // Siluet figur manusia gelap di dalam bingkai 1,8 m2
  const silMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });
  const silBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.55, 6, 10), silMat);
  silBody.scale.set(1.1, 1.0, 0.15);
  silBody.position.y = -0.12;
  const silHead = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), silMat);
  silHead.scale.set(1, 1, 0.2);
  silHead.position.y = 0.42;
  frameGroup.add(silBody, silHead);
  gB.add(frameGroup);

  makeBoard(gB, ['1,8 M2 KULITMU'], [-2.6, 1.5, -2.2], {
    width: 1.8,
    bg: '#ecfdf5',
    border: '#059669',
    accent: '#10b981'
  });

  // Hero berdiri dekat bingkai menunjuk (pose lengan statis)
  const heroB = makeHero();
  heroB.position.set(-1.35, 0, -2.7);
  heroB.rotation.y = 0.42;
  heroB.userData.armL.rotation.set(-0.95, 0, -0.55);
  gB.add(heroB);

  // Daun raksasa pembanding (2.4 m) bersandar di dinding kanan
  const giantLeaf = makeLeaf(2.4, 1.15, 0x3d9932);
  giantLeaf.position.set(3.4, 0.25, -2.6);
  giantLeaf.rotation.set(-0.22, -0.45, 0.08);
  gB.add(giantLeaf);

  // Meja ukur kayu di tengah-kanan tempat daun lebar P2 mendarat
  const benchMat = new THREE.MeshStandardMaterial({ color: 0xa47148, roughness: 0.75 });
  const bench = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.08, 1.1), benchMat);
  bench.position.set(1.5, 0.86, 0.4);
  bench.castShadow = true;
  bench.receiveShadow = true;
  gB.add(bench);
  [[-0.72, -0.42], [0.72, -0.42], [-0.72, 0.42], [0.72, 0.42]].forEach(([bx, bz]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.82, 0.08), benchMat);
    leg.position.set(1.5 + bx, 0.41, 0.4 + bz);
    gB.add(leg);
  });

  // Daun lebar P2 (0.9 m) jatuh dari y=3.4 ke meja ukur y=0.95
  const fallingLeaf = makeLeaf(0.9, 0.46, 0x52b740);
  fallingLeaf.rotation.x = Math.PI / 2;
  fallingLeaf.position.set(1.5, 3.4, 0.4);
  gB.add(fallingLeaf);

  // Meteran jarum: kotak putih + jarum merah
  const meterGroup = new THREE.Group();
  meterGroup.position.set(0.8, 1.15, -1.2);
  const meterPedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.14, 0.85, 12),
    new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.4 })
  );
  meterPedestal.position.y = -0.72;
  meterGroup.add(meterPedestal);

  const meterDialTex = canvasTex(256, 256, (ctx) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, 240, 240);
    // Busur skala hijau -> merah
    ctx.beginPath();
    ctx.arc(128, 175, 92, Math.PI * 1.15, Math.PI * 1.85);
    ctx.lineWidth = 16;
    ctx.strokeStyle = '#94a3b8';
    ctx.stroke();
    // Tanda 1% di sisi kiri bawah skala
    ctx.fillStyle = '#e63946';
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('1%', 64, 118);
  });
  const meterBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.62, 0.16),
    [
      new THREE.MeshStandardMaterial({ color: 0xf8fafc }),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc }),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc }),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc }),
      new THREE.MeshStandardMaterial({ map: meterDialTex }),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0 })
    ]
  );
  meterGroup.add(meterBox);

  // Jarum merah berporos di bawah dial
  const needlePivot = new THREE.Group();
  needlePivot.position.set(0, -0.08, 0.095);
  const needleGeo = new THREE.BoxGeometry(0.026, 0.24, 0.015);
  needleGeo.translate(0, 0.11, 0);
  const needleMesh = new THREE.Mesh(
    needleGeo,
    new THREE.MeshStandardMaterial({ color: 0xe63946, roughness: 0.3 })
  );
  needlePivot.add(needleMesh);
  meterGroup.add(needlePivot);
  gB.add(meterGroup);

  // Balok cahaya: 2 plane miring transparan kuning pucat dari atap ke lantai
  const rayMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.14,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  [-1.2, 1.4].forEach((rx, idx) => {
    const ray = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 5.2), rayMat);
    ray.position.set(rx, 2.2, -1.2 + idx * 0.8);
    ray.rotation.set(0.28, 0.25, -0.22);
    gB.add(ray);
  });

  // Dressing tambahan (>= 12 item total): bangku kecil, kaleng penyiram, rak kayu, termometer
  const stool = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.26, 0.38, 12),
    benchMat
  );
  stool.position.set(-2.2, 0.19, 1.8);
  gB.add(stool);

  const canGroup = new THREE.Group();
  canGroup.position.set(-3.1, 0, 2.4);
  const canBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.16, 0.3, 14),
    new THREE.MeshStandardMaterial({ color: 0x0ea5e9, metalness: 0.3, roughness: 0.4 })
  );
  canBody.position.y = 0.15;
  const spout = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.03, 0.28, 8),
    new THREE.MeshStandardMaterial({ color: 0x0ea5e9 })
  );
  spout.position.set(0.16, 0.22, 0);
  spout.rotation.z = -0.8;
  canGroup.add(canBody, spout);
  gB.add(canGroup);

  const rack = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.4, 1.3), benchMat);
  rack.position.set(-5.3, 0.7, 2.8);
  gB.add(rack);

  const thermo = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.75, 0.05),
    new THREE.MeshStandardMaterial({ color: 0xffffff })
  );
  thermo.position.set(5.85, 1.8, -1.5);
  gB.add(thermo);

  [[2.6, -3.0], [-3.4, -1.2], [4.2, 1.4]].forEach(([px, pz]) => {
    const pot2 = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.19, 0.42, 14), potMat);
    pot2.position.set(px, 0.21, pz);
    pot2.castShadow = true;
    const bush2 = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0x4da33e, roughness: 0.9 }));
    bush2.position.set(px, 0.62, pz);
    bush2.castShadow = true;
    gB.add(pot2, bush2);
  });

  return { fallingLeaf, needlePivot, heroB };
}

// Helper kartu DOM pop-in (skala 0.6 -> 1.08 -> 1.0 dalam 0.25s pertama)
function setCard(id, t, t0, t1, extraFn) {
  const el = typeof document !== 'undefined' ? document.getElementById(id) : null;
  if (!el) return;
  if (t >= t0 && t <= t1) {
    const dt = t - t0;
    let sc = 1.0;
    if (dt < 0.16) {
      sc = lerp(0.6, 1.08, ss(dt, 0, 0.16));
    } else if (dt < 0.25) {
      sc = lerp(1.08, 1.0, ss(dt, 0.16, 0.25));
    }
    el.style.opacity = '1';
    el.style.transform = `scale(${sc.toFixed(4)})`;
    if (extraFn) extraFn(el, t);
  } else {
    el.style.opacity = '0';
    el.style.transform = 'scale(0.6)';
  }
}

// ============================================================================
// KERANGKA buildScene()
// ============================================================================
// ============================================================================
// PRAHITUNG FISIKA P3 — 12 DAUN GUGUR KANOPI SET C (dt = 1/240, g = 9.81)
// ============================================================================
const CANOPY_LEAVES_COUNT = 12;
const canopyFallArr = new Float32Array(CANOPY_LEAVES_COUNT * TOTAL_FRAMES * 3);

(() => {
  const rand = rng(303);
  const vTerm = 1.6;
  const kDrag = GRAV / (vTerm * vTerm);
  const y0 = 6.0;
  const yGround = 0.03;

  for (let i = 0; i < CANOPY_LEAVES_COUNT; i++) {
    const tStart = 30.0 + i * 0.45;
    const ang = rand() * Math.PI * 2;
    const rad = Math.sqrt(rand()) * 3.35;
    const x0 = Math.cos(ang) * rad;
    const z0 = -1.0 + Math.sin(ang) * rad;
    const phase = rand() * Math.PI * 2;
    const freq = 3.2 + rand() * 1.4;

    let y = y0;
    let vy = 0;
    let simT = tStart;
    let landed = false;

    for (let f = 0; f < TOTAL_FRAMES; f++) {
      const t = f / FPS;
      const baseIdx = (i * TOTAL_FRAMES + f) * 3;
      if (t <= tStart) {
        canopyFallArr[baseIdx] = x0;
        canopyFallArr[baseIdx + 1] = y0;
        canopyFallArr[baseIdx + 2] = z0;
        continue;
      }
      while (simT < t && !landed) {
        const ay = -GRAV + kDrag * vy * Math.abs(vy);
        vy += ay * PHYS_DT;
        y += vy * PHYS_DT;
        simT += PHYS_DT;
        if (y <= yGround) {
          y = yGround;
          vy = 0;
          landed = true;
        }
      }
      const prog = clamp((y0 - y) / (y0 - yGround), 0, 1);
      const env = Math.sin(prog * Math.PI);
      const sway = Math.sin((t - tStart) * freq + phase) * 0.38 * env;
      canopyFallArr[baseIdx] = x0 + sway;
      canopyFallArr[baseIdx + 1] = y;
      canopyFallArr[baseIdx + 2] = z0 + Math.cos((t - tStart) * (freq * 0.8) + phase) * 0.24 * env;
    }
  }

  REPORT.canopy = {
    leaves: CANOPY_LEAVES_COUNT,
    terminalV: vTerm
  };
})();

const SETS_CD = { C: null, D: null };

// ============================================================================
// PEMBANGUNAN SET C — ALUN-ALUN KANOPI (28.4 - 48.9)
// ============================================================================
function buildSetC(gC) {
  const rand = rng(404);

  // Plaza paving 34x16 m (ubin abu hangat #b8a88f dengan garis nat)
  const plazaTex = canvasTex(512, 256, (ctx) => {
    ctx.fillStyle = '#b8a88f';
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = '#9a8a72';
    ctx.lineWidth = 4;
    for (let x = 0; x <= 512; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 256);
      ctx.stroke();
    }
    for (let y = 0; y <= 256; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }
  });
  plazaTex.wrapS = THREE.RepeatWrapping;
  plazaTex.wrapT = THREE.RepeatWrapping;
  plazaTex.repeat.set(5, 2.5);

  const plaza = new THREE.Mesh(
    new THREE.PlaneGeometry(34, 16),
    new THREE.MeshStandardMaterial({ map: plazaTex, roughness: 0.88 })
  );
  plaza.rotation.x = -Math.PI / 2;
  plaza.receiveShadow = true;
  gC.add(plaza);

  // Jalur terang diagonal sebagai rel mata
  const diagWalk = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 1.5),
    new THREE.MeshStandardMaterial({ color: 0xe3d6be, roughness: 0.9 })
  );
  diagWalk.rotation.x = -Math.PI / 2;
  diagWalk.rotation.z = 0.24;
  diagWalk.position.set(-0.5, 0.01, 0.8);
  diagWalk.receiveShadow = true;
  gC.add(diagWalk);

  // Pohon raksasa di tengah (0, 0, -1): batang silinder r=0.8 tinggi 6.0
  const treeCenter = new THREE.Group();
  treeCenter.position.set(0, 0, -1);
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.68, 0.85, 6.0, 18),
    new THREE.MeshStandardMaterial({ color: 0x6b442a, roughness: 0.92 })
  );
  trunk.position.y = 3.0;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  treeCenter.add(trunk);

  // Dahan penyangga kanopi di puncak batang
  for (let b = 0; b < 5; b++) {
    const ba = (b / 5) * Math.PI * 2;
    const branch = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.26, 2.8, 10),
      new THREE.MeshStandardMaterial({ color: 0x6b442a, roughness: 0.9 })
    );
    branch.position.set(Math.cos(ba) * 1.1, 5.55, Math.sin(ba) * 1.1);
    branch.rotation.z = -Math.cos(ba) * 0.72;
    branch.rotation.x = Math.sin(ba) * 0.72;
    treeCenter.add(branch);
  }

  // KANOPI radius 3.91 m (luas 48 m2): ratusan daun makeLeaf diinstankan lewat Kit
  const leafProto = makeLeaf(0.62, 0.34, 0xffffff);
  const innerLeafCount = 260;
  const innerKit = new Kit();
  innerKit.def('leaf', leafProto.geometry, leafProto.material);
  const colObj = new THREE.Color();
  const greens = [0x3f7d2c, 0x4b8f35, 0x356b24, 0x569e3d];
  const dummy = new THREE.Object3D();

  for (let i = 0; i < innerLeafCount; i++) {
    const layerY = i % 2 === 0 ? 6.0 : 6.45;
    const ang = rand() * Math.PI * 2;
    const rad = Math.sqrt(rand()) * 3.25;
    dummy.position.set(
      Math.cos(ang) * rad,
      layerY + (rand() - 0.5) * 0.22,
      Math.sin(ang) * rad
    );
    dummy.rotation.set(
      Math.PI * 0.45 + (rand() - 0.5) * 0.45,
      ang + (rand() - 0.5) * 0.6,
      (rand() - 0.5) * 0.4
    );
    dummy.scale.setScalar(0.88 + rand() * 0.35);
    dummy.updateMatrix();
    colObj.setHex(greens[i % greens.length]);
    innerKit.add('leaf', dummy.matrix.clone(), colObj);
  }
  innerKit.build(treeCenter);

  // Kelompok daun tepi (ring luar radius 3.25..3.91 m) berwarna kuning-hijau dalam grup terpisah
  const edgeLeaves = new THREE.Group();
  edgeLeaves.position.set(0, 6.15, 0);
  const edgeRingCount = 36;
  for (let i = 0; i < edgeRingCount; i++) {
    const ang = (i / edgeRingCount) * Math.PI * 2;
    const rad = 3.35 + (i % 2) * 0.25;
    const holder = new THREE.Group();
    holder.position.set(Math.cos(ang) * rad, (i % 2) * 0.16, Math.sin(ang) * rad);
    holder.rotation.y = -ang + Math.PI * 0.5;

    const lf = makeLeaf(0.74, 0.38, i % 2 === 0 ? 0x84b838 : 0x9ac742);
    lf.rotation.x = Math.PI * 0.48;
    holder.add(lf);
    edgeLeaves.add(holder);
  }
  treeCenter.add(edgeLeaves);
  gC.add(treeCenter);

  // Papan billboard anak gC: "48 M2" besar, "satu pohon penuh" kecil
  makeBoard(gC, ['48 M2', 'satu pohon penuh'], [0, 2.2, -0.1], {
    width: 1.75,
    bg: '#f2fae9',
    border: '#3f7d2c',
    accent: '#569e3d'
  });

  // Area piknik di bawah kanopi: 3 tikar warna + 4 figur duduk + kotak makan
  const picnicMats = [
    { pos: [-1.8, 0, 0.5], rot: 0.2, col: 0xf97316 },
    { pos: [1.5, 0, -2.2], rot: -0.35, col: 0x38bdf8 },
    { pos: [-0.9, 0, -2.8], rot: 0.15, col: 0xfacc15 }
  ];
  picnicMats.forEach((pm) => {
    const matMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.45, 0.03, 1.25),
      new THREE.MeshStandardMaterial({ color: pm.col, roughness: 0.85 })
    );
    matMesh.position.set(pm.pos[0], 0.015, pm.pos[2]);
    matMesh.rotation.y = pm.rot;
    matMesh.receiveShadow = true;
    gC.add(matMesh);

    const box = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.14, 0.22),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 })
    );
    box.position.set(pm.pos[0], 0.1, pm.pos[2]);
    gC.add(box);
  });

  const sitSpecs = [
    { pos: [-2.15, 0, 0.45], rotY: 1.1, skin: 0xe0ac69, shirt: 0xef4444 },
    { pos: [-1.45, 0, 0.85], rotY: -2.1, skin: 0x8d5524, shirt: 0x3b82f6 },
    { pos: [1.85, 0, -2.15], rotY: -1.4, skin: 0xf1c27d, shirt: 0x10b981 },
    { pos: [-0.9, 0, -3.2], rotY: 0.1, skin: 0xc68642, shirt: 0xa855f7 }
  ];
  sitSpecs.forEach((sp) => {
    const fig = makeFigure(sp.skin, sp.shirt, 0x1e293b);
    fig.position.set(sp.pos[0], -0.46, sp.pos[2]);
    fig.rotation.y = sp.rotY;
    fig.userData.legL.rotation.x = -Math.PI * 0.48;
    fig.userData.legR.rotation.x = -Math.PI * 0.48;
    gC.add(fig);
  });

  // Hero C berdiri di (-4.5, 0, 1.5)
  const heroC = makeHero();
  heroC.position.set(-4.5, 0, 1.5);
  heroC.rotation.y = Math.PI * 0.5;
  gC.add(heroC);

  // Gedung kantor di belakang (z = -9): 2 gedung + papan "KANTOR" + jam dinding jam 12.00
  const office1 = new THREE.Group();
  office1.position.set(-4.6, 0, -9.2);
  const bldg1 = new THREE.Mesh(
    new THREE.BoxGeometry(6.8, 7.6, 3.6),
    new THREE.MeshStandardMaterial({ color: 0xe8dcc4, roughness: 0.8 })
  );
  bldg1.position.y = 3.8;
  office1.add(bldg1);

  const winMat = new THREE.MeshStandardMaterial({ color: 0x243447, roughness: 0.25, metalness: 0.4 });
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 4; col++) {
      const wMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 1.15), winMat);
      wMesh.position.set(-2.25 + col * 1.5, 1.5 + row * 1.85, 1.82);
      office1.add(wMesh);
    }
  }

  // Jam dinding lingkaran besar di fasad gedung kiri menunjuk jam 12.00
  const clockGroup = new THREE.Group();
  clockGroup.position.set(0, 6.3, 1.84);
  const clockRim = new THREE.Mesh(
    new THREE.CylinderGeometry(0.72, 0.72, 0.08, 28),
    new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.5 })
  );
  clockRim.rotation.x = Math.PI / 2;
  const clockFace = new THREE.Mesh(
    new THREE.CircleGeometry(0.64, 28),
    new THREE.MeshStandardMaterial({ color: 0xffffff })
  );
  clockFace.position.z = 0.05;
  const handMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
  const hourHand = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.36, 0.02), handMat);
  hourHand.position.set(0, 0.16, 0.06);
  const minHand = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.5, 0.02), handMat);
  minHand.position.set(0, 0.22, 0.07);
  clockGroup.add(clockRim, clockFace, hourHand, minHand);
  office1.add(clockGroup);
  gC.add(office1);

  makeBoard(gC, ['KANTOR'], [-4.6, 4.9, -7.25], {
    width: 1.5,
    post: false,
    bg: '#f8fafc',
    border: '#334155',
    accent: '#0284c7'
  });

  // Gedung kantor kedua (fasad kaca teal)
  const office2 = new THREE.Mesh(
    new THREE.BoxGeometry(6.4, 8.4, 3.6),
    new THREE.MeshStandardMaterial({ color: 0x2a7b88, roughness: 0.25, metalness: 0.35 })
  );
  office2.position.set(4.5, 4.2, -9.2);
  gC.add(office2);

  // Awan mendung: gumpalan 6 bola abu-abu #8a8f96 besar di (10, 11, -6) skala 3
  const cloud = new THREE.Group();
  cloud.position.set(10, 11, -6);
  cloud.scale.setScalar(3);
  const stormMat = new THREE.MeshStandardMaterial({ color: 0x8a8f96, roughness: 0.95 });
  [
    [0, 0, 0, 1.15],
    [-1.0, -0.15, 0.15, 0.9],
    [1.05, -0.1, -0.1, 0.95],
    [-0.45, 0.42, -0.15, 0.85],
    [0.5, 0.38, 0.2, 0.82],
    [0.05, -0.25, 0.55, 0.78]
  ].forEach((sp) => {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(sp[3], 14, 12), stormMat);
    puff.position.set(sp[0], sp[1], sp[2]);
    cloud.add(puff);
  });
  gC.add(cloud);

  // Dressing: 3 bangku plaza, 2 lampu taman, 4 pot bunga, 2 pejalan tepi, papan jadwal
  const benchMat = new THREE.MeshStandardMaterial({ color: 0x7c4d2b, roughness: 0.8 });
  [
    [-6.2, 0, -2.5, 0.4],
    [6.0, 0, -1.8, -0.45],
    [5.4, 0, 2.8, -0.8]
  ].forEach(([bx, by, bz, ry]) => {
    const bg = new THREE.Group();
    bg.position.set(bx, by, bz);
    bg.rotation.y = ry;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 0.48), benchMat);
    seat.position.y = 0.44;
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.42, 0.07), benchMat);
    back.position.set(0, 0.68, -0.21);
    back.rotation.x = -0.15;
    bg.add(seat, back);
    gC.add(bg);
  });

  [-7.5, 7.5].forEach((lx) => {
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.08, 3.2, 10),
      new THREE.MeshStandardMaterial({ color: 0x334155 })
    );
    pole.position.set(lx, 1.6, -4.5);
    const globe = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xfde68a, emissiveIntensity: 0.4 })
    );
    globe.position.set(lx, 3.25, -4.5);
    gC.add(pole, globe);
  });

  const potMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.85 });
  const shrubMat = new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.8 });
  [
    [-3.4, -4.6],
    [3.4, -4.6],
    [-7.8, 1.6],
    [7.8, 1.4]
  ].forEach(([px, pz]) => {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.46, 12), potMat);
    pot.position.set(px, 0.23, pz);
    const bush = new THREE.Mesh(new THREE.SphereGeometry(0.4, 10, 10), shrubMat);
    bush.position.set(px, 0.66, pz);
    gC.add(pot, bush);
  });

  [
    { pos: [-8.5, 0, -0.8], rotY: 1.5, skin: 0xd99b72, shirt: 0x0ea5e9, step: 0.35 },
    { pos: [8.4, 0, 0.4], rotY: -1.6, skin: 0xf1c27d, shirt: 0xf43f5e, step: -0.35 }
  ].forEach((wk) => {
    const p = makeFigure(wk.skin, wk.shirt, 0x334155);
    p.position.set(...wk.pos);
    p.rotation.y = wk.rotY;
    p.userData.legL.rotation.x = wk.step;
    p.userData.legR.rotation.x = -wk.step;
    gC.add(p);
  });

  makeBoard(gC, ['ISTIRAHAT 12.00'], [-3.4, 1.15, -3.6], {
    width: 1.45,
    bg: '#fffbeb',
    border: '#b45309',
    accent: '#f59e0b'
  });

  // 12 daun kecil individual P3 untuk digerakkan di applyFrame
  const fallLeaves = [];
  for (let i = 0; i < CANOPY_LEAVES_COUNT; i++) {
    const lf = makeLeaf(0.34, 0.18, i % 2 === 0 ? 0x65a30d : 0x84cc16);
    lf.rotation.x = Math.PI * 0.48;
    const baseIdx = i * TOTAL_FRAMES * 3;
    lf.position.set(canopyFallArr[baseIdx], canopyFallArr[baseIdx + 1], canopyFallArr[baseIdx + 2]);
    gC.add(lf);
    fallLeaves.push(lf);
  }

  SETS_CD.C = {
    hero: heroC,
    edgeLeaves,
    cloud,
    fallLeaves,
    fallArr: canopyFallArr
  };
}

// ============================================================================
// PEMBANGUNAN SET D — TAMAN SENJA (48.9 - 59.5)
// ============================================================================
function buildSetD(gD) {
  const rand = rng(505);

  // Rumput hijau keemasan #7fae4c di kedua sisi
  const meadow = new THREE.Mesh(
    new THREE.PlaneGeometry(34, 30),
    new THREE.MeshStandardMaterial({ color: 0x7fae4c, roughness: 0.92 })
  );
  meadow.rotation.x = -Math.PI / 2;
  meadow.receiveShadow = true;
  gD.add(meadow);

  // Jalan setapak tanah terang 26x7 m membujur z
  const trail = new THREE.Mesh(
    new THREE.PlaneGeometry(7, 26),
    new THREE.MeshStandardMaterial({ color: 0xdfd0b4, roughness: 0.92 })
  );
  trail.rotation.x = -Math.PI / 2;
  trail.position.y = 0.015;
  trail.receiveShadow = true;
  gD.add(trail);

  // Tepi setapak batu kecil berderet
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.85 });
  for (let z = -12; z <= 12; z += 0.75) {
    [-3.55, 3.55].forEach((sx) => {
      const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.15 + rand() * 0.06, 0), stoneMat);
      st.scale.set(1.2, 0.65, 1.0);
      st.position.set(sx + (rand() - 0.5) * 0.1, 0.07, z);
      gD.add(st);
    });
  }

  // Bangku kayu di (0.8, 0, 0.5)
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x854d27, roughness: 0.78 });
  const benchD = new THREE.Group();
  benchD.position.set(0.8, 0, 0.5);
  benchD.rotation.y = -0.32;
  const bSeat = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.08, 0.52), woodMat);
  bSeat.position.y = 0.45;
  bSeat.castShadow = true;
  const bBack = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.46, 0.07), woodMat);
  bBack.position.set(0, 0.72, -0.22);
  bBack.rotation.x = -0.14;
  [[-0.7, -0.18], [0.7, -0.18], [-0.7, 0.18], [0.7, 0.18]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.45, 0.08), woodMat);
    leg.position.set(lx, 0.22, lz);
    benchD.add(leg);
  });
  benchD.add(bSeat, bBack);
  gD.add(benchD);

  // Hero D DUDUK di bangku (pose duduk statis, mahkota daun penuh)
  const heroD = makeHero();
  heroD.position.set(0.8, -0.36, 0.54);
  heroD.rotation.y = -0.32;
  heroD.userData.legL.rotation.x = -Math.PI * 0.46;
  heroD.userData.legR.rotation.x = -Math.PI * 0.46;
  heroD.userData.armL.rotation.x = -0.25;
  heroD.userData.armR.rotation.x = -0.25;
  gD.add(heroD);

  // Pohon besar hero di kanan (4.5, 0, -2.5): batang + tajuk 5 bola hijau + daun tepi emissive emas
  const heroTree = new THREE.Group();
  heroTree.position.set(4.5, 0, -2.5);
  const tTrunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.44, 3.4, 12),
    new THREE.MeshStandardMaterial({ color: 0x6b442a, roughness: 0.9 })
  );
  tTrunk.position.y = 1.7;
  tTrunk.castShadow = true;
  heroTree.add(tTrunk);

  const crown = new THREE.Group();
  crown.position.y = 3.8;
  const puffDefs = [
    [0, 0.4, 0, 1.75, 0x4d8b31],
    [-1.15, -0.05, 0.45, 1.25, 0x5c9e3b],
    [1.15, 0.0, -0.35, 1.3, 0x457d2b],
    [0.2, -0.1, 1.15, 1.2, 0x65ab41],
    [-0.25, 1.15, -0.25, 1.25, 0x5c9e3b]
  ];
  puffDefs.forEach(([px, py, pz, pr, col]) => {
    const puff = new THREE.Mesh(
      new THREE.SphereGeometry(pr, 16, 14),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.8 })
    );
    puff.position.set(px, py, pz);
    puff.castShadow = true;
    crown.add(puff);
  });

  // Daun-daun tepi tajuk emissive emas halus (#7a5a1e, intensitas 0.35)
  const goldLeafMat = new THREE.MeshStandardMaterial({
    color: 0x8ab846,
    emissive: 0x7a5a1e,
    emissiveIntensity: 0.35,
    roughness: 0.55,
    side: THREE.DoubleSide
  });
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const gl = makeLeaf(0.55, 0.28, 0x8ab846);
    gl.material = goldLeafMat;
    gl.position.set(Math.cos(a) * 1.95, (i % 3) * 0.45 - 0.3, Math.sin(a) * 1.95);
    gl.rotation.set(0.4, -a, 0.6);
    crown.add(gl);
  }
  heroTree.add(crown);
  gD.add(heroTree);

  // Semak (8 bola kecil)
  const bushMat = new THREE.MeshStandardMaterial({ color: 0x5c8d36, roughness: 0.85 });
  [
    [-5.2, -1.5, 0.65],
    [-6.0, -2.3, 0.55],
    [-4.8, 2.8, 0.6],
    [5.8, 1.8, 0.65],
    [6.4, 2.5, 0.5],
    [-5.6, -6.2, 0.7],
    [5.2, -6.8, 0.68],
    [2.8, -5.4, 0.55]
  ].forEach(([bx, bz, br]) => {
    const b = new THREE.Mesh(new THREE.SphereGeometry(br, 12, 10), bushMat);
    b.position.set(bx, br * 0.72, bz);
    gD.add(b);
  });

  // Bunga instanced warna (60 titik kecil kuning/merah muda) di rumput
  const flowerGeo = new THREE.SphereGeometry(0.085, 8, 6);
  const flowerMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 });
  const flowerKit = new Kit();
  flowerKit.def('flower', flowerGeo, flowerMat);
  const fDummy = new THREE.Object3D();
  const fCol = new THREE.Color();
  for (let i = 0; i < 60; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const fx = side * (4.1 + rand() * 7.5);
    const fz = -9.5 + rand() * 17.0;
    fDummy.position.set(fx, 0.08, fz);
    fDummy.scale.set(1.2, 0.7, 1.2);
    fDummy.updateMatrix();
    fCol.setHex(i % 3 === 0 ? 0xfde047 : 0xf472b6);
    flowerKit.add('flower', fDummy.matrix.clone(), fCol);
  }
  flowerKit.build(gD);

  // 2 Lampu taman menyala (tiang + bola emissive #ffd9a0)
  [
    [-3.9, -1.8],
    [3.9, 2.4]
  ].forEach(([lx, lz]) => {
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.075, 2.8, 10),
      new THREE.MeshStandardMaterial({ color: 0x3f3f46 })
    );
    pole.position.set(lx, 1.4, lz);
    const lamp = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 14, 12),
      new THREE.MeshStandardMaterial({
        color: 0xfff3d6,
        emissive: 0xffd9a0,
        emissiveIntensity: 1.35
      })
    );
    lamp.position.set(lx, 2.88, lz);
    gD.add(pole, lamp);
  });

  // 3 Pot bunga
  const potMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.85 });
  [
    [-2.5, 1.6],
    [3.4, 2.6],
    [-2.8, -3.4]
  ].forEach(([px, pz]) => {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.2, 0.38, 12), potMat);
    pot.position.set(px, 0.19, pz);
    const top = new THREE.Mesh(
      new THREE.SphereGeometry(0.3, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0x55883c, roughness: 0.85 })
    );
    top.position.set(px, 0.48, pz);
    gD.add(pot, top);
  });

  // Pagar taman rendah kayu di belakang (z = -11.5)
  for (let x = -12; x <= 12; x += 1.5) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.85, 0.1), woodMat);
    post.position.set(x, 0.425, -11.5);
    gD.add(post);
  }
  [0.32, 0.68].forEach((ry) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(24.2, 0.07, 0.06), woodMat);
    rail.position.set(0, ry, -11.5);
    gD.add(rail);
  });

  // Backdrop: 3 bukit lembut di z = -28
  const hillMat = new THREE.MeshStandardMaterial({ color: 0x89a894, roughness: 0.95 });
  [
    [-14, -4.5, -28, 12, 0.55],
    [2, -5.2, -30, 14, 0.58],
    [16, -4.2, -28, 11, 0.52]
  ].forEach(([hx, hy, hz, hr, sy]) => {
    const hill = new THREE.Mesh(new THREE.SphereGeometry(hr, 20, 16), hillMat);
    hill.scale.set(1.3, sy, 0.9);
    hill.position.set(hx, hy, hz);
    gD.add(hill);
  });

  // ELANG: badan kapsul cokelat gelap, kepala putih, 2 sayap plane segitiga lebar total 1.6 m
  const eagle = new THREE.Group();
  eagle.visible = false;
  const eagleBody = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.11, 0.34, 6, 10),
    new THREE.MeshStandardMaterial({ color: 0x4a2c18, roughness: 0.7 })
  );
  eagleBody.rotation.x = Math.PI * 0.5;
  const eagleHead = new THREE.Mesh(
    new THREE.SphereGeometry(0.095, 10, 10),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 })
  );
  eagleHead.position.set(0, 0.03, 0.24);
  const beak = new THREE.Mesh(
    new THREE.ConeGeometry(0.035, 0.09, 6),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b })
  );
  beak.rotation.x = Math.PI * 0.5;
  beak.position.set(0, 0.02, 0.34);

  const wingMat = new THREE.MeshStandardMaterial({
    color: 0x5c361e,
    roughness: 0.75,
    side: THREE.DoubleSide
  });
  const makeWing = (dir) => {
    const wg = new THREE.Group();
    const shape = new THREE.Shape();
    shape.moveTo(0, 0.14);
    shape.lineTo(dir * 0.8, 0.02);
    shape.lineTo(dir * 0.62, -0.2);
    shape.lineTo(0, -0.14);
    shape.closePath();
    const geo = new THREE.ShapeGeometry(shape);
    geo.rotateX(-Math.PI * 0.5);
    const mesh = new THREE.Mesh(geo, wingMat);
    wg.add(mesh);
    return wg;
  };
  const wingL = makeWing(-1);
  wingL.position.set(-0.08, 0.03, 0.04);
  const wingR = makeWing(1);
  wingR.position.set(0.08, 0.03, 0.04);

  eagle.add(eagleBody, eagleHead, beak, wingL, wingR);
  eagle.userData = { wingL, wingR };
  gD.add(eagle);

  SETS_CD.D = {
    hero: heroD,
    crown,
    eagle
  };
}

const _camState = { pos: new THREE.Vector3(), tgt: new THREE.Vector3() };

const CAM_SEGMENTS = (() => {
  const bx = SET_OFFSET.B;
  const cx = SET_OFFSET.C;
  const dx = SET_OFFSET.D;
  return [
    // Set A
    { t0: 0.0, t1: 2.2, p0: [-4.6, 1.3, 2.8], p1: [-3.6, 1.1, 2.2], g0: [0.2, 0.3, 0.1], g1: [0.2, 0.3, 0.1] },
    {
      t0: 2.2, t1: 4.4,
      p0: [3.6, 3.9, 3.6], p1: [3.0, 1.7, 2.6],
      dynG: (_t, tau) => [1.6, samp(sunYArr[0], tau), 0.8]
    },
    { t0: 4.4, t1: 6.6, p0: [-3.6, 1.3, 3.2], p1: [0.8, 1.25, 3.4], g0: [0, 0.5, 0.2], g1: [0, 0.5, 0.2] },
    {
      t0: 6.6, t1: 8.8,
      dynP: (u) => {
        const ang = THREE.MathUtils.degToRad(lerp(-30, 25, u));
        return [Math.sin(ang) * 3.4, 1.5, Math.cos(ang) * 3.4];
      },
      g0: [1.6, 0.9, 0.8], g1: [1.6, 0.9, 0.8]
    },
    { t0: 8.8, t1: 11.0, p0: [-6.0, 6.5, 7.0], p1: [-4.0, 7.5, 5.0], g0: [0, 0, 1], g1: [0, 0, 1] },
    { t0: 11.0, t1: 13.1, p0: [3.4, 1.5, 3.0], p1: [2.95, 1.3, 2.5], g0: [1.6, 1.0, 0.8], g1: [1.6, 1.0, 0.8] },
    {
      t0: 13.1, t1: 15.1, lin: true,
      dynP: (u) => [
        lerp(2.4, bx + 7.5, u),
        lerp(1.3, 2.2, u) + Math.sin(u * Math.PI) * 4.2,
        lerp(1.9, 6.5, u)
      ],
      g0: [1.6, 1.0, 0.8], g1: [bx, 1.3, -3.5]
    },
    // Set B
    { t0: 15.1, t1: 17.3, p0: [bx + 7.5, 2.2, 6.5], p1: [bx + 6.2, 2.0, 5.4], g0: [bx, 1.3, -3.5], g1: [bx, 1.3, -3.5] },
    { t0: 17.3, t1: 19.5, p0: [bx + 6.2, 2.0, 5.4], p1: [bx + 2.6, 1.6, 0.5], g0: [bx, 1.3, -3.5], g1: [bx, 1.3, -3.5] },
    { t0: 19.5, t1: 21.7, p0: [bx - 3.4, 1.7, 3.4], p1: [bx - 2.4, 1.6, 2.4], g0: [bx + 3.4, 1.4, -2.6], g1: [bx + 3.4, 1.4, -2.6] },
    { t0: 21.7, t1: 23.9, p0: [bx + 1.8, 1.5, 2.6], p1: [bx + 1.2, 1.35, 1.7], g0: [bx + 0.8, 1.15, -1.2], g1: [bx + 0.8, 1.15, -1.2] },
    {
      t0: 23.9, t1: 26.1,
      p0: [bx + 3.6, 3.6, 3.4], p1: [bx + 2.7, 2.3, 2.7],
      dynG: (t) => [bx + 1.5 + samp(leafXArr, t), samp(leafYArr, t), 0.4]
    },
    { t0: 26.1, t1: 28.4, p0: [bx + 2.7, 2.3, 2.7], p1: [bx + 6.8, 2.6, 6.2], g0: [bx, 1.0, -1.0], g1: [bx, 1.0, -1.0] },
    // Set C
    { t0: 28.4, t1: 30.6, p0: [253, 2.6, 13], p1: [251, 5.8, 11], g0: [243.5, 4.2, -1], g1: [243.5, 4.2, -1] },
    { t0: 30.6, t1: 32.8, p0: [234, 9, 6], p1: [235.5, 10, 4], g0: [240, 0, 0], g1: [240, 0, 0] },
    {
      t0: 32.8, t1: 35.0, lin: true,
      p0: [232.5, 1.6, 4.6], p1: [240, 1.6, 4.8],
      dynG: (t) => {
        const hx = lerp(-4.5, 3.0, ss(t, 32.8, 35.0));
        return [cx + hx, 1.1, 1.35];
      }
    },
    { t0: 35.0, t1: 37.2, p0: [242.5, 1.7, 5.2], p1: [243.6, 1.6, 4.2], g0: [240.5, 0.8, 0.5], g1: [240.5, 0.8, 0.5] },
    { t0: 37.2, t1: 39.4, lin: true, p0: [246, 2.4, -3], p1: [244, 2.0, 3.5], g0: [240, 1.2, -4], g1: [240, 1, 0] },
    { t0: 39.4, t1: 41.6, p0: [236.5, 2.2, -3.5], p1: [237.8, 2.0, -5.2], g0: [235.5, 3.2, -8.8], g1: [235.5, 3.2, -8.8] },
    { t0: 41.6, t1: 43.8, p0: [248, 4.5, 9], p1: [246, 4.0, 8], g0: [242, 6.5, -3], g1: [242, 6.5, -3] },
    { t0: 43.8, t1: 46.0, p0: [244.6, 1.7, 4.4], p1: [243.8, 1.6, 3.6], g0: [243, 1.2, 1.2], g1: [243, 1.2, 1.2] },
    { t0: 46.0, t1: 48.9, lin: true, p0: [243.8, 1.6, 3.6], p1: [249, 3.4, 10], g0: [240, 2.5, -1], g1: [240, 2.5, -1] },
    // Set D
    { t0: 48.9, t1: 51.1, lin: true, p0: [366, 5, 8], p1: [363.5, 2.2, 5], g0: [360.8, 0.9, 0.5], g1: [360.8, 0.9, 0.5] },
    { t0: 51.1, t1: 53.3, p0: [362.2, 1.5, 3.4], p1: [361.6, 1.35, 2.6], g0: [360.8, 1.15, 0.5], g1: [360.8, 1.15, 0.5] },
    { t0: 53.3, t1: 55.5, p0: [362.6, 1.6, 3.2], p1: [362.4, 1.7, 2.6], g0: [361.8, 2.2, -1.5], g1: [361.8, 2.2, -1.5] },
    { t0: 55.5, t1: 57.7, p0: [361.8, 1.7, 2.0], p1: [361.5, 1.8, 1.6], g0: [360.8, 1.55, 0.5], g1: [360.8, 1.55, 0.5] },
    { t0: 57.7, t1: 59.5, p0: [364.5, 2.0, 6.5], p1: [365.2, 2.2, 7.2], g0: [361.2, 2.0, -0.5], g1: [361.2, 2.0, -0.5] }
  ];
})();

function camAt(t, tau) {
  let seg = CAM_SEGMENTS[0];
  let bestDist = Infinity;
  for (let i = 0; i < CAM_SEGMENTS.length; i++) {
    const s = CAM_SEGMENTS[i];
    if (t >= s.t0 && t <= s.t1) {
      seg = s;
      bestDist = 0;
      break;
    }
    const d = t < s.t0 ? s.t0 - t : t - s.t1;
    if (d < bestDist) {
      bestDist = d;
      seg = s;
    }
  }

  const rawU = seg.t1 > seg.t0 ? clamp((t - seg.t0) / (seg.t1 - seg.t0), 0, 1) : 0;
  const u = seg.lin ? rawU : ss(rawU, 0, 1);

  if (seg.dynP) {
    const p = seg.dynP(u, t, tau);
    _camState.pos.set(p[0], p[1], p[2]);
  } else {
    _camState.pos.set(
      lerp(seg.p0[0], seg.p1[0], u),
      lerp(seg.p0[1], seg.p1[1], u),
      lerp(seg.p0[2], seg.p1[2], u)
    );
  }

  if (seg.dynG) {
    const g = seg.dynG(t, tau);
    _camState.tgt.set(g[0], g[1], g[2]);
  } else {
    _camState.tgt.set(
      lerp(seg.g0[0], seg.g1[0], u),
      lerp(seg.g0[1], seg.g1[1], u),
      lerp(seg.g0[2], seg.g1[2], u)
    );
  }
  return _camState;
}

export function buildScene() {
  const group = new THREE.Group();

  const gA = new THREE.Group();
  gA.position.x = SET_OFFSET.A;
  const gB = new THREE.Group();
  gB.position.x = SET_OFFSET.B;
  const gC = new THREE.Group();
  gC.position.x = SET_OFFSET.C;
  const gD = new THREE.Group();
  gD.position.x = SET_OFFSET.D;

  group.add(gA, gB, gC, gD);

  const stateA = buildSetA(gA);
  const stateB = buildSetB(gB);
  buildSetC(gC);
  buildSetD(gD);

  const camPos = new THREE.Vector3();
  const camLook = new THREE.Vector3();
  const tmpWorld = new THREE.Vector3();

function applyFrame(rawT) {
  const t = clamp(rawT, 0, TOTAL);
  const tau = getTau(t);

  // 1. Kartu DOM seluruh segmen (A, B, C, D)
  const elSeries = typeof document !== 'undefined' ? document.getElementById('card-series') : null;
  if (elSeries) {
    elSeries.style.opacity = '1';
    elSeries.textContent = 'SERI TUBUH #2';
  }
  setCard('card-hook', t, 0.0, 7.2);
  setCard('card-pisang', t, 7.6, 15.0);
  setCard('card-butuh', t, 15.1, 18.6);
  setCard('card-kulit', t, 18.8, 22.9);
  setCard('card-1persen', t, 23.1, 28.2);
  setCard('card-48', t, 28.4, 35.9, (_el, tt) => {
    const nEl = typeof document !== 'undefined' ? document.getElementById('n48') : null;
    if (nEl) {
      nEl.textContent = fmtID(Math.round(48 * ss(tt, 28.6, 34.0)));
    }
  });
  setCard('card-dunia', t, 36.4, 42.8);
  setCard('card-mendung', t, 43.0, 48.7);
  setCard('card-tanya', t, 48.9, 53.9);
  setCard('card-tease', t, 54.1, 59.5);

  // 2. Animasi Set A (bola matahari, cairan tabung, hero duduk, awan, sunbathers)
  for (let b = 0; b < SUN_BALLS_COUNT; b++) {
    const ball = stateA.sunBalls[b];
    ball.visible = tau >= SUN_START_TAU[b] - 0.05;
    ball.position.y = samp(sunYArr[b], tau);
  }
  const arrived = samp(sunArrivedArr, tau);
  stateA.liquidMesh.scale.y = Math.max(0.001, arrived / SUN_BALLS_COUNT);

  const sitU = ss(t, 4.4, 5.2);
  stateA.heroPivot.rotation.x = 0;
  stateA.heroPivot.position.y = 0.14;

  stateA.clouds.forEach((c) => {
    c.mesh.position.x = ((c.baseX + t * c.speed + 18) % 36) - 18;
    c.mesh.position.z += Math.sin(t * 0.4 + c.baseX) * 0.0005;
  });
  stateA.hero.userData.chest.scale.z = 0.76 + Math.sin(t * 2.4) * 0.035;
  stateA.hero.userData.leaves.forEach((lf, idx) => {
    lf.rotation.z += Math.sin(t * 2.1 + idx) * 0.0008;
  });
  stateA.sunbathers.forEach((sb, idx) => {
    sb.userData.chest.scale.z = 0.76 + Math.sin(t * 2.0 + idx * 1.4) * 0.03;
  });

  // 3. Animasi Set B (daun P2 & jarum meteran)
  stateB.fallingLeaf.position.y = samp(leafYArr, t);
  stateB.fallingLeaf.position.x = 1.5 + samp(leafXArr, t);
  stateB.fallingLeaf.rotation.z = Math.sin(t * 3.8) * 0.28;
  stateB.needlePivot.rotation.z = lerp(0.95, 0.52, ss(t, 21.7, 23.9));

  // 4. Animasi Set C (hero C jalan, 12 daun gugur P3, awan mendung, daun tepi terkulai, piknik)
  if (SETS_CD.C) {
    const cObj = SETS_CD.C;
    const walkU = ss(t, 32.8, 35.0);
    cObj.hero.position.x = lerp(-4.5, 3.0, walkU);
    if (t >= 32.8 && t <= 35.0) {
      const stride = (t - 32.8) * 7.5;
      cObj.hero.position.y = Math.abs(Math.sin(stride)) * 0.05;
      cObj.hero.rotation.y = Math.PI * 0.5;
      cObj.hero.userData.legL.rotation.x = Math.sin(stride) * 0.45;
      cObj.hero.userData.legR.rotation.x = -Math.sin(stride) * 0.45;
      cObj.hero.userData.armL.rotation.x = -Math.sin(stride) * 0.35;
      cObj.hero.userData.armR.rotation.x = Math.sin(stride) * 0.35;
    } else {
      cObj.hero.position.y = 0;
      cObj.hero.userData.legL.rotation.x = 0;
      cObj.hero.userData.legR.rotation.x = 0;
      cObj.hero.userData.armL.rotation.x = 0;
      cObj.hero.userData.armR.rotation.x = 0;
      cObj.hero.rotation.y = t > 35.0 ? Math.PI * 0.85 : Math.PI * 0.5;
    }

    const frameIdx = clamp(Math.round(t * FPS), 0, TOTAL_FRAMES - 1);
    const arr = cObj.fallArr;
    for (let i = 0; i < cObj.fallLeaves.length; i++) {
      const baseIdx = (i * TOTAL_FRAMES + frameIdx) * 3;
      const lf = cObj.fallLeaves[i];
      lf.position.set(arr[baseIdx], arr[baseIdx + 1], arr[baseIdx + 2]);
      lf.rotation.z = Math.sin(t * 3.1 + i * 0.9) * 0.32;
    }

    cObj.cloud.position.x = lerp(10, 0.5, ss(t, 41.6, 46.0));
    cObj.edgeLeaves.rotation.x = lerp(0, 0.5, ss(t, 43.8, 46.5));
  }

  gC.traverse((obj) => {
    if (obj.userData && obj.userData.chest && obj !== SETS_CD.C?.hero) {
      obj.userData.chest.scale.z = 0.76 + Math.sin(t * 2.1 + obj.id * 0.5) * 0.025;
    }
  });

  // 5. Animasi Set D (tajuk bergoyang & elang terbang melingkar mulai 53.3)
  if (SETS_CD.D) {
    const dObj = SETS_CD.D;
    dObj.crown.rotation.z = Math.sin(t * 0.7) * 0.02;

    const eagle = dObj.eagle;
    if (t >= 53.3) {
      eagle.visible = true;
      const dtE = t - 53.3;
      const ang = dtE * 0.55;
      const eu = clamp(dtE / 6.2, 0, 1);
      eagle.position.set(
        lerp(6, -9, eu),
        lerp(5.2, 4.4, eu),
        lerp(3, -10, eu)
      );
      eagle.rotation.y = Math.atan2(-15, -13);
      const flap = Math.sin(t * 9.0) * 0.45;
      eagle.userData.wingL.rotation.z = flap;
      eagle.userData.wingR.rotation.z = -flap;
    } else {
      eagle.visible = false;
    }
  }

  // 6. FOV dolly-zoom B4 (21.7-23.9 menyempit ke 30, pulih 23.9-24.6 ke 42)
  let fov = 42;
  if (t >= 21.7 && t < 23.9) {
    fov = lerp(42, 30, ss(t, 21.7, 23.9));
  } else if (t >= 23.9 && t <= 24.6) {
    fov = lerp(30, 42, ss(t, 23.9, 24.6));
  }

  // 7. Kamera & billboard yaw
  const cs = camAt(t, tau);
  camPos.copy(cs.pos);
  camLook.copy(cs.tgt);

  const cam = typeof window !== 'undefined' && window.__app ? window.__app.camera : null;
  if (cam) {
    cam.position.copy(camPos);
    if (Math.abs(cam.fov - fov) > 1e-3) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }
    cam.lookAt(camLook);
  }

  for (let i = 0; i < BILLBOARDS.length; i++) {
    const bb = BILLBOARDS[i];
    bb.getWorldPosition(tmpWorld);
    bb.rotation.y = Math.atan2(camPos.x - tmpWorld.x, camPos.z - tmpWorld.z);
  }
}

function recordFrame(tt) {
  applyFrame(tt + TOFF);
}

function update(_dt, elapsed) {
  const e = ((elapsed || 0) % TOTAL + TOTAL) % TOTAL;
  applyFrame(e + TOFF);
}

return { group, recordFrame, update };
}
// === AKHIR BAGIAN 3 ===
