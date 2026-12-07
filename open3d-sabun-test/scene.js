// Bagaimana Jika Sabun Tidak Pernah Ditemukan? (REMAKE) — What-If short built
// purely with open-3d-skills (threejs-scene + frame-capture), PENGEMBANGAN
// v2 + v3 + LAPISAN DIREKTUR. Choreography is a PURE function of global time
// t, so frame-capture records it in ?toff chunks.
// Physics: semi-implicit Euler, dt = 1/240 s, g = 9.81 (vacuum model).
// NEW vs Karet: integrated particle-fluid crown splash, procedural instanced
// foam, vertex-rippled reflective water in three scenes.
import * as THREE from 'three';
import { Kit, place, lathe, canvasTex, rng } from './kit.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// ---------------------------------------------------------------- timeline (seconds)
// Line starts measured from the locked Narator Dalam V2 narration (lines.json).
export const TOTAL = 107.10;
const SEG = { B: 9.68, C: 25.36, D: 40.53, E: 57.48, F: 74.29 };
const THROW_T = 14.20;                    // the paste blob flies into the cauldron (during L3)
const POUR_T = 47.00;                     // the bucket tips (during L8)
const FPS = 30, G = 9.81, DT = 1 / 240;
const GOLDEN = new URLSearchParams(location.search).get('light') === 'golden';

// ------------------------------------------------- slow-motion time mapping
// The hero soap lives on sim-time tau; the screen clock ramps 1 -> 0.25 -> 1
// around the water impact (v3-j slow-motion hero).
const SLOW_C = 2.90, SLOW_W = 1.30;
function slowRate(t) {
  const x = (t - SLOW_C) / SLOW_W;
  if (Math.abs(x) >= 1) return 1;
  const c = Math.cos(x * Math.PI / 2);
  return 1 - 0.75 * c * c;
}
const TAU = (() => {
  const n = Math.ceil(TOTAL * FPS) + 1;
  const arr = new Float32Array(n);
  let tau = 0;
  for (let k = 0; k < n; k++) { arr[k] = tau; tau += slowRate(k / FPS) / FPS; }
  return arr;
})();
const tauAt = (t) => {
  const f = THREE.MathUtils.clamp(t * FPS, 0, TAU.length - 1);
  const i = Math.floor(f), j = Math.min(i + 1, TAU.length - 1);
  return THREE.MathUtils.lerp(TAU[i], TAU[j], f - i);
};
function screenTimeOfTau(tauTarget) {
  let lo = 0, hi = TOTAL;
  for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (tauAt(mid) < tauTarget) lo = mid; else hi = mid; }
  return +((lo + hi) / 2).toFixed(2);
}
function trackAt(frames, t) {
  const f = THREE.MathUtils.clamp(t * FPS, 0, frames.length - 1);
  const i = Math.floor(f), j = Math.min(i + 1, frames.length - 1);
  return THREE.MathUtils.lerp(frames[i], frames[j], f - i);
}

// ------------------------------------------------- physics beat 1: the soap drop
// A giant soap bar (2.4 x 0.8 x 1.5 m) hangs over a porcelain tub; its bottom
// clears the water by 6.2 m. Released at tau = 1.00 s it free-falls (Euler),
// strikes the water, then bobs on a spring-damper (k = 26, c = 4.2).
const WATER_Y = 1.80, SOAP_HH = 0.52;
const SOAP_Y0 = WATER_Y + 6.2 + SOAP_HH;         // 8.40 m centre
const REL_TAU = 1.00;
function integrateSoap() {
  const n = Math.ceil(TOTAL * FPS) + 1;
  const Y = new Float32Array(n);
  let y = SOAP_Y0, v = 0, mode = 0;              // 0 held, 1 falling, 2 bobbing
  let impTau = null, impV = 0;
  const YF = WATER_Y + 0.15;                     // float centre
  for (let k = 0; k < n; k++) {
    Y[k] = y;
    for (let s = 0; s < 8; s++) {
      const tau = (k + (s + 1) / 8) / FPS;
      if (tau < REL_TAU) continue;
      if (mode === 0) mode = 1;
      if (mode === 1) {
        v -= G * DT; y += v * DT;
        if (y <= WATER_Y + SOAP_HH && v < 0) {
          impTau = tau; impV = -v;
          y = WATER_Y + SOAP_HH; v = -v * 0.16; mode = 2;   // plunge continues, damped
        }
      } else {
        const a = -26 * (y - YF) - 4.2 * v;
        v += a * DT; y += v * DT;
      }
    }
  }
  return { Y, report: {
    model: 'vacuum fall, semi-implicit Euler, dt=1/240 s (tau = slow-motion clock); bobbing spring k=26 c=4.2',
    clearanceM: 6.2, releaseTauS: REL_TAU,
    impactTauS: impTau ? +impTau.toFixed(3) : null,
    impactSpeedMS: +impV.toFixed(2),
    fallTimeS: impTau ? +(impTau - REL_TAU).toFixed(3) : null,
  } };
}
const SOAP = integrateSoap();
const IMP_TAU = SOAP.report.impactTauS;
const IMP_SCREEN = screenTimeOfTau(IMP_TAU);
SOAP.report.firstImpactScreenS = IMP_SCREEN;
SOAP.report.slowmoWindowScreenS = [SLOW_C - SLOW_W, SLOW_C + SLOW_W];
const soapY = (t) => trackAt(SOAP.Y, tauAt(t));

// --------------------------------------- physics beat 2: the Babylon paste blob
// Scooped paste arcs from a ground bowl into the cauldron (projectile, Euler).
const BLOB_P0 = new THREE.Vector3(58.55, 1.05, 2.75);
const BLOB_S = new THREE.Vector3(60.0, 1.95, -1.0);
const BLOB_TFLY = 0.85;
function integrateBlob() {
  const n = Math.ceil(TOTAL * FPS) + 1;
  const P = new Float32Array(n * 3);
  const vx = (BLOB_S.x - BLOB_P0.x) / BLOB_TFLY, vz = (BLOB_S.z - BLOB_P0.z) / BLOB_TFLY;
  const vy0 = (BLOB_S.y - BLOB_P0.y + 0.5 * G * BLOB_TFLY * BLOB_TFLY) / BLOB_TFLY;
  let x = BLOB_P0.x, y = BLOB_P0.y, z = BLOB_P0.z, vy = vy0, landed = -1;
  for (let k = 0; k < n; k++) {
    P[k * 3] = x; P[k * 3 + 1] = y; P[k * 3 + 2] = z;
    for (let s = 0; s < 8; s++) {
      const t = (k + (s + 1) / 8) / FPS;
      if (t < THROW_T || landed >= 0) continue;
      vy -= G * DT; x += vx * DT; y += vy * DT; z += vz * DT;
      if (y <= BLOB_S.y && vy < 0) { y = BLOB_S.y; landed = t; }
    }
  }
  return { P, report: { throwTimeS: THROW_T, flightTimeS: BLOB_TFLY, v0: [+vx.toFixed(2), +vy0.toFixed(2), +vz.toFixed(2)], landTimeS: +landed.toFixed(2) } };
}
const BLOB = integrateBlob();
const BLOB_LAND = BLOB.report.landTimeS;

// --------------------------------------- splash particle parameters (analytic)
// Crown splash: each particle is a closed-form ballistic on the tau clock —
// radial speed grows with spawn radius, vertical speed peaks at the centre,
// so the sheet folds into a crown. Foam particles fly lower and linger.
function splashParams(count, foam, seed) {
  const r = rng(seed);
  const arr = [];
  for (let i = 0; i < count; i++) {
    const ang = r() * Math.PI * 2;
    const rad = Math.pow(r(), 0.6);
    const jet = !foam && i % 9 === 0;
    arr.push({
      ox: Math.cos(ang) * rad * 0.95, oz: Math.sin(ang) * rad * 0.95,
      vx: Math.cos(ang) * (jet ? 0.5 : 0.8 + rad * 3.6),
      vz: Math.sin(ang) * (jet ? 0.5 : 0.8 + rad * 3.6),
      vy: foam ? 3.0 + (1 - rad) * 3.4 + r() * 1.2 : (jet ? 10.5 + r() * 2.0 : 5.2 + (1 - rad) * 5.6 + r() * 1.4),
      delay: r() * 0.10,
      life: foam ? 1.9 + r() * 0.7 : 1.35 + r() * 0.5,
    });
  }
  return arr;
}

window.__physicsReport = {
  beat1_soapDrop: SOAP.report, beat2_blob: BLOB.report,
  notes: 'beats 3-6 (oil drops, bucket pour, basin scrub, foam) are closed-form ballistics / procedural envelopes keyed to the narration grid; splash particles: 480 water + 220 foam, closed-form on the tau clock',
};
console.log('PHYSICS', JSON.stringify(window.__physicsReport));

// ---------------------------------------------------------------- textures
const tileTex = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#cfd8d4'; g.fillRect(0, 0, w, h);
  const r = rng(11);
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
    g.fillStyle = ['#dcebe8', '#d2e2de', '#e4efec'][(r() * 3) | 0];
    g.fillRect(x * 128 + 3, y * 128 + 3, 122, 122);
    g.fillStyle = 'rgba(255,255,255,0.20)'; g.fillRect(x * 128 + 3, y * 128 + 3, 122, 26);
  }
}, { repeat: [10, 10] });
const sandTex = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#cfa96f'; g.fillRect(0, 0, w, h);
  const r = rng(23);
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = ['#bd9257', '#dec084', '#c69e60'][(r() * 3) | 0]; g.globalAlpha = 0.08 + r() * 0.09;
    g.fillRect(r() * w, r() * h, 2 + r() * 3, 2 + r() * 3);
  }
  g.globalAlpha = 1;
}, { repeat: [12, 9] });
const clayTex = canvasTex(512, 640, (g, w, h) => {   // the Babylon tablet: cuneiform wedges
  g.fillStyle = '#b0713f'; g.fillRect(0, 0, w, h);
  const r = rng(31);
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = ['#a5663a', '#ba7c48', '#9c5f34'][(r() * 3) | 0]; g.globalAlpha = 0.10 + r() * 0.10;
    g.fillRect(r() * w, r() * h, 2 + r() * 4, 2 + r() * 4);
  }
  g.globalAlpha = 1; g.fillStyle = '#7c4c26';
  for (let row = 0; row < 15; row++) {
    let x = 26 + r() * 10;
    while (x < w - 40) {
      const n = 2 + (r() * 3 | 0);
      for (let k = 0; k < n; k++) {   // one wedge cluster = a "sign"
        g.beginPath();
        const wx = x + k * 13, wy = 30 + row * 40;
        g.moveTo(wx, wy); g.lineTo(wx + 9, wy + 4); g.lineTo(wx, wy + 9); g.closePath(); g.fill();
      }
      x += n * 13 + 14 + r() * 16;
    }
  }
  g.strokeStyle = 'rgba(90,55,25,0.55)'; g.lineWidth = 2;
  for (let row = 0; row <= 15; row++) { g.beginPath(); g.moveTo(14, 22 + row * 40); g.lineTo(w - 14, 22 + row * 40); g.stroke(); }
});
const marbleTex = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#e9e2d0'; g.fillRect(0, 0, w, h);
  const r = rng(37);
  for (let i = 0; i < 46; i++) {   // veins
    g.strokeStyle = `rgba(150,145,130,${0.05 + r() * 0.10})`; g.lineWidth = 1 + r() * 2;
    g.beginPath();
    let x = r() * w, y = 0; g.moveTo(x, y);
    while (y < h) { y += 30 + r() * 40; x += (r() - 0.5) * 60; g.lineTo(x, y); }
    g.stroke();
  }
  for (let i = 0; i < 3000; i++) {
    g.fillStyle = ['#ded4bc', '#f2ecdc'][(r() * 2) | 0]; g.globalAlpha = 0.06 + r() * 0.06;
    g.fillRect(r() * w, r() * h, 2, 2);
  }
  g.globalAlpha = 1;
}, { repeat: [2, 2] });
const papyrusTex = canvasTex(640, 448, (g, w, h) => {
  g.fillStyle = '#d9b77c'; g.fillRect(0, 0, w, h);
  const r = rng(43);
  for (let i = 0; i < 5000; i++) {
    g.fillStyle = ['#cda862', '#e5c98c'][(r() * 2) | 0]; g.globalAlpha = 0.08 + r() * 0.08;
    g.fillRect(r() * w, r() * h, 3 + r() * 6, 1 + r() * 2);
  }
  g.globalAlpha = 1; g.fillStyle = '#5d4326';
  const glyph = (x, y, s, kind) => {   // tiny pseudo-hieroglyphs
    g.save(); g.translate(x, y); g.scale(s, s);
    if (kind === 0) { g.beginPath(); g.arc(0, 0, 7, 0, 7); g.fill(); g.fillStyle = '#d9b77c'; g.beginPath(); g.arc(2, -2, 3, 0, 7); g.fill(); }
    else if (kind === 1) { g.fillRect(-8, -2, 16, 4); g.fillRect(-2, -8, 4, 16); }
    else if (kind === 2) { g.beginPath(); g.moveTo(-8, 6); g.quadraticCurveTo(0, -10, 8, 6); g.closePath(); g.fill(); }
    else { g.beginPath(); g.moveTo(-7, 7); g.lineTo(0, -7); g.lineTo(7, 7); g.closePath(); g.fill(); }
    g.restore(); g.fillStyle = '#5d4326';
  };
  for (let row = 0; row < 6; row++) for (let col = 0; col < 11; col++)
    glyph(34 + col * 56 + (r() - 0.5) * 8, 40 + row * 66, 0.9 + r() * 0.3, (row * 11 + col) % 4);
});
const dirtStreetTex = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#8a7a5f'; g.fillRect(0, 0, w, h);
  const r = rng(53);
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = ['#77664c', '#9a8a6a', '#6b5a42'][(r() * 3) | 0]; g.globalAlpha = 0.09 + r() * 0.09;
    g.beginPath(); g.arc(r() * w, r() * h, 1 + r() * 4, 0, 7); g.fill();
  }
  g.globalAlpha = 1;
}, { repeat: [14, 3] });
const darkWoodTex = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#6e5136'; g.fillRect(0, 0, w, h);
  const r = rng(59);
  for (let x = 0; x < w; x += 64) {
    g.fillStyle = ['#654a30', '#78593c', '#5d4430'][(r() * 3) | 0]; g.fillRect(x, 0, 62, h);
    g.strokeStyle = 'rgba(40,26,12,0.20)'; g.lineWidth = 1.2;
    for (let i = 0; i < 3; i++) { const yy = r() * h; g.beginPath(); g.moveTo(x + 4, yy); g.lineTo(x + 60, yy + (r() - 0.5) * 22); g.stroke(); }
  }
}, { repeat: [2, 2] });
const plasterTex = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#e6dfcd'; g.fillRect(0, 0, w, h);
  const r = rng(61);
  for (let i = 0; i < 6000; i++) {
    g.fillStyle = ['#d9d0b8', '#efe9da'][(r() * 2) | 0]; g.globalAlpha = 0.07 + r() * 0.07;
    g.fillRect(r() * w, r() * h, 2 + r() * 3, 2 + r() * 3);
  }
  g.globalAlpha = 1;
}, { repeat: [8, 3] });
const soapTex = canvasTex(512, 320, (g, w, h) => {
  g.fillStyle = '#e88bb0'; g.fillRect(0, 0, w, h);
  const r = rng(67);
  for (let i = 0; i < 2400; i++) {
    g.fillStyle = ['#dd7ba2', '#f29cbc', '#d16f98'][(r() * 3) | 0]; g.globalAlpha = 0.14 + r() * 0.12;
    g.beginPath(); g.arc(r() * w, r() * h, 1.5 + r() * 3, 0, 7); g.fill();
  }
  g.globalAlpha = 1;
});

// ---------------------------------------------------------------- materials & helpers
const copperMat = new THREE.MeshStandardMaterial({ color: '#b0713a', metalness: 0.85, roughness: 0.35 });
const ironMat = new THREE.MeshStandardMaterial({ color: '#33373c', metalness: 0.8, roughness: 0.42 });
const porcelainMat = new THREE.MeshStandardMaterial({ color: '#f2f5f4', roughness: 0.22, metalness: 0.05 });
const waterMat = new THREE.MeshStandardMaterial({ color: '#2e7fa8', roughness: 0.06, metalness: 0.1, transparent: true, opacity: 0.94 });
function makeFigure(shirt, { hat = false, scale = 1 } = {}) {
  const f = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: '#c9995f', roughness: 0.7 });
  const cloth = new THREE.MeshStandardMaterial({ color: shirt, roughness: 0.85 });
  const pants = new THREE.MeshStandardMaterial({ color: '#3d4450', roughness: 0.9 });
  for (const s of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.8, 8), pants);
    leg.position.set(s * 0.11, 0.4, 0); f.add(leg);
  }
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.175, 0.62, 10), cloth);
  torso.position.y = 1.11; f.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 16, 12), skin);
  head.position.y = 1.66; f.add(head);
  if (hat) {
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.30, 0.035, 16), ironMat);
    brim.position.y = 1.80; f.add(brim);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.20, 0.30, 16), ironMat);
    top.position.y = 1.96; f.add(top);
  }
  const arms = [];
  for (const s of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(s * 0.23, 1.38, 0);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.05, 0.58, 8), cloth);
    arm.position.y = -0.29; sh.add(arm);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), skin);
    hand.position.y = -0.58; sh.add(hand);
    f.add(sh); arms.push(sh);
  }
  f.traverse((o) => { o.castShadow = true; });
  f.userData.arms = arms;
  f.scale.setScalar(scale);
  return f;
}
const box = (w, h, d, mat) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.castShadow = m.receiveShadow = true; return m; };
const beamBetween = (mesh, a, b) => {
  const d = new THREE.Vector3().subVectors(b, a);
  mesh.position.copy(a).addScaledVector(d, 0.5);
  mesh.scale.set(1, d.length(), 1);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
};
function makeRope(r = 0.045) {
  const geo = new THREE.CylinderGeometry(r, r, 1, 6);
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#6e5136', roughness: 1 })); m.castShadow = true; return m;
}
function makeParticles(n, color, size, opacity = 1) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const mat = new THREE.PointsMaterial({ color, size, transparent: true, opacity, depthWrite: false });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.visible = false;
  return pts;
}
// polar-grid disc whose vertices can ripple (returns mesh + base data)
function makeDisc(radius, rings, sectors, mat) {
  const posArr = [], idx = [], meta = [];
  posArr.push(0, 0, 0); meta.push(0, 0);
  for (let ri = 1; ri <= rings; ri++) {
    const r = radius * ri / rings;
    for (let si = 0; si < sectors; si++) {
      const a = si / sectors * Math.PI * 2;
      posArr.push(Math.cos(a) * r, 0, Math.sin(a) * r); meta.push(r, a);
    }
  }
  for (let si = 0; si < sectors; si++) idx.push(0, 1 + si, 1 + (si + 1) % sectors);
  for (let ri = 0; ri < rings - 1; ri++) {
    const r0 = 1 + ri * sectors, r1 = r0 + sectors;
    for (let si = 0; si < sectors; si++) {
      const a = r0 + si, b = r0 + (si + 1) % sectors, c = r1 + si, d = r1 + (si + 1) % sectors;
      idx.push(a, c, b, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(posArr, 3));
  geo.setIndex(idx); geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.userData.meta = meta;
  return mesh;
}
const ss = (a, b, x) => { const u = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1); return u * u * u * (u * (u * 6 - 15) + 10); };
const fmtID = (n) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const fmtPct = (n) => n.toFixed(1).replace('.', ',') + '%';

// ---------------------------------------------------------------- world
export function buildScene() {
  const group = new THREE.Group();
  const rand = rng(41);

  // ================= A — the giant tub (origin)
  const bathA = new THREE.Group(); group.add(bathA);
  const floorA = new THREE.Mesh(new THREE.PlaneGeometry(46, 46),
    new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.35 }));
  floorA.rotation.x = -Math.PI / 2; floorA.position.y = -0.02; floorA.receiveShadow = true; bathA.add(floorA);
  const tubOuter = new THREE.Mesh(new THREE.CylinderGeometry(5.7, 6.3, 2.0, 36, 1, true), porcelainMat);
  tubOuter.position.y = 1.0; tubOuter.castShadow = tubOuter.receiveShadow = true; bathA.add(tubOuter);
  const tubBase = new THREE.Mesh(new THREE.CylinderGeometry(6.3, 6.5, 0.25, 36), porcelainMat);
  tubBase.position.y = 0.12; bathA.add(tubBase);
  const tubInner = new THREE.Mesh(new THREE.CylinderGeometry(4.35, 4.35, 1.9, 36, 1, true),
    new THREE.MeshStandardMaterial({ color: '#dfe9e6', roughness: 0.3, side: THREE.BackSide }));
  tubInner.position.y = 0.95; bathA.add(tubInner);
  const tubBottom = new THREE.Mesh(new THREE.CircleGeometry(4.35, 36),
    new THREE.MeshStandardMaterial({ color: '#cfe0dc', roughness: 0.4 }));
  tubBottom.rotation.x = -Math.PI / 2; tubBottom.position.y = 0.06; bathA.add(tubBottom);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(5.02, 0.42, 12, 44), porcelainMat);
  rim.rotation.x = Math.PI / 2; rim.position.y = 2.02; rim.castShadow = true; bathA.add(rim);
  const waterA = makeDisc(4.34, 13, 40, waterMat);
  waterA.position.y = WATER_Y; bathA.add(waterA);
  // gantry + rope + the hero soap
  const tubBand = new THREE.Mesh(new THREE.CylinderGeometry(6.34, 6.44, 0.85, 36, 1, true),
    new THREE.MeshStandardMaterial({ map: tileTex, color: '#8fc3d6', roughness: 0.4 }));
  tubBand.position.y = 1.45; bathA.add(tubBand);
  const gantryMat = new THREE.MeshStandardMaterial({ map: darkWoodTex, roughness: 0.9 });
  for (const s of [-1, 1]) { const post = box(0.5, 13.4, 0.5, gantryMat); post.position.set(s * 7.8, 6.7, 0); bathA.add(post); }
  const beam = box(16.4, 0.5, 0.5, gantryMat); beam.position.set(0, 13.3, 0); bathA.add(beam);
  const rope = makeRope(0.04); bathA.add(rope);
  const soap = new THREE.Mesh(new RoundedBoxGeometry(3.2, 1.05, 2.0, 4, 0.24),
    new THREE.MeshStandardMaterial({ map: soapTex, roughness: 0.38 }));
  soap.castShadow = true; soap.position.set(0, SOAP_Y0, 0); bathA.add(soap);
  // copper faucet on the rim + its drips
  const faucet = new THREE.Group(); faucet.position.set(-4.9, 2.0, 0); bathA.add(faucet);
  const fPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.7, 12), copperMat);
  fPipe.position.y = 0.85; fPipe.castShadow = true; faucet.add(fPipe);
  const fSpout = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.3, 12), copperMat);
  fSpout.rotation.z = Math.PI / 2; fSpout.position.set(0.6, 1.66, 0); faucet.add(fSpout);
  const fTip = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.3, 12), copperMat);
  fTip.position.set(1.22, 1.5, 0); faucet.add(fTip);
  const fWheel = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.06, 8, 18), copperMat);
  fWheel.rotation.x = Math.PI / 2; fWheel.position.y = 1.85; faucet.add(fWheel);
  const dripsA = makeParticles(3, '#cfeaf4', 0.17, 0.9); bathA.add(dripsA);
  // a potted plant + folded towels for bathroom life
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.32, 0.6, 12),
    new THREE.MeshStandardMaterial({ color: '#b3541e', roughness: 0.8 }));
  pot.position.set(-8.4, 0.3, 6.8); pot.castShadow = true; bathA.add(pot);
  const leaves = new THREE.Mesh(new THREE.IcosahedronGeometry(0.85, 1),
    new THREE.MeshStandardMaterial({ color: '#4a7d5a', roughness: 1 }));
  leaves.position.set(-8.4, 1.25, 6.8); leaves.castShadow = true; bathA.add(leaves);
  for (let i = 0; i < 3; i++) {
    const tw = box(1.3, 0.22, 0.9, new THREE.MeshStandardMaterial({ color: ['#e8e2d2', '#bcd3e0', '#f0d9c8'][i], roughness: 1 }));
    tw.position.set(-6.6, 0.35 + i * 0.24, 4.6); tw.rotation.y = i * 0.14; bathA.add(tw);
  }
  // splash systems (hidden until impact) + foam ring + ripple rings
  const splashW = makeParticles(480, '#bfe6f2', 0.26, 0.85); bathA.add(splashW);
  const splashF = makeParticles(220, '#ffffff', 0.30, 0.95); bathA.add(splashF);
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 0.55, 1.0, 24, 1, true),
    new THREE.MeshBasicMaterial({ color: '#dff2f8', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }));
  crown.position.set(0, WATER_Y, 0); crown.visible = false; bathA.add(crown);
  const SPW = splashParams(480, false, 101), SPF = splashParams(220, true, 202);
  const foamRing = makeParticles(150, '#ffffff', 0.2, 0.9); bathA.add(foamRing);
  const ringVels = []; { const r = rng(303); for (let i = 0; i < 150; i++) { const a = r() * Math.PI * 2; ringVels.push([Math.cos(a), Math.sin(a), 0.5 + r() * 0.9, r() * 6.28]); } }
  const rippleRings = [];
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 6, 40),
      new THREE.MeshBasicMaterial({ color: '#eaf7fb', transparent: true, opacity: 0 }));
    ring.rotation.x = Math.PI / 2; ring.position.y = WATER_Y + 0.04; bathA.add(ring); rippleRings.push(ring);
  }

  // ================= B — Babylon, c. 2800 BC (x ~ 60)
  const bab = new THREE.Group(); group.add(bab);
  const sand = new THREE.Mesh(new THREE.PlaneGeometry(46, 34), new THREE.MeshStandardMaterial({ map: sandTex, roughness: 1 }));
  sand.rotation.x = -Math.PI / 2; sand.position.set(60, -0.01, 0); sand.receiveShadow = true; bab.add(sand);
  const clayMat = new THREE.MeshStandardMaterial({ color: '#a5663a', roughness: 1 });
  const wallB = box(0.5, 7.5, 26, clayMat); wallB.position.set(69.5, 3.75, 0); bab.add(wallB);
  const wallB2 = box(20, 6, 0.5, clayMat); wallB2.position.set(60, 3, -12.5); bab.add(wallB2);
  for (let i = 0; i < 3; i++) { const pil = box(1.1, 8.5, 1.1, clayMat); pil.position.set(50.5, 4.25, -9 + i * 9); bab.add(pil); }
  // the giant inscribed tablet, leaning at the front (foreground layer)
  const tablet = new THREE.Mesh(new RoundedBoxGeometry(2.3, 3.1, 0.3, 2, 0.05),
    new THREE.MeshStandardMaterial({ map: clayTex, roughness: 0.95 }));
  tablet.position.set(53.2, 1.5, 7.4); tablet.rotation.set(-0.08, 0.8, 0); tablet.castShadow = true; bab.add(tablet);
  const tStand = box(2.2, 0.4, 0.7, clayMat); tStand.position.set(53.5, 0.2, 8.0); bab.add(tStand);
  for (const px2 of [54, 60, 66]) { const pil2 = box(1.0, 6.0, 0.45, new THREE.MeshStandardMaterial({ color: '#8a5a34', roughness: 1 })); pil2.position.set(px2, 3, -12.2); bab.add(pil2); }
  // fire pit + cauldron
  const pit = new THREE.Group(); pit.position.set(60, 0, -1); bab.add(pit);
  for (let i = 0; i < 9; i++) {
    const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.34),
      new THREE.MeshStandardMaterial({ color: '#6e675c', roughness: 1 }));
    const a = i / 9 * Math.PI * 2;
    st.position.set(Math.cos(a) * 1.9, 0.22, Math.sin(a) * 1.9); st.castShadow = true; pit.add(st);
  }
  const coals = new THREE.Mesh(new THREE.IcosahedronGeometry(1.15, 1),
    new THREE.MeshStandardMaterial({ color: '#3a2418', emissive: '#e05a1a', emissiveIntensity: 0.9, roughness: 1 }));
  coals.scale.y = 0.35; coals.position.y = 0.28; pit.add(coals);
  const flames = [];
  for (let i = 0; i < 3; i++) {
    const fl = new THREE.Mesh(new THREE.ConeGeometry(0.5 - i * 0.1, 1.5, 8),
      new THREE.MeshStandardMaterial({ color: '#ff9d2e', emissive: '#ff7a1a', emissiveIntensity: 2.2, transparent: true, opacity: 0.85 }));
    fl.position.set((i - 1) * 0.85, 1.15, (i % 2) * 0.7 - 0.35); fl.scale.setScalar(1.3); pit.add(fl); flames.push(fl);
  }
  const cauldron = new THREE.Mesh(lathe([[0.25, 0], [1.15, 0.25], [1.5, 0.8], [1.55, 1.35], [1.42, 1.5]], 22),
    new THREE.MeshStandardMaterial({ color: '#8a5a34', roughness: 0.85 }));
  cauldron.position.set(60, 0.8, -1); cauldron.castShadow = true; bab.add(cauldron);
  const paste = new THREE.Mesh(new THREE.CircleGeometry(1.32, 22),
    new THREE.MeshStandardMaterial({ color: '#e8dcc0', roughness: 0.35 }));
  paste.rotation.x = -Math.PI / 2; paste.position.set(60, 2.23, -1); bab.add(paste);
  // stirrer figure + long spoon pivoting over the pot
  const stirrer = makeFigure('#7d5a2e'); stirrer.position.set(58.3, 0, 1.5); stirrer.rotation.y = 2.30; bab.add(stirrer);
  const spoonPivot = new THREE.Group(); spoonPivot.position.set(60, 2.35, -1); bab.add(spoonPivot);
  const spoon = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.3, 8),
    new THREE.MeshStandardMaterial({ map: darkWoodTex, roughness: 1 }));
  spoon.position.set(0.62, -0.55, 0); spoon.rotation.z = 0.5; spoon.castShadow = true; spoonPivot.add(spoon);
  const scoopBowl = new THREE.Mesh(lathe([[0.1, 0], [0.5, 0.12], [0.62, 0.4]], 14),
    new THREE.MeshStandardMaterial({ color: '#8a5a34', roughness: 0.9 }));
  scoopBowl.position.set(58.55, 0.62, 2.75); scoopBowl.castShadow = true; bab.add(scoopBowl);
  const scoopStand = box(0.7, 0.62, 0.7, clayMat); scoopStand.position.set(58.55, 0.31, 2.75); bab.add(scoopStand);
  const blob = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 10),
    new THREE.MeshStandardMaterial({ color: '#e8dcc0', roughness: 0.4 }));
  blob.scale.y = 0.75; blob.position.copy(BLOB_P0); blob.castShadow = true; bab.add(blob);
  const blobSplash = makeParticles(42, '#e8dcc0', 0.15, 0.9); bab.add(blobSplash);
  const blobParams = splashParams(42, false, 404).map((p) => ({ ...p, vy: p.vy * 0.32, vx: p.vx * 0.4, vz: p.vz * 0.4, life: 0.7 }));
  // jars, sacks, palms
  for (const [jx, jz, s] of [[64.5, 4.4, 1], [65.3, 3.2, 0.8], [56.5, -5.5, 1.1]]) {
    const jar = new THREE.Mesh(lathe([[0.06, 0], [0.42, 0.15], [0.5, 0.6], [0.28, 1.0], [0.34, 1.15]], 14),
      new THREE.MeshStandardMaterial({ color: '#7e5027', roughness: 1 }));
    jar.position.set(jx, 0, jz); jar.scale.setScalar(s); jar.castShadow = true; bab.add(jar);
  }
  for (const [sx2, sz2] of [[65.5, -4.5], [66.3, -3.6]]) {
    const sack = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8),
      new THREE.MeshStandardMaterial({ color: '#a8977c', roughness: 1 }));
    sack.scale.y = 0.75; sack.position.set(sx2, 0.4, sz2); sack.castShadow = true; bab.add(sack);
  }
  for (const [px, pz] of [[49, -8.5], [71, 8.5]]) {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 5.5, 8),
      new THREE.MeshStandardMaterial({ color: '#7a5a38', roughness: 1 }));
    trunk.position.set(px, 2.75, pz); trunk.rotation.z = 0.06; trunk.castShadow = true; bab.add(trunk);
    for (let i = 0; i < 6; i++) {
      const frond = new THREE.Mesh(new THREE.ConeGeometry(0.5, 3.4, 6),
        new THREE.MeshStandardMaterial({ color: '#5d8a46', roughness: 1 }));
      const a = i / 6 * Math.PI * 2;
      frond.position.set(px + Math.cos(a) * 1.1, 5.9, pz + Math.sin(a) * 1.1);
      frond.rotation.set(Math.sin(a) * 1.1, 0, -Math.cos(a) * 1.1 + 0.2);
      frond.castShadow = true; bab.add(frond);
    }
  }
  const steamB = makeParticles(46, '#f2ede2', 0.24, 0.30); bab.add(steamB);

  // ================= C — Roman thermae (x ~ 120)
  const rom = new THREE.Group(); group.add(rom);
  const marbleMat = new THREE.MeshStandardMaterial({ map: marbleTex, roughness: 0.5 });
  const deck = box(38, 0.9, 17, marbleMat); deck.position.set(120, 0.45, 0); rom.add(deck);
  for (const s of [-1, 1]) { const lip = box(34, 0.96, 0.5, new THREE.MeshStandardMaterial({ color: '#b3541e', roughness: 0.8 })); lip.position.set(120, 0.48, s * 6.55); rom.add(lip); }
  const poolWater = new THREE.Mesh(new THREE.PlaneGeometry(33, 12, 33, 12),
    new THREE.MeshStandardMaterial({ color: '#2f7f8f', roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.95 }));
  poolWater.rotation.x = -Math.PI / 2; poolWater.position.set(120, 0.92, 0); rom.add(poolWater);
  const poolFloor = new THREE.Mesh(new THREE.PlaneGeometry(33, 12),
    new THREE.MeshStandardMaterial({ color: '#2c6e6e', roughness: 0.7 }));
  poolFloor.rotation.x = -Math.PI / 2; poolFloor.position.set(120, 0.15, 0); rom.add(poolFloor);
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
    const col = new THREE.Mesh(lathe([[0.55, 0], [0.42, 0.4], [0.38, 3.4], [0.42, 6.4], [0.58, 6.9]], 14), marbleMat);
    col.position.set(105 + i * 7.5, 0.9, s * 9.6); col.castShadow = true; rom.add(col);
  }
  for (const s of [-1, 1]) { const arch = box(34, 0.7, 1.1, marbleMat); arch.position.set(120, 8.15, s * 9.6); rom.add(arch); }
  for (const s of [-1, 1]) { const roof = box(34, 0.35, 1.6, new THREE.MeshStandardMaterial({ color: '#a5523a', roughness: 0.9 })); roof.position.set(120, 8.68, s * 9.6); rom.add(roof); }
  const backWallC = box(38, 9.5, 0.5, new THREE.MeshStandardMaterial({ map: marbleTex, color: '#d8c9a8', roughness: 0.7 })); backWallC.position.set(120, 4.75, -13.5); rom.add(backWallC);
  // the Ebers papyrus: two rolls + inscribed sheet, standing at the entrance
  const pap = new THREE.Group(); pap.position.set(114.5, 0.9, 7.3); pap.rotation.y = -0.9; rom.add(pap);
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 3.1),
    new THREE.MeshStandardMaterial({ map: papyrusTex, roughness: 0.9, side: THREE.DoubleSide }));
  sheet.position.y = 2.3; sheet.castShadow = true; pap.add(sheet);
  for (const s of [-1, 1]) {
    const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 3.4, 10),
      new THREE.MeshStandardMaterial({ color: '#8a6a3c', roughness: 0.9 }));
    roll.position.set(s * 2.42, 2.3, 0); pap.add(roll);
  }
  const papBase = box(5.4, 0.5, 0.8, marbleMat); papBase.position.y = 0.25; pap.add(papBase);
  // strigil figure on the deck + oil bottle on a stool
  const strigilFig = makeFigure('#a8523a'); strigilFig.position.set(111, 0.9, 5.4); strigilFig.rotation.y = -0.5; rom.add(strigilFig);
  const strigilTool = box(0.06, 0.5, 0.12, copperMat); rom.add(strigilTool);
  const stool = box(0.7, 0.55, 0.7, marbleMat); stool.position.set(109.9, 1.17, 4.6); rom.add(stool);
  const oilBottle = new THREE.Mesh(lathe([[0.05, 0], [0.20, 0.06], [0.24, 0.3], [0.09, 0.52], [0.11, 0.62]], 12),
    new THREE.MeshStandardMaterial({ color: '#d9a83c', metalness: 0.7, roughness: 0.3 }));
  oilBottle.position.set(109.9, 1.45, 4.6); oilBottle.castShadow = true; rom.add(oilBottle);
  const oilDrops = makeParticles(4, '#e8c86a', 0.11, 0.95); rom.add(oilDrops);
  // a bather in the pool, torso above the water
  const bather = makeFigure('#3f6fb5'); bather.position.set(126, 0.05, -2.5); bather.rotation.y = 2.6; rom.add(bather);
  const steamC = makeParticles(60, '#ffffff', 0.5, 0.16); rom.add(steamC);
  { const r = rng(71); const pos = steamC.geometry.attributes.position;
    for (let i = 0; i < 60; i++) pos.setXYZ(i, 106 + r() * 28, 1.2 + r() * 1.6, -5 + r() * 10);
    pos.needsUpdate = true; steamC.visible = true; }

  // ================= D — the soapless town (x ~ 185, z ~ -27)
  const town = new THREE.Group(); group.add(town);
  const streetD = new THREE.Mesh(new THREE.PlaneGeometry(105, 19), new THREE.MeshStandardMaterial({ map: dirtStreetTex, roughness: 1 }));
  streetD.rotation.x = -Math.PI / 2; streetD.position.set(190, 0.005, -27); streetD.receiveShadow = true; town.add(streetD);
  const houseMats = ['#b59a72', '#a8895e', '#c2a87e'].map((c) => new THREE.MeshStandardMaterial({ map: plasterTex, color: c, roughness: 1 }));
  for (let i = 0; i < 5; i++) {
    const hh = 4.6 + (i % 3) * 0.9;
    const h = box(8.5, hh, 6.5, houseMats[i % 3]);
    h.position.set(164 + i * 12, hh / 2, -38); h.rotation.z = (i % 2 ? -1 : 1) * 0.012; town.add(h);
    const rf = box(9.4, 0.45, 7.4, new THREE.MeshStandardMaterial({ color: '#7a6248', roughness: 1 }));
    rf.position.set(164 + i * 12, hh + 0.3, -38); rf.rotation.z = h.rotation.z; town.add(rf);
  }

  // the well
  const well = new THREE.Group(); well.position.set(197, 0, -31.5); town.add(well);
  const wellRing = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.2, 0.9, 12, 1, true),
    new THREE.MeshStandardMaterial({ color: '#6e675c', roughness: 1, side: THREE.DoubleSide }));
  wellRing.position.y = 0.45; wellRing.castShadow = true; well.add(wellRing);
  for (const s of [-1, 1]) { const wp = box(0.16, 2.2, 0.16, houseMats[0]); wp.position.set(s * 1.05, 1.1, 0); well.add(wp); }
  const wellRoof = box(2.9, 0.14, 1.6, houseMats[0]); wellRoof.position.y = 2.35; well.add(wellRoof);
  // piles of unwashed cloth: overlapping squashed lumps in muted cloth tones
  const clothCols = ['#8d8272', '#7d7466', '#96887a'];
  for (const [cx2, cz2, s] of [[172, -32.5, 1], [188, -33, 1.3], [202, -33, 0.9], [176, -21, 1.1]]) {
    for (let k = 0; k < 3; k++) {
      const pile = new THREE.Mesh(new THREE.SphereGeometry(0.85 - k * 0.15, 10, 8),
        new THREE.MeshStandardMaterial({ color: clothCols[k % 3], roughness: 1 }));
      pile.scale.set(s, s * 0.38, s); pile.position.set(cx2 + (k - 1) * 0.8 * s, 0.28 * s, cz2 + (k % 2) * 0.5); pile.castShadow = true; town.add(pile);
    }
  }
  // walkers who scratch as they shuffle
  const walkers = [];
  for (let i = 0; i < 3; i++) {
    const w = makeFigure(['#6e6248', '#5d5148', '#716552'][i]);
    w.userData.w = { x0: 168 + i * 9, x1: 200 + i * 4, z: -23.5 - i * 2.6, sp: 0.55 + i * 0.13, ph: i * 2.1 };
    town.add(w); walkers.push(w);
  }
  // the bucket figure on a stoop, pouring dirty water
  const stoop = box(2.2, 0.55, 1.8, new THREE.MeshStandardMaterial({ color: '#6e675c', roughness: 1 }));
  stoop.position.set(179, 0.27, -22.3); town.add(stoop);
  const pourer = makeFigure('#5d5148'); pourer.position.set(179, 0.55, -22.3); pourer.rotation.y = 2.75; town.add(pourer);
  const bucketPivot = new THREE.Group(); bucketPivot.position.set(179.85, 1.62, -23.15); town.add(bucketPivot);
  const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.27, 0.5, 12, 1, true),
    new THREE.MeshStandardMaterial({ map: darkWoodTex, roughness: 1, side: THREE.DoubleSide }));
  bucket.position.set(0.18, -0.18, 0); bucket.castShadow = true; bucketPivot.add(bucket);
  const pour = makeParticles(240, '#7d7466', 0.17, 0.85); town.add(pour);
  const pourParams = []; { const r = rng(505); for (let i = 0; i < 240; i++) pourParams.push({ u: r(), vx: 0.9 + r() * 0.5, vz: -0.55 - r() * 0.4, jit: (r() - 0.5) * 0.22 }); }
  const puddle = new THREE.Mesh(new THREE.CircleGeometry(1, 22),
    new THREE.MeshStandardMaterial({ color: '#5d5344', roughness: 0.25, transparent: true, opacity: 0.85 }));
  puddle.rotation.x = -Math.PI / 2; puddle.position.set(180.7, 0.03, -24.0); puddle.scale.setScalar(0.01); town.add(puddle);
  // the drifting germ cloud (light, stylised — not dark)
  const germs = makeParticles(220, '#9db98a', 0.30, 0.42); town.add(germs);
  const germBase = []; { const r = rng(606); const pos = germs.geometry.attributes.position;
    for (let i = 0; i < 220; i++) { const gx = 163 + r() * 48, gy = 0.5 + r() * 4.4, gz = -33 + r() * 12;
      germBase.push([gx, gy, gz, r() * 6.28]); pos.setXYZ(i, gx, gy, gz); }
    pos.needsUpdate = true; }

  // ================= E — Vienna 1847, the maternity hall (x ~ 250)
  const hall = new THREE.Group(); group.add(hall);
  const floorE = new THREE.Mesh(new THREE.PlaneGeometry(64, 28), new THREE.MeshStandardMaterial({ map: plasterTex, color: '#d8cdb2', roughness: 0.9 }));
  floorE.rotation.x = -Math.PI / 2; floorE.position.set(252, -0.01, 0); floorE.receiveShadow = true; hall.add(floorE);
  const wallMatE = new THREE.MeshStandardMaterial({ map: plasterTex, roughness: 0.95 });
  const wallBack = box(64, 10, 0.5, wallMatE); wallBack.position.set(252, 5, -12); hall.add(wallBack);
  const wallFront = box(64, 10, 0.5, wallMatE); wallFront.position.set(252, 5, 12); hall.add(wallFront);
  const wallEnd = box(0.5, 10, 24, wallMatE); wallEnd.position.set(274, 5, 0); hall.add(wallEnd);
  const winMat = new THREE.MeshStandardMaterial({ color: '#f4e9c8', emissive: '#ffedb8', emissiveIntensity: 1.1 });
  for (let i = 0; i < 5; i++) {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 6.4), winMat);
    win.position.set(238 + i * 8, 5.4, -11.7); hall.add(win);
    const win2 = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 6.4), winMat);
    win2.position.set(238 + i * 8, 5.4, 11.7); win2.rotation.y = Math.PI; hall.add(win2);
  }
  // beds with breathing blankets
  const blankets = [];
  const bedFrameMat = new THREE.MeshStandardMaterial({ map: darkWoodTex, roughness: 0.9 });
  function makeBed(x, z, ry) {
    const b = new THREE.Group(); b.position.set(x, 0, z); b.rotation.y = ry; hall.add(b);
    const fr = box(2.3, 0.35, 1.15, bedFrameMat); fr.position.y = 0.45; b.add(fr);
    const mat = box(2.2, 0.22, 1.05, new THREE.MeshStandardMaterial({ color: '#f0ead8', roughness: 1 })); mat.position.y = 0.72; b.add(mat);
    const bl = box(1.5, 0.16, 1.0, new THREE.MeshStandardMaterial({ color: '#b8c4ae', roughness: 1 })); bl.position.set(0.25, 0.88, 0); b.add(bl);
    const pil = box(0.5, 0.14, 0.7, new THREE.MeshStandardMaterial({ color: '#f4efe2', roughness: 1 })); pil.position.set(-0.8, 0.86, 0); b.add(pil);
    blankets.push(bl); return b;
  }
  for (let i = 0; i < 4; i++) makeBed(240 + i * 7, -8.6, 0);
  for (let i = 0; i < 3; i++) makeBed(244 + i * 7, 8.6, Math.PI);
  // the basin table by the door + the doctor
  const basinTable = box(1.7, 0.12, 1.1, bedFrameMat); basinTable.position.set(241.5, 0.95, 2.5); hall.add(basinTable);
  for (const [lx, lz] of [[-0.75, -0.45], [0.75, -0.45], [-0.75, 0.45], [0.75, 0.45]]) {
    const leg = box(0.1, 0.95, 0.1, bedFrameMat); leg.position.set(241.5 + lx, 0.47, 2.5 + lz); hall.add(leg);
  }
  const basin = new THREE.Mesh(lathe([[0.12, 0], [0.5, 0.1], [0.62, 0.34]], 18),
    new THREE.MeshStandardMaterial({ color: '#cfd4d2', metalness: 0.6, roughness: 0.35 }));
  basin.position.set(241.5, 1.01, 2.5); basin.castShadow = true; hall.add(basin);
  const basinWater = new THREE.Mesh(new THREE.CircleGeometry(0.55, 18),
    new THREE.MeshStandardMaterial({ color: '#aebf9d', roughness: 0.15, transparent: true, opacity: 0.9 }));
  basinWater.rotation.x = -Math.PI / 2; basinWater.position.set(241.5, 1.30, 2.5); hall.add(basinWater);
  const basinFoam = makeParticles(36, '#ffffff', 0.09, 0.95); hall.add(basinFoam);
  { const r = rng(707); const pos = basinFoam.geometry.attributes.position;
    for (let i = 0; i < 36; i++) { const a = r() * 6.28, rr = r() * 0.42; pos.setXYZ(i, 241.5 + Math.cos(a) * rr, 1.33, 2.5 + Math.sin(a) * rr); }
    pos.needsUpdate = true; }
  const doctor = makeFigure('#2e3138'); doctor.position.set(242.9, 0, 2.35); doctor.rotation.y = -1.85; hall.add(doctor);
  // the mortality bar chart: 8 columns that shrink during L11
  const bars = [];
  const BAR_H0 = [18.3, 17.8, 18.1, 17.2, 16.5, 17.9, 18.0, 17.4];
  const BAR_H1 = [2.0, 1.8, 2.2, 1.6, 1.9, 2.1, 1.7, 2.0];
  const barBoard = box(1.2, 11.4, 15.4, new THREE.MeshStandardMaterial({ map: plasterTex, roughness: 0.95 }));
  barBoard.position.set(263.5, 5.7, -3.4); hall.add(barBoard);
  for (let i = 0; i < 8; i++) {
    const bm = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1, 1.05),
      new THREE.MeshStandardMaterial({ color: '#b3402f', roughness: 0.6 }));
    bm.geometry.translate(0, 0.5, 0);
    bm.position.set(262.6, 0.9, -9.6 + i * 1.58); bm.castShadow = true; hall.add(bm); bars.push(bm);
    const plinth = box(1.3, 0.9, 1.35, bedFrameMat); plinth.position.set(262.6, 0.45, -9.6 + i * 1.58); hall.add(plinth);
  }

  // ================= F — the modern bathroom, golden hour (x ~ -58, z ~ 40)
  const bathF = new THREE.Group(); group.add(bathF);
  const floorF = new THREE.Mesh(new THREE.PlaneGeometry(30, 24),
    new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.3 }));
  floorF.rotation.x = -Math.PI / 2; floorF.position.set(-58, -0.02, 40); floorF.receiveShadow = true; bathF.add(floorF);
  const wallMatF = new THREE.MeshStandardMaterial({ color: '#e8e0cc', roughness: 0.9 });
  const wallBackF = box(0.5, 9, 24, wallMatF); wallBackF.position.set(-64.5, 4.5, 40); bathF.add(wallBackF);
  const wallSideF = box(30, 9, 0.5, wallMatF); wallSideF.position.set(-58, 4.5, 51.5); bathF.add(wallSideF);
  const mirror = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 2.0),
    new THREE.MeshStandardMaterial({ color: '#cfd8dc', metalness: 1.0, roughness: 0.12 }));
  mirror.position.set(-64.2, 2.6, 40); mirror.rotation.y = Math.PI / 2; bathF.add(mirror);
  const winF = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 3.6),
    new THREE.MeshStandardMaterial({ color: '#ffd9a0', emissive: '#ffc478', emissiveIntensity: 1.3 }));
  winF.position.set(-56, 3.4, 51.2); winF.rotation.y = Math.PI; bathF.add(winF);
  // vanity + sink + faucet
  const vanity = box(1.7, 0.92, 4.6, new THREE.MeshStandardMaterial({ color: '#7a6a52', roughness: 0.7 }));
  vanity.position.set(-63.2, 0.46, 40); bathF.add(vanity);
  const counter = box(1.95, 0.1, 4.9, porcelainMat); counter.position.set(-63.2, 0.97, 40); bathF.add(counter);
  const sink = new THREE.Mesh(lathe([[0.14, 0], [0.52, 0.08], [0.66, 0.3]], 20), porcelainMat);
  sink.position.set(-63.1, 0.98, 40); sink.castShadow = true; bathF.add(sink);
  const faucetF = new THREE.Group(); faucetF.position.set(-63.85, 1.02, 40); bathF.add(faucetF);
  const ffPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.85, 10), copperMat);
  ffPipe.position.y = 0.42; faucetF.add(ffPipe);
  const ffSpout = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.62, 10), copperMat);
  ffSpout.rotation.z = Math.PI / 2; ffSpout.position.set(0.3, 0.82, 0); faucetF.add(ffSpout);
  const ffTip = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.18, 10), copperMat);
  ffTip.position.set(0.6, 0.72, 0); faucetF.add(ffTip);
  const dripsF = makeParticles(3, '#cfeaf4', 0.09, 0.9); bathF.add(dripsF);
  // liquid soap bottle with a pump
  const bottleF = new THREE.Group(); bottleF.position.set(-63.4, 1.02, 42.3); bathF.add(bottleF);
  const bBody = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.23, 0.62, 14),
    new THREE.MeshStandardMaterial({ color: '#7fc4d8', roughness: 0.25, transparent: true, opacity: 0.92 }));
  bBody.position.y = 0.31; bBody.castShadow = true; bottleF.add(bBody);
  const bPump = box(0.34, 0.07, 0.1, ironMat); bPump.position.set(0.1, 0.72, 0); bottleF.add(bPump);
  const bNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.14, 8), ironMat);
  bNeck.position.y = 0.66; bottleF.add(bNeck);
  // the child on a stool, washing hands
  const stoolF = box(0.62, 0.3, 0.62, new THREE.MeshStandardMaterial({ color: '#b3541e', roughness: 0.8 }));
  stoolF.position.set(-61.6, 0.15, 40); bathF.add(stoolF);
  const child = makeFigure('#3f6fb5', { scale: 0.85 }); child.position.set(-61.35, 0.3, 40); child.rotation.y = -Math.PI / 2; bathF.add(child);
  const foamMound = [];
  for (let i = 0; i < 3; i++) {
    const fm = new THREE.Mesh(new THREE.SphereGeometry(0.16 - i * 0.03, 10, 8),
      new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.55 }));
    fm.position.set(-62.1 + (i - 1) * 0.13, 1.24, 40 + (i % 2) * 0.14 - 0.07); bathF.add(fm); foamMound.push(fm);
  }
  // a normal-size tub + laundry basket + bath mat so the room reads lived-in
  const tubF = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 24), porcelainMat);
  tubF.scale.set(1.15, 0.62, 2.1); tubF.position.set(-52.5, 0.31, 48.0); tubF.castShadow = true; bathF.add(tubF);
  const tubWater = new THREE.Mesh(new THREE.CircleGeometry(0.94, 24),
    new THREE.MeshStandardMaterial({ color: '#9fd4de', roughness: 0.06, metalness: 0.1, transparent: true, opacity: 0.9 }));
  tubWater.rotation.x = -Math.PI / 2; tubWater.scale.set(1.15, 2.1, 1); tubWater.position.set(-52.5, 0.60, 48.0); bathF.add(tubWater);
  const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.4, 0.65, 12, 1, true),
    new THREE.MeshStandardMaterial({ color: '#c8a87e', roughness: 1, side: THREE.DoubleSide }));
  basket.position.set(-51, 0.33, 43.5); basket.castShadow = true; bathF.add(basket);
  const towelB = box(0.8, 0.22, 0.7, new THREE.MeshStandardMaterial({ color: '#7fb2c4', roughness: 1 }));
  towelB.position.set(-51, 0.72, 43.5); towelB.rotation.y = 0.4; bathF.add(towelB);
  const bathMat = box(2.6, 0.05, 1.6, new THREE.MeshStandardMaterial({ color: '#5d8a96', roughness: 1 }));
  bathMat.position.set(-60.5, 0.03, 42.6); bathF.add(bathMat);
  // procedural foam: instanced bubbles that grow, pulse and pop around the hands
  const FOAM_N = 110;
  const foam = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8),
    new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5 }), FOAM_N);
  foam.castShadow = false; foam.frustumCulled = false; bathF.add(foam);
  const foamSeed = []; { const r = rng(808);
    for (let i = 0; i < FOAM_N; i++) {
      const a = r() * Math.PI * 2, e = (r() - 0.5) * Math.PI * 0.9, rad = Math.pow(r(), 0.5) * 0.42;
      foamSeed.push({ dx: Math.cos(a) * Math.cos(e) * rad * 0.5, dy: Math.sin(e) * rad * 0.55, dz: Math.sin(a) * Math.cos(e) * rad,
        s: 0.045 + r() * 0.075, ph: r() * 6.28, pop: r() });
    } }
  const towelBar = box(0.08, 0.08, 2.2, copperMat); towelBar.position.set(-64.1, 2.0, 43.6); bathF.add(towelBar);
  const towelF = box(0.1, 1.1, 0.85, new THREE.MeshStandardMaterial({ color: '#bcd3e0', roughness: 1 }));
  towelF.position.set(-64.05, 1.45, 43.2); bathF.add(towelF);
  const plantF = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 1),
    new THREE.MeshStandardMaterial({ color: '#4a7d5a', roughness: 1 }));
  plantF.position.set(-63.8, 1.35, 36.8); bathF.add(plantF);
  const potF = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.2, 0.36, 10),
    new THREE.MeshStandardMaterial({ color: '#b3541e', roughness: 0.85 }));
  potF.position.set(-63.8, 1.05, 36.8); bathF.add(potF);

  // ---------------------------------------------------------------- cards
  const card = (id) => document.getElementById(id);
  const CARDS = [
    [card('card-hook'), 0.25, 7.60], [card('card-gauge'), 1.00, 9.40],
    [card('card-bab'), 9.98, 17.15], [card('card-reaksi'), 17.75, 24.90],
    [card('card-ebers'), 25.66, 32.30], [card('card-roma'), 32.94, 40.20],
    [card('card-hilang'), 40.83, 44.80], [card('card-kuman'), 45.42, 50.40],
    [card('card-rs'), 51.00, 57.20], [card('card-1847'), 57.78, 65.80],
    [card('card-mort'), 66.38, 73.90], [card('card-cdc'), 74.59, 80.60],
    [card('card-juta'), 81.27, 88.20], [card('card-origin'), 88.82, 99.20],
    [card('card-q'), 99.87, 107.05],
  ].filter(([el]) => el);
  const gaugeH = card('gauge-h'), gaugeSub = card('gauge-sub');
  const mortN = card('mort-n'), jutaN = card('juta-n');
  const counterCache = { g: '', gs: '', mort: '', mc: '', juta: '' };
  const mortRed = new THREE.Color('#b3402f'), mortGreen = new THREE.Color('#4a7d5a'), mortCol = new THREE.Color();

  // ---------------------------------------------------------------- camera
  const CAMKEYS = [
    [0.00, [6.6, 2.7, 9.0], [0, 7.3, 0]],             // A: low angle, soap high
    [1.00, [6.0, 2.6, 8.0], [0, 7.6, 0]],
    [5.60, [5.8, 4.6, 8.2], [0, 1.9, 0]],              // splash aftermath
    [7.60, [9.8, 5.6, 12.4], [0, 1.9, 0]],             // crane rise
    [8.80, [15, 7.5, 15], [24, 3, 4]],                 // fly-through begins
    [10.60, [32, 6.5, 10], [50, 2.5, 2]],
    [12.80, [49.5, 2.6, 6.8], [59.5, 1.7, -0.5]],      // arrive Babylon
    [16.50, [53.0, 2.1, 5.6], [60.3, 1.5, -0.8]],      // B: push-in to the cauldron
    [20.50, [55.2, 1.85, 4.2], [60.6, 1.35, -0.6]],
    [24.90, [54.2, 2.6, 6.8], [60, 2.0, -0.5]],
    [25.13, [78, 8.0, 6.0], [102, 9.0, 2.0]],         // B->C fly arcs OVER the east wall, looking over its top (was: through it)
    [25.36, [103.8, 2.6, 3.6], [111, 1.7, 5.2]],      // C cut: over the pool toward the strigil figure
    [30.50, [107.5, 2.2, 3.4], [112, 1.6, 5.0]],       // tracking along the pool
    [35.50, [112.5, 2.1, 3.2], [120, 1.3, 0.5]],
    [40.30, [118.5, 2.5, 3.4], [126, 1.2, -2.2]],
    [40.53, [159, 3.4, -15.5], [176, 2.0, -26]],       // D cut: the soapless town (dutch)
    [46.50, [167, 2.9, -16.5], [180, 1.7, -26.5]],
    [52.50, [175, 2.7, -17.5], [186, 1.5, -27.5]],
    [55.30, [183, 3.6, -15], [202, 3.0, -16]],         // fly-through to the hospital
    [57.60, [206, 5.5, -8], [234, 3.0, -2]],
    [59.90, [233.5, 2.7, 7.0], [245, 1.9, 0]],         // arrive E: the hall
    [64.50, [237.5, 2.3, 5.5], [246.5, 1.5, 0.5]],     // push-in to the basin
    [68.50, [241, 2.7, 7.0], [256, 3.9, -4.5]],        // tilt up to the chart
    [73.80, [243.5, 3.3, 8.0], [259, 4.3, -4.5]],
    [74.29, [-55.5, 2.9, 46.0], [-60, 1.9, 40.3]],     // F cut: golden bathroom
    [80.50, [-56.5, 2.1, 44.8], [-61, 1.4, 40.2]],     // push to the sink
    [88.50, [-57, 1.8, 44.2], [-61.3, 1.3, 40.1]],
    [96.50, [-55.5, 2.5, 46.5], [-60, 1.7, 40.2]],
    [103.00, [-53, 4.0, 48.5], [-58.5, 2.2, 40.2]],    // crane reveal out
    [107.10, [-51.5, 5.0, 49.8], [-57.5, 2.5, 40.2]],
  ].map(([t, p, tg]) => ({ t, p: new THREE.Vector3(...p), tg: new THREE.Vector3(...tg) }));
  function camPose(t, outP, outT) {
    let i = 0;
    while (i < CAMKEYS.length - 2 && CAMKEYS[i + 1].t <= t) i++;
    const a = CAMKEYS[i], b = CAMKEYS[i + 1];
    if (b.t - a.t < 0.2 || t >= b.t) { outP.copy(b.p); outT.copy(b.tg); return; }
    const u = ss(a.t, b.t, t);
    outP.lerpVectors(a.p, b.p, u); outT.lerpVectors(a.tg, b.tg, u);
  }
  const _p = new THREE.Vector3(), _tg = new THREE.Vector3(), _f = new THREE.Vector3(), _v = new THREE.Vector3();
  const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s3 = new THREE.Vector3();

  function fillSplash(pts, params, tau) {
    const pos = pts.geometry.attributes.position;
    for (let i = 0; i < params.length; i++) {
      const p = params[i];
      const age = tau - IMP_TAU - p.delay;
      if (age < 0 || age > p.life) { pos.setXYZ(i, 0, -60, 0); continue; }
      const y = WATER_Y + p.vy * age - 4.905 * age * age;
      if (y < WATER_Y - 0.35) { pos.setXYZ(i, 0, -60, 0); continue; }
      pos.setXYZ(i, p.ox + p.vx * age, y, p.oz + p.vz * age);
    }
    pos.needsUpdate = true;
  }

  // ---------------------------------------------------------------- per-frame
  function applyFrame(t) {
    const tau = tauAt(t);
    // ---- A: the soap, the splash, the water
    {
      const sy = soapY(t);
      soap.position.y = sy;
      soap.rotation.y = 0.12 * Math.sin(tau * 0.7);
      soap.rotation.z = tau > IMP_TAU ? 0.05 * Math.sin((tau - IMP_TAU) * 2.2) * Math.exp(-(tau - IMP_TAU) * 0.5) : 0;
      if (tau < REL_TAU) {
        rope.visible = true;
        beamBetween(rope, _v.set(0, 13.05, 0), _f.set(0, SOAP_Y0 + SOAP_HH - 0.05, 0));
      } else rope.visible = false;
      const splashing = tau > IMP_TAU && tau < IMP_TAU + 2.8;
      splashW.visible = splashF.visible = splashing;
      if (splashing) { fillSplash(splashW, SPW, tau); fillSplash(splashF, SPF, tau); }
      // the crown sheet: a flared translucent wall of water at the impact
      const cAge = tau - IMP_TAU;
      crown.visible = cAge > 0 && cAge < 1.15;
      if (crown.visible) {
        const cu = Math.min(cAge / 0.55, 1);
        crown.scale.set(0.7 + 1.9 * cu, 0.3 + 2.1 * cu, 0.7 + 1.9 * cu);
        crown.position.y = WATER_Y + 0.5 * crown.scale.y - 0.08;
        crown.material.opacity = 0.5 * (1 - cAge / 1.15);
      }
      // foam ring spreading around the floating soap
      const ringAge = tau - IMP_TAU;
      foamRing.visible = ringAge > 0 && t < SEG.B + 2;
      if (foamRing.visible) {
        const pos = foamRing.geometry.attributes.position;
        const rr = Math.min(1.1 + ringAge * 0.55, 3.4);
        for (let i = 0; i < 150; i++) {
          const [ca, sa, sp, ph] = ringVels[i];
          const rad = rr * sp + 0.12 * Math.sin(t * 1.7 + ph);
          pos.setXYZ(i, ca * rad, WATER_Y + 0.07 + 0.03 * Math.sin(t * 2.1 + ph), sa * rad);
        }
        pos.needsUpdate = true;
        foamRing.material.opacity = 0.9 * Math.min(1, ringAge / 0.3) * (1 - ss(SEG.B, SEG.B + 2, t));
      }
      // water ripple: ambient + the expanding impact ring
      {
        const pos = waterA.geometry.attributes.position, meta = waterA.userData.meta;
        const age = t - IMP_SCREEN;
        for (let i = 0; i < pos.count; i++) {
          const r = meta[i * 2];
          let y = 0.015 * Math.sin(2.5 * r - t * 1.8);
          if (age > 0) {
            const front = age * 3.0;
            y += 0.13 * Math.exp(-age * 0.5) * Math.exp(-Math.abs(r - front) * 0.85) * Math.sin(10 * (r - front));
            if (r < 3.2) y += 0.028 * Math.sin(6 * r - age * 7) * Math.exp(-age * 0.35);
          }
          pos.setY(i, y);
        }
        pos.needsUpdate = true; waterA.geometry.computeVertexNormals();
      }
      rippleRings.forEach((ring, i) => {
        const age = t - IMP_SCREEN - i * 0.55;
        const on = age > 0 && age < 2.6;
        ring.visible = on;
        if (on) { const rr = 0.8 + age * 2.6; ring.scale.set(rr, rr, 1); ring.material.opacity = 0.5 * (1 - age / 2.6); }
      });
      // faucet drips
      dripsA.visible = t < SEG.B + 2;
      if (dripsA.visible) {
        const pos = dripsA.geometry.attributes.position;
        for (let i = 0; i < 3; i++) {
          const ph = (t / 1.7 + i * 0.37) % 1;
          pos.setXYZ(i, -3.68, 3.42 - 1.6 * ph * ph, 0);
        }
        pos.needsUpdate = true;
      }
    }
    // ---- B: Babylon
    {
      spoonPivot.rotation.y = t * 0.9;
      const [sL, sR] = stirrer.userData.arms;
      sR.rotation.x = -1.05 + 0.16 * Math.sin(t * 0.9);
      sL.rotation.x = -0.35 + 0.08 * Math.sin(t * 0.9 + 1);
      stirrer.rotation.z = 0.03 * Math.sin(t * 0.9);
      flames.forEach((fl, i) => { fl.scale.set(1.3, 1.3 * (1 + 0.20 * Math.sin(t * 11 + i * 2.2)), 1.3); });
      coals.material.emissiveIntensity = 0.85 + 0.2 * Math.sin(t * 7.3);
      paste.rotation.z = t * 0.15;
      if (t < THROW_T) { blob.visible = true; blob.position.copy(BLOB_P0); blob.position.y += 0.02 * Math.sin(t * 2); }
      else if (t < BLOB_LAND) {
        blob.visible = true;
        const f = THREE.MathUtils.clamp(t * FPS, 0, TOTAL * FPS - 1);
        const k = Math.floor(f);
        blob.position.set(BLOB.P[k * 3], BLOB.P[k * 3 + 1], BLOB.P[k * 3 + 2]);
      } else blob.visible = false;
      const bAge = t - BLOB_LAND;
      blobSplash.visible = bAge > 0 && bAge < 0.9;
      if (blobSplash.visible) {
        const pos = blobSplash.geometry.attributes.position;
        for (let i = 0; i < blobParams.length; i++) {
          const p = blobParams[i];
          const age = bAge - p.delay * 0.3;
          if (age < 0 || age > p.life) { pos.setXYZ(i, 0, -60, 0); continue; }
          const y = BLOB_S.y + p.vy * age - 4.905 * age * age;
          pos.setXYZ(i, BLOB_S.x + p.ox * 0.3 + p.vx * age, Math.max(y, -60), BLOB_S.z + p.oz * 0.3 + p.vz * age);
        }
        pos.needsUpdate = true;
      }
      steamB.visible = t > SEG.B - 2 && t < SEG.C + 2;
      if (steamB.visible) {
        const pos = steamB.geometry.attributes.position;
        for (let i = 0; i < 46; i++) {
          const ph = (t * 0.13 + i * 0.217) % 1;
          pos.setXYZ(i, 60 + Math.sin(ph * 8 + i) * 0.8 * ph, 2.40 + ph * 2.8, -1 + Math.cos(ph * 6 + i * 2) * 0.8 * ph);
        }
        pos.needsUpdate = true;
      }
    }
    // ---- C: the thermae
    {
      const [gL, gR] = strigilFig.userData.arms;
      gL.rotation.x = -0.55; gL.rotation.z = 0.5;
      gR.rotation.x = -0.95 + 0.28 * Math.sin(t * 2.6);
      gR.rotation.z = -0.4;
      strigilTool.position.set(110.62, 2.02 + 0.10 * Math.sin(t * 2.6), 5.02);
      strigilTool.rotation.set(0.3, 0, 0.5 + 0.15 * Math.sin(t * 2.6));
      bather.position.y = 0.05 + 0.05 * Math.sin(t * 0.9);
      const [bL, bR] = bather.userData.arms;
      bL.rotation.x = 0.35 * Math.sin(t * 0.9); bR.rotation.x = -0.35 * Math.sin(t * 0.9);
      // oil drips from the tilted bottle onto the forearm (during L6)
      const pourEnv = ss(32.9, 33.6, t) * (1 - ss(39.3, 40.1, t));
      oilBottle.rotation.z = -0.85 * pourEnv;
      oilBottle.position.y = 1.45 + 0.35 * pourEnv;
      oilDrops.visible = pourEnv > 0.4;
      if (oilDrops.visible) {
        const pos = oilDrops.geometry.attributes.position;
        for (let i = 0; i < 4; i++) {
          const ph = (t / 0.55 + i * 0.25) % 1;
          pos.setXYZ(i, 110.28 + 0.3 * ph, 2.02 - 0.30 * ph * ph, 4.82 + 0.22 * ph);
        }
        pos.needsUpdate = true;
      }
      // pool ripple
      const pos = poolWater.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), y = pos.getY(i);
        pos.setZ(i, 0.022 * Math.sin(x * 0.7 + t * 1.3) + 0.022 * Math.sin(y * 0.9 - t * 1.05));
      }
      pos.needsUpdate = true; poolWater.geometry.computeVertexNormals();
      steamC.material.opacity = 0.13 + 0.04 * Math.sin(t * 0.6);
    }
    // ---- D: the soapless town
    {
      germs.visible = t > SEG.D - 2 && t < SEG.E + 2;
      if (germs.visible) {
        const pos = germs.geometry.attributes.position;
        for (let i = 0; i < 220; i++) {
          const [gx, gy, gz, ph] = germBase[i];
          pos.setXYZ(i, gx + 1.3 * Math.sin(t * 0.22 + ph), gy + 0.35 * Math.sin(t * 0.4 + ph * 2), gz + 1.1 * Math.cos(t * 0.18 + ph));
        }
        pos.needsUpdate = true;
      }
      walkers.forEach((w) => {
        const u = w.userData.w;
        const cyc = (t * u.sp + u.ph * 10) % (2 * (u.x1 - u.x0));
        const x = cyc < (u.x1 - u.x0) ? u.x0 + cyc : u.x1 - (cyc - (u.x1 - u.x0));
        const dir = cyc < (u.x1 - u.x0) ? 1 : -1;
        w.position.set(x, Math.abs(Math.sin(t * 3.4 + u.ph)) * 0.045, u.z);
        w.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
        const [wL, wR] = w.userData.arms;
        const scratch = Math.pow(Math.max(0, Math.sin(t * 0.9 + u.ph * 3)), 6);
        wR.rotation.z = -2.55 * scratch;
        wR.rotation.x = -0.3 * scratch + 0.3 * Math.sin(t * 3.4 + u.ph) * (1 - scratch);
        wL.rotation.x = -0.3 * Math.sin(t * 3.4 + u.ph);
      });
      const tip = ss(POUR_T - 0.4, POUR_T + 0.3, t) * (1 - ss(POUR_T + 2.6, POUR_T + 3.4, t));
      bucketPivot.rotation.x = 0.95 * tip;
      const [pL, pR] = pourer.userData.arms;
      pL.rotation.x = -1.15; pR.rotation.x = -1.15;
      pour.visible = tip > 0.45;
      if (pour.visible) {
        const pos = pour.geometry.attributes.position;
        for (let i = 0; i < pourParams.length; i++) {
          const p = pourParams[i];
          const age = t - (POUR_T + p.u * 2.6);
          if (age < 0 || age > 1.2) { pos.setXYZ(i, 0, -60, 0); continue; }
          const y = 1.52 + 0.35 * age - 4.905 * age * age;
          if (y < 0.06) { pos.setXYZ(i, 0, -60, 0); continue; }
          pos.setXYZ(i, 180.05 + p.vx * age + p.jit, y, -23.55 + p.vz * age + p.jit);
        }
        pos.needsUpdate = true;
      }
      const pud = ss(POUR_T + 0.2, POUR_T + 3.4, t);
      puddle.scale.setScalar(Math.max(0.01, 2.2 * pud));
    }
    // ---- E: Vienna 1847
    {
      const scrub = ss(58.6, 60.0, t);
      const [dL, dR] = doctor.userData.arms;
      dL.rotation.x = -0.35 - 0.6 * scrub + 0.15 * Math.sin(t * 7) * scrub;
      dR.rotation.x = -0.35 - 0.6 * scrub - 0.15 * Math.sin(t * 7) * scrub;
      doctor.rotation.z = 0.03 * Math.sin(t * 7) * scrub;
      basinFoam.visible = t > 58.5;
      if (basinFoam.visible) basinFoam.material.opacity = 0.95 * scrub;
      blankets.forEach((bl, i) => { bl.scale.y = 1 + 0.06 * Math.sin(t * 1.6 + i * 1.3); });
      bars.forEach((bm, i) => {
        const u = ss(66.4 + i * 0.55, 67.5 + i * 0.55, t);
        bm.scale.y = (BAR_H0[i] + (BAR_H1[i] - BAR_H0[i]) * u) * 0.5;
        bm.material.color.copy(mortRed).lerp(mortGreen, u);
      });
    }
    // ---- F: the golden bathroom
    {
      const [cL, cR] = child.userData.arms;
      const wash = ss(75.4, 77.0, t);
      cL.rotation.x = -0.3 - 0.75 * wash + 0.12 * Math.sin(t * 6.5) * wash;
      cR.rotation.x = -0.3 - 0.75 * wash - 0.12 * Math.sin(t * 6.5) * wash;
      child.position.y = 0.3 + 0.012 * Math.sin(t * 6.5) * wash;
      const foamEnv = ss(75.8, 78.6, t) * (1 - 0.3 * ss(103, 106.5, t));
      foam.visible = foamEnv > 0.01;
      foamMound.forEach((fm, i) => { const s = Math.max(0.01, foamEnv) * (1 + 0.1 * Math.sin(t * 2.4 + i * 2)); fm.scale.setScalar(s); });
      if (foam.visible) {
        for (let i = 0; i < FOAM_N; i++) {
          const sd = foamSeed[i];
          const s = sd.s * foamEnv * (0.8 + 0.25 * Math.sin(t * 2.2 + sd.ph)) * (0.6 + 0.4 * Math.sin(t * 0.45 + sd.pop * 6.28));
          _s3.set(Math.max(s, 0.001), Math.max(s, 0.001), Math.max(s, 0.001));
          _p.set(-62.05 + sd.dx, 1.22 + sd.dy, 40 + sd.dz);
          _m4.compose(_p, _q.identity(), _s3);
          foam.setMatrixAt(i, _m4);
        }
        foam.instanceMatrix.needsUpdate = true;
      }
      dripsF.visible = t > SEG.F - 1;
      if (dripsF.visible) {
        const pos = dripsF.geometry.attributes.position;
        for (let i = 0; i < 3; i++) {
          const ph = (t / 1.9 + i * 0.37) % 1;
          pos.setXYZ(i, -63.25, 1.72 - 0.44 * ph * ph, 40);
        }
        pos.needsUpdate = true;
      }
    }

    // ---- camera (+ dive-chase assist on the soap, dutch roll in D)
    camPose(t, _p, _tg);
    {
      const w = Math.min(ss(1.0, 1.35, t), 1 - ss(5.0, 6.0, t));
      if (w > 0) {
        const sy = soapY(t);
        _p.lerp(_f.set(5.6, sy * 0.55 + 3.4, 7.6), w * 0.8);
        _tg.lerp(_v.set(0, sy, 0), w * 0.9);
      }
    }
    const app = window.__app;
    if (app) {
      app.camera.position.copy(_p); app.controls.target.copy(_tg); app.camera.lookAt(_tg);
      const roll = -0.055 * ss(SEG.D + 0.1, SEG.D + 0.9, t) * (1 - ss(56.4, 57.4, t));
      if (roll) app.camera.rotateZ(roll);
    }

    // ---- cards + live counters (v3-n)
    for (const [el, t0, t1] of CARDS) {
      const k = THREE.MathUtils.clamp(Math.min((t - t0) / 0.3, (t1 - t) / 0.3), 0, 1);
      el.style.opacity = k.toFixed(3);
      if (el.id === 'card-hook') el.style.transform = `scale(${(1 + 0.02 * Math.sin(t * 2.4)).toFixed(4)})`;
    }
    if (gaugeH) {
      let gTxt, gsTxt;
      if (tau < IMP_TAU) {
        const clearance = Math.max(0, soapY(t) - SOAP_HH - WATER_Y);
        gTxt = clearance.toFixed(1).replace('.', ',') + ' m';
        gsTxt = tau < REL_TAU ? 'sabun raksasa dilepas dari 6,2 meter' : 'sabun raksasa jatuh bebas…';
      } else {
        gTxt = SOAP.report.impactSpeedMS.toFixed(1).replace('.', ',') + ' m/dtk';
        gsTxt = 'kecepatan tumbukan di permukaan air';
      }
      if (gTxt !== counterCache.g) { gaugeH.textContent = gTxt; counterCache.g = gTxt; }
      if (gsTxt !== counterCache.gs) { gaugeSub.textContent = gsTxt; counterCache.gs = gsTxt; }
      const mortU = ss(66.4, 72.6, t);
      const mortTxt = fmtPct(18.3 + (2.0 - 18.3) * mortU);
      if (mortTxt !== counterCache.mort) { mortN.textContent = mortTxt; counterCache.mort = mortTxt; }
      mortCol.copy(mortRed).lerp(mortGreen, mortU);
      const mcTxt = '#' + mortCol.getHexString();
      if (mcTxt !== counterCache.mc) { mortN.style.color = mcTxt; counterCache.mc = mcTxt; }
      const jutaTxt = fmtID(1000000 * ss(81.27, 87.70, t));
      if (jutaTxt !== counterCache.juta) { jutaN.textContent = jutaTxt; counterCache.juta = jutaTxt; }
    }
  }

  const TOFF = parseFloat(new URLSearchParams(location.search).get('toff') || '0');
  applyFrame(0);
  return { group, recordFrame: (t) => applyFrame(t + TOFF), update: (now) => applyFrame(now % TOTAL) };
}
