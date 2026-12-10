import * as THREE from 'three';
import {
PALETTE,
makeMat,
roundedBox,
contactShadow,
makeLabelPlate,
makeHero,
} from './kit.js';
const TOTAL = 59.50;
const TOFF = (() => {
try {
const v = parseFloat(new URLSearchParams(window.location.search).get('toff'));
return Number.isFinite(v) ? v : 0;
} catch {
return 0;
}
})();
const SET_X = { A: 0, B: 120, C: 240, D: 360 };
function mulberry32(seed) {
let a = seed >>> 0;
return function () {
a |= 0;
a = (a + 0x6D2B79F5) | 0;
let t = Math.imul(a ^ (a >>> 15), 1 | a);
t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const invLerp = (a, b, v) => (a === b ? 0 : clamp((v - a) / (b - a), 0, 1));
const ss = (a, b, v) => {
const t = invLerp(a, b, v);
return t * t * (3 - 2 * t);
};
function addMesh(parent, geo, mat, opts = {}, rotArr, scaleArr) {
if (Array.isArray(opts)) opts = { pos: opts, rot: rotArr, scale: scaleArr };
const { pos, rot, scale, shadow = true } = opts;
const m = new THREE.Mesh(geo, mat);
if (pos) m.position.set(pos[0], pos[1], pos[2]);
if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
if (scale) {
if (Array.isArray(scale)) m.scale.set(scale[0], scale[1], scale[2]);
else m.scale.setScalar(scale);
}
m.castShadow = shadow;
m.receiveShadow = shadow;
parent.add(m);
return m;
}
function makeClayTree(rng, scale = 1, leafCol = '#6A935D') {
const g = new THREE.Group();
const trunkMat = makeMat('wood', '#7E543B');
const leafMatA = makeMat('toy', leafCol);
const leafMatB = makeMat('toy', '#7DA46B');
addMesh(g, new THREE.CylinderGeometry(0.16 * scale, 0.28 * scale, 1.8 * scale, 24), trunkMat, {
pos: [0, 0.9 * scale, 0],
});
const blobs = [
[0, 2.25, 0, 0.95, 0.85, 0.95, leafMatA],
[-0.58, 1.95, 0.35, 0.68, 0.62, 0.68, leafMatB],
[0.62, 2.02, 0.28, 0.72, 0.64, 0.72, leafMatA],
[0.12, 2.05, -0.58, 0.74, 0.66, 0.74, leafMatB],
[0.05, 2.78, -0.06, 0.62, 0.56, 0.62, leafMatA],
];
for (const [bx, by, bz, sx, sy, sz, mat] of blobs) {
const jx = (rng() - 0.5) * 0.12;
const jz = (rng() - 0.5) * 0.12;
addMesh(g, new THREE.SphereGeometry(1, 28, 24), mat, {
pos: [(bx + jx) * scale, by * scale, (bz + jz) * scale],
scale: [sx * scale, sy * scale, sz * scale],
});
}
const cs = contactShadow(2.2 * scale, 0.32);
cs.position.y = 0.01;
g.add(cs);
return g;
}
function makeBush(rng, scale = 1, col = '#739B63') {
const g = new THREE.Group();
const mat = makeMat('toy', col);
const puffs = [
[0, 0.34, 0, 0.48, 0.36, 0.46],
[-0.32, 0.28, 0.18, 0.34, 0.28, 0.34],
[0.34, 0.30, -0.12, 0.36, 0.29, 0.35],
];
for (const [x, y, z, sx, sy, sz] of puffs) {
addMesh(g, new THREE.SphereGeometry(1, 24, 20), mat, {
pos: [(x + (rng() - 0.5) * 0.06) * scale, y * scale, (z + (rng() - 0.5) * 0.06) * scale],
scale: [sx * scale, sy * scale, sz * scale],
});
}
const cs = contactShadow(1.2 * scale, 0.25);
cs.position.y = 0.01;
g.add(cs);
return g;
}
function makeClayCloud(rng, scale = 1) {
const g = new THREE.Group();
const mat = makeMat('wall', '#F3EFE6');
const puffs = [
[0, 0, 0, 1.15, 0.58, 0.72],
[-0.78, -0.08, 0.08, 0.78, 0.46, 0.62],
[0.82, -0.06, -0.06, 0.82, 0.48, 0.64],
[0.24, 0.28, 0.04, 0.66, 0.44, 0.55],
[-0.32, 0.22, -0.05, 0.58, 0.40, 0.52],
];
for (const [x, y, z, sx, sy, sz] of puffs) {
addMesh(g, new THREE.SphereGeometry(1, 24, 20), mat, {
pos: [(x + (rng() - 0.5) * 0.08) * scale, y * scale, z * scale],
scale: [sx * scale, sy * scale, sz * scale],
shadow: false,
});
}
return g;
}
function makeNpc({ shirt, pants = PALETTE.denim, hair = PALETTE.hair, skin = PALETTE.skin, blinkSeed = 101 }) {
return makeHero({ shirt, pants, hair, skin, blinkSeed });
}
function attachLeafCape(heroObj) {
const cape = new THREE.Group();
cape.name = 'leafCape';
cape.position.set(0, 0.34, -0.11);
heroObj.parts.upper.add(cape);
const leafMatA = makeMat('toy', '#5E9B4E');
const leafMatB = makeMat('toy', '#73B25D');
const leafGeo = new THREE.SphereGeometry(1, 24, 20);
const leaves = [];
const specs = [
{ pos: [-0.22, -0.02, -0.02], rot: [0.32, 0.28, 0.46], sc: [0.16, 0.34, 0.04], m: leafMatA },
{ pos: [0.22, -0.02, -0.02], rot: [0.32, -0.28, -0.46], sc: [0.16, 0.34, 0.04], m: leafMatA },
{ pos: [-0.13, -0.06, -0.05], rot: [0.26, 0.14, 0.22], sc: [0.18, 0.40, 0.04], m: leafMatB },
{ pos: [0.13, -0.06, -0.05], rot: [0.26, -0.14, -0.22], sc: [0.18, 0.40, 0.04], m: leafMatB },
{ pos: [0.0, -0.08, -0.06], rot: [0.24, 0.0, 0.0], sc: [0.19, 0.43, 0.04], m: leafMatA },
{ pos: [-0.29, -0.06, 0.03], rot: [0.22, 0.48, 0.68], sc: [0.13, 0.27, 0.035], m: leafMatB },
{ pos: [0.29, -0.06, 0.03], rot: [0.22, -0.48, -0.68], sc: [0.13, 0.27, 0.035], m: leafMatB },
];
for (const s of specs) {
const piv = new THREE.Group();
piv.position.set(s.pos[0], s.pos[1], s.pos[2]);
piv.rotation.set(s.rot[0], s.rot[1], s.rot[2]);
piv.userData.baseRotX = s.rot[0];
piv.userData.baseRotZ = s.rot[2];
const leaf = addMesh(piv, leafGeo, s.m, {
pos: [0, -s.sc[1] * 0.78, 0],
scale: s.sc,
});
cape.add(piv);
leaves.push(piv);
void leaf;
}
return { cape, leaves };
}
function makeBananaBunch(scale = 1) {
const g = new THREE.Group();
const yellow = makeMat('toy', '#E9B93B');
const tipMat = makeMat('wood', '#5B4028');
const stemMat = makeMat('toy', '#7A8E43');
const curve = new THREE.CatmullRomCurve3([
new THREE.Vector3(0, 0.14, 0),
new THREE.Vector3(0.06, 0.04, 0.02),
new THREE.Vector3(0.03, -0.08, 0.01),
new THREE.Vector3(-0.05, -0.17, 0),
]);
const bGeo = new THREE.TubeGeometry(curve, 24, 0.034, 16, false);
for (let i = 0; i < 5; i++) {
const ang = (i - 2) * 0.34;
const sub = new THREE.Group();
sub.rotation.set(0.15 * Math.cos(ang), ang, 0.12 * Math.sin(ang));
sub.position.set(Math.sin(ang) * 0.045, 0, Math.cos(ang) * 0.03);
addMesh(sub, bGeo, yellow);
addMesh(sub, new THREE.SphereGeometry(0.033, 16, 14), yellow, { pos: [0, 0.14, 0] });
addMesh(sub, new THREE.SphereGeometry(0.024, 16, 14), tipMat, { pos: [-0.05, -0.17, 0] });
g.add(sub);
}
addMesh(g, new THREE.CylinderGeometry(0.028, 0.042, 0.09, 16), stemMat, { pos: [0, 0.18, 0.01] });
g.scale.setScalar(scale);
return g;
}
function makeGiantEagle(scale = 1) {
const g = new THREE.Group();
const bodyMat = makeMat('toy', '#5E4230');
const headMat = makeMat('wall', '#EFECE4');
const beakMat = makeMat('toy', '#E3A42B');
const wingMat = makeMat('toy', '#4B3324');
const eyeMat = makeMat('eye', PALETTE.ink);
addMesh(g, new THREE.SphereGeometry(1, 28, 24), bodyMat, {
pos: [0, 0, 0],
scale: [0.36, 0.32, 0.62],
});
addMesh(g, new THREE.SphereGeometry(1, 24, 20), headMat, {
pos: [0, 0.16, 0.56],
scale: [0.22, 0.21, 0.25],
});
addMesh(g, new THREE.ConeGeometry(0.09, 0.24, 20), beakMat, {
pos: [0, 0.13, 0.84],
rot: [Math.PI * 0.55, 0, 0],
});
addMesh(g, new THREE.SphereGeometry(0.035, 16, 14), eyeMat, { pos: [-0.14, 0.20, 0.68] });
addMesh(g, new THREE.SphereGeometry(0.035, 16, 14), eyeMat, { pos: [0.14, 0.20, 0.68] });
addMesh(g, roundedBox(0.42, 0.06, 0.45, 0.025, 4), headMat, {
pos: [0, -0.02, -0.72],
rot: [0.15, 0, 0],
});
const wingL = new THREE.Group();
wingL.position.set(-0.28, 0.08, 0.08);
addMesh(wingL, roundedBox(1.35, 0.07, 0.52, 0.03, 5), wingMat, { pos: [-0.65, 0, -0.04] });
addMesh(wingL, roundedBox(0.72, 0.055, 0.38, 0.025, 4), bodyMat, {
pos: [-1.42, -0.02, -0.10],
rot: [0, 0.18, -0.08],
});
g.add(wingL);
const wingR = new THREE.Group();
wingR.position.set(0.28, 0.08, 0.08);
addMesh(wingR, roundedBox(1.35, 0.07, 0.52, 0.03, 5), wingMat, { pos: [0.65, 0, -0.04] });
addMesh(wingR, roundedBox(0.72, 0.055, 0.38, 0.025, 4), bodyMat, {
pos: [1.42, -0.02, -0.10],
rot: [0, -0.18, 0.08],
});
g.add(wingR);
g.scale.setScalar(scale);
return { group: g, wingL, wingR };
}

// Elang besar clay (tambalan orkestrator P-13): badan kapsul cokelat,
// kepala putih + paruh kuning, sayap lebar berporos di badan untuk kepakan.
function makeEagle() {
  const g = new THREE.Group();
  const bodyM = makeMat('organ', '#6B4A2F');
  const darkM = makeMat('organ', '#4E3520');
  const whiteM = makeMat('organ', '#F4F1EA');
  const beakM = makeMat('toy', '#E3A42B');
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.21, 0.55, 16, 24), bodyM);
  body.rotation.x = Math.PI / 2;
  body.castShadow = true;
  g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 24, 18), whiteM);
  head.position.set(0, 0.10, 0.48);
  head.castShadow = true;
  g.add(head);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.22, 16), beakM);
  beak.rotation.x = Math.PI / 2 + 0.35;
  beak.position.set(0, 0.05, 0.66);
  g.add(beak);
  const tail = new THREE.Mesh(roundedBox(0.42, 0.05, 0.34, 0.02), whiteM);
  tail.position.set(0, 0.02, -0.52);
  tail.castShadow = true;
  g.add(tail);
  function wing(side) {
    const w = new THREE.Group();
    w.position.set(0.16 * side, 0.10, 0.05);
    const inner = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), bodyM);
    inner.scale.set(0.62, 0.055, 0.30);
    inner.position.set(0.58 * side, 0, 0);
    inner.castShadow = true;
    w.add(inner);
    const outer = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), darkM);
    outer.scale.set(0.55, 0.045, 0.24);
    outer.position.set(1.12 * side, 0.01, -0.06);
    outer.rotation.y = -0.18 * side;
    outer.castShadow = true;
    w.add(outer);
    g.add(w);
    return w;
  }
  const wingL = wing(-1);
  const wingR = wing(1);
  return { group: g, wingL, wingR };
}

export function buildScene() {
const rng = mulberry32(20261210);
const root = new THREE.Group();
root.name = 'worldRoot';
const gA = new THREE.Group();
gA.position.set(SET_X.A, 0, 0);
const gB = new THREE.Group();
gB.position.set(SET_X.B, 0, 0);
const gC = new THREE.Group();
gC.position.set(SET_X.C, 0, 0);
const gD = new THREE.Group();
gD.position.set(SET_X.D, 0, 0);
root.add(gA, gB, gC, gD);
const refs = {};
const npcs = [];
let hero = null;
let banana = null;
let simT = 0;
let firedIdx = 0;
function spawnHero() {
hero = makeHero({ blinkSeed: 12345 });
const capeObj = attachLeafCape(hero);
refs.cape = capeObj.cape;
refs.capeLeaves = capeObj.leaves;
hero.group.position.set(0, 0.42, 0.1);
hero.parts.upper.rotation.x = -0.55;
hero.parts.head.rotation.x = 0.18;
hero.parts.hipL.rotation.x = -0.25; hero.parts.hipR.rotation.x = -0.25;
hero.parts.kneeL.rotation.x = 0.18; hero.parts.kneeR.rotation.x = 0.18;
hero.parts.shoulderL.rotation.set(-0.5, 0, 0.55);
hero.parts.shoulderR.rotation.set(-0.5, 0, -0.55);
hero.parts.elbowL.rotation.x = -0.4; hero.parts.elbowR.rotation.x = -0.4;
hero.group.rotation.set(0, 0.15, 0);
root.add(hero.group);
banana = makeBananaBunch(1.05);
banana.position.set(-1.25, 0.52, 0.25);
banana.rotation.set(0.15, 0.4, -0.1);
root.add(banana);
}
spawnHero();
// ==================== SET A — PADANG BERJEMUR (x = 0) ====================
{
const grassMat = makeMat('floor', '#97B786');
const sandMat = makeMat('floor', '#E4D6BE');
const matOrange = makeMat('cloth', '#E07B39');
const woodMat = makeMat('wood', '#A8744F');
const darkWood = makeMat('wood', '#7E5438');
const plateMat = makeMat('wall', '#F2EEE6');
const glassMat = makeMat('glass', '#DCEEF5', {
transparent: true,
opacity: 0.34,
depthWrite: false,
});
// Tanah rumput + jalur pasir diagonal
addMesh(gA, roundedBox(44, 0.36, 18, 0.12, 4), grassMat, { pos: [0, -0.18, -1.5] });
addMesh(gA, roundedBox(14, 0.04, 1.35, 0.02, 4), sandMat, {
pos: [0.4, 0.015, 1.15],
rot: [0, -0.18, 0],
});
// Tikar oranye di bawah kursi santai
addMesh(gA, roundedBox(1.6, 0.03, 2.6, 0.015, 4), matOrange, {
pos: [0, 0.018, 0.15],
rot: [0, 0.15, 0],
});
// Kursi santai kayu di (0, 0, 0) rotY 0.15
const lounger = new THREE.Group();
lounger.position.set(0, 0, 0);
lounger.rotation.y = 0.15;
addMesh(lounger, roundedBox(0.76, 0.07, 1.12, 0.03, 4), woodMat, { pos: [0, 0.38, 0.22] });
addMesh(lounger, roundedBox(0.76, 0.07, 0.86, 0.03, 4), woodMat, {
pos: [0, 0.66, -0.58],
rot: [-0.72, 0, 0],
});
for (const [lx, lz] of [
[-0.31, -0.62],
[0.31, -0.62],
[-0.31, 0.64],
[0.31, 0.64],
]) {
addMesh(lounger, roundedBox(0.08, 0.38, 0.08, 0.025, 4), darkWood, { pos: [lx, 0.19, lz] });
}
const lShadow = contactShadow(1.65, 0.35);
lShadow.position.set(0, 0.036, 0.05);
lounger.add(lShadow);
gA.add(lounger);
// Meja kecil + piring + tabung kaca di (1.15, 0, 0.35)
const tableGrp = new THREE.Group();
tableGrp.position.set(1.15, 0, 0.35);
addMesh(tableGrp, new THREE.CylinderGeometry(0.36, 0.38, 0.06, 28), woodMat, { pos: [0, 0.44, 0] });
addMesh(tableGrp, new THREE.CylinderGeometry(0.06, 0.08, 0.42, 24), darkWood, { pos: [0, 0.21, 0] });
addMesh(tableGrp, new THREE.CylinderGeometry(0.22, 0.24, 0.04, 24), darkWood, { pos: [0, 0.02, 0] });
addMesh(tableGrp, new THREE.CylinderGeometry(0.17, 0.14, 0.03, 24), plateMat, { pos: [-0.13, 0.485, 0.08] });
const tubeH = 0.85;
const tubeR = 0.16;
const tubeBaseLocalY = 0.47;
addMesh(tableGrp, new THREE.CylinderGeometry(tubeR, tubeR, 0.03, 28), darkWood, {
pos: [0.07, tubeBaseLocalY + 0.015, -0.04],
});
addMesh(
tableGrp,
new THREE.CylinderGeometry(tubeR, tubeR, tubeH, 32, 1, true),
glassMat,
{ pos: [0.07, tubeBaseLocalY + tubeH * 0.5, -0.04], shadow: false }
);
addMesh(tableGrp, new THREE.TorusGeometry(tubeR, 0.014, 16, 32), glassMat, {
pos: [0.07, tubeBaseLocalY + tubeH, -0.04],
rot: [Math.PI * 0.5, 0, 0],
shadow: false,
});
const tShadow = contactShadow(0.95, 0.3);
tShadow.position.y = 0.01;
tableGrp.add(tShadow);
gA.add(tableGrp);
refs.tubeBaseY = tubeBaseLocalY + 0.03;
refs.tubeTop = new THREE.Vector3(
SET_X.A + 1.15 + 0.07,
tubeBaseLocalY + tubeH,
0.35 - 0.04
);
// Krat kayu pisang di (-1.25, 0, 0.25) + plat label 'PISANG'
const crateGrp = new THREE.Group();
crateGrp.position.set(-1.25, 0, 0.25);
addMesh(crateGrp, roundedBox(0.72, 0.42, 0.54, 0.03, 4), woodMat, { pos: [0, 0.21, 0] });
addMesh(crateGrp, roundedBox(0.76, 0.06, 0.58, 0.02, 4), darkWood, { pos: [0, 0.41, 0] });
addMesh(crateGrp, roundedBox(0.76, 0.06, 0.58, 0.02, 4), darkWood, { pos: [0, 0.04, 0] });
const crateBunchA = makeBananaBunch(0.92);
crateBunchA.position.set(-0.14, 0.47, -0.04);
crateBunchA.rotation.set(0.2, -0.5, 0.25);
const crateBunchB = makeBananaBunch(0.88);
crateBunchB.position.set(0.15, 0.46, 0.05);
crateBunchB.rotation.set(-0.18, 0.8, -0.2);
crateGrp.add(crateBunchA, crateBunchB);
const plate = makeLabelPlate('PISANG', { w: 0.46, h: 0.17 });
plate.position.set(0, 0.22, 0.285);
crateGrp.add(plate);
const cShadow = contactShadow(1.15, 0.32);
cShadow.position.y = 0.01;
crateGrp.add(cShadow);
gA.add(crateGrp);
// 3 NPC berjemur di latar
const npcConfigs = [
{ pos: [-3.2, -1.8], rotY: 0.42, matCol: '#5B8FB9', shirt: '#E5B94C', seed: 301, lie: true },
{ pos: [2.8, -2.2], rotY: -0.35, matCol: '#D97B84', shirt: '#6C9A8B', seed: 302, lie: true },
{ pos: [-2.2, -3.4], rotY: 0.25, matCol: '#8FA88B', shirt: '#8B79B8', seed: 303, lie: false },
];
for (const cfg of npcConfigs) {
const towel = addMesh(
gA,
roundedBox(1.15, 0.03, 1.95, 0.015, 4),
makeMat('cloth', cfg.matCol),
{ pos: [cfg.pos[0], 0.016, cfg.pos[1]], rot: [0, cfg.rotY, 0] }
);
void towel;
const npc = makeNpc({ shirt: cfg.shirt, blinkSeed: cfg.seed });
npc.group.rotation.y = cfg.rotY;
if (cfg.lie) {
npc.group.position.set(cfg.pos[0], 0.14, cfg.pos[1] - 0.55);
npc.parts.upper.rotation.x = -1.32;
npc.parts.head.rotation.x = 0.35;
npc.parts.hipL.rotation.x = -0.15;
npc.parts.hipR.rotation.x = -0.15;
npc.parts.shoulderL.rotation.z = 0.35;
npc.parts.shoulderR.rotation.z = -0.35;
} else {
npc.group.position.set(cfg.pos[0], 0.03, cfg.pos[1]);
npc.parts.hipL.rotation.x = -1.45;
npc.parts.hipR.rotation.x = -1.45;
npc.parts.kneeL.rotation.x = 1.48;
npc.parts.kneeR.rotation.x = 1.48;
npc.parts.upper.rotation.x = -0.15;
}
gA.add(npc.group);
npcs.push(npc);
}
// 2 Payung pantai
const umbrellas = [
{ pos: [-2.4, -0.7], topCol: '#E59A54', stripeCol: '#F3EFE4', tilt: 0.12 },
{ pos: [2.45, -1.0], topCol: '#F3EFE4', stripeCol: '#D96B43', tilt: -0.14 },
];
for (const u of umbrellas) {
const ug = new THREE.Group();
ug.position.set(u.pos[0], 0, u.pos[1]);
ug.rotation.z = u.tilt;
addMesh(ug, new THREE.CylinderGeometry(0.04, 0.045, 2.25, 24), darkWood, { pos: [0, 1.12, 0] });
addMesh(ug, new THREE.ConeGeometry(1.18, 0.44, 28), makeMat('cloth', u.topCol), { pos: [0, 2.18, 0] });
addMesh(ug, new THREE.TorusGeometry(1.14, 0.035, 16, 28), makeMat('cloth', u.stripeCol), {
pos: [0, 1.98, 0],
rot: [Math.PI * 0.5, 0, 0],
});
const us = contactShadow(1.5, 0.28);
us.position.y = 0.01;
ug.add(us);
gA.add(ug);
}
// 3 Pohon clay + semak + bunga acak PRNG
const treeSpecsA = [
{ pos: [4.2, 0, -3.6], sc: 1.25, col: '#658F58' },
{ pos: [-4.5, 0, -2.9], sc: 1.15, col: '#719B62' },
{ pos: [5.4, 0, -1.2], sc: 0.95, col: '#7CA36B' },
];
for (const ts of treeSpecsA) {
const tr = makeClayTree(rng, ts.sc, ts.col);
tr.position.set(ts.pos[0], ts.pos[1], ts.pos[2]);
gA.add(tr);
}
const bushCoordsA = [
[-3.7, -0.4, 0.9],
[3.5, -0.3, 0.85],
[-1.4, -4.2, 1.1],
[1.8, -4.4, 1.05],
[4.6, 0.8, 0.78],
];
for (const [bx, bz, bs] of bushCoordsA) {
const b = makeBush(rng, bs);
b.position.set(bx, 0, bz);
gA.add(b);
}
const flowerCols = ['#F2C94C', '#EB8A7A', '#F5EFE6', '#9BB7D4'];
const flowerMats = flowerCols.map((c) => makeMat('toy', c));
const flowerGeo = new THREE.SphereGeometry(0.055, 16, 14);
for (let i = 0; i < 34; i++) {
const fx = (rng() - 0.5) * 11.5;
const fz = -4.8 + rng() * 6.8;
if (Math.abs(fx) < 1.9 && Math.abs(fz) < 1.6) continue;
addMesh(gA, flowerGeo, flowerMats[i % flowerMats.length], {
pos: [fx, 0.045, fz],
scale: [1, 0.65, 1],
shadow: false,
});
}
// 4 Awan clay melayang
refs.cloudsA = [];
const cloudCoords = [
[-3.8, 5.1, -6.2, 0.95],
[-0.6, 5.7, -7.4, 1.15],
[2.6, 4.9, -5.8, 0.88],
[5.5, 5.5, -6.8, 1.05],
];
for (const [cx, cy, cz, cs] of cloudCoords) {
const cl = makeClayCloud(rng, cs);
cl.position.set(cx, cy, cz);
cl.userData.baseX = cx;
gA.add(cl);
refs.cloudsA.push(cl);
}
// Matahari emissive kuning lembut + halo cakram transparan
const sunMat = new THREE.MeshBasicMaterial({ color: '#FCE588' });
const haloMat = new THREE.MeshBasicMaterial({
color: '#FBE8A6',
transparent: true,
opacity: 0.26,
depthWrite: false,
});
addMesh(gA, new THREE.SphereGeometry(1.15, 28, 24), sunMat, {
pos: [6, 5.5, -9],
shadow: false,
});
addMesh(gA, new THREE.CircleGeometry(2.35, 32), haloMat, {
pos: [6, 5.5, -9.15],
shadow: false,
});
}
// ==================== SET B — RUMAH KACA (x = 120) ====================
{
const tileMat = makeMat('floor', '#E5DDD0');
const wallBackMat = makeMat('wall', '#EFEAE0');
const frameMetal = makeMat('metal', '#5D6E68');
const woodBench = makeMat('wood', '#9F6E4C');
const darkWoodB = makeMat('wood', '#754D32');
const glassPanelMat = makeMat('glass', '#D5ECEF', {
transparent: true,
opacity: 0.18,
depthWrite: false,
});
// Lantai ubin krem 13x10
addMesh(gB, roundedBox(13, 0.34, 10, 0.1, 4), tileMat, { pos: [0, -0.17, -0.5] });
// Dinding belakang krem pucat di z=-3.2 + panel kaca
addMesh(gB, roundedBox(12.2, 3.6, 0.24, 0.06, 4), wallBackMat, { pos: [0, 1.8, -3.2] });
addMesh(gB, roundedBox(11.8, 3.3, 0.05, 0.02, 4), glassPanelMat, {
pos: [0, 1.85, -3.02],
shadow: false,
});
// Rangka rumah kaca: tiang + balok atap miring dua sisi + kaca atap
const postXs = [-5.8, -2.9, 0, 2.9, 5.8];
for (const px of postXs) {
addMesh(gB, roundedBox(0.14, 3.6, 0.14, 0.03, 4), frameMetal, { pos: [px, 1.8, -3.05] });
addMesh(gB, roundedBox(0.14, 3.4, 0.14, 0.03, 4), frameMetal, { pos: [px, 1.7, 2.8] });
// Kasau miring kiri-kanan ke bubungan y=4.65
addMesh(gB, roundedBox(0.11, 0.12, 3.25, 0.025, 4), frameMetal, {
pos: [px, 4.05, -1.55],
rot: [0.34, 0, 0],
});
addMesh(gB, roundedBox(0.11, 0.12, 3.25, 0.025, 4), frameMetal, {
pos: [px, 4.05, 1.35],
rot: [-0.34, 0, 0],
});
}
addMesh(gB, roundedBox(12.0, 0.14, 0.14, 0.03, 4), frameMetal, { pos: [0, 4.62, -0.1] });
addMesh(gB, roundedBox(11.8, 0.05, 3.2, 0.02, 4), glassPanelMat, {
pos: [0, 4.12, -1.55],
rot: [0.34, 0, 0],
shadow: false,
});
addMesh(gB, roundedBox(11.8, 0.05, 3.2, 0.02, 4), glassPanelMat, {
pos: [0, 4.12, 1.35],
rot: [-0.34, 0, 0],
shadow: false,
});
// BINGKAI UKUR 1,8 m2 di (-0.9, 1.45, -3.1) + siluet figur pipih di dalamnya
const frame18 = new THREE.Group();
frame18.position.set(-0.9, 1.45, -3.04);
const frameGlow = new THREE.MeshStandardMaterial({
color: '#88D47E',
emissive: '#58B852',
emissiveIntensity: 0.72,
roughness: 0.55,
});
const fSize = 1.34;
const fThick = 0.07;
addMesh(frame18, roundedBox(fSize + fThick, fThick, 0.08, 0.02, 4), frameGlow, {
pos: [0, fSize * 0.5, 0],
shadow: false,
});
addMesh(frame18, roundedBox(fSize + fThick, fThick, 0.08, 0.02, 4), frameGlow, {
pos: [0, -fSize * 0.5, 0],
shadow: false,
});
addMesh(frame18, roundedBox(fThick, fSize, 0.08, 0.02, 4), frameGlow, {
pos: [-fSize * 0.5, 0, 0],
shadow: false,
});
addMesh(frame18, roundedBox(fThick, fSize, 0.08, 0.02, 4), frameGlow, {
pos: [fSize * 0.5, 0, 0],
shadow: false,
});
const silMat = makeMat('toy', '#6E9A74');
addMesh(frame18, new THREE.SphereGeometry(0.14, 24, 20), silMat, {
pos: [0, 0.42, 0.02],
scale: [1, 1, 0.25],
shadow: false,
});
addMesh(frame18, roundedBox(0.36, 0.48, 0.05, 0.025, 4), silMat, {
pos: [0, 0.04, 0.02],
shadow: false,
});
addMesh(frame18, roundedBox(0.11, 0.42, 0.04, 0.02, 4), silMat, {
pos: [-0.26, 0.06, 0.02],
rot: [0, 0, 0.16],
shadow: false,
});
addMesh(frame18, roundedBox(0.11, 0.42, 0.04, 0.02, 4), silMat, {
pos: [0.26, 0.06, 0.02],
rot: [0, 0, -0.16],
shadow: false,
});
addMesh(frame18, roundedBox(0.13, 0.44, 0.04, 0.02, 4), silMat, {
pos: [-0.10, -0.40, 0.02],
shadow: false,
});
addMesh(frame18, roundedBox(0.13, 0.44, 0.04, 0.02, 4), silMat, {
pos: [0.10, -0.40, 0.02],
shadow: false,
});
gB.add(frame18);
refs.frame18 = frame18;
// Daun raksasa bersandar kanan di (2.3, 1.1, -1.2)
const giantLeaf = new THREE.Group();
giantLeaf.position.set(2.3, 1.1, -1.2);
giantLeaf.rotation.set(0.18, -0.35, -0.26);
const gLeafMat = makeMat('toy', '#3F7D44');
const veinMat = makeMat('toy', '#66A364');
addMesh(giantLeaf, new THREE.SphereGeometry(1, 32, 28), gLeafMat, {
pos: [0, 0.25, 0],
scale: [0.68, 1.18, 0.08],
});
addMesh(giantLeaf, new THREE.CylinderGeometry(0.022, 0.036, 1.95, 20), veinMat, {
pos: [0, 0.18, 0.075],
});
addMesh(giantLeaf, new THREE.CylinderGeometry(0.045, 0.065, 0.95, 20), veinMat, {
pos: [0, -0.82, 0],
});
const glShadow = contactShadow(1.3, 0.3);
glShadow.position.set(0, -1.08, 0.1);
giantLeaf.add(glShadow);
gB.add(giantLeaf);
refs.giantLeaf = giantLeaf;
// Meteran jarum di tengah (0.9, 0, -0.6)
const gaugeGrp = new THREE.Group();
gaugeGrp.position.set(0.9, 0, -0.6);
gaugeGrp.rotation.y = -0.18;
addMesh(gaugeGrp, roundedBox(0.56, 0.12, 0.42, 0.03, 4), darkWoodB, { pos: [0, 0.06, 0] });
addMesh(gaugeGrp, new THREE.CylinderGeometry(0.055, 0.065, 0.92, 24), frameMetal, {
pos: [0, 0.52, 0],
});
addMesh(gaugeGrp, roundedBox(0.76, 0.76, 0.22, 0.08, 5), frameMetal, { pos: [0, 1.24, 0] });
addMesh(gaugeGrp, new THREE.CylinderGeometry(0.31, 0.31, 0.04, 32), wallBackMat, {
pos: [0, 1.24, 0.10],
rot: [Math.PI * 0.5, 0, 0],
});
// Skala lengkung hijau-kuning-merah tipis di muka meteran
addMesh(
gaugeGrp,
new THREE.TorusGeometry(0.23, 0.022, 16, 28, Math.PI * 0.75),
makeMat('toy', '#5FA35A'),
{ pos: [0, 1.24, 0.125], rot: [0, 0, Math.PI * 0.125], shadow: false }
);
const needlePivot = new THREE.Group();
needlePivot.position.set(0, 1.24, 0.135);
addMesh(needlePivot, roundedBox(0.026, 0.24, 0.02, 0.008, 3), makeMat('toy', '#D9483B'), {
pos: [0, 0.10, 0],
shadow: false,
});
addMesh(needlePivot, new THREE.SphereGeometry(0.04, 16, 14), frameMetal, { shadow: false });
gaugeGrp.add(needlePivot);
refs.gaugeNeedle = needlePivot;
const gShadow = contactShadow(0.85, 0.3);
gShadow.position.y = 0.01;
gaugeGrp.add(gShadow);
gB.add(gaugeGrp);
// 10 Pot tanaman berbaris dua sisi (jalur z=0.9 tetap bebas!)
const terraMat = makeMat('wood', '#C76E4B');
const plantCols = ['#5E9456', '#72A866', '#4E824A', '#81B372'];
const plantMats = plantCols.map((c) => makeMat('toy', c));
const potSpots = [
[-4.4, -1.9], [-3.4, -1.9], [-2.4, -1.9], [3.4, -1.9], [4.4, -1.9],
[-4.4, 2.2], [-3.3, 2.2], [-2.2, 2.2], [3.2, 2.2], [4.3, 2.2],
];
potSpots.forEach(([px, pz], idx) => {
const pg = new THREE.Group();
pg.position.set(px, 0, pz);
addMesh(pg, new THREE.CylinderGeometry(0.24, 0.18, 0.38, 24), terraMat, { pos: [0, 0.19, 0] });
addMesh(pg, new THREE.CylinderGeometry(0.26, 0.26, 0.06, 24), terraMat, { pos: [0, 0.37, 0] });
const pMat = plantMats[idx % plantMats.length];
addMesh(pg, new THREE.SphereGeometry(0.28, 24, 20), pMat, {
pos: [0, 0.56, 0],
scale: [1.05, 0.88, 1.05],
});
addMesh(pg, new THREE.SphereGeometry(0.18, 20, 18), pMat, {
pos: [0.14, 0.74, 0.06],
});
const ps = contactShadow(0.62, 0.25);
ps.position.y = 0.01;
pg.add(ps);
gB.add(pg);
});
// Bangku kayu + rak bertingkat pot kecil + kaleng siram + termometer dinding
addMesh(gB, roundedBox(1.65, 0.09, 0.52, 0.03, 4), woodBench, { pos: [-3.9, 0.52, -0.35] });
addMesh(gB, roundedBox(0.10, 0.52, 0.44, 0.025, 4), darkWoodB, { pos: [-4.58, 0.26, -0.35] });
addMesh(gB, roundedBox(0.10, 0.52, 0.44, 0.025, 4), darkWoodB, { pos: [-3.22, 0.26, -0.35] });
// Rak bertingkat kanan belakang
for (const sy of [0.42, 0.96, 1.50]) {
addMesh(gB, roundedBox(1.45, 0.06, 0.44, 0.02, 4), woodBench, { pos: [4.2, sy, -2.55] });
for (let k = -1; k <= 1; k++) {
addMesh(gB, new THREE.CylinderGeometry(0.12, 0.09, 0.20, 20), terraMat, {
pos: [4.2 + k * 0.42, sy + 0.13, -2.55],
});
addMesh(gB, new THREE.SphereGeometry(0.14, 20, 16), plantMats[(k + 2) % plantMats.length], {
pos: [4.2 + k * 0.42, sy + 0.31, -2.55],
});
}
}
for (const rx of [3.55, 4.85]) {
addMesh(gB, roundedBox(0.08, 1.75, 0.40, 0.02, 4), darkWoodB, { pos: [rx, 0.875, -2.55] });
}
// Kaleng siram di samping bangku
const canGrp = new THREE.Group();
canGrp.position.set(-2.95, 0, -0.32);
const canMat = makeMat('metal', '#6C989E');
addMesh(canGrp, new THREE.CylinderGeometry(0.14, 0.16, 0.30, 24), canMat, { pos: [0, 0.15, 0] });
addMesh(canGrp, new THREE.CylinderGeometry(0.02, 0.032, 0.32, 16), canMat, {
pos: [0.18, 0.22, 0],
rot: [0, 0, -0.68],
});
gB.add(canGrp);
// Termometer dinding (kapsul kecil di x=-2.45, y=1.65, z=-3.02)
const thermoGrp = new THREE.Group();
thermoGrp.position.set(-2.45, 1.65, -3.02);
addMesh(thermoGrp, new THREE.CapsuleGeometry(0.065, 0.44, 16, 24), wallBackMat, { pos: [0, 0, 0] });
addMesh(thermoGrp, new THREE.CapsuleGeometry(0.024, 0.26, 12, 20), makeMat('toy', '#D9534F'), {
pos: [0, -0.05, 0.055],
shadow: false,
});
gB.add(thermoGrp);
// 2 Balok cahaya miring transparan kuning pucat dari atap
const sunBeamMat = new THREE.MeshBasicMaterial({
color: '#F7E7A9',
transparent: true,
opacity: 0.13,
depthWrite: false,
side: THREE.DoubleSide,
});
addMesh(gB, new THREE.CylinderGeometry(0.55, 1.35, 4.6, 24, 1, true), sunBeamMat, {
pos: [-0.8, 2.25, -0.4],
rot: [0.18, 0, -0.22],
shadow: false,
});
addMesh(gB, new THREE.CylinderGeometry(0.50, 1.25, 4.5, 24, 1, true), sunBeamMat, {
pos: [1.6, 2.25, -0.2],
rot: [0.16, 0, -0.20],
shadow: false,
});
// 1 NPC tukang kebun (baju sage) di latar kiri menyiram
const gardener = makeNpc({ shirt: PALETTE.sage, pants: '#586958', blinkSeed: 404 });
gardener.group.position.set(-3.4, 0, -1.05);
gardener.group.rotation.y = 0.65;
gardener.parts.shoulderR.rotation.x = -0.85;
gardener.parts.elbowR.rotation.x = -0.55;
gardener.parts.head.rotation.x = 0.22;
const npcCan = new THREE.Group();
npcCan.position.set(0, -0.24, 0.14);
addMesh(npcCan, new THREE.CylinderGeometry(0.11, 0.13, 0.24, 20), canMat, { pos: [0, 0, 0] });
addMesh(npcCan, new THREE.CylinderGeometry(0.016, 0.026, 0.26, 16), canMat, {
pos: [0, -0.02, 0.18],
rot: [0.95, 0, 0],
});
gardener.parts.elbowR.add(npcCan);
gB.add(gardener.group);
npcs.push(gardener);
refs.gardener = gardener;
}
// __PART2__
const rng2 = mulberry32(20261211);
// =========================================================
// SET C — ALUN-ALUN KANOPI (gC di x = 240)
// =========================================================
{
const matPave = makeMat('floor', '#C4BEB5');
const matPlaza = makeMat('floor', '#EAE3D5');
const matBark = makeMat('wood', '#6D4C3D');
const matLeafDark = makeMat('organ', '#3A6B35');
const matLeafMid = makeMat('organ', '#4F8A42');
const matLeafEdge = makeMat('organ', '#68A357');
const matWoodBench = makeMat('wood', '#8C5E42');
const matMetalDark = makeMat('metal', '#363C42');
const matLampGlow = makeMat('organ', '#FFF0B8', { emissive: '#FFE082', emissiveIntensity: 0.7 });
const matBldgCream = makeMat('wall', '#E5DEC9');
const matBldgBlue = makeMat('wall', '#B8C4CE');
const matWinGlow = makeMat('organ', '#FFF7D6', { emissive: '#FFE89E', emissiveIntensity: 0.45 });
const matClockFace = makeMat('wall', '#F4F1EA');
const matStorm = makeMat('cloth', '#8A939C');
const matFlowerCols = ['#E86F52', '#F2C14E', '#E88D9E', '#7EA8BE', '#F4F1EA'].map((c) => makeMat('organ', c));
// Paving alun-alun & lingkaran plaza krem
addMesh(gC, roundedBox(36, 0.3, 18, 0.08, 2), matPave, [0, -0.15, 0]);
const plazaDisc = new THREE.CylinderGeometry(5.6, 5.7, 0.06, 40);
addMesh(gC, plazaDisc, matPlaza, [0, 0.03, 0.2]);
// Pohon Raksasa tengah di (0, 0, -1.6)
const canopyGroup = new THREE.Group();
canopyGroup.position.set(0, 0, -1.6);
gC.add(canopyGroup);
refs.canopy = canopyGroup;
// Batang silinder r=0.55 tinggi 3.4
const trunkGeo = new THREE.CylinderGeometry(0.48, 0.62, 3.4, 20);
addMesh(canopyGroup, trunkGeo, matBark, [0, 1.7, 0]);
// Akar penyangga clay
for (let i = 0; i < 5; i++) {
const ang = (i / 5) * Math.PI * 2 + 0.3;
const rMesh = addMesh(
canopyGroup,
roundedBox(0.38, 0.7, 0.85, 0.14, 2),
matBark,
[Math.cos(ang) * 0.58, 0.28, Math.sin(ang) * 0.58],
[0.35, -ang + Math.PI / 2, 0]
);
rMesh.castShadow = true;
}
// Kanopi cakram r = 3.91 m (luas ~48 m2) di y = 4.3
const R_CANOPY = 3.91;
const Y_CANOPY = 4.3;
const mainCrown = new THREE.SphereGeometry(R_CANOPY, 32, 20);
const crownMesh = addMesh(canopyGroup, mainCrown, matLeafDark, [0, Y_CANOPY, 0], [0, 0, 0], [1, 0.32, 1]);
crownMesh.castShadow = true;
// Gumpalan kanopi sekunder untuk volume clay
for (let i = 0; i < 8; i++) {
const a = (i / 8) * Math.PI * 2;
const rad = 2.1 + (i % 2) * 0.55;
addMesh(
canopyGroup,
new THREE.SphereGeometry(1.45, 20, 14),
i % 2 === 0 ? matLeafMid : matLeafDark,
[Math.cos(a) * rad, Y_CANOPY - 0.1 + (i % 3) * 0.14, Math.sin(a) * rad],
[0, a, 0],
[1.15, 0.42, 1.15]
);
}
// ±140 daun kecil instanced tersebar di cakram kanopi
const leafBladeGeo = new THREE.SphereGeometry(0.24, 10, 8);
leafBladeGeo.scale(1.3, 0.18, 0.85);
const instCanopyLeaves = new THREE.InstancedMesh(leafBladeGeo, matLeafMid, 144);
instCanopyLeaves.castShadow = true;
instCanopyLeaves.receiveShadow = true;
const dummy = new THREE.Object3D();
for (let i = 0; i < 144; i++) {
const r = Math.sqrt(rng2()) * (R_CANOPY - 0.35);
const theta = rng2() * Math.PI * 2;
const ly = Y_CANOPY + (rng2() - 0.35) * 1.1;
dummy.position.set(Math.cos(theta) * r, ly, Math.sin(theta) * r);
dummy.rotation.set((rng2() - 0.5) * 0.7, rng2() * Math.PI * 2, (rng2() - 0.5) * 0.7);
const s = 0.8 + rng2() * 0.65;
dummy.scale.set(s, s, s);
dummy.updateMatrix();
instCanopyLeaves.setMatrixAt(i, dummy.matrix);
}
instCanopyLeaves.instanceMatrix.needsUpdate = true;
canopyGroup.add(instCanopyLeaves);
// Cincin daun tepi yang bisa terkulai (refs.canopyEdge)
const canopyEdge = new THREE.Group();
canopyEdge.position.set(0, Y_CANOPY - 0.25, 0);
canopyGroup.add(canopyEdge);
refs.canopyEdge = canopyEdge;
const edgePivots = [];
const EDGE_COUNT = 24;
for (let i = 0; i < EDGE_COUNT; i++) {
const ang = (i / EDGE_COUNT) * Math.PI * 2;
const pivot = new THREE.Group();
pivot.position.set(Math.cos(ang) * (R_CANOPY - 0.25), 0, Math.sin(ang) * (R_CANOPY - 0.25));
pivot.rotation.y = -ang;
const frond = addMesh(
pivot,
new THREE.SphereGeometry(0.62, 14, 10),
matLeafEdge,
[0.35, -0.08, 0],
[0, 0, -0.18],
[1.25, 0.26, 0.85]
);
frond.castShadow = true;
canopyEdge.add(pivot);
edgePivots.push(pivot);
}
refs.canopyEdgePivots = edgePivots;
// Bayangan kanopi besar di bawah pohon
const bigShadow = contactShadow(8.4);
bigShadow.position.set(0, 0.065, -1.6);
gC.add(bigShadow);
// 3 tikar piknik warna-warni di depan pohon (z 1.2..2.2)
const matColors = ['#D95D39', '#4A6583', '#E09F3E'];
const matCoords = [
[-2.05, 0.075, 1.65, 0.14],
[-0.1, 0.075, 1.75, -0.08],
[1.95, 0.075, 1.55, 0.18]
];
for (let i = 0; i < 3; i++) {
const [mx, my, mz, mrot] = matCoords[i];
const mMat = makeMat('cloth', matColors[i]);
const trimMat = makeMat('cloth', '#F4F1EA');
addMesh(gC, roundedBox(1.55, 0.035, 1.15, 0.015, 2), mMat, [mx, my, mz], [0, mrot, 0]);
addMesh(gC, roundedBox(1.35, 0.04, 0.95, 0.015, 2), trimMat, [mx, my + 0.004, mz], [0, mrot, 0]);
// Keranjang piknik kecil di tikar 0 dan 2
if (i !== 1) {
addMesh(gC, roundedBox(0.34, 0.22, 0.24, 0.05, 2), matWoodBench, [mx + 0.38, my + 0.12, mz - 0.25], [0, mrot + 0.3, 0]);
}
}
// 4 figur NPC duduk piknik (pose duduk diatur langsung parts)
const picnicSpecs = [
{ pos: [-2.35, 0.09, 1.55], rotY: 0.55, shirt: '#5B8E7D', pants: '#3D4856', hair: '#2E221B' },
{ pos: [-1.72, 0.09, 1.82], rotY: -0.45, shirt: '#E09F3E', pants: '#4A6583', hair: '#4A3428' },
{ pos: [1.62, 0.09, 1.48], rotY: 0.62, shirt: '#7A6C9D', pants: '#3B424C', hair: '#3B281E' },
{ pos: [2.25, 0.09, 1.72], rotY: -0.52, shirt: '#C85A53', pants: '#4A6583', hair: '#251C16' }
];
refs.picnicNpcs = [];
for (let i = 0; i < picnicSpecs.length; i++) {
const sp = picnicSpecs[i];
const npc = makeHero({
shirtColor: sp.shirt,
pantsColor: sp.pants,
hairColor: sp.hair
});
npc.group.position.set(sp.pos[0], sp.pos[1], sp.pos[2]);
npc.group.rotation.y = sp.rotY;
// Pose duduk di atas tikar
if (npc.hips) npc.hips.position.y = 0.22;
if (npc.torso) npc.torso.rotation.x = 0.08;
if (npc.legL) {
npc.legL.rotation.x = -1.35;
npc.legL.rotation.z = -0.18;
}
if (npc.legR) {
npc.legR.rotation.x = -1.35;
npc.legR.rotation.z = 0.18;
}
if (npc.armL) {
npc.armL.rotation.x = -0.45;
npc.armL.rotation.z = 0.22;
}
if (npc.armR) {
npc.armR.rotation.x = -0.55;
npc.armR.rotation.z = -0.22;
}
gC.add(npc.group);
npcs.push(npc);
refs.picnicNpcs.push(npc);
}
// 2 gedung kantor latar kiri/kanan belakang (±7.5, 0, -6)
const bldgConfigs = [
{ x: -7.5, z: -6.2, w: 4.8, h: 7.4, d: 3.8, mat: matBldgCream },
{ x: 7.5, z: -6.0, w: 5.0, h: 8.2, d: 3.8, mat: matBldgBlue }
];
for (let b = 0; b < bldgConfigs.length; b++) {
const cfg = bldgConfigs[b];
const bGrp = new THREE.Group();
bGrp.position.set(cfg.x, 0, cfg.z);
gC.add(bGrp);
addMesh(bGrp, roundedBox(cfg.w, cfg.h, cfg.d, 0.16, 2), cfg.mat, [0, cfg.h * 0.5, 0]);
// List atap datar
addMesh(bGrp, roundedBox(cfg.w + 0.28, 0.26, cfg.d + 0.28, 0.08, 2), matMetalDark, [0, cfg.h + 0.1, 0]);
// Jendela-jendela kecil emissive pucat grid
const cols = 4;
const rows = 5;
const winGeo = roundedBox(0.55, 0.72, 0.08, 0.03, 1);
for (let r = 0; r < rows; r++) {
for (let c = 0; c < cols; c++) {
const wx = -cfg.w * 0.34 + (c / (cols - 1)) * (cfg.w * 0.68);
const wy = 1.4 + r * 1.15;
const wMesh = addMesh(bGrp, winGeo, matWinGlow, [wx, wy, cfg.d * 0.5 + 0.02]);
wMesh.castShadow = false;
}
}
const bShadow = contactShadow(cfg.w * 1.15);
bShadow.position.set(cfg.x, 0.02, cfg.z);
gC.add(bShadow);
}
// Menara jam kecil di (-4.6, 0, -4.5)
const clockTower = new THREE.Group();
clockTower.position.set(-4.6, 0, -4.5);
gC.add(clockTower);
addMesh(clockTower, roundedBox(0.75, 0.45, 0.75, 0.08, 2), matMetalDark, [0, 0.225, 0]);
addMesh(clockTower, new THREE.CylinderGeometry(0.16, 0.22, 3.2, 16), matMetalDark, [0, 1.8, 0]);
addMesh(clockTower, new THREE.CylinderGeometry(0.62, 0.62, 0.24, 24), matMetalDark, [0, 3.65, 0], [Math.PI / 2, 0, 0]);
addMesh(clockTower, new THREE.CylinderGeometry(0.52, 0.52, 0.26, 24), matClockFace, [0, 3.65, 0], [Math.PI / 2, 0, 0]);
// Jarum jam 12.00 (refs.clockHands)
const clockHands = new THREE.Group();
clockHands.position.set(0, 3.65, 0.14);
clockTower.add(clockHands);
refs.clockHands = clockHands;
const hourHand = addMesh(clockHands, roundedBox(0.05, 0.26, 0.03, 0.01, 1), matMetalDark, [0, 0.11, 0]);
const minHand = addMesh(clockHands, roundedBox(0.035, 0.36, 0.03, 0.01, 1), matMetalDark, [0, 0.16, 0.015]);
hourHand.castShadow = false;
minHand.castShadow = false;
// Bangku taman di (-3.2, 0, -0.5) & (3.3, 0, -0.4)
const parkBenchPos = [
[-3.3, 0, -0.5, 0.32],
[3.4, 0, -0.4, -0.35]
];
for (let i = 0; i < parkBenchPos.length; i++) {
const [bx, by, bz, brot] = parkBenchPos[i];
const bGrp = new THREE.Group();
bGrp.position.set(bx, by, bz);
bGrp.rotation.y = brot;
gC.add(bGrp);
addMesh(bGrp, roundedBox(1.5, 0.09, 0.48, 0.03, 2), matWoodBench, [0, 0.44, 0]);
addMesh(bGrp, roundedBox(1.5, 0.42, 0.08, 0.03, 2), matWoodBench, [0, 0.72, -0.2], [-0.14, 0, 0]);
addMesh(bGrp, roundedBox(0.1, 0.44, 0.42, 0.02, 1), matMetalDark, [-0.58, 0.22, 0]);
addMesh(bGrp, roundedBox(0.1, 0.44, 0.42, 0.02, 1), matMetalDark, [0.58, 0.22, 0]);
const sh = contactShadow(1.65);
sh.position.set(bx, 0.065, bz);
gC.add(sh);
}
// 2 lampu taman di Set C
const lampCPos = [
[-4.2, 0, 0.6],
[4.3, 0, 0.5]
];
for (let i = 0; i < lampCPos.length; i++) {
const [lx, ly, lz] = lampCPos[i];
addMesh(gC, new THREE.CylinderGeometry(0.18, 0.24, 0.22, 16), matMetalDark, [lx, 0.11, lz]);
addMesh(gC, new THREE.CylinderGeometry(0.06, 0.08, 2.75, 14), matMetalDark, [lx, 1.48, lz]);
const bulb = addMesh(gC, new THREE.SphereGeometry(0.24, 18, 14), matLampGlow, [lx, 2.95, lz]);
bulb.castShadow = false;
}
// Pot-pot semak & 3 pohon clay kecil pinggir plaza
const potCoords = [
[-4.9, 0.06, 2.2],
[4.9, 0.06, 2.1],
[-2.8, 0.06, -3.3],
[2.9, 0.06, -3.2]
];
for (let i = 0; i < potCoords.length; i++) {
const [px, py, pz] = potCoords[i];
addMesh(gC, new THREE.CylinderGeometry(0.36, 0.28, 0.42, 16), makeMat('wall', '#C97A57'), [px, py + 0.21, pz]);
addMesh(gC, new THREE.SphereGeometry(0.42, 16, 12), matLeafMid, [px, py + 0.55, pz], [0, 0, 0], [1.1, 0.85, 1.1]);
}
const smallTreeCoords = [
[-6.2, 0, -2.2, 0.85],
[6.1, 0, -2.0, 0.9],
[5.6, 0, 2.8, 0.78]
];
for (let i = 0; i < smallTreeCoords.length; i++) {
const [tx, ty, tz, sc] = smallTreeCoords[i];
const tGrp = new THREE.Group();
tGrp.position.set(tx, ty, tz);
tGrp.scale.setScalar(sc);
gC.add(tGrp);
addMesh(tGrp, new THREE.CylinderGeometry(0.16, 0.22, 1.6, 14), matBark, [0, 0.8, 0]);
addMesh(tGrp, new THREE.SphereGeometry(0.95, 18, 14), matLeafMid, [0, 2.1, 0], [0, 0, 0], [1.1, 0.9, 1.1]);
addMesh(tGrp, new THREE.SphereGeometry(0.68, 16, 12), matLeafEdge, [0.35, 2.45, 0.2]);
const sh = contactShadow(1.8 * sc);
sh.position.set(tx, 0.02, tz);
gC.add(sh);
}
// Semak & bunga kecil tersebar di pinggir plaza
const shrubCoords = [
[-5.5, 0, 0.4], [-5.2, 0, -1.2], [5.4, 0, -0.6], [5.1, 0, 1.3],
[-3.8, 0, -3.8], [3.9, 0, -3.7], [-6.4, 0, 1.8], [6.3, 0, -3.4]
];
for (let i = 0; i < shrubCoords.length; i++) {
const [sx, sy, sz] = shrubCoords[i];
addMesh(gC, new THREE.SphereGeometry(0.52, 14, 10), matLeafDark, [sx, 0.34, sz], [0, 0, 0], [1.2, 0.78, 1.1]);
}
const flowerGeoC = new THREE.SphereGeometry(0.075, 8, 6);
for (let i = 0; i < 42; i++) {
const side = i % 2 === 0 ? -1 : 1;
const fx = side * (4.8 + rng2() * 3.2);
const fz = -3.6 + rng2() * 6.8;
const fl = addMesh(gC, flowerGeoC, matFlowerCols[i % matFlowerCols.length], [fx, 0.08, fz]);
fl.castShadow = false;
}
// AWAN MENDUNG: 3 awan abu besar mulai di luar frame kiri atas
refs.stormClouds = [];
const stormStart = [
{ x: -13.5, y: 7.4, z: -2.4, s: 1.35 },
{ x: -16.2, y: 8.1, z: -1.1, s: 1.5 },
{ x: -19.0, y: 7.2, z: -2.9, s: 1.3 }
];
for (let i = 0; i < stormStart.length; i++) {
const sc = stormStart[i];
const cGrp = new THREE.Group();
cGrp.position.set(sc.x, sc.y, sc.z);
cGrp.scale.setScalar(sc.s);
gC.add(cGrp);
const puffs = [
[0, 0, 0, 1.55, 0.62, 1.15],
[-1.15, -0.1, 0.15, 1.15, 0.55, 0.95],
[1.2, -0.08, -0.1, 1.2, 0.58, 1.0],
[0.35, 0.32, 0.08, 1.1, 0.52, 0.9]
];
for (let p = 0; p < puffs.length; p++) {
const [px, py, pz, sx, sy, sz] = puffs[p];
const m = addMesh(cGrp, new THREE.SphereGeometry(1, 18, 14), matStorm, [px, py, pz], [0, 0, 0], [sx, sy, sz]);
m.castShadow = false;
m.receiveShadow = false;
}
refs.stormClouds.push(cGrp);
}
}
// =========================================================
// SET D — TAMAN SENJA (gD di x = 360)
// =========================================================
{
const matGrass = makeMat('floor', '#7E9A78');
const matPath = makeMat('floor', '#EAE3D5');
const matBenchWood = makeMat('wood', '#9C6B4E');
const matFenceWood = makeMat('wood', '#7D543C');
const matMetalD = makeMat('metal', '#343A40');
const matBarkD = makeMat('wood', '#684738');
const matTreeDeep = makeMat('organ', '#325E32');
const matTreeGold = makeMat('organ', '#8AB04B', { emissive: '#E5B24C', emissiveIntensity: 0.34 });
const matBushD = makeMat('organ', '#4E7D48');
const matHill1 = makeMat('organ', '#6B8767');
const matHill2 = makeMat('organ', '#5A7558');
const matSunsetSun = makeMat('organ', '#FF944D', { emissive: '#FF7B29', emissiveIntensity: 0.95 });
const matLanternD = makeMat('organ', '#FFE89E', { emissive: '#FFD166', emissiveIntensity: 0.85 });
const flowerMatsD = ['#F2B84B', '#E86F52', '#F4F1EA', '#D97B93', '#8AB6D6'].map((c) => makeMat('organ', c));
// Hamparan rumput sage dua sisi + setapak krem 28x8
addMesh(gD, roundedBox(34, 0.3, 22, 0.08, 2), matGrass, [0, -0.15, -2]);
addMesh(gD, roundedBox(28, 0.06, 8, 0.03, 2), matPath, [0, 0.03, 0.5]);
// Bangku kayu di (0, 0, 0) menghadap +Z (dudukan y = 0.46)
const benchD = new THREE.Group();
benchD.position.set(0, 0, 0);
gD.add(benchD);
addMesh(benchD, roundedBox(1.75, 0.09, 0.54, 0.03, 2), matBenchWood, [0, 0.415, 0]);
addMesh(benchD, roundedBox(1.75, 0.46, 0.09, 0.03, 2), matBenchWood, [0, 0.74, -0.23], [-0.12, 0, 0]);
addMesh(benchD, roundedBox(0.11, 0.42, 0.48, 0.02, 1), matMetalD, [-0.68, 0.21, 0]);
addMesh(benchD, roundedBox(0.11, 0.42, 0.48, 0.02, 1), matMetalD, [0.68, 0.21, 0]);
addMesh(benchD, roundedBox(0.09, 0.22, 0.5, 0.02, 1), matMetalD, [-0.74, 0.54, 0]);
addMesh(benchD, roundedBox(0.09, 0.22, 0.5, 0.02, 1), matMetalD, [0.74, 0.54, 0]);
const benchShadowD = contactShadow(1.95);
benchShadowD.position.set(0, 0.065, 0);
gD.add(benchShadowD);
// Pohon hero kanan (2.5, 0, -1.3) kanopi hijau tua + tepi daun emissive emas tipis
const heroTree = new THREE.Group();
heroTree.position.set(2.5, 0, -1.3);
gD.add(heroTree);
refs.heroTree = heroTree;
addMesh(heroTree, new THREE.CylinderGeometry(0.26, 0.36, 2.35, 18), matBarkD, [0, 1.175, 0]);
addMesh(heroTree, new THREE.SphereGeometry(1.55, 24, 18), matTreeDeep, [0, 2.85, 0], [0, 0, 0], [1.12, 0.92, 1.08]);
addMesh(heroTree, new THREE.SphereGeometry(1.12, 20, 14), matTreeDeep, [-0.75, 2.55, 0.35], [0, 0, 0], [1.05, 0.88, 1.0]);
// Tepi daun emissive emas tipis menghadap cahaya senja
addMesh(heroTree, new THREE.SphereGeometry(1.05, 20, 14), matTreeGold, [-0.55, 3.15, 0.25], [0, 0, 0], [1.08, 0.84, 1.02]);
addMesh(heroTree, new THREE.SphereGeometry(0.82, 18, 12), matTreeGold, [0.68, 2.95, 0.4], [0, 0, 0], [1.0, 0.82, 0.95]);
const treeShadowD = contactShadow(3.2);
treeShadowD.position.set(2.5, 0.065, -1.3);
gD.add(treeShadowD);
// 8 semak
const bushesD = [
[-3.2, 0, -1.5, 1.15], [-2.2, 0, -1.8, 0.92], [1.3, 0, -2.0, 0.88], [3.9, 0, -1.6, 1.1],
[-4.3, 0, 1.9, 1.0], [4.2, 0, 2.1, 1.05], [-5.4, 0, -0.8, 1.2], [5.3, 0, -0.5, 1.15]
];
for (let i = 0; i < bushesD.length; i++) {
const [bx, by, bz, bs] = bushesD[i];
addMesh(gD, new THREE.SphereGeometry(0.55 * bs, 16, 12), matBushD, [bx, 0.34 * bs, bz], [0, 0, 0], [1.22, 0.78, 1.08]);
}
// ±60 bunga kecil warna-warni instanced PRNG
const flowerGeoD = new THREE.SphereGeometry(0.075, 8, 6);
const perColor = 12;
const dummyD = new THREE.Object3D();
for (let c = 0; c < flowerMatsD.length; c++) {
const instFl = new THREE.InstancedMesh(flowerGeoD, flowerMatsD[c], perColor);
instFl.castShadow = false;
for (let k = 0; k < perColor; k++) {
const fx = (rng2() - 0.5) * 11.5;
const fz = rng2() < 0.55 ? -1.1 - rng2() * 1.4 : 2.3 + rng2() * 1.6;
dummyD.position.set(fx, 0.08, fz);
const sc = 0.85 + rng2() * 0.55;
dummyD.scale.set(sc, sc, sc);
dummyD.updateMatrix();
instFl.setMatrixAt(k, dummyD.matrix);
}
instFl.instanceMatrix.needsUpdate = true;
gD.add(instFl);
}
// 3 pot semak
const potsD = [
[-1.45, 0.06, -0.15],
[1.45, 0.06, -0.15],
[-3.1, 0.06, 2.2]
];
for (let i = 0; i < potsD.length; i++) {
const [px, py, pz] = potsD[i];
addMesh(gD, new THREE.CylinderGeometry(0.32, 0.25, 0.38, 16), makeMat('wall', '#C97A57'), [px, py + 0.19, pz]);
addMesh(gD, new THREE.SphereGeometry(0.38, 14, 10), matBushD, [px, py + 0.48, pz], [0, 0, 0], [1.08, 0.86, 1.08]);
}
// 2 lampu taman menyala
const lampsD = [
[-2.55, 0, -0.45],
[3.85, 0, 0.35]
];
for (let i = 0; i < lampsD.length; i++) {
const [lx, ly, lz] = lampsD[i];
addMesh(gD, new THREE.CylinderGeometry(0.16, 0.22, 0.2, 16), matMetalD, [lx, 0.1, lz]);
addMesh(gD, new THREE.CylinderGeometry(0.055, 0.075, 2.55, 14), matMetalD, [lx, 1.38, lz]);
const glow = addMesh(gD, new THREE.SphereGeometry(0.23, 18, 14), matLanternD, [lx, 2.74, lz]);
glow.castShadow = false;
}
// Pagar kayu belakang z = -2.6
const fenceGroup = new THREE.Group();
fenceGroup.position.set(0, 0, -2.6);
gD.add(fenceGroup);
addMesh(fenceGroup, roundedBox(18, 0.09, 0.08, 0.02, 1), matFenceWood, [0, 0.42, 0]);
addMesh(fenceGroup, roundedBox(18, 0.09, 0.08, 0.02, 1), matFenceWood, [0, 0.82, 0]);
for (let px = -8.5; px <= 8.5; px += 1.0) {
addMesh(fenceGroup, roundedBox(0.14, 1.05, 0.14, 0.03, 1), matFenceWood, [px, 0.525, 0]);
}
// 3 bukit backdrop pipih hijau redam di z = -9..-13
const hills = [
{ x: -6.2, y: 1.1, z: -10.5, rx: 6.5, ry: 2.3, rz: 1.4, mat: matHill1 },
{ x: 1.5, y: 1.4, z: -12.2, rx: 8.2, ry: 2.9, rz: 1.6, mat: matHill2 },
{ x: 7.4, y: 1.0, z: -9.8, rx: 5.8, ry: 2.1, rz: 1.3, mat: matHill1 }
];
for (let i = 0; i < hills.length; i++) {
const h = hills[i];
const hm = addMesh(gD, new THREE.SphereGeometry(1, 24, 16), h.mat, [h.x, h.y - 0.5, h.z], [0, 0, 0], [h.rx, h.ry, h.rz]);
hm.castShadow = false;
}
// Matahari rendah bola emissive oranye di (-5.5, 2.2, -10)
const sunsetSun = addMesh(gD, new THREE.SphereGeometry(1.35, 24, 18), matSunsetSun, [-5.5, 2.2, -10]);
sunsetSun.castShadow = false;
sunsetSun.receiveShadow = false;
// ELANG BESAR: builder elang dari Bagian 1, posisi awal sembunyi jauh (-9, 6, -7)
const eagleBuilt =
typeof makeEagle === 'function'
? makeEagle()
: typeof buildEagle === 'function'
? buildEagle()
: refs.eagle || null;
const eagleObj = eagleBuilt && eagleBuilt.group ? eagleBuilt.group : eagleBuilt;
if (eagleObj) {
eagleObj.position.set(-9, 6, -7);
gD.add(eagleObj);
refs.eagle = eagleObj;
if (eagleBuilt.wingL) refs.eagleWingL = eagleBuilt.wingL;
if (eagleBuilt.wingR) refs.eagleWingR = eagleBuilt.wingR;
}
}
// =========================================================
// FISIKA PROPERTI (fungsi murni deterministik dari t)
// =========================================================
// --- P1: 5 BOLA MATAHARI JATUH KE TABUNG SET A ---
{
const G_ACC = 9.81;
const BALL_R = 0.11;
const Y_START = 3.3;
const TUBE_X = 1.15;
const TUBE_Z = 0.35;
const TUBE_RIM_Y = 0.85;
const TUBE_BASE_Y = 0.14;
const START_TIMES = [2.2, 4.7, 5.6, 6.5, 7.4];
const RESTITUTION = 0.3;
const matSunBall = makeMat('organ', '#FFD54F', { emissive: '#FFB300', emissiveIntensity: 0.9 });
const sunBallGeo = new THREE.SphereGeometry(BALL_R, 18, 14);
refs.sunBalls = [];
for (let i = 0; i < 5; i++) {
const sb = addMesh(gA, sunBallGeo, matSunBall, [TUBE_X, Y_START, TUBE_Z]);
sb.castShadow = false;
sb.visible = false;
refs.sunBalls.push(sb);
}
// Silinder isi emissive di dalam tabung Set A (naik 20% per bola)
const matTubeFill = makeMat('organ', '#FFE082', { emissive: '#FFA000', emissiveIntensity: 0.85 });
const fillGeo = new THREE.CylinderGeometry(0.145, 0.145, 0.68, 20);
fillGeo.translate(0, 0.34, 0);
const tubeFillMesh = addMesh(gA, fillGeo, matTubeFill, [TUBE_X, TUBE_BASE_Y, TUBE_Z], [0, 0, 0], [1, 0.001, 1]);
tubeFillMesh.castShadow = false;
refs.tubeFill = tubeFillMesh;
// Prahitung tinggi tumpuk tiap bola di dasar tabung
const stackY = [0, 1, 2, 3, 4].map((idx) => TUBE_BASE_Y + BALL_R + idx * (BALL_R * 1.15));
refs.sunBallPos = function (i, t) {
const t0 = START_TIMES[i] || 2.2;
const yRest = stackY[i] || TUBE_BASE_Y + BALL_R;
const dropH = Y_START - yRest; // ~3.05 m (2.48 m hingga mulut tabung 0.85)
const tFallPhys = Math.sqrt((2 * dropH) / G_ACC); // ~0.788 s ke dasar, 0.713 s ke mulut 0.85
const vImpact = G_ACC * tFallPhys;
const vBounce = vImpact * RESTITUTION;
const tBounceDur = (2 * vBounce) / G_ACC;
// Bola 0: SLOW-MOTION visual terbentang 2.2 -> 4.6 (2.4 detik)
let dt;
if (i === 0) {
const slowSpan = 2.4;
const physSpan = tFallPhys + tBounceDur;
if (t <= t0) {
dt = -1;
} else if (t < t0 + slowSpan) {
dt = ((t - t0) / slowSpan) * physSpan;
} else {
dt = physSpan + (t - (t0 + slowSpan));
}
} else {
dt = t - t0;
}
if (dt < 0) {
return new THREE.Vector3(TUBE_X, Y_START, TUBE_Z);
}
if (dt < tFallPhys) {
const y = Y_START - 0.5 * G_ACC * dt * dt;
return new THREE.Vector3(TUBE_X, y, TUBE_Z);
}
const tb = dt - tFallPhys;
if (tb < tBounceDur) {
const y = yRest + vBounce * tb - 0.5 * G_ACC * tb * tb;
return new THREE.Vector3(TUBE_X, Math.max(yRest, y), TUBE_Z);
}
return new THREE.Vector3(TUBE_X, yRest, TUBE_Z);
};
refs.tubeFillLevel = function (t) {
let level = 0;
for (let i = 0; i < 5; i++) {
const t0 = START_TIMES[i];
const tArrive = i === 0 ? 4.45 : t0 + 0.713;
const contrib = clamp((t - tArrive) / 0.22, 0, 1) * 0.2;
level += contrib;
}
return clamp(level, 0, 1);
};
}
// --- P2: DAUN JATUH RUMAH KACA (Set B mulai t = 25.6) ---
{
const matFallLeafB = makeMat('organ', '#6AA84F');
const leafGeoB = new THREE.SphereGeometry(0.28, 16, 12);
leafGeoB.scale(1.45, 0.14, 0.9);
const fallingLeafB = addMesh(gB, leafGeoB, matFallLeafB, [0.4, 3.0, 0.5]);
fallingLeafB.castShadow = true;
refs.fallingLeaf = fallingLeafB;
const T_START_B = 25.6;
const Y0_B = 3.0;
const Y_FLOOR_B = 0.08;
const V_TERM_B = 1.1; // m/detik
refs.fallingLeafPos = function (t) {
const dt = Math.max(0, t - T_START_B);
// Transisi mulus ke kecepatan terminal 1.1 m/s
const tauB = V_TERM_B / 9.81;
const drop = V_TERM_B * (dt - tauB * (1 - Math.exp(-dt / tauB)));
const rawY = Y0_B - drop;
const landed = rawY <= Y_FLOOR_B;
const y = landed ? Y_FLOOR_B : rawY;
const activeFactor = landed ? 0 : 1;
const sway = Math.sin(dt * 3.2) * 0.34 * activeFactor;
const x = 0.4 + sway;
const z = 0.5 + Math.cos(dt * 2.1) * 0.14 * activeFactor;
const rotZ = landed ? 0.05 : Math.cos(dt * 3.2) * 0.48;
return {
pos: new THREE.Vector3(x, y, z),
rotZ
};
};
}
// --- P3: 12 DAUN GUGUR KANOPI (Set C bergiliran 30.0 - 42.0) ---
{
const matCanopyDrop = makeMat('organ', '#7BA852');
const dropLeafGeo = new THREE.SphereGeometry(0.14, 10, 8);
dropLeafGeo.scale(1.35, 0.16, 0.85);
const COUNT_DROP = 12;
const instDrop = new THREE.InstancedMesh(dropLeafGeo, matCanopyDrop, COUNT_DROP);
instDrop.castShadow = true;
instDrop.receiveShadow = true;
gC.add(instDrop);
refs.canopyLeavesFall = instDrop;
const V_TERM_C = 1.6; // m/detik
const Y0_C = 4.05;
const Y_GROUND_C = 0.075;
const leafSeeds = [];
for (let i = 0; i < COUNT_DROP; i++) {
const ang = (i / COUNT_DROP) * Math.PI * 2 + 0.25;
const rad = 3.25 + (i % 3) * 0.26;
leafSeeds.push({
t0: 30.0 + i * 0.92,
x0: Math.cos(ang) * rad,
z0: -1.6 + Math.sin(ang) * rad,
phase: rng2() * Math.PI * 2,
freq: 2.8 + rng2() * 1.4
});
}
const _dummyDrop = new THREE.Object3D();
refs.canopyLeafMatrix = function (i, t) {
const s = leafSeeds[i];
if (!s || t < s.t0) {
_dummyDrop.position.set(s ? s.x0 : 0, Y0_C, s ? s.z0 : -1.6);
_dummyDrop.scale.setScalar(0.0001);
_dummyDrop.updateMatrix();
return _dummyDrop.matrix;
}
const dt = t - s.t0;
const tauC = V_TERM_C / 9.81;
const drop = V_TERM_C * (dt - tauC * (1 - Math.exp(-dt / tauC)));
const rawY = Y0_C - drop;
const landed = rawY <= Y_GROUND_C;
const y = landed ? Y_GROUND_C : rawY;
const swayAmt = landed ? 0 : 0.28;
const x = s.x0 + Math.sin(dt * s.freq + s.phase) * swayAmt;
const z = s.z0 + Math.cos(dt * (s.freq * 0.8) + s.phase) * (swayAmt * 0.75);
_dummyDrop.position.set(x, y, z);
if (landed) {
_dummyDrop.rotation.set(0, s.phase, 0.04);
} else {
_dummyDrop.rotation.set(
Math.sin(dt * 2.5 + s.phase) * 0.4,
dt * 1.6 + s.phase,
Math.cos(dt * s.freq + s.phase) * 0.55
);
}
_dummyDrop.scale.setScalar(1);
_dummyDrop.updateMatrix();
return _dummyDrop.matrix;
};
}
window.__physicsReport = {
sunBallFallTime: 0.713,
sunBallImpact: 6.99,
leafTerminal: 1.1,
canopyArea: Math.PI * 3.91 * 3.91,
canopyLeafTerminal: 1.6
};
// __PART3__
const ACTIONS = [
[0.00, () => {
hero.setExpression('happy', { duration: 0.01 });
hero.setPose({
upper: { x: -0.55 },
hipL: { x: -0.25 },
hipR: { x: -0.25 },
kneeL: { x: 0.18 },
kneeR: { x: 0.18 },
shoulderL: { x: -0.5, z: 0.55 },
shoulderR: { x: -0.5, z: -0.55 },
elbowL: { x: -0.4 },
elbowR: { x: -0.4 },
head: { x: 0.18 }
});
}],
[7.57, () => {
hero.setExpression('surprised', { duration: 0.3 });
hero.setPose({
upper: { x: -0.08 },
head: { x: -0.05 },
shoulderL: { x: -0.9, z: 0.3 },
shoulderR: { x: -0.9, z: -0.3 }
}, { omega: 18, zeta: 0.45 });
}],
[9.50, () => {
hero.setExpression('worried', { duration: 0.4 });
}],
[11.00, () => {
hero.teleport(-0.55, 0, 0.85);
hero.setPose({
upper: { x: 0, y: 0, z: 0 },
hipL: { x: 0, z: 0 },
hipR: { x: 0, z: 0 },
kneeL: { x: 0 },
kneeR: { x: 0 },
shoulderL: { x: 0, z: 0 },
shoulderR: { x: 0, z: 0 },
elbowL: { x: 0 },
elbowR: { x: 0 },
head: { x: 0, y: 0, z: 0 }
});
hero.faceTo({ x: -1.25, z: 0.25 });
}],
[11.90, () => {
hero.pickUp(banana, 0.5);
hero.setExpression('normal', { duration: 0.4 });
}],
[13.60, () => {
hero.putDown();
}],
[13.90, () => {
hero.walkTo({ x: 2.6, z: 0.9 }, { speed: 0.95 });
}],
[15.10, () => {
hero.teleport(120 - 2.9, 0, 0.9);
hero.faceTo({ x: 120, z: 0.9 });
hero.walkTo({ x: 120 - 0.35, z: 0.9 }, { speed: 0.9 });
hero.setExpression('happy', { duration: 0.4 });
}],
[17.90, () => {
hero.faceTo({ x: 120 - 0.9, z: -3.1 });
hero.setPose({
shoulderR: { x: -2.2, z: -0.2 },
head: { x: -0.25 }
});
}],
[20.30, () => {
hero.setPose({
shoulderR: { x: 0, z: 0 },
head: { x: 0 }
});
hero.walkTo({ x: 120 + 1.45, z: 0.75 }, { speed: 0.9 });
}],
[22.60, () => {
hero.faceTo({ x: 120 + 2.3, z: -1.2 });
hero.setPose({
head: { x: -0.42 },
shoulderL: { x: -1.4, z: 0.4 }
});
}],
[23.07, () => {
hero.setExpression('worried', { duration: 0.4 });
}],
[25.40, () => {
hero.setPose({
head: { x: 0 },
shoulderL: { x: 0, z: 0 }
});
hero.walkTo({ x: 120 + 2.9, z: 0.9 }, { speed: 0.95 });
}],
[28.38, () => {
hero.teleport(240 - 3.4, 0, 1.4);
hero.faceTo({ x: 240, z: 1.4 });
hero.walkTo({ x: 240 - 0.8, z: 1.7 }, { speed: 0.9 });
hero.setExpression('surprised', { duration: 0.35 });
hero.setPose({ head: { x: -0.4 } });
}],
[31.60, () => {
hero.faceTo({ x: 240 - 0.8, z: 6 });
hero.teleport(null, 0.12, null);
hero.setPose({
hipL: { x: -1.5 },
hipR: { x: -1.5 },
kneeL: { x: 1.5 },
kneeR: { x: 1.5 },
upper: { x: 0.06 },
head: { x: 0 }
});
hero.setExpression('happy', { duration: 0.4 });
}],
[39.40, () => {
hero.setExpression('worried', { duration: 0.45 });
hero.setPose({
upper: { x: 0.22 },
head: { x: 0.28 },
shoulderL: { x: -0.35, z: 0.25 },
shoulderR: { x: -0.35, z: -0.25 }
});
}],
[41.60, () => {
hero.teleport(null, 0, null);
hero.setPose({
hipL: { x: 0 },
hipR: { x: 0 },
kneeL: { x: 0 },
kneeR: { x: 0 },
upper: { x: 0 },
head: { x: 0 },
shoulderL: { x: 0, z: 0 },
shoulderR: { x: 0, z: 0 }
});
hero.walkTo({ x: 240 + 3.0, z: 1.2 }, { speed: 0.95 });
}],
[43.00, () => {
hero.teleport(360, 0.46, 0.05);
hero.faceTo({ x: 360, z: 6 });
hero.setPose({
hipL: { x: -1.5 },
hipR: { x: -1.5 },
kneeL: { x: 1.5 },
kneeR: { x: 1.5 },
upper: { x: 0.04 },
shoulderL: { x: -0.45, z: 0.3 },
shoulderR: { x: -0.45, z: -0.3 },
head: { x: 0 }
});
hero.setExpression('normal', { duration: 0.4 });
}],
[46.40, () => {
hero.setExpression('happy', { duration: 0.4 });
}],
[53.60, () => {
hero.teleport(null, 0, 0.55);
hero.setPose({
hipL: { x: 0 },
hipR: { x: 0 },
kneeL: { x: 0 },
kneeR: { x: 0 },
upper: { x: 0 },
shoulderL: { x: 0, z: 0 },
shoulderR: { x: 0, z: 0 },
head: { x: 0 }
});
}],
[54.09, () => {
hero.setExpression('surprised', { duration: 0.3 });
hero.setPose({
shoulderR: { x: -2.9, z: -0.15 },
head: { x: -0.45 },
upper: { x: -0.08 }
});
}],
[56.20, () => {
hero.setExpression('happy', { duration: 0.4 });
hero.setPose({
shoulderR: { x: -2.6, z: -0.5 },
shoulderL: { x: -0.4, z: 0.5 },
head: { x: -0.3 },
upper: { x: 0 }
});
}]
];
function advanceSim(t) {
if (t < simT - 1e-4) {
resetSim();
}
const step = 1 / 30;
while (simT + step <= t + 1e-6) {
simT += step;
while (firedIdx < ACTIONS.length && ACTIONS[firedIdx][0] <= simT + 1e-6) {
ACTIONS[firedIdx][1]();
firedIdx++;
}
hero.update(simT);
for (let i = 0; i < npcs.length; i++) {
npcs[i].update(simT);
}
}
}
function showCard(id, t0, t1, t) {
const el = document.getElementById(id);
if (!el) return;
if (t < t0 || t > t1) {
el.style.opacity = '0';
el.style.transform = 'translateY(-6px) scale(0.7)';
return;
}
const fadeIn = ss(t0, t0 + 0.28, t);
const fadeOut = 1 - ss(t1 - 0.25, t1, t);
const op = Math.min(fadeIn, fadeOut);
const p = clamp((t - t0) / 0.28, 0, 1);
const sc = p < 0.7 ? lerp(0.7, 1.04, p / 0.7) : lerp(1.04, 1.0, (p - 0.7) / 0.3);
el.style.opacity = op.toFixed(3);
el.style.transform = `translateY(${((1 - fadeIn) * -8).toFixed(1)}px) scale(${sc.toFixed(3)})`;
}
function smootherstep(e0, e1, x) {
const u = clamp((x - e0) / (e1 - e0), 0, 1);
return u * u * u * (u * (u * 6 - 15) + 10);
}
const CAM_SEGS = [
[0.0, 2.2, [2.3, 1.85, 6.1], [1.55, 1.4, 4.8], [-0.15, 0.72, 0], [-0.1, 0.7, 0.05], 42, 42],
[2.2, 4.6, [1.55, 1.4, 4.8], [1.45, 1.05, 3.6], [-0.1, 0.7, 0.05], [1.15, 0.85, 0.35], 42, 42],
[4.6, 7.6, [1.45, 1.05, 3.3], [0.55, 1.15, 3.6], [1.15, 0.85, 0.35], [0.45, 0.82, 0.2], 42, 42],
[7.6, 10.0, [0.9, 1.35, 4.9], [-0.7, 1.4, 4.5], [0.2, 0.95, 0.1], [-0.35, 0.98, 0.15], 42, 40],
[10.0, 12.4, [-0.7, 1.4, 4.5], [-1.9, 1.5, 4.7], [-0.35, 0.98, 0.15], [-0.8, 0.95, 0.3], 40, 42],
[12.4, 14.2, [-1.9, 1.5, 4.7], [2.4, 1.4, 4.6], [-0.8, 0.95, 0.3], [1.6, 0.95, 0.7], 42, 42],
[14.2, 15.1, [2.4, 1.4, 4.2], [116.8, 1.65, 5.2], [1.6, 0.95, 0.7], [119.2, 1.05, 0.4], 42, 58],
[15.1, 17.6, [116.8, 1.65, 5.2], [119.4, 1.55, 5.4], [119.2, 1.05, 0.4], [119.6, 1.05, 0.2], 42, 42],
[17.6, 20.4, [119.4, 1.55, 5.4], [117.9, 1.5, 4.4], [119.6, 1.05, 0.2], [119.5, 1.1, -0.6], 42, 40],
[20.4, 23.1, [118.6, 1.5, 4.6], [121.4, 1.55, 5.0], [119.45, 1.15, -0.7], [121.7, 1.15, -0.3], 40, 42],
[23.1, 25.6, [121.6, 1.52, 4.6], [122.2, 1.72, 6.4], [121.8, 1.15, -0.3], [122.1, 1.28, -0.8], 42, 30],
[25.6, 27.2, [122.2, 1.72, 6.4], [122.5, 1.15, 4.3], [122.1, 1.28, -0.8], [122.3, 0.75, -0.5], 30, 42],
[27.2, 28.4, [122.5, 1.15, 4.3], [236.5, 1.35, 6.8], [122.3, 0.75, -0.5], [239.6, 2.1, 0.2], 42, 56],
[28.4, 31.0, [236.5, 1.35, 7.4], [238.4, 3.1, 9.8], [239.6, 2.0, 0.2], [239.7, 2.0, -0.5], 42, 42],
[31.0, 33.4, [238.4, 3.1, 9.8], [238.9, 2.5, 7.6], [239.7, 2.0, -0.5], [239.4, 1.05, 1.2], 42, 42],
[33.4, 36.4, [238.9, 2.5, 7.6], [240.4, 1.8, 6.2], [239.4, 1.05, 1.2], [239.5, 0.92, 1.5], 42, 42],
[36.4, 39.4, [240.6, 1.75, 5.5], [238.6, 2.45, 7.2], [239.5, 0.92, 1.5], [239.2, 2.35, -0.6], 42, 44],
[39.4, 41.6, [238.6, 2.45, 7.2], [239.2, 1.25, 4.4], [239.2, 2.35, -0.6], [239.2, 0.78, 1.6], 44, 40],
[41.6, 43.0, [239.2, 1.25, 4.4], [358.8, 2.8, 6.6], [239.2, 0.78, 1.6], [360.0, 1.2, 0.1], 40, 54],
[43.0, 46.0, [358.8, 2.8, 6.6], [359.6, 1.38, 4.5], [360.0, 1.2, 0.1], [360.0, 0.95, 0.05], 42, 42],
[46.0, 48.9, [359.6, 1.38, 4.5], [359.85, 1.32, 2.85], [360.0, 0.95, 0.05], [360.0, 1.12, 0.05], 42, 38],
[48.9, 51.8, [359.85, 1.32, 2.85], [360.75, 1.36, 3.3], [360.0, 1.12, 0.05], [360.0, 1.06, 0.05], 38, 40],
[51.8, 54.1, [360.75, 1.36, 3.3], [359.35, 1.32, 4.2], [360.0, 1.06, 0.05], [360.0, 0.98, 0.45], 40, 42],
[54.1, 56.4, [359.35, 1.32, 4.2], [359.5, 1.48, 5.1], [360.0, 0.98, 0.45], [360.6, 1.75, 0.9], 42, 43],
[56.4, 59.5, [359.5, 1.48, 5.6], [360.1, 1.55, 5.9], [360.3, 1.62, 0.7], [360.25, 1.58, 0.6], 43, 42]
];
const _dummy = new THREE.Object3D();
function applyFrame(t) {
t = clamp(t, 0, TOTAL);
advanceSim(t);
if (refs.sunBalls && refs.sunBallPos) {
for (let i = 0; i < refs.sunBalls.length; i++) {
const p = refs.sunBallPos(i, t);
if (p && refs.sunBalls[i]) {
refs.sunBalls[i].position.set(p.x, p.y, p.z);
if (typeof p.visible === 'boolean') refs.sunBalls[i].visible = p.visible;
}
}
}
if (refs.tubeFill && refs.tubeFillLevel) {
const lvl = clamp(refs.tubeFillLevel(t), 0.001, 1);
refs.tubeFill.scale.y = lvl;
}
if (refs.cloudsA) {
for (let i = 0; i < refs.cloudsA.length; i++) {
const c = refs.cloudsA[i];
const baseX = c.userData.baseX !== undefined ? c.userData.baseX : (c.userData.baseX = c.position.x);
const span = 26;
c.position.x = ((baseX + t * 0.12 + 13) % span) - 13;
}
}
if (refs.gaugeNeedle) {
const gU = ss(23.07, 24.2, t);
const jitter = t > 24.2 ? Math.sin(t * 21) * 0.025 : 0;
refs.gaugeNeedle.rotation.z = lerp(0.9, -1.15, gU) + jitter;
}
if (refs.fallingLeaf && refs.fallingLeafPos) {
const lp = refs.fallingLeafPos(t);
const landT = refs.fallingLeafLandT || 27.1;
const vis = t >= 25.6 && t <= landT + 2.0;
refs.fallingLeaf.visible = vis;
if (vis && lp) {
refs.fallingLeaf.position.set(lp.x, lp.y, lp.z);
if (lp.rx !== undefined) refs.fallingLeaf.rotation.set(lp.rx, lp.ry || 0, lp.rz || 0);
}
}
if (refs.stormClouds) {
const scU = ss(36.4, 41.0, t);
for (let i = 0; i < refs.stormClouds.length; i++) {
const sc = refs.stormClouds[i];
const off = sc.userData.offX !== undefined ? sc.userData.offX : (sc.userData.offX = sc.position.x + 14);
sc.position.x = lerp(-14, -2, scU) + off;
}
}
const droopU = ss(38.5, 41.5, t);
if (refs.canopyEdge) {
refs.canopyEdge.rotation.x = lerp(0, 0.38, droopU);
}
if (refs.cape) {
refs.cape.rotation.x = lerp(0.06, 0.36, droopU) + Math.sin(t * 2.4) * 0.02;
}
if (refs.canopyLeavesFall && refs.canopyLeavesFall.mesh) {
const inst = refs.canopyLeavesFall.mesh;
const items = refs.canopyLeavesFall.items || [];
for (let i = 0; i < items.length; i++) {
const it = items[i];
const cycle = (t * it.speed + it.phase) % 1;
const y = lerp(4.1, 0.05, cycle);
const sway = Math.sin(t * 2.2 + it.phase * 6.28) * 0.35;
_dummy.position.set(it.x + sway, y, it.z + Math.cos(t * 1.9 + i) * 0.25);
_dummy.rotation.set(cycle * 5, i + t * 1.4, Math.sin(t * 3 + i) * 0.6);
_dummy.scale.setScalar(it.scale || 1);
_dummy.updateMatrix();
inst.setMatrixAt(i, _dummy.matrix);
}
inst.instanceMatrix.needsUpdate = true;
}
if (refs.clockHands) {
if (refs.clockHands.hour) refs.clockHands.hour.rotation.z = 0;
if (refs.clockHands.minute) refs.clockHands.minute.rotation.z = 0;
}
if (refs.eagle) {
if (t < 54.8) {
refs.eagle.visible = false;
refs.eagle.position.set(-9, 6, -7);
} else {
refs.eagle.visible = true;
let ex = -9, ey = 6, ez = -7, bank = 0, yaw = 0.6;
if (t <= 56.8) {
const u = smootherstep(54.8, 56.8, t);
ex = lerp(-9, 1.7, u);
ey = lerp(6.0, 2.95, u) - Math.sin(u * Math.PI) * 0.45;
ez = lerp(-7.0, 2.1, u);
bank = Math.sin(u * Math.PI) * -0.42;
yaw = lerp(0.85, 0.15, u);
} else if (t <= 58.8) {
const u = smootherstep(56.8, 58.8, t);
ex = lerp(1.7, 0.55, u);
ey = lerp(2.95, 2.38, u);
ez = lerp(2.1, 1.5, u);
bank = lerp(-0.22, 0.12, u);
yaw = lerp(0.15, -0.35, u);
} else {
const u = clamp((t - 58.8) / 0.7, 0, 1);
ex = 0.55 + Math.sin(u * Math.PI * 0.5) * 0.14;
ey = 2.38 + Math.sin(t * 1.6) * 0.06;
ez = 1.5 + Math.cos(u * Math.PI * 0.5) * 0.10;
bank = 0.12 + Math.sin(t * 2.0) * 0.04;
yaw = -0.35;
}
refs.eagle.position.set(ex, ey, ez);
refs.eagle.rotation.set(0.08, yaw, bank);
const glide = ss(56.8, 57.1, t) * (1 - ss(58.0, 58.3, t));
const amp = lerp(0.55, 0.07, glide);
const flap = Math.sin(t * 7.0) * amp;
if (refs.eagleWingL) refs.eagleWingL.rotation.z = flap;
if (refs.eagleWingR) refs.eagleWingR.rotation.z = -flap;
}
}
if (refs.picnicNpcs) {
for (let i = 0; i < refs.picnicNpcs.length; i++) {
const pn = refs.picnicNpcs[i];
if (pn.group) {
pn.group.position.y = Math.sin(t * 2.1 + i * 1.7) * 0.015;
}
if (pn.armR) {
const wave = ss(32.0 + i * 2.2, 32.5 + i * 2.2, t) * (1 - ss(34.0 + i * 2.2, 34.6 + i * 2.2, t));
pn.armR.rotation.x = lerp(-0.3, -1.9, wave) + Math.sin(t * 5 + i) * 0.12 * wave;
}
}
}
showCard('card-hook', -1.0, 7.2, t);
showCard('card-pisang', 7.57, 14.6, t);
showCard('card-butuh', 15.12, 18.7, t);
showCard('card-kulit', 18.8, 22.9, t);
showCard('card-efisien', 23.07, 28.2, t);
showCard('card-kanopi', 28.38, 36.2, t);
const kanopiNum = document.getElementById('kanopi-num');
if (kanopiNum) {
kanopiNum.textContent = String(Math.round(48 * ss(28.6, 31.5, t)));
}
showCard('card-jamberjemur', 36.4, 42.8, t);
showCard('card-berkesan', 42.97, 48.7, t);
showCard('card-tanya', 48.92, 53.9, t);
showCard('card-tease', 54.09, 59.5, t);
const seriesEl = document.getElementById('card-series');
if (seriesEl) {
seriesEl.style.opacity = t >= 54.09 ? '0' : '1';
}
let seg = CAM_SEGS[CAM_SEGS.length - 1];
for (let i = 0; i < CAM_SEGS.length; i++) {
if (t >= CAM_SEGS[i][0] && t <= CAM_SEGS[i][1]) {
seg = CAM_SEGS[i];
break;
}
}
const u = smootherstep(seg[0], seg[1], t);
const p0 = seg[2], p1 = seg[3], g0 = seg[4], g1 = seg[5];
const cx = lerp(p0[0], p1[0], u);
const cy = lerp(p0[1], p1[1], u);
const cz = lerp(p0[2], p1[2], u);
const tx = lerp(g0[0], g1[0], u);
const ty = lerp(g0[1], g1[1], u);
const tz = lerp(g0[2], g1[2], u);
let fov = lerp(seg[6] || 42, seg[7] || 42, u);
if (seg[6] === 42 && seg[7] > 50) {
fov = 42 + (seg[7] - 42) * Math.sin(u * Math.PI);
}
const app = window.__app;
if (app && app.camera) {
app.camera.position.set(cx, cy, cz);
if (Math.abs(app.camera.fov - fov) > 1e-3) {
app.camera.fov = fov;
app.camera.updateProjectionMatrix();
}
if (app.controls && app.controls.target) {
app.controls.target.set(tx, ty, tz);
}
app.camera.lookAt(tx, ty, tz);
}
window.__focusX = tx;
window.__focusZ = tz;
}
function recordFrame(tt) {
applyFrame(tt + TOFF);
}
let _startMs = null;
function update(now) {
if (_startMs === null) _startMs = now;
const elapsed = Math.max(0, (now - _startMs) * 0.001);
applyFrame(elapsed % TOTAL);
}
return { group: root, recordFrame, update };
}
