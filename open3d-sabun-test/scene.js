// Bagaimana Jika Karet Tidak Pernah Ditemukan? — What-If short built purely
// with open-3d-skills (threejs-scene + frame-capture), PENGEMBANGAN v2 + v3:
// living sets, varied facades, cinematic cameras, fly-through transitions,
// slow-motion hero bounce, live DOM counters. Choreography is a PURE function
// of global time t, so frame-capture records it in ?toff chunks.
// Physics: semi-implicit Euler, dt = 1/240 s, g = 9.81 (vacuum model).
import * as THREE from 'three';
import { Kit, place, lathe, canvasTex, rng } from './kit.js';

// ---------------------------------------------------------------- timeline (seconds)
// Line starts measured from the locked Narator Dalam V2 narration (lines.json).
export const TOTAL = 99.90;
const SEG = { B: 11.61, C: 30.68, D: 45.19, E: 65.24, F: 86.52 };
const THROW_T = 17.36;                   // Goodyear's lump flies (during L3)
const HOT_T = 31.96, COLD_T = 35.06;     // raw-rubber drop tests (during L5)
const HIT_T = 54.26;                     // cart wheel meets the stone (during L8)
const FPS = 30, G = 9.81, DT = 1 / 240;
const GOLDEN = new URLSearchParams(location.search).get('light') === 'golden';

// ------------------------------------------------- slow-motion time mapping
// The hero ball lives on sim-time tau; the screen clock runs at rate 1 except
// around the first impact, where it ramps 1 -> 0.25 -> 1 (v3-j slow-motion).
const SLOW_C = 3.50, SLOW_W = 1.20;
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

// ---------------------------------------------------------------- physics beat 1
// The hero ball: r = 1.6 m, held with its centre at 16.6 m (15.0 m clearance),
// released at tau = 1.10 s, restitution e = 0.82, squash on impact scaled by
// impact speed. Integrated in tau (the slow-motion clock) at dt = 1/240.
const BALL_R = 1.6, BALL_Y0 = 16.6, REST_E = 0.82, REL_TAU = 1.10;
function integrateBall() {
  const n = Math.ceil(TOTAL * FPS) + 1;
  const Y = new Float32Array(n), SQ = new Float32Array(n);
  let y = BALL_Y0, v = 0, amp = 0, lastImp = -9, resting = false;
  let apex = BALL_Y0 - BALL_R;
  const impacts = [], apexes = [];
  for (let k = 0; k < n; k++) {
    Y[k] = y; SQ[k] = amp * Math.max(0, 1 - ((k / FPS) - lastImp) / 0.16);
    for (let s = 0; s < 8; s++) {
      const tau = (k + (s + 1) / 8) / FPS;
      if (tau < REL_TAU || resting) continue;
      v -= G * DT; y += v * DT;
      apex = Math.max(apex, y - BALL_R);
      if (y <= BALL_R && v < 0) {
        y = BALL_R;
        impacts.push({ tau: +tau.toFixed(3), vIn: +(-v).toFixed(2) });
        apexes.push(+apex.toFixed(2)); apex = 0;
        amp = Math.min(0.48, -v * 0.026); lastImp = tau;
        v = -v * REST_E;
        if (v * v / (2 * G) < 0.12) { v = 0; resting = true; }
      }
    }
  }
  return { Y, SQ, report: {
    model: 'vacuum, semi-implicit Euler, dt=1/240 s (tau = slow-motion clock)',
    dropClearanceM: BALL_Y0 - BALL_R, releaseTauS: REL_TAU, restitution: REST_E,
    impacts: impacts.slice(0, 6), bounceApexesM: apexes.slice(0, 6),
    firstImpactScreenS: null, // filled below once tau mapping is known
  } };
}
const BALL = integrateBall();
{ // screen time of the first impact (for the report)
  const ti = BALL.report.impacts[0].tau;
  let lo = 0, hi = TOTAL;
  for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (tauAt(mid) < ti) lo = mid; else hi = mid; }
  BALL.report.firstImpactScreenS = +((lo + hi) / 2).toFixed(2);
  BALL.report.slowmoWindowScreenS = [SLOW_C - SLOW_W, SLOW_C + SLOW_W];
}
function trackAt(frames, t) {
  const f = THREE.MathUtils.clamp(t * FPS, 0, frames.length - 1);
  const i = Math.floor(f), j = Math.min(i + 1, frames.length - 1);
  return THREE.MathUtils.lerp(frames[i], frames[j], f - i);
}
const ballY = (t) => trackAt(BALL.Y, tauAt(t));
const ballSQ = (t) => trackAt(BALL.SQ, tauAt(t));
const ballBounces = (t) => BALL.report.impacts.filter((im) => im.tau <= tauAt(t)).length;

// ------------------------------------------------- physics beat 2: the lump
// Goodyear's rubber+sulfur lump: projectile from his hand to the stove top
// (integrator), one small hop (e ~ 0.15), then it rests in the heat.
const LUMP_P0 = new THREE.Vector3(56.8, 1.75, 3.2);
const LUMP_S = new THREE.Vector3(61.0, 1.46, -1.6);
const LUMP_TFLY = 0.85;
function integrateLump() {
  const n = Math.ceil(TOTAL * FPS) + 1;
  const P = new Float32Array(n * 3);
  const vx = (LUMP_S.x - LUMP_P0.x) / LUMP_TFLY, vz = (LUMP_S.z - LUMP_P0.z) / LUMP_TFLY;
  const vy0 = (LUMP_S.y - LUMP_P0.y + 0.5 * G * LUMP_TFLY * LUMP_TFLY) / LUMP_TFLY;
  let x = LUMP_P0.x, y = LUMP_P0.y, z = LUMP_P0.z, vy = vy0, landed = -1, hopV = 0;
  for (let k = 0; k < n; k++) {
    P[k * 3] = x; P[k * 3 + 1] = y; P[k * 3 + 2] = z;
    for (let s = 0; s < 8; s++) {
      const t = (k + (s + 1) / 8) / FPS;
      if (t < THROW_T) continue;
      if (landed < 0) {
        vy -= G * DT; x += vx * DT; y += vy * DT; z += vz * DT;
        if (y <= LUMP_S.y && vy < 0) { y = LUMP_S.y; landed = t; hopV = -vy * 0.15; vy = hopV; }
      } else if (vy !== 0 || y > LUMP_S.y) {
        vy -= G * DT; y += vy * DT;
        if (y <= LUMP_S.y && vy < 0) { y = LUMP_S.y; vy = 0; }
      }
    }
  }
  return { P, report: { throwTimeS: THROW_T, flightTimeS: LUMP_TFLY, v0: [+vx.toFixed(2), +vy0.toFixed(2), +vz.toFixed(2)], landTimeS: +landed.toFixed(2), hopRestitution: 0.15 } };
}
const LUMP = integrateLump();
const LUMP_LAND = LUMP.report.landTimeS;
const STRETCH_T = 23.66;

// --------------------------------------- physics beat 3: hot splat / cold shatter
// Two raw-rubber balls dropped 4.85 m onto a test slab. The hot one splats
// (e = 0, permanent squash); the cold one shatters into 7 ballistic shards.
function integrateTestBall(releaseT, shatter) {
  const n = Math.ceil(TOTAL * FPS) + 1;
  const Y = new Float32Array(n).fill(5.40);
  const R = 0.55;
  let y = 5.40, v = 0, impactT = null, impactV = 0;
  const shards = [];
  for (let i = 0; i < 7; i++) shards.push({ p: new Float32Array(n * 3), vel: [Math.cos(i * 0.9) * (1.2 + (i % 3) * 0.7), 2.2 + (i % 4) * 0.8, Math.sin(i * 0.9) * (1.2 + (i % 3) * 0.7)], s: 0.14 + (i % 4) * 0.05 });
  const sp = shards.map(() => ({ x: 0, y: -10, z: 0, vx: 0, vy: 0, vz: 0, live: false }));
  for (let k = 0; k < n; k++) {
    Y[k] = y;
    shards.forEach((d, i) => { d.p[k * 3] = sp[i].x; d.p[k * 3 + 1] = sp[i].y; d.p[k * 3 + 2] = sp[i].z; });
    for (let s = 0; s < 8; s++) {
      const t = (k + (s + 1) / 8) / FPS;
      if (t >= releaseT && impactT === null) {
        v -= G * DT; y += v * DT;
        if (y <= R) { y = R; impactT = t; impactV = -v; shards.forEach((d, i) => { sp[i] = { x: 0, y: d.s / 2, z: 0, vx: d.vel[0], vy: d.vel[1], vz: d.vel[2], live: shatter }; }); }
      }
      shards.forEach((d, i) => {
        const q = sp[i];
        if (!q.live) return;
        q.vy -= G * DT; q.x += q.vx * DT; q.y += q.vy * DT; q.z += q.vz * DT;
        if (q.y < d.s / 2 && q.vy < 0) { q.y = d.s / 2; q.vy = -q.vy * 0.30; q.vx *= 0.6; q.vz *= 0.6; if (Math.abs(q.vy) < 0.7) { q.vy = 0; q.vx = 0; q.vz = 0; q.live = false; } }
      });
    }
  }
  return { Y, shards, report: { releaseTimeS: releaseT, dropM: 4.85, fallTimeS: impactT ? +(impactT - releaseT).toFixed(3) : null, impactTimeS: impactT ? +impactT.toFixed(3) : null, impactSpeedMS: +impactV.toFixed(2), mode: shatter ? 'shatter, shard restitution 0.30' : 'splat, restitution 0' } };
}
const HOT = integrateTestBall(HOT_T, false);
const COLD = integrateTestBall(COLD_T, true);

// --------------------------------------- physics beat 4: the wooden-wheel cart
// Cart rolls at 2.2 m/s; at HIT_T the near wheel strikes a stone: the body
// takes a spring-damper jolt (k = 120, c = 7, impulse 2.0), the wheel cracks,
// splinters fly ballistically (e = 0.35), and the cart drags to a stop.
const CART_X0 = 166.0, CART_V = 2.2, WHEEL_R = 1.05;
function integrateCart() {
  const n = Math.ceil(TOTAL * FPS) + 1;
  const X = new Float32Array(n), JY = new Float32Array(n);
  let x = CART_X0, v = 0, jy = 0, jv = 0;
  const spl = [];
  for (let i = 0; i < 6; i++) spl.push({ p: new Float32Array(n * 3), vel: [0.8 + (i % 3) * 0.9, 2.4 + (i % 3) * 0.9, 1.0 + (i % 2) * 1.2], s: 0.10 + (i % 3) * 0.06 });
  const sq = spl.map(() => ({ x: 0, y: -10, z: 0, vx: 0, vy: 0, vz: 0, live: false }));
  for (let k = 0; k < n; k++) {
    X[k] = x; JY[k] = jy;
    spl.forEach((d, i) => { d.p[k * 3] = sq[i].x; d.p[k * 3 + 1] = sq[i].y; d.p[k * 3 + 2] = sq[i].z; });
    for (let s = 0; s < 8; s++) {
      const t = (k + (s + 1) / 8) / FPS;
      if (t >= SEG.D && t < HIT_T) v = CART_V;
      else if (t >= HIT_T) {
        if (v === CART_V) { jv = 2.0; spl.forEach((d, i) => { sq[i] = { x: 0, y: 0.4, z: 0, vx: d.vel[0], vy: d.vel[1], vz: d.vel[2], live: true }; }); }
        v += -1.8 * v * DT; if (v < 0.01) v = 0;
        const a = -120 * jy - 7 * jv; jv += a * DT; jy += jv * DT;
      }
      x += v * DT;
      spl.forEach((d, i) => {
        const q = sq[i];
        if (!q.live) return;
        q.vy -= G * DT; q.x += q.vx * DT; q.y += q.vy * DT; q.z += q.vz * DT;
        if (q.y < d.s / 2 && q.vy < 0) { q.y = d.s / 2; q.vy = -q.vy * 0.35; q.vx *= 0.6; q.vz *= 0.6; if (Math.abs(q.vy) < 0.7) { q.vy = 0; q.vx = 0; q.vz = 0; q.live = false; } }
      });
    }
  }
  const stopX = x;
  return { X, JY, spl, report: { speedMS: CART_V, hitTimeS: HIT_T, stoneX: +(CART_X0 + CART_V * (HIT_T - SEG.D) + 1.15).toFixed(2), joltSpringK: 120, joltDampingC: 7, joltImpulse: 2.0, cartStopX: +stopX.toFixed(2), splinterRestitution: 0.35 } };
}
const CART = integrateCart();
const STONE_X = CART.report.stoneX;

// --------------------------------------- loop ball (plaza life, tossed forever)
function integrateLoopBall() {
  const n = Math.ceil(TOTAL * FPS) + 1;
  const Y = new Float32Array(n);
  const R = 0.8;
  let y = R + 1.9, v = 0;
  for (let k = 0; k < n; k++) {
    Y[k] = y;
    for (let s = 0; s < 8; s++) {
      v -= G * DT; y += v * DT;
      if (y <= R && v < 0) { y = R; v = 6.2; }   // a fresh toss each landing
    }
  }
  return Y;
}
const LOOP_Y = integrateLoopBall();

window.__physicsReport = {
  beat1_heroBall: BALL.report, beat2_lump: LUMP.report,
  beat3_hot: HOT.report, beat3_cold: COLD.report, beat4_cart: CART.report,
};
console.log('PHYSICS', JSON.stringify(window.__physicsReport));

// ---------------------------------------------------------------- textures
const streetTex = canvasTex(1024, 1024, (g, w, h) => {
  g.fillStyle = '#565b60'; g.fillRect(0, 0, w, h);
  const r = rng(21);
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = ['#4d5157', '#606468', '#59524a'][(r() * 3) | 0]; g.globalAlpha = 0.07 + r() * 0.07;
    g.fillRect(r() * w, r() * h, 2 + r() * 3, 2 + r() * 3);
  }
  g.globalAlpha = 1; g.fillStyle = '#9aa0a2';
  g.fillRect(70, 70, w - 140, h - 140);
  g.fillStyle = '#a8a294'; g.fillRect(96, 96, w - 192, h - 192);
  g.fillStyle = '#7d7466'; g.fillRect(150, 150, w - 300, h - 300);
  g.fillStyle = '#e8e4da';
  for (let x = 24; x < w; x += 64) { g.fillRect(x, 30, 30, 7); g.fillRect(x, h - 37, 30, 7); }
}, { repeat: [30, 30] });
function windowTexDraw(base, win, lit, seed) {
  return (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const r = rng(seed);
    for (let row = 0; row < 12; row++) for (let col = 0; col < 6; col++) {
      g.fillStyle = r() < 0.16 ? lit : win[(r() * win.length) | 0];
      g.fillRect(col * 42 + 9, row * 21 + 6, 26, 12);
    }
  };
}
// three distinct facade patterns (v3-h): reflective glass, window grid A, brick B
const glassTex = canvasTex(256, 256, windowTexDraw('#3d6d7d', ['#2c4f61', '#48788a', '#356275'], '#ffd9a0', 9), { repeat: [2, 6] });
const towerWinTex = canvasTex(256, 256, windowTexDraw('#8d9296', ['#3d4a55', '#5a6a75', '#46525e'], '#ffca7a', 31), { repeat: [3, 5] });
const brickTex = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#a5523a'; g.fillRect(0, 0, w, h);
  const r = rng(13);
  for (let y = 0; y < h; y += 16) for (let x = 0; x < w; x += 42) {
    g.fillStyle = ['#9c4c34', '#b25a3e', '#a04a32'][(r() * 3) | 0];
    g.fillRect(x + ((y / 16) % 2) * 21, y + 1, 40, 14);
  }
  for (let row = 0; row < 5; row++) for (let col = 0; col < 6; col++) {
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
const grassTex = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#5d7d3c'; g.fillRect(0, 0, w, h);
  const r = rng(29);
  for (let i = 0; i < 12000; i++) {
    g.fillStyle = ['#4f7034', '#6b8a46', '#7d6c4a', '#678a42'][(r() * 4) | 0]; g.globalAlpha = 0.10 + r() * 0.10;
    g.fillRect(r() * w, r() * h, 2 + r() * 3, 3 + r() * 5);
  }
  g.globalAlpha = 1;
}, { repeat: [16, 12] });
const ballTex = canvasTex(512, 256, (g, w, h) => {
  g.fillStyle = '#c23b2a'; g.fillRect(0, 0, w, h);
  const r = rng(37);
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = ['#b03324', '#cd4630', '#a82e20'][(r() * 3) | 0]; g.globalAlpha = 0.16 + r() * 0.14;
    g.beginPath(); g.arc(r() * w, r() * h, 1.5 + r() * 3.5, 0, 7); g.fill();
  }
  g.globalAlpha = 1; g.strokeStyle = '#e8dcc0'; g.lineWidth = 7;
  g.beginPath(); g.moveTo(0, h * 0.5); g.bezierCurveTo(w * 0.3, h * 0.18, w * 0.7, h * 0.82, w, h * 0.5); g.stroke();
});
const tireTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#26282c'; g.fillRect(0, 0, w, h);
  const r = rng(41);
  for (let x = 0; x < w; x += 16) {   // tread blocks around the circumference
    g.fillStyle = (x / 16) % 2 ? '#2e3136' : '#1f2124';
    g.fillRect(x + 2, 0, 12, h);
  }
  for (let i = 0; i < 1500; i++) { g.fillStyle = '#34373c'; g.globalAlpha = 0.12; g.fillRect(r() * w, r() * h, 2, 2); }
  g.globalAlpha = 1;
}, { repeat: [6, 1] });
const cobbleTex = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#7d7264'; g.fillRect(0, 0, w, h);
  const r = rng(43);
  for (let row = 0; row < 10; row++) for (let col = 0; col < 10; col++) {
    g.fillStyle = ['#8a7d6c', '#776c5c', '#948671'][(r() * 3) | 0];
    g.beginPath(); g.arc(col * 51 + 26 + (row % 2) * 12, row * 51 + 26, 21 + r() * 4, 0, 7); g.fill();
  }
}, { repeat: [26, 9] });

// ---------------------------------------------------------------- materials & helpers
const ironMat = new THREE.MeshStandardMaterial({ color: '#33373c', metalness: 0.8, roughness: 0.42 });
const timberMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.9 });
const ropeMat = new THREE.MeshStandardMaterial({ color: '#6e5136', roughness: 1 });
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
const beamBetween = (mesh, a, b) => {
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
const ss = (a, b, x) => { const u = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1); return u * u * u * (u * (u * 6 - 15) + 10); };
const fmtID = (n) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');

// ---------------------------------------------------------------- world
export function buildScene() {
  const group = new THREE.Group();
  const rand = rng(41);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600),
    new THREE.MeshStandardMaterial({ map: streetTex, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.02; ground.receiveShadow = true; group.add(ground);

  // ================= A/F — the modern plaza (origin)
  const city = new THREE.Group(); group.add(city);
  const glassMat = new THREE.MeshStandardMaterial({ map: glassTex, roughness: 0.16, metalness: 0.45 });
  const winMatA = new THREE.MeshStandardMaterial({ map: towerWinTex, roughness: 0.85 });
  const brickMat = new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.95 });
  const mainTower = box(13, 60, 13, glassMat); mainTower.position.set(-16, 30, -20); city.add(mainTower);
  const crown = box(10, 3.4, 10, new THREE.MeshStandardMaterial({ color: '#2c4f61', roughness: 0.4, metalness: 0.4 }));
  crown.position.set(-16, 61.7, -20); city.add(crown);
  const tower2 = box(12, 42, 12, winMatA); tower2.position.set(25, 21, -27); city.add(tower2);
  const tower3 = box(11, 26, 11, brickMat); tower3.position.set(-31, 13, 6); city.add(tower3);
  { // instanced skyline ring, three facade kits (v3-h)
    const mats = [glassMat, winMatA, brickMat];
    const kits = mats.map((m) => new Kit().def('b', new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), m));
    const tints = ['#ffffff', '#e8ded0', '#d5dde2', '#e2d2ba'].map((c) => new THREE.Color(c));
    for (let gx = -4; gx <= 4; gx++) for (let gz = -4; gz <= 4; gz++) {
      if (Math.abs(gx) <= 1 && Math.abs(gz) <= 1) continue;
      const x = gx * 26 + (rand() - 0.5) * 6, z = gz * 26 + (rand() - 0.5) * 6;
      if (Math.abs(x) < 14 || Math.abs(z) < 14) continue;
      if (x > 30 && Math.abs(z) < 16) continue;                 // keep the workshop view corridor open
      if (x > 80 && z > -5) continue;                            // keep the test-rig clearing open
      const hgt = 14 + rand() * 36, wdt = 11 + rand() * 6;
      kits[(rand() * 3) | 0].add('b', place(x, 0, z, (rand() - 0.5) * 0.12, wdt, hgt, wdt), tints[(rand() * tints.length) | 0]);
    }
    kits.forEach((k) => k.build(city));
  }
  const lampHeadMat = new THREE.MeshStandardMaterial({ color: '#ffd9a0', emissive: '#ffb45e', emissiveIntensity: GOLDEN ? 1.8 : 0.12 });
  { // street trees + lamps (instanced); lamp heads glow at golden hour (v3-h)
    const kit = new Kit()
      .def('trunk', new THREE.CylinderGeometry(0.09, 0.13, 1.6, 7).translate(0, 0.8, 0),
        new THREE.MeshStandardMaterial({ color: '#6e5136', roughness: 1 }))
      .def('leaf', new THREE.IcosahedronGeometry(1.35, 1).translate(0, 2.6, 0),
        new THREE.MeshStandardMaterial({ color: '#5d8a46', roughness: 1 }))
      .def('lamp', lathe([[0.16, 0], [0.05, 0.4], [0.045, 4.6], [0.10, 4.75], [0.02, 5.0]], 10),
        new THREE.MeshStandardMaterial({ color: '#3a4046', roughness: 0.6, metalness: 0.5 }))
      .def('lamphead', new THREE.SphereGeometry(0.17, 10, 8).translate(0, 5.05, 0), lampHeadMat);
    for (let d = -72; d <= 72; d += 16) {
      if (Math.abs(d) < 12) continue;
      kit.add('trunk', place(10.8, 0, d)); kit.add('leaf', place(10.8, 0, d, 0, 1, 0.9 + rand() * 0.3, 1));
      kit.add('trunk', place(-10.8, 0, -d)); kit.add('leaf', place(-10.8, 0, -d));
      kit.add('lamp', place(11.4, 0, d + 8)); kit.add('lamphead', place(11.4, 0, d + 8));
      kit.add('lamp', place(-11.4, 0, -d - 8)); kit.add('lamphead', place(-11.4, 0, -d - 8));
    }
    kit.build(city);
  }
  const cars = [];
  {
    const cols = ['#b3402f', '#3f6fb5', '#e0a83c', '#d8d5cc', '#4a7d5a', '#705a8c'];
    for (let i = 0; i < 7; i++) {
      const c = new THREE.Group();
      const body = box(1.8, 0.55, 4.3, new THREE.MeshStandardMaterial({ color: cols[i % cols.length], roughness: 0.35, metalness: 0.4 }));
      body.position.y = 0.48; c.add(body);
      const cab = box(1.6, 0.5, 2.2, new THREE.MeshStandardMaterial({ color: '#22303a', roughness: 0.2, metalness: 0.3 }));
      cab.position.set(0, 0.95, -0.2); c.add(cab);
      c.userData = { axis: i % 2 ? 'z' : 'x', lane: (i % 3 - 1) * 3.1 + (i % 2 ? -13.2 : 13.2), speed: 6 + (i % 4) * 1.7, off: i * 31 };
      city.add(c); cars.push(c);
    }
  }
  // the crane + hero ball + landing pad
  const crane = new THREE.Group(); crane.position.set(0, 0, 6); city.add(crane);
  const mast = box(0.8, 19.5, 0.8, ironMat); mast.position.set(-9, 9.75, 0); crane.add(mast);
  const jib = box(13.5, 0.55, 0.55, ironMat); jib.position.set(-2.75, 19.5, 0); crane.add(jib);
  const counter = box(1.6, 1.6, 1.2, ironMat); counter.position.set(-9.8, 18.6, 0); crane.add(counter);
  const brace = box(0.16, 6.4, 0.16, ironMat); brace.position.set(-6.2, 17.6, 0); brace.rotation.z = 0.62; crane.add(brace);
  const trolley = box(0.7, 0.5, 0.7, new THREE.MeshStandardMaterial({ color: '#e0a83c', roughness: 0.5, metalness: 0.4 }));
  trolley.position.set(0, 19.2, 0); crane.add(trolley);
  const cable = makeRope(0.035); crane.add(cable);
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 0.06, 28),
    new THREE.MeshStandardMaterial({ color: '#8d9296', roughness: 0.9 }));
  pad.position.set(0, 0.03, 6); pad.receiveShadow = true; city.add(pad);
  const padRing = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.09, 8, 40),
    new THREE.MeshStandardMaterial({ color: '#e0a83c', roughness: 0.6 }));
  padRing.rotation.x = Math.PI / 2; padRing.position.set(0, 0.07, 6); city.add(padRing);
  const ballMat = new THREE.MeshStandardMaterial({ map: ballTex, roughness: 0.42 });
  const heroBall = new THREE.Mesh(new THREE.SphereGeometry(BALL_R, 36, 26), ballMat);
  heroBall.castShadow = true; heroBall.position.set(0, BALL_Y0, 6); city.add(heroBall);
  const loopBall = new THREE.Mesh(new THREE.SphereGeometry(0.8, 24, 18), ballMat);
  loopBall.castShadow = true; loopBall.position.set(-9, 2.7, 16); city.add(loopBall);
  const ballDust = makeParticles(46, '#cbb694', 1.1, 0.5); city.add(ballDust);
  const ballDustVel = [];
  { const r = rng(53); for (let i = 0; i < 46; i++) { const a = r() * Math.PI * 2, sp = 1.0 + r() * 2.6; ballDustVel.push([Math.cos(a) * sp, 0.5 + r() * 1.2, Math.sin(a) * sp]); } }

  // ================= B — Goodyear's workshop, Woburn 1839 (front wall x=44)
  const shop = new THREE.Group(); group.add(shop);
  const shopFloor = new THREE.Mesh(new THREE.PlaneGeometry(30, 22), timberMat);
  shopFloor.rotation.x = -Math.PI / 2; shopFloor.position.set(57, 0.03, 2); shopFloor.receiveShadow = true; shop.add(shopFloor);
  const wallMat = new THREE.MeshStandardMaterial({ map: woodTex, color: '#cbb59a', roughness: 0.95 });
  const wA = box(0.4, 6.5, 8, wallMat); wA.position.set(44, 3.25, -4); shop.add(wA);
  const wB = box(0.4, 6.5, 8, wallMat); wB.position.set(44, 3.25, 8); shop.add(wB);
  const wLintel = box(0.4, 1.5, 4, wallMat); wLintel.position.set(44, 5.75, 2); shop.add(wLintel);
  const wBack = box(0.4, 6.5, 20, wallMat); wBack.position.set(70, 3.25, 2); shop.add(wBack);
  const wS1 = box(26, 6.5, 0.4, wallMat); wS1.position.set(57, 3.25, -8); shop.add(wS1);
  const wS2 = box(26, 6.5, 0.4, wallMat); wS2.position.set(57, 3.25, 12); shop.add(wS2);
  for (let i = 0; i < 5; i++) { const bm = box(0.3, 0.3, 20, timberMat); bm.position.set(48 + i * 4.5, 6.4, 2); shop.add(bm); }
  // potbelly stove
  const stove = new THREE.Group(); stove.position.set(61, 0, -1.6); shop.add(stove);
  const stoveBody = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.72, 1.30, 18), ironMat);
  stoveBody.position.y = 0.72; stoveBody.castShadow = true; stove.add(stoveBody);
  const stoveTop = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.86, 0.07, 18), ironMat);
  stoveTop.position.y = 1.40; stove.add(stoveTop);
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 5.2, 10), ironMat);
  pipe.position.set(0, 3.9, -0.55); stove.add(pipe);
  const fireDoor = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.55, 0.48),
    new THREE.MeshStandardMaterial({ color: '#ff7a26', emissive: '#ff6a1a', emissiveIntensity: 2.4 }));
  fireDoor.position.set(-0.80, 0.62, 0); stove.add(fireDoor);
  for (let i = 0; i < 3; i++) { const leg = box(0.12, 0.14, 0.12, ironMat); const a = i * 2.1; leg.position.set(Math.cos(a) * 0.55, 0.07, Math.sin(a) * 0.55); stove.add(leg); }
  // workbench + props
  const bench = new THREE.Group(); bench.position.set(52.5, 0, 7.8); shop.add(bench);
  const benchTop = box(4.6, 0.18, 1.7, timberMat); benchTop.position.y = 1.0; bench.add(benchTop);
  for (const [lx, lz] of [[-2.1, -0.7], [2.1, -0.7], [-2.1, 0.7], [2.1, 0.7]]) { const leg = box(0.16, 1.0, 0.16, timberMat); leg.position.set(lx, 0.5, lz); bench.add(leg); }
  const tool1 = box(0.7, 0.12, 0.2, ironMat); tool1.position.set(51.3, 1.16, 7.3); tool1.rotation.y = 0.5; shop.add(tool1);
  const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.5, 12),
    new THREE.MeshStandardMaterial({ color: '#e8e2d2', roughness: 0.4 }));
  jar.position.set(54.3, 1.34, 8.2); jar.castShadow = true; shop.add(jar);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.05, 12), timberMat);
  barrel.position.set(66, 0.53, 6.5); barrel.castShadow = true; shop.add(barrel);
  const crate1 = box(1.1, 1.1, 1.1, timberMat); crate1.position.set(66.5, 0.55, -5.5); shop.add(crate1);
  const crate2 = box(0.8, 0.8, 0.8, timberMat); crate2.position.set(66.4, 1.5, -5.4); crate2.rotation.y = 0.4; shop.add(crate2);
  const goodyear = makeFigure('#54423a', { hat: true }); shop.add(goodyear);
  const lump = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 10),
    new THREE.MeshStandardMaterial({ color: '#d9c9a8', roughness: 0.55 }));
  lump.castShadow = true; shop.add(lump);
  const steam = makeParticles(40, '#e8e4da', 0.26, 0.38); shop.add(steam);
  const motes = makeParticles(60, '#ffe9c4', 0.07, 0.5); shop.add(motes);
  { const r = rng(59); const pos = motes.geometry.attributes.position;
    for (let i = 0; i < 60; i++) pos.setXYZ(i, 48 + r() * 12, 0.4 + r() * 4.6, -3 + r() * 8);
    pos.needsUpdate = true; motes.visible = true; }

  // ================= C — the raw-rubber test rigs (120, 30)
  const rigs = new THREE.Group(); group.add(rigs);
  const sand = new THREE.Mesh(new THREE.PlaneGeometry(30, 16), new THREE.MeshStandardMaterial({ map: dirtTex, roughness: 1 }));
  sand.rotation.x = -Math.PI / 2; sand.position.set(120, 0.005, 30); sand.receiveShadow = true; rigs.add(sand);
  function makeRig(x, ballColor) {
    const g = new THREE.Group(); g.position.set(x, 0, 30); rigs.add(g);
    for (const s of [-1, 1]) { const post = box(0.18, 6.4, 0.18, ironMat); post.position.set(s * 1.7, 3.2, 0); g.add(post); }
    const bar = box(3.9, 0.25, 0.3, ironMat); bar.position.y = 6.35; g.add(bar);
    const slab = box(3.4, 0.3, 3.4, new THREE.MeshStandardMaterial({ color: '#8d9296', roughness: 0.9 }));
    slab.position.y = -0.13; g.add(slab);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.55, 22, 16),
      new THREE.MeshStandardMaterial({ color: ballColor, roughness: 0.6 }));
    ball.castShadow = true; ball.position.set(0, 5.40, 0); g.add(ball);
    const rope = makeRope(0.03); g.add(rope);
    return { g, ball, rope };
  }
  const rigHot = makeRig(114, '#d9c9a8');
  const rigCold = makeRig(126, '#cfd8dc');
  const sunDisc = new THREE.Mesh(new THREE.CircleGeometry(2.5, 26),
    new THREE.MeshStandardMaterial({ color: '#ffb03a', emissive: '#ff9d2e', emissiveIntensity: 1.5 }));
  sunDisc.position.set(114, 5.0, 36.8); sunDisc.rotation.y = Math.PI; rigs.add(sunDisc);
  const coldPanel = box(8, 7.5, 0.3, new THREE.MeshStandardMaterial({ color: '#b8c9d6', roughness: 0.9 }));
  coldPanel.position.set(126, 3.75, 36.8); rigs.add(coldPanel);
  for (let i = 0; i < 3; i++) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.9 - i * 0.2, 1.1, 10),
      new THREE.MeshStandardMaterial({ color: '#eef4f8', roughness: 0.7 }));
    cone.position.set(123.6 + i * 2.3, 0.55, 33.8); cone.castShadow = true; rigs.add(cone);
    const ic = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.7, 6),
      new THREE.MeshStandardMaterial({ color: '#dfeef8', roughness: 0.3 }));
    ic.rotation.x = Math.PI; ic.position.set(124.6 + i * 1.4, 5.9, 30); rigs.add(ic);
  }
  for (let i = 0; i < 2; i++) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.05, 10), timberMat);
    b.position.set(109.5 + i * 1.1, 0.53, 25.5 + i * 0.6); b.castShadow = true; rigs.add(b);
    const cr = box(0.95, 0.95, 0.95, timberMat); cr.position.set(130.5, 0.48, 26 + i * 2.2); cr.rotation.y = i * 0.4; rigs.add(cr);
  }
  for (let i = 0; i < 6; i++) {   // striped height pole: 1 m bands beside the hot rig
    const band = box(0.22, 1.0, 0.22, new THREE.MeshStandardMaterial({ color: i % 2 ? '#e8e4da' : '#b3402f', roughness: 0.7 }));
    band.position.set(111.2, 0.5 + i, 30); rigs.add(band);
  }
  const coldShards = COLD.shards.map((d) => {
    const m = box(d.s, d.s, d.s, new THREE.MeshStandardMaterial({ color: '#cfd8dc', roughness: 0.6 }));
    m.visible = false; rigs.add(m); return m;
  });
  const drips = [];
  for (let i = 0; i < 5; i++) {
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8),
      new THREE.MeshStandardMaterial({ color: '#d9c9a8', roughness: 0.5 }));
    d.visible = false; rigs.add(d); drips.push(d);
  }

  // ================= D — the rubberless street (z = -25)
  const street = new THREE.Group(); group.add(street);
  const cobble = new THREE.Mesh(new THREE.PlaneGeometry(95, 17), new THREE.MeshStandardMaterial({ map: cobbleTex, roughness: 1 }));
  cobble.rotation.x = -Math.PI / 2; cobble.position.set(190, 0.01, -25); cobble.receiveShadow = true; street.add(cobble);
  for (let i = 0; i < 6; i++) {
    const hh = 5.5 + (i % 3) * 1.3;
    const h = box(9, hh, 7, brickMat);
    h.position.set(163 + i * 11, hh / 2, -38); street.add(h);
    const rf = box(9.6, 0.5, 7.6, new THREE.MeshStandardMaterial({ color: '#4a4238', roughness: 1 }));
    rf.position.set(163 + i * 11, hh + 0.25, -38); street.add(rf);
  }
  const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.38),
    new THREE.MeshStandardMaterial({ color: '#6e675c', roughness: 1 }));
  const STONE_X = trackAt(CART.X, HIT_T);
  stone.position.set(STONE_X, 0.16, -24.15); stone.castShadow = true; street.add(stone);
  // the cart (origin at the axle, y = 0 at axle height)
  const cart = new THREE.Group(); street.add(cart);
  const cartBody = new THREE.Group(); cart.add(cartBody);
  const bed = box(3.0, 0.22, 1.9, timberMat); bed.position.y = 0.42; cartBody.add(bed);
  for (const s of [-1, 1]) { const rail = box(3.0, 0.5, 0.09, timberMat); rail.position.set(0, 0.78, s * 0.92); cartBody.add(rail); }
  for (const e of [-1, 1]) { const rail = box(0.09, 0.5, 1.9, timberMat); rail.position.set(e * 1.46, 0.78, 0); cartBody.add(rail); }
  for (let i = 0; i < 3; i++) {
    const sack = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), new THREE.MeshStandardMaterial({ color: '#a8977c', roughness: 1 }));
    sack.scale.y = 0.72; sack.position.set(-0.8 + i * 0.8, 0.78, (i % 2) * 0.5 - 0.25); sack.castShadow = true; cartBody.add(sack);
  }
  for (const s of [-1, 1]) { const shaft = box(2.4, 0.09, 0.09, timberMat); shaft.position.set(2.4, 0.28, s * 0.55); shaft.rotation.z = -0.10; cartBody.add(shaft); }
  const legL = box(0.12, 1.0, 0.12, timberMat); legL.position.set(-1.2, -0.55, 0.7); cartBody.add(legL);
  function makeWheel() {
    const g = new THREE.Group();
    const geo = new THREE.CylinderGeometry(WHEEL_R, WHEEL_R, 0.13, 22); geo.rotateX(Math.PI / 2);
    const rim = new THREE.Mesh(geo, timberMat); rim.castShadow = true; g.add(rim);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.20, 0.2, 10).rotateX(Math.PI / 2), ironMat);
    g.add(hub);
    for (let i = 0; i < 4; i++) {
      const spoke = box(0.11, WHEEL_R * 2 - 0.15, 0.06, timberMat);
      spoke.rotation.z = i * Math.PI / 4; g.add(spoke);
    }
    return g;
  }
  const wheelNear = makeWheel(); wheelNear.position.set(0, 0, 0.92); cart.add(wheelNear);
  const wheelFar = makeWheel(); wheelFar.position.set(0, 0, -0.92); cart.add(wheelFar);
  const halfMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.9, side: THREE.DoubleSide });
  function makeHalf(sign) {
    const geo = new THREE.CylinderGeometry(WHEEL_R, WHEEL_R, 0.13, 22, 1, false, sign > 0 ? 0 : Math.PI, Math.PI);
    geo.rotateX(Math.PI / 2);
    const m = new THREE.Mesh(geo, halfMat); m.castShadow = true; m.visible = false; return m;
  }
  const half1 = makeHalf(1); half1.position.copy(wheelNear.position); cart.add(half1);
  const half2 = makeHalf(-1); half2.position.copy(wheelNear.position); cart.add(half2);
  const puller = makeFigure('#6e6248'); street.add(puller);
  const splinters = CART.spl.map((d) => {
    const m = box(d.s, d.s, d.s * 1.8, timberMat); m.visible = false; street.add(m); return m;
  });
  // the iron-wheeled motor car, rattling past in the back lane
  const ironCar = new THREE.Group(); street.add(ironCar);
  {
    const bodyC = box(4.6, 0.75, 2.0, new THREE.MeshStandardMaterial({ color: '#4a4238', roughness: 0.5, metalness: 0.4 }));
    bodyC.position.y = 0.95; ironCar.add(bodyC);
    const cabC = box(2.3, 0.85, 1.8, new THREE.MeshStandardMaterial({ color: '#5d5148', roughness: 0.5, metalness: 0.3 }));
    cabC.position.set(-0.3, 1.72, 0); ironCar.add(cabC);
    const wg = new THREE.CylinderGeometry(0.55, 0.55, 0.09, 18); wg.rotateX(Math.PI / 2);
    ironCar.userData.wheels = [];
    for (const [wx, wz] of [[1.6, 1.02], [1.6, -1.02], [-1.6, 1.02], [-1.6, -1.02]]) {
      const wm = new THREE.Mesh(wg, ironMat); wm.position.set(wx, 0.55, wz); wm.castShadow = true;
      ironCar.add(wm); ironCar.userData.wheels.push(wm);
    }
  }

  // ================= E — the rubber plantation (x 238..312)
  const estate = new THREE.Group(); group.add(estate);
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(140, 95), new THREE.MeshStandardMaterial({ map: grassTex, roughness: 1 }));
  grass.rotation.x = -Math.PI / 2; grass.position.set(272, 0.005, 10); grass.receiveShadow = true; estate.add(grass);
  const dirtRoad = new THREE.Mesh(new THREE.PlaneGeometry(120, 5), new THREE.MeshStandardMaterial({ map: dirtTex, roughness: 1 }));
  dirtRoad.rotation.x = -Math.PI / 2; dirtRoad.position.set(268, 0.012, 10); dirtRoad.receiveShadow = true; estate.add(dirtRoad);
  {
    const kit = new Kit()
      .def('rtrunk', new THREE.CylinderGeometry(0.13, 0.24, 7, 7).translate(0, 3.5, 0),
        new THREE.MeshStandardMaterial({ color: '#8a7f72', roughness: 1 }))
      .def('rcanopy', new THREE.IcosahedronGeometry(2.3, 1).translate(0, 8.1, 0),
        new THREE.MeshStandardMaterial({ color: '#4a7d3a', roughness: 1 }))
      .def('cup', new THREE.CylinderGeometry(0.16, 0.11, 0.22, 8).translate(0.34, 1.15, 0),
        new THREE.MeshStandardMaterial({ color: '#f2ede2', roughness: 0.5 }));
    const tints = ['#ffffff', '#e6efdc', '#d8e6cc'].map((c) => new THREE.Color(c));
    for (let rx = 0; rx < 9; rx++) for (let rz = 0; rz < 8; rz++) {
      const x = 240 + rx * 7.5 + (rand() - 0.5) * 1.6, z = -16 + rz * 7.6 + (rand() - 0.5) * 1.6;
      if (Math.abs(z - 10) < 3.4) continue;                        // the dirt road
      if (x > 292 && Math.abs(z - 10) < 12) continue;              // the clearing
      const sc = 0.9 + rand() * 0.25;
      kit.add('rtrunk', place(x, 0, z, rand() * 0.6, sc, sc, sc));
      kit.add('rcanopy', place(x, 0, z, 0, sc, sc * (0.85 + rand() * 0.2), sc), tints[(rand() * tints.length) | 0]);
      kit.add('cup', place(x, 0, z, rand() * Math.PI * 2, sc, sc, sc));
    }
    kit.build(estate);
  }
  const tapper = makeFigure('#7d5a2e'); estate.add(tapper);
  const latex = makeParticles(20, '#f7f2e6', 0.13, 0.9); estate.add(latex);
  // tire stacks that grow in the clearing
  const tireMat = new THREE.MeshStandardMaterial({ map: tireTex, roughness: 0.85 });
  const hubMat = new THREE.MeshStandardMaterial({ color: '#6a7076', roughness: 0.5, metalness: 0.5 });
  const stacks = [];
  for (let si = 0; si < 3; si++) {
    const g = new THREE.Group(); g.position.set(297.5, 0, 4.5 + si * 5.5); estate.add(g);
    for (let lv = 0; lv < 3; lv++) {
      const tg = new THREE.CylinderGeometry(1.05, 1.05, 0.5, 22); tg.translate(0, 0.25, 0);
      const tm = new THREE.Mesh(tg, tireMat); tm.position.y = lv * 0.5; tm.castShadow = true; g.add(tm);
      if (lv === 2) { const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.54, 14), hubMat); hub.position.y = lv * 0.5 + 0.25; g.add(hub); }
    }
    g.scale.y = 0.02; stacks.push(g);
  }
  for (let i = 0; i < 4; i++) {   // a leaning row beside the stacks
    const tg = new THREE.CylinderGeometry(1.05, 1.05, 0.5, 22); tg.rotateX(Math.PI / 2);
    const tm = new THREE.Mesh(tg, tireMat); tm.position.set(292.5 + i * 0.55, 1.05, 20.5); tm.rotation.z = 0.22; tm.castShadow = true; estate.add(tm);
  }
  // flag on a pole (v3-i: moving air)
  const flagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 9, 8), ironMat);
  flagPole.position.set(307, 4.5, 3); flagPole.castShadow = true; estate.add(flagPole);
  const flagSegs = [];
  for (let i = 0; i < 3; i++) {
    const seg = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 1.05),
      new THREE.MeshStandardMaterial({ color: i % 2 ? '#e8e4da' : '#c23b2a', side: THREE.DoubleSide, roughness: 0.8 }));
    seg.position.set(307.5 + i * 0.82, 8.35, 3); estate.add(seg); flagSegs.push(seg);
  }
  // birds (shared, repositioned per window)
  const birds = new THREE.Group(); group.add(birds);
  const birdUnits = [];
  {
    const wingMat = new THREE.MeshStandardMaterial({ color: '#3a4046', side: THREE.DoubleSide, roughness: 0.8 });
    for (let i = 0; i < 5; i++) {
      const b = new THREE.Group();
      const wgeo = new THREE.PlaneGeometry(1.15, 0.34); wgeo.translate(0.575, 0, 0);
      const wl = new THREE.Mesh(wgeo, wingMat); wl.rotation.y = Math.PI; b.add(wl);
      const wr = new THREE.Mesh(wgeo, wingMat); b.add(wr);
      b.userData = { wl, wr, off: i * 1.7, dx: (i % 3) * 2.2 - 2, dz: (i % 2) * 3 - 4, dy: (i % 3) * 0.8 };
      birds.add(b); birdUnits.push(b);
    }
  }

  // ---------------------------------------------------------------- cards
  const card = (id) => document.getElementById(id);
  const CARDS = [
    [card('card-hook'), 0.05, 10.46], [card('card-gauge'), 0.90, 16.52],
    [card('card-1839'), 11.93, 20.61], [card('card-vulk'), 21.64, 30.19],
    [card('card-hot'), 31.07, 34.55], [card('card-cold'), 34.57, 37.97],
    [card('card-patent'), 38.95, 44.59], [card('card-norubber'), 45.70, 52.01],
    [card('card-wheel'), 52.66, 58.83], [card('card-nolist'), 59.62, 64.83],
    [card('card-indo'), 65.64, 70.23], [card('card-ton'), 70.92, 76.46],
    [card('card-pct'), 77.22, 80.35], [card('card-tires'), 80.90, 86.25],
    [card('card-origin'), 86.78, 91.21], [card('card-q'), 91.78, 99.85],
  ].filter(([el]) => el);
  const gaugeH = card('gauge-h'), gaugeSub = card('gauge-sub');
  const tonN = card('ton-n'), pctN = card('pct-n'), tiresN = card('tires-n');
  const counterCache = { g: '', gs: '', ton: '', pct: '', tires: '' };

  // ---------------------------------------------------------------- camera
  const CAMKEYS = [
    [0.00, [13, 2.2, 24], [0, 13, 6]],
    [2.52, [11.5, 3.2, 22], [0, 12, 6]],
    [2.52, [10, 6.5, 20], [0, 5, 6]],
    [5.16, [10.5, 5.0, 20.5], [0, 4.6, 6]],
    [5.16, [14, 3.0, 17], [0, 3.5, 6]],
    [7.67, [13, 3.6, 18], [0, 3.0, 6]],
    [7.67, [8, 7.5, 22], [0, 6, 6]],
    [9.83, [9, 6.5, 21], [0, 5.0, 6]],
    [9.83, [13, 5, 19], [6, 4, 4]],
    [11.61, [15, 4.6, 17.5], [20, 3.5, 3]],
    [11.61, [17, 4.5, 16], [30, 3, 2]],
    [14.08, [24, 3.6, 11], [38, 2.6, 2]],
    [14.08, [33, 2.9, 6.5], [46, 2.4, 1.5]],
    [16.53, [40, 2.6, 3.5], [53, 2.0, 0]],
    [16.53, [44.5, 2.3, 2], [56, 1.8, 0]],
    [18.87, [48, 2.3, 4.5], [58, 1.7, -0.5]],
    [18.87, [55.5, 1.8, 4.6], [60.8, 1.4, -1.4]],
    [21.44, [56.5, 1.75, 4.0], [60.8, 1.4, -1.4]],
    [21.44, [57.5, 1.7, 3.6], [61, 1.42, -1.5]],
    [23.89, [58.2, 1.65, 3.0], [61, 1.42, -1.5]],
    [23.89, [56.0, 1.8, 4.6], [58.9, 1.3, 0.6]],
    [26.34, [56.4, 1.8, 4.2], [59.0, 1.3, 0.5]],
    [26.34, [55.8, 1.7, 4.6], [58.6, 1.25, 0.8]],
    [28.79, [56.2, 1.7, 4.3], [58.8, 1.25, 0.75]],
    [28.79, [56.4, 1.8, 4.2], [59, 1.6, 0.3]],
    [30.68, [54, 2.6, 8.5], [56, 1.5, 3.5]],
    [30.68, [108, 2.6, 19], [115, 3.4, 30]],
    [33.07, [109, 2.6, 18.5], [114.5, 3.2, 30]],
    [33.07, [110, 2.6, 18], [118, 3.2, 30]],
    [35.36, [111, 2.5, 18], [120, 3.0, 30]],
    [35.36, [113, 2.8, 17.5], [124, 2.8, 30]],
    [37.66, [114, 2.8, 17.8], [125, 2.8, 30]],
    [37.66, [115, 3.6, 16], [121, 3.2, 30]],
    [40.06, [116, 3.8, 16.5], [121, 3.2, 30]],
    [40.06, [117, 4.2, 15], [121, 3.6, 30]],
    [42.47, [116, 4.0, 15.5], [120, 3.4, 30]],
    [42.47, [112, 3.0, 17], [117, 3.0, 30]],
    [45.19, [110, 3.4, 18], [115, 3.2, 30]],
    [45.19, [162, 2.4, -14], [172, 1.5, -25]],
    [47.53, [164, 2.4, -14], [174, 1.5, -25]],
    [47.53, [168, 2.3, -14], [178, 1.4, -24.6]],
    [49.86, [170, 2.3, -14], [180, 1.4, -24.6]],
    [49.86, [174, 2.2, -14.2], [183, 1.3, -24.6]],
    [52.20, [176, 2.2, -14.2], [184, 1.3, -24.6]],
    [52.20, [180, 2.1, -14.5], [187, 1.2, -24.4]],
    [54.53, [182, 2.1, -14.5], [188, 1.2, -24.4]],
    [54.53, [184, 2.1, -14.5], [190, 1.2, -24.4]],
    [56.86, [185, 2.2, -14], [191, 1.3, -24.5]],
    [56.86, [188, 2.8, -13.5], [185, 1.3, -24.8]],
    [59.20, [189, 3.0, -13], [186, 1.3, -24.8]],
    [59.20, [193, 3.6, -11], [190, 1.8, -24]],
    [61.53, [195, 4.2, -10], [192, 2.2, -22]],
    [61.53, [200, 6, -8], [215, 3, -18]],
    [63.86, [205, 7.5, -6.5], [221, 3.2, -12]],
    [63.86, [210, 9, -5], [228, 3.5, -8]],
    [65.24, [216, 11, -3.5], [236, 3.8, -2]],
    [65.24, [222, 13, -2], [245, 4, 6]],
    [67.35, [230, 12.5, -1], [250, 3.5, 6]],
    [67.35, [240, 12, 3], [262, 3, 8]],
    [69.47, [246, 11, 5], [268, 3, 9]],
    [69.47, [248, 12, 6], [272, 3, 10]],
    [71.58, [252, 10, 8], [276, 2.8, 10]],
    [71.58, [262, 11, 10], [288, 2.6, 10]],
    [73.70, [272, 10.5, 12], [292, 2.5, 10]],
    [73.70, [282, 8, 17], [298, 2.5, 10]],
    [75.81, [286, 7, 18], [299, 2.4, 10]],
    [75.81, [291, 5.5, 19], [300, 2.2, 10]],
    [77.93, [292, 5.8, 19.5], [300, 2.2, 10]],
    [77.93, [294, 6.5, 21], [301, 3, 10]],
    [80.04, [295, 6.8, 21.5], [301, 3, 10]],
    [80.04, [296, 6, 20], [301, 2.8, 10]],
    [82.16, [297, 6.2, 20.5], [301, 2.8, 10]],
    [82.16, [293, 7, 22], [300, 3.5, 10]],
    [84.27, [294, 7.2, 22], [300, 3.5, 10]],
    [84.27, [290, 8, 24], [298, 4, 10]],
    [86.52, [288, 8.5, 25], [296, 4.5, 10]],
    [86.52, [21, 9, 31], [0, 7, 5]],
    [88.66, [19, 8, 29], [0, 6.5, 5]],
    [88.66, [17, 6.5, 27], [0, 5, 5]],
    [90.83, [15.5, 5.5, 26], [0, 4.5, 5]],
    [90.83, [15, 4.5, 25], [0, 3.5, 5]],
    [93.00, [14, 4.2, 24], [0, 3.5, 5]],
    [93.00, [12.5, 3.6, 22], [0, 3.2, 5]],
    [95.17, [11.5, 3.3, 21], [0, 3.2, 5]],
    [95.17, [11, 3.1, 20], [0, 3.0, 5]],
    [97.34, [10.8, 3.0, 19.5], [0, 3.0, 5]],
    [97.34, [10.5, 3, 19], [0, 2.8, 5]],
    [99.90, [10.2, 2.9, 18.6], [0, 2.8, 5]],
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

  function shardPos(track, i, t, out) {
    const d = track[i];
    const f = THREE.MathUtils.clamp(t * FPS, 0, TOTAL * FPS - 1);
    const k = Math.floor(f), j = Math.min(k + 1, Math.ceil(TOTAL * FPS));
    const u = f - k;
    out.set(
      THREE.MathUtils.lerp(d.p[k * 3], d.p[j * 3], u),
      THREE.MathUtils.lerp(d.p[k * 3 + 1], d.p[j * 3 + 1], u),
      THREE.MathUtils.lerp(d.p[k * 3 + 2], d.p[j * 3 + 2], u));
    return out;
  }

  // ---------------------------------------------------------------- per-frame
  function applyFrame(t) {
    // ---- A/F city life
    cars.forEach((c, i) => {
      const dir = i % 2 === 0 ? 1 : -1;
      const p = ((t * c.userData.speed * dir + c.userData.off) % 190 + 190) % 190 - 95;
      if (c.userData.axis === 'x') { c.position.set(p, 0, c.userData.lane); c.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2; }
      else { c.position.set(c.userData.lane, 0, p); c.rotation.y = dir > 0 ? 0 : Math.PI; }
    });
    // hero ball on the slow-motion clock
    const by = ballY(t), bsq = ballSQ(t);
    heroBall.position.y = by;
    heroBall.scale.set(1 + bsq * 0.55, 1 - bsq, 1 + bsq * 0.55);
    heroBall.rotation.y = tauAt(t) * 0.4;
    { // crane cable until release (tau), then the hook rises away
      const tau = tauAt(t);
      if (tau < REL_TAU) {
        trolley.position.x = 0;
        beamBetween(cable, _v.set(0, 19.2, 6), _f.set(0, BALL_Y0 + BALL_R - 0.1, 6));
        cable.visible = true;
      } else {
        const u = ss(REL_TAU, REL_TAU + 1.6, tau);
        trolley.position.x = -7 * u;
        cable.visible = u < 0.25;
        if (cable.visible) beamBetween(cable, _v.set(-7 * u, 19.2, 6), _f.set(-7 * u, 19.2 - 2.5 * (1 - u), 6));
      }
      // impact dust puff at each plaza bounce (screen-time from tau impacts)
      const lastImp = BALL.report.impacts.filter((im) => im.tau <= tau).pop();
      const age = lastImp ? tau - lastImp.tau : -1;
      const on = age >= 0 && age < 1.4 && by <= BALL_R + 0.05;
      ballDust.visible = !!on;
      if (on) {
        const pos = ballDust.geometry.attributes.position;
        for (let i = 0; i < 46; i++) {
          const vv = ballDustVel[i];
          pos.setXYZ(i, vv[0] * age, Math.max(0.2, 0.2 + vv[1] * age - 0.4 * age * age), 6 + vv[2] * age);
        }
        pos.needsUpdate = true; ballDust.material.opacity = 0.5 * (1 - age / 1.4);
      }
    }
    loopBall.position.y = trackAt(LOOP_Y, t);
    loopBall.rotation.x = t * 1.3;

    // ---- B: the lump's journey
    {
      const benchPos = _v.set(52.5, 1.27, 7.6);
      if (t < THROW_T - 0.35) lump.position.copy(benchPos);
      else if (t < THROW_T) lump.position.lerpVectors(benchPos, LUMP_P0, ss(THROW_T - 0.35, THROW_T, t));
      else if (t < LUMP_LAND + 0.30) {
        const f = THREE.MathUtils.clamp(t * FPS, 0, TOTAL * FPS - 1);
        const k = Math.floor(f);
        lump.position.set(LUMP.P[k * 3], LUMP.P[k * 3 + 1], LUMP.P[k * 3 + 2]);
      } else if (t < 23.36) lump.position.set(LUMP_S.x, LUMP_S.y, LUMP_S.z);
      else if (t < 23.86) lump.position.lerpVectors(_f.set(LUMP_S.x, LUMP_S.y, LUMP_S.z), _v.set(58.9, 1.28, 0.7), ss(23.36, 23.86, t));
      else if (t < 27.46) {
        const u = t - 24.06;
        lump.position.set(58.9, 1.28, 0.7);
        const stretch = u > 0 ? 1 + 0.5 * Math.sin(u * 5.2) * Math.exp(-u * 1.35) : 1;
        lump.scale.set(stretch, 1 / Math.sqrt(Math.max(stretch, 0.4)), 1);
      } else if (t < 28.06) {
        lump.scale.set(1, 1, 1);
        lump.position.lerpVectors(_f.set(58.9, 1.28, 0.7), benchPos, ss(27.46, 28.06, t));
      } else lump.position.copy(benchPos);
      if (t >= 27.46) lump.scale.set(1, 1, 1);
      // steam while the lump cooks on the stove
      const sAge = t - LUMP_LAND;
      const sOn = sAge > 0 && t < 23.5;
      steam.visible = sOn;
      if (sOn) {
        const pos = steam.geometry.attributes.position;
        for (let i = 0; i < 40; i++) {
          const ph = (sAge * 0.45 + i * 0.173) % 1;
          pos.setXYZ(i, LUMP_S.x + Math.sin(ph * 9 + i) * 0.34 * ph, LUMP_S.y + 0.15 + ph * 2.6, LUMP_S.z + Math.cos(ph * 7 + i * 2) * 0.34 * ph);
        }
        pos.needsUpdate = true; steam.material.opacity = 0.38 * Math.min(1, sAge / 0.4);
      }
      // Goodyear: raises the lump, throws, then stretches the result
      const stepU = ss(23.06, 23.66, t) - ss(27.46, 28.06, t);
      goodyear.position.set(57.8 + stepU * 0.35, 0, 1.8 - stepU * 0.5);
      goodyear.rotation.y = 2.39;
      const [aL, aR] = goodyear.userData.arms;
      if (t < THROW_T - 0.35) { aR.rotation.z = -2.35; aL.rotation.z = 0.25; aR.rotation.x = 0; aL.rotation.x = 0; }
      else if (t < THROW_T + 0.35) { const u = (t - (THROW_T - 0.35)) / 0.7; aR.rotation.z = -2.35 + u * 2.1; }
      else if (t < 23.36) { aR.rotation.z = -0.25 + 0.08 * Math.sin(t * 1.3); aL.rotation.z = 0.25; }
      else if (t < 27.46) { aR.rotation.x = -1.15; aL.rotation.x = -1.15; aR.rotation.z = -0.35; aL.rotation.z = 0.35; }
      else { aR.rotation.x = 0; aL.rotation.x = 0; aR.rotation.z = -0.2; aL.rotation.z = 0.2; }
      goodyear.rotation.z = 0.02 * Math.sin(t * 1.1);
    }

    // ---- C: the two drop tests
    {
      const hotImp = HOT.report.impactTimeS;
      rigHot.ball.position.y = trackAt(HOT.Y, t);
      if (t >= hotImp) {
        const u = ss(hotImp, hotImp + 0.45, t);
        rigHot.ball.scale.set(1 + 0.55 * u, 1 - 0.78 * u, 1 + 0.55 * u);
      }
      rigHot.rope.visible = t < HOT_T;
      if (rigHot.rope.visible) beamBetween(rigHot.rope, _v.set(114, 6.3, 30), _f.set(114, trackAt(HOT.Y, t) + 0.55, 30));
      drips.forEach((d, i) => {
        const dt2 = t - (hotImp + 0.35 + i * 0.4);
        const on = dt2 > 0 && dt2 < 1.6;
        d.visible = on;
        if (on) {
          const ang = i * 1.9;
          const fall = Math.min(dt2 / 0.5, 1);
          d.position.set(114 + Math.cos(ang) * 0.62, 0.55 - fall * 0.38, 30 + Math.sin(ang) * 0.62);
          d.scale.y = fall >= 1 ? 0.35 : 1;
        }
      });
      const coldImp = COLD.report.impactTimeS;
      rigCold.ball.visible = t < coldImp;
      rigCold.ball.position.y = trackAt(COLD.Y, t);
      rigCold.rope.visible = t < COLD_T;
      if (rigCold.rope.visible) beamBetween(rigCold.rope, _v.set(126, 6.3, 30), _f.set(126, trackAt(COLD.Y, t) + 0.55, 30));
      coldShards.forEach((m, i) => {
        const on = t >= coldImp;
        m.visible = on;
        if (on) { shardPos(COLD.shards, i, t, _v); m.position.set(126 + _v.x, _v.y, 30 + _v.z); m.rotation.set(t * (2 + i), t * 1.7, 0); }
      });
    }

    // ---- D: the cart and the stone
    {
      const cx = trackAt(CART.X, t), jy = trackAt(CART.JY, t);
      cart.position.set(cx, WHEEL_R + jy, -25);
      const tilt = 0.13 * ss(HIT_T + 0.1, HIT_T + 1.4, t);
      cart.rotation.x = tilt;
      cartBody.rotation.z = -0.5 * jy * ss(SEG.D, HIT_T, t) * (t >= HIT_T ? 1 : 0) + (t >= HIT_T ? -0.04 * ss(HIT_T, HIT_T + 1.5, t) : 0);
      const spin = -cx / WHEEL_R;
      wheelFar.rotation.z = spin;
      const cracked = t >= HIT_T + 0.05;
      wheelNear.visible = !cracked;
      if (!cracked) wheelNear.rotation.z = spin;
      half1.visible = half2.visible = cracked;
      if (cracked) {
        const u = ss(HIT_T + 0.05, HIT_T + 0.85, t);
        half1.rotation.x = 0.95 * u; half1.position.set(0, -0.35 * u, 0.92 + 0.30 * u);
        half2.rotation.x = -0.8 * u; half2.position.set(0.1 * u, -0.30 * u, 0.92 + 0.22 * u);
      }
      splinters.forEach((m, i) => {
        const on = t >= HIT_T;
        m.visible = on;
        if (on) { shardPos(CART.spl, i, t, _v); m.position.set(STONE_X + _v.x, _v.y, -24.15 + _v.z); m.rotation.set(t * 3, t * 2.2, 0); }
      });
      // the puller walks, then startles at the crack
      const px = cx + 3.1;
      puller.position.set(px, Math.abs(Math.sin(t * 4.4)) * 0.05 * (t < HIT_T ? 1 : 0), -25);
      puller.rotation.y = Math.PI / 2;
      const [pL, pR] = puller.userData.arms;
      if (t < HIT_T) { pL.rotation.x = 0.35 * Math.sin(t * 4.4); pR.rotation.x = -0.35 * Math.sin(t * 4.4); }
      else { pL.rotation.z = 2.6; pR.rotation.z = -2.6; pL.rotation.x = 0; pR.rotation.x = 0; }
      // the iron car rattles past on the back lane
      const carT = (t - 45.39) / 20;
      ironCar.visible = carT > -0.05 && carT < 1.1;
      if (ironCar.visible) {
        const ix = 148 + 88 * THREE.MathUtils.clamp(carT, 0, 1);
        ironCar.position.set(ix, 0.03 * Math.sin(t * 37) + 0.02 * Math.sin(t * 23), -31.5);
        ironCar.userData.wheels.forEach((w) => { w.rotation.z = -ix / 0.55; });
      }
    }

    // ---- E: plantation life + growing stacks + counters
    {
      const walkU = ss(65.74, 73.54, t);
      tapper.position.set(246 + 12 * walkU, Math.abs(Math.sin(t * 4.6)) * 0.05 * (walkU < 1 ? 1 : 0), 2.5);
      tapper.rotation.y = Math.PI / 2;
      const [tL, tR] = tapper.userData.arms;
      if (walkU < 1) { tL.rotation.x = 0.5 * Math.sin(t * 4.6); tR.rotation.x = -0.5 * Math.sin(t * 4.6); }
      else { tR.rotation.x = -0.9 + 0.45 * Math.sin(t * 5.5); tL.rotation.x = 0.15; }   // tapping chop
      const lOn = t > SEG.E && t < SEG.F;
      latex.visible = lOn;
      if (lOn) {
        const pos = latex.geometry.attributes.position;
        for (let i = 0; i < 20; i++) {
          const tx = 243 + (i % 5) * 7.5, tz = -1 + ((i / 5) | 0) * 7.6;
          const ph = (t * 0.55 + i * 0.31) % 1;
          pos.setXYZ(i, tx + 0.34, 1.42 - ph * 0.30, tz);
        }
        pos.needsUpdate = true;
      }
      stacks.forEach((g, si) => { g.scale.y = Math.max(0.02, ss(80.80 + si * 0.55, 81.70 + si * 0.55, t)); });
      flagSegs.forEach((seg, i) => {
        seg.rotation.y = 0.55 * Math.sin(t * 3.2 - i * 0.85);
        seg.position.x = 307.5 + i * 0.82 * Math.cos(0.35 * Math.sin(t * 3.2 - i * 0.85));
      });
    }

    // ---- birds (A window + E window)
    {
      let bp = null;
      if (t > 1 && t < 13) bp = [(t - 1) / 12, new THREE.Vector3(-45, 27, -25), new THREE.Vector3(55, 31, 25)];
      else if (t > 66.24 && t < 80.24) bp = [(t - 66.24) / 14, new THREE.Vector3(225, 22, -25), new THREE.Vector3(315, 26, 35)];
      birds.visible = !!bp;
      if (bp) {
        birdUnits.forEach((b) => {
          b.position.lerpVectors(bp[1], bp[2], bp[0]);
          b.position.x += b.userData.dx; b.position.z += b.userData.dz; b.position.y += b.userData.dy;
          b.rotation.y = Math.atan2(bp[2].x - bp[1].x, bp[2].z - bp[1].z);
          const flap = 0.55 * Math.sin(t * 9 + b.userData.off);
          b.userData.wl.rotation.z = flap; b.userData.wr.rotation.z = -flap;
        });
      }
    }

    // ---- camera (+ follows)
    camPose(t, _p, _tg);
    { // dive-chase assist on the hero ball (A)
      const w = Math.min(ss(1.05, 1.35, t), 1 - ss(9.68, 10.68, t));
      if (w > 0) {
        _p.lerp(_f.set(9.5, by * 0.72 + 2.4, 19.5), w * 0.85);
        _tg.lerp(_v.set(0, by, 6), w * 0.9);
      }
    }
    { // cart tracking assist (D)
      const w = Math.min(ss(46.40, 47.40, t), 1 - ss(60.34, 61.74, t));
      if (w > 0) {
        const cx = trackAt(CART.X, t);
        _tg.lerp(_v.set(cx + 1.2, 1.25, -24.7), w * 0.45);
        _p.lerp(_f.set(cx - 6.5, 2.5, -13.5), w * 0.25);
      }
    }
    const app = window.__app;
    if (app) { app.camera.position.copy(_p); app.controls.target.copy(_tg); app.camera.lookAt(_tg); }

    // ---- cards + live counters (v3-n)
    for (const [el, t0, t1] of CARDS) {
      const k = THREE.MathUtils.clamp(Math.min((t - t0) / 0.3, (t1 - t) / 0.3), 0, 1);
      el.style.opacity = k.toFixed(3);
      if (el.id === 'card-hook') el.style.transform = `scale(${(1 + 0.02 * Math.sin(t * 2.4)).toFixed(4)})`;
    }
    if (gaugeH) {
      const clearance = Math.max(0, by - BALL_R);
      const gTxt = clearance.toFixed(1).replace('.', ',') + ' m';
      if (gTxt !== counterCache.g) { gaugeH.textContent = gTxt; counterCache.g = gTxt; }
      const nb = ballBounces(t);
      const gsTxt = tauAt(t) < REL_TAU ? 'bola dilepas dari 15 meter · restitusi 0,82'
        : `pantulan ke-${nb} · restitusi 0,82`;
      if (gsTxt !== counterCache.gs) { gaugeSub.textContent = gsTxt; counterCache.gs = gsTxt; }
      const tonTxt = fmtID(2260000 * ss(71.22, 76.15, t));
      if (tonTxt !== counterCache.ton) { tonN.textContent = tonTxt; counterCache.ton = tonTxt; }
      const pctTxt = Math.round(70 * ss(77.12, 80.00, t)) + '%';
      if (pctTxt !== counterCache.pct) { pctN.textContent = pctTxt; counterCache.pct = pctTxt; }
      const tiresTxt = fmtID(3000000000 * ss(80.80, 86.10, t));
      if (tiresTxt !== counterCache.tires) { tiresN.textContent = tiresTxt; counterCache.tires = tiresTxt; }
    }
  }

  const TOFF = parseFloat(new URLSearchParams(location.search).get('toff') || '0');
  applyFrame(0, null);
  return { group, recordFrame: (t) => applyFrame(t + TOFF) };
}
