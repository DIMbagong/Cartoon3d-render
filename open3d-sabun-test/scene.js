// Bagaimana Jika Lift Tidak Pernah Ditemukan? — What-If short built purely with
// open-3d-skills (threejs-scene + frame-capture), PENGEMBANGAN v2: living sets,
// physical light, cinematic cameras, layered physics. Choreography is a PURE
// function of global time t, so frame-capture records it in ?toff chunks.
// Physics: semi-implicit Euler, dt = 1/240 s, g = 9.81 (vacuum model).
import * as THREE from 'three';
import { Kit, place, lathe, canvasTex, rng } from './kit.js';

// ---------------------------------------------------------------- timeline (seconds)
// Line starts measured from the locked Narator Dalam V2 narration (lines.json).
export const TOTAL = 97.80;
const SEG = { B: 14.121, C: 33.131, D: 45.105, E: 62.106, F: 84.428 };
const CUT_T = 20.90;                     // Otis orders the rope cut (during L5)
const CRATE_T = 52.20;                   // crate slips in the no-brake world (during L10)
const FPS = 30, G = 9.81, DT = 1 / 240;

// ---------------------------------------------------------------- physics beat 1
// The Otis platform: hoisted to 12.0 m, rope cut at CUT_T, free fall, the safety
// brake bites after exactly 1.0 m of fall, then a spring-damper settle to a rest
// drop of 1.15 m. Precomputed per output frame (8 substeps of dt = 1/240).
const PLAT_TOP = 12.0;
function integratePlatform() {
  const n = Math.ceil(TOTAL * FPS) + 1;
  const frames = new Float32Array(n);
  let y = PLAT_TOP, v = 0, phase = 'hoist';
  let catchT = null, catchV = 0, maxDrop = 0;
  for (let k = 0; k < n; k++) {
    frames[k] = y;
    for (let s = 0; s < 8; s++) {
      const t = (k + (s + 1) / 8) / FPS;
      if (phase === 'hoist') {
        const u = THREE.MathUtils.clamp((t - SEG.B) / (CUT_T - SEG.B), 0, 1);
        y = 10.2 + 1.8 * (u * u * (3 - 2 * u));
        if (t >= CUT_T) { phase = 'fall'; v = 0; }
      } else if (phase === 'fall') {
        v -= G * DT; y += v * DT;
        if (PLAT_TOP - y >= 1.0) { catchT = t; catchV = -v; phase = 'settle'; }
      } else if (phase === 'settle') {
        const a = -110 * (y - (PLAT_TOP - 1.15)) - 15 * v;
        v += a * DT; y += v * DT;
      }
      maxDrop = Math.max(maxDrop, PLAT_TOP - y);
    }
  }
  const report = {
    model: 'vacuum, semi-implicit Euler, dt=1/240 s',
    releaseHeightM: PLAT_TOP, cutTimeS: CUT_T,
    fallDistanceBeforeCatchM: 1.0,
    fallTimeS: +(catchT - CUT_T).toFixed(3), catchTimeS: +catchT.toFixed(3),
    catchSpeedMS: +catchV.toFixed(2), restDropM: 1.15, maxDropM: +maxDrop.toFixed(3),
  };
  return { frames, report };
}
// ---------------------------------------------------------------- physics beat 2
// A cargo crate slips from a construction gantry at 18 m in the world without
// the safety brake: free fall, ground impact, three debris chunks bounce out.
const CRATE_H = 18.0;
function integrateCrate() {
  const n = Math.ceil(TOTAL * FPS) + 1;
  const frames = new Float32Array(n);
  let y = CRATE_H, v = 0, phase = 'held';
  let impactT = null, impactV = 0;
  const debris = [   // [vx, vy, vz, size] — ballistic after impact, e = 0.18
    { p: new Float32Array(n * 3), vel: [2.3, 3.6, 0.8], s: 0.62 },
    { p: new Float32Array(n * 3), vel: [-1.9, 2.7, 1.4], s: 0.5 },
    { p: new Float32Array(n * 3), vel: [0.8, 4.3, -1.1], s: 0.44 },
  ];
  const dp = debris.map(() => ({ x: 0, y: -10, z: 0, vx: 0, vy: 0, vz: 0, live: false }));
  for (let k = 0; k < n; k++) {
    frames[k] = y;
    debris.forEach((d, i) => { d.p[k * 3] = dp[i].x; d.p[k * 3 + 1] = dp[i].y; d.p[k * 3 + 2] = dp[i].z; });
    for (let s = 0; s < 8; s++) {
      const t = (k + (s + 1) / 8) / FPS;
      if (phase === 'held') { if (t >= CRATE_T) phase = 'fall'; }
      else if (phase === 'fall') {
        v -= G * DT; y += v * DT;
        if (y <= 0) {
          y = 0; impactT = t; impactV = -v; phase = 'rest';
          debris.forEach((d, i) => { dp[i] = { x: 0, y: d.s / 2, z: 0, vx: d.vel[0], vy: d.vel[1], vz: d.vel[2], live: true }; });
        }
      }
      debris.forEach((d, i) => {
        const q = dp[i];
        if (!q.live) return;
        q.vy -= G * DT; q.x += q.vx * DT; q.y += q.vy * DT; q.z += q.vz * DT;
        if (q.y < d.s / 2 && q.vy < 0) {
          q.y = d.s / 2;
          q.vy = -q.vy * 0.18; q.vx *= 0.55; q.vz *= 0.55;
          if (Math.abs(q.vy) < 0.75) { q.vy = 0; q.vx = 0; q.vz = 0; q.live = false; }
        }
      });
    }
  }
  const report = {
    model: 'vacuum, semi-implicit Euler, dt=1/240 s',
    releaseHeightM: CRATE_H, releaseTimeS: CRATE_T,
    fallTimeS: +(impactT - CRATE_T).toFixed(3), impactTimeS: +impactT.toFixed(3),
    impactSpeedMS: +impactV.toFixed(2), debrisRestitution: 0.18,
  };
  return { frames, debris, report };
}
const PLAT = integratePlatform();
const CRATE = integrateCrate();
const CATCH_T = PLAT.report.catchTimeS, IMPACT_T = CRATE.report.impactTimeS;
window.__physicsReport = { beat1_platform: PLAT.report, beat2_crate: CRATE.report };
console.log('PHYSICS', JSON.stringify(window.__physicsReport));

function trackAt(frames, t) {
  const f = THREE.MathUtils.clamp(t * FPS, 0, frames.length - 1);
  const i = Math.floor(f), j = Math.min(i + 1, frames.length - 1);
  return THREE.MathUtils.lerp(frames[i], frames[j], f - i);
}
const platY = (t) => trackAt(PLAT.frames, t);
const crateY = (t) => trackAt(CRATE.frames, t);
function debrisPos(i, t, out) {
  const d = CRATE.debris[i];
  const f = THREE.MathUtils.clamp(t * FPS, 0, TOTAL * FPS - 1);
  const k = Math.floor(f), j = Math.min(k + 1, Math.ceil(TOTAL * FPS));
  const u = f - k;
  out.set(
    THREE.MathUtils.lerp(d.p[k * 3], d.p[j * 3], u),
    THREE.MathUtils.lerp(d.p[k * 3 + 1], d.p[j * 3 + 1], u),
    THREE.MathUtils.lerp(d.p[k * 3 + 2], d.p[j * 3 + 2], u));
  return out;
}

// ---------------------------------------------------------------- textures
const streetTex = canvasTex(1024, 1024, (g, w, h) => {
  g.fillStyle = '#565b60'; g.fillRect(0, 0, w, h);                       // asphalt
  const r = rng(21);
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = ['#4d5157', '#606468', '#59524a'][(r() * 3) | 0]; g.globalAlpha = 0.07 + r() * 0.07;
    g.fillRect(r() * w, r() * h, 2 + r() * 3, 2 + r() * 3);
  }
  g.globalAlpha = 1; g.fillStyle = '#9aa0a2';                            // city blocks
  g.fillRect(70, 70, w - 140, h - 140);
  g.fillStyle = '#a8a294'; g.fillRect(96, 96, w - 192, h - 192);         // sidewalk
  g.fillStyle = '#7d7466'; g.fillRect(150, 150, w - 300, h - 300);       // block interior
  g.fillStyle = '#e8e4da';
  for (let x = 24; x < w; x += 64) { g.fillRect(x, 30, 30, 7); g.fillRect(x, h - 37, 30, 7); }  // lane dashes
}, { repeat: [26, 26] });
function windowTexDraw(base, win, lit) {
  return (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const r = rng(9);
    for (let row = 0; row < 12; row++) for (let col = 0; col < 6; col++) {
      g.fillStyle = r() < 0.16 ? lit : win[(r() * win.length) | 0];
      g.fillRect(col * 42 + 9, row * 21 + 6, 26, 12);
    }
  };
}
const glassTex = canvasTex(256, 256, windowTexDraw('#3d6d7d', ['#2c4f61', '#48788a', '#356275'], '#ffd9a0'), { repeat: [2, 6] });
const towerWinTex = canvasTex(256, 256, windowTexDraw('#8d9296', ['#3d4a55', '#5a6a75', '#46525e'], '#ffca7a'), { repeat: [3, 5] });
const brickTex = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#a5523a'; g.fillRect(0, 0, w, h);
  const r = rng(13);
  for (let y = 0; y < h; y += 16) for (let x = 0; x < w; x += 42) {
    g.fillStyle = ['#9c4c34', '#b25a3e', '#a04a32'][(r() * 3) | 0];
    g.fillRect(x + ((y / 16) % 2) * 21, y + 1, 40, 14);
  }
  for (let row = 0; row < 5; row++) for (let col = 0; col < 6; col++) {   // windows
    const x = col * 85 + 22, y = row * 102 + 26;
    g.fillStyle = '#e8e2d2'; g.fillRect(x - 4, y - 5, 48, 62);
    g.fillStyle = r() < 0.2 ? '#ffca7a' : '#33424e'; g.fillRect(x, y, 40, 52);
    g.fillStyle = '#e8e2d2'; g.fillRect(x + 18, y, 4, 52);
  }
}, { repeat: [1, 1] });
const woodTex = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#8a6844'; g.fillRect(0, 0, w, h);
  const r = rng(17);
  for (let x = 0; x < w; x += 64) {
    g.fillStyle = ['#82623e', '#93714c', '#7a5a38'][(r() * 3) | 0]; g.fillRect(x, 0, 62, h);
    g.strokeStyle = 'rgba(60,40,20,0.16)'; g.lineWidth = 1.2;
    for (let i = 0; i < 3; i++) { const yy = r() * h; g.beginPath(); g.moveTo(x + 4, yy); g.lineTo(x + 60, yy + (r() - 0.5) * 22); g.stroke(); }
  }
}, { repeat: [3, 3] });
const dirtTex = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#9a8a72'; g.fillRect(0, 0, w, h);
  const r = rng(23);
  for (let i = 0; i < 8000; i++) {
    g.fillStyle = ['#8d7c62', '#a8977c', '#7d6c54'][(r() * 3) | 0]; g.globalAlpha = 0.08 + r() * 0.08;
    g.beginPath(); g.arc(r() * w, r() * h, 1 + r() * 4, 0, 7); g.fill();
  }
  g.globalAlpha = 1;
}, { repeat: [10, 10] });
const crateTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#a97d4e'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#7d5a33'; g.lineWidth = 14; g.strokeRect(7, 7, w - 14, h - 14);
  g.beginPath(); g.moveTo(0, 0); g.lineTo(w, h); g.moveTo(w, 0); g.lineTo(0, h); g.stroke();
  g.fillStyle = 'rgba(70,48,22,0.55)'; g.font = '700 44px sans-serif'; g.textAlign = 'center';
  g.fillText('1854', w / 2, h / 2 + 16);
});
const arcadeTex = canvasTex(512, 256, (g, w, h) => {
  g.fillStyle = '#e9e1cc'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 8; i++) {
    const x = i * 64 + 10, ww = 44, top = h * 0.2, bot = h * 0.95;
    g.fillStyle = '#5a5148';
    g.beginPath(); g.moveTo(x, bot); g.lineTo(x, top + ww / 2);
    g.arc(x + ww / 2, top + ww / 2, ww / 2, Math.PI, 0);
    g.lineTo(x + ww, bot); g.closePath(); g.fill();
  }
  g.fillStyle = '#d8cdb2'; g.fillRect(0, 0, w, 14); g.fillRect(0, h - 12, w, 12);
}, { repeat: [2, 3] });

// ---------------------------------------------------------------- materials
const ironMat = new THREE.MeshStandardMaterial({ color: '#33373c', metalness: 0.8, roughness: 0.42 });
const timberMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.9 });
const ropeMat = new THREE.MeshStandardMaterial({ color: '#6e5136', roughness: 1 });

// ---------------------------------------------------------------- figures
function makeFigure(shirt, { hat = false } = {}) {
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
  return f;
}
const box = (w, h, d, mat) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.castShadow = m.receiveShadow = true; return m; };
const beamBetween = (mesh, a, b) => {   // unit-Y cylinder stretched a->b
  const d = new THREE.Vector3().subVectors(b, a);
  mesh.position.copy(a).addScaledVector(d, 0.5);
  mesh.scale.set(1, d.length(), 1);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
};
function makeRope(r = 0.045) {
  const geo = new THREE.CylinderGeometry(r, r, 1, 6); geo.translate(0, 0.5, 0);
  const m = new THREE.Mesh(geo, ropeMat); m.castShadow = true; return m;
}
function makeParticles(n, color, size, opacity = 1) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const mat = new THREE.PointsMaterial({ color, size, transparent: true, opacity, depthWrite: false });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.visible = false;
  return pts;
}

// ---------------------------------------------------------------- world
export function buildScene() {
  const group = new THREE.Group();
  const rand = rng(41);

  // shared ground: street-grid city plane
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1500, 1500),
    new THREE.MeshStandardMaterial({ map: streetTex, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.02; ground.receiveShadow = true; group.add(ground);

  // ================= A/F — the modern skyline (origin)
  const city = new THREE.Group(); group.add(city);
  const glassMat = new THREE.MeshStandardMaterial({ map: glassTex, roughness: 0.32, metalness: 0.25 });
  const mainTower = new THREE.Group();
  const podium = box(17, 3, 17, new THREE.MeshStandardMaterial({ color: '#cbb99a', roughness: 0.9 }));
  podium.position.y = 1.5; mainTower.add(podium);
  const shaftGlass = box(13, 60, 13, glassMat); shaftGlass.position.y = 33; mainTower.add(shaftGlass);
  const crown = box(10, 3.4, 10, new THREE.MeshStandardMaterial({ color: '#2c4f61', roughness: 0.4, metalness: 0.4 }));
  crown.position.y = 64.7; mainTower.add(crown);
  const strip = new THREE.Mesh(new THREE.BoxGeometry(2.4, 57, 0.35),
    new THREE.MeshStandardMaterial({ color: '#cfe4ec', roughness: 0.12, metalness: 0.3, emissive: '#5a7684', emissiveIntensity: 0.35 }));
  strip.position.set(0, 33, 6.68); mainTower.add(strip);
  const carDot = new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.6, 0.3),
    new THREE.MeshStandardMaterial({ color: '#ffca7a', emissive: '#ff9d2e', emissiveIntensity: 1.6 }));
  carDot.position.set(0, 10, 6.72); mainTower.add(carDot);
  city.add(mainTower);

  { // instanced skyline blocks
    const kit = new Kit().def('bld', new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0),
      new THREE.MeshStandardMaterial({ map: towerWinTex, roughness: 0.85 }));
    const tints = ['#ffffff', '#e8ded0', '#d5dde2', '#e2d2ba', '#cfd8dc'].map((c) => new THREE.Color(c));
    for (let gx = -4; gx <= 4; gx++) for (let gz = -4; gz <= 4; gz++) {
      if (Math.abs(gx) <= 1 && Math.abs(gz) <= 1) continue;              // main tower block
      const x = gx * 24 + (rand() - 0.5) * 5, z = gz * 24 + (rand() - 0.5) * 5;
      if (Math.abs(x) < 13 || Math.abs(z) < 13) continue;                // street corridors
      const hgt = 15 + rand() * 38, wdt = 11 + rand() * 6;
      kit.add('bld', place(x, 0, z, (rand() - 0.5) * 0.12, wdt, hgt, wdt), tints[(rand() * tints.length) | 0]);
    }
    kit.build(city);
  }
  { // street trees + lamps (instanced)
    const kit = new Kit()
      .def('trunk', new THREE.CylinderGeometry(0.09, 0.13, 1.6, 7).translate(0, 0.8, 0),
        new THREE.MeshStandardMaterial({ color: '#6e5136', roughness: 1 }))
      .def('leaf', new THREE.IcosahedronGeometry(1.35, 1).translate(0, 2.6, 0),
        new THREE.MeshStandardMaterial({ color: '#5d8a46', roughness: 1 }))
      .def('lamp', lathe([[0.16, 0], [0.05, 0.4], [0.045, 4.6], [0.10, 4.75], [0.02, 5.0]], 10),
        new THREE.MeshStandardMaterial({ color: '#3a4046', roughness: 0.6, metalness: 0.5 }));
    for (let d = -72; d <= 72; d += 16) {
      if (Math.abs(d) < 12) continue;
      kit.add('trunk', place(10.8, 0, d)); kit.add('leaf', place(10.8, 0, d, 0, 1, 0.9 + rand() * 0.3, 1));
      kit.add('trunk', place(-10.8, 0, -d)); kit.add('leaf', place(-10.8, 0, -d));
      kit.add('lamp', place(11.4, 0, d + 8)); kit.add('lamp', place(-11.4, 0, -d - 8));
    }
    kit.build(city);
  }
  const cars = [];
  { // simple moving cars on the two avenues
    const cols = ['#b3402f', '#3f6fb5', '#e0a83c', '#d8d5cc', '#4a7d5a', '#705a8c'];
    for (let i = 0; i < 7; i++) {
      const c = new THREE.Group();
      const body = box(1.8, 0.55, 4.3, new THREE.MeshStandardMaterial({ color: cols[i % cols.length], roughness: 0.35, metalness: 0.4 }));
      body.position.y = 0.48; c.add(body);
      const cab = box(1.6, 0.5, 2.2, new THREE.MeshStandardMaterial({ color: '#22303a', roughness: 0.2, metalness: 0.3 }));
      cab.position.set(0, 0.95, -0.2); c.add(cab);
      c.userData = { axis: i % 2 ? 'z' : 'x', lane: (i % 3 - 1) * 3.1 + (i % 2 ? -13.2 : 13.2), speed: 6 + (i % 4) * 1.7, off: i * 31 };
      if (c.userData.axis === 'z') c.rotation.y = Math.PI / 2;
      city.add(c); cars.push(c);
    }
  }

  // ================= B — Crystal Palace stage 1854 (120, -40)
  const BX = 120, BZ = -40;
  const stageB = new THREE.Group(); group.add(stageB);
  const woodFloor = new THREE.Mesh(new THREE.PlaneGeometry(38, 27), timberMat);
  woodFloor.rotation.x = -Math.PI / 2; woodFloor.position.set(BX, 0.02, BZ); woodFloor.receiveShadow = true; stageB.add(woodFloor);
  const apronB = new THREE.Mesh(new THREE.PlaneGeometry(100, 78), new THREE.MeshStandardMaterial({ map: dirtTex, roughness: 1 }));
  apronB.rotation.x = -Math.PI / 2; apronB.position.set(BX, 0.012, BZ - 2); apronB.receiveShadow = true; stageB.add(apronB);
  { // glass arch backdrop (the Crystal Palace hint)
    const archMat = new THREE.MeshStandardMaterial({ color: '#bcd6e4', roughness: 0.15, metalness: 0.2, transparent: true, opacity: 0.20, side: THREE.DoubleSide });
    const arch = new THREE.Mesh(new THREE.CylinderGeometry(10.5, 10.5, 34, 24, 1, true, 0, Math.PI), archMat);
    arch.rotation.z = Math.PI / 2; arch.rotation.y = Math.PI / 2;
    arch.position.set(BX, 0.4, BZ - 12.5); stageB.add(arch);
    const ribMat = new THREE.MeshStandardMaterial({ color: '#7d8891', roughness: 0.5, metalness: 0.6 });
    for (let i = -2; i <= 2; i++) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(10.5, 0.15, 8, 24, Math.PI), ribMat);
      rib.position.set(BX + i * 6.8, 0.4, BZ - 12.5); stageB.add(rib);
    }
    for (const s of [-1, 1]) {
      const col = box(0.5, 10.5, 0.5, ribMat); col.position.set(BX + s * 16.5, 5.25, BZ - 12.5); stageB.add(col);
    }
  }
  const derrick = new THREE.Group(); derrick.position.set(BX, 0, BZ); stageB.add(derrick);
  for (const [sx, sz] of [[-2.6, -2.6], [2.6, -2.6], [-2.6, 2.6], [2.6, 2.6]]) {
    const leg = box(0.42, 17.6, 0.42, timberMat);
    leg.position.set(sx * 0.82, 8.5, sz * 0.82);
    leg.rotation.z = sx * 0.055; leg.rotation.x = -sz * 0.055; derrick.add(leg);
  }
  const beam = box(6.4, 0.55, 0.7, timberMat); beam.position.y = 17.1; derrick.add(beam);
  for (const s of [-1, 1]) {   // toothed guide rails
    const rail = box(0.32, 16.4, 0.32, ironMat); rail.position.set(s * 1.95, 8.2, 0); derrick.add(rail);
    for (let k = 0; k < 12; k++) { const tooth = box(0.2, 0.16, 0.4, ironMat); tooth.position.set(s * 1.95 - s * 0.24, 1.2 + k * 1.3, 0); derrick.add(tooth); }
  }
  for (const lv of [5.5, 11.5]) for (const sd of [-1, 1]) {   // X-braces on the BACK face only
    const br = box(0.16, 7.0, 0.16, timberMat);
    br.position.set(0, lv, -2.15); br.rotation.z = sd * 0.62; derrick.add(br);
  }
  for (const sd of [-1, 1]) {   // one diagonal per side face
    const br = box(0.16, 7.4, 0.16, timberMat);
    br.position.set(sd * 2.15, 8.5, 0); br.rotation.x = 0.64; derrick.add(br);
  }
  const platG = new THREE.Group(); platG.position.set(BX, PLAT_TOP, BZ); stageB.add(platG);
  const deck = box(3.4, 0.22, 3.4, timberMat); deck.position.y = -0.11; platG.add(deck);
  for (const [px, pz, w, d] of [[0, -1.65, 3.4, 0.08], [-1.65, 0, 0.08, 3.4], [1.65, 0, 0.08, 3.4]]) {
    const railTop = box(w, 0.07, d, timberMat); railTop.position.set(px, 0.95, pz); platG.add(railTop);
    const railMid = box(w, 0.06, d, timberMat); railMid.position.set(px, 0.5, pz); platG.add(railMid);
  }
  const pawls = [];
  for (const s of [-1, 1]) {
    const pawl = box(0.5, 0.18, 0.3, ironMat); pawl.position.set(s * 1.8, 0.1, 0); platG.add(pawl); pawls.push(pawl);
  }
  const otis = makeFigure('#6e4a2f', { hat: true }); otis.position.set(0, 0.02, 0.3); platG.add(otis);
  const ropeTop = makeRope(0.05); stageB.add(ropeTop);          // beam -> platform (until cut)
  const ropeHang = makeRope(0.05); stageB.add(ropeHang);        // cut end hanging from beam
  ropeHang.visible = false;
  const crowd = [];
  for (let i = 0; i < 6; i++) {
    const f = makeFigure(['#7a4a3a', '#44586e', '#6e6248', '#54423a', '#3f5a4a', '#715040'][i]);
    f.position.set(BX - 9.5 + i * 3.8, 0, BZ + 6.8 + (i % 2) * 1.4);
    f.rotation.y = Math.PI + (rand() - 0.5) * 0.4;
    f.userData.phase = i * 1.37;
    stageB.add(f); crowd.push(f);
  }
  const sparks = makeParticles(42, '#ffca7a', 0.30); stageB.add(sparks);
  const sparkVel = [];
  { const r = rng(7); for (let i = 0; i < 42; i++) sparkVel.push([(r() - 0.5) * 3.4, r() * 2.6 + 0.6, (r() - 0.5) * 3.4]); }
  const dustB = makeParticles(54, '#cbb694', 1.15, 0.5); stageB.add(dustB);
  const dustVelB = [];
  { const r = rng(8); for (let i = 0; i < 54; i++) { const a = r() * Math.PI * 2, sp = 0.8 + r() * 2.0; dustVelB.push([Math.cos(a) * sp, 0.5 + r() * 1.1, Math.sin(a) * sp]); } }

  // ================= C — pre-lift tenement (240, 8)
  const CX = 240, CZ = 8;
  const ten = new THREE.Group(); ten.position.set(CX, 0, CZ); group.add(ten);
  const tBody = new THREE.Mesh(new THREE.BoxGeometry(22, 19, 11), new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.95 }));
  tBody.position.y = 9.5; tBody.castShadow = tBody.receiveShadow = true; ten.add(tBody);
  const tRoof = box(23, 0.7, 12.2, new THREE.MeshStandardMaterial({ color: '#4a4238', roughness: 1 }));
  tRoof.position.y = 19.4; ten.add(tRoof);
  for (const cx of [-7, 3, 8]) { const ch = box(1.2, 2.2, 1.2, new THREE.MeshStandardMaterial({ color: '#8a4632', roughness: 1 })); ch.position.set(cx, 20.6, 1); ten.add(ch); }
  const corn = box(22.6, 0.4, 11.6, new THREE.MeshStandardMaterial({ color: '#e6d7b8', roughness: 0.9 }));
  corn.position.y = 16.1; ten.add(corn);
  const corn2 = corn.clone(); corn2.position.y = 3.1; ten.add(corn2);
  // zigzag fire-escape stairs on the front face (z = -6.6 local): real steps,
  // sloped handrails and landing rails so the flights read as stairs, not slabs
  const stairMat = new THREE.MeshStandardMaterial({ color: '#79828c', roughness: 0.55, metalness: 0.5 });
  const stairPath = [];
  {
    let x = -9.5;
    stairPath.push(new THREE.Vector3(x, 0.15, -6.6));
    for (let f = 0; f < 5; f++) {
      const y0 = 0.15 + f * 3.16, y1 = y0 + 3.16, nx = -x;
      const NST = 9;
      for (let sIdx = 0; sIdx < NST; sIdx++) {
        const u = (sIdx + 0.5) / NST;
        const step = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(nx - x) / NST + 0.35, 0.13, 1.45), stairMat);
        step.position.set(x + (nx - x) * u, y0 + (y1 - y0) * u - 0.07, -6.6);
        step.castShadow = true; ten.add(step);
      }
      const ang = Math.atan2(y1 - y0, nx - x);
      const railLen = Math.hypot(nx - x, y1 - y0) + 0.4;
      for (const zo of [-0.68, 0.68]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(railLen, 0.07, 0.07), stairMat);
        rail.position.set((x + nx) / 2, (y0 + y1) / 2 + 0.95, -6.6 + zo);
        rail.rotation.z = ang; ten.add(rail);
      }
      const stringer = new THREE.Mesh(new THREE.BoxGeometry(railLen, 0.44, 0.18), stairMat);
      stringer.position.set((x + nx) / 2, (y0 + y1) / 2 - 0.34, -6.6);
      stringer.rotation.z = ang; stringer.castShadow = true; ten.add(stringer);
      for (const u of [0.25, 0.55, 0.85]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.95, 0.06), stairMat);
        post.position.set(x + (nx - x) * u, y0 + (y1 - y0) * u + 0.48, -7.28);
        ten.add(post);
      }
      const land = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.16, 1.9), stairMat);
      land.position.set(nx, y1, -6.6); land.castShadow = true; ten.add(land);
      const lrail = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.07, 0.07), stairMat);
      lrail.position.set(nx, y1 + 0.95, -7.5); ten.add(lrail);
      stairPath.push(new THREE.Vector3(nx, y1 + 0.15, -6.6));
      x = nx;
    }
  }
  const climbers = [];
  for (let i = 0; i < 2; i++) {
    const f = makeFigure(i ? '#7d7466' : '#5a6e8c');
    f.userData = { ...f.userData, off: i * 0.45, speed: 0.028 + i * 0.006 };
    ten.add(f); climbers.push(f);
  }
  const rich = makeFigure('#5d2f4a'); rich.position.set(CX - 4, 0, CZ - 10.5); rich.rotation.y = Math.PI; group.add(rich);
  const servant = makeFigure('#8c8578'); servant.position.set(CX + 9.5, 15.95, CZ - 6.6); servant.rotation.y = Math.PI; group.add(servant);
  const plazaC = new THREE.Mesh(new THREE.CircleGeometry(19, 28), new THREE.MeshStandardMaterial({ color: '#b7ab90', roughness: 1 }));
  plazaC.rotation.x = -Math.PI / 2; plazaC.position.set(CX, 0.015, CZ - 4); plazaC.receiveShadow = true; group.add(plazaC);

  // ================= D — the flat, brakeless city (360, -70) + gantry (336, -34)
  const DX = 336, DZ = -34;
  const flat = new THREE.Group(); group.add(flat);
  const dirt = new THREE.Mesh(new THREE.PlaneGeometry(230, 170), new THREE.MeshStandardMaterial({ map: dirtTex, roughness: 1 }));
  dirt.rotation.x = -Math.PI / 2; dirt.position.set(368, 0.005, -82); dirt.receiveShadow = true; flat.add(dirt);
  {
    const kit = new Kit().def('flat', new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0),
      new THREE.MeshStandardMaterial({ map: towerWinTex, roughness: 0.95 }));
    const tints = ['#a8b0b6', '#98a2ab', '#b0b6ba', '#9aa5a8', '#a2abb3'].map((c) => new THREE.Color(c));
    for (let gx = 0; gx < 13; gx++) for (let gz = 0; gz < 10; gz++) {
      const x = 282 + gx * 14 + (rand() - 0.5) * 3, z = -152 + gz * 14 + (rand() - 0.5) * 3;
      if (Math.hypot(x - DX, z - DZ) < 15) continue;                       // gantry clearing
      if (Math.hypot(x - 480, z - 0) < 26) continue;                       // keep E clear
      kit.add('flat', place(x, 0, z, 0, 9 + rand() * 3, 9 + rand() * 8, 9 + rand() * 3), tints[(rand() * tints.length) | 0]);
    }
    kit.build(flat);
  }
  const gantry = new THREE.Group(); gantry.position.set(DX, 0, DZ); flat.add(gantry);
  for (const s of [-1, 1]) {
    const legA = box(0.4, 20.5, 0.4, timberMat); legA.position.set(s * 3.4, 10, -1.6); legA.rotation.x = 0.08; gantry.add(legA);
    const legB = box(0.4, 20.5, 0.4, timberMat); legB.position.set(s * 3.4, 10, 1.6); legB.rotation.x = -0.08; gantry.add(legB);
    const cross = box(0.18, 9, 0.18, timberMat); cross.position.set(s * 3.4, 6, 0); cross.rotation.x = 0.85; gantry.add(cross);
  }
  const gBeam = box(9.6, 0.5, 0.6, timberMat); gBeam.position.y = 20.3; gantry.add(gBeam);
  const jib = box(5.2, 0.35, 0.4, timberMat); jib.position.set(5.4, 20.1, 0); gantry.add(jib);
  const crateG = new THREE.Group(); crateG.position.set(DX + 7.6, CRATE_H, DZ); flat.add(crateG);
  const crate = new THREE.Mesh(new THREE.BoxGeometry(2.3, 2.3, 2.3), new THREE.MeshStandardMaterial({ map: crateTex, roughness: 0.9 }));
  crate.position.y = 1.15; crate.castShadow = true; crateG.add(crate);
  const crateRope = makeRope(0.04); flat.add(crateRope);
  const debrisMeshes = CRATE.debris.map((d) => {
    const m = box(d.s, d.s, d.s, new THREE.MeshStandardMaterial({ map: crateTex, roughness: 0.95 }));
    m.visible = false; flat.add(m); return m;
  });
  const dustD = makeParticles(70, '#bfae8e', 1.5, 0.5); flat.add(dustD);
  const dustVelD = [];
  { const r = rng(11); for (let i = 0; i < 70; i++) { const a = r() * Math.PI * 2, sp = 1.2 + r() * 3.4; dustVelD.push([Math.cos(a) * sp, 0.7 + r() * 1.8, Math.sin(a) * sp]); } }
  for (let i = 0; i < 7; i++) {   // site props: barrels + plank piles
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.05, 10), new THREE.MeshStandardMaterial({ color: '#6e5a41', roughness: 0.9 }));
    b.position.set(DX - 6 + rand() * 13, 0.53, DZ - 5 + rand() * 10); b.castShadow = true; flat.add(b);
    const p = box(2.6, 0.16, 0.5, timberMat); p.position.set(DX - 7 + rand() * 5, 0.1 + (i % 3) * 0.17, DZ + 5 + rand() * 3); p.rotation.y = rand() * 0.7; flat.add(p);
  }

  // ================= E — the counterweight secret + the great leap (480, 0)
  const EX = 480, EZ = 0;
  const shaftG = new THREE.Group(); shaftG.position.set(EX, 0, EZ); group.add(shaftG);
  const baseE = box(15, 1.1, 13, new THREE.MeshStandardMaterial({ color: '#a8a294', roughness: 1 }));
  baseE.position.y = 0.55; shaftG.add(baseE);
  const backTower = new THREE.Mesh(new THREE.BoxGeometry(20, 40, 12), new THREE.MeshStandardMaterial({ map: towerWinTex, roughness: 0.9, color: '#b9c0c4' }));
  backTower.position.set(4, 20, -24); backTower.castShadow = true; shaftG.add(backTower);
  const steelMat = new THREE.MeshStandardMaterial({ color: '#77828c', roughness: 0.45, metalness: 0.6 });
  for (const [px, pz] of [[-1.9, -1.9], [1.9, -1.9], [-1.9, 1.9], [1.9, 1.9]]) {
    const post = box(0.34, 33, 0.34, steelMat); post.position.set(px, 17.6, pz); shaftG.add(post);
  }
  const topBeamE = box(4.8, 0.55, 4.8, steelMat); topBeamE.position.y = 34.3; shaftG.add(topBeamE);
  const glassBack = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 32),
    new THREE.MeshStandardMaterial({ color: '#bcd6e4', transparent: true, opacity: 0.16, roughness: 0.1, side: THREE.DoubleSide }));
  glassBack.position.set(0, 17.6, -1.92); shaftG.add(glassBack);
  const sheave = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.4, 24), steelMat);
  sheave.geometry.rotateX(Math.PI / 2); sheave.position.set(0, 33.2, 0); sheave.castShadow = true; shaftG.add(sheave);
  const carG = new THREE.Group(); shaftG.add(carG);
  const carBody = box(3.0, 3.6, 3.0, new THREE.MeshStandardMaterial({ color: '#7d94a6', roughness: 0.35, metalness: 0.5 }));
  carBody.position.y = 1.8; carG.add(carBody);
  const carWin = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.4, 0.15),
    new THREE.MeshStandardMaterial({ color: '#ffca7a', emissive: '#ff9d2e', emissiveIntensity: 1.35 }));
  carWin.position.set(0, 2.2, 1.53); carG.add(carWin);
  const cwMesh = box(0.95, 5.2, 1.15, new THREE.MeshStandardMaterial({ color: '#4a5058', roughness: 0.55, metalness: 0.6 }));
  shaftG.add(cwMesh);
  const cableCar = makeRope(0.035); shaftG.add(cableCar);
  const cableCw = makeRope(0.035); shaftG.add(cableCw);
  // growth towers (children built with base at y=0, group scale.y animates)
  function growthTower(build) { const g = new THREE.Group(); build(g); g.scale.y = 0.001; group.add(g); return g; }
  const stoneMat = new THREE.MeshStandardMaterial({ map: towerWinTex, color: '#d9cfb4', roughness: 0.9 });
  const plazaE = new THREE.Mesh(new THREE.PlaneGeometry(110, 46), new THREE.MeshStandardMaterial({ color: '#a8a294', roughness: 1 }));
  plazaE.rotation.x = -Math.PI / 2; plazaE.position.set(524, 0.015, -8); plazaE.receiveShadow = true; group.add(plazaE);
  const t1 = growthTower((g) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(10, 24, 9), new THREE.MeshStandardMaterial({ map: arcadeTex, roughness: 0.9 }));
    m.position.set(508, 12, -4); m.castShadow = true; g.add(m);
  });
  const t2 = growthTower((g) => {
    const a = box(15, 30, 13, stoneMat); a.position.set(526, 15, -8); g.add(a);
    const b = box(11, 18, 10, stoneMat); b.position.set(526, 39, -8); g.add(b);
    const c = box(7, 12, 7, stoneMat); c.position.set(526, 54, -8); g.add(c);
    const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.9, 6, 10), stoneMat);
    sp.position.set(526, 63, -8); g.add(sp);
  });
  const t3 = growthTower((g) => {
    const gm = new THREE.MeshStandardMaterial({ map: glassTex, roughness: 0.3, metalness: 0.3 });
    const tiers = [[13, 24], [10.5, 22], [8, 20], [5.5, 18]];
    let y = 0;
    for (const [w, h] of tiers) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), gm); m.position.set(547, y + h / 2, -12); m.castShadow = true; g.add(m); y += h; }
    const needle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.5, 7, 8), gm);
    needle.position.set(547, y + 3.5, -12); g.add(needle);
  });

  // ---------------------------------------------------------------- cards
  const card = (id) => document.getElementById(id);
  const CARDS = [
    [card('card-hook'), -0.30, 2.60], [card('card-week'), 3.40, 8.74],
    [card('card-fall'), CATCH_T + 0.30, 27.02], [card('card-safe'), 27.80, 32.55],
    [card('card-floors'), 33.50, 38.82], [card('card-rent'), 39.70, 44.55],
    [card('card-flat'), 50.90, 53.95], [card('card-crash'), IMPACT_T + 0.30, 61.65],
    [card('card-cw'), 62.55, 68.92],
    [card('card-t1'), 75.10, 84.35], [card('card-t2'), 77.80, 84.35], [card('card-t3'), 81.10, 84.35],
    [card('card-lifts'), 84.85, 91.25], [card('card-q'), 91.90, 97.75],
  ].filter(([el]) => el);
  const ss = (a, b, x) => { const u = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1); return u * u * u * (u * (u * 6 - 15) + 10); };

  // ---------------------------------------------------------------- camera
  // Named moves per scene; hard cuts are key pairs < 0.2 s apart.
  const CAMKEYS = [
    [0.00, [30, 2.2, 38], [0, 14, 0]],
    [2.00, [26, 6, 34], [0, 20, 0]],
    [2.00, [38, 10, 20], [0, 26, 0]],
    [4.10, [34, 13, 17], [0, 30, 0]],
    [4.10, [16, 30, 30], [0, 34, 0]],
    [6.20, [14, 38, 26], [0, 40, 0]],
    [6.20, [-30, 18, 30], [0, 32, 0]],
    [8.30, [-26, 22, 27], [0, 34, 0]],
    [8.30, [20, 48, 20], [0, 46, 0]],
    [10.40, [17, 54, 17], [0, 50, 0]],
    [10.40, [33, 26, -24], [0, 36, 0]],
    [12.50, [29, 30, -21], [0, 38, 0]],
    [12.50, [15, 56, 19], [0, 52, 0]],
    [14.12, [14, 60, 17], [0, 54, 0]],
    [14.12, [104, 3.0, -17], [120, 10, -40]],
    [16.20, [105, 4.5, -19], [120, 11, -40]],
    [16.20, [131, 6, -24], [120, 11, -40]],
    [18.30, [129, 7.5, -25], [120, 11.5, -40]],
    [18.30, [112, 12, -26], [120, 12.5, -40]],
    [20.40, [111, 13, -27], [120, 12.5, -40]],
    [20.40, [108, 9, -22], [120, 12, -40]],
    [22.60, [109, 10, -23], [120, 11.5, -40]],
    [22.60, [113, 4.5, -25], [120, 10.5, -40]],
    [24.80, [112, 5.5, -26], [120, 10.5, -40]],
    [24.80, [106, 6.5, -20], [120, 11, -40]],
    [27.00, [107, 7, -21], [120, 11, -40]],
    [27.00, [110, 8, -24], [120, 11.5, -40]],
    [29.20, [111, 8.5, -25], [120, 11.5, -40]],
    [29.20, [126, 5, -28], [120, 10.5, -40]],
    [31.30, [124, 6, -27], [120, 11, -40]],
    [31.30, [109, 7.5, -23], [120, 11, -40]],
    [33.13, [110, 8, -24], [120, 11.5, -40]],
    [33.13, [224, 3.0, -26], [240, 8, 1]],
    [35.20, [226, 4.0, -26], [240, 9, 1]],
    [35.20, [252, 5, -24], [240, 10, 1]],
    [37.40, [250, 6, -24], [240, 11, 1]],
    [37.40, [233, 9, -25], [240, 12, 1]],
    [39.60, [235, 10, -25], [240, 12.5, 1]],
    [39.60, [246, 13, -23], [241, 14, 1]],
    [41.80, [244, 14, -23], [241, 14.5, 1]],
    [41.80, [228, 6, -27], [239, 9, 1]],
    [43.90, [230, 7, -26], [239, 10, 1]],
    [43.90, [238, 11, -24], [240, 13, 1]],
    [45.11, [240, 12, -24], [240, 13, 1]],
    [45.11, [296, 32, -4], [350, 2, -50]],
    [47.30, [300, 28, -6], [348, 3, -48]],
    [47.30, [322, 18, -12], [336, 12, -34]],
    [49.50, [320, 16, -13], [336, 12, -34]],
    [49.50, [327, 13, -19], [339, 13, -34]],
    [51.60, [325, 12, -20], [339, 12, -34]],
    [51.60, [324, 7, -18], [341, 10, -34]],
    [54.30, [325, 7.5, -19], [341, 8, -34]],
    [54.30, [330, 5, -20], [343, 2, -34]],
    [56.50, [331, 5.5, -21], [343, 2, -34]],
    [56.50, [306, 20, -6], [352, 3, -52]],
    [58.70, [308, 22, -7], [352, 3, -52]],
    [58.70, [318, 14, -44], [336, 7, -36]],
    [60.80, [316, 15, -43], [336, 7, -36]],
    [60.80, [316, 24, -10], [350, 4, -50]],
    [62.11, [318, 25, -11], [350, 4, -50]],
    [62.11, [461, 7, 24], [480, 12, 0]],
    [64.20, [463, 9, 23], [480, 14, 0]],
    [64.20, [497, 10, 22], [480, 16, 0]],
    [66.40, [495, 12, 21], [480, 17, 0]],
    [66.40, [468, 20, 26], [480, 20, 0]],
    [68.60, [469, 22, 25], [480, 21, 0]],
    [68.60, [463, 13, 27], [480, 15, 0]],
    [70.80, [465, 14, 26], [480, 16, 0]],
    [70.80, [494, 18, 25], [480, 22, 0]],
    [72.90, [492, 19, 24], [480, 22, 0]],
    [72.90, [466, 11, 28], [481, 16, 0]],
    [74.47, [467, 12, 27], [481, 16, 0]],
    [74.47, [487, 4, 37], [520, 14, -8]],
    [76.50, [488, 6, 35], [522, 16, -8]],
    [76.50, [500, 8, 30], [526, 20, -8]],
    [78.60, [499, 10, 29], [526, 21, -8]],
    [78.60, [484, 12, 33], [528, 24, -8]],
    [80.70, [486, 13, 32], [528, 25, -8]],
    [80.70, [505, 16, 26], [535, 30, -10]],
    [82.80, [503, 18, 25], [535, 31, -10]],
    [82.80, [490, 14, 31], [528, 27, -8]],
    [84.43, [491, 15, 30], [528, 27, -8]],
    [84.43, [40, 16, 44], [0, 26, 0]],
    [86.60, [37, 14, 41], [0, 24, 0]],
    [86.60, [24, 30, 36], [0, 30, 0]],
    [88.80, [22, 27, 33], [0, 29, 0]],
    [88.80, [36, 8, 30], [0, 18, 0]],
    [91.00, [33, 7, 28], [0, 17, 0]],
    [91.00, [18, 20, 40], [0, 22, 0]],
    [93.20, [17, 18, 37], [0, 21, 0]],
    [93.20, [28, 12, 34], [0, 19, 0]],
    [95.40, [26, 10, 32], [0, 18, 0]],
    [95.40, [22, 6, 30], [0, 17, 0]],
    [97.80, [21, 5.5, 29], [0, 17, 0]],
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

  // stair path lengths (tenement-local)
  const stairSegs = [];
  { let acc = 0; for (let i = 0; i < stairPath.length - 1; i++) { const L = stairPath[i].distanceTo(stairPath[i + 1]); stairSegs.push([acc, L]); acc += L; } stairSegs.total = acc; }
  function stairPoint(u, out) {
    let d = u * stairSegs.total;
    for (let i = 0; i < stairSegs.length; i++) {
      const [a, L] = stairSegs[i];
      if (d <= a + L || i === stairSegs.length - 1) { out.lerpVectors(stairPath[i], stairPath[i + 1], THREE.MathUtils.clamp((d - a) / L, 0, 1)); return out; }
    }
    return out.copy(stairPath[stairPath.length - 1]);
  }

  // ---------------------------------------------------------------- per-frame
  function applyFrame(t) {
    // city life: elevator dot + cars
    carDot.position.y = 8 + (0.5 + 0.5 * Math.sin(t * 0.33)) * 46;
    cars.forEach((c, i) => {
      const dir = i % 2 === 0 ? 1 : -1;
      let p = ((t * c.userData.speed * dir + c.userData.off) % 190 + 190) % 190 - 95;
      if (c.userData.axis === 'x') { c.position.set(p, 0, c.userData.lane); c.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2; }
      else { c.position.set(c.userData.lane, 0, p); c.rotation.y = dir > 0 ? 0 : Math.PI; }
    });

    // ---- B: the platform
    const py = platY(t);
    platG.position.y = py;
    platG.rotation.z = 0.008 * Math.sin(t * 0.9);
    const cut = t >= CUT_T, caught = t >= CATCH_T;
    ropeTop.visible = !cut;
    if (!cut) beamBetween(ropeTop, _v.set(BX, 16.85, BZ), _f.set(BX, py + 0.35, BZ));
    ropeHang.visible = cut;
    if (cut) {
      const sw = 0.10 * Math.sin((t - CUT_T) * 2.0) * Math.exp(-(t - CUT_T) * 0.22) + 0.02 * Math.sin(t * 0.7);
      beamBetween(ropeHang, _v.set(BX, 16.85, BZ), _f.set(BX + Math.sin(sw) * 3.6, 16.85 - Math.cos(sw) * 3.6, BZ));
    }
    pawls.forEach((p, i) => { const k = THREE.MathUtils.clamp((t - CATCH_T) / 0.08, 0, 1); p.rotation.z = (i === 0 ? -1 : 1) * (0.05 + 0.5 * k); });
    { // Otis: arm up holding the rope, arms wide in the fall, wave after the catch
      const [aL, aR] = otis.userData.arms;
      if (!cut) { aR.rotation.z = -2.55 + 0.05 * Math.sin(t * 9) * THREE.MathUtils.clamp((t - SEG.B - 2) / 3, 0, 1); aL.rotation.z = 0.15 * Math.sin(t * 1.4); aR.rotation.x = 0; aL.rotation.x = 0; }
      else if (!caught) { aR.rotation.z = -2.85; aL.rotation.z = 2.85; }
      else { aR.rotation.z = -2.6 + 0.35 * Math.sin((t - CATCH_T) * 3.0); aL.rotation.z = 0.2 * Math.sin(t * 1.6); }
      otis.rotation.y = 0.3 * Math.sin(t * 0.5);
    }
    crowd.forEach((f) => {   // sway + a startled hop at the catch
      const ph = f.userData.phase;
      f.rotation.z = 0.03 * Math.sin(t * 1.3 + ph);
      f.userData.arms[0].rotation.x = 0.12 * Math.sin(t * 1.1 + ph);
      f.userData.arms[1].rotation.x = -0.12 * Math.sin(t * 1.1 + ph);
      const u = t - CATCH_T;
      f.position.y = (u > 0 && u < 0.9) ? 0.15 * Math.sin(u / 0.9 * Math.PI) * Math.exp(-u * 1.1) : 0;
    });
    { // sparks at the brake bite
      const age = t - CATCH_T, on = age >= 0 && age < 0.8;
      sparks.visible = on;
      if (on) {
        const pos = sparks.geometry.attributes.position;
        for (let i = 0; i < 42; i++) {
          const sx = BX + (i % 2 ? 1.95 : -1.95), vv = sparkVel[i];
          pos.setXYZ(i, sx + vv[0] * age, py + 0.15 + vv[1] * age - 4.9 * age * age, BZ + vv[2] * age);
        }
        pos.needsUpdate = true; sparks.material.opacity = 1 - age / 0.8;
      }
    }
    { // dust puff at the catch
      const age = t - CATCH_T, on = age >= 0 && age < 2.2;
      dustB.visible = on;
      if (on) {
        const pos = dustB.geometry.attributes.position;
        for (let i = 0; i < 54; i++) {
          const vv = dustVelB[i];
          pos.setXYZ(i, BX + vv[0] * age, Math.max(0.25, py - 0.4 + vv[1] * age - 0.35 * age * age), BZ + vv[2] * age);
        }
        pos.needsUpdate = true; dustB.material.opacity = 0.5 * (1 - age / 2.2);
      }
    }

    // ---- C: climbers on the zigzag stairs
    climbers.forEach((f, ci) => {
      const ph = (t * f.userData.speed + f.userData.off) % 2;
      const u = ph < 1 ? ph : 2 - ph, dirSign = ph < 1 ? 1 : -1;
      stairPoint(u, _v);
      f.position.set(_v.x, _v.y + Math.abs(Math.sin(t * 6.5 + ci * 2)) * 0.06, _v.z);
      const ahead = stairPoint(THREE.MathUtils.clamp(u + 0.01 * dirSign, 0, 1), _f);
      f.rotation.y = Math.atan2((ahead.x - _v.x) * dirSign, (ahead.z - _v.z) * dirSign + 0.0001);
      f.rotation.x = 0.07;
      f.userData.arms[0].rotation.x = 0.55 * Math.sin(t * 6.5 + ci * 2);
      f.userData.arms[1].rotation.x = -0.55 * Math.sin(t * 6.5 + ci * 2);
    });
    servant.rotation.z = 0.04 * Math.sin(t * 1.2);
    servant.userData.arms[0].rotation.x = 0.3 + 0.25 * Math.sin(t * 2.1);   // scrubbing motion
    rich.userData.arms[1].rotation.z = -0.25 - (0.5 + 0.5 * Math.sin(t * 0.85)) * 1.85;  // periodic wave down... up
    rich.rotation.z = 0.02 * Math.sin(t * 1.1);

    // ---- D: the crate
    const cy = crateY(t);
    crateG.position.y = cy;
    crateG.rotation.z = t < CRATE_T ? 0.025 * Math.sin(t * 1.1) : 0;
    crateRope.visible = t < CRATE_T + 0.05;
    if (crateRope.visible) beamBetween(crateRope, _v.set(DX + 7.6, 20.15, DZ), _f.set(DX + 7.6, cy + 2.3, DZ));
    debrisMeshes.forEach((m, i) => {
      const on = t >= IMPACT_T;
      m.visible = on;
      if (on) { debrisPos(i, t, _v); m.position.set(DX + 7.6 + _v.x, _v.y, DZ + _v.z); m.rotation.set((t - IMPACT_T) * (1.5 + i), (t - IMPACT_T) * 1.2, 0); }
    });
    { // impact dust ring
      const age = t - IMPACT_T, on = age >= 0 && age < 2.6;
      dustD.visible = on;
      if (on) {
        const pos = dustD.geometry.attributes.position;
        for (let i = 0; i < 70; i++) {
          const vv = dustVelD[i];
          pos.setXYZ(i, DX + 7.6 + vv[0] * age, Math.max(0.3, 0.3 + vv[1] * age - 0.5 * age * age), DZ + vv[2] * age);
        }
        pos.needsUpdate = true; dustD.material.opacity = 0.5 * (1 - age / 2.6);
      }
    }

    // ---- E: car + counterweight, forever out of phase
    const cyc = (t % 14) / 14;
    const carTravel = cyc < 0.38 ? ss(0, 0.38, cyc) * 24 : cyc < 0.52 ? 24 : cyc < 0.90 ? 24 * (1 - ss(0.52, 0.90, cyc)) : 0;
    carG.position.set(-0.55, 1.1 + carTravel, 0);
    const cwCenter = 29.2 - carTravel;
    cwMesh.position.set(1.35, cwCenter, 0);
    beamBetween(cableCar, _v.set(-0.55, 33.0, 0), _f.set(-0.55, 1.1 + carTravel + 3.6, 0));
    beamBetween(cableCw, _v.set(1.35, 33.0, 0), _f.set(1.35, cwCenter + 2.6, 0));
    sheave.rotation.z = -carTravel / 1.15;
    // the great leap: three towers grow
    t1.scale.y = Math.max(ss(74.77, 76.57, t), 0.001);
    t2.scale.y = Math.max(ss(77.07, 79.77, t), 0.001);
    t3.scale.y = Math.max(ss(80.57, 83.57, t), 0.001);

    // ---- camera (+ hero follows)
    camPose(t, _p, _tg);
    { const w = Math.min(ss(CUT_T - 0.05, CUT_T + 0.20, t), 1 - ss(CUT_T + 1.50, CUT_T + 2.10, t));
      if (w > 0) { _p.lerp(_f.set(BX - 11, py + 3.4, BZ + 15), w); _tg.lerp(_v.set(BX, py + 0.9, BZ), w); } }
    { const w = Math.min(ss(CRATE_T - 0.10, CRATE_T + 0.15, t), 1 - ss(CRATE_T + 1.90, CRATE_T + 2.50, t));
      if (w > 0) { _p.lerp(_f.set(DX - 14, cy * 0.5 + 7, DZ + 17), w * 0.85); _tg.lerp(_v.set(DX + 7.6, Math.max(cy, 1.0) + 0.5, DZ), w * 0.85); } }
    const app = window.__app;
    if (app) { app.camera.position.copy(_p); app.controls.target.copy(_tg); app.camera.lookAt(_tg); }

    // ---- cards
    for (const [el, t0, t1] of CARDS) {
      const k = THREE.MathUtils.clamp(Math.min((t - t0) / 0.3, (t1 - t) / 0.3), 0, 1);
      el.style.opacity = k.toFixed(3);
      if (el.id === 'card-hook') el.style.transform = `scale(${(1 + 0.02 * Math.sin(t * 2.4)).toFixed(4)})`;
    }
  }

  const TOFF = parseFloat(new URLSearchParams(location.search).get('toff') || '0');
  applyFrame(0, null);
  return { group, recordFrame: (t) => applyFrame(t + TOFF) };
}
