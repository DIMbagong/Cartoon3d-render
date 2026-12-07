import * as THREE from 'three';
import { Kit, place, lathe, canvasTex, rng, arc, sweep } from './kit.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const TOTAL = 107.5;
const GOLDEN = new URLSearchParams(location.search).get('light') === 'golden';
const FPS = 30, FDT = 1 / FPS, G = 9.81, SUB = 1 / 240;
const NF = Math.round(TOTAL * FPS) + 1;

const clamp01 = x => x < 0 ? 0 : x > 1 ? 1 : x;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const easeIO = t => {
  t = clamp01(t);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};

function sampleCam(keys, t, out) {
  if (t <= keys[0][0]) {
    const k = keys[0];
    out.pos.set(k[1], k[2], k[3]);
    out.tgt.set(k[4], k[5], k[6]);
    return out;
  }
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1], b = keys[i];
    if (t <= b[0]) {
      const u = smooth(a[0], b[0], t);
      out.pos.set(lerp(a[1], b[1], u), lerp(a[2], b[2], u), lerp(a[3], b[3], u));
      out.tgt.set(lerp(a[4], b[4], u), lerp(a[5], b[5], u), lerp(a[6], b[6], u));
      return out;
    }
  }
  const k = keys[keys.length - 1];
  out.pos.set(k[1], k[2], k[3]);
  out.tgt.set(k[4], k[5], k[6]);
  return out;
}

function paintSoft() {
  return (g, w, h) => {
    const grd = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h) * 0.5);
    grd.addColorStop(0, 'rgba(255,255,255,0.95)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, w, h);
  };
}

function paintUbin(a, b, grout) {
  return (g, w, h) => {
    g.fillStyle = grout;
    g.fillRect(0, 0, w, h);
    const n = 4;
    const cw = w / n;
    const ch = h / n;
    const tw = Math.max(1, cw - 4);
    const th = Math.max(1, ch - 4);
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const x = c * cw + 2;
        const y = r * ch + 2;
        g.fillStyle = (r + c) % 2 === 0 ? a : b;
        g.fillRect(x, y, tw, th);
        g.fillStyle = 'rgba(255,255,255,0.28)';
        g.fillRect(x, y, tw, Math.min(5, th));
        g.fillStyle = 'rgba(0,0,0,0.18)';
        g.fillRect(x, y + th - Math.min(6, th), tw, Math.min(6, th));
      }
    }
  };
}

function paintRiak() {
  return (g, w, h) => {
    g.fillStyle = '#cfe6ec';
    g.fillRect(0, 0, w, h);
    g.lineWidth = 1;
    for (let k = 0; k < 30; k++) {
      const x = (k * 97 + 13) % w;
      const y = (k * 53 + 7) % h;
      const r = 1.5 + (k * 11) % 5;
      g.strokeStyle = `rgba(112,158,174,${0.16 + (k % 5) * 0.035})`;
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.stroke();
    }
  };
}

function paintPaku() {
  return (g, w, h) => {
    g.fillStyle = '#b58a5f';
    g.fillRect(0, 0, w, h);
    for (let k = 0; k < Math.floor(w * h / 1200); k++) {
      const x = (k * 97 + 11) % w;
      const y = (k * 53 + 17) % h;
      g.fillStyle = k % 3 === 0 ? 'rgba(255,235,205,0.18)' : 'rgba(80,55,30,0.18)';
      g.fillRect(x, y, 1, 1);
    }
    for (let r = 0; r < 9; r++) {
      const y = ((r + 0.5) / 9) * h;
      for (let c = 0; c < 6; c++) {
        const x = ((c + 0.5) / 6) * w + (r % 2 ? w / 12 : 0);
        g.beginPath();
        g.moveTo(x - 3, y - 4);
        g.lineTo(x + 3, y - 4);
        g.lineTo(x, y + 5);
        g.closePath();
        g.fillStyle = 'rgba(90,58,30,0.55)';
        g.fill();
        g.strokeStyle = 'rgba(90,58,30,0.35)';
        g.lineWidth = 1;
        g.stroke();
      }
    }
    g.strokeStyle = 'rgba(70,45,25,0.55)';
    g.lineWidth = 2;
    g.strokeRect(1, 1, w - 2, h - 2);
  };
}

function paintHieroglif() {
  return (g, w, h) => {
    g.fillStyle = '#d9c39a';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(150,118,78,0.18)';
    g.lineWidth = 1;
    for (let k = 0; k < 80; k++) {
      const x = (k * 97 + 19) % w;
      const y = (k * 53 + 31) % h;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(Math.min(w, x + 8 + (k % 6) * 3), y + ((k % 5) - 2) * 2);
      g.stroke();
    }
    const cols = 6, rows = 8;
    const cw = w / cols, ch = h / rows;
    const s = Math.min(cw, ch) * 0.34;
    g.strokeStyle = '#4a3220';
    g.fillStyle = 'rgba(74,50,32,0.12)';
    g.lineWidth = Math.max(1, Math.min(w, h) / 260);
    g.lineCap = 'round';
    g.lineJoin = 'round';
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cx = c * cw + cw / 2 + (r % 2 ? cw * 0.16 : 0);
        const cy = r * ch + ch / 2;
        const type = (r * 3 + c * 5) % 4;
        if (type === 0) {
          g.beginPath();
          g.ellipse(cx - s * 0.1, cy + s * 0.05, s * 0.62, s * 0.34, -0.18, 0, Math.PI * 2);
          g.stroke();
          g.beginPath();
          g.moveTo(cx + s * 0.55, cy - s * 0.05);
          g.lineTo(cx + s * 0.85, cy + s * 0.08);
          g.lineTo(cx + s * 0.55, cy + s * 0.22);
          g.closePath();
          g.fill();
          g.stroke();
          g.beginPath();
          g.moveTo(cx - s * 0.12, cy + s * 0.32);
          g.lineTo(cx - s * 0.12, cy + s * 0.62);
          g.moveTo(cx + s * 0.22, cy + s * 0.32);
          g.lineTo(cx + s * 0.22, cy + s * 0.62);
          g.stroke();
        } else if (type === 1) {
          g.beginPath();
          g.ellipse(cx, cy, s * 0.55, s * 0.35, 0, 0, Math.PI * 2);
          g.stroke();
          g.fillStyle = '#4a3220';
          g.beginPath();
          g.arc(cx, cy, s * 0.16, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = 'rgba(255,255,255,0.28)';
          g.beginPath();
          g.arc(cx - s * 0.05, cy - s * 0.05, s * 0.05, 0, Math.PI * 2);
          g.fill();
        } else if (type === 2) {
          g.beginPath();
          g.arc(cx, cy - s * 0.35, s * 0.22, 0, Math.PI * 2);
          g.stroke();
          g.beginPath();
          g.moveTo(cx, cy - s * 0.13);
          g.lineTo(cx, cy + s * 0.55);
          g.moveTo(cx - s * 0.38, cy - s * 0.02);
          g.lineTo(cx + s * 0.38, cy - s * 0.02);
          g.stroke();
        } else {
          g.beginPath();
          g.moveTo(cx - s * 0.5, cy);
          g.lineTo(cx - s * 0.25, cy - s * 0.25);
          g.lineTo(cx, cy);
          g.lineTo(cx + s * 0.25, cy - s * 0.25);
          g.lineTo(cx + s * 0.5, cy);
          g.stroke();
        }
      }
    }
  };
}

function paintApi() {
  return (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const n = 14;
    for (let k = 0; k < n; k++) {
      const x = ((k + 0.5) / n) * w + Math.sin(k * 1.7) * w * 0.006;
      const baseY = h * 0.94;
      const fh = h * (0.42 + 0.16 * Math.sin(k * 0.8 + 0.3));
      const grd = g.createLinearGradient(x, baseY - fh, x, baseY);
      grd.addColorStop(0, '#ffdf7e');
      grd.addColorStop(0.55, '#ff7a1a');
      grd.addColorStop(1, 'rgba(255, 74, 16, 0)');
      g.fillStyle = grd;
      g.beginPath();
      g.ellipse(x, baseY - fh * 0.42, (w / n) * 0.22, fh * 0.55, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = 'rgba(255,240,190,0.32)';
      g.beginPath();
      g.ellipse(x, baseY - fh * 0.38, (w / n) * 0.075, fh * 0.22, 0, 0, Math.PI * 2);
      g.fill();
    }
  };
}

function paintKain(base) {
  return (g, w, h) => {
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 32) {
      const bw = Math.min(32, w - x);
      const grd = g.createLinearGradient(x, 0, x + bw, 0);
      grd.addColorStop(0, 'rgba(255,255,255,0.07)');
      grd.addColorStop(0.45, 'rgba(255,255,255,0)');
      grd.addColorStop(1, 'rgba(0,0,0,0.10)');
      g.fillStyle = grd;
      g.fillRect(x, 0, bw, h);
    }
    g.strokeStyle = 'rgba(45,28,15,0.35)';
    g.lineWidth = 1;
    g.strokeRect(0.5, 0.5, w - 1, h - 1);
  };
}

function paintBata() {
  return (g, w, h) => {
    g.fillStyle = '#a9713f';
    g.fillRect(0, 0, w, h);
    const rows = Math.max(6, Math.round(h / 34));
    const bh = h / rows;
    const cols = 8;
    const bw = w / cols;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (bw / 2);
      for (let c = -1; c <= cols; c++) {
        const x = ((c * bw + off) % w + w) % w;
        g.fillStyle = '#7c4f27';
        g.fillRect(x + 1, r * bh + 1, bw - 2, bh - 2);
        g.fillStyle = 'rgba(255,220,180,0.08)';
        g.fillRect(x + 1, r * bh + 1, bw - 2, Math.max(1, bh * 0.12));
      }
    }
    g.strokeStyle = 'rgba(60,35,18,0.35)';
    g.lineWidth = 1;
    g.strokeRect(0.5, 0.5, w - 1, h - 1);
  };
}

function paintJalan() {
  return (g, w, h) => {
    g.fillStyle = '#9a8a72';
    g.fillRect(0, 0, w, h);
    const dots = Math.floor(w * h / 900);
    for (let k = 0; k < dots; k++) {
      const x = (k * 97 + 23) % w;
      const y = (k * 53 + 11) % h;
      g.fillStyle = k % 4 === 0 ? 'rgba(255,245,220,0.16)' : 'rgba(55,42,28,0.20)';
      g.fillRect(x, y, 1, 1);
    }
    g.strokeStyle = 'rgba(50,40,32,0.38)';
    g.lineWidth = Math.max(2, h * 0.018);
    g.beginPath();
    g.moveTo(0, h * 0.36);
    g.lineTo(w, h * 0.36);
    g.stroke();
    g.beginPath();
    g.moveTo(0, h * 0.72);
    g.lineTo(w, h * 0.72);
    g.stroke();
  };
}

function paintCatur() {
  return (g, w, h) => {
    g.fillStyle = '#ddd6c4';
    g.fillRect(0, 0, w, h);
    const n = 6;
    const cw = w / n;
    const ch = h / n;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if ((r + c) % 2 === 0) continue;
        g.fillStyle = '#4c4a44';
        g.fillRect(c * cw, r * ch, cw, ch);
      }
    }
    g.strokeStyle = 'rgba(60,55,45,0.18)';
    g.lineWidth = 1;
    for (let i = 1; i < n; i++) {
      g.beginPath();
      g.moveTo(i * cw, 0);
      g.lineTo(i * cw, h);
      g.stroke();
      g.beginPath();
      g.moveTo(0, i * ch);
      g.lineTo(w, i * ch);
      g.stroke();
    }
    for (let k = 0; k < 7; k++) {
      const x = (k * 37 + 11) % w;
      const y = (k * 23 + 7) % h;
      const radius = Math.min(w, h) * 0.07;
      const grd = g.createRadialGradient(x, y, 0, x, y, radius);
      grd.addColorStop(0, 'rgba(90,75,50,0.14)');
      grd.addColorStop(1, 'rgba(90,75,50,0)');
      g.fillStyle = grd;
      g.beginPath();
      g.arc(x, y, radius, 0, Math.PI * 2);
      g.fill();
    }
    const fade = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.18, w / 2, h / 2, Math.max(w, h) * 0.72);
    fade.addColorStop(0, 'rgba(255,255,255,0)');
    fade.addColorStop(1, 'rgba(35,30,24,0.26)');
    g.fillStyle = fade;
    g.fillRect(0, 0, w, h);
  };
}

function paintKapur() {
  return (g, w, h) => {
    g.fillStyle = '#2e3436';
    g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(235,235,225,0.035)';
    for (let k = 0; k < Math.floor(w * h / 700); k++) {
      const x = (k * 97 + 31) % w;
      const y = (k * 53 + 17) % h;
      g.fillRect(x, y, 1, 1);
    }
    g.lineCap = 'round';
    for (let k = 0; k < 26; k++) {
      const x = (k * 97 + 13) % w;
      const y = (k * 53 + 29) % h;
      const len = 5 + ((k * 13) % 12);
      g.strokeStyle = `rgba(235,235,225,${0.16 + (k % 4) * 0.07})`;
      g.lineWidth = 1 + (k % 2);
      g.beginPath();
      if (k % 3 === 0) {
        g.moveTo(x, y);
        g.lineTo(x + len, y + len * 0.18);
      } else if (k % 3 === 1) {
        g.moveTo(x, y);
        g.lineTo(x + len, y);
        g.moveTo(x + len * 0.5, y);
        g.lineTo(x + len * 0.5, y - 4);
      } else {
        g.arc(x + len * 0.5, y - 2, 2.5, 0, Math.PI * 2);
      }
      g.stroke();
    }
  };
}

function paintKayu() {
  return (g, w, h) => {
    g.fillStyle = '#8a6844';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(55,35,18,0.22)';
    g.lineWidth = 1;
    for (let i = 1; i < 3; i++) {
      g.beginPath();
      g.moveTo(0, i * h / 3);
      g.lineTo(w, i * h / 3);
      g.stroke();
    }
    for (let k = 0; k < 28; k++) {
      const baseY = (k * 17 + 9) % h;
      g.strokeStyle = 'rgba(55,35,18,0.14)';
      g.lineWidth = 1;
      g.beginPath();
      for (let x = 0; x <= w; x += 6) {
        const yy = baseY + Math.sin(x * 0.025 + k * 1.7) * 1.8 + Math.sin(x * 0.007 + k) * 1.2;
        if (x === 0) g.moveTo(x, yy);
        else g.lineTo(x, yy);
      }
      g.stroke();
    }
    for (let k = 0; k < 4; k++) {
      const x = (k * 37 + 23) % w;
      const y = (k * 19 + 11) % h;
      g.strokeStyle = 'rgba(55,35,18,0.45)';
      g.lineWidth = 1.5;
      g.beginPath();
      g.ellipse(x, y, 5, 9, 0, 0, Math.PI * 2);
      g.stroke();
      g.beginPath();
      g.ellipse(x, y, 2.5, 4.5, 0, 0, Math.PI * 2);
      g.stroke();
    }
    g.strokeStyle = 'rgba(55,35,18,0.35)';
    g.lineWidth = 2;
    g.strokeRect(1, 1, w - 2, h - 2);
  };
}

function heroRate(t) {
  if (t < 1.4 || t > 3.2) return 1;
  if (t < 2.2) return 1 - 0.75 * smooth(1.4, 2.2, t);
  return 1 - 0.75 * (1 - smooth(2.2, 3.2, t));
}
const TAU = new Float32Array(NF);
TAU[0] = 0;
for (let f = 1; f < NF; f++) {
  TAU[f] = TAU[f - 1] + heroRate(f / FPS) * FDT;
}
const FALL = [];
const FALLV = [];
let y = 6.95;
let v = 0;
FALL.push(y);
FALLV.push(v);
while (true) {
  v += G * SUB;
  y -= v * SUB;
  if (y <= 1.95) {
    y = 1.95;
    FALL.push(y);
    FALLV.push(v);
    break;
  }
  FALL.push(y);
  FALLV.push(v);
}
const FALLA = new Float32Array(FALL);
const FALLVA = new Float32Array(FALLV);
const N_FALL = FALLA.length - 1;
const T_IMPACT = 0.9 + N_FALL / 240;
const SOAP_Y = new Float32Array(NF);
const FALL_V = new Float32Array(NF);
for (let f = 0; f < NF; f++) {
  const tau = TAU[f];
  if (tau < 0.9) {
    SOAP_Y[f] = 6.95;
    FALL_V[f] = 0;
  } else if (tau < T_IMPACT) {
    const k = (tau - 0.9) / SUB;
    const i = Math.floor(k);
    const u = k - i;
    SOAP_Y[f] = lerp(FALLA[i], FALLA[Math.min(i + 1, N_FALL)], u);
    FALL_V[f] = lerp(FALLVA[i], FALLVA[Math.min(i + 1, N_FALL)], u);
  } else {
    const d = tau - T_IMPACT;
    SOAP_Y[f] = d < 4 ? 1.95 - 0.55 * Math.exp(-1.1 * d) * Math.cos(5.2 * d) : 1.95;
    FALL_V[f] = 0;
  }
}
const N_SP = 720;
const SP_LAST = 200;
const SP_POS = new Float32Array((SP_LAST + 1) * N_SP * 3);
const SP_SCL = new Float32Array((SP_LAST + 1) * N_SP);
const rS = rng(777);
const AZ = new Array(N_SP);
const RAD = new Array(N_SP);
const R0 = new Array(N_SP);
const VV = new Array(N_SP);
const DL = new Array(N_SP);
const S0 = new Array(N_SP);
for (let i = 0; i < N_SP; i++) {
  AZ[i] = rS() * Math.PI * 2;
  RAD[i] = 1.0 + rS() * 3.2;
  R0[i] = 0.95 + rS() * 0.5;
  VV[i] = 3.8 + rS() * 5.8;
  DL[i] = rS() * 0.06;
  S0[i] = 0.5 + rS() * 1.1;
}
for (let f = 0; f <= SP_LAST; f++) {
  const tau = TAU[f];
  for (let i = 0; i < N_SP; i++) {
    const te = tau - T_IMPACT - DL[i];
    const idx = f * N_SP + i;
    if (te <= 0) {
      SP_SCL[idx] = 0;
      SP_POS[idx * 3] = 0;
      SP_POS[idx * 3 + 1] = -10;
      SP_POS[idx * 3 + 2] = 0;
    } else {
      const x = Math.cos(AZ[i]) * (R0[i] + RAD[i] * te);
      let y = 0.95 + VV[i] * te - 0.5 * G * te * te;
      const z = Math.sin(AZ[i]) * (R0[i] + RAD[i] * te);
      if (y < 0.9) {
        SP_SCL[idx] = 0;
        y = -10;
      } else {
        SP_SCL[idx] = S0[i];
      }
      SP_POS[idx * 3] = x;
      SP_POS[idx * 3 + 1] = y;
      SP_POS[idx * 3 + 2] = z;
    }
  }
}

const PASTA_P = new Float32Array(NF * 3);
const PASTA_SUNK = new Float32Array(NF);
{
  const p0x = 116.5, p0y = 2.2, p0z = 1.8;
  const p1x = 120, p1y = 1.35, p1z = 0;
  const t0 = 14.2, tf = 1.8, t1 = t0 + tf;
  const v0x = (p1x - p0x) / tf;
  const v0y = (p1y - p0y + 0.5 * G * tf * tf) / tf;
  const v0z = (p1z - p0z) / tf;
  let x = p0x, y = p0y, z = p0z;
  let vx = v0x, vy = v0y, vz = v0z;
  let step = 0;
  for (let f = 0; f < NF; f++) {
    const t = f / FPS;
    const o = f * 3;
    if (t < t0) {
      PASTA_P[o] = p0x;
      PASTA_P[o + 1] = p0y;
      PASTA_P[o + 2] = p0z;
    } else if (t >= t1) {
      PASTA_P[o] = p1x;
      PASTA_P[o + 1] = p1y;
      PASTA_P[o + 2] = p1z;
    } else {
      const n = Math.round((t - t0) / SUB);
      while (step < n) {
        vy -= G * SUB;
        x += vx * SUB;
        y += vy * SUB;
        z += vz * SUB;
        step++;
      }
      PASTA_P[o] = x;
      PASTA_P[o + 1] = y;
      PASTA_P[o + 2] = z;
    }
    if (t < 16.0) PASTA_SUNK[f] = 0;
    else if (t <= 17.0) PASTA_SUNK[f] = t - 16.0;
    else PASTA_SUNK[f] = 1;
  }
}

const OIL_P = new Float32Array(NF * 3);
const OIL_ON = new Float32Array(NF);
{
  const ox = 238.6, oy0 = 2.1, oz = 0.9;
  const OY = [oy0];
  let oy = oy0;
  let ov = 0;
  while (oy > 0.9) {
    ov += G * SUB;
    oy -= ov * SUB;
    if (oy <= 0.9) oy = 0.9;
    OY.push(oy);
  }
  const N_OIL = OY.length - 1;
  const OIL_DUR = N_OIL * SUB;
  for (let f = 0; f < NF; f++) {
    const t = f / FPS;
    const o = f * 3;
    let y = oy0;
    OIL_ON[f] = 0;
    if (t >= 31.6 && t < 42.5) {
      const p = (t - 31.6) % 3.8;
      if (p < OIL_DUR) {
        OIL_ON[f] = 1;
        const idx = p / SUB;
        const i = Math.floor(idx);
        const a = idx - i;
        const y0 = OY[i];
        const y1 = OY[i + 1];
        y = y0 + (y1 - y0) * a;
      }
    }
    OIL_P[o] = ox;
    OIL_P[o + 1] = y;
    OIL_P[o + 2] = oz;
  }
}

const DP_N = 114;
const DP_P = new Float32Array(DP_N * DP_N * 3);
{
  const rD = rng(4242);
  for (let j = 0; j < DP_N; j++) {
    let x = 357.5, y = 2.6, z = 1.5;
    let vx = 0.8 + rD() * 0.7;
    let vy = 0.2 + rD() * 0.7;
    let vz = -0.4 - rD() * 0.6;
    let frozen = false;
    for (let k = 0; k < DP_N; k++) {
      if (!frozen) {
        vy -= G * SUB;
        x += vx * SUB;
        y += vy * SUB;
        z += vz * SUB;
        if (y < 0.05) {
          y = 0.05;
          vx = 0;
          vy = 0;
          vz = 0;
          frozen = true;
        }
      }
      const o = (j * DP_N + k) * 3;
      DP_P[o] = x;
      DP_P[o + 1] = y;
      DP_P[o + 2] = z;
    }
  }
}

const DG_N = 240;
const DG_FR = 240;
const DG_P = new Float32Array(DG_FR * DG_N * 3);
const DG_S = new Float32Array(DG_FR * DG_N);
{
  const rG = rng(999);
  const bx = new Array(DG_N);
  const by = new Array(DG_N);
  const bz = new Array(DG_N);
  const ph = new Array(DG_N);
  const ax = new Array(DG_N);
  const ay = new Array(DG_N);
  for (let i = 0; i < DG_N; i++) {
    bx[i] = 348 + rG() * 24;
    by[i] = 0.8 + rG() * 3.4;
    bz[i] = -3 + rG() * 6;
    ph[i] = rG() * Math.PI * 2;
    ax[i] = 0.4 + rG() * 0.8;
    ay[i] = 0.2 + rG() * 0.4;
  }
  for (let f = 0; f < DG_FR; f++) {
    const t = f / 30;
    for (let i = 0; i < DG_N; i++) {
      const o = (f * DG_N + i) * 3;
      DG_P[o] = bx[i] + Math.sin(t * 0.5 + ph[i]) * ax[i];
      DG_P[o + 1] = by[i] + Math.sin(t * 0.8 + ph[i] * 1.7) * ay[i];
      DG_P[o + 2] = bz[i] + Math.cos(t * 0.4 + ph[i]) * ax[i];
      DG_S[f * DG_N + i] = 0.9 + 0.4 * Math.sin(t * 1.3 + ph[i]);
    }
  }
}

const FF_N = 320;
const FF_FR = 360;
const FF_P = new Float32Array(FF_FR * FF_N * 3);
const FF_S = new Float32Array(FF_FR * FF_N);
{
  const rF = rng(31337);
  const bx = new Array(FF_N);
  const by = new Array(FF_N);
  const bz = new Array(FF_N);
  const ph = new Array(FF_N);
  for (let i = 0; i < FF_N; i++) {
    const th = rF() * Math.PI * 2;
    const u = rF() * 2 - 1;
    const rr = Math.sqrt(rF());
    const sq = Math.sqrt(1 - u * u);
    bx[i] = 600 + Math.cos(th) * sq * rr * 0.16;
    by[i] = 0.88 + u * 0.05;
    bz[i] = 0.1 + Math.sin(th) * sq * rr * 0.09;
    ph[i] = rF() * 12;
  }
  for (let f = 0; f < FF_FR; f++) {
    const t = f / 30;
    for (let i = 0; i < FF_N; i++) {
      const a = (t + ph[i]) % 12;
      let s;
      if (a < 1.5) s = smooth(0, 1.5, a);
      else if (a < 9) s = 1 + 0.15 * Math.sin(t * 7.5 + ph[i] * 9);
      else if (a < 9.3) s = (Math.floor(ph[i] * 7.13) % 10 < 3 ? 0 : 1);
      else if (a < 10.5) s = 0.9;
      else s = 0.9 - 0.7 * smooth(10.5, 12, a);
      const y = by[i] + 0.01 * Math.sin(t * 2 + ph[i] * 5);
      const o = (f * FF_N + i) * 3;
      FF_P[o] = bx[i];
      FF_P[o + 1] = y;
      FF_P[o + 2] = bz[i];
      FF_S[f * FF_N + i] = s;
    }
  }
}

const F_DRIP_Y = new Float32Array(85);
{
  let y = 1.35;
  let v = 0;
  for (let i = 0; i < 85; i++) {
    v += G * SUB;
    y -= v * SUB;
    F_DRIP_Y[i] = y;
    if (y <= 0.9) {
      for (let k = i + 1; k < 85; k++) F_DRIP_Y[k] = 0.9;
      break;
    }
  }
}

export function buildScene() {
  const group = new THREE.Group();
  const R = {};
  const dummy = new THREE.Object3D();
  const softTex = canvasTex(128, 128, paintSoft());
  const gA = new THREE.Group(); const gB = new THREE.Group(); const gC = new THREE.Group();
  const gD = new THREE.Group(); const gE = new THREE.Group(); const gF = new THREE.Group();
  gB.position.x = 120; gC.position.x = 240; gD.position.x = 360; gE.position.x = 480; gF.position.x = 600;
  group.add(gA, gB, gC, gD, gE, gF);
  R.gA = gA; R.gB = gB; R.gC = gC; R.gD = gD; R.gE = gE; R.gF = gF;

  const CAM = {
    A: [[0,0,7.5,10.5,0,5.5,0],[0.9,0,5.5,8.6,0,4.6,0],[1.6,0,3.1,6.0,0,2.7,0],[2.3,0,2.0,4.6,0,1.7,0],[4.5,1.6,2.2,5.6,0,1.5,0],[8.0,3.0,2.6,7.2,0,1.7,0],[10.32,7,4.0,10,0,2.6,0]],
    AB: [[10.32,30,7,16,70,3,0],[11.0,78,6,13,108,2,0],[11.6,112,3.2,8.5,120,1.6,0]],
    B: [[11.6,112,3.2,8.5,120,1.6,0],[14.2,118.4,2.2,5.4,120,1.2,0],[16.0,119,1.9,4.6,120.2,1.1,0],[20.0,121.6,2.0,5.2,119.4,1.2,0.5],[26.3,118,2.6,7.6,120,1.4,0]],
    C: [[26.3,233,3.0,8.2,238,1.7,0],[30.0,237,2.4,6.4,239.5,1.4,0],[34.09,240.5,2.2,6.0,241.5,1.3,0],[38.0,243,2.0,5.6,243.5,1.2,0.3],[42.51,245,2.6,7.2,244,1.6,0.3]],
    D: [[42.51,351.5,3.2,9.2,358.0,1.7,0.9],[47.0,354.0,2.8,8.4,357.6,1.8,1.2],[52.0,355.5,2.7,8.2,358.2,1.6,0.9],[55.9,357.5,3.0,8.6,359.0,1.5,0.4]],
    FLYDE: [[55.9,380,5.5,13,430,2.6,0],[56.61,472,3.4,7.5,480,1.5,0]],
    E: [[56.61,472,3.4,7.5,480,1.5,0],[60.0,476,2.6,6.0,480,1.3,0],[64.03,478,2.2,5.2,480.5,1.2,0],[68.0,474,2.8,7.2,482,2.0,0],[72.6,470,3.2,8.6,480,1.6,0]],
    F: [[72.6,594,2.6,5.6,600,1.1,0],[80.79,597,2.0,3.8,600,1.0,0],[87.98,598.5,1.7,3.0,600,0.95,0],[93.15,599.35,1.52,1.62,600,0.86,0.08],[100.0,599.5,1.46,1.5,600,0.87,0.1],[107.5,599.65,1.5,1.65,600,0.88,0.1]]
  };
  R.CAM = CAM;

  // ===== SET A inti (lokal, grup gA) =====
  gA.add(new THREE.HemisphereLight(0xeaf6ff, 0x1e3a44, 1.1));
  const sunA = new THREE.DirectionalLight(0xfff2dd, 1.5); sunA.position.set(6, 12, 7); gA.add(sunA);
  const floorA = new THREE.Mesh(new THREE.PlaneGeometry(46, 46), new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, paintUbin('#bfe0da', '#a8d2cc', '#7fa8a2'), { repeat: [6, 6] }), roughness: 0.8 }));
  floorA.rotation.x = -Math.PI / 2; floorA.receiveShadow = true; gA.add(floorA);
  const wallA = new THREE.Mesh(new THREE.PlaneGeometry(34, 13), new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, paintUbin('#cfe8e2', '#bcdcd4', '#8fb3ab'), { repeat: [5, 2] }), roughness: 0.85 }));
  wallA.position.set(0, 6.5, -10.5); wallA.receiveShadow = true; gA.add(wallA);
  const basinA = new THREE.Mesh(lathe([[4.6,-0.7],[5.2,-0.6],[6.4,0],[6.9,1.0],[7.0,2.2],[7.2,2.35]], 56), new THREE.MeshStandardMaterial({ color: 0xf3efe6, roughness: 0.25, metalness: 0.04, side: THREE.DoubleSide }));
  basinA.castShadow = true; basinA.receiveShadow = true; gA.add(basinA);
  const waterTexA = canvasTex(256, 256, paintRiak(), { repeat: [3, 3] });
  const waterA = new THREE.Mesh(new THREE.CircleGeometry(6.35, 48), new THREE.MeshStandardMaterial({ color: 0x2a6f8f, metalness: 0.55, roughness: 0.16, map: waterTexA, transparent: true, opacity: 0.96, emissive: 0x0d3440, emissiveIntensity: 0.55 }));
  waterA.rotation.x = -Math.PI / 2; waterA.position.y = 0.9; gA.add(waterA);
  R.waterTex = waterTexA;
  const woodMatA = new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, paintKayu(), { repeat: [1, 2] }), roughness: 0.8 });
  for (const sx of [-3.6, 3.6]) { const post = new THREE.Mesh(new THREE.BoxGeometry(0.35, 8.6, 0.35), woodMatA); post.position.set(sx, 4.3, 0); post.castShadow = true; gA.add(post); }
  const beamA = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.35, 0.4), woodMatA); beamA.position.set(0, 8.6, 0); beamA.castShadow = true; gA.add(beamA);
  const soapG = new THREE.Group(); soapG.position.set(0, 6.95, 0);
  const soapMesh = new THREE.Mesh(new RoundedBoxGeometry(2.4, 1.2, 1.0, 4, 0.32), new THREE.MeshStandardMaterial({ color: 0xf78fb0, roughness: 0.3, emissive: 0x8a2a4a, emissiveIntensity: 0.35 }));
  soapMesh.castShadow = true; soapG.add(soapMesh);
  const foamBand = new THREE.Mesh(new THREE.TorusGeometry(1.02, 0.15, 8, 32), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55 }));
  foamBand.rotation.x = Math.PI / 2; foamBand.position.y = 0.52; soapG.add(foamBand);
  gA.add(soapG); R.soapG = soapG;
  const ropes = new THREE.Group();
  for (const sx of [-0.8, 0.8]) { const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.7, 6), new THREE.MeshStandardMaterial({ color: 0x8a6a44, roughness: 0.9 })); rope.position.set(sx, 7.75, 0); ropes.add(rope); }
  gA.add(ropes); R.ropes = ropes;
  const splash = new THREE.InstancedMesh(new THREE.SphereGeometry(0.09, 6, 5), new THREE.MeshStandardMaterial({ color: 0xbfe6f2, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.92 }), N_SP);
  splash.instanceMatrix.setUsage(THREE.DynamicDrawUsage); splash.frustumCulled = false; group.add(splash); R.splash = splash;
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 48, 1, true), new THREE.MeshStandardMaterial({ color: 0xd8f2fa, transparent: true, opacity: 0, side: THREE.DoubleSide, roughness: 0.1, metalness: 0.05, depthWrite: false }));
  crown.position.y = 0.95; gA.add(crown); R.crown = crown;
  const ringFoam = new THREE.Mesh(new THREE.TorusGeometry(1, 0.14, 8, 48), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 }));
  ringFoam.rotation.x = Math.PI / 2; ringFoam.position.y = 0.93; gA.add(ringFoam); R.ringFoam = ringFoam;

// properti set A (grup gA)
  const brassA2 = new THREE.MeshStandardMaterial({ color: 0xb0763a, metalness: 0.75, roughness: 0.3 });
  const tapPipeA2 = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.0, 10), brassA2);
  tapPipeA2.position.set(5.2, 2.6, -3.5); tapPipeA2.castShadow = true; gA.add(tapPipeA2);
  const tapNeckA2 = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.7, 10), brassA2);
  tapNeckA2.rotation.z = Math.PI / 2; tapNeckA2.position.set(4.9, 3.05, -3.5); gA.add(tapNeckA2);
  const tapWheelA2 = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.025, 8, 20), brassA2);
  tapWheelA2.rotation.x = Math.PI / 2; tapWheelA2.position.set(5.2, 3.15, -3.5); gA.add(tapWheelA2);
  const railMatA2 = new THREE.MeshStandardMaterial({ color: 0x8a6844, roughness: 0.8 });
  for (const rx of [-7.1, -5.9]) { const postA2 = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.7, 8), railMatA2); postA2.position.set(rx, 0.85, -4); gA.add(postA2); }
  const railBarA2 = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.2, 8), railMatA2);
  railBarA2.rotation.z = Math.PI / 2; railBarA2.position.set(-6.5, 1.65, -4); gA.add(railBarA2);
  const towelA2 = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.5), new THREE.MeshStandardMaterial({ map: canvasTex(128, 128, paintKain('#e8f2f0')), side: THREE.DoubleSide, roughness: 0.9 }));
  towelA2.position.set(-6.5, 0.95, -3.95); gA.add(towelA2);
  const bucketA2 = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.34, 0.6, 14), new THREE.MeshStandardMaterial({ map: canvasTex(128, 128, paintKayu()), roughness: 0.85 }));
  bucketA2.position.set(6.8, 0.3, 3.4); bucketA2.castShadow = true; bucketA2.receiveShadow = true; gA.add(bucketA2);
  for (const by of [0.12, 0.48]) { const bandA2 = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.02, 6, 24), new THREE.MeshStandardMaterial({ color: 0x4a3a28, roughness: 0.7 })); bandA2.rotation.x = Math.PI / 2; bandA2.position.set(6.8, by, 3.4); gA.add(bandA2); }
  const benchTopA2 = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.08, 0.45), railMatA2);
  benchTopA2.position.set(-6.2, 0.45, 3.2); benchTopA2.castShadow = true; gA.add(benchTopA2);
  for (const bx of [-6.55, -5.85]) for (const bz of [3.05, 3.35]) { const legA2 = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.45, 0.07), railMatA2); legA2.position.set(bx, 0.22, bz); gA.add(legA2); }
  const potA2 = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.32, 0.5, 12), new THREE.MeshStandardMaterial({ color: 0xa85f38, roughness: 0.85 }));
  potA2.position.set(-7.5, 0.25, -1); potA2.castShadow = true; gA.add(potA2);
  const leafMatA2 = new THREE.MeshStandardMaterial({ color: 0x4a7a3a, roughness: 0.7, side: THREE.DoubleSide });
  const leafPosA2 = [[-7.5, 0.95, -1, 0.3], [-7.3, 1.05, -0.85, 1.2], [-7.7, 1.0, -1.1, 2.1], [-7.45, 1.15, -0.8, 2.9], [-7.6, 0.85, -1.2, 3.8]];
  for (const lp of leafPosA2) { const leafA2 = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.7), leafMatA2); leafA2.position.set(lp[0], lp[1], lp[2]); leafA2.rotation.set(-0.4, lp[3], 0.15); gA.add(leafA2); }
  const shelfA2 = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.06, 0.4), railMatA2);
  shelfA2.position.set(4.5, 3.2, -10.2); gA.add(shelfA2);
  const bottleColsA2 = [0x7fb069, 0xe07a5f, 0x81b0c0];
  for (let bi = 0; bi < 3; bi++) { const botA2 = new THREE.Mesh(lathe([[0.09,0],[0.12,0.04],[0.1,0.26],[0.05,0.34]], 12), new THREE.MeshStandardMaterial({ color: bottleColsA2[bi], roughness: 0.35 })); botA2.position.set(4.0 + bi * 0.5, 3.23, -10.2); botA2.castShadow = true; gA.add(botA2); }

const a3Keset = new THREE.Mesh(
  new THREE.PlaneGeometry(1.6, 1.0),
  new THREE.MeshStandardMaterial({
    map: canvasTex(128, 128, paintKain('#c98f6a')),
    roughness: 0.95
  })
);
a3Keset.rotation.x = -Math.PI / 2;
a3Keset.position.set(3.5, 0.01, 6.5);
a3Keset.receiveShadow = true;
gA.add(a3Keset);

const a3JendelaMaterialBingkai = new THREE.MeshStandardMaterial({ color: 0x5a4632 });
const a3JendelaBingkai = new THREE.Mesh(
  new THREE.BoxGeometry(2.4, 3.0, 0.1),
  a3JendelaMaterialBingkai
);
a3JendelaBingkai.position.set(-6, 8, -10.4);
gA.add(a3JendelaBingkai);

const a3JendelaKaca = new THREE.Mesh(
  new THREE.PlaneGeometry(2.1, 2.7),
  new THREE.MeshStandardMaterial({
    color: 0xfff6dd,
    emissive: 0xfff0c0,
    emissiveIntensity: 0.7
  })
);
a3JendelaKaca.position.set(-6, 8, -10.33);
gA.add(a3JendelaKaca);

const a3JendelaPalangHorizontal = new THREE.Mesh(
  new THREE.BoxGeometry(2.1, 0.06, 0.03),
  a3JendelaMaterialBingkai
);
a3JendelaPalangHorizontal.position.set(-6, 8, -10.31);
gA.add(a3JendelaPalangHorizontal);

const a3JendelaPalangVertikal = new THREE.Mesh(
  new THREE.BoxGeometry(0.06, 2.7, 0.03),
  a3JendelaMaterialBingkai
);
a3JendelaPalangVertikal.position.set(-6, 8, -10.31);
gA.add(a3JendelaPalangVertikal);

const a3TualaPertama = new THREE.Mesh(
  new THREE.BoxGeometry(0.8, 0.16, 0.55),
  new THREE.MeshStandardMaterial({
    map: canvasTex(128, 128, paintKain('#f2e8f0'))
  })
);
a3TualaPertama.position.set(6.4, 0.08, 5.6);
a3TualaPertama.castShadow = true;
gA.add(a3TualaPertama);

const a3TualaKedua = new THREE.Mesh(
  new THREE.BoxGeometry(0.8, 0.16, 0.55),
  new THREE.MeshStandardMaterial({
    map: canvasTex(128, 128, paintKain('#dcefe8'))
  })
);
a3TualaKedua.position.set(6.4, 0.24, 5.6);
a3TualaKedua.castShadow = true;
gA.add(a3TualaKedua);

const a3MaterialDaun = new THREE.MeshStandardMaterial({
  color: 0x55803f,
  roughness: 0.7,
  side: THREE.DoubleSide
});
const a3RambatPosisi = [
  [8.6, 2.2, -5.5, 0.4],
  [9.2, 3.1, -4.2, 1.3],
  [8.8, 4.0, -3.0, 2.2],
  [9.4, 4.8, -2.2, 0.9],
  [8.7, 3.4, -6.4, 2.7],
  [9.3, 2.5, -3.4, 1.8]
];

for (const [x, y, z, rotY] of a3RambatPosisi) {
  const a3Daun = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.45), a3MaterialDaun);
  a3Daun.position.set(x, y, z);
  a3Daun.rotation.set(-0.3, rotY, 0.1);
  gA.add(a3Daun);
}

const a3MaterialGayung = new THREE.MeshStandardMaterial({
  color: 0x7fb069,
  side: THREE.DoubleSide
});
const a3Gayung = new THREE.Mesh(
  new THREE.SphereGeometry(0.16, 12, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
  a3MaterialGayung
);
a3Gayung.rotation.x = Math.PI;
a3Gayung.position.set(2.8, 2.42, 4.6);
gA.add(a3Gayung);

const a3Gagang = new THREE.Mesh(
  new THREE.CylinderGeometry(0.02, 0.02, 0.3, 8),
  a3MaterialGayung
);
a3Gagang.rotation.z = Math.PI / 2;
a3Gagang.position.set(3.05, 2.45, 4.6);
gA.add(a3Gagang);

const a3Cermin = new THREE.Mesh(
  new THREE.CircleGeometry(0.5, 24),
  new THREE.MeshStandardMaterial({
    color: 0xdfe8ea,
    metalness: 0.9,
    roughness: 0.1
  })
);
a3Cermin.position.set(-2.5, 5.5, -10.4);
gA.add(a3Cermin);

const a3CerminBingkai = new THREE.Mesh(
  new THREE.TorusGeometry(0.5, 0.035, 8, 32),
  new THREE.MeshStandardMaterial({
    color: 0xb0763a,
    metalness: 0.7
  })
);
a3CerminBingkai.position.set(-2.5, 5.5, -10.4);
gA.add(a3CerminBingkai);

const bLight = new THREE.HemisphereLight(0xffe8c8, 0x4a3420, 0.9);
gB.add(bLight);

const bGroundMat = new THREE.MeshStandardMaterial({
  map: canvasTex(512, 512, paintJalan(), { repeat: [5, 5] }),
  roughness: 0.95,
  metalness: 0.02
});
const bGround = new THREE.Mesh(new THREE.PlaneGeometry(46, 46), bGroundMat);
bGround.rotation.x = -Math.PI / 2;
bGround.position.set(0, 0, 0);
gB.add(bGround);

const bBackWallMat = new THREE.MeshStandardMaterial({
  map: canvasTex(512, 192, paintBata(), { repeat: [4, 2] }),
  roughness: 0.9
});
const bBackWall = new THREE.Mesh(new THREE.PlaneGeometry(30, 9), bBackWallMat);
bBackWall.position.set(0, 4.5, -9);
gB.add(bBackWall);

const bSideWallMat = new THREE.MeshStandardMaterial({
  map: canvasTex(256, 192, paintBata(), { repeat: [3, 2] }),
  roughness: 0.9
});
const bSideWall = new THREE.Mesh(new THREE.PlaneGeometry(18, 7), bSideWallMat);
bSideWall.position.set(-11, 3.5, 0);
bSideWall.rotation.y = Math.PI / 2;
gB.add(bSideWall);

const bClayMat = new THREE.MeshStandardMaterial({ color: 0x6e4630, roughness: 0.85 });
const bCauldron = new THREE.Mesh(
  lathe([[0.05, 0], [0.62, 0.06], [0.85, 0.45], [0.88, 0.8], [0.8, 0.95]], 28),
  bClayMat
);
bCauldron.position.set(0, 0.55, 0);
gB.add(bCauldron);

const bDoughMat = new THREE.MeshStandardMaterial({ color: 0xd8c49a, roughness: 0.85 });
const bDough = new THREE.Mesh(new THREE.CircleGeometry(0.72, 32), bDoughMat);
bDough.rotation.x = -Math.PI / 2;
bDough.position.set(0, 1.42, 0);
gB.add(bDough);

const bApiTex = canvasTex(128, 256, paintApi());
const bFlameMat = new THREE.MeshStandardMaterial({
  map: bApiTex,
  transparent: true,
  opacity: 0.85,
  depthWrite: false,
  side: THREE.DoubleSide,
  roughness: 0.5
});
R.flamesB = [];
for (let k = 0; k < 3; k++) {
  const bFlame = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.1), bFlameMat);
  bFlame.position.set(0, 0.45, 0);
  bFlame.rotation.y = k * Math.PI * 2 / 3;
  bFlame.renderOrder = 2;
  gB.add(bFlame);
  R.flamesB.push({ s: bFlame, ph: k * 2.1 });
}

const bWoodMat = new THREE.MeshStandardMaterial({ color: 0x5b3b23, roughness: 0.9 });
const bLogGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.95, 8);
const bLogSpots = [
  [-0.38, 0.16, -0.32],
  [0.38, 0.16, -0.32],
  [-0.38, 0.16, 0.32],
  [0.38, 0.16, 0.32]
];
for (const spot of bLogSpots) {
  const bLog = new THREE.Mesh(bLogGeo, bWoodMat);
  bLog.position.set(spot[0], spot[1], spot[2]);
  bLog.rotation.x = 0.34;
  bLog.rotation.z = spot[0] > 0 ? 0.18 : -0.18;
  gB.add(bLog);
}

const bEmberMat = new THREE.MeshStandardMaterial({
  color: 0xff7a1a,
  emissive: 0xff4d00,
  emissiveIntensity: 1.3,
  roughness: 0.45
});
const bEmberSpots = [
  [-0.28, 0.32, 0.18, 0.11],
  [0.3, 0.28, -0.2, 0.13],
  [-0.12, 0.38, -0.3, 0.1],
  [0.22, 0.34, 0.32, 0.12],
  [-0.35, 0.26, -0.28, 0.14],
  [0.1, 0.24, 0.1, 0.1]
];
for (const spot of bEmberSpots) {
  const bEmber = new THREE.Mesh(new THREE.SphereGeometry(spot[3], 10, 8), bEmberMat);
  bEmber.position.set(spot[0], spot[1], spot[2]);
  gB.add(bEmber);
}

const bFigure = new THREE.Group();
bFigure.position.set(1.6, 0, 0.9);
gB.add(bFigure);

const bClothMat = new THREE.MeshStandardMaterial({ color: 0xb3541e, roughness: 0.9 });
const bBody = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.85, 14), bClothMat);
bBody.position.y = 0.95;
bFigure.add(bBody);

const bSkinMat = new THREE.MeshStandardMaterial({ color: 0xc9a47a, roughness: 0.8 });
const bHead = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), bSkinMat);
bHead.position.y = 1.55;
bFigure.add(bHead);

const bKnot = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.045, 8, 16), bClothMat);
bKnot.position.y = 1.68;
bFigure.add(bKnot);

const bLegMat = new THREE.MeshStandardMaterial({ color: 0x3b2a20, roughness: 0.95 });
const bLegGeo = new THREE.CylinderGeometry(0.09, 0.08, 0.55, 10);
for (const side of [-1, 1]) {
  const bLeg = new THREE.Mesh(bLegGeo, bLegMat);
  bLeg.position.set(side * 0.12, 0.28, 0);
  bFigure.add(bLeg);
}

const bArm = new THREE.Group();
bArm.position.set(1.45, 1.35, 0.75);
gB.add(bArm);
R.armB = bArm;

const bArmMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.62, 8), bClothMat);
bArmMesh.position.y = -0.31;
bArm.add(bArmMesh);

const bPaddleMat = new THREE.MeshStandardMaterial({ color: 0x8a5a2b, roughness: 0.8 });
const bPaddle = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.75, 0.03), bPaddleMat);
bPaddle.position.set(0, -0.62, 0);
bPaddle.rotation.z = 0.12;
bArm.add(bPaddle);

const bPastaMat = new THREE.MeshStandardMaterial({ color: 0xe6d3a3, roughness: 0.9 });
R.pasta = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), bPastaMat);
R.pasta.position.set(PASTA_P.x, PASTA_P.y, PASTA_P.z);
R.pasta.visible = true;
group.add(R.pasta);
R.pastaHome = 'world';

const bStakeMat = new THREE.MeshStandardMaterial({
  map: canvasTex(256, 128, paintPaku(), { repeat: [1, 2] }),
  roughness: 0.85
});
const bStake = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.25, 0.12), bStakeMat);
bStake.position.set(-2.6, 0.62, 1.8);
bStake.rotation.x = -0.28;
gB.add(bStake);

const bTerracottaMat = new THREE.MeshStandardMaterial({ color: 0xa85a32, roughness: 0.92 });
const bJug = new THREE.Mesh(
  lathe([[0.16, 0], [0.3, 0.1], [0.34, 0.4], [0.2, 0.62], [0.24, 0.72]], 24),
  bTerracottaMat
);
bJug.position.set(-3.4, 0, -0.8);
gB.add(bJug);

const bAmphora = new THREE.Mesh(
  lathe([[0.2, 0], [0.36, 0.12], [0.52, 0.45], [0.44, 0.85], [0.3, 1.05], [0.24, 1.12]], 28),
  bTerracottaMat
);
bAmphora.position.set(3.8, 0, -1.6);
gB.add(bAmphora);

const bBasketTex = canvasTex(128, 128, paintKain('#c9a06a'));
const bBasketMat = new THREE.MeshStandardMaterial({ map: bBasketTex, roughness: 0.95 });
const bBasket1 = new THREE.Mesh(new THREE.SphereGeometry(0.55, 18, 12), bBasketMat);
bBasket1.scale.y = 0.75;
bBasket1.position.set(3.2, 0.4, 1.9);
gB.add(bBasket1);

const bBasket2 = new THREE.Mesh(new THREE.SphereGeometry(0.55, 18, 12), bBasketMat);
bBasket2.scale.y = 0.75;
bBasket2.position.set(-3.9, 0.4, 2.6);
gB.add(bBasket2);

const bMatTex = canvasTex(256, 192, paintKain('#a8895c'));
const bMatMat = new THREE.MeshStandardMaterial({ map: bMatTex, roughness: 0.95 });
const bMat = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.8), bMatMat);
bMat.rotation.x = -Math.PI / 2;
bMat.position.set(-1.8, 0.02, 3.4);
gB.add(bMat);

const bWoolMat = new THREE.MeshStandardMaterial({ color: 0xefe9dc, roughness: 0.95 });
const bWoolSpots = [
  [-0.45, 0.16, -0.15],
  [0.1, 0.2, 0.1],
  [-0.2, 0.24, 0.22],
  [0.38, 0.18, -0.25],
  [-0.05, 0.16, -0.35],
  [0.25, 0.26, 0.28],
  [-0.55, 0.22, 0.18]
];
for (const spot of bWoolSpots) {
  const bWool = new THREE.Mesh(new THREE.SphereGeometry(spot[1], 12, 10), bWoolMat);
  bWool.position.set(-1.8 + spot[0], 0.02 + spot[1] + 0.06, 3.4 + spot[2]);
  gB.add(bWool);
}

const bTable = new THREE.Group();
bTable.position.set(2.9, 0, 3.2);
gB.add(bTable);

const bTableWoodMat = new THREE.MeshStandardMaterial({ color: 0x7a5230, roughness: 0.9 });
const bTableTop = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.12, 0.9), bTableWoodMat);
bTableTop.position.y = 0.55;
bTable.add(bTableTop);

const bTableLegGeo = new THREE.CylinderGeometry(0.06, 0.05, 0.52, 8);
const bTableLegSpots = [
  [-0.75, -0.35],
  [0.75, -0.35],
  [-0.75, 0.35],
  [0.75, 0.35]
];
for (const legSpot of bTableLegSpots) {
  const bTableLeg = new THREE.Mesh(bTableLegGeo, bTableWoodMat);
  bTableLeg.position.set(legSpot[0], 0.26, legSpot[1]);
  bTable.add(bTableLeg);
}

const bBowlMat = new THREE.MeshStandardMaterial({ color: 0xb8a184, roughness: 0.8 });
const bOilBowl = new THREE.Mesh(
  lathe([[0.03, 0], [0.16, 0.02], [0.22, 0.1], [0.18, 0.18], [0.1, 0.22]], 16),
  bBowlMat
);
bOilBowl.position.set(0, 0.62, 0);
bTable.add(bOilBowl);

R.steamB = [];
const bSteamMat = new THREE.SpriteMaterial({
  map: softTex,
  transparent: true,
  opacity: 0.55,
  depthWrite: false,
  depthTest: true
});
const bSteamSpots = [
  [0.55, 0.35],
  [-0.45, 0.18],
  [0.2, -0.5],
  [0.7, -0.25],
  [-0.25, 0.55],
  [-0.65, -0.35]
];
for (let k = 0; k < 6; k++) {
  const bSteam = new THREE.Sprite(bSteamMat);
  const bx = bSteamSpots[k][0];
  const bz = bSteamSpots[k][1];
  const sc = 1.2 + k * 0.2;
  bSteam.position.set(bx, 2.0 + Math.abs(bx) * 0.12 + Math.abs(bz) * 0.08, bz);
  bSteam.scale.set(sc, sc, 1);
  gB.add(bSteam);
  R.steamB.push({ s: bSteam, bx, bz, ph: k * 1.7 });
}

const bPalm = new THREE.Group();
bPalm.position.set(-9, 0, -6);
gB.add(bPalm);

const bPalmTrunk = new THREE.Mesh(
  new THREE.CylinderGeometry(0.18, 0.12, 2.8, 8),
  new THREE.MeshStandardMaterial({ color: 0x7a5a36, roughness: 0.9 })
);
bPalmTrunk.position.y = 1.4;
bPalmTrunk.rotation.x = 0.16;
bPalm.add(bPalmTrunk);

const bLeafMat = new THREE.MeshStandardMaterial({
  color: 0x3f7a35,
  roughness: 0.9,
  side: THREE.DoubleSide
});
const bLeafGeo = new THREE.PlaneGeometry(0.95, 0.32);
for (let k = 0; k < 6; k++) {
  const bLeaf = new THREE.Mesh(bLeafGeo, bLeafMat);
  const a = k * Math.PI / 3;
  bLeaf.position.set(Math.cos(a) * 0.35, 2.72 + Math.sin(a) * 0.12, Math.sin(a) * 0.35);
  bLeaf.rotation.set(-0.25, a, 0.18);
  bPalm.add(bLeaf);
}

gC.add(new THREE.HemisphereLight(0xf2e6c8, 0x51604a, 0.9));
const cFloor = new THREE.Mesh(new THREE.PlaneGeometry(46, 46), new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, paintUbin('#ddd2b8', '#cfc09e', '#a08c62'), { repeat: [6, 6] }), roughness: 0.85 }));
cFloor.rotation.x = -Math.PI / 2;
cFloor.receiveShadow = true;
gC.add(cFloor);
const cWall = new THREE.Mesh(new THREE.PlaneGeometry(32, 10), new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, paintBata(), { repeat: [4, 2] }), roughness: 0.9 }));
cWall.position.set(0, 5, -10);
cWall.receiveShadow = true;
gC.add(cWall);
const papyrusC = new THREE.Group();
papyrusC.position.set(-3.6, 0, -1.2);
papyrusC.rotation.y = 0.35;
const cPapyrusWoodMat = new THREE.MeshStandardMaterial({ color: 0x7a5c38 });
const cPapyrusPlane = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 3.4), new THREE.MeshStandardMaterial({ map: canvasTex(512, 640, paintHieroglif()), roughness: 0.8, side: THREE.DoubleSide }));
cPapyrusPlane.position.y = 2.1;
papyrusC.add(cPapyrusPlane);
const cPapyrusPoleLeft = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.9, 8), cPapyrusWoodMat);
cPapyrusPoleLeft.position.set(-1.25, 1.95, 0);
papyrusC.add(cPapyrusPoleLeft);
const cPapyrusPoleRight = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.9, 8), cPapyrusWoodMat);
cPapyrusPoleRight.position.set(1.25, 1.95, 0);
papyrusC.add(cPapyrusPoleRight);
const cPapyrusCrossbar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.7, 8), cPapyrusWoodMat);
cPapyrusCrossbar.position.y = 3.85;
cPapyrusCrossbar.rotation.z = Math.PI / 2;
papyrusC.add(cPapyrusCrossbar);
const cPapyrusBase = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.25, 0.5), cPapyrusWoodMat);
cPapyrusBase.position.y = 0.12;
papyrusC.add(cPapyrusBase);
R.papyrus = papyrusC;
gC.add(papyrusC);
const cMarbleMat = new THREE.MeshStandardMaterial({ color: 0xe8e4dc, roughness: 0.45 });
const cPoolEdgeLongA = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.55, 0.5), cMarbleMat);
cPoolEdgeLongA.position.set(2.2, 0.27, 1.6 - 2.35);
cPoolEdgeLongA.castShadow = true;
cPoolEdgeLongA.receiveShadow = true;
gC.add(cPoolEdgeLongA);
const cPoolEdgeLongB = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.55, 0.5), cMarbleMat);
cPoolEdgeLongB.position.set(2.2, 0.27, 1.6 + 2.35);
cPoolEdgeLongB.castShadow = true;
cPoolEdgeLongB.receiveShadow = true;
gC.add(cPoolEdgeLongB);
const cPoolEdgeSideA = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.55, 4.2), cMarbleMat);
cPoolEdgeSideA.position.set(2.2 - 3.45, 0.27, 1.6);
cPoolEdgeSideA.castShadow = true;
cPoolEdgeSideA.receiveShadow = true;
gC.add(cPoolEdgeSideA);
const cPoolEdgeSideB = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.55, 4.2), cMarbleMat);
cPoolEdgeSideB.position.set(2.2 + 3.45, 0.27, 1.6);
cPoolEdgeSideB.castShadow = true;
cPoolEdgeSideB.receiveShadow = true;
gC.add(cPoolEdgeSideB);
const poolTexC = canvasTex(256, 256, paintRiak(), { repeat: [3, 2] });
const cPoolWater = new THREE.Mesh(new THREE.PlaneGeometry(6.5, 4.3), new THREE.MeshStandardMaterial({ color: 0x2f7f8f, metalness: 0.55, roughness: 0.16, map: poolTexC, transparent: true, opacity: 0.96, emissive: 0x0d3440, emissiveIntensity: 0.5 }));
cPoolWater.rotation.x = -Math.PI / 2;
cPoolWater.position.set(2.2, 0.5, 1.6);
gC.add(cPoolWater);
R.poolTex = poolTexC;
const cPoolStep1 = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.18, 0.5), cMarbleMat);
cPoolStep1.position.set(2.2, 0.09, 4.4);
gC.add(cPoolStep1);
const cPoolStep2 = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.18, 0.5), cMarbleMat);
cPoolStep2.position.set(2.2, 0.27, 4.05);
gC.add(cPoolStep2);
const cColumnProfile = [new THREE.Vector2(0.62, 0), new THREE.Vector2(0.56, 0.25), new THREE.Vector2(0.46, 0.5), new THREE.Vector2(0.43, 4.4), new THREE.Vector2(0.56, 4.75), new THREE.Vector2(0.63, 5.0), new THREE.Vector2(0.6, 5.15)];
const cColumnGeometry = new THREE.LatheGeometry(cColumnProfile, 20);
const cColumnPositions = [[-5.5, -4.5], [7.5, -4.5], [-5.5, 6.5], [7.5, 6.5]];
for (const [x, z] of cColumnPositions) {
  const cColumnBase = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.3, 1.4), cMarbleMat);
  cColumnBase.position.set(x, 0.15, z);
  cColumnBase.castShadow = true;
  cColumnBase.receiveShadow = true;
  gC.add(cColumnBase);
  const cColumn = new THREE.Mesh(cColumnGeometry, cMarbleMat);
  cColumn.position.set(x, 0.3, z);
  cColumn.castShadow = true;
  cColumn.receiveShadow = true;
  gC.add(cColumn);
}
const cEntablature = new THREE.Mesh(new THREE.BoxGeometry(14.5, 0.5, 1.1), cMarbleMat);
cEntablature.position.set(1, 5.75, -4.5);
cEntablature.castShadow = true;
gC.add(cEntablature);

const markSolid = (mesh) => {
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
};

const skinMatC3 = new THREE.MeshStandardMaterial({ color: 0xc9a47a, roughness: 0.8 });
const brassMatC3 = new THREE.MeshStandardMaterial({ color: 0xd4a24a, metalness: 0.8, roughness: 0.25 });
const marbleMatC3 = new THREE.MeshStandardMaterial({ color: 0xe8e4dc });
const terracottaMatC3 = new THREE.MeshStandardMaterial({ color: 0xa85f38 });
const greenMatC3 = new THREE.MeshStandardMaterial({ color: 0x4f7a3a, roughness: 0.8 });
const rackMatC3 = new THREE.MeshStandardMaterial({ color: 0xb08a55, roughness: 0.55 });

const figC3 = new THREE.Group();
figC3.position.set(3.4, 0.55, 3.9);
figC3.rotation.y = 0.2;
gC.add(figC3);

const legL_C3 = markSolid(new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.8, 8), skinMatC3));
legL_C3.position.set(-0.1, 0.4, 0);
figC3.add(legL_C3);

const legR_C3 = markSolid(new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.8, 8), skinMatC3));
legR_C3.position.set(0.1, 0.4, 0);
figC3.add(legR_C3);

const body_C3 = markSolid(new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.21, 0.85, 12), skinMatC3));
body_C3.position.set(0, 1.2, 0);
figC3.add(body_C3);

const head_C3 = markSolid(new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 10), skinMatC3));
head_C3.position.set(0, 1.85, 0);
figC3.add(head_C3);

const armC3 = new THREE.Group();
armC3.position.set(-0.15, 1.55, -0.05);

const armUpper_C3 = markSolid(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.6, 8), skinMatC3));
armUpper_C3.position.set(0, -0.3, 0);
armC3.add(armUpper_C3);

const strigil_C3 = markSolid(new THREE.Mesh(
  new THREE.TorusGeometry(0.17, 0.024, 8, 16, Math.PI * 1.2),
  new THREE.MeshStandardMaterial({ color: 0x9c7a3a, metalness: 0.8, roughness: 0.3 })
));
strigil_C3.position.set(0, -0.62, 0);
strigil_C3.rotation.z = 1.2;
armC3.add(strigil_C3);

figC3.add(armC3);
R.armC = armC3;

const leftArm_C3 = markSolid(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.55, 8), skinMatC3));
leftArm_C3.position.set(0.24, 1.3, 0.05);
leftArm_C3.rotation.x = -0.7;
leftArm_C3.rotation.z = -0.3;
figC3.add(leftArm_C3);

const bottle_C3 = markSolid(new THREE.Mesh(
  lathe([[0.16, 0], [0.2, 0.05], [0.18, 0.5], [0.12, 0.62], [0.08, 0.7], [0.1, 0.78]], 18),
  brassMatC3
));
bottle_C3.position.set(2.5, 0.55, 4.3);
gC.add(bottle_C3);

const funnel_C3 = markSolid(new THREE.Mesh(
  new THREE.ConeGeometry(0.16, 0.22, 14, 1, true),
  brassMatC3
));
funnel_C3.position.set(2.85, 0.62, 4.35);
gC.add(funnel_C3);

const oilDrop_C3 = markSolid(new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), brassMatC3));
oilDrop_C3.scale.y = 1.5;
group.add(oilDrop_C3);
R.oilDrop = oilDrop_C3;

const bench_C3 = markSolid(new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.45, 0.6), marbleMatC3));
bench_C3.position.set(-1.5, 0.22, 5.2);
gC.add(bench_C3);

const clothFoldMat_C3 = paintKain('#e6dcc4');
const clothFoldA_C3 = markSolid(new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.12, 0.5), clothFoldMat_C3));
clothFoldA_C3.position.set(-1.5, 0.51, 5.2);
gC.add(clothFoldA_C3);

const clothFoldB_C3 = markSolid(new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.12, 0.5), clothFoldMat_C3));
clothFoldB_C3.position.set(-1.5, 0.63, 5.2);
gC.add(clothFoldB_C3);

const clothFoldC_C3 = markSolid(new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.12, 0.5), clothFoldMat_C3));
clothFoldC_C3.position.set(-1.5, 0.75, 5.2);
gC.add(clothFoldC_C3);

const lamp_C3 = markSolid(new THREE.Mesh(
  lathe([[0.1, 0], [0.14, 0.05], [0.08, 0.14]], 16),
  brassMatC3
));
lamp_C3.position.set(-5.8, 0.8, -3);
gC.add(lamp_C3);

const flame_C3 = new THREE.Sprite(new THREE.SpriteMaterial({
  map: softTex,
  color: 0xffa040,
  transparent: true,
  opacity: 0.85,
  depthWrite: false
}));
flame_C3.scale.set(0.4, 0.4, 0.4);
flame_C3.position.set(-5.8, 1.05, -3);
gC.add(flame_C3);

const basket_C3 = markSolid(new THREE.Mesh(
  new THREE.CylinderGeometry(0.3, 0.24, 0.5, 10),
  new THREE.MeshStandardMaterial({ color: 0xa8895c })
));
basket_C3.position.set(6.8, 0.25, 3.8);
gC.add(basket_C3);

const pitcher_C3 = markSolid(new THREE.Mesh(
  lathe([[0.14, 0], [0.26, 0.08], [0.3, 0.35], [0.18, 0.55], [0.22, 0.65]], 18),
  terracottaMatC3
));
pitcher_C3.position.set(-6.4, 0, 1.5);
gC.add(pitcher_C3);

const curtainMat_C3 = paintKain('#d9c39a');
curtainMat_C3.side = THREE.DoubleSide;
const curtain_C3 = markSolid(new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.4), curtainMat_C3));
curtain_C3.position.set(0, 2.2, -9.7);
gC.add(curtain_C3);

const pot_C3 = markSolid(new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.26, 0.5, 10), terracottaMatC3));
pot_C3.position.set(7.8, 0.25, -2.5);
gC.add(pot_C3);

const leafGeo_C3 = new THREE.SphereGeometry(0.12, 10, 8);
const leafData_C3 = [
  [0.08, 0.58, 0.08, 0.4, 0.8, 0.2],
  [-0.08, 0.6, 0.05, -0.4, 0.8, -0.2],
  [0.0, 0.66, 0.1, 0, 0.9, 0.3],
  [0.0, 0.62, -0.1, 0, 0.9, -0.3]
];

for (const leafEntry_C3 of leafData_C3) {
  const leaf_C3 = markSolid(new THREE.Mesh(leafGeo_C3, greenMatC3));
  leaf_C3.position.set(leafEntry_C3[0], leafEntry_C3[1], leafEntry_C3[2]);
  leaf_C3.rotation.set(leafEntry_C3[3], leafEntry_C3[4], leafEntry_C3[5]);
  leaf_C3.scale.set(1, 0.45, 0.7);
  gC.add(leaf_C3);
}

const tableTop_C3 = markSolid(new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.12, 0.7), marbleMatC3));
tableTop_C3.position.set(-4.6, 0.6, 3.4);
gC.add(tableTop_C3);

const tableLegA_C3 = markSolid(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.6, 0.12), marbleMatC3));
tableLegA_C3.position.set(-4.95, 0.3, 3.25);
gC.add(tableLegA_C3);

const tableLegB_C3 = markSolid(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.6, 0.12), marbleMatC3));
tableLegB_C3.position.set(-4.25, 0.3, 3.25);
gC.add(tableLegB_C3);

const bowl_C3 = markSolid(new THREE.Mesh(
  lathe([[0.08, 0], [0.16, 0.04], [0.14, 0.12], [0.1, 0.16]], 18),
  marbleMatC3
));
bowl_C3.position.set(-4.6, 0.66, 3.4);
gC.add(bowl_C3);

const rackPostA_C3 = markSolid(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.6, 8), rackMatC3));
rackPostA_C3.position.set(6.2, 0.8, 5.6);
gC.add(rackPostA_C3);

const rackPostB_C3 = markSolid(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.6, 8), rackMatC3));
rackPostB_C3.position.set(7.4, 0.8, 5.6);
gC.add(rackPostB_C3);

const rackBar_C3 = markSolid(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.2, 8), rackMatC3));
rackBar_C3.position.set(6.8, 1.6, 5.6);
rackBar_C3.rotation.z = Math.PI / 2;
gC.add(rackBar_C3);

const towelMat_C3 = paintKain('#e8e2d2');
towelMat_C3.side = THREE.DoubleSide;
const towel_C3 = markSolid(new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.1), towelMat_C3));
towel_C3.position.set(6.8, 1.05, 5.6);
gC.add(towel_C3);

gD.add(new THREE.HemisphereLight(0xcfd4d8, 0x3a362e, 0.75));

const roadD = new THREE.Mesh(
  new THREE.PlaneGeometry(46, 46),
  new THREE.MeshStandardMaterial({
    map: canvasTex(256, 256, paintJalan(), { repeat: [5, 5] }),
    roughness: 0.95
  })
);
roadD.rotation.x = -Math.PI / 2;
roadD.receiveShadow = true;
gD.add(roadD);

const curbD1 = new THREE.Mesh(
  new THREE.BoxGeometry(40, 0.12, 2.2),
  new THREE.MeshStandardMaterial({ color: 0x8a8378, roughness: 0.9 })
);
curbD1.position.set(0, 0.06, -5.2);
curbD1.castShadow = true;
curbD1.receiveShadow = true;
gD.add(curbD1);

const curbD2 = new THREE.Mesh(
  new THREE.BoxGeometry(40, 0.12, 2.2),
  new THREE.MeshStandardMaterial({ color: 0x8a8378, roughness: 0.9 })
);
curbD2.position.set(0, 0.06, 6.4);
curbD2.castShadow = true;
curbD2.receiveShadow = true;
gD.add(curbD2);

const matD1 = new THREE.MeshStandardMaterial({
  map: canvasTex(256, 256, paintBata(), { repeat: [2, 2] }),
  roughness: 0.9
});
const matD2 = new THREE.MeshStandardMaterial({
  map: canvasTex(256, 256, paintKain('#cbb59a'), { repeat: [2, 2] }),
  roughness: 0.9
});
const matD3 = new THREE.MeshStandardMaterial({ color: 0xb8a888, roughness: 0.9 });
const matRoofD = new THREE.MeshStandardMaterial({ color: 0x6e4a30, roughness: 0.9 });
const matDarkD = new THREE.MeshStandardMaterial({ color: 0x3a3128, roughness: 0.95 });

function houseD(x, z, w, h, mat, rotY) {
  const houseGroup = new THREE.Group();

  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, 4), mat);
  body.position.y = h / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  houseGroup.add(body);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(w * 0.78, 1.1, 4), matRoofD);
  roof.position.y = h + 0.55;
  roof.rotation.y = Math.PI / 4;
  roof.castShadow = true;
  roof.receiveShadow = true;
  houseGroup.add(roof);

  const door = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.9, 0.08), matDarkD);
  door.position.set(0.6, 0.95, 2.02);
  door.castShadow = true;
  door.receiveShadow = true;
  houseGroup.add(door);

  const win1 = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.9, 0.08), matDarkD);
  win1.position.set(-w / 4, h * 0.6, 2.02);
  win1.castShadow = true;
  win1.receiveShadow = true;
  houseGroup.add(win1);

  const win2 = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.9, 0.08), matDarkD);
  win2.position.set(w / 4, h * 0.6, 2.02);
  win2.castShadow = true;
  win2.receiveShadow = true;
  houseGroup.add(win2);

  houseGroup.position.set(x, 0, z);
  houseGroup.rotation.y = rotY;
  gD.add(houseGroup);
}

houseD(-13, -7, 5.5, 3.8, matD1, 0);
houseD(-7.5, -7, 4.5, 3.0, matD2, 0);
houseD(-2, -7, 5, 4.4, matD3, 0);
houseD(3.5, -7, 6, 3.4, matD1, 0);
houseD(9, -7, 4.5, 4.0, matD2, 0);
houseD(14, -7, 5.5, 3.2, matD3, 0);
houseD(-11, 8.5, 5, 3.6, matD2, Math.PI);
houseD(-5, 8.5, 6, 4.2, matD3, Math.PI);
houseD(1, 8.5, 4.5, 3.0, matD1, Math.PI);
houseD(7, 8.5, 5.5, 3.8, matD2, Math.PI);
houseD(13, 8.5, 5, 4.4, matD1, Math.PI);

const wellWallD = new THREE.Mesh(
  new THREE.CylinderGeometry(0.75, 0.8, 1.05, 14, 1, true),
  new THREE.MeshStandardMaterial({
    color: 0x8a8378,
    roughness: 0.9,
    side: THREE.DoubleSide
  })
);
wellWallD.position.set(-2.5, 0.52, 1.5);
wellWallD.castShadow = true;
wellWallD.receiveShadow = true;
gD.add(wellWallD);

const wellRimD = new THREE.Mesh(
  new THREE.TorusGeometry(0.75, 0.07, 8, 20),
  new THREE.MeshStandardMaterial({ color: 0x7a7264, roughness: 0.9 })
);
wellRimD.rotation.x = Math.PI / 2;
wellRimD.position.set(-2.5, 1.05, 1.5);
wellRimD.castShadow = true;
wellRimD.receiveShadow = true;
gD.add(wellRimD);

const wellWaterD = new THREE.Mesh(
  new THREE.CircleGeometry(0.68, 20),
  new THREE.MeshStandardMaterial({ color: 0x4a4a3a, roughness: 0.2, metalness: 0.2 })
);
wellWaterD.rotation.x = -Math.PI / 2;
wellWaterD.position.set(-2.5, 0.7, 1.5);
wellWaterD.castShadow = true;
wellWaterD.receiveShadow = true;
gD.add(wellWaterD);

const poleMatD = new THREE.MeshStandardMaterial({ color: 0x6b563c, roughness: 0.9 });
const poleD1 = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.9, 6), poleMatD);
poleD1.position.set(-3.3, 0.95, 1.5);
poleD1.castShadow = true;
poleD1.receiveShadow = true;
gD.add(poleD1);

const poleD2 = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.9, 6), poleMatD);
poleD2.position.set(-1.7, 0.95, 1.5);
poleD2.castShadow = true;
poleD2.receiveShadow = true;
gD.add(poleD2);

const wellRoofD = new THREE.Mesh(new THREE.ConeGeometry(1.15, 0.5, 4), matRoofD);
wellRoofD.position.set(-2.5, 2.1, 1.5);
wellRoofD.rotation.y = Math.PI / 4;
wellRoofD.castShadow = true;
wellRoofD.receiveShadow = true;
gD.add(wellRoofD);

const smallBucketD = new THREE.Mesh(
  lathe([[0.12, 0], [0.17, 0.04], [0.19, 0.26]], 14),
  new THREE.MeshStandardMaterial({ color: 0x8a6844, roughness: 0.9 })
);
smallBucketD.position.set(-2.5, 1.35, 1.5);
smallBucketD.castShadow = true;
smallBucketD.receiveShadow = true;
gD.add(smallBucketD);

const ropeD = new THREE.Mesh(
  new THREE.CylinderGeometry(0.02, 0.02, 0.3, 4),
  matDarkD
);
ropeD.position.set(-2.5, 1.73, 1.5);
ropeD.castShadow = true;
ropeD.receiveShadow = true;
gD.add(ropeD);

const platformD = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.6, 1.8), matD3);
platformD.position.set(-3.6, 0.8, 1.5);
platformD.castShadow = true;
platformD.receiveShadow = true;
gD.add(platformD);

const stairD1 = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.4, 1.2), matD3);
stairD1.position.set(-4.75, 0.2, 1.5);
stairD1.castShadow = true;
stairD1.receiveShadow = true;
gD.add(stairD1);

const stairD2 = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.75, 1.2), matD3);
stairD2.position.set(-4.75, 0.37, 1.5);
stairD2.castShadow = true;
stairD2.receiveShadow = true;
gD.add(stairD2);

const figPourD = new THREE.Group();
figPourD.position.set(-3.6, 1.6, 1.5);
figPourD.rotation.y = Math.PI / 2;

const legMatD = new THREE.MeshStandardMaterial({ color: 0x5a4c3c, roughness: 0.9 });
const legD1 = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.7, 8), legMatD);
legD1.position.set(-0.12, 0.35, 0);
legD1.castShadow = true;
legD1.receiveShadow = true;
figPourD.add(legD1);

const legD2 = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.7, 8), legMatD);
legD2.position.set(0.12, 0.35, 0);
legD2.castShadow = true;
legD2.receiveShadow = true;
figPourD.add(legD2);

const bodyPourD = new THREE.Mesh(
  new THREE.CylinderGeometry(0.17, 0.21, 0.85, 10),
  new THREE.MeshStandardMaterial({ color: 0x7a6a52, roughness: 0.9 })
);
bodyPourD.position.y = 0.95;
bodyPourD.castShadow = true;
bodyPourD.receiveShadow = true;
figPourD.add(bodyPourD);

const headPourD = new THREE.Mesh(
  new THREE.SphereGeometry(0.16, 10, 8),
  new THREE.MeshStandardMaterial({ color: 0xc9a47a, roughness: 0.8 })
);
headPourD.position.y = 1.6;
headPourD.castShadow = true;
headPourD.receiveShadow = true;
figPourD.add(headPourD);

const armPourD = new THREE.Mesh(
  new THREE.CylinderGeometry(0.055, 0.055, 0.7, 6),
  new THREE.MeshStandardMaterial({ color: 0x7a6a52, roughness: 0.9 })
);
armPourD.position.set(-0.22, 1.15, 0.12);
armPourD.rotation.z = Math.PI / 2;
armPourD.castShadow = true;
armPourD.receiveShadow = true;
figPourD.add(armPourD);

gD.add(figPourD);

const bucketDD = new THREE.Group();
bucketDD.position.set(-2.55, 2.62, 1.5);

const bucketMeshD = new THREE.Mesh(
  lathe([[0.16, 0], [0.22, 0.05], [0.26, 0.3], [0.28, 0.38]], 14),
  new THREE.MeshStandardMaterial({ color: 0x8a6844, roughness: 0.9 })
);
bucketMeshD.position.y = -0.38;
bucketMeshD.castShadow = true;
bucketMeshD.receiveShadow = true;
bucketDD.add(bucketMeshD);

const bucketHandleD = new THREE.Mesh(
  new THREE.TorusGeometry(0.24, 0.02, 6, 14, Math.PI),
  new THREE.MeshStandardMaterial({ color: 0x4a3a28, roughness: 0.9 })
);
bucketHandleD.position.y = 0;
bucketHandleD.castShadow = true;
bucketHandleD.receiveShadow = true;
bucketDD.add(bucketHandleD);

gD.add(bucketDD);
R.bucketD = bucketDD;

const pourDD = new THREE.InstancedMesh(
  new THREE.SphereGeometry(0.05, 6, 5),
  new THREE.MeshStandardMaterial({
    color: 0x9aa88e,
    roughness: 0.3,
    transparent: true,
    opacity: 0.85
  }),
  DP_N
);
pourDD.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
group.add(pourDD);
R.pourD = pourDD;

const puddleDD = new THREE.Mesh(
  new THREE.CircleGeometry(1, 24),
  new THREE.MeshStandardMaterial({
    color: 0x6a7256,
    roughness: 0.15,
    metalness: 0.4,
    transparent: true,
    opacity: 0.9
  })
);
puddleDD.rotation.x = -Math.PI / 2;
puddleDD.position.set(358.4, 0.03, 1.0);
group.add(puddleDD);
R.puddleD = puddleDD;

const germsDD = new THREE.InstancedMesh(
  new THREE.SphereGeometry(0.09, 7, 6),
  new THREE.MeshStandardMaterial({
    color: 0x86a860,
    roughness: 0.5,
    emissive: 0x2a4416,
    emissiveIntensity: 0.5
  }),
  DG_N
);
germsDD.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
group.add(germsDD);
R.germs = germsDD;

const poleGeoD3 = new THREE.CylinderGeometry(0.05, 0.05, 2.5, 8);
const poleMatD3 = new THREE.MeshStandardMaterial({ color: 0x6a5138 });
const poleD3a = new THREE.Mesh(poleGeoD3, poleMatD3);
poleD3a.position.set(-8, 1.25, 5.5);
poleD3a.castShadow = true;
poleD3a.receiveShadow = true;
gD.add(poleD3a);
const poleD3b = new THREE.Mesh(poleGeoD3, poleMatD3);
poleD3b.position.set(-3, 1.25, 5.5);
poleD3b.castShadow = true;
poleD3b.receiveShadow = true;
gD.add(poleD3b);

const ropeD3 = new THREE.Mesh(
  new THREE.CylinderGeometry(0.015, 0.015, 5, 6),
  new THREE.MeshStandardMaterial({ color: 0x4a3a28 })
);
ropeD3.rotation.z = Math.PI / 2;
ropeD3.position.set(-5.5, 2.35, 5.5);
ropeD3.castShadow = true;
ropeD3.receiveShadow = true;
gD.add(ropeD3);

const clothColorsD3 = ['#9a8f7a', '#8b93a0', '#a39a86', '#8b93a0', '#9a8f7a'];
const clothsD3 = [];
for (let i = 0; i < clothColorsD3.length; i += 1) {
  const clothGroupD3 = new THREE.Group();
  clothGroupD3.position.set(-7.5 + i * 1.05, 2.35, 5.5);

  const clothMaterialD3 = new THREE.MeshStandardMaterial({
    map: canvasTex(128, 128, paintKain(clothColorsD3[i])),
    side: THREE.DoubleSide,
    roughness: 0.95
  });
  const clothMeshD3 = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 1.25), clothMaterialD3);
  clothMeshD3.position.y = -0.62;
  clothMeshD3.castShadow = true;
  clothMeshD3.receiveShadow = true;
  clothGroupD3.add(clothMeshD3);
  gD.add(clothGroupD3);
  clothsD3.push(clothGroupD3);
}
R.clothsD = clothsD3;

const cartD3 = new THREE.Group();
cartD3.position.set(4.6, 0, 2.6);
cartD3.rotation.y = 0.4;
gD.add(cartD3);

const cartBodyD3 = new THREE.Mesh(
  new THREE.BoxGeometry(1.7, 0.5, 1.0),
  new THREE.MeshStandardMaterial({ color: 0x7a5c38 })
);
cartBodyD3.position.y = 0.55;
cartBodyD3.castShadow = true;
cartBodyD3.receiveShadow = true;
cartD3.add(cartBodyD3);

const wheelGeometryD3 = new THREE.CylinderGeometry(0.42, 0.42, 0.08, 14);
wheelGeometryD3.rotateZ(Math.PI / 2);
const wheelMaterialD3 = new THREE.MeshStandardMaterial({ color: 0x5a4630 });
const wheelD3a = new THREE.Mesh(wheelGeometryD3, wheelMaterialD3);
wheelD3a.position.set(-0.88, 0.42, 0);
wheelD3a.castShadow = true;
wheelD3a.receiveShadow = true;
cartD3.add(wheelD3a);
const wheelD3b = new THREE.Mesh(wheelGeometryD3, wheelMaterialD3);
wheelD3b.position.set(0.88, 0.42, 0);
wheelD3b.castShadow = true;
wheelD3b.receiveShadow = true;
cartD3.add(wheelD3b);

const handleD3a = new THREE.Mesh(
  new THREE.CylinderGeometry(0.03, 0.03, 1.1, 6),
  new THREE.MeshStandardMaterial({ color: 0x5a4630 })
);
handleD3a.rotation.x = 1.1;
handleD3a.position.set(-0.35, 0.45, -0.9);
handleD3a.castShadow = true;
handleD3a.receiveShadow = true;
cartD3.add(handleD3a);
const handleD3b = new THREE.Mesh(
  new THREE.CylinderGeometry(0.03, 0.03, 1.1, 6),
  new THREE.MeshStandardMaterial({ color: 0x5a4630 })
);
handleD3b.rotation.x = 1.1;
handleD3b.position.set(0.35, 0.45, -0.9);
handleD3b.castShadow = true;
handleD3b.receiveShadow = true;
cartD3.add(handleD3b);

const loadD3a = new THREE.Mesh(
  new THREE.SphereGeometry(0.4, 10, 8),
  new THREE.MeshStandardMaterial({ color: 0xa89878 })
);
loadD3a.scale.set(1, 0.6, 1);
loadD3a.position.set(-0.45, 1.04, 0);
loadD3a.castShadow = true;
loadD3a.receiveShadow = true;
cartD3.add(loadD3a);
const loadD3b = new THREE.Mesh(
  new THREE.SphereGeometry(0.4, 10, 8),
  new THREE.MeshStandardMaterial({ color: 0xa89878 })
);
loadD3b.scale.set(1, 0.6, 1);
loadD3b.position.set(0.45, 1.04, 0);
loadD3b.castShadow = true;
loadD3b.receiveShadow = true;
cartD3.add(loadD3b);

const pileGeometryD3 = new THREE.SphereGeometry(0.42, 10, 8);
const pileMaterialD3 = new THREE.MeshStandardMaterial({ color: 0x8f8a7c, roughness: 1 });
const pileD3a = new THREE.Mesh(pileGeometryD3, pileMaterialD3);
pileD3a.position.set(-7.5, 0.2, 3.4);
pileD3a.scale.set(1, 0.55, 1);
pileD3a.castShadow = true;
pileD3a.receiveShadow = true;
gD.add(pileD3a);
const pileD3b = new THREE.Mesh(pileGeometryD3, pileMaterialD3);
pileD3b.position.set(-7.0, 0.2, 3.9);
pileD3b.scale.set(1, 0.55, 1);
pileD3b.castShadow = true;
pileD3b.receiveShadow = true;
gD.add(pileD3b);
const pileD3c = new THREE.Mesh(pileGeometryD3, pileMaterialD3);
pileD3c.position.set(-7.3, 0.45, 3.6);
pileD3c.scale.set(1, 0.55, 1);
pileD3c.castShadow = true;
pileD3c.receiveShadow = true;
gD.add(pileD3c);
const pileD3d = new THREE.Mesh(pileGeometryD3, pileMaterialD3);
pileD3d.position.set(-6.7, 0.18, 3.2);
pileD3d.scale.set(1, 0.55, 1);
pileD3d.castShadow = true;
pileD3d.receiveShadow = true;
gD.add(pileD3d);

const basketGeometryD3 = new THREE.CylinderGeometry(0.34, 0.28, 0.3, 12);
const basketMaterialD3 = new THREE.MeshStandardMaterial({ color: 0x7a5c38 });
const basketD3a = new THREE.Mesh(basketGeometryD3, basketMaterialD3);
basketD3a.position.set(7.8, 0.15, -2);
basketD3a.castShadow = true;
basketD3a.receiveShadow = true;
gD.add(basketD3a);
const basketD3b = new THREE.Mesh(basketGeometryD3, basketMaterialD3);
basketD3b.position.set(7.8, 0.45, -2);
basketD3b.castShadow = true;
basketD3b.receiveShadow = true;
gD.add(basketD3b);
const basketD3c = new THREE.Mesh(basketGeometryD3, basketMaterialD3);
basketD3c.position.set(7.8, 0.75, -2);
basketD3c.castShadow = true;
basketD3c.receiveShadow = true;
gD.add(basketD3c);

const benchD3 = new THREE.Group();
benchD3.position.set(1.5, 0, 4.6);
gD.add(benchD3);

const benchTopD3 = new THREE.Mesh(
  new THREE.BoxGeometry(1.9, 0.08, 0.45),
  new THREE.MeshStandardMaterial({ color: 0x7a5c38 })
);
benchTopD3.position.y = 0.45;
benchTopD3.castShadow = true;
benchTopD3.receiveShadow = true;
benchD3.add(benchTopD3);

const benchLegGeometryD3 = new THREE.CylinderGeometry(0.05, 0.05, 0.45, 8);
const benchLegMaterialD3 = new THREE.MeshStandardMaterial({ color: 0x7a5c38 });
const benchLegPositionsD3 = [
  [-0.8, 0.225, -0.15],
  [-0.8, 0.225, 0.15],
  [0.8, 0.225, -0.15],
  [0.8, 0.225, 0.15]
];
for (const benchLegPositionD3 of benchLegPositionsD3) {
  const benchLegD3 = new THREE.Mesh(benchLegGeometryD3, benchLegMaterialD3);
  benchLegD3.position.set(benchLegPositionD3[0], benchLegPositionD3[1], benchLegPositionD3[2]);
  benchLegD3.castShadow = true;
  benchLegD3.receiveShadow = true;
  benchD3.add(benchLegD3);
}

const cageTextureD3 = canvasTex(128, 128, paintKain('#a89878'));
const cageMaterialD3 = new THREE.MeshStandardMaterial({ map: cageTextureD3 });
const cageGeometryD3 = new THREE.SphereGeometry(0.5, 10, 8);
const cageD3a = new THREE.Mesh(cageGeometryD3, cageMaterialD3);
cageD3a.position.set(9.5, 0.38, 3.2);
cageD3a.scale.set(1, 0.78, 1);
cageD3a.castShadow = true;
cageD3a.receiveShadow = true;
gD.add(cageD3a);
const cageD3b = new THREE.Mesh(cageGeometryD3, cageMaterialD3);
cageD3b.position.set(10.3, 0.38, 2.7);
cageD3b.scale.set(1, 0.78, 1);
cageD3b.castShadow = true;
cageD3b.receiveShadow = true;
gD.add(cageD3b);
const cageD3c = new THREE.Mesh(cageGeometryD3, cageMaterialD3);
cageD3c.position.set(9.8, 0.85, 3.0);
cageD3c.scale.set(1, 0.78, 1);
cageD3c.castShadow = true;
cageD3c.receiveShadow = true;
gD.add(cageD3c);

const lanternPoleD3 = new THREE.Mesh(
  new THREE.CylinderGeometry(0.05, 0.05, 2.6, 8),
  new THREE.MeshStandardMaterial({ color: 0x4a3a28 })
);
lanternPoleD3.position.set(-9.5, 1.3, -3);
lanternPoleD3.castShadow = true;
lanternPoleD3.receiveShadow = true;
gD.add(lanternPoleD3);

const lanternBoxD3 = new THREE.Mesh(
  new THREE.BoxGeometry(0.26, 0.32, 0.26),
  new THREE.MeshStandardMaterial({ color: 0x3a3128 })
);
lanternBoxD3.position.set(-9.5, 2.6, -3);
lanternBoxD3.castShadow = true;
lanternBoxD3.receiveShadow = true;
gD.add(lanternBoxD3);

const lanternCoreD3 = new THREE.Mesh(
  new THREE.BoxGeometry(0.16, 0.2, 0.16),
  new THREE.MeshStandardMaterial({
    color: 0xffc37a,
    emissive: 0xff9a3c,
    emissiveIntensity: 0.7
  })
);
lanternCoreD3.position.set(-9.5, 2.6, -3);
lanternCoreD3.castShadow = true;
lanternCoreD3.receiveShadow = true;
gD.add(lanternCoreD3);

const figD3 = new THREE.Group();
figD3.position.set(2.0, 0, -1.5);
figD3.rotation.y = -0.5;
gD.add(figD3);

const figLegGeometryD3 = new THREE.CylinderGeometry(0.055, 0.055, 0.75, 8);
const figLegMaterialD3 = new THREE.MeshStandardMaterial({ color: 0x4c4238 });
const figLegD3a = new THREE.Mesh(figLegGeometryD3, figLegMaterialD3);
figLegD3a.position.set(-0.09, 0.37, 0);
figLegD3a.castShadow = true;
figLegD3a.receiveShadow = true;
figD3.add(figLegD3a);
const figLegD3b = new THREE.Mesh(figLegGeometryD3, figLegMaterialD3);
figLegD3b.position.set(0.09, 0.37, 0);
figLegD3b.castShadow = true;
figLegD3b.receiveShadow = true;
figD3.add(figLegD3b);

const figBodyD3 = new THREE.Mesh(
  new THREE.CylinderGeometry(0.17, 0.21, 0.85, 12),
  new THREE.MeshStandardMaterial({ color: 0x6a5a48 })
);
figBodyD3.position.y = 1.15;
figBodyD3.castShadow = true;
figBodyD3.receiveShadow = true;
figD3.add(figBodyD3);

const figHeadD3 = new THREE.Mesh(
  new THREE.SphereGeometry(0.16, 16, 12),
  new THREE.MeshStandardMaterial({ color: 0xc9a47a })
);
figHeadD3.position.y = 1.78;
figHeadD3.castShadow = true;
figHeadD3.receiveShadow = true;
figD3.add(figHeadD3);

const armD3 = new THREE.Group();
armD3.position.set(0.2, 1.5, 0);
figD3.add(armD3);

const upperArmD3 = new THREE.Mesh(
  new THREE.CylinderGeometry(0.05, 0.05, 0.4, 8),
  new THREE.MeshStandardMaterial({ color: 0x6a5a48 })
);
upperArmD3.position.y = -0.2;
upperArmD3.castShadow = true;
upperArmD3.receiveShadow = true;
armD3.add(upperArmD3);

const forearmD3 = new THREE.Mesh(
  new THREE.CylinderGeometry(0.045, 0.045, 0.38, 8),
  new THREE.MeshStandardMaterial({ color: 0x6a5a48 })
);
forearmD3.position.set(0, -0.4, 0.08);
forearmD3.rotation.x = -1.9;
forearmD3.castShadow = true;
forearmD3.receiveShadow = true;
armD3.add(forearmD3);

R.armD = armD3;
R.figD = figD3;

gE.add(new THREE.HemisphereLight(0xf5e8d0, 0x40382a, 0.85));

const floorE = new THREE.Mesh(
  new THREE.PlaneGeometry(40, 40),
  new THREE.MeshStandardMaterial({
    map: canvasTex(256, 256, paintCatur(), { repeat: [7, 7] }),
    roughness: 0.85
  })
);
floorE.rotation.x = -Math.PI / 2;
floorE.receiveShadow = true;
gE.add(floorE);

const wallE = new THREE.Mesh(
  new THREE.PlaneGeometry(30, 10),
  new THREE.MeshStandardMaterial({ color: 0xd8cbb2, roughness: 0.95 })
);
wallE.position.set(0, 5, -8);
wallE.receiveShadow = true;
gE.add(wallE);

for (const wx of [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4]) {
  const windowFrameE = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 1.7, 0.1),
    new THREE.MeshStandardMaterial({ color: 0x6a5138 })
  );
  windowFrameE.position.set(wx, 5.6, -7.92);
  gE.add(windowFrameE);

  const windowGlassE = new THREE.Mesh(
    new THREE.PlaneGeometry(1.3, 1.5),
    new THREE.MeshStandardMaterial({
      color: 0xfff3d0,
      emissive: 0xffedb8,
      emissiveIntensity: 0.35
    })
  );
  windowGlassE.position.set(wx, 5.6, -7.86);
  gE.add(windowGlassE);
}

const doorE = new THREE.Mesh(
  new THREE.BoxGeometry(1.3, 2.6, 0.1),
  new THREE.MeshStandardMaterial({ color: 0x7a5c38 })
);
doorE.position.set(9, 1.3, -7.9);
gE.add(doorE);

const doorArchE = new THREE.Mesh(
  new THREE.CylinderGeometry(0.65, 0.65, 0.1, 16, 1, false, 0, Math.PI),
  new THREE.MeshStandardMaterial({ color: 0x7a5c38 })
);
doorArchE.position.set(9, 2.6, -7.9);
doorArchE.rotation.z = 0;
doorArchE.rotation.x = Math.PI / 2;
gE.add(doorArchE);

const boardE = new THREE.Mesh(
  new THREE.PlaneGeometry(5.2, 3.4),
  new THREE.MeshStandardMaterial({
    map: canvasTex(512, 320, paintKapur()),
    roughness: 0.9
  })
);
boardE.position.set(2.5, 3.1, -7.85);
gE.add(boardE);

const boardFrameMatE = new THREE.MeshStandardMaterial({ color: 0x6a5138, roughness: 0.85 });
const boardFrameTopE = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.12, 0.06), boardFrameMatE);
boardFrameTopE.position.set(2.5, 4.85, -7.84);
gE.add(boardFrameTopE);
const boardFrameBottomE = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.12, 0.06), boardFrameMatE);
boardFrameBottomE.position.set(2.5, 1.35, -7.84);
gE.add(boardFrameBottomE);
const boardFrameLeftE = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.6, 0.06), boardFrameMatE);
boardFrameLeftE.position.set(-0.15, 3.1, -7.84);
gE.add(boardFrameLeftE);
const boardFrameRightE = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.6, 0.06), boardFrameMatE);
boardFrameRightE.position.set(5.15, 3.1, -7.84);
gE.add(boardFrameRightE);

const barMatE = new THREE.MeshStandardMaterial({ color: 0xb3402f, roughness: 0.5 });
R.barMat = barMatE;
R.barFull = [18.3, 17.8, 18.1, 17.2, 16.5, 17.9, 18.0, 17.4];
R.barLow = [2.0, 1.8, 2.2, 1.6, 1.9, 2.1, 1.7, 2.0];
const barsE = [];
const barGeoE = new THREE.BoxGeometry(0.42, 1, 0.42);
barGeoE.translate(0, 0.5, 0);
for (let i = 0; i < 8; i++) {
  const barE = new THREE.Mesh(barGeoE, barMatE);
  barE.position.set(0.4 + i * 0.62, 1.05, -7.3);
  barE.scale.y = R.barFull[i] * 0.13;
  barE.castShadow = true;
  gE.add(barE);
  barsE.push(barE);
}
R.bars = barsE;

const barWoodMatE = new THREE.MeshStandardMaterial({ color: 0x6a5138 });
const barBaseE = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.18, 0.8), barWoodMatE);
barBaseE.position.set(2.5, 0.96, -7.3);
gE.add(barBaseE);
const barLegLeftE = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.9, 0.6), barWoodMatE);
barLegLeftE.position.set(0.2, 0.45, -7.3);
gE.add(barLegLeftE);
const barLegRightE = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.9, 0.6), barWoodMatE);
barLegRightE.position.set(4.8, 0.45, -7.3);
gE.add(barLegRightE);

const sinkMatE = new THREE.MeshStandardMaterial({ color: 0x8a6844 });
const sinkTopE = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.1, 1.0), sinkMatE);
sinkTopE.position.set(-1.2, 0.92, 0.6);
gE.add(sinkTopE);
const sinkLeg1E = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.9, 0.08), sinkMatE);
sinkLeg1E.position.set(-2.25, 0.45, 0.2);
gE.add(sinkLeg1E);
const sinkLeg2E = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.9, 0.08), sinkMatE);
sinkLeg2E.position.set(-0.15, 0.45, 0.2);
gE.add(sinkLeg2E);
const sinkLeg3E = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.9, 0.08), sinkMatE);
sinkLeg3E.position.set(-2.25, 0.45, 1.0);
gE.add(sinkLeg3E);
const sinkLeg4E = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.9, 0.08), sinkMatE);
sinkLeg4E.position.set(-0.15, 0.45, 1.0);
gE.add(sinkLeg4E);

const basinE = new THREE.Mesh(
  lathe([[0.08, 0], [0.3, 0.04], [0.42, 0.16], [0.46, 0.24]], 20),
  new THREE.MeshStandardMaterial({
    color: 0xf0ece2,
    side: THREE.DoubleSide
  })
);
basinE.position.set(-1.2, 0.97, 0.6);
gE.add(basinE);

const waterE = new THREE.Mesh(
  new THREE.CircleGeometry(0.38, 20),
  new THREE.MeshStandardMaterial({ color: 0xb9c9c2, roughness: 0.2 })
);
waterE.rotation.x = -Math.PI / 2;
waterE.position.set(-1.2, 1.13, 0.6);
gE.add(waterE);

const pitcherE = new THREE.Mesh(
  lathe([[0.09, 0], [0.15, 0.05], [0.12, 0.3], [0.07, 0.38]], 14),
  new THREE.MeshStandardMaterial({ color: 0xb0763a, metalness: 0.6 })
);
pitcherE.position.set(-0.3, 0.97, 0.3);
gE.add(pitcherE);

const towelE = new THREE.Mesh(
  new THREE.PlaneGeometry(0.4, 0.6),
  new THREE.MeshStandardMaterial({
    color: 0xe8e2d2,
    roughness: 0.95,
    side: THREE.DoubleSide
  })
);
towelE.position.set(-2.35, 0.7, 0.6);
towelE.rotation.y = Math.PI / 2;
gE.add(towelE);

const skinMatE = new THREE.MeshStandardMaterial({ color: 0xc9a47a });
const coatMatE = new THREE.MeshStandardMaterial({ color: 0xe8e2d4 });
const darkMatE = new THREE.MeshStandardMaterial({ color: 0x4c4238 });
const docE = new THREE.Group();
docE.position.set(-1.2, 0, 1.15);
docE.rotation.y = Math.PI;
gE.add(docE);

const doctorLegLeftE = new THREE.Mesh(
  new THREE.CylinderGeometry(0.055, 0.055, 0.8, 8),
  darkMatE
);
doctorLegLeftE.position.set(-0.09, 0.4, 0);
doctorLegLeftE.castShadow = true;
docE.add(doctorLegLeftE);

const doctorLegRightE = new THREE.Mesh(
  new THREE.CylinderGeometry(0.055, 0.055, 0.8, 8),
  darkMatE
);
doctorLegRightE.position.set(0.09, 0.4, 0);
doctorLegRightE.castShadow = true;
docE.add(doctorLegRightE);

const doctorBodyE = new THREE.Mesh(
  new THREE.CylinderGeometry(0.18, 0.23, 0.9, 12),
  coatMatE
);
doctorBodyE.position.set(0, 1.0, 0);
doctorBodyE.castShadow = true;
docE.add(doctorBodyE);

const doctorHeadE = new THREE.Mesh(
  new THREE.SphereGeometry(0.17, 14, 10),
  skinMatE
);
doctorHeadE.position.set(0, 1.68, 0);
doctorHeadE.castShadow = true;
docE.add(doctorHeadE);

const doctorCapE = new THREE.Mesh(
  new THREE.PlaneGeometry(0.34, 0.6),
  new THREE.MeshStandardMaterial({
    color: 0xd8d2c2,
    side: THREE.DoubleSide
  })
);
doctorCapE.position.set(0, 1.0, 0.2);
doctorCapE.castShadow = true;
docE.add(doctorCapE);

const armEE = new THREE.Group();
armEE.position.set(0.22, 1.42, 0.05);

const doctorArmE = new THREE.Mesh(
  new THREE.CylinderGeometry(0.05, 0.05, 0.58, 8),
  coatMatE
);
doctorArmE.position.set(0, -0.29, 0);
doctorArmE.castShadow = true;
armEE.add(doctorArmE);

const doctorHandE = new THREE.Mesh(
  new THREE.SphereGeometry(0.055, 8, 6),
  skinMatE
);
doctorHandE.position.set(0, -0.6, 0);
doctorHandE.castShadow = true;
armEE.add(doctorHandE);

docE.add(armEE);
R.armE = armEE;

const doctorLeftArmE = new THREE.Mesh(
  new THREE.CylinderGeometry(0.05, 0.05, 0.55, 8),
  coatMatE
);
doctorLeftArmE.position.set(-0.26, 1.25, 0.1);
doctorLeftArmE.rotation.x = -0.5;
doctorLeftArmE.rotation.z = 0.3;
doctorLeftArmE.castShadow = true;
docE.add(doctorLeftArmE);

const blanketsE4 = [];

function bedE4(x, z, rotY) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;

  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 0.35, 1.0),
    new THREE.MeshStandardMaterial({ color: 0x5a4632, roughness: 0.85 })
  );
  frame.position.y = 0.45;
  frame.castShadow = true;
  frame.receiveShadow = true;
  g.add(frame);

  const head = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.9, 1.0),
    frame.material
  );
  head.position.set(-1.05, 0.65, 0);
  head.castShadow = true;
  g.add(head);

  const mat = new THREE.Mesh(
    new THREE.BoxGeometry(2.0, 0.18, 0.92),
    new THREE.MeshStandardMaterial({ color: 0xe2dccb, roughness: 0.9 })
  );
  mat.position.y = 0.7;
  mat.castShadow = true;
  g.add(mat);

  const pil = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 0.12, 0.6),
    new THREE.MeshStandardMaterial({ color: 0xefe9da, roughness: 0.9 })
  );
  pil.position.set(-0.7, 0.82, 0);
  g.add(pil);

  const blk = new THREE.Mesh(
    new THREE.BoxGeometry(1.3, 0.1, 0.92),
    new THREE.MeshStandardMaterial({ color: 0xb09a7a, roughness: 0.95 })
  );
  blk.position.set(0.3, 0.8, 0);
  blk.castShadow = true;
  g.add(blk);
  blanketsE4.push(blk);
}

bedE4(-5.5, -3.5, 0.15);
bedE4(5.8, -3.2, -0.2);
R.blankets = blanketsE4;

const lampE4 = new THREE.Group();
lampE4.position.set(0, 4.6, 0.5);

const lampCordE4 = new THREE.Mesh(
  new THREE.CylinderGeometry(0.02, 0.02, 1.2, 6),
  new THREE.MeshStandardMaterial({ color: 0x4a3a28 })
);
lampCordE4.position.y = -0.6;
lampE4.add(lampCordE4);

const lampShadeE4 = new THREE.Mesh(
  new THREE.ConeGeometry(0.42, 0.3, 20, 1, true),
  new THREE.MeshStandardMaterial({
    color: 0xb0763a,
    metalness: 0.6,
    roughness: 0.35,
    side: THREE.DoubleSide
  })
);
lampShadeE4.position.y = -1.25;
lampE4.add(lampShadeE4);

const lampBulbE4 = new THREE.Mesh(
  new THREE.SphereGeometry(0.09, 10, 8),
  new THREE.MeshStandardMaterial({
    color: 0xffd9a0,
    emissive: 0xffc37a,
    emissiveIntensity: 1.2
  })
);
lampBulbE4.position.y = -1.35;
lampE4.add(lampBulbE4);

gE.add(lampE4);
R.lampE = lampE4;

const cabinetBodyE4 = new THREE.Mesh(
  new THREE.BoxGeometry(1.4, 2.4, 0.5),
  new THREE.MeshStandardMaterial({ color: 0x7a6248 })
);
cabinetBodyE4.position.set(-7.5, 1.2, -6);
cabinetBodyE4.castShadow = true;
gE.add(cabinetBodyE4);

const cabinetDoorE4 = new THREE.Mesh(
  new THREE.PlaneGeometry(1.1, 1.9),
  new THREE.MeshStandardMaterial({
    color: 0xcfe0e2,
    metalness: 0.4,
    roughness: 0.1,
    transparent: true,
    opacity: 0.5
  })
);
cabinetDoorE4.position.set(-7.5, 1.3, -5.73);
gE.add(cabinetDoorE4);

const bottleColorsE4 = [0x7fb069, 0xb0763a, 0x81b0c0];
[[-7.8, 0.8], [-7.5, 1.4], [-7.2, 2.0]].forEach(([x, y], index) => {
  const bottleE4 = new THREE.Mesh(
    lathe([[0.07, 0], [0.1, 0.03], [0.08, 0.2], [0.04, 0.26]], 10),
    new THREE.MeshStandardMaterial({ color: bottleColorsE4[index] })
  );
  bottleE4.position.set(x, y, -6);
  gE.add(bottleE4);
});

const clockFaceE4 = new THREE.Mesh(
  new THREE.CircleGeometry(0.42, 24),
  new THREE.MeshStandardMaterial({ color: 0xf2eee2 })
);
clockFaceE4.position.set(-3.5, 3.4, -7.9);
gE.add(clockFaceE4);

const clockRimE4 = new THREE.Mesh(
  new THREE.TorusGeometry(0.42, 0.04, 8, 28),
  new THREE.MeshStandardMaterial({ color: 0x5a4632 })
);
clockRimE4.position.copy(clockFaceE4.position);
gE.add(clockRimE4);

const clockHandLongE4 = new THREE.Mesh(
  new THREE.BoxGeometry(0.03, 0.3, 0.01),
  new THREE.MeshStandardMaterial({ color: 0x333333 })
);
clockHandLongE4.position.set(-3.5, 3.4, -7.87);
clockHandLongE4.rotation.z = -0.7;
gE.add(clockHandLongE4);

const clockHandShortE4 = new THREE.Mesh(
  new THREE.BoxGeometry(0.03, 0.2, 0.01),
  new THREE.MeshStandardMaterial({ color: 0x333333 })
);
clockHandShortE4.position.set(-3.5, 3.4, -7.87);
clockHandShortE4.rotation.z = 1.9;
gE.add(clockHandShortE4);

const e5RackBoard = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.06, 0.35), new THREE.MeshStandardMaterial({ color: 0x6a5138 }));
e5RackBoard.position.set(6.8, 2.2, -7.8);
e5RackBoard.castShadow = true;
e5RackBoard.receiveShadow = true;
gE.add(e5RackBoard);

const e5BottleColors = [0x7fb069, 0xb0763a, 0x81b0c0, 0xc96f4a];
for (let i = 0; i < 4; i += 1) {
  const e5Bottle = new THREE.Mesh(lathe([[0.07, 0], [0.1, 0.03], [0.08, 0.22], [0.04, 0.28]], 10), new THREE.MeshStandardMaterial({ color: e5BottleColors[i], roughness: 0.35 }));
  e5Bottle.position.set(6.25 + i * 0.37, 2.23, -7.8);
  e5Bottle.castShadow = true;
  e5Bottle.receiveShadow = true;
  gE.add(e5Bottle);
}

function chairE5(x, z, rotY) {
  const e5ChairGroup = new THREE.Group();
  e5ChairGroup.position.set(x, 0, z);
  e5ChairGroup.rotation.y = rotY;

  const e5Seat = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.05, 0.45), new THREE.MeshStandardMaterial({ color: 0x7a5c38 }));
  e5Seat.position.set(0, 0.45, 0);
  e5Seat.castShadow = true;
  e5Seat.receiveShadow = true;
  e5ChairGroup.add(e5Seat);

  const e5Backrest = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.6, 0.05), new THREE.MeshStandardMaterial({ color: 0x7a5c38 }));
  e5Backrest.position.set(0, 0.85, -0.2);
  e5Backrest.castShadow = true;
  e5Backrest.receiveShadow = true;
  e5ChairGroup.add(e5Backrest);

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const e5ChairLeg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.45, 0.05), new THREE.MeshStandardMaterial({ color: 0x7a5c38 }));
      e5ChairLeg.position.set(sx * 0.18, 0.22, sz * 0.18);
      e5ChairLeg.castShadow = true;
      e5ChairLeg.receiveShadow = true;
      e5ChairGroup.add(e5ChairLeg);
    }
  }

  gE.add(e5ChairGroup);
}

chairE5(3.4, 2.8, -0.4);
chairE5(4.3, 3.1, 0.3);

const e5Ashtray = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.24, 0.42, 12), new THREE.MeshStandardMaterial({ color: 0x9aa0a2, metalness: 0.4, roughness: 0.4 }));
e5Ashtray.position.set(-2.6, 0.21, 1.9);
e5Ashtray.castShadow = true;
e5Ashtray.receiveShadow = true;
gE.add(e5Ashtray);

const e5AshtraySurface = new THREE.Mesh(new THREE.CircleGeometry(0.27, 14), new THREE.MeshStandardMaterial({ color: 0xeef2ee }));
e5AshtraySurface.position.set(-2.6, 0.4, 1.9);
e5AshtraySurface.rotation.x = -Math.PI / 2;
e5AshtraySurface.castShadow = true;
e5AshtraySurface.receiveShadow = true;
gE.add(e5AshtraySurface);

const e5BrushHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.3, 8), new THREE.MeshStandardMaterial({ color: 0x8a6844 }));
e5BrushHandle.position.set(-2.35, 0.5, 1.75);
e5BrushHandle.rotation.z = 0.7;
e5BrushHandle.castShadow = true;
e5BrushHandle.receiveShadow = true;
gE.add(e5BrushHandle);

const e5BrushBristles = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.12, 0.05), new THREE.MeshStandardMaterial({ color: 0xd8d2c2 }));
e5BrushBristles.position.set(-2.28, 0.38, 1.72);
e5BrushBristles.castShadow = true;
e5BrushBristles.receiveShadow = true;
gE.add(e5BrushBristles);

const e5TableTop = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.07, 0.6), new THREE.MeshStandardMaterial({ color: 0x8a6844 }));
e5TableTop.position.set(0.6, 0.92, 1.8);
e5TableTop.castShadow = true;
e5TableTop.receiveShadow = true;
gE.add(e5TableTop);

for (const sx of [-1, 1]) {
  for (const sz of [-1, 1]) {
    const e5TableLeg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.9, 0.06), new THREE.MeshStandardMaterial({ color: 0x8a6844 }));
    e5TableLeg.position.set(0.6 + sx * 0.38, 0.45, 1.8 + sz * 0.22);
    e5TableLeg.castShadow = true;
    e5TableLeg.receiveShadow = true;
    gE.add(e5TableLeg);
  }
}

const e5TowelColors = [0xefe9da, 0xe2dccb, 0xefe9da];
const e5TowelYs = [1.0, 1.11, 1.22];
for (let i = 0; i < 3; i += 1) {
  const e5Towel = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.11, 0.4), new THREE.MeshStandardMaterial({ color: e5TowelColors[i] }));
  e5Towel.position.set(0.6, e5TowelYs[i], 1.8);
  e5Towel.castShadow = true;
  e5Towel.receiveShadow = true;
  gE.add(e5Towel);
}

const e5BenchTop = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.08, 0.45), new THREE.MeshStandardMaterial({ color: 0x8a6844 }));
e5BenchTop.position.set(5.5, 0.45, 3.5);
e5BenchTop.castShadow = true;
e5BenchTop.receiveShadow = true;
gE.add(e5BenchTop);

for (const sx of [-1, 1]) {
  for (const sz of [-1, 1]) {
    const e5BenchLeg = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.45, 0.07), new THREE.MeshStandardMaterial({ color: 0x8a6844 }));
    e5BenchLeg.position.set(5.5 + sx * 0.85, 0.22, 3.5 + sz * 0.15);
    e5BenchLeg.castShadow = true;
    e5BenchLeg.receiveShadow = true;
    gE.add(e5BenchLeg);
  }
}

const e5Carafe = new THREE.Mesh(lathe([[0.09, 0], [0.14, 0.04], [0.11, 0.26], [0.05, 0.32]], 14), new THREE.MeshStandardMaterial({ color: 0xcfe0e2, metalness: 0.2, roughness: 0.08, transparent: true, opacity: 0.55 }));
e5Carafe.position.set(0.15, 0.97, 0.75);
e5Carafe.castShadow = false;
e5Carafe.receiveShadow = true;
gE.add(e5Carafe);

gF.add(new THREE.HemisphereLight(0xffe2b0, 0x4a3a28, 0.95));

const floorF1 = new THREE.Mesh(
  new THREE.PlaneGeometry(30, 30),
  new THREE.MeshStandardMaterial({
    map: canvasTex(256, 256, paintUbin('#e8ded0', '#dccfb8', '#b09a7a'), { repeat: [6, 6] }),
    roughness: 0.8
  })
);
floorF1.rotation.x = -Math.PI / 2;
floorF1.castShadow = true;
floorF1.receiveShadow = true;
gF.add(floorF1);

const backWallF1 = new THREE.Mesh(
  new THREE.PlaneGeometry(16, 8),
  new THREE.MeshStandardMaterial({
    map: canvasTex(256, 256, paintUbin('#cfe4de', '#bcd8d0', '#8fb3ab'), { repeat: [5, 3] }),
    roughness: 0.8
  })
);
backWallF1.position.set(0, 4, -2.4);
backWallF1.castShadow = true;
backWallF1.receiveShadow = true;
gF.add(backWallF1);

const leftWallF1 = new THREE.Mesh(
  new THREE.PlaneGeometry(12, 8),
  new THREE.MeshStandardMaterial({
    map: canvasTex(256, 256, paintUbin('#cfe4de', '#bcd8d0', '#8fb3ab'), { repeat: [5, 3] }),
    roughness: 0.8
  })
);
leftWallF1.position.set(-5, 4, 1);
leftWallF1.rotation.y = Math.PI / 2;
leftWallF1.castShadow = true;
leftWallF1.receiveShadow = true;
gF.add(leftWallF1);

const tableTopF1 = new THREE.Mesh(
  new THREE.BoxGeometry(2.6, 0.09, 1.1),
  new THREE.MeshStandardMaterial({ color: 0xa8835e })
);
tableTopF1.position.set(0, 0.78, 0);
tableTopF1.castShadow = true;
tableTopF1.receiveShadow = true;
gF.add(tableTopF1);

const cabinetF1 = new THREE.Mesh(
  new THREE.BoxGeometry(2.4, 0.7, 0.95),
  new THREE.MeshStandardMaterial({ color: 0x7a5c40 })
);
cabinetF1.position.set(0, 0.38, 0);
cabinetF1.castShadow = true;
cabinetF1.receiveShadow = true;
gF.add(cabinetF1);

const basinF1 = new THREE.Mesh(
  lathe([[0.06, 0], [0.3, 0.03], [0.44, 0.12], [0.5, 0.2]], 24),
  new THREE.MeshStandardMaterial({ color: 0xf3efe6, side: THREE.DoubleSide })
);
basinF1.position.set(0, 0.8, 0.05);
basinF1.castShadow = true;
basinF1.receiveShadow = true;
gF.add(basinF1);

const drainF1 = new THREE.Mesh(
  new THREE.CircleGeometry(0.045, 12),
  new THREE.MeshStandardMaterial({ color: 0x666666, metalness: 0.7 })
);
drainF1.rotation.x = -Math.PI / 2;
drainF1.position.set(0, 0.83, 0.05);
drainF1.castShadow = true;
drainF1.receiveShadow = true;
gF.add(drainF1);

const chromeF1 = new THREE.MeshStandardMaterial({
  color: 0xd8dde2,
  metalness: 0.9,
  roughness: 0.15
});

const faucetPipeF1 = new THREE.Mesh(
  new THREE.CylinderGeometry(0.035, 0.035, 0.55, 10),
  chromeF1
);
faucetPipeF1.position.set(0, 1.1, -0.28);
faucetPipeF1.castShadow = true;
faucetPipeF1.receiveShadow = true;
gF.add(faucetPipeF1);

const faucetNeckF1 = new THREE.Mesh(
  new THREE.CylinderGeometry(0.03, 0.03, 0.38, 10),
  chromeF1
);
faucetNeckF1.position.set(0, 1.36, -0.09);
faucetNeckF1.rotation.x = Math.PI / 2;
faucetNeckF1.castShadow = true;
faucetNeckF1.receiveShadow = true;
gF.add(faucetNeckF1);

const faucetMouthF1 = new THREE.Mesh(
  new THREE.CylinderGeometry(0.032, 0.036, 0.07, 10),
  chromeF1
);
faucetMouthF1.position.set(0, 1.33, 0.1);
faucetMouthF1.castShadow = true;
faucetMouthF1.receiveShadow = true;
gF.add(faucetMouthF1);

const faucetHandleF1 = new THREE.Mesh(
  new THREE.CylinderGeometry(0.015, 0.015, 0.16, 8),
  chromeF1
);
faucetHandleF1.rotation.z = Math.PI / 2;
faucetHandleF1.position.set(0, 1.42, -0.28);
faucetHandleF1.castShadow = true;
faucetHandleF1.receiveShadow = true;
gF.add(faucetHandleF1);

const faucetHandleStemF1 = new THREE.Mesh(
  new THREE.CylinderGeometry(0.012, 0.012, 0.07, 8),
  chromeF1
);
faucetHandleStemF1.position.set(0, 1.39, -0.28);
faucetHandleStemF1.castShadow = true;
faucetHandleStemF1.receiveShadow = true;
gF.add(faucetHandleStemF1);

const streamF1 = new THREE.Mesh(
  new THREE.CylinderGeometry(0.016, 0.02, 0.45, 8),
  new THREE.MeshStandardMaterial({
    color: 0xbfe2f2,
    transparent: true,
    opacity: 0.55,
    depthWrite: false
  })
);
streamF1.position.set(0, 1.1, 0.1);
streamF1.castShadow = false;
gF.add(streamF1);
R.streamF = streamF1;

const kulitF = new THREE.MeshStandardMaterial({ color: 0xd9a877, roughness: 0.65 });

function handF1(side) {
  const handGroupF1 = new THREE.Group();
  const palmF1 = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), kulitF);
  palmF1.scale.set(1, 0.45, 1.35);
  palmF1.position.set(0, 0, 0.05);
  palmF1.castShadow = true;
  palmF1.receiveShadow = true;
  handGroupF1.add(palmF1);

  for (let j = 0; j < 4; j++) {
    const fingerF1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.07, 3, 8), kulitF);
    fingerF1.position.set(-0.048 + j * 0.032, -0.01, 0.16);
    fingerF1.rotation.x = Math.PI / 2 - 0.25;
    fingerF1.castShadow = true;
    fingerF1.receiveShadow = true;
    handGroupF1.add(fingerF1);
  }

  const thumbF1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.017, 0.055, 3, 8), kulitF);
  thumbF1.position.set(side * 0.085, 0, 0.08);
  thumbF1.rotation.z = side * 0.7;
  thumbF1.rotation.x = 0.5;
  thumbF1.castShadow = true;
  thumbF1.receiveShadow = true;
  handGroupF1.add(thumbF1);

  return handGroupF1;
}

const handLF1 = handF1(-1);
handLF1.position.set(-0.1, 0.88, 0.1);
gF.add(handLF1);
R.handL = handLF1;

const handRF1 = handF1(1);
handRF1.position.set(0.1, 0.88, 0.1);
gF.add(handRF1);
R.handR = handRF1;

const dripF1 = new THREE.Mesh(
  new THREE.SphereGeometry(0.02, 8, 6),
  new THREE.MeshStandardMaterial({
    color: 0xbfe2f2,
    roughness: 0.1,
    transparent: true,
    opacity: 0.9
  })
);
dripF1.scale.y = 1.4;
dripF1.castShadow = false;
group.add(dripF1);
R.drip = dripF1;

const foamF1 = new THREE.InstancedMesh(
  new THREE.SphereGeometry(0.02, 7, 6),
  new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 }),
  FF_N
);
foamF1.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
foamF1.castShadow = true;
foamF1.receiveShadow = true;
group.add(foamF1);
R.foam = foamF1;

const f2Add = (mesh, castShadow = true) => {
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  gF.add(mesh);
  return mesh;
};

const f2MirrorGlass = new THREE.Mesh(
  new THREE.PlaneGeometry(0.95, 1.3),
  new THREE.MeshStandardMaterial({ color: 0xdfe8ea, metalness: 1.0, roughness: 0.06 })
);
f2MirrorGlass.position.set(-1.15, 1.9, -2.35);
f2Add(f2MirrorGlass);

const f2MirrorFrame = new THREE.Mesh(
  new THREE.BoxGeometry(1.05, 1.4, 0.05),
  new THREE.MeshStandardMaterial({ color: 0x7a5c40 })
);
f2MirrorFrame.position.set(-1.15, 1.9, -2.38);
f2Add(f2MirrorFrame);

const f2SoapShelf = new THREE.Mesh(
  new THREE.BoxGeometry(0.34, 0.03, 0.24),
  new THREE.MeshStandardMaterial({ color: 0xd8dde2, metalness: 0.7 })
);
f2SoapShelf.position.set(0.75, 1.0, -0.32);
f2Add(f2SoapShelf);

const f2Soap = new THREE.Mesh(
  new RoundedBoxGeometry(0.16, 0.05, 0.11, 2, 0.02),
  new THREE.MeshStandardMaterial({
    color: 0xf78fb0,
    roughness: 0.3,
    emissive: 0x8a2a4a,
    emissiveIntensity: 0.25
  })
);
f2Soap.position.set(0.75, 1.04, -0.32);
f2Add(f2Soap);

const f2GelBottle = new THREE.Mesh(
  lathe([[0.07, 0], [0.09, 0.03], [0.085, 0.17], [0.05, 0.21], [0.055, 0.24]], 14),
  new THREE.MeshStandardMaterial({ color: 0x7fb69a, roughness: 0.3 })
);
f2GelBottle.position.set(0.95, 0.83, -0.3);
f2Add(f2GelBottle);

const f2Cup = new THREE.Mesh(
  new THREE.CylinderGeometry(0.05, 0.04, 0.11, 12),
  new THREE.MeshStandardMaterial({ color: 0xe8e2d2 })
);
f2Cup.position.set(-0.8, 0.88, -0.25);
f2Add(f2Cup);

const f2BrushA = new THREE.Mesh(
  new THREE.CylinderGeometry(0.008, 0.008, 0.15, 6),
  new THREE.MeshStandardMaterial({ color: 0xc96f4a })
);
f2BrushA.position.set(-0.82, 0.97, -0.25);
f2BrushA.rotation.z = 0.25;
f2Add(f2BrushA);

const f2BrushB = new THREE.Mesh(
  new THREE.CylinderGeometry(0.008, 0.008, 0.15, 6),
  new THREE.MeshStandardMaterial({ color: 0x5f8fc9 })
);
f2BrushB.position.set(-0.77, 0.97, -0.24);
f2BrushB.rotation.z = -0.2;
f2Add(f2BrushB);

const f2TowelBar = new THREE.Mesh(
  new THREE.CylinderGeometry(0.02, 0.02, 0.7, 8),
  new THREE.MeshStandardMaterial({ color: 0xd8dde2, metalness: 0.9 })
);
f2TowelBar.position.set(1.7, 1.7, -2.32);
f2TowelBar.rotation.z = Math.PI / 2;
f2Add(f2TowelBar);

const f2Towel = new THREE.Mesh(
  new THREE.PlaneGeometry(0.55, 0.85),
  new THREE.MeshStandardMaterial({
    map: canvasTex(128, 128, paintKain('#f2e3c8')),
    side: THREE.DoubleSide,
    roughness: 0.95
  })
);
f2Towel.position.set(1.7, 1.25, -2.3);
f2Add(f2Towel);

const f2PlantPot = new THREE.Mesh(
  new THREE.CylinderGeometry(0.14, 0.18, 0.28, 12),
  new THREE.MeshStandardMaterial({ color: 0xa85f38 })
);
f2PlantPot.position.set(-1.9, 0.14, -1.6);
f2Add(f2PlantPot);

const f2LeafGeometry = new THREE.PlaneGeometry(0.16, 0.45);
const f2LeafMaterial = new THREE.MeshStandardMaterial({
  color: 0x4a7a3a,
  side: THREE.DoubleSide
});

const f2Leaf1 = new THREE.Mesh(f2LeafGeometry, f2LeafMaterial);
f2Leaf1.position.set(-1.98, 0.47, -1.66);
f2Leaf1.rotation.set(0.12, -0.8, 0.35);
f2Add(f2Leaf1);

const f2Leaf2 = new THREE.Mesh(f2LeafGeometry, f2LeafMaterial);
f2Leaf2.position.set(-1.82, 0.52, -1.62);
f2Leaf2.rotation.set(-0.18, 0.9, -0.25);
f2Add(f2Leaf2);

const f2Leaf3 = new THREE.Mesh(f2LeafGeometry, f2LeafMaterial);
f2Leaf3.position.set(-1.93, 0.56, -1.72);
f2Leaf3.rotation.set(0.22, 2.1, 0.18);
f2Add(f2Leaf3);

const f2Leaf4 = new THREE.Mesh(f2LeafGeometry, f2LeafMaterial);
f2Leaf4.position.set(-1.87, 0.50, -1.68);
f2Leaf4.rotation.set(-0.1, 3.2, -0.32);
f2Add(f2Leaf4);

const f2LaundryBasket = new THREE.Mesh(
  new THREE.CylinderGeometry(0.3, 0.24, 0.55, 12, 1, true),
  new THREE.MeshStandardMaterial({
    color: 0xa8895c,
    roughness: 0.9,
    side: THREE.DoubleSide
  })
);
f2LaundryBasket.position.set(2.1, 0.28, 0.9);
f2Add(f2LaundryBasket);

const f2LaundryCloth = new THREE.Mesh(
  new THREE.SphereGeometry(0.22, 10, 8),
  new THREE.MeshStandardMaterial({ color: 0xe8e2d2 })
);
f2LaundryCloth.position.set(2.1, 0.58, 0.9);
f2LaundryCloth.scale.set(1, 0.6, 1);
f2Add(f2LaundryCloth);

const f2BathMat = new THREE.Mesh(
  new THREE.PlaneGeometry(1.3, 0.8),
  new THREE.MeshStandardMaterial({
    map: canvasTex(128, 128, paintKain('#b9783f')),
    roughness: 0.95
  })
);
f2BathMat.position.set(0, 0.01, 1.7);
f2BathMat.rotation.x = -Math.PI / 2;
f2Add(f2BathMat);

const f2Porcelain = new THREE.MeshStandardMaterial({
  color: 0xf3efe6,
  roughness: 0.25
});

const f2Bathtub = new THREE.Mesh(
  new THREE.BoxGeometry(2.6, 0.6, 1.2),
  f2Porcelain
);
f2Bathtub.position.set(3.6, 0.3, 1.9);
f2Bathtub.rotation.y = -0.3;
f2Add(f2Bathtub);

const f2BathtubRim = new THREE.Mesh(
  new THREE.BoxGeometry(2.7, 0.07, 1.3),
  f2Porcelain
);
f2BathtubRim.position.set(3.6, 0.62, 1.9);
f2BathtubRim.rotation.y = -0.3;
f2Add(f2BathtubRim);

const f2BathWater = new THREE.Mesh(
  new THREE.PlaneGeometry(2.3, 0.9),
  new THREE.MeshStandardMaterial({
    color: 0x7fb6c9,
    roughness: 0.15,
    metalness: 0.4
  })
);
f2BathWater.position.set(3.6, 0.58, 1.9);
f2BathWater.rotation.set(-Math.PI / 2, 0, -0.3);
f2Add(f2BathWater);

const f2WindowFrame = new THREE.Mesh(
  new THREE.BoxGeometry(0.08, 2.0, 1.4),
  new THREE.MeshStandardMaterial({ color: 0x7a5c40 })
);
f2WindowFrame.position.set(-4.95, 2.6, -0.5);
f2Add(f2WindowFrame);

const f2WindowGlass = new THREE.Mesh(
  new THREE.PlaneGeometry(1.25, 1.85),
  new THREE.MeshStandardMaterial({
    color: 0xffdf9e,
    emissive: 0xffc37a,
    emissiveIntensity: 0.8
  })
);
f2WindowGlass.position.set(-4.9, 2.6, -0.5);
f2WindowGlass.rotation.y = Math.PI / 2;
f2Add(f2WindowGlass, false);

const f2LampShade = new THREE.Mesh(
  new THREE.CircleGeometry(0.28, 20),
  new THREE.MeshStandardMaterial({
    color: 0xfff2d8,
    emissive: 0xffe2b0,
    emissiveIntensity: 0.9
  })
);
f2LampShade.position.set(0, 3.6, 0.5);
f2LampShade.rotation.x = Math.PI / 2;
f2Add(f2LampShade, false);

const f2LampBase = new THREE.Mesh(
  new THREE.CylinderGeometry(0.32, 0.36, 0.06, 16),
  new THREE.MeshStandardMaterial({ color: 0xd8dde2 })
);
f2LampBase.position.set(0, 3.63, 0.5);
f2Add(f2LampBase, false);

const f2BenchTop = new THREE.Mesh(
  new THREE.BoxGeometry(0.7, 0.06, 0.4),
  new THREE.MeshStandardMaterial({ color: 0xa8835e })
);
f2BenchTop.position.set(-2.4, 0.4, 1.4);
f2Add(f2BenchTop);

const f2BenchLegGeometry = new THREE.BoxGeometry(0.04, 0.4, 0.04);
const f2BenchLegMaterial = new THREE.MeshStandardMaterial({ color: 0xa8835e });

const f2BenchLeg1 = new THREE.Mesh(f2BenchLegGeometry, f2BenchLegMaterial);
f2BenchLeg1.position.set(-2.68, 0.2, 1.26);
f2Add(f2BenchLeg1);

const f2BenchLeg2 = new THREE.Mesh(f2BenchLegGeometry, f2BenchLegMaterial);
f2BenchLeg2.position.set(-2.12, 0.2, 1.26);
f2Add(f2BenchLeg2);

const f2BenchLeg3 = new THREE.Mesh(f2BenchLegGeometry, f2BenchLegMaterial);
f2BenchLeg3.position.set(-2.68, 0.2, 1.54);
f2Add(f2BenchLeg3);

const f2BenchLeg4 = new THREE.Mesh(f2BenchLegGeometry, f2BenchLegMaterial);
f2BenchLeg4.position.set(-2.12, 0.2, 1.54);
f2Add(f2BenchLeg4);

const f2WallShelf = new THREE.Mesh(
  new THREE.BoxGeometry(1.3, 0.05, 0.3),
  new THREE.MeshStandardMaterial({ color: 0xa8835e })
);
f2WallShelf.position.set(2.2, 1.7, -2.3);
f2Add(f2WallShelf);

const f2WallBottleGeometry = lathe(
  [[0.032, 0], [0.04, 0.018], [0.036, 0.075], [0.02, 0.095], [0.022, 0.14]],
  12
);

const f2WallBottleA = new THREE.Mesh(
  f2WallBottleGeometry,
  new THREE.MeshStandardMaterial({ color: 0xe07a5f, roughness: 0.35 })
);
f2WallBottleA.position.set(1.85, 1.73, -2.3);
f2Add(f2WallBottleA);

const f2WallBottleB = new THREE.Mesh(
  f2WallBottleGeometry,
  new THREE.MeshStandardMaterial({ color: 0x7fb069, roughness: 0.35 })
);
f2WallBottleB.position.set(2.2, 1.73, -2.3);
f2Add(f2WallBottleB);

const f2WallBottleC = new THREE.Mesh(
  f2WallBottleGeometry,
  new THREE.MeshStandardMaterial({ color: 0x81b0c0, roughness: 0.35 })
);
f2WallBottleC.position.set(2.55, 1.73, -2.3);
f2Add(f2WallBottleC);

const TOFF = parseFloat(new URLSearchParams(location.search).get('toff') || '0');
const out = { pos: new THREE.Vector3(), tgt: new THREE.Vector3() };
let tImp = 0;
for (let f = 1; f < NF; f++) {
  if (TAU[f] >= T_IMPACT) {
    const a = TAU[f - 1], b = TAU[f];
    const u = b > a ? (T_IMPACT - a) / (b - a) : 0;
    tImp = (f - 1 + u) / 30;
    break;
  }
}
const idFmt = new Intl.NumberFormat('id-ID');
const el = (i) => document.getElementById(i);
const CEL = { hook: el('card-hook'), live: el('card-live'), liveNum: el('live-num'), bab: el('card-bab'), sumer: el('card-sumer'), ebers: el('card-ebers'), roma: el('card-roma'), hilang: el('card-hilang'), air: el('card-air'), penyakit: el('card-penyakit'), wina: el('card-wina'), mort: el('card-mort'), deathNum: el('death-num'), cdc: el('card-cdc'), balita: el('card-balita'), juta: el('card-juta'), livesNum: el('lives-num'), asal: el('card-asal'), q: el('card-q') };
function setCard(e, t, a, b) { if (!e) return; const o = smooth(a, a + 0.25, t) * (1 - smooth(b - 0.3, b, t)); e.style.opacity = o.toFixed(3); }
function rollD(t) { return 0.018 * Math.sin((t - 42.51) * 0.6); }
function deathU(t) { return smooth(64.5, 71.5, t); }
function applyFrame(t) {
  const fi = Math.max(0, Math.min(NF - 1, Math.round(t * 30)));
  const tau = TAU[fi];
  R.gA.visible = t < 11.0; R.gB.visible = t > 9.8 && t < 27.0; R.gC.visible = t > 25.8 && t < 43.2; R.gD.visible = t > 42.0 && t < 56.9; R.gE.visible = t > 55.4 && t < 73.2; R.gF.visible = t > 72.0;
  const keys = t < 10.32 ? R.CAM.A : t < 11.6 ? R.CAM.AB : t < 26.3 ? R.CAM.B : t < 42.51 ? R.CAM.C : t < 55.9 ? R.CAM.D : t < 56.61 ? R.CAM.FLYDE : t < 72.6 ? R.CAM.E : R.CAM.F;
  sampleCam(keys, t, out);
  const app = window.__app; if (app) { app.camera.position.copy(out.pos); app.controls.target.copy(out.tgt); app.camera.lookAt(out.tgt); if (t >= 42.51 && t < 56.61) app.camera.rotateZ(rollD(t)); }
  R.soapG.position.y = SOAP_Y[fi];
  R.soapG.rotation.x = tau < T_IMPACT ? 0.05 * Math.sin(tau * 1.3) : 0;
  R.ropes.visible = tau < 0.9;
  R.splash.visible = fi <= SP_LAST;
  if (R.splash.visible) { for (let i = 0; i < N_SP; i++) { const idx = fi * N_SP + i, p3 = idx * 3; dummy.position.set(SP_POS[p3], SP_POS[p3+1], SP_POS[p3+2]); dummy.scale.setScalar(Math.max(0.0001, SP_SCL[idx])); dummy.rotation.set(0,0,0); dummy.updateMatrix(); R.splash.setMatrixAt(i, dummy.matrix); } R.splash.instanceMatrix.needsUpdate = true; }
  const ce = (t - tImp) / 1.15;
  if (ce > 0 && ce < 1) { const cr = 0.7 + 2.8 * ce, ch = 2.4 * Math.sin(Math.PI * Math.pow(ce, 0.8)); R.crown.visible = true; R.crown.scale.set(cr, Math.max(0.01, ch), cr); R.crown.material.opacity = 0.55 * (1 - ce); } else R.crown.visible = false;
  const re = (t - tImp) / 2.6;
  if (re > 0 && re < 1) { R.ringFoam.visible = true; const rs = 0.5 + 3.4 * re; R.ringFoam.scale.set(rs, 1, rs); } else R.ringFoam.visible = false;
  if (R.waterTex) R.waterTex.offset.x = (0.008 * t) % 1;
  const pp = fi * 3; R.pasta.position.set(PASTA_P[pp], PASTA_P[pp+1], PASTA_P[pp+2]); R.pasta.scale.set(1, 1 - 0.6 * PASTA_SUNK[fi], 1); R.pasta.visible = t > 9.8 && t < 27.0;
  R.armB.rotation.x = 0.5 * Math.sin(2 * Math.PI * t / 1.1);
  for (const fl of R.flamesB) { fl.s.scale.y = 1 + 0.18 * Math.sin(t * 11 + fl.ph); fl.s.scale.x = 1 + 0.1 * Math.sin(t * 13 + fl.ph * 2); }
  for (const st of R.steamB) { const pr = ((t * 0.22 + st.ph) % 2.2) / 2.2; st.s.position.y = st.by + pr * 2.2; st.s.position.x = st.bx + 0.12 * Math.sin(t * 0.8 + st.ph * 7); st.s.material.opacity = 0.32 * (1 - pr); }
  R.armC.rotation.x = 0.45 * Math.sin(2 * Math.PI * t / 0.95);
  R.oilDrop.visible = OIL_ON[fi] > 0.5 && t > 25.8 && t < 43.2; const op = fi * 3; R.oilDrop.position.set(OIL_P[op], OIL_P[op+1], OIL_P[op+2]);
  R.papyrus.rotation.y = 0.35 + 0.03 * Math.sin(t * 0.7);
  if (R.poolTex) R.poolTex.offset.x = (0.01 * t) % 1;
  R.germs.visible = t > 42.0 && t < 56.9;
  if (R.germs.visible) { const gf = Math.floor((t % 8) * 30); for (let i = 0; i < DG_N; i++) { const idx = gf * DG_N + i, p3 = idx * 3; dummy.position.set(DG_P[p3], DG_P[p3+1], DG_P[p3+2]); dummy.scale.setScalar(Math.max(0.0001, DG_S[idx])); dummy.rotation.set(0,0,0); dummy.updateMatrix(); R.germs.setMatrixAt(i, dummy.matrix); } R.germs.instanceMatrix.needsUpdate = true; }
  R.bucketD.rotation.z = -0.95 * smooth(46.6, 46.9, t) * (1 - smooth(47.4, 47.9, t));
  R.pourD.visible = t > 46.9 && t < 48.4;
  if (R.pourD.visible) { const s = Math.min(113, Math.floor((t - 46.9) * 240)); for (let j = 0; j < DP_N; j++) { const p3 = (j * DP_N + Math.min(j, s)) * 3; dummy.position.set(DP_P[p3], DP_P[p3+1], DP_P[p3+2]); dummy.scale.setScalar(1); dummy.rotation.set(0,0,0); dummy.updateMatrix(); R.pourD.setMatrixAt(j, dummy.matrix); } R.pourD.instanceMatrix.needsUpdate = true; }
  const ps = 0.3 + 0.85 * smooth(46.9, 49.9, t); R.puddleD.scale.set(ps, 1, ps); R.puddleD.visible = t > 42.0 && t < 56.9;
  R.figD.position.x = 2.0 + 1.5 * Math.sin(2 * Math.PI * t / 9); R.figD.position.y = 0.05 * Math.abs(Math.sin(2 * Math.PI * t / 0.9));
  R.armD.rotation.x = -0.9 + 0.25 * Math.sin(2 * Math.PI * t / 0.7);
  R.clothsD.forEach((c, i) => { c.rotation.x = 0.1 * Math.sin(t * 1.3 + i * 1.7); });
  R.armE.rotation.x = 0.4 * Math.sin(2 * Math.PI * t / 0.85);
  const du = deathU(t);
  for (let i = 0; i < R.bars.length; i++) R.bars[i].scale.y = Math.max(0.01, (R.barFull[i] + (R.barLow[i] - R.barFull[i]) * du) * 0.13);
  R.barMat.color.setHex(0xb3402f).lerp(new THREE.Color(0x3f9e4d), du);
  R.lampE.rotation.x = 0.1 * Math.cos(2 * Math.PI * (t - 56.61) / 3.4746) * Math.exp(-0.05 * Math.max(0, t - 56.61));
  R.blankets.forEach((b, i) => { b.scale.y = 1 + 0.05 * Math.sin(2 * Math.PI * t / 4.2 + i * 2.1); });
  R.foam.visible = t > 72.0;
  if (R.foam.visible) { const ff = Math.floor((t % 12) * 30); for (let i = 0; i < FF_N; i++) { const idx = ff * FF_N + i, p3 = idx * 3; dummy.position.set(FF_P[p3], FF_P[p3+1], FF_P[p3+2]); dummy.scale.setScalar(Math.max(0.0001, FF_S[idx])); dummy.rotation.set(0,0,0); dummy.updateMatrix(); R.foam.setMatrixAt(i, dummy.matrix); } R.foam.instanceMatrix.needsUpdate = true; }
  R.handL.position.x = -0.1 + 0.02 * Math.sin(2 * Math.PI * t / 0.9); R.handR.position.x = 0.1 - 0.02 * Math.sin(2 * Math.PI * t / 0.9);
  R.handL.rotation.z = 0.08 * Math.sin(2 * Math.PI * t / 0.9); R.handR.rotation.z = -0.08 * Math.sin(2 * Math.PI * t / 0.9);
  const dp = t % 0.75; R.drip.visible = t > 72.0 && dp < 0.36; R.drip.position.set(600, F_DRIP_Y[Math.min(84, Math.round(dp * 240))], 0.1);
  R.streamF.material.opacity = 0.4 + 0.18 * Math.sin(t * 22);
  setCard(CEL.hook, t, 0.0, 5.4); setCard(CEL.live, t, 0.9, 5.8);
  setCard(CEL.bab, t, 10.32, 17.6); setCard(CEL.sumer, t, 17.68, 26.2);
  setCard(CEL.ebers, t, 26.3, 34.0); setCard(CEL.roma, t, 34.09, 42.4);
  setCard(CEL.hilang, t, 42.51, 46.7); setCard(CEL.air, t, 46.82, 51.9); setCard(CEL.penyakit, t, 51.99, 56.5);
  setCard(CEL.wina, t, 56.61, 63.9); setCard(CEL.mort, t, 64.03, 72.5);
  setCard(CEL.cdc, t, 72.6, 80.7); setCard(CEL.balita, t, 80.79, 87.9); setCard(CEL.juta, t, 87.98, 93.1); setCard(CEL.asal, t, 93.15, 101.6); setCard(CEL.q, t, 101.69, 107.5);
  if (CEL.liveNum) CEL.liveNum.textContent = tau >= T_IMPACT ? '9,9 m/dtk' : FALL_V[fi].toFixed(1).replace('.', ',') + ' m/dtk';
  if (CEL.deathNum) CEL.deathNum.textContent = (18.3 - 16.3 * du).toFixed(1).replace('.', ',') + '%';
  if (CEL.livesNum) CEL.livesNum.textContent = idFmt.format(Math.round(1000000 * (smooth(88, 93, t) ** 2)));
}
window.__physicsReport = { soap_fall_m: 5.0, fall_steps: N_FALL, impact_speed_ms: 9.89, impact_screen_t: Math.round(tImp * 100) / 100, pasta_land_t: 16.0, bucket_steps: 114, faucet_steps: 85 };
applyFrame(0);
return { group, recordFrame: (tt) => applyFrame(tt + TOFF), update: (now) => applyFrame(now % TOTAL) };
}
