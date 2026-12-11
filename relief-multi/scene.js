import * as THREE from 'three';

// Relief MULTI-SUDUT: set relief DEPAN + set relief PROFIL, ditukar sesuai
// arah hadap (yaw). Jalan memakai set profil -> gait menyamping sungguhan,
// bukan kepiting. Geometri per part dari siluet alpha lapis pseudo-Live2D,
// tekstur asli diproyeksikan. Rig part kaku hierarki sendi, kedua set
// dipose dari parameter pose semantik yang sama (fase gait sinkron).
const DUR = 12.0;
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
// fence posts: parallax reference while walking sideways
for (let i = -6; i <= 8; i++) {
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.62, 0.05),
    new THREE.MeshStandardMaterial({ color: 0x8a6844, roughness: 1 }));
  post.position.set(i * 0.8, 0.31, -1.25); post.castShadow = true; scene.add(post);
}
const rail = new THREE.Mesh(new THREE.BoxGeometry(12, 0.045, 0.04),
  new THREE.MeshStandardMaterial({ color: 0x9a7850, roughness: 1 }));
rail.position.set(0.8, 0.52, -1.25); scene.add(rail);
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

function woodTexture(base, dark) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = dark; g.lineWidth = 5;
  for (let y = 42; y < 256; y += 42) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); }
  g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 2;
  for (let i = 0; i < 26; i++) { const y = (i * 37) % 256;
    g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(80, y + 5, 170, y - 5, 256, y); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// bench: seat height 0.40 (character hip sits at 0.40), human scale vs 1.76 char
const bench = new THREE.Group();
const benchMat = new THREE.MeshStandardMaterial({ map: woodTexture('#a97c4c', '#7a4e2b'), roughness: 0.9 });
const seat = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.06, 0.36), benchMat);
seat.position.y = 0.37; seat.castShadow = true; seat.receiveShadow = true; bench.add(seat);
for (const dx of [-0.4, 0.4]) for (const dz of [-0.13, 0.13]) {
  const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.37, 0.06), benchMat);
  leg.position.set(dx, 0.185, dz); leg.castShadow = true; bench.add(leg);
}
bench.position.set(0.30, 0, -0.14); scene.add(bench);
// crate 0.46 cube
function crateTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#b07f45'; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = '#7a4e2b'; g.lineWidth = 14; g.strokeRect(7, 7, 242, 242);
  g.strokeStyle = '#8a5a33'; g.lineWidth = 8;
  g.beginPath(); g.moveTo(0, 88); g.lineTo(256, 88); g.moveTo(0, 170); g.lineTo(256, 170); g.stroke();
  g.strokeStyle = '#96683a'; g.lineWidth = 18;
  g.beginPath(); g.moveTo(14, 14); g.lineTo(242, 242); g.moveTo(242, 14); g.lineTo(14, 242); g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const crate = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.42),
  new THREE.MeshStandardMaterial({ map: crateTexture(), roughness: 0.9 }));
crate.castShadow = true; crate.receiveShadow = true;
const CRATE_HOME = new THREE.Vector3(1.08, 0.23, 0.02);
const CRATE_PUT = new THREE.Vector3(1.30, 0.23, 0.02);
crate.position.copy(CRATE_HOME); scene.add(crate);

// ---------- character sets ----------
const texLoader = new THREE.TextureLoader();
function loadTex(path) {
  return new Promise(res => texLoader.load(path, t => {
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; res(t);
  }));
}
async function loadSet(name, chunks) {
  let txt = '';
  for (let i = 0; i < chunks; i++) txt += await (await fetch(`parts-${name}.json.${i}`)).text();
  const data = JSON.parse(txt);
  const meshes = {};
  for (const [pname, p] of Object.entries(data.parts)) {
    if (!p.pos) continue;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(p.pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(p.uv, 2));
    geo.setIndex([...p.front, ...p.side, ...p.back]);
    geo.addGroup(0, p.front.length, 0);
    geo.addGroup(p.front.length, p.side.length, 1);
    geo.addGroup(p.front.length + p.side.length, p.back.length, 2);
    geo.computeVertexNormals();
    const tex = await loadTex(p.tex);
    const far = pname.includes('F-') || pname.startsWith('armF') || pname.startsWith('legF');
    const dim = far ? 0.82 : 1.0;
    const front = new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.22,
      roughness: 0.82, color: new THREE.Color(dim, dim, dim) });
    const sideCol = new THREE.Color(p.color[0] * 0.68 * dim, p.color[1] * 0.68 * dim, p.color[2] * 0.68 * dim);
    const side = new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.35, color: sideCol, roughness: 0.95 });
    const back = new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.22,
      color: 0xa08b74, roughness: 0.95 });
    const mesh = new THREE.Mesh(geo, [front, side, back]);
    mesh.castShadow = true; mesh.receiveShadow = true;
    mesh.userData.tex = tex;
    meshes[pname] = mesh;
  }
  const blinkTex = await loadTex(data.parts['head-blink'].tex);
  return { data, meshes, blinkTex };
}
function grp(parent, x, y, z = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g;
}
function disc(parent, x, y, z, r, color) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10),
    new THREE.MeshStandardMaterial({ color: new THREE.Color(...color), roughness: 0.9 }));
  m.scale.z = 0.55; m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m;
}

// front rig (L/R limbs, bow in right hand)
function buildFront(set) {
  const J = set.data.joints, M = set.meshes;
  const rel = (a, b) => [J[a][0] - J[b][0], J[a][1] - J[b][1]];
  const root = new THREE.Group();
  const quiverG = grp(root, ...J.quiver); quiverG.add(M['quiver']);
  function leg(s) {
    const hip = grp(root, ...J['hip' + s]); hip.add(M['leg' + s + '-thigh']);
    disc(root, J['hip' + s][0], J['hip' + s][1], -0.01, 0.07, set.data.parts['leg' + s + '-thigh'].color);
    const knee = grp(hip, ...rel('knee' + s, 'hip' + s)); knee.add(M['leg' + s + '-shin']);
    disc(hip, ...rel('knee' + s, 'hip' + s), -0.005, 0.058, set.data.parts['leg' + s + '-shin'].color);
    const ank = grp(knee, ...rel('ank' + s, 'knee' + s)); ank.add(M['leg' + s + '-foot']);
    return { hip, knee, ank };
  }
  const legL = leg('L'), legR = leg('R');
  const torsoG = grp(root, ...J.waist); torsoG.add(M['torso']);
  const headG = grp(torsoG, ...rel('neck', 'waist')); headG.add(M['head']);
  const hatG = grp(torsoG, ...rel('hat', 'waist')); hatG.add(M['hat']);
  function arm(s) {
    const sh = grp(torsoG, ...rel('sh' + s, 'waist')); sh.add(M['arm' + s + '-upper']);
    disc(torsoG, ...rel('sh' + s, 'waist'), -0.01, 0.055, set.data.parts['arm' + s + '-upper'].color);
    const el = grp(sh, ...rel('el' + s, 'sh' + s)); el.add(M['arm' + s + '-fore']);
    disc(sh, ...rel('el' + s, 'sh' + s), -0.005, 0.048, set.data.parts['arm' + s + '-fore'].color);
    const wr = grp(el, ...rel('wr' + s, 'el' + s)); wr.add(M['arm' + s + '-hand']);
    return { sh, el, wr };
  }
  const armL = arm('L'), armR = arm('R');
  armR.wr.add(M['bow']);
  return { root, torsoG, headG, hatG, quiverG, legL, legR, armL, armR, set };
}
// profile rig (N near / F far limbs, single joint set, far offset in z)
function buildSide(set) {
  const J = set.data.joints, M = set.meshes;
  const rel = (a, b) => [J[a][0] - J[b][0], J[a][1] - J[b][1]];
  const root = new THREE.Group();
  function leg(w, z) {
    const hip = grp(root, J.hip[0], J.hip[1], z); hip.add(M['leg' + w + '-thigh']);
    disc(root, J.hip[0], J.hip[1], z - 0.01, 0.07, set.data.parts['leg' + w + '-thigh'].color);
    const knee = grp(hip, ...rel('knee', 'hip')); knee.add(M['leg' + w + '-shin']);
    disc(hip, ...rel('knee', 'hip'), -0.005, 0.058, set.data.parts['leg' + w + '-shin'].color);
    const ank = grp(knee, ...rel('ank', 'knee')); ank.add(M['leg' + w + '-foot']);
    return { hip, knee, ank };
  }
  const legF = leg('F', -0.055);
  const torsoG = grp(root, ...J.waist); torsoG.add(M['torso']);
  const quiverG = grp(torsoG, rel('quiver','waist')[0] + 0.07, rel('quiver','waist')[1] - 0.04, -0.02); quiverG.add(M['quiver']);
  const headG = grp(torsoG, ...rel('neck', 'waist')); headG.add(M['head']);
  const hatG = grp(torsoG, ...rel('hat', 'waist')); hatG.add(M['hat']);
  function arm(w, z) {
    const sh = grp(torsoG, ...rel('sh', 'waist'), z); sh.add(M['arm' + w + '-upper']);
    disc(torsoG, ...rel('sh', 'waist'), z + 0.015, 0.042, [0.85, 0.79, 0.70]);
    const el = grp(sh, ...rel('el', 'sh')); el.add(M['arm' + w + '-fore']);
    disc(sh, ...rel('el', 'sh'), -0.005, 0.048, set.data.parts['arm' + w + '-fore'].color);
    const wr = grp(el, ...rel('wr', 'el')); wr.add(M['arm' + w + '-hand']);
    return { sh, el, wr };
  }
  const armF = arm('F', -0.055);
  const legN = leg('N', 0.01);
  const armN = arm('N', 0.01);
  return { root, torsoG, headG, hatG, quiverG, legN, legF, armN, armF, set };
}

const frontSet = await loadSet('front', 4);
const sideSet = await loadSet('side', 4);
const FRONT = buildFront(frontSet);
const SIDE = buildSide(sideSet);
const charRoot = new THREE.Group(); scene.add(charRoot);
charRoot.add(FRONT.root); charRoot.add(SIDE.root);

// ---------- pose (semantic degrees) ----------
// lean+ bend forward, hip+ thigh forward, knee+ flex, sh+ arm forward, el+ elbow flex
const DEF = { x: -0.95, y: 0, yaw: 0, lean: 0, head: 0, squash: 1,
  shN: 0, elN: 8, shF: 0, elF: 8,
  hipN: 0, kneeN: 0, ankN: 0, hipF: 0, kneeF: 0, ankF: 0 };
const SIT = { y: -0.355, lean: 4, head: -2, hipN: 86, hipF: 82, kneeN: 86, kneeF: 82,
  ankN: -2, ankF: -2, shN: 18, elN: 22, shF: 14, elF: 26 };
const BEND = { y: -0.17, lean: 46, head: -16, hipN: 30, hipF: 24, kneeN: 38, kneeF: 32,
  ankN: -8, ankF: -8, shN: 58, elN: 6, shF: 52, elF: 10 };
const LIFT = { y: -0.02, lean: -8, head: 5, hipN: 10, hipF: 6, kneeN: 14, kneeF: 10,
  shN: 30, elN: 58, shF: 26, elF: 62 };
const KEYS = [
  [0.0, {}], [1.6, {}],
  [2.1, { yaw: 90 }],                       // turn to profile (swap at 45)
  [5.1, { x: 0.24, yaw: 90 }],              // walk profile to bench
  [5.5, { x: 0.24, yaw: 90 }],              // stop
  [6.3, { x: 0.24, yaw: 90, ...SIT }],      // sit
  [7.1, { x: 0.24, yaw: 90, ...SIT, lean: 1, shN: 10, elN: 30 }],
  [7.7, { x: 0.30, yaw: 90 }],              // stand
  [8.1, { x: 0.58, yaw: 90 }],              // step to crate
  [8.7, { x: 0.58, yaw: 90, ...BEND }],     // bend, grip
  [8.95, { x: 0.58, yaw: 90, ...BEND }],
  [9.6, { x: 0.58, yaw: 90, ...LIFT }],     // lift heavy
  [10.3, { x: 0.88, yaw: 90, ...LIFT }],    // carry small steps
  [10.8, { x: 0.88, yaw: 90, ...BEND }],    // put down
  [11.1, { x: 0.88, yaw: 90 }],
  [11.45, { x: 0.88, yaw: 0 }],             // turn back front (swap at 45)
  [12.0, { x: 0.88, yaw: 0 }],
];
// NOTE: jump moved into final second via procedural below is too tight;
// timeline is 12s with jump folded 11.45-12.0 as small hop. See poseAt.
function poseAt(t) {
  let a = KEYS[0], b = KEYS[KEYS.length - 1];
  for (let i = 0; i < KEYS.length - 1; i++)
    if (t >= KEYS[i][0] && t <= KEYS[i + 1][0]) { a = KEYS[i]; b = KEYS[i + 1]; break; }
  const k = smooth((t - a[0]) / Math.max(0.001, b[0] - a[0]));
  const p = { ...DEF };
  for (const key in DEF) p[key] = lerp(a[1][key] ?? DEF[key], b[1][key] ?? DEF[key], k);
  // PROFILE WALK 2.1-5.1: true side gait, legs swing in facing plane
  if (t > 2.1 && t < 5.1) {
    const w = seg01(t, 2.1, 2.5) * (1 - seg01(t, 4.7, 5.1));
    const ph = (t - 2.1) * 2 * Math.PI * 0.8;
    p.y += Math.abs(Math.cos(ph)) * 0.030 * w;
    p.hipN += Math.sin(ph) * 24 * w; p.hipF += Math.sin(ph + Math.PI) * 24 * w;
    p.kneeN += (Math.max(0, Math.sin(ph - 2.1)) * 54 + 4) * w;
    p.kneeF += (Math.max(0, Math.sin(ph + Math.PI - 2.1)) * 54 + 4) * w;
    p.ankN += Math.sin(ph + 0.6) * 11 * w; p.ankF += Math.sin(ph + Math.PI + 0.6) * 11 * w;
    p.shN += -Math.sin(ph) * 20 * w; p.shF += Math.sin(ph) * 20 * w;
    p.elN += (12 + Math.max(0, -Math.sin(ph)) * 14) * w;
    p.elF += (12 + Math.max(0, Math.sin(ph)) * 14) * w;
    p.lean += 3 * w + Math.sin(ph * 2) * 1.2 * w;
  }
  // seated shin swing 6.3-7.1
  if (t > 6.3 && t < 7.1) {
    const s = Math.sin((t - 6.3) * 2 * Math.PI * 0.9);
    p.kneeN += s * 7; p.ankN += s * 9; p.kneeF -= s * 7; p.ankF -= s * 9;
  }
  // loaded small steps 9.6-10.3
  if (t > 9.6 && t < 10.3) {
    const ph = (t - 9.6) * 2 * Math.PI * 1.5;
    p.y += Math.abs(Math.cos(ph)) * 0.014;
    p.hipN += Math.sin(ph) * 12; p.hipF -= Math.sin(ph) * 12;
    p.kneeN += Math.max(0, Math.sin(ph - 2.1)) * 26;
    p.kneeF += Math.max(0, Math.sin(ph + Math.PI - 2.1)) * 26;
  }
  // front hop 11.45-12.0 (crouch is the turn squash; ballistic + land)
  if (t >= 11.45) {
    const u = (t - 11.45) / 0.55;
    if (u < 0.75) { const uu = u / 0.75;
      p.y += 0.30 * 4 * uu * (1 - uu); p.squash = 1 + 0.04 * Math.sin(uu * Math.PI);
      const tuck = Math.sin(uu * Math.PI);
      p.hipN += 22 * tuck; p.hipF += 10 * tuck;
      p.kneeN += 48 * tuck; p.kneeF += 48 * tuck;
      p.shN += 48 * tuck; p.shF += 48 * tuck; p.lean += 4 * tuck;
    } else { const kk = Math.sin((u - 0.75) / 0.25 * Math.PI);
      p.y -= 0.05 * kk; p.squash = 1 - 0.08 * kk;
      p.hipN += 14 * kk; p.hipF += 14 * kk; p.kneeN += 26 * kk; p.kneeF += 26 * kk;
    }
  }
  const br = Math.sin(2 * Math.PI * t / 3.4);
  p.lean += br * 0.7; p.head += Math.sin(t * 0.9) * 1.0;
  p.shN += br * 1.1; p.shF += br * 1.1;
  if (t > 8.95 && t < 10.8) { const tr = Math.sin(t * 43) * 0.9;
    p.elN += tr; p.elF -= tr; p.lean += Math.sin(t * 37) * 0.5; }
  return p;
}
// pendulum secondary (hat, quiver) 240 Hz precompute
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

function applyPose(R, p, t, i, isSide) {
  const legN = isSide ? R.legN : R.legR, legF = isSide ? R.legF : R.legL;
  const armN = isSide ? R.armN : R.armR, armF = isSide ? R.armF : R.armL;
  R.torsoG.rotation.z = -p.lean * D2R;
  R.headG.rotation.z = (p.head + p.lean * 0.35) * D2R;
  R.hatG.rotation.z = Math.max(-14, Math.min(14, hatSim[i])) * D2R;
  R.quiverG.rotation.z = ((isSide ? 0 : -p.lean * 0.8) + quivSim[i] * 0.5) * D2R;
  armN.sh.rotation.z = p.shN * D2R; armN.el.rotation.z = p.elN * D2R;
  armF.sh.rotation.z = p.shF * D2R; armF.el.rotation.z = p.elF * D2R;
  legN.hip.rotation.z = p.hipN * D2R; legN.knee.rotation.z = -p.kneeN * D2R;
  legN.ank.rotation.z = p.ankN * D2R;
  legF.hip.rotation.z = p.hipF * D2R; legF.knee.rotation.z = -p.kneeF * D2R;
  legF.ank.rotation.z = p.ankF * D2R;
  const blink = [0.7, 3.4, 6.6, 9.2, 11.2].some(b => Math.abs(t - b) < 0.075);
  R.set.meshes['head'].material[0].map = blink ? R.set.blinkTex : R.set.meshes['head'].userData.tex;
}

const LABELS = [[0, 'SIAGA — DEPAN'], [1.6, 'PUTAR KE SAMPING'], [2.1, 'JALAN — PROFIL'],
  [5.5, 'DUDUK — PROFIL'], [7.7, 'BERDIRI'], [8.1, 'MENGAMBIL BENDA'],
  [8.95, 'ANGKAT BERAT'], [9.6, 'MEMBAWA'], [10.3, 'TARUH'],
  [11.1, 'PUTAR KE DEPAN'], [11.45, 'LONCAT — DEPAN']];
const labelEl = document.getElementById('label');
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
const q = new URLSearchParams(location.search);

function renderAt(t) {
  t = ((t % DUR) + DUR) % DUR;
  const p = poseAt(t);
  const i = Math.min(SIM_N - 1, Math.floor(t * 240));
  charRoot.position.set(p.x, p.y, 0);
  charRoot.scale.y = p.squash;
  // ---- angle swap system ----
  const yaw = p.yaw;
  const showSide = yaw >= 45;
  FRONT.root.visible = !showSide;
  SIDE.root.visible = showSide;
  // squash through the turn: front scaleX=cos(yaw), side scaleX=sin(yaw);
  // both = 0.707 at the 45-degree swap point -> continuous width, no pop.
  FRONT.root.scale.x = Math.max(0.12, Math.cos(yaw * D2R));
  SIDE.root.scale.x = Math.max(0.12, Math.sin(yaw * D2R));
  FRONT.root.rotation.y = yaw * 0.18 * D2R;
  SIDE.root.rotation.y = (yaw - 90) * 0.12 * D2R;
  const turnStretch = 1 + 0.035 * Math.sin(clamp01(yaw / 90) * Math.PI) *
    ((t > 1.6 && t < 2.1) || (t > 11.1 && t < 11.45) ? 1 : 0);
  charRoot.scale.y = p.squash * turnStretch;
  applyPose(FRONT, p, t, i, false);
  applyPose(SIDE, p, t, i, true);
  // crate grip 8.85..10.75 follows side wrist midpoint
  charRoot.updateMatrixWorld(true);
  const grip = seg01(t, 8.8, 9.0) * (1 - seg01(t, 10.6, 10.85));
  const home = t < 10.3 ? CRATE_HOME : CRATE_PUT;
  SIDE.armN.wr.getWorldPosition(v1); SIDE.armF.wr.getWorldPosition(v2);
  const held = v1.add(v2).multiplyScalar(0.5); held.y -= 0.20; held.x += 0.10; held.z += 0.03;
  crate.position.lerpVectors(home, held, grip);
  crate.rotation.z = grip * Math.sin(t * 31) * 0.012;
  // camera track + gentle orbit
  const orbit = Math.sin(t * 0.5) * 0.13;
  camera.position.set(p.x * 0.84 + Math.sin(orbit) * 3.75,
    1.16 + Math.sin(t * 0.4) * 0.05, Math.cos(orbit) * 3.75);
  camera.lookAt(p.x * 0.92, 0.92, 0);
  sun.target.position.set(p.x, 0.8, 0);
  let lab = LABELS[0][1]; for (const [lt, ln] of LABELS) if (t >= lt) lab = ln;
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
