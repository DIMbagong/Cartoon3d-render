import * as THREE from 'three';
import { Kit, place, lathe, canvasTex, rng, arc, sweep } from './kit.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const TOTAL = 107.0;
const GOLDEN = new URLSearchParams(location.search).get('light') === 'golden';

const FPS = 30, FDT = 1 / FPS, G = 9.81, SUB = 1 / 240;
const NF = Math.round(TOTAL * FPS) + 1; // 3211

// ---------------------------------------------------------------- helpers
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const easeIO = (t) => {
  t = clamp01(t);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};

// sampler keyframe kamera: keys = [[t, px,py,pz, tx,ty,tz], ...] (urut t)
const sampleCam = (keys, t, out) => {
  let i = 0;
  while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
  const a = keys[i], b = keys[Math.min(i + 1, keys.length - 1)];
  const u = smooth(0, 1, clamp01((t - a[0]) / Math.max(1e-6, b[0] - a[0])));
  out.pos.set(lerp(a[1], b[1], u), lerp(a[2], b[2], u), lerp(a[3], b[3], u));
  out.tgt.set(lerp(a[4], b[4], u), lerp(a[5], b[5], u), lerp(a[6], b[6], u));
  return out;
};

// ---------------------------------------------------------------- pelukis tekstur
const paintSoft = () => (g, w, h) => {
  const gr = g.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
  gr.addColorStop(0, 'rgba(255,255,255,0.95)');
  gr.addColorStop(0.35, 'rgba(255,255,255,0.50)');
  gr.addColorStop(0.70, 'rgba(255,255,255,0.14)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, w, h);
};

const paintUbin = (a, b, grout) => (g, w, h) => {
  g.fillStyle = grout; g.fillRect(0, 0, w, h);
  const n = 4, s = w / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    g.fillStyle = (i + j) % 2 ? a : b;
    g.fillRect(i * s + 2, j * s + 2, s - 4, s - 4);
    g.fillStyle = 'rgba(255,255,255,0.10)';
    g.fillRect(i * s + 2, j * s + 2, s - 4, 5);
    g.fillStyle = 'rgba(40,50,55,0.06)';
    g.fillRect(i * s + 2, j * s + s - 8, s - 4, 6);
  }
};

const paintRiak = () => (g, w, h) => {
  g.fillStyle = '#cfe6ec'; g.fillRect(0, 0, w, h);
  for (let k = 0; k < 30; k++) {
    g.strokeStyle = k % 2 ? 'rgba(255,255,255,0.40)' : 'rgba(20,60,80,0.22)';
    g.lineWidth = 1.2;
    const x = (k * 97) % w, y = (k * 61) % h, r = 5 + (k * 37) % 24;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke();
  }
};

const paintPaku = () => (g, w, h) => {
  g.fillStyle = '#b58a5f'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) {
    g.fillStyle = `rgba(90,60,35,${0.03 + (i % 5) * 0.012})`;
    g.beginPath(); g.arc((i * 149) % w, (i * 97) % h, 6 + (i * 37) % 22, 0, Math.PI * 2); g.fill();
  }
  g.fillStyle = '#5a3a1e';
  for (let row = 0; row < 9; row++) {
    let x = 34;
    const y = 34 + row * 38;
    while (x < w - 40) {
      const len = 10 + ((row * 31 + x * 7) % 22);
      g.save();
      g.translate(x, y);
      g.rotate((((row * 13 + x) % 7) - 3) * 0.05);
      g.beginPath();
      g.moveTo(0, 0); g.lineTo(len, -7); g.lineTo(len * 0.7, 0); g.lineTo(len, 7);
      g.closePath(); g.fill();
      g.restore();
      x += len + 14;
    }
  }
  g.strokeStyle = 'rgba(70,45,25,0.5)'; g.lineWidth = 6;
  g.strokeRect(8, 8, w - 16, h - 16);
};

const paintHieroglif = () => (g, w, h) => {
  g.fillStyle = '#d9c39a'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 140; i++) {
    g.fillStyle = `rgba(160,130,80,${0.05 + (i % 4) * 0.02})`;
    g.fillRect(0, (i * 53) % h, w, 2 + (i % 3));
  }
  g.strokeStyle = '#4a3220'; g.fillStyle = '#4a3220'; g.lineWidth = 3;
  const glyph = (x, y, s, k) => {
    const type = k % 7;
    g.save(); g.translate(x, y);
    if (type === 0) { // burung
      g.beginPath(); g.ellipse(0, 0, s * 0.7, s * 0.4, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.moveTo(s * 0.6, -s * 0.2); g.lineTo(s * 1.1, -s * 0.5); g.lineTo(s * 0.7, 0); g.fill();
      g.beginPath();
      g.moveTo(-s * 0.2, s * 0.3); g.lineTo(-s * 0.5, s * 0.9);
      g.moveTo(s * 0.2, s * 0.3); g.lineTo(s * 0.3, s * 0.9);
      g.stroke();
    } else if (type === 1) { // mata
      g.beginPath(); g.ellipse(0, 0, s * 0.8, s * 0.35, 0, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.arc(0, 0, s * 0.16, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.moveTo(-s * 0.3, s * 0.4); g.lineTo(-s * 0.1, s * 0.8); g.stroke();
    } else if (type === 2) { // ankh
      g.beginPath(); g.arc(0, -s * 0.45, s * 0.28, 0, Math.PI * 2); g.stroke();
      g.beginPath();
      g.moveTo(0, -s * 0.2); g.lineTo(0, s * 0.85);
      g.moveTo(-s * 0.45, s * 0.05); g.lineTo(s * 0.45, s * 0.05);
      g.stroke();
    } else if (type === 3) { // air
      for (let q = 0; q < 3; q++) {
        g.beginPath();
        g.moveTo(-s, q * 8 - 8 + Math.sin(-s * 0.35) * 5);
        for (let x2 = -s; x2 <= s; x2 += 2) g.lineTo(x2, q * 8 - 8 + Math.sin(x2 * 0.35) * 5);
        g.stroke();
      }
    } else if (type === 4) { // matahari
      g.beginPath(); g.arc(0, 0, s * 0.4, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.arc(0, 0, s * 0.12, 0, Math.PI * 2); g.fill();
    } else if (type === 5) { // tongkat
      g.beginPath(); g.moveTo(-s * 0.2, s * 0.8); g.lineTo(s * 0.1, -s * 0.8); g.stroke();
      g.beginPath(); g.moveTo(s * 0.1, -s * 0.8); g.lineTo(s * 0.45, -s * 0.5); g.stroke();
    } else { // figur duduk
      g.beginPath(); g.arc(0, -s * 0.5, s * 0.16, 0, Math.PI * 2); g.fill();
      g.beginPath();
      g.moveTo(0, -s * 0.32); g.lineTo(0, s * 0.2); g.lineTo(-s * 0.5, s * 0.5);
      g.moveTo(0, s * 0.2); g.lineTo(s * 0.5, s * 0.45);
      g.stroke();
    }
    g.restore();
  };
  let k = 0;
  for (let row = 0; row < 13; row++) for (let col = 0; col < 6; col++) {
    glyph(50 + col * 74, 56 + row * 52, 14 + (k % 4) * 2, k);
    k++;
  }
  const vg = g.createLinearGradient(0, 0, w, 0);
  vg.addColorStop(0, 'rgba(120,90,50,0.35)');
  vg.addColorStop(0.15, 'rgba(120,90,50,0)');
  vg.addColorStop(0.85, 'rgba(120,90,50,0)');
  vg.addColorStop(1, 'rgba(120,90,50,0.35)');
  g.fillStyle = vg; g.fillRect(0, 0, w, h);
};

const paintApi = () => (g, w, h) => {
  g.clearRect(0, 0, w, h);
  const grd = g.createRadialGradient(w / 2, h * 0.78, 4, w / 2, h * 0.72, h * 0.55);
  grd.addColorStop(0, 'rgba(255,250,220,1)');
  grd.addColorStop(0.22, 'rgba(255,214,120,0.95)');
  grd.addColorStop(0.50, 'rgba(255,140,40,0.75)');
  grd.addColorStop(0.78, 'rgba(220,60,10,0.28)');
  grd.addColorStop(1, 'rgba(120,20,0,0)');
  g.fillStyle = grd;
  g.beginPath();
  g.moveTo(w / 2, 6);
  g.bezierCurveTo(w * 0.85, h * 0.35, w * 0.95, h * 0.68, w / 2, h * 0.98);
  g.bezierCurveTo(w * 0.05, h * 0.68, w * 0.15, h * 0.35, w / 2, 6);
  g.fill();
};

const paintKain = (base) => (g, w, h) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < w; i += 3) {
    g.fillStyle = i % 6 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.06)';
    g.fillRect(0, i, w, 1);
    g.fillRect(i, 0, 1, h);
  }
  for (let i = 0; i < 36; i++) {
    g.fillStyle = `rgba(30,20,10,${0.02 + (i % 4) * 0.012})`;
    g.beginPath(); g.arc((i * 83) % w, (i * 47) % h, 8 + (i * 29) % 24, 0, Math.PI * 2); g.fill();
  }
};

const paintBata = () => (g, w, h) => {
  g.fillStyle = '#9c7a5e'; g.fillRect(0, 0, w, h);
  const bw = 64, bh = 26;
  for (let row = 0; row * bh < h; row++) {
    for (let col = -1; col * bw < w; col++) {
      const x = col * bw + (row % 2 ? bw / 2 : 0), y = row * bh;
      g.fillStyle = (row * 7 + col * 3) % 5 === 0 ? '#8a6a50' : '#a8856a';
      g.fillRect(x + 2, y + 2, bw - 4, bh - 4);
      g.fillStyle = 'rgba(255,240,220,0.07)';
      g.fillRect(x + 2, y + 2, bw - 4, 3);
    }
  }
};

const paintJalan = () => (g, w, h) => {
  g.fillStyle = '#6f665a'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 160; i++) {
    g.fillStyle = i % 3 ? 'rgba(90,80,66,0.22)' : 'rgba(140,130,116,0.16)';
    g.beginPath(); g.arc((i * 197) % w, (i * 101) % h, 4 + (i * 31) % 22, 0, Math.PI * 2); g.fill();
  }
  g.strokeStyle = 'rgba(40,34,28,0.45)'; g.lineWidth = 1.5;
  for (let i = 0; i < 22; i++) {
    let x = (i * 173) % w, y = (i * 71) % h;
    g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 5; k++) { x += ((i + k) % 3 - 1) * 18; y += 9 + (k * 7) % 12; g.lineTo(x, y); }
    g.stroke();
  }
};

const paintLangit = () => (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, '#b9b2a4');
  gr.addColorStop(0.55, '#c6bfb0');
  gr.addColorStop(1, '#d8d2c4');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
};

const paintCatur = () => (g, w, h) => {
  const n = 8, s = w / n, m = h / 4;
  for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) {
    g.fillStyle = (i + j) % 2 ? '#e8e0d2' : '#c9bfae';
    g.fillRect(i * s, j * m, s, m);
    g.fillStyle = 'rgba(120,100,80,0.08)';
    g.fillRect(i * s, j * m + (i * 7 + j * 13) % m, s, 2);
  }
};

const paintKapur = () => (g, w, h) => {
  g.fillStyle = '#22282a'; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(230,235,230,0.28)'; g.lineWidth = 2;
  for (let i = 0; i < 14; i++) {
    g.beginPath();
    g.moveTo(30 + (i * 61) % 380, 30 + (i * 43) % 190);
    g.lineTo(60 + (i * 61) % 380, 40 + (i * 43) % 190);
    g.stroke();
  }
  g.strokeStyle = 'rgba(230,235,230,0.45)'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(40, 210); g.lineTo(470, 210); g.stroke();
  for (let i = 0; i < 8; i++) {
    const bh = 20 + ((i * 37) % 70);
    g.strokeRect(60 + i * 48, 210 - bh, 30, bh);
  }
};

// ---------------------------------------------------------------- fisika prahitung
// A: laju waktu hero (slow-motion) di sekitar tumbukan
const heroRate = (t) =>
  t < 1.4 ? 1
  : t < 2.2 ? 1 - 0.75 * (t - 1.4) / 0.8
  : t < 2.6 ? 0.25
  : t < 3.2 ? 0.25 + 0.75 * (t - 2.6) / 0.6
  : 1;

const TAU = new Float32Array(NF); // waktu hero terakumulasi per frame
for (let i = 1; i < NF; i++) TAU[i] = TAU[i - 1] + heroRate((i - 0.5) * FDT) * FDT;

const N_FALL = 242;
const T_IMPACT = 0.9 + N_FALL / 240; // 1,9083 (waktu hero saat menyentuh air)

// jatuh sabun 5,0 m: Euler semi-implisit dt=1/240, g=9,81
const FALL = new Float32Array(N_FALL + 1);
for (let k = 0; k <= N_FALL; k++) FALL[k] = 5.9 - G * SUB * SUB * (k * (k + 1)) / 2;

const SOAP_Y = new Float32Array(NF);
for (let i = 0; i < NF; i++) {
  const tau = TAU[i];
  if (tau < 0.9) SOAP_Y[i] = 5.9;
  else {
    const k = (tau - 0.9) * 240;
    const k0 = Math.min(N_FALL, Math.floor(k));
    const k1 = Math.min(N_FALL, k0 + 1);
    const u = Math.min(1, k - k0);
    let y = lerp(FALL[k0], FALL[k1], u);
    if (y < 0.9) y = 0.9 - 0.22 * clamp01((tau - T_IMPACT) / 0.8);
    SOAP_Y[i] = y;
  }
}

// A: percikan mahkota (96 tetes), parabola pra-hitung per frame
const NA = Math.ceil(10.44 * FPS) + 1;
const SPLASH = (() => {
  const n = 96;
  const pos = new Float32Array(n * NA * 3);
  const scl = new Float32Array(n * NA);
  const r = rng(7041);
  for (let i = 0; i < n; i++) {
    const v = 2.4 + r() * 1.8;
    const ang = (35 + r() * 40) * Math.PI / 180;
    const az = r() * Math.PI * 2;
    const t0 = T_IMPACT + r() * 0.09;
    const life = 0.35 + r() * 0.45;
    const vx = Math.cos(ang) * v * Math.cos(az);
    const vz = Math.cos(ang) * v * Math.sin(az);
    const vy = Math.sin(ang) * v;
    const rad = 0.10 + r() * 0.08;
    for (let f = 0; f < NA; f++) {
      const age = TAU[f] - t0;
      const o = (i * NA + f) * 3;
      const os = i * NA + f;
      if (age <= 0 || age >= life) {
        pos[o] = 0; pos[o + 1] = 0.9; pos[o + 2] = 0;
        scl[os] = 0;
      } else {
        pos[o] = vx * age;
        pos[o + 1] = 0.9 + vy * age - 0.5 * G * age * age;
        pos[o + 2] = vz * age;
        scl[os] = rad * Math.sqrt(1 - age / life);
      }
    }
  }
  return { n, pos, scl };
})();

// B: proyektil pasta (151 langkah = 0,6292 dtk, mendarat t=16,00)
const PASTA = (() => {
  const p = new Float32Array(NF * 3);
  const t0 = 15.37, dur = 151 / 240;
  const x0 = 119.5, y0 = 2.30, z0 = 0.4, vx = 1.2, vy = 1.0;
  for (let i = 0; i < NF; i++) {
    const age = Math.min(dur, Math.max(0, i * FDT - t0));
    p[i * 3] = x0 + vx * age;
    p[i * 3 + 1] = Math.max(1.0, y0 + vy * age - 0.5 * G * age * age);
    p[i * 3 + 2] = z0;
  }
  return { p, f0: Math.round(t0 * FPS), f1: Math.round((t0 + dur) * FPS) };
})();

// C: tetes minyak (119 langkah = 0,4958 dtk, mulai t=32,00)
const OIL = (() => {
  const p = new Float32Array(NF * 3);
  const t0 = 32.0, dur = 119 / 240;
  for (let i = 0; i < NF; i++) {
    const age = Math.min(dur, Math.max(0, i * FDT - t0));
    const k = age * 240;
    p[i * 3] = 243.2;
    p[i * 3 + 1] = Math.max(0.7, 1.9 - G * SUB * SUB * k * (k + 1) / 2);
    p[i * 3 + 2] = 1.4;
  }
  return { p, f0: Math.round(t0 * FPS), f1: Math.round((t0 + dur) * FPS) };
})();

// ---------------------------------------------------------------- scene
export function buildScene() {
  const group = new THREE.Group();
  const R = {};

  const CAM = {
    A: [
      [0.00, 0, 1.0, 9.5, 0, 4.2, 0],
      [0.90, 0, 1.2, 8.8, 0, 4.6, 0],
      [1.60, 0, 2.6, 6.5, 0, 3.4, 0],
      [2.20, 0, 3.4, 4.2, 0, 1.2, 0],
      [3.00, 0, 2.2, 5.5, 0, 1.0, 0],
      [8.00, 2.5, 1.8, 6.5, 0, 1.0, 0],
      [10.44, 0, 3.0, 2.0, 0, 3.5, 0],
    ],
    B: [
      [10.44, 120, 3.2, 12.0, 120, 1.6, 0],
      [14.00, 120.4, 2.6, 9.0, 120.2, 1.5, 0],
      [16.00, 120.6, 2.2, 6.6, 120.4, 1.4, 0],
      [19.00, 120.2, 2.0, 6.0, 119.6, 1.4, 0.6],
      [23.80, 119.2, 1.9, 5.2, 119.0, 1.5, 0.9],
    ],
    C: [
      [23.80, 235.6, 2.4, 7.0, 236.8, 2.0, 0],
      [28.00, 238.0, 2.2, 6.4, 238.6, 1.6, 0],
      [31.50, 240.5, 2.0, 6.2, 241.5, 1.4, 0],
      [34.00, 242.6, 1.8, 5.8, 243.4, 1.2, 0.2],
      [35.60, 243.8, 1.7, 5.4, 244.2, 1.1, 0.4],
      [37.12, 245.2, 2.2, 6.0, 244.2, 1.6, 0.4],
    ],
  };
  R.CAM = CAM;

  const rA = rng(1101), rB = rng(2202);
  const softTex = canvasTex(128, 128, paintSoft());

  // ============================== A : bak porselen ==============================
  const gA = new THREE.Group();
  group.add(gA);
  gA.add(new THREE.HemisphereLight(0xeaf6ff, 0x1e3a44, 1.25));
  const lightA = new THREE.DirectionalLight(0xfff2dd, 1.7);
  lightA.position.set(4, 12, 8);
  gA.add(lightA);

  const porcelain = new THREE.MeshStandardMaterial({ color: 0xf3efe6, roughness: 0.25, metalness: 0.04, side: THREE.DoubleSide });
  const basin = new THREE.Mesh(lathe([[4.6, -0.7], [5.2, -0.6], [6.4, 0], [6.9, 1.0], [7.0, 2.2], [7.2, 2.35]], 56), porcelain);
  gA.add(basin);

  const rimA = new THREE.Mesh(
    new THREE.TorusGeometry(7.05, 0.14, 8, 64),
    new THREE.MeshStandardMaterial({ color: 0xf7f4ec, roughness: 0.2, transparent: true, opacity: 0.5 })
  );
  rimA.rotation.x = Math.PI / 2;
  rimA.position.y = 2.3;
  gA.add(rimA);

  const waterTex = canvasTex(256, 256, paintRiak(), { rx: 3, ry: 3 });
  waterTex.wrapS = waterTex.wrapT = THREE.RepeatWrapping;
  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(13, 13),
    new THREE.MeshStandardMaterial({
      color: 0x2a6f8f, metalness: 0.6, roughness: 0.15, map: waterTex,
      transparent: true, opacity: 0.96, emissive: 0x0d3440, emissiveIntensity: 0.6,
    })
  );
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.9;
  gA.add(water);
  R.waterTex = waterTex;

  // hero: sabun batang
  const soapG = new THREE.Group();
  const soap = new THREE.Mesh(
    new RoundedBoxGeometry(2.2, 1.1, 0.9, 4, 0.4),
    new THREE.MeshStandardMaterial({ color: 0xffb347, roughness: 0.32, metalness: 0.02, emissive: 0x7a3a08, emissiveIntensity: 0.45 })
  );
  const soapBand = new THREE.Mesh(
    new RoundedBoxGeometry(2.26, 0.36, 0.96, 3, 0.15),
    new THREE.MeshStandardMaterial({ color: 0xff7a59, roughness: 0.28, emissive: 0x5a1a08, emissiveIntensity: 0.4 })
  );
  soapG.add(soap, soapBand);
  soapG.position.set(0, 5.9, 0);
  gA.add(soapG);
  R.soapG = soapG;
  R.soap = soap;

  const thread = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.012, 1, 4),
    new THREE.MeshBasicMaterial({ color: 0xe8e2d2 })
  );
  gA.add(thread);
  R.thread = thread;

  // dinding ubin belakang
  const wallTexA = canvasTex(256, 256, paintUbin('#e7eef0', '#dbe6e9', '#c6d2d6'), { rx: 7, ry: 4 });
  wallTexA.wrapS = wallTexA.wrapT = THREE.RepeatWrapping;
  const wallA = new THREE.Mesh(
    new THREE.PlaneGeometry(44, 18),
    new THREE.MeshStandardMaterial({ map: wallTexA, color: 0xdfe9ec, roughness: 0.9 })
  );
  wallA.position.set(0, 6, -7.5);
  gA.add(wallA);

  // tanaman lathe (lapis belakang, warna pucat)
  const plantMat = new THREE.MeshStandardMaterial({ color: 0x8fae9a, roughness: 0.85 });
  const potMat = new THREE.MeshStandardMaterial({ color: 0xcfd8d6, roughness: 0.6 });
  for (const [px, py, pz, sc] of [[-5.2, 2.2, -5.6, 1.1], [5.6, 2.2, -5.9, 0.9]]) {
    const pl = new THREE.Group();
    pl.add(new THREE.Mesh(lathe([[0.35, 0], [0.55, 0.3], [0.6, 0.75], [0.45, 0.8]], 14), potMat));
    for (let i = 0; i < 5; i++) {
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.5 + i * 0.18, 5), plantMat);
      const a = (i / 5) * Math.PI * 2;
      leaf.position.set(Math.cos(a) * 0.28, 1.2 + i * 0.1, Math.sin(a) * 0.28);
      leaf.rotation.set(Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5);
      pl.add(leaf);
    }
    pl.position.set(px, py, pz);
    pl.scale.setScalar(sc);
    gA.add(pl);
  }

  // uap (lapis depan)
  R.steamA = [];
  for (let i = 0; i < 12; i++) {
    const m = new THREE.SpriteMaterial({
      map: softTex, color: 0xffffff, transparent: true, opacity: 0.16,
      depthWrite: false, blending: THREE.AdditiveBlending,
    });
    const s = new THREE.Sprite(m);
    s.position.set(-4 + rA() * 8, 1.2 + rA() * 3.6, 3.6 + rA() * 1.2);
    s.scale.setScalar(1.4 + rA() * 2.2);
    gA.add(s);
    R.steamA.push({ s, y: s.position.y, ph: rA() * 6.283, sp: 0.15 + rA() * 0.2, sc: s.scale.x });
  }

  // rim bak blur di depan
  const rimBlur = new THREE.Mesh(
    new THREE.TorusGeometry(6.0, 0.35, 8, 40, Math.PI * 0.8),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.14, depthWrite: false })
  );
  rimBlur.rotation.x = -Math.PI / 2;
  rimBlur.rotation.z = 0.6;
  rimBlur.position.set(0, 2.0, 4.0);
  gA.add(rimBlur);

  // cincin riak
  R.rings = [0.6, 1.2, 1.9].map((r0) => {
    const m = new THREE.Mesh(
      new THREE.TorusGeometry(r0, 0.035, 6, 48),
      new THREE.MeshBasicMaterial({ color: 0xbfe8f2, transparent: true, opacity: 0.55 })
    );
    m.rotation.x = Math.PI / 2;
    m.position.y = 0.905;
    m.scale.setScalar(0.001);
    m.visible = false;
    gA.add(m);
    return m;
  });

  // percikan mahkota (instanced, dinamis)
  const splash = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(1, 0),
    new THREE.MeshStandardMaterial({
      color: 0xd9f2ff, roughness: 0.15, metalness: 0.2, transparent: true,
      opacity: 0.85, emissive: 0x2a5a70, emissiveIntensity: 0.5,
    }),
    SPLASH.n
  );
  splash.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  splash.frustumCulled = false;
  gA.add(splash);
  R.splash = splash;

  // ============================== B : bengkel Babilonia ==============================
  const gB = new THREE.Group();
  group.add(gB);
  gB.add(new THREE.HemisphereLight(0xffd8b0, 0x3a1a0c, 1.0));
  const lightB = new THREE.PointLight(0xff8a3a, 45, 30, 2);
  lightB.position.set(120, 3.0, 1.5);
  gB.add(lightB);

  const floorB = new THREE.Mesh(
    new THREE.PlaneGeometry(30, 16),
    new THREE.MeshStandardMaterial({ color: 0x8a7458, roughness: 0.95 })
  );
  floorB.rotation.x = -Math.PI / 2;
  floorB.position.set(120, 0, 0);
  gB.add(floorB);

  // kuali perunggu
  const bronze = new THREE.MeshStandardMaterial({ color: 0x7a4a22, roughness: 0.45, metalness: 0.5, side: THREE.DoubleSide });
  const pot = new THREE.Mesh(lathe([[0.95, 0.25], [1.25, 0.5], [1.38, 0.9], [1.4, 1.3], [1.5, 1.6]], 40), bronze);
  pot.position.set(120, 0, 0);
  gB.add(pot);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.4;
    const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.26, 0), new THREE.MeshStandardMaterial({ color: 0x6a5a4a, roughness: 0.9 }));
    stone.position.set(120 + Math.cos(a) * 1.15, 0.2, Math.sin(a) * 1.15);
    gB.add(stone);
  }

  // bara
  const emberMat = new THREE.MeshStandardMaterial({ color: 0xff5a1e, emissive: 0xff3a08, emissiveIntensity: 2.0, roughness: 0.6 });
  const embers = new Kit().def('ember', new THREE.IcosahedronGeometry(0.11, 0), emberMat);
  for (let i = 0; i < 60; i++) {
    embers.add('ember', place(
      120 + (rB() - 0.5) * 1.9, 0.2 + rB() * 0.28, (rB() - 0.5) * 1.9,
      rB() * 6.28, 0.5 + rB() * 0.9, 0.5 + rB() * 0.9, 0.5 + rB() * 0.9
    ));
  }
  embers.build(gB);
  R.emberMat = emberMat;

  // lidah api
  const apiTex = canvasTex(128, 256, paintApi());
  R.flames = [];
  for (let i = 0; i < 8; i++) {
    const m = new THREE.SpriteMaterial({
      map: apiTex, color: 0xffffff, transparent: true, opacity: 0.85,
      depthWrite: false, blending: THREE.AdditiveBlending,
    });
    const s = new THREE.Sprite(m);
    const a = (i / 8) * Math.PI * 2;
    s.position.set(120 + Math.cos(a) * (0.2 + rB() * 0.9), 0.55 + rB() * 0.25, Math.sin(a) * (0.2 + rB() * 0.9));
    s.scale.set(0.55 + rB() * 0.35, 0.9 + rB() * 0.5, 1);
    gB.add(s);
    R.flames.push({ s, ph: rB() * 6.283, baseY: s.scale.y, baseX: s.scale.x });
  }

  // figur pengaduk
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xb07a4a, roughness: 0.7 });
  const robeMat = new THREE.MeshStandardMaterial({ color: 0xa8895a, roughness: 0.9 });
  const figB = new THREE.Group();
  const torsoB = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.8, 4, 10), robeMat);
  torsoB.position.y = 1.15;
  const headB = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 12), skinMat);
  headB.position.y = 1.92;
  figB.add(torsoB, headB);
  const armB = new THREE.Group();
  armB.position.set(0.3, 1.6, 0.1);
  const upperB = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.85, 8), robeMat);
  upperB.position.set(0, -0.35, 0.28);
  upperB.rotation.x = 0.9;
  const paddle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.045, 1.9, 6),
    new THREE.MeshStandardMaterial({ color: 0x6b4a2e, roughness: 0.8 })
  );
  paddle.position.set(0, -0.9, 1.0);
  paddle.rotation.x = 0.9;
  armB.add(upperB, paddle);
  figB.add(armB);
  figB.position.set(121.8, 0, 1.2);
  figB.rotation.y = -2.1;
  gB.add(figB);
  R.armB = armB;

  // tablet tanah liat + meja
  const tabletTex = canvasTex(512, 384, paintPaku());
  const tableB = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.3, 1.4), new THREE.MeshStandardMaterial({ color: 0x9a8064, roughness: 0.9 }));
  tableB.position.set(118.6, 0.65, 1.4);
  gB.add(tableB);
  const tablet = new THREE.Mesh(
    new RoundedBoxGeometry(1.6, 0.25, 1.2, 3, 0.08),
    new THREE.MeshStandardMaterial({ map: tabletTex, roughness: 0.85 })
  );
  tablet.position.set(118.6, 1.42, 1.4);
  tablet.rotation.set(0.2, -0.3, 0.06);
  gB.add(tablet);

  // kendi
  const jugMat = new THREE.MeshStandardMaterial({ color: 0xb5714a, roughness: 0.7 });
  const jug = new THREE.Mesh(lathe([[0.0, 0], [0.35, 0.05], [0.45, 0.4], [0.3, 0.8], [0.2, 1.0], [0.26, 1.1]], 18), jugMat);
  jug.position.set(118.0, 0, -1.6);
  gB.add(jug);

  // karung
  const sackMat = new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, paintKain('#8a7a5a')), roughness: 0.95 });
  const sack = new THREE.Mesh(new THREE.SphereGeometry(0.75, 16, 12), sackMat);
  sack.scale.set(1, 0.9, 0.85);
  sack.position.set(122.5, 0.7, -1.2);
  gB.add(sack);

  // dinding bata lumpur
  const brickTex = canvasTex(256, 256, paintBata(), { rx: 8, ry: 3 });
  brickTex.wrapS = brickTex.wrapT = THREE.RepeatWrapping;
  const wallB = new THREE.Mesh(
    new THREE.PlaneGeometry(30, 12),
    new THREE.MeshStandardMaterial({ map: brickTex, color: 0xb08a6a, roughness: 0.95 })
  );
  wallB.position.set(120, 5, -4.5);
  gB.add(wallB);

  // asap (lapis depan)
  R.smokeB = [];
  for (let i = 0; i < 24; i++) {
    const m = new THREE.SpriteMaterial({
      map: softTex, color: 0x9a8a7a, transparent: true, opacity: 0.12 + rB() * 0.12, depthWrite: false,
    });
    const s = new THREE.Sprite(m);
    s.position.set(119 + rB() * 4, 1.2 + rB() * 3.2, 2.6 + rB() * 1.2);
    s.scale.setScalar(1.2 + rB() * 2.0);
    gB.add(s);
    R.smokeB.push({ s, y: s.position.y, ph: rB() * 6.283, sc: s.scale.x });
  }

  // gumpalan pasta
  const pasta = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 14, 10),
    new THREE.MeshStandardMaterial({ color: 0xd9b26a, roughness: 0.6 })
  );
  pasta.visible = false;
  gB.add(pasta);
  R.pasta = pasta;

  // ============================== C : Mesir & Romawi ==============================
  const gC = new THREE.Group();
  group.add(gC);
  gC.add(new THREE.HemisphereLight(0xfff0d0, 0x2a3a3a, 1.15));
  const lightC = new THREE.DirectionalLight(0xffe2b0, 1.6);
  lightC.position.set(250, 9, 6);
  gC.add(lightC);

  const floorC = new THREE.Mesh(
    new THREE.PlaneGeometry(34, 16),
    new THREE.MeshStandardMaterial({ color: 0xc8b294, roughness: 0.95 })
  );
  floorC.rotation.x = -Math.PI / 2;
  floorC.position.set(241, 0, 0);
  gC.add(floorC);

  // papirus melengkung
  const papGeo = new THREE.PlaneGeometry(3.2, 4.2, 12, 16);
  {
    const pa = papGeo.attributes.position;
    for (let i = 0; i < pa.count; i++) {
      const x = pa.getX(i), y = pa.getY(i);
      pa.setZ(i, 0.10 * (x / 1.6) * (x / 1.6) + 0.02 * Math.sin(y * 2.1));
    }
    papGeo.computeVertexNormals();
  }
  const papyrus = new THREE.Mesh(
    papGeo,
    new THREE.MeshStandardMaterial({ map: canvasTex(512, 768, paintHieroglif()), color: 0xd9c39a, roughness: 0.9, side: THREE.DoubleSide })
  );
  papyrus.position.set(236.5, 2.4, -1.5);
  gC.add(papyrus);
  const rodMat = new THREE.MeshStandardMaterial({ color: 0x8a6a3a, roughness: 0.8 });
  for (const ry of [0.25, 4.55]) {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 3.6, 8), rodMat);
    rod.rotation.z = Math.PI / 2;
    rod.position.set(236.5, ry, -1.35);
    gC.add(rod);
  }

  // meja batu + skrol
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xcbbfa8, roughness: 0.8 });
  const tableC = new THREE.Mesh(new RoundedBoxGeometry(2.4, 0.8, 1.4, 2, 0.08), stoneMat);
  tableC.position.set(237.2, 0.4, 1.0);
  gC.add(tableC);
  const scroll = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 1.1, 12),
    new THREE.MeshStandardMaterial({ color: 0xe6d6b0, roughness: 0.9 })
  );
  scroll.rotation.z = Math.PI / 2;
  scroll.position.set(237.2, 0.9, 1.0);
  gC.add(scroll);

  // kolam
  const poolTex = canvasTex(256, 256, paintRiak(), { rx: 2, ry: 2 });
  poolTex.wrapS = poolTex.wrapT = THREE.RepeatWrapping;
  const poolBase = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.35, 5.4), stoneMat);
  poolBase.position.set(243, 0.175, 0);
  gC.add(poolBase);
  const pool = new THREE.Mesh(
    new THREE.PlaneGeometry(8, 5),
    new THREE.MeshStandardMaterial({
      color: 0x3f8fa8, metalness: 0.45, roughness: 0.18, map: poolTex,
      transparent: true, opacity: 0.95, emissive: 0x0c2a34, emissiveIntensity: 0.5,
    })
  );
  pool.rotation.x = -Math.PI / 2;
  pool.position.set(243, 0.36, 0);
  gC.add(pool);
  R.poolTex = poolTex;

const marble = new THREE.MeshStandardMaterial({ color: 0xe8e4dc, roughness: 0.48, metalness: 0.04 });
const colPts = [[0.6,0],[0.55,0.25],[0.45,0.5],[0.42,4.4],[0.55,4.75],[0.62,5.0],[0.6,5.15]].map(([x,y]) => new THREE.Vector2(x, y));
const colGeo = new THREE.LatheGeometry(colPts, 24);
for (let i = 0; i < 6; i++) {
  const col = new THREE.Mesh(colGeo, marble);
  col.position.set(241 + i * 1.0, 0, -2);
  col.castShadow = true;
  col.receiveShadow = true;
  gC.add(col);
}

const p2Tex = (tex, rx = 1, ry = 1) => {
  if (typeof tex === 'function') tex = canvasTex(256, 256, tex);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
};

const p2TextTex = (text, fg = '#d8d2c4', bg = '#5c5045', w = 256, h = 128) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const x = c.getContext('2d');
  x.fillStyle = bg;
  x.fillRect(0, 0, w, h);
  x.fillStyle = fg;
  x.font = 'bold 32px sans-serif';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(text, w / 2, h / 2);
  const t = new THREE.CanvasTexture(c);
  if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4a24a, metalness: 0.8, roughness: 0.25 });
const bottlePts = [[0.16,0],[0.2,0.05],[0.18,0.5],[0.12,0.62],[0.08,0.7],[0.1,0.78]].map(([x,y]) => new THREE.Vector2(x, y));
const oilBottle = new THREE.Mesh(new THREE.LatheGeometry(bottlePts, 20), goldMat);
oilBottle.position.set(243.2, 0.9, 1.4);
gC.add(oilBottle);

const funnel = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.25, 16, 1, true), goldMat);
funnel.position.set(243.2, 1.9, 1.4);
funnel.rotation.x = Math.PI;
gC.add(funnel);

const oilDrop = new THREE.Mesh(
  new THREE.SphereGeometry(0.05, 12, 8),
  new THREE.MeshStandardMaterial({ color: 0xd4a24a, emissive: 0x5a3a10, metalness: 0.6, roughness: 0.2 })
);
oilDrop.position.set(243.2, 1.9, 1.4);
gC.add(oilDrop);
R.oilDrop = oilDrop;

const strigilFig = new THREE.Group();
strigilFig.position.set(243.6, 0, 0.8);
gC.add(strigilFig);
const skinMatC = new THREE.MeshStandardMaterial({ color: 0xc9a47a, roughness: 0.8 });
const bronzeMat = new THREE.MeshStandardMaterial({ color: 0x9c7a3a, metalness: 0.8, roughness: 0.3 });
const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.9, 12), skinMatC);
torso.position.y = 0.9;
strigilFig.add(torso);
const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 8), skinMatC);
head.position.y = 1.5;
strigilFig.add(head);
const armC = new THREE.Group();
armC.position.set(0.18, 1.25, 0);
strigilFig.add(armC);
const armMeshC = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.6, 8), skinMatC);
armMeshC.position.y = -0.3;
armC.add(armMeshC);
const strigil = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.025, 8, 16, Math.PI * 1.2), bronzeMat);
strigil.position.set(0, -0.62, 0);
strigil.rotation.z = -0.6;
armC.add(strigil);
R.armC = armC;

const curtainTex = p2Tex(paintKain('#d9c39a'), 3, 1);
const curtain = new THREE.Mesh(
  new THREE.PlaneGeometry(3.2, 5),
  new THREE.MeshStandardMaterial({ map: curtainTex, color: 0xd9c39a, roughness: 0.9, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
);
curtain.position.set(247.2, 2.5, 3);
gC.add(curtain);

const p2PickArr = (obj, names) => {
  if (!obj) return null;
  for (const n of names) {
    const v = obj[n];
    if (v && typeof v.length === 'number') return v;
  }
  if (typeof obj.length === 'number') return obj;
  return null;
};

const SPLASH_X = p2PickArr(SPLASH, ['x', 'px', 'posX', 'sx']);
const SPLASH_Y = p2PickArr(SPLASH, ['y', 'py', 'posY', 'sy']);
const SPLASH_Z = p2PickArr(SPLASH, ['z', 'pz', 'posZ', 'sz']);
const SPLASH_VX = p2PickArr(SPLASH, ['vx', 'dx', 'velX', 'velocityX']);
const SPLASH_VY = p2PickArr(SPLASH, ['vy', 'dy', 'velY', 'velocityY']);
const SPLASH_VZ = p2PickArr(SPLASH, ['vz', 'dz', 'velZ', 'velocityZ']);

const OIL_Y = p2PickArr(OIL, ['y', 'py', 'posY', 'sy']);
const PASTA_X = p2PickArr(PASTA, ['x', 'px', 'posX']);
const PASTA_Y = p2PickArr(PASTA, ['y', 'py', 'posY']);
const PASTA_Z = p2PickArr(PASTA, ['z', 'pz', 'posZ']);

const D_POUR = (() => {
  const n = 114;
  const dt = 1 / 240;
  const g = 9.81;
  const x = new Float32Array(n);
  const y = new Float32Array(n);
  const z = new Float32Array(n);
  let px = 361.30;
  let py = 1.10;
  let pz = 1.40;
  let vx = 0.60;
  let vy = 0;
  let vz = 0.02;
  for (let i = 0; i < n; i++) {
    vy -= g * dt;
    px += vx * dt;
    py += vy * dt;
    pz += vz * dt;
    x[i] = px;
    y[i] = py;
    z[i] = pz;
  }
  return { x, y, z, n };
})();

const D_GERM = (() => {
  const count = 240;
  const fps = 30;
  const dur = 8;
  const frames = dur * fps;
  const pos = new Float32Array(count * frames * 3);
  const scl = new Float32Array(count * frames);
  const r = rng(3602);
  const p = [];
  for (let i = 0; i < count; i++) {
    p.push({
      x: 360 + (r() - 0.5) * 10,
      y: 0.05 + r() * 1.6,
      z: (r() - 0.5) * 5,
      vx: (r() - 0.5) * 0.35,
      vy: (r() - 0.5) * 0.18,
      vz: (r() - 0.5) * 0.35,
      ph: r() * Math.PI * 2,
      amp: 0.15 + r() * 0.35,
      s: 0.02 + r() * 0.03
    });
  }
  for (let f = 0; f < frames; f++) {
    const tt = f / fps;
    for (let i = 0; i < count; i++) {
      const q = p[i];
      let xx = q.x + q.vx * tt + q.amp * Math.sin(tt * 1.7 + q.ph);
      let yy = q.y + q.vy * tt + 0.08 * Math.sin(tt * 2.1 + q.ph * 1.3);
      let zz = q.z + q.vz * tt + 0.1 * Math.cos(tt * 1.3 + q.ph);
      xx = ((xx - 354) % 12 + 12) % 12 + 354;
      zz = ((zz + 2.5) % 5 + 5) % 5 - 2.5;
      yy = ((yy % 1.8) + 1.8) % 1.8 + 0.02;
      const k = i * frames + f;
      pos[k * 3] = xx;
      pos[k * 3 + 1] = yy;
      pos[k * 3 + 2] = zz;
      scl[k] = q.s;
    }
  }
  return { count, frames, pos, scl };
})();

const F_DRIP_Y = (() => {
  const n = 85;
  const dt = 1 / 240;
  const g = 9.81;
  const y = new Float32Array(n);
  let py = 1.42;
  let vy = 0;
  for (let i = 0; i < n; i++) {
    vy -= g * dt;
    py += vy * dt;
    y[i] = py;
  }
  return y;
})();

const F_FOAM = (() => {
  const count = 320;
  const fps = 30;
  const dur = 12;
  const frames = dur * fps;
  const pos = new Float32Array(count * frames * 3);
  const scl = new Float32Array(count * frames);
  const r = rng(6002);
  const b = [];
  for (let i = 0; i < count; i++) {
    const hand = i % 2 === 0 ? -1 : 1;
    b.push({
      bx: 600 + hand * 0.10 + (r() - 0.5) * 0.16,
      by: 1.05 + (r() - 0.5) * 0.10,
      bz: 0.45 + (r() - 0.5) * 0.08,
      life: 0.6 + r() * 0.8,
      ph: r() * dur,
      maxR: 0.006 + r() * 0.018,
      dx: (r() - 0.5) * 0.04,
      dy: (r() - 0.5) * 0.04,
      dz: (r() - 0.5) * 0.04,
      wob: r() * Math.PI * 2
    });
  }
  for (let f = 0; f < frames; f++) {
    const tt = f / fps;
    for (let i = 0; i < count; i++) {
      const q = b[i];
      const age = ((tt + q.ph) % q.life + q.life) % q.life;
      let s = Math.min(q.maxR, 0.006 + 0.08 * age);
      if (age > q.life - 0.08) s *= Math.max(0, 1 - (age - (q.life - 0.08)) / 0.08);
      const k = i * frames + f;
      pos[k * 3] = q.bx + q.dx * age + 0.012 * Math.sin(age * 9 + q.wob);
      pos[k * 3 + 1] = q.by + q.dy * age + 0.010 * Math.cos(age * 7 + q.wob);
      pos[k * 3 + 2] = q.bz + q.dz * age;
      scl[k] = s;
    }
  }
  return { count, frames, pos, scl };
})();

const instDummy = new THREE.Object3D();
const rDScene = rng(3605);
const rEScene = rng(4805);
const rFScene = rng(6005);

const gD = new THREE.Group();
group.add(gD);
const gE = new THREE.Group();
group.add(gE);
const gF = new THREE.Group();
group.add(gF);

const dFloorTex = p2Tex(paintJalan(), 8, 2);
const dFloor = new THREE.Mesh(
  new THREE.PlaneGeometry(34, 7),
  new THREE.MeshStandardMaterial({ map: dFloorTex, color: 0x9a9184, roughness: 0.95 })
);
dFloor.rotation.x = -Math.PI / 2;
dFloor.position.set(360, 0.01, 0);
gD.add(dFloor);
const groundD = new THREE.Mesh(new THREE.PlaneGeometry(220, 140), new THREE.MeshStandardMaterial({ color: 0x8a8175, roughness: 1 }));
groundD.rotation.x = -Math.PI/2;
groundD.position.set(360, -0.02, 0);
groundD.receiveShadow = true;
gD.add(groundD);

const houseMat = new THREE.MeshStandardMaterial({ map: p2Tex(paintKain('#7c6f5e'), 2, 1), color: 0x9a8e7b, roughness: 0.9 });
const roofMat = new THREE.MeshStandardMaterial({ color: 0x5a4f43, roughness: 1 });
const winMat = new THREE.MeshStandardMaterial({ color: 0x1a1410, emissive: 0x3a2f22, emissiveIntensity: 0.5, roughness: 0.8 });

for (let i = 0; i < 5; i++) {
  const w = 2.4 + rDScene() * 0.8;
  const h = 2.2 + rDScene() * 1.4;
  const d = 1.8 + rDScene() * 0.8;
  const hx = 347 + i * 2.2;
  const hz = -5 + (i % 2) * 0.8;
  const house = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), houseMat);
  house.position.set(hx, h / 2, hz);
  house.rotation.z = (rDScene() - 0.5) * 0.08;
  gD.add(house);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(w * 0.75, 0.9, 4), roofMat);
  roof.position.set(hx, h + 0.4, hz);
  roof.rotation.y = Math.PI / 4;
  gD.add(roof);
  const win = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.7), winMat);
  win.position.set(hx, h * 0.55, hz + d / 2 + 0.01);
  gD.add(win);
}

for (let i = 0; i < 4; i++) {
  const w = 2.2 + rDScene() * 0.9;
  const h = 2.4 + rDScene() * 1.2;
  const hx = 364 + i * 2.0;
  const hz = -4.5 + (i % 2) * 0.5;
  const house = new THREE.Mesh(new THREE.BoxGeometry(w, h, 2.0), houseMat);
  house.position.set(hx, h / 2, hz);
  house.rotation.z = (rDScene() - 0.5) * 0.08;
  gD.add(house);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(w * 0.7, 0.8, 4), roofMat);
  roof.position.set(hx, h + 0.35, hz);
  roof.rotation.y = Math.PI / 4;
  gD.add(roof);
}

const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 3.2, 14), new THREE.MeshStandardMaterial({ color: 0x5c5045, roughness: 0.9 }));
tower.position.set(368, 1.6, -3);
gD.add(tower);
for (let i = 0; i < 5; i++) {
  const step = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.12, 0.35), roofMat);
  step.position.set(367.2, 0.25 + i * 0.28, -3 + i * 0.18);
  gD.add(step);
}

const well = new THREE.Group();
well.position.set(365, 0, 0.8);
gD.add(well);
const wellBody = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.8, 1.0, 16), new THREE.MeshStandardMaterial({ color: 0x6f665a, roughness: 1 }));
wellBody.position.y = 0.5;
well.add(wellBody);
const wellRoof = new THREE.Mesh(new THREE.ConeGeometry(0.9, 0.5, 4), roofMat);
wellRoof.position.y = 1.25;
wellRoof.rotation.y = Math.PI / 4;
well.add(wellRoof);

const clothMat = new THREE.MeshStandardMaterial({ map: p2Tex(paintKain('#8a7b66'), 1, 1), color: 0xa89a84, roughness: 1 });
for (let i = 0; i < 5; i++) {
  const cloth = new THREE.Mesh(new THREE.BoxGeometry(1.2 + rDScene() * 0.5, 0.12, 0.8), clothMat);
  cloth.position.set(358 + rDScene() * 1.5, 0.08 + i * 0.09, 0.3 + rDScene() * 0.8);
  cloth.rotation.y = rDScene() * 0.6;
  gD.add(cloth);
}

const bucketMat = new THREE.MeshStandardMaterial({ color: 0x6b4a2e, roughness: 0.7, metalness: 0.1 });
const bucketPts = [[0.34,0],[0.36,0.04],[0.42,0.52],[0.40,0.52]].map(([x,y]) => new THREE.Vector2(x, y));
const bucketMesh = new THREE.Mesh(new THREE.LatheGeometry(bucketPts, 20), bucketMat);
bucketMesh.position.y = -0.26;
const bucketD = new THREE.Group();
bucketD.position.set(361, 1.1, 1.4);
bucketD.add(bucketMesh);
const bucketHandle = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.025, 6, 18, Math.PI), bronzeMat);
bucketHandle.rotation.z = Math.PI / 2;
bucketHandle.position.y = 0.25;
bucketD.add(bucketHandle);
gD.add(bucketD);
R.bucketD = bucketD;

const puddle = new THREE.Mesh(
  new THREE.PlaneGeometry(3, 2),
  new THREE.MeshStandardMaterial({ map: p2Tex(paintRiak(), 1, 1), color: 0x4a4a44, metalness: 0.3, roughness: 0.4, transparent: true, opacity: 0.8 })
);
puddle.rotation.x = -Math.PI / 2;
puddle.position.set(361.5, 0.02, 1.8);
gD.add(puddle);
R.puddleD = puddle;

for (let i = 0; i < 6; i++) {
  const h = 8 + rDScene() * 4;
  const b = new THREE.Mesh(new THREE.BoxGeometry(3, h, 2), new THREE.MeshStandardMaterial({ color: 0x8e877c, roughness: 0.95 }));
  b.position.set(348 + i * 4.8, h / 2, -6);
  gD.add(b);
}

const skyD = new THREE.Mesh(
  new THREE.PlaneGeometry(80, 30),
  new THREE.MeshBasicMaterial({ map: p2Tex(paintLangit(), 1, 1), fog: false })
);
skyD.position.set(360, 10, -14);
gD.add(skyD);

for (let i = 0; i < 14; i++) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex, color: 0xcfc6b8, transparent: true, opacity: 0.12 + rDScene() * 0.18, depthWrite: false }));
  sp.position.set(350 + rDScene() * 20, 0.5 + rDScene() * 3.5, 4);
  const s = 0.8 + rDScene() * 1.2;
  sp.scale.set(s, s, 1);
  gD.add(sp);
}
for (let i = 0; i < 8; i++) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex, color: 0xb9b2a4, transparent: true, opacity: 0.08 + rDScene() * 0.12, depthWrite: false }));
  sp.position.set(350 + rDScene() * 20, 0.4 + rDScene() * 2.5, 3.5);
  const s = 1.2 + rDScene() * 1.4;
  sp.scale.set(s, s, 1);
  gD.add(sp);
}

const germGeo = new THREE.IcosahedronGeometry(1, 0);
const germMat = new THREE.MeshStandardMaterial({ color: 0xa8c24a, emissive: 0x4a5a10, emissiveIntensity: 0.6, transparent: true, opacity: 0.8, roughness: 0.6 });
const germs = new THREE.InstancedMesh(germGeo, germMat, D_GERM.count);
germs.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
gD.add(germs);
R.germs = germs;

const signD = new THREE.Mesh(
  new THREE.PlaneGeometry(1.6, 0.8),
  new THREE.MeshStandardMaterial({ map: p2TextTex('CUCI TANGAN'), transparent: true, roughness: 0.9, side: THREE.DoubleSide })
);
signD.position.set(357, 1.2, 1.0);
signD.rotation.y = 0.4;
gD.add(signD);

const pourGeo = new THREE.BufferGeometry();
pourGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(D_POUR.n * 3), 3));
const pourD = new THREE.Points(pourGeo, new THREE.PointsMaterial({ color: 0x9a7a4f, size: 0.045, transparent: true, opacity: 0.85, depthWrite: false }));
pourD.visible = false;
gD.add(pourD);
R.pourD = pourD;

const figD = new THREE.Group();
figD.position.set(360, 0, 1.0);
gD.add(figD);
const figBodyD = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.6, 4, 8), new THREE.MeshStandardMaterial({ color: 0x8a7a66, roughness: 0.9 }));
figBodyD.position.y = 0.9;
figD.add(figBodyD);
const figHeadD = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), new THREE.MeshStandardMaterial({ color: 0xb08d68, roughness: 0.8 }));
figHeadD.position.y = 1.35;
figD.add(figHeadD);
const figLegL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.5, 8), new THREE.MeshStandardMaterial({ color: 0x6a5a48, roughness: 0.9 }));
figLegL.position.set(-0.1, 0.35, 0);
figD.add(figLegL);
const figLegR = figLegL.clone();
figLegR.position.x = 0.1;
figD.add(figLegR);
R.figD = figD;

const eFloorTex = p2Tex(paintCatur(), 8, 2);
const eFloor = new THREE.Mesh(
  new THREE.PlaneGeometry(34, 8),
  new THREE.MeshStandardMaterial({ map: eFloorTex, roughness: 0.35 })
);
eFloor.rotation.x = -Math.PI / 2;
eFloor.position.set(480, 0, 0);
gE.add(eFloor);
const groundE = new THREE.Mesh(new THREE.PlaneGeometry(220, 140), new THREE.MeshStandardMaterial({ color: 0xcfcfcf, roughness: 1 }));
groundE.rotation.x = -Math.PI/2;
groundE.position.set(480, -0.02, 0);
groundE.receiveShadow = true;
gE.add(groundE);

const stoneMatE = new THREE.MeshStandardMaterial({ color: 0xd8cebd, roughness: 0.8 });
const ironMatE = new THREE.MeshStandardMaterial({ color: 0x3b3a36, metalness: 0.6, roughness: 0.4 });
for (const z of [-3.4, 3.4]) {
  const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.8, 5, 0.8), stoneMatE);
  pillar.position.set(468, 2.5, z);
  gE.add(pillar);
}
const gateArch = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.18, 8, 32, Math.PI), ironMatE);
gateArch.position.set(468, 5, 0);
gateArch.rotation.y = Math.PI / 2;
gE.add(gateArch);
for (let i = 0; i < 8; i++) {
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 5, 6), ironMatE);
  bar.position.set(468, 2.5, -3.2 + i * 0.9);
  gE.add(bar);
}

const eMarble = new THREE.MeshStandardMaterial({ color: 0xe6dccb, roughness: 0.6 });
for (let i = 0; i < 6; i++) {
  const arch = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.18, 8, 24, Math.PI), eMarble);
  arch.position.set(470 + i * 4, 3, -6);
  gE.add(arch);
}
for (const x of [472, 478, 484, 490]) {
  const pil = new THREE.Mesh(new THREE.BoxGeometry(0.7, 6, 0.7), eMarble);
  pil.position.set(x, 3, -6);
  gE.add(pil);
}
for (const x of [473, 480, 487]) {
  const win = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 2.6), new THREE.MeshBasicMaterial({ color: 0xfff2d8 }));
  win.position.set(x, 4, -6.5);
  gE.add(win);
}
for (let i = 0; i < 5; i++) {
  const cur = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 4), new THREE.MeshStandardMaterial({ color: 0x7a2e2a, roughness: 0.95, side: THREE.DoubleSide }));
  cur.position.set(471 + i * 4.2, 3, -5);
  cur.rotation.y = (rEScene() - 0.5) * 0.2;
  gE.add(cur);
}

const woodMatE = new THREE.MeshStandardMaterial({ color: 0x6b4a2e, roughness: 0.8 });
const whiteMatE = new THREE.MeshStandardMaterial({ color: 0xf4efe4, roughness: 0.5 });
for (let i = 0; i < 6; i++) {
  const bx = 476 + i * 1.2;
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.5, 2.0), woodMatE);
  frame.position.set(bx, 0.25, -1.2);
  gE.add(frame);
  const mattress = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.25, 1.8), whiteMatE);
  mattress.position.set(bx, 0.62, -1.2);
  gE.add(mattress);
  const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.12, 0.35), whiteMatE);
  pillow.position.set(bx, 0.8, -2.0);
  gE.add(pillow);
}

const tableTopE = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.1, 1.0), woodMatE);
tableTopE.position.set(480, 0.95, 0.6);
gE.add(tableTopE);
for (const dx of [-0.9, 0.9]) {
  for (const dz of [-0.35, 0.35]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.95, 8), woodMatE);
    leg.position.set(480 + dx, 0.475, 0.6 + dz);
    gE.add(leg);
  }
}
const basinPts = [[0.35,0],[0.45,0.12],[0.4,0.22],[0.32,0.25]].map(([x,y]) => new THREE.Vector2(x, y));
const basinE = new THREE.Mesh(new THREE.LatheGeometry(basinPts, 20), whiteMatE);
basinE.position.set(480, 1.0, 0.6);
gE.add(basinE);

const doc = new THREE.Group();
doc.position.set(479, 0.9, 2.6);
gE.add(doc);
const coatMat = new THREE.MeshStandardMaterial({ color: 0x2e2a26, roughness: 0.9 });
const docBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.25, 1.2, 4, 8), coatMat);
docBody.position.y = 0.9;
doc.add(docBody);
const docHead = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), new THREE.MeshStandardMaterial({ color: 0xc9a47a, roughness: 0.8 }));
docHead.position.y = 1.75;
doc.add(docHead);
const armE = new THREE.Group();
armE.position.set(0.2, 1.45, 0);
doc.add(armE);
const armMeshE = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.2, 8), coatMat);
armMeshE.position.set(0, -0.6, 0);
armMeshE.rotation.x = -0.9;
armE.add(armMeshE);
R.armE = armE;

const foamE = new THREE.Mesh(
  new THREE.SphereGeometry(0.18, 12, 8),
  new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.7, roughness: 0.2 })
);
foamE.position.set(480, 1.15, 0.6);
gE.add(foamE);
R.foamE = foamE;

const BAR_RED = new THREE.Color(0xd43a2a);
const BAR_GREEN = new THREE.Color(0x2fae5f);
const barGeo = new THREE.BoxGeometry(0.5, 1, 0.5);
barGeo.translate(0, 0.5, 0);
const barMat = new THREE.MeshStandardMaterial({ color: 0xd43a2a, emissive: 0x3a0a06, emissiveIntensity: 0.15, roughness: 0.6 });
const bars = [];
for (let i = 0; i < 8; i++) {
  const b = new THREE.Mesh(barGeo, barMat);
  b.position.set(477 + i * 0.75, 0, -2.6);
  b.scale.y = 6.3;
  gE.add(b);
  bars.push(b);
}
R.bars = bars;
R.barMat = barMat;

const boardE = new THREE.Mesh(
  new THREE.PlaneGeometry(4.2, 2.4),
  new THREE.MeshStandardMaterial({ map: p2Tex(paintKapur(), 1, 1), color: 0xffffff, roughness: 0.9 })
);
boardE.position.set(480.5, 2.6, -3.0);
gE.add(boardE);

const lampE = new THREE.Group();
lampE.position.set(480, 5.4, 0);
gE.add(lampE);
const brassMat = new THREE.MeshStandardMaterial({ color: 0xc9a24a, metalness: 0.9, roughness: 0.25 });
const chainE = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 3.0, 6), brassMat);
chainE.position.y = -1.5;
lampE.add(chainE);
const lampBodyE = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.5, 12), brassMat);
lampBodyE.position.y = -3.0;
lampE.add(lampBodyE);
for (let i = 0; i < 8; i++) {
  const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.22, 6), new THREE.MeshStandardMaterial({ color: 0xffcf7a, emissive: 0xff9a2a, emissiveIntensity: 0.8 }));
  const a = i / 8 * Math.PI * 2;
  candle.position.set(Math.cos(a) * 0.2, -2.9, Math.sin(a) * 0.2);
  lampE.add(candle);
}
R.lampE = lampE;

for (let i = 0; i < 12; i++) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex, color: 0xffd9a0, transparent: true, opacity: 0.10 + rEScene() * 0.15, depthWrite: false }));
  sp.position.set(474 + rEScene() * 12, 0.8 + rEScene() * 3.2, 4);
  const s = 0.8 + rEScene() * 1.4;
  sp.scale.set(s, s, 1);
  gE.add(sp);
}
for (let i = 0; i < 4; i++) {
  const beam = new THREE.Mesh(
    new THREE.ConeGeometry(0.8, 6, 16, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xffe0a8, transparent: true, opacity: 0.04, side: THREE.DoubleSide, depthWrite: false })
  );
  beam.position.set(476 + i * 2.5, 3.2, -1);
  beam.rotation.x = Math.PI;
  gE.add(beam);
}

const fWallTex = p2Tex(paintUbin('#ead9b8', '#dfc9a0', '#b39d78'), 6, 3);
const fWall = new THREE.Mesh(
  new THREE.PlaneGeometry(34, 10),
  new THREE.MeshStandardMaterial({ map: fWallTex, color: 0xf0e6d2, roughness: 0.6 })
);
fWall.position.set(600, 5, -5);
gF.add(fWall);

const fFloor = new THREE.Mesh(
  new THREE.PlaneGeometry(20, 10),
  new THREE.MeshStandardMaterial({ map: p2Tex(paintUbin('#ead9b8', '#dfc9a0', '#b39d78'), 4, 4), color: 0xe8dcc4, roughness: 0.5 })
);
fFloor.rotation.x = -Math.PI / 2;
fFloor.position.set(600, 0, 0);
gF.add(fFloor);
const groundF = new THREE.Mesh(new THREE.PlaneGeometry(220, 140), new THREE.MeshStandardMaterial({ color: 0xd9c6a5, roughness: 1 }));
groundF.rotation.x = -Math.PI/2;
groundF.position.set(600, -0.02, 0);
groundF.receiveShadow = true;
gF.add(groundF);

const ceramicMat = new THREE.MeshStandardMaterial({ color: 0xf7f3ea, roughness: 0.2, metalness: 0.02 });
const sinkPts = [[0.55,0],[0.62,0.05],[0.75,0.28],[0.73,0.35],[0.68,0.35]].map(([x,y]) => new THREE.Vector2(x, y));
const sinkF = new THREE.Mesh(new THREE.LatheGeometry(sinkPts, 32), ceramicMat);
sinkF.position.set(600, 0.55, 0);
gF.add(sinkF);
const sinkRim = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.03, 8, 32), ceramicMat);
sinkRim.rotation.x = Math.PI / 2;
sinkRim.position.set(600, 0.9, 0);
gF.add(sinkRim);
const sinkPedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.55, 16), ceramicMat);
sinkPedestal.position.set(600, 0.28, 0);
gF.add(sinkPedestal);

const faucetPts = [[0.05,0],[0.06,0.05],[0.05,0.35],[0.07,0.4],[0.04,0.45]].map(([x,y]) => new THREE.Vector2(x, y));
const faucetBody = new THREE.Mesh(new THREE.LatheGeometry(faucetPts, 16), brassMat);
faucetBody.position.set(600, 0.97, 0.35);
gF.add(faucetBody);
const faucetNeck = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.045, 8, 16, Math.PI), brassMat);
faucetNeck.position.set(600, 1.42, 0.17);
faucetNeck.rotation.y = Math.PI / 2;
gF.add(faucetNeck);
const faucetSpout = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.18, 12, 1, true), brassMat);
faucetSpout.position.set(600, 1.33, 0.0);
faucetSpout.rotation.x = Math.PI;
gF.add(faucetSpout);

const waterStream = new THREE.Mesh(
  new THREE.CylinderGeometry(0.012, 0.012, 0.5, 8),
  new THREE.MeshStandardMaterial({ color: 0x9fd8ef, transparent: true, opacity: 0.45, roughness: 0.1 })
);
waterStream.position.set(600, 1.17, 0.0);
gF.add(waterStream);

const mirrorF = new THREE.Mesh(
  new THREE.PlaneGeometry(1.6, 2.2),
  new THREE.MeshStandardMaterial({ color: 0x9fb0b8, metalness: 1, roughness: 0.08 })
);
mirrorF.position.set(600, 1.9, -0.9);
gF.add(mirrorF);

const shelfF = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 0.35), marble);
shelfF.position.set(601.2, 1.25, -0.8);
gF.add(shelfF);
const soapPts = [[0.08,0],[0.09,0.02],[0.09,0.22],[0.05,0.28],[0.06,0.3]].map(([x,y]) => new THREE.Vector2(x, y));
const soapBottle = new THREE.Mesh(new THREE.LatheGeometry(soapPts, 16), new THREE.MeshStandardMaterial({ color: 0xe9d8b8, roughness: 0.3 }));
soapBottle.position.set(601.0, 1.29, -0.8);
gF.add(soapBottle);
const soapPump = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.12, 8), brassMat);
soapPump.position.set(601.0, 1.63, -0.8);
gF.add(soapPump);
const soapBar = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.12, 0.2), new THREE.MeshStandardMaterial({ color: 0xd9a441, roughness: 0.35 }));
soapBar.position.set(601.4, 1.35, -0.8);
gF.add(soapBar);

const child = new THREE.Group();
child.position.set(600, 0.55, 0.5);
gF.add(child);
const childBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.5, 4, 8), new THREE.MeshStandardMaterial({ color: 0xffd27a, roughness: 0.8 }));
childBody.position.y = 0.25;
child.add(childBody);
const childHead = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 12), new THREE.MeshStandardMaterial({ color: 0xe8b98f, roughness: 0.7 }));
childHead.position.y = 0.72;
child.add(childHead);
const armF = [];
for (const side of [-1, 1]) {
  const ag = new THREE.Group();
  ag.position.set(side * 0.16, 0.45, 0.0);
  child.add(ag);
  const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.35, 4, 8), new THREE.MeshStandardMaterial({ color: 0xe8b98f, roughness: 0.7 }));
  arm.position.set(0, -0.2, 0.08);
  arm.rotation.x = -0.8;
  ag.add(arm);
  armF.push(ag);
}
R.armF = armF;

const foamGeo = new THREE.IcosahedronGeometry(1, 0);
const foamMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.1, metalness: 0.05, transparent: true, opacity: 0.55, emissive: 0x332211, emissiveIntensity: 0.1 });
const foam = new THREE.InstancedMesh(foamGeo, foamMat, F_FOAM.count);
foam.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
gF.add(foam);
R.foam = foam;

const drip = new THREE.Mesh(
  new THREE.SphereGeometry(0.018, 10, 8),
  new THREE.MeshStandardMaterial({ color: 0x9fd8ef, transparent: true, opacity: 0.8, roughness: 0.1 })
);
drip.position.set(600, 1.42, 0.0);
gF.add(drip);
R.drip = drip;

const towel = new THREE.Mesh(
  new THREE.PlaneGeometry(0.5, 0.8),
  new THREE.MeshStandardMaterial({ color: 0xf4efe4, roughness: 0.9, side: THREE.DoubleSide })
);
towel.position.set(601.8, 1.0, 0.2);
towel.rotation.y = -0.4;
gF.add(towel);

const winF = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 2.6), new THREE.MeshBasicMaterial({ color: 0xffd27a }));
winF.position.set(603, 2.2, -4);
gF.add(winF);
const winLight = new THREE.PointLight(0xffd27a, 1.2, 12);
winLight.position.set(603, 2.2, -3);
gF.add(winLight);

const plant = new THREE.Group();
plant.position.set(597, 0.7, -3);
gF.add(plant);
const potX = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.18, 0.35, 12), ceramicMat);
potX.position.y = -0.2;
plant.add(potX);
const leafMat = new THREE.MeshStandardMaterial({ color: 0x6f8a5a, roughness: 0.8, side: THREE.DoubleSide });
for (let i = 0; i < 6; i++) {
  const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), leafMat);
  leaf.scale.set(0.4, 1.4, 0.1);
  leaf.position.set(Math.sin(i) * 0.2, 0.18 + i * 0.06, Math.cos(i) * 0.1);
  leaf.rotation.z = Math.sin(i) * 0.7;
  plant.add(leaf);
}

for (let i = 0; i < 16; i++) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex, color: 0xffd9a0, transparent: true, opacity: 0.10 + rFScene() * 0.10, depthWrite: false }));
  sp.position.set(594 + rFScene() * 12, 0.8 + rFScene() * 3.0, 3);
  const s = 0.8 + rFScene() * 1.2;
  sp.scale.set(s, s, 1);
  gF.add(sp);
}
for (let i = 0; i < 6; i++) {
  const a = i / 6 * Math.PI * 2;
  const drop = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), new THREE.MeshStandardMaterial({ color: 0xbfe8f2, transparent: true, opacity: 0.7, roughness: 0.1 }));
  drop.position.set(600 + Math.cos(a) * 0.6, 0.92, Math.sin(a) * 0.3);
  gF.add(drop);
}

if (R.steamA) R.steamA.forEach((e) => {
  const s = e.s || e;
  if (s.userData.bx == null) s.userData.bx = s.position.x;
  if (s.userData.by == null) s.userData.by = s.position.y;
  if (s.userData.bz == null) s.userData.bz = s.position.z;
});
if (R.smokeB) R.smokeB.forEach((e) => {
  const s = e.s || e;
  if (s.userData.bx == null) s.userData.bx = s.position.x;
  if (s.userData.by == null) s.userData.by = s.position.y;
  if (s.userData.bz == null) s.userData.bz = s.position.z;
});

CAM.D = [
  [37.12, 360, 4.0, 16.0, 360, 2.0, 0],
  [40.0, 356, 5.0, 14.0, 358, 2.4, 0],
  [43.5, 362, 3.4, 11.5, 361, 1.6, 0],
  [45.5, 362, 2.8, 10.0, 361.2, 1.1, 1.4],
  [48.5, 364, 2.2, 8.5, 362, 1.0, 0],
  [52.0, 360, 2.4, 9.0, 360, 1.6, 0],
  [54.2, 360, 2.6, 9.0, 360, 1.6, 0]
];
CAM.E = [
  [54.61, 480, 3.8, 12.5, 480, 2.6, 0],
  [57.5, 480, 3.0, 10.0, 480, 2.2, 0],
  [60.5, 477.5, 2.4, 8.0, 479, 1.8, 0],
  [62.5, 479.5, 2.0, 7.0, 480.5, 1.6, 0],
  [65.0, 482.5, 1.8, 6.4, 481.5, 1.4, 0],
  [67.4, 480, 2.2, 6.0, 480, 1.6, 0]
];
CAM.F = [
  [67.4, 600, 2.0, 9.0, 600, 1.2, 0],
  [70.5, 600, 1.8, 8.0, 600, 1.1, 0],
  [74.0, 598, 2.2, 7.0, 599, 1.3, 0],
  [78.0, 602, 1.6, 6.0, 601, 1.0, 0],
  [81.0, 600.4, 1.5, 5.0, 600.4, 0.95, 0],
  [85.5, 600.2, 1.5, 4.6, 600.2, 1.0, 0],
  [88.5, 600, 2.0, 6.0, 600, 1.2, 0],
  [92.0, 600, 2.4, 8.0, 600, 1.4, 0],
  [100.0, 600, 2.6, 9.0, 600, 1.6, 0],
  [107.0, 600, 2.8, 10.0, 600, 1.8, 0]
];
CAM.FLYDE = [
  [54.20, 360, 3.0, 10.0, 362, 1.5, 0],
  [54.40, 420, 3.6, 7.0, 480, 2.6, -2],
  [54.61, 480, 3.8, 12.5, 480, 2.6, 0]
];

const deathU = (t) => easeIO(clamp01((t - 62.0) / 4.8));
const livesU = (t) => easeIO(clamp01((t - 81.0) / 4.5));
const idFmt = new Intl.NumberFormat('id-ID');

const rollD = (t) => (6 * Math.PI / 180) * Math.sin(2 * Math.PI * (t - 37.12) / 2.6) * Math.exp(-(t - 37.12) / 12);

const sampleKeysLocal = (keys, t) => {
  const p = new THREE.Vector3();
  const q = new THREE.Vector3();
  if (!keys || !keys.length) return [p, q];
  let i = 0;
  while (i < keys.length - 1 && keys[i + 1][0] <= t) i++;
  const a = keys[i];
  const b = keys[Math.min(i + 1, keys.length - 1)];
  const u = b[0] === a[0] ? 0 : Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0])));
  p.set(lerp(a[1], b[1], u), lerp(a[2], b[2], u), lerp(a[3], b[3], u));
  q.set(lerp(a[4], b[4], u), lerp(a[5], b[5], u), lerp(a[6], b[6], u));
  return [p, q];
};

const camOut = {
  p: new THREE.Vector3(), t: new THREE.Vector3(),
  pos: new THREE.Vector3(), tgt: new THREE.Vector3(),
  position: new THREE.Vector3(), target: new THREE.Vector3(),
  cam: new THREE.Vector3(), look: new THREE.Vector3()
};

const cardEls = {
  hook: document.getElementById('card-hook'),
  live: document.getElementById('card-live'),
  liveNum: document.getElementById('live-num'),
  liveSub: document.getElementById('live-sub'),
  babel: document.getElementById('card-babel'),
  sumer: document.getElementById('card-sumer'),
  ebers: document.getElementById('card-ebers'),
  roma: document.getElementById('card-roma'),
  without: document.getElementById('card-without'),
  germs: document.getElementById('card-germs'),
  hospital: document.getElementById('card-hospital'),
  wina: document.getElementById('card-wina'),
  death: document.getElementById('card-death'),
  deathNum: document.getElementById('death-num'),
  cdc: document.getElementById('card-cdc'),
  balita: document.getElementById('card-balita'),
  juta: document.getElementById('card-juta'),
  livesNum: document.getElementById('lives-num'),
  asal: document.getElementById('card-asal'),
  q: document.getElementById('card-q')
};

const fade = (el, t, t0, t1) => {
  if (!el) return;
  const o = smooth(t0, t0 + 0.3, t) * (1 - smooth(t1 - 0.3, t1, t));
  el.style.opacity = o.toFixed(3);
};

const WINDOWS = [
  [cardEls.hook, 0, 9.6],
  [cardEls.live, 0.3, 4.4],
  [cardEls.babel, 10.44, 16.9],
  [cardEls.sumer, 17.27, 23.5],
  [cardEls.ebers, 23.8, 29.8],
  [cardEls.roma, 30.4, 36.9],
  [cardEls.without, 37.12, 42.6],
  [cardEls.germs, 43.1, 48.6],
  [cardEls.hospital, 49.1, 54.2],
  [cardEls.wina, 54.61, 61.2],
  [cardEls.death, 61.6, 67.2],
  [cardEls.cdc, 67.4, 73.2],
  [cardEls.balita, 73.7, 80.0],
  [cardEls.juta, 80.4, 86.2],
  [cardEls.asal, 87.6, 93.8],
  [cardEls.q, 94.4, 106.8]
];

const updateCards = (t) => {
  for (const [el, t0, t1] of WINDOWS) fade(el, t, t0, t1);
  if (cardEls.liveNum || cardEls.liveSub) {
    let num;
    let sub;
    if (t < 0.9) {
      num = '5,0 m';
      sub = 'tinggi jatuh sabun';
    } else if (t < T_IMPACT) {
      const idx = Math.max(0, Math.min(SOAP_Y.length - 1, Math.round(t * 30)));
      const h = Math.max(0, SOAP_Y[idx] - 0.9);
      num = h.toFixed(1).replace('.', ',') + ' m';
      sub = 'tinggi jatuh sabun';
    } else {
      num = '9,89 m/s';
      sub = 'kecepatan tumbukan';
    }
    if (cardEls.liveNum) cardEls.liveNum.textContent = num;
    if (cardEls.liveSub) cardEls.liveSub.textContent = sub;
  }
  if (cardEls.deathNum) {
    const u = deathU(t);
    cardEls.deathNum.textContent = (18.3 - 16.3 * u).toFixed(1).replace('.', ',') + '%';
  }
  if (cardEls.livesNum) {
    const n = Math.round(1e6 * livesU(t));
    cardEls.livesNum.textContent = idFmt.format(n);
  }
};

const C_RED = new THREE.Color(0xd43a2a);
const C_GRN = new THREE.Color(0x2fae5f);
const out = { pos: new THREE.Vector3(), tgt: new THREE.Vector3() };
const dummy = new THREE.Object3D();

function applyFrame(t) {
  updateCards(t);

  const fi = Math.min(NF - 1, Math.max(0, Math.round(t * 30)));
  const tau = TAU[fi];

  R.soapG.position.y = SOAP_Y[fi];
  R.thread.visible = tau < 0.9;
  if (R.thread.visible) {
    const len = Math.max(0.01, 9.5 - (SOAP_Y[fi] + 0.55));
    R.thread.scale.y = len;
    R.thread.position.set(0, SOAP_Y[fi] + 0.55 + len / 2, 0);
  }

  const f = Math.min(fi, NA - 1);
  for (let i = 0; i < SPLASH.n; i++) {
    const pi = (i * NA + f) * 3;
    dummy.position.set(SPLASH.pos[pi], SPLASH.pos[pi + 1], SPLASH.pos[pi + 2]);
    dummy.scale.setScalar(Math.max(0.0001, SPLASH.scl[i * NA + f]));
    dummy.updateMatrix();
    R.splash.setMatrixAt(i, dummy.matrix);
  }
  R.splash.instanceMatrix.needsUpdate = true;
  R.splash.visible = tau >= T_IMPACT;

  for (let j = 0; j < R.rings.length; j++) {
    const ring = R.rings[j];
    const ph = clamp01((t - 2.2 - j * 0.25) / 1.6);
    ring.visible = t >= 2.2 && ph < 1;
    ring.scale.setScalar(0.35 + ph * 2.2);
    ring.material.opacity = 0.55 * (1 - ph);
  }

  R.waterTex.offset.set((0.02 * t) % 1, (0.013 * t) % 1);

  for (let i = 0; i < R.steamA.length; i++) {
    const e = R.steamA[i];
    const s = e.s;
    if (s.userData.bx == null) s.userData.bx = s.position.x;
    s.position.y = e.y + ((t * e.sp + e.ph) % 2.0);
    s.position.x = s.userData.bx + 0.15 * Math.sin(t * 0.6 + e.ph * 7);
  }

  R.armB.rotation.z = 0.35 * Math.sin(2 * Math.PI * t / 1.6);
  for (let i = 0; i < R.flames.length; i++) {
    const fl = R.flames[i];
    fl.s.scale.y = fl.baseY * (1 + 0.15 * Math.sin(7 * t + fl.ph));
    fl.s.scale.x = fl.baseX * (1 + 0.05 * Math.sin(5 * t + fl.ph));
  }
  R.emberMat.emissiveIntensity = 1.5 + 0.3 * Math.sin(3.1 * t) + 0.15 * Math.sin(7.7 * t);

  if (fi < PASTA.f0) {
    R.pasta.visible = true;
    R.pasta.position.set(120.9, 2.3, 0.6);
  } else if (fi <= PASTA.f1) {
    R.pasta.visible = true;
    const pi = fi * 3;
    R.pasta.position.set(PASTA.p[pi], PASTA.p[pi + 1], PASTA.p[pi + 2]);
  } else {
    const k = smooth(16.0, 17.0, t);
    const pi = PASTA.f1 * 3;
    R.pasta.position.x = PASTA.p[pi];
    R.pasta.position.z = PASTA.p[pi + 2];
    R.pasta.position.y = lerp(1.0, 0.75, k);
    R.pasta.visible = t < 17.0;
  }

  for (let i = 0; i < R.smokeB.length; i++) {
    const e = R.smokeB[i];
    const s = e.s;
    if (s.userData.bx == null) s.userData.bx = s.position.x;
    s.position.y = e.y + ((t * 0.22 + e.ph) % 2.4);
    s.position.x = s.userData.bx + 0.1 * Math.sin(t * 0.8 + i);
  }

  R.armC.rotation.x = 0.5 * Math.sin(2 * Math.PI * t / 1.1);
  R.oilDrop.visible = fi >= OIL.f0 && fi <= OIL.f1 + 6;
  const oi = fi * 3;
  R.oilDrop.position.set(OIL.p[oi], OIL.p[oi + 1], OIL.p[oi + 2]);
  R.poolTex.offset.x = (0.01 * t) % 1;

  R.figD.position.x = 360 + 1.5 * Math.sin(2 * Math.PI * t / 9);
  R.figD.position.y = 0.05 * Math.abs(Math.sin(2 * Math.PI * t / 0.9));
  R.bucketD.rotation.z = -0.95 * smooth(45.3, 45.6, t) * (1 - smooth(45.9, 46.4, t));

  R.pourD.visible = t > 45.45 && t < 46.3;
  if (R.pourD.visible) {
    const s = Math.min(113, Math.max(0, Math.floor((t - 45.5) * 240)));
    const attr = R.pourD.geometry.attributes.position;
    for (let i = 0; i < 114; i++) {
      const j = Math.min(i, s);
      attr.setXYZ(i, D_POUR.x[j], D_POUR.y[j], D_POUR.z[j]);
    }
    attr.needsUpdate = true;
  }

  let gphase = (t - 37.12) % 8;
  if (gphase < 0) gphase += 8;
  const gf = Math.min(D_GERM.frames - 1, Math.max(0, Math.floor(gphase * 30)));
  for (let i = 0; i < D_GERM.count; i++) {
    const idx = i * D_GERM.frames + gf;
    const pi = idx * 3;
    dummy.position.set(D_GERM.pos[pi], D_GERM.pos[pi + 1], D_GERM.pos[pi + 2]);
    dummy.scale.setScalar(Math.max(0.0001, D_GERM.scl[idx]));
    dummy.updateMatrix();
    R.germs.setMatrixAt(i, dummy.matrix);
  }
  R.germs.instanceMatrix.needsUpdate = true;

  const pscale = 0.4 + 0.6 * smooth(45.5, 47.5, t);
  R.puddleD.scale.set(pscale, 1, pscale);

  R.armE.rotation.x = 0.4 * Math.sin(2 * Math.PI * t / 0.9);
  R.foamE.scale.setScalar(1 + 0.08 * Math.sin(2 * Math.PI * t / 0.9 + 1));

  const u = deathU(t);
  const barH = 0.35 * (18 - 16 * u);
  for (let i = 0; i < R.bars.length; i++) R.bars[i].scale.y = barH;
  R.barMat.color.copy(C_RED).lerp(C_GRN, u);
  R.lampE.rotation.x = 0.10 * Math.cos(2 * Math.PI * (t - 54.61) / 3.4746) * Math.exp(-0.05 * Math.max(0, t - 54.61));

  R.armF[0].rotation.x = 0.35 * Math.sin(2 * Math.PI * t / 0.8);
  R.armF[1].rotation.x = 0.35 * Math.sin(2 * Math.PI * t / 0.8 + Math.PI);

  const ff = Math.min(F_FOAM.frames - 1, Math.max(0, Math.floor((t % 12) * 30)));
  for (let i = 0; i < F_FOAM.count; i++) {
    const idx = i * F_FOAM.frames + ff;
    const pi = idx * 3;
    dummy.position.set(F_FOAM.pos[pi], F_FOAM.pos[pi + 1], F_FOAM.pos[pi + 2]);
    dummy.scale.setScalar(Math.max(0.0001, F_FOAM.scl[idx]) * 2.2);
    dummy.updateMatrix();
    R.foam.setMatrixAt(i, dummy.matrix);
  }
  R.foam.instanceMatrix.needsUpdate = true;

  const dph = t % 0.75;
  R.drip.visible = dph < 0.354;
  R.drip.position.y = F_DRIP_Y[Math.min(84, Math.round(dph * 240))];

  gA.visible = t < 11.0;
  gB.visible = t > 9.8 && t < 24.3;
  gC.visible = t > 23.3 && t < 37.6;
  gD.visible = t > 36.6 && t < 55.1;
  gE.visible = t > 53.9 && t < 67.9;
  gF.visible = t > 66.9;

  const keys = t < 10.44 ? CAM.A : t < 23.8 ? CAM.B : t < 37.12 ? CAM.C : t < 54.20 ? CAM.D : t < 54.61 ? CAM.FLYDE : t < 67.40 ? CAM.E : CAM.F;
  sampleCam(keys, t, out);
  const app = window.__app;
  if (app) {
    app.camera.position.copy(out.pos);
    app.controls.target.copy(out.tgt);
    app.camera.lookAt(out.tgt);
    if (t >= 37.12 && t < 54.61) app.camera.rotateZ(rollD(t));
    else if (t >= 67.4) app.camera.rotateZ(-0.01);
  }
}

window.__physicsReport = {
  soap_fall_m: 5.0,
  fall_steps: 242,
  impact_speed_ms: 9.89,
  pasta_land_t: 16.0,
  oil_fall_s: 0.50,
  oil_speed_ms: 4.86,
  bucket_steps: 114,
  faucet_steps: 85
};
const TOFF = parseFloat(new URLSearchParams(location.search).get('toff') || '0');
applyFrame(0);
return {
  group,
  recordFrame: (tt) => applyFrame(tt + TOFF),
  update: (now) => applyFrame(now % TOTAL)
};
}
