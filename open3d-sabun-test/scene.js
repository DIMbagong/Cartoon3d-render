import * as THREE from 'three';
import { Kit, place, lathe, canvasTex, rng, arc, sweep } from './kit.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const TOTAL = 104.5;

const SET_X = { A: 0, B: 120, C: 240, D: 360, E: 480, F: 600 };

const WINDOWS = {
  A: [0, 7.8],
  B: [7.8, 40.0],
  C: [40.0, 64.7],
  D: [64.7, 71.5],
  E: [71.5, 89.3],
  F: [89.3, 104.5],
};

// Tabel kamera terpadu [t, pos, target] (opsional elemen ke-4: roll rad)
const CAM_SEGMENTS = [
  // SET A: Kota metropolitan -> gelombang disintegrasi -> slow-mo -> terbang ke B
  [0.0,   [0, 5.8, 38],      [0, 17.5, -8]],
  [1.3,   [0, 9.8, 24],      [0, 17.0, -8]],
  [2.1,   [-13.5, 15.0, 14], [4, 14.0, -7],  0.04],
  [4.5,   [14.5, 18.8, 11],  [5, 13.0, -7], -0.04],
  [6.6,   [5.5, 22.5, 17],   [0, 31.0, -6]],
  [8.2,   [42, 34.0, 6],     [98, 30.0, 0]],
  // SET B: Terbang masuk okulus Pantheon -> spiral -> makro retakan -> arsip 1824 & 1867
  [9.6,   [147, 24.0, 10],   [120, 10.0, 0]],
  [13.2,  [143, 13.0, 7],    [120, 10.0, 0]],
  [16.6,  [140, 12.0, 4],    [121, 11.0, 0]],
  [18.8,  [132.0, 6.4, 7.6], [132.0, 6.1, 0]],
  [23.5,  [132.3, 5.9, 5.0], [132.0, 6.0, 0]],
  [27.8,  [131.6, 6.3, 6.8], [132.0, 6.0, 0]],
  [30.8,  [145.0, 8.8, 22],  [152.5, 5.8, 0]],
  [34.5,  [153.5, 7.6, 20.5],[153.0, 5.6, 0]],
  [38.6,  [166.0, 7.5, 19.0],[166.0, 6.0, 0]],
  [39.8,  [192.0, 13.0, 24], [234.0, 6.5, 0]],
  // SET C: Diorama kota menyusut -> wireframe runtuh -> Bendungan Hoover X-ray -> terbang ke D
  [40.6,  [234, 18.5, 25],   [234, 4.5, 0]],
  [45.5,  [236, 10.5, 24.5], [234, 4.2, 0]],
  [49.8,  [252, 30.0, 26],   [246, 4.0, 0]],
  [53.2,  [264, 24.0, 28],   [264, 8.5, -4]],
  [58.8,  [274, 15.2, 22],   [264, 9.0, -4]],
  [63.5,  [262, 11.2, 14.5], [264, 7.2, -4]],
  [64.8,  [310, 8.0, 8.5],   [354, 3.0, -6]],
  // SET D: Satu hari di kota kayu & jalan batu (pagi -> malam redup)
  [65.3,  [353, 2.9, 18.5],  [360, 3.2, -10]],
  [67.8,  [358, 2.7, 8.5],   [361, 3.0, -14]],
  [70.3,  [360, 5.6, 20.5],  [360, 4.0, -6]],
  [71.1,  [416, 15.5, 26],   [476, 7.5, 0]],
  // SET E: Studio infografis skala 3D (air vs beton, 3 ton/orang, 60%, neraca biomassa)
  [72.0,  [470, 14.0, 25],   [476, 6.0, 0]],
  [76.0,  [474, 15.0, 30],   [478, 6.5, 0]],
  [80.5,  [486, 6.8, 19.5],  [486, 5.5, 0]],
  [85.0,  [498, 12.2, 28],   [498, 8.0, 0]],
  [88.4,  [498, 11.0, 23.5], [498, 7.5, 0]],
  // SET F: Globe emisi 8% CO2 -> split diorama penutup
  [89.9,  [600, 7.2, 21.0],  [600, 6.0, 0]],
  [94.5,  [610, 9.6, 19.5],  [600, 6.0, 0]],
  [99.5,  [600, 7.6, 24.5],  [600, 6.2, 0]],
  [104.5, [600, 7.6, 23.0],  [600, 6.2, 0]],
];

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function smooth(e0, e1, x) {
  if (e1 === e0) return x < e0 ? 0 : 1;
  const u = clamp01((x - e0) / (e1 - e0));
  return u * u * (3 - 2 * u);
}

function easeIO(t) {
  const u = clamp01(t);
  return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
}

function makePrng(seed) {
  let s = (seed >>> 0) || 1;
  return function next() {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function eulerBasis(p0, v0, duration, opts = {}) {
  const dt = 1 / 240;
  const g = opts.g !== undefined ? opts.g : 9.81;
  const drag = opts.drag || 0;
  const axExt = opts.ax || 0;
  const ayExt = opts.ay || 0;
  const azExt = opts.az || 0;
  const floorY = opts.floorY !== undefined ? opts.floorY : -Infinity;
  const restitution = opts.restitution !== undefined ? opts.restitution : 0.3;
  const outPos = opts.outPos || new THREE.Vector3();
  const outVel = opts.outVel || new THREE.Vector3();

  let px = p0.x, py = p0.y, pz = p0.z;
  let vx = v0.x, vy = v0.y, vz = v0.z;

  const totalT = Math.max(0, duration);
  const steps = Math.floor(totalT / dt);
  const rem = totalT - steps * dt;

  for (let i = 0; i < steps; i++) {
    const ax = axExt - drag * vx;
    const ay = ayExt - g - drag * vy;
    const az = azExt - drag * vz;
    vx += ax * dt;
    vy += ay * dt;
    vz += az * dt;
    px += vx * dt;
    py += vy * dt;
    pz += vz * dt;
    if (py < floorY) {
      py = floorY;
      if (vy < 0) vy = -vy * restitution;
      vx *= 0.86;
      vz *= 0.86;
    }
  }
  if (rem > 1e-6) {
    const ax = axExt - drag * vx;
    const ay = ayExt - g - drag * vy;
    const az = azExt - drag * vz;
    vx += ax * rem;
    vy += ay * rem;
    vz += az * rem;
    px += vx * rem;
    py += vy * rem;
    pz += vz * rem;
    if (py < floorY) {
      py = floorY;
      if (vy < 0) vy = -vy * restitution;
    }
  }
  outPos.set(px, py, pz);
  outVel.set(vx, vy, vz);
  return { pos: outPos, vel: outVel };
}

function getSegForTime(t) {
  if (t < WINDOWS.A[1]) return 'A';
  if (t < WINDOWS.B[1]) return 'B';
  if (t < WINDOWS.C[1]) return 'C';
  if (t < WINDOWS.D[1]) return 'D';
  if (t < WINDOWS.E[1]) return 'E';
  return 'F';
}

function sampleCam(t) {
  const tt = Math.max(0, Math.min(TOTAL, t));
  const seg = getSegForTime(tt);
  const n = CAM_SEGMENTS.length;
  if (tt <= CAM_SEGMENTS[0][0]) {
    const k = CAM_SEGMENTS[0];
    return {
      pos: new THREE.Vector3(k[1][0], k[1][1], k[1][2]),
      tgt: new THREE.Vector3(k[2][0], k[2][1], k[2][2]),
      roll: k[3] || 0,
      fov: 42,
      seg,
    };
  }
  if (tt >= CAM_SEGMENTS[n - 1][0]) {
    const k = CAM_SEGMENTS[n - 1];
    return {
      pos: new THREE.Vector3(k[1][0], k[1][1], k[1][2]),
      tgt: new THREE.Vector3(k[2][0], k[2][1], k[2][2]),
      roll: k[3] || 0,
      fov: 42,
      seg,
    };
  }
  let idx = 0;
  for (let i = 0; i < n - 1; i++) {
    if (tt >= CAM_SEGMENTS[i][0] && tt <= CAM_SEGMENTS[i + 1][0]) {
      idx = i;
      break;
    }
  }
  const k0 = CAM_SEGMENTS[idx];
  const k1 = CAM_SEGMENTS[idx + 1];
  const u = smooth(k0[0], k1[0], tt);
  const pos = new THREE.Vector3(
    lerp(k0[1][0], k1[1][0], u),
    lerp(k0[1][1], k1[1][1], u),
    lerp(k0[1][2], k1[1][2], u)
  );
  const tgt = new THREE.Vector3(
    lerp(k0[2][0], k1[2][0], u),
    lerp(k0[2][1], k1[2][1], u),
    lerp(k0[2][2], k1[2][2], u)
  );
  const roll = lerp(k0[3] || 0, k1[3] || 0, u);
  return { pos, tgt, roll, fov: 42, seg };
}

function drawRoundedRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function createInfoCard({
  badge = 'INFO',
  lines = [],
  accent = '#E8A85A',
  bgTop = '#16202C',
  bgBottom = '#0B1017',
}) {
  const W = 1020;
  const H = 320;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, W, H);

  // Panel background
  const pad = 12;
  const rad = 28;
  drawRoundedRectPath(ctx, pad, pad, W - pad * 2, H - pad * 2, rad);
  const grad = ctx.createLinearGradient(0, pad, 0, H - pad);
  grad.addColorStop(0, bgTop);
  grad.addColorStop(1, bgBottom);
  ctx.globalAlpha = 0.92;
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.globalAlpha = 1.0;

  // Border
  ctx.lineWidth = 4;
  ctx.strokeStyle = accent;
  ctx.globalAlpha = 0.65;
  ctx.stroke();
  ctx.globalAlpha = 1.0;

  // Left accent bar
  drawRoundedRectPath(ctx, pad + 18, pad + 26, 10, H - (pad + 26) * 2, 5);
  ctx.fillStyle = accent;
  ctx.fill();

  const textX = pad + 54;
  const maxTextW = W - textX - pad - 34;

  // Badge pill
  const badgeText = String(badge).toUpperCase();
  ctx.font = '800 28px system-ui, -apple-system, Segoe UI, Roboto, sans-serif';
  const badgeMetrics = ctx.measureText(badgeText);
  const badgeW = Math.min(maxTextW, badgeMetrics.width + 40);
  const badgeH = 48;
  const badgeY = pad + 28;

  drawRoundedRectPath(ctx, textX, badgeY, badgeW, badgeH, 12);
  ctx.fillStyle = accent;
  ctx.fill();

  ctx.fillStyle = '#0D131A';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(badgeText, textX + 20, badgeY + badgeH * 0.52);

  // Body lines (max 2 lines, max 34 chars, measured to prevent overflow)
  const cleanLines = lines.slice(0, 2).map((s) => String(s).slice(0, 34));
  let fontSize = 44;
  while (fontSize > 24) {
    ctx.font = `700 ${fontSize}px system-ui, -apple-system, Segoe UI, Roboto, sans-serif`;
    let fits = true;
    for (let i = 0; i < cleanLines.length; i++) {
      if (ctx.measureText(cleanLines[i]).width > maxTextW) {
        fits = false;
        break;
      }
    }
    if (fits) break;
    fontSize -= 2;
  }

  ctx.font = `700 ${fontSize}px system-ui, -apple-system, Segoe UI, Roboto, sans-serif`;
  ctx.textBaseline = 'middle';
  const startY = cleanLines.length === 1 ? pad + 186 : pad + 148;
  const lineGap = Math.round(fontSize * 1.42);
  for (let i = 0; i < cleanLines.length; i++) {
    ctx.fillStyle = i === 0 ? '#F7FAFC' : '#D5E0EB';
    ctx.fillText(cleanLines[i], textX, startY + i * lineGap);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;

  const geo = new THREE.PlaneGeometry(1, 1.6 / 5.1);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity: 0,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 999;
  mesh.frustumCulled = false;
  mesh.visible = false;
  return mesh;
}

const _bbFwd = new THREE.Vector3();
const _bbRight = new THREE.Vector3();
const _bbUp = new THREE.Vector3();
const _bbWorldUp = new THREE.Vector3(0, 1, 0);
const _bbFallbackUp = new THREE.Vector3(0, 0, -1);
const _bbMat = new THREE.Matrix4();
const _bbPos = new THREE.Vector3();
const _bbBack = new THREE.Vector3();

function updateCardBillboard(card, camState, setX, alpha) {
  const a = clamp01(alpha);
  card.material.opacity = a;
  card.visible = a > 0.002;
  if (!card.visible) return;

  const fov = camState.fov || 42;
  const aspect = 720 / 1280;
  const dist = 6.0;
  const visH = 2 * dist * Math.tan(THREE.MathUtils.degToRad(fov * 0.5));
  const visW = visH * aspect;

  _bbFwd.copy(camState.tgt).sub(camState.pos).normalize();
  _bbRight.crossVectors(_bbFwd, _bbWorldUp);
  if (_bbRight.lengthSq() < 1e-6) {
    _bbRight.crossVectors(_bbFwd, _bbFallbackUp);
  }
  _bbRight.normalize();
  _bbUp.crossVectors(_bbRight, _bbFwd).normalize();

  const roll = camState.roll || 0;
  if (Math.abs(roll) > 1e-6) {
    _bbRight.applyAxisAngle(_bbFwd, roll);
    _bbUp.applyAxisAngle(_bbFwd, roll);
  }

  // Offset tengah kartu +25.5% dari tinggi tampak -> berada di 55% atas frame
  const yOffset = visH * 0.255;
  _bbPos.copy(camState.pos)
    .addScaledVector(_bbFwd, dist)
    .addScaledVector(_bbUp, yOffset);

  card.position.set(_bbPos.x - setX, _bbPos.y, _bbPos.z);

  _bbBack.copy(_bbFwd).negate();
  _bbMat.makeBasis(_bbRight, _bbUp, _bbBack);
  card.quaternion.setFromRotationMatrix(_bbMat);

  const cardW = visW * 0.88;
  card.scale.set(cardW, cardW, 1);
}

function cardWindowAlpha(t, tStart, tEnd, fade, instantStart = false) {
  const fadeIn = instantStart ? (t >= tStart ? 1 : 0) : smooth(tStart - fade, tStart, t);
  const fadeOut = 1 - smooth(tEnd, tEnd + fade, t);
  return clamp01(fadeIn * fadeOut);
}

export function buildScene() {
  const group = new THREE.Group();
  group.name = 'BetonRoot';

  const gA = new THREE.Group();
  const gB = new THREE.Group();
  const gC = new THREE.Group();
  const gD = new THREE.Group();
  const gE = new THREE.Group();
  const gF = new THREE.Group();

  gA.position.x = SET_X.A;
  gB.position.x = SET_X.B;
  gC.position.x = SET_X.C;
  gD.position.x = SET_X.D;
  gE.position.x = SET_X.E;
  gF.position.x = SET_X.F;

  group.add(gA, gB, gC, gD, gE, gF);

  const _dummy = new THREE.Object3D();
  const _tmpPos = new THREE.Vector3();
  const _tmpVel = new THREE.Vector3();
  const _tmpCol = new THREE.Color();

  // =========================================================================
  // SET A (0 - 9 dtk): KOTA METROPOLITAN SENJA + DISINTEGRASI RADIAL + SLOW-MO
  // =========================================================================
  const randA = makePrng(1001);

  // Pencahayaan khusus Set A
  const lightASun = new THREE.DirectionalLight(0xE8A85A, 2.6);
  lightASun.position.set(-28, 36, 26);
  const lightASky = new THREE.HemisphereLight(0x4E78A8, 0x2B2520, 1.15);
  const lightARim = new THREE.PointLight(0xF6C078, 45, 95, 1.6);
  lightARim.position.set(0, 26, -24);
  gA.add(lightASun, lightASky, lightARim);

  // Kubah langit senja & pita atmosfer tipis di atas kota
  const skyCanvasA = document.createElement('canvas');
  skyCanvasA.width = 256;
  skyCanvasA.height = 512;
  const sCtxA = skyCanvasA.getContext('2d');
  const skyGradA = sCtxA.createLinearGradient(0, 0, 0, 512);
  skyGradA.addColorStop(0.0, '#0B1726');
  skyGradA.addColorStop(0.28, '#1F3B5C');
  skyGradA.addColorStop(0.54, '#566A82');
  skyGradA.addColorStop(0.74, '#D29252');
  skyGradA.addColorStop(0.88, '#E8A85A');
  skyGradA.addColorStop(1.0, '#4E433B');
  sCtxA.fillStyle = skyGradA;
  sCtxA.fillRect(0, 0, 256, 512);
  const skyTexA = new THREE.CanvasTexture(skyCanvasA);
  skyTexA.colorSpace = THREE.SRGBColorSpace;
  const skyDomeA = new THREE.Mesh(
    new THREE.SphereGeometry(85, 28, 20),
    new THREE.MeshBasicMaterial({ map: skyTexA, side: THREE.BackSide, fog: false })
  );
  skyDomeA.position.set(0, 16, -6);
  gA.add(skyDomeA);

  // Lapisan atmosfer tipis melengkung di ketinggian untuk beat baris 2
  const atmoArcA = new THREE.Mesh(
    new THREE.TorusGeometry(42, 0.45, 12, 64, Math.PI * 0.72),
    new THREE.MeshBasicMaterial({
      color: 0x89C4F4,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  atmoArcA.position.set(0, 22, -26);
  atmoArcA.rotation.z = Math.PI * 0.14;
  gA.add(atmoArcA);

  // Tekstur fasad beton & jendela menara
  const facadeCanvasA = document.createElement('canvas');
  facadeCanvasA.width = 256;
  facadeCanvasA.height = 512;
  const fCtxA = facadeCanvasA.getContext('2d');
  fCtxA.fillStyle = '#8D9499';
  fCtxA.fillRect(0, 0, 256, 512);
  for (let row = 0; row < 24; row++) {
    const y = 10 + row * 21;
    for (let col = 0; col < 6; col++) {
      const x = 14 + col * 39;
      const lit = randA() > 0.56;
      fCtxA.fillStyle = lit ? '#F2C17D' : '#263547';
      fCtxA.fillRect(x, y, 26, 12);
    }
    fCtxA.fillStyle = 'rgba(40,46,52,0.22)';
    fCtxA.fillRect(0, y + 15, 256, 3);
  }
  const facadeTexA = new THREE.CanvasTexture(facadeCanvasA);
  facadeTexA.colorSpace = THREE.SRGBColorSpace;
  facadeTexA.wrapS = THREE.RepeatWrapping;
  facadeTexA.wrapT = THREE.RepeatWrapping;

  // Landasan jalan kota & marka
  const roadCanvasA = document.createElement('canvas');
  roadCanvasA.width = 256;
  roadCanvasA.height = 512;
  const rCtxA = roadCanvasA.getContext('2d');
  rCtxA.fillStyle = '#4B5056';
  rCtxA.fillRect(0, 0, 256, 512);
  rCtxA.fillStyle = '#7C8389';
  rCtxA.fillRect(0, 0, 26, 512);
  rCtxA.fillRect(230, 0, 26, 512);
  rCtxA.fillStyle = '#E8C47A';
  for (let y = 12; y < 512; y += 44) {
    rCtxA.fillRect(124, y, 8, 24);
  }
  const roadTexA = new THREE.CanvasTexture(roadCanvasA);
  roadTexA.colorSpace = THREE.SRGBColorSpace;
  roadTexA.wrapS = THREE.RepeatWrapping;
  roadTexA.wrapT = THREE.RepeatWrapping;
  roadTexA.repeat.set(1, 5);

  const groundA = new THREE.Mesh(
    new THREE.PlaneGeometry(110, 120),
    new THREE.MeshStandardMaterial({ color: 0x3D4349, roughness: 0.92, metalness: 0.05 })
  );
  groundA.rotation.x = -Math.PI / 2;
  groundA.position.set(0, 0, -4);
  gA.add(groundA);

  const roadA = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 96),
    new THREE.MeshStandardMaterial({ map: roadTexA, roughness: 0.88 })
  );
  roadA.rotation.x = -Math.PI / 2;
  roadA.position.set(0, 0.04, 2);
  gA.add(roadA);

  // Jembatan layang beton melintang koridor
  const overpassGroupA = new THREE.Group();
  const deckGeoA = new RoundedBoxGeometry(36, 1.35, 5.2, 2, 0.14);
  const concreteMatA = new THREE.MeshStandardMaterial({ color: 0x8D9499, roughness: 0.85, metalness: 0.06 });
  const overpassDeckA = new THREE.Mesh(deckGeoA, concreteMatA);
  overpassDeckA.position.set(0, 7.6, 8.5);
  overpassGroupA.add(overpassDeckA);

  const railGeoA = new THREE.BoxGeometry(36, 0.65, 0.35);
  const railFrontA = new THREE.Mesh(railGeoA, concreteMatA);
  railFrontA.position.set(0, 8.5, 10.9);
  const railBackA = new THREE.Mesh(railGeoA, concreteMatA);
  railBackA.position.set(0, 8.5, 6.1);
  overpassGroupA.add(railFrontA, railBackA);

  const pierGeoA = new THREE.CylinderGeometry(0.85, 1.05, 7.6, 10);
  const pierXsA = [-12, -5.5, 5.5, 12];
  for (let i = 0; i < pierXsA.length; i++) {
    const pier = new THREE.Mesh(pierGeoA, concreteMatA);
    pier.position.set(pierXsA[i], 3.8, 8.5);
    overpassGroupA.add(pier);
  }
  gA.add(overpassGroupA);

  // Menara Hero (terbelah bagian tengah saat disintegrasi untuk frame poster)
  const heroTowerMatA = new THREE.MeshStandardMaterial({
    map: facadeTexA,
    color: 0xB8C0C7,
    roughness: 0.72,
    metalness: 0.12,
  });
  const heroBottomA = new THREE.Mesh(new RoundedBoxGeometry(6.8, 13.5, 6.8, 2, 0.18), heroTowerMatA);
  heroBottomA.position.set(0, 6.75, -8);
  const heroMidA = new THREE.Mesh(new RoundedBoxGeometry(6.5, 9.5, 6.5, 2, 0.15), heroTowerMatA);
  heroMidA.position.set(0, 18.25, -8);
  const heroTopA = new THREE.Mesh(new RoundedBoxGeometry(5.6, 12.0, 5.6, 2, 0.16), heroTowerMatA);
  heroTopA.position.set(0, 29.0, -8);
  const heroSpireA = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.35, 6.5, 8), concreteMatA);
  heroSpireA.position.set(0, 38.2, -8);
  gA.add(heroBottomA, heroMidA, heroTopA, heroSpireA);

  // Menara kota instanced di kiri & kanan koridor
  const towerSpecsA = [];
  for (let side = -1; side <= 1; side += 2) {
    for (let row = 0; row < 10; row++) {
      const z = 24 - row * 6.8 + (randA() - 0.5) * 1.4;
      const xBase = side * (10.5 + (row % 2) * 3.8 + randA() * 3.2);
      const w = 3.8 + randA() * 3.4;
      const d = 3.8 + randA() * 3.4;
      const h = 14 + randA() * 26 + (row >= 3 && row <= 6 ? 8 : 0);
      const dist = Math.hypot(xBase, z + 8);
      towerSpecsA.push({ x: xBase, z, w, d, h, dist });
    }
    // Baris belakang lebih tinggi untuk siluet metropolitan
    for (let row = 0; row < 6; row++) {
      const z = 14 - row * 9.5;
      const xBase = side * (20 + randA() * 6.5);
      const w = 4.6 + randA() * 3.6;
      const d = 4.6 + randA() * 3.6;
      const h = 18 + randA() * 24;
      const dist = Math.hypot(xBase, z + 8);
      towerSpecsA.push({ x: xBase, z, w, d, h, dist });
    }
  }
  const towerGeoA = new RoundedBoxGeometry(1, 1, 1, 2, 0.04);
  const towerMatA = new THREE.MeshStandardMaterial({
    map: facadeTexA,
    color: 0xFFFFFF,
    roughness: 0.78,
    metalness: 0.08,
  });
  const towersInstA = new THREE.InstancedMesh(towerGeoA, towerMatA, towerSpecsA.length);
  for (let i = 0; i < towerSpecsA.length; i++) {
    const shade = 0.78 + randA() * 0.22;
    _tmpCol.setRGB(shade * 0.94, shade * 0.96, shade);
    towersInstA.setColorAt(i, _tmpCol);
  }
  towersInstA.instanceColor.needsUpdate = true;
  gA.add(towersInstA);

  // Gelombang kejut disintegrasi radial
  const shockRingA = new THREE.Mesh(
    new THREE.RingGeometry(0.82, 1.0, 48),
    new THREE.MeshBasicMaterial({
      color: 0xF5C27A,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  shockRingA.rotation.x = -Math.PI / 2;
  shockRingA.position.set(0, 0.25, -8);
  gA.add(shockRingA);

  const shockSphereA = new THREE.Mesh(
    new THREE.SphereGeometry(1, 24, 16),
    new THREE.MeshBasicMaterial({
      color: 0xE8A85A,
      transparent: true,
      opacity: 0,
      wireframe: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  shockSphereA.position.set(0, 16, -8);
  gA.add(shockSphereA);

  // Fragmen kubus beton hero (integrasi eulerBasis semi-implicit Euler)
  const HERO_FRAG_COUNT = 260;
  const heroFragsA = [];
  for (let i = 0; i < HERO_FRAG_COUNT; i++) {
    const isCenter = i < 110;
    let sx, sy, sz;
    if (isCenter) {
      sx = (randA() - 0.5) * 6.8;
      sy = 11.5 + randA() * 14.0;
      sz = -8 + (randA() - 0.5) * 6.8;
    } else {
      const tw = towerSpecsA[Math.floor(randA() * towerSpecsA.length)];
      sx = tw.x + (randA() - 0.5) * tw.w;
      sy = 4 + randA() * (tw.h - 4);
      sz = tw.z + (randA() - 0.5) * tw.d;
    }
    const rDist = Math.hypot(sx, sz + 8);
    const delay = rDist * 0.022 + randA() * 0.16;
    const ang = Math.atan2(sz + 8, sx) + (randA() - 0.5) * 0.8;
    const spd = 4.2 + randA() * 8.5;
    heroFragsA.push({
      p0: new THREE.Vector3(sx, sy, sz),
      v0: new THREE.Vector3(Math.cos(ang) * spd, 2.2 + randA() * 6.5, Math.sin(ang) * spd),
      delay,
      scale: 0.35 + randA() * 0.65,
      rx: randA() * 6.28,
      ry: randA() * 6.28,
      rz: randA() * 6.28,
      vrx: (randA() - 0.5) * 7.5,
      vry: (randA() - 0.5) * 7.5,
      vrz: (randA() - 0.5) * 7.5,
      windPhase: randA() * 6.28,
    });
  }
  const heroFragGeoA = new THREE.BoxGeometry(1, 1, 1);
  const heroFragMatA = new THREE.MeshStandardMaterial({
    color: 0xFFFFFF,
    roughness: 0.85,
    metalness: 0.05,
  });
  const heroFragsInstA = new THREE.InstancedMesh(heroFragGeoA, heroFragMatA, HERO_FRAG_COUNT);
  for (let i = 0; i < HERO_FRAG_COUNT; i++) {
    const gShade = 0.58 + randA() * 0.34;
    _tmpCol.setRGB(gShade * 0.98, gShade * 0.96, gShade * 0.92);
    heroFragsInstA.setColorAt(i, _tmpCol);
  }
  heroFragsInstA.instanceColor.needsUpdate = true;
  gA.add(heroFragsInstA);

  // Ribuan mikro-fragmen debu kubus instanced yang tersapu angin ke atas
  const DUST_FRAG_COUNT = 1500;
  const dustFragsA = [];
  for (let i = 0; i < DUST_FRAG_COUNT; i++) {
    const srcHero = i < 420;
    let sx, sy, sz;
    if (srcHero) {
      sx = (randA() - 0.5) * 7.2;
      sy = 6 + randA() * 27;
      sz = -8 + (randA() - 0.5) * 7.2;
    } else {
      const tw = towerSpecsA[Math.floor(randA() * towerSpecsA.length)];
      sx = tw.x + (randA() - 0.5) * tw.w;
      sy = 2 + randA() * tw.h;
      sz = tw.z + (randA() - 0.5) * tw.d;
    }
    const rDist = Math.hypot(sx, sz + 8);
    const delay = rDist * 0.02 + randA() * 0.25;
    const ang = Math.atan2(sz + 8, sx) + (randA() - 0.5) * 1.1;
    const spd = 2.5 + randA() * 7.2;
    dustFragsA.push({
      sx, sy, sz,
      vx: Math.cos(ang) * spd,
      vy: 1.5 + randA() * 5.2,
      vz: Math.sin(ang) * spd,
      delay,
      size: 0.1 + randA() * 0.24,
      phase: randA() * 6.28,
      liftRate: 5.5 + randA() * 9.5,
      swirlR: 1.2 + randA() * 4.0,
    });
  }
  const dustFragGeoA = new THREE.BoxGeometry(1, 1, 1);
  const dustFragMatA = new THREE.MeshStandardMaterial({
    color: 0xFFFFFF,
    roughness: 0.95,
    metalness: 0.0,
  });
  const dustFragsInstA = new THREE.InstancedMesh(dustFragGeoA, dustFragMatA, DUST_FRAG_COUNT);
  for (let i = 0; i < DUST_FRAG_COUNT; i++) {
    const v = 0.72 + randA() * 0.25;
    _tmpCol.setRGB(v, v * 0.97, v * 0.91);
    dustFragsInstA.setColorAt(i, _tmpCol);
  }
  dustFragsInstA.instanceColor.needsUpdate = true;
  gA.add(dustFragsInstA);

  // Kabut debu lembut (soft radial puff instanced)
  const puffCanvasA = document.createElement('canvas');
  puffCanvasA.width = 128;
  puffCanvasA.height = 128;
  const pCtxA = puffCanvasA.getContext('2d');
  const pGradA = pCtxA.createRadialGradient(64, 64, 6, 64, 64, 62);
  pGradA.addColorStop(0.0, 'rgba(232,218,200,0.62)');
  pGradA.addColorStop(0.45, 'rgba(217,212,204,0.28)');
  pGradA.addColorStop(1.0, 'rgba(217,212,204,0.0)');
  pCtxA.fillStyle = pGradA;
  pCtxA.fillRect(0, 0, 128, 128);
  const puffTexA = new THREE.CanvasTexture(puffCanvasA);
  puffTexA.colorSpace = THREE.SRGBColorSpace;

  const PUFF_COUNT = 220;
  const puffsA = [];
  for (let i = 0; i < PUFF_COUNT; i++) {
    const ang = randA() * Math.PI * 2;
    const rad = 2 + randA() * 24;
    puffsA.push({
      x: Math.cos(ang) * rad,
      y: 3 + randA() * 24,
      z: -8 + Math.sin(ang) * rad,
      size: 4.5 + randA() * 7.5,
      delay: rad * 0.02 + randA() * 0.3,
      phase: randA() * 6.28,
      driftX: (randA() - 0.5) * 4.5,
      liftY: 4.0 + randA() * 7.5,
    });
  }
  const puffMatA = new THREE.MeshBasicMaterial({
    map: puffTexA,
    color: 0xD9D4CC,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const puffsInstA = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), puffMatA, PUFF_COUNT);
  gA.add(puffsInstA);

  // Kartu Info Set A
  const cardA = createInfoCard({
    badge: 'SKENARIO',
    lines: ['Dunia tanpa beton dalam sekejap', 'Zat kedua terbanyak setelah air'],
    accent: '#E8A85A',
    bgTop: '#1A2B3F',
    bgBottom: '#0E1722',
  });
  gA.add(cardA);

  // Fungsi waktu fisika Set A: normal 1..2, HERO SLOW-MOTION (0.12x) 2..4.5, lalu sapuan angin 4.5..9
  function simTimeA(t) {
    if (t <= 1.0) return 0;
    if (t <= 2.0) return t - 1.0;
    if (t <= 4.5) return 1.0 + (t - 2.0) * 0.12;
    return 1.3 + (t - 4.5) * 1.15;
  }

  function applySetA(t, camState) {
    const active = t >= -0.5 && t <= 10.6;
    gA.visible = active;
    if (!active) return;

    const lightBlend = 1 - smooth(8.2, 9.8, t);
    lightASun.intensity = 2.6 * lightBlend;
    lightASky.intensity = 1.15 * lightBlend;
    lightARim.intensity = 45 * lightBlend;

    const sim = simTimeA(t);
    const waveR = sim * 22.0;
    const windPhase = smooth(4.5, 8.8, t);

    // Pita atmosfer muncul lembut saat kamera tilt-up (detik 5-8)
    atmoArcA.material.opacity = smooth(4.8, 6.2, t) * (1 - smooth(7.8, 9.0, t)) * 0.55;

    // Gelombang kejut radial
    const shockVis = smooth(0.95, 1.15, t) * (1 - smooth(2.6, 4.6, t));
    shockRingA.visible = shockVis > 0.005;
    shockRingA.scale.setScalar(Math.max(0.1, waveR * 1.15));
    shockRingA.material.opacity = shockVis * 0.72;

    shockSphereA.visible = shockVis > 0.005;
    shockSphereA.scale.setScalar(Math.max(0.1, waveR * 0.38));
    shockSphereA.material.opacity = shockVis * 0.25;

    // Menara Hero: utuh pada t<=1.0, terbelah tengah saat slow-mo (poster frame), lalu lenyap jadi debu
    const heroMidErode = smooth(0.05, 0.72, sim);
    const heroOuterErode = smooth(0.55, 2.25, sim);

    heroMidA.visible = heroMidErode < 0.98;
    heroMidA.scale.set(1 - heroMidErode * 0.55, Math.max(0.01, 1 - heroMidErode), 1 - heroMidErode * 0.55);

    const topRemain = 1 - heroOuterErode;
    heroTopA.visible = topRemain > 0.02;
    heroTopA.scale.set(1, Math.max(0.01, topRemain), 1);
    heroTopA.position.y = 29.0 + heroMidErode * 1.4 + windPhase * 4.5;
    heroTopA.rotation.z = heroMidErode * 0.045;

    heroSpireA.visible = topRemain > 0.02;
    heroSpireA.scale.setScalar(Math.max(0.01, topRemain));
    heroSpireA.position.y = 38.2 + heroMidErode * 1.4 + windPhase * 4.5;

    heroBottomA.visible = topRemain > 0.02;
    heroBottomA.scale.set(1, Math.max(0.01, topRemain), 1);
    heroBottomA.position.y = 6.75 * Math.max(0.01, topRemain);

    // Jembatan layang ikut terkikis oleh gelombang
    const bridgeErode = smooth(0.75, 2.35, sim);
    overpassGroupA.visible = bridgeErode < 0.98;
    overpassGroupA.scale.set(1, Math.max(0.01, 1 - bridgeErode), 1);

    // Menara kota instanced: utuh pada frame 0, terkikis saat gelombang lewat
    for (let i = 0; i < towerSpecsA.length; i++) {
      const tw = towerSpecsA[i];
      const localAge = sim - tw.dist * 0.022;
      const erode = smooth(0.0, 1.45, localAge);
      const remH = Math.max(0.0001, 1 - erode);
      if (remH <= 0.01) {
        _dummy.position.set(0, -100, 0);
        _dummy.scale.setScalar(0.0001);
      } else {
        const curH = tw.h * remH;
        _dummy.position.set(tw.x, curH * 0.5, tw.z);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(tw.w, curH, tw.d);
      }
      _dummy.updateMatrix();
      towersInstA.setMatrixAt(i, _dummy.matrix);
    }
    towersInstA.instanceMatrix.needsUpdate = true;

    // Fragmen beton hero memakai integrasi eulerBasis semi-implicit Euler
    const windAy = windPhase * 18.5;
    const windAx = windPhase * 9.0;
    for (let i = 0; i < HERO_FRAG_COUNT; i++) {
      const f = heroFragsA[i];
      const age = sim - f.delay;
      if (age <= 0) {
        _dummy.position.set(0, -100, 0);
        _dummy.scale.setScalar(0.0001);
      } else {
        const res = eulerBasis(f.p0, f.v0, age, {
          g: 9.81 * (1 - windPhase * 0.72),
          drag: 0.42,
          ax: windAx + Math.sin(f.windPhase + age * 2.0) * windPhase * 3.5,
          ay: windAy,
          az: Math.cos(f.windPhase + age * 1.7) * windPhase * 2.5,
          floorY: 0.3,
          restitution: 0.22,
          outPos: _tmpPos,
          outVel: _tmpVel,
        });
        const fadeScale = f.scale * (1 - smooth(3.6, 5.8, age));
        _dummy.position.copy(res.pos);
        _dummy.rotation.set(
          f.rx + f.vrx * age,
          f.ry + f.vry * age,
          f.rz + f.vrz * age
        );
        _dummy.scale.setScalar(Math.max(0.0001, fadeScale));
      }
      _dummy.updateMatrix();
      heroFragsInstA.setMatrixAt(i, _dummy.matrix);
    }
    heroFragsInstA.instanceMatrix.needsUpdate = true;

    // Ribuan mikro-fragmen debu tersapu angin ke langit & meluncur ke kanan menuju Set B
    const transFlight = smooth(7.4, 9.2, t);
    for (let i = 0; i < DUST_FRAG_COUNT; i++) {
      const d = dustFragsA[i];
      const age = sim - d.delay;
      if (age <= 0) {
        _dummy.position.set(0, -100, 0);
        _dummy.scale.setScalar(0.0001);
      } else {
        const dragT = (1 - Math.exp(-0.55 * age)) / 0.55;
        const lift = windPhase * windPhase * d.liftRate * Math.max(0, age - 0.6);
        const swirlAng = d.phase + age * 1.8;
        const px = d.sx + d.vx * dragT + Math.cos(swirlAng) * d.swirlR * windPhase + transFlight * 48;
        const py = Math.max(
          0.15,
          d.sy + d.vy * dragT - 0.5 * 3.2 * age * age * (1 - windPhase * 0.85) + lift
        );
        const pz = d.sz + d.vz * dragT + Math.sin(swirlAng) * d.swirlR * windPhase;
        const sc = d.size * (1 + windPhase * 0.45) * (1 - smooth(4.5, 6.6, age));
        _dummy.position.set(px, py, pz);
        _dummy.rotation.set(d.phase + age * 3.2, d.phase * 0.7 + age * 2.4, age * 1.9);
        _dummy.scale.setScalar(Math.max(0.0001, sc));
      }
      _dummy.updateMatrix();
      dustFragsInstA.setMatrixAt(i, _dummy.matrix);
    }
    dustFragsInstA.instanceMatrix.needsUpdate = true;

    // Kabut debu lembut berubah dari abu pucat ke abu vulkanik pozzolan emas saat terbang ke B
    const pozzolanMix = smooth(7.6, 9.2, t);
    puffMatA.color.setHex(0xD9D4CC).lerp(new THREE.Color(0xD49A5E), pozzolanMix);
    puffMatA.opacity = smooth(1.0, 2.2, t) * (0.42 + windPhase * 0.25) * (1 - smooth(9.2, 10.2, t));

    for (let i = 0; i < PUFF_COUNT; i++) {
      const p = puffsA[i];
      const age = sim - p.delay;
      if (age <= 0) {
        _dummy.position.set(0, -100, 0);
        _dummy.scale.setScalar(0.0001);
      } else {
        const px = p.x + p.driftX * age * 0.6 + transFlight * 55;
        const py = p.y + p.liftY * windPhase * Math.max(0, age - 0.5) + Math.sin(p.phase + age) * 1.1;
        const pz = p.z + Math.cos(p.phase + age * 0.9) * 1.4;
        const sc = p.size * (0.55 + smooth(0, 1.5, age) * 1.05);
        _dummy.position.set(px, py, pz);
        _dummy.lookAt(camState.pos.x - SET_X.A, camState.pos.y, camState.pos.z);
        _dummy.scale.setScalar(sc);
      }
      _dummy.updateMatrix();
      puffsInstA.setMatrixAt(i, _dummy.matrix);
    }
    puffsInstA.instanceMatrix.needsUpdate = true;

    // Kartu A: tampil penuh 0-7.2 (terbaca di frame 0), fade out 0.6
    const aCard = cardWindowAlpha(t, 0.0, 7.2, 0.6, true);
    updateCardBillboard(cardA, camState, SET_X.A, aCard);
  }

  // =========================================================================
  // SET B (9 - 40 dtk): PANTHEON ROMAWI -> SELF-HEALING MAKRO -> ARSIP 1824 & 1867
  // =========================================================================
  const randB = makePrng(2002);

  // Pencahayaan khusus Set B (Romawi hangat -> Arsip biru malam)
  const lightBSun = new THREE.DirectionalLight(0xF6D9A8, 2.2);
  lightBSun.position.set(8, 34, 18);
  const lightBHemi = new THREE.HemisphereLight(0xE3D2B4, 0x3D2B22, 0.95);
  const lightBOculus = new THREE.PointLight(0xFFE4B5, 65, 50, 1.5);
  lightBOculus.position.set(0, 22, 0);
  const lightBMacro = new THREE.PointLight(0xFFF3DE, 22, 22, 1.5);
  lightBMacro.position.set(12.2, 7.5, 5.2);
  const lightBArchive = new THREE.PointLight(0x6FA8DC, 45, 55, 1.4);
  lightBArchive.position.set(40, 15, 14);
  const lightBKilnGlow = new THREE.PointLight(0xFF7B33, 30, 18, 1.6);
  lightBKilnGlow.position.set(33, 2.2, 2.5);
  gB.add(lightBSun, lightBHemi, lightBOculus, lightBMacro, lightBArchive, lightBKilnGlow);

  // ---- B1: KUBAH PANTHEON CUTAWAY + OKULUS + BERKAS CAHAYA VOLUMETRIK ----
  const pantheonGroupB = new THREE.Group();
  gB.add(pantheonGroupB);

  const travertineMatB = new THREE.MeshStandardMaterial({
    color: 0xE3D2B4,
    roughness: 0.78,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });
  const terracottaMatB = new THREE.MeshStandardMaterial({
    color: 0xB86B4B,
    roughness: 0.86,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });
  const cutSectionMatB = new THREE.MeshStandardMaterial({
    color: 0xC99F78,
    roughness: 0.9,
    metalness: 0.02,
  });

  // Lantai marmer bundar Pantheon
  const floorCanvasB = document.createElement('canvas');
  floorCanvasB.width = 512;
  floorCanvasB.height = 512;
  const flCtxB = floorCanvasB.getContext('2d');
  flCtxB.fillStyle = '#D9C5A3';
  flCtxB.fillRect(0, 0, 512, 512);
  flCtxB.strokeStyle = '#9E7858';
  flCtxB.lineWidth = 4;
  for (let i = 0; i < 8; i++) {
    for (let j = 0; j < 8; j++) {
      const x = i * 64, y = j * 64;
      flCtxB.fillStyle = (i + j) % 2 === 0 ? '#E3D2B4' : '#CBB390';
      flCtxB.fillRect(x + 2, y + 2, 60, 60);
      if ((i + j) % 2 === 0) {
        flCtxB.beginPath();
        flCtxB.arc(x + 32, y + 32, 18, 0, Math.PI * 2);
        flCtxB.fillStyle = '#B86B4B';
        flCtxB.fill();
      }
    }
  }
  const floorTexB = new THREE.CanvasTexture(floorCanvasB);
  floorTexB.colorSpace = THREE.SRGBColorSpace;
  const pantheonFloorB = new THREE.Mesh(
    new THREE.CylinderGeometry(13.2, 13.5, 0.8, 48),
    new THREE.MeshStandardMaterial({ map: floorTexB, roughness: 0.55, metalness: 0.08 })
  );
  pantheonFloorB.position.y = -0.4;
  pantheonGroupB.add(pantheonFloorB);

  // Profil Lathe kubah Pantheon dengan ketebalan nyata & lubang okulus di puncak (r_okulus = 3.0)
  const domePtsB = [];
  const R_IN = 11.0;
  const DRUM_H = 11.2;
  // Mulai dari dinding luar bawah -> pundak bertingkat (step rings) -> luar kubah -> bibir okulus -> dalam kubah -> dinding dalam
  domePtsB.push(new THREE.Vector2(13.0, 0));
  domePtsB.push(new THREE.Vector2(13.0, DRUM_H + 1.2));
  domePtsB.push(new THREE.Vector2(12.5, DRUM_H + 1.2));
  domePtsB.push(new THREE.Vector2(12.5, DRUM_H + 2.4));
  domePtsB.push(new THREE.Vector2(12.0, DRUM_H + 2.4));
  domePtsB.push(new THREE.Vector2(12.0, DRUM_H + 3.6));
  const domeSteps = 20;
  for (let i = 0; i <= domeSteps; i++) {
    const a = lerp(0.32, Math.PI * 0.5 - 0.27, i / domeSteps);
    const thick = lerp(2.1, 0.85, i / domeSteps);
    const r = (R_IN + thick) * Math.cos(a);
    const y = DRUM_H + (R_IN + thick) * Math.sin(a);
    domePtsB.push(new THREE.Vector2(Math.max(3.1, r), y));
  }
  // Bibir okulus dalam turun kembali ke lantai
  for (let i = domeSteps; i >= 0; i--) {
    const a = lerp(0.0, Math.PI * 0.5 - 0.27, i / domeSteps);
    const r = R_IN * Math.cos(a);
    const y = DRUM_H + R_IN * Math.sin(a);
    domePtsB.push(new THREE.Vector2(Math.max(2.95, r), y));
  }
  domePtsB.push(new THREE.Vector2(R_IN, 0));
  domePtsB.push(new THREE.Vector2(13.0, 0));

  // Cutaway ~225 derajat menghadap belakang sehingga tampak depan terbuka dramatis
  const phiStartB = Math.PI * 0.88;
  const phiLenB = Math.PI * 1.24;
  const domeGeoB = new THREE.LatheGeometry(domePtsB, 44, phiStartB, phiLenB);
  const domeMeshB = new THREE.Mesh(domeGeoB, terracottaMatB);
  pantheonGroupB.add(domeMeshB);

  // Cincin perunggu di okulus
  const oculusY = DRUM_H + R_IN * Math.sin(Math.PI * 0.5 - 0.27);
  const oculusRingB = new THREE.Mesh(
    new THREE.TorusGeometry(3.05, 0.28, 14, 48),
    new THREE.MeshStandardMaterial({ color: 0xC89D54, roughness: 0.4, metalness: 0.72 })
  );
  oculusRingB.rotation.x = Math.PI / 2;
  oculusRingB.position.y = oculusY + 0.1;
  pantheonGroupB.add(oculusRingB);

  // Coffer (panel kotak cekung konsentris di interior kubah)
  const cofferDataB = [];
  const tiers = 5;
  const colsPerTier = 24;
  for (let tr = 0; tr < tiers; tr++) {
    const elev = lerp(0.18, 1.05, tr / (tiers - 1));
    const r = R_IN - 0.15;
    const w = 1.95 * Math.cos(elev);
    const h = 1.65;
    for (let c = 0; c < colsPerTier; c++) {
      const ang = phiStartB + (c + 0.5) / colsPerTier * phiLenB;
      // Tiga.js Lathe menggunakan x = r*sin(phi), z = r*cos(phi)
      const x = r * Math.cos(elev) * Math.sin(ang);
      const y = DRUM_H + r * Math.sin(elev);
      const z = r * Math.cos(elev) * Math.cos(ang);
      cofferDataB.push({ x, y, z, w, h });
    }
  }
  const cofferGeoB = new THREE.BoxGeometry(1, 1, 0.22);
  const cofferInstB = new THREE.InstancedMesh(cofferGeoB, travertineMatB, cofferDataB.length);
  for (let i = 0; i < cofferDataB.length; i++) {
    const cf = cofferDataB[i];
    _dummy.position.set(cf.x, cf.y, cf.z);
    _dummy.lookAt(0, DRUM_H, 0);
    _dummy.scale.set(cf.w, cf.h, 1);
    _dummy.updateMatrix();
    cofferInstB.setMatrixAt(i, _dummy.matrix);
  }
  cofferInstB.instanceMatrix.needsUpdate = true;
  pantheonGroupB.add(cofferInstB);

  // Kolom interior & lis entablature
  const colGeoB = new THREE.CylinderGeometry(0.42, 0.48, 8.6, 14);
  const capGeoB = new THREE.BoxGeometry(1.25, 0.65, 1.25);
  const colCountB = 12;
  const colsInstB = new THREE.InstancedMesh(colGeoB, travertineMatB, colCountB);
  const capsInstB = new THREE.InstancedMesh(capGeoB, cutSectionMatB, colCountB);
  for (let i = 0; i < colCountB; i++) {
    const ang = phiStartB + (i + 0.5) / colCountB * phiLenB;
    const r = R_IN - 0.9;
    const x = r * Math.sin(ang);
    const z = r * Math.cos(ang);
    _dummy.position.set(x, 4.3, z);
    _dummy.rotation.set(0, 0, 0);
    _dummy.scale.set(1, 1, 1);
    _dummy.updateMatrix();
    colsInstB.setMatrixAt(i, _dummy.matrix);
    _dummy.position.set(x, 8.85, z);
    _dummy.updateMatrix();
    capsInstB.setMatrixAt(i, _dummy.matrix);
  }
  colsInstB.instanceMatrix.needsUpdate = true;
  capsInstB.instanceMatrix.needsUpdate = true;
  pantheonGroupB.add(colsInstB, capsInstB);

  // Berkas cahaya volumetrik turun dari okulus
  const beamCanvasB = document.createElement('canvas');
  beamCanvasB.width = 128;
  beamCanvasB.height = 256;
  const bCtxB = beamCanvasB.getContext('2d');
  const bGradB = bCtxB.createLinearGradient(0, 0, 0, 256);
  bGradB.addColorStop(0.0, 'rgba(255,232,175,0.48)');
  bGradB.addColorStop(0.55, 'rgba(242,202,135,0.22)');
  bGradB.addColorStop(1.0, 'rgba(242,202,135,0.0)');
  bCtxB.fillStyle = bGradB;
  bCtxB.fillRect(0, 0, 128, 256);
  const beamTexB = new THREE.CanvasTexture(beamCanvasB);
  beamTexB.colorSpace = THREE.SRGBColorSpace;

  const beamMatOuterB = new THREE.MeshBasicMaterial({
    map: beamTexB,
    transparent: true,
    opacity: 0.52,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const beamOuterB = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 6.4, 24.5, 28, 1, true), beamMatOuterB);
  beamOuterB.position.set(-1.6, 11.4, 1.2);
  beamOuterB.rotation.z = 0.14;
  beamOuterB.rotation.x = -0.09;
  pantheonGroupB.add(beamOuterB);

  const beamMatInnerB = new THREE.MeshBasicMaterial({
    map: beamTexB,
    transparent: true,
    opacity: 0.38,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const beamInnerB = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 4.1, 24.2, 24, 1, true), beamMatInnerB);
  beamInnerB.position.copy(beamOuterB.position);
  beamInnerB.rotation.copy(beamOuterB.rotation);
  pantheonGroupB.add(beamInnerB);

  // Bercak cahaya matahari di lantai Pantheon
  const sunSpotB = new THREE.Mesh(
    new THREE.CircleGeometry(4.8, 32),
    new THREE.MeshBasicMaterial({
      color: 0xFFE8B0,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  sunSpotB.rotation.x = -Math.PI / 2;
  sunSpotB.position.set(-3.2, 0.06, 2.3);
  pantheonGroupB.add(sunSpotB);

  // Partikel abu vulkanik pozzolan & debu cahaya melayang di dalam berkas okulus
  const MOTE_COUNT_B = 220;
  const motesB = [];
  for (let i = 0; i < MOTE_COUNT_B; i++) {
    motesB.push({
      ang: randB() * Math.PI * 2,
      rad: randB() * 4.2,
      y0: 1 + randB() * 23,
      spd: 0.35 + randB() * 0.75,
      size: 0.06 + randB() * 0.1,
      phase: randB() * 6.28,
    });
  }
  const motesInstB = new THREE.InstancedMesh(
    new THREE.OctahedronGeometry(1, 0),
    new THREE.MeshBasicMaterial({ color: 0xFFE3A8, transparent: true, opacity: 0.8 }),
    MOTE_COUNT_B
  );
  pantheonGroupB.add(motesInstB);

  // ---- B2: BEAT SELF-HEALING MAKRO (x_local = 12, y = 6, z = 0) ----
  const macroGroupB = new THREE.Group();
  macroGroupB.position.set(12.0, 6.0, 0);
  gB.add(macroGroupB);

  // Tekstur penampang dinding beton Romawi (agregat vulkanik + kapur)
  const slabCanvasB = document.createElement('canvas');
  slabCanvasB.width = 512;
  slabCanvasB.height = 512;
  const slCtxB = slabCanvasB.getContext('2d');
  slCtxB.fillStyle = '#C9B596';
  slCtxB.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 650; i++) {
    const px = randB() * 512;
    const py = randB() * 512;
    const pr = 2 + randB() * 9;
    const pick = randB();
    slCtxB.fillStyle = pick < 0.4 ? '#9F7252' : pick < 0.75 ? '#8D8173' : '#EFE6D5';
    slCtxB.beginPath();
    slCtxB.arc(px, py, pr, 0, Math.PI * 2);
    slCtxB.fill();
  }
  const slabTexB = new THREE.CanvasTexture(slabCanvasB);
  slabTexB.colorSpace = THREE.SRGBColorSpace;

  const macroSlabB = new THREE.Mesh(
    new RoundedBoxGeometry(4.4, 5.2, 0.9, 3, 0.08),
    new THREE.MeshStandardMaterial({ map: slabTexB, roughness: 0.88, metalness: 0.04 })
  );
  macroSlabB.position.set(0, 0, -0.45);
  macroGroupB.add(macroSlabB);

  // Jalur retakan zig-zag gelap di permukaan beton
  const crackPtsB = [
    new THREE.Vector3(-0.25, 2.25, 0.03),
    new THREE.Vector3(0.18, 1.55, 0.03),
    new THREE.Vector3(-0.28, 0.82, 0.03),
    new THREE.Vector3(0.24, 0.15, 0.03),
    new THREE.Vector3(-0.14, -0.58, 0.03),
    new THREE.Vector3(0.22, -1.28, 0.03),
    new THREE.Vector3(-0.12, -2.05, 0.03),
  ];
  const crackCurveB = new THREE.CatmullRomCurve3(crackPtsB);
  const crackDarkGeoB = new THREE.TubeGeometry(crackCurveB, 64, 0.075, 8, false);
  const crackDarkMatB = new THREE.MeshStandardMaterial({
    color: 0x161210,
    roughness: 0.98,
    metalness: 0.0,
  });
  const crackDarkMeshB = new THREE.Mesh(crackDarkGeoB, crackDarkMatB);
  macroGroupB.add(crackDarkMeshB);

  // Cabang retakan sekunder
  const branchPtsB = [
    new THREE.Vector3(-0.28, 0.82, 0.03),
    new THREE.Vector3(-0.78, 0.52, 0.03),
    new THREE.Vector3(-1.12, 0.12, 0.03),
  ];
  const branchCurveB = new THREE.CatmullRomCurve3(branchPtsB);
  const branchDarkMeshB = new THREE.Mesh(
    new THREE.TubeGeometry(branchCurveB, 20, 0.048, 6, false),
    crackDarkMatB
  );
  macroGroupB.add(branchDarkMeshB);

  // Aliran air masuk ke retakan (instanced tetesan biru jernih sepanjang kurva retakan)
  const WATER_DROPS_B = 56;
  const waterDropsB = [];
  for (let i = 0; i < WATER_DROPS_B; i++) {
    waterDropsB.push({
      offset: i / WATER_DROPS_B,
      jitter: (randB() - 0.5) * 0.04,
      size: 0.045 + randB() * 0.035,
    });
  }
  const waterMatB = new THREE.MeshStandardMaterial({
    color: 0x4FD6FF,
    emissive: 0x1E88C7,
    emissiveIntensity: 0.65,
    roughness: 0.15,
    metalness: 0.1,
    transparent: true,
    opacity: 0.88,
  });
  const waterInstB = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), waterMatB, WATER_DROPS_B);
  macroGroupB.add(waterInstB);

  // Butiran kapur reaktif (lime clasts) tertanam di kanan-kiri retakan
  const LIME_COUNT_B = 22;
  const limeClastsB = [];
  for (let i = 0; i < LIME_COUNT_B; i++) {
    const u = 0.08 + (i / (LIME_COUNT_B - 1)) * 0.84;
    const basePt = crackCurveB.getPoint(u);
    const side = i % 2 === 0 ? 1 : -1;
    const dist = 0.24 + randB() * 0.42;
    limeClastsB.push({
      x: basePt.x + side * dist,
      y: basePt.y + (randB() - 0.5) * 0.18,
      z: 0.04,
      r: 0.09 + randB() * 0.085,
      u,
    });
  }
  const limeMatB = new THREE.MeshStandardMaterial({
    color: 0xFFFBF2,
    emissive: 0xFFE6A3,
    emissiveIntensity: 0.0,
    roughness: 0.55,
  });
  const limeInstB = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), limeMatB, LIME_COUNT_B);
  macroGroupB.add(limeInstB);

  // Kristal kalsit putih yang tumbuh menutup retakan secara bertahap
  const CALCITE_COUNT_B = 120;
  const calcitesB = [];
  for (let i = 0; i < CALCITE_COUNT_B; i++) {
    const isBranch = i >= 100;
    const u = isBranch ? (i - 100) / 20 : i / 100;
    const pt = isBranch ? branchCurveB.getPoint(u) : crackCurveB.getPoint(u);
    calcitesB.push({
      x: pt.x + (randB() - 0.5) * 0.05,
      y: pt.y + (randB() - 0.5) * 0.05,
      z: 0.065 + randB() * 0.02,
      sx: 0.075 + randB() * 0.055,
      sy: 0.09 + randB() * 0.075,
      sz: 0.055 + randB() * 0.04,
      rx: randB() * 6.28,
      ry: randB() * 6.28,
      rz: randB() * 6.28,
      triggerU: u,
    });
  }
  const calciteMatB = new THREE.MeshStandardMaterial({
    color: 0xFFFFFF,
    emissive: 0xFFF2CC,
    emissiveIntensity: 0.45,
    roughness: 0.32,
    metalness: 0.12,
  });
  const calciteInstB = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), calciteMatB, CALCITE_COUNT_B);
  macroGroupB.add(calciteInstB);

  // ---- B3: RUANG ARSIP BIRU GELAP — TANUR PORTLAND 1824 & BETON BERTULANG MONIER 1867 ----
  const archiveGroupB = new THREE.Group();
  archiveGroupB.position.set(39.0, 0, 0);
  gB.add(archiveGroupB);

  // Latar cetak biru gelap (Biru Malam Arsip #1A2639)
  const bpCanvasB = document.createElement('canvas');
  bpCanvasB.width = 512;
  bpCanvasB.height = 512;
  const bpCtxB = bpCanvasB.getContext('2d');
  bpCtxB.fillStyle = '#1A2639';
  bpCtxB.fillRect(0, 0, 512, 512);
  bpCtxB.strokeStyle = 'rgba(159,179,200,0.18)';
  bpCtxB.lineWidth = 2;
  for (let i = 0; i <= 512; i += 32) {
    bpCtxB.beginPath();
    bpCtxB.moveTo(i, 0);
    bpCtxB.lineTo(i, 512);
    bpCtxB.stroke();
    bpCtxB.beginPath();
    bpCtxB.moveTo(0, i);
    bpCtxB.lineTo(512, i);
    bpCtxB.stroke();
  }
  const bpTexB = new THREE.CanvasTexture(bpCanvasB);
  bpTexB.colorSpace = THREE.SRGBColorSpace;
  bpTexB.wrapS = THREE.RepeatWrapping;
  bpTexB.wrapT = THREE.RepeatWrapping;
  bpTexB.repeat.set(6, 4);

  const archiveWallB = new THREE.Mesh(
    new THREE.PlaneGeometry(46, 28),
    new THREE.MeshBasicMaterial({ map: bpTexB })
  );
  archiveWallB.position.set(0, 11, -9);
  archiveGroupB.add(archiveWallB);

  const archiveFloorB = new THREE.Mesh(
    new THREE.PlaneGeometry(46, 26),
    new THREE.MeshStandardMaterial({ map: bpTexB, roughness: 0.72, metalness: 0.15 })
  );
  archiveFloorB.rotation.x = -Math.PI / 2;
  archiveFloorB.position.set(0, 0.02, 2);
  archiveGroupB.add(archiveFloorB);

  // Fungsi penanda tahun cetak biru di alas (1824 & 1867)
  function makeYearTag(yearStr, subStr) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 160;
    const ctx = c.getContext('2d');
    ctx.fillStyle = 'rgba(20, 32, 48, 0.92)';
    drawRoundedRectPath(ctx, 8, 8, 496, 144, 18);
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#9FB3C8';
    ctx.stroke();
    ctx.fillStyle = '#F0C070';
    ctx.font = '800 62px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(yearStr, 256, 62);
    ctx.fillStyle = '#D5E3F0';
    ctx.font = '600 28px system-ui, sans-serif';
    ctx.fillText(subStr, 256, 118);
    const tx = new THREE.CanvasTexture(c);
    tx.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(4.6, 1.44),
      new THREE.MeshBasicMaterial({ map: tx, transparent: true })
    );
    return m;
  }

  // --- Stasiun 1824: Tanur Semen Portland (x_local di gB = 33 -> x di archiveGroupB = -6) ---
  const kilnGroupB = new THREE.Group();
  kilnGroupB.position.set(-6.0, 0, 0);
  archiveGroupB.add(kilnGroupB);

  const kilnPtsB = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(2.45, 0.0),
    new THREE.Vector2(2.45, 2.2),
    new THREE.Vector2(2.15, 3.0),
    new THREE.Vector2(1.55, 5.2),
    new THREE.Vector2(1.15, 7.6),
    new THREE.Vector2(1.32, 7.9),
    new THREE.Vector2(1.0, 8.2),
    new THREE.Vector2(0.82, 8.2),
    new THREE.Vector2(0.92, 2.2),
  ];
  const kilnMeshB = new THREE.Mesh(
    new THREE.LatheGeometry(kilnPtsB, 24),
    new THREE.MeshStandardMaterial({ color: 0xA85E45, roughness: 0.84, metalness: 0.08 })
  );
  kilnGroupB.add(kilnMeshB);

  // Sabuk baja pengikat tanur
  const steelMatB = new THREE.MeshStandardMaterial({
    color: 0x9FB3C8,
    roughness: 0.28,
    metalness: 0.86,
  });
  const bandHeightsB = [2.2, 3.8, 5.5, 7.2];
  const bandRadiiB = [2.47, 1.98, 1.52, 1.24];
  for (let i = 0; i < bandHeightsB.length; i++) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(bandRadiiB[i], 0.08, 8, 28), steelMatB);
    band.rotation.x = Math.PI / 2;
    band.position.y = bandHeightsB[i];
    kilnGroupB.add(band);
  }

  // Tungku api menyala di dasar tanur
  const hearthGlowB = new THREE.Mesh(
    new RoundedBoxGeometry(1.4, 1.35, 0.5, 2, 0.14),
    new THREE.MeshBasicMaterial({ color: 0xFF8C3A })
  );
  hearthGlowB.position.set(0, 1.05, 2.25);
  kilnGroupB.add(hearthGlowB);

  // Asap & partikel semen naik dari puncak tanur
  const KILN_SMOKE_COUNT = 42;
  const kilnSmokeDataB = [];
  for (let i = 0; i < KILN_SMOKE_COUNT; i++) {
    kilnSmokeDataB.push({
      phase: i / KILN_SMOKE_COUNT,
      ang: randB() * Math.PI * 2,
      rad: 0.25 + randB() * 0.75,
      size: 0.35 + randB() * 0.55,
    });
  }
  const kilnSmokeInstB = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(1, 1),
    new THREE.MeshStandardMaterial({
      color: 0xCBD4DC,
      transparent: true,
      opacity: 0.42,
      roughness: 0.95,
    }),
    KILN_SMOKE_COUNT
  );
  kilnGroupB.add(kilnSmokeInstB);

  const tag1824B = makeYearTag('1824', 'SEMEN PORTLAND · ASPDIN');
  tag1824B.position.set(0, 1.25, 3.8);
  kilnGroupB.add(tag1824B);

  // --- Stasiun 1867: Blok Beton + Jaring Tulangan Baja Monier (x_local di gB = 46 -> x di archiveGroupB = +7) ---
  const monierGroupB = new THREE.Group();
  monierGroupB.position.set(7.0, 5.4, 0);
  archiveGroupB.add(monierGroupB);

  // Batang baja tulangan vertikal & sengkang horizontal yang terakit di udara
  const rebarEntriesB = [];
  const barGeoLongB = new THREE.CylinderGeometry(0.085, 0.085, 5.4, 10);
  const barPositions = [
    [-1.15, -1.15], [0, -1.15], [1.15, -1.15],
    [-1.15,  0.00],             [1.15,  0.00],
    [-1.15,  1.15], [0,  1.15], [1.15,  1.15],
  ];
  for (let i = 0; i < barPositions.length; i++) {
    const [bx, bz] = barPositions[i];
    const bar = new THREE.Mesh(barGeoLongB, steelMatB);
    monierGroupB.add(bar);
    rebarEntriesB.push({
      mesh: bar,
      tx: bx, ty: 0, tz: bz,
      ox: bx * 3.2, oy: 4.5 + (i % 3) * 1.4, oz: bz * 3.2,
      delay: i * 0.04,
    });
  }

  // Sengkang baja persegi (stirrups) 6 tingkat
  const stirrupBarGeoB = new THREE.CylinderGeometry(0.06, 0.06, 2.45, 8);
  for (let lv = 0; lv < 6; lv++) {
    const sy = -2.1 + lv * 0.84;
    const ringGrp = new THREE.Group();
    const s1 = new THREE.Mesh(stirrupBarGeoB, steelMatB);
    s1.rotation.z = Math.PI / 2; s1.position.z = 1.15;
    const s2 = new THREE.Mesh(stirrupBarGeoB, steelMatB);
    s2.rotation.z = Math.PI / 2; s2.position.z = -1.15;
    const s3 = new THREE.Mesh(stirrupBarGeoB, steelMatB);
    s3.rotation.x = Math.PI / 2; s3.position.x = 1.15;
    const s4 = new THREE.Mesh(stirrupBarGeoB, steelMatB);
    s4.rotation.x = Math.PI / 2; s4.position.x = -1.15;
    ringGrp.add(s1, s2, s3, s4);
    monierGroupB.add(ringGrp);
    rebarEntriesB.push({
      mesh: ringGrp,
      tx: 0, ty: sy, tz: 0,
      ox: (lv % 2 === 0 ? -4.5 : 4.5), oy: sy + 1.2, oz: 2.5,
      delay: 0.25 + lv * 0.055,
    });
  }

  // Blok beton transparan yang membungkus jaring tulangan baja Monier
  const concreteShellMatB = new THREE.MeshStandardMaterial({
    color: 0xA8B3BC,
    roughness: 0.65,
    metalness: 0.08,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
  });
  const concreteShellB = new THREE.Mesh(
    new RoundedBoxGeometry(3.2, 5.8, 3.2, 3, 0.14),
    concreteShellMatB
  );
  monierGroupB.add(concreteShellB);

  const concreteWireB = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(3.22, 5.82, 3.22)),
    new THREE.LineBasicMaterial({ color: 0xBBD4EB, transparent: true, opacity: 0 })
  );
  monierGroupB.add(concreteWireB);

  const tag1867B = makeYearTag('1867', 'BETON BERTULANG · MONIER');
  tag1867B.position.set(7.0, 1.25, 3.6);
  archiveGroupB.add(tag1867B);

  // Kartu Info Set B
  const cardB = createInfoCard({
    badge: 'BETON ROMAWI',
    lines: ['Pantheon 126 M, kokoh 1.900 tahun', 'Semen 1824 & beton bertulang 1867'],
    accent: '#E3B274',
    bgTop: '#241E22',
    bgBottom: '#141B29',
  });
  gB.add(cardB);

  function applySetB(t, camState) {
    const active = t >= 7.5 && t <= 41.2;
    gB.visible = active;
    if (!active) return;

    const enterB = smooth(7.8, 9.4, t);
    const exitB = 1 - smooth(39.4, 40.8, t);
    const envB = enterB * exitB;
    const archiveBlend = smooth(28.5, 31.8, t);

    // Transisi pencahayaan dari Pantheon hangat ke Arsip biru gelap
    lightBSun.intensity = 2.2 * envB * (1 - archiveBlend * 0.72);
    lightBHemi.intensity = 0.95 * envB;
    lightBOculus.intensity = 65 * envB * (1 - archiveBlend * 0.85);
    lightBMacro.intensity = 24 * smooth(17.5, 19.2, t) * (1 - smooth(28.0, 30.2, t));
    lightBArchive.intensity = 48 * archiveBlend * exitB;
    lightBKilnGlow.intensity = (28 + Math.sin(t * 9.0) * 6) * archiveBlend * exitB;

    // 1) Berkas cahaya okulus & debu cahaya Pantheon
    const beamPulse = 0.48 + 0.06 * Math.sin(t * 1.4);
    beamMatOuterB.opacity = beamPulse * (1 - archiveBlend * 0.85);
    beamMatInnerB.opacity = 0.36 * (1 - archiveBlend * 0.85);
    for (let i = 0; i < MOTE_COUNT_B; i++) {
      const m = motesB[i];
      const y = ((m.y0 - t * m.spd) % 23 + 23) % 23 + 0.6;
      const frac = 1 - y / 24;
      const cx = -1.6 * frac * 1.6;
      const cz = 1.2 * frac * 1.6;
      const r = m.rad * (0.45 + frac * 0.95);
      const a = m.ang + t * 0.25;
      _dummy.position.set(cx + Math.cos(a) * r, y, cz + Math.sin(a) * r);
      _dummy.rotation.set(m.phase + t, m.phase + t * 0.7, 0);
      _dummy.scale.setScalar(m.size);
      _dummy.updateMatrix();
      motesInstB.setMatrixAt(i, _dummy.matrix);
    }
    motesInstB.instanceMatrix.needsUpdate = true;

    // 2) Beat Self-Healing Makro (t = 18..28)
    const waterFlow = smooth(20.0, 23.2, t);
    const waterFade = 1 - smooth(25.2, 27.6, t);
    const healProg = smooth(22.2, 26.8, t);
    const limeGlow = smooth(21.6, 23.4, t) * (1 - smooth(26.6, 28.4, t));

    // Retakan gelap mengecil seiring penutupan kristal kalsit
    const crackOpen = 1 - healProg * 0.92;
    crackDarkMeshB.scale.set(Math.max(0.08, crackOpen), 1, 1);
    branchDarkMeshB.scale.set(Math.max(0.08, crackOpen), 1, 1);

    // Tetesan air mengalir turun sepanjang retakan
    waterMatB.opacity = 0.88 * waterFlow * waterFade;
    for (let i = 0; i < WATER_DROPS_B; i++) {
      const wd = waterDropsB[i];
      const u = (wd.offset + Math.max(0, t - 20.0) * 0.26) % 1;
      const visibleDrop = u <= waterFlow && waterFade > 0.02;
      if (!visibleDrop) {
        _dummy.position.set(0, -100, 0);
        _dummy.scale.setScalar(0.0001);
      } else {
        const pt = crackCurveB.getPoint(u);
        _dummy.position.set(pt.x + wd.jitter, pt.y, pt.z + 0.055);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(wd.size, wd.size * 1.45, wd.size * 0.75);
      }
      _dummy.updateMatrix();
      waterInstB.setMatrixAt(i, _dummy.matrix);
    }
    waterInstB.instanceMatrix.needsUpdate = true;

    // Butiran kapur reaktif menyala terang lalu meluruh sebagian mengisi retakan
    limeMatB.emissiveIntensity = limeGlow * 1.85;
    for (let i = 0; i < LIME_COUNT_B; i++) {
      const lc = limeClastsB[i];
      const localReact = smooth(21.8 + lc.u * 1.6, 24.5 + lc.u * 1.6, t);
      const pulse = 1 + Math.sin(t * 10 + i) * 0.12 * limeGlow;
      const sc = lc.r * (1 - localReact * 0.22) * pulse;
      _dummy.position.set(lc.x, lc.y, lc.z);
      _dummy.rotation.set(i * 0.7, i * 1.1, 0);
      _dummy.scale.setScalar(sc);
      _dummy.updateMatrix();
      limeInstB.setMatrixAt(i, _dummy.matrix);
    }
    limeInstB.instanceMatrix.needsUpdate = true;

    // Kristal kalsit tumbuh mengkristal menutup jalur retakan
    calciteMatB.emissiveIntensity = 0.25 + limeGlow * 0.75;
    for (let i = 0; i < CALCITE_COUNT_B; i++) {
      const c = calcitesB[i];
      const grow = smooth(22.2 + c.triggerU * 2.2, 24.4 + c.triggerU * 2.2, t);
      if (grow <= 0.005) {
        _dummy.position.set(0, -100, 0);
        _dummy.scale.setScalar(0.0001);
      } else {
        _dummy.position.set(c.x, c.y, c.z);
        _dummy.rotation.set(c.rx, c.ry, c.rz);
        _dummy.scale.set(c.sx * grow, c.sy * grow, c.sz * grow);
      }
      _dummy.updateMatrix();
      calciteInstB.setMatrixAt(i, _dummy.matrix);
    }
    calciteInstB.instanceMatrix.needsUpdate = true;

    // 3) Ruang Arsip 1824 (Tanur) & 1867 (Jaring Baja + Beton Monier, t = 31..39)
    const kilnActive = smooth(30.5, 32.5, t);
    const emberPulse = 0.85 + 0.15 * Math.sin(t * 11.0);
    hearthGlowB.material.color.setRGB(1.0 * emberPulse, 0.48 * emberPulse, 0.18 * emberPulse);

    for (let i = 0; i < KILN_SMOKE_COUNT; i++) {
      const sm = kilnSmokeDataB[i];
      const u = (sm.phase + t * 0.22) % 1;
      const y = 8.2 + u * 5.8;
      const spread = 0.35 + u * 1.4;
      const a = sm.ang + t * 0.7;
      const sc = sm.size * (0.5 + u * 1.35) * (1 - u * 0.75) * kilnActive;
      _dummy.position.set(Math.cos(a) * sm.rad * spread, y, Math.sin(a) * sm.rad * spread);
      _dummy.rotation.set(u * 3.1, a, 0);
      _dummy.scale.setScalar(Math.max(0.0001, sc));
      _dummy.updateMatrix();
      kilnSmokeInstB.setMatrixAt(i, _dummy.matrix);
    }
    kilnSmokeInstB.instanceMatrix.needsUpdate = true;

    // Perakitan jaring baja Monier 1867 di udara + pengecoran blok beton transparan
    const assembleBase = smooth(33.2, 37.2, t);
    const pourProg = smooth(36.2, 38.6, t);
    monierGroupB.rotation.y = (t - 33.0) * 0.32;

    for (let i = 0; i < rebarEntriesB.length; i++) {
      const rb = rebarEntriesB[i];
      const u = easeIO(clamp01((assembleBase - rb.delay * 0.45) / (1 - rb.delay * 0.45)));
      rb.mesh.position.set(
        lerp(rb.ox, rb.tx, u),
        lerp(rb.oy, rb.ty, u),
        lerp(rb.oz, rb.tz, u)
      );
      rb.mesh.scale.setScalar(0.15 + 0.85 * smooth(32.0, 33.6, t));
    }

    concreteShellB.visible = pourProg > 0.01;
    concreteShellB.scale.set(1, Math.max(0.02, pourProg), 1);
    concreteShellB.position.y = -2.9 * (1 - pourProg);
    concreteShellMatB.opacity = pourProg * 0.48;
    concreteWireB.material.opacity = pourProg * 0.65;

    // Kartu B: tampil penuh 9.8-38.6, fade 0.6
    const bCard = cardWindowAlpha(t, 9.8, 38.6, 0.6, false);
    updateCardBillboard(cardB, camState, SET_X.B, bCard);
  }

      // =========================================================================
      // SET C (40.0 - 64.1 dtk, transisi C->D 64.1 - 65.4): DIORAMA + HOOVER X-RAY
      // =========================================================================
      const randC = makePrng(3003);
    
      // Pencahayaan khusus Set C
      const lightCSun = new THREE.DirectionalLight(0xFFE0B8, 2.35);
      lightCSun.position.set(14, 34, 28);
      const lightCHemi = new THREE.HemisphereLight(0x9FBAD6, 0x4A3324, 1.0);
      const lightCCore = new THREE.PointLight(0xFF5E2B, 0, 34, 1.4);
      lightCCore.position.set(26.5, 8.0, 2.5);
      const lightCPipes = new THREE.PointLight(0x2EC4E6, 0, 36, 1.4);
      lightCPipes.position.set(28.5, 9.2, 6.2);
      const lightCDiorama = new THREE.PointLight(0xF5D2A4, 36, 48, 1.5);
      lightCDiorama.position.set(-4, 17, 12);
      gC.add(lightCSun, lightCHemi, lightCCore, lightCPipes, lightCDiorama);
    
      // Kubah latar ngarai & studio diorama Set C
      const skyCanvasC = document.createElement('canvas');
      skyCanvasC.width = 256;
      skyCanvasC.height = 512;
      const sCtxC = skyCanvasC.getContext('2d');
      const skyGradC = sCtxC.createLinearGradient(0, 0, 0, 512);
      skyGradC.addColorStop(0.0, '#101C2C');
      skyGradC.addColorStop(0.35, '#263D57');
      skyGradC.addColorStop(0.68, '#7A6356');
      skyGradC.addColorStop(0.86, '#C2855A');
      skyGradC.addColorStop(1.0, '#3C281E');
      sCtxC.fillStyle = skyGradC;
      sCtxC.fillRect(0, 0, 256, 512);
      const skyTexC = new THREE.CanvasTexture(skyCanvasC);
      skyTexC.colorSpace = THREE.SRGBColorSpace;
      const skyDomeC = new THREE.Mesh(
        new THREE.SphereGeometry(96, 26, 18),
        new THREE.MeshBasicMaterial({ map: skyTexC, side: THREE.BackSide, fog: false })
      );
      skyDomeC.position.set(16, 12, -4);
      gC.add(skyDomeC);
    
      // ---- C1 (40.0 - 53.8): MEJA DIORAMA KOTA MENYUSUT + WIREFRAME RUNTUH ----
      const dioramaGroupC = new THREE.Group();
      dioramaGroupC.position.set(0, 0, 0);
      gC.add(dioramaGroupC);
    
      // Meja diorama dengan grid arsitektur & kanal sungai di sisi kanan
      const tableCanvasC = document.createElement('canvas');
      tableCanvasC.width = 512;
      tableCanvasC.height = 512;
      const tCtxC = tableCanvasC.getContext('2d');
      tCtxC.fillStyle = '#2B333C';
      tCtxC.fillRect(0, 0, 512, 512);
      tCtxC.strokeStyle = 'rgba(180,198,216,0.14)';
      tCtxC.lineWidth = 2;
      for (let i = 0; i <= 512; i += 32) {
        tCtxC.beginPath(); tCtxC.moveTo(i, 0); tCtxC.lineTo(i, 512); tCtxC.stroke();
        tCtxC.beginPath(); tCtxC.moveTo(0, i); tCtxC.lineTo(512, i); tCtxC.stroke();
      }
      // Kanal pelabuhan di bagian kanan meja
      tCtxC.fillStyle = '#1E4663';
      tCtxC.fillRect(340, 0, 172, 512);
      const tableTexC = new THREE.CanvasTexture(tableCanvasC);
      tableTexC.colorSpace = THREE.SRGBColorSpace;
    
      const dioramaPlinthC = new THREE.Mesh(
        new RoundedBoxGeometry(30, 1.4, 20, 2, 0.16),
        new THREE.MeshStandardMaterial({ map: tableTexC, roughness: 0.78, metalness: 0.12 })
      );
      dioramaPlinthC.position.set(0, -0.7, 0);
      dioramaGroupC.add(dioramaPlinthC);
    
      const plinthTrimC = new THREE.Mesh(
        new THREE.BoxGeometry(30.3, 0.22, 20.3),
        new THREE.MeshStandardMaterial({ color: 0xC2855A, roughness: 0.45, metalness: 0.55 })
      );
      plinthTrimC.position.set(0, -1.32, 0);
      dioramaGroupC.add(plinthTrimC);
    
      // Tekstur dinding bata & kayu rendah untuk hasil morph
      const brickCanvasC = document.createElement('canvas');
      brickCanvasC.width = 256;
      brickCanvasC.height = 256;
      const brCtxC = brickCanvasC.getContext('2d');
      brCtxC.fillStyle = '#A64B3C';
      brCtxC.fillRect(0, 0, 256, 256);
      brCtxC.fillStyle = '#7D3529';
      for (let row = 0; row < 16; row++) {
        const y = row * 16;
        const off = (row % 2) * 16;
        for (let col = -1; col < 9; col++) {
          brCtxC.fillRect(col * 32 + off + 2, y + 2, 28, 12);
        }
      }
      brCtxC.fillStyle = '#3B281E';
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 4; c++) {
          brCtxC.fillRect(22 + c * 58, 36 + r * 74, 24, 34);
        }
      }
      const brickTexC = new THREE.CanvasTexture(brickCanvasC);
      brickTexC.colorSpace = THREE.SRGBColorSpace;
    
      // Daftar tapak bangunan pada maket kota (x = -12.5 .. +2.5, z = -7 .. +7)
      const morphLotsC = [];
      for (let gx = 0; gx < 6; gx++) {
        for (let gz = 0; gz < 5; gz++) {
          const bx = -12.2 + gx * 2.85 + (randC() - 0.5) * 0.45;
          const bz = -6.4 + gz * 3.15 + (randC() - 0.5) * 0.45;
          // Kosongkan jalur jalan tengah sempit
          if (Math.abs(bz) < 0.7) continue;
          const w = 1.45 + randC() * 0.85;
          const d = 1.45 + randC() * 0.85;
          const hMod = 5.2 + randC() * 8.8 + (gx >= 1 && gx <= 4 ? 2.6 : 0);
          const hLow = 1.05 + randC() * 1.45;
          const delay = randC() * 0.35;
          const matPick = randC();
          morphLotsC.push({ x: bx, z: bz, w, d, hMod, hLow, delay, matPick });
        }
      }
    
      const modernMatC = new THREE.MeshStandardMaterial({
        color: 0x9AA5AE,
        roughness: 0.48,
        metalness: 0.28,
        transparent: true,
        opacity: 1,
      });
      const modernInstC = new THREE.InstancedMesh(
        new RoundedBoxGeometry(1, 1, 1, 2, 0.04),
        modernMatC,
        morphLotsC.length
      );
      for (let i = 0; i < morphLotsC.length; i++) {
        const sh = 0.78 + randC() * 0.24;
        _tmpCol.setRGB(sh * 0.88, sh * 0.94, sh);
        modernInstC.setColorAt(i, _tmpCol);
      }
      modernInstC.instanceColor.needsUpdate = true;
      dioramaGroupC.add(modernInstC);
    
      const lowBldgMatC = new THREE.MeshStandardMaterial({
        map: brickTexC,
        color: 0xFFFFFF,
        roughness: 0.9,
        metalness: 0.04,
      });
      const lowBldgInstC = new THREE.InstancedMesh(
        new THREE.BoxGeometry(1, 1, 1),
        lowBldgMatC,
        morphLotsC.length
      );
      const lowRoofMatC = new THREE.MeshStandardMaterial({
        color: 0x6E4E37,
        roughness: 0.92,
        metalness: 0.02,
      });
      const lowRoofInstC = new THREE.InstancedMesh(
        new THREE.ConeGeometry(0.76, 0.9, 4),
        lowRoofMatC,
        morphLotsC.length
      );
      for (let i = 0; i < morphLotsC.length; i++) {
        const p = morphLotsC[i].matPick;
        if (p < 0.4) _tmpCol.setHex(0xA64B3C);
        else if (p < 0.72) _tmpCol.setHex(0x8C6B4E);
        else _tmpCol.setHex(0x9E9589);
        lowBldgInstC.setColorAt(i, _tmpCol);
      }
      lowBldgInstC.instanceColor.needsUpdate = true;
      dioramaGroupC.add(lowBldgInstC, lowRoofInstC);
    
      // Hantu wireframe: pencakar langit, jembatan modern, dan pelabuhan + crane yang runtuh (47.3 - 53.8)
      const wireGhostGroupC = new THREE.Group();
      dioramaGroupC.add(wireGhostGroupC);
    
      const wireMatSkyC = new THREE.LineBasicMaterial({
        color: 0x7ED4F0,
        transparent: true,
        opacity: 0.85,
      });
      const wireMatInfraC = new THREE.LineBasicMaterial({
        color: 0xF5B971,
        transparent: true,
        opacity: 0.88,
      });
    
      const wirePiecesC = [];
      function addWirePieceC(geo, mat, px, py, pz, delay, vx, vy, vz, vrx, vry, vrz) {
        const edges = new THREE.EdgesGeometry(geo);
        const segs = new THREE.LineSegments(edges, mat);
        segs.position.set(px, py, pz);
        wireGhostGroupC.add(segs);
        wirePiecesC.push({
          mesh: segs,
          p0: new THREE.Vector3(px, py, pz),
          v0: new THREE.Vector3(vx, vy, vz),
          delay,
          vrx, vry, vrz,
        });
      }
    
      // 4 menara pencakar langit wireframe bertingkat (x = -4 .. +3.5)
      const ghostTowersC = [
        { x: -3.2, z: -2.6, w: 2.2, d: 2.2, tiers: 5, th: 2.2 },
        { x:  0.8, z: -3.4, w: 2.5, d: 2.5, tiers: 6, th: 2.1 },
        { x:  2.8, z:  2.6, w: 2.1, d: 2.1, tiers: 5, th: 2.0 },
        { x: -0.6, z:  3.6, w: 2.0, d: 2.0, tiers: 4, th: 2.0 },
      ];
      for (let tIdx = 0; tIdx < ghostTowersC.length; tIdx++) {
        const gt = ghostTowersC[tIdx];
        for (let k = 0; k < gt.tiers; k++) {
          const shrink = 1 - k * 0.06;
          const geo = new THREE.BoxGeometry(gt.w * shrink, gt.th, gt.d * shrink);
          const py = gt.th * 0.5 + k * gt.th;
          const delay = tIdx * 0.22 + (gt.tiers - 1 - k) * 0.14;
          addWirePieceC(
            geo, wireMatSkyC,
            gt.x, py, gt.z, delay,
            (randC() - 0.5) * 2.8, 0.6 + randC() * 1.4, (randC() - 0.5) * 2.8,
            (randC() - 0.5) * 2.6, (randC() - 0.5) * 1.8, (randC() - 0.5) * 2.6
          );
        }
      }
    
      // Jembatan gantung/beton modern wireframe membentang di atas kanal (x = 4.5 .. 13.5, z = 1.4)
      const bridgePylonGeoC = new THREE.BoxGeometry(0.65, 6.4, 2.2);
      addWirePieceC(bridgePylonGeoC, wireMatInfraC, 6.2, 3.2, 1.4, 0.85, -0.8, 0.2, 0.6, 0.4, 0.2, -1.6);
      addWirePieceC(bridgePylonGeoC, wireMatInfraC, 11.4, 3.2, 1.4, 1.05, 1.1, 0.2, -0.5, -0.4, 0.2, 1.7);
    
      const deckSegGeoC = new THREE.BoxGeometry(1.75, 0.45, 2.0);
      for (let s = 0; s < 6; s++) {
        const sx = 4.4 + s * 1.8;
        addWirePieceC(
          deckSegGeoC, wireMatInfraC,
          sx, 2.8, 1.4, 0.55 + s * 0.16,
          (randC() - 0.5) * 1.4, 0.4, (randC() - 0.5) * 1.2,
          (randC() - 0.5) * 2.2, (randC() - 0.5) * 1.0, (randC() - 0.5) * 2.8
        );
      }
    
      // Pelabuhan modern & 3 crane dermaga wireframe (x = 7.0 .. 12.6, z = -4.2)
      addWirePieceC(new THREE.BoxGeometry(6.8, 1.1, 3.2), wireMatInfraC, 9.6, 0.55, -4.4, 1.3, 0.4, 0.1, -0.6, 0.2, 0.1, -0.3);
      for (let c = 0; c < 3; c++) {
        const cx = 7.2 + c * 2.35;
        addWirePieceC(
          new THREE.BoxGeometry(0.9, 4.4, 1.2), wireMatInfraC,
          cx, 3.3, -4.4, 1.1 + c * 0.24,
          0.5, 0.3, 1.4, 1.8, 0.3, (c - 1) * 0.9
        );
        addWirePieceC(
          new THREE.BoxGeometry(0.7, 0.65, 4.2), wireMatInfraC,
          cx, 5.4, -3.2, 0.95 + c * 0.24,
          0.7, 0.6, 2.1, 2.4, 0.5, (c - 1) * 1.2
        );
      }
    
      // ---- C2 (53.8 - 64.1): NGARAI BATU CURAM + BENDUNGAN HOOVER X-RAY ----
      const hooverGroupC = new THREE.Group();
      hooverGroupC.position.set(24.0, 0, 0);
      gC.add(hooverGroupC);
    
      // Dinding ngarai batu curam di kiri & kanan (Batu Ngarai #C2855A)
      const canyonMatC = new THREE.MeshStandardMaterial({
        color: 0xC2855A,
        roughness: 0.94,
        metalness: 0.03,
        flatShading: true,
      });
      const canyonDarkMatC = new THREE.MeshStandardMaterial({
        color: 0x8F5938,
        roughness: 0.96,
        metalness: 0.02,
        flatShading: true,
      });
    
      function buildCanyonWallC(side) {
        const wallGrp = new THREE.Group();
        for (let i = 0; i < 14; i++) {
          const zPos = 14 - i * 3.4;
          const tierH = 18.5 + (i % 3) * 3.6 + randC() * 4.0;
          const w = 7.5 + randC() * 5.0;
          const d = 5.4 + randC() * 3.2;
          // Ngarai menyempit tepat di posisi bendungan (z = -4..+2)
          const pinch = Math.exp(-Math.pow((zPos + 1) / 9, 2)) * 2.2;
          const xPos = side * (11.6 - pinch + w * 0.25);
          const rock = new THREE.Mesh(
            new THREE.DodecahedronGeometry(1, 1),
            i % 2 === 0 ? canyonMatC : canyonDarkMatC
          );
          rock.position.set(xPos, tierH * 0.42, zPos);
          rock.scale.set(w * 0.58, tierH * 0.58, d * 0.62);
          rock.rotation.set(randC() * 0.25, randC() * 1.2, side * (0.18 + randC() * 0.14));
          wallGrp.add(rock);
        }
        return wallGrp;
      }
      hooverGroupC.add(buildCanyonWallC(-1), buildCanyonWallC(1));
    
      // Dasar ngarai di hilir bendungan
      const gorgeFloorC = new THREE.Mesh(
        new THREE.PlaneGeometry(34, 48),
        canyonDarkMatC
      );
      gorgeFloorC.rotation.x = -Math.PI / 2;
      gorgeFloorC.position.set(0, -0.05, 8);
      hooverGroupC.add(gorgeFloorC);
    
      // Air danau tenang (Lake Mead) di belakang bendungan (z = -4 .. -36, y = 14.8)
      const lakeMatC = new THREE.MeshStandardMaterial({
        color: 0x1B6284,
        roughness: 0.18,
        metalness: 0.35,
        transparent: true,
        opacity: 0.94,
      });
      const lakeMeshC = new THREE.Mesh(new THREE.PlaneGeometry(24, 34, 16, 16), lakeMatC);
      lakeMeshC.rotation.x = -Math.PI / 2;
      lakeMeshC.position.set(0, 14.8, -19.5);
      hooverGroupC.add(lakeMeshC);
    
      // Permukaan sungai hilir tenang yang berubah menjadi arus deras saat transisi C -> D
      const riverDownMatC = new THREE.MeshStandardMaterial({
        color: 0x206E91,
        roughness: 0.22,
        metalness: 0.28,
        transparent: true,
        opacity: 0.9,
      });
      const riverDownC = new THREE.Mesh(new THREE.PlaneGeometry(10.5, 28), riverDownMatC);
      riverDownC.rotation.x = -Math.PI / 2;
      riverDownC.position.set(0, 0.28, 16);
      hooverGroupC.add(riverDownC);
    
      // Aliran sungai penghubung terbang C -> D (menuju Set D di x_local = +120)
      const transRiverCurveC = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.45, 5),
        new THREE.Vector3(18, 0.4, 9),
        new THREE.Vector3(46, 0.35, 7),
        new THREE.Vector3(76, 0.3, 1),
        new THREE.Vector3(104, 0.25, -8),
      ]);
      const transRiverMatC = new THREE.MeshStandardMaterial({
        color: 0x2980A6,
        emissive: 0x0C344A,
        emissiveIntensity: 0.35,
        roughness: 0.2,
        metalness: 0.25,
        transparent: true,
        opacity: 0,
      });
      const transRiverMeshC = new THREE.Mesh(
        new THREE.TubeGeometry(transRiverCurveC, 48, 3.2, 8, false),
        transRiverMatC
      );
      transRiverMeshC.scale.set(1, 0.08, 1);
      hooverGroupC.add(transRiverMeshC);
    
      // Geometri parametrik Bendungan Hoover melengkung (terbelah diagonal: padat vs X-ray)
      const DAM_H = 16.5;
      const DAM_CZ = 14.0;
      const DAM_RUP = 18.0;
      const DAM_THETA_MAX = 0.56;
    
      function damSplitU(v) {
        // Diagonal tegas: kiri-bawah padat (u <= split), kanan-atas X-ray (u >= split)
        return lerp(0.66, 0.28, v);
      }
    
      function damPoint(u, v, radFrac) {
        // radFrac = 0 -> wajah hulu (upstream), radFrac = 1 -> wajah hilir (downstream)
        const theta = lerp(-DAM_THETA_MAX, DAM_THETA_MAX, u);
        const thick = lerp(8.2, 2.0, Math.pow(v, 0.82));
        const r = DAM_RUP - radFrac * thick;
        const x = r * Math.sin(theta);
        const y = v * DAM_H;
        const z = DAM_CZ - r * Math.cos(theta);
        return new THREE.Vector3(x, y, z);
      }
    
      function buildDamHalfGeometryC(isXray) {
        const segU = 18;
        const segV = 22;
        const positions = [];
        const uvs = [];
        const indices = [];
    
        function pushQuad(p00, p10, p11, p01, uv00, uv10, uv11, uv01) {
          const base = positions.length / 3;
          positions.push(
            p00.x, p00.y, p00.z,
            p10.x, p10.y, p10.z,
            p11.x, p11.y, p11.z,
            p01.x, p01.y, p01.z
          );
          uvs.push(uv00[0], uv00[1], uv10[0], uv10[1], uv11[0], uv11[1], uv01[0], uv01[1]);
          indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
        }
    
        function uAt(iu, v) {
          const s = damSplitU(v);
          const frac = iu / segU;
          return isXray ? lerp(s, 1.0, frac) : lerp(0.0, s, frac);
        }
    
        // Wajah hilir (depan, +Z) & wajah hulu (belakang, -Z)
        for (let iv = 0; iv < segV; iv++) {
          const v0 = iv / segV;
          const v1 = (iv + 1) / segV;
          for (let iu = 0; iu < segU; iu++) {
            const u00 = uAt(iu, v0);
            const u10 = uAt(iu + 1, v0);
            const u11 = uAt(iu + 1, v1);
            const u01 = uAt(iu, v1);
    
            // Downstream (+Z)
            pushQuad(
              damPoint(u00, v0, 1), damPoint(u10, v0, 1),
              damPoint(u11, v1, 1), damPoint(u01, v1, 1),
              [u00, v0], [u10, v0], [u11, v1], [u01, v1]
            );
            // Upstream (-Z, dibalik urutannya)
            pushQuad(
              damPoint(u10, v0, 0), damPoint(u00, v0, 0),
              damPoint(u01, v1, 0), damPoint(u11, v1, 0),
              [u10, v0], [u00, v0], [u01, v1], [u11, v1]
            );
          }
          // Tutup sisi potongan diagonal (agar penampang padat terlihat kokoh)
          const s0 = damSplitU(v0);
          const s1 = damSplitU(v1);
          if (!isXray) {
            pushQuad(
              damPoint(s0, v0, 1), damPoint(s0, v0, 0),
              damPoint(s1, v1, 0), damPoint(s1, v1, 1),
              [0, v0], [1, v0], [1, v1], [0, v1]
            );
          }
        }
    
        // Puncak jalan bendungan (v = 1)
        for (let iu = 0; iu < segU; iu++) {
          const u0 = uAt(iu, 1);
          const u1 = uAt(iu + 1, 1);
          pushQuad(
            damPoint(u0, 1, 1), damPoint(u1, 1, 1),
            damPoint(u1, 1, 0), damPoint(u0, 1, 0),
            [u0, 0], [u1, 0], [u1, 1], [u0, 1]
          );
        }
    
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
        geo.setIndex(indices);
        geo.computeVertexNormals();
        return geo;
      }
    
      // Tekstur panel monolit beton Bendungan Hoover
      const damCanvasC = document.createElement('canvas');
      damCanvasC.width = 512;
      damCanvasC.height = 512;
      const dCtxC = damCanvasC.getContext('2d');
      dCtxC.fillStyle = '#9BA2A8';
      dCtxC.fillRect(0, 0, 512, 512);
      dCtxC.strokeStyle = 'rgba(55,60,66,0.32)';
      dCtxC.lineWidth = 2;
      for (let x = 0; x <= 512; x += 32) {
        dCtxC.beginPath(); dCtxC.moveTo(x, 0); dCtxC.lineTo(x, 512); dCtxC.stroke();
      }
      for (let y = 0; y <= 512; y += 24) {
        dCtxC.beginPath(); dCtxC.moveTo(0, y); dCtxC.lineTo(512, y); dCtxC.stroke();
      }
      const damTexC = new THREE.CanvasTexture(damCanvasC);
      damTexC.colorSpace = THREE.SRGBColorSpace;
    
      const damAssemblyC = new THREE.Group();
      hooverGroupC.add(damAssemblyC);
    
      const damSolidMatC = new THREE.MeshStandardMaterial({
        map: damTexC,
        color: 0xB5BCC2,
        roughness: 0.84,
        metalness: 0.05,
        transparent: true,
        opacity: 1,
      });
      const damSolidMeshC = new THREE.Mesh(buildDamHalfGeometryC(false), damSolidMatC);
      damAssemblyC.add(damSolidMeshC);
    
      const damXrayGeoC = buildDamHalfGeometryC(true);
      const damXrayMatC = new THREE.MeshStandardMaterial({
        color: 0x8AD8F0,
        emissive: 0x154A63,
        emissiveIntensity: 0.35,
        roughness: 0.25,
        metalness: 0.2,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const damXrayMeshC = new THREE.Mesh(damXrayGeoC, damXrayMatC);
      damAssemblyC.add(damXrayMeshC);
    
      const damXrayWireMatC = new THREE.LineBasicMaterial({
        color: 0x74DCFA,
        transparent: true,
        opacity: 0.38,
      });
      const damXrayWireC = new THREE.Mesh(
        damXrayGeoC,
        new THREE.MeshBasicMaterial({
          color: 0x74DCFA,
          wireframe: true,
          transparent: true,
          opacity: 0.16,
          depthWrite: false,
        })
      );
      damAssemblyC.add(damXrayWireC);
    
      // Garis tepi potongan diagonal menyala (aksen frame poster)
      const diagPtsC = [];
      for (let i = 0; i <= 24; i++) {
        const v = i / 24;
        diagPtsC.push(damPoint(damSplitU(v), v, 1.015));
      }
      const diagSeamMatC = new THREE.MeshBasicMaterial({
        color: 0x62E2FF,
        transparent: true,
        opacity: 0.92,
      });
      const diagSeamMeshC = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(diagPtsC), 32, 0.11, 8, false),
        diagSeamMatC
      );
      damAssemblyC.add(diagSeamMeshC);
    
      // Menara intake art-deco di hulu bendungan
      const intakeGeoC = new THREE.CylinderGeometry(0.68, 0.85, 6.2, 12);
      const intakePositionsU = [0.22, 0.38, 0.62, 0.78];
      for (let i = 0; i < intakePositionsU.length; i++) {
        const pt = damPoint(intakePositionsU[i], 0.98, -0.35);
        const tower = new THREE.Mesh(intakeGeoC, damSolidMatC);
        tower.position.set(pt.x, DAM_H - 0.8, pt.z - 1.2);
        damAssemblyC.add(tower);
      }
    
      // Inti oranye panas membara di dalam badan bendungan (Oranye Panas Reaksi #FF5E2B)
      const heatCoreMatC = new THREE.MeshStandardMaterial({
        color: 0xFF5E2B,
        emissive: 0xFF450E,
        emissiveIntensity: 2.2,
        roughness: 0.5,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
      });
      const heatCoreGroupC = new THREE.Group();
      damAssemblyC.add(heatCoreGroupC);
    
      for (let lv = 0; lv < 7; lv++) {
        const v = 0.12 + lv * 0.115;
        const uMin = damSplitU(v) + 0.03;
        const uMax = 0.93;
        const segPts = [];
        for (let k = 0; k <= 10; k++) {
          const u = lerp(uMin, uMax, k / 10);
          segPts.push(damPoint(u, v, 0.52));
        }
        const coreRad = lerp(1.65, 0.48, v);
        const coreTube = new THREE.Mesh(
          new THREE.TubeGeometry(new THREE.CatmullRomCurve3(segPts), 16, coreRad, 10, false),
          heatCoreMatC
        );
        heatCoreGroupC.add(coreTube);
      }
    
      // Jaringan pipa pendingin biru menyala (582 mil pipa, Biru Pipa Pendingin #2EC4E6)
      const pipeMatC = new THREE.MeshStandardMaterial({
        color: 0x2EC4E6,
        emissive: 0x169CC2,
        emissiveIntensity: 1.55,
        roughness: 0.25,
        metalness: 0.45,
        transparent: true,
        opacity: 0.95,
      });
      const pipeGroupC = new THREE.Group();
      damAssemblyC.add(pipeGroupC);
    
      const pipeCurvesC = [];
      const PIPE_LAYERS = 13;
      for (let lv = 0; lv < PIPE_LAYERS; lv++) {
        const v = 0.08 + (lv / (PIPE_LAYERS - 1)) * 0.84;
        const uStart = damSplitU(v) + 0.015;
        const uEnd = 0.95;
        const zigPts = [];
        const loops = 7;
        for (let j = 0; j <= loops; j++) {
          const u = lerp(uStart, uEnd, j / loops);
          // Zig-zag bolak-balik menembus ketebalan beton (hulu <-> hilir)
          const radFrac = j % 2 === 0 ? 0.18 : 0.84;
          zigPts.push(damPoint(u, v, radFrac));
        }
        const curve = new THREE.CatmullRomCurve3(zigPts);
        pipeCurvesC.push(curve);
        const tube = new THREE.Mesh(
          new THREE.TubeGeometry(curve, 44, 0.125, 7, false),
          pipeMatC
        );
        pipeGroupC.add(tube);
      }
    
      // Pipa header vertikal penghubung antar-lapisan
      const headerUs = [0.68, 0.82, 0.92];
      for (let h = 0; h < headerUs.length; h++) {
        const hPts = [];
        for (let k = 0; k <= 12; k++) {
          const v = lerp(0.08, 0.92, k / 12);
          const u = Math.max(damSplitU(v) + 0.04, headerUs[h]);
          hPts.push(damPoint(u, v, 0.88));
        }
        const hTube = new THREE.Mesh(
          new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hPts), 24, 0.14, 7, false),
          pipeMatC
        );
        pipeGroupC.add(hTube);
      }
    
      // Pulsa aliran air pendingin menyala meluncur cepat di dalam jaringan pipa
      const COOLANT_COUNT_C = 160;
      const coolantDataC = [];
      for (let i = 0; i < COOLANT_COUNT_C; i++) {
        coolantDataC.push({
          curveIdx: i % pipeCurvesC.length,
          phase: randC(),
          speed: 0.24 + randC() * 0.2,
          size: 0.19 + randC() * 0.09,
        });
      }
      const coolantMatC = new THREE.MeshBasicMaterial({
        color: 0x9EF4FF,
        transparent: true,
        opacity: 0.95,
      });
      const coolantInstC = new THREE.InstancedMesh(
        new THREE.SphereGeometry(1, 8, 6),
        coolantMatC,
        COOLANT_COUNT_C
      );
      pipeGroupC.add(coolantInstC);
    
      // Partikel buih air sungai untuk transisi terbang C -> D (64.1 - 65.4)
      const FOAM_COUNT_C = 110;
      const foamDataC = [];
      for (let i = 0; i < FOAM_COUNT_C; i++) {
        foamDataC.push({
          phase: randC(),
          lat: (randC() - 0.5) * 4.5,
          size: 0.25 + randC() * 0.45,
          speed: 0.45 + randC() * 0.35,
        });
      }
      const foamMatC = new THREE.MeshBasicMaterial({
        color: 0xD8F2FF,
        transparent: true,
        opacity: 0,
      });
      const foamInstC = new THREE.InstancedMesh(
        new THREE.IcosahedronGeometry(1, 0),
        foamMatC,
        FOAM_COUNT_C
      );
      hooverGroupC.add(foamInstC);
    
      // Kartu Info Set C
      const cardC = createInfoCard({
        badge: 'BENDUNGAN HOOVER',
        lines: ['3,25 juta yard kubik beton', '582 mil pipa vs 125 tahun dingin'],
        accent: '#2EC4E6',
        bgTop: '#1B2531',
        bgBottom: '#10161F',
      });
      gC.add(cardC);
    
      function applySetC(t, camState) {
        const active = t >= 39.2 && t <= 66.0;
        gC.visible = active;
        if (!active) return;
    
        const enterC = smooth(39.4, 40.6, t);
        const exitC = 1 - smooth(64.8, 65.8, t);
        const envC = enterC * exitC;
        const hooverFocus = smooth(52.8, 55.0, t);
    
        lightCSun.intensity = 2.35 * envC;
        lightCHemi.intensity = 1.0 * envC;
        lightCDiorama.intensity = 36 * envC * (1 - hooverFocus * 0.85);
    
        // 1) C1: Maket kota modern menyusut/morph menjadi bangunan rendah kayu-bata-batu (40.0 - 47.3)
        const morphBase = smooth(41.0, 46.8, t);
        for (let i = 0; i < morphLotsC.length; i++) {
          const lot = morphLotsC[i];
          const u = easeIO(clamp01((morphBase - lot.delay * 0.4) / (1 - lot.delay * 0.4)));
    
          // Gedung modern menyusut ke dasar
          const modScaleY = Math.max(0.0001, lot.hMod * (1 - u));
          if (u > 0.96) {
            _dummy.position.set(0, -100, 0);
            _dummy.scale.setScalar(0.0001);
          } else {
            _dummy.position.set(lot.x, modScaleY * 0.5, lot.z);
            _dummy.rotation.set(0, 0, 0);
            _dummy.scale.set(lot.w * (1 - u * 0.15), modScaleY, lot.d * (1 - u * 0.15));
          }
          _dummy.updateMatrix();
          modernInstC.setMatrixAt(i, _dummy.matrix);
    
          // Bangunan rendah kayu/bata/batu tumbuh menggantikannya
          const lowGrow = smooth(0.22, 0.95, u);
          if (lowGrow <= 0.005) {
            _dummy.position.set(0, -100, 0);
            _dummy.scale.setScalar(0.0001);
            _dummy.updateMatrix();
            lowBldgInstC.setMatrixAt(i, _dummy.matrix);
            lowRoofInstC.setMatrixAt(i, _dummy.matrix);
          } else {
            const curH = lot.hLow * lowGrow;
            _dummy.position.set(lot.x, curH * 0.5, lot.z);
            _dummy.rotation.set(0, 0, 0);
            _dummy.scale.set(lot.w * 0.92, curH, lot.d * 0.92);
            _dummy.updateMatrix();
            lowBldgInstC.setMatrixAt(i, _dummy.matrix);
    
            const roofH = 0.75 * lowGrow;
            _dummy.position.set(lot.x, curH + roofH * 0.48, lot.z);
            _dummy.rotation.set(0, Math.PI * 0.25, 0);
            _dummy.scale.set(lot.w * 1.06, roofH, lot.d * 1.06);
            _dummy.updateMatrix();
            lowRoofInstC.setMatrixAt(i, _dummy.matrix);
          }
        }
        modernInstC.instanceMatrix.needsUpdate = true;
        lowBldgInstC.instanceMatrix.needsUpdate = true;
        lowRoofInstC.instanceMatrix.needsUpdate = true;
        modernMatC.opacity = 1 - smooth(45.6, 47.4, t);
    
        // 2) C1: Hantu wireframe pencakar langit, jembatan & pelabuhan runtuh (beat utama 47.3 - 53.8)
        const wireAppear = smooth(45.4, 47.2, t);
        const wireFadeOut = 1 - smooth(52.4, 54.0, t);
        const wireAlpha = wireAppear * wireFadeOut;
        wireGhostGroupC.visible = wireAlpha > 0.005;
        wireMatSkyC.opacity = 0.85 * wireAlpha;
        wireMatInfraC.opacity = 0.88 * wireAlpha;
    
        if (wireGhostGroupC.visible) {
          for (let i = 0; i < wirePiecesC.length; i++) {
            const wp = wirePiecesC[i];
            const fallAge = Math.max(0, t - (47.3 + wp.delay));
            if (fallAge <= 0) {
              wp.mesh.position.copy(wp.p0);
              wp.mesh.rotation.set(0, 0, 0);
              wp.mesh.scale.setScalar(1);
            } else {
              const res = eulerBasis(wp.p0, wp.v0, fallAge, {
                g: 7.4,
                drag: 0.35,
                floorY: 0.25,
                restitution: 0.18,
                outPos: _tmpPos,
                outVel: _tmpVel,
              });
              wp.mesh.position.copy(res.pos);
              wp.mesh.rotation.set(wp.vrx * fallAge, wp.vry * fallAge, wp.vrz * fallAge);
              wp.mesh.scale.setScalar(Math.max(0.05, 1 - smooth(2.2, 4.6, fallAge) * 0.75));
            }
          }
        }
    
        // 3) C2: Bendungan Hoover X-ray (53.8 - 64.1) & transisi terbang C->D (64.1 - 65.4)
        const transCD = smooth(63.9, 65.3, t);
        const damVis = 1 - transCD;
        const coolingProg = smooth(56.5, 62.8, t);
    
        // Inti oranye panas membara lalu perlahan diredam oleh pipa pendingin biru
        const heatPulse = 0.88 + 0.12 * Math.sin(t * 6.5);
        const heatLevel = lerp(1.0, 0.36, coolingProg) * heatPulse * damVis;
        heatCoreMatC.emissiveIntensity = 2.4 * heatLevel;
        heatCoreMatC.opacity = 0.76 * lerp(1.0, 0.48, coolingProg) * damVis;
        heatCoreMatC.color.setHex(0xFF5E2B).lerp(new THREE.Color(0xC85A38), coolingProg * 0.55);
    
        const pipeGlow = (1.1 + coolingProg * 1.15 + 0.22 * Math.sin(t * 8.0)) * damVis;
        pipeMatC.emissiveIntensity = pipeGlow;
        pipeMatC.opacity = 0.95 * damVis;
        coolantMatC.opacity = 0.95 * damVis;
    
        damSolidMatC.opacity = damVis;
        damXrayMatC.opacity = 0.22 * damVis;
        damXrayWireC.material.opacity = 0.16 * damVis;
        diagSeamMatC.opacity = 0.92 * damVis;
        damAssemblyC.position.y = -transCD * 2.2;
        damAssemblyC.visible = damVis > 0.01;
    
        lightCCore.intensity = 42 * hooverFocus * heatLevel;
        lightCPipes.intensity = 44 * hooverFocus * (0.45 + coolingProg * 0.85) * damVis;
    
        // Riak halus air danau di belakang bendungan
        lakeMeshC.position.y = 14.8 + Math.sin(t * 1.8) * 0.06 - transCD * 3.5;
    
        // Pulsa pendingin bergerak cepat sepanjang 13 lapis pipa zig-zag
        if (damAssemblyC.visible) {
          for (let i = 0; i < COOLANT_COUNT_C; i++) {
            const cd = coolantDataC[i];
            const curve = pipeCurvesC[cd.curveIdx];
            const u = (cd.phase + t * cd.speed * (0.8 + coolingProg * 0.8)) % 1;
            curve.getPoint(u, _tmpPos);
            _dummy.position.copy(_tmpPos);
            _dummy.rotation.set(0, 0, 0);
            _dummy.scale.setScalar(cd.size * (0.75 + coolingProg * 0.45));
            _dummy.updateMatrix();
            coolantInstC.setMatrixAt(i, _dummy.matrix);
          }
          coolantInstC.instanceMatrix.needsUpdate = true;
        }
    
        // Visual transisi terbang C -> D: sungai mengalir deras menembus bendungan yang memudar
        const surgeVis = smooth(63.4, 64.4, t) * (1 - smooth(65.3, 66.0, t));
        transRiverMeshC.visible = surgeVis > 0.005;
        transRiverMatC.opacity = 0.86 * surgeVis;
        foamInstC.visible = surgeVis > 0.005;
        foamMatC.opacity = 0.78 * surgeVis;
        if (foamInstC.visible) {
          for (let i = 0; i < FOAM_COUNT_C; i++) {
            const fm = foamDataC[i];
            const u = (fm.phase + (t - 63.4) * fm.speed) % 1;
            transRiverCurveC.getPoint(u, _tmpPos);
            _dummy.position.set(_tmpPos.x, _tmpPos.y + 0.35 + Math.sin(t * 7 + i) * 0.14, _tmpPos.z + fm.lat);
            _dummy.rotation.set(t * 2 + i, t * 1.5, 0);
            _dummy.scale.setScalar(fm.size * (0.6 + surgeVis * 0.6));
            _dummy.updateMatrix();
            foamInstC.setMatrixAt(i, _dummy.matrix);
          }
          foamInstC.instanceMatrix.needsUpdate = true;
        }
    
        // Kartu C: tampil penuh 40.8 - 63.4, fade 0.6
        const cCard = cardWindowAlpha(t, 40.8, 63.4, 0.6, false);
        updateCardBillboard(cardC, camState, SET_X.C, cCard);
      }
    
      // =========================================================================
      // SET D (64.7 - 70.9 dtk): SATU HARI DI KOTA KAYU & JALAN BATU (SIKLUS CEPAT)
      // =========================================================================
      const randD = makePrng(4004);
    
      // Pencahayaan siklus hari penuh (pagi -> siang -> senja -> malam redup berpendar obor)
      const lightDSun = new THREE.DirectionalLight(0xFFF0D4, 2.0);
      lightDSun.position.set(-22, 16, 12);
      const lightDHemi = new THREE.HemisphereLight(0xA8C8E0, 0x3D352E, 1.0);
      const lightDLantern1 = new THREE.PointLight(0xF27405, 0, 22, 1.5);
      lightDLantern1.position.set(-3.6, 3.6, 9.0);
      const lightDLantern2 = new THREE.PointLight(0xF27405, 0, 22, 1.5);
      lightDLantern2.position.set(3.8, 3.6, -1.5);
      const lightDLanternPier = new THREE.PointLight(0xF58A1F, 0, 20, 1.5);
      lightDLanternPier.position.set(1.6, 3.0, -17.5);
      const lightDFireGlow = new THREE.PointLight(0xFF5511, 0, 32, 1.4);
      lightDFireGlow.position.set(-10.5, 6.5, -5.5);
      gD.add(lightDSun, lightDHemi, lightDLantern1, lightDLantern2, lightDLanternPier, lightDFireGlow);
    
      // Kubah langit dinamis Set D (warna berubah halus per fase hari)
      const skyMatD = new THREE.MeshBasicMaterial({
        color: 0x9EB6C8,
        side: THREE.BackSide,
        fog: false,
      });
      const skyDomeD = new THREE.Mesh(new THREE.SphereGeometry(84, 24, 16), skyMatD);
      skyDomeD.position.set(0, 8, -4);
      gD.add(skyDomeD);
    
      // Cakram matahari / bulan kecil di langit
      const sunDiscMatD = new THREE.MeshBasicMaterial({
        color: 0xFFE6B0,
        transparent: true,
        opacity: 0.9,
      });
      const sunDiscD = new THREE.Mesh(new THREE.SphereGeometry(2.4, 16, 12), sunDiscMatD);
      gD.add(sunDiscD);
    
      // Tekstur kayu lapuk (#6E4E37) dan jalan batu basah (#5A626A)
      const woodCanvasD = document.createElement('canvas');
      woodCanvasD.width = 256;
      woodCanvasD.height = 256;
      const wCtxD = woodCanvasD.getContext('2d');
      wCtxD.fillStyle = '#6E4E37';
      wCtxD.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 256; y += 16) {
        wCtxD.fillStyle = (y / 16) % 2 === 0 ? '#654630' : '#76553D';
        wCtxD.fillRect(0, y, 256, 14);
        wCtxD.fillStyle = '#473020';
        wCtxD.fillRect(0, y + 14, 256, 2);
      }
      const woodTexD = new THREE.CanvasTexture(woodCanvasD);
      woodTexD.colorSpace = THREE.SRGBColorSpace;
      woodTexD.wrapS = THREE.RepeatWrapping;
      woodTexD.wrapT = THREE.RepeatWrapping;
    
      const stoneCanvasD = document.createElement('canvas');
      stoneCanvasD.width = 256;
      stoneCanvasD.height = 256;
      const stCtxD = stoneCanvasD.getContext('2d');
      stCtxD.fillStyle = '#4A5159';
      stCtxD.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 140; i++) {
        const sx = randD() * 256;
        const sy = randD() * 256;
        const sw = 12 + randD() * 20;
        const sh = 10 + randD() * 16;
        stCtxD.fillStyle = randD() > 0.5 ? '#5A626A' : '#68717A';
        stCtxD.fillRect(sx, sy, sw, sh);
      }
      const stoneTexD = new THREE.CanvasTexture(stoneCanvasD);
      stoneTexD.colorSpace = THREE.SRGBColorSpace;
      stoneTexD.wrapS = THREE.RepeatWrapping;
      stoneTexD.wrapT = THREE.RepeatWrapping;
      stoneTexD.repeat.set(4, 6);
    
      // Tanah tepi sungai & jalan batu basah (z = +26 .. -8)
      const bankGroundD = new THREE.Mesh(
        new THREE.PlaneGeometry(66, 38),
        new THREE.MeshStandardMaterial({ map: stoneTexD, color: 0x7A828A, roughness: 0.84, metalness: 0.08 })
      );
      bankGroundD.rotation.x = -Math.PI / 2;
      bankGroundD.position.set(0, 0, 9);
      gD.add(bankGroundD);
    
      // Tanggul batu tepi sungai (z = -9.5)
      const quayWallD = new THREE.Mesh(
        new THREE.BoxGeometry(60, 2.2, 1.4),
        new THREE.MeshStandardMaterial({ map: stoneTexD, color: 0x5A626A, roughness: 0.9 })
      );
      quayWallD.position.set(0, -0.9, -9.8);
      gD.add(quayWallD);
    
      // Batu jalan tak rata instanced sepanjang koridor POV (x = -3.8..+3.8, z = +20..-9)
      const COBBLE_COUNT_D = 320;
      const cobbleGeoD = new RoundedBoxGeometry(1, 1, 1, 1, 0.08);
      const cobbleMatD = new THREE.MeshStandardMaterial({
        color: 0xFFFFFF,
        roughness: 0.62,
        metalness: 0.14,
      });
      const cobbleInstD = new THREE.InstancedMesh(cobbleGeoD, cobbleMatD, COBBLE_COUNT_D);
      for (let i = 0; i < COBBLE_COUNT_D; i++) {
        const cx = (randD() - 0.5) * 7.4;
        const cz = -9.0 + randD() * 29.0;
        const cw = 0.55 + randD() * 0.65;
        const cd = 0.55 + randD() * 0.7;
        const ch = 0.09 + randD() * 0.09;
        _dummy.position.set(cx, ch * 0.35, cz);
        _dummy.rotation.set((randD() - 0.5) * 0.08, randD() * 0.5, (randD() - 0.5) * 0.08);
        _dummy.scale.set(cw, ch, cd);
        _dummy.updateMatrix();
        cobbleInstD.setMatrixAt(i, _dummy.matrix);
        const sh = 0.32 + randD() * 0.14;
        _tmpCol.setRGB(sh * 0.94, sh * 0.98, sh * 1.05);
        cobbleInstD.setColorAt(i, _tmpCol);
      }
      cobbleInstD.instanceMatrix.needsUpdate = true;
      cobbleInstD.instanceColor.needsUpdate = true;
      gD.add(cobbleInstD);
    
      // Genangan air di jalan batu yang memantulkan cahaya langit & obor
      const puddleMatD = new THREE.MeshStandardMaterial({
        color: 0x263442,
        emissive: 0xF27405,
        emissiveIntensity: 0.0,
        roughness: 0.06,
        metalness: 0.85,
        transparent: true,
        opacity: 0.86,
      });
      const puddleCoordsD = [
        [-1.6, 13.5, 1.5, 2.3],
        [ 1.3,  8.8, 1.8, 1.9],
        [-1.2,  3.2, 1.6, 2.5],
        [ 1.7, -1.6, 1.4, 2.1],
        [-0.6, -6.2, 1.9, 1.6],
      ];
      const puddleGlowMatsD = [];
      for (let i = 0; i < puddleCoordsD.length; i++) {
        const [px, pz, sx, sz] = puddleCoordsD[i];
        const pud = new THREE.Mesh(new THREE.CircleGeometry(1, 18), puddleMatD);
        pud.rotation.x = -Math.PI / 2;
        pud.position.set(px, 0.075, pz);
        pud.scale.set(sx, sz, 1);
        gD.add(pud);
    
        // Kilau pantulan cahaya obor hangat pada permukaan genangan di malam hari
        const gMat = new THREE.MeshBasicMaterial({
          color: 0xFF8C24,
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        puddleGlowMatsD.push(gMat);
        const glow = new THREE.Mesh(new THREE.CircleGeometry(0.75, 16), gMat);
        glow.rotation.x = -Math.PI / 2;
        glow.position.set(px, 0.082, pz);
        glow.scale.set(sx * 0.72, sz * 0.72, 1);
        gD.add(glow);
      }
    
      // Sungai di ujung jalan batu (z = -10 .. -40)
      const riverMatD = new THREE.MeshStandardMaterial({
        color: 0x223A4C,
        emissive: 0x101C28,
        emissiveIntensity: 0.2,
        roughness: 0.14,
        metalness: 0.55,
      });
      const riverMeshD = new THREE.Mesh(new THREE.PlaneGeometry(76, 36), riverMatD);
      riverMeshD.rotation.x = -Math.PI / 2;
      riverMeshD.position.set(0, -0.55, -27);
      gD.add(riverMeshD);
    
      // Rumah-rumah kayu bertingkat rendah di kiri & kanan jalan batu
      const woodWallMatD = new THREE.MeshStandardMaterial({
        map: woodTexD,
        color: 0xA8886E,
        roughness: 0.92,
        metalness: 0.03,
      });
      const timberFrameMatD = new THREE.MeshStandardMaterial({
        color: 0x452F20,
        roughness: 0.94,
      });
      const roofWoodMatD = new THREE.MeshStandardMaterial({
        color: 0x523B2B,
        roughness: 0.95,
      });
      const stoneBaseMatD = new THREE.MeshStandardMaterial({
        map: stoneTexD,
        color: 0x6C737A,
        roughness: 0.92,
      });
      const windowGlowMatD = new THREE.MeshStandardMaterial({
        color: 0x3A2E24,
        emissive: 0xF27405,
        emissiveIntensity: 0.0,
        roughness: 0.4,
      });
    
      const houseSpecsD = [
        { x: -7.4, z: 13.0, w: 5.2, h: 3.4, d: 5.8, rot:  0.04 },
        { x: -7.8, z:  5.8, w: 5.6, h: 4.4, d: 6.0, rot: -0.03 },
        { x: -7.2, z: -1.6, w: 5.0, h: 3.6, d: 5.4, rot:  0.02 },
        { x: -7.6, z: -7.2, w: 4.8, h: 3.1, d: 4.6, rot: -0.04 },
        { x:  7.5, z: 12.2, w: 5.4, h: 3.8, d: 5.6, rot: -0.02 },
        { x:  7.2, z:  4.6, w: 5.0, h: 3.3, d: 5.8, rot:  0.03 },
        { x:  7.8, z: -2.4, w: 5.6, h: 4.2, d: 5.4, rot: -0.02 },
        { x:  7.2, z: -7.8, w: 4.6, h: 3.0, d: 4.4, rot:  0.04 },
      ];
    
      for (let i = 0; i < houseSpecsD.length; i++) {
        const hs = houseSpecsD[i];
        const hGrp = new THREE.Group();
        hGrp.position.set(hs.x, 0, hs.z);
        hGrp.rotation.y = hs.rot;
    
        // Pondasi batu pendek
        const base = new THREE.Mesh(new THREE.BoxGeometry(hs.w + 0.2, 0.7, hs.d + 0.2), stoneBaseMatD);
        base.position.y = 0.35;
        hGrp.add(base);
    
        // Badan dinding kayu
        const body = new THREE.Mesh(new THREE.BoxGeometry(hs.w, hs.h, hs.d), woodWallMatD);
        body.position.y = 0.7 + hs.h * 0.5;
        hGrp.add(body);
    
        // Tiang sudut kayu gelap
        const postGeo = new THREE.BoxGeometry(0.24, hs.h + 0.1, 0.24);
        for (let sx = -1; sx <= 1; sx += 2) {
          for (let sz = -1; sz <= 1; sz += 2) {
            const post = new THREE.Mesh(postGeo, timberFrameMatD);
            post.position.set(sx * hs.w * 0.49, 0.7 + hs.h * 0.5, sz * hs.d * 0.49);
            hGrp.add(post);
          }
        }
    
        // Atap pelana kayu (prisma segitiga dari silinder 3 sisi)
        const roofH = 1.9 + (i % 2) * 0.4;
        const roof = new THREE.Mesh(
          new THREE.CylinderGeometry(0.05, hs.w * 0.76, hs.d + 0.8, 3),
          roofWoodMatD
        );
        roof.rotation.x = Math.PI / 2;
        roof.rotation.y = Math.PI / 6;
        roof.scale.set(1.0, 1.0, 0.65);
        roof.position.y = 0.7 + hs.h + roofH * 0.36;
        hGrp.add(roof);
    
        // Jendela kecil menghadap jalan (menyala redup kuning minyak saat malam)
        const faceSign = hs.x < 0 ? 1 : -1;
        const winX = faceSign * (hs.w * 0.5 + 0.03);
        for (let wIdx = 0; wIdx < 2; wIdx++) {
          const wz = (wIdx - 0.5) * (hs.d * 0.44);
          const win = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 0.95), windowGlowMatD);
          win.position.set(winX, 2.2, wz);
          win.rotation.y = faceSign > 0 ? Math.PI / 2 : -Math.PI / 2;
          hGrp.add(win);
        }
        gD.add(hGrp);
      }
    
      // Jembatan kayu pendek di tepi kanal/mulut dermaga (x = -1.5 .. +4.5, z = -9.5)
      const bridgeGroupD = new THREE.Group();
      bridgeGroupD.position.set(-2.6, 0, -10.8);
      gD.add(bridgeGroupD);
    
      for (let p = 0; p < 10; p++) {
        const u = p / 9;
        const archY = Math.sin(u * Math.PI) * 0.65;
        const plank = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 2.6), woodWallMatD);
        plank.position.set(-2.2 + u * 4.4, 0.2 + archY, 0);
        plank.rotation.z = Math.cos(u * Math.PI) * 0.24;
        bridgeGroupD.add(plank);
      }
      const bridgeRailGeoD = new THREE.BoxGeometry(4.6, 0.12, 0.12);
      const bRail1 = new THREE.Mesh(bridgeRailGeoD, timberFrameMatD);
      bRail1.position.set(0, 1.35, 1.2);
      const bRail2 = new THREE.Mesh(bridgeRailGeoD, timberFrameMatD);
      bRail2.position.set(0, 1.35, -1.2);
      bridgeGroupD.add(bRail1, bRail2);
      for (let rp = -2; rp <= 2; rp += 2) {
        for (let rz = -1; rz <= 1; rz += 2) {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 1.5, 6), timberFrameMatD);
          post.position.set(rp, 0.65, rz * 1.2);
          bridgeGroupD.add(post);
        }
      }
    
      // Dermaga kayu sempit menjorok ke sungai (x = 1.6, z = -9.8 .. -20.5)
      const pierGroupD = new THREE.Group();
      pierGroupD.position.set(1.6, 0, -9.8);
      gD.add(pierGroupD);
    
      for (let p = 0; p < 22; p++) {
        const plank = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.12, 0.42), woodWallMatD);
        plank.position.set((randD() - 0.5) * 0.06, 0.18, -0.4 - p * 0.48);
        plank.rotation.y = (randD() - 0.5) * 0.03;
        pierGroupD.add(plank);
      }
      for (let side = -1; side <= 1; side += 2) {
        const stringer = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 10.6), timberFrameMatD);
        stringer.position.set(side * 0.95, 0.02, -5.4);
        pierGroupD.add(stringer);
        for (let k = 0; k < 5; k++) {
          const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 2.6, 8), timberFrameMatD);
          piling.position.set(side * 1.05, -0.45, -1.2 - k * 2.2);
          pierGroupD.add(piling);
        }
      }
    
      // Perahu kayu kecil tertambat di sisi dermaga
      const boatGroupD = new THREE.Group();
      boatGroupD.position.set(-1.3, -0.42, -16.2);
      gD.add(boatGroupD);
    
      const hullGeoD = new THREE.CylinderGeometry(0.68, 0.42, 3.8, 10, 1, false, 0, Math.PI);
      const hullMeshD = new THREE.Mesh(hullGeoD, woodWallMatD);
      hullMeshD.rotation.x = Math.PI / 2;
      hullMeshD.rotation.z = Math.PI;
      hullMeshD.scale.set(1.05, 1.0, 0.72);
      boatGroupD.add(hullMeshD);
    
      const benchGeoD = new THREE.BoxGeometry(1.18, 0.09, 0.34);
      const bench1 = new THREE.Mesh(benchGeoD, timberFrameMatD);
      bench1.position.set(0, 0.18, -0.6);
      const bench2 = new THREE.Mesh(benchGeoD, timberFrameMatD);
      bench2.position.set(0, 0.18, 0.55);
      boatGroupD.add(bench1, bench2);
    
      const oarMeshD = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 2.6, 6), timberFrameMatD);
      oarMeshD.rotation.x = Math.PI / 2;
      oarMeshD.rotation.z = 0.22;
      oarMeshD.position.set(0.32, 0.26, 0.1);
      boatGroupD.add(oarMeshD);
    
      // Tiang obor & lampu minyak sepanjang jalan batu dan ujung dermaga
      const torchCoordsD = [
        [-4.1, 11.5], [ 4.1,  8.5],
        [-4.1,  3.2], [ 4.1, -0.8],
        [-4.1, -5.8], [ 2.5, -19.2],
      ];
      const flameMeshesD = [];
      const haloMeshesD = [];
      const flameMatD = new THREE.MeshBasicMaterial({
        color: 0xFF9C2A,
        transparent: true,
        opacity: 0,
      });
      const haloCanvasD = document.createElement('canvas');
      haloCanvasD.width = 128;
      haloCanvasD.height = 128;
      const hCtxD = haloCanvasD.getContext('2d');
      const hGradD = hCtxD.createRadialGradient(64, 64, 4, 64, 64, 62);
      hGradD.addColorStop(0.0, 'rgba(255,175,65,0.95)');
      hGradD.addColorStop(0.35, 'rgba(242,116,5,0.45)');
      hGradD.addColorStop(1.0, 'rgba(242,116,5,0.0)');
      hCtxD.fillStyle = hGradD;
      hCtxD.fillRect(0, 0, 128, 128);
      const haloTexD = new THREE.CanvasTexture(haloCanvasD);
      haloTexD.colorSpace = THREE.SRGBColorSpace;
      const haloMatD = new THREE.MeshBasicMaterial({
        map: haloTexD,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
    
      for (let i = 0; i < torchCoordsD.length; i++) {
        const [tx, tz] = torchCoordsD[i];
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 3.1, 7), timberFrameMatD);
        post.position.set(tx, 1.55, tz);
        gD.add(post);
    
        const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.14, 0.28, 8), stoneBaseMatD);
        bowl.position.set(tx, 3.18, tz);
        gD.add(bowl);
    
        const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), flameMatD);
        flame.position.set(tx, 3.45, tz);
        gD.add(flame);
        flameMeshesD.push(flame);
    
        const halo = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), haloMatD);
        halo.position.set(tx, 3.45, tz);
        gD.add(halo);
        haloMeshesD.push(halo);
      }
    
      // Kabut pagi lembut rendah di atas jalan batu & sungai (memudar saat menuju siang)
      const mistCanvasD = document.createElement('canvas');
      mistCanvasD.width = 256;
      mistCanvasD.height = 128;
      const mCtxD = mistCanvasD.getContext('2d');
      const mGradD = mCtxD.createRadialGradient(128, 64, 10, 128, 64, 120);
      mGradD.addColorStop(0.0, 'rgba(220,234,244,0.52)');
      mGradD.addColorStop(0.55, 'rgba(202,220,235,0.22)');
      mGradD.addColorStop(1.0, 'rgba(202,220,235,0.0)');
      mCtxD.fillStyle = mGradD;
      mCtxD.fillRect(0, 0, 256, 128);
      const mistTexD = new THREE.CanvasTexture(mistCanvasD);
      mistTexD.colorSpace = THREE.SRGBColorSpace;
    
      const mistMatD = new THREE.MeshBasicMaterial({
        map: mistTexD,
        transparent: true,
        opacity: 0.45,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const mistPlanesD = [];
      for (let i = 0; i < 10; i++) {
        const mp = new THREE.Mesh(new THREE.PlaneGeometry(16, 4.8), mistMatD);
        mp.position.set((randD() - 0.5) * 8, 1.5 + randD() * 1.6, 12 - i * 3.4);
        gD.add(mp);
        mistPlanesD.push({ mesh: mp, baseX: mp.position.x, speed: 0.5 + randD() * 0.6 });
      }
    
      // Partikel bara api kecil beterbangan di atas atap kayu kering saat malam (isyarat risiko api)
      const EMBER_COUNT_D = 160;
      const embersD = [];
      for (let i = 0; i < EMBER_COUNT_D; i++) {
        const side = i < 105 ? -1 : 1;
        embersD.push({
          sx: side * (5.2 + randD() * 6.0),
          sy: 3.6 + randD() * 2.2,
          sz: -9.5 + randD() * 22.0,
          vx: -side * (0.4 + randD() * 1.1) + (randD() - 0.5) * 0.8,
          vy: 1.4 + randD() * 2.4,
          vz: (randD() - 0.5) * 1.4,
          phase: randD(),
          size: 0.045 + randD() * 0.075,
        });
      }
      const emberMatD = new THREE.MeshBasicMaterial({
        color: 0xFF831F,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const emberInstD = new THREE.InstancedMesh(
        new THREE.OctahedronGeometry(1, 0),
        emberMatD,
        EMBER_COUNT_D
      );
      gD.add(emberInstD);
    
      // Warna kunci siklus hari cepat Set D
      const colSkyMorningD = new THREE.Color(0x9EB6C8);
      const colSkyNoonD    = new THREE.Color(0x6BA4D4);
      const colSkyDuskD    = new THREE.Color(0xC96738);
      const colSkyNightD   = new THREE.Color(0x141D2B);
    
      const colSunMorningD = new THREE.Color(0xF7D7A3);
      const colSunNoonD    = new THREE.Color(0xFFF6E3);
      const colSunDuskD    = new THREE.Color(0xF27A2E);
      const colSunNightD   = new THREE.Color(0x2D466E);
    
      // Kartu Info Set D
      const cardD = createInfoCard({
        badge: 'DUNIA TANPA BETON',
        lines: ['Kota kayu, bata, dan batu rendah', 'Rentan api, lapuk, minim listrik'],
        accent: '#F27405',
        bgTop: '#241B18',
        bgBottom: '#101622',
      });
      gD.add(cardD);
    
      function applySetD(t, camState) {
        const active = t >= 63.8 && t <= 72.0;
        gD.visible = active;
        if (!active) return;
    
        const enterD = smooth(64.0, 64.9, t);
        const exitD = 1 - smooth(70.9, 71.9, t);
        const envD = enterD * exitD;
    
        // Progres siklus hari penuh 64.7 -> 70.9 (durasi ~6.2 detik)
        const dayU = clamp01((t - 64.7) / 6.2);
        const noonMix  = smooth(0.08, 0.30, dayU);
        const duskMix  = smooth(0.36, 0.62, dayU);
        const nightMix = smooth(0.62, 0.86, dayU);
    
        // Interpolasi warna langit & cahaya matahari
        skyMatD.color.copy(colSkyMorningD)
          .lerp(colSkyNoonD, noonMix)
          .lerp(colSkyDuskD, duskMix)
          .lerp(colSkyNightD, nightMix);
    
        lightDSun.color.copy(colSunMorningD)
          .lerp(colSunNoonD, noonMix)
          .lerp(colSunDuskD, duskMix)
          .lerp(colSunNightD, nightMix);
    
        // Lintasan matahari dari timur (kiri) -> puncak siang -> barat (kanan) -> tenggelam
        const sunArc = lerp(0.18, Math.PI - 0.08, clamp01(dayU * 1.15));
        const sunX = -Math.cos(sunArc) * 44;
        const sunY = Math.sin(sunArc) * 34 - nightMix * 16;
        const sunZ = -26;
        lightDSun.position.set(sunX, Math.max(4, sunY), sunZ);
        sunDiscD.position.set(sunX, sunY, sunZ);
        sunDiscMatD.color.copy(lightDSun.color);
        sunDiscMatD.opacity = (1 - nightMix * 0.85) * envD;
    
        const sunStrength = lerp(1.65, 2.35, noonMix) * (1 - duskMix * 0.32) * (1 - nightMix * 0.86);
        lightDSun.intensity = sunStrength * envD;
        lightDHemi.intensity = lerp(1.05, 0.32, nightMix) * envD;
        lightDHemi.color.copy(skyMatD.color);
    
        // Kabut pagi (kuat di 64.7, memudar saat siang 66.2)
        const mistAlpha = (1 - smooth(65.1, 66.5, t)) * 0.5 * envD;
        mistMatD.opacity = mistAlpha;
        for (let i = 0; i < mistPlanesD.length; i++) {
          const mp = mistPlanesD[i];
          mp.mesh.visible = mistAlpha > 0.01;
          mp.mesh.position.x = mp.baseX + Math.sin(t * mp.speed + i) * 1.8;
        }
    
        // Obor, lampu minyak, jendela redup & pantulan genangan menyala saat senja -> malam (67.8 - 70.9)
        const torchOn = smooth(67.4, 68.7, t) * envD;
        const flicker1 = 0.86 + 0.14 * Math.sin(t * 17.3) + 0.07 * Math.cos(t * 29.1);
        const flicker2 = 0.85 + 0.15 * Math.cos(t * 19.7) + 0.06 * Math.sin(t * 31.4);
    
        lightDLantern1.intensity = 28 * torchOn * flicker1;
        lightDLantern2.intensity = 28 * torchOn * flicker2;
        lightDLanternPier.intensity = 24 * torchOn * flicker1;
    
        windowGlowMatD.emissiveIntensity = 1.15 * torchOn * (0.9 + 0.1 * flicker1);
        flameMatD.opacity = torchOn;
        haloMatD.opacity = 0.72 * torchOn;
    
        const localCamX = camState.pos.x - SET_X.D;
        for (let i = 0; i < flameMeshesD.length; i++) {
          const fl = flameMeshesD[i];
          const hl = haloMeshesD[i];
          const fPulse = 0.85 + 0.22 * Math.sin(t * 18 + i * 2.1);
          fl.visible = torchOn > 0.01;
          hl.visible = torchOn > 0.01;
          fl.scale.set(0.85, 1.35 * fPulse, 0.85);
          hl.scale.setScalar(fPulse);
          hl.lookAt(localCamX, camState.pos.y, camState.pos.z);
        }
    
        // Genangan air memantulkan langit siang & cahaya obor hangat di malam hari
        puddleMatD.emissiveIntensity = 0.32 * torchOn * flicker1;
        for (let i = 0; i < puddleGlowMatsD.length; i++) {
          puddleGlowMatsD[i].opacity = (0.28 + 0.08 * Math.sin(t * 12 + i)) * torchOn;
        }
    
        // Perahu kayu kecil terayun pelan di tepi dermaga
        boatGroupD.position.y = -0.42 + Math.sin(t * 2.2) * 0.06;
        boatGroupD.rotation.z = Math.sin(t * 1.8) * 0.055;
        boatGroupD.rotation.x = Math.cos(t * 1.5) * 0.035;
    
        // Bara api kecil beterbangan di atas atap kayu kering (68.4 - 70.9)
        const emberVis = smooth(68.2, 69.2, t) * envD;
        emberMatD.opacity = 0.92 * emberVis;
        emberInstD.visible = emberVis > 0.01;
        lightDFireGlow.intensity = 26 * emberVis * (0.82 + 0.18 * Math.sin(t * 14.5));
    
        if (emberInstD.visible) {
          for (let i = 0; i < EMBER_COUNT_D; i++) {
            const em = embersD[i];
            const age = ((em.phase + Math.max(0, t - 68.0) * 0.42) % 1) * 2.4;
            const px = em.sx + em.vx * age + Math.sin(t * 4.5 + i) * 0.35;
            const py = em.sy + em.vy * age;
            const pz = em.sz + em.vz * age + Math.cos(t * 3.8 + i) * 0.3;
            const sc = em.size * (1 - age / 2.6) * (0.7 + 0.3 * Math.sin(t * 20 + i));
            _dummy.position.set(px, py, pz);
            _dummy.rotation.set(t * 4 + i, t * 3, 0);
            _dummy.scale.setScalar(Math.max(0.0001, sc));
            _dummy.updateMatrix();
            emberInstD.setMatrixAt(i, _dummy.matrix);
          }
          emberInstD.instanceMatrix.needsUpdate = true;
        }
    
        // Kartu D: tampil penuh 65.4 - 70.2, fade 0.6
        const dCard = cardWindowAlpha(t, 65.4, 70.2, 0.6, false);
        updateCardBillboard(cardD, camState, SET_X.D, dCard);
      }
    
          
      // =========================================================================
      // SET E (71.5 - 88.5 dtk): STUDIO INFOGRAFIS SKALA 3D + NERACA BIOMASSA
      // =========================================================================
      const randE = makePrng(5005);
    
      // Pencahayaan studio bersih & terang khusus Set E
      const lightESun = new THREE.DirectionalLight(0xFFFFFF, 2.1);
      lightESun.position.set(16, 36, 26);
      const lightEHemi = new THREE.HemisphereLight(0xF5F8FC, 0xBCC5CF, 1.35);
      const lightEFill = new THREE.PointLight(0xE8F2FC, 42, 70, 1.4);
      lightEFill.position.set(-10, 18, 20);
      const lightEScale = new THREE.PointLight(0xFFFDF8, 38, 55, 1.4);
      lightEScale.position.set(18, 16, 18);
      gE.add(lightESun, lightEHemi, lightEFill, lightEScale);
    
      // Grup isi Set E (dipisah dari cardE agar guncangan tumbukan kubus beton tidak menggoyang kartu)
      const contentGroupE = new THREE.Group();
      gE.add(contentGroupE);
    
      // Kubah latar studio terang (#EAECEF)
      const skyCanvasE = document.createElement('canvas');
      skyCanvasE.width = 256;
      skyCanvasE.height = 512;
      const sCtxE = skyCanvasE.getContext('2d');
      const skyGradE = sCtxE.createLinearGradient(0, 0, 0, 512);
      skyGradE.addColorStop(0.0, '#DCE4ED');
      skyGradE.addColorStop(0.45, '#EAECEF');
      skyGradE.addColorStop(0.82, '#F2F4F7');
      skyGradE.addColorStop(1.0, '#D4DCE4');
      sCtxE.fillStyle = skyGradE;
      sCtxE.fillRect(0, 0, 256, 512);
      const skyTexE = new THREE.CanvasTexture(skyCanvasE);
      skyTexE.colorSpace = THREE.SRGBColorSpace;
      const skyDomeE = new THREE.Mesh(
        new THREE.SphereGeometry(88, 24, 16),
        new THREE.MeshBasicMaterial({ map: skyTexE, side: THREE.BackSide, fog: false })
      );
      skyDomeE.position.set(8, 10, 0);
      contentGroupE.add(skyDomeE);
    
      // Lantai grid studio terang
      const gridCanvasE = document.createElement('canvas');
      gridCanvasE.width = 512;
      gridCanvasE.height = 512;
      const gCtxE = gridCanvasE.getContext('2d');
      gCtxE.fillStyle = '#EAECEF';
      gCtxE.fillRect(0, 0, 512, 512);
      gCtxE.strokeStyle = 'rgba(99,107,115,0.16)';
      gCtxE.lineWidth = 2;
      for (let i = 0; i <= 512; i += 32) {
        gCtxE.beginPath(); gCtxE.moveTo(i, 0); gCtxE.lineTo(i, 512); gCtxE.stroke();
        gCtxE.beginPath(); gCtxE.moveTo(0, i); gCtxE.lineTo(512, i); gCtxE.stroke();
      }
      gCtxE.strokeStyle = 'rgba(99,107,115,0.32)';
      gCtxE.lineWidth = 3;
      for (let i = 0; i <= 512; i += 128) {
        gCtxE.beginPath(); gCtxE.moveTo(i, 0); gCtxE.lineTo(i, 512); gCtxE.stroke();
        gCtxE.beginPath(); gCtxE.moveTo(0, i); gCtxE.lineTo(512, i); gCtxE.stroke();
      }
      const gridTexE = new THREE.CanvasTexture(gridCanvasE);
      gridTexE.colorSpace = THREE.SRGBColorSpace;
      gridTexE.wrapS = THREE.RepeatWrapping;
      gridTexE.wrapT = THREE.RepeatWrapping;
      gridTexE.repeat.set(9, 6);
    
      const studioFloorE = new THREE.Mesh(
        new THREE.PlaneGeometry(86, 56),
        new THREE.MeshStandardMaterial({ map: gridTexE, roughness: 0.82, metalness: 0.04 })
      );
      studioFloorE.rotation.x = -Math.PI / 2;
      studioFloorE.position.set(8, 0, 0);
      contentGroupE.add(studioFloorE);
    
      // Tekstur beton padat (#636B73) untuk kubus raksasa & balok 3 ton
      const concCanvasE = document.createElement('canvas');
      concCanvasE.width = 256;
      concCanvasE.height = 256;
      const cCtxE = concCanvasE.getContext('2d');
      cCtxE.fillStyle = '#636B73';
      cCtxE.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 420; i++) {
        const px = randE() * 256;
        const py = randE() * 256;
        const r = 1 + randE() * 4.5;
        cCtxE.fillStyle = randE() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(20,25,30,0.12)';
        cCtxE.beginPath();
        cCtxE.arc(px, py, r, 0, Math.PI * 2);
        cCtxE.fill();
      }
      const concTexE = new THREE.CanvasTexture(concCanvasE);
      concTexE.colorSpace = THREE.SRGBColorSpace;
    
      // ---- E1 (71.5 - 79.2): KUBUS AIR VS KUBUS BETON + FIGUR MANUSIA & 3 BALOK BETON ----
      // 1) Kubus air raksasa transparan biru (#2A9DF4) di x = -6.8
      const waterCubeGroupE = new THREE.Group();
      waterCubeGroupE.position.set(-6.8, 0, 0);
      contentGroupE.add(waterCubeGroupE);
    
      const WATER_SIZE_E = 4.6;
      const waterMatE = new THREE.MeshStandardMaterial({
        color: 0x2A9DF4,
        emissive: 0x0D4D82,
        emissiveIntensity: 0.25,
        roughness: 0.12,
        metalness: 0.18,
        transparent: true,
        opacity: 0.54,
        depthWrite: false,
      });
      const waterCubeMeshE = new THREE.Mesh(
        new RoundedBoxGeometry(WATER_SIZE_E, WATER_SIZE_E, WATER_SIZE_E, 3, 0.16),
        waterMatE
      );
      waterCubeMeshE.position.y = WATER_SIZE_E * 0.5;
      waterCubeGroupE.add(waterCubeMeshE);
    
      const waterEdgesE = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(WATER_SIZE_E + 0.04, WATER_SIZE_E + 0.04, WATER_SIZE_E + 0.04)),
        new THREE.LineBasicMaterial({ color: 0x8CD4FF, transparent: true, opacity: 0.72 })
      );
      waterEdgesE.position.y = WATER_SIZE_E * 0.5;
      waterCubeGroupE.add(waterEdgesE);
    
      // Permukaan riak air bagian atas di dalam kubus
      const waterTopE = new THREE.Mesh(
        new THREE.PlaneGeometry(WATER_SIZE_E - 0.24, WATER_SIZE_E - 0.24),
        new THREE.MeshBasicMaterial({
          color: 0x9BE0FF,
          transparent: true,
          opacity: 0.35,
          side: THREE.DoubleSide,
        })
      );
      waterTopE.rotation.x = -Math.PI / 2;
      waterTopE.position.y = WATER_SIZE_E - 0.22;
      waterCubeGroupE.add(waterTopE);
    
      // Gelembung kecil deterministik di dalam kubus air
      const BUBBLE_COUNT_E = 48;
      const bubblesE = [];
      for (let i = 0; i < BUBBLE_COUNT_E; i++) {
        bubblesE.push({
          x: (randE() - 0.5) * (WATER_SIZE_E - 0.7),
          z: (randE() - 0.5) * (WATER_SIZE_E - 0.7),
          phase: randE(),
          speed: 0.18 + randE() * 0.22,
          size: 0.07 + randE() * 0.11,
        });
      }
      const bubblesInstE = new THREE.InstancedMesh(
        new THREE.SphereGeometry(1, 8, 6),
        new THREE.MeshBasicMaterial({ color: 0xD6F2FF, transparent: true, opacity: 0.7 }),
        BUBBLE_COUNT_E
      );
      waterCubeGroupE.add(bubblesInstE);
    
      // 2) Kubus beton raksasa abu (#636B73) jatuh menghantam lantai di x = -1.3
      const CONC_SIZE_E = 4.2;
      const concCubeMatE = new THREE.MeshStandardMaterial({
        map: concTexE,
        color: 0x86909A,
        roughness: 0.86,
        metalness: 0.06,
      });
      const concCubeMeshE = new THREE.Mesh(
        new RoundedBoxGeometry(CONC_SIZE_E, CONC_SIZE_E, CONC_SIZE_E, 3, 0.14),
        concCubeMatE
      );
      concCubeMeshE.position.set(-1.3, 19.5, 0);
      contentGroupE.add(concCubeMeshE);
    
      // Cincin debu benturan di lantai saat kubus beton mendarat
      const impactRingMatE = new THREE.MeshBasicMaterial({
        color: 0x8D96A0,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const impactRingE = new THREE.Mesh(new THREE.RingGeometry(0.74, 1.0, 40), impactRingMatE);
      impactRingE.rotation.x = -Math.PI / 2;
      impactRingE.position.set(-1.3, 0.05, 0);
      contentGroupE.add(impactRingE);
    
      // 3) Figur manusia sederhana + 3 balok beton bertumpuk (3 ton/orang) di x = +5.6
      const personGroupE = new THREE.Group();
      personGroupE.position.set(5.6, 0, 0.4);
      contentGroupE.add(personGroupE);
    
      const humanMatE = new THREE.MeshStandardMaterial({
        color: 0x24303E,
        roughness: 0.55,
        metalness: 0.15,
      });
      const humanSubE = new THREE.Group();
      humanSubE.position.set(-1.45, 0, 0);
      personGroupE.add(humanSubE);
    
      const hLegGeoE = new THREE.CylinderGeometry(0.11, 0.095, 0.86, 10);
      const hLegL = new THREE.Mesh(hLegGeoE, humanMatE);
      hLegL.position.set(-0.15, 0.43, 0);
      const hLegR = new THREE.Mesh(hLegGeoE, humanMatE);
      hLegR.position.set(0.15, 0.43, 0);
      const hTorso = new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.72, 0.28, 2, 0.08), humanMatE);
      hTorso.position.set(0, 1.2, 0);
      const hArmGeoE = new THREE.CylinderGeometry(0.075, 0.065, 0.66, 8);
      const hArmL = new THREE.Mesh(hArmGeoE, humanMatE);
      hArmL.position.set(-0.37, 1.18, 0);
      hArmL.rotation.z = 0.08;
      const hArmR = new THREE.Mesh(hArmGeoE, humanMatE);
      hArmR.position.set(0.37, 1.18, 0);
      hArmR.rotation.z = -0.08;
      const hHead = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 12), humanMatE);
      hHead.position.set(0, 1.78, 0);
      humanSubE.add(hLegL, hLegR, hTorso, hArmL, hArmR, hHead);
    
      // Tekstur label "1 TON" untuk 3 balok beton bertumpuk
      function makeTonBlockTexE(labelStr) {
        const c = document.createElement('canvas');
        c.width = 256;
        c.height = 128;
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#6E7780';
        ctx.fillRect(0, 0, 256, 128);
        ctx.strokeStyle = '#9BA4AD';
        ctx.lineWidth = 6;
        ctx.strokeRect(8, 8, 240, 112);
        ctx.fillStyle = '#F2F5F8';
        ctx.font = '800 44px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(labelStr, 128, 66);
        const tx = new THREE.CanvasTexture(c);
        tx.colorSpace = THREE.SRGBColorSpace;
        return tx;
      }
    
      const tonBlocksE = [];
      const BLOCK_H_E = 1.08;
      for (let b = 0; b < 3; b++) {
        const bTex = makeTonBlockTexE(`${b + 1} TON`);
        const bMat = new THREE.MeshStandardMaterial({
          map: bTex,
          roughness: 0.82,
          metalness: 0.06,
        });
        const blk = new THREE.Mesh(new RoundedBoxGeometry(2.1, BLOCK_H_E, 1.9, 2, 0.08), bMat);
        blk.position.set(0.9, BLOCK_H_E * 0.5 + b * (BLOCK_H_E + 0.06), 0);
        personGroupE.add(blk);
        tonBlocksE.push({
          mesh: blk,
          targetY: BLOCK_H_E * 0.5 + b * (BLOCK_H_E + 0.06),
          tStart: 74.8 + b * 0.95,
        });
      }
    
      // ---- E2 (79.2 - 88.5): BAR 60% MASSA BUATAN MANUSIA + NERACA RAKSASA BETON VS HUTAN ----
      const e2GroupE = new THREE.Group();
      e2GroupE.position.set(18.0, 0, 0);
      contentGroupE.add(e2GroupE);
    
      // 1) Bar 3D massa buatan manusia terisi 0% -> 60% (muat di 55% atas frame, di bawah kartu info)
      const barGroupE = new THREE.Group();
      barGroupE.position.set(0, 9.15, -1.2);
      e2GroupE.add(barGroupE);
    
      const BAR_W_E = 7.0;
      const BAR_H_E = 0.68;
      const BAR_D_E = 0.42;
    
      const barTrackE = new THREE.Mesh(
        new RoundedBoxGeometry(BAR_W_E + 0.16, BAR_H_E + 0.14, BAR_D_E, 2, 0.08),
        new THREE.MeshStandardMaterial({
          color: 0xCFD6DE,
          roughness: 0.45,
          metalness: 0.1,
          transparent: true,
          opacity: 0.65,
        })
      );
      barGroupE.add(barTrackE);
    
      const barFillMatE = new THREE.MeshStandardMaterial({
        color: 0x5A646E,
        emissive: 0x1E262E,
        emissiveIntensity: 0.2,
        roughness: 0.6,
        metalness: 0.12,
      });
      const barFillE = new THREE.Mesh(
        new RoundedBoxGeometry(1, BAR_H_E - 0.06, BAR_D_E + 0.06, 2, 0.06),
        barFillMatE
      );
      barGroupE.add(barFillE);
    
      // Penanda batas 60%
      const tick60E = new THREE.Mesh(
        new THREE.BoxGeometry(0.07, BAR_H_E + 0.34, BAR_D_E + 0.12),
        new THREE.MeshBasicMaterial({ color: 0x2A9DF4 })
      );
      tick60E.position.set(-BAR_W_E * 0.5 + BAR_W_E * 0.6, 0, 0);
      barGroupE.add(tick60E);
    
      // Panel kanvas angka persen hidup (diperbarui deterministik hanya saat angka bulat berubah)
      const pctCanvasE = document.createElement('canvas');
      pctCanvasE.width = 512;
      pctCanvasE.height = 112;
      const pctCtxE = pctCanvasE.getContext('2d');
      const pctTexE = new THREE.CanvasTexture(pctCanvasE);
      pctTexE.colorSpace = THREE.SRGBColorSpace;
      let lastPctDrawnE = -1;
    
      function drawPctPanelE(pctInt) {
        if (pctInt === lastPctDrawnE) return;
        lastPctDrawnE = pctInt;
        pctCtxE.clearRect(0, 0, 512, 112);
        drawRoundedRectPath(pctCtxE, 6, 6, 500, 100, 18);
        pctCtxE.fillStyle = 'rgba(26, 35, 46, 0.88)';
        pctCtxE.fill();
        pctCtxE.lineWidth = 3;
        pctCtxE.strokeStyle = '#636B73';
        pctCtxE.stroke();
    
        pctCtxE.textBaseline = 'middle';
        pctCtxE.textAlign = 'left';
        pctCtxE.fillStyle = '#D5DEE8';
        pctCtxE.font = '700 28px system-ui, sans-serif';
        pctCtxE.fillText('MASSA BUATAN MANUSIA', 28, 57);
    
        pctCtxE.textAlign = 'right';
        pctCtxE.fillStyle = '#58C4FF';
        pctCtxE.font = '800 44px system-ui, sans-serif';
        pctCtxE.fillText(`${pctInt}%`, 484, 57);
        pctTexE.needsUpdate = true;
      }
      drawPctPanelE(0);
    
      const pctPanelMatE = new THREE.MeshBasicMaterial({
        map: pctTexE,
        transparent: true,
        opacity: 0,
      });
      const pctPanelMeshE = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 1.14), pctPanelMatE);
      pctPanelMeshE.position.set(0, 1.05, 0.05);
      barGroupE.add(pctPanelMeshE);
    
      // 2) Neraca Raksasa — Beton (Kiri) vs Hutan & Satwa (Kanan)
      const scaleGroupE = new THREE.Group();
      scaleGroupE.position.set(0, 0, 0.2);
      e2GroupE.add(scaleGroupE);
    
      const scaleMetalMatE = new THREE.MeshStandardMaterial({
        color: 0x3A434D,
        roughness: 0.34,
        metalness: 0.78,
      });
      const scaleBrassMatE = new THREE.MeshStandardMaterial({
        color: 0xD1A354,
        roughness: 0.3,
        metalness: 0.82,
      });
    
      // Alas & tiang penyangga neraca
      const scaleBaseE = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.95, 0.75, 24), scaleMetalMatE);
      scaleBaseE.position.y = 0.375;
      const scalePillarE = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.48, 4.9, 18), scaleMetalMatE);
      scalePillarE.position.y = 3.15;
      const scaleFulcrumE = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.65, 20), scaleBrassMatE);
      scaleFulcrumE.rotation.x = Math.PI / 2;
      scaleFulcrumE.position.y = 5.65;
      scaleGroupE.add(scaleBaseE, scalePillarE, scaleFulcrumE);
    
      // Lengan neraca berayun (poros di y = 5.65)
      const beamGroupE = new THREE.Group();
      beamGroupE.position.set(0, 5.65, 0);
      scaleGroupE.add(beamGroupE);
    
      const ARM_HALF_E = 3.35;
      const beamBarE = new THREE.Mesh(
        new RoundedBoxGeometry(ARM_HALF_E * 2 + 0.7, 0.34, 0.36, 2, 0.08),
        scaleMetalMatE
      );
      beamGroupE.add(beamBarE);
    
      const pointerE = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.95, 4), scaleBrassMatE);
      pointerE.position.set(0, 0.62, 0);
      beamGroupE.add(pointerE);
    
      // Pembantu pembuat piringan gantung + 3 tali penggantung
      function buildScalePanE(sideX) {
        const hanger = new THREE.Group();
        hanger.position.set(sideX, 0, 0);
        beamGroupE.add(hanger);
    
        const pin = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), scaleBrassMatE);
        hanger.add(pin);
    
        const dropY = -2.35;
        const panR = 1.62;
        const rodGeo = new THREE.CylinderGeometry(0.032, 0.032, Math.hypot(dropY, panR * 0.85), 6);
        for (let k = 0; k < 3; k++) {
          const a = (k / 3) * Math.PI * 2 + Math.PI * 0.16;
          const px = Math.cos(a) * panR * 0.85;
          const pz = Math.sin(a) * panR * 0.85;
          const rod = new THREE.Mesh(rodGeo, scaleBrassMatE);
          rod.position.set(px * 0.5, dropY * 0.5, pz * 0.5);
          rod.lookAt(px, dropY, pz);
          rod.rotateX(Math.PI / 2);
          hanger.add(rod);
        }
    
        const dish = new THREE.Mesh(
          new THREE.CylinderGeometry(panR, panR * 0.74, 0.24, 28),
          scaleMetalMatE
        );
        dish.position.y = dropY - 0.1;
        hanger.add(dish);
    
        const rim = new THREE.Mesh(new THREE.TorusGeometry(panR, 0.06, 8, 32), scaleBrassMatE);
        rim.rotation.x = Math.PI / 2;
        rim.position.y = dropY + 0.02;
        hanger.add(rim);
    
        const payload = new THREE.Group();
        payload.position.y = dropY + 0.04;
        hanger.add(payload);
    
        return { hanger, payload };
      }
    
      const leftPanE = buildScalePanE(-ARM_HALF_E);
      const rightPanE = buildScalePanE(ARM_HALF_E);
    
      // Muatan Sisi Kiri: Menara & blok beton padat (#636B73)
      const concretePayloadE = leftPanE.payload;
      const miniTowerSpecsE = [
        [ 0.0,  0.0, 0.72, 2.55, 0.72],
        [-0.78, 0.25, 0.58, 1.95, 0.58],
        [ 0.72, 0.35, 0.60, 2.10, 0.56],
        [-0.45,-0.72, 0.62, 1.75, 0.58],
        [ 0.58,-0.68, 0.54, 1.65, 0.58],
        [-0.95,-0.32, 0.48, 1.25, 0.52],
        [ 0.98,-0.18, 0.46, 1.35, 0.48],
        [ 0.02, 0.88, 0.68, 1.45, 0.50],
        [-0.12,-1.05, 0.56, 1.10, 0.46],
        [ 0.42, 0.82, 0.44, 0.95, 0.44],
        [-0.68, 0.80, 0.45, 1.05, 0.42],
      ];
      const miniConcreteMatE = new THREE.MeshStandardMaterial({
        map: concTexE,
        color: 0x7A848E,
        roughness: 0.85,
        metalness: 0.08,
      });
      const miniConcreteDarkE = new THREE.MeshStandardMaterial({
        color: 0x525B63,
        roughness: 0.88,
        metalness: 0.06,
      });
      for (let i = 0; i < miniTowerSpecsE.length; i++) {
        const [tx, tz, tw, th, td] = miniTowerSpecsE[i];
        const m = new THREE.Mesh(
          new RoundedBoxGeometry(tw, th, td, 2, 0.04),
          i % 2 === 0 ? miniConcreteMatE : miniConcreteDarkE
        );
        m.position.set(tx, th * 0.5, tz);
        concretePayloadE.add(m);
      }
    
      // Muatan Sisi Kanan: Pulau hutan mini (#2E8B57) + satwa sederhana
      const bioPayloadE = rightPanE.payload;
      const islandMoundE = new THREE.Mesh(
        new THREE.SphereGeometry(1.48, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.48),
        new THREE.MeshStandardMaterial({ color: 0x2E8B57, roughness: 0.88 })
      );
      islandMoundE.scale.set(1.0, 0.36, 1.0);
      bioPayloadE.add(islandMoundE);
    
      const trunkMatE = new THREE.MeshStandardMaterial({ color: 0x6B4B35, roughness: 0.92 });
      const leafMat1E = new THREE.MeshStandardMaterial({ color: 0x2E8B57, roughness: 0.84 });
      const leafMat2E = new THREE.MeshStandardMaterial({ color: 0x3EA668, roughness: 0.82 });
    
      const treeCoordsE = [
        [-0.72, -0.35, 1.15], [-0.35, -0.82, 0.95], [ 0.45, -0.74, 1.10],
        [ 0.85, -0.18, 0.92], [ 0.55,  0.58, 1.05], [-0.18,  0.76, 0.88],
        [-0.86,  0.34, 0.98], [-0.12, -0.18, 1.28], [ 0.28,  0.08, 1.00],
        [-0.52,  0.18, 0.85], [ 0.78,  0.28, 0.80], [ 0.05, -0.58, 0.92],
      ];
      for (let i = 0; i < treeCoordsE.length; i++) {
        const [tx, tz, sc] = treeCoordsE[i];
        const rFrac = Math.hypot(tx, tz) / 1.48;
        const baseY = Math.sqrt(Math.max(0.05, 1 - rFrac * rFrac)) * 0.52;
        const tr = new THREE.Group();
        tr.position.set(tx, baseY, tz);
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.05 * sc, 0.075 * sc, 0.42 * sc, 6), trunkMatE);
        trunk.position.y = 0.21 * sc;
        tr.add(trunk);
        if (i % 2 === 0) {
          const cone1 = new THREE.Mesh(new THREE.ConeGeometry(0.28 * sc, 0.58 * sc, 7), leafMat1E);
          cone1.position.y = 0.58 * sc;
          const cone2 = new THREE.Mesh(new THREE.ConeGeometry(0.21 * sc, 0.46 * sc, 7), leafMat2E);
          cone2.position.y = 0.88 * sc;
          tr.add(cone1, cone2);
        } else {
          const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(0.28 * sc, 1), leafMat2E);
          crown.position.y = 0.56 * sc;
          tr.add(crown);
        }
        bioPayloadE.add(tr);
      }
    
      // Satwa sederhana di pulau hutan: rusa mini + gajah mini + kawanan burung kecil
      const animalWarmMatE = new THREE.MeshStandardMaterial({ color: 0xB87E4E, roughness: 0.85 });
      const animalGrayMatE = new THREE.MeshStandardMaterial({ color: 0x7E8790, roughness: 0.86 });
    
      const deerE = new THREE.Group();
      deerE.position.set(0.18, 0.46, 0.55);
      deerE.rotation.y = -0.5;
      const dBody = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.16, 0.14, 1, 0.04), animalWarmMatE);
      dBody.position.y = 0.18;
      const dNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.18, 6), animalWarmMatE);
      dNeck.position.set(0.13, 0.29, 0);
      dNeck.rotation.z = -0.25;
      const dHead = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), animalWarmMatE);
      dHead.position.set(0.18, 0.37, 0);
      deerE.add(dBody, dNeck, dHead);
      for (let lx = -1; lx <= 1; lx += 2) {
        for (let lz = -1; lz <= 1; lz += 2) {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.015, 0.18, 5), animalWarmMatE);
          leg.position.set(lx * 0.11, 0.09, lz * 0.045);
          deerE.add(leg);
        }
      }
      bioPayloadE.add(deerE);
    
      const elephantE = new THREE.Group();
      elephantE.position.set(-0.42, 0.44, 0.52);
      elephantE.rotation.y = 0.7;
      const elBody = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.28, 0.26, 2, 0.08), animalGrayMatE);
      elBody.position.y = 0.22;
      const elHead = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), animalGrayMatE);
      elHead.position.set(0.24, 0.27, 0);
      const elTrunk = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.04, 0.22, 6), animalGrayMatE);
      elTrunk.position.set(0.34, 0.17, 0);
      elTrunk.rotation.z = 0.35;
      elephantE.add(elBody, elHead, elTrunk);
      for (let lx = -1; lx <= 1; lx += 2) {
        for (let lz = -1; lz <= 1; lz += 2) {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.036, 0.18, 6), animalGrayMatE);
          leg.position.set(lx * 0.12, 0.09, lz * 0.08);
          elephantE.add(leg);
        }
      }
      bioPayloadE.add(elephantE);
    
      // 3 burung putih kecil mengitari tajuk hutan
      const birdsE = [];
      const birdMatE = new THREE.MeshBasicMaterial({ color: 0xFFFFFF });
      for (let b = 0; b < 3; b++) {
        const bGrp = new THREE.Group();
        const wL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.02, 0.07), birdMatE);
        wL.position.x = -0.09;
        const wR = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.02, 0.07), birdMatE);
        wR.position.x = 0.09;
        bGrp.add(wL, wR);
        bioPayloadE.add(bGrp);
        birdsE.push({ grp: bGrp, wL, wR, phase: b * 2.1, r: 0.72 + b * 0.18, y: 1.48 + b * 0.16 });
      }
    
      // Kartu Info Set E
      const cardE = createInfoCard({
        badge: 'SKALA GLOBAL',
        lines: ['30 miliar ton beton per tahun', '60 persen massa buatan manusia'],
        accent: '#2A9DF4',
        bgTop: '#1A2430',
        bgBottom: '#10161E',
      });
      gE.add(cardE);
    
      const concDropP0E = new THREE.Vector3(-1.3, 19.5, 0);
      const concDropV0E = new THREE.Vector3(0, 0, 0);
    
      function applySetE(t, camState) {
        const active = t >= 70.6 && t <= 89.8;
        gE.visible = active;
        if (!active) return;
    
        const enterE = smooth(70.8, 71.7, t);
        const exitE = 1 - smooth(88.5, 89.5, t);
        const envE = enterE * exitE;
    
        lightESun.intensity = 2.1 * envE;
        lightEHemi.intensity = 1.35 * envE;
        lightEFill.intensity = 42 * envE;
        lightEScale.intensity = 38 * envE;
    
        // 1) E1: Kubus air transparan & gelembung bergerak
        waterTopE.position.y = WATER_SIZE_E - 0.22 + Math.sin(t * 2.6) * 0.05;
        for (let i = 0; i < BUBBLE_COUNT_E; i++) {
          const bb = bubblesE[i];
          const u = (bb.phase + t * bb.speed) % 1;
          const py = 0.35 + u * (WATER_SIZE_E - 0.75);
          const px = bb.x + Math.sin(t * 2.4 + i) * 0.08;
          _dummy.position.set(px, py, bb.z);
          _dummy.rotation.set(0, 0, 0);
          _dummy.scale.setScalar(bb.size * (0.75 + 0.35 * Math.sin(u * Math.PI)));
          _dummy.updateMatrix();
          bubblesInstE.setMatrixAt(i, _dummy.matrix);
        }
        bubblesInstE.instanceMatrix.needsUpdate = true;
    
        // 2) E1: Kubus beton jatuh dengan eulerBasis + guncangan studio saat tumbukan (t ≈ 73.26)
        const dropAge = Math.max(0, t - 72.1);
        const dropRes = eulerBasis(concDropP0E, concDropV0E, dropAge, {
          g: 26.0,
          drag: 0.02,
          floorY: CONC_SIZE_E * 0.5,
          restitution: 0.12,
          outPos: _tmpPos,
          outVel: _tmpVel,
        });
        concCubeMeshE.position.copy(dropRes.pos);
    
        const T_IMPACT_E = 73.26;
        if (t > T_IMPACT_E && t < T_IMPACT_E + 1.2) {
          const impAge = t - T_IMPACT_E;
          const shakeDecay = Math.exp(-8.0 * impAge);
          contentGroupE.position.set(
            Math.sin(impAge * 58.0) * 0.16 * shakeDecay,
            -Math.abs(Math.sin(impAge * 44.0)) * 0.22 * shakeDecay,
            0
          );
          const ringProg = clamp01(impAge / 0.85);
          impactRingE.visible = true;
          impactRingE.scale.setScalar(2.4 + ringProg * 4.8);
          impactRingMatE.opacity = (1 - ringProg) * 0.55;
        } else {
          contentGroupE.position.set(0, 0, 0);
          impactRingE.visible = false;
          impactRingMatE.opacity = 0;
        }
    
        // 3) E1: Tiga balok beton (3 ton per orang) muncul naik satu per satu di samping manusia
        for (let b = 0; b < tonBlocksE.length; b++) {
          const tb = tonBlocksE[b];
          const u = clamp01((t - tb.tStart) / 0.72);
          if (u <= 0.001) {
            tb.mesh.visible = false;
          } else {
            tb.mesh.visible = true;
            const spring = 1 - Math.exp(-7.5 * u) * Math.cos(10.5 * u);
            const sc = clamp01(u * 2.2);
            tb.mesh.position.y = lerp(-0.8, tb.targetY, spring);
            tb.mesh.scale.set(sc, 0.2 + 0.8 * sc, sc);
          }
        }
    
        // 4) E2: Bar 60% massa buatan manusia (79.2 - 88.5)
        const barVis = smooth(79.0, 79.7, t) * exitE;
        barGroupE.visible = barVis > 0.005;
        if (barGroupE.visible) {
          const fillFrac = easeIO(smooth(79.4, 83.0, t)) * 0.6;
          const curW = Math.max(0.05, BAR_W_E * fillFrac);
          barFillE.scale.set(curW, 1, 1);
          barFillE.position.x = -BAR_W_E * 0.5 + curW * 0.5;
          drawPctPanelE(Math.round(fillFrac * 100));
          pctPanelMatE.opacity = barVis;
        }
    
        // 5) E2: Neraca raksasa miring tegas ke sisi beton dengan ayunan teredam deterministik
        const concreteLoad = smooth(81.2, 82.6, t);
        concretePayloadE.scale.set(1, Math.max(0.02, concreteLoad), 1);
    
        const startTilt = -0.075;
        const targetTilt = 0.355; // Positif = sisi kiri (-X, beton) turun tajam, kanan (+X, hutan) naik
        let beamAngle = startTilt;
        if (t > 82.35) {
          const oscT = t - 82.35;
          beamAngle = targetTilt - (targetTilt - startTilt) * Math.exp(-1.45 * oscT) * Math.cos(4.35 * oscT);
        }
        beamGroupE.rotation.z = beamAngle;
        leftPanE.hanger.rotation.z = -beamAngle;
        rightPanE.hanger.rotation.z = -beamAngle;
    
        // Burung kecil mengitari pulau hutan
        for (let b = 0; b < birdsE.length; b++) {
          const bd = birdsE[b];
          const ang = bd.phase + t * 1.45;
          bd.grp.position.set(Math.cos(ang) * bd.r, bd.y + Math.sin(t * 3 + b) * 0.08, Math.sin(ang) * bd.r);
          bd.grp.rotation.y = -ang;
          const flap = Math.sin(t * 14 + b * 2) * 0.45;
          bd.wL.rotation.z = flap;
          bd.wR.rotation.z = -flap;
        }
    
        // Kartu E: tampil penuh 72.3 - 87.7, fade 0.6
        const eCard = cardWindowAlpha(t, 72.3, 87.7, 0.6, false);
        updateCardBillboard(cardE, camState, SET_X.E, eCard);
      }
    
      // =========================================================================
      // SET F (89.3 - 104.5 dtk): GLOBE EMISI 8% CO2 + SPLIT DIORAMA PENUTUP
      // =========================================================================
      const randF = makePrng(6006);
    
      // Pencahayaan khusus Set F
      const lightFSun = new THREE.DirectionalLight(0xF7F9FC, 2.2);
      lightFSun.position.set(14, 24, 26);
      const lightFHemi = new THREE.HemisphereLight(0x7AB8E8, 0x1E2228, 1.05);
      const lightFLeft = new THREE.PointLight(0xE8A85A, 0, 22, 1.5);
      lightFLeft.position.set(-4.5, 6.5, 5.0);
      const lightFRight = new THREE.PointLight(0x4FB6F2, 0, 24, 1.5);
      lightFRight.position.set(4.5, 7.2, 5.5);
      const lightFArc = new THREE.PointLight(0xFF6B35, 0, 18, 1.6);
      lightFArc.position.set(2.8, 7.6, 4.5);
      gF.add(lightFSun, lightFHemi, lightFLeft, lightFRight, lightFArc);
    
      // Kubah latar gelap karbon (#22252A) Set F
      const skyCanvasF = document.createElement('canvas');
      skyCanvasF.width = 256;
      skyCanvasF.height = 512;
      const sCtxF = skyCanvasF.getContext('2d');
      const skyGradF = sCtxF.createLinearGradient(0, 0, 0, 512);
      skyGradF.addColorStop(0.0, '#0D1117');
      skyGradF.addColorStop(0.5, '#1B2028');
      skyGradF.addColorStop(1.0, '#22252A');
      sCtxF.fillStyle = skyGradF;
      sCtxF.fillRect(0, 0, 256, 512);
      const skyTexF = new THREE.CanvasTexture(skyCanvasF);
      skyTexF.colorSpace = THREE.SRGBColorSpace;
      const skyDomeF = new THREE.Mesh(
        new THREE.SphereGeometry(86, 24, 16),
        new THREE.MeshBasicMaterial({ map: skyTexF, side: THREE.BackSide, fog: false })
      );
      skyDomeF.position.set(0, 6, 0);
      gF.add(skyDomeF);
    
      // ---- F1 (89.3 - 98.2): GLOBE BUMI MINI + CINCIN PABRIK SEMEN + SEKTOR 8% CO2 ----
      const globeRootF = new THREE.Group();
      globeRootF.position.set(0, 5.6, 0);
      gF.add(globeRootF);
    
      const globeSpinF = new THREE.Group();
      globeRootF.add(globeSpinF);
    
      // Tekstur prosedural bumi (lautan gelap + benua + kutub es)
      const earthCanvasF = document.createElement('canvas');
      earthCanvasF.width = 512;
      earthCanvasF.height = 256;
      const eCtxF = earthCanvasF.getContext('2d');
      eCtxF.fillStyle = '#183C5E';
      eCtxF.fillRect(0, 0, 512, 256);
      // Benua-benua bergaya bersih
      const continentsF = [
        [95, 86, 48, 34], [125, 148, 28, 42], [250, 74, 44, 28],
        [262, 134, 34, 44], [352, 86, 66, 38], [414, 168, 30, 22],
      ];
      for (let i = 0; i < continentsF.length; i++) {
        const [cx, cy, rx, ry] = continentsF[i];
        eCtxF.fillStyle = '#386B52';
        eCtxF.beginPath();
        eCtxF.ellipse(cx, cy, rx, ry, (i % 2 === 0 ? 0.2 : -0.25), 0, Math.PI * 2);
        eCtxF.fill();
        eCtxF.fillStyle = '#4B7D5F';
        eCtxF.beginPath();
        eCtxF.ellipse(cx - rx * 0.18, cy - ry * 0.14, rx * 0.62, ry * 0.56, 0, 0, Math.PI * 2);
        eCtxF.fill();
      }
      // Tutup kutub utara & selatan
      eCtxF.fillStyle = '#D5E4F0';
      eCtxF.fillRect(0, 0, 512, 18);
      eCtxF.fillRect(0, 238, 512, 18);
      const earthTexF = new THREE.CanvasTexture(earthCanvasF);
      earthTexF.colorSpace = THREE.SRGBColorSpace;
    
      const GLOBE_R_F = 2.55;
      const earthMeshF = new THREE.Mesh(
        new THREE.SphereGeometry(GLOBE_R_F, 36, 24),
        new THREE.MeshStandardMaterial({ map: earthTexF, roughness: 0.72, metalness: 0.08 })
      );
      globeSpinF.add(earthMeshF);
    
      // Lapisan atmosfer tipis di sekeliling globe
      const atmoShellF = new THREE.Mesh(
        new THREE.SphereGeometry(GLOBE_R_F + 0.22, 32, 20),
        new THREE.MeshBasicMaterial({
          color: 0x4FB6F2,
          transparent: true,
          opacity: 0.14,
          side: THREE.BackSide,
          depthWrite: false,
        })
      );
      globeSpinF.add(atmoShellF);
    
      // Cincin pabrik semen & cerobong kecil mengelilingi ekuator globe
      const FACTORY_COUNT_F = 16;
      const factoryAnglesF = [];
      const factoryMatF = new THREE.MeshStandardMaterial({ color: 0x4E555E, roughness: 0.8, metalness: 0.2 });
      const stackMatF = new THREE.MeshStandardMaterial({ color: 0x8F98A2, roughness: 0.65, metalness: 0.3 });
      const kilnBandMatF = new THREE.MeshBasicMaterial({ color: 0xFF7733 });
    
      for (let i = 0; i < FACTORY_COUNT_F; i++) {
        const lon = (i / FACTORY_COUNT_F) * Math.PI * 2;
        const lat = (randF() - 0.5) * 0.24;
        factoryAnglesF.push({ lon, lat });
    
        const dir = new THREE.Vector3(
          Math.cos(lat) * Math.cos(lon),
          Math.sin(lat),
          Math.cos(lat) * Math.sin(lon)
        ).normalize();
    
        const facGrp = new THREE.Group();
        facGrp.position.copy(dir).multiplyScalar(GLOBE_R_F - 0.02);
        facGrp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    
        const hall = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.24), factoryMatF);
        hall.position.y = 0.11;
        const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.056, 0.56, 8), stackMatF);
        stack.position.set(0.08, 0.34, 0);
        const band = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.046, 0.06, 8), kilnBandMatF);
        band.position.set(0.08, 0.52, 0);
        facGrp.add(hall, stack, band);
        globeSpinF.add(facGrp);
      }
    
      // Pita partikel asap naik dari cerobong melingkari sektor atmosfer (instanced)
      const SMOKE_COUNT_F = 340;
      const smokeDataF = [];
      for (let i = 0; i < SMOKE_COUNT_F; i++) {
        const fIdx = i % FACTORY_COUNT_F;
        smokeDataF.push({
          fIdx,
          phase: randF(),
          speed: 0.22 + randF() * 0.18,
          latDrift: (randF() - 0.5) * 0.55,
          size: 0.075 + randF() * 0.125,
        });
      }
      const smokeMatF = new THREE.MeshStandardMaterial({
        color: 0x8C7A6B,
        roughness: 0.95,
        transparent: true,
        opacity: 0.56,
      });
      const smokeInstF = new THREE.InstancedMesh(
        new THREE.IcosahedronGeometry(1, 0),
        smokeMatF,
        SMOKE_COUNT_F
      );
      globeSpinF.add(smokeInstF);
    
      // Cincin referensi atmosfer + sorotan busur bercahaya 8% emisi CO2
      const sectorRingGroupF = new THREE.Group();
      sectorRingGroupF.rotation.x = 0.28;
      sectorRingGroupF.rotation.z = -0.14;
      globeRootF.add(sectorRingGroupF);
    
      const ARC_R_F = 3.42;
      const ARC_LEN_8PCT = Math.PI * 2 * 0.08;
      const refRingF = new THREE.Mesh(
        new THREE.TorusGeometry(ARC_R_F, 0.032, 10, 72),
        new THREE.MeshBasicMaterial({ color: 0x8FA4B8, transparent: true, opacity: 0.28 })
      );
      sectorRingGroupF.add(refRingF);
    
      const arcCoreMatF = new THREE.MeshBasicMaterial({
        color: 0xFF7B3A,
        transparent: true,
        opacity: 0.96,
      });
      const arcCoreF = new THREE.Mesh(
        new THREE.TorusGeometry(ARC_R_F, 0.135, 14, 28, ARC_LEN_8PCT),
        arcCoreMatF
      );
      arcCoreF.rotation.z = 0.35;
      sectorRingGroupF.add(arcCoreF);
    
      const arcGlowMatF = new THREE.MeshBasicMaterial({
        color: 0xFFA25B,
        transparent: true,
        opacity: 0.38,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const arcGlowF = new THREE.Mesh(
        new THREE.TorusGeometry(ARC_R_F, 0.28, 12, 28, ARC_LEN_8PCT),
        arcGlowMatF
      );
      arcGlowF.rotation.z = 0.35;
      sectorRingGroupF.add(arcGlowF);
    
      // Label kecil "8% CO2" tepat di tepi busur bercahaya
      const arcTagCanvasF = document.createElement('canvas');
      arcTagCanvasF.width = 256;
      arcTagCanvasF.height = 96;
      const atCtxF = arcTagCanvasF.getContext('2d');
      drawRoundedRectPath(atCtxF, 6, 6, 244, 84, 16);
      atCtxF.fillStyle = 'rgba(26, 20, 18, 0.9)';
      atCtxF.fill();
      atCtxF.lineWidth = 4;
      atCtxF.strokeStyle = '#FF7B3A';
      atCtxF.stroke();
      atCtxF.fillStyle = '#F7F9FC';
      atCtxF.font = '800 40px system-ui, sans-serif';
      atCtxF.textAlign = 'center';
      atCtxF.textBaseline = 'middle';
      atCtxF.fillText('8% CO2', 128, 50);
      const arcTagTexF = new THREE.CanvasTexture(arcTagCanvasF);
      arcTagTexF.colorSpace = THREE.SRGBColorSpace;
      const arcTagMeshF = new THREE.Mesh(
        new THREE.PlaneGeometry(1.75, 0.66),
        new THREE.MeshBasicMaterial({ map: arcTagTexF, transparent: true })
      );
      const midArcAng = 0.35 + ARC_LEN_8PCT * 0.5;
      arcTagMeshF.position.set(-Math.cos(midArcAng) * (ARC_R_F + 0.85), Math.sin(midArcAng) * (ARC_R_F + 0.85), 0.2);
      sectorRingGroupF.add(arcTagMeshF);
    
      // ---- F2 (98.2 - 104.5): SPLIT DIORAMA — KOTA BETON BERKABUT VS KOTA KAYU LANGIT CERAH ----
      const splitRootF = new THREE.Group();
      splitRootF.position.set(0, 4.9, 0);
      gF.add(splitRootF);
    
      // Garis cahaya vertikal pembelah di tengah layar (x = 0)
      const dividerCoreMatF = new THREE.MeshBasicMaterial({
        color: 0xF7F9FC,
        transparent: true,
        opacity: 0.96,
      });
      const dividerCoreF = new THREE.Mesh(new THREE.BoxGeometry(0.065, 10.2, 0.065), dividerCoreMatF);
      dividerCoreF.position.set(0, 0.9, 0.45);
      splitRootF.add(dividerCoreF);
    
      const divGlowCanvasF = document.createElement('canvas');
      divGlowCanvasF.width = 64;
      divGlowCanvasF.height = 256;
      const dgCtxF = divGlowCanvasF.getContext('2d');
      const dgGradF = dgCtxF.createLinearGradient(0, 0, 64, 0);
      dgGradF.addColorStop(0.0, 'rgba(247,249,252,0.0)');
      dgGradF.addColorStop(0.5, 'rgba(247,249,252,0.52)');
      dgGradF.addColorStop(1.0, 'rgba(247,249,252,0.0)');
      dgCtxF.fillStyle = dgGradF;
      dgCtxF.fillRect(0, 0, 64, 256);
      const divGlowTexF = new THREE.CanvasTexture(divGlowCanvasF);
      divGlowTexF.colorSpace = THREE.SRGBColorSpace;
      const dividerGlowF = new THREE.Mesh(
        new THREE.PlaneGeometry(0.95, 10.6),
        new THREE.MeshBasicMaterial({
          map: divGlowTexF,
          transparent: true,
          opacity: 0.85,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      dividerGlowF.position.set(0, 0.9, 0.42);
      splitRootF.add(dividerGlowF);
    
      // --- Diorama Kiri (x = -2.35): Kota Beton Modern Bercahaya + Kabut Emisi Tipis ---
      const leftWorldF = new THREE.Group();
      leftWorldF.position.set(-2.35, 0, 0);
      splitRootF.add(leftWorldF);
    
      const leftSpinF = new THREE.Group();
      leftWorldF.add(leftSpinF);
    
      const leftBaseF = new THREE.Mesh(
        new THREE.CylinderGeometry(1.92, 1.62, 0.48, 32),
        new THREE.MeshStandardMaterial({ color: 0x3D434B, roughness: 0.8, metalness: 0.15 })
      );
      leftBaseF.position.y = -0.24;
      leftSpinF.add(leftBaseF);
    
      const leftRimF = new THREE.Mesh(
        new THREE.TorusGeometry(1.92, 0.045, 8, 36),
        new THREE.MeshBasicMaterial({ color: 0xE8A85A })
      );
      leftRimF.rotation.x = Math.PI / 2;
      leftRimF.position.y = 0.01;
      leftSpinF.add(leftRimF);
    
      // Tekstur jendela menara bercahaya untuk diorama kota beton
      const cityWinCanvasF = document.createElement('canvas');
      cityWinCanvasF.width = 128;
      cityWinCanvasF.height = 256;
      const cwCtxF = cityWinCanvasF.getContext('2d');
      cwCtxF.fillStyle = '#535C66';
      cwCtxF.fillRect(0, 0, 128, 256);
      for (let r = 0; r < 14; r++) {
        for (let c = 0; c < 4; c++) {
          cwCtxF.fillStyle = randF() > 0.42 ? '#FFD78A' : '#1E2A38';
          cwCtxF.fillRect(10 + c * 28, 10 + r * 17, 18, 9);
        }
      }
      const cityWinTexF = new THREE.CanvasTexture(cityWinCanvasF);
      cityWinTexF.colorSpace = THREE.SRGBColorSpace;
    
      const miniCityMatF = new THREE.MeshStandardMaterial({
        map: cityWinTexF,
        emissiveMap: cityWinTexF,
        emissive: 0xFFD080,
        emissiveIntensity: 0.45,
        roughness: 0.65,
        metalness: 0.2,
      });
    
      const leftCityTowersF = [
        [ 0.00,  0.00, 0.56, 2.75, 0.56],
        [-0.68,  0.32, 0.46, 2.15, 0.46],
        [ 0.66,  0.26, 0.48, 2.35, 0.44],
        [-0.48, -0.68, 0.50, 1.90, 0.48],
        [ 0.56, -0.64, 0.46, 1.75, 0.46],
        [-1.12, -0.22, 0.40, 1.35, 0.42],
        [ 1.08, -0.18, 0.38, 1.48, 0.40],
        [ 0.06,  0.96, 0.52, 1.55, 0.42],
        [-0.14, -1.14, 0.46, 1.20, 0.40],
        [ 0.72,  0.84, 0.36, 1.15, 0.38],
        [-0.78,  0.86, 0.38, 1.25, 0.36],
      ];
      for (let i = 0; i < leftCityTowersF.length; i++) {
        const [tx, tz, tw, th, td] = leftCityTowersF[i];
        const m = new THREE.Mesh(new RoundedBoxGeometry(tw, th, td, 2, 0.03), miniCityMatF);
        m.position.set(tx, th * 0.5, tz);
        leftSpinF.add(m);
      }
    
      // Kubah kabut emisi tipis melingkupi diorama kota beton (#8C7A6B)
      const leftHazeDomeF = new THREE.Mesh(
        new THREE.SphereGeometry(2.14, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.54),
        new THREE.MeshBasicMaterial({
          color: 0x8C7A6B,
          transparent: true,
          opacity: 0.24,
          depthWrite: false,
          side: THREE.DoubleSide,
        })
      );
      leftWorldF.add(leftHazeDomeF);
    
      const HAZE_SPECKS_F = 36;
      const hazeSpecksDataF = [];
      for (let i = 0; i < HAZE_SPECKS_F; i++) {
        hazeSpecksDataF.push({
          ang: randF() * Math.PI * 2,
          r: 0.6 + randF() * 1.25,
          y: 1.5 + randF() * 1.4,
          spd: 0.25 + randF() * 0.35,
          sz: 0.14 + randF() * 0.18,
        });
      }
      const hazeSpecksInstF = new THREE.InstancedMesh(
        new THREE.IcosahedronGeometry(1, 0),
        new THREE.MeshBasicMaterial({ color: 0x8C7A6B, transparent: true, opacity: 0.36, depthWrite: false }),
        HAZE_SPECKS_F
      );
      leftWorldF.add(hazeSpecksInstF);
    
      // --- Diorama Kanan (x = +2.35): Kota Kayu Rendah di Bawah Langit Biru Cerah (#4FB6F2) ---
      const rightWorldF = new THREE.Group();
      rightWorldF.position.set(2.35, 0, 0);
      splitRootF.add(rightWorldF);
    
      const rightSpinF = new THREE.Group();
      rightWorldF.add(rightSpinF);
    
      const rightBaseF = new THREE.Mesh(
        new THREE.CylinderGeometry(1.92, 1.62, 0.48, 32),
        new THREE.MeshStandardMaterial({ color: 0x6F5E4D, roughness: 0.9 })
      );
      rightBaseF.position.y = -0.24;
      rightSpinF.add(rightBaseF);
    
      const rightGrassF = new THREE.Mesh(
        new THREE.CylinderGeometry(1.90, 1.92, 0.08, 32),
        new THREE.MeshStandardMaterial({ color: 0x3D8A58, roughness: 0.88 })
      );
      rightGrassF.position.y = 0.03;
      rightSpinF.add(rightGrassF);
    
      const rightRimF = new THREE.Mesh(
        new THREE.TorusGeometry(1.92, 0.045, 8, 36),
        new THREE.MeshBasicMaterial({ color: 0x4FB6F2 })
      );
      rightRimF.rotation.x = Math.PI / 2;
      rightRimF.position.y = 0.04;
      rightSpinF.add(rightRimF);
    
      // Rumah-rumah kayu rendah + atap miring
      const miniWoodMatF = new THREE.MeshStandardMaterial({ color: 0x8A6345, roughness: 0.9 });
      const miniRoofMatF = new THREE.MeshStandardMaterial({ color: 0xA8533F, roughness: 0.88 });
      const rightHousesF = [
        [-0.55,  0.42, 0.56, 0.44, 0.48,  0.3],
        [ 0.52,  0.38, 0.52, 0.48, 0.52, -0.4],
        [-0.58, -0.52, 0.50, 0.40, 0.46,  0.8],
        [ 0.48, -0.56, 0.58, 0.46, 0.46, -0.2],
        [ 0.02, -0.05, 0.62, 0.54, 0.52,  0.1],
        [-1.12, -0.05, 0.42, 0.36, 0.42,  1.1],
        [ 1.08,  0.04, 0.44, 0.38, 0.40, -0.9],
      ];
      for (let i = 0; i < rightHousesF.length; i++) {
        const [hx, hz, hw, hh, hd, rot] = rightHousesF[i];
        const hg = new THREE.Group();
        hg.position.set(hx, 0.07, hz);
        hg.rotation.y = rot;
        const body = new THREE.Mesh(new THREE.BoxGeometry(hw, hh, hd), miniWoodMatF);
        body.position.y = hh * 0.5;
        const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(hw, hd) * 0.74, 0.36, 4), miniRoofMatF);
        roof.rotation.y = Math.PI * 0.25;
        roof.position.y = hh + 0.18;
        hg.add(body, roof);
        rightSpinF.add(hg);
      }
    
      // Pepohonan hijau kecil mengelilingi permukiman kayu
      const rTreeCoordsF = [
        [-0.12,  0.98], [ 0.78,  0.92], [-0.95,  0.76],
        [ 0.96, -0.78], [-0.12, -1.06], [-1.05, -0.82],
        [ 1.28, -0.35], [-1.32,  0.38], [ 0.25,  1.22],
      ];
      for (let i = 0; i < rTreeCoordsF.length; i++) {
        const [tx, tz] = rTreeCoordsF[i];
        const tg = new THREE.Group();
        tg.position.set(tx, 0.07, tz);
        const tk = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.28, 6), trunkMatE);
        tk.position.y = 0.14;
        const cr = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.52, 7), i % 2 === 0 ? leafMat1E : leafMat2E);
        cr.position.y = 0.45;
        tg.add(tk, cr);
        rightSpinF.add(tg);
      }
    
      // Kubah langit biru cerah (#4FB6F2) + awan putih bersih di atas kota kayu
      const rightSkyDomeF = new THREE.Mesh(
        new THREE.SphereGeometry(2.14, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.54),
        new THREE.MeshBasicMaterial({
          color: 0x4FB6F2,
          transparent: true,
          opacity: 0.26,
          depthWrite: false,
          side: THREE.DoubleSide,
        })
      );
      rightWorldF.add(rightSkyDomeF);
    
      const cloudMatF = new THREE.MeshBasicMaterial({
        color: 0xF7F9FC,
        transparent: true,
        opacity: 0.92,
      });
      const cloudsF = [];
      for (let c = 0; c < 4; c++) {
        const cg = new THREE.Group();
        const p1 = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), cloudMatF);
        const p2 = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), cloudMatF);
        p2.position.set(-0.2, -0.04, 0);
        const p3 = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), cloudMatF);
        p3.position.set(0.2, -0.05, 0);
        cg.add(p1, p2, p3);
        rightWorldF.add(cg);
        cloudsF.push({ grp: cg, ang: c * 1.57, r: 0.85 + (c % 2) * 0.35, y: 1.55 + (c % 2) * 0.26 });
      }
    
      // Kartu Info Set F
      const cardF = createInfoCard({
        badge: 'JEJAK KARBON',
        lines: ['4 miliar ton semen per tahun', '8 persen emisi CO2 global'],
        accent: '#4FB6F2',
        bgTop: '#1A2029',
        bgBottom: '#0E1218',
      });
      gF.add(cardF);
    
      function applySetF(t, camState) {
        const active = t >= 88.2 && t <= TOTAL + 1.0;
        gF.visible = active;
        if (!active) return;
    
        const enterF = smooth(88.5, 89.5, t);
        const splitMix = smooth(97.6, 98.7, t);
    
        lightFSun.intensity = 2.2 * enterF;
        lightFHemi.intensity = 1.05 * enterF;
        lightFArc.intensity = 34 * enterF * (1 - splitMix);
        lightFLeft.intensity = 32 * splitMix;
        lightFRight.intensity = 38 * splitMix;
    
        // 1) F1: Globe bumi berputar pelan + asap pabrik semen + sorotan busur 8% CO2 (89.3 - 98.2)
        const globeScale = enterF * (1 - splitMix);
        globeRootF.visible = globeScale > 0.008;
        if (globeRootF.visible) {
          globeRootF.scale.setScalar(Math.max(0.001, globeScale));
          globeSpinF.rotation.y = (t - 89.3) * 0.28;
    
          const arcPulse = 0.85 + 0.15 * Math.sin(t * 5.2);
          const arcReveal = smooth(90.4, 92.4, t);
          arcCoreF.scale.setScalar(0.2 + 0.8 * arcReveal);
          arcGlowF.scale.setScalar(0.2 + 0.8 * arcReveal);
          arcCoreMatF.opacity = 0.96 * arcReveal;
          arcGlowMatF.opacity = 0.38 * arcPulse * arcReveal;
          arcTagMeshF.visible = arcReveal > 0.2;
          arcTagMeshF.material.opacity = arcReveal;
    
          for (let i = 0; i < SMOKE_COUNT_F; i++) {
            const sm = smokeDataF[i];
            const fa = factoryAnglesF[sm.fIdx];
            const u = (sm.phase + (t - 88.0) * sm.speed) % 1;
            const r = GLOBE_R_F + 0.56 + u * 0.88;
            const lon = fa.lon + u * 0.95;
            const lat = fa.lat + sm.latDrift * u;
            const px = r * Math.cos(lat) * Math.cos(lon);
            const py = r * Math.sin(lat);
            const pz = r * Math.cos(lat) * Math.sin(lon);
            const sc = sm.size * (0.45 + u * 1.15) * (1 - u * 0.65);
            _dummy.position.set(px, py, pz);
            _dummy.rotation.set(u * 3.1, lon, 0);
            _dummy.scale.setScalar(Math.max(0.0001, sc));
            _dummy.updateMatrix();
            smokeInstF.setMatrixAt(i, _dummy.matrix);
          }
          smokeInstF.instanceMatrix.needsUpdate = true;
        }
    
        // 2) F2: Split diorama saling berhadapan & berputar pelan (98.2 - 104.5)
        splitRootF.visible = splitMix > 0.008;
        if (splitRootF.visible) {
          const pop = easeIO(splitMix);
          dividerCoreF.scale.set(1, Math.max(0.01, pop), 1);
          dividerGlowF.scale.set(1, Math.max(0.01, pop), 1);
    
          leftWorldF.scale.setScalar(Math.max(0.001, pop));
          rightWorldF.scale.setScalar(Math.max(0.001, pop));
    
          // Geser simetris membuka dari tengah
          leftWorldF.position.x = lerp(-1.2, -2.35, pop);
          rightWorldF.position.x = lerp(1.2, 2.35, pop);
    
          const rotAge = Math.max(0, t - 98.0);
          leftSpinF.rotation.y = rotAge * 0.24;
          rightSpinF.rotation.y = -rotAge * 0.24;
    
          // Kabut tipis melayang di atas kota beton kiri
          for (let i = 0; i < HAZE_SPECKS_F; i++) {
            const hs = hazeSpecksDataF[i];
            const a = hs.ang + rotAge * hs.spd;
            _dummy.position.set(Math.cos(a) * hs.r, hs.y + Math.sin(t * 1.6 + i) * 0.12, Math.sin(a) * hs.r);
            _dummy.rotation.set(a, t * 0.5, 0);
            _dummy.scale.setScalar(hs.sz);
            _dummy.updateMatrix();
            hazeSpecksInstF.setMatrixAt(i, _dummy.matrix);
          }
          hazeSpecksInstF.instanceMatrix.needsUpdate = true;
    
          // Awan putih bersih melayang pelan di atas kota kayu kanan
          for (let c = 0; c < cloudsF.length; c++) {
            const cl = cloudsF[c];
            const a = cl.ang - rotAge * 0.22;
            cl.grp.position.set(Math.cos(a) * cl.r, cl.y + Math.sin(t * 1.4 + c) * 0.06, Math.sin(a) * cl.r);
          }
        }
    
        // Kartu F: tampil penuh 90.0 - 102.5, fade 0.6 (frame akhir 103.1 - 104.5 bersih untuk loop)
        const fCard = cardWindowAlpha(t, 90.0, 102.5, 0.6, false);
        updateCardBillboard(cardF, camState, SET_X.F, fCard);
      }
    
      // =========================================================================
      // ORKESTRASI FRAME & KONTRAK PIPA
      // =========================================================================
      function applyFrame(t) {
        const camState = sampleCam(t);
        applySetA(t, camState);
        applySetB(t, camState);
        applySetC(t, camState);
        applySetD(t, camState);
        applySetE(t, camState);
        applySetF(t, camState);
    
        const app = typeof window !== 'undefined' ? window.__app : null;
        if (app && app.camera) {
          app.camera.position.copy(camState.pos);
          if (app.controls && app.controls.target) {
            app.controls.target.copy(camState.tgt);
          }
          app.camera.lookAt(camState.tgt);
          if (camState.roll) {
            app.camera.rotateZ(camState.roll);
          }
        }
      }
    
      return {
        group,
        recordFrame: (tt) => applyFrame(tt + TOFF),
        update: (now) => applyFrame(now % TOTAL),
      };
    }
    
    const TOFF = parseFloat(new URLSearchParams(location.search).get('toff') || '0');
    