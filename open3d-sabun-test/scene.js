import * as THREE from 'three';
import { PALETTE, makeMat, roundedBox, contactShadow, makeLabelPlate, makeHero } from './kit.js';
const TOTAL = 56.90;
const TOFF = (() => {
try {
const v = parseFloat(new URLSearchParams(location.search).get('toff'));
return Number.isFinite(v) ? v : 0;
} catch (_) {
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
const invLerp = (a, b, v) => (b === a ? 0 : clamp((v - a) / (b - a), 0, 1));
const ss = (a, b, x) => { const t = (b === undefined) ? clamp(a, 0, 1) : invLerp(a, b, x); return t * t * (3 - 2 * t); };
function addMesh(parent, geo, mat, opts = {}, rotArr, scaleArr, castSh, recvSh) {
const m = new THREE.Mesh(geo, mat);
if (Array.isArray(opts)) {
  m.position.set(opts[0], opts[1], opts[2]);
  if (rotArr) m.rotation.set(rotArr[0], rotArr[1], rotArr[2]);
  if (scaleArr) m.scale.set(scaleArr[0], scaleArr[1], scaleArr[2]);
  m.castShadow = castSh !== false;
  m.receiveShadow = recvSh !== false;
} else {
  if (opts.pos) m.position.set(opts.pos[0], opts.pos[1], opts.pos[2]);
  if (opts.rot) m.rotation.set(opts.rot[0], opts.rot[1], opts.rot[2]);
  if (opts.scale) m.scale.set(opts.scale[0], opts.scale[1], opts.scale[2]);
  const noShadow = opts.noShadow === true;
  m.castShadow = !noShadow;
  m.receiveShadow = !noShadow;
}
parent.add(m);
return m;
}
function addContact(parent, x, z, size) {
  const sh = contactShadow(size * 2, 0.26);
  sh.position.x = x; sh.position.z = z;
  parent.add(sh);
  return sh;
}
function makeClayTree(rng, scale = 1) {
const g = new THREE.Group();
const trunkMat = makeMat('wood', '#7A543E', { roughness: 0.85 });
const leafMatA = makeMat('organ', '#7E9E76', { roughness: 0.82 });
const leafMatB = makeMat('organ', '#96B38C', { roughness: 0.82 });
addMesh(g, new THREE.CylinderGeometry(0.14 * scale, 0.22 * scale, 1.35 * scale, 24), trunkMat, {
pos: [0, 0.675 * scale, 0]
});
const puffs = [
[0, 1.65, 0, 0.78, leafMatA],
[-0.45, 1.45, 0.25, 0.56, leafMatB],
[0.48, 1.48, -0.2, 0.58, leafMatB],
[0.12, 2.05, -0.15, 0.54, leafMatA]
];
for (const [px, py, pz, pr, mat] of puffs) {
const jitter = 0.94 + rng() * 0.12;
addMesh(g, new THREE.SphereGeometry(pr * scale * jitter, 28, 24), mat, {
pos: [px * scale, py * scale, pz * scale]
});
}
const sh = contactShadow(1.6 * scale, 0.28);
sh.position.y = 0.005;
g.add(sh);
return g;
}
function makeClayBush(rng, scale = 1) {
const g = new THREE.Group();
const mat = makeMat('organ', '#85A37D', { roughness: 0.84 });
const count = 3;
for (let i = 0; i < count; i++) {
const ang = (i / count) * Math.PI * 2 + rng() * 0.5;
const rad = (0.14 + rng() * 0.1) * scale;
const r = (0.28 + rng() * 0.08) * scale;
addMesh(g, new THREE.SphereGeometry(r, 24, 20), mat, {
pos: [Math.cos(ang) * rad, r * 0.78, Math.sin(ang) * rad]
});
}
const sh = contactShadow(0.9 * scale, 0.22);
sh.position.y = 0.004;
g.add(sh);
return g;
}
function makeClayCloud(rng, scale = 1) {
const g = new THREE.Group();
const mat = makeMat('wall', '#F3EFE6', { roughness: 0.92 });
const blobs = [
[0, 0, 0, 0.55],
[-0.48, -0.06, 0.08, 0.42],
[0.5, -0.08, -0.05, 0.44],
[0.18, 0.22, 0.06, 0.38],
[-0.22, 0.18, -0.06, 0.35]
];
for (const [bx, by, bz, br] of blobs) {
const s = 0.92 + rng() * 0.16;
addMesh(g, new THREE.SphereGeometry(br * scale * s, 24, 20), mat, {
pos: [bx * scale, by * scale, bz * scale],
noShadow: true
});
}
return g;
}
function makeGiantEye(r = 0.55) {
const g = new THREE.Group();
const scleraMat = makeMat('organ', '#F7F3EA', { roughness: 0.72 });
const irisMat = makeMat('organ', '#D98A2B', { roughness: 0.65 });
const bladeMat = makeMat('organ', '#6B3E16', { roughness: 0.75 });
const pupilMat = makeMat('eye', '#181A20', { roughness: 0.35 });
const catchMat = makeMat('organ', '#F7F3EA', {
roughness: 0.2,
emissive: '#F7F3EA',
emissiveIntensity: 0.75
});
const lidMat = makeMat('skin', PALETTE.skin, { roughness: 0.78 });
addMesh(g, new THREE.SphereGeometry(r, 56, 48), scleraMat);
const irisGroup = new THREE.Group();
g.add(irisGroup);
const irisR = r * 0.46;
const iris = addMesh(irisGroup, new THREE.SphereGeometry(irisR, 56, 32), irisMat, {
pos: [0, 0, r * 0.87],
scale: [1, 1, 0.24]
});
const bladeCount = 24;
const bladeGeo = roundedBox(r * 0.022, r * 0.13, r * 0.025, r * 0.008, 4);
const blades = new THREE.InstancedMesh(bladeGeo, bladeMat, bladeCount);
blades.castShadow = true;
blades.receiveShadow = true;
const dummy = new THREE.Object3D();
for (let i = 0; i < bladeCount; i++) {
const a = (i / bladeCount) * Math.PI * 2;
const rad = irisR * 0.64;
dummy.position.set(Math.cos(a) * rad, Math.sin(a) * rad, r * 0.968);
dummy.rotation.set(0, 0, a + Math.PI * 0.5);
dummy.updateMatrix();
blades.setMatrixAt(i, dummy.matrix);
}
blades.instanceMatrix.needsUpdate = true;
irisGroup.add(blades);
addMesh(irisGroup, new THREE.SphereGeometry(irisR * 0.44, 48, 28), pupilMat, {
pos: [0, 0, r * 0.965],
scale: [1, 1, 0.26]
});
addMesh(irisGroup, new THREE.SphereGeometry(r * 0.055, 24, 20), catchMat, {
pos: [-irisR * 0.28, irisR * 0.3, r * 1.005],
noShadow: true
});
const lidGroup = new THREE.Group();
const lidGeo = new THREE.SphereGeometry(r * 1.028, 56, 32, 0, Math.PI * 2, 0, Math.PI * 0.36);
const lidMesh = addMesh(lidGroup, lidGeo, lidMat);
lidMesh.rotation.x = 0.12;
g.add(lidGroup);
g.userData.iris = irisGroup;
g.userData.lid = lidGroup;
g.userData.irisMesh = iris;
return g;
}
function makeClayRabbit() {
const g = new THREE.Group();
const furMat = makeMat('organ', '#F2ECE1', { roughness: 0.84 });
const earInnerMat = makeMat('skin', '#E7B4A8', { roughness: 0.85 });
const eyeMat = makeMat('eye', PALETTE.ink, { roughness: 0.35 });
const noseMat = makeMat('skin', '#D98E84', { roughness: 0.78 });
addMesh(g, new THREE.CapsuleGeometry(0.11, 0.16, 16, 24), furMat, {
pos: [0, 0.14, 0],
rot: [Math.PI * 0.42, 0, 0]
});
addMesh(g, new THREE.SphereGeometry(0.095, 24, 20), furMat, {
pos: [0, 0.25, 0.13]
});
for (const side of [-1, 1]) {
addMesh(g, new THREE.CapsuleGeometry(0.026, 0.15, 12, 18), furMat, {
pos: [side * 0.042, 0.39, 0.1],
rot: [-0.15, 0, side * -0.12]
});
addMesh(g, new THREE.CapsuleGeometry(0.015, 0.11, 10, 14), earInnerMat, {
pos: [side * 0.042, 0.39, 0.112],
rot: [-0.15, 0, side * -0.12]
});
addMesh(g, new THREE.SphereGeometry(0.016, 16, 14), eyeMat, {
pos: [side * 0.055, 0.265, 0.205]
});
}
addMesh(g, new THREE.SphereGeometry(0.016, 16, 14), noseMat, {
pos: [0, 0.24, 0.222]
});
addMesh(g, new THREE.SphereGeometry(0.045, 20, 16), furMat, {
pos: [0, 0.13, -0.15]
});
const sh = contactShadow(0.42, 0.25);
sh.position.y = 0.004;
g.add(sh);
return g;
}
function makeBinoculars() {
const g = new THREE.Group();
const bodyMat = makeMat('metal', '#364152', { roughness: 0.55 });
const gripMat = makeMat('toy', '#59687A', { roughness: 0.72 });
const lensMat = makeMat('glass', '#9CC4D8', { roughness: 0.18, opacity: 0.85, transparent: true });
for (const s of [-1, 1]) {
addMesh(g, new THREE.CylinderGeometry(0.042, 0.056, 0.22, 24), bodyMat, {
pos: [s * 0.056, 0.055, 0],
rot: [Math.PI * 0.5, 0, 0]
});
addMesh(g, new THREE.CylinderGeometry(0.048, 0.052, 0.09, 24), gripMat, {
pos: [s * 0.056, 0.055, -0.02],
rot: [Math.PI * 0.5, 0, 0]
});
addMesh(g, new THREE.CylinderGeometry(0.049, 0.049, 0.012, 24), lensMat, {
pos: [s * 0.056, 0.055, 0.108],
rot: [Math.PI * 0.5, 0, 0],
noShadow: true
});
}
addMesh(g, roundedBox(0.08, 0.032, 0.07, 0.012, 4), bodyMat, {
pos: [0, 0.058, 0]
});
return g;
}
function makeSmallEyeModel(r = 0.16) {
const g = new THREE.Group();
const standMat = makeMat('wood', '#8B6248', { roughness: 0.78 });
addMesh(g, roundedBox(0.24, 0.035, 0.24, 0.012, 4), standMat, {
pos: [0, 0.0175, 0]
});
addMesh(g, new THREE.CylinderGeometry(0.022, 0.03, 0.12, 20), standMat, {
pos: [0, 0.085, 0]
});
const eye = makeGiantEye(r);
eye.position.set(0, 0.14 + r * 0.92, 0);
g.add(eye);
g.userData.eye = eye;
return g;
}
export function buildScene() {
const rng = mulberry32(20261211);
const root = new THREE.Group();
const gA = new THREE.Group();
gA.position.x = SET_X.A;
const gB = new THREE.Group();
gB.position.x = SET_X.B;
const gC = new THREE.Group();
gC.position.x = SET_X.C;
const gD = new THREE.Group();
gD.position.x = SET_X.D;
root.add(gA, gB, gC, gD);
const refs = {};
const npcs = [];
let hero, bino, eyeModel;
let simT = 0;
let firedIdx = 0;
function spawnHero() {
hero = makeHero({ blinkSeed: 777 });
hero.group.position.set(1.15, 0, 0.55);
hero.group.rotation.y = -0.35;
root.add(hero.group);
bino = makeBinoculars();
bino.position.set(1.9, 0.62, 0.9);
bino.rotation.y = -0.5;
root.add(bino);
eyeModel = makeSmallEyeModel(0.16);
eyeModel.position.set(122.6, 0.95, -0.8);
eyeModel.rotation.y = -0.45;
root.add(eyeModel);
}
spawnHero();
// ================= SET A: LAPANGAN UJI PANDANG (x = 0) =================
{
const grassMat = makeMat('floor', '#97B38E', { roughness: 0.88 });
const pathMat = makeMat('floor', '#E6DEC8', { roughness: 0.85 });
const woodMat = makeMat('wood', '#8B6248', { roughness: 0.8 });
const darkWoodMat = makeMat('wood', '#684733', { roughness: 0.82 });
const tentMat = makeMat('cloth', '#E09F3E', { roughness: 0.82 });
const creamClothMat = makeMat('cloth', '#F4F1EA', { roughness: 0.84 });
const sunMat = makeMat('organ', '#F7D774', {
roughness: 0.4,
emissive: '#F7D774',
emissiveIntensity: 0.85
});
addMesh(gA, roundedBox(44, 0.4, 18, 0.08, 4), grassMat, { pos: [0, -0.2, -2.5] });
addMesh(gA, roundedBox(2.2, 0.04, 11.5, 0.015, 4), pathMat, { pos: [0, 0.01, -3.5] });
// Pagar kayu dua sisi belakang
for (const side of [-1, 1]) {
for (let i = 0; i < 6; i++) {
const px = side * (2.2 + i * 1.45);
addMesh(gA, roundedBox(0.12, 0.72, 0.12, 0.03, 4), woodMat, { pos: [px, 0.36, -6.2] });
}
addMesh(gA, roundedBox(7.8, 0.08, 0.08, 0.02, 4), woodMat, { pos: [side * 5.8, 0.54, -6.2] });
addMesh(gA, roundedBox(7.8, 0.08, 0.08, 0.02, 4), woodMat, { pos: [side * 5.8, 0.26, -6.2] });
}
// 5 Pohon clay
const treeCoords = [
[-6.8, -5.2, 1.15],
[-4.2, -7.8, 1.0],
[4.5, -7.5, 1.1],
[7.2, -4.6, 1.05],
[-8.5, -1.8, 0.95]
];
for (const [tx, tz, ts] of treeCoords) {
const tr = makeClayTree(rng, ts);
tr.position.set(tx, 0, tz);
gA.add(tr);
}
// Semak & bunga kecil PRNG
const bushCoords = [
[-3.5, -2.6, 0.9],
[-1.9, -4.4, 0.75],
[3.2, -3.8, 0.85],
[5.4, -2.2, 0.95],
[-5.2, -3.5, 0.8]
];
for (const [bx, bz, bs] of bushCoords) {
const b = makeClayBush(rng, bs);
b.position.set(bx, 0, bz);
gA.add(b);
}
const flowerColors = ['#F2C94C', '#F4F1EA', '#E07A5F'];
for (let i = 0; i < 18; i++) {
const fx = (rng() - 0.5) * 14;
const fz = -6.5 + rng() * 8.2;
if (Math.abs(fx) < 1.35) continue;
const fMat = makeMat('organ', flowerColors[i % flowerColors.length], { roughness: 0.75 });
addMesh(gA, new THREE.SphereGeometry(0.055, 16, 14), fMat, { pos: [fx, 0.045, fz] });
}
// 4 Awan clay melayang
refs.cloudsA = [];
const cloudCoords = [
[-5.5, 4.4, -8.5, 1.1],
[-1.4, 5.0, -9.2, 0.95],
[3.2, 4.6, -8.8, 1.15],
[6.8, 4.1, -8.0, 0.9]
];
for (const [cx, cy, cz, cs] of cloudCoords) {
const c = makeClayCloud(rng, cs);
c.position.set(cx, cy, cz);
gA.add(c);
refs.cloudsA.push(c);
}
// Matahari bola emissive lembut kanan belakang
addMesh(gA, new THREE.SphereGeometry(0.75, 32, 28), sunMat, {
pos: [6.4, 5.2, -10.5],
noShadow: true
});
// Mata raksasa r=0.55 di dudukan kayu (0, 1.35, -0.6)
const pedA = new THREE.Group();
pedA.position.set(0, 0, -0.6);
addMesh(pedA, roundedBox(0.95, 0.14, 0.95, 0.04, 4), darkWoodMat, { pos: [0, 0.07, 0] });
addMesh(pedA, new THREE.CylinderGeometry(0.14, 0.18, 0.78, 24), woodMat, { pos: [0, 0.48, 0] });
addMesh(pedA, roundedBox(0.68, 0.1, 0.68, 0.03, 4), darkWoodMat, { pos: [0, 0.86, 0] });
const shEyeA = contactShadow(1.25, 0.3);
shEyeA.position.y = 0.005;
pedA.add(shEyeA);
gA.add(pedA);
refs.giantEyeA = makeGiantEye(0.55);
refs.giantEyeA.position.set(0, 1.35, -0.6);
gA.add(refs.giantEyeA);
// Meja kecil kayu di (1.9, 0, 0.9) untuk teropong
const tableA = new THREE.Group();
tableA.position.set(1.9, 0, 0.9);
addMesh(tableA, roundedBox(0.72, 0.07, 0.56, 0.025, 4), woodMat, { pos: [0, 0.585, 0] });
for (const lx of [-0.26, 0.26]) {
for (const lz of [-0.19, 0.19]) {
addMesh(tableA, new THREE.CylinderGeometry(0.035, 0.03, 0.56, 18), darkWoodMat, {
pos: [lx, 0.28, lz]
});
}
}
const shTblA = contactShadow(0.95, 0.26);
shTblA.position.y = 0.005;
tableA.add(shTblA);
gA.add(tableA);
// Menara uji di (0, 0, -7.5) tinggi 4.6
const tower = new THREE.Group();
tower.position.set(0, 0, -7.5);
addMesh(tower, roundedBox(1.55, 0.18, 0.9, 0.04, 4), darkWoodMat, { pos: [0, 0.09, 0] });
for (const sx of [-0.62, 0.62]) {
addMesh(tower, roundedBox(0.14, 4.45, 0.16, 0.04, 4), woodMat, { pos: [sx, 2.32, 0] });
}
addMesh(tower, roundedBox(1.5, 0.16, 0.24, 0.04, 4), darkWoodMat, { pos: [0, 4.52, 0] });
const boardMat = makeMat('wall', PALETTE.cream, { roughness: 0.85 });
const rowConfigs = [
{ y: 3.72, h: 0.86, s: 0.11, color: PALETTE.ink },
{ y: 2.68, h: 0.68, s: 0.075, color: PALETTE.denim },
{ y: 1.82, h: 0.54, s: 0.052, color: '#D48C2A' }
];
for (let rIdx = 0; rIdx < rowConfigs.length; rIdx++) {
const cfg = rowConfigs[rIdx];
addMesh(tower, roundedBox(1.12, cfg.h, 0.12, 0.03, 4), boardMat, { pos: [0, cfg.y, 0.04] });
const glyphMat = makeMat('toy', cfg.color, { roughness: 0.72 });
const s = cfg.s;
const slots = rIdx === 0 ? [0] : rIdx === 1 ? [-0.26, 0.26] : [-0.34, 0, 0.34];
for (let k = 0; k < slots.length; k++) {
const gx = slots[k];
const gy = cfg.y;
const gz = 0.115;
// Pola huruf balok E / C abstrak geometris
addMesh(tower, roundedBox(s * 0.9, s * 3.2, s * 0.5, s * 0.15, 4), glyphMat, {
pos: [gx - s * 0.8, gy, gz]
});
addMesh(tower, roundedBox(s * 2.2, s * 0.75, s * 0.5, s * 0.15, 4), glyphMat, {
pos: [gx + s * 0.1, gy + s * 1.22, gz]
});
if ((rIdx + k) % 2 === 0) {
addMesh(tower, roundedBox(s * 1.7, s * 0.68, s * 0.5, s * 0.15, 4), glyphMat, {
pos: [gx - s * 0.15, gy, gz]
});
}
addMesh(tower, roundedBox(s * 2.2, s * 0.75, s * 0.5, s * 0.15, 4), glyphMat, {
pos: [gx + s * 0.1, gy - s * 1.22, gz]
});
}
}
const shTow = contactShadow(1.85, 0.3);
shTow.position.y = 0.005;
tower.add(shTow);
gA.add(tower);
refs.tower = tower;
// Kelinci clay di (-2.6, 0, -3.2) + wortel kecil
refs.rabbitA = makeClayRabbit();
refs.rabbitA.position.set(-2.6, 0, -3.2);
refs.rabbitA.rotation.y = 0.65;
gA.add(refs.rabbitA);
const carrotMat = makeMat('organ', '#E67E22', { roughness: 0.78 });
const leafTopMat = makeMat('organ', '#6E9A5E', { roughness: 0.8 });
addMesh(gA, new THREE.ConeGeometry(0.032, 0.16, 20), carrotMat, {
pos: [-2.25, 0.03, -2.95],
rot: [Math.PI * 0.48, 0.3, 0.4]
});
addMesh(gA, new THREE.SphereGeometry(0.035, 16, 14), leafTopMat, {
pos: [-2.31, 0.04, -3.01]
});
// Tenda oranye kiri belakang
const tent = new THREE.Group();
tent.position.set(-4.6, 0, -4.8);
tent.rotation.y = 0.42;
addMesh(tent, new THREE.ConeGeometry(1.35, 1.55, 28), tentMat, { pos: [0, 0.78, 0] });
addMesh(tent, new THREE.CylinderGeometry(0.04, 0.04, 1.65, 16), darkWoodMat, { pos: [0, 0.825, 0] });
const shTent = contactShadow(2.4, 0.28);
shTent.position.y = 0.005;
tent.add(shTent);
gA.add(tent);
// 2 Bangku taman & payung krem
for (const [bx, bz, bry] of [[-2.9, -0.9, 0.35], [3.3, -1.3, -0.45]]) {
const bench = new THREE.Group();
bench.position.set(bx, 0, bz);
bench.rotation.y = bry;
addMesh(bench, roundedBox(1.15, 0.07, 0.42, 0.02, 4), woodMat, { pos: [0, 0.42, 0] });
addMesh(bench, roundedBox(1.15, 0.36, 0.07, 0.02, 4), woodMat, {
pos: [0, 0.66, -0.17],
rot: [-0.14, 0, 0]
});
for (const lx of [-0.45, 0.45]) {
addMesh(bench, roundedBox(0.08, 0.42, 0.36, 0.02, 4), darkWoodMat, { pos: [lx, 0.21, 0] });
}
const shB = contactShadow(1.25, 0.24);
shB.position.y = 0.004;
bench.add(shB);
gA.add(bench);
}
const umbrella = new THREE.Group();
umbrella.position.set(3.8, 0, -1.7);
addMesh(umbrella, new THREE.CylinderGeometry(0.035, 0.04, 2.05, 18), darkWoodMat, { pos: [0, 1.025, 0] });
addMesh(umbrella, new THREE.ConeGeometry(1.15, 0.48, 28), creamClothMat, { pos: [0, 1.98, 0] });
gA.add(umbrella);
// 2 NPC latar Set A (denim, sage)
const npcA1 = makeHero({ shirt: PALETTE.denim, pants: '#3B4252', hair: '#2E221B', blinkSeed: 101 });
npcA1.group.position.set(-3.4, 0, -1.4);
npcA1.group.rotation.y = 0.65;
gA.add(npcA1.group);
npcs.push(npcA1);
const npcA2 = makeHero({ shirt: PALETTE.sage, pants: '#4A5568', hair: '#5C3D2E', blinkSeed: 202 });
npcA2.group.position.set(3.1, 0, -2.2);
npcA2.group.rotation.y = -0.55;
gA.add(npcA2.group);
npcs.push(npcA2);
}
// ================= SET B: LAB VISI (x = 120) =================
{
const tileMat = makeMat('floor', '#ECE6D8', { roughness: 0.78 });
const wallMat = makeMat('wall', '#F5F0E6', { roughness: 0.88 });
const trimMat = makeMat('wood', '#8C644B', { roughness: 0.8 });
const labTableMat = makeMat('wood', '#9C7356', { roughness: 0.76 });
const metalMat = makeMat('metal', '#5C6773', { roughness: 0.48 });
const panelMat = makeMat('toy', '#2C3E55', { roughness: 0.72 });
const glassMat = makeMat('glass', '#DCEEF8', { roughness: 0.15, opacity: 0.32, transparent: true });
// Lantai ubin krem 13x10
addMesh(gB, roundedBox(13, 0.36, 10, 0.06, 4), tileMat, { pos: [0, -0.18, 0] });
// Dinding belakang z=-3.4 & dinding samping sebagian
addMesh(gB, roundedBox(13, 4.2, 0.28, 0.05, 4), wallMat, { pos: [0, 2.1, -3.4] });
addMesh(gB, roundedBox(0.28, 4.2, 6.8, 0.05, 4), wallMat, { pos: [-6.35, 2.1, -0.1] });
addMesh(gB, roundedBox(0.28, 4.2, 6.8, 0.05, 4), wallMat, { pos: [6.35, 2.1, -0.1] });
addMesh(gB, roundedBox(13, 0.14, 0.32, 0.03, 4), trimMat, { pos: [0, 0.07, -3.24] });
// Jendela besar dinding belakang kanan + lukisan lapangan & kelinci kecil jauh
const winGroup = new THREE.Group();
winGroup.position.set(3.55, 2.05, -3.24);
addMesh(winGroup, roundedBox(2.3, 1.55, 0.12, 0.03, 4), trimMat);
const skyWinMat = makeMat('wall', '#CFE0EC', { roughness: 0.9 });
const hillWinMat = makeMat('organ', '#8FB085', { roughness: 0.85 });
const farRabMat = makeMat('organ', '#F7F3EA', { roughness: 0.75 });
addMesh(winGroup, roundedBox(2.05, 1.32, 0.04, 0.01, 4), skyWinMat, { pos: [0, 0, 0.05], noShadow: true });
addMesh(winGroup, roundedBox(2.05, 0.56, 0.045, 0.01, 4), hillWinMat, {
pos: [0, -0.37, 0.055],
noShadow: true
});
addMesh(winGroup, new THREE.SphereGeometry(0.055, 16, 14), farRabMat, {
pos: [0.38, -0.16, 0.08],
noShadow: true
});
addMesh(winGroup, new THREE.CapsuleGeometry(0.016, 0.06, 8, 12), farRabMat, {
pos: [0.36, -0.09, 0.08],
noShadow: true
});
addMesh(winGroup, roundedBox(2.05, 1.32, 0.02, 0.01, 4), glassMat, { pos: [0, 0, 0.08], noShadow: true });
gB.add(winGroup);
// Mata raksasa B r=0.45 di pedestal (-1.5, 1.25, -1.2)
const pedB = new THREE.Group();
pedB.position.set(-1.5, 0, -1.2);
addMesh(pedB, roundedBox(0.85, 0.14, 0.85, 0.04, 4), trimMat, { pos: [0, 0.07, 0] });
addMesh(pedB, new THREE.CylinderGeometry(0.13, 0.17, 0.72, 24), metalMat, { pos: [0, 0.46, 0] });
addMesh(pedB, roundedBox(0.58, 0.09, 0.58, 0.03, 4), trimMat, { pos: [0, 0.82, 0] });
const shEyeB = contactShadow(1.05, 0.28);
shEyeB.position.y = 0.005;
pedB.add(shEyeB);
gB.add(pedB);
refs.giantEyeB = makeGiantEye(0.45);
refs.giantEyeB.position.set(-1.5, 1.25, -1.2);
refs.giantEyeB.rotation.y = 0.28;
gB.add(refs.giantEyeB);
// Kerucut Fovea transparan dari mata raksasa B
const coneMatL = makeMat('glass', '#F5B041', {
roughness: 0.25,
opacity: 0.22,
transparent: true,
emissive: '#E09F3E',
emissiveIntensity: 0.28
});
const coneMatR = makeMat('glass', '#F5B041', {
roughness: 0.25,
opacity: 0.22,
transparent: true,
emissive: '#E09F3E',
emissiveIntensity: 0.28
});
const coneGeo = new THREE.ConeGeometry(0.42, 1.85, 28, 1, true);
coneGeo.translate(0, -0.925, 0);
coneGeo.rotateX(-Math.PI * 0.5);
const coneFront = addMesh(gB, coneGeo, coneMatL, {
pos: [-1.42, 1.25, -0.78],
rot: [0.06, 0.18, 0],
noShadow: true
});
const coneSide = addMesh(gB, coneGeo, coneMatR, {
pos: [-1.26, 1.25, -0.84],
rot: [0.04, 0.68, 0],
noShadow: true
});
refs.foveaCones = [coneFront, coneSide];
// Dua Panel Retina di dinding belakang (-3.1, 1.7, -3.25) dan (1.2, 1.7, -3.25)
function buildRetinaPanel(px, cols, rows, dotR) {
const holder = new THREE.Group();
holder.position.set(px, 1.7, -3.25);
addMesh(holder, roundedBox(1.7, 1.15, 0.1, 0.03, 4), panelMat);
const dotMat = makeMat('organ', '#F7B733', {
roughness: 0.35,
emissive: '#F7A825',
emissiveIntensity: 0.85
});
const count = cols * rows;
const dotGeo = new THREE.SphereGeometry(dotR, 14, 12);
const im = new THREE.InstancedMesh(dotGeo, dotMat, count);
const dummy = new THREE.Object3D();
const coords = [];
const wSpan = 1.44;
const hSpan = 0.92;
let idx = 0;
for (let r = 0; r < rows; r++) {
for (let c = 0; c < cols; c++) {
const u = cols === 1 ? 0 : c / (cols - 1) - 0.5;
const v = rows === 1 ? 0 : r / (rows - 1) - 0.5;
const x = u * wSpan;
const y = v * hSpan;
const z = 0.056;
dummy.position.set(x, y, z);
dummy.scale.setScalar(1);
dummy.updateMatrix();
im.setMatrixAt(idx, dummy.matrix);
coords.push({ x, y, z, phase: u * 4.2 + v * 3.1 });
idx++;
}
}
im.instanceMatrix.needsUpdate = true;
im.userData.coords = coords;
holder.add(im);
gB.add(holder);
return im;
}
refs.retinaDotsL = buildRetinaPanel(-3.1, 24, 16, 0.017);
refs.retinaDotsR = buildRetinaPanel(1.2, 10, 7, 0.032);
const retinaPlate = makeLabelPlate('RETINA', { w: 0.62, h: 0.2 });
retinaPlate.position.set(-3.1, 0.94, -3.2);
gB.add(retinaPlate);
// Meja lab panjang kanan (2.6, 0, -0.8) tinggi atas 0.95
const labTable = new THREE.Group();
labTable.position.set(2.6, 0, -0.8);
addMesh(labTable, roundedBox(2.2, 0.09, 0.95, 0.03, 4), labTableMat, { pos: [0, 0.905, 0] });
for (const lx of [-0.94, 0.94]) {
for (const lz of [-0.36, 0.36]) {
addMesh(labTable, new THREE.CylinderGeometry(0.04, 0.035, 0.86, 20), metalMat, {
pos: [lx, 0.43, lz]
});
}
}
const shLabTbl = contactShadow(2.4, 0.28);
shLabTbl.position.y = 0.005;
labTable.add(shLabTbl);
gB.add(labTable);
// Mikroskop sederhana & lampu meja emissive di atas meja lab
const scope = new THREE.Group();
scope.position.set(1.9, 0.95, -0.75);
addMesh(scope, roundedBox(0.22, 0.03, 0.26, 0.01, 4), metalMat, { pos: [0, 0.015, 0] });
addMesh(scope, new THREE.CylinderGeometry(0.025, 0.03, 0.26, 18), metalMat, {
pos: [0, 0.15, -0.05],
rot: [0.22, 0, 0]
});
addMesh(scope, new THREE.CylinderGeometry(0.032, 0.026, 0.22, 20), panelMat, {
pos: [0, 0.24, 0.03],
rot: [-0.38, 0, 0]
});
gB.add(scope);
const deskLamp = new THREE.Group();
deskLamp.position.set(3.35, 0.95, -0.95);
addMesh(deskLamp, new THREE.CylinderGeometry(0.09, 0.11, 0.03, 20), metalMat, { pos: [0, 0.015, 0] });
addMesh(deskLamp, new THREE.CylinderGeometry(0.016, 0.018, 0.36, 16), metalMat, {
pos: [0, 0.19, 0],
rot: [0.18, 0, 0.15]
});
const bulbMat = makeMat('organ', '#FFF1C9', {
roughness: 0.25,
emissive: '#FFE49E',
emissiveIntensity: 0.9
});
addMesh(deskLamp, new THREE.ConeGeometry(0.1, 0.14, 22), panelMat, {
pos: [-0.05, 0.35, 0.06],
rot: [0.55, 0, 0.25]
});
addMesh(deskLamp, new THREE.SphereGeometry(0.045, 18, 16), bulbMat, {
pos: [-0.05, 0.31, 0.08],
noShadow: true
});
gB.add(deskLamp);
// Teleskop kiri depan (-3.3, 0, 0.4)
const tele = new THREE.Group();
tele.position.set(-3.3, 0, 0.4);
tele.rotation.y = 0.55;
for (let i = 0; i < 3; i++) {
const a = (i / 3) * Math.PI * 2;
addMesh(tele, new THREE.CylinderGeometry(0.022, 0.018, 1.15, 16), trimMat, {
pos: [Math.cos(a) * 0.22, 0.54, Math.sin(a) * 0.22],
rot: [Math.sin(a) * 0.28, 0, -Math.cos(a) * 0.28]
});
}
addMesh(tele, new THREE.CylinderGeometry(0.085, 0.065, 0.92, 24), panelMat, {
pos: [0, 1.18, 0],
rot: [1.18, 0, 0]
});
const shTele = contactShadow(0.85, 0.24);
shTele.position.y = 0.005;
tele.add(shTele);
gB.add(tele);
// Rak 6 botol warna di kiri (-5.4, 0, -2.1)
const shelf = new THREE.Group();
shelf.position.set(-5.4, 0, -2.1);
shelf.rotation.y = 0.35;
for (const sx of [-0.48, 0.48]) {
addMesh(shelf, roundedBox(0.07, 1.85, 0.36, 0.02, 4), trimMat, { pos: [sx, 0.925, 0] });
}
for (const sy of [0.35, 0.95, 1.55]) {
addMesh(shelf, roundedBox(1.04, 0.05, 0.38, 0.015, 4), labTableMat, { pos: [0, sy, 0] });
}
const bottleColors = ['#E09F3E', '#7FA68A', '#5C80BC', '#D97B66', '#9B7EDE', '#E6C229'];
for (let b = 0; b < 6; b++) {
const rowY = b < 3 ? 0.975 : 1.575;
const colX = ((b % 3) - 1) * 0.28;
const bMat = makeMat('glass', bottleColors[b], { roughness: 0.25, opacity: 0.85, transparent: true });
addMesh(shelf, new THREE.CylinderGeometry(0.055, 0.06, 0.22, 20), bMat, {
pos: [colX, rowY + 0.11, 0]
});
}
gB.add(shelf);
// 2 Bangku putar lab
for (const [sx, sz] of [[1.6, 0.1], [3.5, 0.15]]) {
const stool = new THREE.Group();
stool.position.set(sx, 0, sz);
addMesh(stool, new THREE.CylinderGeometry(0.18, 0.2, 0.06, 22), panelMat, { pos: [0, 0.52, 0] });
addMesh(stool, new THREE.CylinderGeometry(0.03, 0.035, 0.48, 18), metalMat, { pos: [0, 0.26, 0] });
addMesh(stool, roundedBox(0.38, 0.04, 0.38, 0.015, 4), metalMat, { pos: [0, 0.02, 0] });
const shSt = contactShadow(0.55, 0.22);
shSt.position.y = 0.004;
stool.add(shSt);
gB.add(stool);
}
// Jam dinding, pot tanaman, kabinet
const clock = new THREE.Group();
clock.position.set(-0.85, 2.85, -3.24);
addMesh(clock, new THREE.CylinderGeometry(0.24, 0.24, 0.06, 28), trimMat, {
rot: [Math.PI * 0.5, 0, 0]
});
addMesh(clock, new THREE.CylinderGeometry(0.2, 0.2, 0.065, 28), wallMat, {
rot: [Math.PI * 0.5, 0, 0]
});
addMesh(clock, roundedBox(0.02, 0.12, 0.02, 0.005, 4), makeMat('toy', PALETTE.ink), {
pos: [0, 0.04, 0.04]
});
addMesh(clock, roundedBox(0.09, 0.02, 0.02, 0.005, 4), makeMat('toy', PALETTE.ink), {
pos: [0.035, 0, 0.04]
});
gB.add(clock);
const pot = new THREE.Group();
pot.position.set(5.1, 0, -2.3);
addMesh(pot, new THREE.CylinderGeometry(0.22, 0.16, 0.36, 22), makeMat('organ', '#C97B5A'), {
pos: [0, 0.18, 0]
});
const plantLeaf = makeMat('organ', '#789E72', { roughness: 0.82 });
for (let p = 0; p < 4; p++) {
const ang = (p / 4) * Math.PI * 2;
addMesh(pot, new THREE.CapsuleGeometry(0.055, 0.24, 12, 16), plantLeaf, {
pos: [Math.cos(ang) * 0.08, 0.46, Math.sin(ang) * 0.08],
rot: [Math.sin(ang) * 0.35, 0, -Math.cos(ang) * 0.35]
});
}
gB.add(pot);
const cabinet = new THREE.Group();
cabinet.position.set(5.3, 0, -0.5);
cabinet.rotation.y = -Math.PI * 0.5;
addMesh(cabinet, roundedBox(1.1, 1.35, 0.52, 0.03, 4), labTableMat, { pos: [0, 0.675, 0] });
gB.add(cabinet);
// 1 NPC peneliti latar kanan (mustard)
const npcB1 = makeHero({ shirt: '#E09F3E', pants: '#3E4C5E', hair: '#3B2820', blinkSeed: 303 });
npcB1.group.position.set(3.9, 0, -1.6);
npcB1.group.rotation.y = -0.75;
gB.add(npcB1.group);
npcs.push(npcB1);
}
// __PART2__
// ============================================================================
// SET C — JALAN KOTA SORE KEEMASAN (gC, x = 240)
// ============================================================================
{
const rngC = mulberry32(202603);
// Material Set C
const mAsphalt = makeMat('floor', 0x57565a, { roughness: 0.92 });
const mSidewalk = makeMat('floor', 0xe6dfd3, { roughness: 0.88 });
const mCurb = makeMat('wall', 0xd5cdc0, { roughness: 0.85 });
const mDash = makeMat('wall', 0xf0ebe0, { roughness: 0.8 });
// Jalan aspal + trotoar depan & seberang + garis putus-putus
addMesh(gC, roundedBox(36, 0.2, 7.0, 0.04, 2), mAsphalt, [0, -0.1, -1.5]);
addMesh(gC, roundedBox(36, 0.28, 3.4, 0.05, 2), mSidewalk, [0, -0.12, 1.6]);
addMesh(gC, roundedBox(36, 0.28, 2.4, 0.05, 2), mSidewalk, [0, -0.12, -5.0]);
addMesh(gC, roundedBox(36, 0.08, 0.14, 0.03, 2), mCurb, [0, 0.02, -0.05]);
addMesh(gC, roundedBox(36, 0.08, 0.14, 0.03, 2), mCurb, [0, 0.02, -3.85]);
for (let dx = -15; dx <= 15; dx += 2.2) {
addMesh(gC, roundedBox(1.1, 0.03, 0.14, 0.01, 1), mDash, [dx, 0.005, -1.5]);
}
// 3 Gedung fasad berbeda latar z = -5.5
const bldgSpecs = [
{ x: -6.2, w: 4.8, h: 6.2, d: 3.2, col: 0xede6d8, winCol: 0xffe6a3 },
{ x: -0.6, w: 5.4, h: 7.4, d: 3.4, col: 0x7b8fa1, winCol: 0xfff0c2 },
{ x: 5.4, w: 5.0, h: 5.4, d: 3.2, col: 0x8fa88b, winCol: 0xffe29a },
];
const mRoofTrim = makeMat('wall', 0xc9bfb0, { roughness: 0.85 });
const mDoorWood = makeMat('wood', 0x7c553c, { roughness: 0.8 });
bldgSpecs.forEach((b) => {
const mBldg = makeMat('wall', b.col, { roughness: 0.88 });
const mWin = makeMat('organ', b.winCol, { emissive: b.winCol, emissiveIntensity: 0.55, roughness: 0.5 });
addMesh(gC, roundedBox(b.w, b.h, b.d, 0.12, 3), mBldg, [b.x, b.h * 0.5, -6.2]);
addMesh(gC, roundedBox(b.w + 0.25, 0.22, b.d + 0.25, 0.06, 2), mRoofTrim, [b.x, b.h + 0.08, -6.2]);
// Pintu bawah
addMesh(gC, roundedBox(0.9, 1.8, 0.16, 0.04, 2), mDoorWood, [b.x, 0.9, -4.55]);
// Grid jendela emissive pucat
const cols = Math.floor((b.w - 1.0) / 1.15);
const rows = Math.floor((b.h - 2.2) / 1.25);
const startX = b.x - ((cols - 1) * 1.15) * 0.5;
for (let r = 0; r < rows; r++) {
for (let c = 0; c < cols; c++) {
const wx = startX + c * 1.15;
const wy = 2.4 + r * 1.25;
addMesh(gC, roundedBox(0.62, 0.78, 0.1, 0.03, 2), mWin, [wx, wy, -4.56]);
}
}
});
// Toko sudut kanan (3.6, 0, -3.4) kanopi mustard + etalase kaca + peti buah warna
const mShopWall = makeMat('wall', 0xf2ece1, { roughness: 0.86 });
const mMustard = makeMat('cloth', 0xd99b26, { roughness: 0.82 });
const mCreamCanopy = makeMat('cloth', 0xf4f1ea, { roughness: 0.82 });
const mGlassShop = makeMat('glass', 0xdcebf2, { transparent: true, opacity: 0.42, roughness: 0.15 });
const mCrateWood = makeMat('wood', 0xa6744e, { roughness: 0.85 });
addMesh(gC, roundedBox(3.4, 3.2, 2.6, 0.1, 3), mShopWall, [3.6, 1.6, -3.6]);
addMesh(gC, roundedBox(3.6, 0.2, 2.8, 0.05, 2), mRoofTrim, [3.6, 3.25, -3.6]);
// Etalase kaca
addMesh(gC, roundedBox(2.4, 1.5, 0.12, 0.03, 2), mGlassShop, [3.5, 1.25, -2.28], [0, 0, 0], [1, 1, 1], false, false);
// Kanopi belang mustard-krem
for (let i = 0; i < 6; i++) {
const matStripe = i % 2 === 0 ? mMustard : mCreamCanopy;
addMesh(gC, roundedBox(0.56, 0.14, 1.15, 0.04, 2), matStripe, [2.2 + i * 0.56, 2.35, -1.9], [0.28, 0, 0]);
}
// Peti buah warna di depan toko
const fruitCols = [0xd95338, 0xe6a82e, 0x6ba347];
for (let c = 0; c < 3; c++) {
const cx = 2.7 + c * 0.78;
addMesh(gC, roundedBox(0.66, 0.36, 0.52, 0.04, 2), mCrateWood, [cx, 0.18, -1.85], [0.12, 0, 0]);
const mFruit = makeMat('toy', fruitCols[c], { roughness: 0.72 });
for (let f = 0; f < 6; f++) {
const fx = cx - 0.18 + (f % 3) * 0.18;
const fz = -1.94 + Math.floor(f / 3) * 0.18;
addMesh(gC, new THREE.SphereGeometry(0.085, 12, 10), mFruit, [fx, 0.39, fz]);
}
}
// Halte kiri (-3.4, 0, 0.6): tiang + atap pipih + bangku
const mMetalDark = makeMat('metal', 0x454c54, { roughness: 0.55 });
const mBenchWood = makeMat('wood', 0x9c6b4e, { roughness: 0.82 });
addMesh(gC, new THREE.CylinderGeometry(0.06, 0.06, 2.35, 12), mMetalDark, [-4.3, 1.175, 0.35]);
addMesh(gC, new THREE.CylinderGeometry(0.06, 0.06, 2.35, 12), mMetalDark, [-2.5, 1.175, 0.35]);
addMesh(gC, roundedBox(2.35, 0.14, 1.15, 0.05, 2), mMustard, [-3.4, 2.38, 0.55], [0.06, 0, 0]);
addMesh(gC, roundedBox(1.85, 0.1, 0.52, 0.03, 2), mBenchWood, [-3.4, 0.44, 0.6]);
addMesh(gC, roundedBox(1.85, 0.42, 0.09, 0.03, 2), mBenchWood, [-3.4, 0.74, 0.37], [-0.12, 0, 0]);
addMesh(gC, roundedBox(0.1, 0.44, 0.44, 0.02, 2), mMetalDark, [-4.15, 0.22, 0.6]);
addMesh(gC, roundedBox(0.1, 0.44, 0.44, 0.02, 2), mMetalDark, [-2.65, 0.22, 0.6]);
addContact(gC, -3.4, 0.6, 1.05);
// 2 Lampu jalan menyala emissive hangat
const mBulbWarm = makeMat('organ', 0xffe299, { emissive: 0xffb84d, emissiveIntensity: 1.4, roughness: 0.3 });
[-5.2, 1.9].forEach((lx) => {
addMesh(gC, new THREE.CylinderGeometry(0.055, 0.085, 3.6, 12), mMetalDark, [lx, 1.8, 0.25]);
addMesh(gC, roundedBox(0.65, 0.08, 0.12, 0.03, 2), mMetalDark, [lx + 0.25, 3.58, 0.25], [0, 0, 0.1]);
addMesh(gC, new THREE.SphereGeometry(0.18, 14, 12), mBulbWarm, [lx + 0.5, 3.5, 0.25], [0, 0, 0], [1, 1, 1], false, false);
addContact(gC, lx, 0.25, 0.35);
});
// 3 Pohon clay trotoar + pot bunga
const mTrunkC = makeMat('wood', 0x7c543b, { roughness: 0.88 });
const mLeafGoldC = makeMat('organ', 0x8ea367, { roughness: 0.85 });
const mLeafWarmC = makeMat('organ', 0xa6b368, { roughness: 0.85 });
const mPotClay = makeMat('wood', 0xb86b4b, { roughness: 0.85 });
[
{ x: -6.8, z: 2.35, s: 1.05 },
{ x: -0.9, z: 2.55, s: 0.92 },
{ x: 6.4, z: 2.3, s: 1.1 },
].forEach((tr, idx) => {
addMesh(gC, new THREE.CylinderGeometry(0.14 * tr.s, 0.22 * tr.s, 1.55 * tr.s, 12), mTrunkC, [tr.x, 0.775 * tr.s, tr.z]);
addMesh(gC, new THREE.SphereGeometry(0.85 * tr.s, 16, 14), idx % 2 === 0 ? mLeafGoldC : mLeafWarmC, [tr.x, 2.0 * tr.s, tr.z]);
addMesh(gC, new THREE.SphereGeometry(0.62 * tr.s, 14, 12), mLeafWarmC, [tr.x + 0.42 * tr.s, 1.82 * tr.s, tr.z + 0.2]);
addContact(gC, tr.x, tr.z, 0.85 * tr.s);
});
// Pot bunga + sepeda parkir + tong sampah
[-2.0, 1.2].forEach((px) => {
addMesh(gC, new THREE.CylinderGeometry(0.24, 0.18, 0.34, 14), mPotClay, [px, 0.17, 2.45]);
addMesh(gC, new THREE.SphereGeometry(0.24, 12, 10), mLeafGoldC, [px, 0.4, 2.45]);
addMesh(gC, new THREE.SphereGeometry(0.08, 10, 8), makeMat('toy', 0xe07a5f), [px + 0.08, 0.56, 2.48]);
addContact(gC, px, 2.45, 0.32);
});
// Sepeda parkir sederhana (2 roda torus + rangka silinder) di x=0.45, z=0.45
const bikeG = new THREE.Group();
bikeG.position.set(0.45, 0, 0.45);
bikeG.rotation.y = -0.25;
gC.add(bikeG);
const mTire = makeMat('toy', 0x2c3038, { roughness: 0.8 });
const mBikeFrame = makeMat('metal', 0x4d7ea8, { roughness: 0.45 });
addMesh(bikeG, new THREE.TorusGeometry(0.32, 0.045, 10, 22), mTire, [-0.48, 0.36, 0]);
addMesh(bikeG, new THREE.TorusGeometry(0.32, 0.045, 10, 22), mTire, [0.48, 0.36, 0]);
addMesh(bikeG, new THREE.CylinderGeometry(0.025, 0.025, 0.68, 8), mBikeFrame, [-0.14, 0.54, 0], [0, 0, -0.58]);
addMesh(bikeG, new THREE.CylinderGeometry(0.025, 0.025, 0.62, 8), mBikeFrame, [0.12, 0.56, 0], [0, 0, 0.62]);
addMesh(bikeG, new THREE.CylinderGeometry(0.025, 0.025, 0.72, 8), mBikeFrame, [0.38, 0.62, 0], [0, 0, 0.28]);
addMesh(bikeG, roundedBox(0.24, 0.07, 0.14, 0.03, 2), mTire, [-0.24, 0.84, 0]);
addMesh(bikeG, roundedBox(0.08, 0.06, 0.38, 0.02, 2), mTire, [0.3, 0.94, 0]);
addContact(gC, 0.45, 0.45, 0.75);
// Tong sampah di x=-1.95, z=0.55
addMesh(gC, new THREE.CylinderGeometry(0.22, 0.19, 0.68, 16), makeMat('metal', 0x5c766d, { roughness: 0.6 }), [-1.95, 0.34, 0.55]);
addMesh(gC, new THREE.SphereGeometry(0.22, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), makeMat('metal', 0x4d635b, { roughness: 0.6 }), [-1.95, 0.68, 0.55]);
addContact(gC, -1.95, 0.55, 0.3);
// RAMBU PANAH jauh di (-6.5, 2.6, -4.5): tiang + plat roundedBox denim + panah geometri krem (tanpa teks)
const signG = new THREE.Group();
signG.position.set(-6.5, 0, -4.5);
signG.rotation.y = 0.28;
gC.add(signG);
addMesh(signG, new THREE.CylinderGeometry(0.06, 0.07, 3.1, 12), mMetalDark, [0, 1.55, 0]);
const signBoard = new THREE.Group();
signBoard.position.set(0, 2.6, 0);
signG.add(signBoard);
addMesh(signBoard, roundedBox(1.55, 0.68, 0.12, 0.05, 2), makeMat('cloth', 0x4a6583, { roughness: 0.78 }), [0, 0, 0]);
addMesh(signBoard, roundedBox(1.42, 0.56, 0.03, 0.02, 2), makeMat('wall', 0xf4f1ea, { roughness: 0.8 }), [0, 0, 0.06]);
addMesh(signBoard, roundedBox(1.32, 0.46, 0.03, 0.02, 2), makeMat('cloth', 0x4a6583, { roughness: 0.78 }), [0, 0, 0.075]);
// Panah geometri krem di tengah plat
const mArrowCream = makeMat('wall', 0xf4f1ea, { emissive: 0xf4f1ea, emissiveIntensity: 0.15, roughness: 0.7 });
addMesh(signBoard, roundedBox(0.56, 0.13, 0.04, 0.02, 2), mArrowCream, [-0.1, 0, 0.095]);
const arrowHeadGeo = new THREE.ConeGeometry(0.18, 0.32, 3);
addMesh(signBoard, arrowHeadGeo, mArrowCream, [0.28, 0, 0.095], [0, 0, -Math.PI * 0.5], [1, 1, 0.35]);
addContact(gC, -6.5, -4.5, 0.35);
refs.signFar = signBoard;
// NPC PONSEL duduk bangku halte (-3.4, 0.45, 0.6) + GELEMBUNG LAYAR
const phoneNpc = makeHero({ shirt: 0x4a6583, pants: 0x354354, hair: 0x3b2c24 });
phoneNpc.group.position.set(-3.4, 0.05, 0.62);
phoneNpc.group.rotation.y = 0.22;
gC.add(phoneNpc.group);
npcs.push(phoneNpc);
refs.phoneNpc = phoneNpc;
// Pose duduk + menunduk lihat ponsel
if (phoneNpc.parts) {
const p = phoneNpc.parts;

if (p.upper) p.upper.rotation.x = 0.22;
if (p.head) p.head.rotation.x = 0.32;
if (p.hipL) p.hipL.rotation.x = -1.35;
if (p.kneeL) p.kneeL.rotation.x = 1.35;
if (p.hipR) p.hipR.rotation.x = -1.35;
if (p.kneeR) p.kneeR.rotation.x = 1.35;
if (p.shoulderL) { p.shoulderL.rotation.x = -0.75; p.shoulderL.rotation.z = -0.25; }
if (p.shoulderR) { p.shoulderR.rotation.x = -0.85; p.shoulderR.rotation.z = 0.25; }
}
// Ponsel kecil di tangan NPC
addMesh(phoneNpc.group, roundedBox(0.11, 0.19, 0.02, 0.01, 2), makeMat('metal', 0x2a2e36), [0.06, 0.82, 0.34], [-0.55, 0.1, 0]);
addMesh(phoneNpc.group, roundedBox(0.09, 0.16, 0.005, 0.004, 1), makeMat('organ', 0xd8f0ff, { emissive: 0x99d6ff, emissiveIntensity: 0.9 }), [0.06, 0.825, 0.352], [-0.55, 0.1, 0], [1, 1, 1], false, false);
// GELEMBUNG LAYAR membesar di atas NPC ponsel (skala awal 0.001)
const phoneBubble = new THREE.Group();
phoneBubble.position.set(-3.15, 1.85, 0.72);
phoneBubble.scale.setScalar(0.001);
gC.add(phoneBubble);
const mBubbleBg = makeMat('wall', 0xf4f1ea, { emissive: 0xfff8eb, emissiveIntensity: 0.45, roughness: 0.5 });
const mBubbleBorder = makeMat('cloth', 0x4a6583, { roughness: 0.7 });
addMesh(phoneBubble, roundedBox(0.86, 0.64, 0.08, 0.06, 2), mBubbleBorder, [0, 0, -0.01], [0, 0, 0], [1, 1, 1], false, false);
addMesh(phoneBubble, roundedBox(0.78, 0.56, 0.09, 0.05, 2), mBubbleBg, [0, 0, 0.01], [0, 0, 0], [1, 1, 1], false, false);
addMesh(phoneBubble, new THREE.ConeGeometry(0.11, 0.22, 3), mBubbleBg, [-0.16, -0.34, 0.01], [0, 0, 2.85], [1, 1, 0.35], false, false);
// Ikon hati & bar chat geometri kecil di dalam gelembung
const mHeartIcon = makeMat('toy', 0xe05a47, { emissive: 0xe05a47, emissiveIntensity: 0.35 });
const mChatBar = makeMat('cloth', 0x7b96b2, { roughness: 0.6 });
addMesh(phoneBubble, new THREE.SphereGeometry(0.065, 10, 8), mHeartIcon, [-0.21, 0.08, 0.065], [0, 0, 0], [1, 1, 0.45], false, false);
addMesh(phoneBubble, new THREE.SphereGeometry(0.065, 10, 8), mHeartIcon, [-0.11, 0.08, 0.065], [0, 0, 0], [1, 1, 0.45], false, false);
addMesh(phoneBubble, new THREE.ConeGeometry(0.115, 0.16, 3), mHeartIcon, [-0.16, -0.01, 0.065], [0, 0, Math.PI], [1, 1, 0.4], false, false);
addMesh(phoneBubble, roundedBox(0.32, 0.065, 0.03, 0.015, 1), mChatBar, [0.14, 0.1, 0.065], [0, 0, 0], [1, 1, 1], false, false);
addMesh(phoneBubble, roundedBox(0.24, 0.065, 0.03, 0.015, 1), mChatBar, [0.1, -0.02, 0.065], [0, 0, 0], [1, 1, 1], false, false);
addMesh(phoneBubble, roundedBox(0.46, 0.065, 0.03, 0.015, 1), mChatBar, [0.0, -0.15, 0.065], [0, 0, 0], [1, 1, 1], false, false);
refs.phoneBubble = phoneBubble;
// SEMAK PESTA kanan depan (3.2, 0, 1.9) + 3 NPC pesta berjongkok + kue + 5 balon + 1 balon lepas
const mBushParty = makeMat('organ', 0x6f9468, { roughness: 0.88 });
const bushOffsets = [
[2.55, 0.48, 1.65, 0.62],
[3.15, 0.56, 1.55, 0.72],
[3.8, 0.5, 1.68, 0.64],
[2.85, 0.44, 2.15, 0.56],
[3.55, 0.46, 2.1, 0.58],
];
bushOffsets.forEach(([bx, by, bz, br]) => {
addMesh(gC, new THREE.SphereGeometry(br, 14, 12), mBushParty, [bx, by, bz]);
addContact(gC, bx, bz, br * 1.1);
});
// 3 NPC pesta berjongkok sembunyi di belakang semak (mustard/plum/sage)
const partySpecs = [
{ x: 2.75, z: 2.38, ry: -0.55, shirt: 0xd99b26, hair: 0x3a2820 }, // mustard
{ x: 3.3, z: 2.48, ry: -0.68, shirt: 0x7d5678, hair: 0x4f3528 },  // plum
{ x: 3.85, z: 2.35, ry: -0.82, shirt: 0x7b9c77, hair: 0x2d231e }, // sage
];
refs.partyNpcs = [];
partySpecs.forEach((ps) => {
const pNpc = makeHero({ shirt: ps.shirt, pants: 0x445163, hair: ps.hair });
pNpc.group.position.set(ps.x, 0, ps.z);
pNpc.group.rotation.y = ps.ry;
gC.add(pNpc.group);
npcs.push(pNpc);
refs.partyNpcs.push(pNpc);
addContact(gC, ps.x, ps.z, 0.42);
if (pNpc.parts) {
const pt = pNpc.parts;
pNpc.crouchY = -0.35; pNpc.standY = 0;
if (pt.upper) pt.upper.rotation.x = 0.34;
if (pt.head) pt.head.rotation.x = -0.18;
if (pt.hipL) pt.hipL.rotation.x = -1.15;
if (pt.kneeL) pt.kneeL.rotation.x = 1.35;
if (pt.hipR) pt.hipR.rotation.x = -1.15;
if (pt.kneeR) pt.kneeR.rotation.x = 1.35;
if (pt.shoulderL) pt.shoulderL.rotation.x = -0.55;
if (pt.shoulderR) pt.shoulderR.rotation.x = -0.55;
}
});
// Kue kecil di meja lipat di balik semak (3.25, 0, 2.02)
addMesh(gC, roundedBox(0.68, 0.06, 0.5, 0.02, 2), mBenchWood, [3.25, 0.52, 2.02]);
addMesh(gC, new THREE.CylinderGeometry(0.025, 0.025, 0.52, 8), mMetalDark, [2.98, 0.26, 1.84]);
addMesh(gC, new THREE.CylinderGeometry(0.025, 0.025, 0.52, 8), mMetalDark, [3.52, 0.26, 2.2]);
addMesh(gC, new THREE.CylinderGeometry(0.18, 0.19, 0.14, 16), makeMat('wall', 0xf4ece1), [3.25, 0.62, 2.02]);
addMesh(gC, new THREE.CylinderGeometry(0.14, 0.15, 0.1, 16), makeMat('toy', 0xe58a7b), [3.25, 0.74, 2.02]);
addMesh(gC, new THREE.CylinderGeometry(0.015, 0.015, 0.1, 8), makeMat('toy', 0xf2c14e), [3.25, 0.84, 2.02]);
addMesh(gC, new THREE.SphereGeometry(0.025, 8, 8), mBulbWarm, [3.25, 0.91, 2.02], [0, 0, 0], [1, 1.4, 1], false, false);
// 5 Balon warna di tali terikat pada meja/semak (refs.balloons)
const balloonColors = [0xe05a47, 0xf2b84b, 0x5c9ead, 0x9b72aa, 0x7cb56b];
const mString = makeMat('wall', 0xe8e2d5, { roughness: 0.9 });
refs.balloons = [];
balloonColors.forEach((bCol, i) => {
const bGrp = new THREE.Group();
const bx = 3.05 + (i - 2) * 0.14;
const by = 1.38 + (i % 2) * 0.16;
const bz = 2.02 + ((i * 7) % 3 - 1) * 0.08;
bGrp.position.set(bx, by, bz);
gC.add(bGrp);
const mBal = makeMat('toy', bCol, { roughness: 0.45 });
addMesh(bGrp, new THREE.SphereGeometry(0.17, 14, 12), mBal, [0, 0, 0], [0, 0, 0], [0.92, 1.12, 0.92]);
addMesh(bGrp, new THREE.ConeGeometry(0.035, 0.05, 8), mBal, [0, -0.19, 0]);
addMesh(bGrp, new THREE.CylinderGeometry(0.006, 0.006, 0.65, 6), mString, [0, -0.52, 0]);
refs.balloons.push(bGrp);
});
// Satu balon terpisah refs.balloonFree di tangan NPC pesta pertama (akan lepas t=44.0)
const balloonFreeOrigin = new THREE.Vector3(2.62, 1.25, 2.28);
const balloonFree = new THREE.Group();
balloonFree.position.copy(balloonFreeOrigin);
gC.add(balloonFree);
const mBalFree = makeMat('toy', 0xeb6440, { roughness: 0.42 });
addMesh(balloonFree, new THREE.SphereGeometry(0.19, 16, 14), mBalFree, [0, 0, 0], [0, 0, 0], [0.92, 1.14, 0.92]);
addMesh(balloonFree, new THREE.ConeGeometry(0.04, 0.055, 8), mBalFree, [0, -0.21, 0]);
addMesh(balloonFree, new THREE.CylinderGeometry(0.006, 0.006, 0.58, 6), mString, [0, -0.5, 0]);
refs.balloonFree = balloonFree;
refs.balloonFreeOrigin = balloonFreeOrigin;
// 2 NPC pejalan latar trotoar seberang
const walkerC1 = makeHero({ shirt: 0x6f8f72, pants: 0x3f4c59, hair: 0x4a3428 });
walkerC1.group.position.set(-4.2, 0.02, -4.6);
walkerC1.group.rotation.y = Math.PI * 0.5;
gC.add(walkerC1.group);
npcs.push(walkerC1);
refs.walkerC1 = walkerC1;
const walkerC2 = makeHero({ shirt: 0x856682, pants: 0x4b5866, hair: 0x33241d });
walkerC2.group.position.set(4.6, 0.02, -4.4);
walkerC2.group.rotation.y = -Math.PI * 0.5;
gC.add(walkerC2.group);
npcs.push(walkerC2);
refs.walkerC2 = walkerC2;
// Awan sore refs.cloudsC
const mCloudC = makeMat('wall', 0xf6e6d4, { roughness: 0.95 });
refs.cloudsC = [];
[
[-7.5, 6.4, -10.5, 1.2],
[1.8, 7.1, -11.5, 1.4],
[8.2, 6.2, -10.0, 1.1],
].forEach(([cx, cy, cz, cs]) => {
const cl = new THREE.Group();
cl.position.set(cx, cy, cz);
gC.add(cl);
addMesh(cl, new THREE.SphereGeometry(0.85 * cs, 12, 10), mCloudC, [0, 0, 0], [0, 0, 0], [1.4, 0.75, 0.9], false, false);
addMesh(cl, new THREE.SphereGeometry(0.65 * cs, 12, 10), mCloudC, [0.75 * cs, -0.08 * cs, 0.1], [0, 0, 0], [1.2, 0.7, 0.85], false, false);
addMesh(cl, new THREE.SphereGeometry(0.6 * cs, 12, 10), mCloudC, [-0.72 * cs, -0.1 * cs, -0.05], [0, 0, 0], [1.15, 0.7, 0.85], false, false);
refs.cloudsC.push(cl);
});
}
// ============================================================================
// SET D — LAPANGAN SENJA GOLDEN HOUR (gD, x = 360) — FRAME PENUTUP POSTER
// ============================================================================
{
const rngD = mulberry32(202604);
// Rumput sage keemasan 36x16
const mGrassGold = makeMat('floor', 0x97a672, { roughness: 0.9 });
addMesh(gD, roundedBox(36, 0.3, 16, 0.06, 2), mGrassGold, [0, -0.15, -2.5]);
// Setapak tanah krem diagonal dari depan tengah (-0.4, 3.8) menuju gerbang (0.9, -2.2)
const mPathCream = makeMat('floor', 0xe5dccb, { roughness: 0.88 });
for (let i = 0; i <= 14; i++) {
const f = i / 14;
const px = lerp(-0.55, 0.9, f) + Math.sin(f * Math.PI) * 0.25;
const pz = lerp(3.8, -2.4, f);
const pw = lerp(1.55, 1.35, f);
addMesh(gD, roundedBox(pw, 0.05, 0.72, 0.025, 2), mPathCream, [px, 0.015, pz], [0, -0.22, 0]);
}
// Pagar kayu belakang z = -3.0 (terbuka di area gerbang x 0.1..1.7)
const mFenceWood = makeMat('wood', 0x946849, { roughness: 0.85 });
for (let fx = -12; fx <= 12; fx += 1.15) {
if (fx > -0.05 && fx < 1.85) continue;
addMesh(gD, roundedBox(0.14, 0.95, 0.14, 0.03, 2), mFenceWood, [fx, 0.475, -3.0]);
}
addMesh(gD, roundedBox(11.6, 0.09, 0.08, 0.02, 2), mFenceWood, [-6.0, 0.72, -3.0]);
addMesh(gD, roundedBox(11.6, 0.09, 0.08, 0.02, 2), mFenceWood, [-6.0, 0.34, -3.0]);
addMesh(gD, roundedBox(10.0, 0.09, 0.08, 0.02, 2), mFenceWood, [7.0, 0.72, -3.0]);
addMesh(gD, roundedBox(10.0, 0.09, 0.08, 0.02, 2), mFenceWood, [7.0, 0.34, -3.0]);
// 3 Bukit backdrop pipih hijau redam z = -10..-14
const hillSpecs = [
{ x: -7.5, y: 0.9, z: -12.5, r: 5.5, sx: 1.8, sy: 0.55, col: 0x7e9474 },
{ x: 1.5, y: 1.1, z: -13.8, r: 6.4, sx: 2.0, sy: 0.62, col: 0x728a6c },
{ x: 9.2, y: 0.8, z: -11.5, r: 5.0, sx: 1.7, sy: 0.5, col: 0x859976 },
];
hillSpecs.forEach((h) => {
const mHill = makeMat('organ', h.col, { roughness: 0.94 });
addMesh(gD, new THREE.SphereGeometry(h.r, 20, 14), mHill, [h.x, h.y - h.r * h.sy * 0.45, h.z], [0, 0, 0], [h.sx, h.sy, 0.45]);
});
// Matahari rendah bola emissive oranye (-6, 2.4, -11) + awan senja refs.cloudsD
const mSunLow = makeMat('organ', 0xff9442, { emissive: 0xff7722, emissiveIntensity: 1.5, roughness: 0.3 });
addMesh(gD, new THREE.SphereGeometry(1.35, 22, 18), mSunLow, [-6.0, 2.4, -11.0], [0, 0, 0], [1, 1, 1], false, false);
refs.sunD = gD.children[gD.children.length - 1];
const mCloudD = makeMat('wall', 0xf7cfa8, { emissive: 0xd98a5b, emissiveIntensity: 0.25, roughness: 0.92 });
refs.cloudsD = [];
[
[-8.2, 4.6, -10.2, 1.25],
[-1.4, 5.4, -11.4, 1.35],
[6.4, 4.8, -10.6, 1.2],
].forEach(([cx, cy, cz, cs]) => {
const cl = new THREE.Group();
cl.position.set(cx, cy, cz);
gD.add(cl);
addMesh(cl, new THREE.SphereGeometry(0.85 * cs, 12, 10), mCloudD, [0, 0, 0], [0, 0, 0], [1.45, 0.72, 0.85], false, false);
addMesh(cl, new THREE.SphereGeometry(0.62 * cs, 12, 10), mCloudD, [0.75 * cs, -0.06 * cs, 0.08], [0, 0, 0], [1.2, 0.68, 0.8], false, false);
addMesh(cl, new THREE.SphereGeometry(0.58 * cs, 12, 10), mCloudD, [-0.7 * cs, -0.08 * cs, -0.05], [0, 0, 0], [1.15, 0.68, 0.8], false, false);
refs.cloudsD.push(cl);
});
// GERBANG KAYU tengah-belakang (0.9, 0, -2.2): bukaan tinggi 2.05 m lebar 1.5 m
const gateG = new THREE.Group();
gateG.position.set(0.9, 0, -2.2);
gD.add(gateG);
const mGateWood = makeMat('wood', 0x87583a, { roughness: 0.84 });
const mGateCap = makeMat('wood', 0x6e452b, { roughness: 0.82 });
// Dua tiang di x = ±0.86 (tebal 0.22 -> bukaan dalam 1.50 m), tinggi sampai palang bawah 2.05 m
addMesh(gateG, roundedBox(0.22, 2.38, 0.24, 0.04, 2), mGateWood, [-0.86, 1.19, 0]);
addMesh(gateG, roundedBox(0.22, 2.38, 0.24, 0.04, 2), mGateWood, [0.86, 1.19, 0]);
// Palang atas (sisi bawah pada y = 2.05 m)
addMesh(gateG, roundedBox(2.25, 0.24, 0.28, 0.05, 2), mGateWood, [0, 2.17, 0]);
addMesh(gateG, roundedBox(2.42, 0.1, 0.34, 0.03, 2), mGateCap, [0, 2.34, 0]);
addContact(gD, 0.04, -2.2, 0.45);
addContact(gD, 1.76, -2.2, 0.45);
refs.gate = gateG;
// RAKSASA 2 METER: figur makeHero baju denim, skala 1.18 (tinggi ±2.0), posisi (0.9, 0, -1.55)
const giant = makeHero({ shirt: 0x4a6583, pants: 0x334152, hair: 0x3e2b20 });
giant.group.position.set(0.72, 0, -1.55);
giant.group.scale.setScalar(1.18);
gD.add(giant.group);
npcs.push(giant);
refs.giant = giant;
addContact(gD, 0.9, -1.55, 0.62);
// Pose membungkuk ramah menghadap +Z kamera (seluruh tubuh muat frame poster)
if (giant.parts) {
const gp = giant.parts;
if (gp.upper) gp.upper.rotation.x = 0.38;
if (gp.head) {
gp.head.rotation.x = -0.2;
gp.head.rotation.y = -0.14;
}
if (gp.shoulderL) { gp.shoulderL.rotation.x = -0.22; gp.shoulderL.rotation.z = 0.16; }
if (gp.shoulderR) { gp.shoulderR.rotation.x = -0.18; gp.shoulderR.rotation.z = -0.18; }
}
// Pohon besar bertepi emas kiri (-3.4, 0, -1.6)
const mTrunkD = makeMat('wood', 0x784f36, { roughness: 0.88 });
const mCanopyOlive = makeMat('organ', 0x7b9158, { roughness: 0.86 });
const mCanopyGoldEdge = makeMat('organ', 0xc9a24b, { emissive: 0x6b4c14, emissiveIntensity: 0.22, roughness: 0.82 });
addMesh(gD, new THREE.CylinderGeometry(0.24, 0.38, 2.35, 14), mTrunkD, [-3.4, 1.175, -1.6]);
addMesh(gD, new THREE.SphereGeometry(1.38, 18, 15), mCanopyOlive, [-3.4, 3.05, -1.6]);
addMesh(gD, new THREE.SphereGeometry(1.02, 16, 14), mCanopyGoldEdge, [-2.55, 2.85, -1.35]);
addMesh(gD, new THREE.SphereGeometry(0.95, 16, 14), mCanopyOlive, [-4.15, 2.75, -1.75]);
addMesh(gD, new THREE.SphereGeometry(0.88, 16, 14), mCanopyGoldEdge, [-3.15, 3.72, -1.45]);
addContact(gD, -3.4, -1.6, 1.45);
// 2 Lampu taman menyala
const mLampPostD = makeMat('metal', 0x434a52, { roughness: 0.58 });
const mLampGlowD = makeMat('organ', 0xffe49e, { emissive: 0xffb347, emissiveIntensity: 1.45, roughness: 0.3 });
[
[-1.95, -1.9],
[2.75, -1.8],
].forEach(([lx, lz]) => {
addMesh(gD, new THREE.CylinderGeometry(0.05, 0.075, 2.15, 12), mLampPostD, [lx, 1.075, lz]);
addMesh(gD, roundedBox(0.28, 0.06, 0.28, 0.02, 2), mLampPostD, [lx, 2.34, lz]);
addMesh(gD, new THREE.SphereGeometry(0.15, 14, 12), mLampGlowD, [lx, 2.18, lz], [0, 0, 0], [1, 1.15, 1], false, false);
addContact(gD, lx, lz, 0.28);
});
// 8 Semak senja
const mBushD1 = makeMat('organ', 0x77915c, { roughness: 0.88 });
const mBushD2 = makeMat('organ', 0x9aa35c, { roughness: 0.88 });
[
[-2.85, 0.45, 0.2, 0.58],
[-2.25, 0.38, 0.65, 0.46],
[-1.7, 0.36, -2.45, 0.48],
[2.25, 0.42, -2.35, 0.54],
[3.1, 0.48, -0.4, 0.62],
[3.55, 0.4, 0.35, 0.5],
[-3.15, 0.42, 2.35, 0.52],
[2.1, 0.36, 2.45, 0.45],
].forEach(([bx, by, bz, br], idx) => {
addMesh(gD, new THREE.SphereGeometry(br, 14, 12), idx % 2 === 0 ? mBushD1 : mBushD2, [bx, by, bz]);
addContact(gD, bx, bz, br * 1.05);
});
// ±60 Bunga kecil instanced/PRNG di sepertiga bawah lapangan
const flowerCount = 64;
const flowerGeo = new THREE.SphereGeometry(0.065, 8, 6);
flowerGeo.scale(1.15, 0.55, 1.15);
const flowerMat = makeMat('toy', 0xffffff, { roughness: 0.72 });
const flowerInst = new THREE.InstancedMesh(flowerGeo, flowerMat, flowerCount);
flowerInst.castShadow = true;
flowerInst.receiveShadow = true;
const fDummy = new THREE.Object3D();
const fPalette = [new THREE.Color(0xf4d35e), new THREE.Color(0xf28482), new THREE.Color(0xf6f1e3), new THREE.Color(0xe8a54b)];
for (let i = 0; i < flowerCount; i++) {
let fx = (rngD() - 0.5) * 8.6;
const fz = -1.2 + rngD() * 4.4;
if (Math.abs(fx - 0.1) < 0.85) fx += fx >= 0 ? 1.05 : -1.05;
const fs = 0.75 + rngD() * 0.65;
fDummy.position.set(fx, 0.045 * fs, fz);
fDummy.rotation.set((rngD() - 0.5) * 0.25, rngD() * Math.PI * 2, (rngD() - 0.5) * 0.25);
fDummy.scale.setScalar(fs);
fDummy.updateMatrix();
flowerInst.setMatrixAt(i, fDummy.matrix);
flowerInst.setColorAt(i, fPalette[i % fPalette.length]);
}
flowerInst.instanceMatrix.needsUpdate = true;
if (flowerInst.instanceColor) flowerInst.instanceColor.needsUpdate = true;
gD.add(flowerInst);
// Bangku kayu kanan depan (2.8, 0, 1.6)
const mBenchD = makeMat('wood', 0x99684a, { roughness: 0.84 });
const benchDG = new THREE.Group();
benchDG.position.set(2.8, 0, 1.6);
benchDG.rotation.y = -0.45;
gD.add(benchDG);
addMesh(benchDG, roundedBox(1.55, 0.09, 0.48, 0.03, 2), mBenchD, [0, 0.42, 0]);
addMesh(benchDG, roundedBox(1.55, 0.38, 0.08, 0.03, 2), mBenchD, [0, 0.7, -0.21], [-0.12, 0, 0]);
addMesh(benchDG, roundedBox(0.1, 0.42, 0.42, 0.02, 2), mLampPostD, [-0.62, 0.21, 0]);
addMesh(benchDG, roundedBox(0.1, 0.42, 0.42, 0.02, 2), mLampPostD, [0.62, 0.21, 0]);
addContact(gD, 2.8, 1.6, 0.9);
// Mata totem kecil (makeGiantEye r=0.22) di tiang pendek kiri depan (-2.7, 0.95, 1.3)
const totemPostX = -2.7;
const totemPostZ = 1.3;
addMesh(gD, new THREE.CylinderGeometry(0.11, 0.14, 0.78, 14), mGateWood, [totemPostX, 0.39, totemPostZ]);
addMesh(gD, roundedBox(0.36, 0.08, 0.36, 0.03, 2), mGateCap, [totemPostX, 0.76, totemPostZ]);
const eyeTotem = makeGiantEye(0.22);
eyeTotem.position.set(totemPostX, 0.95, totemPostZ);
eyeTotem.rotation.y = 0.42;
gD.add(eyeTotem);
addContact(gD, totemPostX, totemPostZ, 0.38);
refs.eyeTotem = eyeTotem;
}
// ============================================================================
// FISIKA PROPERTI — FUNGSI MURNI DETERMINISTIK DARI t
// ============================================================================
// P1 KELINCI HOP Set A: tinggi 0.35 m, periode 1.1 dtk (0.55 udara parabola, 0.55 diam), x -2.6±0.5 selama 0..15.16
refs.rabbitPos = function rabbitPos(t) {
const tc = clamp(t, 0, 15.16);
const period = 1.1;
const airTime = 0.55;
const hopH = 0.35;
// g diskala agar puncak parabola pada u = airTime/2 adalah hopH = 0.35 m:
// v0 = 4 * hopH / airTime, gEff = 8 * hopH / (airTime * airTime) (g=9.81 diskala faktor ~0.944)
const v0 = (4 * hopH) / airTime;
const gEff = (8 * hopH) / (airTime * airTime);
const cycle = Math.floor(tc / period);
const phase = tc - cycle * period;
// Gerak menyamping pelan bolak-balik x = -2.6 ± 0.5 selama 0..15.16
const sway = Math.sin((tc / 15.16) * Math.PI * 3.0);
const baseX = -2.6 + 0.5 * sway;
const baseZ = -3.2 + 0.18 * Math.cos((tc / 15.16) * Math.PI * 2.0);
let y = 0;
let rotX = 0;
if (phase < airTime) {
y = Math.max(0, v0 * phase - 0.5 * gEff * phase * phase);
const airFrac = phase / airTime;
rotX = -0.26 * Math.cos(airFrac * Math.PI);
}
return { x: baseX, y, z: baseZ, rotX };
};
// P2 BALON LEPAS Set C: diam sampai t=44.0, lalu naik v(dt)=2.2*(1-exp(-dt/0.8)) + goyangan sinus
refs.balloonFreePos = function balloonFreePos(t) {
const ox = refs.balloonFreeOrigin ? refs.balloonFreeOrigin.x : 2.62;
const oy = refs.balloonFreeOrigin ? refs.balloonFreeOrigin.y : 1.25;
const oz = refs.balloonFreeOrigin ? refs.balloonFreeOrigin.z : 2.28;
if (t <= 44.0) {
const idleSway = Math.sin(t * 2.4) * 0.025;
return new THREE.Vector3(ox + idleSway, oy + Math.cos(t * 2.1) * 0.015, oz);
}
const dt = t - 44.0;
const vTerm = 2.2;
const tau = 0.8;
// Integral analitik tepat dari v(s) = vTerm * (1 - exp(-s / tau)) untuk s in [0, dt]:
const dy = vTerm * (dt - tau * (1 - Math.exp(-dt / tau)));
const amp = clamp(dt * 0.28, 0, 0.72);
const dx = Math.sin(dt * 3.1) * amp - dt * 0.14;
const dz = Math.cos(dt * 2.4) * (amp * 0.45);
return new THREE.Vector3(ox + dx, oy + dy, oz + dz);
};
// P3 GELOMBANG RETINA Set B: fase 0..1 menyapu grid titik panel kiri 20.58..28.4 berulang
{
const count = refs.retinaDotsL ? refs.retinaDotsL.count : 0;
const dotMeta = [];
if (refs.retinaDotsL && count > 0) {
const m4 = new THREE.Matrix4();
const pos = new THREE.Vector3();
const quat = new THREE.Quaternion();
const scl = new THREE.Vector3();
let minX = Infinity;
let maxX = -Infinity;
for (let i = 0; i < count; i++) {
refs.retinaDotsL.getMatrixAt(i, m4);
m4.decompose(pos, quat, scl);
if (pos.x < minX) minX = pos.x;
if (pos.x > maxX) maxX = pos.x;
dotMeta.push({
x: pos.x,
y: pos.y,
z: pos.z,
qx: quat.x,
qy: quat.y,
qz: quat.z,
qw: quat.w,
sx: scl.x,
sy: scl.y,
sz: scl.z,
nx: 0,
});
}
const spanX = Math.max(1e-4, maxX - minX);
for (let i = 0; i < count; i++) {
dotMeta[i].nx = (dotMeta[i].x - minX) / spanX;
}
}
refs.retinaDotMetaL = dotMeta;
refs.retinaWave = function retinaWave(t) {
if (t < 20.58 || t > 28.4) return 0;
const cycleDur = 1.564; // 5 siklus tepat dalam 7.82 dtk (20.58..28.4)
const localT = (t - 20.58) % cycleDur;
return clamp(localT / cycleDur, 0, 1);
};
}
window.__physicsReport = {
rabbitHopHeight: 0.35,
rabbitPeriod: 1.1,
balloonTerminal: 2.2,
eyeAcuityRatio: 4,
};
// __PART3__
const ACTIONS = [
[0.00, () => {
hero.setExpression('surprised', { duration: 0.01 });
hero.setPose({ shoulderR: { x: -2.2, z: -0.2 }, head: { x: -0.15 }, upper: { x: -0.05 } });
hero.faceTo({ x: 0, z: -0.6 });
}],
[3.40, () => {
hero.setPose({ shoulderR: { x: -0.4, z: -0.3 }, shoulderL: { x: -0.4, z: 0.3 }, head: { x: 0 }, upper: { x: 0 } });
hero.faceTo({ x: -2.6, z: -3.2 });
}],
[5.20, () => {
hero.walkTo({ x: -1.2, z: 0.55 }, { speed: 0.9 });
}],
[7.65, () => {
hero.setExpression('happy', { duration: 0.35 });
hero.faceTo({ x: 0, z: -7.5 });
hero.setPose({ shoulderR: { x: -2.6, z: -0.1 }, head: { x: -0.35 } });
}],
[10.20, () => {
hero.setPose({ shoulderR: { x: 0 }, head: { x: 0 } });
hero.walkTo({ x: 1.55, z: 0.85 }, { speed: 0.95 });
}],
[12.10, () => {
hero.faceTo({ x: 1.9, z: 0.9 });
hero.pickUp(bino, 0.8);
}],
[12.90, () => {
hero.faceTo({ x: 0, z: -7.5 });
hero.setPose({
shoulderL: { x: -2.4, z: 0.25 },
shoulderR: { x: -2.4, z: -0.25 },
elbowL: { x: -0.5 },
elbowR: { x: -0.5 },
head: { x: -0.3 }
});
}],
[14.60, () => {
hero.setPose({
shoulderL: { x: -0.8, z: 0.2 },
shoulderR: { x: -0.8, z: -0.2 },
elbowL: { x: -0.3 },
elbowR: { x: -0.3 },
head: { x: 0 }
});
hero.putDown();
}],
[15.16, () => {
hero.teleport(120 - 2.9, 0, 0.9, Math.PI / 2);
hero.walkTo({ x: 120 - 0.6, z: 0.9 }, { speed: 0.9 });
hero.setExpression('surprised', { duration: 0.35 });
}],
[18.20, () => {
hero.faceTo({ x: 120 - 1.5, z: -1.2 });
hero.setPose({ shoulderR: { x: -2.2, z: -0.2 }, head: { x: -0.2 } });
}],
[20.58, () => {
hero.setPose({ shoulderR: { x: 0 }, head: { x: 0 } });
hero.walkTo({ x: 120 + 0.4, z: 0.9 }, { speed: 0.9 });
hero.setExpression('normal', { duration: 0.4 });
}],
[23.40, () => {
hero.faceTo({ x: 120 - 3.1, z: -3.25 });
hero.setPose({ shoulderL: { x: -2.3, z: 0.3 }, head: { x: -0.25 } });
hero.setExpression('happy', { duration: 0.4 });
}],
[26.20, () => {
hero.setPose({ shoulderL: { x: 0 }, head: { x: 0 } });
hero.walkTo({ x: 120 + 2.25, z: 0.55 }, { speed: 0.9 });
}],
[27.60, () => {
hero.faceTo({ x: 122.6, z: -0.8 });
hero.pickUp(eyeModel, 2.0);
}],
[28.69, () => {
hero.setExpression('surprised', { duration: 0.35 });
hero.faceTo({ x: 120 + 2.6, z: 6 });
hero.setPose({ head: { x: -0.15 } });
}],
[31.80, () => {
hero.faceTo({ x: 122.6, z: -0.8 });
hero.putDown();
hero.setExpression('happy', { duration: 0.4 });
}],
[32.80, () => {
hero.walkTo({ x: 120 + 2.9, z: 0.9 }, { speed: 0.95 });
}],
[34.70, () => {
hero.teleport(240 - 3.6, 0, 1.6, Math.PI / 2);
hero.walkTo({ x: 240 - 1.55, z: 1.6 }, { speed: 0.92 });
hero.setExpression('happy', { duration: 0.4 });
}],
[38.60, () => {
hero.stopWalk();
hero.faceTo({ x: 240 - 3.4, z: 0.6 });
hero.setPose({ head: { x: 0.12 }, upper: { x: 0.1 }, shoulderR: { x: -1.6, z: -0.2 } });
}],
[40.40, () => {
hero.faceTo({ x: 240 - 6.5, z: -4.5 });
hero.setPose({ head: { x: -0.3 }, upper: { x: 0 }, shoulderR: { x: -2.5, z: -0.1 } });
}],
[41.90, () => {
hero.setPose({ head: { x: 0 }, shoulderR: { x: 0 } });
hero.walkTo({ x: 240 + 2.05, z: 2.55 }, { speed: 2.3 }); // P-16 sprint tiba sebelum kaget
}],
[43.60, () => {
hero.stopWalk();
hero.faceTo({ x: 240 + 3.2, z: 1.9 });
hero.setExpression('surprised', { duration: 0.25 });
hero.hop(0.22);
hero.setPose({ shoulderL: { x: -2.7, z: 0.6 }, shoulderR: { x: -2.7, z: -0.6 }, head: { x: -0.2 } });
}],
[45.20, () => {
hero.setExpression('worried', { duration: 0.4 });
hero.setPose({ upper: { x: 0.18 }, head: { x: 0.24 }, shoulderL: { x: -0.3, z: 0.25 }, shoulderR: { x: -0.3, z: -0.25 } });
}],
[46.57, () => {
hero.teleport(360 - 0.62, 0, 0.7, 0);
hero.setExpression('happy', { duration: 0.4 });
hero.setPose({ shoulderR: { x: -1.2, z: -0.4 }, shoulderL: { x: 0, z: 0 }, head: { x: -0.05 }, upper: { x: 0 } });
}],
[49.60, () => {
hero.setPose({ shoulderR: { x: -0.5, z: -0.3 }, shoulderL: { x: -0.5, z: 0.3 }, head: { x: 0.05 } });
}],
[52.03, () => {
hero.setExpression('surprised', { duration: 0.3 });
hero.faceTo({ x: 360 + 0.9, z: -1.55 });
hero.setPose({ shoulderR: { x: -2.7, z: -0.15 }, head: { x: -0.42 }, upper: { x: -0.06 } });
}],
[54.30, () => {
hero.setExpression('happy', { duration: 0.4 });
hero.faceTo({ x: 360 - 0.62, z: 6 });
hero.setPose({ shoulderR: { x: -2.5, z: -0.5 }, shoulderL: { x: -0.4, z: 0.5 }, head: { x: -0.18 }, upper: { x: 0 } });
}]
];
function advanceSim(targetT) {
const tClamped = clamp(targetT, 0, TOTAL);
if (tClamped < simT - 1e-4) {
resetSim();
}
const dt = 1 / 30;
while (simT < tClamped - 1e-6) {
const nextT = Math.min(simT + dt, tClamped);
while (firedIdx < ACTIONS.length && ACTIONS[firedIdx][0] <= nextT + 1e-6) {
ACTIONS[firedIdx][1]();
firedIdx++;
}
simT = nextT;
hero.update(simT);
for (let i = 0; i < npcs.length; i++) {
if (npcs[i] && typeof npcs[i].update === 'function') {
npcs[i].update(simT);
}
}
}
while (firedIdx < ACTIONS.length && ACTIONS[firedIdx][0] <= tClamped + 1e-6) {
ACTIONS[firedIdx][1]();
firedIdx++;
}
}
const _dummy = new THREE.Object3D();
const _mat4 = new THREE.Matrix4();
const _pos = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _scl = new THREE.Vector3();
function animateGiantEye(eyeObj, t, phaseOffset) {
if (!eyeObj) return;
const iris = eyeObj.userData && eyeObj.userData.iris;
if (iris) {
iris.rotation.y = Math.sin((t + phaseOffset) * 0.4) * 0.15;
iris.rotation.x = Math.cos((t + phaseOffset) * 0.31) * 0.06;
}
const lid = eyeObj.userData && eyeObj.userData.lid;
if (lid) {
const period = 3.7;
const cyc = (t + phaseOffset + 1.2) % period; // P-13 frame 0 mata terbuka
const blink = ss(0.0, 0.08, cyc) * (1 - ss(0.08, 0.16, cyc));
lid.rotation.x = lerp(-0.55, 0.45, blink);
}
}
function animateClouds(list, t, span, speed) {
if (!list) return;
const half = span * 0.5;
for (let i = 0; i < list.length; i++) {
const c = list[i];
if (!c) continue;
const baseX = (c.userData && c.userData.baseX !== undefined) ? c.userData.baseX : c.position.x;
const spd = (c.userData && c.userData.speed !== undefined) ? c.userData.speed : speed;
const shifted = ((((baseX + half + t * spd) % span) + span) % span) - half;
c.position.x = shifted;
}
}
function showCard(id, t0, t1, t) {
const el = typeof document !== 'undefined' ? document.getElementById(id) : null;
if (!el) return;
if (t < t0 || t > t1) {
el.style.opacity = '0';
el.style.transform = 'scale(0.7)';
return;
}
const inP = ss(t0, t0 + 0.28, t);
const outP = 1 - ss(t1 - 0.25, t1, t);
const alpha = Math.min(inP, outP);
let sc = 1;
if (t < t0 + 0.28) {
const k = clamp((t - t0) / 0.28, 0, 1);
sc = k < 0.7 ? lerp(0.7, 1.04, k / 0.7) : lerp(1.04, 1.0, (k - 0.7) / 0.3);
} else if (t > t1 - 0.25) {
sc = lerp(0.92, 1.0, outP);
}
el.style.opacity = alpha.toFixed(3);
el.style.transform = 'scale(' + sc.toFixed(3) + ')';
}
function smootherstep(e0, e1, x) {
const u = clamp((x - e0) / Math.max(1e-6, e1 - e0), 0, 1);
return u * u * u * (u * (u * 6 - 15) + 10);
}
// [t0, t1, posFrom, posTo, tgtFrom, tgtTo, fovFrom, fovTo]
const CAM_SEGS = [
// A1: EXTREME close mata raksasa memenuhi frame
[0.00, 2.40, [0.25, 1.50, 1.15], [0.50, 1.55, 2.10], [0.00, 1.35, -0.60], [0.00, 1.35, -0.60], 42, 42],
// A2: pull-back orbit ungkap hero + kelinci
[2.40, 5.20, [0.50, 1.55, 2.10], [3.40, 2.00, 4.60], [0.00, 1.35, -0.60], [0.30, 1.00, -0.40], 42, 42],
// A3: tracking hero jalan sejajar
[5.20, 7.65, [3.40, 2.00, 4.60], [1.65, 1.55, 4.10], [0.30, 1.00, -0.40], [-0.95, 0.98, 0.35], 42, 42],
// A4: push-in hero menunjuk menara (menara terlihat latar)
[7.65, 10.20, [1.65, 1.55, 4.10], [0.85, 1.42, 3.25], [-0.95, 0.98, 0.35], [-0.65, 1.15, -2.40], 42, 40],
// A5: orbit pendek hero ambil teropong
[10.20, 12.90, [0.85, 1.42, 3.25], [2.95, 1.52, 3.30], [-0.65, 1.15, -2.40], [1.55, 0.98, 0.85], 40, 42],
// A6: dolly-zoom menara (kamera mundur, FOV 42 -> 27, huruf balok membesar)
[12.90, 14.60, [1.10, 1.55, 1.80], [0.75, 1.85, 6.20], [0.00, 2.10, -7.50], [0.00, 2.35, -7.50], 42, 27],
// A7: whip fly A -> B (melintasi ke x=117, FOV punch 58)
[14.60, 15.16, [0.75, 1.85, 6.20], [116.80, 1.85, 5.20], [0.00, 2.35, -7.50], [118.40, 1.05, 0.40], 27, 58],
// B1: wide lab hero masuk
[15.16, 18.20, [116.80, 1.85, 5.20], [119.20, 1.75, 5.10], [118.40, 1.05, 0.40], [119.30, 1.05, 0.20], 58, 42],
// B2: orbit mata raksasa B + hero menunjuk
[18.20, 20.58, [119.20, 1.75, 5.10], [120.45, 1.52, 3.65], [119.30, 1.05, 0.20], [118.95, 1.12, -0.35], 42, 42],
// B3: tracking hero ke panel retina
[20.58, 23.40, [120.45, 1.52, 3.65], [121.35, 1.55, 3.85], [118.95, 1.12, -0.35], [119.40, 1.18, -1.10], 42, 42],
// B4: push-in panel retina menyala (payoff)
[23.40, 26.20, [121.35, 1.55, 3.85], [119.35, 1.48, 2.55], [119.40, 1.18, -1.10], [117.75, 1.32, -2.65], 42, 39],
// B5: tracking hero ambil model mata
[26.20, 28.69, [119.35, 1.48, 2.55], [123.35, 1.52, 3.65], [117.75, 1.32, -2.65], [122.25, 1.05, 0.20], 39, 42],
// B6: orbit hero pegang model mata + kerucut fovea menyala
[28.69, 31.80, [123.35, 1.52, 3.65], [121.15, 1.48, 3.45], [122.25, 1.05, 0.20], [122.40, 1.12, -0.25], 42, 40],
// B7: pull-back wide lab + whip ke C
[31.80, 34.70, [121.15, 1.48, 3.45], [236.20, 1.95, 5.80], [122.40, 1.12, -0.25], [238.20, 1.10, 1.20], 40, 56],
// C1: tracking sejajar hero jalan trotoar
[34.70, 38.60, [236.60, 1.80, 6.10], [238.85, 1.62, 5.60], [236.55, 1.05, 1.45], [238.35, 1.02, 1.45], 56, 42],
// C2: push-in lirikan halte + gelembung ponsel membesar
[38.60, 40.40, [238.85, 1.62, 5.60], [238.15, 1.52, 4.55], [238.35, 1.02, 1.45], [237.55, 1.15, 1.10], 42, 40],
// C3: pan cepat ke rambu jauh lalu kembali hero menunjuk
[40.40, 41.90, [238.15, 1.52, 4.55], [238.75, 1.55, 4.95], [237.55, 1.15, 1.10], [237.60, 1.45, -0.60], 40, 42],
// C4: tracking hero jalan ke semak pesta
[41.90, 43.60, [238.75, 1.55, 4.95], [241.55, 1.62, 5.55], [237.60, 1.45, -0.60], [242.35, 1.05, 1.70], 42, 42],
// C5: push-in kaget pesta + balon lepas naik + whip punch akhir menuju D1
[43.60, 46.57, [240.55, 1.85, 7.30], [240.85, 2.70, 7.70], [242.25, 1.05, 1.90], [242.45, 1.85, 1.90], 42, 50],
// D1: crane turun dari posisi tinggi ungkap gerbang + raksasa + hero (wide utuh)
[46.57, 49.60, [359.70, 3.60, 6.60], [359.85, 1.72, 5.55], [359.95, 1.35, -0.70], [359.95, 1.18, -0.55], 50, 42],
// D2: medium hero pertanyaan orbit pelan (raksasa tetap terlihat latar kanan utuh)
[49.60, 52.03, [359.85, 1.72, 5.55], [358.95, 1.52, 4.55], [359.95, 1.18, -0.55], [359.55, 1.10, -0.10], 42, 41],
// D3: tilt-up hero menunjuk raksasa membungkuk
[52.03, 54.30, [358.95, 1.52, 4.55], [359.95, 1.66, 5.45], [359.55, 1.10, -0.10], [360.05, 1.30, -0.70], 41, 42],
// D4: POSTER penutup utuh
[54.30, 56.90, [359.95, 1.66, 5.45], [360.10, 1.70, 5.30], [360.05, 1.28, -0.65], [360.05, 1.28, -0.65], 42, 42]
];
function applyFrame(rawT) {
const t = clamp(rawT, 0, TOTAL);
advanceSim(t);
// Kelinci A
if (refs.rabbitA && typeof refs.rabbitPos === 'function') {
const rp = refs.rabbitPos(t);
if (rp) {
if (rp.x !== undefined) refs.rabbitA.position.set(rp.x, rp.y || 0, rp.z || 0);
if (rp.rotY !== undefined) refs.rabbitA.rotation.y = rp.rotY;
}
}
// Mata raksasa A, B, dan totem D
animateGiantEye(refs.giantEyeA, t, 0.0);
animateGiantEye(refs.giantEyeB, t, 1.3);
animateGiantEye(refs.eyeTotem, t, 2.5);
// Awan A, C, D
animateClouds(refs.cloudsA, t, 28, 0.35);
animateClouds(refs.cloudsC, t, 32, 0.42);
animateClouds(refs.cloudsD, t, 30, 0.30);
// Panel retina Set B
if (refs.retinaDotsL && typeof refs.retinaWave === 'function') {
const waveVal = refs.retinaWave(t);
const countL = refs.retinaDotsL.count || 0;
for (let i = 0; i < countL; i++) {
refs.retinaDotsL.getMatrixAt(i, _mat4);
_mat4.decompose(_pos, _quat, _scl);
const phaseDist = Math.abs((_pos.x + _pos.y * 0.7) - waveVal);
const pulse = Math.exp(-phaseDist * phaseDist * 6.0);
const s = 1.0 + 0.6 * pulse;
_scl.set(s, s, s);
_mat4.compose(_pos, _quat, _scl);
refs.retinaDotsL.setMatrixAt(i, _mat4);
}
refs.retinaDotsL.instanceMatrix.needsUpdate = true;
}
if (refs.retinaDotsR) {
const countR = refs.retinaDotsR.count || 0;
const slowPulse = 1.0 + 0.14 * Math.sin(t * 2.2);
for (let i = 0; i < countR; i++) {
refs.retinaDotsR.getMatrixAt(i, _mat4);
_mat4.decompose(_pos, _quat, _scl);
const s = slowPulse + 0.08 * Math.sin(t * 2.2 + i * 0.15);
_scl.set(s, s, s);
_mat4.compose(_pos, _quat, _scl);
refs.retinaDotsR.setMatrixAt(i, _mat4);
}
refs.retinaDotsR.instanceMatrix.needsUpdate = true;
}
// Kerucut fovea Set B
if (refs.foveaCones) {
const fFront = ss(28.69, 29.40, t) * (1 - ss(34.20, 34.70, t));
const fSide = ss(30.30, 31.10, t) * (1 - ss(34.20, 34.70, t));
for (let i = 0; i < refs.foveaCones.length; i++) {
const cone = refs.foveaCones[i];
if (!cone) continue;
const isSide = (cone.userData && cone.userData.side) || i > 0;
const activeOp = isSide ? lerp(0.05, 0.62, fSide) : lerp(0.05, 0.78, fFront);
if (cone.material) {
cone.material.transparent = true;
cone.material.opacity = activeOp;
}
cone.traverse((child) => {
if (child.isMesh && child.material) {
child.material.transparent = true;
child.material.opacity = activeOp;
}
});
}
}
// Gelembung ponsel Set C
if (refs.phoneBubble) {
const pop = ss(38.6, 39.4, t);
const sc = lerp(0.001, 1.0, pop);
refs.phoneBubble.scale.set(sc, sc, sc);
refs.phoneBubble.rotation.z = Math.sin(t * 4.5) * 0.06 * pop;
}
// Balon pesta & balon lepas Set C
if (refs.balloons) {
for (let i = 0; i < refs.balloons.length; i++) {
const b = refs.balloons[i];
if (!b) continue;
b.rotation.z = Math.sin(t * 2.4 + i * 1.1) * 0.12;
b.rotation.x = Math.cos(t * 1.9 + i * 0.8) * 0.08;
}
}
if (refs.balloonFree && typeof refs.balloonFreePos === 'function') {
const bp = refs.balloonFreePos(t);
if (bp) {
refs.balloonFree.position.set(bp.x, bp.y, bp.z);
refs.balloonFree.rotation.z = Math.sin(t * 3.1) * 0.14;
}
}
// NPC pesta bangkit dari jongkok
if (refs.partyNpcs) {
const rise = ss(43.6, 44.2, t);
for (let i = 0; i < refs.partyNpcs.length; i++) {
const pNpc = refs.partyNpcs[i];
if (!pNpc) continue;
const yLow = (pNpc.crouchY !== undefined) ? pNpc.crouchY : -0.35;
const yHigh = (pNpc.standY !== undefined) ? pNpc.standY : 0.0;
pNpc.group.position.y = lerp(yLow, yHigh, rise);
const parts = pNpc.parts;
if (parts) {
if (parts.shoulderL) parts.shoulderL.rotation.x = lerp(-0.2, -2.5, rise);
if (parts.shoulderR) parts.shoulderR.rotation.x = lerp(-0.2, -2.5, rise);
}
}
}
// Raksasa Set D
if (refs.giant) {
const gParts = refs.giant.parts;
const breath = Math.sin(t * 2.1) * 0.015;
refs.giant.group.position.y = breath;
const bowExtra = ss(52.03, 53.60, t) * (1 - 0.55 * ss(53.70, 54.50, t));
const baseBow = 0.38;
if (gParts) {
if (gParts.upper) gParts.upper.rotation.x = baseBow + bowExtra * 0.26 + breath;
if (gParts.head) gParts.head.rotation.x = 0.14 + bowExtra * 0.12;
if (gParts.shoulderR) {
const waveGate = ss(54.30, 54.65, t);
gParts.shoulderR.rotation.x = lerp(0.0, -2.1, waveGate);
gParts.shoulderR.rotation.z = lerp(-0.15, -0.45 + Math.sin(t * 7.5) * 0.22, waveGate);
}
}
}
// Kartu DOM
showCard('card-hook', -0.35, 7.30, t); // P-14 kartu hook terbaca di frame 0
showCard('card-c205', 7.65, 15.30, t);
showCard('card-kelinci', 15.55, 20.30, t);
showCard('card-retina', 20.58, 28.40, t);
showCard('card-fovea', 28.69, 35.10, t);
showCard('card-privasi', 35.35, 42.20, t);
showCard('card-kejutan', 42.47, 46.90, t);
showCard('card-tanya', 47.18, 51.80, t);
showCard('card-tease', 52.03, 56.90, t);
const seriesEl = typeof document !== 'undefined' ? document.getElementById('card-series') : null;
if (seriesEl) {
seriesEl.style.opacity = (t >= 52.03 && t <= 56.90) ? '0' : '1';
}
// Kamera
const app = typeof window !== 'undefined' ? window.__app : null;
if (app && app.camera) {
let seg = CAM_SEGS[CAM_SEGS.length - 1];
for (let i = 0; i < CAM_SEGS.length; i++) {
if (t >= CAM_SEGS[i][0] && t <= CAM_SEGS[i][1]) {
seg = CAM_SEGS[i];
break;
}
}
const k = smootherstep(seg[0], seg[1], t);
const px = lerp(seg[2][0], seg[3][0], k);
const py = lerp(seg[2][1], seg[3][1], k);
const pz = lerp(seg[2][2], seg[3][2], k);
const tx = lerp(seg[4][0], seg[5][0], k);
const ty = lerp(seg[4][1], seg[5][1], k);
const tz = lerp(seg[4][2], seg[5][2], k);
const fov = lerp(seg[6], seg[7], k);
app.camera.position.set(px, py, pz);
if (Math.abs(app.camera.fov - fov) > 1e-3) {
app.camera.fov = fov;
app.camera.updateProjectionMatrix();
}
if (app.controls && app.controls.target) {
app.controls.target.set(tx, ty, tz);
}
app.camera.lookAt(tx, ty, tz);
if (typeof window !== 'undefined') {
window.__focusX = tx;
window.__focusZ = tz;
}
}
}
function recordFrame(tt) {
applyFrame(tt + TOFF);
}
let _startMs = null;
function update(now) {
const ms = typeof now === 'number' ? now : performance.now();
if (_startMs === null) _startMs = ms;
const elapsed = ((ms - _startMs) * 0.001) % TOTAL;
applyFrame(elapsed);
}
return {
group: root,
recordFrame,
update
};
}
