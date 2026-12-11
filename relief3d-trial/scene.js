import * as THREE from 'three';

// Relief 3D per part: geometry extruded from each pseudo-Live2D layer's alpha
// silhouette (rounded front via distance-transform dome, skirt, flat back),
// original layer image projected as texture. Rigid part hierarchy rig.
const DUR = 11.0;
const D2R = Math.PI / 180;
const clamp01 = x => Math.max(0, Math.min(1, x));
const smooth = x => { x = clamp01(x); return x * x * (3 - 2 * x); };
const seg01 = (t, a, b) => smooth((t - a) / (b - a));
const lerp = (a, b, k) => a + (b - a) * k;

const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('gl'),
  antialias: true, alpha: true });
renderer.setSize(720, 1280);
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xdfe9d8, 7, 16);
const camera = new THREE.PerspectiveCamera(40, 720 / 1280, 0.1, 60);

scene.add(new THREE.HemisphereLight(0xcfe6ff, 0x9a8a68, 0.95));
const sun = new THREE.DirectionalLight(0xfff1d6, 2.2);
sun.position.set(2.6, 4.2, 3.2);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.left = -2.6; sun.shadow.camera.right = 2.6;
sun.shadow.camera.top = 3; sun.shadow.camera.bottom = -1;
sun.shadow.bias = -0.0005;
scene.add(sun); scene.add(sun.target);
const fill = new THREE.DirectionalLight(0xdceaff, 0.45);
fill.position.set(-3, 2, 2.5); scene.add(fill);

// ---------- environment ----------
const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 14),
  new THREE.MeshStandardMaterial({ color: 0xd3ba84, roughness: 1 }));
ground.rotation.x = -Math.PI / 2; ground.position.z = -2;
ground.receiveShadow = true; scene.add(ground);
const grass = new THREE.Mesh(new THREE.PlaneGeometry(40, 1.1),
  new THREE.MeshStandardMaterial({ color: 0xa8c686, roughness: 1 }));
grass.rotation.x = -Math.PI / 2; grass.position.set(0, 0.005, -0.75);
grass.receiveShadow = true; scene.add(grass);
function hill(x, z, r, c) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16),
    new THREE.MeshStandardMaterial({ color: c, roughness: 1 }));
  m.scale.y = 0.42; m.position.set(x, -r * 0.18, z); scene.add(m);
}
hill(-3.4, -4.6, 3.2, 0x8fbc97); hill(3.6, -5.2, 3.8, 0x7cab87); hill(0.2, -6.4, 4.6, 0x9cc4a2);
function tree(x, z, s) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.34, 8),
    new THREE.MeshStandardMaterial({ color: 0x7a4e2b, roughness: 1 }));
  trunk.position.y = 0.17; g.add(trunk);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.30, 0.95, 12),
    new THREE.MeshStandardMaterial({ color: 0x4e7d55, roughness: 1 }));
  cone.position.y = 0.78; cone.castShadow = true; g.add(cone);
  g.position.set(x, 0, z); g.scale.setScalar(s); scene.add(g);
}
tree(-2.2, -1.9, 1.15); tree(2.5, -2.2, 1.35); tree(-3.6, -2.8, 1.6); tree(4.1, -3.0, 1.7);
const sunBall = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 14),
  new THREE.MeshBasicMaterial({ color: 0xffd968 }));
sunBall.position.set(2.5, 3.35, -5.5); scene.add(sunBall);

// crate (wood canvas texture)
function crateTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#b07f45'; g.fillRect(0, 0, 256, 256);
  g.fillStyle = '#c08d50'; g.fillRect(0, 0, 256, 34);
  g.strokeStyle = '#7a4e2b'; g.lineWidth = 14; g.strokeRect(7, 7, 242, 242);
  g.strokeStyle = '#8a5a33'; g.lineWidth = 8;
  g.beginPath(); g.moveTo(0, 88); g.lineTo(256, 88); g.moveTo(0, 170); g.lineTo(256, 170); g.stroke();
  g.strokeStyle = '#96683a'; g.lineWidth = 18;
  g.beginPath(); g.moveTo(14, 14); g.lineTo(242, 242); g.moveTo(242, 14); g.lineTo(14, 242); g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const crate = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.42, 0.42),
  new THREE.MeshStandardMaterial({ map: crateTexture(), roughness: 0.9 }));
crate.castShadow = true; crate.receiveShadow = true;
const CRATE_HOME = new THREE.Vector3(1.04, 0.21, 0.02);
crate.position.copy(CRATE_HOME); scene.add(crate);

// ---------- character build ----------
const data = JSON.parse(await (async () => {
  let txt = '';
  for (let i = 0; i < 4; i++) txt += await (await fetch('parts.json.' + i)).text();
  return txt;
})());
const J = data.joints;
const texLoader = new THREE.TextureLoader();
function loadTex(path) {
  return new Promise(res => texLoader.load(path, t => {
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; res(t);
  }));
}
const meshes = {};
for (const [name, p] of Object.entries(data.parts)) {
  if (!p.pos) continue;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(p.pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(p.uv, 2));
  const idx = [...p.front, ...p.side, ...p.back];
  geo.setIndex(idx);
  geo.addGroup(0, p.front.length, 0);
  geo.addGroup(p.front.length, p.side.length, 1);
  geo.addGroup(p.front.length + p.side.length, p.back.length, 2);
  geo.computeVertexNormals();
  const tex = await loadTex(p.tex);
  const front = new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.22, roughness: 0.82 });
  const sideCol = new THREE.Color(p.color[0] * 0.68, p.color[1] * 0.68, p.color[2] * 0.68);
  const side = new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.35, color: sideCol, roughness: 0.95 });
  const back = new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.22,
    color: 0xa08b74, roughness: 0.95 });
  const mesh = new THREE.Mesh(geo, [front, side, back]);
  mesh.castShadow = true; mesh.receiveShadow = true;
  mesh.userData.tex = tex;
  meshes[name] = mesh;
}
const blinkTex = await loadTex(data.parts['head-blink'].tex);

function grp(parent, x, y, z = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g;
}
function disc(parent, x, y, z, r, color) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10),
    new THREE.MeshStandardMaterial({ color: new THREE.Color(...color), roughness: 0.9 }));
  m.scale.z = 0.55; m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m;
}
const rel = (a, b) => [J[a][0] - J[b][0], J[a][1] - J[b][1]];

const root = new THREE.Group(); scene.add(root);
const quiverG = grp(root, ...J.quiver); quiverG.add(meshes['quiver']);
function leg(side) {
  const hip = grp(root, ...J['hip' + side]); hip.add(meshes['leg' + side + '-thigh']);
  disc(root, J['hip' + side][0], J['hip' + side][1], -0.01, 0.07,
    data.parts['leg' + side + '-thigh'].color);
  const knee = grp(hip, ...rel('knee' + side, 'hip' + side));
  knee.add(meshes['leg' + side + '-shin']);
  disc(hip, ...rel('knee' + side, 'hip' + side), -0.005, 0.058,
    data.parts['leg' + side + '-shin'].color);
  const ank = grp(knee, ...rel('ank' + side, 'knee' + side));
  ank.add(meshes['leg' + side + '-foot']);
  return { hip, knee, ank };
}
const legL = leg('L'), legR = leg('R');
const torsoG = grp(root, ...J.waist); torsoG.add(meshes['torso']);
const headG = grp(torsoG, ...rel('neck', 'waist')); headG.add(meshes['head']);
const hatG = grp(torsoG, ...rel('hat', 'waist')); hatG.add(meshes['hat']);
function arm(side) {
  const sh = grp(torsoG, ...rel('sh' + side, 'waist'));
  sh.add(meshes['arm' + side + '-upper']);
  disc(torsoG, ...rel('sh' + side, 'waist'), -0.01, 0.055,
    data.parts['arm' + side + '-upper'].color);
  const el = grp(sh, ...rel('el' + side, 'sh' + side));
  el.add(meshes['arm' + side + '-fore']);
  disc(sh, ...rel('el' + side, 'sh' + side), -0.005, 0.048,
    data.parts['arm' + side + '-fore'].color);
  const wr = grp(el, ...rel('wr' + side, 'el' + side));
  wr.add(meshes['arm' + side + '-hand']);
  return { sh, el, wr };
}
const armL = arm('L'), armR = arm('R');
armR.wr.add(meshes['bow']);

// ---------- pose ----------
const DEF = { x: -0.78, y: 0, yaw: 8, lean: 0, head: 0, squash: 1,
  shL: 0, elL: 0, shR: 0, elR: 0,
  hipL: 0, kneeL: 0, ankL: 0, hipR: 0, kneeR: 0, ankR: 0 };
const KEYS = [
  [0.0, {}], [1.6, {}],
  [2.2, { x: -0.72, yaw: 36, lean: -3 }],
  [5.2, { x: 0.52, yaw: 36, lean: -3 }],
  [5.8, { x: 0.56, yaw: 16, lean: 0 }],
  [6.6, { x: 0.58, yaw: 16, y: -0.13, lean: -30, head: 14,
          hipL: 24, hipR: 20, kneeL: -34, kneeR: -30, ankL: 10, ankR: 10,
          shL: 54, elL: 2, shR: 48, elR: 4 }],
  [7.0, { x: 0.58, yaw: 16, y: -0.13, lean: -30, head: 14,
          hipL: 24, hipR: 20, kneeL: -34, kneeR: -30, ankL: 10, ankR: 10,
          shL: 54, elL: 2, shR: 48, elR: 4 }],
  [7.9, { x: 0.58, yaw: 16, y: -0.015, lean: 7, head: -6,
          hipL: 8, hipR: 5, kneeL: -10, kneeR: -8,
          shL: 16, elL: 34, shR: 13, elR: 36 }],
  [8.8, { x: 0.86, yaw: 22, y: -0.015, lean: 8, head: -6,
          hipL: 8, hipR: 5, kneeL: -10, kneeR: -8,
          shL: 16, elL: 36, shR: 13, elR: 38 }],
  [9.5, { x: 0.88, yaw: 16, y: -0.12, lean: -28, head: 13,
          hipL: 22, hipR: 19, kneeL: -32, kneeR: -28, ankL: 10, ankR: 10,
          shL: 50, elL: 4, shR: 44, elR: 6 }],
  [9.9, { x: 0.88, yaw: 14, lean: 0 }],
  [11.0, { x: 0.88, yaw: 10, lean: 0 }],
];
function poseAt(t) {
  let a = KEYS[0], b = KEYS[KEYS.length - 1];
  for (let i = 0; i < KEYS.length - 1; i++)
    if (t >= KEYS[i][0] && t <= KEYS[i + 1][0]) { a = KEYS[i]; b = KEYS[i + 1]; break; }
  const k = smooth((t - a[0]) / Math.max(0.001, b[0] - a[0]));
  const p = { ...DEF };
  for (const key in DEF) p[key] = lerp(a[1][key] ?? DEF[key], b[1][key] ?? DEF[key], k);
  // walk cycle 2.2-5.2 (relief plane mostly to camera: yaw 36 = 3/4 view)
  if (t > 2.2 && t < 5.2) {
    const w = seg01(t, 2.2, 2.55) * (1 - seg01(t, 4.85, 5.2));
    const ph = (t - 2.2) * 2 * Math.PI * 1.45;
    p.y += Math.abs(Math.sin(ph)) * 0.028 * w;
    p.hipL += Math.sin(ph) * 27 * w; p.hipR += Math.sin(ph + Math.PI) * 27 * w;
    p.kneeL += -Math.max(0, Math.sin(ph + 0.9)) * 40 * w;
    p.kneeR += -Math.max(0, Math.sin(ph + Math.PI + 0.9)) * 40 * w;
    p.ankL += Math.sin(ph - 0.6) * 12 * w; p.ankR += Math.sin(ph + Math.PI - 0.6) * 12 * w;
    p.shL += Math.sin(ph + Math.PI) * 20 * w; p.shR += Math.sin(ph) * 20 * w;
    p.elL += 10 * w + Math.max(0, Math.sin(ph)) * 12 * w;
    p.elR += 10 * w + Math.max(0, Math.sin(ph + Math.PI)) * 12 * w;
    p.lean += Math.sin(ph) * 2 * w;
  }
  // loaded small steps 7.9-8.8
  if (t > 7.9 && t < 8.8) {
    const ph = (t - 7.9) * 2 * Math.PI * 1.8;
    p.y += Math.abs(Math.sin(ph)) * 0.014;
    p.hipL += Math.sin(ph) * 13; p.hipR -= Math.sin(ph) * 13;
    p.kneeL += -Math.max(0, Math.sin(ph + 0.9)) * 22;
    p.kneeR += -Math.max(0, Math.sin(ph + Math.PI + 0.9)) * 22;
  }
  // jump 9.9-10.75: crouch, ballistic, land squash
  if (t >= 9.9 && t < 10.75) {
    if (t < 10.15) { const kk = seg01(t, 9.9, 10.15);
      p.y -= 0.075 * kk; p.lean -= 13 * kk; p.squash = 1 - 0.07 * kk;
      p.hipL += 18 * kk; p.hipR += 18 * kk; p.kneeL -= 30 * kk; p.kneeR -= 30 * kk;
      p.shL -= 16 * kk; p.shR -= 16 * kk;
    } else if (t < 10.6) { const u = (t - 10.15) / 0.45;
      p.y += 0.34 * 4 * u * (1 - u); p.squash = 1 + 0.045 * Math.sin(u * Math.PI);
      const tuck = Math.sin(u * Math.PI);
      p.hipL += 20 * tuck; p.hipR += 9 * tuck;
      p.kneeL -= 46 * tuck; p.kneeR -= 46 * tuck;
      p.ankL += 20 * tuck; p.ankR += 20 * tuck;
      p.shL += 46 * tuck; p.shR += 46 * tuck; p.lean += 4 * tuck;
    } else { const u = (t - 10.6) / 0.15, kk = Math.sin(clamp01(u) * Math.PI);
      p.y -= 0.055 * kk; p.squash = 1 - 0.09 * kk; p.lean -= 11 * kk;
      p.hipL += 15 * kk; p.hipR += 15 * kk; p.kneeL -= 27 * kk; p.kneeR -= 27 * kk;
    }
  }
  const br = Math.sin(2 * Math.PI * t / 3.4);
  p.lean += br * 0.8; p.head += Math.sin(t * 0.9) * 1.0;
  p.shL += br * 1.2; p.shR += br * 1.2;
  if (t > 7.0 && t < 9.5) { const tr = Math.sin(t * 43) * 0.9;
    p.elL += tr; p.elR -= tr; p.lean += Math.sin(t * 37) * 0.5; }
  return p;
}
// pendulum secondary motion (hat, quiver), precomputed 240 Hz
const SIM_N = Math.ceil(DUR * 240);
const hatSim = new Float32Array(SIM_N), quivSim = new Float32Array(SIM_N);
(function simulate() {
  let ha = 0, hv = 0, qa = 0, qv = 0, prev = poseAt(0), pvx = 0;
  for (let i = 0; i < SIM_N; i++) {
    const t = i / 240, p = poseAt(t);
    const vx = (p.x - prev.x) * 240, ax = (vx - pvx) * 240;
    hv += (-42 * ha - 3.4 * hv - ax * 6.5 - p.lean * 2.4) / 240; ha += hv / 240;
    qv += (-30 * qa - 2.8 * qv - ax * 8.5 - p.lean * 3.2) / 240; qa += qv / 240;
    hatSim[i] = ha; quivSim[i] = qa; prev = p; pvx = vx;
  }
})();

const LABELS = [[0, 'SIAGA'], [2.2, 'JALAN'], [5.8, 'MENGAMBIL BENDA'],
  [7.0, 'ANGKAT BERAT'], [7.9, 'MEMBAWA'], [8.8, 'TARUH'], [9.9, 'LONCAT'], [10.75, 'SIAGA']];
const labelEl = document.getElementById('label');
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
const q = new URLSearchParams(location.search);
const yawOverride = q.has('yaw') ? parseFloat(q.get('yaw')) : null;

function renderAt(t) {
  t = ((t % DUR) + DUR) % DUR;
  const p = poseAt(t);
  if (yawOverride !== null) { p.yaw = yawOverride; p.x = 0; }
  const i = Math.min(SIM_N - 1, Math.floor(t * 240));
  root.position.set(p.x, p.y, 0);
  root.rotation.y = p.yaw * D2R;
  root.scale.y = p.squash;
  torsoG.rotation.z = p.lean * D2R;
  torsoG.rotation.y = Math.sin(t * 0.7) * 0.03;
  headG.rotation.z = (p.head - p.lean * 0.35) * D2R;
  hatG.rotation.z = hatSim[i] * D2R;
  quiverG.rotation.z = (p.lean * 0.8 + quivSim[i]) * D2R;
  armL.sh.rotation.z = p.shL * D2R; armL.el.rotation.z = p.elL * D2R;
  armR.sh.rotation.z = p.shR * D2R; armR.el.rotation.z = p.elR * D2R;
  legL.hip.rotation.z = p.hipL * D2R; legL.knee.rotation.z = p.kneeL * D2R;
  legL.ank.rotation.z = p.ankL * D2R;
  legR.hip.rotation.z = p.hipR * D2R; legR.knee.rotation.z = p.kneeR * D2R;
  legR.ank.rotation.z = p.ankR * D2R;
  const blink = [0.7, 3.4, 6.1, 9.0, 10.85].some(b => Math.abs(t - b) < 0.075);
  meshes['head'].material[0].map = blink ? blinkTex : meshes['head'].userData.tex;
  // crate grip 6.9..9.4 follows wrist midpoint
  root.updateMatrixWorld(true);
  const grip = seg01(t, 6.85, 7.05) * (1 - seg01(t, 9.3, 9.5));
  const home = t < 8.8 ? CRATE_HOME : new THREE.Vector3(1.38, 0.21, 0.02);
  armL.wr.getWorldPosition(v1); armR.wr.getWorldPosition(v2);
  const held = v1.add(v2).multiplyScalar(0.5); held.y -= 0.17; held.z += 0.03;
  crate.position.lerpVectors(home, held, grip);
  crate.rotation.z = grip * Math.sin(t * 31) * 0.012;
  crate.rotation.y = grip * p.yaw * D2R * 0.6;
  // camera: track + gentle orbit to prove 3D
  const orbit = Math.sin(t * 0.55) * 0.16;
  const camX = p.x * 0.86 + Math.sin(orbit) * 3.35;
  camera.position.set(camX, 1.14 + Math.sin(t * 0.4) * 0.05, Math.cos(orbit) * 3.35);
  camera.lookAt(p.x * 0.94, 0.94, 0);
  sun.target.position.set(p.x, 0.8, 0);
  let lab = 'SIAGA'; for (const [lt, ln] of LABELS) if (t >= lt) lab = ln;
  labelEl.textContent = lab;
  renderer.render(scene, camera);
}
window.renderAt = renderAt;
const TOFF = parseFloat(q.get('toff') || 0);
window.__recordFrame = t => renderAt(t + TOFF);
if (q.has('t')) renderAt(parseFloat(q.get('t')));
else if (q.has('record')) renderAt(TOFF);
else {
  const t0 = performance.now();
  (function loop(now) { renderAt((now - t0) / 1000); requestAnimationFrame(loop); })(t0);
}
window.__ready = true;
