import * as THREE from 'three';
import { Kit, place, lathe, canvasTex, rng, arc, sweep } from './kit.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const TOTAL = 96.8;

// INTEGRATION FIX (orchestrator): the recording pipeline passes the chunk
// start offset as ?toff=<seconds> (see main.js header + open3d-full.yml);
// the reference scene parses it and offsets recordFrame. Neon's scene
// omitted it, so every chunk recorded from t=0. Added verbatim-pattern.
const TOFF = parseFloat(new URLSearchParams(location.search).get('toff') || '0');

const DT = 1 / 240;
const G = 9.81;
const DEFAULT_FOV = 42;
const DEFAULT_ASPECT = 9 / 16;

const SET_X = {
  A: 0,
  B: 120,
  C: 240,
  D: 360,
  E: 480,
  F: 600,
};

const WINDOWS = {
  A: [0, 8.43],
  B: [8.43, 23.93],
  C: [23.93, 37.90],
  D: [37.90, 52.30],
  E: [52.30, 67.73],
  F: [67.73, TOTAL],
};

function clamp01(x) {
  return x < 0 ? 0 : x > 1 ? 1 : x;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function smooth(t) {
  const u = clamp01(t);
  return u * u * (3 - 2 * u);
}

function easeIO(t) {
  const u = clamp01(t);
  return u * u * u * (u * (u * 6 - 15) + 10);
}

function makePrng(seed) {
  let s = seed >>> 0;
  return function next() {
    s = (s + 0x6d2b79f5) >>> 0;
    let z = Math.imul(s ^ (s >>> 15), 1 | s);
    z ^= z + Math.imul(z ^ (z >>> 7), 61 | z);
    return ((z ^ (z >>> 14)) >>> 0) / 4294967296;
  };
}

function eulerBasis(elapsed, drag = 0) {
  if (elapsed <= 0) return { bv: 0, bg: 0, vv: 1, vg: 0 };
  let xV = 0;
  let vV = 1;
  let xG = 0;
  let vG = 0;
  const steps = Math.floor(elapsed / DT);
  const rem = elapsed - steps * DT;
  for (let i = 0; i < steps; i++) {
    vV += (-drag * vV) * DT;
    xV += vV * DT;
    vG += (-G - drag * vG) * DT;
    xG += vG * DT;
  }
  if (rem > 1e-9) {
    vV += (-drag * vV) * rem;
    xV += vV * rem;
    vG += (-G - drag * vG) * rem;
    xG += vG * rem;
  }
  return { bv: xV, bg: xG, vv: vV, vg: vG };
}

const CAM_SEGMENTS = [
  {
    name: 'A',
    start: 0.0,
    end: 7.60,
    keys: [
      [0.00, 0.35, 7.10, 4.20, 0.00, 5.65, 0.00],
      [1.20, 0.22, 6.80, 3.60, 0.00, 5.85, 0.00],
      [1.75, 0.45, 5.10, 3.10, 0.00, 4.10, 0.00],
      [2.20, 0.30, 1.55, 2.75, 0.00, 1.65, 0.00],
      [3.35, -0.18, 1.42, 2.48, 0.00, 1.78, 0.00],
      [4.50, -0.35, 1.52, 2.55, 0.00, 1.68, 0.00],
      [6.20, -0.10, 1.78, 2.20, 0.00, 1.58, 0.00],
      [7.60, 0.05, 1.95, 1.45, 0.00, 1.85, -0.60],
    ],
  },
  {
    name: 'AB',
    start: 7.60,
    end: 8.43,
    keys: [
      [7.60, 0.05, 1.95, 1.45, 0.00, 1.85, -0.60],
      [7.92, 36.00, 3.45, 2.15, 62.00, 2.70, -0.35],
      [8.20, 94.00, 3.05, 2.75, 118.20, 2.05, 0.00],
      [8.43, 120.40, 1.85, 2.40, 120.00, 1.55, 0.00],
    ],
  },
  {
    name: 'B',
    start: 8.43,
    end: 23.93,
    keys: [
      [8.43, 120.40, 1.85, 2.40, 120.00, 1.55, 0.00],
      [12.50, 118.90, 2.65, 3.55, 119.60, 1.45, 0.10],
      [17.50, 120.20, 3.55, 4.65, 120.20, 1.35, 0.00],
      [23.93, 121.65, 3.90, 4.30, 121.10, 1.25, -0.15],
    ],
  },
  {
    name: 'C',
    start: 23.93,
    end: 37.90,
    keys: [
      [23.93, 237.60, 2.15, 3.40, 237.80, 1.55, 0.00],
      [29.50, 239.20, 2.20, 3.65, 239.30, 1.58, -0.10],
      [33.80, 241.30, 2.30, 3.75, 241.20, 1.65, -0.20],
      [37.90, 242.50, 2.45, 3.50, 242.20, 1.60, -0.30],
    ],
  },
  {
    name: 'D',
    start: 37.90,
    end: 51.30,
    keys: [
      [37.90, 359.30, 2.35, 3.45, 360.00, 1.35, 0.00],
      [42.50, 359.75, 2.05, 2.85, 360.05, 1.30, 0.05],
      [47.00, 360.45, 1.98, 2.75, 360.20, 1.28, -0.05],
      [51.30, 360.35, 1.68, 1.65, 360.20, 1.24, -0.10],
    ],
  },
  {
    name: 'DE',
    start: 51.30,
    end: 52.30,
    keys: [
      [51.30, 360.35, 1.68, 1.65, 360.20, 1.24, -0.10],
      [51.65, 398.00, 1.90, 1.40, 426.00, 1.55, -0.20],
      [52.00, 456.00, 2.10, 2.10, 479.80, 1.42, 0.00],
      [52.30, 480.25, 2.15, 3.85, 480.00, 1.55, 0.00],
    ],
  },
  {
    name: 'E',
    start: 52.30,
    end: 67.73,
    keys: [
      [52.30, 480.25, 2.15, 3.85, 480.00, 1.55, 0.00],
      [57.50, 480.12, 2.02, 3.10, 480.00, 1.52, 0.00],
      [62.50, 480.02, 1.92, 2.45, 480.00, 1.48, 0.00],
      [67.73, 479.96, 1.86, 2.05, 480.00, 1.45, 0.00],
    ],
  },
  {
    name: 'F',
    start: 67.73,
    end: TOTAL,
    keys: [
      [67.73, 600.00, 2.15, 3.20, 600.00, 1.55, 0.00],
      [74.50, 602.35, 2.05, 2.15, 600.00, 1.58, 0.00],
      [81.50, 602.10, 1.92, -1.95, 600.00, 1.60, 0.00],
      [88.50, 597.80, 2.02, -1.75, 600.00, 1.58, 0.00],
      [93.20, 598.15, 2.08, 2.35, 600.00, 1.60, 0.00],
      [96.80, 600.00, 1.98, 2.75, 600.00, 1.58, 0.00],
    ],
  },
];

const CAM = Object.fromEntries(CAM_SEGMENTS.map((s) => [s.name, s.keys]));

function sampleCam(t) {
  const tc = Math.max(0, Math.min(TOTAL, t));
  let seg = CAM_SEGMENTS[CAM_SEGMENTS.length - 1];
  for (let i = 0; i < CAM_SEGMENTS.length; i++) {
    const s = CAM_SEGMENTS[i];
    if (tc < s.end || i === CAM_SEGMENTS.length - 1) {
      seg = s;
      break;
    }
  }
  const keys = seg.keys;
  let k0 = keys[0];
  let k1 = keys[keys.length - 1];
  for (let i = 0; i < keys.length - 1; i++) {
    if (tc >= keys[i][0] && tc <= keys[i + 1][0]) {
      k0 = keys[i];
      k1 = keys[i + 1];
      break;
    }
  }
  const span = Math.max(1e-6, k1[0] - k0[0]);
  const u = smooth((tc - k0[0]) / span);

  const pos = new THREE.Vector3(
    lerp(k0[1], k1[1], u),
    lerp(k0[2], k1[2], u),
    lerp(k0[3], k1[3], u)
  );
  const tgt = new THREE.Vector3(
    lerp(k0[4], k1[4], u),
    lerp(k0[5], k1[5], u),
    lerp(k0[6], k1[6], u)
  );

  let roll = 0;
  if (seg.name === 'D') {
    const du = smooth((tc - seg.start) / (seg.end - seg.start));
    roll = lerp(0.095, 0.145, du) + Math.sin(tc * 0.65) * 0.012;
  } else if (seg.name === 'DE') {
    const du = smooth((tc - seg.start) / (seg.end - seg.start));
    roll = lerp(0.145, 0, du);
  }

  return { pos, tgt, seg: seg.name, roll, fov: DEFAULT_FOV };
}

function drawRoundedRect(ctx, x, y, w, h, r) {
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

function wrapCanvasLines(ctx, text, maxW) {
  const words = text.split(' ');
  const out = [];
  let line = '';
  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > maxW && line) {
      out.push(line);
      line = words[i];
    } else {
      line = test;
    }
  }
  if (line) out.push(line);
  return out;
}

function makeCardTexture({
  badge,
  lines,
  accent = '#22d3ee',
  bgTop = 'rgba(7, 19, 38, 0.90)',
  bgBottom = 'rgba(12, 31, 58, 0.84)',
  textColor = '#f8fafc',
  subColor = '#cbd5e1',
}) {
  const W = 1024;
  const H = 430;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, W, H);

  const pad = 22;
  const grad = ctx.createLinearGradient(0, pad, 0, H - pad);
  grad.addColorStop(0, bgTop);
  grad.addColorStop(1, bgBottom);

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 10;
  drawRoundedRect(ctx, pad, pad, W - pad * 2, H - pad * 2, 34);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.restore();

  drawRoundedRect(ctx, pad, pad, W - pad * 2, H - pad * 2, 34);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  ctx.stroke();

  drawRoundedRect(ctx, pad + 28, pad + 26, 12, H - pad * 2 - 52, 6);
  ctx.fillStyle = accent;
  ctx.fill();

  const leftX = pad + 62;
  const maxTextW = W - leftX - pad - 34;

  ctx.fillStyle = accent;
  ctx.font = '800 30px "Inter", "Segoe UI", system-ui, sans-serif';
  ctx.textBaseline = 'top';
  ctx.fillText(badge, leftX, pad + 32);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(leftX, pad + 78);
  ctx.lineTo(W - pad - 34, pad + 78);
  ctx.stroke();

  let cursorY = pad + 98;
  for (let idx = 0; idx < lines.length; idx++) {
    const isPrimary = idx === 0;
    ctx.font = isPrimary
      ? '700 40px "Inter", "Segoe UI", system-ui, sans-serif'
      : '500 33px "Inter", "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = isPrimary ? textColor : subColor;
    const wrapped = wrapCanvasLines(ctx, lines[idx], maxTextW);
    const lineH = isPrimary ? 50 : 44;
    for (let j = 0; j < wrapped.length; j++) {
      ctx.fillText(wrapped[j], leftX, cursorY);
      cursorY += lineH;
    }
    cursorY += isPrimary ? 14 : 10;
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function createInfoCard(opts) {
  const tex = makeCardTexture(opts);
  const geo = new THREE.PlaneGeometry(1, 430 / 1024);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity: 1,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 60;
  mesh.frustumCulled = false;
  return mesh;
}

const _cFwd = new THREE.Vector3();
const _cRight = new THREE.Vector3();
const _cUp = new THREE.Vector3();
const _cWorldUp = new THREE.Vector3(0, 1, 0);
const _cMat = new THREE.Matrix4();
const _cPos = new THREE.Vector3();

function updateCardBillboard(card, cam, groupX, opacity, dist = 1.65, aspect = DEFAULT_ASPECT) {
  const op = clamp01(opacity);
  card.visible = op > 0.004;
  card.material.opacity = op;
  if (!card.visible) return;

  _cFwd.subVectors(cam.tgt, cam.pos).normalize();
  _cRight.crossVectors(_cFwd, _cWorldUp);
  if (_cRight.lengthSq() < 1e-6) _cRight.set(1, 0, 0);
  else _cRight.normalize();
  _cUp.crossVectors(_cRight, _cFwd).normalize();

  if (cam.roll) {
    const cr = Math.cos(cam.roll);
    const sr = Math.sin(cam.roll);
    const rx = _cRight.x * cr + _cUp.x * sr;
    const ry = _cRight.y * cr + _cUp.y * sr;
    const rz = _cRight.z * cr + _cUp.z * sr;
    const ux = -_cRight.x * sr + _cUp.x * cr;
    const uy = -_cRight.y * sr + _cUp.y * cr;
    const uz = -_cRight.z * sr + _cUp.z * cr;
    _cRight.set(rx, ry, rz);
    _cUp.set(ux, uy, uz);
  }

  const fovRad = THREE.MathUtils.degToRad(cam.fov || DEFAULT_FOV);
  const visH = 2 * dist * Math.tan(fovRad * 0.5);
  const visW = visH * aspect;
  const cardW = visW * 0.88;

  // Pusat kartu di +26% visH agar seluruh kartu berada aman di 55% teratas frame
  const offsetY = visH * 0.255;

  _cPos
    .copy(cam.pos)
    .addScaledVector(_cFwd, dist)
    .addScaledVector(_cUp, offsetY);

  card.position.set(_cPos.x - groupX, _cPos.y, _cPos.z);
  card.scale.set(cardW, cardW, 1);

  _cMat.makeBasis(_cRight, _cUp, _cFwd.clone().negate());
  card.quaternion.setFromRotationMatrix(_cMat);
}

function makeRadialGradientTex(innerHex, outerHex) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(256, 200, 30, 256, 256, 260);
  g.addColorStop(0, innerHex);
  g.addColorStop(1, outerHex);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeStoneRoughnessTex(seed = 101) {
  const rand = makePrng(seed);
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#384659';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2400; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const r = 1 + rand() * 4;
    const v = Math.floor(38 + rand() * 58);
    ctx.fillStyle = `rgb(${v},${v + 8},${v + 18})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  return tex;
}

export function buildScene() {
  void Kit;
  void place;
  void lathe;
  void canvasTex;
  void rng;
  void arc;
  void sweep;

  const group = new THREE.Group();
  group.name = 'SoapWhatIfRoot';

  const gA = new THREE.Group();
  gA.name = 'SetA';
  gA.position.set(SET_X.A, 0, 0);

  const gB = new THREE.Group();
  gB.name = 'SetB';
  gB.position.set(SET_X.B, 0, 0);

  const gC = new THREE.Group();
  gC.name = 'SetC';
  gC.position.set(SET_X.C, 0, 0);

  const gD = new THREE.Group();
  gD.name = 'SetD';
  gD.position.set(SET_X.D, 0, 0);

  const gE = new THREE.Group();
  gE.name = 'SetE';
  gE.position.set(SET_X.E, 0, 0);

  const gF = new THREE.Group();
  gF.name = 'SetF';
  gF.position.set(SET_X.F, 0, 0);

  group.add(gA, gB, gC, gD, gE, gF);

  // =========================================================================
  // SET A — Sabun Jatuh 5,0 m, Tumbukan 9,89 m/detik, Mahkota Percikan Dramatis
  // =========================================================================
  const A_WATER_Y = 1.10;
  const A_DROP_T = 1.20;
  const A_DROP_HEIGHT = 5.0;
  const A_SOAP_START_Y = A_WATER_Y + A_DROP_HEIGHT;
  const A_SLOW_START = 2.20;
  const A_SLOW_END = 4.50;
  const A_SLOW_SCALE = 0.1;
  const A_AIR_DRAG = 0.000587;

  // Latar biru dongker gelap + lantai batu basah
  const backdropGeoA = new THREE.SphereGeometry(18, 32, 24);
  const backdropMatA = new THREE.MeshBasicMaterial({
    map: makeRadialGradientTex('#123763', '#050d1c'),
    side: THREE.BackSide,
  });
  const backdropA = new THREE.Mesh(backdropGeoA, backdropMatA);
  backdropA.position.set(0, 3.2, 0);
  gA.add(backdropA);

  const floorA = new THREE.Mesh(
    new THREE.CircleGeometry(14, 48),
    new THREE.MeshStandardMaterial({
      color: 0x081529,
      roughness: 0.22,
      metalness: 0.35,
    })
  );
  floorA.rotation.x = -Math.PI / 2;
  floorA.position.y = 0;
  gA.add(floorA);

  // Pencahayaan dramatis Set A (rim sian samping, cahaya bawah air, isi gading)
  const rimLightA = new THREE.DirectionalLight(0x7beeff, 3.4);
  rimLightA.position.set(4.5, 4.8, -2.5);
  rimLightA.target.position.set(0, 1.5, 0);
  gA.add(rimLightA, rimLightA.target);

  const fillLightA = new THREE.DirectionalLight(0xf7f2e7, 1.6);
  fillLightA.position.set(-3.8, 5.2, 4.2);
  fillLightA.target.position.set(0, 2.0, 0);
  gA.add(fillLightA, fillLightA.target);

  const basinGlowA = new THREE.PointLight(0x22d3ee, 4.8, 7.5, 1.6);
  basinGlowA.position.set(0, 1.05, 0.2);
  gA.add(basinGlowA);

  const topSpotA = new THREE.PointLight(0xdbeafe, 2.2, 12.0, 1.4);
  topSpotA.position.set(0.4, 7.4, 2.2);
  gA.add(topSpotA);

  // Baskom batu berpahat (LatheGeometry)
  const stoneTexA = makeStoneRoughnessTex(107);
  const basinProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(1.18, 0.0),
    new THREE.Vector2(1.24, 0.14),
    new THREE.Vector2(1.36, 0.32),
    new THREE.Vector2(1.52, 0.78),
    new THREE.Vector2(1.58, 1.18),
    new THREE.Vector2(1.53, 1.28),
    new THREE.Vector2(1.34, 1.28),
    new THREE.Vector2(1.28, 1.18),
    new THREE.Vector2(1.23, 0.72),
    new THREE.Vector2(1.02, 0.40),
    new THREE.Vector2(0.0, 0.36),
  ];
  const basinGeoA = new THREE.LatheGeometry(basinProfile, 64);
  const basinMatA = new THREE.MeshStandardMaterial({
    color: 0x203044,
    map: stoneTexA,
    roughness: 0.42,
    metalness: 0.18,
  });
  const basinA = new THREE.Mesh(basinGeoA, basinMatA);
  gA.add(basinA);

  // Ring pantulan basah di bibir baskom
  const rimHighlightA = new THREE.Mesh(
    new THREE.TorusGeometry(1.43, 0.025, 12, 64),
    new THREE.MeshStandardMaterial({
      color: 0x94b8d7,
      roughness: 0.14,
      metalness: 0.45,
    })
  );
  rimHighlightA.rotation.x = Math.PI / 2;
  rimHighlightA.position.y = 1.285;
  gA.add(rimHighlightA);

  // Permukaan air dinamis (jaring polar konsentris untuk kavitasi + riak)
  const W_RINGS = 36;
  const W_SEGS = 64;
  const W_RADIUS = 1.27;
  const waterPosArr = new Float32Array((W_RINGS + 1) * (W_SEGS + 1) * 3);
  const waterBaseR = new Float32Array((W_RINGS + 1) * (W_SEGS + 1));
  const waterBaseAng = new Float32Array((W_RINGS + 1) * (W_SEGS + 1));
  const waterIdx = [];

  let wp = 0;
  for (let r = 0; r <= W_RINGS; r++) {
    const frac = r / W_RINGS;
    const rad = Math.pow(frac, 1.15) * W_RADIUS;
    for (let s = 0; s <= W_SEGS; s++) {
      const ang = (s / W_SEGS) * Math.PI * 2;
      waterBaseR[wp] = rad;
      waterBaseAng[wp] = ang;
      waterPosArr[wp * 3 + 0] = Math.cos(ang) * rad;
      waterPosArr[wp * 3 + 1] = 0;
      waterPosArr[wp * 3 + 2] = Math.sin(ang) * rad;
      wp++;
    }
  }
  for (let r = 0; r < W_RINGS; r++) {
    for (let s = 0; s < W_SEGS; s++) {
      const a = r * (W_SEGS + 1) + s;
      const b = a + 1;
      const c = a + (W_SEGS + 1);
      const d = c + 1;
      waterIdx.push(a, c, b, b, c, d);
    }
  }
  const waterGeoA = new THREE.BufferGeometry();
  waterGeoA.setAttribute('position', new THREE.BufferAttribute(waterPosArr, 3));
  waterGeoA.setIndex(waterIdx);
  waterGeoA.computeVertexNormals();

  const waterMatA = new THREE.MeshPhysicalMaterial({
    color: 0x16b9d8,
    emissive: 0x063b52,
    emissiveIntensity: 0.45,
    roughness: 0.06,
    metalness: 0.08,
    transmission: 0.55,
    thickness: 0.6,
    transparent: true,
    opacity: 0.92,
    reflectivity: 0.95,
  });
  const waterMeshA = new THREE.Mesh(waterGeoA, waterMatA);
  waterMeshA.position.y = A_WATER_Y;
  gA.add(waterMeshA);

  // Batang sabun putih gading (RoundedBoxGeometry)
  const soapGroupA = new THREE.Group();
  const soapBodyA = new THREE.Mesh(
    new RoundedBoxGeometry(0.42, 0.16, 0.28, 6, 0.045),
    new THREE.MeshPhysicalMaterial({
      color: 0xf7f2e7,
      emissive: 0x26221b,
      emissiveIntensity: 0.12,
      roughness: 0.26,
      metalness: 0.02,
      clearcoat: 0.42,
      clearcoatRoughness: 0.18,
    })
  );
  const soapInsetA = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, 0.014, 32),
    new THREE.MeshStandardMaterial({
      color: 0xebe3d3,
      roughness: 0.35,
      metalness: 0.02,
    })
  );
  soapInsetA.scale.set(1.25, 1, 0.72);
  soapInsetA.position.y = 0.078;
  soapGroupA.add(soapBodyA, soapInsetA);
  soapGroupA.position.set(0, A_SOAP_START_Y, 0);
  gA.add(soapGroupA);

  // Selubung mahkota percikan air (crown sheet berpuncak 16 taji)
  const CROWN_SEGS = 64;
  const CROWN_H = 12;
  const CROWN_TIPS = 16;
  const crownPos = new Float32Array((CROWN_H + 1) * (CROWN_SEGS + 1) * 3);
  const crownIdx = [];
  for (let h = 0; h < CROWN_H; h++) {
    for (let s = 0; s < CROWN_SEGS; s++) {
      const a = h * (CROWN_SEGS + 1) + s;
      const b = a + 1;
      const c = a + (CROWN_SEGS + 1);
      const d = c + 1;
      crownIdx.push(a, b, c, b, d, c);
    }
  }
  const crownGeoA = new THREE.BufferGeometry();
  crownGeoA.setAttribute('position', new THREE.BufferAttribute(crownPos, 3));
  crownGeoA.setIndex(crownIdx);
  const crownMatA = new THREE.MeshPhysicalMaterial({
    color: 0xbef5ff,
    emissive: 0x168aad,
    emissiveIntensity: 0.32,
    roughness: 0.05,
    metalness: 0.12,
    transparent: true,
    opacity: 0.82,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const crownMeshA = new THREE.Mesh(crownGeoA, crownMatA);
  crownMeshA.position.y = A_WATER_Y;
  crownMeshA.visible = false;
  gA.add(crownMeshA);

  // Pancaran tengah pantulan kavitasi (Worthington jet)
  const jetMeshA = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.11, 1.0, 24, 8, false),
    new THREE.MeshPhysicalMaterial({
      color: 0xd8f8ff,
      emissive: 0x1693b8,
      emissiveIntensity: 0.28,
      roughness: 0.06,
      transparent: true,
      opacity: 0.84,
    })
  );
  jetMeshA.position.y = A_WATER_Y;
  jetMeshA.visible = false;
  gA.add(jetMeshA);

  // Partikel percikan mahkota & tetesan mikro (InstancedMesh deterministik)
  const DROP_COUNT = 480;
  const dropGeoA = new THREE.SphereGeometry(0.022, 8, 6);
  const dropMatA = new THREE.MeshPhysicalMaterial({
    color: 0xe6fbff,
    emissive: 0x22d3ee,
    emissiveIntensity: 0.38,
    roughness: 0.05,
    metalness: 0.15,
    transparent: true,
    opacity: 0.92,
  });
  const dropInstA = new THREE.InstancedMesh(dropGeoA, dropMatA, DROP_COUNT);
  dropInstA.frustumCulled = false;
  dropInstA.visible = false;
  gA.add(dropInstA);

  const randA = makePrng(202601);
  const dropsA = [];
  for (let i = 0; i < DROP_COUNT; i++) {
    const tier = i < 192 ? 0 : i < 400 ? 1 : 2;
    let angle;
    let r0;
    let speedH;
    let speedY;
    let size;
    let delay;

    if (tier === 0) {
      // Mutiara ujung 16 taji mahkota percikan
      const tip = i % CROWN_TIPS;
      const baseAng = (tip / CROWN_TIPS) * Math.PI * 2;
      angle = baseAng + (randA() - 0.5) * 0.14;
      r0 = 0.25 + randA() * 0.09;
      speedH = 1.65 + randA() * 1.15;
      speedY = 4.25 + randA() * 1.75;
      size = 0.85 + randA() * 0.95;
      delay = randA() * 0.022;
    } else if (tier === 1) {
      // Tetesan mikro kecepatan tinggi melayang tajam di latar biru gelap
      angle = randA() * Math.PI * 2;
      r0 = 0.20 + randA() * 0.16;
      speedH = 2.10 + randA() * 2.15;
      speedY = 4.80 + randA() * 2.55;
      size = 0.45 + randA() * 0.72;
      delay = randA() * 0.032;
    } else {
      // Kabut halus untuk transisi terbang A -> B
      angle = randA() * Math.PI * 2;
      r0 = 0.12 + randA() * 0.35;
      speedH = 0.65 + randA() * 1.35;
      speedY = 2.60 + randA() * 2.40;
      size = 0.32 + randA() * 0.55;
      delay = 0.04 + randA() * 0.08;
    }

    dropsA.push({
      tier,
      x0: Math.cos(angle) * r0,
      z0: Math.sin(angle) * r0,
      vx0: Math.cos(angle) * speedH,
      vy0: speedY,
      vz0: Math.sin(angle) * speedH,
      size,
      delay,
    });
  }

  // Kartu infografis hook Adegan A (tampil penuh sejak frame 0)
  const cardA = createInfoCard({
    badge: 'EKSPERIMEN SEJARAH',
    lines: [
      'Bagaimana Jika Sabun Tidak Pernah Ditemukan?',
      'Tumbukan 9,89 m/detik dari jatuh bebas 5,0 m',
    ],
    accent: '#22d3ee',
    bgTop: 'rgba(7, 19, 38, 0.92)',
    bgBottom: 'rgba(11, 35, 68, 0.86)',
  });
  gA.add(cardA);

  // Fungsi waktu slow-motion 0.1x pada 2.2 - 4.5 detik
  function mapSimTimeA(t) {
    if (t <= A_SLOW_START) return t;
    if (t <= A_SLOW_END) {
      return A_SLOW_START + (t - A_SLOW_START) * A_SLOW_SCALE;
    }
    const slowSimSpan = (A_SLOW_END - A_SLOW_START) * A_SLOW_SCALE;
    return A_SLOW_START + slowSimSpan + (t - A_SLOW_END);
  }

  // Integrasi semi-implicit Euler deterministik (dt=1/240, g=9.81) dari kondisi awal
  function solveSoapPhysicsA(simT) {
    if (simT <= A_DROP_T) {
      return {
        y: A_SOAP_START_Y,
        v: 0,
        impactSimT: -1,
        impactSpeed: 0,
      };
    }

    let y = A_SOAP_START_Y;
    let v = 0;
    let impactSimT = -1;
    let impactSpeed = 0;
    const elapsed = simT - A_DROP_T;
    const steps = Math.floor(elapsed / DT);
    const rem = elapsed - steps * DT;

    for (let i = 0; i <= steps; i++) {
      const h = i < steps ? DT : rem;
      if (h <= 1e-9) break;
      let a;
      if (y > A_WATER_Y) {
        a = -G - A_AIR_DRAG * v * Math.abs(v);
      } else {
        const sub = clamp01((A_WATER_Y - y) / 0.24);
        a = -G + 14.2 * sub - 8.8 * v;
      }
      const prevY = y;
      v += a * h;
      y += v * h;
      if (y < 0.46) {
        y = 0.46;
        v = Math.max(0, v * -0.25);
      }
      if (impactSimT < 0 && prevY > A_WATER_Y && y <= A_WATER_Y) {
        const frac = (prevY - A_WATER_Y) / Math.max(1e-6, prevY - y);
        impactSimT = A_DROP_T + i * DT + frac * h;
        impactSpeed = Math.abs(v);
      }
    }

    return { y, v, impactSimT, impactSpeed };
  }

  const _dummyA = new THREE.Object3D();
  const _velDirA = new THREE.Vector3();
  const _upAxisA = new THREE.Vector3(0, 1, 0);

  function applySetA(t, camState) {
    const cam = camState || sampleCam(t);
    const inRange = t <= WINDOWS.A[1] + 0.5;
    gA.visible = inRange;
    if (!inRange) return;

    const simT = mapSimTimeA(t);
    const phys = solveSoapPhysicsA(simT);

    // Posisi & rotasi sabun
    const tremor = t < A_DROP_T ? Math.sin(t * 28) * 0.008 * smooth((t - 0.75) / 0.45) : 0;
    soapGroupA.position.set(tremor, phys.y, 0);

    if (simT <= A_DROP_T) {
      soapGroupA.rotation.set(0.18, 0.35 + Math.sin(t * 1.8) * 0.08, -0.10);
    } else {
      const fallEl = simT - A_DROP_T;
      if (phys.impactSimT < 0) {
        soapGroupA.rotation.set(
          0.18 + fallEl * 0.55,
          0.35 + fallEl * 0.42,
          -0.10 - fallEl * 0.32
        );
      } else {
        const postEl = simT - phys.impactSimT;
        const damp = Math.exp(-postEl * 3.2);
        soapGroupA.rotation.set(
          0.73 * damp,
          0.77 + postEl * 0.15,
          -0.42 * damp
        );
      }
    }

    // Deformasi air baskom (kavitasi + gelombang konsentris)
    const splashEl = phys.impactSimT >= 0 ? Math.max(0, simT - phys.impactSimT) : -1;
    const posAttr = waterGeoA.attributes.position;
    const arr = posAttr.array;

    for (let i = 0; i < waterBaseR.length; i++) {
      const r = waterBaseR[i];
      const ang = waterBaseAng[i];
      let wy = Math.sin(ang * 3 + simT * 2.2) * 0.004 * (r / W_RADIUS);

      if (splashEl > 0) {
        // Kavitasi pusat saat tumbukan
        const cavDepth = 0.28 * Math.exp(-splashEl * 4.5) * Math.exp(-(r * r) / 0.10);
        // Cincin dorongan tepi kavitasi
        const frontR = 0.22 + splashEl * 1.95;
        const ringEnv = Math.exp(-Math.pow((r - frontR) / 0.22, 2)) * Math.exp(-splashEl * 1.15);
        const ripple = Math.sin(r * 21.0 - splashEl * 26.0) * 0.055 * Math.exp(-r * 0.65) * Math.exp(-splashEl * 0.95);
        wy += -cavDepth + ringEnv * 0.14 + ripple;
      }

      arr[i * 3 + 1] = wy;
    }
    posAttr.needsUpdate = true;
    waterGeoA.computeVertexNormals();

    // Cahaya baskom menyala tajam saat mahkota percikan mengembang
    const glowBoost = splashEl > 0 ? Math.exp(-splashEl * 1.4) * 3.6 : 0;
    basinGlowA.intensity = 4.5 + glowBoost;

    // Mahkota percikan air (berbasis Euler deterministik)
    if (splashEl > 0 && splashEl < 1.35) {
      crownMeshA.visible = true;
      const cBasis = eulerBasis(splashEl, 0.85);
      const rimHeight = Math.max(0.02, 4.95 * cBasis.bv + 0.52 * cBasis.bg);
      const rimRadius = 0.25 + 1.55 * cBasis.bv;
      const collapse = 1 - smooth((splashEl - 0.55) / 0.72);
      const peakAmp = 0.38 * smooth(splashEl / 0.05) * collapse;

      const cAttr = crownGeoA.attributes.position;
      const cArr = cAttr.array;
      let cp = 0;

      for (let h = 0; h <= CROWN_H; h++) {
        const vFrac = h / CROWN_H;
        const flare = Math.pow(vFrac, 1.35);
        for (let s = 0; s <= CROWN_SEGS; s++) {
          const ang = (s / CROWN_SEGS) * Math.PI * 2;
          const scallop = Math.pow(0.5 + 0.5 * Math.cos(CROWN_TIPS * ang), 1.65);
          const localH = (rimHeight * (0.72 + 0.55 * scallop) + peakAmp * scallop) * collapse;
          const rad = lerp(0.24, rimRadius * (0.94 + 0.16 * scallop), flare);
          const yy = Math.max(0, vFrac * localH);
          cArr[cp * 3 + 0] = Math.cos(ang) * rad;
          cArr[cp * 3 + 1] = yy;
          cArr[cp * 3 + 2] = Math.sin(ang) * rad;
          cp++;
        }
      }
      cAttr.needsUpdate = true;
      crownGeoA.computeVertexNormals();
      crownMatA.opacity = 0.84 * smooth(splashEl / 0.03) * collapse;

      // Pancaran tengah Worthington jet setelah kavitasi memantul
      const jetEl = splashEl - 0.18;
      if (jetEl > 0 && jetEl < 1.15) {
        const jBasis = eulerBasis(jetEl, 0.5);
        const jH = Math.max(0.01, 3.6 * jBasis.bv + 0.68 * jBasis.bg);
        jetMeshA.visible = jH > 0.03;
        jetMeshA.scale.set(1, jH, 1);
        jetMeshA.position.y = A_WATER_Y + jH * 0.5 - 0.04;
        jetMeshA.material.opacity = 0.82 * (1 - smooth((jetEl - 0.65) / 0.45));
      } else {
        jetMeshA.visible = false;
      }

      // Instanced tetesan percikan (semi-implicit Euler murni per tier)
      dropInstA.visible = true;
      const bT0 = eulerBasis(splashEl, 0.35);
      const bT1 = eulerBasis(splashEl, 0.55);
      const bT2 = eulerBasis(Math.max(0, splashEl - 0.04), 1.25);

      for (let i = 0; i < DROP_COUNT; i++) {
        const d = dropsA[i];
        const eT = splashEl - d.delay;
        if (eT <= 0) {
          _dummyA.position.set(0, -10, 0);
          _dummyA.scale.setScalar(0.0001);
          _dummyA.updateMatrix();
          dropInstA.setMatrixAt(i, _dummyA.matrix);
          continue;
        }

        const bas = d.tier === 0 ? bT0 : d.tier === 1 ? bT1 : bT2;
        const px = d.x0 + d.vx0 * bas.bv;
        const py = A_WATER_Y + 0.06 + d.vy0 * bas.bv + bas.bg;
        const pz = d.z0 + d.vz0 * bas.bv;

        if (py < A_WATER_Y - 0.04) {
          _dummyA.position.set(0, -10, 0);
          _dummyA.scale.setScalar(0.0001);
          _dummyA.updateMatrix();
          dropInstA.setMatrixAt(i, _dummyA.matrix);
          continue;
        }

        const vx = d.vx0 * bas.vv;
        const vy = d.vy0 * bas.vv + bas.vg;
        const vz = d.vz0 * bas.vv;
        const spd = Math.hypot(vx, vy, vz);
        const stretch = 1 + Math.min(2.1, spd * 0.24);
        const fade = d.tier === 2 ? 1 - smooth((splashEl - 0.85) / 0.5) : 1 - smooth((splashEl - 0.95) / 0.4);
        const sc = d.size * fade;

        _dummyA.position.set(px, py, pz);
        if (spd > 0.05) {
          _velDirA.set(vx / spd, vy / spd, vz / spd);
          _dummyA.quaternion.setFromUnitVectors(_upAxisA, _velDirA);
        } else {
          _dummyA.quaternion.identity();
        }
        _dummyA.scale.set(sc * 0.88, sc * stretch, sc * 0.88);
        _dummyA.updateMatrix();
        dropInstA.setMatrixAt(i, _dummyA.matrix);
      }
      dropInstA.instanceMatrix.needsUpdate = true;
    } else {
      crownMeshA.visible = false;
      jetMeshA.visible = false;
      dropInstA.visible = false;
    }

    // Kartu hook A tampil penuh pada frame 0 dan memudar halus menjelang transisi terbang A->B
    const cardAlphaA = 1 - smooth((t - 6.95) / 0.60);
    updateCardBillboard(cardA, cam, SET_X.A, cardAlphaA);
  }

  // =========================================================================
  // SET B — Bengkel Kuno Babilonia & Sumeria (8.43–23.93 dtk)
  // =========================================================================
  function makeMudbrickTex(seed = 202) {
    const rand = makePrng(seed);
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#7c4c2b';
    ctx.fillRect(0, 0, 512, 512);

    const rows = 8;
    const cols = 4;
    const bh = 512 / rows;
    const bw = 512 / cols;
    for (let r = 0; r < rows; r++) {
      const shift = (r % 2) * (bw * 0.5);
      for (let col = -1; col <= cols; col++) {
        const bx = col * bw + shift;
        const by = r * bh;
        const lum = Math.floor(rand() * 28 - 14);
        const cr = Math.min(255, Math.max(0, 166 + lum));
        const cg = Math.min(255, Math.max(0, 102 + Math.floor(lum * 0.8)));
        const cb = Math.min(255, Math.max(0, 58 + Math.floor(lum * 0.5)));
        ctx.fillStyle = `rgb(${cr},${cg},${cb})`;
        ctx.fillRect(bx + 3, by + 3, bw - 6, bh - 6);
      }
    }
    for (let i = 0; i < 3200; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const s = 1 + rand() * 2.5;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(42,24,14,0.22)' : 'rgba(222,168,108,0.18)';
      ctx.fillRect(x, y, s, s);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 2);
    return tex;
  }

  function makeDirtFloorTex(seed = 209) {
    const rand = makePrng(seed);
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#5e3c24';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 4200; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const r = 1 + rand() * 5.5;
      const v = Math.floor(rand() * 40);
      ctx.fillStyle = `rgba(${85 + v},${54 + Math.floor(v * 0.7)},${32 + Math.floor(v * 0.4)},0.35)`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(4, 4);
    return tex;
  }

  function makeCuneiformTex(seed = 215) {
    const rand = makePrng(seed);
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 512, 512);
    grad.addColorStop(0, '#c8874b');
    grad.addColorStop(0.5, '#b6713b');
    grad.addColorStop(1, '#9c5a2c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 1800; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(65,34,16,0.16)' : 'rgba(245,204,148,0.14)';
      ctx.fillRect(rand() * 512, rand() * 512, 2 + rand() * 3, 2);
    }

    const bands = 9;
    const bandH = 440 / bands;
    for (let b = 0; b < bands; b++) {
      const yBase = 36 + b * bandH;
      ctx.strokeStyle = 'rgba(56, 28, 12, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(14, yBase + bandH - 4);
      ctx.lineTo(498, yBase + bandH - 4);
      ctx.stroke();

      let x = 22;
      while (x < 480) {
        const type = Math.floor(rand() * 4);
        const cy = yBase + bandH * 0.48 + (rand() - 0.5) * 6;
        ctx.fillStyle = 'rgba(48, 22, 10, 0.85)';
        ctx.save();
        ctx.translate(x, cy);
        if (type === 0) {
          // Baji horizontal
          ctx.beginPath();
          ctx.moveTo(0, -4);
          ctx.lineTo(18, 0);
          ctx.lineTo(0, 4);
          ctx.lineTo(4, 0);
          ctx.closePath();
          ctx.fill();
        } else if (type === 1) {
          // Baji vertikal ganda
          for (let k = 0; k < 2; k++) {
            ctx.beginPath();
            ctx.moveTo(k * 7 - 3, -9);
            ctx.lineTo(k * 7 + 3, -9);
            ctx.lineTo(k * 7, 10);
            ctx.closePath();
            ctx.fill();
          }
        } else if (type === 2) {
          // Baji sudut miring (Winkelhaken)
          ctx.beginPath();
          ctx.moveTo(-4, 0);
          ctx.lineTo(10, -8);
          ctx.lineTo(6, 0);
          ctx.lineTo(10, 8);
          ctx.closePath();
          ctx.fill();
        } else {
          // Kombinasi silang paku
          ctx.beginPath();
          ctx.moveTo(-2, -8);
          ctx.lineTo(4, -8);
          ctx.lineTo(1, 9);
          ctx.closePath();
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(4, -3);
          ctx.lineTo(19, 0);
          ctx.lineTo(4, 3);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
        x += 18 + rand() * 14;
      }
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeSoftPuffTex(rgbaInner, rgbaOuter) {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
    g.addColorStop(0, rgbaInner);
    g.addColorStop(0.55, rgbaOuter);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // Latar & arsitektur bengkel bata lumpur Babilonia-Sumeria
  const backdropB = new THREE.Mesh(
    new THREE.SphereGeometry(18, 28, 20),
    new THREE.MeshBasicMaterial({
      map: makeRadialGradientTex('#4e2916', '#140a06'),
      side: THREE.BackSide,
    })
  );
  backdropB.position.set(0, 3.0, 0);
  gB.add(backdropB);

  const floorTexB = makeDirtFloorTex(209);
  const floorB = new THREE.Mesh(
    new THREE.CircleGeometry(13, 48),
    new THREE.MeshStandardMaterial({
      map: floorTexB,
      color: 0x9b6b43,
      roughness: 0.92,
      metalness: 0.04,
    })
  );
  floorB.rotation.x = -Math.PI / 2;
  gB.add(floorB);

  const wallTexB = makeMudbrickTex(202);
  const wallMatB = new THREE.MeshStandardMaterial({
    map: wallTexB,
    color: 0xc27d4a,
    roughness: 0.88,
    metalness: 0.05,
  });

  const backWallB = new THREE.Mesh(new THREE.BoxGeometry(10.5, 4.6, 0.45), wallMatB);
  backWallB.position.set(0.3, 2.3, -2.25);
  gB.add(backWallB);

  const leftWallB = new THREE.Mesh(new THREE.BoxGeometry(0.45, 4.4, 5.2), wallMatB);
  leftWallB.position.set(-4.35, 2.2, 0.15);
  gB.add(leftWallB);

  const shelfB = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.12, 0.48),
    new THREE.MeshStandardMaterial({ color: 0x6f4324, roughness: 0.85 })
  );
  shelfB.position.set(-1.35, 2.25, -1.85);
  gB.add(shelfB);

  // Pencahayaan hangat bengkel + bara api
  const keyLightB = new THREE.DirectionalLight(0xffcb8a, 2.1);
  keyLightB.position.set(-3.2, 5.8, 4.5);
  keyLightB.target.position.set(0.3, 1.1, 0);
  gB.add(keyLightB, keyLightB.target);

  const rimLightB = new THREE.DirectionalLight(0xd47c48, 1.35);
  rimLightB.position.set(4.5, 3.6, -2.5);
  rimLightB.target.position.set(0.4, 1.1, 0);
  gB.add(rimLightB, rimLightB.target);

  const emberLightB = new THREE.PointLight(0xff6b1a, 5.8, 7.5, 1.5);
  emberLightB.position.set(0, 0.48, 0.15);
  gB.add(emberLightB);

  // Tungku batu + bara arang menyala di bawah kuali
  const hearthRingB = new THREE.Mesh(
    new THREE.TorusGeometry(0.76, 0.11, 10, 24),
    new THREE.MeshStandardMaterial({ color: 0x3b332e, roughness: 0.92 })
  );
  hearthRingB.rotation.x = Math.PI / 2;
  hearthRingB.position.y = 0.09;
  gB.add(hearthRingB);

  const emberBedB = new THREE.Mesh(
    new THREE.CylinderGeometry(0.68, 0.72, 0.14, 24),
    new THREE.MeshStandardMaterial({
      color: 0x2a1a14,
      emissive: 0xff4d0a,
      emissiveIntensity: 1.55,
      roughness: 0.85,
    })
  );
  emberBedB.position.y = 0.07;
  gB.add(emberBedB);

  // Kerucut api emissive berdenyut (7 lidah api)
  const flameConesB = [];
  const randFlameB = makePrng(221);
  for (let i = 0; i < 7; i++) {
    const isCore = i === 0;
    const fAng = (i / 6) * Math.PI * 2;
    const fRad = isCore ? 0 : 0.24 + randFlameB() * 0.2;
    const fH = isCore ? 0.56 : 0.36 + randFlameB() * 0.2;
    const fW = isCore ? 0.22 : 0.12 + randFlameB() * 0.06;
    const fCol = isCore ? 0xffd15c : i % 2 === 0 ? 0xff7b1c : 0xff490f;
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(fW, fH, 10),
      new THREE.MeshBasicMaterial({
        color: fCol,
        transparent: true,
        opacity: isCore ? 0.92 : 0.82,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const fx = Math.cos(fAng) * fRad;
    const fz = Math.sin(fAng) * fRad;
    cone.position.set(fx, 0.12 + fH * 0.5, fz);
    gB.add(cone);
    flameConesB.push({
      mesh: cone,
      baseX: fx,
      baseZ: fz,
      baseH: fH,
      phase: randFlameB() * Math.PI * 2,
      speed: 7.5 + randFlameB() * 5.5,
    });
  }

  // Partikel bara api naik deterministik (InstancedMesh)
  const EMBER_COUNT_B = 72;
  const emberInstB = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.018, 6, 5),
    new THREE.MeshBasicMaterial({
      color: 0xffb338,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
    EMBER_COUNT_B
  );
  emberInstB.frustumCulled = false;
  gB.add(emberInstB);

  const randEmberB = makePrng(233);
  const embersDataB = [];
  for (let i = 0; i < EMBER_COUNT_B; i++) {
    embersDataB.push({
      ang0: randEmberB() * Math.PI * 2,
      r0: 0.25 + randEmberB() * 0.55,
      rDrift: 0.18 + randEmberB() * 0.35,
      speed: 0.26 + randEmberB() * 0.28,
      offset: randEmberB(),
      swirl: (randEmberB() - 0.5) * 2.2,
      maxH: 1.9 + randEmberB() * 1.4,
      size: 0.55 + randEmberB() * 0.95,
    });
  }

  // Kaki penyangga kuali (tripod besi arang)
  const legMatB = new THREE.MeshStandardMaterial({
    color: 0x2e2927,
    roughness: 0.62,
    metalness: 0.65,
  });
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.35;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.055, 0.82, 10), legMatB);
    leg.position.set(Math.cos(a) * 0.72, 0.38, Math.sin(a) * 0.72);
    leg.rotation.z = Math.cos(a) * 0.18;
    leg.rotation.x = -Math.sin(a) * 0.18;
    gB.add(leg);
  }

  // Kuali tembaga besar (LatheGeometry)
  const cauldronProfileB = [
    new THREE.Vector2(0.0, 0.42),
    new THREE.Vector2(0.42, 0.44),
    new THREE.Vector2(0.74, 0.64),
    new THREE.Vector2(0.86, 0.95),
    new THREE.Vector2(0.81, 1.24),
    new THREE.Vector2(0.87, 1.34),
    new THREE.Vector2(0.78, 1.36),
    new THREE.Vector2(0.73, 1.24),
    new THREE.Vector2(0.75, 0.92),
    new THREE.Vector2(0.55, 0.58),
    new THREE.Vector2(0.0, 0.52),
  ];
  const copperMatB = new THREE.MeshStandardMaterial({
    color: 0xb95c32,
    roughness: 0.34,
    metalness: 0.78,
  });
  const cauldronB = new THREE.Mesh(new THREE.LatheGeometry(cauldronProfileB, 48), copperMatB);
  gB.add(cauldronB);

  for (let side = -1; side <= 1; side += 2) {
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.028, 10, 24), legMatB);
    handle.position.set(side * 0.87, 1.16, 0);
    handle.rotation.y = Math.PI / 2;
    gB.add(handle);
  }

  // Permukaan rebusan lemak + abu yang bergelembung lambat
  const BREW_Y = 1.22;
  const brewGeoB = new THREE.CircleGeometry(0.74, 36);
  brewGeoB.rotateX(-Math.PI / 2);
  const brewBasePos = new Float32Array(brewGeoB.attributes.position.array);
  const brewMatB = new THREE.MeshStandardMaterial({
    color: 0xc9a36a,
    emissive: 0x3b220c,
    emissiveIntensity: 0.25,
    roughness: 0.22,
    metalness: 0.08,
  });
  const brewMeshB = new THREE.Mesh(brewGeoB, brewMatB);
  brewMeshB.position.y = BREW_Y;
  gB.add(brewMeshB);

  // Gelembung kental rebusan (InstancedMesh membesar lalu pecah deterministik)
  const BUBBLE_COUNT_B = 40;
  const bubbleInstB = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.065, 12, 10),
    new THREE.MeshPhysicalMaterial({
      color: 0xdcc08c,
      emissive: 0x4b2f14,
      emissiveIntensity: 0.2,
      roughness: 0.14,
      metalness: 0.05,
      clearcoat: 0.65,
    }),
    BUBBLE_COUNT_B
  );
  bubbleInstB.frustumCulled = false;
  gB.add(bubbleInstB);

  const randBubB = makePrng(247);
  const bubblesDataB = [];
  for (let i = 0; i < BUBBLE_COUNT_B; i++) {
    const rad = Math.sqrt(randBubB()) * 0.62;
    const ang = randBubB() * Math.PI * 2;
    bubblesDataB.push({
      x: Math.cos(ang) * rad,
      z: Math.sin(ang) * rad,
      maxS: 0.45 + randBubB() * 1.05,
      period: 1.9 + randBubB() * 2.1,
      offset: randBubB(),
    });
  }

  // Kepulan uap panas di atas kuali (menyambut transisi terbang A->B)
  const steamTexB = makeSoftPuffTex('rgba(246, 224, 195, 0.42)', 'rgba(210, 178, 140, 0.16)');
  const steamSpritesB = [];
  const randSteamB = makePrng(255);
  for (let i = 0; i < 12; i++) {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: steamTexB,
        transparent: true,
        opacity: 0.35,
        depthWrite: false,
      })
    );
    gB.add(sp);
    steamSpritesB.push({
      sprite: sp,
      ang: randSteamB() * Math.PI * 2,
      r0: randSteamB() * 0.36,
      speed: 0.18 + randSteamB() * 0.14,
      offset: randSteamB(),
      baseScale: 0.75 + randSteamB() * 0.65,
    });
  }

  // Silinder tanah liat Babilonia berukir aksara paku (depan kiri)
  const plinthB = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.72, 0.68),
    wallMatB
  );
  plinthB.position.set(-1.22, 0.36, 0.92);
  gB.add(plinthB);

  const cuneiformTexB = makeCuneiformTex(215);
  const clayCylMatB = new THREE.MeshStandardMaterial({
    map: cuneiformTexB,
    roughness: 0.76,
    metalness: 0.04,
  });
  const clayCapMatB = new THREE.MeshStandardMaterial({
    color: 0xb6713b,
    roughness: 0.82,
  });
  const cylinderB = new THREE.Mesh(
    new THREE.CylinderGeometry(0.21, 0.23, 0.58, 36),
    [clayCylMatB, clayCapMatB, clayCapMatB]
  );
  cylinderB.position.set(-1.22, 1.01, 0.92);
  gB.add(cylinderB);

  // Mangkuk abu kayu kecil di samping silinder
  const ashBowlB = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.11, 0.11, 20),
    new THREE.MeshStandardMaterial({ color: 0x8d4c2c, roughness: 0.78 })
  );
  ashBowlB.position.set(-0.92, 0.775, 1.14);
  gB.add(ashBowlB);

  const ashMoundB = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
    new THREE.MeshStandardMaterial({ color: 0x5d5752, roughness: 0.96 })
  );
  ashMoundB.position.set(-0.92, 0.80, 1.14);
  ashMoundB.scale.set(1, 0.55, 1);
  gB.add(ashMoundB);

  // Bak bilas Sumeria + air abu kayu + gulungan wol yang dicelup berulang
  const TUB_X = 1.62;
  const TUB_Z = 0.20;
  const TUB_WATER_Y = 0.76;

  const tubProfileB = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.58, 0.0),
    new THREE.Vector2(0.72, 0.88),
    new THREE.Vector2(0.64, 0.88),
    new THREE.Vector2(0.54, 0.14),
    new THREE.Vector2(0.0, 0.14),
  ];
  const tubMeshB = new THREE.Mesh(
    new THREE.LatheGeometry(tubProfileB, 32),
    new THREE.MeshStandardMaterial({ color: 0x7a4b2a, roughness: 0.78, metalness: 0.06 })
  );
  tubMeshB.position.set(TUB_X, 0, TUB_Z);
  gB.add(tubMeshB);

  for (let h = 0; h < 2; h++) {
    const hoop = new THREE.Mesh(
      new THREE.TorusGeometry(0.62 + h * 0.06, 0.02, 8, 32),
      legMatB
    );
    hoop.rotation.x = Math.PI / 2;
    hoop.position.set(TUB_X, 0.28 + h * 0.36, TUB_Z);
    gB.add(hoop);
  }

  // Permukaan air abu kayu bergolak halus
  const tubWaterGeoB = new THREE.RingGeometry(0.001, 0.63, 36, 10);
  tubWaterGeoB.rotateX(-Math.PI / 2);
  const tubWaterBase = new Float32Array(tubWaterGeoB.attributes.position.array);
  const tubWaterB = new THREE.Mesh(
    tubWaterGeoB,
    new THREE.MeshPhysicalMaterial({
      color: 0x898477,
      emissive: 0x262118,
      emissiveIntensity: 0.15,
      roughness: 0.12,
      metalness: 0.08,
      transparent: true,
      opacity: 0.90,
      clearcoat: 0.7,
    })
  );
  tubWaterB.position.set(TUB_X, TUB_WATER_Y, TUB_Z);
  gB.add(tubWaterB);

  // Tiang kayu penyangga celupan wol + gulungan wol Sumeria
  const rackPostL = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.038, 1.72, 10),
    new THREE.MeshStandardMaterial({ color: 0x5c371f, roughness: 0.86 })
  );
  rackPostL.position.set(TUB_X - 0.78, 0.86, TUB_Z);
  const rackPostR = rackPostL.clone();
  rackPostR.position.set(TUB_X + 0.78, 0.86, TUB_Z);
  const rackBarB = new THREE.Mesh(
    new THREE.CylinderGeometry(0.028, 0.028, 1.72, 10),
    new THREE.MeshStandardMaterial({ color: 0x6b4125, roughness: 0.84 })
  );
  rackBarB.rotation.z = Math.PI / 2;
  rackBarB.position.set(TUB_X, 1.66, TUB_Z);
  gB.add(rackPostL, rackPostR, rackBarB);

  const woolDipGroupB = new THREE.Group();
  woolDipGroupB.position.set(TUB_X, 1.05, TUB_Z);
  const woolMatB = new THREE.MeshStandardMaterial({
    color: 0xe6d7bc,
    roughness: 0.94,
    metalness: 0.02,
  });
  for (let w = 0; w < 5; w++) {
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.055, 10, 22), woolMatB);
    loop.position.set((w - 2) * 0.055, (w % 2) * 0.025, ((w % 3) - 1) * 0.035);
    loop.rotation.set(0.25 * (w - 2), 0.4 * w, 0.18 * w);
    loop.scale.set(1.0, 1.35, 0.88);
    woolDipGroupB.add(loop);
  }
  const woolCordB = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.012, 0.95, 8),
    new THREE.MeshStandardMaterial({ color: 0x8f6b43, roughness: 0.9 })
  );
  woolCordB.position.y = 0.48;
  woolDipGroupB.add(woolCordB);
  gB.add(woolDipGroupB);

  // Gumpalan minyak terlepas dari serat wol di air abu kayu
  const OIL_GLOB_B = 22;
  const oilGlobInstB = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.028, 8, 6),
    new THREE.MeshPhysicalMaterial({
      color: 0xd6a844,
      roughness: 0.1,
      clearcoat: 0.9,
      transparent: true,
      opacity: 0.86,
    }),
    OIL_GLOB_B
  );
  oilGlobInstB.frustumCulled = false;
  gB.add(oilGlobInstB);

  const randGlobB = makePrng(269);
  const oilGlobsDataB = [];
  for (let i = 0; i < OIL_GLOB_B; i++) {
    oilGlobsDataB.push({
      ang: randGlobB() * Math.PI * 2,
      speed: 0.14 + randGlobB() * 0.16,
      offset: randGlobB(),
      size: 0.5 + randGlobB() * 0.9,
    });
  }

  // Kartu infografis Adegan B
  const cardB = createInfoCard({
    badge: 'JEJAK PEMBERSIH PERTAMA',
    lines: [
      'Babilonia ±2800 SM: lemak direbus bersama abu',
      'Sumeria ±2500 SM: minyak dan abu kayu untuk mencuci wol',
    ],
    accent: '#f59e0b',
    bgTop: 'rgba(38, 20, 10, 0.91)',
    bgBottom: 'rgba(58, 29, 14, 0.85)',
  });
  gB.add(cardB);

  const _dummyB = new THREE.Object3D();

  function applySetB(t, camState) {
    const cam = camState || sampleCam(t);
    const inRange = t >= WINDOWS.B[0] - 0.95 && t <= WINDOWS.B[1] + 0.5;
    gB.visible = inRange;
    if (!inRange) return;

    // Denyut cahaya bara api & kerucut api deterministik
    const flicker =
      Math.sin(t * 11.3) * 0.45 +
      Math.sin(t * 19.7 + 1.1) * 0.25 +
      Math.cos(t * 7.1) * 0.2;
    emberLightB.intensity = 5.6 + flicker * 1.15;
    emberBedB.material.emissiveIntensity = 1.45 + flicker * 0.28;

    for (let i = 0; i < flameConesB.length; i++) {
      const f = flameConesB[i];
      const pulse = Math.sin(t * f.speed + f.phase);
      const sy = 0.82 + 0.34 * pulse;
      const sxz = 1.0 - 0.12 * pulse;
      f.mesh.scale.set(sxz, sy, sxz);
      f.mesh.position.set(
        f.baseX + Math.sin(t * (f.speed * 0.6) + f.phase) * 0.03,
        0.12 + f.baseH * sy * 0.5,
        f.baseZ + Math.cos(t * (f.speed * 0.5) + f.phase) * 0.03
      );
      f.mesh.rotation.z = Math.sin(t * f.speed * 0.7 + f.phase) * 0.14;
    }

    // Partikel bara api naik melingkar deterministik
    for (let i = 0; i < EMBER_COUNT_B; i++) {
      const e = embersDataB[i];
      const u = ((t * e.speed + e.offset) % 1 + 1) % 1;
      const ang = e.ang0 + u * e.swirl * Math.PI + Math.sin(t * 2.2 + i) * 0.2;
      const rad = e.r0 + u * e.rDrift;
      const py = 0.18 + u * e.maxH;
      const fade = Math.sin(u * Math.PI);
      const sc = e.size * fade;
      _dummyB.position.set(Math.cos(ang) * rad, py, Math.sin(ang) * rad);
      _dummyB.scale.setScalar(Math.max(0.001, sc));
      _dummyB.rotation.set(0, 0, 0);
      _dummyB.updateMatrix();
      emberInstB.setMatrixAt(i, _dummyB.matrix);
    }
    emberInstB.instanceMatrix.needsUpdate = true;

    // Riak kental permukaan rebusan lemak + abu
    const bPos = brewGeoB.attributes.position;
    const bArr = bPos.array;
    for (let i = 0; i < bArr.length; i += 3) {
      const bx = brewBasePos[i];
      const bz = brewBasePos[i + 2];
      const r = Math.hypot(bx, bz);
      bArr[i + 1] =
        Math.sin(r * 9.5 - t * 2.4) * 0.014 +
        Math.cos(bx * 6.0 + bz * 5.0 + t * 1.9) * 0.009;
    }
    bPos.needsUpdate = true;
    brewGeoB.computeVertexNormals();

    // Gelembung rebusan membesar perlahan lalu pecah
    for (let i = 0; i < BUBBLE_COUNT_B; i++) {
      const b = bubblesDataB[i];
      const u = (((t / b.period) + b.offset) % 1 + 1) % 1;
      let sx = 0.001;
      let sy = 0.001;
      let py = BREW_Y - 0.03;
      if (u < 0.80) {
        const g = smooth(u / 0.80);
        const s = b.maxS * g;
        const wob = 1 + Math.sin(u * Math.PI * 6) * 0.06;
        sx = s * wob;
        sy = s * (0.72 + 0.25 * g) / wob;
        py = BREW_Y - 0.01 + s * 0.025;
      } else if (u < 0.89) {
        // Pecah pipih cepat
        const p = (u - 0.80) / 0.09;
        sx = b.maxS * (1 + p * 0.55);
        sy = b.maxS * Math.max(0.05, 0.9 * (1 - p));
        py = BREW_Y + 0.005;
      }
      _dummyB.position.set(b.x, py, b.z);
      _dummyB.scale.set(sx, sy, sx);
      _dummyB.rotation.set(0, 0, 0);
      _dummyB.updateMatrix();
      bubbleInstB.setMatrixAt(i, _dummyB.matrix);
    }
    bubbleInstB.instanceMatrix.needsUpdate = true;

    // Kepulan uap panas naik di atas kuali
    for (let i = 0; i < steamSpritesB.length; i++) {
      const s = steamSpritesB[i];
      const u = ((t * s.speed + s.offset) % 1 + 1) % 1;
      const rad = s.r0 + u * 0.28;
      s.sprite.position.set(
        Math.cos(s.ang + u * 1.2) * rad,
        1.32 + u * 1.65,
        Math.sin(s.ang + u * 1.2) * rad
      );
      const sc = s.baseScale * (0.55 + u * 1.1);
      s.sprite.scale.set(sc, sc, 1);
      s.sprite.material.opacity = 0.36 * Math.sin(u * Math.PI);
    }

    // Rotasi halus silinder tanah liat agar ukiran aksara paku terbaca cahaya
    cylinderB.rotation.y = 0.35 + Math.sin(t * 0.35) * 0.28;

    // Celupan wol Sumeria naik-turun halus + golakan air abu kayu
    const dipWave = Math.sin(t * 1.25);
    const dipY = 0.94 + dipWave * 0.24;
    woolDipGroupB.position.y = dipY;
    woolDipGroupB.rotation.y = Math.sin(t * 0.62) * 0.25;
    woolDipGroupB.rotation.z = Math.cos(t * 1.25) * 0.06;

    const subFactor = clamp01((0.96 - dipY) / 0.28);
    const twPos = tubWaterGeoB.attributes.position;
    const twArr = twPos.array;
    for (let i = 0; i < twArr.length; i += 3) {
      const wx = tubWaterBase[i];
      const wz = tubWaterBase[i + 2];
      const r = Math.hypot(wx, wz);
      const amp = 0.012 + subFactor * 0.024;
      twArr[i + 1] =
        Math.sin(r * 18.0 - t * 4.2) * amp * Math.exp(-r * 1.1) +
        Math.cos(wx * 8.0 + t * 2.1) * 0.004;
    }
    twPos.needsUpdate = true;
    tubWaterGeoB.computeVertexNormals();

    // Gumpalan minyak terlepas dari serat wol menyebar di permukaan air abu kayu
    for (let i = 0; i < OIL_GLOB_B; i++) {
      const og = oilGlobsDataB[i];
      const u = ((t * og.speed + og.offset) % 1 + 1) % 1;
      const rad = 0.14 + u * 0.44;
      const ang = og.ang + Math.sin(t * 0.8 + i) * 0.22;
      const sc = og.size * Math.sin(u * Math.PI);
      _dummyB.position.set(
        TUB_X + Math.cos(ang) * rad,
        TUB_WATER_Y + 0.012,
        TUB_Z + Math.sin(ang) * rad
      );
      _dummyB.scale.set(sc, sc * 0.42, sc);
      _dummyB.rotation.set(0, 0, 0);
      _dummyB.updateMatrix();
      oilGlobInstB.setMatrixAt(i, _dummyB.matrix);
    }
    oilGlobInstB.instanceMatrix.needsUpdate = true;

    // Kartu B: tampil penuh 9.2–22.6, fade in/out 0.6 detik
    const alphaB = smooth((t - 8.6) / 0.6) * (1 - smooth((t - 22.6) / 0.6));
    updateCardBillboard(cardB, cam, SET_X.B, alphaB);
  }

  // =========================================================================
  // SET C — Mesir (Papirus Ebers + Trona) & Romawi (Thermae + Minyak & Strigil)
  //         Jendela 23.93–37.90 dtk
  // =========================================================================
  function makePapyrusTex(seed = 301) {
    const rand = makePrng(seed);
    const c = document.createElement('canvas');
    c.width = 768;
    c.height = 512;
    const ctx = c.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 768, 512);
    grad.addColorStop(0, '#ecd08b');
    grad.addColorStop(0.5, '#dfb661');
    grad.addColorStop(1, '#cfa14b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 768, 512);

    // Serat horizontal & vertikal khas papirus Mesir
    for (let i = 0; i < 600; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(130, 86, 28, 0.12)' : 'rgba(255, 240, 195, 0.14)';
      if (i % 2 === 0) {
        ctx.fillRect(0, rand() * 512, 768, 1 + rand() * 2);
      } else {
        ctx.fillRect(rand() * 768, 0, 1 + rand() * 2, 512);
      }
    }

    // Bingkai garis ganda merah-lapis khas naskah medis
    ctx.strokeStyle = '#992c1f';
    ctx.lineWidth = 4;
    ctx.strokeRect(24, 24, 720, 464);
    ctx.strokeStyle = '#1e4b8f';
    ctx.lineWidth = 2;
    ctx.strokeRect(34, 34, 700, 444);

    // Kolom teks hieratik / hieroglif bergaya
    const cols = 3;
    const colW = 210;
    for (let col = 0; col < cols; col++) {
      const startX = 56 + col * (colW + 20);
      // Tajuk rubrik merah (ciri Papirus Ebers)
      ctx.fillStyle = '#9e281b';
      ctx.fillRect(startX, 58, 120, 14);
      for (let row = 0; row < 11; row++) {
        const y = 94 + row * 33;
        let x = startX;
        while (x < startX + colW - 14) {
          ctx.strokeStyle = row === 0 ? '#9e281b' : '#2a1d11';
          ctx.lineWidth = 2.6;
          const gType = Math.floor(rand() * 4);
          ctx.beginPath();
          if (gType === 0) {
            ctx.moveTo(x, y);
            ctx.quadraticCurveTo(x + 8, y - 8, x + 16, y + 2);
          } else if (gType === 1) {
            ctx.arc(x + 6, y - 3, 5, 0, Math.PI * 2);
            ctx.moveTo(x + 6, y + 2);
            ctx.lineTo(x + 6, y + 11);
          } else if (gType === 2) {
            ctx.moveTo(x, y + 4);
            ctx.lineTo(x + 6, y - 6);
            ctx.lineTo(x + 12, y + 4);
            ctx.lineTo(x + 18, y - 5);
          } else {
            ctx.moveTo(x, y - 5);
            ctx.lineTo(x + 14, y - 5);
            ctx.moveTo(x + 2, y + 3);
            ctx.lineTo(x + 12, y + 3);
          }
          ctx.stroke();
          x += 18 + rand() * 10;
        }
      }
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeMarbleTex(seed = 311) {
    const rand = makePrng(seed);
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#efe7d6';
    ctx.fillRect(0, 0, 512, 512);

    for (let v = 0; v < 26; v++) {
      ctx.beginPath();
      let x = rand() * 512;
      let y = rand() * 512;
      ctx.moveTo(x, y);
      for (let s = 0; s < 14; s++) {
        x += (rand() - 0.35) * 58;
        y += (rand() - 0.5) * 44;
        ctx.lineTo(x, y);
      }
      ctx.strokeStyle =
        v % 4 === 0 ? 'rgba(130, 118, 98, 0.24)' : 'rgba(182, 166, 138, 0.22)';
      ctx.lineWidth = 1 + rand() * 2.8;
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    return tex;
  }

  // Latar & lantai dua zona
  const backdropC = new THREE.Mesh(
    new THREE.SphereGeometry(20, 28, 20),
    new THREE.MeshBasicMaterial({
      map: makeRadialGradientTex('#443928', '#0f1c33'),
      side: THREE.BackSide,
    })
  );
  backdropC.position.set(0, 3.2, 0);
  gC.add(backdropC);

  const marbleTexC = makeMarbleTex(311);
  const marbleMatC = new THREE.MeshStandardMaterial({
    map: marbleTexC,
    color: 0xf2ead9,
    roughness: 0.26,
    metalness: 0.06,
  });
  const lapisMatC = new THREE.MeshStandardMaterial({
    color: 0x1e4b8f,
    roughness: 0.34,
    metalness: 0.16,
  });
  const goldMatC = new THREE.MeshStandardMaterial({
    color: 0xd9a845,
    roughness: 0.28,
    metalness: 0.82,
  });

  const floorLeftC = new THREE.Mesh(
    new THREE.PlaneGeometry(7.5, 11),
    new THREE.MeshStandardMaterial({ color: 0xc2a26f, roughness: 0.82 })
  );
  floorLeftC.rotation.x = -Math.PI / 2;
  floorLeftC.position.set(-3.75, 0, 0);
  gC.add(floorLeftC);

  const floorRightC = new THREE.Mesh(new THREE.PlaneGeometry(8.5, 11), marbleMatC);
  floorRightC.rotation.x = -Math.PI / 2;
  floorRightC.position.set(4.25, 0, 0);
  gC.add(floorRightC);

  // Pencahayaan dua zona (emas hangat Mesir + cahaya kubah uap Romawi)
  const egyptKeyC = new THREE.DirectionalLight(0xffe1a6, 2.3);
  egyptKeyC.position.set(-4.5, 5.2, 3.8);
  egyptKeyC.target.position.set(-2.0, 1.2, 0);
  gC.add(egyptKeyC, egyptKeyC.target);

  const romeKeyC = new THREE.DirectionalLight(0xf7f2e4, 2.2);
  romeKeyC.position.set(3.2, 5.6, 3.6);
  romeKeyC.target.position.set(1.75, 1.5, 0);
  gC.add(romeKeyC, romeKeyC.target);

  const lapisFillC = new THREE.PointLight(0x3b82f6, 1.8, 12, 1.4);
  lapisFillC.position.set(-0.2, 2.8, -1.5);
  gC.add(lapisFillC);

  // --- ZONA KIRI: MEJA TABIB MESIR (x ~ -1.9) ---
  const egyptBackPanelC = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 3.8, 0.28),
    new THREE.MeshStandardMaterial({ color: 0xc9a56b, roughness: 0.8 })
  );
  egyptBackPanelC.position.set(-2.1, 1.9, -1.65);
  gC.add(egyptBackPanelC);

  const lapisFriezeC = new THREE.Mesh(new THREE.BoxGeometry(4.42, 0.24, 0.32), lapisMatC);
  lapisFriezeC.position.set(-2.1, 3.15, -1.65);
  gC.add(lapisFriezeC);

  const goldFriezeC = new THREE.Mesh(new THREE.BoxGeometry(4.44, 0.08, 0.34), goldMatC);
  goldFriezeC.position.set(-2.1, 2.98, -1.65);
  gC.add(goldFriezeC);

  // Meja tabib kayu cedar & aksen lapis-emas
  const TABLE_Y_C = 1.12;
  const tableTopC = new THREE.Mesh(
    new RoundedBoxGeometry(2.55, 0.12, 1.28, 4, 0.02),
    new THREE.MeshStandardMaterial({ color: 0x6b4226, roughness: 0.52, metalness: 0.08 })
  );
  tableTopC.position.set(-1.92, TABLE_Y_C - 0.06, 0.05);
  gC.add(tableTopC);

  const tableTrimC = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.04, 1.30), goldMatC);
  tableTrimC.position.set(-1.92, TABLE_Y_C - 0.11, 0.05);
  gC.add(tableTrimC);

  for (let lx = -1; lx <= 1; lx += 2) {
    for (let lz = -1; lz <= 1; lz += 2) {
      const tLeg = new THREE.Mesh(
        new THREE.BoxGeometry(0.11, TABLE_Y_C - 0.12, 0.11),
        new THREE.MeshStandardMaterial({ color: 0x56341d, roughness: 0.65 })
      );
      tLeg.position.set(-1.92 + lx * 1.12, (TABLE_Y_C - 0.12) * 0.5, 0.05 + lz * 0.5);
      gC.add(tLeg);
    }
  }

  // Gulungan Papirus Ebers terbuka bercahaya keemasan
  const papyrusGroupC = new THREE.Group();
  papyrusGroupC.position.set(-2.36, TABLE_Y_C + 0.035, 0.12);
  papyrusGroupC.rotation.y = 0.14;

  const papSheetGeo = new THREE.PlaneGeometry(1.02, 0.66, 20, 4);
  papSheetGeo.rotateX(-Math.PI / 2);
  const pArr = papSheetGeo.attributes.position.array;
  for (let i = 0; i < pArr.length; i += 3) {
    const px = pArr[i];
    pArr[i + 1] = Math.cos((px / 0.51) * Math.PI * 0.5) * 0.018;
  }
  papSheetGeo.computeVertexNormals();

  const papSheetC = new THREE.Mesh(
    papSheetGeo,
    new THREE.MeshStandardMaterial({
      map: makePapyrusTex(301),
      emissive: 0x3b2809,
      emissiveIntensity: 0.18,
      roughness: 0.68,
      side: THREE.DoubleSide,
    })
  );
  papyrusGroupC.add(papSheetC);

  for (let s = -1; s <= 1; s += 2) {
    const roll = new THREE.Mesh(
      new THREE.CylinderGeometry(0.042, 0.042, 0.72, 18),
      new THREE.MeshStandardMaterial({ color: 0xdcb463, roughness: 0.65 })
    );
    roll.rotation.x = Math.PI / 2;
    roll.position.set(s * 0.52, 0.032, 0);
    papyrusGroupC.add(roll);

    for (let e = -1; e <= 1; e += 2) {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 10), goldMatC);
      cap.position.set(s * 0.52, 0.032, e * 0.37);
      papyrusGroupC.add(cap);
    }
  }
  gC.add(papyrusGroupC);

  // Mangkuk salep lemak + kristal trona yang larut perlahan
  const BOWL_X_C = -1.24;
  const BOWL_Z_C = 0.16;
  const bowlProfileC = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.18, 0.0),
    new THREE.Vector2(0.32, 0.14),
    new THREE.Vector2(0.34, 0.26),
    new THREE.Vector2(0.30, 0.27),
    new THREE.Vector2(0.27, 0.14),
    new THREE.Vector2(0.15, 0.05),
    new THREE.Vector2(0.0, 0.05),
  ];
  const salveBowlC = new THREE.Mesh(
    new THREE.LatheGeometry(bowlProfileC, 32),
    marbleMatC
  );
  salveBowlC.position.set(BOWL_X_C, TABLE_Y_C, BOWL_Z_C);
  gC.add(salveBowlC);

  const bowlRimLapisC = new THREE.Mesh(
    new THREE.TorusGeometry(0.32, 0.015, 10, 32),
    lapisMatC
  );
  bowlRimLapisC.rotation.x = Math.PI / 2;
  bowlRimLapisC.position.set(BOWL_X_C, TABLE_Y_C + 0.255, BOWL_Z_C);
  gC.add(bowlRimLapisC);

  const salveSurfaceC = new THREE.Mesh(
    new THREE.CircleGeometry(0.295, 28),
    new THREE.MeshPhysicalMaterial({
      color: 0xe3c072,
      roughness: 0.16,
      metalness: 0.04,
      clearcoat: 0.85,
    })
  );
  salveSurfaceC.rotation.x = -Math.PI / 2;
  salveSurfaceC.position.set(BOWL_X_C, TABLE_Y_C + 0.20, BOWL_Z_C);
  gC.add(salveSurfaceC);

  // Kristal trona putih-garam menyusut perlahan saat larut (InstancedMesh)
  const TRONA_COUNT_C = 36;
  const tronaInstC = new THREE.InstancedMesh(
    new THREE.OctahedronGeometry(0.026, 0),
    new THREE.MeshPhysicalMaterial({
      color: 0xf7f5ee,
      emissive: 0x3b4859,
      emissiveIntensity: 0.18,
      roughness: 0.18,
      metalness: 0.08,
      transparent: true,
      opacity: 0.92,
    }),
    TRONA_COUNT_C
  );
  tronaInstC.frustumCulled = false;
  gC.add(tronaInstC);

  const randTronaC = makePrng(329);
  const tronaDataC = [];
  for (let i = 0; i < TRONA_COUNT_C; i++) {
    const rad = Math.sqrt(randTronaC()) * 0.23;
    const ang = randTronaC() * Math.PI * 2;
    tronaDataC.push({
      x: Math.cos(ang) * rad,
      z: Math.sin(ang) * rad,
      rotX: randTronaC() * Math.PI,
      rotY: randTronaC() * Math.PI,
      speed: 0.16 + randTronaC() * 0.12,
      offset: randTronaC(),
      size: 0.55 + randTronaC() * 0.85,
    });
  }

  // --- ZONA KANAN: THERMAE ROMAWI (x ~ +1.75) ---
  const ROME_CX = 1.85;
  const ROME_CZ = -0.85;

  // Kubah marmer setengah + band lapis lazuli
  const domeC = new THREE.Mesh(
    new THREE.SphereGeometry(3.25, 36, 20, Math.PI, Math.PI, 0, Math.PI * 0.52),
    new THREE.MeshStandardMaterial({
      map: marbleTexC,
      color: 0xf1e8d6,
      roughness: 0.34,
      side: THREE.DoubleSide,
    })
  );
  domeC.position.set(ROME_CX, 2.35, ROME_CZ);
  gC.add(domeC);

  const domeTrimC = new THREE.Mesh(
    new THREE.TorusGeometry(3.22, 0.09, 12, 48, Math.PI),
    lapisMatC
  );
  domeTrimC.rotation.x = Math.PI / 2;
  domeTrimC.rotation.z = Math.PI;
  domeTrimC.position.set(ROME_CX, 2.35, ROME_CZ);
  gC.add(domeTrimC);

  // Dinding apse lengkung + air kolam pemandian di latar
  const apseWallC = new THREE.Mesh(
    new THREE.CylinderGeometry(3.25, 3.25, 2.38, 36, 1, true, Math.PI * 0.5, Math.PI),
    new THREE.MeshStandardMaterial({
      map: marbleTexC,
      color: 0xe6dbc6,
      roughness: 0.42,
      side: THREE.DoubleSide,
    })
  );
  apseWallC.position.set(ROME_CX, 1.19, ROME_CZ);
  gC.add(apseWallC);

  const bathPoolC = new THREE.Mesh(
    new THREE.CircleGeometry(2.8, 36),
    new THREE.MeshPhysicalMaterial({
      color: 0x3b7699,
      roughness: 0.08,
      metalness: 0.1,
      transparent: true,
      opacity: 0.84,
    })
  );
  bathPoolC.rotation.x = -Math.PI / 2;
  bathPoolC.position.set(ROME_CX, 0.06, ROME_CZ - 0.1);
  gC.add(bathPoolC);

  // 4 Kolom marmer klasik Romawi
  const colPositionsC = [
    [0.25, -0.85],
    [0.82, -1.95],
    [2.88, -1.95],
    [3.45, -0.85],
  ];
  for (let i = 0; i < colPositionsC.length; i++) {
    const [cx, cz] = colPositionsC[i];
    const colGrp = new THREE.Group();
    colGrp.position.set(cx, 0, cz);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 2.35, 16), marbleMatC);
    shaft.position.y = 1.28;
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.16, 0.48), marbleMatC);
    base.position.y = 0.08;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.46), marbleMatC);
    cap.position.y = 2.48;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.032, 8, 20), goldMatC);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 2.36;
    colGrp.add(shaft, base, cap, ring);
    gC.add(colGrp);
  }

  // Bangku marmer pemandian + botol kecil minyak zaitun (aryballos)
  const benchC = new THREE.Mesh(
    new RoundedBoxGeometry(2.15, 0.82, 0.86, 4, 0.03),
    marbleMatC
  );
  benchC.position.set(1.78, 0.41, 0.36);
  gC.add(benchC);

  const flaskBodyC = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 18, 14),
    new THREE.MeshPhysicalMaterial({
      color: 0x8f9f3b,
      roughness: 0.12,
      transmission: 0.45,
      transparent: true,
      opacity: 0.88,
    })
  );
  flaskBodyC.position.set(2.58, 0.92, 0.44);
  const flaskNeckC = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.04, 0.11, 14),
    new THREE.MeshStandardMaterial({ color: 0xb67b48, roughness: 0.5 })
  );
  flaskNeckC.position.set(2.58, 1.05, 0.44);
  gC.add(flaskBodyC, flaskNeckC);

  // Lengan manusia sederhana (tabung + sendi halus) untuk demo strigil
  const ARM_Y_C = 1.48;
  const ARM_Z_C = 0.22;
  const armGroupC = new THREE.Group();
  armGroupC.position.set(1.72, ARM_Y_C, ARM_Z_C);

  const skinMatC = new THREE.MeshStandardMaterial({
    color: 0xcf9b78,
    roughness: 0.42,
    metalness: 0.04,
  });

  // Lengan atas (kiri, sedikit miring)
  const upperArmC = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.095, 0.56, 18), skinMatC);
  upperArmC.rotation.z = Math.PI * 0.44;
  upperArmC.position.set(-0.62, 0.05, -0.02);
  armGroupC.add(upperArmC);

  // Siku
  const elbowC = new THREE.Mesh(new THREE.SphereGeometry(0.096, 16, 14), skinMatC);
  elbowC.position.set(-0.36, 0.0, 0);
  armGroupC.add(elbowC);

  // Lengan bawah utama (horizontal di sumbu X lokal, panjang 0.86)
  const FOREARM_LEN = 0.86;
  const forearmC = new THREE.Mesh(
    new THREE.CylinderGeometry(0.072, 0.094, FOREARM_LEN, 22, 1),
    skinMatC
  );
  forearmC.rotation.z = -Math.PI / 2;
  forearmC.position.set(0.07, 0, 0);
  armGroupC.add(forearmC);

  // Pergelangan & telapak tangan sederhana
  const handC = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.075, 0.13, 3, 0.028), skinMatC);
  handC.position.set(0.60, -0.01, 0);
  armGroupC.add(handC);

  // Lapisan tipis film minyak zaitun menyelubungi lengan bawah (tanpa busa)
  const oilFilmGeoC = new THREE.CylinderGeometry(0.080, 0.102, FOREARM_LEN * 0.94, 24, 18, true);
  oilFilmGeoC.rotateZ(-Math.PI / 2);
  const oilFilmBase = new Float32Array(oilFilmGeoC.attributes.position.array);
  const oilFilmMatC = new THREE.MeshPhysicalMaterial({
    color: 0x9ab03c,
    emissive: 0x262e0b,
    emissiveIntensity: 0.18,
    roughness: 0.06,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
  });
  const oilFilmMeshC = new THREE.Mesh(oilFilmGeoC, oilFilmMatC);
  oilFilmMeshC.position.set(0.07, 0, 0);
  armGroupC.add(oilFilmMeshC);

  gC.add(armGroupC);

  // Bilah strigil perunggu melengkung + gulungan tipis minyak zaitun di tepi bilah
  const strigilGroupC = new THREE.Group();
  const bronzeMatC = new THREE.MeshStandardMaterial({
    color: 0xc28a3d,
    roughness: 0.22,
    metalness: 0.88,
  });

  const strigilCurveC = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 0.36, 0.16),
    new THREE.Vector3(0.0, 0.24, 0.14),
    new THREE.Vector3(0.0, 0.11, 0.07),
    new THREE.Vector3(0.0, 0.02, -0.03),
    new THREE.Vector3(0.0, 0.01, -0.14),
  ]);
  const strigilBladeC = new THREE.Mesh(
    new THREE.TubeGeometry(strigilCurveC, 24, 0.019, 10, false),
    bronzeMatC
  );
  strigilBladeC.scale.set(1.65, 1.0, 0.72);
  strigilGroupC.add(strigilBladeC);

  const strigilHandleC = new THREE.Mesh(
    new THREE.CylinderGeometry(0.024, 0.028, 0.24, 14),
    new THREE.MeshStandardMaterial({ color: 0x7c5324, roughness: 0.42, metalness: 0.55 })
  );
  strigilHandleC.position.set(0, 0.45, 0.18);
  strigilHandleC.rotation.x = 0.22;
  strigilGroupC.add(strigilHandleC);

  // Butiran minyak zaitun tergulung naik sepanjang tepi strigil (tanpa gelembung busa)
  const oilRollBeadC = new THREE.Mesh(
    new THREE.SphereGeometry(0.032, 14, 10),
    new THREE.MeshPhysicalMaterial({
      color: 0xaab943,
      roughness: 0.04,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.88,
    })
  );
  oilRollBeadC.position.set(0.026, 0.045, -0.02);
  strigilGroupC.add(oilRollBeadC);

  gC.add(strigilGroupC);

  // Uap tipis pemandian Romawi (sprite transparan bergerak lambat)
  const steamTexC = makeSoftPuffTex('rgba(245, 242, 232, 0.32)', 'rgba(225, 230, 238, 0.10)');
  const steamSpritesC = [];
  const randSteamC = makePrng(341);
  for (let i = 0; i < 18; i++) {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: steamTexC,
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
      })
    );
    gC.add(sp);
    steamSpritesC.push({
      sprite: sp,
      x0: 0.45 + randSteamC() * 2.85,
      z0: -1.75 + randSteamC() * 2.25,
      speed: 0.09 + randSteamC() * 0.08,
      offset: randSteamC(),
      swayAmp: 0.14 + randSteamC() * 0.18,
      baseScale: 1.15 + randSteamC() * 1.1,
    });
  }

  // Kartu infografis Adegan C
  const cardC = createInfoCard({
    badge: 'BERSIH TANPA BUSA',
    lines: [
      'Mesir ±1550 SM: Papirus Ebers, lemak dan trona sebagai obat',
      'Romawi: minyak zaitun dan strigil, bersih tanpa busa',
    ],
    accent: '#e4c06e',
    bgTop: 'rgba(16, 28, 52, 0.91)',
    bgBottom: 'rgba(26, 40, 66, 0.85)',
  });
  gC.add(cardC);

  const _dummyC = new THREE.Object3D();

  function applySetC(t, camState) {
    const cam = camState || sampleCam(t);
    const inRange = t >= WINDOWS.C[0] - 0.45 && t <= WINDOWS.C[1] + 0.45;
    gC.visible = inRange;
    if (!inRange) return;

    // Kilau halus cahaya keemasan pada Papirus Ebers
    papSheetC.material.emissiveIntensity = 0.16 + Math.sin(t * 1.4) * 0.05;

    // Kristal trona larut perlahan ke dalam salep lemak Mesir (menyusut deterministik)
    for (let i = 0; i < TRONA_COUNT_C; i++) {
      const tr = tronaDataC[i];
      const u = ((t * tr.speed + tr.offset) % 1 + 1) % 1;
      // Muncul sebentar di permukaan salep lalu perlahan tenggelam dan menyusut
      const appear = smooth(u / 0.12);
      const shrink = 1 - smooth((u - 0.15) / 0.82);
      const sc = tr.size * appear * shrink;
      const sinkY = TABLE_Y_C + 0.215 - u * 0.032;
      const driftX = tr.x + Math.sin(t * 0.6 + i) * 0.008;
      const driftZ = tr.z + Math.cos(t * 0.55 + i) * 0.008;

      _dummyC.position.set(BOWL_X_C + driftX, sinkY, BOWL_Z_C + driftZ);
      _dummyC.rotation.set(tr.rotX + u * 1.1, tr.rotY + u * 1.6, 0);
      _dummyC.scale.setScalar(Math.max(0.0005, sc));
      _dummyC.updateMatrix();
      tronaInstC.setMatrixAt(i, _dummyC.matrix);
    }
    tronaInstC.instanceMatrix.needsUpdate = true;

    // Uap tipis pemandian raksasa Romawi naik perlahan
    for (let i = 0; i < steamSpritesC.length; i++) {
      const s = steamSpritesC[i];
      const u = ((t * s.speed + s.offset) % 1 + 1) % 1;
      s.sprite.position.set(
        s.x0 + Math.sin(t * 0.55 + i) * s.swayAmp,
        0.35 + u * 2.45,
        s.z0 + Math.cos(t * 0.45 + i) * 0.12
      );
      const sc = s.baseScale * (0.75 + u * 0.7);
      s.sprite.scale.set(sc, sc * 0.85, 1);
      s.sprite.material.opacity = 0.22 * Math.sin(u * Math.PI);
    }

    // Gerakan berulang halus bilah strigil perunggu mengerok film minyak zaitun di lengan
    const cycle = ((t * 0.36) % 1 + 1) % 1;
    let scrapeX;
    let liftY;
    let tiltZ;
    let beadScale;

    if (cycle < 0.58) {
      // Fase kerok kontak kulit dari siku (-0.28) ke pergelangan (+0.38)
      const p = easeIO(cycle / 0.58);
      scrapeX = lerp(-0.28, 0.38, p);
      liftY = 0.0;
      tiltZ = lerp(-0.26, -0.34, p);
      beadScale = smooth(p / 0.45) * 1.15;
    } else if (cycle < 0.74) {
      // Fase angkat strigil dari kulit
      const p = smooth((cycle - 0.58) / 0.16);
      scrapeX = lerp(0.38, 0.42, p);
      liftY = lerp(0.0, 0.24, p);
      tiltZ = lerp(-0.34, 0.08, p);
      beadScale = (1 - p) * 1.15;
    } else if (cycle < 0.90) {
      // Fase kembali melayang di atas lengan
      const p = easeIO((cycle - 0.74) / 0.16);
      scrapeX = lerp(0.42, -0.28, p);
      liftY = 0.24;
      tiltZ = lerp(0.08, -0.15, p);
      beadScale = 0.001;
    } else {
      // Fase turun menempel kembali
      const p = smooth((cycle - 0.90) / 0.10);
      scrapeX = -0.28;
      liftY = lerp(0.24, 0.0, p);
      tiltZ = lerp(-0.15, -0.26, p);
      beadScale = 0.001;
    }

    // Ikuti tirus alami radius lengan bawah sepanjang sumbu X
    const armFrac = clamp01((scrapeX + 0.36) / FOREARM_LEN);
    const armRad = lerp(0.094, 0.072, armFrac);

    strigilGroupC.position.set(
      1.72 + scrapeX,
      ARM_Y_C + armRad + 0.006 + liftY,
      ARM_Z_C + 0.02
    );
    strigilGroupC.rotation.set(0.12, 0.08, tiltZ);

    oilRollBeadC.visible = beadScale > 0.02;
    oilRollBeadC.scale.set(beadScale * 1.35, beadScale * 0.75, beadScale * 1.1);

    // Lapisan film minyak zaitun menipis sesaat tepat di belakang bilah strigil
    const fPos = oilFilmGeoC.attributes.position;
    const fArr = fPos.array;
    const frontX = cycle < 0.58 ? scrapeX : 0.45;
    const refill = cycle >= 0.74 ? smooth((cycle - 0.74) / 0.26) : 0;

    for (let i = 0; i < fArr.length; i += 3) {
      const bx = oilFilmBase[i];
      const by = oilFilmBase[i + 1];
      const bz = oilFilmBase[i + 2];
      const passed = bx < frontX ? 1 - refill : 0;
      const ridge =
        cycle < 0.58
          ? Math.exp(-Math.pow((bx - frontX) / 0.055, 2)) * 0.012
          : 0;
      const radialScale = 1.0 - passed * 0.07 + ridge;
      fArr[i] = bx;
      fArr[i + 1] = by * radialScale;
      fArr[i + 2] = bz * radialScale;
    }
    fPos.needsUpdate = true;
    oilFilmGeoC.computeVertexNormals();

    // Kartu C: tampil penuh 24.6–36.6, fade 0.6 detik
    const alphaC = smooth((t - 24.0) / 0.6) * (1 - smooth((t - 36.6) / 0.6));
    updateCardBillboard(cardC, cam, SET_X.C, alphaC);
  }

  // =========================================================================
  // SET D — Dunia Tanpa Sabun: Ruang Operasi & Dapur Redup (37.90–52.30 dtk)
  // =========================================================================
  function makeBrushedSteelTex(seed = 401) {
    const rand = makePrng(seed);
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#5e6b78';
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 2) {
      const v = Math.floor(82 + rand() * 36);
      ctx.fillStyle = `rgba(${v},${v + 9},${v + 16},0.28)`;
      ctx.fillRect(0, y, 512, 1 + rand() * 1.5);
    }
    for (let i = 0; i < 450; i++) {
      ctx.fillStyle = 'rgba(20,26,30,0.16)';
      ctx.fillRect(rand() * 512, rand() * 512, 18 + rand() * 64, 1);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 2);
    return tex;
  }

  function makeWoodBoardTex(seed = 409) {
    const rand = makePrng(seed);
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#6c5a3e';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 180; i++) {
      const y = rand() * 256;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(54,43,26,0.32)' : 'rgba(136,118,74,0.22)';
      ctx.fillRect(0, y, 256, 1 + rand() * 3);
    }
    // Bekas sayatan pisau dapur
    ctx.strokeStyle = 'rgba(35,30,20,0.38)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 36; i++) {
      const sx = 24 + rand() * 208;
      const sy = 20 + rand() * 216;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + (rand() - 0.5) * 44, sy + (rand() - 0.5) * 24);
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // Latar ruang redup hijau lumut kusam ke hitam bayangan
  const backdropD = new THREE.Mesh(
    new THREE.SphereGeometry(18, 28, 20),
    new THREE.MeshBasicMaterial({
      map: makeRadialGradientTex('#1f2d21', '#060908'),
      side: THREE.BackSide,
    })
  );
  backdropD.position.set(0, 2.8, 0);
  gD.add(backdropD);

  const floorD = new THREE.Mesh(
    new THREE.CircleGeometry(12, 36),
    new THREE.MeshStandardMaterial({ color: 0x0d1212, roughness: 0.78, metalness: 0.2 })
  );
  floorD.rotation.x = -Math.PI / 2;
  gD.add(floorD);

  // Dinding latar baja dingin & ubin kusam
  const steelTexD = makeBrushedSteelTex(401);
  const backWallD = new THREE.Mesh(
    new THREE.BoxGeometry(9.6, 4.6, 0.3),
    new THREE.MeshStandardMaterial({
      map: steelTexD,
      color: 0x3b474c,
      roughness: 0.62,
      metalness: 0.45,
    })
  );
  backWallD.position.set(0, 2.3, -2.1);
  gD.add(backWallD);

  // Lampu operasi redup menggantung di atas meja
  const lampHousingD = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.56, 0.16, 24),
    new THREE.MeshStandardMaterial({ color: 0x2c363b, roughness: 0.4, metalness: 0.72 })
  );
  lampHousingD.position.set(0.1, 3.18, -0.05);
  gD.add(lampHousingD);

  const lampGlowD = new THREE.Mesh(
    new THREE.CircleGeometry(0.46, 24),
    new THREE.MeshBasicMaterial({ color: 0xb7c99a })
  );
  lampGlowD.rotation.x = Math.PI / 2;
  lampGlowD.position.set(0.1, 3.095, -0.05);
  gD.add(lampGlowD);

  // Pencahayaan klinis redup + bias kuning-hijau kusam
  const overheadSpotD = new THREE.SpotLight(0xc9d9a7, 5.2, 9.5, Math.PI * 0.34, 0.55, 1.3);
  overheadSpotD.position.set(0.1, 3.05, 0.15);
  overheadSpotD.target.position.set(0.05, 1.08, -0.05);
  gD.add(overheadSpotD, overheadSpotD.target);

  const coldRimD = new THREE.DirectionalLight(0x6d8ca3, 1.35);
  coldRimD.position.set(3.8, 3.2, -2.4);
  coldRimD.target.position.set(0, 1.15, 0);
  gD.add(coldRimD, coldRimD.target);

  const sicklyFillD = new THREE.PointLight(0x658a38, 1.65, 6.5, 1.6);
  sicklyFillD.position.set(-1.3, 1.65, 1.4);
  gD.add(sicklyFillD);

  // Meja baja gabungan ruang operasi & dapur
  const TABLE_Y_D = 1.08;
  const steelMatD = new THREE.MeshStandardMaterial({
    map: steelTexD,
    color: 0x73818e,
    roughness: 0.32,
    metalness: 0.78,
  });
  const tableTopD = new THREE.Mesh(
    new RoundedBoxGeometry(3.2, 0.10, 1.45, 4, 0.02),
    steelMatD
  );
  tableTopD.position.set(0, TABLE_Y_D - 0.05, 0);
  gD.add(tableTopD);

  for (let lx = -1; lx <= 1; lx += 2) {
    for (let lz = -1; lz <= 1; lz += 2) {
      const leg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.042, 0.042, TABLE_Y_D - 0.08, 12),
        steelMatD
      );
      leg.position.set(lx * 1.42, (TABLE_Y_D - 0.08) * 0.5, lz * 0.58);
      gD.add(leg);
    }
  }

  // Sisi kiri meja: talenan kayu dapur + potongan makanan sederhana
  const boardD = new THREE.Mesh(
    new RoundedBoxGeometry(0.76, 0.045, 0.54, 3, 0.012),
    new THREE.MeshStandardMaterial({
      map: makeWoodBoardTex(409),
      roughness: 0.72,
      metalness: 0.04,
    })
  );
  boardD.position.set(-0.74, TABLE_Y_D + 0.022, 0.06);
  boardD.rotation.y = 0.08;
  gD.add(boardD);

  // Irisan roti & sayuran sederhana di talenan
  const breadD = new THREE.Mesh(
    new RoundedBoxGeometry(0.24, 0.09, 0.16, 4, 0.03),
    new THREE.MeshStandardMaterial({ color: 0xa6895b, roughness: 0.85 })
  );
  breadD.position.set(-0.88, TABLE_Y_D + 0.09, 0.02);
  const veggieD = new THREE.Mesh(
    new THREE.CylinderGeometry(0.042, 0.048, 0.22, 12),
    new THREE.MeshStandardMaterial({ color: 0x587537, roughness: 0.65 })
  );
  veggieD.rotation.z = Math.PI / 2;
  veggieD.rotation.y = 0.28;
  veggieD.position.set(-0.62, TABLE_Y_D + 0.088, 0.16);
  const kitchenKnifeD = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.01, 0.05),
    new THREE.MeshStandardMaterial({ color: 0x9aa8b4, roughness: 0.22, metalness: 0.9 })
  );
  kitchenKnifeD.position.set(-0.56, TABLE_Y_D + 0.052, -0.09);
  kitchenKnifeD.rotation.y = -0.22;
  gD.add(breadD, veggieD, kitchenKnifeD);

  // Sisi kanan meja: baki instrumen bedah + pisau bedah + pinset (fokus transisi D->E)
  const chromeMatD = new THREE.MeshStandardMaterial({
    color: 0xaab7c4,
    roughness: 0.16,
    metalness: 0.94,
  });
  const trayD = new THREE.Mesh(
    new RoundedBoxGeometry(0.86, 0.035, 0.56, 3, 0.012),
    chromeMatD
  );
  trayD.position.set(0.58, TABLE_Y_D + 0.018, -0.06);
  trayD.rotation.y = -0.08;
  gD.add(trayD);

  // Pisau bedah tepat di area target akhir kamera D (0.28, 1.12, -0.08)
  const scalpelGroupD = new THREE.Group();
  scalpelGroupD.position.set(0.32, TABLE_Y_D + 0.048, -0.08);
  scalpelGroupD.rotation.y = 0.22;
  const scalpelHandle = new THREE.Mesh(
    new RoundedBoxGeometry(0.28, 0.014, 0.026, 2, 0.005),
    chromeMatD
  );
  const scalpelBlade = new THREE.Mesh(
    new THREE.ConeGeometry(0.016, 0.11, 4),
    chromeMatD
  );
  scalpelBlade.rotation.z = -Math.PI / 2;
  scalpelBlade.scale.set(0.35, 1, 1);
  scalpelBlade.position.set(0.18, 0, 0);
  scalpelGroupD.add(scalpelHandle, scalpelBlade);
  gD.add(scalpelGroupD);

  // Pinset bedah di baki
  for (let s = -1; s <= 1; s += 2) {
    const prong = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.01, 0.012), chromeMatD);
    prong.position.set(0.66, TABLE_Y_D + 0.046, -0.02 + s * 0.022);
    prong.rotation.y = -0.15 + s * 0.06;
    gD.add(prong);
  }

  // Keran air redup di atas tengah-kiri meja meneteskan air biasa ke telapak tangan
  const pipeVertD = new THREE.Mesh(
    new THREE.CylinderGeometry(0.024, 0.024, 0.72, 12),
    steelMatD
  );
  pipeVertD.position.set(-0.08, TABLE_Y_D + 1.06, -0.34);
  const pipeHorizD = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.022, 0.38, 12),
    steelMatD
  );
  pipeHorizD.rotation.x = Math.PI / 2;
  pipeHorizD.position.set(-0.08, TABLE_Y_D + 0.74, -0.16);
  const spoutD = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.018, 0.10, 12),
    steelMatD
  );
  spoutD.position.set(-0.08, TABLE_Y_D + 0.69, 0.02);
  gD.add(pipeVertD, pipeHorizD, spoutD);

  // Telapak tangan sederhana di atas meja baja + selubung film minyak kuning keruh
  const handGroupD = new THREE.Group();
  handGroupD.position.set(-0.02, TABLE_Y_D + 0.24, 0.04);

  const skinMatD = new THREE.MeshStandardMaterial({
    color: 0xc29576,
    roughness: 0.46,
    metalness: 0.04,
  });
  const oilCoatMatD = new THREE.MeshPhysicalMaterial({
    color: 0xb0962e,
    emissive: 0x332b09,
    emissiveIntensity: 0.22,
    roughness: 0.08,
    metalness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    transparent: true,
    opacity: 0.64,
  });

  // Lengan bawah masuk dari depan-bawah
  const wristStubD = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.078, 0.34, 16), skinMatD);
  wristStubD.rotation.x = Math.PI / 2;
  wristStubD.position.set(0, -0.01, 0.30);
  handGroupD.add(wristStubD);

  // Telapak tangan (inti kulit + selubung minyak berkilap keruh)
  const palmSkinD = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.064, 0.25, 4, 0.026), skinMatD);
  const palmOilD = new THREE.Mesh(new RoundedBoxGeometry(0.252, 0.074, 0.262, 4, 0.028), oilCoatMatD);
  handGroupD.add(palmSkinD, palmOilD);

  // 4 jari + 1 ibu jari dengan lapisan minyak keruh
  const fingerSpecsD = [
    { x: -0.09, z: -0.185, len: 0.16, r: 0.022, ry: 0.08 },
    { x: -0.032, z: -0.205, len: 0.195, r: 0.023, ry: 0.02 },
    { x: 0.030, z: -0.195, len: 0.18, r: 0.022, ry: -0.03 },
    { x: 0.088, z: -0.172, len: 0.145, r: 0.020, ry: -0.09 },
  ];
  for (let i = 0; i < fingerSpecsD.length; i++) {
    const fs = fingerSpecsD[i];
    const fGrp = new THREE.Group();
    fGrp.position.set(fs.x, 0.004, fs.z);
    fGrp.rotation.y = fs.ry;
    const fSkin = new THREE.Mesh(new THREE.CapsuleGeometry(fs.r, fs.len - fs.r * 2, 6, 12), skinMatD);
    fSkin.rotation.x = Math.PI / 2;
    const fOil = new THREE.Mesh(
      new THREE.CapsuleGeometry(fs.r + 0.0045, fs.len - fs.r * 2, 6, 12),
      oilCoatMatD
    );
    fOil.rotation.x = Math.PI / 2;
    fGrp.add(fSkin, fOil);
    handGroupD.add(fGrp);
  }

  const thumbGrpD = new THREE.Group();
  thumbGrpD.position.set(-0.155, 0.0, -0.02);
  thumbGrpD.rotation.y = 0.62;
  const tSkin = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.095, 6, 12), skinMatD);
  tSkin.rotation.x = Math.PI / 2;
  const tOil = new THREE.Mesh(new THREE.CapsuleGeometry(0.029, 0.095, 6, 12), oilCoatMatD);
  tOil.rotation.x = Math.PI / 2;
  thumbGrpD.add(tSkin, tOil);
  handGroupD.add(thumbGrpD);

  // Koloni bakteri 3D berpendar hijau kusam yang melekat erat pada tangan
  const HAND_GERM_D = 120;
  const germGeoD = new THREE.SphereGeometry(0.012, 8, 6);
  const germMatD = new THREE.MeshStandardMaterial({
    color: 0x6f9638,
    emissive: 0x5c8a28,
    emissiveIntensity: 1.35,
    roughness: 0.35,
  });
  const handGermInstD = new THREE.InstancedMesh(germGeoD, germMatD, HAND_GERM_D);
  handGermInstD.frustumCulled = false;
  handGroupD.add(handGermInstD);

  const randGermHandD = makePrng(421);
  const handGermsDataD = [];
  for (let i = 0; i < HAND_GERM_D; i++) {
    const onFinger = i >= 78;
    let gx;
    let gy;
    let gz;
    if (!onFinger) {
      gx = (randGermHandD() - 0.5) * 0.21;
      gz = (randGermHandD() - 0.5) * 0.21;
      gy = 0.036 + randGermHandD() * 0.008;
    } else {
      const f = fingerSpecsD[i % fingerSpecsD.length];
      gx = f.x + (randGermHandD() - 0.5) * 0.026;
      gz = f.z + (randGermHandD() - 0.5) * f.len * 0.72;
      gy = 0.024 + randGermHandD() * 0.007;
    }
    handGermsDataD.push({
      x: gx,
      y: gy,
      z: gz,
      size: 0.55 + randGermHandD() * 0.9,
      phase: randGermHandD() * Math.PI * 2,
      speed: 2.8 + randGermHandD() * 3.4,
    });
  }

  gD.add(handGroupD);

  // Koloni bakteri yang menyebar ke talenan makanan & instrumen bedah setiap sentuhan
  const SPREAD_GERM_D = 160;
  const spreadGermInstD = new THREE.InstancedMesh(germGeoD, germMatD, SPREAD_GERM_D);
  spreadGermInstD.frustumCulled = false;
  gD.add(spreadGermInstD);

  const randSpreadD = makePrng(433);
  const spreadGermsDataD = [];
  for (let i = 0; i < SPREAD_GERM_D; i++) {
    const isSurgical = i % 2 === 0;
    const ang = randSpreadD() * Math.PI * 2;
    const rad = Math.sqrt(randSpreadD()) * 0.34;
    const cx = isSurgical ? 0.44 : -0.72;
    const cz = isSurgical ? -0.06 : 0.06;
    const cy = isSurgical ? TABLE_Y_D + 0.044 : TABLE_Y_D + 0.052;
    spreadGermsDataD.push({
      x: cx + Math.cos(ang) * rad,
      y: cy + randSpreadD() * 0.015,
      z: cz + Math.sin(ang) * rad * 0.7,
      dist: rad / 0.34,
      isSurgical,
      size: 0.5 + randSpreadD() * 0.95,
      phase: randSpreadD() * Math.PI * 2,
      speed: 2.4 + randSpreadD() * 3.2,
    });
  }

  // Tetesan air hidrofobik membulat & memantul lepas dari film minyak kulit (InstancedMesh)
  const HYDRO_DROP_D = 84;
  const hydroDropInstD = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.017, 10, 8),
    new THREE.MeshPhysicalMaterial({
      color: 0xcbe8f5,
      emissive: 0x1e4a5e,
      emissiveIntensity: 0.25,
      roughness: 0.03,
      metalness: 0.12,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.92,
    }),
    HYDRO_DROP_D
  );
  hydroDropInstD.frustumCulled = false;
  gD.add(hydroDropInstD);

  const randDropD = makePrng(449);
  const hydroDropsDataD = [];
  for (let i = 0; i < HYDRO_DROP_D; i++) {
    const ang = randDropD() * Math.PI * 2;
    hydroDropsDataD.push({
      offset: randDropD(),
      period: 1.45 + randDropD() * 0.65,
      spreadX: (randDropD() - 0.5) * 0.10,
      spreadZ: (randDropD() - 0.5) * 0.10,
      bounceVx: Math.cos(ang) * (0.38 + randDropD() * 0.42),
      bounceVz: Math.sin(ang) * (0.34 + randDropD() * 0.38),
      bounceVy: 0.95 + randDropD() * 0.65,
      size: 0.62 + randDropD() * 0.72,
    });
  }

  // Tetesan keruh berlapis minyak khusus di atas pisau bedah (anchor transisi terbang D->E)
  const transDropD = new THREE.Mesh(
    new THREE.SphereGeometry(0.036, 16, 12),
    new THREE.MeshPhysicalMaterial({
      color: 0xaab95c,
      emissive: 0x3b4d1b,
      emissiveIntensity: 0.3,
      roughness: 0.05,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.9,
    })
  );
  transDropD.position.set(0.28, TABLE_Y_D + 0.072, -0.08);
  transDropD.scale.set(1.15, 0.72, 1.15);
  gD.add(transDropD);

  // Kartu infografis Adegan D
  const cardD = createInfoCard({
    badge: 'DUNIA TANPA SABUN',
    lines: [
      'Air biasa gagal melarutkan minyak kulit',
      'Kuman bertahan di ruang operasi dan dapur',
    ],
    accent: '#84cc16',
    bgTop: 'rgba(13, 21, 16, 0.92)',
    bgBottom: 'rgba(20, 31, 22, 0.86)',
  });
  gD.add(cardD);

  const _dummyD = new THREE.Object3D();

  function applySetD(t, camState) {
    const cam = camState || sampleCam(t);
    const inRange = t >= WINDOWS.D[0] - 0.45 && t <= WINDOWS.D[1] + 0.45;
    gD.visible = inRange;
    if (!inRange) return;

    const localT = Math.max(0, t - WINDOWS.D[0]);
    const progD = clamp01(localT / (WINDOWS.D[1] - WINDOWS.D[0]));

    // Gerakan kontinu telapak tangan berminyak: menyentuh bergantian ke talenan & baki bedah
    // Tidak pernah beku > 0.5 detik
    const touchWave = Math.sin(localT * 0.95);
    const dipTouch = Math.pow(Math.abs(touchWave), 2.2);
    const handX = touchWave * 0.46;
    const handY = TABLE_Y_D + 0.25 - dipTouch * 0.145 + Math.sin(localT * 2.4) * 0.012;
    const handZ = 0.03 - touchWave * 0.07;

    handGroupD.position.set(handX, handY, handZ);
    handGroupD.rotation.set(
      0.10 + dipTouch * 0.16,
      -touchWave * 0.28,
      -touchWave * 0.14 + Math.sin(localT * 1.8) * 0.04
    );

    // Denyut koloni bakteri melekat erat di kulit tangan
    for (let i = 0; i < HAND_GERM_D; i++) {
      const g = handGermsDataD[i];
      const pulse = 0.84 + 0.26 * Math.sin(t * g.speed + g.phase);
      const sc = g.size * pulse;
      _dummyD.position.set(g.x, g.y, g.z);
      _dummyD.scale.setScalar(sc);
      _dummyD.rotation.set(0, 0, 0);
      _dummyD.updateMatrix();
      handGermInstD.setMatrixAt(i, _dummyD.matrix);
    }
    handGermInstD.instanceMatrix.needsUpdate = true;

    // Penyebaran koloni kuman di instrumen bedah & talenan makanan bertambah seiring waktu & sentuhan
    const spreadRadiusSurg = 0.18 + smooth(progD * 1.15) * 0.85;
    const spreadRadiusFood = 0.18 + smooth(progD * 1.05) * 0.85;
    const surgBoost = touchWave > 0.35 ? 0.15 * touchWave : 0;
    const foodBoost = touchWave < -0.35 ? -0.15 * touchWave : 0;

    for (let i = 0; i < SPREAD_GERM_D; i++) {
      const sg = spreadGermsDataD[i];
      const limit = sg.isSurgical ? spreadRadiusSurg : spreadRadiusFood;
      const appear = smooth((limit - sg.dist) / 0.22);
      if (appear <= 0.01) {
        _dummyD.position.set(0, -10, 0);
        _dummyD.scale.setScalar(0.0001);
        _dummyD.updateMatrix();
        spreadGermInstD.setMatrixAt(i, _dummyD.matrix);
        continue;
      }
      const boost = sg.isSurgical ? surgBoost : foodBoost;
      const pulse = 0.85 + 0.24 * Math.sin(t * sg.speed + sg.phase) + boost;
      _dummyD.position.set(sg.x, sg.y, sg.z);
      _dummyD.scale.setScalar(sg.size * appear * pulse);
      _dummyD.rotation.set(0, 0, 0);
      _dummyD.updateMatrix();
      spreadGermInstD.setMatrixAt(i, _dummyD.matrix);
    }
    spreadGermInstD.instanceMatrix.needsUpdate = true;

    // Tetesan air membulat & memantul/menggelinding lepas dari lapisan minyak kulit (Euler deterministik)
    const spoutY = TABLE_Y_D + 0.65;
    const hitY = handY + 0.045;
    const fallH = Math.max(0.18, spoutY - hitY);
    const fallDur = Math.sqrt((2 * fallH) / G);

    for (let i = 0; i < HYDRO_DROP_D; i++) {
      const dr = hydroDropsDataD[i];
      const u = (((t / dr.period) + dr.offset) % 1 + 1) % 1;
      const cycT = u * dr.period;

      let px;
      let py;
      let pz;
      let sx = dr.size;
      let sy = dr.size;
      let sz = dr.size;

      if (cycT < fallDur) {
        // Fase jatuh bebas menuju punggung tangan berminyak
        const bas = eulerBasis(cycT, 0.15);
        px = -0.08 + dr.spreadX * 0.35;
        py = spoutY + bas.bg;
        pz = 0.02 + dr.spreadZ * 0.35;
        sy = dr.size * 1.32;
        sx = dr.size * 0.84;
        sz = dr.size * 0.84;
      } else {
        // Fase memantul hidrofobik tanpa membasahi lapisan minyak
        const bT = cycT - fallDur;
        const bas = eulerBasis(bT, 0.35);
        const squash = Math.exp(-bT * 26.0);
        px = -0.08 + dr.spreadX + dr.bounceVx * bas.bv;
        py = hitY + dr.bounceVy * bas.bv + bas.bg;
        pz = 0.02 + dr.spreadZ + dr.bounceVz * bas.bv;

        // Pantulan kedua singkat di atas permukaan meja baja
        if (py < TABLE_Y_D + 0.018) {
          const over = TABLE_Y_D + 0.018 - py;
          py = TABLE_Y_D + 0.018 + over * 0.25;
          sx = dr.size * 1.18;
          sy = dr.size * 0.72;
          sz = dr.size * 1.18;
        } else {
          sx = dr.size * (1 + squash * 0.35);
          sy = dr.size * (1 - squash * 0.32);
          sz = dr.size * (1 + squash * 0.35);
        }

        const fadeOut = 1 - smooth((u - 0.82) / 0.18);
        sx *= fadeOut;
        sy *= fadeOut;
        sz *= fadeOut;
      }

      _dummyD.position.set(px, py, pz);
      _dummyD.scale.set(Math.max(0.0005, sx), Math.max(0.0005, sy), Math.max(0.0005, sz));
      _dummyD.rotation.set(0, 0, 0);
      _dummyD.updateMatrix();
      hydroDropInstD.setMatrixAt(i, _dummyD.matrix);
    }
    hydroDropInstD.instanceMatrix.needsUpdate = true;

    // Denyut halus tetesan anchor transisi D->E & kerlip lampu redup
    const dropPulse = 1 + Math.sin(t * 3.4) * 0.06;
    transDropD.scale.set(1.15 * dropPulse, 0.72 / dropPulse, 1.15 * dropPulse);
    overheadSpotD.intensity = 5.1 + Math.sin(t * 9.2) * 0.22;

    // Kartu D: tampil penuh 38.6–50.6, fade 0.6 detik
    const alphaD = smooth((t - 38.0) / 0.6) * (1 - smooth((t - 50.6) / 0.6));
    updateCardBillboard(cardD, cam, SET_X.D, alphaD);
  }

  // =========================================================================
  // SET E — Bangsal Bersalin Wina 1847: Semmelweis & Grafik 18,3% -> ±2%
  //         Jendela 52.30–67.73 dtk
  // =========================================================================
  function makeFadedBrickTex(seed = 501) {
    const rand = makePrng(seed);
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#9aa6b0';
    ctx.fillRect(0, 0, 512, 512);

    const rows = 10;
    const cols = 5;
    const bh = 512 / rows;
    const bw = 512 / cols;
    for (let r = 0; r < rows; r++) {
      const shift = (r % 2) * (bw * 0.5);
      for (let col = -1; col <= cols; col++) {
        const bx = col * bw + shift;
        const by = r * bh;
        const n = Math.floor((rand() - 0.5) * 26);
        // Merah bata pudar bercampur nuansa dingin klinis
        const cr = Math.min(255, Math.max(0, 146 + n));
        const cg = Math.min(255, Math.max(0, 96 + Math.floor(n * 0.7)));
        const cb = Math.min(255, Math.max(0, 92 + Math.floor(n * 0.7)));
        ctx.fillStyle = `rgb(${cr},${cg},${cb})`;
        ctx.fillRect(bx + 3, by + 3, bw - 6, bh - 6);
      }
    }
    // Lapisan kapur pudar tipis di atas dinding
    for (let i = 0; i < 1600; i++) {
      ctx.fillStyle = 'rgba(218, 228, 238, 0.14)';
      ctx.fillRect(rand() * 512, rand() * 512, 6 + rand() * 14, 4 + rand() * 8);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(4, 2);
    return tex;
  }

  function makeWardFloorTex(seed = 509) {
    const rand = makePrng(seed);
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');
    const step = 64;
    for (let y = 0; y < 512; y += step) {
      for (let x = 0; x < 512; x += step) {
        const alt = ((x / step) + (y / step)) % 2 === 0;
        const v = Math.floor((rand() - 0.5) * 14);
        ctx.fillStyle = alt
          ? `rgb(${182 + v},${194 + v},${205 + v})`
          : `rgb(${132 + v},${148 + v},${162 + v})`;
        ctx.fillRect(x, y, step, step);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(4, 8);
    return tex;
  }

  function makeChartBoardTex() {
    const c = document.createElement('canvas');
    c.width = 640;
    c.height = 540;
    const ctx = c.getContext('2d');

    ctx.fillStyle = '#0e1e30';
    ctx.fillRect(0, 0, 640, 540);
    ctx.strokeStyle = '#93c5fd';
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, 620, 520);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '800 32px "Inter", "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('KEMATIAN IBU • WINA 1847', 320, 58);

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
    ctx.lineWidth = 2;
    // Garis acuan 18,3% (y = 132) dan ±2% (y = 434)
    const baseY = 472;
    const top18Y = 132;
    const low2Y = baseY - (baseY - top18Y) * (2.0 / 18.3);

    // Garis sumbu dasar
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(155, baseY);
    ctx.lineTo(575, baseY);
    ctx.stroke();

    // Garis putus-putus acuan 18,3%
    ctx.setLineDash([10, 8]);
    ctx.strokeStyle = 'rgba(220, 108, 98, 0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(155, top18Y);
    ctx.lineTo(575, top18Y);
    ctx.stroke();

    // Garis putus-putus acuan ±2%
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.9)';
    ctx.beginPath();
    ctx.moveTo(155, low2Y);
    ctx.lineTo(575, low2Y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Label canvas wajib: "18,3%" dan "±2%"
    ctx.textAlign = 'right';
    ctx.font = '800 36px "Inter", "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#f2958d';
    ctx.fillText('18,3%', 142, top18Y + 12);

    ctx.fillStyle = '#7dd3fc';
    ctx.fillText('±2%', 142, low2Y + 12);

    ctx.textAlign = 'center';
    ctx.font = '600 24px "Inter", "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('APRIL 1847   →   SETELAH CUCI TANGAN', 365, 512);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // Latar biru dingin klinis + koridor panjang bangsal bersalin Wina
  const backdropE = new THREE.Mesh(
    new THREE.SphereGeometry(22, 28, 20),
    new THREE.MeshBasicMaterial({
      map: makeRadialGradientTex('#1f3b54', '#081421'),
      side: THREE.BackSide,
    })
  );
  backdropE.position.set(0, 3.0, -2.5);
  gE.add(backdropE);

  const brickTexE = makeFadedBrickTex(501);
  const brickMatE = new THREE.MeshStandardMaterial({
    map: brickTexE,
    color: 0xb98d88,
    roughness: 0.84,
    metalness: 0.04,
  });
  const plasterMatE = new THREE.MeshStandardMaterial({
    color: 0xdce6f0,
    roughness: 0.72,
    metalness: 0.04,
  });
  const metalMedMatE = new THREE.MeshStandardMaterial({
    color: 0xb5c3d1,
    roughness: 0.24,
    metalness: 0.85,
  });

  // Lantai & langit-langit koridor panjang
  const floorE = new THREE.Mesh(
    new THREE.PlaneGeometry(5.2, 16),
    new THREE.MeshStandardMaterial({
      map: makeWardFloorTex(509),
      roughness: 0.45,
      metalness: 0.12,
    })
  );
  floorE.rotation.x = -Math.PI / 2;
  floorE.position.set(0, 0, -3.5);
  gE.add(floorE);

  const ceilingE = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 16), plasterMatE);
  ceilingE.rotation.x = Math.PI / 2;
  ceilingE.position.set(0, 4.1, -3.5);
  gE.add(ceilingE);

  // Dinding kanan & dinding kiri koridor (dengan jendela tinggi berkisi di kiri)
  const rightWallE = new THREE.Mesh(new THREE.BoxGeometry(0.32, 4.2, 16), brickMatE);
  rightWallE.position.set(2.45, 2.1, -3.5);
  gE.add(rightWallE);

  const leftWallLowerE = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.05, 16), brickMatE);
  leftWallLowerE.position.set(-2.45, 0.525, -3.5);
  const leftWallUpperE = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.65, 16), brickMatE);
  leftWallUpperE.position.set(-2.45, 3.78, -3.5);
  gE.add(leftWallLowerE, leftWallUpperE);

  // Pilar antar jendela + 4 jendela tinggi berkisi bercahaya biru dingin
  const windowGlowMatE = new THREE.MeshBasicMaterial({ color: 0xbce3fa });
  const mullionMatE = new THREE.MeshStandardMaterial({ color: 0x3b4b5c, roughness: 0.5 });

  for (let w = 0; w < 4; w++) {
    const wz = 1.2 - w * 2.8;
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.38, 4.2, 0.85), brickMatE);
    pillar.position.set(-2.42, 2.1, wz + 1.4);
    gE.add(pillar);

    // Kaca jendela tinggi
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 2.4), windowGlowMatE);
    glass.rotation.y = Math.PI / 2;
    glass.position.set(-2.48, 2.25, wz);
    gE.add(glass);

    // Kisi vertikal & horizontal jendela
    for (let mv = -1; mv <= 1; mv++) {
      const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.42, 0.05), mullionMatE);
      vBar.position.set(-2.38, 2.25, wz + mv * 0.56);
      gE.add(vBar);
    }
    for (let mh = -1; mh <= 1; mh++) {
      const hBar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 1.78), mullionMatE);
      hBar.position.set(-2.38, 2.25 + mh * 0.68, wz);
      gE.add(hBar);
    }

    // Lengkung rusuk langit-langit koridor
    const rib = new THREE.Mesh(
      new THREE.TorusGeometry(2.35, 0.11, 8, 28, Math.PI),
      plasterMatE
    );
    rib.position.set(0, 3.1, wz);
    gE.add(rib);
  }

  // Dinding belakang ujung koridor
  const farWallE = new THREE.Mesh(new THREE.BoxGeometry(5.2, 4.2, 0.3), brickMatE);
  farWallE.position.set(0, 2.1, -11.0);
  gE.add(farWallE);

  // Pencahayaan klinis biru dingin dari jendela tinggi + cahaya porselen steril
  const clinicalKeyE = new THREE.DirectionalLight(0xcbe8ff, 2.5);
  clinicalKeyE.position.set(-3.8, 3.8, 2.2);
  clinicalKeyE.target.position.set(0, 1.3, -0.3);
  gE.add(clinicalKeyE, clinicalKeyE.target);

  const sterileFillE = new THREE.DirectionalLight(0xeef6ff, 1.35);
  sterileFillE.position.set(2.5, 4.2, 3.2);
  sterileFillE.target.position.set(0, 1.4, -0.5);
  gE.add(sterileFillE, sterileFillE.target);

  const basinLightE = new THREE.PointLight(0x88d4f7, 2.8, 5.5, 1.6);
  basinLightE.position.set(-0.08, 1.38, 0.22);
  gE.add(basinLightE);

  // Meja cuci medis perak + baskom porselen putih berisi larutan kapur terklorinasi
  const BASIN_X_E = -0.08;
  const BASIN_Z_E = 0.12;
  const BASIN_WATER_Y_E = 1.07;

  const standTopE = new THREE.Mesh(
    new RoundedBoxGeometry(0.92, 0.06, 0.68, 3, 0.015),
    plasterMatE
  );
  standTopE.position.set(BASIN_X_E, 0.90, BASIN_Z_E);
  gE.add(standTopE);

  for (let lx = -1; lx <= 1; lx += 2) {
    for (let lz = -1; lz <= 1; lz += 2) {
      const sLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.026, 0.88, 10), metalMedMatE);
      sLeg.position.set(BASIN_X_E + lx * 0.40, 0.44, BASIN_Z_E + lz * 0.28);
      gE.add(sLeg);
    }
  }

  // Baskom porselen putih steril (LatheGeometry)
  const porcProfileE = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.22, 0.0),
    new THREE.Vector2(0.32, 0.09),
    new THREE.Vector2(0.36, 0.20),
    new THREE.Vector2(0.39, 0.22),
    new THREE.Vector2(0.34, 0.23),
    new THREE.Vector2(0.31, 0.19),
    new THREE.Vector2(0.26, 0.08),
    new THREE.Vector2(0.0, 0.05),
  ];
  const porcelainBasinE = new THREE.Mesh(
    new THREE.LatheGeometry(porcProfileE, 40),
    new THREE.MeshPhysicalMaterial({
      color: 0xf4f8fc,
      roughness: 0.12,
      metalness: 0.04,
      clearcoat: 0.95,
      clearcoatRoughness: 0.08,
    })
  );
  porcelainBasinE.position.set(BASIN_X_E, 0.92, BASIN_Z_E);
  gE.add(porcelainBasinE);

  // Botol larutan kapur terklorinasi di sebelah baskom
  const limeBottleE = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.052, 0.22, 16),
    new THREE.MeshPhysicalMaterial({
      color: 0xdbeeff,
      roughness: 0.1,
      transmission: 0.55,
      transparent: true,
      opacity: 0.85,
    })
  );
  limeBottleE.position.set(BASIN_X_E + 0.34, 1.04, BASIN_Z_E - 0.14);
  gE.add(limeBottleE);

  // Permukaan larutan kapur terklorinasi (jaring konsentris beriak)
  const limeWaterGeoE = new THREE.RingGeometry(0.001, 0.315, 36, 14);
  limeWaterGeoE.rotateX(-Math.PI / 2);
  const limeWaterBaseE = new Float32Array(limeWaterGeoE.attributes.position.array);
  const limeWaterMeshE = new THREE.Mesh(
    limeWaterGeoE,
    new THREE.MeshPhysicalMaterial({
      color: 0xd9eef8,
      emissive: 0x1a4d6e,
      emissiveIntensity: 0.22,
      roughness: 0.06,
      metalness: 0.06,
      transparent: true,
      opacity: 0.88,
      clearcoat: 0.9,
    })
  );
  limeWaterMeshE.position.set(BASIN_X_E, BASIN_WATER_Y_E, BASIN_Z_E);
  gE.add(limeWaterMeshE);

  // Figur Semmelweis sederhana (jas gelap panjang dari lathe/box, kepala bola, lengan & kaki bergerak)
  const semmGroupE = new THREE.Group();
  const coatMatE = new THREE.MeshStandardMaterial({
    color: 0x1b2430,
    roughness: 0.78,
    metalness: 0.08,
  });
  const shirtMatE = new THREE.MeshStandardMaterial({ color: 0xeef3f8, roughness: 0.55 });
  const skinMatE = new THREE.MeshStandardMaterial({ color: 0xd9b092, roughness: 0.48 });
  const hairMatE = new THREE.MeshStandardMaterial({ color: 0x2b211c, roughness: 0.85 });

  // Jas panjang bagian bawah (LatheGeometry)
  const coatSkirtProfile = [
    new THREE.Vector2(0.24, 0.36),
    new THREE.Vector2(0.22, 0.70),
    new THREE.Vector2(0.18, 1.04),
    new THREE.Vector2(0.16, 1.12),
  ];
  const coatSkirtE = new THREE.Mesh(new THREE.LatheGeometry(coatSkirtProfile, 24), coatMatE);
  semmGroupE.add(coatSkirtE);

  // Kaki berjalan di bawah jas
  const legLE = new THREE.Group();
  legLE.position.set(-0.09, 0.65, 0);
  const legMeshL = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.048, 0.64, 12), coatMatE);
  legMeshL.position.y = -0.32;
  legLE.add(legMeshL);

  const legRE = new THREE.Group();
  legRE.position.set(0.09, 0.65, 0);
  const legMeshR = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.048, 0.64, 12), coatMatE);
  legMeshR.position.y = -0.32;
  legRE.add(legMeshR);
  semmGroupE.add(legLE, legRE);

  // Torso atas (bergerak membungkuk halus saat cuci tangan)
  const torsoPivotE = new THREE.Group();
  torsoPivotE.position.set(0, 1.04, 0);
  semmGroupE.add(torsoPivotE);

  const chestE = new THREE.Mesh(new RoundedBoxGeometry(0.38, 0.44, 0.22, 4, 0.05), coatMatE);
  chestE.position.y = 0.22;
  const collarE = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.095, 0.11, 16), shirtMatE);
  collarE.position.set(0, 0.43, 0.03);
  torsoPivotE.add(chestE, collarE);

  // Kepala bola + rambut samping khas abad ke-19
  const headPivotE = new THREE.Group();
  headPivotE.position.set(0, 0.56, 0.02);
  const headSphereE = new THREE.Mesh(new THREE.SphereGeometry(0.125, 20, 16), skinMatE);
  const hairCapE = new THREE.Mesh(
    new THREE.SphereGeometry(0.131, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMatE
  );
  hairCapE.position.set(0, 0.015, -0.018);
  hairCapE.rotation.x = -0.22;
  headPivotE.add(headSphereE, hairCapE);
  torsoPivotE.add(headPivotE);

  // Lengan kiri & kanan artikulasi (bahu -> lengan atas -> siku -> lengan bawah -> tangan)
  function buildSemmArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.22, 0.38, 0.0);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.30, 12), coatMatE);
    upper.position.y = -0.15;
    shoulder.add(upper);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.30, 0);
    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.040, 0.035, 0.27, 12), coatMatE);
    forearm.position.y = -0.135;
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.04, 12), shirtMatE);
    cuff.position.y = -0.26;
    const hand = new THREE.Mesh(new RoundedBoxGeometry(0.068, 0.095, 0.038, 3, 0.015), skinMatE);
    hand.position.y = -0.315;
    elbow.add(forearm, cuff, hand);
    shoulder.add(elbow);

    return { shoulder, elbow, hand };
  }

  const armLE = buildSemmArm(-1);
  const armRE = buildSemmArm(1);
  torsoPivotE.add(armLE.shoulder, armRE.shoulder);
  gE.add(semmGroupE);

  // Partikel mikroba di tangan yang luruh menjadi debu halus larut saat t = 58–62
  const MICROBE_COUNT_E = 110;
  const microbeInstE = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.011, 8, 6),
    new THREE.MeshStandardMaterial({
      color: 0x769c46,
      emissive: 0x4b7028,
      emissiveIntensity: 0.9,
      roughness: 0.4,
      transparent: true,
      opacity: 0.92,
    }),
    MICROBE_COUNT_E
  );
  microbeInstE.frustumCulled = false;
  gE.add(microbeInstE);

  const randMicE = makePrng(523);
  const microbesDataE = [];
  for (let i = 0; i < MICROBE_COUNT_E; i++) {
    const isLeft = i % 2 === 0;
    microbesDataE.push({
      isLeft,
      ox: (randMicE() - 0.5) * 0.075,
      oy: (randMicE() - 0.5) * 0.085,
      oz: (randMicE() - 0.5) * 0.055,
      detachDelay: randMicE() * 1.4,
      swirlAng: randMicE() * Math.PI * 2,
      swirlRad: 0.08 + randMicE() * 0.20,
      size: 0.55 + randMicE() * 0.85,
    });
  }

  // PANEL GRAFIK batang kematian ibu di dinding belakang (18,3% menyusut -> ±2% setelah t=62)
  const chartGroupE = new THREE.Group();
  chartGroupE.position.set(0.46, 1.54, -1.42);
  chartGroupE.rotation.y = -0.14;

  const chartStandPostE = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.032, 1.54, 12),
    metalMedMatE
  );
  chartStandPostE.position.set(0, -0.77, -0.05);
  chartGroupE.add(chartStandPostE);

  const chartBackPlateE = new THREE.Mesh(
    new THREE.BoxGeometry(0.96, 0.82, 0.04),
    new THREE.MeshStandardMaterial({ color: 0x1a2838, roughness: 0.45, metalness: 0.4 })
  );
  chartBackPlateE.position.z = -0.022;
  chartGroupE.add(chartBackPlateE);

  const chartFaceE = new THREE.Mesh(
    new THREE.PlaneGeometry(0.92, 0.78),
    new THREE.MeshBasicMaterial({ map: makeChartBoardTex(), toneMapped: false })
  );
  chartGroupE.add(chartFaceE);

  // Batang 3D teranimasi yang menyusut dari 18,3% ke ±2%
  const BAR_MAX_H_E = 0.49;
  const BAR_BASE_Y_E = -0.292;
  const chartBarMatE = new THREE.MeshStandardMaterial({
    color: 0xc9534b,
    emissive: 0x5c1a16,
    emissiveIntensity: 0.45,
    roughness: 0.3,
    metalness: 0.15,
  });
  const chartBarE = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.0, 0.045), chartBarMatE);
  chartBarE.position.set(0.11, BAR_BASE_Y_E + BAR_MAX_H_E * 0.5, 0.026);
  chartGroupE.add(chartBarE);

  // Angka hidup di atas batang (canvas dinamis murni dari t)
  const liveCanvasE = document.createElement('canvas');
  liveCanvasE.width = 256;
  liveCanvasE.height = 96;
  const liveCtxE = liveCanvasE.getContext('2d');
  const liveTexE = new THREE.CanvasTexture(liveCanvasE);
  liveTexE.colorSpace = THREE.SRGBColorSpace;

  const liveReadoutE = new THREE.Mesh(
    new THREE.PlaneGeometry(0.34, 0.13),
    new THREE.MeshBasicMaterial({ map: liveTexE, transparent: true, toneMapped: false })
  );
  liveReadoutE.position.set(0.11, BAR_BASE_Y_E + BAR_MAX_H_E + 0.08, 0.04);
  chartGroupE.add(liveReadoutE);

  gE.add(chartGroupE);

  // Kartu infografis Adegan E
  const cardE = createInfoCard({
    badge: 'TITIK BALIK SEMMELWEIS — WINA, MEI 1847',
    lines: [
      'Wajib cuci tangan larutan kapur terklorinasi',
      'Kematian ibu 18,3% anjlok menjadi sekitar 2%',
    ],
    accent: '#38bdf8',
    bgTop: 'rgba(10, 24, 42, 0.92)',
    bgBottom: 'rgba(17, 38, 64, 0.86)',
  });
  gE.add(cardE);

  const _dummyE = new THREE.Object3D();
  const _handPosLE = new THREE.Vector3();
  const _handPosRE = new THREE.Vector3();
  const _barColStartE = new THREE.Color(0xc9534b);
  const _barColEndE = new THREE.Color(0x38bdf8);
  const _barEmStartE = new THREE.Color(0x5c1a16);
  const _barEmEndE = new THREE.Color(0x0c4a6e);

  function applySetE(t, camState) {
    const cam = camState || sampleCam(t);
    const inRange = t >= WINDOWS.E[0] - 1.15 && t <= WINDOWS.E[1] + 0.5;
    gE.visible = inRange;
    if (!inRange) return;

    // Fase 1 (52.3–56.8): Semmelweis berjalan dari koridor belakang-kiri menuju meja cuci
    const walkU = easeIO((t - 52.3) / 4.5);
    const isWalking = t < 56.8;
    const walkCycle = t * 5.2;
    const walkAmp = 1 - smooth((t - 56.2) / 0.65);

    const semmX = lerp(-1.18, BASIN_X_E - 0.16, walkU);
    const semmZ = lerp(-1.85, BASIN_Z_E - 0.56, walkU);
    const walkBob = Math.abs(Math.sin(walkCycle)) * 0.032 * walkAmp;
    const idleBreath = Math.sin(t * 2.1) * 0.008;

    semmGroupE.position.set(semmX, walkBob + idleBreath, semmZ);
    // Menghadap arah jalan lalu berputar tenang menghadap baskom
    const faceBasinAngle = lerp(0.56, 0.24, smooth((t - 55.2) / 1.8));
    semmGroupE.rotation.y = faceBasinAngle;

    // Gerakan kaki selama berjalan & pergeseran berat badan halus setelah berhenti
    legLE.rotation.x = Math.sin(walkCycle) * 0.42 * walkAmp + Math.sin(t * 1.1) * 0.02;
    legRE.rotation.x = -Math.sin(walkCycle) * 0.42 * walkAmp - Math.sin(t * 1.1) * 0.02;

    // Fase 2 (58.0–62.0): Tangan turun masuk baskom larutan kapur terklorinasi + gerakan membilas
    const dipIn = smooth((t - 57.3) / 1.1);
    const dipOut = smooth((t - 61.7) / 1.2);
    const inBasin = dipIn * (1 - dipOut);
    const postClean = dipOut;

    // Condong torso ke depan saat mencuci tangan, tegak tenang setelahnya
    torsoPivotE.rotation.x =
      0.06 * walkAmp + inBasin * 0.26 + postClean * (0.06 + Math.sin(t * 1.6) * 0.02);

    // Kepala melihat baskom saat mencuci, lalu sedikit menoleh ke panel grafik saat angka anjlok
    headPivotE.rotation.x = inBasin * 0.34 - postClean * 0.04 + Math.sin(t * 1.4) * 0.03;
    headPivotE.rotation.y = -postClean * 0.24 + Math.sin(t * 0.9) * 0.04;

    // Gerak lengan artikulasi kontinu (berjalan -> menjulur celup & gosok -> angkat tangan bersih)
    const scrub = Math.sin(t * 6.5) * inBasin;
    const walkArmL = -Math.sin(walkCycle) * 0.34 * walkAmp;
    const walkArmR = Math.sin(walkCycle) * 0.34 * walkAmp;

    const shXBase =
      walkArmL * (1 - dipIn) +
      inBasin * (-0.84 + scrub * 0.05) +
      postClean * (-0.42 + Math.sin(t * 1.8) * 0.04);
    const shXRight =
      walkArmR * (1 - dipIn) +
      inBasin * (-0.84 - scrub * 0.05) +
      postClean * (-0.42 - Math.sin(t * 1.8) * 0.04);

    armLE.shoulder.rotation.set(shXBase, 0, 0.14 - inBasin * 0.28 + postClean * 0.06);
    armRE.shoulder.rotation.set(shXRight, 0, -0.14 + inBasin * 0.28 - postClean * 0.06);

    armLE.elbow.rotation.set(
      -0.25 * walkAmp - inBasin * (0.36 - scrub * 0.08) - postClean * (0.72 + Math.sin(t * 2.2) * 0.05),
      inBasin * 0.24,
      inBasin * 0.22
    );
    armRE.elbow.rotation.set(
      -0.25 * walkAmp - inBasin * (0.36 + scrub * 0.08) - postClean * (0.72 - Math.sin(t * 2.2) * 0.05),
      -inBasin * 0.24,
      -inBasin * 0.22
    );

    // Perbarui matriks lokal agar posisi tangan akurat untuk partikel mikroba
    semmGroupE.updateMatrixWorld(true);
    _handPosLE.set(0, -0.32, 0).applyMatrix4(armLE.elbow.matrixWorld);
    _handPosRE.set(0, -0.32, 0).applyMatrix4(armRE.elbow.matrixWorld);
    _handPosLE.x -= SET_X.E;
    _handPosRE.x -= SET_X.E;

    // Riak konsentris di permukaan larutan kapur terklorinasi (saat masuk transisi DE & saat tangan tercelup t=58–62)
    const entryRipple = Math.exp(-Math.max(0, t - 52.0) * 0.9) * 0.55;
    const washRipple = inBasin * 1.0 + smooth((t - 57.8) / 0.5) * Math.exp(-Math.max(0, t - 62.0) * 0.8) * 0.6;
    const ripAmp = 0.003 + (entryRipple + washRipple) * 0.015;

    const lwPos = limeWaterGeoE.attributes.position;
    const lwArr = lwPos.array;
    for (let i = 0; i < lwArr.length; i += 3) {
      const wx = limeWaterBaseE[i];
      const wz = limeWaterBaseE[i + 2];
      const r = Math.hypot(wx, wz);
      lwArr[i + 1] = Math.sin(r * 34.0 - t * 9.5) * ripAmp * Math.exp(-r * 2.2);
    }
    lwPos.needsUpdate = true;
    limeWaterGeoE.computeVertexNormals();
    basinLightE.intensity = 2.6 + inBasin * 1.4;

    // Partikel mikroba di tangan luruh menjadi debu halus yang larut di dalam larutan kapur
    for (let i = 0; i < MICROBE_COUNT_E; i++) {
      const m = microbesDataE[i];
      const detachT = 58.1 + m.detachDelay;
      const anchor = m.isLeft ? _handPosLE : _handPosRE;

      if (t < detachT) {
        // Melekat di tangan Semmelweis sebelum masuk larutan
        const p = 0.88 + 0.16 * Math.sin(t * 3.5 + i);
        _dummyE.position.set(anchor.x + m.ox, anchor.y + m.oy, anchor.z + m.oz);
        _dummyE.scale.setScalar(m.size * p);
      } else {
        // Terlepas, menyebar melingkar di dalam air baskom, dan menyusut larut
        const dissolveU = clamp01((t - detachT) / 2.2);
        const sc = m.size * (1 - easeIO(dissolveU));
        if (sc <= 0.01) {
          _dummyE.position.set(0, -10, 0);
          _dummyE.scale.setScalar(0.0001);
        } else {
          const ang = m.swirlAng + dissolveU * 3.2;
          const rad = dissolveU * m.swirlRad;
          _dummyE.position.set(
            lerp(anchor.x + m.ox, BASIN_X_E + Math.cos(ang) * rad, smooth(dissolveU * 1.4)),
            lerp(anchor.y + m.oy, BASIN_WATER_Y_E - 0.02 - dissolveU * 0.05, smooth(dissolveU)),
            lerp(anchor.z + m.oz, BASIN_Z_E + Math.sin(ang) * rad, smooth(dissolveU * 1.4))
          );
          _dummyE.scale.setScalar(sc * 0.78);
        }
      }
      _dummyE.rotation.set(0, 0, 0);
      _dummyE.updateMatrix();
      microbeInstE.setMatrixAt(i, _dummyE.matrix);
    }
    microbeInstE.instanceMatrix.needsUpdate = true;

    // Animasi PANEL GRAFIK batang kematian ibu: menyusut halus 18,3% -> sekitar 2% setelah t=62
    const dropU = easeIO((t - 62.0) / 3.8);
    const pctVal = lerp(18.3, 2.0, dropU);
    const barH = BAR_MAX_H_E * (pctVal / 18.3);

    chartBarE.scale.set(1, barH, 1);
    chartBarE.position.y = BAR_BASE_Y_E + barH * 0.5;
    chartBarMatE.color.lerpColors(_barColStartE, _barColEndE, dropU);
    chartBarMatE.emissive.lerpColors(_barEmStartE, _barEmEndE, dropU);

    // Angka hidup di atas batang (digambar murni dari t)
    liveReadoutE.position.y = BAR_BASE_Y_E + barH + 0.078;
    liveCtxE.clearRect(0, 0, 256, 96);
    liveCtxE.fillStyle = dropU > 0.72 ? 'rgba(12, 74, 110, 0.92)' : 'rgba(92, 26, 22, 0.90)';
    drawRoundedRect(liveCtxE, 10, 10, 236, 76, 18);
    liveCtxE.fill();
    liveCtxE.strokeStyle = dropU > 0.72 ? '#7dd3fc' : '#f87171';
    liveCtxE.lineWidth = 4;
    liveCtxE.stroke();

    const labelStr = dropU >= 0.98 ? '±2%' : `${pctVal.toFixed(1).replace('.', ',')}%`;
    liveCtxE.fillStyle = '#f8fafc';
    liveCtxE.font = '800 44px "Inter", "Segoe UI", system-ui, sans-serif';
    liveCtxE.textAlign = 'center';
    liveCtxE.textBaseline = 'middle';
    liveCtxE.fillText(labelStr, 128, 50);
    liveTexE.needsUpdate = true;

    // Kartu E: tampil penuh 53.0–66.8, fade 0.6 detik
    const alphaE = smooth((t - 52.4) / 0.6) * (1 - smooth((t - 66.8) / 0.6));
    updateCardBillboard(cardE, cam, SET_X.E, alphaE);
    void isWalking;
  }

  // =========================================================================
  // SET F (67.73–96.8s): Penutup cerah — wastafel sunlit, dua tangan berbusa,
  // aliran air laminar deterministik, busa tumbuh 68–90s, kilasan misel 74–86s
  // =========================================================================

  const rngF = makePrng(60619);

  // Pencahayaan cerah matahari + langit bersih khusus Set F
  const fSunLight = new THREE.PointLight(0xfff4cc, 0, 26, 1.4);
  fSunLight.position.set(4.4, 4.8, -0.8);
  gF.add(fSunLight);

  const fSkyLight = new THREE.PointLight(0xbae6fd, 0, 24, 1.5);
  fSkyLight.position.set(-3.8, 3.8, 3.6);
  gF.add(fSkyLight);

  const fBounceLight = new THREE.PointLight(0xd1fae5, 0, 14, 1.6);
  fBounceLight.position.set(0, -0.1, 2.4);
  gF.add(fBounceLight);

  // Latar biru langit bersih (dome/panel gradien)
  const fSkyCanvas = document.createElement('canvas');
  fSkyCanvas.width = 512;
  fSkyCanvas.height = 512;
  const fSkyCtx = fSkyCanvas.getContext('2d');
  const fSkyGrad = fSkyCtx.createLinearGradient(0, 0, 0, 512);
  fSkyGrad.addColorStop(0.0, '#38bdf8');
  fSkyGrad.addColorStop(0.45, '#7dd3fc');
  fSkyGrad.addColorStop(0.82, '#e0f2fe');
  fSkyGrad.addColorStop(1.0, '#fef9c3');
  fSkyCtx.fillStyle = fSkyGrad;
  fSkyCtx.fillRect(0, 0, 512, 512);
  const fSunGlow = fSkyCtx.createRadialGradient(390, 120, 10, 390, 120, 210);
  fSunGlow.addColorStop(0.0, 'rgba(254, 249, 195, 0.95)');
  fSunGlow.addColorStop(0.35, 'rgba(253, 224, 71, 0.35)');
  fSunGlow.addColorStop(1.0, 'rgba(254, 249, 195, 0.0)');
  fSkyCtx.fillStyle = fSunGlow;
  fSkyCtx.fillRect(0, 0, 512, 512);
  const fSkyTex = new THREE.CanvasTexture(fSkyCanvas);
  if ('colorSpace' in fSkyTex) fSkyTex.colorSpace = THREE.SRGBColorSpace;

  const fSkyBackdrop = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 14),
    new THREE.MeshBasicMaterial({ map: fSkyTex, side: THREE.DoubleSide })
  );
  fSkyBackdrop.position.set(0, 3.2, -5.6);
  gF.add(fSkyBackdrop);

  // Dinding keramik modern cerah dengan aksen hijau zamrud & bukaan jendela cahaya
  const fTileCanvas = document.createElement('canvas');
  fTileCanvas.width = 512;
  fTileCanvas.height = 512;
  const fTileCtx = fTileCanvas.getContext('2d');
  fTileCtx.fillStyle = '#f0f9ff';
  fTileCtx.fillRect(0, 0, 512, 512);
  fTileCtx.strokeStyle = '#cbd5e1';
  fTileCtx.lineWidth = 2;
  for (let row = 0; row < 16; row++) {
    const y = row * 32;
    fTileCtx.beginPath();
    fTileCtx.moveTo(0, y);
    fTileCtx.lineTo(512, y);
    fTileCtx.stroke();
    const xOff = (row % 2) * 32;
    for (let col = 0; col <= 8; col++) {
      const x = col * 64 + xOff;
      fTileCtx.beginPath();
      fTileCtx.moveTo(x, y);
      fTileCtx.lineTo(x, y + 32);
      fTileCtx.stroke();
    }
  }
  const fTileTex = new THREE.CanvasTexture(fTileCanvas);
  if ('colorSpace' in fTileTex) fTileTex.colorSpace = THREE.SRGBColorSpace;
  fTileTex.wrapS = THREE.RepeatWrapping;
  fTileTex.wrapT = THREE.RepeatWrapping;
  fTileTex.repeat.set(3, 2);

  const fWallMat = new THREE.MeshStandardMaterial({
    map: fTileTex,
    roughness: 0.28,
    metalness: 0.04
  });

  // Panel dinding kiri, bawah jendela, atas jendela, kanan jendela
  const fWallLeft = new THREE.Mesh(new THREE.BoxGeometry(7.6, 8.2, 0.25), fWallMat);
  fWallLeft.position.set(-3.1, 2.2, -3.5);
  gF.add(fWallLeft);

  const fWallBottom = new THREE.Mesh(new THREE.BoxGeometry(6.8, 2.4, 0.25), fWallMat);
  fWallBottom.position.set(4.1, -0.7, -3.5);
  gF.add(fWallBottom);

  const fWallTop = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.8, 0.25), fWallMat);
  fWallTop.position.set(4.1, 5.4, -3.5);
  gF.add(fWallTop);

  const fWallRight = new THREE.Mesh(new THREE.BoxGeometry(2.6, 4.0, 0.25), fWallMat);
  fWallRight.position.set(6.2, 2.5, -3.5);
  gF.add(fWallRight);

  // List tipis hijau zamrud sehat di dinding backsplash
  const fTrimStrip = new THREE.Mesh(
    new THREE.BoxGeometry(14.8, 0.09, 0.28),
    new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.22, metalness: 0.12 })
  );
  fTrimStrip.position.set(0.2, 0.05, -3.48);
  gF.add(fTrimStrip);

  // Bingkai jendela cahaya matahari
  const fWinGroup = new THREE.Group();
  fWinGroup.position.set(2.8, 2.5, -3.45);
  gF.add(fWinGroup);

  const fFrameMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25, metalness: 0.1 });
  const fFrameParts = [
    [4.4, 0.14, 0.32, 0, 2.0, 0],
    [4.4, 0.14, 0.32, 0, -2.0, 0],
    [0.14, 4.14, 0.32, -2.15, 0, 0],
    [0.14, 4.14, 0.32, 2.15, 0, 0],
    [0.08, 4.0, 0.18, 0, 0, 0],
    [4.3, 0.08, 0.18, 0, 0.1, 0]
  ];
  for (let i = 0; i < fFrameParts.length; i++) {
    const p = fFrameParts[i];
    const bar = new THREE.Mesh(new THREE.BoxGeometry(p[0], p[1], p[2]), fFrameMat);
    bar.position.set(p[3], p[4], p[5]);
    fWinGroup.add(bar);
  }

  const fWinPane = new THREE.Mesh(
    new THREE.PlaneGeometry(4.2, 3.9),
    new THREE.MeshBasicMaterial({
      color: 0xfef9c3,
      transparent: true,
      opacity: 0.28,
      depthWrite: false
    })
  );
  fWinGroup.add(fWinPane);

  // Berkas cahaya matahari diagonal hangat menembus jendela
  const fSunBeams = [];
  const fBeamMatBase = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.085,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  for (let b = 0; b < 3; b++) {
    const bm = new THREE.Mesh(new THREE.PlaneGeometry(1.7 + b * 0.45, 7.6), fBeamMatBase.clone());
    bm.position.set(1.5 + b * 0.55, 1.45 - b * 0.15, -1.6 + b * 0.45);
    bm.rotation.set(0.28, -0.35, 0.56);
    gF.add(bm);
    fSunBeams.push(bm);
  }

  // Meja wastafel modern + baskom keramik putih mengilap
  const fCounterMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.18,
    metalness: 0.05
  });
  const fCounter = new THREE.Mesh(new THREE.BoxGeometry(12.4, 0.24, 5.2), fCounterMat);
  fCounter.position.set(0, -1.26, -0.8);
  gF.add(fCounter);

  const fBasinMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.12,
    metalness: 0.02,
    clearcoat: 0.85,
    clearcoatRoughness: 0.08,
    side: THREE.DoubleSide
  });
  const fBasinPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.22, 0.0),
    new THREE.Vector2(0.95, 0.06),
    new THREE.Vector2(1.42, 0.28),
    new THREE.Vector2(1.62, 0.62),
    new THREE.Vector2(1.56, 0.65),
    new THREE.Vector2(1.48, 0.62),
    new THREE.Vector2(1.30, 0.30),
    new THREE.Vector2(0.86, 0.10),
    new THREE.Vector2(0.18, 0.05)
  ];
  const fBasin = new THREE.Mesh(new THREE.LatheGeometry(fBasinPts, 48), fBasinMat);
  fBasin.position.set(0, -1.14, -0.05);
  fBasin.scale.set(1.18, 1.0, 0.92);
  gF.add(fBasin);

  const fChromeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.12,
    metalness: 0.92
  });

  // Saringan pembuangan wastafel
  const fDrain = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.03, 24), fChromeMat);
  fDrain.position.set(0, -1.07, -0.05);
  gF.add(fDrain);

  // Permukaan air tenang & riak di dasar baskom
  const fPoolMat = new THREE.MeshPhysicalMaterial({
    color: 0x7dd3fc,
    roughness: 0.08,
    metalness: 0.05,
    transparent: true,
    opacity: 0.55,
    clearcoat: 1.0
  });
  const fPoolWater = new THREE.Mesh(new THREE.CircleGeometry(1.18, 36), fPoolMat);
  fPoolWater.rotation.x = -Math.PI * 0.5;
  fPoolWater.scale.set(1.15, 0.9, 1);
  fPoolWater.position.set(0, -0.94, -0.05);
  gF.add(fPoolWater);

  const fRipples = [];
  for (let r = 0; r < 3; r++) {
    const rip = new THREE.Mesh(
      new THREE.RingGeometry(0.14, 0.18, 36),
      new THREE.MeshBasicMaterial({
        color: 0xe0f2fe,
        transparent: true,
        opacity: 0.45,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    rip.rotation.x = -Math.PI * 0.5;
    rip.position.set(0, -0.935, -0.06);
    gF.add(rip);
    fRipples.push(rip);
  }

  // Keran modern leher angsa krom
  const fFaucetGroup = new THREE.Group();
  gF.add(fFaucetGroup);

  const fFaucetBase = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.18, 24), fChromeMat);
  fFaucetBase.position.set(0, -1.05, -1.62);
  fFaucetGroup.add(fFaucetBase);

  const fFaucetCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.98, -1.62),
    new THREE.Vector3(0, 0.85, -1.60),
    new THREE.Vector3(0, 1.92, -1.35),
    new THREE.Vector3(0, 2.18, -0.68),
    new THREE.Vector3(0, 1.92, -0.14),
    new THREE.Vector3(0, 1.56, -0.08)
  ]);
  const fFaucetPipe = new THREE.Mesh(new THREE.TubeGeometry(fFaucetCurve, 44, 0.085, 18, false), fChromeMat);
  fFaucetGroup.add(fFaucetPipe);

  const fAerator = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.095, 0.11, 20), fChromeMat);
  fAerator.position.set(0, 1.54, -0.08);
  fFaucetGroup.add(fAerator);

  // Tuas keran terbuka di sisi kanan bawah
  const fHandleStem = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.28, 12), fChromeMat);
  fHandleStem.position.set(0.24, -0.94, -1.62);
  fHandleStem.rotation.z = -Math.PI * 0.36;
  fFaucetGroup.add(fHandleStem);

  // Botol dispenser sabun hijau zamrud sehat di atas meja
  const fSoapBottle = new THREE.Group();
  fSoapBottle.position.set(-2.35, -1.14, -1.05);
  gF.add(fSoapBottle);

  const fBottleBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.26, 0.28, 0.72, 24),
    new THREE.MeshPhysicalMaterial({
      color: 0x10b981,
      roughness: 0.15,
      metalness: 0.05,
      transparent: true,
      opacity: 0.84,
      clearcoat: 0.9
    })
  );
  fBottleBody.position.y = 0.36;
  fSoapBottle.add(fBottleBody);

  const fBottleNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.14, 16), fChromeMat);
  fBottleNeck.position.y = 0.78;
  fSoapBottle.add(fBottleNeck);

  const fPumpSpout = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 0.06), fChromeMat);
  fPumpSpout.position.set(0.09, 0.88, 0);
  fSoapBottle.add(fPumpSpout);

  // Aksen daun hijau segar kecil di kanan wastafel
  const fPlantPot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.19, 0.38, 20),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 })
  );
  fPlantPot.position.set(2.45, -0.95, -1.15);
  gF.add(fPlantPot);

  const fLeafMat = new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.4, side: THREE.DoubleSide });
  for (let lf = 0; lf < 5; lf++) {
    const a = (lf / 5) * Math.PI * 2 + 0.3;
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), fLeafMat);
    leaf.scale.set(0.55, 1.35, 0.18);
    leaf.position.set(2.45 + Math.cos(a) * 0.14, -0.62 + (lf % 2) * 0.08, -1.15 + Math.sin(a) * 0.14);
    leaf.rotation.set(Math.sin(a) * 0.45, -a, -Math.cos(a) * 0.45);
    gF.add(leaf);
  }

  // Inti aliran air laminar jernih dari keran
  const fStreamCoreMat = new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.18,
    roughness: 0.04,
    metalness: 0.02,
    transparent: true,
    opacity: 0.52,
    clearcoat: 1.0,
    depthWrite: false
  });
  const fStreamCore = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.038, 2.48, 20, 14, true), fStreamCoreMat);
  fStreamCore.position.set(0, 0.28, -0.08);
  gF.add(fStreamCore);

  // Partikel aliran air laminar & percikan deterministik (InstancedMesh)
  const F_WATER_COUNT = 220;
  const fWaterGeo = new THREE.SphereGeometry(0.028, 8, 6);
  const fWaterMat = new THREE.MeshPhysicalMaterial({
    color: 0xe0f2fe,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.22,
    roughness: 0.05,
    transparent: true,
    opacity: 0.78
  });
  const fWaterInst = new THREE.InstancedMesh(fWaterGeo, fWaterMat, F_WATER_COUNT);
  gF.add(fWaterInst);

  const fWaterSeeds = [];
  for (let i = 0; i < F_WATER_COUNT; i++) {
    const isSplash = i >= 150;
    const ang = rngF() * Math.PI * 2;
    fWaterSeeds.push({
      isSplash,
      phase: rngF(),
      speed: isSplash ? 0.95 + rngF() * 0.65 : 1.35 + rngF() * 0.45,
      radial: isSplash ? 0.14 + rngF() * 0.48 : rngF() * 0.045,
      ang,
      scale: isSplash ? 0.55 + rngF() * 0.65 : 0.75 + rngF() * 0.55,
      splashBiasY: 0.22 + rngF() * 0.34
    });
  }

  // =========================================================================
  // DUA TANGAN SEDERHANA SALING MENGGOSOK DI BAWAH ALIRAN AIR
  // =========================================================================
  const fSkinMat = new THREE.MeshStandardMaterial({
    color: 0xf0c29e,
    roughness: 0.54,
    metalness: 0.02
  });
  const fCuffMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    roughness: 0.65,
    metalness: 0.02
  });

  function buildSimpleHandF(side) {
    // side: -1 = tangan kiri, +1 = tangan kanan
    const root = new THREE.Group();

    // Lengan bawah / pergelangan
    const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.175, 0.85, 16), fSkinMat);
    wrist.rotation.x = Math.PI * 0.5;
    wrist.position.set(0, 0, 0.72);
    root.add(wrist);

    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.215, 0.28, 16), fCuffMat);
    cuff.rotation.x = Math.PI * 0.5;
    cuff.position.set(0, 0, 1.06);
    root.add(cuff);

    // Telapak tangan membulat
    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.28, 18, 14), fSkinMat);
    palm.scale.set(1.05, 0.38, 1.24);
    palm.position.set(0, 0, 0.02);
    root.add(palm);

    // 4 jari dengan 2 ruas tiap jari agar bisa melengkung & saling menyela
    const fingerSpecs = [
      { x: -0.18 * side, len1: 0.24, len2: 0.19, r: 0.046, z: -0.28 },
      { x: -0.06 * side, len1: 0.27, len2: 0.21, r: 0.048, z: -0.31 },
      { x: 0.06 * side, len1: 0.25, len2: 0.20, r: 0.046, z: -0.29 },
      { x: 0.18 * side, len1: 0.20, len2: 0.16, r: 0.040, z: -0.24 }
    ];
    const fingers = [];
    for (let f = 0; f < fingerSpecs.length; f++) {
      const sp = fingerSpecs[f];
      const basePivot = new THREE.Group();
      basePivot.position.set(sp.x, 0.01, sp.z);
      root.add(basePivot);

      const seg1 = new THREE.Mesh(new THREE.CapsuleGeometry(sp.r, sp.len1 * 0.65, 6, 10), fSkinMat);
      seg1.rotation.x = Math.PI * 0.5;
      seg1.position.z = -sp.len1 * 0.5;
      basePivot.add(seg1);

      const tipPivot = new THREE.Group();
      tipPivot.position.set(0, 0, -sp.len1);
      basePivot.add(tipPivot);

      const seg2 = new THREE.Mesh(new THREE.CapsuleGeometry(sp.r * 0.88, sp.len2 * 0.65, 6, 10), fSkinMat);
      seg2.rotation.x = Math.PI * 0.5;
      seg2.position.z = -sp.len2 * 0.5;
      tipPivot.add(seg2);

      fingers.push({ basePivot, tipPivot, idx: f });
    }

    // Ibu jari
    const thumbPivot = new THREE.Group();
    thumbPivot.position.set(-0.24 * side, -0.02, 0.06);
    thumbPivot.rotation.set(0.18, 0.52 * side, -0.25 * side);
    root.add(thumbPivot);

    const thumbSeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.054, 0.24, 6, 10), fSkinMat);
    thumbSeg.rotation.x = Math.PI * 0.5;
    thumbSeg.position.z = -0.15;
    thumbPivot.add(thumbSeg);

    return { root, fingers, thumbPivot };
  }

  const fHandL = buildSimpleHandF(-1);
  const fHandR = buildSimpleHandF(1);
  gF.add(fHandL.root);
  gF.add(fHandR.root);

  // =========================================================================
  // BUSA SABUN TUMBUH MENGEMBANG DI SELA JARI (68–90s tumbuh, 90–96.8s stabil)
  // =========================================================================
  const F_FOAM_COUNT = 320;
  const fFoamGeo = new THREE.SphereGeometry(1, 14, 10);
  const fFoamMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    emissive: 0xe0f2fe,
    emissiveIntensity: 0.14,
    roughness: 0.07,
    metalness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    iridescence: 1.0,
    iridescenceIOR: 1.33,
    iridescenceThicknessRange: [130, 460]
  });
  const fFoamInst = new THREE.InstancedMesh(fFoamGeo, fFoamMat, F_FOAM_COUNT);
  gF.add(fFoamInst);

  // Warna tipis pantulan pelangi (putih berkilau + bias tipis biru/pink/mint/kuning)
  const fPearlPalette = [
    new THREE.Color(0xffffff),
    new THREE.Color(0xf0f9ff),
    new THREE.Color(0xfdf2f8),
    new THREE.Color(0xecfdf5),
    new THREE.Color(0xfefce8),
    new THREE.Color(0xe0f2fe)
  ];

  const fFoamData = [];
  for (let i = 0; i < F_FOAM_COUNT; i++) {
    // 0: tangan kiri (sela jari & punggung/telapak), 1: tangan kanan, 2: busa tengah di antara dua tangan
    const anchor = i < 120 ? 0 : i < 240 ? 1 : 2;
    let lx, ly, lz, baseR;
    if (anchor === 0 || anchor === 1) {
      const side = anchor === 0 ? -1 : 1;
      const zone = rngF();
      if (zone < 0.62) {
        // Sela-sela jari (inter-finger crevices)
        const gapIdx = Math.floor(rngF() * 4);
        const gapX = (-0.15 + gapIdx * 0.10) * side;
        lx = gapX + (rngF() - 0.5) * 0.06;
        ly = (rngF() - 0.5) * 0.15;
        lz = -0.22 - rngF() * 0.40;
        baseR = 0.032 + rngF() * 0.056;
      } else {
        // Sekitar telapak & punggung tangan
        lx = (rngF() - 0.5) * 0.52;
        ly = (rngF() - 0.5) * 0.24;
        lz = -0.25 + rngF() * 0.55;
        baseR = 0.038 + rngF() * 0.068;
      }
    } else {
      // Kumpulan busa mengembang di antara kedua tangan
      const theta = rngF() * Math.PI * 2;
      const rad = Math.sqrt(rngF()) * 0.42;
      lx = Math.cos(theta) * rad;
      ly = (rngF() - 0.5) * 0.28;
      lz = Math.sin(theta) * rad * 0.9 - 0.08;
      baseR = 0.042 + rngF() * 0.078;
    }

    fFoamData.push({
      anchor,
      localPos: new THREE.Vector3(lx, ly, lz),
      baseR,
      birthNorm: rngF(),
      phase: rngF() * Math.PI * 2,
      wobble: 0.012 + rngF() * 0.02
    });
    fFoamInst.setColorAt(i, fPearlPalette[Math.floor(rngF() * fPearlPalette.length)]);
  }
  if (fFoamInst.instanceColor) fFoamInst.instanceColor.needsUpdate = true;

  // Gelembung sabun kecil melayang pelan dalam sinar matahari
  const F_FLOAT_COUNT = 34;
  const fFloatMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.05,
    metalness: 0.06,
    transparent: true,
    opacity: 0.58,
    clearcoat: 1.0,
    iridescence: 1.0,
    iridescenceIOR: 1.33,
    iridescenceThicknessRange: [150, 520]
  });
  const fFloatInst = new THREE.InstancedMesh(fFoamGeo, fFloatMat, F_FLOAT_COUNT);
  gF.add(fFloatInst);

  const fFloatData = [];
  for (let i = 0; i < F_FLOAT_COUNT; i++) {
    fFloatData.push({
      x0: (rngF() - 0.5) * 1.4,
      z0: (rngF() - 0.5) * 1.1,
      phase: rngF(),
      speed: 0.14 + rngF() * 0.14,
      r: 0.022 + rngF() * 0.045,
      driftAmp: 0.14 + rngF() * 0.22,
      driftFreq: 1.2 + rngF() * 1.6
    });
    fFloatInst.setColorAt(i, fPearlPalette[i % fPearlPalette.length]);
  }
  if (fFloatInst.instanceColor) fFloatInst.instanceColor.needsUpdate = true;

  // =========================================================================
  // KILASAN MISEL (beat 74–86 detik): kepala hidrofilik biru + ekor kuning
  // membungkus tetesan minyak lalu terbawa aliran air pergi
  // =========================================================================
  const fMicelleGroup = new THREE.Group();
  fMicelleGroup.visible = false;
  gF.add(fMicelleGroup);

  const F_MICELLE_COUNT = 5;
  const F_MOL_PER_MICELLE = 22;
  const F_TOTAL_MOLS = F_MICELLE_COUNT * F_MOL_PER_MICELLE;

  const fOilMat = new THREE.MeshPhysicalMaterial({
    color: 0xd97706,
    emissive: 0xb45309,
    emissiveIntensity: 0.28,
    roughness: 0.18,
    metalness: 0.05,
    clearcoat: 0.9,
    transparent: true,
    opacity: 0.92
  });

  const fMicelleDefs = [
    { start: new THREE.Vector3(-0.62, 0.78, 0.36), oilR: 0.115, delay: 0.0, spin: 0.9 },
    { start: new THREE.Vector3(0.58, 0.86, 0.32), oilR: 0.125, delay: 0.25, spin: -0.85 },
    { start: new THREE.Vector3(0.04, 1.02, 0.44), oilR: 0.135, delay: 0.12, spin: 1.05 },
    { start: new THREE.Vector3(-0.34, 0.58, 0.58), oilR: 0.105, delay: 0.38, spin: -1.1 },
    { start: new THREE.Vector3(0.38, 0.62, 0.55), oilR: 0.11, delay: 0.48, spin: 0.95 }
  ];

  const fOilMeshes = [];
  const fMicelleHalos = [];
  const fHaloGeo = new THREE.RingGeometry(0.18, 0.205, 28);
  const fHaloMatBase = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.55,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  for (let m = 0; m < F_MICELLE_COUNT; m++) {
    const oilMesh = new THREE.Mesh(new THREE.SphereGeometry(fMicelleDefs[m].oilR, 18, 14), fOilMat);
    fMicelleGroup.add(oilMesh);
    fOilMeshes.push(oilMesh);

    const halo = new THREE.Mesh(fHaloGeo, fHaloMatBase.clone());
    fMicelleGroup.add(halo);
    fMicelleHalos.push(halo);
  }

  // Kepala hidrofilik biru bermuatan
  const fHeadGeo = new THREE.SphereGeometry(0.028, 10, 8);
  const fHeadMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.55,
    roughness: 0.18,
    metalness: 0.12
  });
  const fHeadInst = new THREE.InstancedMesh(fHeadGeo, fHeadMat, F_TOTAL_MOLS);
  fMicelleGroup.add(fHeadInst);

  // Ekor hidrofobik kuning mengarah masuk ke minyak
  const fTailGeo = new THREE.CylinderGeometry(0.0085, 0.006, 0.095, 7);
  const fTailMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xfde047,
    emissiveIntensity: 0.38,
    roughness: 0.32,
    metalness: 0.04
  });
  const fTailInst = new THREE.InstancedMesh(fTailGeo, fTailMat, F_TOTAL_MOLS);
  fMicelleGroup.add(fTailInst);

  // Arah molekul terdistribusi merata (Fibonacci sphere) di setiap misel
  const fMolDirs = [];
  const fGolden = Math.PI * (3 - Math.sqrt(5));
  for (let k = 0; k < F_MOL_PER_MICELLE; k++) {
    const y = 1 - (k / (F_MOL_PER_MICELLE - 1)) * 2;
    const rad = Math.sqrt(Math.max(0, 1 - y * y));
    const th = fGolden * k;
    fMolDirs.push({
      dir: new THREE.Vector3(Math.cos(th) * rad, y, Math.sin(th) * rad).normalize(),
      scatterDist: 0.52 + rngF() * 0.42,
      scatterAngle: (rngF() - 0.5) * 1.4,
      wobblePhase: rngF() * Math.PI * 2
    });
  }

  // =========================================================================
  // KARTU F (68.4–90.4 tampil penuh, fade 0.6s, setelah 90.4 tidak ada kartu)
  // =========================================================================
  function buildCardF() {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 320;
    const ctx = canvas.getContext('2d');

    // Latar kartu kaca bersih bernuansa zamrud & biru langit
    const r = 28;
    ctx.beginPath();
    ctx.moveTo(r, 12);
    ctx.lineTo(1012 - r, 12);
    ctx.quadraticCurveTo(1012, 12, 1012, 12 + r);
    ctx.lineTo(1012, 308 - r);
    ctx.quadraticCurveTo(1012, 308, 1012 - r, 308);
    ctx.lineTo(r, 308);
    ctx.quadraticCurveTo(12, 308, 12, 308 - r);
    ctx.lineTo(12, 12 + r);
    ctx.quadraticCurveTo(12, 12, r, 12);
    ctx.closePath();

    const bg = ctx.createLinearGradient(0, 12, 1012, 308);
    bg.addColorStop(0, 'rgba(6, 40, 56, 0.90)');
    bg.addColorStop(1, 'rgba(6, 78, 59, 0.88)');
    ctx.fillStyle = bg;
    ctx.fill();

    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
    ctx.stroke();

    // Badge pil hijau zamrud
    const bx = 46, by = 40, bw = 640, bh = 54, br = 27;
    ctx.beginPath();
    ctx.moveTo(bx + br, by);
    ctx.lineTo(bx + bw - br, by);
    ctx.quadraticCurveTo(bx + bw, by, bx + bw, by + br);
    ctx.lineTo(bx + bw, by + bh - br);
    ctx.quadraticCurveTo(bx + bw, by + bh, bx + bw - br, by + bh);
    ctx.lineTo(bx + br, by + bh);
    ctx.quadraticCurveTo(bx, by + bh, bx, by + bh - br);
    ctx.lineTo(bx, by + br);
    ctx.quadraticCurveTo(bx, by, bx + br, by);
    ctx.closePath();
    ctx.fillStyle = '#10b981';
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 24px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText('DATA CDC: KEKUATAN CUCI TANGAN PAKAI SABUN', bx + 26, by + bh * 0.5 + 1);

    const lines = [
      'Cegah sekitar 30% diare dan 20% infeksi pernapasan',
      'Cuci tangan bisa cegah sekitar 1 juta kematian per tahun'
    ];
    ctx.fillStyle = '#f8fafc';
    ctx.font = '600 33px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.fillText(lines[0], 50, 164);
    ctx.fillStyle = '#fef08a';
    ctx.fillText(lines[1], 50, 232);

    const tex = new THREE.CanvasTexture(canvas);
    if ('colorSpace' in tex) tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1.6 / 5.1), mat);
    mesh.visible = false;
    mesh.userData = {
      mat,
      badge: 'DATA CDC: KEKUATAN CUCI TANGAN PAKAI SABUN',
      lines
    };
    gF.add(mesh);
    return mesh;
  }

  const cardF = buildCardF();

  // Objek bantu pra-alokasi agar applySetF bebas alokasi per frame
  const _fDummy = new THREE.Object3D();
  const _fVecA = new THREE.Vector3();
  const _fVecB = new THREE.Vector3();
  const _fCenter = new THREE.Vector3();
  const _fDir = new THREE.Vector3();
  const _fUp = new THREE.Vector3(0, 1, 0);
  const _fQuat = new THREE.Quaternion();
  const _fSpinEuler = new THREE.Euler();

  function applySetF(t, camState) {
    const active = t >= 67.5 && t <= 97.0;
    gF.visible = active;

    // Fade kartu F: penuh 68.4–90.4, fade 0.6s, setelah 90.4 tidak ada kartu
    let alphaF = 0;
    if (t >= 67.8 && t <= 90.4) {
      const fadeIn = THREE.MathUtils.clamp((t - 67.8) / 0.6, 0, 1);
      const fadeOut = THREE.MathUtils.clamp((90.4 - t) / 0.6, 0, 1);
      alphaF = Math.min(fadeIn, fadeOut);
    }
    updateCardBillboard(cardF, camState, SET_X.F, alphaF);

    if (!active) {
      fSunLight.intensity = 0;
      fSkyLight.intensity = 0;
      fBounceLight.intensity = 0;
      return;
    }

    const localT = Math.max(0, t - 67.73);
    const introFade = THREE.MathUtils.clamp((t - 67.73) / 0.5, 0, 1);

    // Cahaya matahari hangat lembut & berkas jendela
    const sunPulse = 1.0 + 0.05 * Math.sin(localT * 0.9);
    fSunLight.intensity = 2.75 * introFade * sunPulse;
    fSkyLight.intensity = 1.85 * introFade;
    fBounceLight.intensity = 0.95 * introFade;

    for (let b = 0; b < fSunBeams.length; b++) {
      fSunBeams[b].material.opacity = (0.075 + 0.022 * Math.sin(localT * 0.8 + b * 1.4)) * introFade;
    }

    // Riak permukaan air di baskom
    for (let r = 0; r < fRipples.length; r++) {
      const rp = (localT * 0.72 + r / fRipples.length) % 1;
      const sc = 0.7 + rp * 4.8;
      fRipples[r].scale.set(sc, sc * 0.82, 1);
      fRipples[r].material.opacity = (1 - rp) * 0.42 * introFade;
    }

    // Inti aliran air laminar sedikit berdenyut halus
    const streamPulse = 1 + 0.04 * Math.sin(localT * 14.0);
    fStreamCore.scale.set(streamPulse, 1, streamPulse);

    // Animasi dua tangan saling menggosok di bawah aliran air
    // Fase akhir close-up (93.2–96.8): gerak melambat & memperlihatkan kedua tangan berbusa berkilau
    const endCalm = THREE.MathUtils.smoothstep(t, 92.6, 94.2);
    const rubSpeed = THREE.MathUtils.lerp(3.1, 1.35, endCalm);
    const rubAmp = THREE.MathUtils.lerp(1.0, 0.42, endCalm);
    const rubAng = localT * rubSpeed;

    const handCenterY = 0.36 + 0.03 * Math.sin(localT * 1.2);
    const handCenterZ = 0.04;

    // Tangan kiri (bawah-kiri, miring sedikit menengadah)
    fHandL.root.position.set(
      -0.16 + Math.cos(rubAng) * 0.075 * rubAmp - endCalm * 0.06,
      handCenterY - 0.07 + Math.sin(rubAng * 2) * 0.025 * rubAmp,
      handCenterZ + Math.sin(rubAng) * 0.08 * rubAmp
    );
    fHandL.root.rotation.set(
      0.24 - endCalm * 0.14 + Math.sin(rubAng) * 0.08 * rubAmp,
      0.34 - endCalm * 0.1,
      -0.36 + Math.cos(rubAng) * 0.12 * rubAmp + endCalm * 0.22
    );

    // Tangan kanan (atas-kanan, menggosok melingkar di atas & sela jari kiri)
    fHandR.root.position.set(
      0.16 - Math.cos(rubAng) * 0.075 * rubAmp + endCalm * 0.06,
      handCenterY + 0.08 - Math.sin(rubAng * 2) * 0.025 * rubAmp - endCalm * 0.05,
      handCenterZ - Math.sin(rubAng) * 0.08 * rubAmp
    );
    fHandR.root.rotation.set(
      0.16 + endCalm * 0.05 - Math.sin(rubAng) * 0.08 * rubAmp,
      -0.34 + endCalm * 0.1,
      Math.PI + 0.32 - Math.cos(rubAng) * 0.12 * rubAmp - endCalm * 0.52
    );

    // Gerak jari saling melengkung & menyela deterministik
    for (let f = 0; f < 4; f++) {
      const curlL = 0.22 + 0.18 * Math.sin(rubAng + f * 0.55) * rubAmp;
      fHandL.fingers[f].basePivot.rotation.x = curlL;
      fHandL.fingers[f].tipPivot.rotation.x = curlL * 0.85;

      const curlR = 0.26 + 0.18 * Math.cos(rubAng + f * 0.55) * rubAmp;
      fHandR.fingers[f].basePivot.rotation.x = curlR;
      fHandR.fingers[f].tipPivot.rotation.x = curlR * 0.85;
    }

    fHandL.root.updateMatrix();
    fHandR.root.updateMatrix();

    // Partikel aliran air laminar deterministik dari keran -> melewati tangan -> jatuh ke baskom
    for (let i = 0; i < F_WATER_COUNT; i++) {
      const s = fWaterSeeds[i];
      const u = (localT * s.speed + s.phase) % 1;
      if (!s.isSplash) {
        const y = THREE.MathUtils.lerp(1.52, -0.94, u);
        // Aliran laminar sempit di atas tangan, lalu melebar halus membungkus tangan
        const hitHands = THREE.MathUtils.smoothstep(y, 0.72, 0.35);
        const belowHands = THREE.MathUtils.smoothstep(y, 0.35, -0.15);
        const spread = s.radial + hitHands * 0.19 - belowHands * 0.06;
        const swirl = s.ang + u * 2.2;
        _fDummy.position.set(
          Math.cos(swirl) * spread,
          y,
          -0.08 + Math.sin(swirl) * spread
        );
        _fDummy.rotation.set(0, 0, 0);
        const stretchY = 1.6 + (1 - hitHands) * 1.3;
        _fDummy.scale.set(s.scale * 0.7, s.scale * stretchY, s.scale * 0.7);
      } else {
        // Percikan lembut memantul dari tangan ke baskom (parabola deterministik)
        const rad = s.radial * u * 1.45;
        const y = 0.42 + s.splashBiasY * u - 1.55 * u * u;
        _fDummy.position.set(
          Math.cos(s.ang) * rad,
          Math.max(-0.94, y),
          -0.04 + Math.sin(s.ang) * rad
        );
        _fDummy.rotation.set(0, 0, 0);
        const sc = s.scale * (1 - u * 0.65);
        _fDummy.scale.set(sc, sc, sc);
      }
      _fDummy.updateMatrix();
      fWaterInst.setMatrixAt(i, _fDummy.matrix);
    }
    fWaterInst.instanceMatrix.needsUpdate = true;

    // Busa sabun tumbuh perlahan 68–90 detik lalu stabil hingga 96.8 detik
    const foamGrow = THREE.MathUtils.clamp((t - 68.0) / 22.0, 0, 1);
    const midX = (fHandL.root.position.x + fHandR.root.position.x) * 0.5;
    const midY = (fHandL.root.position.y + fHandR.root.position.y) * 0.5;
    const midZ = (fHandL.root.position.z + fHandR.root.position.z) * 0.5;

    for (let i = 0; i < F_FOAM_COUNT; i++) {
      const d = fFoamData[i];
      const startAt = d.birthNorm * 0.72;
      const bProg = THREE.MathUtils.smoothstep(foamGrow, startAt, Math.min(1.0, startAt + 0.28));
      if (bProg <= 0.001) {
        _fDummy.position.set(0, -10, 0);
        _fDummy.scale.set(0.0001, 0.0001, 0.0001);
      } else {
        if (d.anchor === 0) {
          _fVecA.copy(d.localPos).applyMatrix4(fHandL.root.matrix);
        } else if (d.anchor === 1) {
          _fVecA.copy(d.localPos).applyMatrix4(fHandR.root.matrix);
        } else {
          _fVecA.set(midX + d.localPos.x, midY + d.localPos.y, midZ + d.localPos.z);
        }
        const wob = Math.sin(localT * 2.4 + d.phase) * d.wobble;
        _fDummy.position.set(_fVecA.x + wob, _fVecA.y + wob * 0.7, _fVecA.z);
        const rad = d.baseR * bProg * (1.0 + 0.06 * Math.sin(localT * 2.8 + d.phase));
        _fDummy.rotation.set(0, 0, 0);
        _fDummy.scale.set(rad, rad, rad);
      }
      _fDummy.updateMatrix();
      fFoamInst.setMatrixAt(i, _fDummy.matrix);
    }
    fFoamInst.instanceMatrix.needsUpdate = true;

    // Gelembung sabun kecil melayang pelan mengikuti pertumbuhan busa
    const floatVis = THREE.MathUtils.smoothstep(t, 70.0, 76.0);
    for (let i = 0; i < F_FLOAT_COUNT; i++) {
      const fd = fFloatData[i];
      const u = (localT * fd.speed + fd.phase) % 1;
      const sc = fd.r * floatVis * Math.sin(u * Math.PI);
      if (sc <= 0.0005) {
        _fDummy.position.set(0, -10, 0);
        _fDummy.scale.set(0.0001, 0.0001, 0.0001);
      } else {
        _fDummy.position.set(
          fd.x0 + Math.sin(localT * fd.driftFreq + i) * fd.driftAmp,
          0.32 + u * 2.15,
          fd.z0 + Math.cos(localT * fd.driftFreq * 0.8 + i) * fd.driftAmp
        );
        _fDummy.rotation.set(0, 0, 0);
        _fDummy.scale.set(sc, sc, sc);
      }
      _fDummy.updateMatrix();
      fFloatInst.setMatrixAt(i, _fDummy.matrix);
    }
    fFloatInst.instanceMatrix.needsUpdate = true;

    // Kilasan misel: beat 74–86 detik
    // 74–77.2: molekul sabun mendekat & menyusun diri
    // 77.2–80.6: kepala biru + ekor kuning membungkus erat tetesan minyak
    // 80.6–82.4: terangkat ke aliran air
    // 82.4–86.0: terbawa aliran air ke bawah menuju pembuangan dan lenyap
    const micActive = t >= 73.8 && t <= 86.2;
    fMicelleGroup.visible = micActive;
    if (micActive) {
      let molIdx = 0;
      for (let m = 0; m < F_MICELLE_COUNT; m++) {
        const md = fMicelleDefs[m];
        const mt = t - 74.0 - md.delay;
        const lifeIn = THREE.MathUtils.smoothstep(mt, 0.0, 0.75);
        const approach = THREE.MathUtils.smoothstep(mt, 0.2, 3.0);
        const lockGlow = THREE.MathUtils.smoothstep(mt, 2.8, 3.8);
        const lift = THREE.MathUtils.smoothstep(mt, 6.2, 8.0);
        const wash = THREE.MathUtils.smoothstep(mt, 7.6, 11.4);
        const lifeOut = 1.0 - THREE.MathUtils.smoothstep(mt, 10.2, 11.5);
        const visScale = lifeIn * lifeOut;

        // Posisi pusat tetesan minyak / misel
        _fCenter.copy(md.start);
        _fCenter.y += Math.sin(mt * 2.2 + m) * 0.04 * (1 - wash);
        // Terangkat sedikit ke arah aliran air saat lift
        _fCenter.x = THREE.MathUtils.lerp(_fCenter.x, Math.sin(mt * 2.5 + m) * 0.14, lift * 0.85);
        _fCenter.z = THREE.MathUtils.lerp(_fCenter.z, -0.05 + Math.cos(mt * 2.5 + m) * 0.14, lift * 0.85);
        _fCenter.y += lift * 0.18 * (1 - wash);
        // Terbawa arus air turun berputar menuju baskom
        if (wash > 0) {
          const w2 = wash * wash;
          const spiral = wash * 4.5 + m * 1.25;
          _fCenter.x += Math.cos(spiral) * 0.22 * wash * (1 - wash * 0.5);
          _fCenter.z += Math.sin(spiral) * 0.22 * wash * (1 - wash * 0.5);
          _fCenter.y -= w2 * 2.05;
        }

        const oilMesh = fOilMeshes[m];
        oilMesh.position.copy(_fCenter);
        const oilSc = Math.max(0.0001, visScale * (1.0 + 0.05 * Math.sin(mt * 4.0 + m)));
        oilMesh.scale.set(oilSc, oilSc, oilSc);

        // Cincin muatan tipis berkilau saat misel terbentuk penuh
        const halo = fMicelleHalos[m];
        halo.position.copy(_fCenter);
        if (camState && camState.pos) {
          halo.lookAt(camState.pos.x - SET_X.F, camState.pos.y, camState.pos.z);
        }
        const haloSc = Math.max(0.0001, visScale * (0.9 + 0.22 * lockGlow));
        halo.scale.set(haloSc, haloSc, haloSc);
        halo.material.opacity = 0.52 * lockGlow * lifeOut;

        // Rotasi seluruh cangkang misel
        _fSpinEuler.set(mt * 0.45 * md.spin, mt * 0.9 * md.spin, mt * 0.35);

        for (let k = 0; k < F_MOL_PER_MICELLE; k++) {
          const kd = fMolDirs[k];
          _fDir.copy(kd.dir).applyEuler(_fSpinEuler).normalize();

          // Jarak radial dari pusat minyak: mendekat saat approach, mengunci erat saat membungkus
          const extraDist = (1.0 - approach) * kd.scatterDist;
          const tailDist = md.oilR + 0.032 + extraDist;
          const headDist = tailDist + 0.062;
          const molSc = Math.max(0.0001, visScale);

          // Ekor kuning (mengarah radial ke pusat tetesan minyak)
          _fVecB.copy(_fCenter).addScaledVector(_fDir, tailDist);
          _fQuat.setFromUnitVectors(_fUp, _fDir);
          _fDummy.position.copy(_fVecB);
          _fDummy.quaternion.copy(_fQuat);
          _fDummy.scale.set(molSc, molSc, molSc);
          _fDummy.updateMatrix();
          fTailInst.setMatrixAt(molIdx, _fDummy.matrix);

          // Kepala hidrofilik biru (di sisi luar menghadap air)
          _fVecB.copy(_fCenter).addScaledVector(_fDir, headDist);
          _fDummy.position.copy(_fVecB);
          _fDummy.quaternion.identity();
          const headPulse = molSc * (1.0 + 0.1 * lockGlow * Math.sin(mt * 6.0 + kd.wobblePhase));
          _fDummy.scale.set(headPulse, headPulse, headPulse);
          _fDummy.updateMatrix();
          fHeadInst.setMatrixAt(molIdx, _fDummy.matrix);

          molIdx++;
        }
      }
      fHeadInst.instanceMatrix.needsUpdate = true;
      fTailInst.instanceMatrix.needsUpdate = true;
    }
  }

  // =========================================================================
  // PENUTUP: applyFrame(t) & return buildScene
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
      if (camState.roll && camState.roll !== 0) {
        app.camera.rotateZ(camState.roll);
      }
    }
  }

  return { group, recordFrame: (tt) => applyFrame(tt + TOFF), update: (now) => applyFrame(now % TOTAL) };
}
